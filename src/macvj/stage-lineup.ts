import type { RenderInput } from '../types';

export const lineupNames = ['Fireline', 'Bellows', 'Silk', 'Roller'] as const;

type C = CanvasRenderingContext2D;
type Bill = readonly {name:string; role:string}[];
const tau = Math.PI*2;
const heavy = '900 144px "Arial Black", "Helvetica Neue", "Hiragino Kaku Gothic ProN", sans-serif';
const narrow = 'bold 120px "DIN Condensed", "Arial Narrow", "Hiragino Sans", sans-serif';
const roman = '124px "Times New Roman", "Hiragino Mincho ProN", serif';
const mono = 'bold 72px Menlo, monospace';
const serial = (n:number)=>String(n+1).padStart(2,'0');
export function lineupBeats(index:number,count:number){
  if(index===2)return Math.ceil(count/5)*16;
  return (index===0?8:4)*count;
}
// Lock secondary motion to an integer number of cycles on each complete bill.
function orbit(b:number,length:number,period:number){
  return tau*b*Math.max(1,Math.round(length/period))/length;
}
function ease(t:number){
  t=Math.max(0,Math.min(t,1));
  return t*t*(3-2*t);
}

// Fit the actual ink, including descenders and overhanging kana. Using a stable
// em size keeps glyphs from re-hinting while the rows change their proportions.
function ink(c:C,s:string,font:string,x:number,y:number,w:number,h:number,maxStretch=2,align=.5){
  if(!s)return;
  c.font=font;
  const m=c.measureText(s);
  const ih=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
  const iw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
  if(!ih||!iw)return;
  const sy=Math.min(h/ih,w/iw*3);
  const sx=Math.min(w/iw,sy*maxStretch);
  c.save();
  c.translate(x+(w-iw*sx)*align,y+(h-ih*sy)/2);
  c.scale(sx,sy);
  c.fillText(s,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);
  c.restore();
}

// Only two title cards are on screen together. Reuse the outgoing one at
// the next cut so the ten moving blades don't need ten runs of text layout.
const cards:HTMLCanvasElement[]=[];
function title(n:number,name:string,role:string){
  const key=JSON.stringify([n,name,role]);
  const card=cards.find(item=>item.dataset.key===key)??
    (cards.length<2?document.createElement('canvas'):cards.shift()!);
  if(card.dataset.key!==key){
    if(card.width!==1480){card.width=1480;card.height=560}
    const g=card.getContext('2d')!;
    g.clearRect(0,0,1480,560);
    g.fillStyle='#160003';
    ink(g,name,heavy,28,135,1440,318);
    g.fillStyle='#fff8e9';
    ink(g,name,heavy,20,121,1440,318);
    g.fillStyle='#ffebba';
    ink(g,role,narrow,480,25,520,53,1.2);
    ink(g,serial(n),mono,670,491,140,42,1);
    card.dataset.key=key;
    cards.push(card);
  }
  return card;
}

// A bundle of long exposures. At each handover the name parts into blades,
// with the next name already visible between them.
function fire(c:C,b:number,a:RenderInput,bill:Bill){
  const turn=Math.floor(b/8), p=b%8, t=orbit(b,bill.length*8,32);
  c.fillStyle='#090206'; c.fillRect(0,0,1600,900);
  c.save();
  c.translate(800,450);
  c.rotate(-.23+.13*Math.sin(t));
  c.globalCompositeOperation='lighter';
  const light=c.createLinearGradient(-820,0,820,0);
  light.addColorStop(0,'#be0301'); light.addColorStop(.17,'#ff6337');
  light.addColorStop(.35,'#fc0d00'); light.addColorStop(.55,'#a30511');
  light.addColorStop(.72,'#ff3320'); light.addColorStop(.91,'#ff9a36');
  light.addColorStop(1,'#ca0025');
  c.strokeStyle=light;
  for(let i=0;i<78;i++){
    const u=i/77, v=t*2+u*2.2;
    const d=370+40*Math.sin(v*2-t);
    const x=490*Math.cos(v), y=(d+90*a.bass)*Math.sin(v);
    const offset=210*Math.cos(v-t*3);
    c.lineWidth=i%13===0?20+22*a.mid:i%5===0?4:1.2;
    c.globalAlpha=i%13===0?.065:i%5===0?.48:.76;
    c.beginPath();
    c.moveTo(-1210,offset+y);
    c.bezierCurveTo(x-400,-y*3,-x+300,y*2,980,-offset-y);
    c.bezierCurveTo(1200,-2.4*y,-420,-offset*2.4,x+170,y*.9);
    c.bezierCurveTo(480+x,2*y,x-380,-y*2.5,-1160,-y*.7);
    c.stroke();
  }
  c.restore();
  const cut=ease((p-6.75)/1.25);
  for(let j=0;j<=(cut>0?1:0);j++){
    const n=(turn+j)%bill.length, {name,role}=bill[n]!;
    const card=title(n,name,role);
    const shift=(j-cut)*1770;
    const push=(p-8*j)/8;
    c.save();
    c.translate(800,450);
    c.transform(1,0,-.17,1,0,0);
    const slices=cut>0?10:1;
    for(let i=0;i<slices;i++){
      c.save();
      c.beginPath();c.rect(-1000,-280+i*560/slices,2000,560/slices+1);c.clip();
      c.translate(i%2?-shift:shift,0);
      c.scale(.955+.075*push,.92+.16*push);
      c.drawImage(card,-740,-280);
      c.restore();
    }
    c.restore();
  }
}

