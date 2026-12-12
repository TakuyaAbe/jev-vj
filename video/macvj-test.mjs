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
  await p.goto(url)
  await p.waitForFunction(()=>window.macvjReady)
  const press = key=>p.keyboard.press(key)
  const next = ()=>p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const cue = ()=>p.getAttribute('#program','data-cue')
  for(const [i,extra] of [3,5,5,5,3,3,0,0,0,0,0,0,0].entries()){
    await press('1234567890-='[i]??'Enter')
    assert.equal(await cue(),(i+1)+'-1')
    assert.equal(await p.locator('#cues button').count(),8)
    assert.equal(await p.locator('#tools button').count(),extra)
    for(let j=0;j<5+extra;j++){
      await press((j>=5?'Shift+':'')+'qwert'[j%5])
      await next()
      assert.equal(await cue(),(i+1)+'-'+(j+1))
    }
    await press('ArrowRight')
    assert.equal(await cue(),(i+1)+'-1')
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
    const c=document.querySelector('canvas').getContext('2d')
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
  console.log('128 cues, effects, blackout during freeze and clean output OK')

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
  for(const key of ['w',',','.']){
    await press(key)
    await next()
    assert(await p.isVisible('#resumeLive'))
  }
  await p.click('#resumeLive')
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

  // Exercise the WKWebView message boundary without macOS microphone access.
  await p.addInitScript(()=>{
    window.requests = []
    window.webkit = {messageHandlers:{cameraInput:{postMessage:s=>window.requests.push(s)},audioInput:{postMessage:s=>window.requests.push(s)}}}
  })
  await p.reload()
  await p.waitForFunction(()=>window.macvjReady)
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
  const frame=await p.evaluate(()=>{
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
    g.fillStyle='red'
    g.fillRect(0,0,300,150)
    return canvas.toDataURL('image/jpeg').split(',')[1]
  })
  await event('frame',frame)
  await next()
  assert.equal(await p.textContent('#cameraState'),'Live')
  const [red,green,blue]=await rgb(p)
  assert(red>green+60&&red>blue+60)
  console.log('Camera consent, settings, decode error, retry and red test card OK')
  await press(']')
  assert.match(await p.evaluate(()=>window.requests.at(-1).slice(0,10)),/^save:\/9j/)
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
  assert.deepEqual(errors,[])
  console.log('Native device selection, disconnect and capture timeout OK')
} finally { await browser.close() }
