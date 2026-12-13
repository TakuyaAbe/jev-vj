import type {BeatInfo} from '../types';

interface Signal {
  active:boolean; energy:number; bass:number; sub:number; mid:number;
  beat:BeatInfo|null;
}
export const speeds=[0,1,2,.5] as const;
const approach=(v:number,target:number,dt:number,seconds:number)=>v+(target-v)*(1-Math.exp(-dt/seconds));

// Only the continuous controls feed this envelope. Metering, beat detection,
// onsets and Flow must still see the unfiltered 50 Hz input.
type Bands=Pick<Signal,'energy'|'sub'|'bass'|'mid'> & {high:number};
const bands=['energy','sub','bass','mid','high'] as const;
export class MotionLevels {
  private target:Bands={energy:0,sub:0,bass:0,mid:0,high:0};
  private value={...this.target};
  tick(input:Bands,dt:number){
    for(const key of bands){
      const low=key==='sub'||key==='bass';
      const rising=input[key]>this.target[key];
      const seconds=low?(rising?.045:.12):(rising?.022:.07);
      this.target[key]=approach(this.target[key],input[key],dt,seconds);
      this.value[key]=approach(this.value[key],this.target[key],dt,low?.028:.016);
    }
    return this.value;
  }
}

// At a boundary 63.9999999999 and 64 must select the same scene. Restrict
// rounding to floating-point residue so the detector can still slew the grid.
function snapBeat(value:number){
  const whole=Math.round(value);
  return Math.abs(value-whole)<1e-8?whole:value;
}

// Two clocks. The real beat drives kicks, meters and drums. The score advances
// in complete 16-beat figures, played over 2, 4 or 8 bars of the real beat.
export class Phrasing {
  bpm=128;
  mode=0;
  sync:'Tap'|'Listen'|'Sync'|'Hold'='Listen';
  speed=1;
  private base=128;
  private grid=0;
  private pending=0;
  private votes=0;
  private fast=0;
  private slow=0;
  private heard=0;
  private lost=0;
  private disconnected=0;
  private decision=1;

  private listen(s:Signal,dt:number){
    const level=s.energy*.4+s.bass*.34+s.sub*.16+s.mid*.1;
    const valid=s.active&&level>.008;
    if(valid)this.heard+=dt;
    this.lost=valid?0:this.lost+dt;
    if(!s.active){
      this.fast=this.slow=this.heard=0;
      this.decision=1;
      return;
    }
    this.fast=approach(this.fast,level,dt,.72);
    this.slow=approach(this.slow,level,dt,11);
    if(this.heard<4){this.slow=this.fast;this.decision=1;return}
    const delta=(this.fast-this.slow)/Math.max(.12,this.slow);
    // Hysteresis avoids hunting around the baseline on a steady kick.
    if(delta>.21||this.fast>.76)this.decision=2;
    else if(delta<-.27||this.fast<.075)this.decision=.5;
    else if(Math.abs(delta)<.105&&this.fast<.69)this.decision=1;
  }

  private follow(s:Signal,dt:number){
    const beat=s.beat;
    this.disconnected=s.active?0:this.disconnected+dt;
    if(this.disconnected>=3)this.base=128;
    if(!s.active||!beat?.locked||beat.bpm<65||beat.bpm>190||this.lost>.45){
      this.votes=0;
      return false;
    }
    const target=beat.bpm;
    const jump=Math.abs(target-this.base)/this.base;
    if(jump>.055){
      if(Math.abs(target-this.pending)>3){this.votes=0;this.pending=target}
      this.votes+=dt;
      // Require several consistent estimates before accepting a half/double
      // tempo error as a real change. Hold the last grid through a breakdown.
      if(this.votes<(jump>.32?1.6:.56))return false;
      this.base=target;
    }else this.base=approach(this.base,target,dt,.32);
    this.votes=0;
    return true;
  }
  get label(){return (this.mode?'':'Flow ')+(this.speed===.5?'½':this.speed)+'×'}
  get beat(){return this.grid}
  // During acquisition an onset is a useful trigger. Once there is a
  // clock, keep the kick pulse on it. Hats and snares still have their own
  // onset, high and mid channels for detail within the beat.
  pulse(onset:boolean){
    return this.sync==='Listen'&&onset?1:Math.exp(-5*(this.grid%1));
  }
  private choose(){
    this.speed=speeds[this.mode]||this.decision;
  }
  cycle(){
    this.mode=(this.mode+1)%speeds.length;
    this.choose();
  }
  start(beat=0){
    this.grid=beat;
    this.choose();
  }
  tap(){this.grid=Math.round(this.grid)}
  tick(s:Signal,dt:number,manual:number,phase:number,paused:boolean,cut:boolean,resumeBeat=0){
    this.listen(s,dt);
    const locked=this.follow(s,dt);
    this.bpm=manual||this.base;
    this.sync=manual?'Tap':locked?'Sync':s.active&&(this.sync==='Sync'||this.sync==='Hold')?'Hold':'Listen';
    if(cut)this.start(resumeBeat);
    if(paused||cut)return {music:0,score:0};
    let music=dt*this.bpm/60;
    if(locked&&!manual){
      const drift=s.beat!.beatPhase-(this.grid+music);
      music+=Math.max(-music*.8,(drift-Math.round(drift))*Math.min(.45,dt*4));
    }
    this.grid=snapBeat(this.grid+music);
    let score=snapBeat(phase+music*this.speed)-phase;
    const remaining=16-phase%16;
    if(score>=remaining){
      const rest=music-remaining/this.speed;
      this.choose();
      score=remaining+snapBeat(Math.max(0,rest)*this.speed);
    }
    return {music,score};
  }
}
