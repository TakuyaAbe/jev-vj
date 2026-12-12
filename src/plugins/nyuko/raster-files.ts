import type {RenderInput} from '../../types';
import {type C,TAU,ramp,ink,paper,mincho,box,dot,label,cursor,type,line,ellipse,points,grain,fade} from './print-tools';
import {doll} from './portrait';

export const rasterFiles=[
  ['五枚の影','五枚の紙の高さを変える。影の版が重なる一拍にだけ桃の花が現れる'],
  ['始発の青','夜明けの旅のポスター。窓の連続をフィルムの送り穴に見立てて現像する'],
  ['ひとしずく','果汁のポスターを拡大。結露のレンズが文字をひっくり返す'],
  ['唇の衛星','ルージュが小さな月を吹く。ほどけた網点を連れて、ひと巡り'],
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

// The dots are sampled once in portrait space. A travelling wave lifts them off
// the plate, starting at the corners of the mouth.
const stipple:number[]=[];
function satellite(c:C,b:number,a:RenderInput){
  const noir='#110f13',rouge='#fa1530',white='#fff8e7';
  const t=b*TAU/16, blow=ramp(b,.9,4.5)*(1-ramp(b,5.6,8))+ramp(b,12.6,14)*(1-ramp(b,14.2,15.8));
  const flight=ramp(b,4,14),theta=TAU*flight;
  const moon=ramp(b,3,5)*(1-ramp(b,13,14.7));
  const large=ramp(b,.35,3.8)*(1-ramp(b,4,6));
  const zoom=1+.92*large+.32*ramp(b,9,11)*(1-ramp(b,12,15));
  box(c,0,0,1248,744,white);
  c.save();c.translate(625,360+40*cos(t));c.scale(zoom,zoom);c.rotate(-.102+.09*sin(t*2));
  if(!stipple.length){
    for(let j=-44;j<44;j++)for(let i=-63;i<63;i++){
      const x=i*12+(j%2)*6,y=j*12;
      const u=abs(x);
      const shade=(dx:number,dy:number,w:number,h:number)=>Math.exp(-(dx*dx/w/w+dy*dy/h/h));
      const d=.05+.91*shade(u-122,y+253+(u-122)*.24,61,23)
        +.51*shade(u-104,y+253,129,45)+.25*shade(x-47,y+177,58,94)
        +.67*shade(x-25,y-185+.0012*x*x,199,43)+.49*shade(u-386,y+7,68,57)
        +.93*shade(u-629+y*.27,y,121,546)+.61*shade(x+356,y-421,387,143)
        +.34*shade(x-402,y+243,229,210);
      const radius=Math.min(8.8,7.8*d+.77*sin(j*103+i*71));
      if(radius>.62)stipple.push(x,y,radius,Math.hypot(x,y));
    }
  }
  const dots=new Path2D();
  for(let i=0;i<stipple.length;i+=4){
    const x=stipple[i]!,y=stipple[i+1]!,r=stipple[i+2]!,d=stipple[i+3]!;
    const wave=Math.max(0,1-abs((b-4.5)*143-d)/357);
    const swirl=wave*wave*(.46+.17*a.bass)+.02*a.beatPulse;
    const u=x*cos(swirl)-y*sin(swirl)+sin(i*47)*wave*84;
    const v=x*sin(swirl)+y*cos(swirl)+cos(i*817)*wave*154;
    dots.moveTo(u+r,v);dots.arc(u,v,r,0,TAU);
  }
  c.fillStyle=noir;c.fill(dots);
  dot(c,-323,-133,13,noir);
  c.save();c.scale(1-.38*blow,1+.29*blow+.05*a.beatPulse);
  // The upper contour keeps two separate peaks as the lips purse.
  const slit=14+blow*55;
  const up='M-405 -3 C-266 -31 -147 -177 -45 -136 Q0 -111 45 -136 C167 -185 259 -41 405 -3';
  const down='M-405 -3 C-228 20 -285 160 -11 164 C255 169 236 48 405 -3';
  const rim=' C211 11 137 '+(-slit-35)+' 0 '+(-slit+9)+' C-125 '+(-slit-30)+' -216 17 -405 -3Z';
  const lip=' C195 9 136 '+(slit+12)+' 0 '+(slit+9)+' C-197 '+slit+' -209 13 -405 -3Z';
  c.fillStyle=noir;c.fill(new Path2D(up+' C236 48 255 169 -11 164 C-285 160 -228 20 -405 -3Z'));
  if(blow>.05){
    c.save();c.scale(1,blow);
    c.fillStyle=white;c.fill(new Path2D('M-183 -56 Q0 -149 179 -61 Q142 -33 95 -29 L91 -47 L83 -29 Q41 -17 2 -22 L-2 -53 L-6 -22 Q-51 -16 -94 -31 L-97 -45 L-101 -31Z'));c.restore();
  }
  c.fillStyle='#cd0027';c.fill(new Path2D(up+rim));
  c.fillStyle=rouge;c.fill(new Path2D(down+lip));
  c.save();c.clip(new Path2D(up+rim));
  const flecks=new Path2D();
  for(let j=-13;j<2;j++)for(let i=-37;i<38;i++){
    const x=11*i+5*(j%2),y=11*j,r=1+2.8*(.5+.5*sin(.025*x+.017*y+2*t));
    flecks.moveTo(x+r,y);flecks.arc(x,y,r,0,TAU);
  }
  c.fillStyle='#ff4234';c.fill(flecks);c.restore();
  c.save();c.clip(new Path2D(down+lip));
  for(let j=-25;j<=25;j++){
    const x=j*13,y=110+28*sin(j*41);
    line(c,'M'+x+' 35q'+(-x*.08)+' 25 '+(-x*.13)+' '+(y-26),'#97001d6b',1.5+sin(j*63));
  }
  for(let j=0;j<15;j++){
    const x=-172+j*10+35*sin(t*2);
    ellipse(c,x,111-.00082*x*x,2+j%4,5+6*abs(sin(j*13)),white,-.34);
  }
  c.restore();c.restore();
  if(moon>0){
    const x=437*sin(theta),y=204*sin(theta*2);
    const r=moon*(42+18*a.bass+54*(1-cos(theta))*.5);
    for(let j=1;j<41;j++){
      const h=Math.max(0,theta-.013*j*(1-ramp(b,13,14)));
      dot(c,437*sin(h),204*sin(h*2),moon*(41-j)*.28,rouge);
    }
    dot(c,x,y,r,white);dot(c,x,y,r*.91,'#ff3514');
    ellipse(c,x-.38*r,y-.46*r,.19*r,.061*r,white,-.61);
  }
  c.restore();grain(c,.16);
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

export const paintFiles=[plates,firstTrain,dew,satellite,halftone];
