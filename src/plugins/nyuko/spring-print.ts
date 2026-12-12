import type { RenderInput } from '../../types';
import {applyArtwork} from './artwork';
import {courtFigure} from './vector';
import {phototypeParts as machine} from './shashoku';
import {column,ruby} from './layout-type';
import {type C,TAU,ramp,box,label,line,fill,points,dot,ellipse,fade,type,grain,mincho,cursor} from './print-tools';

const {cos,sin,PI}=Math;
const ink='#160f20',paper='#fff5df',red='#ee291b',gold='#ffd77a',blue='#115aff';
const rows=[2,3,5,2,3], starts=[0,2,5,10,12];
const wave=(b:number,s:number,t:number,u:number,v:number)=>ramp(b,s,t)*(1-ramp(b,u,v));

function tier(c:C,n:number,x:number,y:number,k:number) {
  c.save(); c.translate(x,y);c.scale(k,k);courtFigure(c,n);c.restore();
}
function flower(c:C,x:number,y:number,r:number,t:number,color:string) {
  for(let j=0;j<5;j++){
    const p=TAU*j/5+t;
    ellipse(c,x+r*.55*cos(p),y+r*.55*sin(p),r*.55,r*.39,color,p);
  }
  dot(c,x,y,r*.17,gold);
}

// Ps: five independently cut masks. The partially transparent checker
// shows through the gap each one leaves as it exits the layer stack.
const cuts:HTMLCanvasElement[]=[];
function strip(row:number) {
  if(cuts[row])return cuts[row];
  const sheet=document.createElement('canvas');
  sheet.width=2160;sheet.height=440;
  const c=sheet.getContext('2d')!;
  c.scale(2,2);c.translate(540,146);
  const half=342+43*row;
  const col=['#ff3e67','#f783a8','#da202f','#ff8143','#d3285b'][row]!;
  const n=rows[row]!;
  points(c,[-half,0,-half+32,-79,half-32,-79,half,0,half,58,-half,58],paper);
  points(c,[-half+7,3,-half+35,-72,half-35,-72,half-7,3],col);
  box(c,-half+6,0,2*half-12,51,'#961940');
  for(let j=0;j<8;j++)box(c,6-half,j*6+3,2*half-12,1.25,j%2?col:'#f98466');
  for(const sign of [-1,1]){
    box(c,sign*(half-62)-22,-2,44,52,ink);
    flower(c,sign*(half-62),22,16,.46,jewel(row));
  }
  for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*(row===2?163:203);
    const k=row===0?.95:.8;
    ellipse(c,x,6,90,14,'#2e041e70');
    tier(c,starts[row]!+j,x,-39,k);
  }
  cuts[row]=sheet;
  return sheet;
}
const jewel=(n:number)=>n%2?gold:paper;
function stack(c:C,b:number,a:RenderInput) {
  box(c,0,0,1248,744,'#c7c7c9');
  for(let y=0;y<17;y++)for(let x=y%2;x<29;x+=2)box(c,x*44,y*44,44,44,'#f4f4f5');
  const pull=wave(b,5,8,10,13);
  const s=1+1.64*pull;
  c.save(); c.translate(624,372);c.scale(s,s);c.translate(-624,-372+210*pull);
  for(let j=0;j<5;j++) {
    const slip=wave(b,j*.45,.83+j*.45,13.03+j*.45,14.2+j*.45);
    const sign=j%2?1:-1;
    const x=624+(1-slip)*sign*(310+j*92)+sin(b*PI/2+j)*a.bass*29;
    const y=137+j*129+27*pull*j+9*cos(b*PI/2+j);
    const sheet=strip(j);
    c.save(); c.translate(x,y);c.rotate((1-slip)*sign*.28);
    c.drawImage(sheet,-540,-146,1080,220);
    if(j===Math.floor(b)%5) {
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=a.beatPulse*.55;
      c.drawImage(sheet,-540+13*sign,-146,1080,220);c.restore();
      c.lineWidth=1.5;c.strokeStyle='#1b1320';c.strokeRect(-339-j*43,-128,678+j*86,185);
      c.setLineDash([6,6]);c.lineDashOffset=-b*36;c.strokeStyle='#fff';c.strokeRect(-339-j*43,-128,678+j*86,185);
    }
    c.restore();
  }
  c.restore();grain(c,.09);
}

