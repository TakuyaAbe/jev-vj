import JpegWorker from './jpeg.worker?worker&inline';
import {get,native,notice,type Sink} from './sound';

// Only the program canvas leaves this view. Neither the cue panel nor the
// mouse, the device list, or any other macOS window is part of that canvas.
export function output(canvas:HTMLCanvasElement) {
  const btn=get('out'), bridge=native?.syphon;
  let state:Sink='off', next=0;
  let revision=0,retired=0,watchdog:number|undefined,stalled=false;
  let worker:Worker|undefined,workerFailed=false,inFlight=false;
  let waiting:{ticket:number;frame:ImageBitmap}|undefined;
  function complete(){
    clearTimeout(watchdog);
    watchdog=undefined;
  }
  // Start once per pending delivery. Repeated cuts replace the image without
  // extending the deadline of a stuck encoder. Real completions show progress.
  function watch(){
    clearTimeout(watchdog);
    watchdog=window.setTimeout(recover,1500);
  }
  function post(message:string){
    try{bridge?.postMessage(message)}
    catch{stalled=true;window.macvjSink('error')}
  }
  function recover(){
    if(state!=='ready')return;
    if(worker)return fallback();
    stalled=true;
    window.macvjSink('error');
    post('stop');
  }
  function current(ticket:number){
    if(ticket===revision)return true;
    // Superseded work is still progress, unless it predates a reset.
    if(ticket>retired&&watchdog!==undefined)watch();
    return false;
  }
  function publish(ticket:number,blob:Blob|null){
    if(!current(ticket))return;
    if(!blob)return recover();
    const reader=new FileReader();
    reader.onloadend=()=>{
      if(!current(ticket))return;
      if(typeof reader.result!=='string')return recover();
      complete();
      post(reader.result.slice(reader.result.indexOf(',')+1));
    };
    reader.readAsDataURL(blob);
  }
  function resetEncoder(){
    retired=++revision;complete();inFlight=false;
    waiting?.frame.close();waiting=undefined;
    worker?.terminate();worker=undefined;
  }
  function fallback(){
    resetEncoder();workerFailed=true;
    if(state==='ready')encode();
  }
  function dispatch(){
    if(inFlight||!waiting||!worker)return;
    inFlight=true;
    try{
      worker.postMessage(waiting,[waiting.frame]);
      waiting=undefined;
    }catch{fallback()}
  }
  function startEncoder(){
    if(workerFailed||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||
       typeof createImageBitmap==='undefined')return;
    try{
      const encoder=worker=new JpegWorker();
      const failed=(e:Event)=>{
        e.preventDefault();
        if(encoder===worker)fallback();
      };
      encoder.onerror=failed;
      encoder.onmessageerror=failed;
      encoder.onmessage=({data})=>{
        if(encoder!==worker)return;
        inFlight=false;
        if(!data.blob)return fallback();
        publish(data.ticket,data.blob);
        dispatch();
      };
    }catch{resetEncoder();workerFailed=true}
  }
  // Snapshot on the cut, without a synchronous toDataURL readback. Maintain
  // one encode and at most one replacement. Old completions cannot escape.
  function encode(){
    const ticket=++revision;
    if(watchdog===undefined)watch();
    if(!worker){
      try{canvas.toBlob(blob=>publish(ticket,blob),'image/jpeg',.92)}
      catch{recover()}
      return;
    }
    waiting?.frame.close();waiting=undefined;
    createImageBitmap(canvas).then(frame=>{
      if(ticket!==revision){frame.close();return}
      waiting={ticket,frame};
      dispatch();
    }).catch(()=>{if(ticket===revision)fallback()});
  }
  let external:Window|null=null, view:CanvasRenderingContext2D|null=null;
  const titles={off:'VDMX  /  Syphon',waiting:'Syphon  •  Waiting',ready:'Syphon  •  Live',error:'Syphon  /  Retry'};
  window.macvjSink=s=>{
    // Native stop acknowledges with 'off'. Keep Retry visible until V.
    if(stalled&&s!=='error')return;
    state=s;
    resetEncoder();next=0;
    if(s==='ready'&&bridge)startEncoder();
    btn.dataset.state=s;
    btn.classList.toggle('on',s==='ready'||s==='waiting');
    get('outputName').textContent=bridge?titles[s]:external?'Close Output':'Program Window';
    if(s==='error')notice(stalled?'Syphon output stalled. Press V to retry.':'Syphon unavailable. Check the VDMX6.app installation.');
  };
  window.macvjSink('off');
  const close=()=>{
    post('stop'); external?.close(); external=null; view=null;
    window.macvjSink('off');
  };
  btn.onclick=()=>{
    notice('');
    if(state==='ready'||state==='waiting') return close();
    if(bridge) { stalled=workerFailed=false; post('start'); return; }
    external=window.open('','MacVJ-Program','popup,width=1280,height=720');
    if(!external) return notice('Allow pop-ups to open the program window.');
    external.document.title='MacVJ Program';
    external.document.body.style.cssText='background:black;margin:0;overflow:hidden;cursor:none';
    const mirror=external.document.createElement('canvas');
    mirror.width=canvas.width; mirror.height=canvas.height;
    mirror.style.cssText='width:100vw;height:100vh;object-fit:contain;display:block';
    external.document.body.replaceChildren(mirror);
    view=mirror.getContext('2d');
    window.macvjSink('ready');
  };
  window.addEventListener('pagehide',close);
  let cutUntil=0;
  function send(t:number,cut=false){
    if(state!=='ready'||(!cut&&(t<next||watchdog!==undefined)))return;
    // Accumulate fractional frame intervals, never try to replay a backlog.
    next=cut?t+1/30:Math.max(next+1/30,t+.5/30);
    cutUntil=cut?performance.now()/1000+1/30:0;
    if(bridge)encode();
    else if(external?.closed)close();
    else view?.drawImage(canvas,0,0);
  }
  // While the first Syphon frame is being encoded, leave the main thread
  // free for delivery. Never defer a new cut or wait past one output period.
  send.deliveringCut=(t:number)=>watchdog!==undefined&&t<cutUntil;
  return send;
}
