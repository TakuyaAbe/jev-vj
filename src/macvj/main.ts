import './style.css';
import { sets,drawFile,highlights,looseLines,seriesCut,clubStart,series,fileCount,spacingFiles,spacingStart } from '../plugins/nyuko/catalog';
import { effects,inks,Rack,setFilters,type Grade } from './filters';
import { drawMac } from '../plugins/nyuko/mac-show';
import { draw } from '../plugins/nyuko/show';
import { home, apps, desktopHit } from '../plugins/nyuko/desktop';
import type { RenderInput } from '../types';
import { get,native,setupSound,readSound,notice } from './sound';
import { setupCamera } from './camera';
import { output } from './output';
import { Phrasing } from './phrasing';
import { afterNames,score,sceneBeats,scoreBeats,playEdition } from './after-hours';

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
const mixes=['Spring Studio','MacVJ','Press Night','Loose Lines','Archive '+fileCount];
const show=sets.length, pressBank=7, lr=11, special=10;
const spacingSlot=special+series.length;
const firstEdition=spacingSlot+1,fullSet=firstEdition+10;
const names=[...apps.slice(0,12),'Mix'];
const labels=[
  ['Preview','Tags','Send Files','Columns','Night Tide'],
  ['Shadows','First Light','Dew','Orbit','Halftone Eye'],
  ['Ink Dog','Summit','Calendar','Tea Box','Eye Contact'],
  ['Yamaji','Ihatovo','Notice','Lexicon','Dance'],
  ['Turntable','Last Train','Inn','Button','Master'],
  ['Night Train','Fold','Matte','Spectrum','Rotoscope'],
  ['Braid','Celadon','Spiral','Silk','Metal Bloom'],
  ['Peach','Mochi','Moiré','Zine','Bass Press'],
  ['Gallery','Present','Reactions','Mute','Raise Hand'],
  ['Matrix','Lens','Darkroom','Minamimon','Specimen'],
  ['Glass','UFO','Cat Paws','Chrome','Abyss'],
  ['Bleach','Sakura','Red Filter','Light Leak','Solarize'],
  mixes,
];
const tools=[
  ['Nested Folders','Clean Up','Empty Trash'],
  ['Duplicate','Marquee','Transparency','Visibility','History'],
  ['Direct Select','Align','Blend','Outline','Pathfinder'],
  ['Overset','Tracking','Baseline Grid','Spreads','Preflight'],
  ['Multiplayer','Auto Layout','Prototype'],
  ['Keyframes','Easy Ease','Render Queue'],
];
let bank=-1, slot=0, paused=false, phase=0, elapsed=0, fxBeat=0;
let hover=-1, selected=-1, manual=0, lastTap=-1;
let taps:number[]=[];
const phrasing=new Phrasing();
get('pace').onclick=()=>{phrasing.cycle();get('rate').textContent=phrasing.label};
let black=false,individual=false,dirty=true;
const common=new Rack(), racks=Array.from({length:labels.length+1},()=>new Rack());
const current=()=>individual?racks[bank+1]!:common;
const camera=setupCamera(()=>cue(lr,bank===lr?slot:0),()=>{dirty=true},()=>{if(paused)get('pause').click()});
const deck=get('deck'), reveal=get('reveal');
const button=(key:string,title:string,act:()=>void)=>{
  const el=document.createElement('button'),cap=document.createElement('kbd');
  cap.textContent=key; el.append(cap,' '+title);
  el.onclick=()=>{act();el.blur()};return el;
};
const selectors=names.map((name,i)=>{
  const el=button('1234567890-=↵'[i]!,name,()=>cue(i));
  el.title=i===show?'Mixes':apps[i]!;get('banks').append(el);return el;
});
const hour=get('hour');
hour.onclick=()=>cue(show,fullSet);
// A live insert should not cost the rest of the running order. Remember
// both the score and the real time for works that use elapsed seconds.
const returnSet=get('returnSet');
let bookmark:{phase:number;elapsed:number;beat:number}|undefined;
returnSet.onclick=()=>{
  if(bookmark&&slot!==fullSet)cue(show,fullSet,bookmark.phase,bookmark.elapsed,bookmark.beat);
};
const thumbnails=new Map<number,HTMLCanvasElement>();
function rememberArtwork(n:number,i:number){
  const thumb=document.createElement('canvas');
  thumb.width=96;thumb.height=54;
  const g=thumb.getContext('2d',{alpha:false})!;
  g.imageSmoothingQuality='high';
  g.drawImage(stage,0,0,thumb.width,thumb.height);
  thumbnails.set(n*10+i,thumb);
}
function selectEdition(i:number){
  if(bank===show)cue(show,fullSet,i*sceneBeats*show);
  else cue(Math.max(bank,0),firstEdition+i);
}
const editionButtons=Array.from({length:10},(_,i)=>{
  const b=button('⇧'+(i+1)%10,'',()=>selectEdition(i));
  get('editions').append(b);
  return b;
});
function cue(n:number,k=0,start=0,seconds=0,resumeBeat=0) {
  const folder=Math.max(n,0);
  const collection=series[k-special];
  const title=k===fullSet?'After Hours':k>=firstEdition?afterNames[folder]?.[k-firstEdition]:
    k===spacingSlot?spacingFiles[n-2]:collection?(n===show?collection.title:collection.files[folder]):
    k<5?(n===show?mixes[k]:sets[folder]?.[k]?.[0]):tools[folder]?.[k-5];
  if(!title)return;
  if(slot===fullSet&&k!==fullSet){
    bookmark={phase,elapsed,beat:phrasing.beat};
    get('bookmark').textContent=String(1+Math.floor(phase/sceneBeats)).padStart(3,'0');
  }
  returnSet.hidden=!bookmark||k===fullSet;
  get('next').hidden=k!==fullSet;
  get('progress').classList.toggle('phrases',k>=firstEdition);
  camera.show(n===lr);
  camera.setPaused(false);
  const enteringPress=n===pressBank&&bank!==n;
  bank=n; slot=k; phase=start; elapsed=seconds; paused=false; dirty=true; hover=selected=-1;
  // Cueing the press latches its ink for the next app. Changing files on
  // the press must still respect an explicit U-off or X.
  if(enteringPress&&!individual)common.active.add('U');
  document.body.classList.toggle('performing',n>=0);
  get('hold').textContent='Pause';
  selectors.forEach((el,j)=>el.classList.toggle('on',j===n));
  const row=(secondary:boolean)=>{
    const options=secondary?tools[folder]:labels[folder];
    return (options??[]).map((name,j)=>{
      const index=(secondary?5:0)+j;
      const b=button((secondary?'⇧':'')+letters[j]!,name,()=>cue(folder,index));
      b.title=secondary?name:sets[folder]?.[j]?.[0]??name;b.classList.toggle('on',index===k&&n>=0);
      return b;
    });
  };
  const extra=series.map(({key,id,label,title},i)=>{
    const b=button(key,label,()=>cue(n<0?show:n,special+i));
    b.id=id;b.title=title;b.classList.toggle('on',k===special+i);
    return b;
  });
  get('cues').replaceChildren(...row(false),...extra);
  const secondary=row(true);
  if(spacingFiles[n-2]){
    const kern=button('⇧K',n===2?'Kerning':'Roman Type',()=>cue(n,spacingSlot));
    kern.classList.toggle('on',k===spacingSlot);
    secondary.push(kern);
  }
  get('tools').replaceChildren(...secondary);
  get('tools').hidden=n<0||!tools[n];
  hour.classList.toggle('on',k===fullSet);
  get('editionLabel').textContent=n===show?'Chapters':'64 beats';
  editionButtons.forEach((b,i)=>{
    const app=n===show?score[i*show]!.bank:folder;
    const thumb=thumbnails.get(app*10+i);
    if(thumb&&b.lastChild!==thumb)b.replaceChildren(b.firstChild!,thumb);
    b.title=(n===show?'Chapter '+(i+1)+' · '+apps[app]+' / ':'')+afterNames[app]![i]!;
    b.setAttribute('aria-label','Shift '+((i+1)%10)+' · '+b.title);
    b.classList.toggle('on',k===firstEdition+i);
  });
  delete screen.dataset.edition;
  get('now').textContent=n<0?'Desktop':(n===show?'Mix':apps[n])+'   /   '+title;
  screen.dataset.cue=String(n+1)+'-'+String(k+1);
  // Commit the new image in this input event. An rAF already queued for an
  // older timestamp must neither overwrite the cut nor advance it twice.
  refreshFX(true,resumeBeat);
}
const rack=get('fx');
let night=true;
const lighting=button(';','Night',()=>{night=!night;refreshFX()});
lighting.title='Night palette / original artwork';
rack.append(lighting);
const scope=button('Z','Global',()=>{individual=!individual;refreshFX()});
scope.title='Keep effects across apps or recall settings per app';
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
const cut=button('B','Blackout',()=>{black=!black;refreshFX()});
rack.append(cut,button('X','Clear',clearEffects),button('⌫','Desktop',()=>cue(-1)));
function refreshFX(restart=false,resumeBeat=0){
  const r=current();
  dirty=true;
  scope.lastChild!.textContent=individual?' Per App':' Global';
  scope.classList.toggle('on',individual);
  lighting.classList.toggle('on',night);
  lighting.setAttribute('aria-pressed',String(night));
  switches.forEach((el,j)=>{
    const [key,title]=effects[j]!;
    const builtIn=key==='U'&&bank===pressBank&&individual;
    const active=builtIn||r.active.has(key);
    el.disabled=builtIn;
    el.classList.toggle('on',active);
    el.setAttribute('aria-pressed',String(active));
    if(key==='U'){
      const carry=bank===pressBank&&!individual;
      el.lastChild!.textContent=carry?' Ink Hold':' '+title;
      el.title=carry?'Keep print FX on the next app':'Apply two inks to artwork';
    }
  });
  cut.classList.toggle('on',black);
  get('plates').hidden=bank!==pressBank&&!r.active.has('U');
  plates.forEach((el,j)=>el.classList.toggle('on',r.pass===j));
  if(window.macvjReady)frame(performance.now(),restart,true,resumeBeat);
}
function toggleDeck(show=deck.hidden){
  deck.hidden=!show;reveal.hidden=show;
  document.body.classList.toggle('clean',!show);
}
get('hide').onclick=()=>toggleDeck(false);
reveal.onclick=()=>toggleDeck(true);
get('pause').onclick=()=>{
  paused=!paused; camera.setPaused(paused); get('hold').textContent=paused?'Play':'Pause';
};
get('full').onclick=async()=>{
  if(native?.fullscreen) return native.fullscreen.postMessage('');
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {notice('Full screen unavailable.')}
};
get('tap').onclick=()=>{
  const at=performance.now(),dt=at-lastTap;
  if(lastTap>=0&&dt<150)return;
  if(dt>1100||lastTap<0)taps=[];
  else {
    taps=[...taps.slice(-5),dt];
    manual=Math.min(240,Math.max(60,60000*taps.length/taps.reduce((a,b)=>a+b)));
    phrasing.tap();
  }
  lastTap=at;get('tap').classList.toggle('on',!!manual);get('auto').hidden=!manual;
};
function autoTempo(){manual=0;taps=[];lastTap=-1;get('tap').classList.remove('on');get('auto').hidden=true}
get('auto').onclick=autoTempo;
get('tap').ondblclick=e=>e.preventDefault();
get('tap').oncontextmenu=e=>{e.preventDefault();autoTempo()};
get('tap').title='P to tap, O for auto tempo';
window.addEventListener('keydown',e=>{
  if(!window.macvjReady||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
  if(e.target instanceof HTMLSelectElement && !['Escape','Tab'].includes(e.key))return;
  if(e.target instanceof HTMLInputElement&&e.target.type==='range'&&e.key.startsWith('Arrow'))return;
  if(e.key==='Escape'){
    toggleDeck(true); (document.activeElement as HTMLElement)?.blur();return;
  }
  if(e.repeat)return;
  const key=e.code.replace(/^(Key|Digit|Numpad)/,'');
  const collection=series.findIndex(s=>s.code===key);
  // On a JIS keyboard "=" is Shift+Minus and the right-hand physical
  // key is "^". Support either the marking or the next key along the row.
  if(e.shiftKey&&key==='Enter')cue(show,fullSet);
  else if(e.shiftKey&&key==='Space'&&!returnSet.hidden)returnSet.click();
  else if(e.shiftKey&&key==='P')get('pace').click();
  else if(e.shiftKey&&/^[0-9]$/.test(key))selectEdition((+key+9)%10);
  else if(key==='Equal'||e.key==='=')cue(lr);
  else if(key==='Minus'||e.key==='-')cue(10);
  else if(/^[0-9]$/.test(key))cue((+key+9)%10);
  else if(key==='Enter')cue(show);
  else if(key==='Backspace')cue(-1);
  else if(key==='K'&&e.shiftKey&&spacingFiles[bank-2])cue(bank,spacingSlot);
  else if(collection>=0)cue(bank<0?show:bank,special+collection);
  else if(bank===lr&&camera.key(e)){e.preventDefault();return}
  else if(key.length===1&&letters.includes(key))cue(Math.max(0,bank),letters.indexOf(key)+(e.shiftKey?5:0));
  else if((key==='ArrowRight'||key==='ArrowLeft')&&slot>=firstEdition){
    const dir=key==='ArrowRight'?1:-1;
    if(slot===fullSet)cue(show,fullSet,((Math.floor(phase/sceneBeats)+dir+score.length)%score.length)*sceneBeats);
    else selectEdition((slot-firstEdition+dir+10)%10);
  }else if(key==='ArrowRight'||key==='ArrowLeft'){
    const n=Math.max(0,bank);
    const cycle=Array.from({length:5+(tools[n]?.length??0)},(_,j)=>j);
    if(spacingFiles[n-2])cycle.push(spacingSlot);
    const dir=key==='ArrowRight'?1:-1;
    const start=cycle.indexOf(slot);
    const next=start<0?(dir>0?0:cycle.length-1):(start+dir+cycle.length)%cycle.length;
    cue(n,cycle[next]!);
  }
  else if(key==='Semicolon'||e.key===';')lighting.click();
  else if(key==='Z')scope.click();
  else if(key==='B')cut.click();
  else if(key==='Slash')cue(Math.floor(Math.random()*show),Math.floor(Math.random()*5));
  else if(inks.some(([k])=>k===key))plates[inks.findIndex(([k])=>k===key)]!.click();
  else if(key==='H')toggleDeck();
  else if(key==='O')autoTempo();
  else if(key==='X')clearEffects();
  else if(e.shiftKey&&effects.some(([k])=>k==='⇧'+key))rack.querySelector<HTMLButtonElement>('[data-key="⇧'+key+'"]')!.click();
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
  const target=desktopHit(x,y);
  if(hover!==target.hovered||selected!==target.selected)dirty=true;
  hover=target.hovered;
  selected=target.selected;
  return target.menu;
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
  if(!window.macvjReady)return;
  if(bank>=0){toggleDeck();return}
  const menu=hit(e);
  if(hover>=0)return hover===show+1?cue(0,7):cue(hover);
  if(selected>=0)return selected===4?cue(show,2):cue([0,1,4,5][selected]!,[5,5,5,7][selected]!);
  if(menu){
    toggleDeck(true);
    if(menu==='Audio')get('listen').click();
    if(menu==='View')get('full').click();
    if(menu==='Help') notice('1–0, −, = Apps    Q W E R T Files    ⇧ Tools    C Pizza    , Hina    . Lanterns    U Duotone    Z FX Scope');
  } else toggleDeck();
};
function lightingFor(file:number,original:boolean,bank:number):Grade{
  if(!night)return 'original';
  if(file>=spacingStart)return file===spacingStart?'film':'book';
  if(bank<0)return 'film';
  if(original)return bank===3?'book':'stage';
  const app=file<clubStart?Math.floor(file/5):(file-clubStart)%show;
  const doc=file<clubStart?file%5:5+Math.floor((file-clubStart)/show);
  if(app===3)return 'book';
  if(app===7||app===1&&doc===0||app===2&&[0,1,3,5,6].includes(doc)||
     app===4&&doc===1||app===5&&(doc===1||doc===4)||app===9&&doc===3||app===10&&doc===1)return 'paper';
  if(app===9&&doc<3||[6,8,11].includes(app)||app===1&&doc===4||app===0&&doc>=4)return 'film';
  return 'stage';
}
type LiveFrame=RenderInput & {active:boolean};
function drawProgram(a:LiveFrame,bank:number,slot:number,phase:number,r:Rack){
  if(slot>=firstEdition){
    const item=slot===fullSet?score[Math.floor(phase/sceneBeats)]!:{bank,edition:slot-firstEdition};
    const press=item.bank===pressBank;
    const grade=night&&(press||r.active.has('U'))?'paper':
      night&&item.bank===3&&[0,2,4,8].includes(item.edition)?'book':'original';
    setFilters(c,r,a,fxBeat,press,a.active,grade);
    playEdition(c,item.bank,item.edition,phase%sceneBeats,a,r.pass);
    return;
  }
  let file=bank*5+slot, localPhase=phase;
  if(slot===spacingSlot)file=spacingStart+bank-2;
  else if(slot>=special){
    if(bank===show){
      const cut=seriesCut(phase,slot-special);
      file=cut.file; localPhase=cut.beat;
    } else file=clubStart+(slot-special)*show+bank;
  } else if(bank===show){
    if(slot===0)file=highlights[Math.floor(phase/16)]!;
    if(slot===3)file=looseLines[Math.floor(phase/16)]!;
    if(slot===4)file=Math.floor(phase/16);
    if(slot===0||slot>2)localPhase%=16;
  }
  const original=bank===show?(slot===1||slot===2):slot>=5&&slot<special;
  const printed=!original&&file<spacingStart&&(Math.floor(file/5)===pressBank||file>=clubStart&&(file-clubStart)%show===pressBank);
  setFilters(c,r,a,fxBeat,printed,a.active&&bank>=0,lightingFor(file,original,bank));
  if(bank<0)home(c,desktopBeat,hover,selected,a.active?a:undefined);
  else if(!original)drawFile(c,a,file+1,localPhase,r.pass);
  else if(bank===show)(slot===1?drawMac:draw)(c,a,0,phase);
  else if(bank===0||bank>=4)drawMac(c,a,(bank===0?1:bank===4?4:7)+slot-5,phase);
  else draw(c,a,1+(bank-1)*5+slot-5,phase);
}
let held:LiveFrame|undefined;
let last=performance.now()/1000, desktopBeat=0;
function frame(time:number,cut=false,immediate=cut,resumeBeat=0) {
  const t=time/1000;
  if(!immediate&&send.deliveringCut(t))return;
  const dt=Math.min(.15,Math.max(0,t-last));
  last=t;
  const sound=readSound(t);
  const step=phrasing.tick(sound,dt,manual,phase,paused,cut,resumeBeat);
  const bpm=phrasing.bpm;
  const sync=get('sync');
  sync.hidden=!sound.active&&!manual;
  if(sync.textContent!==phrasing.sync){
    sync.textContent=phrasing.sync;
    sync.dataset.mode=phrasing.sync;
  }
  if(!sync.hidden)sync.style.setProperty('--pulse',String(Math.exp(-6*(phrasing.beat%1))));
  const beats=slot===fullSet?scoreBeats:slot>=firstEdition?sceneBeats:bank===show?(slot===4?fileCount*16:128):16;
  if(!paused){
    if(!cut)elapsed+=dt;
    phase=(phase+step.score)%beats;
    // The two drums repeat every eight beats, independently of cue restarts.
    fxBeat=(fxBeat+step.music)%8;
    const beat=phrasing.beat%1;
    const a:RenderInput & {active:boolean}={...sound,w,h,t:elapsed,dt,bpm,beat:Math.floor(phrasing.beat),
      intensity:.55+.4*sound.energy,beatPulse:phrasing.pulse(sound.onset),beatPhase:beat,
      barPhase:phrasing.beat%4/4,bar:Math.floor(phrasing.beat/4),palette:{bg:'#100c24',a:'#ff5b49',b:'#64ccef',c:'#fff9de'}};
    if(bank<0)desktopBeat+=dt*bpm/60;
    held=a;
  }
  if(held&&(!paused||dirty)){
    if(slot===fullSet){
      const step=Math.floor(phase/sceneBeats);
      if(screen.dataset.edition!==String(step)){
        const item=score[step]!;
        const next=score[(step+1)%score.length]!;
        screen.dataset.edition=String(step);
        get('now').textContent=(step+1)+' / '+score.length+'   ·   '+apps[item.bank]+'   /   '+afterNames[item.bank]![item.edition];
        get('next').textContent='Next   '+apps[next.bank]+'   /   '+afterNames[next.bank]![next.edition];
        editionButtons.forEach((el,i)=>el.classList.toggle('on',i===item.edition));
        immediate=true;
      }
    }
    // Only the document content is processed, even on a held frame.
    drawProgram(held,bank,slot,phase,current());
    dirty=false;
  }
  if(black){ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)}
  else ctx.drawImage(stage,0,0);
  send(t,immediate);
  get('tempo').textContent=String(Math.round(bpm));
  if(get('rate').textContent!==phrasing.label)get('rate').textContent=phrasing.label;
  const progress=slot===fullSet?(phase%sceneBeats)/sceneBeats:phase/beats;
  if(slot>=firstEdition){
    const label=bank===show?'Ch. '+(Math.floor(phase/sceneBeats/show)+1):'64 beats';
    const count=label+' · '+String(sceneBeats-Math.floor(phase%sceneBeats)).padStart(2,'0');
    if(get('editionLabel').textContent!==count)get('editionLabel').textContent=count;
  }
  get('playhead').style.transform='scaleX('+progress+')';
}
function animate(t:number){
  if(t>last*1000)frame(t);
  requestAnimationFrame(animate);
}
// When another window covers WKWebView, requestAnimationFrame can stop
// entirely. The native clock only fills gaps and never spawns a second loop.
if(native?.syphon) window.macvjTick=()=>{
  const t=performance.now();
  if(window.macvjReady&&t-last*1000>23)frame(t);
};
// Compile the actual materials, upload textures and build glyph caches on the
// hidden stage. Never cue a bank, change live racks or open a device here.
async function prepare(seed:LiveFrame){
  const progress=get('loadText'), bar=get('loadBar');
  const jobs:[number,number][]=[];
  for(let n=0;n<show;n++){
    const count=5+(tools[n]?.length??0);
    for(let k=0;k<count;k++)jobs.push([n,k]);
    series.forEach((_,j)=>jobs.push([n,special+j]));
    if(spacingFiles[n-2])jobs.push([n,spacingSlot]);
    afterNames[n]!.forEach((_,i)=>jobs.push([n,firstEdition+i]));
  }
  const rack=new Rack();
  // WebKit can suspend rAF before the first window is shown. Yield between
  // batches using tasks so the loading indicator and native event loop run.
  let yieldAt=0;
  for(const [index,[n,k]] of jobs.entries()){
    if(!index||performance.now()>=yieldAt||n===9&&k<4){
      progress.textContent='Preparing '+names[n]+'    '+Math.round(100*index/jobs.length)+'%';
      bar.style.transform='scaleX('+index/jobs.length+')';
      await new Promise(resolve=>setTimeout(resolve,index?8:32));
      yieldAt=performance.now()+38;
    }
    drawProgram(seed,n,k,0,rack);
    if(k>=firstEdition){
      drawProgram(seed,n,k,23.4,rack);
      rememberArtwork(n,k-firstEdition);
    }
  }
  // The press itself has two built-in plates. Prime the separate live filter
  // on an ordinary document, then revisit the three different exposure rigs.
  rack.active.add('U');
  drawProgram(seed,2,0,0,rack);
  rack.reset();
  for(const k of [2,3,0])drawProgram(seed,9,k,0,rack);
}
cue(-1);
frame(performance.now());
deck.inert=true;
window.macvjReady=false;
void prepare(held!).catch(error=>{
  console.error('MacVJ preload',error);
  notice('Preload incomplete. Some cuts may need extra time.');
}).finally(()=>{
  deck.inert=false;
  get('loading').hidden=true;
  // A native launch command may have selected a set during preparation.
  cue(bank,slot,phase,elapsed);
  last=performance.now()/1000;
  dirty=true;
  frame(last*1000,true);
  window.macvjReady=true;
  requestAnimationFrame(animate);
});
