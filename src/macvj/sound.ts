import { AudioEngine } from '../audio';
import { BeatTracker } from '../beat';
import { renderDemoTrack } from '../demo-track';
import type { FrameFeatures } from '../types';

interface Bridge { postMessage(body:string):void }
interface Levels { energy:number; sub:number; bass:number; mid:number; high:number }
type Device={id:string; label:string};
export type Sink='waiting'|'ready'|'off'|'error';
declare global {
  interface Window {
    webkit?:{messageHandlers?:{audioInput?:Bridge; cameraInput?:Bridge; syphon?:Bridge; fullscreen?:Bridge}};
    macvjInput:(type:string,value:unknown)=>void;
    macvjSink:(s:Sink)=>void;
    macvjTick?:()=>void;
    macvjReady:boolean;
  }
}
export const native=window.webkit?.messageHandlers;
export const get=<E extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as E;
export function notice(text:string) {
  const el=get('message'); el.textContent=text; el.hidden=!text;
}
const silent={energy:0,bass:0,mid:0,sub:0,high:0};
const wave=new Float32Array(2048), spectrum=new Uint8Array(1024);
const tracker=new BeatTracker();
let previous=silent, level=silent, last=-1, onset=-1;
let engine:AudioEngine|undefined, demo:AudioBuffer|undefined;
let source:'none'|'native'|'browser'|'demo'|'file'='none';
let loading=false, pending:AbortController|undefined;
let connectedAt=-1;
const device=get<HTMLSelectElement>('device');
const seek=get<HTMLInputElement>('seek'),scrub=get('scrub');
let dragging=false;
const clock=(seconds:number)=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
const meters=document.querySelectorAll<HTMLElement>('#meter i');
const now=()=>performance.now()/1000;

function meter(f:FrameFeatures) {
  const t=now();
  last=t;
  if(f.onset) onset=t;
  if(source==='native') tracker.push({...f,t});
  else tracker.pushTimed({t,flux:f.flux,bassFlux:f.bassFlux});
  level={energy:f.rawRms,bass:f.bass,sub:f.sub,mid:f.mid,high:f.high};
}
function hardware(frame:Levels) {
  // InputMeter reports a 52 dB display range. Restore relative amplitude
  // before measuring an attack. A small hat rising out of silence should
  // not compete with the downbeat of a loud kick.
  const amplitude=(value:number)=>10**((value-1)*52/20);
  const rise=(key:keyof Levels)=>Math.max(0,amplitude(frame[key])-amplitude(previous[key]));
  const bassFlux=rise('bass')+rise('sub'), flux=bassFlux+rise('mid')+rise('high');
  meter({...frame,t:now(),rms:frame.energy,rawRms:frame.energy,centroid:0,lowmid:frame.mid,flux,bassFlux,
    onset:flux>.095&&now()-onset>.09,wave,spectrum});
  previous=frame;
}
function buttons() {
  if(source!=='file'){scrub.hidden=true;dragging=false}
  get('mute').disabled=source!=='file'&&source!=='demo';
  get('stop').disabled=source==='none'&&!loading;
  get('start').disabled=loading||!!device.selectedOptions[0]?.disabled;
  device.disabled=loading;
  get('refresh').disabled=loading;
  get('open').disabled=loading;
  get('tabAudio').disabled=loading;
  get('demo').disabled=loading;
  get('start').classList.toggle('on',source==='browser'||source==='native');
  get('demo').classList.toggle('on',source==='demo');
}
function status(s:string) {
  get('status').textContent=s; get('status').title=s;
  buttons();
}
function stop() {
  pending?.abort(); pending=undefined; connectedAt=-1;
  if(source==='native') native?.audioInput?.postMessage('stop');
  source='none'; previous=level=silent; last=onset=-1;
  engine?.stop(); tracker.reset(); loading=false;
  status('No input');
}
function devices(list:Device[]) {
  const id=device.value, previous=device.selectedOptions[0]?.label;
  device.replaceChildren(new Option('Default Input',''));
  for(const item of list) if(item.id) device.add(new Option(item.label,item.id));
  // Never silently substitute the built-in microphone for a missing mixer.
  if(id&&!list.some(d=>d.id===id)){
    const missing=new Option((previous||'Device').replace(/ · Offline$/,'')+' · Offline',id);
    missing.disabled=true; device.add(missing);
  }
  device.value=id;
  buttons();
}
async function refresh() {
  if(native?.audioInput) return native.audioInput.postMessage('list');
  if(!navigator.mediaDevices?.enumerateDevices) return;
  try {devices((await AudioEngine.inputDevices()).map(d=>({id:d.deviceId,label:d.label})))}
  catch {notice('Check microphone access to list devices.')}
}
window.macvjInput=(type,value)=>{
  if(type==='devices') return devices(value as Device[]);
  if(source!=='native'||type==='stopped') return;
  if(type==='started'){ loading=false; connectedAt=now(); status(String(value)); }
  if(type==='frame') hardware(value as Levels);
  if(type==='error'){ stop(); notice(String(value)); }
};

