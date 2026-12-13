import {get,native} from './sound';
import {thumbnail} from './library';
import {checkSources,installMixes,mixes,mixId,mixSlots,presets,presetClips,sources,sourceBeats,firstEdition,show} from './mix';
import {parseMixFile,type MixFile,type MixClip} from './mix-file';

declare const __MACVJ_MIXES__:string;
const bridge=native?.mixStore;
const localDev=import.meta.env.DEV&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const message=(e:unknown)=>e instanceof Error?e.message:String(e);
async function request(data:Record<string,string>){
  if(bridge)return bridge.postMessage(data);
  if(!localDev)throw Error('Open MacVJ.app or run npm run dev to edit mixes.');
  const response=await fetch('/api/macvj/mixes',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
  });
  const text=await response.text();
  if(!response.ok)throw Error(text);
  return text;
}

function caption(title:string,subtitle:string){
  const text=document.createElement('span'),sub=document.createElement('small');
  text.textContent=title;sub.textContent=subtitle;
  text.append(sub);
  return text;
}

export function setupMixEditor(current:()=>number,playing:()=>number|undefined,artistCount:()=>number,refresh:(slot?:number)=>void){
  const dialog=get<HTMLDialogElement>('mixEditor'),choice=get<HTMLSelectElement>('mixChoice');
  const name=get<HTMLInputElement>('mixTitle'),search=get<HTMLInputElement>('mixSearch');
  const group=get<HTMLSelectElement>('mixGroup'),pool=get('mixSources'),order=get('mixOrder');
  const save=get('saveMix'),error=get('mixError'),cancel=get('cancelMix'),reload=get('reloadMix');
  const copy=get('copyMix'),reset=get('restoreMix'),remove=get('deleteMix'),choose=get('chooseMixRepo');
  const path=get('mixPath'),empty=get('mixEmpty');
  let raw:string|undefined,file:MixFile={version:1,mixes:[]},loadError='';
  let clips:MixClip[]=[],dirty=false,busy=false,confirmDelete=false;
  let dragging=-1;
  const previews=new WeakMap<MixClip,HTMLCanvasElement>();
  const sourceButtons=new Map<string,HTMLButtonElement>();
  // Media drops belong to the live deck. Keep them out of the editor,
  // including the backdrop, while allowing row drags inside the dialog.
  function ignoreMedia(e:DragEvent){
    if(!dialog.open||!e.dataTransfer?.types.includes('Files'))return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  window.addEventListener('dragover',ignoreMedia,true);
  window.addEventListener('drop',ignoreMedia,true);

  function accept(text:string,selected?:string){
    const data=checkSources(parseMixFile(text));
    installMixes(data);
    file=data;raw=text;loadError='';
    refresh(selected?mixSlots.get(selected):undefined);
  }
  async function load(){
    try{accept(await request({action:'load'}))}
    catch(e){
      loadError=message(e);
      // A detached copy can still play the mixes packaged with the app.
      if(typeof __MACVJ_MIXES__==='string'){
        try{
          file=checkSources(parseMixFile(__MACVJ_MIXES__));
          installMixes(file);
          refresh();
        }catch{ /* Keep factory mixes if the embedded copy was invalid. */ }
      }
    }
  }

  function controls(){
    const id=choice.value,slot=mixSlots.get(id);
    const preset=slot!==undefined&&!!presets[slot];
    choice.disabled=dirty;
    copy.disabled=slot===undefined;
    reset.hidden=!preset;
    reset.disabled=!dirty&&!mixes[slot!]?.clips;
    remove.hidden=preset||slot===undefined;
    remove.disabled=raw===undefined||slot===playing();
    remove.title=remove.disabled?'Cue another mix before deleting this one.':'Delete saved mix';
    remove.textContent=confirmDelete?'Confirm delete':'Delete…';
    choose.hidden=!bridge||raw!==undefined;
    path.textContent=raw===undefined?'Offline':'mixes.json';
    save.disabled=raw===undefined||!dirty||!name.value.trim()||!clips.length||clips.some(c=>!Number.isInteger(c.beats)||c.beats<1||c.beats>1024);
    const beats=clips.reduce((sum,clip)=>sum+clip.beats,0);
    const seconds=Math.round(beats*60/128);
    get('mixCount').textContent=clips.length+' clip'+(clips.length===1?'':'s');
    get('mixLength').textContent=Number.isFinite(seconds)?beats+' beats · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):'—';
    get('mixLength').title='Duration at 128 BPM · 1×';
    empty.hidden=clips.length>0;
  }
  function change(){
    dirty=true;confirmDelete=false;
    if(reload.hidden)error.textContent=loadError;
    controls();
  }
  function move(from:number,to:number){
    if(to===from||from<0||to<0||to>=clips.length)return;
    clips.splice(to,0,clips.splice(from,1)[0]!);
    change();drawOrder(to);
  }
  function drawOrder(focus?:number){
    const rows=clips.map((clip,i)=>{
      const {source,beats}=clip;
      const src=sources.get(source)!;
      const row=document.createElement('li'),num=document.createElement('b');
      num.textContent=String(i+1).padStart(2,'0');
      num.draggable=true;num.title='Drag to reorder';
      num.ondragstart=e=>{dragging=i;e.dataTransfer?.setData('text/plain',String(i))};
      num.ondragend=()=>{dragging=-1};
      row.ondragover=e=>{if(dragging!==-1){e.preventDefault();row.classList.add('target')}};
      row.ondragleave=()=>row.classList.remove('target');
      row.ondrop=e=>{e.preventDefault();row.classList.remove('target');move(dragging,i);dragging=-1};
      const input=document.createElement('input');
      input.type='number';input.min='1';input.max='1024';input.value=String(beats);
      input.setAttribute('aria-label','Beats for clip '+(i+1));
      input.oninput=()=>{clips[i]!.beats=input.valueAsNumber;change()};
      const still=previews.get(clip)??thumbnail(source);
      previews.set(clip,still);
      row.append(num,still,caption(src.title,src.group),input);
      for(const [action,symbol,label] of [['up','↑','Move up'],['down','↓','Move down'],['remove','×','Remove']] as const){
        const btn=document.createElement('button');
        btn.dataset.action=action;
        btn.textContent=symbol;btn.title=label;btn.setAttribute('aria-label',label+' · '+src.title);
        btn.disabled=action==='up'&&i===0||action==='down'&&i===clips.length-1;
        btn.onclick=()=>{
          if(action==='remove'){clips.splice(i,1);change();drawOrder(Math.min(i,clips.length-1))}
          else move(i,action==='up'?i-1:i+1);
        };
        row.append(btn);
      }
      return row;
    });
    order.replaceChildren(...rows);
    if(focus!==undefined)rows[focus]?.scrollIntoView({block:'nearest'});
  }

  function add(source:string){
    if(clips.length>=256){error.textContent='Up to 256 clips per mix.';return}
    const src=sources.get(source)!;
    clips.push({source,beats:sourceBeats(src,artistCount())});
    change();drawOrder(clips.length-1);
  }
  const all=[...sources.values()];
  for(const category of ['Apps','Stage','After Hours','Reels',...new Set(all.map(s=>s.group))]){
    group.add(new Option(category,category));
  }
  function drawSources(){
    const query=search.value.toLowerCase().trim();
    const items=all.filter(s=>{
      const category=s.bank===show?'Reels':s.bank>show?'Stage':s.slot>=firstEdition?'After Hours':'Apps';
      return (!group.value||group.value===category||group.value===s.group)&&
        (s.title+' '+s.group+' '+category).toLowerCase().includes(query);
    });
    get('mixFound').textContent=String(items.length);
    pool.replaceChildren(...items.map(src=>{
      const cached=sourceButtons.get(src.id);
      if(cached)return cached;
      const el=document.createElement('button');
      el.dataset.source=src.id;
      el.title='Add '+src.title+' · '+sourceBeats(src,artistCount())+' beats';
      el.append(thumbnail(src.id),caption(src.title,src.group));
      el.onclick=()=>add(src.id);
      sourceButtons.set(src.id,el);
      return el;
    }));
    if(!items.length)pool.textContent='No matching clips';
    pool.scrollTop=0;
  }
  function select(id:string){
    const slot=mixSlots.get(id),mix=slot===undefined?undefined:mixes[slot];
    choice.value=mix?id:'new';
    name.value=mix?.name??'';
    clips=mix?mix.clips?.map(c=>({...c}))??presetClips(slot!):[];
    dirty=confirmDelete=false;
    reload.hidden=raw!==undefined||!localDev&&!bridge;
    error.textContent=loadError;
    controls();drawOrder();order.scrollTop=0;
  }
  function choices(id:string){
    choice.replaceChildren(...[...mixSlots].map(([key,k])=>new Option(mixes[k]!.name,key)),new Option('+ New Mix','new'));
    select(id);
  }
  function open(fresh:boolean){
    // Do not restore focus to Edit or New: Space must pause the show.
    (document.activeElement as HTMLElement)?.blur();
    choices(fresh?'new':mixId(mixes[current()]?current():0));
    search.value=group.value='';
    drawSources();
    dialog.showModal();
    if(fresh)name.focus();else search.focus();
  }
  get('editMix').onclick=()=>open(false);
  get('newMix').onclick=()=>open(true);
  choice.onchange=()=>select(choice.value);
  search.oninput=group.onchange=drawSources;
  name.oninput=change;
  copy.onclick=()=>{
    choice.value='new';name.value=name.value.slice(0,75)+' copy';
    change();name.select();
  };
  reset.onclick=()=>{
    const slot=mixSlots.get(choice.value)!;
    name.value=presets[slot]!.name;
    clips=presetClips(slot);
    change();drawOrder();
  };
  function close(){
    dialog.close();
    sourceButtons.clear();pool.replaceChildren();order.replaceChildren();clips=[];
    get('editMix').blur();get('newMix').blur();
  }
  cancel.onclick=close;
  dialog.oncancel=e=>{e.preventDefault();if(!busy)close()};
  function pending(value:boolean){
    busy=dialog.inert=value;
    dialog.setAttribute('aria-busy',String(value));
  }
  async function reconnect(action:string){
    const id=choice.value;
    const draft=dirty?{name:name.value,clips}:undefined;
    const before=file.mixes.find(m=>m.id===id);
    pending(true);
    try{
      accept(await request({action}));
      const changed=JSON.stringify(before)!==JSON.stringify(file.mixes.find(m=>m.id===id));
      choices(changed?'new':id);
      if(draft){
        clips=draft.clips;name.value=draft.name;
        change();drawOrder();
        if(changed)error.textContent='The mix changed on disk. Save this draft as a new mix.';
      }
    }catch(e){error.textContent=message(e)}
    finally{pending(false)}
  }
  choose.onclick=()=>reconnect('choose');
  reload.onclick=()=>reconnect('load');
  async function persist(deleting=false){
    if(raw===undefined||busy)return;
    const id=choice.value==='new'?'user-'+crypto.randomUUID():choice.value;
    const slot=mixSlots.get(id),preset=slot===undefined?undefined:presets[slot];
    const restore=preset&&preset.name===name.value.trim()&&JSON.stringify(clips)===JSON.stringify(presetClips(slot!));
    const entries=file.mixes.slice();
    const index=entries.findIndex(entry=>entry.id===id);
    if(deleting||restore){
      if(index>=0)entries.splice(index,1);
    }else{
      const entry={id,name:name.value.trim(),clips};
      if(index===-1)entries.push(entry);
      else entries[index]=entry;
    }
    pending(true);
    try{
      const text=JSON.stringify({version:1,mixes:entries},null,2)+'\n';
      checkSources(parseMixFile(text));
      const saved=await request({action:'save',previous:raw,text});
      if(saved!==text)throw Error('Could not verify mixes.json.');
      accept(saved,id);
      close();
    }catch(e){
      error.textContent=message(e);
      reload.hidden=false;
    }finally{pending(false)}
  }
  save.onclick=()=>persist();
  remove.onclick=()=>{
    if(confirmDelete)return persist(true);
    confirmDelete=true;controls();
  };
  return {dialog,ready:load()};
}
