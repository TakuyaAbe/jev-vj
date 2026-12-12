import { robe } from './robe';

type C = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const black = '#0c0b17', indigo = '#252044', white = '#fff4df';
const cinnabar = '#ed202d', garnet = '#960e24', gold = '#f2b542', light = '#ffe9a0';
const sides = [-1,1];
const tau = 2*Math.PI;

function fill(c:C,d:string,ink:Paint) {
  c.fillStyle=ink;
  c.fill(new Path2D(d));
}
function line(c:C,d:string,ink:Paint,width=1) {
  c.strokeStyle=ink;
  c.lineWidth=width;
  c.stroke(new Path2D(d));
}
function dot(c:C,x:number,y:number,r:number,ink:Paint) {
  c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=ink; c.fill();
}
function glaze(c:C,x:number,y:number,xx:number,yy:number,...inks:string[]) {
  const g=c.createLinearGradient(x,y,xx,yy);
  inks.forEach((color,j)=>g.addColorStop(j/(inks.length-1),color));
  return g;
}

function hair(c:C) {
  // One black mass anchors the gold ornaments and the two light cuts.
  fill(c,'M0 62 C-161 62 -131 175 -154 266 Q-162 332 -210 377 L0 452 L210 377 Q162 332 154 266 C131 175 161 62 0 62Z',black);
  for (const sign of sides) {
    c.save(); c.scale(sign,1);
    fill(c,'M132 130 C153 198 111 289 92 329 L167 348 C117 277 155 178 132 130',indigo);
    fill(c,'M137 179 Q124 328 195 369 L132 349 Q124 284 137 179','#413665');
    for (let j=0;j<8;j++) {
      const x=103+5*j;
      c.beginPath(); c.moveTo(x,171);
      c.bezierCurveTo(x+10,227,x-22,291,105+j*14,373);
      c.strokeStyle=j===7?gold:'#666198'; c.lineWidth=j===7?1.5:.68; c.stroke();
    }
    c.restore();
  }
  fill(c,'M-36 282 L-43 331 L0 394 L43 331 L36 282Z',white);
  fill(c,'M-36 282 L-40 311 L17 354 L39 322 L36 282Z','#e5a37c');
}

function face(c:C) {
  const mask='M0 123 C71 117 93 164 85 226 Q80 266 57 283 C37 299 18 314 0 315 C-18 314 -37 299 -57 283 Q-80 266 -85 226 C-93 164 -71 117 0 123Z';
  fill(c,mask,white);
  c.save(); c.clip(new Path2D(mask));
  fill(c,'M-100 98H96V241L75 233Q69 152 -59 164L-74 229L-97 256Z','#e4a776');
  // A single shaded cheek, like the second pass of a woodblock.
  fill(c,'M85 181L67 259 Q58 283 0 315 L108 314Z','#eda887');
  for(const side of sides) {
    c.save(); c.scale(side,1);
    const blush=c.createRadialGradient(83,224,1,83,224,47);
    blush.addColorStop(0,'#f6453eaf'); blush.addColorStop(1,'#e7253300');
    dot(c,83,224,47,blush);
    fill(c,'M16 189 Q21 180 46 177 L78 177 Q54 179 33 188 Q22 192 16 189',black);
    fill(c,'M25 193 Q44 184 61 184 Q42 186 25 193',garnet);
    c.restore();
  }
  // Offset bridge, tip, nostril. Retain pale skin between the three marks.
  fill(c,'M-3 224 Q-4 242 -11 254 L-4 258 L-7 254Z','#a9513d');
  fill(c,'M-6 254 L-1 232 L7 255 L1 258Z','#f3bf92');
  fill(c,'M5 257 Q10 252 13 256 Q9 255 5 257',garnet);
  fill(c,'M-23 274 Q-16 276 -7 271 Q-3 269 0 272 Q3 269 7 271 Q16 276 23 274 Q15 277 9 283 Q1 290 -9 283Z',cinnabar);
  fill(c,'M-23 274 Q-12 277 -5 275 L1 276 L8 275 Q13 277 23 274 Q-2 284 -23 274',garnet);
  fill(c,'M-10 280 L-2 283 L-4 281Z',white);
  dot(c,59,237,1.65,black);
  fill(c,'M0 154 L4 165 L0 172 L-4 165Z',cinnabar);
  c.restore();
  line(c,mask,'#361424',1.3);
  for(const side of sides){
    c.save(); c.scale(side,1);
    // A long swept fringe, then a blunt, inked hime cut at the cheekbone.
    fill(c,'M0 118 C20 121 89 100 102 156 L120 266 L82 258 L78 277 L75 183 Q28 169 0 145Z',black);
    fill(c,'M0 145 Q16 173 76 184 L77 196 Q21 172 0 145',black);
    fill(c,'M4 130 Q33 162 95 164 Q36 137 49 119Z',indigo);
    fill(c,'M13 135 Q43 154 70 157 Q49 150 41 141Z','#5d5688');
    fill(c,'M83 185 L104 203 L103 241 L83 224Z',indigo);
    fill(c,'M85 205 L99 216 L98 221 L85 212Z','#5d5688');
    for(let k=0;k<8;k++) {
      line(c,'M'+(80+k*4)+' 181 L'+(82+k*5)+' '+(251+k*2),'#413666',.65);
    }
    fill(c,'M97 240 L110 262 L134 356 L103 328Z',black);
    fill(c,'M88 253 L91 255 L99 303Z',black);
    fill(c,'M75 188 Q74 235 66 260 Q78 235 77 185',black);
    line(c,'M100 260 Q115 329 140 360',gold,1.1);
    c.restore();
  }
}

