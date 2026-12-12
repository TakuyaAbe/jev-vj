import type { RenderInput } from '../../types';
import { ease, gothic, grotesk, mincho, imprint } from '../press/composition';
import { box, dot, cursor } from './desk';
import { column, ruby, minamimon } from './layout-type';
import { pizza, sakura, hishi } from './mochi';

type C = CanvasRenderingContext2D;
const TAU = 2*Math.PI;
const step = (t:number, start:number, end:number) => ease((t-start)/(end-start));
const cream='#fff5dc', black='#141519';

export const layoutFiles = [
  ['水の裏','夜の湖を描いた小説の装丁。金の月が背を越え、書名の影がさざ波にほどける'],
  ['春を、ほどく。','百貨店の包み紙に掛かったリボンが大きく開いて花を結ぶ'],
  ['器と余白','季節の和菓子を盛った器。ページの折り返しに合わせて器も変わる'],
  ['掌の字典','「清・晴・精・請」を部首と音に分けて組み替える縦書きの字典'],
  ['群舞','舞台芸術祭のポスター。踊り手の残像が肩を連ね、一瞬で一人に戻る'],
] as const;

function ellipse(c:C,x:number,y:number,w:number,h:number,angle:number,color:string) {
  c.beginPath(); c.ellipse(x,y,w,h,angle,0,TAU); c.fillStyle=color; c.fill();
}
function latin(c:C,s:string,x:number,y:number,sz:number,color:string,weight=600) {
  c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color;
  c.font=weight+' '+sz+'px '+grotesk; c.fillText(s,x,y);
}
function line(c:C,x:number,y:number,dx:number,dy:number,color:string,width=1) {
  c.strokeStyle=color; c.lineWidth=width;
  c.beginPath(); c.moveTo(x,y); c.lineTo(x+dx,y+dy); c.stroke();
}

// A complete dust jacket, front at left for right-to-left binding. The
// submerged half is cut into strips, displaced in proportion to depth.
let night:HTMLCanvasElement|undefined;
function jacket(c:C,b:number,a:RenderInput) {
  const gold='#ffcd78', moon='#ffedb8', blue='#122442';
  const t=b*TAU/16, x=575+212*Math.sin(t+.63), y=238-47*Math.cos(t*2);
  const radius=103+13*a.bass;
  box(c,0,0,1248,744,'#323340');
  c.save(); c.translate(62,34);
  if(!night) {
    night=document.createElement('canvas'); night.width=1124; night.height=440;
  }
  const d=night.getContext('2d')!;
  const sky=d.createLinearGradient(0,0,0,440);
  sky.addColorStop(0,'#0d1425'); sky.addColorStop(.7,blue); sky.addColorStop(1,'#396a80');
  d.fillStyle=sky; d.fillRect(0,0,1124,440);
  for(let j=1;j<155;j++) {
    dot(d,(j*253.72)%1124,(j*j*14.81)%420,j%11===0?1.5:.65,j%7?moon:gold);
  }
  dot(d,x,y,radius,moon);
  for(let j=0;j<44;j++) {
    const yy=Math.sin(j*3.191)*radius, dx=Math.sqrt(radius**2-yy**2);
    box(d,x-dx,y+yy,2*dx,1.5,'#efac4560');
  }
  // Two woodcut ridges. The crest opens just beneath the disc.
  for(let j=0;j<3;j++) {
    d.beginPath(); d.moveTo(0,440);
    for(let k=0;k<=1125;k+=3) {
      const ridge=327+38*j+33*Math.sin(k*.009+j+t)+13*Math.sin(k*.024+2*j)+2*Math.sin(k*.98);
      d.lineTo(k,ridge);
    }
    d.lineTo(1125,440); d.fillStyle=['#21364f','#162840','#091827'][j]!; d.fill();
  }
  column(d,'水の裏',141,74,96,cream,112,mincho,700);
  ruby(d,'うら',141,298,88,96,gold);
  column(d,'小説',57,81,17,gold,26);
  column(d,'澪　文　庫',479,74,16,gold,21);
  // The type is foil stamped above the illustration on both cheeks.
  c.drawImage(night,0,0);
  box(c,0,440,1124,236,'#091827');
  for(let j=0;j<236;j+=2) {
    const dy=j+j*j/280;
    const ripple=Math.sin(j*.35-t*5)*Math.sin(j*.057+t)*(.12+a.mid*.25)*j;
    c.globalAlpha=.94-j*.0029;
    c.drawImage(night,0,437-dy,1124,3,Math.max(0,ripple),440+j,1124-Math.abs(ripple),2.1);
    if(j%6===0) box(c,x-radius+ripple+Math.sin(j*18+t)*radius,440+j,radius*(1.4+.6*Math.cos(j*17)),1,gold);
  }
  c.globalAlpha=1;
  box(c,0,439,1124,1.5,gold);
  for(const [j,para] of ['「あの湖には、もうひとつの月がある。」','三月三日、消えた姉から届いた手紙。','一枚の便箋を裏返すと、','そこには波の音がした。'].entries())
    column(c,para,1056-j*36,55,17,cream,19);
  ruby(c,'びんせん',984,112,17,38,gold);
  box(c,441,454,51,193,'#091827dd');
  column(c,'汀　冬子',468,479,28,cream,34);
  box(c,530,0,64,676,'#091729');
  for(const xx of [534,589]) box(c,xx,0,1,676,'#af9263');
  column(c,'水の裏',562,54,31,cream,40);
  column(c,'汀冬子',562,417,17,gold,24);
  column(c,'澪',562,606,24,gold);
  // The island of light fades with the paper at each fore edge.
  for(const left of [0,506,594,1100]) {
    const edge=c.createLinearGradient(left,0,left+24,0);
    edge.addColorStop(0,left===0||left===594?'#0008':'#0000');
    edge.addColorStop(1,left===0||left===594?'#0000':'#0008');
    c.fillStyle=edge; c.fillRect(left,0,24,676);
  }
  c.restore();
}

