import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { doll } from './portrait';
import { hishi, pizza, sakura } from './mochi';
import { type C, box, cursor, dot, ellipse, fill, line, label, mincho, points, ramp, TAU, type } from './print-tools';

export const meetFiles = [
  ['分身会議','発言するたびカメラが分裂して、同じ顔が何十人にも増えていく'],
  ['共有の合わせ鏡','画面を共有した女雛が、共有中の自分の中へ吸い込まれる'],
  ['リアクション花火','一人の拍手から始まって、参加者の画面いっぱいに反応が弾ける'],
  ['全員ミュート','ミュートのまま熱弁をふるう。マイクを開くと声が字になって飛び出す'],
  ['挙手の大波','手を挙げた順に腕が伸び、全員そろってウェーブする'],
] as const;
const {sin,cos,PI,floor}=Math;
const white='#fafbfe',dark='#202124',black='#1a1229',blue='#8ab4f8',cream='#fff0d4';
const bg=['#fd8299','#80d4ff','#ffd139','#fd9482','#b7a2ff','#65dfbc'];
const people=['女雛','版下さん','紙井 いろは','字間くん','桃山','ねこ先生'];
const who=['分身会議','画面共有','リアクション','全員ミュート','挙手','OKACHI DOMINO CLUB'];
const pulse=(b:number,a:RenderInput)=>.27*a.beatPulse+.37*a.bass+.36*Math.exp(-6*(b%1));
const peak=(b:number)=>ramp(b,1,7)-ramp(b,12,16);
const icons=[
  'M-5 -9a5 5 0 0 1 10 0V1a5 5 0 0 1-10 0ZM-10 0a10 10 0 0 0 20 0M0 10V15M-5 15H5',
  'M-13 -9H5V9H-13ZM5 -3L14 -9V9L5 3',
  'M-14 -10H14V10H-14ZM-2 -4H-8V4H-2M9 -4H3V4H9',
  'M13 0A13 13 0 1 1-13 0A13 13 0 1 1 13 0M-5 -4v1M5 -4v1M-6 3Q0 10 6 3',
  'M-14 -11H14V9H-14ZM-7 14H7M0 4V-6L-5 -1M0 -6L5 -1',
  'M-11 1V-8Q-9 -12 -6 -8V-2V-12Q-3 -16 -1 -12V-2V-14Q2 -18 4 -14V-2V-10Q8 -13 9 -9V3L13 -3Q17 -5 16 0L9 11Q-5 22 -11 1Z',
  'M0 -9v1M0 -1v1M0 7v1',
  'M13 0A13 13 0 1 1-13 0A13 13 0 1 1 13 0M0 -6v1M0 -1V6',
  'M5 -5A5 5 0 1 1-5 -5A5 5 0 1 1 5 -5M-10 10C-10 0 10 0 10 10ZM8 -10Q18 -6 8 0M12 2Q19 4 16 10H12',
  'M-14 -12H14V7H-6L-14 14ZM-8 -6H8M-8 0H3',
  'M0 -13L-6 -4H6ZM-12 3H-3V12H-12ZM14 8A5 5 0 1 1 4 8A5 5 0 1 1 14 8',
];
function symbol(c:C,n:number,x:number,y:number,s=1,col=white,muted=false){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  line(c,icons[n]!,col,n===6?4.1:2.2);
  if(muted){line(c,'M-13 -13L13 13',dark,6);line(c,'M-13 -13L13 13',col,2.5)}
  c.restore();
}
function face(c:C,k:number,b:number,vol:number){
  const skin=['',cream,'#b25a37','#ffc797','#ffe8e2','#fff9db'][k]!;
  const hair=[black,black,'#3e1830','#2645b9','#fe3e27','#e66121'][k]!;
  const bob=sin(b*PI/2+k);
  if(k===0){doll(c,0,-154, .62+vol*.06,.67+.31*bob,.63+.34*bob,6*bob);return}
  c.save();c.translate(0,-4-12*vol);c.rotate(.085*bob);
  if(k===4)for(const s of [-1,1])dot(c,76*s,-83,49,hair);
  if(k===2)for(let j=0;j<12;j++)dot(c,90*cos(j*TAU/12),-30+78*sin(j*TAU/12),47,hair);
  if(k===5){
    fill(c,'M-110 -20L-97 -128L-32 -77H38L103 -129L110 -20Z',skin);
    fill(c,'M-90 -66L-89 -109L-55 -79M91 -69L94 -109L58 -81','#ff8e98');
  }else ellipse(c,0,-35,114,105,hair);
  ellipse(c,0,158,177,94,k%2?'#1947c9':'#ed344d');
  box(c,-34,36,68,66,skin,22);
  for(const s of [-1,1])dot(c,93*s,0,20,skin);
  ellipse(c,0,-2,k===5?115:99,92,skin);
  if(k!==5){
    if(k%2)fill(c,'M-100 -6Q-132 -113 -28 -129Q106 -161 109 -6Q94 -55 53 -82Q-27 -27 -85 -37Z',hair);
    else fill(c,'M-97 -28Q-107 -128 0 -124Q101 -119 97 -28L53 -29L42 -64L38 -29H-35L-38 -47L-56 -28Z',hair);
  }
  for(const s of [-1,1]){
    const x=s*45;
    ellipse(c,x,0,11,17-14*Math.pow(.5+.5*cos(PI*b+k),26),black);
    dot(c,x+2,-4,3,'#fff');
    ellipse(c,69*s,25,17,7,'#f45652');
    if(k===1||k===4){
      c.strokeStyle=black;c.lineWidth=5;c.beginPath();c.arc(x,0,35,0,TAU);c.stroke();
      box(c,-11,-2,22,5,black);
    }
    if(k===5)for(let j=-1;j<=1;j++)points(c,[s*64,23+j*7,s*134,23+j*17],black,3);
  }
  if(k===3)fill(c,'M-4 -24L-20 22L10 22Z','#f77850');
  if(k===5)ellipse(c,0,15,12,8,hair);
  ellipse(c,0,47,24+vol*14,4+vol*27,black);
  if(vol>.27)ellipse(c,0,49+vol*13,16,vol*9,'#ff6677');
  c.restore();
}

