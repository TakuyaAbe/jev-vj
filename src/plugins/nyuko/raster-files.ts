import type {RenderInput} from '../../types';
import {type C,TAU,ramp,ink,paper,vermilion,gothic,mincho,box,dot,label,cursor,type,line,ellipse,points,grain,fade} from './print-tools';
import {doll} from './portrait';

export const rasterFiles=[
  ['五枚の影','五枚の紙の高さを変える。影の版が重なる一拍にだけ桃の花が現れる'],
  ['始発の青','夜明けの旅のポスター。窓の連続をフィルムの送り穴に見立てて現像する'],
  ['ひとしずく','果汁のポスターを拡大。結露のレンズが文字をひっくり返す'],
  ['赤字市','チラシの赤字修正が安売りの札になる。重ねるほど読めなくなる'],
  ['網点の瞳','女雛の目を網点まで拡大。二色の分版がすれ違って瞬く'],
] as const;

const {sin,cos,PI,abs}=Math;
function plates(c:C,b:number,a:RenderInput){
  const lock=ramp(b,5,9)*(1-ramp(b,12,15.8)),u=1-lock;
  box(c,0,0,1248,744,'#f0eadc');
  const x=662,y=374;
  c.save();c.globalCompositeOperation='multiply';
  for(let j=0;j<5;j++){
    const theta=j*TAU/5+u*.24*sin(b*.62+j),rise=u*(126+56*sin(b*1.3+j)+a.bass*46);
    const dx=sin(theta)*rise,dy=-cos(theta)*rise;
    const w=105+u*19*cos(j+b*.5),h=138+7*a.beatPulse;
    for(let k=2;k>=0;k--){
      c.save();c.translate(x+dx*(1+k*.36)-rise*k*.36,y+dy*(1+k*.36)+rise*k*.22);
      c.rotate(theta);
      const paint=k===2?'#00c9cf86':k===1?'#fe4596bc':fade(c.createLinearGradient(0,-h*2,0,0),'#ff3616','#ff6541','#ffbd29');
      ellipse(c,0,-h,w,h,paint);
      if(!k){
        c.clip();
        for(let m=-19;m<=19;m++)points(c,[0,0,13*m,-h*2],m%3?'#ffe08b99':'#371613',1.15);
        ellipse(c,0,-h,1.5,h,'#fef9cf');
      }
      c.restore();
    }
  }
  c.restore();
  dot(c,x,y,18+32*lock,ink);
  type(c,'影',42,36,113,120,ink,mincho);
  type(c,'の',42,172,96,87,ink,mincho);
  type(c,'版',42,276,107,108,ink,mincho);
  type(c,'05',1060,599,146,105,ink);
  label(c,'LIGHT   /   PROOF',45,674,16,ink,700);
  label(c,'03.03    12:00 — 18:00',45,701,15,ink);
  label(c,'五枚の紙と、半日の光。',1200,52,16,ink,550,'right');
  grain(c,.12);
  if(b<6){
    const d=(6-b)*14;
    c.strokeStyle='#2677f6';c.lineWidth=1.5;c.strokeRect(551,102-d,218,274);
    box(c,764,97-d,10,10,'#2677f6');cursor(c,775,100-d,true);
  }
}

