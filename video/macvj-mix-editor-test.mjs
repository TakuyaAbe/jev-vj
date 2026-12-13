// node video/macvj-mix-editor-test.mjs
// Exercise the actual editor, renderer and Vite endpoint in a disposable root.
import assert from 'node:assert/strict'
import {cp, mkdtemp, readFile, realpath, rm, symlink, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const repo=fileURLToPath(new URL('../',import.meta.url))
const root=await mkdtemp(join(await realpath(tmpdir()),'macvj-editor-'))
const file=join(root,'mixes.json')
const read=async()=>JSON.parse(await readFile(file,'utf8')).mixes
let server,browser
try {
  for(const name of ['macvj.html','src'])await cp(join(repo,name),join(root,name),{recursive:true})
  await symlink(join(repo,'node_modules'),join(root,'node_modules'),'dir')
  await writeFile(file,'{"version":1,"mixes":[]}\n')
  server=await createServer({
    root,configFile:join(repo,'vite.config.ts'),cacheDir:join(root,'.vite'),
    server:{host:'127.0.0.1',port:0,fs:{allow:[root,join(repo,'node_modules')]}},
    optimizeDeps:{entries:['macvj.html']},logLevel:'error',
  })
  assert.equal(server.config.root,root)
  await server.listen()
  browser=await chromium.launch({args:['--mute-audio']})
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const ready=()=>page.waitForFunction(()=>window.macvjReady,null,{timeout:60000})
  const press=key=>page.keyboard.press(key)
  const index=()=>page.getAttribute('#program','data-mix-index')
  const editor=page.locator('#mixEditor')
  const rows=page.locator('#mixOrder > li')
  const beats=i=>rows.nth(i).locator('input[type=number]')
  const action=(i,name)=>rows.nth(i).locator('button[data-action="'+name+'"]').click()
  const save=async()=>{
    await page.click('#saveMix')
    await editor.waitFor({state:'hidden'})
  }
  const edit=async id=>{
    await page.click('#editMix')
    await editor.waitFor()
    if(await page.inputValue('#mixChoice')!==id)await page.selectOption('#mixChoice',id)
  }
  // A held frame must survive edits to both the active mix and another mix.
  const program=()=>page.evaluate(()=>{
    const canvas=document.querySelector('#program')
    const pixels=canvas.getContext('2d').getImageData(400,200,600,400).data
    let hash=0
    for(const value of pixels)hash=(Math.imul(hash,31)+value)|0
    const read=id=>document.getElementById(id).textContent
    return {...canvas.dataset,hash,now:read('now'),next:read('next'),hold:read('hold')}
  })
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/macvj.html')
  await ready()
  // Beat 12 in the Motion clip used to cut from the flock to a lime title card.
  const roto=await page.evaluate(async()=>{
    const {drawMotionFile,motionFiles}=await import('/src/plugins/nyuko/motion-files.ts')
    const canvas=document.createElement('canvas')
    canvas.width=1600;canvas.height=900
    const ctx=canvas.getContext('2d'),fill=ctx.fillText,text=[]
    ctx.fillText=function(...args){text.push(args[0]);fill.apply(this,args)}
    drawMotionFile(ctx,4,12,{bass:0,mid:0,beatPulse:0,energy:0})
    const pixels=ctx.getImageData(400,240,800,380).data
    let paper=0
    for(let i=0;i<pixels.length;i+=4)if(pixels[i]>235&&pixels[i+1]>235&&pixels[i+2]>210)paper++
    return [motionFiles[4][0],text.includes('鳥'),text.includes('!?'),paper>800*380*.6]
  })
  assert.deepEqual(roto,['ロトの渡り鳥',false,false,true])
  console.log('Rotoscope retains the flock background without the closing caption at beat 12')
  await press('1')
  await press('Space')
  const initial=await program()
  await page.click('#mixPage')
  await page.click('#newMix')
  await editor.waitFor()
  assert.equal(await editor.evaluate(el=>{
    const dataTransfer=new DataTransfer()
    dataTransfer.items.add(new File(['test'],'test.mp4',{type:'video/mp4'}))
    return el.dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer}))
  }),false)
  assert.deepEqual(await program(),initial)
  await page.fill('#mixTitle','')
  await page.locator('#mixTitle').pressSequentially('q1 b')
  assert.equal(await page.inputValue('#mixTitle'),'q1 b')
  assert.deepEqual(await program(),initial)
  await page.fill('#mixTitle','桜前線')
  await page.click('#mixSources button[data-source="app:0:0"]')
  await page.fill('#mixSearch','Kindle')
  await page.click('#mixSources button[data-source="stage:0:0"]')
  assert.equal(await rows.count(),2)
  await action(1,'up')
  await beats(0).fill('32')
  await save()
  assert.deepEqual(await program(),initial)
  const [mix]=await read()
  assert.match(mix.id,/^user-/)
  assert.equal(mix.name,'桜前線')
  assert.deepEqual(mix.clips,[{source:'stage:0:0',beats:32},{source:'app:0:0',beats:16}])
  console.log('Keyboard isolation, mixed sources, custom order and beat lengths saved to JSON')

  await page.reload()
  await ready()
  await page.click('#mixPage')
  const tile=page.locator('#cues button[data-id="'+mix.id+'"]')
  assert.match(await tile.textContent(),/桜前線/)
  await tile.click()
  assert.equal(await index(),'0')
  assert.match(await page.textContent('#now'),/Kindle/)
  await press('ArrowRight')
  await press('Space')
  const current=await program()
  assert.equal(current.mixIndex,'1')
  assert.match(current.now,/クイックルック/)
  assert.notEqual(initial.cue,current.cue)

  await edit('preset-0')
  assert.equal(await rows.count(),8)
  await page.fill('#mixTitle','春支度')
  await action(7,'remove')
  await beats(0).fill('24')
  await save()
  const preset=(await read()).find(m=>m.id==='preset-0')
  assert.equal(preset.name,'春支度')
  assert.equal(preset.clips.length,7)
  assert.equal(preset.clips[0].beats,24)
  assert.deepEqual(await program(),current)

  // Remove the clip on air. Arrow navigation keeps the old two-clip order
  // until the new one-clip revision is explicitly cued.
  await edit(mix.id)
  await page.fill('#mixTitle','花見')
  await action(1,'remove')
  await save()
  assert.deepEqual(await program(),current)
  assert.match(await tile.textContent(),/花見/)
  await press('ArrowLeft')
  assert.equal(await index(),'0')
  await press('ArrowRight')
  assert.equal(await index(),'1')
  await tile.click()
  assert.equal(await page.textContent('#mixName'),'花見')
  await press('ArrowRight')
  assert.equal(await index(),'0')
  assert.match(await page.textContent('#now'),/Kindle/)
  await press('Enter')
  assert.equal(await page.textContent('#mixName'),'春支度')
  assert.equal(await page.locator('#chapters button').count(),7)
  console.log('Relaunch, playback, original live sequence, re-cue and preset override OK')

  await edit('preset-0')
  await page.fill('#mixTitle','Unsaved')
  const external=await read()
  external.find(m=>m.id==='preset-0').name='別の編集'
  const changed=JSON.stringify({version:1,mixes:external})+'\n'
  await writeFile(file,changed)
  await page.click('#saveMix')
  await page.waitForFunction(()=>document.querySelector('#mixError').textContent.trim().length>0)
  assert(await editor.isVisible())
  assert.equal(await page.inputValue('#mixTitle'),'Unsaved')
  await page.click('#reloadMix')
  await page.waitForFunction(()=>document.querySelector('#mixChoice').value==='new')
  assert.equal(await page.inputValue('#mixTitle'),'Unsaved')
  assert.equal(await rows.count(),7)
  await page.click('#cancelMix')
  await editor.waitFor({state:'hidden'})
  assert.equal(await readFile(file,'utf8'),changed)
  console.log('Conflicting edit reloads with the draft intact. Cancel leaves external changes untouched')
  await edit('preset-0')
  await page.click('#restoreMix')
  assert.equal(await rows.count(),8)
  assert.equal(await page.inputValue('#mixTitle'),'Spring Studio')
  await save()
  assert.deepEqual((await read()).map(m=>m.id),[mix.id])
  await edit('preset-0')
  await page.click('#copyMix')
  assert.equal(await page.inputValue('#mixChoice'),'new')
  await rows.first().locator('b').dragTo(rows.nth(1))
  await save()
  const duplicate=(await read())[1]
  assert.equal(duplicate.clips[0].source,'app:1:0')
  assert.equal(duplicate.clips[1].source,'app:0:0')
  await edit(duplicate.id)
  await page.click('#deleteMix')
  assert.equal((await read()).length,2)
  await page.click('#deleteMix')
  await editor.waitFor({state:'hidden'})
  assert.deepEqual((await read()).map(m=>m.id),[mix.id])
  assert.deepEqual(errors,[])
  console.log('Preset reset, duplication, row drag and confirmed deletion OK')
} finally {
  await browser?.close()
  await server?.close()
  await rm(root,{recursive:true,force:true})
}