// Gold comb with a rising sun. A fan of gilt prongs breaks the silhouette
// at small scales, incised lines and pendant beads survive the eye close-up.
function crown(c:C) {
  const leaf=glaze(c,-134,0,130,20,'#ae5b14',gold,light,gold,'#c57322',light);
  const fan='M-111 63 Q-56 39 0 44 Q56 39 111 63 L73 130 Q0 111 -73 130Z';
  fill(c,fan,black); line(c,fan,leaf,3);
  for (let j=-7;j<=7;j++) {
    c.save(); c.translate(0,149); c.rotate(j*.121);
    const h=j===0?146:132-Math.abs(j)*3.2-(j%2===0?0:11);
    const d='M-3 -41 L-2 '+(10-h)+' L-6 '+(7-h)+' L0 '+(-h)+' L6 '+(7-h)+' L2 '+(10-h)+' L3 -41Z';
    fill(c,d,j%2?gold:light); line(c,d,black,1.1); dot(c,0,7-h,1.9,cinnabar);
    c.restore();
  }
  dot(c,0,73,39,black); dot(c,0,73,36,leaf); dot(c,0,73,31,black);
  dot(c,0,73,28,cinnabar);
  fill(c,'M-28 74 H27 Q23 99 0 101 Q-24 99 -28 74',garnet);
  for(let k=0;k<4;k++) {
    const y=77+k*5;
    line(c,'M-25 '+y+' h50',cinnabar,1.6);
  }
  for(const side of sides){
    c.save(); c.scale(side,1);
    // Two independent hairpins, with a narrow gap of negative space.
    fill(c,'M41 109 Q103 105 177 64 L157 95 Q120 118 70 119Z',black);
    fill(c,'M49 109 Q123 98 173 69 L155 93 L91 111Z',leaf);
    for(let j=0;j<10;j++) line(c,'M'+(110+j*5)+' '+(98-1.8*j)+' l-6 5',black,1.3);
    fill(c,'M67 116 Q135 126 188 92 L169 119 L128 135Z',black);
    line(c,'M95 119 Q137 125 181 99 L168 114 L126 129',leaf,3);
    for(let j=0;j<3;j++){
      const x=124+15*j,y=132-j*4, end=[219,270,197][j]!;
      line(c,'M'+x+' '+y+' V'+end,gold,2);
      for(let h=y+7;h<end-6;h+=13)dot(c,x,h,3.2,h%2?white:gold);
      c.save(); c.translate(x,end);
      fill(c,'M0 -12 L6 0 L0 12 L-6 0Z',light);
      if(j===1) {
        dot(c,0,11,6,cinnabar);
        fill(c,'M-4 17 L4 17 L12 76 L-10 73Z',cinnabar);
        fill(c,'M0 23 L11 76 L2 75Z',garnet);
        line(c,'M-2 20 L-4 69 M1 20 L4 72',gold,.9);
      }
      c.restore();
    }
    // Cast chrysanthemum at the hinge of each pendant.
    c.save(); c.translate(120,130); c.rotate(-.15);
    dot(c,0,0,30,black);
    for(let i=0;i<16;i++){
      c.rotate(tau/16);
      fill(c,'M0 -33 Q9 -17 0 -7 Q-9 -17 0 -33',i%2?gold:light);
    }
    dot(c,0,0,13,black); dot(c,0,0,10,cinnabar); dot(c,0,0,5,light);
    c.restore(); c.restore();
  }
  const band='M-96 100 Q0 113 96 100 L87 122 L0 143 L-87 122Z';
  fill(c,band,leaf); line(c,band,black,2.6);
  fill(c,'M-88 106 Q0 119 88 106 L84 118 L0 137 L-84 118Z',black);
  for(let j=-7;j<=7;j++){
    const x=j*11, y=124-Math.abs(j)*1.55;
    dot(c,x,y,2.45,light);
  }
  fill(c,'M0 93 L16 119 L0 146 L-16 119Z',light);
  fill(c,'M0 100 L10 119 L0 136 L-10 119Z',cinnabar);
  fill(c,'M0 100 V136 L10 119Z',garnet);
}