function firstTrain(c:C,b:number,a:RenderInput){
  const n=ramp(b,3,11), edge=1050-950*n;
  c.fillStyle=fade(c.createLinearGradient(0,0,0,715),'#111548','#3260b2','#97dddf','#f5b294');
  c.fillRect(0,0,1248,744);
  dot(c,934,483-n*296,124,'#fff8bb');
  for(let k=0;k<6;k++){
    const p=[0,750];
    for(let x=0;x<1270;x+=12){
      const x1=x+21*b*(k+1);
      p.push(x,352+43*k+68*sin(x1*.006+k)+25*sin(x1*.012)+11*sin(x1*.034)+6*sin(x1*.094));
    }
    p.push(1270,750);
    points(c,p,['#dba4aa','#9b83a2','#656a96','#34467a','#233163','#19163d'][k]!);
  }
  for(let j=0;j<3;j++)type(c,'朝の駅'[j]!,72,45+j*142,121,122,'#fffbe3',mincho,550);
  label(c,'東　雲　鉄　道',1181,61,20,paper,500,'right');
  const x0=1380-3500*ramp(b,1,14);
  for(let j=0;j<6;j++){
    const x=x0+j*338;
    box(c,x,527,332,95,'#fff6d8',12);box(c,x,582,332,12,'#ed4642');
    for(let k=0;k<7;k++)box(c,x+12+k*45,543,36,29,(k+j)%4?'#17214f':'#ffae53',5);
    for(let k=0;k<4;k++)dot(c,x+32+87*k,623,9,ink);
  }
  box(c,0,625,1248,119,'#0e1430');
  for(let j=0;j<8;j++){
    const x=((j*225+2240-160*b)%1800+1800)%1800-100;
    box(c,x,210,10,440,'#0e1430');
    box(c,x-46,237,97,6,'#0e1430');
    for(let k=0;k<3;k++)line(c,'M'+x+' '+(239+k*15)+' q112 46 225 0','#0e1430',2);
  }
  c.save();c.beginPath();c.rect(edge,0,1248,620);c.clip();
  c.globalCompositeOperation='difference';box(c,0,0,1248,744,'#ffcc84');c.restore();
  box(c,edge,0,2+a.bass*8,625,'#fffef6');
  for(let j=0;j<26;j++)box(c,(j*52+b*52)%1352-36,695,31,23,'#d6e5f5',3);
  label(c,'FIRST LIGHT     /     LOCAL  303',51,661,17,paper,650);
  label(c,'06：0'+Math.floor(n*8)+'　発',1187,661,19,paper,550,'right');
  grain(c,.23);
}

let glass:HTMLCanvasElement|undefined;
function dew(c:C,b:number,a:RenderInput){
  if(!glass){
    glass=document.createElement('canvas');glass.width=1248;glass.height=744;
    const g=glass.getContext('2d')!;
    g.fillStyle=fade(g.createLinearGradient(0,640,1060,80),'#2d7b67','#96c883','#dbf487');
    g.fillRect(0,0,1248,744);
    g.save();g.translate(750,342);g.rotate(-.34);
    ellipse(g,-52,60,326,303,'#275f3d77');
    dot(g,0,0,325,'#ffac16');dot(g,0,0,307,'#ffefbe');
    for(let k=0;k<11;k++){
      g.rotate(TAU/11);
      g.fillStyle=fade(g.createLinearGradient(0,0,0,-296),'#ffe276','#ff8011','#ffab13');
      g.beginPath();g.moveTo(0,-24);g.lineTo(-74,-264);
      g.quadraticCurveTo(-86,-304,0,-300);g.quadraticCurveTo(86,-304,74,-264);
      g.closePath();g.fill();
      for(let j=0;j<135;j++){
        const r=39+249*((j*83+k*31)%137)/137;
        ellipse(g,r*.23*sin(j*j+k),-r,1.5+(j%4),4+j%9,['#ffffb74a','#ff5e143b','#fffdd171'][j%3]!,sin(j)*.27);
      }
    }
    g.restore();
    type(g,'SUI',76,76,855,419,'#ffffef',mincho,450);
    type(g,'水　菓　子',84,562,301,63,'#fffcdf',mincho,500);
    label(g,'MARCH     /     季節の柑橘果汁  100%',87,689,21,'white',550);
    grain(g,.14);
  }
  c.drawImage(glass,0,0);
  for(let j=0;j<74;j++){
    const size=j===0?95+66*a.bass:5+27*((j*67)%73)/73;
    const x=j===0?624+389*sin(b*PI/8):47+(j*827)%1156;
    const y=j===0?320+143*cos(b*PI/4):((j*631+b*(j%6)*14)%844)-48;
    c.save();c.translate(x,y);
    ellipse(c,-size*.16,size*.18,size,size*1.014,'#183e4044');
    c.beginPath();c.arc(0,0,size,0,TAU);c.clip();
    c.scale(-1,-1);
    c.drawImage(glass,x-size*.55,y-size*.55,size*1.1,size*1.1,-size,-size,2*size,2*size);
    const g=c.createRadialGradient(0,0,size*.51,0,0,size);
    g.addColorStop(0,'#fafceb11');g.addColorStop(.89,'#2c321f68');g.addColorStop(1,'#fbffffd8');
    ellipse(c,0,0,size,size,g);ellipse(c,-size*.33,size*.61,size*.36,size*.094,'#fffefaeb',.48);
    c.restore();
  }
}

