import type {RenderInput} from '../../types';
import {finderNames,finderScreen} from './after-screen-finder';
import {boardNames,boardScreen} from './after-screen-board';
import {motionNames,motionScreen} from './after-screen-motion';
import {callNames,callScreen} from './after-screen-call';

export const screenNames=[finderNames,boardNames,motionNames,callNames] as const;

export function afterScreen(c:CanvasRenderingContext2D,bank:number,i:number,b:number,a:RenderInput){
  const play=bank===0?finderScreen:bank===4?boardScreen:bank===5?motionScreen:callScreen;
  play(c,i,b,a);
}
