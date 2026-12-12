// node --experimental-strip-types video/macvj-phrasing-test.mjs
// Deterministic score and detector tests. No media devices or wall-clock waits.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BeatTracker } from '../src/beat.ts'
import { Phrasing } from '../src/macvj/phrasing.ts'

const hz=50, dt=1/hz
const signal=(level,beat=null)=>({active:true,energy:level,bass:level,sub:level,mid:level,beat})
const off={...signal(0),active:false}
const estimate=(bpm,locked=true)=>signal(.3,{bpm,locked,beatPhase:0})
const close=(actual,want,tol=1e-9)=>{
  assert.ok(Math.abs(actual-want)<=tol,`${actual} should be within ${tol} of ${want}`)
}

function advance(p,s,seconds,phase=0,manual=0){
  for(let i=0;i<Math.round(seconds*hz);i++){
    const step=p.tick(s,dt,manual,phase,false,false)
    assert.ok(step.music>0&&step.score>0)
    phase+=step.score
  }
  return phase
}

test('An hour without audio plays 120 complete 64-beat scenes at 128 BPM',()=>{
  for(const source of [off,signal(0)]){
    const p=new Phrasing()
    let phase=0
    for(let scene=1;scene<=120;scene++){
      phase=advance(p,source,30,phase)
      close(phase,scene*64,1e-6)
      close(p.beat,phase)
      assert.equal(p.speed,1)
      assert.equal(p.bpm,128)
    }
  }
})

test('The cut belongs to the first frame on the boundary at common video rates',()=>{
  for(const fps of [8,24,25,30,50,60,90,120,240]){
    const p=new Phrasing()
    let phase=0
    for(let s=1;s<=120;s++){
      for(let frame=0;frame<30*fps;frame++)phase+=p.tick(off,1/fps,0,phase,false,false).score
      assert.equal(phase,s*64, `${fps} fps, boundary ${s}`)
      assert.equal(p.beat,phase)
    }
  }
})

test('A bookmarked cut resumes between kicks and a fresh cut retriggers',()=>{
  const p=new Phrasing()
  p.tick(off,.125,0,28,false,false)
  const saved=p.beat
  assert.ok(saved>0&&saved<1)
  p.tick(off,.125,0,0,false,true)
  assert.equal(p.beat,0)
  assert.deepEqual(p.tick(off,.02,0,28,false,true,saved),{music:0,score:0})
  assert.equal(p.beat,saved)
})

test('Offbeat drum hits stay off the primary pulse once the grid is locked',()=>{
  const p=new Phrasing()
  assert.equal(p.pulse(true),1)
  const input=estimate(120)
  p.tick(input,.1,0,0,false,true)
  assert.equal(p.sync,'Listen')
  advance(p,input,1)
  assert.equal(p.sync,'Sync')
  const t=p.tick(input,.08,0,0,false,false)
  assert(t.music>0)
  assert.equal(p.pulse(true),p.pulse(false))
  p.tick(off,.02,0,0,false,false)
  assert.equal(p.sync,'Listen')
  assert.equal(p.pulse(true),1)
})

test('Flow reads strength over time and retimes only at 16-beat boundaries',()=>{
  const p=new Phrasing()
  let phase=advance(p,signal(.23),5)
  const before=p.beat
  const changes=[]
  for(const [level,seconds] of [[.94,4],[.025,14]]){
    for(let i=0;i<seconds*hz;i++){
      const speed=p.speed
      const {music,score}=p.tick(signal(level),dt,0,phase,false,false)
      close(music,128*dt/60)
      if(speed!==p.speed){
        const boundary=16*(1+Math.floor(phase/16))
        assert.ok(phase+score>=boundary)
        // Any overshoot in this video frame runs at the new speed.
        close((boundary-phase)/speed+(phase+score-boundary)/p.speed,music)
        changes.push([boundary,p.speed])
      }else close(score,music*speed)
      phase+=score
    }
  }
  assert.deepEqual(changes,[[16,2],[32,.5]])
  close(p.beat-before,18*128/60)
})

test('P snaps only the music grid, Shift+P cycles pace independently and O releases tempo',()=>{
  const p=new Phrasing()
  const input=estimate(150)
  let phase=advance(p,input,5)
  const nearest=Math.round(p.beat)
  p.tap()
  assert.equal(p.beat,nearest)
  for(const speed of [1,2,.5,1]){
    p.cycle()
    const step=p.tick(input,.1,90,phase,false,false)
    close(step.music,.15)
    close(step.score,.15*speed)
    assert.equal(p.bpm,90)
    assert.equal(p.speed,speed)
    phase+=step.score
  }
  assert.equal(p.mode,0)
  p.tick(input,dt,0,phase,false,false)
  close(p.bpm,150)
  const held=p.beat
  assert.deepEqual(p.tick(input,dt,0,phase,true,false),{music:0,score:0})
  assert.equal(p.beat,held)
  assert.deepEqual(p.tick(input,dt,0,0,false,true),{music:0,score:0})
  assert.equal(p.beat,0)
})

