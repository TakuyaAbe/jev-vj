import { setLightroomPhoto } from '../plugins/nyuko/lightroom';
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

export function setupCamera(open:()=>void,refresh:()=>void) {
  const bridge=native?.cameraInput;
  const lens=get<HTMLSelectElement>('lens'), panel=get('camera');
  const start=get('webcam'), snap=get('shutter'), resume=get('resumeLive'), movie=get('movie');
  const input=get<HTMLInputElement>('photoFile');
  const video=document.createElement('video');
  video.muted=true; video.playsInline=true;
  let live:Source|null=null, photo:Source|null=null, name='';
  let generation=0, enabled=false, requested=false, recording=false;
  let stream:MediaStream|undefined, recorder:MediaRecorder|undefined;

  function display(){
    // Keep a captured photo available on return, but off the automated reels.
    setLightroomPhoto(enabled?photo??live:null,photo?name:'LIVE');
    refresh();
  }
  function controls(){
    lens.disabled=requested;
    start.classList.toggle('on',requested);
    get('cameraAction').textContent=live?'カメラ停止':requested?'接続を中止':'カメラ開始';
    snap.disabled=!live;
    resume.hidden=!live||!photo;
    get('resetPhoto').hidden=!photo||requested;
    movie.disabled=!live||(!bridge&&typeof MediaRecorder==='undefined');
    get('rec').textContent=recording?'録画停止':'録画';
    movie.classList.toggle('on',recording);
  }
  function devices(list:Device[]){
    const old=lens.value;
    lens.replaceChildren(new Option('既定のカメラ',''));
    for(const d of list)if(d.id)lens.add(new Option(d.label,d.id));
    if(list.some(d=>d.id===old))lens.value=old;
  }
  async function enumerate(){
    if(bridge)return bridge.postMessage('list');
    try{
      const list=await navigator.mediaDevices?.enumerateDevices();
      devices((list??[]).filter(d=>d.kind==='videoinput').map((d,i)=>({id:d.deviceId,label:d.label||'カメラ '+(i+1)})));
    }catch{devices([])}
  }
  function stop(){
    generation++;
    if(requested)bridge?.postMessage('stop');
    requested=false;
    if(recorder?.state==='recording')recorder.stop();
    recorder=undefined; recording=false;
    stream?.getTracks().forEach(t=>t.stop());
    stream=undefined; video.srcObject=null; live=null;
    display(); controls();
  }
  function error(text:string){stop();notice(text)}
  function receive(source:Source){
    const first=!live;
    live=source;
    if(first){photo=null;controls();notice('');void enumerate()}
    if(!photo)setLightroomPhoto(live,'LIVE');
  }
  async function frame(data:string){
    if(!requested)return;
    const ticket=generation;
    const img=new Image();
    img.src='data:image/jpeg;base64,'+data;
    try{
      await img.decode();
      if(requested&&ticket===generation)receive(img);
    }catch{ /* An incomplete frame can be dropped. */ }
  }
  window.macvjCamera=(kind,value)=>{
    if(kind==='devices')devices(value as Device[]);
    else if(kind==='saved')notice('ピクチャ / MacVJ に保存しました　'+String(value));
    else if(kind==='saveError'){notice(String(value));controls()}
    else if(!requested)return;
    else if(kind==='frame')return frame(String(value));
    else if(kind==='recording'){recording=!!value;controls()}
    else if(kind==='error')error(String(value));
  };

  async function begin(){
    const ticket=++generation;
    requested=true;notice('');controls();
    if(bridge)return bridge.postMessage('start:'+lens.value);
    try{
      const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{
        deviceId:lens.value?{exact:lens.value}:undefined,width:{ideal:1280},height:{ideal:720},
      }});
      if(ticket!==generation){media.getTracks().forEach(t=>t.stop());return}
      stream=media;
      media.getVideoTracks()[0]!.onended=()=>{
        if(ticket===generation)error('カメラの接続が切れました。');
      };
      video.srcObject=media;
      await video.play();
      if(ticket===generation)receive(video);
    }catch{
      if(ticket===generation)error('カメラを開始できません。機器の接続とカメラの使用許可を確認してください。');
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
    else still.toBlob(blob=>blob?download(blob):notice('写真を保存できません。'),'image/jpeg',.95);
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
      clip.onerror=()=>notice('録画に失敗しました。');
      clip.start(1000);
      recorder=clip;recording=true;controls();
    }catch{notice('このブラウザでは録画できません。')}
  }
  async function importPhoto(file:File){
    const ticket=generation;
    const img=new Image(), url=URL.createObjectURL(file);
    try {
      img.src=url;
      await img.decode();
      if(ticket!==generation)return;
      stop();open();photo=img;name=file.name;
      notice('');display();controls();
    }catch{notice('写真を開けません。JPEGやPNGを選んでください。')}
    finally{URL.revokeObjectURL(url)}
  }

  lens.onchange=()=>lens.blur();
  start.onclick=()=>requested?stop():void begin();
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
    show(on:boolean){
      if(enabled===on)return;
      enabled=on;panel.hidden=!on;
      if(!on){stop();return}
      display();controls();void enumerate();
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
