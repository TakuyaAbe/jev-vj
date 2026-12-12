import {ease,grotesk,imprint} from '../press/composition';
export {mincho,gothic,grotesk} from '../press/composition';
export {box,label,dot,cursor} from './desk';
export type C=CanvasRenderingContext2D;
export const TAU=Math.PI*2;
export const ramp=(t:number,start:number,end:number)=>ease((t-start)/(end-start));
export const ink='#171516',paper='#f8f3e4',vermilion='#ff4320';
export function type(c:C,s:string,x:number,y:number,w:number,h:number,col:string,font=grotesk,weight=800){
  imprint(c,s,weight+' 180px '+font,x,y,w,h,col);
}
export function line(c:C,path:string,col:string,width=2) {
  c.lineWidth=width; c.strokeStyle=col; c.stroke(new Path2D(path));
}
export function fill(c:C,path:string,col:string|CanvasGradient) {
  c.fillStyle=col; c.fill(new Path2D(path));
}
export function ellipse(c:C,x:number,y:number,w:number,h:number,col:string|CanvasGradient,r=0){
  c.beginPath();c.ellipse(x,y,w,h,r,0,TAU);c.fillStyle=col;c.fill();
}
export function fade(g:CanvasGradient,...colors:string[]) {
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  return g;
}
export function points(c:C,xy:number[],col:string,width=0){
  c.beginPath();c.moveTo(xy[0]!,xy[1]!);
  for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j]!,xy[j+1]!);
  if(width){c.lineWidth=width;c.strokeStyle=col;c.stroke()}
  else{c.closePath();c.fillStyle=col;c.fill()}
}
let dust:HTMLCanvasElement|undefined;
export function grain(c:C,opacity=.095) {
  if(!dust){
    dust=document.createElement('canvas');dust.width=337;dust.height=307;
    const g=dust.getContext('2d')!,data=g.createImageData(dust.width,dust.height);
    let seed=717;
    for(let k=0;k<data.data.length;k+=4){
      seed=Math.imul(1664525,seed)+1013904223|0;
      data.data[k]=data.data[k+1]=data.data[k+2]=seed>0?255:0;
      data.data[k+3]=(seed>>>13)&255;
    }
    g.putImageData(data,0,0);
  }
  c.save();c.globalAlpha=opacity;c.fillStyle=c.createPattern(dust,'repeat')!;
  c.fillRect(0,0,1248,744);c.restore();
}