// A backlit paper lantern, built on an offscreen plate so its long-exposure
// trails can use the same silk ribs, flowers and lacquered stem.
let lampPlate:HTMLCanvasElement|undefined;
function lantern() {
  if(lampPlate)return lampPlate;
  const sheet=document.createElement('canvas');sheet.width=680;sheet.height=1000;
  const c=sheet.getContext('2d')!;
  c.translate(340,319);
  const lacquer=fade(c.createLinearGradient(-16,0,17,0),'#060511','#3c202e','#d17848','#1b0b1c','#080413');
  c.fillStyle=lacquer;c.fillRect(-16,222,32,389);
  ellipse(c,0,609,149,35,'#080610');ellipse(c,0,600,140,29,'#bf7439');
  ellipse(c,0,590,138,32,'#180e1e');
  fill(c,'M-128 592Q-20 574 -19 507L19 507Q20 574 128 592Z',lacquer);
  for(const y of [263,294,484,514]){
    ellipse(c,0,y,32,15,'#df913e');ellipse(c,0,y-5,30,11,'#281628');
  }
  for(let k=0;k<2;k++) {
    const y=k?239:-240;
    ellipse(c,0,y,113,19,'#0b0b11');ellipse(c,0,y-6,112,13,'#c7804a');
    ellipse(c,0,y-10,108,15,'#17091d');
  }
  const body=new Path2D('M-94 -240C-285 -149 -285 149 -94 229H94C285 149 285 -149 94 -240Z');
  c.save();c.clip(body);
  const glow=fade(c.createRadialGradient(-30,3,13,0,0,288),'#fffdea','#ffe690','#ff9567','#ee3056','#591337');
  c.fillStyle=glow;c.fillRect(-260,-260,520,520);
  for(let j=-24;j<=24;j++)box(c,-250,j*10,500,1.3,'#b02e3e6e');
  line(c,'M-226 164Q-140 54 -3 39Q103 46 218 -123M4 39Q92 -7 110 -142M-86 62L-161 -80','#581437',9);
  for(let j=0;j<12;j++)flower(c,195*cos(j*4.61),82*sin(j*7.7),19+j%4*9,j*3,j%2?'#ef2942':'#ffefd4');
  for(let j=-3;j<=3;j++) {
    const x=j*31,u=j*96;
    line(c,'M'+x+' -240 C'+u+' -145 '+u+' 145 '+x+' 230','#29101bab',5);
  }
  c.restore();
  c.lineWidth=8;c.strokeStyle='#271222';c.stroke(body);
  dot(c,0,-278,22,'#c38b45');dot(c,0,-279,15,'#33202b');
  lampPlate=sheet;return sheet;
}
function glowLamp(c:C,x:number,y:number,size:number,angle:number,beat:number) {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  const r=386+70*beat;
  ellipse(c,0,0,r,r,fade(c.createRadialGradient(0,0,10,0,0,r),'#ffc64f','#fd294863','#ff215400'));
  c.drawImage(lantern(),-340,-319);c.restore();
}
function exposure(c:C,b:number,a:RenderInput) {
  box(c,0,0,1248,744,'#0d061d');
  const t=TAU*b/16, trail=wave(b,1,6,10,15);
  for(let j=0;j<128;j++) {
    const x=624+625*cos(j*73+t), y=371+371*sin(j*13.7+t*2);
    dot(c,x,y,1+(j%9)**2*.49,j%5?'#ff5c7330':'#ffc65969');
  }
  for(const sign of [-1,1]){
    const n=Math.ceil(20*trail);
    for(let j=n;j>=0;j--){
      const phi=sign*(t*2-j*.132)*trail;
      const x=624+sign*(319+33*a.bass)*cos(phi);
      const y=241+trail*(128+sign*268*sin(phi));
      c.save();c.globalCompositeOperation=j?'screen':'source-over';
      c.globalAlpha=j?.13*(1-j/(n+1)):1;
      glowLamp(c,x,y,.735-j*.022-.33*trail,phi+.09*sign*sin(2*t),a.beatPulse);
      c.restore();
    }
  }
  const flash=wave(b,6,8,10,12);
  if(flash>0){
    c.save();c.globalAlpha=flash;
    glowLamp(c,624,245,.75+.06*a.bass,.04*sin(2*t),a.beatPulse);c.restore();
  }
  grain(c,.14);
}