// One concertina fold opens, borrowing its height from the others. Colors
// and condensed side columns pick up the printed Hina Matsuri bill.
function bellows(c:C,b:number,a:RenderInput,bill:Bill){
  const n=Math.floor(b/4)%bill.length, next=(n+1)%bill.length, p=b%4;
  const move=ease(p-3);
  const flex=210+32*a.bass+27*Math.cos(tau*p/4);
  c.fillStyle='#11123e';c.fillRect(0,0,1600,900);
  const paging=Math.floor(n/6)!==Math.floor(next/6);
  for(let side=0;side<=(paging&&move>0?1:0);side++){
    const active=side?next:n, page=Math.floor(active/6)*6;
    const count=Math.min(6,bill.length-page);
    const margin=count===1?180-55*Math.cos(tau*p/4)-32*a.bass:0;
    const unit=(824-flex-margin*2)/count;
    let y=38+margin;
    c.save();
    if(paging)c.translate(0,(side-move)*900);
    for(let j=0;j<count;j++){
      const i=j+page,{name,role}=bill[i]!;
      const open=paging?Number(i===active):(i===n?1-move:0)+(i===next?move:0);
      const h=unit+open*flex;
      // Pass the whole ink color at the midpoint. Never split a glyph across
      // a light and a dark background during the handover.
      const lit=open>.5||(open===.5&&i===next);
      c.fillStyle=lit?'#fc61a3':'#393a94';c.fillRect(37,y+3,1526,h-6);
      c.fillStyle=lit?'#11123e':'#fff5ef';
      ink(c,name,heavy,224,y+h*.14,role?1125:1294,h*.72,3);
      ink(c,role,narrow,1400,y+h*.21,133,h*.58,1.2);
      c.fillStyle=lit?'#11123e':'#ffcf2e';
      ink(c,serial(i),narrow,63,y+h*.21,108,h*.58,1.2);
      y+=h;
    }
    c.restore();
  }
}

// A flower constructed from a single turning thread. The center of each
// petal follows the outer rim at a different speed, making the weave open.
function silk(c:C,b:number,a:RenderInput,bill:Bill){
  const t=orbit(b,lineupBeats(2,bill.length),32), p=b%16;
  const pages=Math.ceil(bill.length/5);
  const current=Math.floor(b/16)%pages;
  const boundary=(n:number)=>Math.floor(n*bill.length/pages);
  const page=boundary(current),next=boundary((current+1)%pages);
  const count=boundary(current+1)-page, nextCount=boundary((current+1)%pages+1)-next;
  c.fillStyle='#0b060b';c.fillRect(0,0,1600,900);
  c.save();
  c.translate(1238+65*Math.cos(t),444+47*Math.sin(2*t));
  c.rotate(t);
  const glow=c.createRadialGradient(0,0,0,0,0,570);
  glow.addColorStop(0,'#e53e29');glow.addColorStop(.23,'#510a10');
  glow.addColorStop(.6,'#270a1d');glow.addColorStop(1,'#0b060b');
  c.fillStyle=glow;c.fillRect(-580,-580,1160,1160);
  c.globalCompositeOperation='lighter';
  const wire=c.createRadialGradient(0,0,20,0,0,620);
  wire.addColorStop(0,'#fc5449');wire.addColorStop(.18,'#700620');
  wire.addColorStop(.46,'#ff916e');wire.addColorStop(.69,'#ffedbc');
  wire.addColorStop(1,'#de4878');
  c.strokeStyle=wire;
  for(let k=0;k<5;k++){
    for(let i=0;i<38;i++){
      const u=i/37;
      const reach=510+90*Math.cos(2*t+u*3)+a.sub*29;
      const fold=120*Math.sin(3*t-u*4);
      c.globalAlpha=.36+.31*u;
      c.lineWidth=i%5===0?1.6:.95;
      c.beginPath();
      c.moveTo(14,8);
      c.bezierCurveTo(160,fold-30,reach*(1-u*.7),-330,reach,-30);
      c.bezierCurveTo(reach*.83,220+fold,50+u*460,250,14,8);
      c.stroke();
    }
    c.rotate(tau/5);
  }
  c.restore();
  const shade=c.createLinearGradient(490,0,1150,0);
  shade.addColorStop(0,'#0b060b');shade.addColorStop(.48,'rgba(11,6,11,.86)');
  shade.addColorStop(1,'rgba(11,6,11,0)');
  c.fillStyle=shade;c.fillRect(0,0,1150,900);
  const gap=Math.min(208,738/Math.ceil(bill.length/pages));
  const rows=count+(nextCount-count)*ease((p-13.6)/2.4);
  for(let j=0;j<Math.max(count,nextCount);j++){
    const y=450+(j-rows/2)*gap;
    const sway=23*Math.sin(t*2-j*.95);
    // A single-page bill should never roll onto a copy of itself. For
    // longer bills, exchange each complete name at its darkest instant.
    const change=pages===1?0:ease((p-13.6-.26*j)/1.3);
    const incoming=change>=.5;
    if(j>=(incoming?nextCount:count))continue;
    const {name,role}=bill[(incoming?next:page)+j]!;
    const top=y+(Number(incoming)-change)*gap*.2;
    c.save();
    c.globalAlpha*=Math.abs(1-2*change);
    c.fillStyle='#ff784f';
    ink(c,role,roman,62,top+.18*gap,125,32,1,1);
    c.fillStyle='#fff0d7';
    ink(c,name,roman,(role?236:106)+sway,top+.16*gap,role?709:839,.69*gap,1.45,0);
    c.restore();
  }
}