// Follow both edges of an unbroken ribbon. Its moving cross section
// alternately exposes the two inks, even where the centre line crosses.
function ribbon(c:C,b:number,a:RenderInput) {
  const scarlet='#dd142c', red='#a40826', pink='#ff787d', ivory='#fff6e0';
  const t=TAU*b/16, spread=.5-.5*Math.cos(t);
  box(c,0,0,1248,744,scarlet);
  for(let j=0;j<16;j++) for(let i=0;i<25;i++)
    dot(c,51*i+(j%2)*25,51*j,1.5+.95*a.high,'#ff5252');
  c.save(); c.translate(415,371);
  c.rotate(.42*Math.sin(t*2));
  const point=(p:number)=>{
    const r=225+90*Math.sin(p*4+t*2)+a.bass*31;
    const x=(r*spread+(1-spread)*344)*Math.cos(p);
    const y=r*Math.sin(p)*spread+(1-spread)*201*Math.sin(2*p);
    return {x,y};
  };
  const section=(p:number)=>{
    const {x,y}=point(p), pre=point(p-.001), next=point(p+.001);
    const vx=next.x-pre.x, vy=next.y-pre.y, speed=Math.hypot(vx,vy);
    const lit=Math.cos(2*p+t*2);
    const width=(43+6*a.mid)*(.23+.77*Math.abs(lit))/Math.max(.39,speed);
    return {x,y,dx:-vy*width,dy:vx*width};
  };
  for(let j=0;j<4;j++) {
    const start=(Math.PI/2+j*Math.PI-2*t)/2;
    const pts=Array.from({length:131},(_,k)=>section(start+Math.PI*k/260));
    for(const [a1,a2,shade] of [[-1.05,1.07,red],[-1,1,j%2?ivory:pink],[-.84,-.79,scarlet],[.79,.84,scarlet]] as const) {
      c.beginPath();
      for(const p of pts)c.lineTo(p.x+p.dx*a1,p.y+p.dy*a1);
      for(let n=pts.length-1;n>=0;n--) {const p=pts[n]!; c.lineTo(p.x+p.dx*a2,p.y+p.dy*a2)}
      c.closePath(); c.fillStyle=shade; c.fill();
    }
  }
  c.restore();
  box(c,825,0,60,744,scarlet); box(c,885,0,363,744,ivory);
  column(c,'春を、',1129,44,138,scarlet,136,mincho,700);
  column(c,'ほどく。',972,268,114,scarlet,112,mincho,700);
  column(c,'お祝いと、春のおくりもの。',849,44,20,ivory,25,gothic,600);
  column(c,'03月01日〜03月15日',850,488,21,ivory,25,gothic,700);
  dot(c,1147,613,46,scarlet);
  for(let j=0;j<5;j++){
    const theta=j*TAU/5;
    ellipse(c,1147+17*Math.sin(theta),613-17*Math.cos(theta),9,17,theta,ivory);
  }
  column(c,'桃屋百貨店',1072,529,24,red,30,gothic,700);
  latin(c,'M O M O Y A',1146,688,11,scarlet,800);
}

