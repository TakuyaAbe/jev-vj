import type { RenderInput } from '../../types';
import { desk, box, type App } from './desk';
import { applyArtwork } from './artwork';
import { finderFiles, drawFinderFile } from './finder-files';
import { rasterFiles, paintFiles } from './raster-files';
import { vectorFiles, pathFiles } from './vector-files';
import { layoutFiles, drawLayoutFile } from './layout-files';
import { figmaFiles, drawFigmaFile } from './figma-files';
import { motionFiles, drawMotionFile } from './motion-files';
import { blenderCues, blender } from './blender';
import { risoFiles, drawRisoFile } from './riso-files';

import { meetFiles, drawMeetFile } from './meet';
import { shashokuFiles, drawShashokuFile } from './shashoku';
import { fireflyFiles, drawFireflyFile } from './firefly';
import { lightroomFiles, drawLightroomFile } from './lightroom';
import { delivery, ad, seal, clubNames, club } from './club';

type C=CanvasRenderingContext2D;
const studio=[finderFiles,rasterFiles,vectorFiles,layoutFiles,figmaFiles,motionFiles,blenderCues,risoFiles] as const;
export const catalog=[['春の制作室','8つのアプリと印刷の通し演奏。32小節'],...studio.flat()] as const;
const guests=[meetFiles,shashokuFiles,fireflyFiles,lightroomFiles] as const;
export const sets=[...studio,...guests] as const;
export const clubStart=sets.length*5;
export const clubCues:ReadonlyArray<readonly [string,string]>=[
  [club,'12の制作画面を巡る菱餅ピザの納品リレー。32小節'],
  ...guests.flat(), ...clubNames.map(name=>[name,club] as const),
];

// First eight desks cut every two bars, then settle into four-bar solos.
const relay=[0,10,1,11,2,3,4,5,6,8,9,7];
export function clubCut(beat:number){
  const fast=beat<64;
  const cut=fast?Math.floor(beat/8):8+Math.floor((beat-64)/16);
  return {file:clubStart+relay[cut]!,beat:fast?beat%8*2:beat%16};
}
export function drawClub(c:C,a:RenderInput,index:number,beat:number) {
  const cut=clubCut(beat);
  drawFile(c,a,index?catalog.length-1+index:cut.file+1,index?beat:cut.beat);
}
export const highlights=[0,5,10,18,20,32,29,39];
export const looseLines=[4,10,14,8,19,23,29,36];

function print(c:C,kind:App,i:number,b:number,a:RenderInput,title:string) {
  c.save();c.translate(72,116);
  c.beginPath();c.rect(0,0,1248,744);c.clip();
  if(kind==='layout')drawLayoutFile(c,i,b,a);
  else if(i===5)(kind==='raster'?ad:seal)(c,b,a);
  else (kind==='raster'?paintFiles:pathFiles)[i]!(c,b,a);
  c.restore();
  applyArtwork(c,72,116,1248,744);
  desk(c,kind,i%5,b,0,0,0,title);
}

// Public indices are one-based. 0 selects the original 32-bar opening.
export function drawFile(c:C,a:RenderInput,index:number,beat:number,pass=0) {
  const id=index?index-1:highlights[Math.floor(beat/16)]!;
  const special=id>=clubStart;
  const bank=special?id-clubStart:Math.floor(id/5), i=special?5:id%5, b=beat%16;
  const scale=Math.min(a.w/1600,a.h/900);
  c.save();
  try {
    box(c,0,0,a.w,a.h,'#141316');
    c.translate((a.w-1600*scale)/2,(a.h-900*scale)/2);c.scale(scale,scale);
    c.beginPath();c.rect(0,0,1600,900);c.clip();
    if(!bank&&special)delivery(c,b,a);
    else if(!bank)drawFinderFile(c,i,b,a);
    else if(bank<=3)print(c,(['raster','vector','layout'] as const)[bank-1]!,i,b,a,special?clubNames[bank]!:catalog[id+1]![0]);
    else if(bank===4)drawFigmaFile(c,i,b,a);
    else if(bank===5)drawMotionFile(c,i,b,a);
    else if(bank===6)blender(c,i,b,a);
    else if(bank===7)drawRisoFile(c,i,b,a,pass);
    else if(bank===8)drawMeetFile(c,i,b,a);
    else if(bank===9)drawShashokuFile(c,i,b,a);
    else if(bank===10)drawFireflyFile(c,i,b,a);
    else drawLightroomFile(c,i,b,a);
  } finally {c.restore()}
}
