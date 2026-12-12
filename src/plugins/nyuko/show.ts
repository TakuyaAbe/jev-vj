import {mark} from './marks';
import type { RenderInput } from '../../types';
import {applyArtwork} from './artwork';
import { ease, grotesk, mincho, imprint } from '../press/composition';
import { box, cursor, dot, label, desk, type App } from './desk';
import { copies, doll, raster } from './raster';
import { blossom, vector } from './vector';
import { layout, preflightErrors, tracking } from './layout';

type C = CanvasRenderingContext2D;
const W=1248, H=744, blue='#156dff', black='#1d1121', paper='#fff1d3', red='#f22731';
const tween=(b:number,start:number,end:number)=>ease((b-start)/(end-start));
const ink='900 300px '+grotesk;
function select(c:C,x:number,y:number,w:number,h:number) {
  c.strokeStyle=blue; c.lineWidth=2; c.strokeRect(x,y,w,h);
  for (const dx of [0,.5,1]) for (const dy of [0,.5,1]) {
    if (dx===.5&&dy===.5) continue;
    box(c,x+w*dx-5,y+h*dy-5,10,10,blue);
    box(c,x+w*dx-3,y+h*dy-3,6,6,'white');
  }
}
function shortcut(c:C,key:string) {
  box(c,538,597,172,91,'#17131af2',16);
  label(c,'⌘ '+key,624,646,52,'#fff',600,'center');
}

// The same pasteboard object connects the source file, the vector drawing
// and the print. Scale about the centre of the doll, not its top edge.
function paste(c:C,b:number) {
  const r=1-tween(b,.6,4);
  const s=1.07*r;
  doll(c,624,372-s*315,s,.85,.85);
  const x=624-330*s, y=372-315*s;
  select(c,x,y,660*s,630*s);
  if(b<1.2) shortcut(c,'V');
  cursor(c,x,y,b>.55);
}

// Duplicate the blossom into the first two blend endpoints before dropping
// its fills. Both passes use the same flower geometry as the editable scene.
function pasteboard(c:C,b:number,a:RenderInput) {
  if (b<4) {
    blossom(c,0,a,false);
    paste(c,b);
    return;
  }
  const p=tween(b,14,15.7);
  if(!p) return vector(c,0,(b-4)*1.5,a);
  for(const sign of [-1,1]){
    c.save();
    c.beginPath(); c.rect(sign===1?624:0,0,624,744); c.clip();
    box(c,0,0,W,H,'#fff6dc');
    c.translate(624+sign*p*382,372+sign*p*51);
    c.scale(1-.25*p,1-.25*p);
    c.translate(-624,-372);
    blossom(c,15,a,false);
    c.restore();
  }
  c.save(); c.globalAlpha=tween(b,15.25,16);
  vector(c,2,0,a); c.restore();
}

// Final two-colour type plate, with the petal contours from the tunnel
// reinterpreted as a radiating rosette. Kept still across the final cut.
function poster(c:C,clicked=false) {
  box(c,0,0,W,H,paper);
  const x=624,y=328;
  c.save(); c.translate(x,y);
  for(let j=0;j<5;j++){
    c.save(); c.rotate(Math.PI*2*j/5);
    c.beginPath(); c.moveTo(0,55);
    c.bezierCurveTo(-420,-193,-93,-411,0,-288);
    c.bezierCurveTo(93,-411,420,-193,0,55);
    c.fillStyle='#ff84a0'; c.fill();
    c.clip();
    for(let k=0;k<81;k++){
      c.beginPath(); c.moveTo(0,25); c.lineTo(-305+7.6*k,-375);
      c.lineWidth=3.3; c.strokeStyle=red; c.stroke();
    }
    c.restore();
  }
  dot(c,0,6,234,'#ffbb21');
  c.restore();
  imprint(c,'雛','900 300px '+mincho,27,31,284,261,black);
  imprint(c,'祭','900 300px '+mincho,36,304,273,257,black);
  imprint(c,'03',ink,941,36,271,192,black);
  imprint(c,'03',ink,941,244,271,192,red);
  box(c,952,465,251,4,black);
  label(c,'桃　 の　 節　 句',1077,509,29,black,700,'center');
  box(c,952,547,251,4,black);
  doll(c,x,20,.96,clicked?1:.42);
  box(c,0,594,W,150,black);
  imprint(c,'HINAMATSURI',ink,23,610,W-46,115,paper);
}

