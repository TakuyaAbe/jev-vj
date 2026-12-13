import {sets,series,spacingFiles,fileCount,highlights,looseLines,clubStart,spacingStart,seriesCut} from '../plugins/nyuko/catalog';
import {apps} from '../plugins/nyuko/desktop';
import {afterNames,score,sceneBeats} from './after-hours';

import {liveBanks,liveFiles,duration} from './stage';
import type {MixClip,MixFile} from './mix-file';

export const show=sets.length, special=10;
export const spacingSlot=special+series.length;
export const firstEdition=spacingSlot+1,fullSet=firstEdition+10;

export const firstLive=show+1;
export const tools=[
  ['Nested Folders','Clean Up','Empty Trash'],
  ['Duplicate','Marquee','Transparency','Visibility','History'],
  ['Direct Select','Align','Blend','Outline','Pathfinder'],
  ['Overset','Tracking','Baseline Grid','Spreads','Preflight'],
  ['Multiplayer','Auto Layout','Prototype'],
  ['Keyframes','Easy Ease','Render Queue'],
];

export interface Mix {
  clips?:MixClip[];
  name:string;
  beats:number;
  // starts are beat offsets, chapters are indices into starts.
  starts:number[];
  titles:string[];
  chapters:number[];
}

const sequence=(n:number)=>Array.from({length:n},(_,i)=>i);
function fileTitle(file:number){
  if(file>=spacingStart)return spacingFiles[file-spacingStart]!;
  if(file<clubStart)return sets[Math.floor(file/5)]![file%5]![0];
  const index=file-clubStart;
  return series[Math.floor(index/show)]!.files[index%show]!;
}
function mix(name:string,titles:string[],length=16,chapters=sequence(titles.length)):Mix{
  const starts=sequence(titles.length).map(i=>i*length);
  return {name,titles,starts,beats:titles.length*length,chapters};
}

// The two edited reels have cuts that are not evenly spaced. Preserve the
// original edit when scrubbing, including Press Night's four-beat ending.
const press=mix('Press Night',['Marquee','Duplicate','Pasteboard','Blend','Pullback','Overset','Proof','Preflight','Final']);
press.starts=[0,16,32,48,64,80,96,108,124];
press.beats=128;
const relayStarts=[0,8,16,24,32,40,48,56,64,80,96,112];
function relay(index:number):Mix{
  const titles=relayStarts.map(b=>fileTitle(seriesCut(b,index).file));
  return {...mix(series[index]!.label,titles),starts:relayStarts,beats:128};
}

export const presets:Record<number,Mix>={
  0:mix('Spring Studio',highlights.map(fileTitle)),
  1:mix('MacVJ',['Nested Folders','Marquee','Blend','Overset','Multiplayer','Prototype','Keyframes','Render Queue']),
  2:press,
  3:mix('Loose Lines',looseLines.map(fileTitle)),
  // Six pairs of apps, three cross-app series, then the two spacing studies.
  4:mix('Archive '+fileCount,sequence(fileCount).map(fileTitle),16,
    [0,10,20,30,40,50,...series.map((_,i)=>clubStart+i*show),spacingStart]),
  ...Object.fromEntries(series.map((_,i)=>[special+i,relay(i)])),
  [fullSet]:mix('After Hours',score.map(({bank,edition})=>apps[bank]+' / '+afterNames[bank]![edition]),
    sceneBeats,sequence(score.length/show).map(i=>i*show)),
};

export function position(starts:readonly number[],value:number){
  let lo=0,hi=starts.length;
  while(lo+1<hi){
    const mid=(lo+hi)>>1;
    if(starts[mid]!<=value)lo=mid;
    else hi=mid;
  }
  return lo;
}