function anchor(c:C,x:number,y:number,tint:string) {
  box(c,x-4,y-4,8,8,tint);box(c,x-2.5,y-2.5,5,5,paper);
}

// Ai: a single fan-folded vector net. All five risers share a moving
// hinge and a direction of projection, including the blue trim lines.
function net(c:C,b:number,a:RenderInput) {
  const t=TAU*b/16, p=wave(b,2,7,10,15);
  const h=119-47*p,depth=8+50*p,skew=-.32*sin(t);
  box(c,0,0,1248,744,'#f3eddc');
  for(let j=0;j<53;j++){
    box(c,0,j*24,1248,1,'#347edd21');box(c,j*24,0,1,744,'#347edd21');
  }
  const edge='#0a46d9';
  for(let j=0;j<5;j++){
    const width=499+j*113;
    const y=56+j*(h+depth);
    const x=624-width/2+(j-2)*skew*112;
    const dx=skew*depth*2;
    const rip=sin(t*3+j)*a.bass*12;
    const fillColor=[blue,'#5f84ff','#009779','#e23824','#ff751e'][j]!;
    points(c,[x,y,x+width,y,x+width+dx,y+depth,x+dx,y+depth],fillColor);
    points(c,[x+dx,y+depth,x+width+dx,y+depth,x+width+dx,y+depth+h,x+dx,y+depth+h],j%2?'#fae2cb':'#fffcf3');
    c.save();c.setLineDash([6,4]);
    points(c,[x+dx,y+depth,x+width+dx,y+depth],edge,1.5);c.restore();
    for(const side of [0,1]){
      const u=x+side*width;
      points(c,[u,y,u+dx,y+depth,u+dx,y+depth+h],edge,1.6);
      anchor(c,u+dx,y+depth,edge);anchor(c,u+dx,y+depth+h,edge);
    }
    for(let k=0;k<rows[j]!;k++){
      const u=x+dx+width*(k+.5)/rows[j]!, v=y+depth+h*.63+rip;
      c.save();c.translate(u,v-65*p);c.scale(.74+.16*p,.68+.36*p);
      const col=k%2?red:blue;
      points(c,[-98,35,-38,-34,38,-34,98,35],col);
      points(c,[-89,36,-19,-22,68,36],gold);
      points(c,[92,36,21,-24,-64,36],fillColor);
      dot(c,0,-45,29,ink);dot(c,0,-39,21,paper);
      line(c,'M-15 -40h9M6 -40h9',ink,3);dot(c,0,-28,3,red);
      if(j===0)points(c,[-15,-73,0,-98,15,-73],ink);
      else box(c,-24,-68,48,6,red);
      dot(c,0,20,17,paper);dot(c,0,20,9,col);
      c.restore();
    }
    label(c,'0'+(j+1),x+dx+9,y+depth+h-14,13,edge,650);
    if(j===Math.floor(b)%5)cursor(c,x+width+dx,y+depth,b%1<.34);
  }
}