// A type cylinder. Rasterize each plate once, then project small horizontal
// spans on the visible half. Keep texture usage bounded for long bills.
const plates=new Map<string,HTMLCanvasElement>();
function plate(name:string,role:string){
  const key=JSON.stringify([name,role]);
  const cached=plates.get(key);
  if(cached)return cached;
  const img=document.createElement('canvas');
  img.width=1472;img.height=282;
  const c=img.getContext('2d')!;
  c.fillStyle='white';
  ink(c,name,heavy,8,14,role?1290:1456,254,3);
  ink(c,role,narrow,1327,14,136,254,1.2);
  if(plates.size>=9)plates.delete(plates.keys().next().value!);
  plates.set(key,img);
  return img;
}

let drum: C|undefined;
function roller(c:C,b:number,a:RenderInput,bill:Bill){
  if(!drum){
    const layer=document.createElement('canvas');
    layer.width=1472;layer.height=900;
    drum=layer.getContext('2d')!;
  }
  const g=drum;
  g.clearRect(0,0,1472,900);
  const p=b%4;
  const turn=Math.floor(b/4)+p*.045+.82*ease((p-2.85)/1.15)-.09;
  const t=orbit(b,bill.length*4,16);
  const pitch=.67+.05*Math.sin(t)+a.bass*.025;
  const y=(i:number)=>Math.round(450+440*Math.sin((i-turn-.5)*pitch));
  for(let i=Math.round(turn)-3;i<=Math.round(turn)+3;i++){
    const {name,role}=bill[(i%bill.length+bill.length)%bill.length]!;
    const row=plate(name,role);
    for(let j=0;j<24;j++){
      const top=y(i+j/24), bottom=y(i+(j+1)/24);
      if(bottom<=top)continue;
      g.drawImage(row,0,j*282/24,1472,282/24,0,top,1472,bottom-top);
    }
  }
  const sheen=g.createLinearGradient(0,0,0,900);
  const glint=.23+.09*Math.sin(2*t)+a.high*.05;
  sheen.addColorStop(0,'#131334');
  sheen.addColorStop(glint*.76,'#555775');
  sheen.addColorStop(glint,'#c2d7ff');
  sheen.addColorStop(glint+.04,'#6064a5');
  sheen.addColorStop(.46,'#fcfcff');
  sheen.addColorStop(.61,'#d6d9f0');
  sheen.addColorStop(.655,'#797ab5');
  sheen.addColorStop(.82,'#323785');
  sheen.addColorStop(.93,'#6c6fae');
  sheen.addColorStop(1,'#101027');
  g.globalCompositeOperation='source-in';
  g.fillStyle=sheen;g.fillRect(0,0,1472,900);
  g.globalCompositeOperation='source-over';
  c.fillStyle='#040317';c.fillRect(0,0,1600,900);
  c.save();
  c.translate(800,450);
  c.rotate(.05*Math.sin(t));
  c.fillStyle='#211af6';c.fillRect(-850,-140,1700,280);
  c.drawImage(g.canvas,-736,-450);
  c.restore();
}

const treatments=[fire,bellows,silk,roller];
export function drawLineup(c:C,index:number,b:number,a:RenderInput,artists:Bill){
  if(!artists.length)return;
  c.textAlign='left';c.textBaseline='alphabetic';
  treatments[index]?.(c,b,a,artists);
}