// Still life for three issues of the same journal. Paper, ceramic glaze
// and pressed bean paste each reflect the same light differently.
const dishes = [
  ['花のかたち','桃の花','粉引の鉢に、淡い紅を一輪。','ひとひらずつ、指先に春が宿る。','#ded1b4','#334940','#db8a88','#ffe3d6'],
  ['緑をひと口','若草','萌えはじめた山の色を、','白磁の皿にそっと置く。','#aca899','#f5f1dc','#759632','#dfe786'],
  ['雪の名残','淡雪','名残の雪に、こぼれる光。','青い釉薬の底まで空が澄む。','#bdbab2','#144f6a','#d5ccba','#fffdef'],
] as const;
const issueOrder=[0,1,2,1];
let glaze:HTMLCanvasElement|undefined;
function dish(c:C,idx:number,b:number,a:RenderInput) {
  const [heading,sweet,p1,p2,table,bowl,base,top]=dishes[idx]!;
  box(c,0,0,1248,744,'#fdfaf3');
  box(c,0,0,751,744,table);
  for(let j=0;j<247;j++) {
    const y=j*3+Math.sin(j*3);
    line(c,0,y,751,-.18*y,j%4?'#84613c20':'#ffffff25',.4+j%3*.6);
  }
  c.save(); c.beginPath(); c.rect(0,0,751,744); c.clip();
  c.translate(337,351); c.rotate(.2*Math.sin(TAU*b/16));
  // The soft-edged shadow follows the vertical movement of the plate.
  const lift=5*a.beatPulse+3*Math.sin(b*TAU/4);
  const shadow=c.createRadialGradient(25,34+lift,265,30,46+lift,359);
  shadow.addColorStop(0,'#281608af'); shadow.addColorStop(1,'#29160500');
  c.fillStyle=shadow; c.fillRect(-350,-380,760,816);
  const glazeColor=c.createRadialGradient(61,61,104,0,0,316);
  for(const [i,s] of [bowl,bowl,'#00000030',bowl,'#ffffff40',bowl].entries())
    glazeColor.addColorStop([0,.55,.72,.88,.975,1][i]!,s);
  dot(c,0,0,316,bowl);
  c.fillStyle=glazeColor; c.fill();
  for(let j=0;j<59;j++){
    c.beginPath(); c.arc(0,0,167+2.5*j,0,TAU); c.lineWidth=j%4===0?1.25:.45;
    c.strokeStyle=j%3?'#fbffda33':'#230e0e26'; c.stroke();
  }
  if(!glaze) {
    glaze=document.createElement('canvas'); glaze.width=glaze.height=640;
    const d=glaze.getContext('2d')!;
    for(let j=0;j<6400;j++) {
      const angle=j*72.168, r=312*Math.sqrt((j*53.1998)%1);
      dot(d,320+r*Math.cos(angle),320+r*Math.sin(angle),j%17*.066,j%2?'#4127153f':'#fffce351');
    }
  }
  c.drawImage(glaze,-320,-320);
  c.rotate(TAU*b/16);
  const count=[5,13,8][idx]!;
  const outer=117+7*a.bass;
  dot(c,10,15,112,'#26171366');
  for(let j=0;j<count;j++){
    c.rotate(TAU/count);
    const fill=c.createRadialGradient(-18,-90,0,0,-61,80);
    fill.addColorStop(0,top); fill.addColorStop(1,base);
    c.beginPath();
    c.ellipse(0,-outer*.53,outer*3.08/count,outer*.59,0,0,TAU);
    c.fillStyle=fill; c.fill();
    c.strokeStyle='#602a282b'; c.lineWidth=1; c.stroke();
  }
  dot(c,0,0,36,base);
  for(let j=0;j<24;j++) dot(c,25*Math.cos(j*42),25*Math.sin(j*42),4,'#ffed81');
  dot(c,0,0,19,'#f7b646'); dot(c,-6,-6,7,'#ffdb75');
  c.restore();
  c.save(); c.translate(612,602); c.rotate(-1.11);
  box(c,-105,7,274,14,'#42231045',7);
  c.beginPath(); c.moveTo(-139,0); c.lineTo(175,-10); c.lineTo(175,10); c.closePath();
  c.fillStyle='#3f251c'; c.fill(); line(c,-91,0,261,-5,'#94664a',2); c.restore();
  box(c,737,0,14,744,'#35291808');
  column(c,'器と余白',1162,42,74,black,86,mincho,600);
  column(c,'春の特別号',1088,52,18,black,25,gothic,500);
  column(c,'第0'+(idx+1)+'章',1001,104,20,'#8b583c',28);
  column(c,heading,992,221,58,black,69);
  column(c,p1,897,242,21,black,29);
  column(c,p2,858,242,21,black,29);
  line(c,807,49,0,646,black,.8);
  column(c,'菓銘　'+sweet,780,51,17,black,24);
  column(c,'三月の歳時記',1174,516,17,black,24);
  latin(c,'0'+(idx*2+4),781,683,17,black);
  latin(c,'U T S U W A    /    0 3',922,688,13,black);
}
function journal(c:C,b:number,a:RenderInput) {
  const n=Math.floor(b/4)%4, p=step(b%4,2.87,4);
  dish(c,issueOrder[n]!,b,a);
  if(!p) return;
  const x=p*1248;
  c.save(); c.beginPath(); c.rect(0,0,x,744); c.clip();
  dish(c,issueOrder[(n+1)%4]!,b,a); c.restore();
  const r=Math.sin(p*Math.PI)*183;
  const leaf=c.createLinearGradient(x-r,0,x+r,0);
  for(const [k,color] of ['#100d0900','#21151960','#f0e8d9','#fffef9','#d1c7b4','#1713052c','#21150900'].entries())
    leaf.addColorStop([0,.23,.24,.45,.69,.7,1][k]!,color);
  c.fillStyle=leaf; c.fillRect(x-r,0,r*2,744);
}

