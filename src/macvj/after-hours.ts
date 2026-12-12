import type {RenderInput} from '../types';
import {desk} from '../plugins/nyuko/desk';
import {applyArtwork} from '../plugins/nyuko/artwork';
import {printNames,afterPrint} from '../plugins/nyuko/after-print';
import {screenNames,afterScreen} from '../plugins/nyuko/after-screen';
import {spaceNames,afterSpace} from '../plugins/nyuko/after-space';
import {drawRisoFile} from '../plugins/nyuko/riso-files';
import {drumNames} from '../plugins/nyuko/after-drums';
import {drawLightroomFile} from '../plugins/nyuko/lightroom';
import {exposureNames} from '../plugins/nyuko/after-exposure';

export const afterNames=[
  screenNames[0],...printNames,screenNames[1],screenNames[2],spaceNames[0],
  drumNames,screenNames[3],spaceNames[1],spaceNames[2],exposureNames,
] as const;
export const sceneBeats=64;
// Ten movements. Each visits all twelve rooms once. Vary the order so the
// same pair of windows doesn't keep turning up on every five-minute mark.
const orders=[
  [0,4,8,1,2,9,3,6,5,11,7,10],
  [3,9,11,0,6,7,5,4,1,2,10,8],
  [1,5,6,8,9,2,7,4,10,0,3,11],
  [8,6,0,11,2,5,3,10,4,7,9,1],
  [9,2,4,1,7,6,10,11,8,3,0,5],
  [6,8,3,4,11,0,1,9,5,10,2,7],
  [6,10,1,0,7,8,11,9,5,4,3,2],
  [4,7,5,2,0,3,9,1,11,10,8,6],
  [10,3,8,6,1,4,11,2,0,7,5,9],
  [5,11,9,6,2,8,4,10,3,1,7,0],
];
export const score=orders.flatMap((row,edition)=>row.map(bank=>({bank,edition})));
export const scoreBeats=sceneBeats*score.length;

export function playEdition(c:CanvasRenderingContext2D,bank:number,i:number,b:number,a:RenderInput,pass:number){
  c.save();
  try{
    c.fillStyle='#111114';c.fillRect(0,0,1600,900);
    if(bank>=1&&bank<=3){
      c.save();
      c.translate(72,116);
      c.beginPath(); c.rect(0,0,1248,744); c.clip();
      afterPrint(c,bank,i,b,a);
      c.restore();
      applyArtwork(c,72,116,1248,744);
      desk(c,(['raster','vector','layout'] as const)[bank-1]!,i%5,b%16,0,0,0,afterNames[bank]![i]!);
    }else if(bank===7)drawRisoFile(c,8+i,b,a,pass);
    else if(bank===11)drawLightroomFile(c,8+i,b,a);
    else if(bank===6||bank===9||bank===10)afterSpace(c,bank,i,b,a);
    else afterScreen(c,bank,i,b,a);
  }finally{c.restore()}
}
