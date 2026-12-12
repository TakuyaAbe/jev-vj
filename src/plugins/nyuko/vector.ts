import type { RenderInput } from '../../types';
import { cursor } from './desk';

type C = CanvasRenderingContext2D;
type XY = [number, number];
const turn = Math.PI * 2, blue = '#0065ff', ink = '#161535', paper = '#fff6dc';
const { cos, sin } = Math;
const mix = (x: number, y: number, t: number) => x + (y - x) * t;
function step(b: number, start: number, duration: number) {
  const t = Math.min(1, Math.max(0, (b - start) / duration));
  return t*t*(3-2*t);
}
function rect(c: C, color: string, x: number, y: number, w: number, h: number) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function disk(c: C, color: string, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r, 0, turn);
  c.fillStyle = color;
  c.fill();
}
function line(c: C, color: string, w: number, x: number, y: number, x2: number, y2: number) {
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(x2,y2);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function anchor(c: C, x: number, y: number, active = false, col = blue) {
  rect(c,col,x-5,y-5,10,10);
  if (!active) rect(c,'#fff',x-3,y-3,6,6);
}
function selection(c: C, x: number, y: number, w: number, h: number) {
  c.strokeStyle = blue;
  c.lineWidth = 1.4;
  c.strokeRect(x,y,w,h);
  for(let i=0; i<9; i++) if (i!==4) anchor(c,x+(i%3)*w/2,y+Math.floor(i/3)*h/2);
}
function hint(c: C, text: string, x: number, y: number, size = 13) {
  c.font = '500 '+size+'px -apple-system, "Helvetica Neue", sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const width = c.measureText(text).width+26;
  c.fillStyle = '#171820ed';
  c.beginPath();
  c.roundRect(x-width/2, y-size, width, 2*size, 5);
  c.fill();
  c.fillStyle = 'white';
  c.fillText(text,x,y+1);
}

// The end points stay pinned. Dragging just one handle changes the silhouette.
export function blossom(c: C, b: number, a: RenderInput, mouse=true) {
  rect(c,paper,0,0,1248,744);
  c.save();
  c.translate(622,375);
  const drag = step(b,1.2,2.45)-step(b,5.35,.6);
  const wild = step(b,6,2)-step(b,12.25,2.1);
  const spin = step(b,5.8,5.9)*turn/5;
  const scale = 1 + .05*a.bass + .045*a.beatPulse + .19*wild;
  for(let k=0;k<2;k++){
    c.save();
    c.rotate(-.42 + Math.PI*k);
    for (let j=0;j<3;j++){
      c.save();
      c.rotate((j-1)*.37 + sin(b*.7+j+k)*.046);
      const path=new Path2D('M50 0 Q410 -215 676 0 Q480 152 50 0');
      c.fillStyle=['#0b5942','#0ea379','#1ccda4'][j]!;
      c.fill(path);
      c.clip(path);
      line(c, paper,2,100,0,682,0);
      for(let z=100;z<660;z+=16)line(c,paper,1.6,z,0,z+117,-131);
      c.restore();
    }
    c.restore();
  }
  c.rotate(spin);
  c.scale(scale,scale);
  for(let j=0;j<5;j++){
    c.save();
    c.rotate(j*turn/5);
    const x = 226 + (j===1?132*drag:0) + wild*116*sin(b*1.15+j*2.05);
    const y = -171 + (j===1?145*drag:0) + wild*75*cos(b*1.37+j);
    const len = -302 - 22*sin(b*.7+j) - 21*a.bass;
    const path=new Path2D();
    path.moveTo(0,0);
    path.bezierCurveTo(-122,-80,-174,len-32,-16,len);
    path.lineTo(0,len+18);
    path.lineTo(16,len);
    path.bezierCurveTo(x,y-126,129,-79,0,0);
    const grad=c.createLinearGradient(0,0,0,-330);
    grad.addColorStop(0,'#ad002b');
    grad.addColorStop(.48,'#fe2156');
    grad.addColorStop(1,'#ff8193');
    c.fillStyle=grad;
    c.fill(path);
    c.save();
    c.clip(path);
    for(let z=0;z<23;z++) {
      const h = z/22-.5;
      c.beginPath();
      c.moveTo(0,-48);
      c.quadraticCurveTo(h*225,-204,h*134,-259+32*cos(z*2.3));
      c.strokeStyle='#ffddd05e';
      c.lineWidth=1.5;
      c.stroke();
    }
    c.restore();
    c.strokeStyle = blue;
    c.lineWidth=1.7;
    c.stroke(path);
    const chosen = j===1 || wild>.4;
    if(chosen){
      line(c,blue,1.8,16,len,x,y-126);
      line(c,blue,1.8,-16,len,-174,len-32);
      for(const [px,py] of [[x,y-126],[-174,len-32]] as XY[]){
        disk(c,'white',px,py,7);
        disk(c,blue,px,py,5.5);
      }
    }
    anchor(c,16,len,chosen);
    anchor(c,-16,len);
    anchor(c,0,len+18);
    c.restore();
  }
  for(let j=0;j<34;j++){
    c.rotate(turn/34);
    const r=98+28*sin(j*3.6+b*.41)+a.mid*21;
    line(c,paper,2.6,0,0,0,-r);
    disk(c,'#ffdf28',0,-r,6.5+2*a.high);
  }
  disk(c,'#ffdb08',0,0,46);
  for(let j=0;j<18;j++) disk(c,'#bc1723',Math.sqrt(j)*9*cos(j*2.4),Math.sqrt(j)*9*sin(j*2.4),3.8);
  anchor(c,0,0,true);
  c.restore();
  if(mouse&&b<6){
    const dx=drag*(132*cos(turn/5)-145*sin(turn/5));
    const dy=drag*(132*sin(turn/5)+145*cos(turn/5));
    const x=622+scale*(226*cos(turn/5)+297*sin(turn/5)+dx);
    const y=375+scale*(226*sin(turn/5)-297*cos(turn/5)+dy);
    cursor(c,x+132*(1-step(b,0,1)),y+81*(1-step(b,0,1)),b>=1.2&&b<5.9);
    if (drag>.02) hint(c,'ΔX  '+Math.round(dx*scale)+'   ΔY  '+Math.round(dy*scale),x-99,Math.min(y+56,711));
  }
}

// The fifteen portraits travel in perspective but their lacquer plates never
// change. Keep enough resolution for the near pass of the camera.
const portraits: HTMLCanvasElement[] = [];
const jet = '#0c0b17', red = '#ed202d', ivory = '#fff4df', leaf = '#ffc657', indigo = '#252888';
const brocade = [
  jet, red, ivory, red, ivory,
  indigo, '#174649', jet, '#174649', indigo,
  jet, '#95142d', '#35324a', '#194953', jet,
];

function portrait(c:C, n:number) {
  const lady = n>0 && n<5, musician = n>=5 && n<=9;
  const silk = brocade[n]!, trim = silk===ivory ? red : leaf;
  const path = (color:string, d:string, edge?:string, w=1.5) => {
    const p = new Path2D(d);
    c.fillStyle=color;
    c.fill(p);
    if(edge){ c.strokeStyle=edge; c.lineWidth=w; c.stroke(p); }
  };
  // The layered hem has one unbroken edge when viewed from the far end.
  path(jet,'M-95 51L-63 12H63L95 51L89 59L0 64L-89 59Z');
  path(red,'M-92 50L-40 13H40L92 50L0 61Z');
  path(ivory,'M-82 43H82L78 49L0 58L-78 49Z');
  path(jet,'M-62 42L-25 -8H25L62 42L0 58Z');
  path(lady ? jet : '#292435','M-15 4L-37 35L-10 50L0 36L10 50L37 35L15 4Z');
  path(ivory,'M-13 -24H13L21 -2L0 28L-21 -2Z');
  for (const s of [-1,1]){
    c.save(); c.scale(s,1);
    path(jet,'M8 -18L40 -3L77 16L94 48L41 55L13 48L31 7L14 -3Z',jet,3);
    path(trim,'M20 -6L73 16L92 44L44 51L20 47L40 11Z');
    path(silk,'M21 -9L70 12L89 40L48 48L24 43L39 8Z',jet);
    path(jet,'M40 11L73 22L61 23L78 36L48 26L39 32L28 41Z');
    path(silk===jet ? indigo : '#ffffff29','M61 14L85 37L76 36L67 23L43 6Z');
    // A single family crest above a spray of gold needles.
    const x=57, y=22, count=n%2?5:7;
    disk(c,jet,x,y,13);
    for(let k=0;k<count;k++) {
      const angle=k*turn/count;
      disk(c,trim,x+6.1*sin(angle),y-6.1*cos(angle),3.5);
    }
    disk(c,red,x,y,2.8);
    for(let k=0;k<5;k++) line(c,leaf,.95,39+k*2,43,62+k*5,32+k*1.5);
    // Cut the two lapels at different angles to suggest a crossed collar.
    path(jet,'M14 -15L48 -1L23 46L-1 55L-1 11Z');
    path(trim,'M13 -15L42 -2L0 53L0 9Z');
    path(silk,'M14 -15L39 -3L0 46L0 11Z');
    path(red,'M13 -18L29 -9L0 36L0 12Z');
    path(ivory,'M13 -18L24 -10L0 26L0 8Z');
    path(jet,'M14 -16L20 -11L0 19L0 7Z');
    c.restore();
  }

  // Narrow jaw, cut fringe, long red tails at the outer corners of the eyes.
  const hair = n===11?'#79717a':jet;
  path(hair,lady
    ? 'M-42 6L-33 -43Q-31 -64 0 -65Q31 -64 33 -43L42 6L26 -3L19 -31H-19L-26 -3Z'
    : 'M-26 -24L-28 -48Q-25 -63 0 -64Q25 -63 28 -48L26 -24L18 -17L-18 -17Z');
  path(ivory,'M-22 -47Q0 -58 22 -47L20 -27Q19 -15 0 -6Q-19 -15 -20 -27Z',jet,1.35);
  path('#f3bd9f','M-20 -37L-16 -23L-4 -10L-17 -19L-21 -28Z');
  if (lady) {
    path(jet,'M-27 -48L0 -57L27 -48L23 -32L18 -44L3 -46L0 -53L-2 -46L-18 -44L-23 -30Z');
    for(const s of [-1,1]){
      c.save(); c.scale(s,1);
      path(jet,'M22 -40L29 -35L27 -11L23 2L19 -19Z');
      path(indigo,'M29 -47L34 -8L31 -15Z');
      line(c,leaf,1,31,-49,36,-9);
      disk(c,red,35,-13,3.5);
      c.restore();
    }
  }
  for(const s of [-1,1]){
    c.save(); c.scale(s,1);
    path(jet,lady?'M4 -39Q11 -45 16 -41L12 -39Z':'M3 -38L16 -44L18 -42L5 -35Z');
    path(red,'M4 -31L21 -37L17 -30L13 -28Z');
    path(jet,'M3 -30Q9 -35 15 -33L20 -36Q16 -28 3 -30Z');
    c.restore();
  }
  path('#c47860','M0 -31L-2 -23L2 -22Z');
  path(red,'M-5 -18L0 -20L5 -18L0 -15Z');
  if(n===11||n===10) {
    path(hair,'M-14 -16L0 -21L14 -16L0 -18Z');
    path(hair,'M-9 -13L0 -9L9 -13L0 1Z');
  }
  if(n===1){
    path(leaf,'M-37 -67L-18 -59L-19 -77L-9 -66L0 -85L9 -66L19 -77L18 -59L37 -67L26 -49L0 -56L-26 -49Z',jet,2);
    path(jet,'M-11 -59L0 -77L11 -59Z');
    disk(c,red,0,-64,5);
    for(const s of [-1,1]){
      line(c,leaf,1.7,s*37,-66,s*37,-26);
      for (let j=0;j<4;j++)disk(c,leaf,s*37,-54+j*9,2.7);
    }
  }else if(lady){
    line(c,leaf,2.5,-39,-51,39,-62);
    for (const s of [-1,1]){
      disk(c,red,s*26,-50,6);
      disk(c,leaf,s*26,-50,2.5);
    }
  }else{
    path(jet,musician?'M-24 -50L-16 -70L2 -82L18 -72L24 -50Z':'M-25 -49L-23 -63L-13 -67L-10 -84H10L13 -67L23 -63L25 -49Z');
    path('#343247','M-15 -62L-1 -77L-7 -59Z');
    path(leaf,'M-25 -53Q0 -62 25 -53L25 -50Q0 -56 -25 -50Z');
    if(n===0) path(leaf,'M0 -77L7 -66L0 -60L-7 -66Z');
  }

  // Fan, offering dishes, percussion and flute identify the tiers at a glance.
  if(n===1||n===9){
    const fan='M0 51L-43 24Q0 -9 43 24Z';
    path(leaf,fan,jet,2);
    disk(c,red,0,24,10);
    for(let k=-5;k<=5;k++) line(c,'#743822',.85,0,50,k*8,12+k*k*.5);
    disk(c,jet,0,50,3);
  }else if(n===2||n===4){
    c.save();c.scale(n===2?1:-1,1);
    path(leaf,'M-16 40L-18 30L-8 24L-9 15H2V24L23 16L26 18L10 31L12 40Z',jet);
    rect(c,red,-13,33,23,3);
    c.restore();
  }else if(n===3||n===12||n===14){
    path(jet,'M-30 26H30L23 35H9L14 44H-14L-9 35H-23Z',leaf);
    for (let i=0;i<3;i++) rect(c,[red,ivory,leaf][i]!,-15+i*3,23-i*4,30-i*6,4);
  }else if(n>=5&&n<=7){
    const r=22-(n-5)*4;
    disk(c,jet,0,28,r+3); disk(c,leaf,0,28,r); disk(c,red,0,28,r-3);
    for(let k=0;k<3;k++)disk(c,jet,6*sin(k*turn/3),28-6*cos(k*turn/3),4.5);
    for(const s of [-1,1])line(c,ivory,3,s*31,37,s*21,9);
  }else if(n===8){
    line(c,jet,7,-52,1,9,-16);
    line(c,leaf,4,-52,0,9,-17);
    for(let k=0;k<4;k++) disk(c,jet,-39+k*6,-4-k*1.7,1.3);
  }else{
    path(leaf,'M-8 1L8 1L5 44H-5Z',jet,1.6);
    path(ivory,'M-5 3H-1V40Z');
  }
}

function doll(c:C,n:number) {
  let plate = portraits[n];
  if(!plate){
    plate=document.createElement('canvas');
    plate.width=588; plate.height=462;
    const g=plate.getContext('2d')!;
    g.scale(3,3); g.translate(98,88);
    portrait(g,n);
    portraits[n]=plate;
  }
  c.drawImage(plate,-98,-88,196,154);
}
function arrange(c:C,b:number,a:RenderInput) {
  rect(c,'#f3bd54',0,0,1248,744);
  const xLock=step(b,2.05,.72), yLock=step(b,4,.65);
  const orbit=step(b,6.7,4.3);
  const fly=step(b,11.4,4.6);
  for(let k=0;k<12;k++){
    rect(c,k%2?'#ffe18c':'#efb34f',k*104,0,104,744);
    rect(c,'#ffd476',k*104,0,6,744);
  }
  const list=[]; let n=0;
  for(let r=0;r<5;r++){
    const count=[2,3,5,2,3][r]!;
    const y=101 + r*142;
    const drop=step(b,4.55+.12*r,1.4)*720;
    rect(c,'#a81c41',0,y+36+drop,1248,105);
    rect(c,'#e42837',0,y+41+drop,1248,96);
    rect(c,'#ffbd66',0,y+51+drop,1248,3);
    for(let j=0;j<count;j++){
      const z=(n++-7)*129;
      const theta=orbit*1.21 + fly*.9;
      const depth=1240-z*cos(theta)*orbit-fly*870;
      const s=1240/depth;
      const x=624 + mix((j-(count-1)/2)*228*(1-xLock),z*sin(theta)+300*fly,orbit)*s;
      const py=375+mix((y-375)*(1-yLock),-z*.19+fly*58,orbit)*s;
      list.push({x,py,s,n:n-1,depth});
    }
  }
  if(yLock>0&&orbit<.4){
    line(c,'#fb0b90',1,624,0,624,744);
    line(c,'#fb0b90',1,0,375,1248,375);
  }
  list.sort((u,v)=>v.depth-u.depth);
  for (const {x,py,s,n} of list){
    if(s<=0 || Math.abs(x-624)>624+s*110) continue;
    c.save();
    c.translate(x,py);
    const mag = s*(.899+a.beatPulse*.03 + .07*yLock);
    c.scale(mag,mag);
    doll(c,n);
    c.restore();
    if (b>=.88&&b<6.7) selection(c,x-mag*96,py-mag*86,mag*192,mag*150);
  }
  if(b<6.7){
    const u=step(b,0,.88),v=step(b,.92,.7);
    if(!v){
      c.setLineDash([5,4]);
      c.strokeStyle=blue;
      c.lineWidth=1.5;
      c.strokeRect(39,12,1165*u,715*u);
      c.setLineDash([]);
    }
    cursor(c,39+u*1165-417*v,12+715*u-517*v,b<.88);
    if(b>1.4)hint(c,b<3.8?'Horizontal Align Center':'Vertical Align Center',912,239);
  }
}

// In log-radius space a constant forward speed becomes an outward acceleration.
// Each of the 256 intermediate paths is a cross section perpendicular to the camera.
function blend(c:C,b:number,a:RenderInput) {
  rect(c,'#0a071b',0,0,1248,744);
  const count=1+[0,0,4,8,16,32,64,128,256][Math.min(8,Math.floor(b))]!;
  const morph=step(b,2,6.5), rush=step(b,6,5);
  const scroll=(b-5)*16+.98*a.bass;
  const wave=(k:number,t:number)=>Math.sin(t*turn*k+b*.54);
  const angle=b*.29;
  for(let j=0;j<=count;j++){
    const t=j/count;
    const z=(j+((scroll%1+1)%1)*rush)/count;
    const center=(1-z)*rush;
    const cx=624+mix((t-.5)*765,center*250*sin(b*.9-z*3.1)*sin(z*3.12),morph);
    const cy=372+mix((t-.5)*102,center*150*cos(b*.67-z*4.4)*sin(z*3.12),morph);
    const r = mix(239, 9.7*Math.exp(z*4.84)*(1+.08*a.bass),morph);
    const rot=angle+z*(1.74+2.4*morph)+.39*sin(z*9+b*.74)+.22*wave(2,z);
    const pinch=.59+.16*sin(12*z+.83*b)+a.mid*.1;
    c.save();
    c.translate(cx,cy);
    c.rotate(rot);
    c.scale(r,r);
    const arms=5;
    c.beginPath();
    c.moveTo(1,0);
    for(let k=0;k<arms;k++){
      const mid=(k+.5)*turn/arms;
      const phi=(k+1)*turn/arms;
      const deep=pinch+.1*sin(1.3*b+k*3.77+6*z);
      const l=.48+.09*cos(z*14+k*1.257+b*.57);
      c.bezierCurveTo(cos(mid-l),sin(mid-l),deep*cos(mid-l*.42),deep*sin(mid-l*.42),deep*cos(mid),deep*sin(mid));
      c.bezierCurveTo(deep*cos(mid+l*.42),deep*sin(mid+l*.42),cos(mid+l),sin(mid+l),cos(phi),sin(phi));
    }
    c.closePath();
    const hue=Math.round(323+z*(186+352*morph)+angle*32);
    const stripes=rush*(.5-.5*cos(z*turn*12));
    const light=63-29*stripes+7*wave(3,z);
    c.lineWidth= mix(4,Math.max(1.2,r*.009)*(1+.38*stripes),morph)/r;
    c.strokeStyle='hsl('+hue+',100%,'+light+'%)';
    c.stroke();
    if (j===0 || j===count || j%16===0 && count===257) {
      c.lineWidth=1/r;
      c.strokeStyle='#ffffffa8';
      c.stroke();
    }
    c.restore();
    if (!rush && (j===0 || j===count)) {
      for(let m=0;m<arms;m++){
        const p=m*turn/arms+rot;
        anchor(c,cx+r*cos(p),cy+r*sin(p),false,'#5483ff');
      }
    }
  }
  if (b<6.8) {
    const t=step(b,.37,1.27);
    line(c,'#467cfc',1,242,321,1006,423);
    anchor(c,242,321);anchor(c,1006,423);
    if (b>1.61)hint(c,'Specified Steps    '+(count-1),624,657,14);
    cursor(c,242+t*764,321+t*102,b<.32||b>1.55&&b<2);
  }
}

// Fill and wire views share geometry, including the hidden parts under the fan.
function outline(c:C,b:number,a:RenderInput){
  const wire=b>=3&&b<5||b>=7&&b<8||b>=9&&b<12||b>=13&&b<14;
  const k=step(b,0,2.6)-step(b,12,3.3);
  rect(c,wire?'white':'#fde8b8',0,0,1248,744);
  function path(p:Path2D,col:string,edge=ink,w=1.4) {
    if(!wire) {
      c.fillStyle=col;
      c.fill(p);
    }
    c.strokeStyle=wire?'#121212':edge;
    c.lineWidth=wire?1.1:w;
    c.stroke(p);
  }
  function circle(x:number,y:number,r:number,col:string){
    const p=new Path2D();p.arc(x,y,r,0,turn);
    path(p,col,col);
  }
  c.save();
  c.translate(624,488);
  c.scale(1+.28*k,1+.28*k);
  circle(0,-122,364+a.bass*18,'#ef3922');
  for(let j=0;j<5;j++) {
    c.save();
    c.translate(462*cos(j*turn/5+b*.22),-202+176*sin(j*turn/5+b*.22));
    c.rotate(sin(b+j));
    for(let l=0;l<5;l++){
      circle(0,-34,26,j%2?'#fff5dc':'#f8878f');
      c.rotate(turn/5);
    }
    circle(0,0,15,ink);
    c.restore();
  }
  function wave(row:number) {
    const left=(b*56+row*70)%140;
    for(let j=-6;j<=5;j++){
      const x=j*140+left;
      const y=row*48-45+7*sin(x/200+b*1.8);
      for(let t=0;t<6;t++) {
        const p=new Path2D();
        p.arc(x,y,82-13*t,Math.PI,turn);
        p.lineTo(x+82-13*t,y+55);p.lineTo(x-82+13*t,y+55);
        p.closePath();
        path(p,row%2?'#193977':'#045388',paper,2.4);
      }
    }
  }
  wave(0);wave(1);wave(2);
  c.save();
  c.translate(0,68);
  c.rotate(.18*sin(b*.54));
  const spread=.43+.85*step(b,.2,2.5)-.47*step(b,7,2)+.45*step(b,9.2,2.1)+.07*a.beatPulse;
  for(let j=-13;j<=13;j++) {
    c.save();
    c.rotate((j+.5)*spread/13.5);
    const l=430*Math.tan(spread/27);
    const wedge=new Path2D();
    wedge.moveTo(-l,-430);wedge.lineTo(l,-430);wedge.lineTo(.49*l,-210);wedge.lineTo(-.49*l,-210);wedge.closePath();
    path(wedge,j%2?'#f3ba54':'#fff3cd','#ad6f28');
    const bar=new Path2D();
    bar.moveTo(-4,-219);bar.lineTo(4,-219);bar.lineTo(3,16);bar.lineTo(-3,16);bar.closePath();
    path(bar,ink);
    circle(0,-402,4,'#cf1729');
    if (!(j%3)){
      for(let q=0;q<5;q++)circle(10*cos(turn*q/5),-334+10*sin(turn*q/5),7,'#e93848');
      circle(0,-334,4,ink);
    }
    c.restore();
  }
  circle(0,0,20,ink);circle(0,0,9,paper);
  c.restore();
  for(let row=3;row<=7;row++)wave(row);
  c.restore();
  if(wire||b%1<.52&&[5,8,12,14].includes(Math.floor(b)))hint(c,'⌘  Y',624,661,34);
}

function booleanArt(c:C,b:number,a:RenderInput){
  const i=Math.floor(b/4), t=b%4;
  const p=step(t,.24,1.75), set=t>=2;
  const r=225+a.bass*22;
  const x=624-224+p*155;
  const y=352+sin(b*.9)*51;
  rect(c,['#fff1c8','#f7acc0','#9ee6dc','#f8e345'][i]!,0,0,1248,744);
  const A=new Path2D();A.arc(x,y,r,0,turn);
  const B=new Path2D();
  const sides=[3,4,4,3][i]!;
  const rot=[.38,.04,.7,.22][i]!+.15*sin(b)+.32*p;
  const cx=1248-x;
  for(let m=0;m<sides;m++) {
    const phi=turn*m/sides+rot-Math.PI*.5;
    const xx=cx+1.29*r*cos(phi),yy=685-y+1.29*r*sin(phi);
    if(m)B.lineTo(xx,yy);else B.moveTo(xx,yy);
  }
  B.closePath();
  const both=new Path2D(A);both.addPath(B);
  const outside=new Path2D(B);outside.rect(-800,-800,2800,2200);
  const colors=['#ff391f','#2821b4','#00876d','#181230'];
  const rate=step(t,2.18,1.19);
  if(!set) {
    c.fillStyle=colors[i]!;c.fill(A);
    c.globalAlpha=.85;
    c.fillStyle=colors[(i+1)%4]!;c.fill(B);
    c.globalAlpha=1;
    c.strokeStyle=blue;c.lineWidth=1.6;
    c.stroke(both);
    selection(c,x-r,y-r,2*r,2*r);
    anchor(c,cx,685-y,true);
    cursor(c,cx+16,685-y+12,t<1.96);
  } else {
    c.save();
    c.translate(624,358);
    c.rotate(rate*(i===2?Math.PI:-.34));
    const zoom=1+rate*(i===2 ? .83 : .33);
    c.scale(zoom,zoom);
    c.translate(-624,-358);
    for(let k=5;k>=0;k--){
      c.save();
      c.translate(-k*19*rate,k*16*rate);
      c.fillStyle=colors[(i+k)%4]!;
      if(i===0)c.fill(both);
      if(i===1){c.clip(outside,'evenodd');c.fill(A);}
      if(i===2){c.clip(A);c.fill(B);}
      if(i===3)c.fill(both,'evenodd');
      c.restore();
    }
    c.restore();
  }
  hint(c,['Unite','Minus Front','Intersect','Exclude'][i]!,624,666,15);
}

const tools=[blossom,arrange,blend,outline,booleanArt];
export function vector(c:C,i:number,b:number,a:RenderInput):void {
  c.save();
  tools[i]!(c,b,a);
  c.restore();
}

export { doll as courtFigure };