// Sources point to individual works, never to a user-editable mix. The two
// continuous films use immutable ranges of their original timeline.
export interface MixSource {
  id:string; group:string; title:string; bank:number; slot:number; start:number; beats:number;
}
export const sources=new Map<string,MixSource>();
function add(kind:string,n:number,k:number,title:string,beats=16,start=0){
  const id=kind+':'+n+':'+k;
  const group=kind==='reel'?presets[n]!.name:kind==='stage'?'Stage / '+liveBanks[n]:apps[n]!;
  const bank=kind==='reel'?show:kind==='stage'?firstLive+n:n;
  sources.set(id,{id,group,title,bank,slot:kind==='reel'?n:k,start,beats});
}
function fileKeys(file:number){
  if(file>=spacingStart)return [2+file-spacingStart,spacingSlot] as const;
  if(file>=clubStart)return [(file-clubStart)%show,special+Math.floor((file-clubStart)/show)] as const;
  return [Math.floor(file/5),file%5] as const;
}

for(let i=0;i<fileCount;i++){
  const [n,k]=fileKeys(i);
  add('app',n,k,fileTitle(i));
}
tools.forEach((row,n)=>row.forEach((title,k)=>add('app',n,k+5,title)));
afterNames.forEach((row,n)=>row.forEach((title,k)=>add('app',n,k+firstEdition,title,sceneBeats)));
liveFiles.forEach((row,n)=>row.forEach((title,k)=>add('stage',n,k,title)));
export function sourceBeats(src:MixSource,artistCount:number){
  return src.bank>=firstLive?duration(src.bank-firstLive,src.slot,artistCount):src.beats;
}
for(const k of [1,2]){
  const mix=presets[k]!;
  mix.starts.forEach((start,i)=>add('reel',k,i,mix.titles[i]!, (mix.starts[i+1]??mix.beats)-start,start));
}

export const mixes:Record<number,Mix>={...presets};
export const mixSlots=new Map(Object.keys(presets).map(key=>['preset-'+key,Number(key)]));
export function mixId(slot:number){
  return [...mixSlots].find(([,k])=>k===slot)![0];
}
export function presetClips(slot:number):MixClip[]{
  const mix=presets[slot]!;
  return mix.starts.map((start,i)=>{
    const beats=(mix.starts[i+1]??mix.beats)-start;
    if(slot===1||slot===2)return {source:'reel:'+slot+':'+i,beats};
    if(slot===fullSet){
      const {bank,edition}=score[i]!;
      return {source:'app:'+bank+':'+(firstEdition+edition),beats};
    }
    const file=slot===0?highlights[i]!:slot===3?looseLines[i]!:slot===4?i:seriesCut(start,slot-special).file;
    return {source:'app:'+fileKeys(file).join(':'),beats};
  });
}

export function checkSources(file:MixFile){
  for(const mix of file.mixes)for(const clip of mix.clips){
    if(!sources.has(clip.source))throw Error('Unknown clip in '+mix.name+' · '+clip.source);
  }
  return file;
}

// Keep slot numbers stable across edits. Live playback and Resume can retain
// a reference to their original mix until the operator explicitly cues a tile.
let nextSlot=fullSet+1;
export function installMixes(file:MixFile){
  for(const [id,slot] of mixSlots){
    if(presets[slot])mixes[slot]=presets[slot]!;
    else if(!file.mixes.some(entry=>entry.id===id)){
      mixSlots.delete(id);
      delete mixes[slot];
    }
  }
  for(const {id,name,clips} of file.mixes){
    const slot=mixSlots.get(id)??nextSlot++;
    mixSlots.set(id,slot);
    let beats=0;
    const starts=clips.map(clip=>{const at=beats;beats+=clip.beats;return at});
    const titles=clips.map(clip=>sources.get(clip.source)!.title);
    const original=presets[slot];
    const chapters=original?.starts.length===clips.length?original.chapters:
      clips.length<=12?sequence(clips.length):sequence(10).map(i=>Math.floor(i*clips.length/10));
    mixes[slot]={name,clips,starts,beats,titles,chapters};
  }
}
