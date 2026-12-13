import {sets,series,spacingFiles} from '../plugins/nyuko/catalog';
import {apps} from '../plugins/nyuko/desktop';
import {liveKeys,liveBanks,liveFiles} from './stage';
import {afterNames} from './after-hours';
import {mixes,show,special,spacingSlot,firstEdition,fullSet,position,firstLive,tools,mixSlots,mixId,sources,type Mix} from './mix';
import {get} from './sound';

// Bank numbers are physical positions. Within every bank the top row of
// letter keys cues an action. Pressing the same key again is a hard cut.
export const letters='QWERT';
export const names=[...apps.slice(0,12),'Mix'];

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
];
export const button=(key:string,title:string,act:()=>void)=>{
  const el=document.createElement('button'),cap=document.createElement('kbd');
  cap.textContent=key; el.append(cap,' '+title);
  el.onclick=()=>{act();el.blur()};return el;
};

// Every clip gets a distinct still. Keep preview canvases separate from the
// drawing surface so browsing never writes to Program or sends a Syphon cut.
const stills=new Map<string,HTMLCanvasElement>();
export function rememberArtwork(n:number,k:number,source:HTMLCanvasElement,key=n+'-'+k){
  const thumb=stills.get(key)??document.createElement('canvas');
  thumb.width=208;thumb.height=117;
  const g=thumb.getContext('2d',{alpha:false})!;
  g.imageSmoothingQuality='high';
  g.drawImage(source,0,0,thumb.width,thumb.height);
  stills.set(key,thumb);
}
export function thumbnail(id:string){
  const {bank,slot}=sources.get(id)!;
  const original=stills.get(bank===show?id:bank+'-'+slot);
  const copy=document.createElement('canvas');
  copy.width=208;copy.height=117;
  if(original)copy.getContext('2d')!.drawImage(original,0,0);
  return copy;
}

const pageFor=(bank:number)=>bank===show?'mix':bank>=firstLive?'stage':'apps';