// The reading stays put. Only the radical, definition and examples change.
// Each fragment is a separate glyph so the join survives different typefaces.
const entries=[
  ['清','氵','さんずい','にごりがなく、すんでいる。','清流','せいりゅう','清水','しみず'],
  ['晴','日','ひへん','雲が去り、空が明るくなる。','晴天','せいてん','晴れ','はれ'],
  ['精','米','こめへん','こまやかで、よく整っている。','精密','せいみつ','精度','せいど'],
  ['請','言','ごんべん','求める。相手に願い出る。','申請','しんせい','要請','ようせい'],
] as const;
function dictionary(c:C,b:number,a:RenderInput) {
  const bg='#161828', fg='#eef1ff', periwinkle='#9aabff', acid='#e2fe57', grid='#434662';
  const num=Math.floor(b/4)%4, i=b%4;
  const [kanji,radical,name,meaning,eg,r1,eg2,r2]=entries[num]!;
  const breakUp=Math.max(1-step(i,.12,.76),step(i,2.08,2.82));
  const slide=step(i,3.44,4);
  box(c,0,0,1248,744,bg);
  box(c,1128,0,120,744,acid);
  column(c,'掌の字典',1187,29,43,bg,54,mincho,700);
  ruby(c,'てのひら',1184,28,42,55,bg);
  column(c,'形声文字',1187,508,24,bg,32,gothic,700);
  latin(c,'03',1187,686,38,bg,800);
  box(c,1004,20,103,704,'#222538',18);
  for(let j=0;j<4;j++){
    const y=45+j*165;
    if(j===num)box(c,1016,y,79,124,periwinkle,13);
    column(c,entries[j]![0],1055,y+36,52,j===num?bg:fg);
  }
  column(c,'同じ音をもつ漢字',953,49,26,fg,34,gothic,500);
  column(c,'音読み',951,460,17,periwinkle,25,gothic,500);
  column(c,'セイ',947,557,53,acid,60,gothic,800);
  line(c,899,35,0,676,grid);
  const left=288, top=88, side=545;
  for(let j=0;j<=8;j++){
    line(c,left+j*side/8,top,0,side,grid,j%4===0?1.4:.6);
    line(c,left,top+j*side/8,side,0,grid,j%4===0?1.4:.6);
  }
  const split=breakUp*(13+10*a.bass);
  const font='600 390px '+mincho;
  if(breakUp===0){
    imprint(c,kanji,font,313,130,493,462,fg);
  } else {
    c.save(); c.globalAlpha=1-breakUp;
    imprint(c,kanji,font,313,130,493,462,fg); c.restore();
    c.save(); c.globalAlpha=breakUp;
    c.save(); c.beginPath(); c.rect(280,105,208,450); c.clip();
    imprint(c,radical,font,318-split,142-slide*458,159,403,periwinkle);
    if(slide>0)imprint(c,entries[(num+1)%4]![1],font,318-split,142+(1-slide)*458,159,403,periwinkle);
    c.restore();
    imprint(c,'青',font,507+split,130,288,418,acid);
    line(c,494,85,0,548,acid,breakUp);
    box(c,326-split,570,136,47,periwinkle,6); box(c,590+split,570,116,47,acid,6);
    column(c,'偏',394-split,579,26,bg,26,gothic,700);
    column(c,'音',648+split,579,26,bg,26,gothic,700);
    c.restore();
  }
  column(c,'部首',229,51,19,periwinkle,24,gothic,600);
  column(c,name,220,130,38,fg,47,gothic,600);
  line(c,259,35,0,676,grid);
  column(c,meaning,156,50,24,fg,31);
  column(c,eg,78,51,44,fg,54);
  ruby(c,r1,78,51,42,103,periwinkle);
  column(c,eg2,78,227,44,fg,54);
  ruby(c,r2,78,227,42,103,periwinkle);
  column(c,'用例',84,589,21,periwinkle,31,gothic,500);
  latin(c,'0'+(num+1)+'  /  04',342,676,22,fg);
  box(c,412,673,410,3,grid); box(c,412,673,(num+i/4)*102.5,3,acid);
  const nextY=(num===3?0:num+1)*165;
  const yy=num*165+(nextY-num*165)*slide;
  cursor(c,1082,151+yy+15*Math.sin(i*TAU/4),i<.22||i>3.89);
}

