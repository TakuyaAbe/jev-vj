import { builtinLogo, festival, type Show } from './stage';
import { get, notice } from './sound';

const storageKey='MacVJ.stage.1';
const opt = (value:string)=>value==='club'||value==='custom'||value==='banquet'?value:'hina';
function roster(text:string){
  const lines=text.split(/\r?\n/).map(row=>row.trim()).filter(Boolean);
  if(lines.length>64)throw Error('Use up to 64 names.');
  if(!lines.length)return festival;
  return lines.map(row=>{
    const cut=row.indexOf('|');
    const name=row.slice(cut+1).trim(), role=cut<0?'':row.slice(0,cut).trim();
    if(!name)throw Error('Add a name after each |.');
    return {name,role};
  });
}

// Crop transparency before sizing the mark. The master stays on this device.
async function decode(url:string){
  const image=new Image();
  image.src=url;
  await image.decode();
  const s=Math.min(1,1800/Math.max(image.naturalWidth,image.naturalHeight));
  const raw=document.createElement('canvas');
  const w=raw.width=Math.max(1,Math.round(image.naturalWidth*s));
  const h=raw.height=Math.max(1,Math.round(image.naturalHeight*s));
  const c=raw.getContext('2d')!;
  c.drawImage(image,0,0,w,h);
  const data=c.getImageData(0,0,w,h).data;
  let left=w,right=-1,top=h,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[(y*w+x)*4+3]!>8){
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=y;
  }
  if(right<left)throw Error('The image is transparent.');
  const logo=document.createElement('canvas');
  logo.width=right-left+1;logo.height=bottom-top+1;
  logo.getContext('2d')!.drawImage(raw,-left,-top);
  return logo;
}

export function setupStage(update:()=>void){
  const editor=get<HTMLDialogElement>('showEditor');
  const select=get<HTMLSelectElement>('logoChoice'),artists=get<HTMLTextAreaElement>('artists');
  const preview=get<HTMLCanvasElement>('logoPreview').getContext('2d')!;
  const input=get<HTMLInputElement>('logoFile');
  const save=get('saveShow'),error=get('stageError');
  const builtins={club:builtinLogo('club'),hina:builtinLogo('hina'),banquet:builtinLogo('banquet')};
  const imported=select.querySelector<HTMLOptionElement>('option[value=custom]')!;
  let custom:HTMLCanvasElement|undefined, draft:HTMLCanvasElement|undefined;
  let text='', brand:ReturnType<typeof opt>='hina', version=0;
  const state:Show={artists:festival,logo:builtins.hina};
  const credit=get<HTMLSelectElement>('stageCredit');
  function resetCredit(){
    state.credit='';
    credit.replaceChildren(new Option('No credit',''));
    if(state.artists===festival)return;
    for(const {name,role} of state.artists)credit.add(new Option(role?role+' · '+name:name,name));
  }
  let stored='';
  try{
    const prefs=JSON.parse(localStorage.getItem(storageKey)||'{}');
    const names=typeof prefs.text==='string'?prefs.text:'';
    state.artists=roster(names);
    text=names;
    const key=opt(prefs.brand);
    if(key!=='custom'){brand=key;state.logo=builtins[key]}
    if(prefs.brand==='custom'&&typeof prefs.image==='string'&&prefs.image.startsWith('data:image/png;base64,')){
      stored=prefs.image;
    }
  }catch{/* Storage can be unavailable in a private browser session. */}
  resetCredit();
  async function restore(){
    if(!stored)return;
    try{
      custom=await decode(stored);
      brand='custom';state.logo=custom;
    }catch{notice('Could not restore the stage logo. Using HINA MATSURI.')}
  }
  const current=()=>{
    const key=opt(select.value);
    return key==='custom'?draft??builtins.hina:builtins[key];
  };
  function paint(){
    const logo=current(),s=Math.min(202/logo.width,80/logo.height);
    preview.clearRect(0,0,216,92);
    preview.drawImage(logo,108-logo.width*s/2,46-logo.height*s/2,logo.width*s,logo.height*s);
  }
  get('stageSetup').onclick=()=>{
    draft=custom;imported.disabled=!draft;
    select.value=brand;artists.value=text;error.textContent='';
    save.disabled=false;paint();editor.showModal();artists.focus();
  };
  get('cancelShow').onclick=()=>editor.close();
  editor.onclose=()=>{version++;draft=undefined;get('stageSetup').blur()};
  get('logoOpen').onclick=()=>{document.body.dataset.picker='image';input.click()};
  select.onchange=paint;
  input.onchange=async()=>{
    const file=input.files?.[0];input.value='';
    if(!file)return;
    const request=++version;
    save.disabled=true;error.textContent='';
    const url=URL.createObjectURL(file);
    try{
      if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error();
      const logo=await decode(url);
      if(version!==request)return;
      draft=logo;imported.disabled=false;select.value='custom';paint();
    }catch{if(version===request)error.textContent='Choose a visible PNG, JPEG or WebP image.'}
    finally{URL.revokeObjectURL(url);if(version===request)save.disabled=false}
  };
  get<HTMLFormElement>('showForm').onsubmit=e=>{
    e.preventDefault();
    if(save.disabled)return;
    try{state.artists=roster(artists.value)}
    catch(e){error.textContent=(e as Error).message;return}
    if(text!==artists.value)resetCredit();
    text=artists.value;brand=opt(select.value);custom=draft;state.logo=current();
    try{
      const image=brand==='custom'?custom?.toDataURL():'';
      localStorage.setItem(storageKey,JSON.stringify({text,brand,image}));
    }catch{
      try{
        localStorage.setItem(storageKey,JSON.stringify({text,brand:'hina'}));
        notice('Lineup saved. This logo is available until you quit.');
      }catch{notice('Stage changes are available until you quit.')}
    }
    editor.close();update();
  };
  return {state,editor,credit,ready:restore()};
}