function saveDialog(c:C,b:number) {
  const p=tween(b,125,125.22);
  const hover=b>127.25, down=b>=127.65;
  c.save(); c.translate(800,450); c.scale(.9+.1*p,.9+.1*p);
  c.globalAlpha=p;
  c.shadowBlur=50; c.shadowColor='#08041166'; c.shadowOffsetY=20;
  box(c,-282,-106,564,212,'#3a3a3c',11);
  c.shadowColor='transparent';
  box(c,-281,-105,562,35,'#303032',10);box(c,-281,-85,562,15,'#303032');
  mark(c,3,0,-87,17);
  label(c,'Save changes to the document before closing?',0,-32,18,'#fff',600,'center');
  label(c,'ひなまつり_最終_修正_最終2_入稿用.indd',0,-2,14,'#cdcdd1',400,'center');
  label(c,'If you don’t save, your changes will be lost.',0,21,13,'#cdcdd1',400,'center');
  for(const [j,text] of ["Don’t Save",'Cancel','Save'].entries()){
    const x=[-258,46,158][j]!,w=j?100:124;
    box(c,x,52,w,32,j===2?'#307af6':j===0&&hover?down?'#9b251a':'#da4934':'#57575b',6);
    label(c,text,x+w/2,68,14,'#fff',500,'center');
  }
  const f=tween(b,125.75,127.35);
  cursor(c,212-401*f+Math.sin(b*11)*2,70-42*Math.sin(f*Math.PI)+Math.cos(b*6)*3,down);
  c.restore();
}

function final(c:C,b:number) {
  c.save(); c.scale(1600/W,900/H); poster(c,b>=127.65); c.restore();
  applyArtwork(c,0,0,1600,900);
  if(b>=125) saveDialog(c,b);
}

// A camera pullback reveals that the tunnel is one linked image on a spread.
// Keep the last vector frame fixed relative to the link's bounds.
function pullback(c:C,b:number,a:RenderInput) {
  const u=tween(b,0,8);
  box(c,0,0,W,H,'#67676a');
  c.save();
  c.translate(624-267*u,372-60*u);
  const scale=1-u*.606;
  c.scale(scale,scale); c.translate(-624,-372);
  box(c,-97,-245,2794,1554,'#18151964');
  box(c,-110,-259,2794,1554,'#fff9e9');
  box(c,1286,-259,3,1554,'#d7cfc1');
  imprint(c,'HINAMATSURI',ink,-8,-197,1254,152,black);
  c.save(); c.beginPath(); c.rect(0,0,W,H); c.clip();
  vector(c,2,15.999,a);
  c.restore();
  imprint(c,'03.03',ink,-10,805,1264,385,black);
  c.save(); c.translate(1349,100);
  poster(c);
  c.restore();
  box(c,1349,-121,W,5,black); box(c,1349,1083,W,5,black);
  label(c,'桃　の　節　句　　　　図　版　集',1357,-24,54,black,600);
  label(c,'第　三　号',2580,-24,50,black,600,'right');
  label(c,'パス、ブレンド、そして春。',1357,967,57,black,600);
  for(let j=0;j<2;j++) label(c,'0'+(4-j),600+j*1379,1242,41,black,600,'center');
  const f=tween(b,8,12);
  if(b>4){
    select(c,0,0,W,H);
    box(c,-4,-4,70,70,blue); label(c,'↗',32,30,55,'white',500,'center');
    if (b<12) cursor(c,W*(.5+.4*f),H*(.5+.4*f),b>=8&&b<8.3);
  }
  c.restore();
  if(b>=9) {
    const f=tween(b,9,10);
    box(c,246,411,253,44*f,'#282629',4);
    if(f>.7) label(c,'↗   桃の花_ブレンド.ai',373,434,14,'#f5f2fc',500,'center');
  }
  if(b>=12) cursor(c,369+tween(b,12,15)*539,376+42*Math.sin(b),b>=15.5);
}