function revolve(c:C,b:number,a:RenderInput) {
  const t=TAU*b/16,p=wave(b,1.2,5,11,15);
  const burst=wave(b,6,8,10,12);
  box(c,0,0,1248,744,'#0d0917');
  const mint='#3e8ba0', navy='#4744c4';
  const x=624+77*(1-p),y=289+70*burst;
  const width=190+38*a.bass;
  c.save();c.translate(x,y);
  const slope=.21+.54*burst;
  const radius=(u:number)=>width*(.37+.63*Math.sqrt(Math.max(0,1-u*u)));
  function node(v:number,u:number) {
    const r=radius(u), q=v+2*t;
    const fan=burst*(103+52*cos(q*8)+30*a.beatPulse);
    return [(r+fan)*cos(q),u*209*(1-.64*burst)+(r+fan)*slope*sin(q)];
  }
  const sweep=.08+.92*p;
  const shaft=1-burst;
  box(c,-8,181*shaft,16,207*shaft,navy);
  if(shaft>.01)ellipse(c,0,389*shaft,123,22*shaft,navy);
  for(let j=0;j<36;j++) {
    const phi=TAU*j/36, next=phi+TAU/36;
    if(j/36>sweep)continue;
    c.beginPath();
    for(let i=0;i<=80;i++){
      const [u,v]=node(phi,i/40-1);c.lineTo(u!,v!);
    }
    for(let i=80;i>=0;i--){
      const [u,v]=node(next,i/40-1);c.lineTo(u!,v!);
    }
    c.closePath(); c.fillStyle=[navy,'#ff6b3d',mint,paper][j%4]!;c.fill();
    c.strokeStyle=navy;c.lineWidth=1;c.stroke();
  }
  for(let i=-10;i<=10;i++){
    const u=i*.1,r=radius(u);
    c.beginPath(); c.ellipse(0,u*209,r,r*.21,0,0,TAU);
    c.strokeStyle='rgba(31,25,153,'+(1-burst)*.65+')'; c.stroke();
  }
  if(shaft>.01)for(const s of [-1,1]){
    ellipse(c,0,209*s*shaft,width*.45,17*shaft,navy);
    ellipse(c,0,209*s*shaft-4,width*.35,12*shaft,'#ff693e');
  }
  c.restore();
  // A selected half profile and its two tangent handles stay in the margin.
  c.save();c.translate(340,291);
  const handle=143+46*sin(4*t);
  line(c,'M0 -209Q-'+handle+' -147 -'+handle+' 0Q-'+handle+' 155 0 209',blue,2.5);
  for(const s of [-1,1]){
    points(c,[0,s*209,-handle,s*149,-handle,0],blue,1);
    anchor(c,0,s*209,blue);dot(c,-handle,s*149,5,blue);
  }
  anchor(c,-handle,0,blue); cursor(c,-handle,149,b%2<1);c.restore();
  label(c,Math.round(sweep*360)+'°',1097,657,17,paper,450,'center');
}

