// npm run macvj:html && node video/macvj-test.mjs
// Uses Chromium's built-in fake camera and microphone. No hardware access.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const url = new URL('./out/macvj/MacVJ.html', import.meta.url).href
const browser = await chromium.launch({
  args:['--mute-audio','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'],
})
try {
  const p = await browser.newPage({viewport:{width:1280,height:720}})
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('pageerror', e=>errors.push(e.message))
  p.on('console', m=>{if(m.text().includes('[jev-vj] shader error'))errors.push(m.text())})
  await p.goto(url)
  await p.waitForFunction(()=>window.macvjReady,null,{timeout:60000})
  assert(await p.isHidden('#loading'))
  assert.equal(await p.getAttribute('#program','data-cue'),'0-1')
  // A DOM selection alone doesn't mean the program has cut. Trigger several
  // changes without yielding to rAF and observe writes to the real canvas.
  const cuts=await p.evaluate(()=>{
    const program=document.querySelector('#program')
    const ctx=program.getContext('2d'),draw=ctx.drawImage
    const frames=[]
    ctx.drawImage=function(...args){
      const result=draw.apply(this,args)
      frames.push(program.dataset.cue)
      return result
    }
    try{
      for(const code of ['Digit0','KeyE','KeyR','KeyW','Digit7','Comma','Period','Digit8','Digit0','KeyX','Backspace']){
        window.dispatchEvent(new KeyboardEvent('keydown',{code}))
      }
    }finally{ctx.drawImage=draw}
    return frames
  })
  assert.deepEqual(cuts,['10-1','10-3','10-4','10-2','7-1','7-12','7-13','8-1','10-1','10-1','0-1'])
  console.log('Synchronous program cuts including latched ink and FX reset OK')
  const press = key=>p.keyboard.press(key)
  const next = ()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const cue = ()=>p.getAttribute('#program','data-cue')
  await press('Shift+Enter')
  const edition=()=>p.getAttribute('#program','data-edition')
  assert.equal(await edition(),'0')
  await press('ArrowLeft')
  assert.equal(await edition(),'119')
  await press('ArrowRight')
  assert.equal(await edition(),'0')
  await press('Shift+0')
  assert.equal(await edition(),'108')
  assert.equal(await p.locator('#editions canvas').count(),10)
  await press('ArrowRight')
  await press('Space')
  const saved = await p.textContent('#now')
  const upcoming = await p.textContent('#next')
  assert.match(upcoming,/^Next/)
  assert(await p.isHidden('#returnSet'))
  await press('5')
  await press('Shift+3')
  await press('7')
  assert.equal(await p.textContent('#bookmark'),'110')
  await press('Shift+Space')
  assert.equal(await edition(),'109')
  assert.equal(await p.textContent('#now'),saved)
  assert.equal(await p.textContent('#next'),upcoming)
  assert.equal(await p.textContent('#hold'),'Pause')
  await press('ArrowRight')
  assert((await p.textContent('#now')).endsWith(upcoming.replace(/^Next\s+/,'')))
  await press('Shift+Enter')
  assert.equal(await edition(),'0')
  await press('2')
  assert.equal(await edition(),null)
  await press('Shift+0')
  assert.equal(await cue(),'2-24')
  await press('ArrowRight')
  assert.equal(await cue(),'2-15')
  for(const rate of ['1×','2×','½×','Flow 1×']){
    await press('Shift+p')
    assert.equal(await p.textContent('#rate'),rate)
  }
  const titles=await p.evaluate(()=>{
    const files=[]
    for(const [i,key] of [...'1234567890-='].entries()){
      const code=key==='-'?'Minus':key==='='?'Equal':'Digit'+key
      window.dispatchEvent(new KeyboardEvent('keydown',{code}))
      if(i===7)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyX'}))
      for(const [j,k] of [...'1234567890'].entries()){
        window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit'+k,shiftKey:true}))
        const id=document.querySelector('#program').dataset.cue
        if(id!==(i+1)+'-'+(j+15))throw Error('Unexpected cue '+id)
        files.push(document.querySelector('#now').textContent)
      }
    }
    return files
  })
  assert.equal(new Set(titles).size,120)
  assert(titles.every(s=>!s.includes('undefined')))
  console.log('120 unique After Hours files, chapters, seek, override and Flow OK')
  for(const [i,extra] of [3,5,5,5,3,3,0,0,0,0,0,0,0].entries()){
    await press('1234567890-='[i]??'Enter')
    assert.equal(await cue(),(i+1)+'-1')
    assert.equal(await p.locator('#cues button').count(),8)
    const spacing=i===2||i===3
    assert.equal(await p.locator('#tools button').count(),extra+Number(spacing))
    for(let j=0;j<5+extra;j++){
      await press((j>=5?'Shift+':'')+'qwert'[j%5])
      await next()
      assert.equal(await cue(),(i+1)+'-'+(j+1))
    }
    await press('ArrowRight')
    if(spacing){
      assert.equal(await cue(),(i+1)+'-14')
      await press('ArrowRight')
    }
    assert.equal(await cue(),(i+1)+'-1')
    if(spacing){
      await press('Shift+k')
      await next()
      assert.equal(await cue(),(i+1)+'-14')
      assert.equal(await p.locator('#tools .on').count(),1)
      assert.equal(await p.locator('#fx [data-key=U].on').count(),0)
      await press('k')
      assert.match(await p.locator('#plates .on').innerText(),/Blue/)
      await press('x')
      await press('q')
      await p.locator('#tools button').last().click()
      assert.equal(await cue(),(i+1)+'-14')
    }
    for(const [index,key] of ['c',',','.'].entries()){
      await press(key)
      await next()
      assert.equal(await cue(),(i+1)+'-'+(11+index))
    }
  }
  await press('Backspace')
  assert.equal(await cue(),'0-1')
  await press('/')
  assert.match(await cue(),/^([1-9]|1[0-2])-[1-5]$/)
  // Freeze the same frame, then compare the inspector and the work itself.
  const pixels = ()=>p.evaluate(()=>{
    const c=document.querySelector('#program').getContext('2d')
    const area=(x,y,w,h)=>{
      const bytes=c.getImageData(x,y,w,h).data
      let v=17
      for(const px of bytes)v=(Math.imul(v,31)+px)|0
      return v
    }
    return {menu:area(0,0,1600,30),panel:area(1410,140,185,550),art:area(404,203,486,262)}
  })
  // In common mode both the press and its plate keys latch RISO. Check
  // the actual next canvas too, so a lit button alone cannot pass.
  const active=key=>p.locator('#fx [data-key="'+key+'"]').getAttribute('aria-pressed')
  await press('x') // clear the global ink latched by the earlier press bank
  await press('2')
  await press('Shift+1')
  await press('Space')
  const heldPrint=await pixels()
  for(const key of 'sdg'){
    await press('Shift+'+key)
    const filtered=await pixels()
    assert.equal(filtered.menu,heldPrint.menu)
    assert.equal(filtered.panel,heldPrint.panel)
    assert.notEqual(filtered.art,heldPrint.art)
    await press('x')
    assert.deepEqual(await pixels(),heldPrint)
  }
  await press('x')
  await press('2')
  await press('8')
  await press('2')
  assert.equal(await active('U'),'true')
  await press('x')
  await press('8')
  await press('u')
  assert.equal(await active('U'),'false')
  await press('j')
  await press('2')
  await next()
  await press('Space')
  const night=await pixels()
  await press(';')
  await next()
  const pink=await pixels()
  assert.equal(night.menu,pink.menu)
  assert.equal(night.panel,pink.panel)
  assert.notEqual(night.art,pink.art)
  await press('u')
  await next()
  const plain=await pixels()
  assert.equal(pink.menu,plain.menu)
  assert.equal(pink.panel,plain.panel)
  assert.notEqual(pink.art,plain.art)
  for(const k of 'uasdg')await press(k)
  for(const k of ['8','9','0','-','=','1','3','4','5','6','7','Enter','c','Backspace','2','Shift+w']){
    await press(k)
    assert.equal(await p.locator('#fx [data-key].on').count(),5,k)
    assert.match(await p.locator('#plates .on').innerText(),/Pink/)
  }
  await press('8')
  await press('x')
  await press('w')
  await press('3')
  assert.equal(await p.locator('#fx [data-key].on').count(),0)
  assert(await p.isHidden('#plates'))
  console.log('Common FX follow the press, plates, desktop, tools, applications and mixes until cleared')
  for(const key of ['2','3','4','5','6','7','=']){
    await press(key)
    await next()
    await press('Space')
    const before=await pixels()
    for(const sw of 'ujkindsg'){
      await press(sw)
      await next()
      const after=await pixels()
      assert.equal(before.menu,after.menu,key+' menu '+sw)
      assert.equal(before.panel,after.panel,key+' panel '+sw)
      assert.notEqual(before.art,after.art,key+' content '+sw)
    }
    await press('x')
  }
  await press('2')
  await press('z')
  await press('u')
  await press('3')
  assert(await p.isHidden('#plates'))
  await press('2')
  assert(await p.isVisible('#plates'))
  await press('z')
  assert(await p.isHidden('#plates'))
  console.log('Menu, inspector, artwork and local FX memory OK')
  await press('h')
  assert(await p.isHidden('#deck'))
  await press('Escape')
  assert(await p.isVisible('#deck'))
  await press('5')
  await press('Space')
  for(const k of 'asdg') await press(k)
  assert.equal(await p.locator('#fx .on').count(),4)
  const rgb = page=>page.evaluate(()=>[...document.querySelector('canvas').getContext('2d').getImageData(500,310,1,1).data])
  await press('b')
  await next()
  assert.deepEqual(await rgb(p),[0,0,0,255])
  await press('x')
  await next()
  assert.equal(await p.locator('#fx .on').count(),0)
  assert.notDeepEqual(await rgb(p),[0,0,0,255])
  const popup = p.waitForEvent('popup')
  await press('v')
  const clean = await popup
  await clean.waitForFunction(()=>document.querySelector('canvas')?.getContext('2d').getImageData(500,310,1,1).data[3])
  assert.deepEqual(await rgb(clean),await rgb(p))
  assert.equal(await clean.locator('button').count(),0)
  await press('v')
  await press('Space')
  console.log('130 cues, effects, blackout during freeze and clean output OK')

  // The Lightroom deck alone may start a camera. Check both downloads,
  // keep a still on the light table, and stop the camera on a bank change.
  await press('=')
  assert(await p.isVisible('#camera'))
  assert(await p.isDisabled('#shutter'))
  await p.evaluate(()=>{
    const media=navigator.mediaDevices, request=media.getUserMedia.bind(media)
    media.getUserMedia=async options=>{
      const s=await request(options)
      window.cameraTest=s
      return s
    }
  })
  await next()
  await press('Space')
  const sample=await pixels()
  await p.click('#webcam')
  await p.waitForFunction(()=>!document.getElementById('shutter').disabled)
  await next()
  assert.equal(await p.textContent('#cameraState'),'Live')
  assert.equal(await p.textContent('#hold'),'Pause')
  assert.notEqual(sample.art,(await pixels()).art)
  assert.equal(await p.evaluate(()=>window.cameraTest.getAudioTracks().length),0)
  const still=p.waitForEvent('download')
  await press(']')
  const jpeg=await still
  assert.match(jpeg.suggestedFilename(),/\.jpg$/)
  assert(await p.isVisible('#resumeLive'))
  for(const key of ['w',',','.','c']){
    await press(key)
    await next()
    assert(await p.isVisible('#resumeLive'))
  }
  assert.equal(await cue(),'12-11')
  await p.click('#resumeLive')
  assert.equal(await p.textContent('#cameraState'),'Live')
  await press('Shift+1')
  assert.equal(await p.textContent('#cameraState'),'Live')
  const film=p.waitForEvent('download')
  await press('Backslash')
  await p.waitForTimeout(600)
  assert.equal(await p.textContent('#rec'),'Stop Recording')
  await press('9')
  assert.equal(await p.evaluate(()=>window.cameraTest.getVideoTracks()[0].readyState),'ended')
  assert(await p.isHidden('#camera'))
  const recording=await film
  assert.match(recording.suggestedFilename(),/\.(webm|mp4)$/)
  for(const item of [jpeg,recording]){
    const data=await item.createReadStream()
    let length=0
    for await(const chunk of data)length+=chunk.length
    assert(length>1000)
  }
  await press('=')
  await p.setInputFiles('#photoFile',await jpeg.path())
  await p.waitForSelector('#resetPhoto:visible')
  await p.click('#resetPhoto')
  assert(await p.isHidden('#resetPhoto'))
  console.log('Camera preview, JPEG, live resume, video save, stop on switch and photo import OK')

  await press('l')
  await p.click('#start')
  const signal = ()=>p.waitForFunction(()=>Array.from(document.querySelectorAll('#meter i')).some(
    el=>parseFloat(el.style.transform.slice(7))>.15))
  await signal()
  assert(await p.isDisabled('#mute'))
  await p.click('#stop')
  assert.equal(await p.textContent('#status'),'No input')
  // Stop before permission resolves. The old track must not come back.
  await p.evaluate(()=>{
    const media = navigator.mediaDevices
    const request = media.getUserMedia.bind(media)
    media.getUserMedia = async options=>{
      await new Promise(resolve=>window.completeRequest=resolve)
      const stream = await request(options)
      window.lateTrack = stream.getAudioTracks()[0]
      return stream
    }
  })
  await p.click('#start')
  await p.waitForFunction(()=>!!window.completeRequest)
  await p.click('#stop')
  await p.evaluate(()=>window.completeRequest())
  await p.waitForFunction(()=>window.lateTrack?.readyState==='ended')
  assert.equal(await p.textContent('#status'),'No input')
  await p.click('#demo')
  await signal()
  await press('m')
  assert(await p.locator('#mute').evaluate(e=>e.classList.contains('on')))
  await p.click('#stop')
  console.log('Simulated input, cancellation, demo and mute OK')

  // Screen-share audio must never send the video track to the program.
  // Fake both tracks so these tests cannot capture an actual desktop.
  await p.evaluate(()=>{
    navigator.mediaDevices.getDisplayMedia=async options=>{
      if(options.video.displaySurface!=='browser')throw Error('Expected tab picker')
      const context=new AudioContext(),osc=context.createOscillator()
      window.testContext=context
      const dest=context.createMediaStreamDestination()
      osc.connect(dest);osc.start()
      await context.resume()
      const video=document.createElement('canvas').captureStream().getVideoTracks()[0]
      const audio=dest.stream.getAudioTracks()[0]
      window.share={audio,video}
      if(window.lateShare)await new Promise(resolve=>window.grantShare=resolve)
      return new MediaStream(window.noShareAudio?[video]:[video,audio])
    }
  })
  await p.click('#tabAudio')
  await p.waitForFunction(()=>document.getElementById('status').textContent==='Shared Audio')
  await signal()
  assert.equal(await p.evaluate(()=>window.share.video.readyState),'ended')
  await p.click('#stop')
  assert.equal(await p.evaluate(()=>window.share.audio.readyState),'ended')
  await p.evaluate(async()=>{await window.testContext.close();window.lateShare=true})
  await p.click('#tabAudio')
  await p.waitForFunction(()=>!!window.grantShare)
  await p.click('#stop')
  await p.evaluate(()=>window.grantShare())
  await p.waitForFunction(()=>window.share.video.readyState==='ended'&&window.share.audio.readyState==='ended')
  await p.evaluate(async()=>{await window.testContext.close();window.lateShare=false;window.noShareAudio=true})
  await p.click('#tabAudio')
  await p.waitForFunction(()=>document.getElementById('message').textContent.includes('Share tab audio'))
  assert.equal(await p.textContent('#status'),'No input')
  assert.equal(await p.evaluate(()=>window.share.video.readyState),'ended')
  await p.evaluate(()=>window.testContext.close())
  console.log('Tab sound, discarded screen, late permission and missing audio OK')

  // Exercise the WKWebView message boundary without macOS microphone access.
  await p.addInitScript(()=>{
    window.requests = []
    window.published=[]
    window.webkit = {messageHandlers:{syphon:{postMessage:s=>window.published.push(s)},cameraInput:{postMessage:s=>window.requests.push(s)},audioInput:{postMessage:s=>window.requests.push(s)}}}
  })
  await p.reload()
  await p.waitForFunction(()=>window.macvjReady,null,{timeout:60000})
  assert.deepEqual(await p.evaluate(()=>window.requests),[])
  assert(await p.isHidden('#tabAudio'))
  // Hold the previous encode, cut twice inside one output interval, then
  // deliver out of order. Neither a late JPEG nor a stopped job may escape.
  const published=await p.evaluate(async()=>{
    const program=document.querySelector('#program'),jobs=[]
    const encode=program.toBlob,worker=window.Worker
    // Exercise the fallback and control completion order without real timers.
    window.Worker=undefined
    program.toBlob=cb=>jobs.push(cb)
    try{
      window.macvjSink('ready')
      const key=code=>window.dispatchEvent(new KeyboardEvent('keydown',{code}))
      key('Digit3');key('Digit4')
      const sent=new Promise(resolve=>{
        const post=window.webkit.messageHandlers.syphon.postMessage
        window.webkit.messageHandlers.syphon.postMessage=s=>{post(s);resolve()}
      })
      jobs[1](new Blob(['new']))
      jobs[0](new Blob(['old']))
      await sent
      key('Digit2')
      window.macvjSink('off')
      jobs.at(-1)(new Blob(['late']))
      await new Promise(r=>setTimeout(r,50))
      return window.published.map(x=>atob(x))
    }finally{program.toBlob=encode;window.Worker=worker}
  })
  assert.deepEqual(published,['new'])
  await p.evaluate(()=>{
    window.published.length=0
    window.macvjSink('ready')
    for(const code of ['Digit2','Digit7','Digit3','Digit0'])
      window.dispatchEvent(new KeyboardEvent('keydown',{code}))
  })
  await p.waitForFunction(()=>window.published.some(frame=>frame.startsWith('/9j/')))
  await p.evaluate(()=>window.macvjSink('off'))
  console.log('Output cuts supersede stale JPEG jobs and encode rapid cues OK')
  await press('l')
  await press('=')
  await p.click('#webcam')
  assert.equal(await p.evaluate(()=>window.requests.at(-1)),'start:')
  const event=(kind,value)=>p.evaluate(([k,v])=>window.macvjCamera(k,v),[kind,value])
  await event('state','permission')
  assert.match(await p.textContent('#cameraState'),/prompt/)
  await event('state','denied')
  assert(await p.isVisible('#cameraSettings'))
  assert(await p.isDisabled('#shutter'))
  await p.click('#cameraSettings')
  assert.equal(await p.evaluate(()=>window.requests.at(-1)),'settings')
  await p.click('#webcam')
  await event('state','connecting')
  assert.match(await p.textContent('#cameraState'),/Waiting for video/)
  await event('frame','incomplete')
  assert.match(await p.textContent('#cameraState'),/Invalid camera/)
  await p.click('#webcam')
  const card=color=>p.evaluate(color=>{
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
    g.fillStyle=color
    g.fillRect(0,0,300,150)
    return canvas.toDataURL('image/jpeg').split(',')[1]
  },color)
  const redCard=await card('red'),blueCard=await card('blue')
  await event('frame',redCard)
  await next()
  assert.equal(await p.textContent('#cameraState'),'Live')
  const [red,green,blue]=await rgb(p)
  assert(red>green+60&&red>blue+60)
  console.log('Camera consent, settings, decode error, retry and red test card OK')
  // The operator holds the red subject while the camera continues to run.
  // Reapplying FX or lifting a blackout must not expose the next subject.
  await press('Space')
  const heldCamera=await pixels()
  await event('frame',blueCard)
  await press('d')
  assert.notEqual((await pixels()).art,heldCamera.art)
  await press('d')
  assert.deepEqual(await pixels(),heldCamera)
  await press('b')
  assert.deepEqual(await rgb(p),[0,0,0,255])
  await press('b')
  assert.deepEqual(await pixels(),heldCamera)
  assert.equal(await p.textContent('#hold'),'Play')
  await press('Space')
  await next()
  const [rLive,,bLive]=await rgb(p)
  assert(bLive>rLive)
  await press('Space')
  await event('frame',redCard)
  await press(']')
  assert.match(await p.evaluate(()=>window.requests.at(-1).slice(0,10)),/^save:\/9j/)
  await next()
  const [rStill,,bStill]=await rgb(p)
  assert(rStill>bStill)
  await event('frame',blueCard)
  await p.click('#resumeLive')
  await next()
  const [rResume,,bResume]=await rgb(p)
  assert(bResume>rResume)
  await p.click('#webcam')
  await next()
  assert.equal(await p.textContent('#cameraState'),'Sample')
  const sampleFrame=await pixels()
  await event('frame',redCard)
  await press('x')
  assert.deepEqual(await pixels(),sampleFrame)
  await p.click('#webcam')
  await event('frame',redCard)
  await next()
  assert.equal(await p.textContent('#hold'),'Pause')
  console.log('Camera hold, blackout, FX, live capture, resume and stop OK')
  await press('1')
  assert.equal(await p.evaluate(()=>window.requests.at(-1)),'stop')
  const mixer = [{id:'external',label:'Mixer'}]
  const update = devices=>p.evaluate(list=>window.macvjInput('devices',list),devices)
  await update(mixer)
  await p.selectOption('#device','external')
  await update([])
  assert(await p.isDisabled('#start'))
  await update(mixer)
  await p.click('#start')
  assert.equal(await p.evaluate(()=>window.requests.at(-1)),'start:external')
  await p.evaluate(()=>{
    window.macvjInput('started','Mixer')
    window.macvjInput('frame',{bass:.8,sub:.7,mid:.5,high:.3,energy:.4})
  })
  await signal()
  await p.waitForFunction(()=>document.getElementById('message').textContent.includes('No audio signal'))
  assert.equal(await p.evaluate(()=>window.requests.at(-1)),'stop')
  console.log('Native device selection, disconnect and capture timeout OK')

  // A 1280×900 window leaves 90 CSS pixels above and below the desktop.
  // Click the painted positions independently of the player's hit-test math.
  await p.setViewportSize({width:1280,height:900})
  await press('Backspace')
  await press('h')
  const desktopClick=(x,y)=>p.mouse.click(.8*x,90+.8*y)
  await desktopClick(246,826) // former left edge of the Dock is now wallpaper
  assert.equal(await cue(),'0-1')
  assert(await p.isVisible('#deck'))
  await press('h')
  for(const [x,y,id] of [
    [443,857,'1-1'],[767,857,'7-1'],[1037,857,'12-1'],
    [1103,857,'13-1'],[1157,857,'1-8'], // Mix and Trash
    [1536,73,'1-6'],[1536,373,'6-8'],[1536,473,'13-3'],
  ]){
    await desktopClick(x,y)
    assert.equal(await cue(),id,'desktop click at '+x+','+y)
    await press('Backspace')
  }
  const audioWasHidden=await p.locator('#sources').evaluate(el=>el.hidden)
  await desktopClick(179,13)
  assert(await p.isVisible('#deck'))
  assert.equal(await p.isVisible('#sources'),audioWasHidden)
  await desktopClick(276,13)
  assert.match(await p.textContent('#message'),/Q W E R T/)
  assert.deepEqual(errors,[])
  console.log('Compact Dock, files and menu hit targets OK')
} finally { await browser.close() }
