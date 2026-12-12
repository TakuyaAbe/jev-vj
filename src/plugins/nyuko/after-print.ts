import type {RenderInput} from '../../types';
import {type C,TAU,ramp} from './print-tools';
import {negatives} from './after-print-negatives';
import {paths} from './after-print-paths';
import {folios} from './after-print-folios';

export const printNames=[
  ['舌の上の真珠','青写真の枝','運河の裏返し','盲点の半月','桜貝の断面','夜行の焦点','発熱する桃','燕の焼き付け','磁気の輪','桃色走査線'],
  ['ほどけない水引','うぐいすの口笛','花菱の折り目','空席の旋回','針の林','月の扇','横顔の壺','三層の塔','庭を横切る鯉','やわらかい活字'],
  ['山路を登りながら','イーハトーヴォの風','一坪の空','月下の電話','風の標本','残高の合わない夜','灯を食べる','砂時計の中の町','遠回りの切符','最後の読点'],
] as const;

// Four movements of four bars. The sustained envelope is independent of
// the beat detector. The impulse and the low band also work on a retrigger.
export interface Score {
  b:number; t:number; act:number; local:number; rise:number; peak:number;
  kick:number; low:number; air:number;
}
export type Plate=(c:C,s:Score)=>void;
const programs=[negatives,paths,folios];
export function afterPrint(c:C,bank:number,i:number,b:number,a:RenderInput){
  const local=b%16;
  const draw=programs[bank-1]![i]!;
  c.save();
  try {
    draw(c,{b,t:b*TAU/64,act:Math.floor(b/16)%4,local,
      rise:ramp(b,9,27)*(1-ramp(b,45,62)),peak:ramp(b,25,35)*(1-ramp(b,44,56)),
      kick:a.beatPulse,low:a.bass,air:a.high});
  } finally {c.restore()}
}