// The printed image disappears underneath its production marks.
function proof(c:C,b:number) {
  box(c,0,0,W,H,'#59585c');
  const s=.82;
  c.save(); c.translate(624,372); c.scale(s,s); c.translate(-624,-372);
  box(c,-9,-9,W+18,H+18,'white');
  poster(c);
  for(const x of [0,W]) for(const y of [0,H]){
    const dx=x?1:-1, dy=y?1:-1;
    for(const d of [0,10]){
      box(c,x+d*dx,y+18*dy,1.5,41*dy,'white');
      box(c,x+18*dx,y+d*dy,41*dx,1.5,'white');
    }
  }
  select(c,0,0,W,H);
  const n=Math.floor(3+Math.pow(b*.75,2));
  for(let k=0;k<n;k++){
    const x=1+((k*433+78)%1247),y=(k*251+55)%743;
    box(c,x,-95,1.25,953,'#00fffa');
    box(c,-143,y,1556,1.2,'#f001ce');
    if(k%5===0){
      box(c,x-12,y-12,24,24,'#e70000'); label(c,'+',x,y,25,'white',700,'center');
    }
  }
  cursor(c,(n*433+78)%1247,(n*251+55)%743,true);
  c.restore();
}

function renderPage(c:C,app:App,i:number,b:number,a:RenderInput,beat:number) {
  if (beat>=64 && beat<80) pullback(c,beat-64,a);
  else if (beat>=96 && beat<108) proof(c,beat-96);
  else {
    if(beat>=32 && beat<48) pasteboard(c,b,a);
    else ({raster,vector,layout})[app](c,i,b,a);
    if(beat>=31 && beat<32) shortcut(c,'C');
  }
}

function frame(c:C,a:RenderInput,slot:number,b:number,beat:number) {
  const app:App=slot<5?'raster':slot<10?'vector':'layout';
  const i=slot%5;
  const pull=beat>=64&&beat<80, proofing=beat>=96&&beat<108;
  // Desk edges leave the projection as the camera enters the working area.
  const dolly=slot===7?tween(b,7.5,12):pull?1-tween(b,0,5):0;
  if(slot===14 && b>8 && b<12) {
    // Move in on Fix All before the click, then hold for two beats.
    const p=tween(b,8,10);
    c.translate(800,450); c.scale(1+1.34*p,1+1.34*p);
    c.translate(-800+p*248,-450+p*113);
  }
  if(dolly){
    c.translate(800,450);
    const s=1+.31*dolly;
    c.scale(s,s); c.translate(-800+dolly*104,-450-dolly*38);
  }
  box(c,0,0,1600,900,'#262629');
  c.save(); c.beginPath(); c.rect(72,116,W,H); c.clip(); c.translate(72,116);
  renderPage(c,app,i,b,a,beat);
  c.restore();
  applyArtwork(c,72,116,W,H);
  if(dolly<1) {
    const errors=proofing?Math.floor(b)+1:i===4?preflightErrors(b):i===0&&b<12?1:0;
    desk(c,app,i,b,copies(b),i===0?tracking(b):0,errors);
  }
}

// A beat of -1 denotes an individual 4-bar cue. The 32-bar
// arrangement has two unique shots, the link pullback and the marked proof.
export function draw(c:C,a:RenderInput,index:number,b:number) {
  c.save();
  try {
    const s=Math.min(a.w/1600,a.h/900);
    box(c,0,0,a.w,a.h,'#19191b');
    c.translate((a.w-1600*s)/2,(a.h-900*s)/2);
    c.scale(s,s);
    c.beginPath(); c.rect(0,0,1600,900); c.clip();
    if(index) frame(c,a,index-1,b,-1);
    else if(b<96) frame(c,a,[1,0,5,7,13,10][Math.floor(b/16)]!,b%16,b);
    else if(b<108) frame(c,a,13,b-96,b);
    else if(b<124) frame(c,a,14,b-108,b);
    else final(c,b);
  } finally { c.restore(); }
}
