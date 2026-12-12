// node video/macvj-output-test.mjs
// Exercise the actual sender with a virtual clock, no browser or Syphon server.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {runInNewContext} from 'node:vm'
import ts from 'typescript'

const source=readFileSync(new URL('../src/macvj/output.ts',import.meta.url),'utf8')
const {outputText}=ts.transpileModule(source,{compilerOptions:{
  module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,
}})

function setup(){
  let now=0,serial=0
  const timers=new Map(),workers=[],jobs=[],messages=[],notices=[],readers=[]
  const out={dataset:{},classList:{toggle(){}}},label={}
  const clock={
    setTimeout(callback,delay){
      timers.set(++serial,{at:now+delay,callback})
      return serial
    },
    addEventListener(){},
  }
  function advance(ms){
    const until=now+ms
    while(true){
      const due=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]
      if(!due||due[1].at>until)break
      timers.delete(due[0])
      now=due[1].at
      due[1].callback()
    }
    now=until
  }
  class Worker {
    pending=[]
    constructor(){workers.push(this)}
    postMessage(job){this.pending.push(job)}
    finish(blob){this.onmessage({data:{ticket:this.pending.shift().ticket,blob}})}
    terminate(){this.stopped=true}
  }
  class FileReader {
    readAsDataURL(blob){this.result='data:image/jpeg;base64,'+blob;readers.push(this)}
  }
  const imports={
    './jpeg.worker?worker&inline':{default:Worker},
    './sound':{
      get:id=>id==='out'?out:label,
      native:{syphon:{postMessage:s=>messages.push(s)}},
      notice:text=>notices.push(text),
    },
  }
  const exports={}
  runInNewContext(outputText,{
    exports,require:name=>imports[name],window:clock,performance:{now:()=>now},
    clearTimeout:id=>timers.delete(id),Worker,FileReader,OffscreenCanvas:class{},
    createImageBitmap:async()=>({close(){this.closed=true}}),
  })
  const send=exports.output({toBlob:done=>jobs.push(done)})
  const frame=async(cut=false)=>{send(now/1000,cut);await Promise.resolve()}
  return {sink:clock.macvjSink,frame,advance,messages,notices,workers,jobs,readers,out,label,timers}
}

test('A stuck worker falls back even under repeated cuts',async()=>{
  const s=setup()
  assert.equal(s.out.dataset.state,'off')
  s.sink('waiting')
  assert.equal(s.out.dataset.state,'waiting')
  await s.frame()
  assert.equal(s.workers.length,0)
  s.sink('ready')
  assert.equal(s.out.dataset.state,'ready')
  const worker=s.workers[0]
  for(let i=0;i<15;i++){await s.frame(true);s.advance(100)}
  assert.equal(worker.pending.length,1)
  assert.equal(worker.stopped,true)
  assert.equal(s.jobs.length,1)
  worker.finish('stale')
  s.jobs.shift()('latest')
  s.readers.shift().onloadend()
  assert.deepEqual(s.messages,['latest'])
  assert.equal(s.timers.size,0)
  s.advance(50)
  await s.frame()
  assert.equal(s.jobs.length,1)
})

test('A stuck reader and fallback stop output until an explicit retry',async()=>{
  const s=setup()
  s.sink('ready')
  await s.frame(true)
  s.workers[0].finish('delayed')
  s.advance(3000)
  assert.deepEqual(s.messages,['stop'])
  s.sink('off')
  assert.equal(s.out.dataset.state,'error')
  assert.match(s.label.textContent,/Retry/)
  assert.match(s.notices.at(-1),/Press V/)
  s.out.onclick()
  assert.deepEqual(s.messages,['stop','start'])
  s.sink('ready')
  await s.frame(true)
  s.readers.shift().onloadend()
  s.jobs.shift()('abandoned')
  s.workers[1].finish('fresh')
  s.readers.shift().onloadend()
  assert.deepEqual(s.messages,['stop','start','fresh'])
  assert.equal(s.timers.size,0)
})

test('Waiting, stop and disconnect disarm recovery even with a cut outstanding',async()=>{
  for(const state of ['waiting','off','error']){
    const s=setup()
    s.sink('ready')
    await s.frame(true)
    s.sink(state)
    s.advance(10000)
    s.workers[0].finish('late')
    assert.deepEqual(s.messages,[])
    assert.equal(s.jobs.length,0)
    assert.equal(s.out.dataset.state,state)
    assert.equal(s.timers.size,0)
  }
})

test('Slow but responsive encodes can span several replacement cuts',async()=>{
  const s=setup()
  s.sink('ready')
  await s.frame(true)
  const worker=s.workers[0]
  for(let i=0;i<3;i++){
    s.advance(800)
    await s.frame(true)
    worker.finish('old')
  }
  worker.finish('current')
  s.readers.shift().onloadend()
  assert.deepEqual(s.messages,['current'])
  assert.equal(s.jobs.length,0)
  assert.equal(s.timers.size,0)
})

test('A late reader from a previous session cannot delay recovery',async()=>{
  const s=setup()
  s.sink('ready')
  await s.frame(true)
  s.workers[0].finish('old')
  s.sink('waiting')
  s.sink('ready')
  await s.frame(true)
  s.advance(1499)
  s.readers.shift().onloadend()
  s.advance(1)
  assert.equal(s.jobs.length,1)
  assert.deepEqual(s.messages,[])
  s.jobs.shift()(null)
  assert.equal(s.out.dataset.state,'error')
  assert.deepEqual(s.messages,['stop'])
  assert.equal(s.timers.size,0)
})
