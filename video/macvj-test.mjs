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
  const pageIs=async id=>assert.equal(await p.locator('#pages button[aria-pressed=true]').getAttribute('id'),id)
  assert.deepEqual(await p.locator('#pages button').evaluateAll(items=>items.map(el=>el.id).sort()),
    ['appsPage','mixPage','stagePage'])
  assert.equal(await p.locator('#banks button').count(),12)
  // The selector below the thumbnails belongs to the chosen mix, even when
  // that mix is bookmarked and an independent app is still on air.
  const mixSpecs=[
    ['Spring Studio',8,'13-1'],['MacVJ',8,'13-2'],['Press Night',9,'13-3'],
    ['Loose Lines',8,'13-4'],['Archive 98',10,'13-5'],['Pizza',12,'13-11'],
    ['Hina',12,'13-12'],['Lanterns',12,'13-13'],['After Hours',10,'13-25'],
  ]
  const mixIndex=()=>p.getAttribute('#program','data-mix-index')
  const checkMix=async(i,index)=>{
    const [title,count,id]=mixSpecs[i]
    await pageIs('mixPage')
    assert.equal(await p.textContent('#mixName'),title)
    assert.equal(await p.locator('#chapters button:visible').count(),count,title)
    if(index!==undefined){
      assert.equal(await cue(),id,title)
      assert.equal(await mixIndex(),String(index),title)
    }
  }
  await p.click('#mixPage')
  await checkMix(0)
  assert.equal(await cue(),'0-1')
  assert.equal(await p.locator('#cues button:visible').count(),9)
  assert.equal(await p.locator('#cues button').last().getAttribute('id'),'hour')
  await p.click('#appsPage')
  await press('Shift+Enter')
  const edition=()=>p.getAttribute('#program','data-edition')
  assert.equal(await edition(),'0')
  await checkMix(8,0)
  await press('ArrowLeft')
  assert.equal(await edition(),'119')
  await press('ArrowRight')
  assert.equal(await edition(),'0')
  await press('Shift+0')
  assert.equal(await edition(),'108')
  assert(await p.isHidden('#editions'))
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
  await pageIs('mixPage')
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
  await pageIs('appsPage')
  assert.equal(await edition(),null)
  assert(await p.isVisible('#editions button:last-child.on'))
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
  console.log('120 unique app editions, Mix chapters, seek, override and Flow OK')
  for(const [i,extra] of [3,5,5,5,3,3,0,0,0,0,0,0,0].entries()){
    await press('1234567890-='[i]??'Enter')
    assert.equal(await cue(),(i+1)+'-1')
    await pageIs(i===12?'mixPage':'appsPage')
    const spacing=i===2||i===3
    assert.equal(await p.locator('#cues button:visible').count(),i===12?9:8+extra+Number(spacing))
    assert.equal(await p.locator('#editions button:visible canvas').count(),i===12?0:10)
    assert.equal(await p.isVisible('#hour'),i===12)
    if(i===4){
      await p.locator('#cues button').filter({hasText:'Multiplayer'}).click()
      assert.equal(await cue(),'5-6')
      assert(await p.isVisible('#editions'))
      await press('r')
      assert.equal(await cue(),'5-4')
      await press('Shift+q')
      assert.equal(await cue(),'5-6')
      await press('ArrowLeft')
      assert.equal(await cue(),'5-13')
      await press('ArrowRight')
      assert.equal(await cue(),'5-6')
    }
    for(let j=0;j<5+extra;j++){
      await press((j>=5?'Shift+':'')+'qwert'[j%5])
      await next()
      assert.equal(await cue(),(i+1)+'-'+(j+1))
      if(i===12)await checkMix(j,0)
    }
    await press('ArrowRight')
    if(!extra&&i<12){
      for(const k of [11,12,13]){
        assert.equal(await cue(),(i+1)+'-'+k)
        await press('ArrowRight')
      }
    }
    if(spacing){
      assert.equal(await cue(),(i+1)+'-14')
      await press('ArrowRight')
    }
    if(i===12)await checkMix(4,1) // Stay in Archive and move forward one work.
    else assert.equal(await cue(),(i+1)+'-1')
    if(spacing){
      await press('Shift+k')
      await next()
      assert.equal(await cue(),(i+1)+'-14')
      assert.equal(await p.locator('#cues .on').count(),1)
      assert.equal(await p.locator('#fx [data-key=U].on').count(),0)
      await press('k')
      assert.match(await p.locator('#plates .on').innerText(),/Blue/)
      await press('x')
      await press('q')
      await p.locator('#cues [data-slot="13"]').click()
      assert.equal(await cue(),(i+1)+'-14')
    }
    for(const [index,key] of ['c',',','.'].entries()){
      await press(key)
      await next()
      assert.equal(await cue(),(i+1)+'-'+(11+index))
      if(i===12)await checkMix(5+index,0)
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
  {
    // Browsing should leave both the on-air readout and the frozen image alone.
    await press('3')
    await press('Space')
    const held=await pixels(),onAir=await p.textContent('#now')
    const checkHold=async()=>{
      assert.equal(await cue(),'3-1')
      assert.equal(await p.textContent('#now'),onAir)
      assert.equal(await p.textContent('#hold'),'Play')
      assert.deepEqual(await pixels(),held)
    }
    assert(await p.isHidden('#fxPanel'))
    assert.equal(await p.locator('#editions button:visible').count(),10)
    const clips=await p.locator('#cues button').allTextContents()
    const extras=await p.locator('#editions button').allTextContents()
    await p.locator('#banks button').nth(1).click()
    assert.notDeepEqual(await p.locator('#editions button').allTextContents(),extras)
    await checkHold()
    await p.click('#stagePage')
    assert(await p.isHidden('#banks'))
    assert(await p.isHidden('#editions'))
    assert(await p.isHidden('#hour'))
    assert(await p.isVisible('#stageSetup'))
    await p.locator('#liveBanks button').nth(1).click()
    assert.equal(await p.locator('#cues button:visible').count(),5)
    await checkHold()
    await p.click('#goLive')
    assert(await p.isVisible('#banks'))
    assert(await p.isHidden('#liveBanks'))
    assert.equal(await p.locator('#cues button:visible').count(),14)
    assert.deepEqual(await p.locator('#cues button').allTextContents(),clips)
    assert.deepEqual(await p.locator('#editions button:visible').allTextContents(),extras)
    await checkHold()
    await p.click('#mixPage')
    assert(await p.isHidden('#banks'))
    assert(await p.isHidden('#editions'))
    assert(await p.isVisible('#hour'))
    assert.equal(await p.locator('#cues button:visible').count(),9)
    await checkMix(7) // The last mix was Lanterns.
    assert.equal(await edition(),null)
    await checkHold()
    await p.click('#appsPage')
    await p.locator('#banks button').nth(3).click()
    assert(await p.isVisible('#editions'))
    assert(await p.isHidden('#chapters'))
    assert(await p.isHidden('#hour'))
    assert.equal(await p.locator('#toolsToggle').count(),0)
    assert(await p.isVisible('#cues button[data-slot="5"]'))
    assert(await p.isVisible('#cues button[data-slot="0"]'))
    assert(await p.isVisible('#cues'))
    assert(await p.isVisible('#editions'))
    await checkHold()
    await p.locator('#editions button').nth(2).click()
    assert.equal(await cue(),'4-17')
    assert.equal(await edition(),null)
    await pageIs('appsPage')
    await p.click('#mixPage')
    await p.click('#goLive')
    await pageIs('appsPage')
    assert.equal(await cue(),'4-17')
    assert.equal(await p.locator('#editions button').nth(2).getAttribute('aria-pressed'),'true')
    await p.locator('#cues button').nth(2).click()
    assert.equal(await cue(),'4-3')
    assert.equal(await p.textContent('#hold'),'Pause')

    // Clip keys follow the browsed bank. Numeric keys always cut to an app.
    await p.click('#stagePage')
    await p.locator('#liveBanks button').nth(4).click()
    assert.equal(await cue(),'4-3')
    await p.click('#fxToggle')
    assert(await p.isVisible('#fxPanel'))
    assert.equal(await cue(),'4-3')
    await p.click('#fxToggle')
    assert(await p.isHidden('#fxPanel'))
    assert.equal(await cue(),'4-3')
    await press('w')
    assert.equal(await cue(),'18-2')
    await p.locator('#liveBanks button').nth(1).click()
    assert.equal(await cue(),'18-2')
    await p.locator('#cues button').first().click()
    assert.equal(await cue(),'15-1')
    await press('2')
    assert.equal(await cue(),'2-1')
    assert(await p.isVisible('#banks'))
    await p.locator('#banks button').nth(2).click()
    assert.equal(await cue(),'2-1')
    await press('e')
    assert.equal(await cue(),'3-3')
    await p.click('#mixPage')
    assert.equal(await cue(),'3-3')
    await p.locator('#cues button').nth(5).click()
    await checkMix(5,0)
    // The reel itself advances the same readout as the manual controls.
    await p.waitForFunction(()=>document.getElementById('program').dataset.mixIndex==='1',null,{timeout:15000})
    await checkMix(5,1)
    await p.locator('#chapters button').nth(3).click()
    await checkMix(5,3)
    assert.equal(await edition(),null)
    await press('Shift+0')
    await checkMix(5,9)
    await p.locator('#chapters button').last().click()
    await checkMix(5,11)
    await p.click('#mixNext')
    await checkMix(5,0)
    await p.click('#mixPrev')
    await checkMix(5,11)
    await press('ArrowRight')
    await checkMix(5,0)
    await press('ArrowLeft')
    await checkMix(5,11)
    await press('Shift+4')
    await checkMix(5,3)
    await press('2')
    await p.click('#mixPage')
    await checkMix(5)
    assert.equal(await cue(),'2-1')
    await p.click('#returnSet')
    await checkMix(5,3)
    await press('Shift+y')
    assert.equal(await cue(),'14-1')
    await press('Shift+Space')
    await checkMix(5,3)
    // Invalid chapter shortcuts must leave an eight-work mix untouched.
    await press('q')
    await press('Shift+8')
    await press('Space')
    const lastSpring=await pixels()
    await press('Shift+9')
    await press('Shift+0')
    await checkMix(0,7)
    assert.equal(await p.textContent('#hold'),'Play')
    assert.deepEqual(await pixels(),lastSpring)
    // Archive chapters jump to sections. Arrows still step by one work.
    await press('t')
    await p.locator('#chapters button').nth(7).click()
    await checkMix(4,72)
    for(const [key,index] of [['7',60],['8',72],['9',84],['0',96]]){
      await press('Shift+'+key)
      await checkMix(4,index)
    }
    await p.click('#mixNext')
    await checkMix(4,97)
    await press('ArrowRight')
    await checkMix(4,0)
    await p.click('#hour')
    await checkMix(8,0)
    await p.locator('#chapters button').nth(3).click()
    await checkMix(8,36)
    assert.equal(await edition(),'36')
    await p.click('#appsPage')
    await p.locator('#banks button').nth(1).click()
    assert.equal(await edition(),'36')
    await p.click('#goLive')
    await pageIs('mixPage')
    assert.equal(await edition(),'36')
    // Shift+number follows the browsed page even while a different set is live.
    await p.click('#appsPage')
    await p.locator('#banks button').nth(1).click()
    await press('Shift+2')
    assert.equal(await cue(),'2-16')
    assert.equal(await edition(),null)
    assert(await p.isHidden('#returnSet'))
    await p.click('#mixPage')
    await p.click('#returnSet')
    assert.equal(await edition(),'36')
    await p.click('#stagePage')
    await press('Shift+2')
    await checkMix(8,12)
    assert.equal(await edition(),'12')
    await p.click('#hour')
    assert.equal(await edition(),'0')
    console.log('Safe deck browsing, return to live, unified app clips, FX panel, themes and chapter cuts OK')
  }
  {
    // Read the same instant of a cut each time, before rAF can move any artwork.
    const frame=key=>p.evaluate(key=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+key}))
      const c=document.createElement('canvas')
      c.width=160;c.height=90
      c.getContext('2d').drawImage(document.querySelector('#program'),0,0,160,90)
      return c.toDataURL()
    },key)
    await press('Shift+Enter')
    await press('ArrowRight')
    await press('u')
    await press('Shift+y')
    assert.equal(await active('U'),'true')
    await press('Shift+Space')
    assert.equal(await edition(),'1')
    await press('x')
    const shots=new Set()
    for(const [i,key] of [...'yuiob'].entries()){
      await press('Shift+'+key)
      assert.equal(await cue(),(14+i)+'-1')
      assert.equal(await p.locator('#cues button').count(),5)
      for(const [j,file] of [...'QWERT'].entries()){
        shots.add(await frame(file))
        assert.equal(await cue(),(14+i)+'-'+(j+1))
      }
    }
    assert.equal(shots.size,25)
    assert(await p.isHidden('#stageCredit'))
    await press('Shift+o')
    const initialBill=await frame('W')
    await press('Shift+i')
    const initialLogo=await frame('Q')
    await p.click('#stageSetup')
    const logo=await p.inputValue('#logoChoice')
    assert.equal(await p.inputValue('#artists'),'')
    await p.focus('#artists')
    await p.keyboard.type('DJ | 3q x')
    await press('Enter')
    await p.keyboard.insertText('夜間飛行')
    assert.equal(await cue(),'16-1')
    assert.equal(await p.inputValue('#artists'),'DJ | 3q x\n夜間飛行')
    const png=await p.evaluate(()=>{
      const c=document.createElement('canvas')
      c.getContext('2d').fillRect(45,15,210,120)
      return c.toDataURL().split(',')[1]
    })
    await p.setInputFiles('#logoFile',{name:'mark.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')})
    await p.waitForFunction(()=>document.getElementById('logoChoice').value==='custom')
    await p.click('#saveShow')
    await p.waitForSelector('#showEditor',{state:'hidden'})
    assert.notEqual(await frame('Q'),initialLogo)
    await press('Shift+o')
    const edited=await frame('W')
    assert.notEqual(edited,initialBill)
    await press('Shift+b')
    const noCredit=await frame('E')
    assert(await p.isVisible('#stageCredit'))
    await p.selectOption('#stageCredit','夜間飛行')
    assert.notEqual(await frame('E'),noCredit)
    await press('Shift+o')
    assert(await p.isHidden('#stageCredit'))
    await p.click('#stageSetup')
    await p.fill('#artists','discard this')
    await p.click('#cancelShow')
    assert.equal(await frame('W'),edited)
    await p.click('#stageSetup')
    await p.fill('#artists','')
    await p.selectOption('#logoChoice',logo)
    await p.click('#saveShow')
    await p.waitForSelector('#showEditor',{state:'hidden'})
    assert.equal(await frame('W'),initialBill)
    await press('c')
    assert.equal(await cue(),'13-11')
    console.log('25 stage cuts, FX, resume, lineup editing, cancellation and PNG logo OK')
  }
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
  await p.click('#fxToggle')
  assert(await p.isVisible('#fxPanel'))
  assert(await p.isHidden('#plates'))
  await p.click('#fxToggle')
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
  await p.click('#fxToggle')
  assert(await p.isVisible('#fxPanel'))
  await press('z')
  await press('u')
  await press('3')
  assert(await p.isHidden('#plates'))
  await press('2')
  assert(await p.isVisible('#plates'))
  await press('z')
  assert(await p.isHidden('#plates'))
  await p.click('#fxToggle')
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
  assert(await p.isVisible('#sources'))
  assert(await p.isHidden('#macAudio'))
  await p.click('#start')
  const signal = ()=>p.waitForFunction(()=>Array.from(document.querySelectorAll('#meter i')).some(
    el=>parseFloat(el.style.transform.slice(7))>.15))
  await signal()
  assert(await p.isVisible('#sources #mute'))
  assert(await p.isVisible('#sources #stop'))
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
  const event=(kind,value)=>p.evaluate(([k,v])=>window.macvjCamera(k,v),[kind,value])
  const card=color=>p.evaluate(color=>{
    const canvas=document.createElement('canvas'),g=canvas.getContext('2d')
    g.fillStyle=color
    g.fillRect(0,0,300,150)
    return canvas.toDataURL('image/jpeg').split(',')[1]
  },color)
  const redCard=await card('red'),blueCard=await card('blue')
  {
    // Browsing Develop exposes the camera controls without putting the sample
    // on air. Only a decoded frame from an active request may switch Program.
    await press('3')
    await next()
    await press('Space')
    const before=await pixels(),title=await p.textContent('#now')
    const stillOnAir=async()=>{
      await next()
      assert.equal(await cue(),'3-1')
      assert.equal(await p.textContent('#now'),title)
      assert.equal(await p.textContent('#hold'),'Play')
      assert.deepEqual(await pixels(),before)
    }
    const browseAndStart=async()=>{
      const offset=await p.evaluate(()=>window.requests.length)
      await p.locator('#banks button').nth(11).click()
      assert(await p.isVisible('#camera'))
      assert(await p.isVisible('#webcam'))
      await stillOnAir()
      assert.deepEqual(await p.evaluate(n=>window.requests.slice(n),offset),['list'])
      await p.click('#webcam')
      assert.equal(await p.evaluate(()=>window.requests.at(-1)),'start:')
      await event('state','connecting')
      assert(await p.isDisabled('#shutter'))
      assert.match(await p.textContent('#cameraState'),/Waiting for video/)
      await stillOnAir()
    }
    await browseAndStart()
    await p.locator('#banks button').nth(1).click()
    assert(await p.isHidden('#camera'))
    assert.equal(await p.evaluate(()=>window.requests.at(-1)),'stop')
    await event('frame',blueCard)
    await stillOnAir()
    await browseAndStart()
    await event('frame',redCard)
    await next()
    assert.equal(await cue(),'12-1')
    assert.equal(await p.textContent('#cameraState'),'Live')
    assert.equal(await p.textContent('#hold'),'Pause')
    assert(await p.isEnabled('#shutter'))
    const [r,g,b]=await rgb(p)
    assert(r>g+60&&r>b+60)
    await press('0')
    assert.equal(await p.evaluate(()=>window.requests.at(-1)),'stop')
    console.log('Develop browsing, pending camera cancellation, late frame and first live cut OK')
  }
  await press('l')
  await press('=')
  await p.click('#webcam')
  assert.equal(await p.evaluate(()=>window.requests.at(-1)),'start:')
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
  if(await p.isHidden('#sources'))await p.click('#listen')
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

  // Native Mac Audio is exposed only on a supporting host. A missing player
  // must never silently switch to system-wide capture or the default mic.
  assert(await p.isHidden('#macAudio'))
  const allApps={id:'all',label:'All Apps'},chrome={id:'app:chrome',label:'Google Chrome'}
  const apps=list=>p.evaluate(list=>window.macvjInput('apps',list),list)
  await p.evaluate(()=>{window.requests=[]})
  await apps([allApps,chrome])
  assert(await p.isVisible('#macAudio'))
  assert.equal(await p.inputValue('#audioApp'),'all')
  await p.click('#macAudio')
  assert.deepEqual(await p.evaluate(()=>window.requests),['tap:all'])
  assert(await p.isDisabled('#start'))
  await p.click('#stop')
  await p.evaluate(()=>window.macvjInput('started','All Apps'))
  assert.equal(await p.textContent('#status'),'No input')
  await p.selectOption('#audioApp',chrome.id)
  await update([]) // The mixer can be offline while a playback app is selected.
  assert(await p.isDisabled('#start'))
  await p.click('#macAudio')
  await p.evaluate(()=>{
    window.macvjInput('started','Google Chrome')
    window.macvjInput('frame',{bass:.8,sub:.7,mid:.5,high:.3,energy:.4})
  })
  await signal()
  assert.equal(await p.textContent('#status'),'Google Chrome')
  assert(await p.isDisabled('#mute'))
  assert(await p.isVisible('#macAudio.on'))
  assert(await p.isHidden('#start.on'))
  await apps([allApps])
  assert.equal(await p.textContent('#status'),'No input')
  assert(await p.isDisabled('#macAudio'))
  assert.deepEqual(await p.evaluate(()=>window.requests),['tap:all','stop','tap:app:chrome','stop'])
  await apps([allApps,chrome])
  assert.equal(await p.inputValue('#audioApp'),chrome.id)
  await p.click('#macAudio')
  await p.evaluate(()=>window.macvjInput('error','Allow System Audio Recording for MacVJ.'))
  assert.equal(await p.textContent('#status'),'No input')
  assert.match(await p.textContent('#message'),/System Audio Recording/)
  await p.click('#macAudio')
  await p.evaluate(()=>{
    window.macvjInput('started','Google Chrome')
    window.quietFrames=setInterval(()=>window.macvjInput('frame',{energy:0,bass:0,sub:0,mid:0,high:0}),100)
  })
  await p.waitForSelector('#macAudioHint:visible')
  await p.evaluate(()=>{
    clearInterval(window.quietFrames)
    window.macvjInput('frame',{bass:.8,sub:.7,mid:.5,high:.3,energy:.4})
  })
  assert(await p.isHidden('#macAudioHint'))
  await p.selectOption('#audioApp','all')
  assert.equal(await p.textContent('#status'),'No input')
  assert.deepEqual(await p.evaluate(()=>window.requests.slice(4)),['tap:app:chrome','stop','tap:app:chrome','stop'])
  console.log('Mac Audio permissions, targeted capture, offline selection, silence and stop OK')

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
  // With the deck visible the canvas fits the space above it. At 1280×720
  // it is height-limited, with empty space on the left and right.
  await p.setViewportSize({width:1280,height:720})
  const deckTop=(await p.locator('#deck').boundingBox()).y
  assert(deckTop>0&&deckTop<720)
  const deckClick=(x,y)=>p.mouse.click(640+(x-800)*deckTop/900,y*deckTop/900)
  await deckClick(276,13)
  assert.match(await p.textContent('#message'),/Q W E R T/)
  const resizedTop=(await p.locator('#deck').boundingBox()).y
  await p.mouse.click(640+(767-800)*resizedTop/900,857*resizedTop/900)
  assert.equal(await cue(),'7-1')
  assert.deepEqual(errors,[])
  console.log('Compact Dock, files and menu hit targets OK')
} finally { await browser.close() }
