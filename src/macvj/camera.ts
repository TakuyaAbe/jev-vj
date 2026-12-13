import { setLightroomPaused, setLightroomPhoto } from '../plugins/nyuko/lightroom';
import { get, native, notice } from './sound';

type Source = HTMLCanvasElement | HTMLImageElement | HTMLVideoElement;
type Device = {id:string; label:string};
declare global {
  interface Window {
    macvjCamera:(kind:string,value:unknown)=>void|Promise<void>;
  }
}

function download(blob:Blob) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='MacVJ-'+new Date().toISOString().replace(/[:.]/g,'-')+
    (blob.type.startsWith('image/')?'.jpg':blob.type.includes('mp4')?'.mp4':'.webm');
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

export function setupCamera(open:()=>void,refresh:()=>void,play:()=>void) {
  const bridge=native?.cameraInput;
  const lens=get<HTMLSelectElement>('lens'), panel=get('camera');
  const start=get('webcam'), snap=get('shutter'), resume=get('resumeLive'), movie=get('movie');
  const input=get<HTMLInputElement>('photoFile');
  const video=document.createElement('video');
  video.muted=true; video.playsInline=true;
  let live:Source|null=null, photo:Source|null=null, name='';
  let generation=0, enabled=false, requested=false, recording=false;
  let stream:MediaStream|undefined, recorder:MediaRecorder|undefined;

  const state=get('cameraState'), settings=get('cameraSettings');
  settings.onclick=()=>bridge?.postMessage('settings');
  let timer=0;
  function status(text:string,level='idle'){
    state.textContent=text;
    state.dataset.level=level;
    settings.hidden=level!=='denied'||!bridge;
  }
  function waitForFrame(message:string,ms=8000,settingsAvailable=false){
    clearTimeout(timer);
    timer=window.setTimeout(()=>error(message,settingsAvailable),ms);
  }
  function display(){
    // Keep a captured photo available on return, but off the automated reels.
    setLightroomPhoto(enabled?photo??live:null,photo?name:'LIVE');
    refresh();
  }
  function controls(){
    if(live)status(photo?'Still':recording?'Recording':'Live',photo?'idle':'live');
    else if(!requested)status(photo?'Still':'Sample');
    lens.disabled=requested;
    start.classList.toggle('on',requested);
    get('cameraAction').textContent=live?'Stop Camera':requested?'Cancel':'Start Camera';
    snap.disabled=!live;
    resume.hidden=!live||!photo;
    get('resetPhoto').hidden=!photo||requested;
    movie.disabled=!live||(!bridge&&typeof MediaRecorder==='undefined');
    get('rec').textContent=recording?'Stop Recording':'Record';
    movie.classList.toggle('on',recording);
  }
  function devices(list:Device[]){
    const old=lens.value;
    lens.replaceChildren(new Option('Default Camera',''));
    for(const d of list)if(d.id)lens.add(new Option(d.label,d.id));
    if(list.some(d=>d.id===old))lens.value=old;
  }
  async function enumerate(){
    if(bridge){
      try{bridge.postMessage('list')}catch{status('Camera controls unavailable. Restart MacVJ.','error')}
      return;
    }
    try{
      const list=await navigator.mediaDevices?.enumerateDevices();
      devices((list??[]).filter(d=>d.kind==='videoinput').map((d,i)=>({id:d.deviceId,label:d.label||'Camera '+(i+1)})));
    }catch{devices([])}
  }
  function stop(){
    generation++;
    clearTimeout(timer);
    if(requested&&bridge){
      try{bridge.postMessage('stop')}catch{notice('Could not stop camera. Quit MacVJ to close the device.')}
    }
    requested=false;
    if(recorder?.state==='recording')recorder.stop();
    recorder=undefined; recording=false;
    stream?.getTracks().forEach(t=>t.stop());
    stream=undefined; video.srcObject=null; live=null;
    display(); controls();
  }
  function error(text:string,denied=false){
    stop();
    status(text,denied?'denied':'error');
    state.scrollIntoView({block:'nearest'});
    if(bridge&&!denied)void enumerate();
  }
  function receive(source:Source){
    const first=!live;
    live=source;
    if(first){
      clearTimeout(timer);
      photo=null;
      // A camera started from the browser goes on air only when video arrives.
      if(!enabled)open();
      controls();notice('');void enumerate();
      // A paused program otherwise keeps the original Fuji frame indefinitely.
      play();
      display();
    }else if(!photo)setLightroomPhoto(live,'LIVE','frame');
    if(bridge)waitForFrame('Camera preview stalled. Try again.');
  }
  async function frame(data:string){
    if(!requested)return;
    const ticket=generation;
    const img=new Image();
    img.src='data:image/jpeg;base64,'+data;
    try{
      await img.decode();
      if(requested&&ticket===generation)receive(img);
    }catch{
      if(ticket===generation)error('Invalid camera frame. Try another camera.');
    }
  }
  window.macvjCamera=(kind,value)=>{
    if(kind==='devices')devices(value as Device[]);
    else if(kind==='saved')notice('Saved to Pictures/MacVJ/'+String(value));
    else if(kind==='saveError'){notice(String(value));controls()}
    else if(!requested)return;
    else if(kind==='state'&&value==='denied')error('Allow MacVJ in Privacy & Security → Camera.',true);
    else if(kind==='state'&&value==='permission'){
      status('Allow camera access in the macOS prompt…','waiting');
      waitForFrame('No response. Check Privacy & Security → Camera.',60000,true);
    }else if(kind==='state'&&value==='connecting'){
      status('Waiting for video…','waiting');
      waitForFrame('No video. Check your camera connection.');
    }
    else if(kind==='frame')return frame(String(value));
    else if(kind==='recording'){recording=!!value;controls()}
    else if(kind==='error')error(String(value));
  };

  async function begin(){
    // While the deck is warming up, the renderer also fills preview tiles.
    if(!window.macvjReady)return;
    const ticket=++generation;
    requested=true;notice('');controls();
    try{
      if(bridge){
        status('Starting camera…','waiting');
        waitForFrame('No response from MacVJ. Restart the app.');
        return bridge.postMessage('start:'+lens.value);
      }
      if(!navigator.mediaDevices?.getUserMedia){
        error('Camera unavailable here. Use MacVJ.app, HTTPS or localhost.');return;
      }
      status('Waiting for camera access…','waiting');
      waitForFrame('No response. Check camera access for this page.',60000);
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{
        deviceId:lens.value?{exact:lens.value}:undefined,width:{ideal:1280},height:{ideal:720},
      }});
      if(ticket!==generation){media.getTracks().forEach(t=>t.stop());return}
      stream=media;
      status('Waiting for video…','waiting');
      waitForFrame('No video. Check your camera connection.');
      media.getVideoTracks()[0]!.onended=()=>{
        if(ticket===generation)error('Camera disconnected.');
      };
      video.srcObject=media;
      await video.play();
      if(ticket===generation)receive(video);
    }catch(e){
      if(ticket!==generation)return;
      const reason=e instanceof Error?e.name:'';
      if(reason==='NotAllowedError')error('Camera blocked. Allow access in browser settings.');
      else if(reason==='NotFoundError'||reason==='OverconstrainedError')error('No camera found. Check the connection.');
      else if(reason==='NotReadableError')error('Camera unavailable or in use.');
      else error('Could not start camera. '+reason);
    }
  }
  function capture(){
    if(!live)return;
    const still=document.createElement('canvas');
    still.width=live instanceof HTMLVideoElement?live.videoWidth:live.width;
    still.height=live instanceof HTMLVideoElement?live.videoHeight:live.height;
    if(!still.width||!still.height)return;
    still.getContext('2d')!.drawImage(live,0,0);
    photo=still;
    name='CAM_'+new Date().toTimeString().slice(0,8).replaceAll(':','')+'.JPG';
    display();controls();
    if(bridge)bridge.postMessage('save:'+still.toDataURL('image/jpeg',.95).split(',')[1]!);
    else still.toBlob(blob=>blob?download(blob):notice('Could not save photo.'),'image/jpeg',.95);
  }
  function record(){
    if(!live)return;
    if(bridge){
      movie.disabled=true;
      bridge.postMessage(recording?'finish':'record');
      return;
    }
    if(recorder?.state==='recording'){recorder.stop();return}
    if(!stream)return;
    try{
      const chunks:Blob[]=[];
      const clip=new MediaRecorder(stream);
      clip.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      clip.onstop=()=>{
        if(recorder===clip){recording=false;controls()}
        if(chunks.length)download(new Blob(chunks,{type:chunks[0]!.type}));
      };
      clip.onerror=()=>notice('Recording failed.');
      clip.start(1000);
      recorder=clip;recording=true;controls();
    }catch{notice('Recording unavailable in this browser.')}
  }
  async function importPhoto(file:File){
    if(!window.macvjReady)return;
    const ticket=generation;
    const img=new Image(), url=URL.createObjectURL(file);
    try {
      img.src=url;
      await img.decode();
      if(ticket!==generation)return;
      stop();open();photo=img;name=file.name;
      notice('');display();controls();
    }catch{notice('Could not open photo. Choose a JPEG or PNG.')}
    finally{URL.revokeObjectURL(url)}
  }

  lens.onchange=()=>lens.blur();
  start.onclick=()=>{if(!panel.hidden)requested?stop():void begin()};
  navigator.mediaDevices?.addEventListener('devicechange',()=>{if(enabled&&!requested&&!bridge)void enumerate()});
  snap.onclick=capture;
  movie.onclick=record;
  resume.onclick=get('resetPhoto').onclick=()=>{photo=null;display();controls()};
  get('imageOpen').onclick=()=>{document.body.dataset.picker='image';input.click()};
  input.onchange=()=>{
    const file=input.files?.[0];input.value='';
    if(file)void importPhoto(file);
  };
  window.addEventListener('drop',e=>{
    const file=e.dataTransfer?.files[0];
    if(file?.type.startsWith('image/')){e.preventDefault();void importPhoto(file)}
  });
  window.addEventListener('pagehide',stop);
  return {
    setPaused:setLightroomPaused,
    show(on:boolean,browsing:boolean){
      const visible=on||browsing;
      const opening=visible&&panel.hidden;
      panel.hidden=!visible;
      if(enabled!==on){
        enabled=on;
        if(on)display();
        else stop();
      }else if(!visible&&requested)stop();
      if(opening){controls();void enumerate()}
    },
    key({key,code}:KeyboardEvent){
      // Prefer the printed symbol on JIS keyboards ("]" is Backslash).
      if(key==='[')start.click();
      else if(key===']')snap.click();
      else if(key==='\\'||key==='¥'||code==='IntlYen')movie.click();
      else return false;
      return true;
    },
  };
}