// Id: short fiction with one small moving illustration on the verso.
const characters=['殿','姫','盃','島','酒','鼓','拍','調','笛','謡','左','右','傘','沓','笠'];
const stories=[
  {
    title:'十六番目',tint:'#a02d1e',leaf:'#f8f2df',
    first:[
      '　三月になると母は、私の机の椅子を',
      '雛壇のまえに持ってきた。',
      '「そこがあんたの席よ」',
      '　そこに座ると、ちょうど膝のあたりで',
      '五人囃子が笛を吹いた。',
      '　母のいない春、桐の箱の底から古い',
      '写真が一枚、すべり落ちた。',
    ],
    last:[
      '　雛壇のまえの椅子に、六歳の母がいる。',
      '　両手できちんと押さえた膝の上に、',
      '見覚えのある五人がいた。',
    ],
  },
  {
    title:'合図',tint:'#355365',leaf:'#f4efe4',
    first:[
      '　川向こうの家の雪洞が、右から消えた。',
      '　姉はまだ起きている。',
      '　橋が流された年、私たちはそういう',
      '合図を決めた。ひとつ消せば、起きて',
      'いる。ふたつ消せば、もう眠る。',
      '　橋が架かってからも、三月の三日間は',
      '川のこちらと向こうで、そうして遊んだ。',
    ],
    last:[
      '　姉の家を取り壊した日の晩だった。',
      '　向こう岸にまるい月がひとつ出た。',
      '　まだ、起きている。',
    ],
  },
];
function fiction(c:C,b:number,a:RenderInput,lamp:boolean) {
  const {title,tint,leaf,first,last}=stories[lamp?1:0]!;
  const focus=wave(b,6,10,11.75,15.8);
  const t=TAU*b/16;
  const z=1+.29*focus;
  c.save(); c.scale(z,z); c.translate(-44*focus,-65*focus);
  box(c,0,0,1248,744,leaf);
  const spine=c.createLinearGradient(578,0,675,0);
  c.fillStyle=fade(spine,'#54453700','#5345340d','#33261640','#5843270c','#62514300');
  c.fillRect(578,0,97,744);
  for(let j=0;j<2;j++){
    const x=j?1178:69;
    label(c,lamp?String(49-j):String(17-j),x,679,15,ink,400,'center');
    box(c,x-10,657,20,1,tint);
  }
  column(c,title,1146,86,49,tint,66,mincho,600);
  if(lamp)ruby(c,'あいず',1146,87,44,109,tint);
  const px=lamp?25:26;
  first.forEach((s,j)=>column(c,s,1038-j*53,91,px,ink,28,mincho,400));
  last.forEach((s,j)=>column(c,s,550-j*51,91,px,ink,28,mincho,400));
  if(lamp)ruby(c,'ぼんぼり',1038,91+8*28,24,56,tint);
  else ruby(c,'ごにんばやし',826,91,25,112,tint);
  const x=222,y=407;
  if(lamp){
    const dusk=wave(b,4,9,12,15.8);
    c.save();c.translate(x,y);
    // A pair of lanterns becomes one moon and its broken reflection.
    for(let j=0;j<2;j++){
      const s=j?1:-1, glow=j?1-dusk:1;
      const u=s*85*(1-dusk),v=-72*dusk;
      c.save();c.globalAlpha=glow;c.translate(u,v);
      const r=52+22*dusk+3*a.bass;
      dot(c,0,0,r,'#d27838');
      c.globalAlpha*=1-dusk;
      for(let k=-3;k<=3;k++) {
        const end=k*9;
        line(c,'M'+end+' -44 C'+(k*20)+' -18 '+(k*20)+' 18 '+end+' 44',tint,1.5);
      }
      box(c,-25,-48,50,6,tint);box(c,-25,42,50,8,tint);
      box(c,-3,50,6,64,tint);ellipse(c,0,114,38,4,tint);c.restore();
    }
    for(let i=0;i<23;i++){
      const y=130+3*i;
      line(c,'M-153 '+y+'q37 '+(5*sin(t*4+i))+' 74 0t74 0t74 0t74 0',i%4===0?tint:'#35536559',1);
      if(dusk>.01){
        c.globalAlpha=dusk;
        box(c,42*sin(t*4+i)-18,y,42+12*cos(i),1.8,'#e18f4f'); c.globalAlpha=1;
      }
    }
    c.restore();
  }else{
    c.save(); c.translate(x,y-129-64*focus);
    const chair=287+30*focus;
    c.save();c.translate(0,chair);c.scale(.7+.66*focus,.7+.66*focus);
    box(c,-35,-36,70,4,tint);box(c,-38,0,76,7,tint);
    for(const u of [-32,32])box(c,u,-38,4,74,tint);
    if(focus>.01){
      c.globalAlpha=focus;
      dot(c,0,-52,18,ink);dot(c,0,-48,13,leaf);
      fill(c,'M-30 0L-16 -36L16 -36L30 0Z',ink);
      box(c,-16,-26,32,5,tint);
    }
    c.restore();
    for(let j=0;j<5;j++){
      const n=rows[j]!,w=179+35*j;
      box(c,-w/2,j*49+18,w,5,tint);
      for(let k=0;k<n;k++){
        const xx=(k-(n-1)/2)*(j===2?48:57),yy=49*j;
        const move=j===2?ramp(focus,.06*k,.76+.06*k):0;
        c.save();c.translate(xx*(1-.73*move),yy+(chair-16-yy)*move);
        c.scale(1-.7*move,1-.7*move);c.rotate(.09*sin(t*3+k+j));
        const coat=move>.85?leaf:ink;
        fill(c,'M-22 16L-10 -3L0 -7L10 -3L22 16Z',coat);
        dot(c,0,-10,9,coat);dot(c,0,-9,6,move>.85?ink:leaf);box(c,-6,-15,12,2,tint);
        points(c,[-15,7,0,13,15,7,0,5],tint);c.restore();
      }
    }
    c.restore();
  }
  grain(c,.069);c.restore();
}