type Tile={x:number,y:number,w:number,h:number,id:number,kind?:'share'|'voice'|'menu'};
function layout(i:number,b:number){
  const tiles:Tile[]=[];
  if(i===1||i===3||i===5){
    tiles.push({x:18,y:58,w:1182,h:732,id:0,kind:i===1?'share':i===3?'voice':'menu'});
    for(let j=0;j<4;j++)tiles.push({x:1212,y:58+186*j,w:370,h:174,id:[1,2,0,5][j]!});
  }else{
    const grid=i===0?[[2,2],[3,2],[4,3],[6,4],[8,6],[12,8]][Math.min(5,floor(Math.min(b,16-b)/1.35))]!:[3,2];
    const cols=grid[0]!,rows=grid[1]!;
    for(let j=0;j<cols*rows;j++){
      const x=j%cols,y=floor(j/cols);
      tiles.push({x:18+x*1576/cols,y:58+y*744/rows,w:1576/cols-12,h:744/rows-12,
        id:i===0?floor(b/2)%6:j});
    }
  }
  return tiles;
}
function mirror(c:C,b:number,a:RenderInput){
  const drift=peak(b),q=pulse(b,a);
  box(c,0,0,1182,732,'#13121b');
  // Nested cameras contain only the footage. All controls are drawn outside.
  c.save();c.translate(591,366);
  const phase=(b*.5)%1,z=Math.pow(1.67,phase);
  c.scale(z,z);
  for(let n=0;n<10;n++){
    const j=n+floor(b*.5);
    box(c,-591,-366,1182,732,bg[j%6]!,16);
    for(let k=0;k<2;k++){
      c.save();c.translate(k?433:-433,43*sin(k+b*PI/2));
      c.rotate((k?1:-1)*.14);doll(c,0,-271,.87+q*.11,.73,.75);c.restore();
    }
    const title=j%2?'H I N A    L I V E':'画 面 共 有 中';
    type(c,title,-316,-305,632,85,black);
    type(c,'03   /   03',-190,248,380,65,black);
    c.rotate(drift*.145*sin(b*PI/4));c.scale(1/1.67,1/1.67);
    box(c,-605,-380,1210,760,'#191821',22);
  }
  c.restore();
}
function voice(c:C,b:number,a:RenderInput){
  const p=peak(b),q=pulse(b,a);
  box(c,0,0,1182,732,b<8?'#9fd6f9':'#ffdf54');
  c.save();c.translate(591,371-162*p);const z=2.54+p*(7.3+q*2);
  c.scale(z,z);face(c,3,b,.24+.72*q);c.restore();
  if(b>=8)for(let j=0;j<8;j++){
    const u=(j/8+b*.5)%1,t=j*2.4+b*.78,r=48+u*600;
    const s=17+u*180;
    type(c,'あ',591+cos(t)*r-s*.5,447+sin(t)*r-s*.5,s,s,j%2?'#fff':'#ff2244',mincho);
  }
}
function lunch(c:C,b:number,a:RenderInput){
  const q=pulse(b,a),p=peak(b);
  box(c,0,0,1182,732,'#ae162a');
  for(let x=-8;x<=8;x++)for(let y=-5;y<=5;y++){
    if((x+y)%2)box(c,591+80*x,366+80*y,80,80,'#d32938');
  }
  const spread=ramp(p,.03,.78);
  const x=878-287*spread;
  if(spread<.98){
    c.save();c.globalAlpha=1-spread;
    for(const [j,name] of ['OKACHI','DOMINO','CLUB'].entries()){
      type(c,name,49,121+j*169,509,146,cream);
    }
    c.restore();
  }
  if(spread>0){
    c.save();c.globalAlpha=spread;
    type(c,'OKACHI',32,42,1118,197,cream);
    type(c,'DOMINO CLUB',28,492,1126,169,cream);
    c.restore();
  }
  c.save();c.translate(x,361);
  c.rotate(b*PI/8);
  if(spread>0)for(let j=0;j<8;j++){
    const t=j*PI/4,rad=spread*(366+115*p+51*q);
    (j%2?sakura:hishi)(c,rad*cos(t),rad*.72*sin(t),spread*(178+q*45));
  }
  dot(c,0,0,267+47*p,cream);
  pizza(c,0,0,513+89*p+q*29,p*(.72+.48*q));
  c.restore();
}
function palm(c:C,x:number,y:number,s:number,tilt:number,col:string){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(x>0?s:-s,s);
  const d='M-38 406L-36 40C-64 15 -98 -49 -77 -57Q-65 -61 -46 -35V-115C-46 -134 -23 -134 -23 -115V-52V-136C-23 -154 1 -154 1 -136V-52V-125C1 -146 25 -146 25 -125V-52V-97C25 -114 47 -114 47 -97V-9Q46 18 32 40L52 406Z';
  fill(c,d,col);c.lineJoin='round';line(c,d,black,5);line(c,'M-45 -33Q-12 -30 -8 8M-23 26Q4 14 23 25',black,4);
  c.restore();
}
function feed(c:C,t:Tile,j:number,i:number,b:number,a:RenderInput,active:boolean){
  c.save();c.translate(t.x,t.y);
  c.beginPath();c.roundRect(0,0,t.w,t.h,16);c.clip();
  const q=pulse(b,a),p=peak(b);
  if(t.kind==='share')mirror(c,b,a);
  else if(t.kind==='voice')voice(c,b,a);
  else if(t.kind==='menu')lunch(c,b,a);
  else{
    const k=t.id,phase=j*.58+b*PI/2,vol=active?.15+.85*q:.08+.07*cos(phase);
    box(c,0,0,t.w,t.h,bg[i===0?(j+k)%6:k]!);
    const z=t.h/301*(1+vol*.17);
    c.translate(.5*t.w,.5*t.h);
    c.scale(z,z);
    if(i===0){
      c.rotate(.4*sin(phase));c.translate(33*cos(phase),17*sin(phase*2));
      if(j%2)c.scale(-1,1);
    }
    if(i===5&&j<3)(j===1?hishi:sakura)(c,0,0,303+vol*56);
    else face(c,k,b+(i===0?j*.21:0),vol);
    if(i===4){
      const lift=ramp(b,.36*j,.36*j+1.2)-ramp(b,13+.3*j,14+.3*j);
      if(lift)for(const side of [-1,1]){
        const y=335-lift*(257+42*sin(phase)+q*24);
        palm(c,side*(124+cos(phase)*19),y,1+.25*p,.28*sin(phase+side),[cream,'#ffcf84','#ffc49f'][j%3]!);
      }
    }
  }
  c.restore();
}
const reactions=['💙','👏','😂','😮','🎉','👍','❤️','🔥','🌸'];
const glyphs:HTMLCanvasElement[]=[];
function reaction(i:number){
  if(glyphs[i])return glyphs[i]!;
  const el=document.createElement('canvas');el.width=el.height=224;
  const ctx=el.getContext('2d')!;
  label(ctx,reactions[i]!,112,112,180,white,400,'center');
  return glyphs[i]=el;
}
function storm(c:C,b:number,a:RenderInput){
  const p=peak(b),q=pulse(b,a);
  for(let j=0;j<128;j++){
    const t=(b/5+.6180339*j)%1;
    if(j>12+113*p)continue;
    const x=800+(mathSeed(j)-.5)*(492+1384*t)+107*sin(10*t+j);
    const y=813-878*t+41*sin(j+8*t);
    const size=(51+156*p*mathSeed(j+111))*(.81+q*.42)*sin(t*PI)**.45;
    c.save();c.translate(x,y);c.rotate(.45*sin(j+8*t));
    c.drawImage(reaction(j%9),-size/2,-size/2,size,size);c.restore();
  }
}
function mathSeed(n:number){const x=sin(n*812.3)*7372.3;return x-floor(x)}
function overlay(c:C,t:Tile,j:number,i:number,b:number,a:RenderInput,active:boolean){
  const {x,y,w,h}=t,q=pulse(b,a);
  const person=i===5&&j>0?['','菱餅','桜餅','女雛','ねこ先生'][j]!:people[t.id]!;
  const title=t.kind==='share'?'女雛 の画面':t.kind==='menu'?'OKACHI DOMINO CLUB':t.kind==='voice'?'字間くん':person+(i===0?' ('+(j+1)+')':'');
  const s=Math.min(1,w/230);
  if(active){
    c.strokeStyle=blue;c.lineWidth=4+5*q;
    c.beginPath();c.roundRect(x,y,w,h,16);c.stroke();
  }
  c.save();c.translate(x+w-26*s,y+25*s);c.scale(s,s);
  dot(c,0,0,16,active?'#1967d2':'#11151db8');
  if(active)for(let k=-1;k<=1;k++){
    const height=4+13*q+4*cos(k*3+b*PI*2);
    box(c,5*k-1.5,-height/2,3,height,white,1.5);
  } else symbol(c,0,0,0,.56,white,true);
  c.restore();
  c.save();c.translate(x+10*s,y+h-10*s);c.scale(s,s);
  c.font='550 16px -apple-system, sans-serif';
  box(c,0,-32,24+c.measureText(title).width,32,'#101118a8',9);label(c,title,11,-16,16,white,550);
  c.restore();
  if(i===4&&b>.36*j+.6&&b<14+.3*j){
    box(c,x+12,y+12,90,36,'#d3e3fd',18);symbol(c,5,x+33,y+29,.74,dark);label(c,'挙手',x+52,y+30,15,dark,650);
  }
}
function controls(c:C,i:number,b:number,count:number){
  const muted=i===3&&b<8,raised=i===4&&b>1&&b<14;
  const title=who[i]!;
  label(c,'19:03   ｜   '+(i===5?title:'ひな祭り  /  '+title),25,849,19,white,530);
  const active=i===1||i===5;
  if(active){
    box(c,18,7,1564,41,'#313337',22);
    dot(c,43,27,15,'#ea465f');label(c,'雛',43,27,16,white,620,'center');
    label(c,(i===5?'OKACHI DOMINO CLUB':'女雛')+' が画面を共有しています',70,28,17);
    box(c,1421,12,145,31,'#c2e7ff',18);label(c,'共有を停止',1493,27,16,dark,620,'center');
  }else{
    fill(c,'M23 13H48L63 26V42H23Z','#00ac75');
    box(c,23,13,27,10,'#ffbf00',2);box(c,23,23,11,20,'#4285f4',2);
    fill(c,'M50 21L64 12V42L50 34Z','#14b391');
    label(c,'Meet',77,28,23,white,630);
    label(c,'｜   ひな祭り   卒業生の会',157,29,17);
    label(c,'通話中のセキュリティ     ◉',1576,26,15,'#bcc0c8',470,'right');
  }
  for(let k=0;k<7;k++){
    const x=534+72*k,on=k===4&&active||k===5&&raised||i===2&&k===3;
    dot(c,x,848,30,k===0&&muted?'#e53935':on?'#a8c7fa':'#3c4043');
    symbol(c,k,x,848,1,on?dark:white,k===0&&muted);
  }
  box(c,1007,818,92,60,'#e94235',32);
  fill(c,'M1032 850Q1053 832 1074 850L1069 858L1059 854V849H1047V854L1037 858Z',white);
  for(let k=0;k<4;k++)symbol(c,7+k,1365+58*k,848);
  dot(c,1437,826,14,'#5f6368');label(c,String(count),1437,827,15,white,560,'center');
  if(i===2){
    box(c,560,728,478,57,'#262932ef',30);
    for(let k=0;k<9;k++)c.drawImage(reaction(k),573+52*k,739,36,36);
    cursor(c,589+52*(floor(b*2)%9),757,b%1<.25);
  }
  if(i===3){
    const text=muted?'マイクがミュートになっています':'あー、聞こえますか？';
    box(c,305,675,608,71,'#1c1b24ed',19);
    symbol(c,0,353,711,1.2,muted?'#ff837b':blue,muted);
    label(c,text,643,711,27,white,600,'center');
    cursor(c,538,842,b>7.7&&b<8.3);
  }
  if(i===4||i===1)cursor(c,i===4?895:827,849,b%1<.14);
}
export function drawMeetFile(c:C,i:number,b:number,a:RenderInput):void{
  b=(b%16+16)%16;
  const tiles=layout(i,b);
  const active=i===3?(b<8?-1:0):i===1||i===5?0:floor(b*(i===0?4:1))%tiles.length;
  c.save();
  box(c,0,0,1600,900,dark);
  c.save();
  // The union of rounded screens masks every gutter. One pass before names,
  // raised-hand badges, speaker borders, and the control bars.
  c.beginPath();
  for(const t of tiles)c.roundRect(t.x,t.y,t.w,t.h,16);
  c.clip();
  tiles.forEach((t,j)=>feed(c,t,j,i,b,a,j===active));
  if(i===2)storm(c,b,a);
  applyArtwork(c,18,58,1564,732);
  c.restore();
  tiles.forEach((t,j)=>overlay(c,t,j,i,b,a,j===active));
  controls(c,i,b,tiles.length);
  c.restore();
}