export function paintDoll(c:C) {
  hair(c);
  c.save(); robe(c); c.restore();
  face(c);
  crown(c);
}

function eyes(c:C,l:number,r:number,gaze:number) {
  for(const side of sides) {
    const open=side<0?l:r;
    c.save(); c.translate(0,222); c.scale(side,1);
    // The lower edge barely travels. The upper lid uncovers the iris like
    // a sliding screen, leaving a sharp red accent even with both eyes shut.
    const y=5-26*open, tip=-7-2*open;
    const lid=new Path2D();
    lid.moveTo(15,3); lid.bezierCurveTo(32,y,48,y-2,71,tip);
    lid.bezierCurveTo(48,3+12*open,32,5+9*open,15,3);
    lid.closePath();
    if(open>.02) {
      c.fillStyle='#fffdf5'; c.fill(lid);
      c.save(); c.clip(lid);
      const x=41+gaze*side;
      dot(c,x,-1,13,black);
      dot(c,x,-1,11,glaze(c,0,-6,0,11,black,'#85202b',cinnabar));
      dot(c,x,-1,7.6,black);
      dot(c,x-4*side,-3,2.25,white);
      dot(c,x+4*side,6,1.1,gold);
      c.restore();
    }
    c.beginPath();
    c.moveTo(16,2); c.bezierCurveTo(27,y-11,46,y-12,79,tip-15);
    c.lineTo(69,tip-1); c.bezierCurveTo(48,y-2,32,y,16,2);
    c.fillStyle=cinnabar; c.fill();
    c.beginPath(); c.moveTo(14,4); c.bezierCurveTo(32,y-8,50,y-9,83,tip-7);
    c.lineTo(67,tip+2); c.bezierCurveTo(46,y-1,32,y+1,14,4);
    c.fillStyle=black; c.fill();
    if(open>.02) {
      c.beginPath(); c.moveTo(20,4); c.bezierCurveTo(37,4+10*open,52,3+11*open,73,tip-2);
      c.lineWidth=1.4; c.strokeStyle=black; c.stroke();
    }
    fill(c,'M67 -7 L81 -10 L69 -5Z',black);
    c.restore();
  }
}

function tile(w:number,h:number) {
  const el=document.createElement('canvas');
  el.width=w; el.height=h;
  return el;
}
let plate:HTMLCanvasElement | undefined;
let small:HTMLCanvasElement | undefined;
function print() {
  if(plate) return plate;
  plate=tile(1320,1260);
  const c=plate.getContext('2d')!;
  c.scale(2,2); c.translate(330,0);
  paintDoll(c);
  return plate;
}
export function doll(c:C,x:number,y:number,s:number,l=.38,r=l,gaze=0) {
  c.save(); c.translate(x,y); c.scale(s,s);
  if (s<.36) {
    if(!small) {
      small=tile(330,315);
      const g=small.getContext('2d')!;
      g.drawImage(print(),0,0,330,315);
      g.translate(165,0); g.scale(.5,.5);
      eyes(g,.4,.4,0);
    }
    c.drawImage(small,-330,0,660,630);
  } else {
    if (s>2) paintDoll(c);
    else c.drawImage(print(),-330,0,660,630);
    eyes(c,l,r,gaze);
  }
  c.restore();
}

// Follow the visible outline from the comb to the hem. Sample once per
// design, keeping the lasso, the pulse and the actual silk in register.
type Point=[number,number];
let trace:Point[] | undefined;
export function silhouette():Point[] {
  if(trace) return trace;
  const el=tile(660,630);
  const g=el.getContext('2d')!;
  g.drawImage(print(),0,0,660,630);
  const data=g.getImageData(0,0,660,630).data;
  const edge:Point[]=[[0,0]];
  for(let y=0;y<630;y+=3){
    let x=659;
    while(x>=330&&data[(y*660+x)*4+3]!<90) x--;
    if(x>=330) edge.push([x-329,y]);
  }
  edge.push([0,629]);
  const points=edge.concat(edge.slice(0,-1).reverse().map(([x,y]):Point=>[-x,y]));
  trace=[];
  for(let j=1;j<points.length;j++){
    const [x,y]=points[j-1]!,[u,v]=points[j]!;
    const n=Math.ceil(Math.hypot(u-x,v-y)/5);
    for(let k=0;k<n;k++) trace.push([x+(u-x)*k/n,y+(v-y)*k/n]);
  }
  trace.push([0,0]);
  return trace;
}