export function setupLibrary(cue:(n:number,k?:number,b?:number,mix?:Mix)=>void,onBrowse:(folder:number)=>void){
  // Browsing only moves the folder. A cut also updates the playing clip.
  let playing=-1,slot=0,folder=0,stageFolder=firstLive,appFolder=0;
  let mixSlot=0,rendered=-1,desktopKeys=false;
  const pages={apps:get('appsPage'),stage:get('stagePage'),mix:get('mixPage')};
  const cues=get('cues'),editions=get('editions');
  const goLive=get('goLive'),browser=get('browser');
  const tiles=new Map<number,HTMLButtonElement>();
  const selected=(el:HTMLButtonElement,on:boolean)=>{
    el.classList.toggle('on',on);
    el.setAttribute('aria-pressed',String(on));
  };
  const appButtons=names.slice(0,show).map((name,i)=>{
    const el=button('1234567890-='[i]!,name,()=>browse(i));
    get('banks').append(el);return el;
  });
  const stageButtons=liveBanks.map((name,i)=>{
    const el=button('⇧'+liveKeys[i]!,name,()=>browse(firstLive+i));
    get('liveBanks').append(el);return el;
  });
  const strip=get('chapters'),counter=get('editionLabel'),mixName=get('mixName');
  let chapterButtons:HTMLButtonElement[]=[];
  let displayed:Mix|undefined;
  let activeChapter=-1,lastIndex=-1;
  function jumpChapter(k:number,i:number){
    const mix=folder===show?displayed!:mixes[k]!,index=mix.chapters[i];
    if(index!==undefined)cue(show,k,mix.starts[index]!,mix);
  }
  function selectEdition(i:number){
    if(folder===show)jumpChapter(mixSlot,i);
    else if(folder>=firstLive)jumpChapter(fullSet,i);
    else cue(folder,firstEdition+i);
  }
  function showMix(k:number,mix=mixes[k]!){
    if(k===mixSlot&&displayed===mix)return;
    mixSlot=k;
    displayed=mix;
    activeChapter=lastIndex=-1;
    mixName.textContent=mix.name;
    mixName.title=mix.name;
    counter.textContent=mix.titles.length+' clips';
    strip.setAttribute('aria-label',mix.name+' · Jump to scene');
    chapterButtons=mix.chapters.map((index,i)=>{
      const end=mix.chapters[i+1]??mix.starts.length;
      const range=end===index+1?mix.titles[index]!:(index+1)+'–'+end;
      const key=i<10?'⇧'+(i+1)%10:String(i+1);
      const el=button(key,'',()=>jumpChapter(k,i));
      const label=document.createElement('span');
      label.textContent=range;
      el.append(label);
      el.title=mix.name+' · '+(i+1)+' / '+mix.chapters.length+' · '+mix.titles[index];
      el.setAttribute('aria-label',el.title);
      el.setAttribute('aria-pressed','false');
      return el;
    });
    strip.replaceChildren(...chapterButtons);
  }
  function updateMix(index:number,phase:number){
    const mix=displayed!;
    if(index!==lastIndex){
      lastIndex=index;
      counter.textContent=(index+1)+' / '+mix.starts.length;
      const i=position(mix.chapters,index);
      if(activeChapter!==i){
        activeChapter=i;
        chapterButtons.forEach((el,j)=>selected(el,j===i));
      }
    }
    if(folder!==show||get('deck').hidden)return;
    const start=mix.starts[mix.chapters[activeChapter]!]!;
    const next=mix.chapters[activeChapter+1];
    const end=next===undefined?mix.beats:mix.starts[next]!;
    chapterButtons[activeChapter]!.style.setProperty('--played',String((phase-start)/(end-start)));
  }
  function clip(key:string,label:string,k:number,title=label){
    const n=folder;
    const el=button(key,label,()=>cue(n,k));
    el.title=title;el.dataset.slot=String(k);
    const first=n===show?mixes[k]?.clips?.[0]:undefined;
    const thumb=first?thumbnail(first.source):stills.get(n+'-'+k);
    if(thumb)el.append(thumb);
    if(n===show)el.dataset.id=mixId(k);
    tiles.set(k,el);
    return el;
  }
  function browse(n:number,desktop=false){
    folder=n;
    desktopKeys=desktop;
    onBrowse(n);
    const page=pageFor(n);
    if(page==='stage')stageFolder=n;
    if(page==='apps')appFolder=n;
    browser.dataset.page=page;
    for(const key of ['apps','stage','mix'] as const)selected(pages[key],key===page);
    appButtons.forEach((el,j)=>selected(el,j===n));
    stageButtons.forEach((el,j)=>selected(el,j+firstLive===n));
    goLive.toggleAttribute('data-browsing',n!==Math.max(0,playing));
    get('banks').hidden=page!=='apps';
    get('live').hidden=page!=='stage';
    get('mixSet').hidden=page!=='mix';
    editions.hidden=page!=='apps';
    cues.setAttribute('aria-label',page==='mix'?'Theme mixes':page==='stage'?'Stage clips':'16-beat clips');
    // Keep the thumbnail canvases attached during a same-bank retrigger.
    if(n!==rendered){
      tiles.clear();
      renderRow(n);
      if(stills.size)rendered=n;
    }
    tiles.forEach((el,k)=>selected(el,playing===n&&slot===k));
    if(n===show){
      if(!displayed)showMix(mixSlot);
      const interrupted=playing!==show;
      get('mixSet').classList.toggle('standby',interrupted);
      get('mixPrev').disabled=get('mixNext').disabled=interrupted;
      tiles.forEach((el,k)=>el.classList.toggle('standby',interrupted&&mixSlot===k));
    }
  }
  function renderRow(n:number){
    editions.replaceChildren();
    if(n>=firstLive){
      cues.replaceChildren(...liveFiles[n-firstLive]!.map((name,i)=>clip(letters[i]!,name,i)));
      return;
    }
    const titles=n===show?[0,1,2,3,4].map(k=>mixes[k]!.name):labels[n]!;
    const main=titles.map((name,i)=>clip(letters[i]!,name,i,sets[n]?.[i]?.[0]??name));
    series.forEach(({key,id,label,title,files},i)=>{
      const entry=mixes[special+i]!;
      const b=clip(key,n===show?entry.name:label,special+i,n===show?(entry.clips?entry.name:title):files[n]!);
      b.id=id;main.push(b);
    });
    if(n===show){
      const mix=mixes[fullSet]!;
      const hour=clip('⇧↵',mix.name,fullSet,mix.name+' · '+mix.titles.length+' clips · '+mix.chapters.length+' chapters');
      hour.id='hour';
      main.push(hour);
      for(const k of mixSlots.values())if(k>fullSet)main.push(clip('',mixes[k]!.name,k));
    }else{
      (tools[n]??[]).forEach((name,i)=>main.push(clip('⇧'+letters[i]!,name,5+i)));
      if(spacingFiles[n-2])main.push(clip('⇧K',n===2?'Kerning':'Roman Type',spacingSlot));
      editions.append(...afterNames[n]!.map((name,i)=>clip('⇧'+(i+1)%10,name,firstEdition+i)));
    }
    cues.replaceChildren(...main);
  }
  function follow(n=playing,k=slot,mix?:Mix){
    playing=n;slot=k;
    if(n===show&&mix)showMix(k,mix);
    browse(Math.max(0,n),n<0);
    if(n===show)tiles.get(k)?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function refreshMixes(selected?:number){
    if(playing!==show)showMix(selected??(mixes[mixSlot]?mixSlot:0));
    if(rendered===show)rendered=-1;
    if(folder===show){
      browse(show);
      tiles.get(selected??mixSlot)?.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  pages.apps.onclick=()=>browse(appFolder);
  pages.stage.onclick=()=>browse(stageFolder);
  pages.mix.onclick=()=>browse(show);
  goLive.onclick=()=>follow();
  // Preserve the desktop and stage shortcuts for the cross-app mixes.
  const seriesFolder=()=>folder>=firstLive||desktopKeys?show:folder;
  return {follow,selectEdition,updateMix,seriesFolder,refreshMixes,get mixSlot(){return mixSlot},get folder(){return folder}};
}
