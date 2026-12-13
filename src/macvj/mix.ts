import {sets,series,spacingFiles,fileCount,highlights,looseLines,clubStart,spacingStart,seriesCut} from '../plugins/nyuko/catalog';
import {apps} from '../plugins/nyuko/desktop';
import {afterNames,score,sceneBeats} from './after-hours';

export const show=sets.length, special=10;
export const spacingSlot=special+series.length;
export const firstEdition=spacingSlot+1,fullSet=firstEdition+10;

export interface Mix {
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

export const mixes:Record<number,Mix>={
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
