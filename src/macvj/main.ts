import './style.css';
import { button,letters,names,setupLibrary,rememberArtwork } from './library';
import { mixes,position,show,special,spacingSlot,firstEdition,fullSet,tools,firstLive,sources,sourceBeats,type Mix } from './mix';
import { setupMixEditor } from './mix-editor';
import { sets,drawFile,highlights,looseLines,seriesCut,clubStart,series,spacingFiles,spacingStart } from '../plugins/nyuko/catalog';
import { effects,inks,Rack,setFilters,type Grade } from './filters';
import { drawMac } from '../plugins/nyuko/mac-show';
import { draw } from '../plugins/nyuko/show';
import { home, apps, desktopHit } from '../plugins/nyuko/desktop';
import type { RenderInput } from '../types';
import { get,native,setupSound,readSound,notice } from './sound';
import { setupCamera } from './camera';
import { output } from './output';
import { MotionLevels, Phrasing } from './phrasing';
import { afterNames,score,sceneBeats,playEdition } from './after-hours';
import { applyArtwork } from '../plugins/nyuko/artwork';
import { duration,liveKeys,liveBanks,liveFiles,renderLive } from './stage';
import { setupStage } from './stage-setup';

const screen=get<HTMLCanvasElement>('program');
const ctx=screen.getContext('2d',{alpha:false})!;
const stage=document.createElement('canvas');
const w=stage.width=screen.width,h=stage.height=screen.height;
const c=stage.getContext('2d',{alpha:false})!;
const send=output(screen);
setupSound();