async function start(kind:'input'|'demo'|'file'|'tab',file?:File) {
  if(loading||kind==='input'&&device.selectedOptions[0]?.disabled) return;
  stop(); notice(''); loading=true;
  status('Connecting…');
  if(kind==='input'&&native?.audioInput){
    source='native'; native.audioInput.postMessage('start:'+device.value);
    return;
  }
  pending=new AbortController();
  const {signal}=pending;
  try {
    const a=engine??=new AudioEngine();
    a.onFrame=meter; a.onEnded=stop;
    if(kind==='tab'){
      await a.startSystemAudio(signal,true);
      if(signal.aborted)return;
      connectedAt=now();
      source='browser';status('Shared Audio');
      return;
    }
    await a.resume();
    if(signal.aborted) return;
    if(kind==='input'){
      await a.startMic(device.value||undefined,signal);
      if(signal.aborted) return;
      connectedAt=now();
      source='browser'; status(device.selectedOptions[0]?.text??'External Input');
      void refresh();
    } else if(kind==='demo'){
      await a.playBuffer(demo??=renderDemoTrack(a.ctx.sampleRate),'demo',0,signal);
      if(signal.aborted) return;
      source=kind; status('Demo');
    } else if(file){
      await a.streamFile(file,signal);
      if(signal.aborted) return;
      source=kind; status(file.name);
    }
  } catch(e) {
    if(!signal.aborted){
      stop(); notice(kind==='tab'?'Choose the music tab and enable Share tab audio.':'Audio failed. Check permission or format. '+String(e));
    }
  } finally {if(!signal.aborted){pending=undefined; loading=false; buttons()}}
}
export function setupSound() {
  device.onchange=()=>{device.blur(); buttons()};
  const file=get<HTMLInputElement>('file');
  seek.oninput=()=>{dragging=true;get('atTime').textContent=clock(seek.valueAsNumber)};
  seek.onchange=()=>{
    dragging=false;
    if(source!=='file'||!engine)return;
    tracker.reset();last=onset=-1;
    void engine.seek(seek.valueAsNumber);
    seek.blur();
  };
  seek.onpointercancel=()=>{dragging=false};
  get('listen').onclick=()=>{
    const el=get('sources'); el.hidden=!el.hidden;
    get('listen').classList.toggle('on',!el.hidden);
    if(!el.hidden) void refresh();
  };
  get('refresh').onclick=()=>void refresh();
  get('start').onclick=()=>void start('input');
  get('demo').onclick=()=>void start('demo');
  const share=get('tabAudio');
  share.hidden=!!native?.audioInput||typeof navigator.mediaDevices?.getDisplayMedia!=='function';
  share.onclick=()=>void start('tab');
  get('open').onclick=()=>{document.body.dataset.picker='audio';file.click()};
  file.onchange=()=>{
    const f=file.files?.[0];file.value='';
    if(f) void start('file',f);
  };
  get('stop').onclick=stop;
  get('mute').onclick=()=>{
    if(!engine)return;
    engine.muted=!engine.muted;
    get('mute').classList.toggle('on',engine.muted);
  };
  window.addEventListener('dragover',e=>e.preventDefault());
  window.addEventListener('drop',e=>{
    e.preventDefault();
    const f=e.dataTransfer?.files[0];
    if(f&&!f.type.startsWith('image/'))void start('file',f);
  });
  window.addEventListener('pagehide',stop);
  buttons();
}

export function readSound(t:number) {
  if(source==='file'&&engine?.duration){
    scrub.hidden=get('sources').hidden;
    if(!scrub.hidden&&!dragging){
      seek.max=String(engine.duration);
      seek.valueAsNumber=engine.position();
      get('atTime').textContent=clock(engine.position());
      get('endTime').textContent=clock(engine.duration);
    }
  }
  if(connectedAt>=0&&t-Math.max(connectedAt,last)>3){
    stop(); notice('No audio signal. Reconnect the device and restart input.');
  }
  const active=source!=='none'&&last>=0&&t-last<.35;
  const v=active?level:silent;
  const beat=active?tracker.info(t):null;
  [v.bass,v.mid,v.high].forEach((lev,j)=>meters[j]!.style.transform='scaleY('+Math.max(.1,lev)+')');
  return {...v,active,onset:active&&t-onset<.05,beat,
    wave:active&&source!=='native'&&engine?.latest?engine.latest.wave:wave,
    spectrum:active&&source!=='native'&&engine?.latest?engine.latest.spectrum:spectrum};
}
