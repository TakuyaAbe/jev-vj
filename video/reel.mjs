/** Run with Vite: node video/reel.mjs [http://127.0.0.1:5183] [--clips] [--studies | --encore | --nyuko | --macvj | --files | --club | --festival] */
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { foley as nyukoFoley } from './nyuko-foley.mjs'
import { foley as macFoley } from './macvj-foley.mjs'

const clips = process.argv.includes('--clips')
const only = process.argv.find(arg=>arg.startsWith('--only='))?.slice(7).split(',')
if(only&&!clips) throw Error('--only=id1,id2 requires --clips')
const studies = process.argv.includes('--studies')
const encore = process.argv.includes('--encore')
// These sets lead with a 32-bar film, followed by individually playable clips.
const films = {
  festival: { count:24, startBar:8, foley:macFoley },
  club: { count:32, startBar:8, foley:macFoley },
  files: { count:40, startBar:8, foley:macFoley },
  nyuko: { count:15, startBar:16, foley:nyukoFoley },
  macvj: { count:9, startBar:8, foley:macFoley },
}
const selected = Object.keys(films).filter(key=>process.argv.includes('--'+key))
const film = selected[0]
if (studies && (clips || encore || film)) throw Error('Use --studies on its own')
if (selected.length > 1 || (film && encore)) throw Error('Choose one set')
const base = process.argv.slice(2).find(arg=>!arg.startsWith('--')) || 'http://127.0.0.1:5183'
const folder = film ? './out/'+film+'/' : encore || studies ? './out/etudes/' : './out/'
const out = fileURLToPath(new URL(folder,import.meta.url))
const stills = studies ? 'proofs' : encore || film ? 'selects' : 'vj3d'
const movie = film ? film+'.mp4' : studies ? 'ten.mp4' : encore ? 'encore.mp4' : 'hinamatsuri-vj.mp4'
const startBar = films[film]?.startBar ?? (clips || encore ? 16 : 8)
const expected = film ? (clips ? films[film].count : 1) : studies ? 10 : encore ? 3 : 40
mkdirSync(out+(clips?'clips':stills),{recursive:true})
const fps = encore || film ? 48 : 24
const browser = await chromium.launch({
  args: process.platform==='darwin' ? ['--use-gl=angle','--use-angle=metal','--ignore-gpu-blocklist'] : [],
})
let encoder
try {
  // Load the scene modules alone. No live director, API requests or UI.
  const page = await browser.newPage()
  page.on('pageerror',e=>console.error(e))
  page.on('console',m=>{ if (m.type()==='error') console.error(m.text()) })
  await page.route('**/reel-stage',r=>r.fulfill({contentType:'text/html',body:'<canvas width="1920" height="1080"></canvas>'}))
  await page.goto(new URL('/reel-stage',base).href)
  const { cuts, frames } = await page.evaluate(async ({fps,clips,studies,encore,film,startBar,expected})=>{
    const { SCENES, PALETTES } = await import('/src/scenes/index.ts')
    const { PACKS, previewPalette } = await import('/src/scenes/packs.ts')
    const { renderDemoTrack, DEMO_BPM } = await import('/src/demo-track.ts')
    const { GlContext } = await import('/src/gl/context.ts')
    const canvas = document.querySelector('canvas')
    const c = canvas.getContext('2d')
    const track = renderDemoTrack(48000)
    const pcm = track.getChannelData(0)
    const barFrames = 240*fps/DEMO_BPM
    const skip = startBar*barFrames
    const long = ['momo','bonbori','kaiawase','nautilus','koi','torii','armillary','luna','singularity','colophon']
    // The ten proofs stay out of the live registry until they are selected.
    const proofs = ['b17','c14','a14','b04','c29','a01','b30','c07','a02','c03']
    const pool = studies ? await Promise.all(proofs.map(async id=>
      (await import('/src/plugins/etudes/'+id.toUpperCase()+'.ts')).default
    )) : SCENES
    if(studies) {canvas.width=960; canvas.height=540}
    let ids
    if (film) {
      const pack = PACKS.get(film)
      if (pack?.[0] !== film) throw Error('Missing opener for '+film)
      ids = clips ? pack.slice(1) : [film]
    } else if (studies) ids = proofs
    else if (encore) ids = PACKS.get('encore')
    else ids = [...PACKS.get('spring').slice(0,-1),...PACKS.get('depth'),...PACKS.get('meme'),'colophon']
    let frames = 0
    const cuts = ids.map(id=>{
      const count = (id===film ? 32 : clips || studies || encore ? 4 : long.includes(id) || id.startsWith('meme_') ? 2 : 1)*barFrames
      const start = clips ? 0 : frames
      frames = start + count
      return { id,start,count }
    })
    if (ids.length !== expected || new Set(ids).size !== expected || (frames+skip)/fps > track.duration) throw Error('Check the edit list')
    // Read spectrum and waveform at the exact video timestamps, independent of GPU speed.
    const offline = new OfflineAudioContext(1,track.length,track.sampleRate)
    const source = offline.createBufferSource()
    source.buffer = track
    const analyser = offline.createAnalyser()
    analyser.fftSize = 2048
    analyser.smoothingTimeConstant = .56
    source.connect(analyser).connect(offline.destination)
    source.start()
    const spectra = []
    for (let f=0;f<frames;f++) {
      offline.suspend((skip+f)/fps+.018).then(()=>{
        const data = new Uint8Array(analyser.frequencyBinCount)
        analyser.getByteFrequencyData(data)
        spectra.push(data)
        offline.resume()
      })
    }
    await offline.startRendering()
    if (spectra.length!==frames) throw Error('Missing audio frames')
    window.audioChunk = i=>{
      const start = Math.round((skip+i)/fps*track.sampleRate)
      const samples = pcm.subarray(start,start+track.sampleRate)
      const bytes = new Uint8Array(Int16Array.from(samples,s=>s*32767).buffer)
      let raw = ''
      for(let k=0;k<bytes.length;k+=8192) raw+=String.fromCharCode(...bytes.subarray(k,k+8192))
      return btoa(raw)
    }
    let scene
    window.draw = ({id,f})=>{
      if(scene?.id!==id){
        scene = pool.find(sc=>sc.id===id)
        if(!scene) throw Error('No scene '+id)
        const error = scene.prepare?.()
        if(error) throw Error(id+' '+error)
        scene.reset?.()
        c.reset()
      }
      const t = (f+skip)/fps, b = f*4/barFrames, p = b%1
      const spectrum = spectra[f]
      const band = (lo,hi)=>spectrum.subarray(lo,hi).reduce((a,b)=>a+b,0)/(255*(hi-lo))
      const offset = Math.round(t*track.sampleRate)
      const wave = pcm.subarray(offset,offset+2048)
      const energy = Math.min(1,2.4*Math.sqrt(wave.reduce((a,v)=>a+v*v,0)/wave.length))
      const palette = PALETTES[previewPalette(id)]
      c.save()
      scene.render(c,{
        w:canvas.width,h:canvas.height,t,dt:1/fps,energy,wave,spectrum,palette,
        sub:band(1,4),bass:band(4,11),mid:band(18,100),high:band(170,600),
        beatPhase:p,barPhase:b%4/4,beat:Math.floor(b),bar:Math.floor(b/4),bpm:DEMO_BPM,
        beatPulse:Math.exp(-4.5*p),onset:p<.09,intensity:.64+.22*energy,
      })
      c.restore()
      if (!film && GlContext.get().renderer.getContext().getError()) throw Error('GL failure '+id)
      return canvas.toDataURL('image/jpeg',.95).split(',')[1]
    }
    return { cuts,frames }
  },{fps,clips,studies,encore,film,startBar,expected})
  const pcm = out+stills+'/track.pcm'
  if (!clips) {
    const chunks = []
    for(let i=0;i<frames;i+=fps) chunks.push(Buffer.from(await page.evaluate(i=>window.audioChunk(i),i),'base64'))
    const mix = Buffer.concat(chunks).subarray(0,frames*48000*2/fps)
    if(film) films[film].foley(mix)
    writeFileSync(pcm,mix)
  }
  const duration = frames/fps
  const inputs = clips ? [] : ['-f','s16le','-ar','48000','-ac','1','-i',pcm]
  const fade = film ? [] : ['-af','afade=t=in:d=0.04,afade=t=out:st='+(duration-1)+':d=1']
  const sound = clips ? ['-an'] : [...fade,'-c:a','aac','-b:a','160k']
  const edits = clips ? cuts.map(cut=>[cut]) : [cuts]
  if(only && only.some(id=>!cuts.some(c=>c.id===id))) throw Error('Unknown clip ID in --only')
  for (const [index,edit] of edits.entries()) {
    if(only && !only.includes(edit[0].id)) continue
    const target = clips ? 'clips/'+String(index+1).padStart(2,'0')+'-'+edit[0].id+'.mp4' : movie
    encoder = spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',
      '-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0', ...inputs,
      '-pix_fmt','yuv420p','-c:v','libx264','-crf','17','-preset','veryfast','-movflags','+faststart',
      ...sound, out+target],{stdio:['pipe','ignore','inherit']})
    const finished = once(encoder,'close')
    for (const [i,{id,start,count}] of edit.entries()) {
      console.log(target,id,(start/fps).toFixed(3))
      for(let f=start;f<start+count;f++){
        const jpg = Buffer.from(await page.evaluate(x=>window.draw(x),{id,f}),'base64')
        if(!clips && f===start+Math.round(.57*count)) writeFileSync(out+stills+'/'+String(i+1).padStart(2,'0')+'.jpg',jpg)
        if(!encoder.stdin.write(jpg)) await once(encoder.stdin,'drain')
      }
    }
    encoder.stdin.end()
    const [code] = await finished
    if(code) throw Error('ffmpeg exited with '+code)
  }
} finally {
  if(encoder && !encoder.stdin.writableEnded) encoder.stdin.end()
  await browser.close()
}