function errata(c:C,b:number,a:RenderInput){
  const blue='#1300cf',acid='#e1ff00',red='#fa2315';
  box(c,0,0,1248,744,'#fce7f4');
  type(c,'春 物',29,30,1187,298,blue,mincho,500);
  type(c,'OFF!!',18,418,1197,300,red);
  label(c,'3/3 限り。　誤植も在庫も、そのまま。',640,380,28,blue,700,'center');
  const n=Math.floor(32*ramp(b,.4,11))*(1-ramp(b,14,15.9));
  for(let j=0;j<n;j++){
    const x=(j*359+198)%1135+40,y=(j*213+426)%632+42;
    c.save();c.translate(x,y);c.rotate(sin(j*7)*.57);
    const f=1+.54*(1-ramp(n-j,0,1))+.12*a.beatPulse;c.scale(f,f);
    const col=[acid,'white',red,'#FFA4FF'][j%4]!;
    if(j%3===0){
      const p:number[]=[];
      for(let k=0;k<32;k++){const r=k%2?1:.72;p.push(184*cos(k*PI/16)*r,103*sin(k*PI/16)*r)}
      points(c,p,col);
    }else box(c,-127,-66,254,132,col);
    const s=['要確認','¥0','修正前','100%','赤字','再校','ママ','↓ココ','仮'][j%9]!;
    type(c,s,-98,-44,196,84,j%4===2?'white':blue,j%2?gothic:mincho);
    c.restore();
  }
  c.save();c.lineCap='round';c.strokeStyle=red;c.lineWidth=12;c.beginPath();
  for(let j=0;j<=220*ramp(b,0,4);j++){
    const t=j/24;
    c.lineTo(613+(517-13*t)*cos(t)+13*sin(t*6),371+273*sin(t)+17*cos(t*5)+t*4);
  }
  c.stroke();c.restore();
  if(b>11&&b<14.5) {
    box(c,382,270,481,185,'#2c2b30',9);label(c,'すべての変更を取り消しますか？',620,324,21,paper,600,'center');
    box(c,425,370,390,51,'#dddce0',25);label(c,'やっぱり元に戻す',620,396,21,ink,500,'center');
    cursor(c,954-308*ramp(b,11,13),541-141*ramp(b,11,13),b>=13);
  }
  grain(c,.12);
}

let screen:HTMLCanvasElement|undefined;
function halftone(c:C,b:number,a:RenderInput){
  if(!screen){
    screen=document.createElement('canvas');screen.width=500;screen.height=300;
    const g=screen.getContext('2d')!;
    box(g,0,0,500,300,paper);
    doll(g,256,-116,.773,.8,.5);
  }
  const zoom=1+2.9*ramp(b,1,8)*(1-ramp(b,13,16));
  const dx=250+36*sin(.7*b),dy=145-97*ramp(b,1,8)*(1-ramp(b,13,16));
  box(c,0,0,1248,744,'#ffb6df');
  const n=zoom>2?10:6;
  const layer=screen.getContext('2d')!;
  // Cache this photograph's luminance separately from the output dots.
  const data=portraitData??=layer.getImageData(0,0,500,300).data;
  const slip=(2+17*a.bass+28*ramp(b,5,9))*(1-ramp(b,10,12));
  c.save();c.globalCompositeOperation='multiply';
  for(let k=0;k<2;k++){
    const path=new Path2D();
    for(let y=0;y<744;y+=n)for(let x=0;x<1248;x+=n){
      const u=Math.floor(dx+(x-624)/2.5/zoom),v=Math.floor(dy+(y-372)/2.5/zoom);
      if(u<0||u>=500||v<0||v>=300)continue;
      const darkness=1-(data[(v*500+u)*4+k*2]??255)/255;
      if(darkness<.055)continue;
      const off=k?sin(b*2+y*.015)*slip:0;
      const r=n*(.19+.44*darkness);
      path.moveTo(x+off+r,y);path.arc(x+off,y,r,0,TAU);
    }
    c.fillStyle=k?'#ff332d':'#0221cb';c.fill(path);
  }
  c.restore();
  box(c,31,668,326,47,'#121015');label(c,'C＋M     網点　'+Math.round(100*zoom)+'%     60 lpi',54,693,17,paper,600);
  for(let j=0;j<5;j++)box(c,1085+27*j,680,27,30,['#ffeb00','#ff217a','#00ace2','#000','#fff'][j]!);
}
let portraitData:Uint8ClampedArray|undefined;

export const paintFiles=[plates,firstTrain,dew,errata,halftone];
