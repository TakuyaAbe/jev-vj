import type { RenderInput } from '../../types';
import { desk, box, type App } from './desk';
import { drawSpringPrint } from './spring-print';
import { kernWord, kernWordState } from './kern-word';
import { latinComposition, latinCompositionState } from './latin-composition';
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

const tiers=['雛の渡し','段々レイヤー','雛壇を展開','十六番目','雛壇の席替え','組み上がる雛段',
  'ひな壇・一礼','緋の折り波','席次の網点','十五字の採字','雛壇の地層','二重露光・緋の雛壇'];
const lamps=['雪洞回廊','雪洞の多重露光','雪洞の回転体','合図','ぼんぼり調光室','点灯リレー',
  'ぼんぼり・灯入れ','灯の輪','灯の同期','灯りの焼き込み','月までぼんぼり','二重露光・灯影'];
export const series=[
  {key:'C',code:'C',id:'club',title:club,label:'Pizza',files:clubNames},
  {key:',',code:'Comma',id:'hina',title:'Hina Parade',label:'Hina',files:tiers},
  {key:'.',code:'Period',id:'lamps',title:'Lantern Parade',label:'Lanterns',files:lamps},
];
export const spacingStart=clubStart+series.length*sets.length;
export const spacingFiles=['minamimon','The South Gate'] as const;
export const fileCount=spacingStart+spacingFiles.length;
export const festivalCues:ReadonlyArray<readonly [string,string]>=[
  ['雛壇と雪洞','12のアプリを雛壇と灯りが交互に巡る32小節'],
  ...series.slice(1).flatMap(s=>s.files.map(name=>[name,s.title] as const)),
];

// First eight desks cut every two bars, then settle into four-bar solos.
const relay=[0,10,1,11,2,3,4,5,6,8,9,7];
export function seriesCut(beat:number,collection:number){
  const fast=beat<64;
  const cut=fast?Math.floor(beat/8):8+Math.floor((beat-64)/16);
  const offset=collection<0?1+cut%2:collection;
  return {file:clubStart+sets.length*offset+relay[cut]!,beat:fast?beat%8*2:beat%16};
}
export function drawFestival(c:C,a:RenderInput,index:number,beat:number) {
  const cut=seriesCut(beat,-1);
  drawFile(c,a,index?clubStart+sets.length+index:cut.file+1,index?beat:cut.beat);
}
export function drawClub(c:C,a:RenderInput,index:number,beat:number) {
  const cut=seriesCut(beat,0);
  drawFile(c,a,index?catalog.length-1+index:cut.file+1,index?beat:cut.beat);
}
export const highlights=[0,5,10,18,20,32,29,39];
export const looseLines=[4,10,14,8,19,23,29,36];

function print(c:C,kind:App,i:number,b:number,a:RenderInput,title:string) {
  c.save();c.translate(72,116);
  c.beginPath();c.rect(0,0,1248,744);c.clip();
  if(i===8)(kind==='layout'?latinComposition:kernWord)(c,b,a);
  else if(i>=6)drawSpringPrint(c,kind==='raster'?1:kind==='vector'?2:3,i===7,b,a);
  else if(kind==='layout')drawLayoutFile(c,i,b,a);
  else if(i===5)(kind==='raster'?ad:seal)(c,b,a);
  else (kind==='raster'?paintFiles:pathFiles)[i]!(c,b,a);
  c.restore();
  applyArtwork(c,72,116,1248,744);
  if(i===8){
    const state=kind==='layout'?latinCompositionState(b):
      {...kernWordState(b),font:'Minamimon',style:'Black',size:216,leading:259,tracking:0,page:1};
    desk(c,kind,5,b,0,state.tracking,0,title,state);
  } else desk(c,kind,i%5,b,0,0,0,title);
}

// Public indices are one-based. 0 selects the original 32-bar opening.
export function drawFile(c:C,a:RenderInput,index:number,beat:number,pass=0) {
  const id=index?index-1:highlights[Math.floor(beat/16)]!;
  const spacing=id>=spacingStart;
  const special=id>=clubStart&&!spacing;
  const bank=spacing?2+id-spacingStart:special?(id-clubStart)%sets.length:Math.floor(id/5);
  const i=spacing?8:special?5+Math.floor((id-clubStart)/sets.length):id%5, b=beat%16;
  const scale=Math.min(a.w/1600,a.h/900);
  c.save();
  try {
    box(c,0,0,a.w,a.h,'#141316');
    c.translate((a.w-1600*scale)/2,(a.h-900*scale)/2);c.scale(scale,scale);
    c.beginPath();c.rect(0,0,1600,900);c.clip();
    if(!bank&&i===5)delivery(c,b,a);
    else if(!bank)drawFinderFile(c,i,b,a);
    else if(bank<=3)print(c,(['raster','vector','layout'] as const)[bank-1]!,i,b,a,spacing?spacingFiles[id-spacingStart]!:special?series[i-5]!.files[bank]!:catalog[id+1]![0]);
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