function letterCase(c:C,b:number,a:RenderInput) {
  const {base,plate,metal,marks,dial,zoom,tag,bolt}=machine;
  base(c,'#2a353c');
  const pull=wave(b,6,11,13,16);
  zoom(c,1070,418,1+.51*pull);
  plate(c,40,29,1519,842);
  box(c,99,137,561,566,'#101812');
  const pick=Math.min(14,Math.floor(b)), next=pick===14?0:pick+1;
  const grid=(j:number)=>[156+(j%5)*111,236+Math.floor(j/5)*179];
  const active=grid(pick),dest=grid(next),u=ramp(b%1,.61,.99);
  const x=active[0]!*(1-u)+dest[0]!*u,y=active[1]!*(1-u)+dest[1]!*u;
  for(let j=0;j<15;j++){
    const [gx,gy]=grid(j) as [number,number];
    box(c,gx-52,gy-85,105,160,j===pick?'#cc671e':'#1b2220');
    type(c,characters[j]!,gx-40,gy-38,80,84,paper,mincho,600);
    label(c,String(j+1).padStart(2,'0'),gx-42,gy-65,13,gold,500);
  }
  applyArtwork(c,99,137,561,566);
  metal(c,76,93,607,36);marks(c,98,95,68,8,ink);
  metal(c,74,706,606,58);metal(c,x-13,106,26,y-170,true);
  c.strokeStyle='#edcc7c';c.lineWidth=8;c.strokeRect(x-56,y-64,112,122);
  box(c,x-54,y-61,109,116,'rgba(255,242,183,'+a.beatPulse*.6+')');
  for(const sign of [-1,1])bolt(c,x+sign*49,y-64,7);
  tag(c,103,786,221,'M — 15');
  dial(c,547,794,60,b*PI/4,'H');
  box(c,711,94,791,712,'#f6ecd5');
  for(let i=0;i<5;i++){
    const cy=181+i*133;
    box(c,746,cy+56,716,1,'#473628');
    for(let j=0;j<rows[i]!;j++){
      const index=starts[i]!+j;
      const cx=1106+(j-(rows[i]!-1)/2)*144;
      const k=ramp(b,index-.1,index+.5)*(1-ramp(b,15,16));
      if(!k)continue;
      c.save();c.translate(cx,cy);c.scale(k,k);
      const color=index===pick?red:ink;
      fill(c,'M-60 44L-43 -10L0 -24L43 -10L60 44Z',color);
      dot(c,0,-28,23,color);dot(c,0,-28,17,paper);dot(c,0,-51,8,color);
      type(c,characters[index]!,-22,-7,44,43,paper,mincho);c.restore();
    }
  }
  applyArtwork(c,711,94,791,712);
  metal(c,696,56,824,27);metal(c,697,814,822,30);
}

function burn(c:C,b:number,a:RenderInput) {
  const {base,disc,metal,marks,plate,dial,zoom}=machine;
  base(c,'#2e2326');
  const rise=wave(b,2,6,11,15),t=b*TAU/16;
  zoom(c,801,406,1+.51*rise);
  plate(c,10,47,1580,801,'#35292c');
  const shift=(Math.floor(b)+ramp(b%1,.54,.92))*422;
  const flare=a.beatPulse*.31+.22*rise;
  box(c,0,167,1600,556,'#1e0c0e');
  for(let i=0;i<6;i++){
    const x=800+(i-2)*422-shift%422;
    const z=(i+Math.floor(shift/422))%2;
    const col=z?'#ff7f3e':'#fff0aa', bg=z?'#3b1410':'#8b2117';
    box(c,x-205,210,410,470,bg);
    const radius=141+flare*128+14*sin(t*4);
    ellipse(c,x,376,radius,radius,fade(c.createRadialGradient(x,376,2,x,376,radius),'#fff4d9',col,'#ffc11e00'));
    c.save();c.translate(x,390);
    const k=.48+.09*a.bass;
    c.scale(k,k);c.globalAlpha=.34+flare;c.drawImage(lantern(),-340,-319);c.restore();
    type(c,z?'雪':'洞',x-74,289,148,169,z?'#301115':paper,mincho);
    for(const yy of [177,693])for(let j=0;j<10;j++)box(c,x-199+42.2*j,yy,24,18,'#d2be8d',3);
  }
  applyArtwork(c,0,167,1600,556);
  for(const y of [133,723]){
    metal(c,0,y,1600,34);marks(c,98,y,166,8,ink);
  }
  for(const x of [71,1529]){
    metal(c,x-28,128,56,621,true);
    for(const y of [139,748])disc(c,x,y,39);
  }
  dial(c,292,112,81,-b*PI/2,'Q');
  dial(c,1272,770,81,b*PI/2,'H');
  plate(c,573,65,455,105,'#28211f');
  box(c,603,142,397,21,'#ffb62b');
  fill(c,'M607 166H993L1103 717H497Z','rgba(255,192,55,'+flare*.48+')');
}

const films:Record<number,[(c:C,b:number,a:RenderInput)=>void,(c:C,b:number,a:RenderInput)=>void]>={
  1:[stack,exposure],2:[net,revolve],3:[(c,b,a)=>fiction(c,b,a,false),(c,b,a)=>fiction(c,b,a,true)],9:[letterCase,burn],
};
export function drawSpringPrint(c:C,bank:number,lamp:boolean,b:number,a:RenderInput):void {
  c.save();
  films[bank]![lamp?1:0](c,b%16,a);
  c.restore();
}
