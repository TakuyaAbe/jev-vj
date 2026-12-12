import {get,native,notice,type Sink} from './sound';

// Only the program canvas leaves this view. Neither the cue panel nor the
// mouse, the device list, or any other macOS window is part of that canvas.
export function output(canvas:HTMLCanvasElement) {
  const btn=get('out'), bridge=native?.syphon;
  let state:Sink='off', next=0;
  let external:Window|null=null, view:CanvasRenderingContext2D|null=null;
  const titles={off:'VDMX  /  Syphon',waiting:'Syphon  •  Waiting',ready:'Syphon  •  Live',error:'Syphon  /  Retry'};
  window.macvjSink=s=>{
    state=s;
    btn.classList.toggle('on',s==='ready'||s==='waiting');
    get('outputName').textContent=bridge?titles[s]:external?'Close Output':'Program Window';
    if(s==='error')notice('Syphon unavailable. Check the VDMX6.app installation.');
  };
  window.macvjSink('off');
  const close=()=>{
    bridge?.postMessage('stop'); external?.close(); external=null; view=null;
    window.macvjSink('off');
  };
  btn.onclick=()=>{
    notice('');
    if(state==='ready'||state==='waiting') return close();
    if(bridge) { bridge.postMessage('start'); return; }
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
  return (t:number)=>{
    if(state!=='ready'||t<next)return;
    // Accumulate fractional frame intervals, never try to replay a backlog.
    next=Math.max(next+1/30,t+.5/30);
    if(bridge)bridge.postMessage(canvas.toDataURL('image/jpeg',.92).slice(23));
    else if(external?.closed)close();
    else view?.drawImage(canvas,0,0);
  };
}