// The arms and legs are continuous brush gestures. The irregular contour
// stays attached to the body as the elbows, hands and knees change pose.
function dancer(c:C,t:number,color:string,width:number,kick:number) {
  const lean=Math.sin(t)*46;
  const up=Math.sin(t*2)*45-kick*27;
  const hip=32*Math.cos(t);
  const head=lean+43*Math.cos(t+.4);
  c.strokeStyle=color; c.lineJoin='round'; c.lineCap='round';
  function stroke(size:number,path:string) {
    c.beginPath(); c.lineWidth=size*width;
    c.stroke(new Path2D(path));
  }
  stroke(47,`M${lean} ${up-102} Q${-lean*1.4} ${up+2} ${hip} 98`);
  stroke(28,`M${hip} 96 Q${-65+hip} ${128-up} ${-130+lean} ${189+up} T-203 ${238+up} l-22 18`);
  stroke(32,`M${hip} 93 Q${164+lean} ${104+up} 126 ${163+up} T${132-lean} 292 l48 -8`);
  stroke(27,`M${lean} ${up-83} Q-183 ${up*1.6+24} -167 ${-87+up} T-184 ${-186+up*1.4}`);
  stroke(23,`M${lean} ${up-82} Q144 ${up-193} ${159+lean} ${up-111} T234 ${up-192}`);
  stroke(16,`M${head} ${up-158} L${lean} ${up-105}`);
  ellipse(c,head,up-163,33*width,49*width,.37*Math.cos(t),color);
  for(let j=0;j<4;j++){
    stroke(5,`M-184 ${-186+up*1.4} q${j*12-18} -18 ${j*16-28} -40`);
    stroke(6,`M234 ${up-192} q${j*8-7} -15 ${j*15-17} -40`);
  }
}
function dance(c:C,b:number,a:RenderInput) {
  const acid='#cbff1a', ultraviolet='#5722f1', pink='#ff5eae';
  const t=b*TAU/16;
  const spread=(1-Math.pow(Math.cos(t),8))*(1-step(b,11.78,12)*(1-step(b,13.3,15.7)));
  box(c,0,0,1248,744,acid);
  c.save(); c.translate(441,354);
  c.rotate(-.145);
  latin(c,'03',-84,-236,287,ultraviolet,900);
  c.restore();
  const layers=Math.ceil(8*spread);
  for(let j=layers;j>=0;j--){
    const u=j/8;
    const angle=TAU*u*.94;
    c.save();
    c.translate(441+317*spread*Math.sin(angle),368+88*Math.sin(angle+t*4)*spread);
    c.rotate(.23*Math.sin(t*3-j*.5)+u*spread*1.75);
    const k=(1.02-.28*u)*(1+.06*a.bass);
    c.scale(k,k);
    c.globalAlpha=Math.min(1,8*spread-j+1);
    dancer(c,t*4-j*.48,j===0?black:j%3===0?pink:j%3===1?ultraviolet:'#faf9fa',1+.22*u,a.beatPulse);
    c.restore();
  }
  // Fluorescent pencil looping across the negative spaces on the proof.
  c.save(); c.lineJoin='round'; c.lineCap='round';
  c.beginPath();
  for(let j=0;j<=324;j++){
    const p=j/324, phi=p*TAU*3+t*2;
    const x=40+p*744+83*Math.cos(phi)+5*Math.sin(j*.7+t*8);
    const y=398+124*Math.sin(phi*2)+86*Math.sin(phi*3)+6*Math.cos(j*.32);
    c.lineTo(x,y);
  }
  c.strokeStyle='#f92f19'; c.lineWidth=6+a.high*5; c.stroke();
  c.restore();
  box(c,864,0,302,744,black);
  const bounce=(a.beatPulse-.5)*28+19*Math.sin(t*4);
  imprint(c,'群','900 340px '+gothic,877,17,275,327+bounce,acid);
  imprint(c,'舞','900 340px '+gothic,877,357+bounce,275,367-bounce,acid);
  column(c,'春の舞台芸術祭',1209,25,38,black,46,gothic,900);
  column(c,'03月03日　夜の部',1207,410,29,black,37,gothic,800);
  c.save(); c.translate(794,202); c.rotate(.21+.13*Math.sin(2*t));
  box(c,-46,-158,92,316,pink);
  column(c,'自由席',17,-143,32,black,40,gothic,800);
  column(c,'一夜限り',-21,-3,23,black,32,gothic,800);
  for(let j=-3;j<=3;j++)dot(c,j*12,-18,2.6,black);
  c.restore();
  c.save(); c.translate(176,685); c.rotate(-.12);
  box(c,-158,-45,316,90,'#faf9fa');
  latin(c,'D A N C E   !   !   !',0,-13,30,black,900);
  latin(c,'S P R I N G      /      0 3 . 0 3',0,20,15,black,800);
  c.restore();
}
const bottle='#074738', tomato='#d72d16', pastry='#ffefc5', rosePaper='#ffabb9';