const pressBank=7,lr=11;
let bank=-1, slot=0, paused=false, phase=0, elapsed=0, fxBeat=0;
let activeMix:Mix|undefined;
let mixBeat=0;
let hover=-1, selected=-1, manual=0, lastTap=-1;
let taps:number[]=[];
const phrasing=new Phrasing();
get('pace').onclick=()=>{phrasing.cycle();get('rate').textContent=phrasing.label};
let black=false,individual=false,dirty=true;
const common=new Rack(), racks=Array.from({length:names.length+liveBanks.length+1},()=>new Rack());
const current=()=>individual?racks[bank+1]!:common;
const camera=setupCamera(()=>cue(lr,bank===lr?slot:0),()=>{dirty=true},()=>{if(paused)get('pause').click()});
const deck=get('deck'), reveal=get('reveal');
const library=setupLibrary((n,k,b,mix)=>cue(n,k,b,0,0,mix),folder=>camera.show(bank===lr,folder===lr));
const live=setupStage(()=>{
  showCredit();
  // Refresh only the operator's thumbnails, even if a different bank is
  // paused on Program. Reuse the visible thumbnail nodes in the current row.
  if(held){
    const sample=document.createElement('canvas');
    sample.width=w;sample.height=h;
    const g=sample.getContext('2d',{alpha:false})!;
    for(const group of [2,3])liveFiles[group]!.forEach((_,index)=>{
      renderLive(g,group,index,0,held!,live.state);
      rememberArtwork(firstLive+group,index,sample);
    });
  }
  if(bank>=firstLive){
    if(bank===firstLive+3)phase=0;
    refreshFX();
  }
});
function showCredit(){
  live.credit.hidden=bank!==firstLive+4||slot<2||live.credit.options.length===1;
}
live.credit.onchange=()=>{
  live.state.credit=live.credit.value;
  live.credit.blur();refreshFX();
};
// A live insert should not cost the rest of the running order. Remember
// both the score and the real time for works that use elapsed seconds.
const returnSet=get('returnSet');
function stepMix(dir:number){
  if(!activeMix)return;
  const {starts}=activeMix;
  const index=(position(starts,phase)+dir+starts.length)%starts.length;
  cue(show,slot,starts[index],0,0,activeMix);
}
get('mixPrev').onclick=()=>stepMix(-1);
get('mixNext').onclick=()=>stepMix(1);
let bookmark:{slot:number;phase:number;elapsed:number;beat:number;mix:Mix}|undefined;
returnSet.onclick=()=>{
  if(bookmark&&bank!==show)cue(show,bookmark.slot,bookmark.phase,bookmark.elapsed,bookmark.beat,bookmark.mix);
};
const mixEditor=setupMixEditor(()=>library.mixSlot,()=>activeMix?slot:undefined,()=>live.state.artists.length,selected=>{
  if(bookmark&&!mixes[bookmark.slot]){
    bookmark=undefined;
    returnSet.hidden=true;
  }
  library.refreshMixes(selected);
});
function cue(n:number,k=0,start=0,seconds=0,resumeBeat=0,mix=mixes[k]) {
  const folder=Math.max(n,0);
  const collection=series[k-special];
  const files=liveFiles[n-firstLive];
  const title=n===show?mix?.name:files?files[k]:k>=firstEdition?afterNames[folder]?.[k-firstEdition]:
    k===spacingSlot?spacingFiles[n-2]:collection?collection.files[folder]:
    k<5?sets[folder]?.[k]?.[0]:tools[folder]?.[k-5];
  if(!title)return;
  if(activeMix&&n!==show){
    bookmark=mixes[slot]?{slot,phase:mixBeat,elapsed,beat:phrasing.beat,mix:activeMix}:undefined;
    get('bookmark').textContent=String(1+position(activeMix.starts,phase)).padStart(3,'0');
  }
  activeMix=n===show?mix:undefined;
  returnSet.hidden=!bookmark||n===show;
  get('next').hidden=n!==show;
  get('progress').classList.toggle('phrases',!!files||k>=firstEdition);
  camera.setPaused(false);
  const enteringPress=n===pressBank&&bank!==n;
  bank=n; slot=k; mixBeat=start; phase=activeMix?start%activeMix.beats:start;
  elapsed=seconds; paused=false; dirty=true; hover=selected=-1;
  showCredit();
  // Cueing the press latches its ink for the next app. Changing files on
  // the press must still respect an explicit U-off or X.
  if(enteringPress&&!individual)common.active.add('U');
  get('hold').textContent='Pause';
  library.follow(n,k,activeMix);
  delete screen.dataset.edition;
  delete screen.dataset.mixIndex;
  get('now').textContent=n<0?'Desktop':(liveBanks[n-firstLive]??names[n])+'   /   '+title;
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
const cut=get('blackout'),panel=get('fxPanel'),fxToggle=get('fxToggle');
cut.onclick=()=>{black=!black;refreshFX()};
get('clearFX').onclick=clearEffects;
get('desktop').onclick=()=>cue(-1);
function showFX(open:boolean){
  panel.hidden=!open;
  fxToggle.classList.toggle('on',open);
  fxToggle.setAttribute('aria-expanded',String(open));
}
fxToggle.onclick=()=>{
  if(!get('sources').hidden)get('listen').click();
  showFX(panel.hidden);
};
get('listen').addEventListener('click',()=>showFX(false));
// Don't leave a mouse-clicked tab focused: Enter and Space are performance keys.
deck.addEventListener('click',e=>{
  if(e.detail&&e.target instanceof Element)e.target.closest('button')?.blur();
});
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
  cut.setAttribute('aria-pressed',String(black));
  get('programState').textContent=black?'Black':paused?'Hold':'Live';
  get('programState').classList.toggle('dark',black);
  const count=get('fxCount'),active=switches.filter(b=>b.classList.contains('on'));
  count.hidden=!active.length&&!individual;
  count.textContent=(individual?'App ':'')+active.length;
  fxToggle.title=scope.textContent+' · '+(active.map(b=>b.textContent).join(' / ')||'No effects');
  get('plates').hidden=bank!==pressBank&&!r.active.has('U');
  plates.forEach((el,j)=>el.classList.toggle('on',r.pass===j));
  if(window.macvjReady)frame(performance.now(),restart,true,resumeBeat);
}
function toggleDeck(show=deck.hidden){
  if(!show)library.follow();
  deck.hidden=!show;reveal.hidden=show;
  document.body.classList.toggle('clean',!show);
}
get('hide').onclick=()=>toggleDeck(false);
reveal.onclick=()=>toggleDeck(true);
get('pause').onclick=()=>{
  paused=!paused; camera.setPaused(paused); get('hold').textContent=paused?'Play':'Pause';
  if(!black)get('programState').textContent=paused?'Hold':'Live';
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
  if(!window.macvjReady||live.editor.open||mixEditor.dialog.open||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
  if(e.target instanceof HTMLSelectElement && !['Escape','Tab'].includes(e.key))return;
  if(e.target instanceof HTMLInputElement&&e.target.type==='range'&&e.key.startsWith('Arrow'))return;
  if(e.key==='Escape'){
    toggleDeck(true);showFX(false);
    if(!get('sources').hidden)get('listen').click();
    library.follow();(document.activeElement as HTMLElement)?.blur();return;
  }
  if(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible')&&['Enter',' '].includes(e.key))return;
  if(e.repeat)return;
  const key=e.code.replace(/^(Key|Digit|Numpad)/,'');
  const target=library.folder;
  const collection=series.findIndex(s=>s.code===key);
  // On a JIS keyboard "=" is Shift+Minus and the right-hand physical
  // key is "^". Support either the marking or the next key along the row.
  if(e.shiftKey&&key==='Enter')cue(show,fullSet);
  else if(e.shiftKey&&key==='Space'&&!returnSet.hidden)returnSet.click();
  else if(e.shiftKey&&key==='P')get('pace').click();
  else if(e.shiftKey&&key.length===1&&liveKeys.includes(key))cue(firstLive+liveKeys.indexOf(key));
  else if(e.shiftKey&&/^[0-9]$/.test(key))library.selectEdition((+key+9)%10);
  else if(key==='Equal'||e.key==='=')cue(lr);
  else if(key==='Minus'||e.key==='-')cue(10);
  else if(/^[0-9]$/.test(key))cue((+key+9)%10);
  else if(key==='Enter')cue(show);
  else if(key==='Backspace')cue(-1);
  else if(key==='K'&&e.shiftKey&&spacingFiles[target-2])cue(target,spacingSlot);
  else if(collection>=0)cue(library.seriesFolder(),special+collection);
  else if((bank===lr||target===lr)&&camera.key(e)){e.preventDefault();return}
  else if(key.length===1&&letters.includes(key))cue(target,letters.indexOf(key)+(e.shiftKey&&target<firstLive?5:0));
  else if((key==='ArrowRight'||key==='ArrowLeft')&&(bank===show||slot>=firstEdition)){
    const dir=key==='ArrowRight'?1:-1;
    if(bank===show)stepMix(dir);
    else cue(bank,firstEdition+(slot-firstEdition+dir+10)%10);
  }else if(key==='ArrowRight'||key==='ArrowLeft'){
    const n=Math.max(0,bank);
    const cycle=[0,1,2,3,4];
    if(n<show){
      cycle.push(...series.map((_,j)=>special+j),...(tools[n]??[]).map((_,j)=>5+j));
      if(spacingFiles[n-2])cycle.push(spacingSlot);
    }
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
  // object-fit keeps the entire desktop visible above the deck, including its Dock.
  const scale=Math.min(r.width/w,r.height/h);
  const x=(e.clientX-r.left-r.width/2)/scale+w/2;
  const y=(e.clientY-r.top-r.height/2)/scale+h/2;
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
    if(menu==='Help') notice('1–0, −, = Apps    Q W E R T / ⇧ Q W E R T Clips    C Pizza    , Hina    . Lanterns    U Duotone    Z FX Scope');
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
  if(bank>=firstLive){
    setFilters(c,r,a,fxBeat,false,false,night&&r.active.has('U')?'paper':'original');
    renderLive(c,bank-firstLive,slot,phase,a,live.state);
    applyArtwork(c,0,0,w,h);
    return;
  }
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
const motion=new MotionLevels();
let held:LiveFrame|undefined;
let last=performance.now()/1000, desktopBeat=0;
function frame(time:number,cut=false,immediate=cut,resumeBeat=0) {
  const t=time/1000;
  if(!immediate&&send.deliveringCut(t))return;
  const dt=Math.min(.15,Math.max(0,t-last));
  last=t;
  const sound=readSound(t);
  const levels=motion.tick(sound,dt);
  // A short user loop may wrap several times before Flow's next 16-beat decision.
  const step=phrasing.tick(sound,dt,manual,activeMix?mixBeat:phase,paused,cut,resumeBeat);
  const bpm=phrasing.bpm;
  const sync=get('sync');
  sync.hidden=!sound.active&&!manual;
  if(sync.textContent!==phrasing.sync){
    sync.textContent=phrasing.sync;
    sync.dataset.mode=phrasing.sync;
  }
  if(!sync.hidden)sync.style.setProperty('--pulse',String(Math.exp(-6*(phrasing.beat%1))));
  const mix=activeMix;
  const beats=mix?mix.beats:bank>=firstLive?duration(bank-firstLive,slot,live.state.artists.length):
    slot>=firstEdition?sceneBeats:16;
  if(!paused){
    if(!cut)elapsed+=dt;
    if(mix)mixBeat+=step.score;
    phase=(mix?mixBeat:phase+step.score)%beats;
    // The two drums repeat every eight beats, independently of cue restarts.
    fxBeat=(fxBeat+step.music)%8;
    const beat=phrasing.beat%1;
    const a:RenderInput & {active:boolean}={...sound,...levels,w,h,t:elapsed,dt,bpm,beat:Math.floor(phrasing.beat),
      intensity:.55+.4*levels.energy,beatPulse:phrasing.pulse(sound.onset),beatPhase:beat,
      barPhase:phrasing.beat%4/4,bar:Math.floor(phrasing.beat/4),palette:{bg:'#100c24',a:'#ff5b49',b:'#64ccef',c:'#fff9de'}};
    if(bank<0)desktopBeat+=dt*bpm/60;
    held=a;
  }
  let clipPhase=phase;
  if(held&&(!paused||dirty)){
    let drawBank=bank,drawSlot=slot,drawBeat=phase;
    if(mix){
      const index=position(mix.starts,phase);
      const clip=mix.clips?.[index];
      if(clip){
        const src=sources.get(clip.source)!;
        drawBank=src.bank;drawSlot=src.slot;
        clipPhase=(phase-mix.starts[index]!)/clip.beats;
        drawBeat=src.start+clipPhase*sourceBeats(src,live.state.artists.length);
      }
      if(screen.dataset.mixIndex!==String(index)){
        screen.dataset.mixIndex=String(index);
        if(slot===fullSet)screen.dataset.edition=String(index);
        get('now').textContent=mix.name+'   /   '+mix.titles[index];
        get('next').textContent='Next   '+mix.titles[(index+1)%mix.titles.length];
        immediate=true;
      }
      library.updateMix(index,phase);
    }
    // Only the document content is processed, even on a held frame.
    drawProgram(held,drawBank,drawSlot,drawBeat,current());
    dirty=false;
    const progress=mix?.clips?clipPhase:slot===fullSet?(phase%sceneBeats)/sceneBeats:phase/beats;
    get('playhead').style.transform='scaleX('+progress+')';
  }
  if(black){ctx.fillStyle='#000';ctx.fillRect(0,0,w,h)}
  else ctx.drawImage(stage,0,0);
  send(t,immediate);
  get('tempo').textContent=String(Math.round(bpm));
  if(get('rate').textContent!==phrasing.label)get('rate').textContent=phrasing.label;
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
  await Promise.all([live.ready,mixEditor.ready]);
  const progress=get('loadText'), bar=get('loadBar');
  const jobs:[number,number][]=[];
  for(let n=0;n<=show;n++){
    const count=5+(tools[n]?.length??0);
    for(let k=0;k<count;k++)jobs.push([n,k]);
    series.forEach((_,j)=>jobs.push([n,special+j]));
    if(spacingFiles[n-2])jobs.push([n,spacingSlot]);
    afterNames[n]?.forEach((_,i)=>jobs.push([n,firstEdition+i]));
  }
  jobs.push([show,fullSet]);
  liveFiles.forEach((files,i)=>files.forEach((_,k)=>jobs.push([firstLive+i,k])));
  const rack=new Rack();
  for(const src of sources.values())if(src.bank===show){
    drawProgram(seed,show,src.slot,src.start+src.beats/2,rack);
    rememberArtwork(show,src.slot,stage,src.id);
  }
  // WebKit can suspend rAF before the first window is shown. Yield between
  // batches using tasks so the loading indicator and native event loop run.
  let yieldAt=0;
  for(const [index,[n,k]] of jobs.entries()){
    if(!index||performance.now()>=yieldAt||n===9&&k<4){
      progress.textContent='Preparing '+(names[n]??liveBanks[n-firstLive])+'    '+Math.round(100*index/jobs.length)+'%';
      bar.style.transform='scaleX('+index/jobs.length+')';
      await new Promise(resolve=>setTimeout(resolve,index?8:32));
      yieldAt=performance.now()+38;
    }
    // Banquet E/R/T open on the same wordmark. Show the distinct object
    // that emerges later in each thumbnail, without changing the live cue.
    const preview=k===fullSet?sceneBeats*show*2+23.4:n===firstLive+4?[7,18,3.2,11,13.5][k]!:
      n===show?[0,28,52,41,365][k]??8:0;
    drawProgram(seed,n,k,preview,rack);
    if(k>=firstEdition&&k!==fullSet)drawProgram(seed,n,k,23.4,rack);
    rememberArtwork(n,k,stage);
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
