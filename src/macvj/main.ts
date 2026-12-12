import './style.css';
import { sets,drawFile,highlights,looseLines,clubCut,clubStart } from '../plugins/nyuko/catalog';
import { effects,inks,Rack,setFilters } from './filters';
import { macCues, nyukoCues } from '../plugins/nyuko/scores';
import { drawMac } from '../plugins/nyuko/mac-show';
import { draw } from '../plugins/nyuko/show';
import { home, apps, dockX, files } from '../plugins/nyuko/desktop';
import type { RenderInput } from '../types';
import { get,native,setupSound,readSound,notice } from './sound';
import { club,clubNames } from '../plugins/nyuko/club';
import { setupCamera } from './camera';
import { output } from './output';

const screen=get<HTMLCanvasElement>('program');
const ctx=screen.getContext('2d',{alpha:false})!;
const stage=document.createElement('canvas');
const w=stage.width=screen.width,h=stage.height=screen.height;
const c=stage.getContext('2d',{alpha:false})!;
const send=output(screen);
setupSound();

// Bank numbers are physical positions. Within every bank the top row of
// letter keys cues an action. Pressing the same key again is a hard cut.
const letters='QWERT';
const mixes=[
  ['春の制作室','新作の8画面を32小節で'],
  ['MacVJ','Finderからレンダー完了まで'],
  ['入稿前夜','切り抜きから入稿まで'],
  ['線と落書き','へにゃ線と崩した組版を巡る8画面'],
  ['全72ファイル','12アプリと菱餅ピザを4小節ずつ巡回'],
] as const;
const banks=[...sets,mixes];
const show=sets.length, pressBank=7, lr=11, special=10;
const names=['Finder','Ps','Ai','Id','Figma','Ae','Blender','RISO','Meet','写植','Firefly','Lr','通し'];
const tools=[
  macCues.slice(1,4),nyukoCues.slice(1,6),nyukoCues.slice(6,11),nyukoCues.slice(11,16),
  macCues.slice(4,7),macCues.slice(7,10),
];
let bank=-1, slot=0, paused=false, phase=0, elapsed=0, fxBeat=0;
let hover=-1, selected=-1, manual=0, lastTap=-1;
let taps:number[]=[];
let black=false,individual=false,dirty=true;
const common=new Rack(), racks=Array.from({length:banks.length+1},()=>new Rack());
const current=()=>individual?racks[bank+1]!:common;
const camera=setupCamera(()=>cue(lr,bank===lr&&slot<5?slot:0),()=>{dirty=true});
const deck=get('deck'), reveal=get('reveal');
const button=(key:string,title:string,act:()=>void)=>{
  const el=document.createElement('button'),cap=document.createElement('kbd');
  cap.textContent=key; el.append(cap,' '+title);
  el.onclick=()=>{act();el.blur()};return el;
};
const selectors=names.map((name,i)=>{
  const el=button('1234567890-=↵'[i]!,name,()=>cue(i));
  el.title=i===show?'通し演奏':apps[i]!;get('banks').append(el);return el;
});
function cue(n:number,k=0) {
  const folder=Math.max(n,0);
  const ids=k<5?banks[folder]:tools[folder];
  const title=k===special?(n===show?club:clubNames[folder]):ids?.[k%5]?.[0];
  if(!title)return;
  camera.show(n===lr&&k!==special);
  const enteringPress=n===pressBank&&bank!==n;
  bank=n; slot=k; phase=0; elapsed=0; paused=false; dirty=true; hover=selected=-1;
  // Cueing the press latches its ink for the next app. Changing files on
  // the press must still respect an explicit U-off or X.
  if(enteringPress&&!individual)common.active.add('U');
  document.body.classList.toggle('performing',n>=0);
  get('hold').textContent='一時停止';
  selectors.forEach((el,j)=>el.classList.toggle('on',j===n));
  const row=(secondary:boolean)=>{
    const options=secondary?tools[folder]:banks[folder];
    return (options??[]).map(([name,description],j)=>{
      const index=(secondary?5:0)+j;
      const b=button((secondary?'⇧':'')+letters[j]!,name,()=>cue(folder,index));
      b.title=description;b.classList.toggle('on',index===k&&n>=0);
      return b;
    });
  };
  const pizzaBank=n<0?show:n;
  const pizza=button('C',pizzaBank===show?'ピザ全12作':clubNames[folder]!,()=>cue(pizzaBank,special));
  pizza.id='club';pizza.title=club;pizza.classList.toggle('on',k===special);
  get('cues').replaceChildren(...row(false),pizza);
  get('tools').replaceChildren(...row(true));
  get('tools').hidden=n<0||!tools[n];
  get('now').textContent=n<0?'デスクトップ':(n===show?'通し演奏':apps[n])+'   /   '+title;
  screen.dataset.cue=String(n+1)+'-'+String(k+1);
  refreshFX();
}
const rack=get('fx');
const scope=button('Z','共通',()=>{individual=!individual;refreshFX()});
scope.title='共通ならアプリを切り替えても効果を継続。個別ならアプリごとに記憶';
rack.append(scope);
const switches=effects.map(([key,title])=>{
  const b=button(key,title,()=>{current().toggle(key);refreshFX()});
  b.dataset.key=key; rack.append(b);
  return b;
});
const plates=inks.map(([key,title],i)=>{
  const b=button(key,title,()=>{
    const r=current(); r.pass=i;
    r.active.add('U');
    refreshFX();
  });
  get('plates').append(b);return b;
});
function clearEffects(){current().reset();black=false;refreshFX()}
const cut=button('B','暗転',()=>{black=!black;refreshFX()});
rack.append(cut,button('X','解除',clearEffects),button('⌫','デスクトップ',()=>cue(-1)));
function refreshFX(){
  const r=current();
  dirty=true;
  scope.lastChild!.textContent=individual?' 個別':' 共通';
  scope.classList.toggle('on',individual);
  switches.forEach((el,j)=>{
    const [key,title]=effects[j]!;
    const builtIn=key==='U'&&bank===pressBank&&individual;
    const active=builtIn||r.active.has(key);
    el.disabled=builtIn;
    el.classList.toggle('on',active);
    el.setAttribute('aria-pressed',String(active));
    if(key==='U'){
      const carry=bank===pressBank&&!individual;
      el.lastChild!.textContent=carry?' リソ継続':' '+title;
      el.title=carry?'次のアプリにもリソをかける。オフでもこの原稿は二色刷り':'編集面にリソをかける';
    }
  });
  cut.classList.toggle('on',black);
  get('plates').hidden=bank!==pressBank&&!r.active.has('U');
  plates.forEach((el,j)=>el.classList.toggle('on',r.pass===j));
}
function toggleDeck(show=deck.hidden){
  deck.hidden=!show;reveal.hidden=show;
  document.body.classList.toggle('clean',!show);
}
get('hide').onclick=()=>toggleDeck(false);
reveal.onclick=()=>toggleDeck(true);
get('pause').onclick=()=>{
  paused=!paused; get('hold').textContent=paused?'再生':'一時停止';
};
get('full').onclick=async()=>{
  if(native?.fullscreen) return native.fullscreen.postMessage('');
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {notice('このブラウザで全画面表示を開始できません。')}
};
get('tap').onclick=()=>{
  const at=performance.now(),dt=at-lastTap;
  if(lastTap>=0&&dt<150)return;
  if(dt>1100||lastTap<0)taps=[];
  else {
    taps=[...taps.slice(-5),dt];
    manual=Math.min(240,Math.max(60,60000*taps.length/taps.reduce((a,b)=>a+b)));
    phase=Math.round(phase);
  }
  lastTap=at;get('tap').classList.toggle('on',!!manual);get('auto').hidden=!manual;
};
function autoTempo(){manual=0;taps=[];lastTap=-1;get('tap').classList.remove('on');get('auto').hidden=true}
get('auto').onclick=autoTempo;
get('tap').ondblclick=e=>e.preventDefault();
get('tap').oncontextmenu=e=>{e.preventDefault();autoTempo()};
get('tap').title='P でタップ、O で自動テンポに戻す';
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
  if(e.target instanceof HTMLSelectElement && !['Escape','Tab'].includes(e.key))return;
  if(e.key==='Escape'){
    toggleDeck(true); (document.activeElement as HTMLElement)?.blur();return;
  }
  if(e.repeat)return;
  const key=e.code.replace(/^(Key|Digit|Numpad)/,'');
  // On a JIS keyboard "=" is Shift+Minus and the right-hand physical
  // key is "^". Support either the marking or the next key along the row.
  if(key==='Equal'||e.key==='=')cue(lr);
  else if(key==='Minus'||e.key==='-')cue(10);
  else if(/^[0-9]$/.test(key))cue((+key+9)%10);
  else if(key==='Enter')cue(show);
  else if(key==='Backspace')cue(-1);
  else if(key==='C')cue(bank<0?show:bank,special);
  else if(bank===lr&&slot!==special&&camera.key(e)){e.preventDefault();return}
  else if(key.length===1&&letters.includes(key))cue(Math.max(0,bank),letters.indexOf(key)+(e.shiftKey?5:0));
  else if(key==='ArrowRight'||key==='ArrowLeft'){
    const n=Math.max(0,bank), count=5+(tools[n]?.length??0);
    const dir=key==='ArrowRight'?1:-1;
    cue(n,slot===special?(dir>0?0:count-1):(slot+dir+count)%count);
  }
  else if(key==='Z')scope.click();
  else if(key==='B')cut.click();
  else if(key==='Slash')cue(Math.floor(Math.random()*show),Math.floor(Math.random()*5));
  else if(inks.some(([k])=>k===key))plates[inks.findIndex(([k])=>k===key)]!.click();
  else if(key==='H')toggleDeck();
  else if(key==='O')autoTempo();
  else if(key==='X')clearEffects();
  else if(effects.some(([k])=>k===key))rack.querySelector<HTMLButtonElement>('[data-key="'+key+'"]')!.click();
  else {
    const action:Record<string,string>={F:'full',Space:'pause',M:'mute',V:'out',P:'tap',L:'listen'};
    if(!action[key])return;
    if(key==='L')toggleDeck(true);
    get(action[key]!).click();
  }
  e.preventDefault();
});
function hit(e:MouseEvent) {
  const r=screen.getBoundingClientRect();
  const x=(e.clientX-r.left)*w/r.width, y=(e.clientY-r.top)*h/r.height;
  hover=y>766&&y<881?apps.findIndex((_,j)=>Math.abs(x-dockX(j))<39):-1;
  selected=x>1435?files.findIndex((_,j)=>Math.abs(y-(118+j*133))<62):-1;
  return {x,y};
}
let hideTimer=0;
window.addEventListener('pointermove',e=>{
  if(deck.hidden){
    reveal.classList.add('show');document.body.classList.remove('clean');
    clearTimeout(hideTimer);
    hideTimer=window.setTimeout(()=>{reveal.classList.remove('show');if(deck.hidden)document.body.classList.add('clean')},1500);
  }
  if(bank<0)hit(e);
});
screen.onclick=e=>{
  if(bank>=0){toggleDeck();return}
  const {x,y}=hit(e);
  if(hover>=0)return hover===show+1?cue(0,7):cue(hover);
  if(selected>=0)return selected===4?cue(show,2):cue([0,1,4,5][selected]!,[5,5,5,7][selected]!);
  if(y<36&&x<437){
    toggleDeck(true);
    if(x>=204&&x<285)get('listen').click();
    if(x>=285&&x<365)get('full').click();
    if(x>=365) notice('数字でソフト、Q W E R T でファイル、⇧でツール。U でリソ印刷、Z で共通と個別を切り替え。');
  } else toggleDeck();
};
function drawProgram(a:RenderInput & {active:boolean}){
  const r=current();
  let file=bank*5+slot, localPhase=phase;
  if(slot===special){
    if(bank===show){
      const cut=clubCut(phase);
      file=cut.file; localPhase=cut.beat;
    } else file=clubStart+bank;
  } else if(bank===show){
    if(slot===0)file=highlights[Math.floor(phase/16)]!;
    if(slot===3)file=looseLines[Math.floor(phase/16)]!;
    if(slot===4)file=Math.floor(phase/16);
    if(slot===0||slot>2)localPhase%=16;
  }
  const original=bank===show?(slot===1||slot===2):slot>=5&&slot!==special;
  const printed=!original&&(Math.floor(file/5)===pressBank||file===clubStart+pressBank);
  setFilters(c,r,a,fxBeat,printed,a.active&&bank>=0);
  if(bank<0)home(c,desktopBeat,hover,selected,a.active?a:undefined);
  else if(!original)drawFile(c,a,file+1,localPhase,r.pass);
  else if(bank===show)(slot===1?drawMac:draw)(c,a,0,phase);
  else if(bank===0||bank>=4)drawMac(c,a,(bank===0?1:bank===4?4:7)+slot-5,phase);
  else draw(c,a,1+(bank-1)*5+slot-5,phase);
}
let held:(RenderInput & {active:boolean})|undefined;
let last=performance.now()/1000, desktopBeat=0;
function frame(time:number) {
  const t=time/1000,dt=Math.min(.15,Math.max(0,t-last));
  last=t;
  const sound=readSound(t);
  const bpm=manual||sound.beat?.bpm||128;
  const beats=bank===show?(slot===4?(clubStart+show)*16:128):16;
  if(!paused){
    elapsed+=dt;
    const increment=dt*bpm/60;
    let advance=increment;
    if(!manual&&sound.beat?.bpm){
      const diff=sound.beat.beatPhase-(phase+increment);
      // A cue fired just ahead of the kick must never wrap to its last shot.
      advance+=Math.max(-increment*.8,(diff-Math.round(diff))*Math.min(.45,dt*4));
    }
    phase=(phase+advance)%beats;
    // The two drums repeat every eight beats, independently of cue restarts.
    fxBeat=(fxBeat+advance)%8;
    const beat=phase%1;
    const a:RenderInput & {active:boolean}={...sound,w,h,t:elapsed,dt,bpm,beat:Math.floor(phase),
      intensity:.55+.4*sound.energy,beatPulse:sound.onset?1:Math.exp(-5*beat),beatPhase:beat,
      barPhase:phase%4/4,bar:Math.floor(phase/4),palette:{bg:'#100c24',a:'#ff5b49',b:'#64ccef',c:'#fff9de'}};
    if(bank<0)desktopBeat+=dt*bpm/60;
    held=a;
  }
  if(held&&(!paused||dirty)){
    // Only the document content is processed, even on a held frame.
    drawProgram(held);
    dirty=false;
  }
  if(black){ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)}
  else ctx.drawImage(stage,0,0);
  send(t);
  get('tempo').textContent=String(Math.round(bpm));
  get('playhead').style.transform='scaleX('+phase/beats+')';
}
function animate(t:number){
  if(t>last*1000)frame(t);
  requestAnimationFrame(animate);
}
// When another window covers WKWebView, requestAnimationFrame can stop
// entirely. The native clock only fills gaps and never spawns a second loop.
if(native?.syphon) window.macvjTick=()=>{
  const t=performance.now();
  if(t-last*1000>23)frame(t);
};
cue(-1);
frame(performance.now());
requestAnimationFrame(animate);
window.macvjReady=true;