function domino(c:C,x:number,y:number,angle:number,scale:number) {
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale);
  box(c,-83,-36,174,88,'#32142273',12);
  box(c,-88,-44,176,88,pastry,12);
  line(c,0,-36,0,72,bottle,3);
  for(const i of [-1,1])for(const j of [-1,0,1])dot(c,43*i+23*j,23*j,8,tomato);
  c.restore();
}

function check(c:C,x:number,y:number,n:number,size:number,color:string) {
  for(let j=0;j<n;j++)box(c,x+j*size,y+(j%2)*size,size,size,color);
}

// The two halves are the reverse side of an opened gatefold. Type and
// food remain printed on the same paper throughout the perspective fold.
function menuLeaf(c:C,right:boolean,b:number,a:RenderInput) {
  const t=b*TAU/16;
  if(!right){
    box(c,0,0,624,744,bottle);
    check(c,24,23,32,18,rosePaper);
    check(c,24,684,32,18,rosePaper);
    const title='900 180px '+grotesk;
    const squash=16*Math.sin(4*t)+10*a.beatPulse;
    imprint(c,'OKACHI',title,26,78,566,159+squash,cream);
    imprint(c,'DOMINO',title,26,250+squash,566,180-squash,rosePaper);
    imprint(c,'CLUB',title,26,444,390,169,cream);
    domino(c,511,529,-.6+.25*Math.sin(4*t),.85+.05*a.bass);
    latin(c,'P I Z Z A      &      M O C H I        /        O K A C H I M A C H I',307,650,16,cream);
    return;
  }
  box(c,0,0,624,744,pastry);
  line(c,470,26,0,692,bottle,3);
  line(c,478,26,0,692,bottle,1);
  column(c,'本日のお品書き',542,46,61,bottle,70,mincho,700);
  column(c,'03月03日',541,568,26,tomato,35,gothic,800);
  line(c,28,372,410,0,bottle,2);
  for(let j=0;j<2;j++){
    const y=194+351*j;
    column(c,j?'菱餅':'桜餅',395,y-133,67,bottle,75,mincho,700);
    ruby(c,j?'ひしもち':'さくらもち',395,y-133,56,145,tomato);
    column(c,j?'白と若草と、桃の色。':'葉の塩気、餡の甘さ。',311,y-129,19,bottle,25);
    latin(c,j?'02':'01',62,y-129,24,tomato,800);
    latin(c,j?'¥ 380':'¥ 330',394,y+115,25,bottle,700);
    dot(c,162,y,109,'#d9cfab');
    dot(c,158,y-6,110,j?bottle:tomato);
    for(let k=0;k<40;k++) {
      const phi=k*TAU/40+t*(j?1:-1);
      dot(c,158+100*Math.sin(phi),y-6+100*Math.cos(phi),2,pastry);
    }
    c.save(); c.translate(158,y-6); c.rotate(.12*Math.sin(4*t+j));
    (j?hishi:sakura)(c,0,0,192+11*a.bass+6*a.beatPulse);
    c.restore();
    latin(c,j?'H I S H I   M O C H I':'S A K U R A   M O C H I',158,y+134,13,bottle,800);
  }
}

