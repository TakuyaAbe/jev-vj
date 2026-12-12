import type { RenderInput } from '../../types';
import { ramp,type C,TAU } from './print-tools';

export { box,dot,points,type,ellipse,label,gothic,grotesk,mincho,ramp,fade,grain,cursor,TAU,type C } from './print-tools';
export const black='#090910',paper='#efe4cb',lacquer='#ff3922',peach='#ffb0cc',ice='#89c9f9',lime='#d2f468';
export const seed=(n:number)=>frac(Math.sin(n*934.709+73.32)*71954.791);
export function frac(x:number){return x-Math.floor(x)}
export function crop(c:C,x:number,y:number,w:number,h:number,r=0) {
  c.beginPath();
  if(r)c.roundRect(x,y,w,h,r);
  else c.rect(x,y,w,h);
  c.clip();
}
export function stroke(c:C,col:string|CanvasGradient,w=1){
  c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
export function ring(c:C,x:number,y:number,r:number,col:string,w=1){
  c.beginPath();c.arc(x,y,r,0,TAU);stroke(c,col,w);
}
export function score(beat:number,a:RenderInput){
  const b=beat%64;
  return {
    b, section:Math.floor(b/16), t:b*TAU/64,
    // Three independent envelopes. Recede before the loop point.
    grow:ramp(b,10,22)-ramp(b,55,64),
    turn:ramp(b,27,36)-ramp(b,46,56),
    ghost:ramp(b,45,50)-ramp(b,58,64),
    tap:.48*Math.exp(-5*(b%1))+.22*a.beatPulse+.30*a.bass,
    low:a.bass, high:a.high,
  };
}
export type Score=ReturnType<typeof score>;
export type Study=(c:C,s:Score)=>void;