test('A fixed pace ignores dynamics, returning to Flow recalls the latest intensity',()=>{
  const p=new Phrasing()
  p.cycle()
  const phase=advance(p,signal(.9),10)
  close(phase,p.beat)
  assert.equal(p.speed,1)
  p.cycle()
  p.cycle()
  assert.equal(p.speed,.5)
  p.cycle()
  assert.equal(p.speed,2)
  assert.equal(p.mode,0)
  close(p.beat,phase)
})

test('An unlock discards partial tempo votes and octave jumps need longer confirmation',()=>{
  const p=new Phrasing()
  advance(p,estimate(160),.4)
  advance(p,estimate(160,false),5)
  advance(p,estimate(160),.2)
  assert.equal(p.bpm,128)
  advance(p,estimate(160),.6)
  close(p.bpm,160)
  advance(p,estimate(80),1.4)
  close(p.bpm,160)
  advance(p,estimate(80),.4)
  close(p.bpm,80)
})

test('Cutting just before an incoming kick cannot jump back to the end of the previous scene',()=>{
  const p=new Phrasing()
  const ahead=signal(.31,{bpm:128,locked:true,beatPhase:.98})
  advance(p,signal(.31),3)
  assert.deepEqual(p.tick(ahead,dt,0,0,false,true),{music:0,score:0})
  const step=p.tick(ahead,dt,0,0,false,false)
  assert.ok(step.score>0&&step.score<.1)
  close(p.beat,step.music)
})

test('Missing frames keep the last tempo for three seconds, then restore 128',()=>{
  const p=new Phrasing()
  advance(p,estimate(150),2)
  close(p.bpm,150)
  advance(p,off,2.98)
  close(p.bpm,150)
  advance(p,off,.06)
  close(p.bpm,128)
  advance(p,estimate(120),2)
  close(p.bpm,120)
})

test('A 24 ms WebKit timer does not turn a 121 BPM record into 145 BPM',()=>{
  const tracker=new BeatTracker()
  for(const interval of [.024,.02]){
    tracker.reset()
    for(let i=0;i<12/interval;i++){
      const t=i*interval,beat=t*121/60
      const attack=Math.exp(-900*(beat-Math.round(beat))**2)
      tracker.pushTimed({t,flux:attack,bassFlux:.4*attack})
    }
    assert.ok(tracker.locked)
    close(tracker.bpm,121,1)
    tracker.pushTimed({t:18,flux:0,bassFlux:0})
    assert.equal(tracker.locked,false)
  }
})

test('FFT tracking keeps the kick phase through a break with louder offbeat hats',()=>{
  const tracker=new BeatTracker(),p=new Phrasing()
  let phase=0
  for(let i=0;i<30*hz;i++){
    const t=i/hz,beat=t*2
    const kick=i%25===0&&(t<12||t>=24)
    const hat=i%25===12
    tracker.pushTimed({t,flux:kick?.4:hat?.8:.01,bassFlux:kick?.25:hat?.01:0})
    phase+=p.tick(signal(.4,tracker.info(t)),dt,0,phase,false,false).score
    if(kick&&t>=24) {
      close(p.bpm,120,1)
      close(p.beat-beat,Math.round(p.beat-beat),.1)
    }
  }
})

// Feed actual flux samples to BeatTracker. Accenting every fourth kick
// exercises the downbeat comb while non-integral periods shift across samples.
test('50 Hz kick trains survive a silent breakdown and a tempo change',t=>{
  const tracker=new BeatTracker(),p=new Phrasing()
  let time=0,phase=0,previous=0
  function play(bpm,seconds){
    let worst=0
    for(let i=0;i<seconds*hz;i++){
      const beats=i*bpm/(60*hz)
      const distance=Math.abs(beats-Math.round(beats))
      const peak=Math.round(beats)%4===0 ? .88 : .615
      const level=bpm ? .09+peak*Math.exp(-13*distance) : 0
      const rise=Math.max(0,level-previous)
      tracker.push({t:time,flux:3*rise,bassFlux:2*rise})
      const input=signal(level,tracker.info(time))
      const step=p.tick(input,dt,0,phase,false,false)
      assert.ok(step.music>0&&step.score>0)
      phase+=step.score
      previous=level
      time+=dt
      if(bpm&&i>=(seconds-3)*hz){
        const error=p.beat-beats
        worst=Math.max(worst,Math.abs(error-Math.round(error)))
        assert.ok(input.beat.locked)
        close(input.beat.bpm,bpm,1)
        close(p.bpm,bpm,1)
      }
    }
    if(bpm){
      assert.ok(worst<.09,`Worst error at ${bpm} BPM was ${worst} beats`)
      t.diagnostic(`${bpm} BPM, estimated ${p.bpm.toFixed(2)}, peak phase error ${worst.toFixed(3)} beats over the last 3 s`)
    }
  }
  play(120,15)
  play(0,5)
  close(p.bpm,120,1)
  assert.equal(p.speed,.5)
  play(150,18)
  play(98,19)
  assert.equal(p.speed,1)
})
