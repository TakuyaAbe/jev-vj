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
    webkit?:{messageHandlers?:{audioInput?:Bridge; cameraInput?:Bridge; syphon?:Bridge; fullscreen?:Bridge;
      mixStore?:{postMessage(request:Record<string,string>):Promise<string>}}};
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
// Native PCM already has a sample clock. Keep its bass-dropout protection
// independent of the interpolation used by Web Audio.
const tracker=new BeatTracker({holdThroughBreaks:true});
let previous=silent, level=silent, last=-1, onset=-1;
let engine:AudioEngine|undefined, demo:AudioBuffer|undefined;
let source:'none'|'native'|'browser'|'demo'|'file'='none';
let loading=false, pending:AbortController|undefined;
let connectedAt=-1;
let tappedApp='', lastAudible=-1;
const device=get<HTMLSelectElement>('device');
const audioApp=get<HTMLSelectElement>('audioApp');
const macAudio=get('macAudio'), macAudioHint=get('macAudioHint');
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
  if(tappedApp&&frame.energy>0){
    lastAudible=now();
    if(!macAudioHint.hidden)macAudioHint.hidden=true;
  }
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
  audioApp.disabled=loading;
  macAudio.disabled=loading||!audioApp.value||!!audioApp.selectedOptions[0]?.disabled;
  macAudio.classList.toggle('on',!!tappedApp);
  get('refresh').disabled=loading;
  get('open').disabled=loading;
  get('tabAudio').disabled=loading;
  get('demo').disabled=loading;
  get('start').classList.toggle('on',source==='browser'||source==='native'&&!tappedApp);
  get('demo').classList.toggle('on',source==='demo');
}
function status(s:string) {
  get('status').textContent=s; get('status').title=s;
  get('listen').title='Audio · '+s+' (L)';
  get('listen').classList.toggle('connected',source!=='none');
  buttons();
}
function stop() {
  pending?.abort(); pending=undefined; connectedAt=-1;
  if(source==='native') native?.audioInput?.postMessage('stop');
  tappedApp=''; lastAudible=-1; macAudioHint.hidden=true;
  source='none'; previous=level=silent; last=onset=-1;
  engine?.stop(); tracker.reset(); loading=false;
  status('No input');
}
function devices(list:Device[],picker=device) {
  const apps=picker===audioApp;
  const id=picker.value, previous=picker.selectedOptions[0]?.label;
  picker.replaceChildren();
  if(!apps) picker.add(new Option('Default Input',''));
  for(const item of list) if(item.id) picker.add(new Option(item.label,item.id));
  // Never widen an unavailable app to all audio or a mixer to the default mic.
  if(id&&!list.some(d=>d.id===id)){
    const missing=new Option((previous||'Device').replace(/ · Offline$/,'')+' · Offline',id);
    missing.disabled=true; picker.add(missing);
    if(apps&&tappedApp){
      stop(); notice('Playback app offline. Play audio, then refresh.');
    }
  }
  picker.value=id||(apps?'all':'');
  if(apps)get('appAudio').hidden=picker.length===0;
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
  if(type==='apps'&&native?.audioInput) return devices(value as Device[],audioApp);
  if(source!=='native'||type==='stopped') return;
  if(type==='started'){ loading=false; connectedAt=now(); status(String(value)); }
  if(type==='frame') hardware(value as Levels);
  if(type==='error'){ stop(); notice(String(value)); }
};

async function start(kind:'input'|'demo'|'file'|'tab'|'tap',file?:File) {
  if(loading||kind==='input'&&device.selectedOptions[0]?.disabled) return;
  if(kind==='tap'&&(!native?.audioInput||macAudio.disabled))return;
  stop(); notice(''); loading=true;
  if((kind==='input'||kind==='tap')&&native?.audioInput){
    source='native';
    if(kind==='tap')tappedApp=audioApp.value;
    status(tappedApp?'Connecting Mac Audio…':'Connecting…');
    native.audioInput.postMessage(tappedApp?'tap:'+tappedApp:'start:'+device.value);
    return;
  }
  status('Connecting…');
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
    } else if(kind==='file'&&file){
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
  audioApp.onchange=()=>{
    audioApp.blur();
    if(tappedApp&&tappedApp!==audioApp.value)stop();
    buttons();
  };
  macAudio.onclick=()=>void start('tap');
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
    get('listen').setAttribute('aria-expanded',String(!el.hidden));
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
    const message=tappedApp?'No audio signal. Check System Audio Recording access and retry Mac Audio.':
      'No audio signal. Reconnect the device and restart input.';
    stop(); notice(message);
  }else if(tappedApp&&connectedAt>=0&&t-Math.max(connectedAt,lastAudible)>4&&macAudioHint.hidden){
    macAudioHint.hidden=false;
  }
  const active=source!=='none'&&last>=0&&t-last<.35;
  const v=active?level:silent;
  const beat=active?tracker.info(t):null;
  [v.bass,v.mid,v.high].forEach((lev,j)=>meters[j]!.style.transform='scaleY('+Math.max(.1,lev)+')');
  return {...v,active,onset:active&&t-onset<.05,beat,
    wave:active&&source!=='native'&&engine?.latest?engine.latest.wave:wave,
    spectrum:active&&source!=='native'&&engine?.latest?engine.latest.spectrum:spectrum};
}