function club(c:C,b:number,a:RenderInput) {
  const t=TAU*b/16;
  const open=step(b,4.3,7.4)*(1-step(b,13.25,15.83));
  const lift=step(b,8,10.3)*(1-step(b,11.92,13.1));
  if(open>0){
    // An Italian tablecloth printed in the two inks of the cover.
    box(c,0,0,1248,744,pastry);
    for(let j=0;j<13;j++){
      box(c,72*j-31,0,36,744,'#dd260d77');
      box(c,0,72*j-31,842,36,'#dd260d77');
    }
    box(c,842,0,406,744,bottle);
    box(c,856,0,376,744,pastry);
    column(c,'雛のピザ',1121,46,112,tomato,126,gothic,900);
    ruby(c,'ひな',1120,56,90,103,tomato);
    column(c,'桜餅と菱餅を、まるごと。',1009,66,31,bottle,38);
    column(c,'チーズがのびるうちにどうぞ。',951,66,25,bottle,31);
    line(c,896,558,299,0,bottle,3);
    column(c,'一枚',1173,596,30,bottle,38,gothic,700);
    imprint(c,'¥1,800','800 90px '+grotesk,907,603,219,63,bottle);
    minamimon(c,878,21,17,702,101,-b*101,bottle);
    const size=655+12*a.beatPulse+12*a.bass;
    const x=414-31*lift,y=374+10*lift;
    dot(c,x+9,y+13,size/2+18,'#4d250d61'); dot(c,x,y,size/2+18,cream);
    dot(c,x,y,size/2+10,bottle); dot(c,x,y,size/2+6,cream);
    c.save(); c.translate(x,y);
    c.rotate(.30+.14*Math.sin(t*4)+1.65*(1-open));
    pizza(c,0,0,size,lift);
    c.restore();
    c.save(); c.translate(121,629); c.rotate(-.16+.08*Math.sin(t*2));
    c.beginPath();
    for(let k=0;k<48;k++){
      const r=(k%2?97:85)+4*a.beatPulse;
      c.lineTo(r*Math.sin(k*TAU/48),r*Math.cos(k*TAU/48));
    }
    c.fillStyle=bottle; c.fill();
    latin(c,'OKACHI',0,-38,24,pastry,900);
    latin(c,'DOMINO',0,-5,33,rosePaper,900);
    latin(c,'CLUB',0,30,28,pastry,900);
    c.restore();
  }
  if(open>=1)return;
  // Each gate pivots about the outside edge. Its shadow is widest at
  // mid-travel, then fades as the leaf turns edge-on to the viewer.
  const width=Math.cos(open*Math.PI/2);
  for(const right of [false,true]){
    c.save();
    if(open>0){
      const x=right?1248-624*width:624*width;
      const shade=Math.sin(open*Math.PI);
      const reach=(right?-1:1)*(4+112*shade);
      const shadow=c.createLinearGradient(x,0,x+reach,0);
      shadow.addColorStop(0,'rgba(33,14,0,'+.45*shade+')');
      shadow.addColorStop(1,'rgba(33,14,0,0)');
      c.fillStyle=shadow;
      c.fillRect(x,0,reach,744);
    }
    c.translate(right?1248-624*width:0,0);
    c.scale(width,1);
    menuLeaf(c,right,b,a);
    const edge=c.createLinearGradient(right?0:624,0,right?62:562,0);
    edge.addColorStop(0,'#0004'); edge.addColorStop(1,'#0000');
    c.fillStyle=edge; c.fillRect(0,0,624,744);
    if(open>0)box(c,0,0,624,744,'rgba(18,12,0,'+open*.5+')');
    c.restore();
  }
}
const files=[jacket,ribbon,journal,dictionary,dance,club];
export function drawLayoutFile(c:C,i:number,b:number,a:RenderInput):void {
  c.save();
  c.beginPath(); c.rect(0,0,1248,744); c.clip();
  files[i]!(c,b%16,a);
  c.restore();
}
