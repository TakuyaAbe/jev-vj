// HINA MATSURI — paths drawn in the coordinates of the supplied event flyer.
// The lids, pupil, flame and fringe move on different planes. Nothing in this
// plate depends on the resolution of the source, or on the audio being live.
import type { RenderInput } from '../types';

type C = CanvasRenderingContext2D;
type Artist = { name: string; role: string };
export const posterNames = ['Kindle', 'Billboard', 'Nocturne', 'Fire Wheel', 'Iris TV'] as const;
const { sin, cos, PI, exp } = Math;
const tau = 2 * PI;
const indigo='#373c93', deep='#201f7e', pink='#ed599e', red='#ff503d', straw='#ffe57c';
const light={hair:indigo,ink:deep,skin:'#fff6f5',paper:'#ddb6d5',white:'#fff',gold:'#948700'};
const night={hair:'#0b0933',ink:'#3938b0',skin:'#211d65',paper:'#09051e',white:'#100f48',gold:'#ed4462'};
function path(c:C,d:string,color:string,width=0) {
  const p=new Path2D(d);
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke(p)}
  else {c.fillStyle=color;c.fill(p)}
}
function oval(c:C,x:number,y:number,w:number,h:number,color:string,turn=0){
  c.beginPath();c.ellipse(x,y,w,h,turn,0,tau);c.fillStyle=color;c.fill();
}
function type(c:C,s:string,x:number,y:number,w:number,h:number,col:string,weight=900) {
  if(!s)return;
  c.save();
  c.font=weight+' 100px "Helvetica Neue", "Arial Black", "Hiragino Sans", sans-serif';
  const m=c.measureText(s);
  c.translate(x,y);
  c.scale(w/Math.max(1,m.width),h/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||77));
  c.fillStyle=col;c.fillText(s,0,m.actualBoundingBoxAscent);
  if(weight===900&&/^[A-Z]+$/.test(s)){
    c.lineWidth=2.7;c.strokeStyle=col;c.strokeText(s,0,m.actualBoundingBoxAscent);
  }
  c.restore();
}

// Fixed speckles move with the flame. Regenerating noise at video rate makes
// the soft colour join chatter on a projector, especially in quiet passages.
let pigment:HTMLCanvasElement | undefined;
function paint(){
  if(pigment)return pigment;
  const s=document.createElement('canvas');
  s.width=960;s.height=1032;
  const g=s.getContext('2d')!;
  const grad=g.createLinearGradient(0,460,0,813);
  grad.addColorStop(0,straw);grad.addColorStop(.57,'#ff983e');grad.addColorStop(1,red);
  g.fillStyle=grad;g.fillRect(0,0,s.width,s.height);
  let seed=43;
  const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<22500;i++){
    const y=350+520*rng();
    g.fillStyle=i%2?'#ffe58987':'#c621413e';
    g.fillRect(rng()*s.width,y,1+2*rng(),1+rng());
  }
  return pigment=s;
}

// Origin at pupil, with a tapering, wind-blown tail and two counter-curls.
function fire(c:C,t:number,wind:number,heat:number) {
  const x=-129+22*sin(t)+wind, y=-144-31*heat-12*cos(2*t);
  const u=-62+11*cos(t*2)+wind*.58;
  const f=new Path2D(`M 29 0 C 19 -36 1 -51 -29 -47
    C -45 -48 -33 -91 ${u-18} -92
    C ${u-42} -92 ${x+27} ${y+68} ${x} ${y}
    Q ${x-4} -77 ${u-43} -65 C ${u+4} -56 -87 -2 -98 -40
    C -105 -10 -86 4 -63 4 C -41 4 -51 34 -80 11
    C -70 43 14 52 29 0Z`);
  f.moveTo(-11,-36);f.quadraticCurveTo(-6+wind*.14,-66,-33+wind*.27,-77);
  f.bezierCurveTo(-4+wind*.24,-77,-8,-47,12,-29);
  c.save();c.clip(f);c.globalAlpha*=.94;
  c.drawImage(paint(),-220,-208,280,266);c.restore();
}
function eye(c:C,t:number,look:number,open:number,h:number,wind:number,colors:typeof light){
  c.save();
  const dark=colors===night;
  const skin=colors.skin;
  c.translate(0,11*(1-open));c.scale(1,open);
  path(c,'M-62 37 C-90 -38 -36 -69 11 -49 Q49 -32 51 23 Q41 58 -6 65 Q-44 64 -62 37',colors.white);
  c.save();c.translate(look,1.7*sin(.5*t));
  fire(c,t,wind,h);
  oval(c,-7,5,30+h*5,40+h*4,'#e81542b0',.38);
  oval(c,0,0,10+h*2,16,dark?'#13062c':deep,.24);
  oval(c,6,-1,4.4,6.5,'white',.14);
  c.restore();
  path(c,'M-33 59 Q-1 75 33 47 Q8 74 -33 59',dark?pink:colors.ink);
  // Keep the eyeliner solid through the blink.
  c.restore();
  const y=12-70*open;
  path(c,`M-59 ${12+30*open} C-86 ${y+16} -23 ${y-22} 11 ${y+10}
    Q50 ${y+25} 51 ${12+18*open} Q46 ${y+32} 8 ${y+17}
    C-31 ${y-13} -81 ${y+21} -59 ${20+22*open}`,dark?'#ff5b85':colors.ink);
  if(open<.28)path(c,'M-59 16Q-1 27 51 15',dark?pink:colors.ink,2);
  // Match the warm reflection in the skin at night without blurring the edge.
  if(dark){
    const glow=c.createRadialGradient(-17,-7,0,-17,-7,92);
    glow.addColorStop(0,'#ff502959');glow.addColorStop(1,'#ff235000');
    c.fillStyle=glow;c.fillRect(-110,-100,186,186);
  }
}

function portrait(c:C,b:number,a:RenderInput,dark=false) {
  const colors=dark?night:light;
  const {hair,ink,skin,gold}=colors;
  const t=tau*b/8, drift=sin(t*.5), gust=sin(t)+a.mid;
  const heat=.25+.17*sin(2*t)+a.bass*.56;
  const look=6*Math.tanh(2.9*sin(t*.5+.8)) + 2*sin(t*2);
  const open=1-.95*exp(-((b%16-10.75)**2)/.026)-.93*exp(-((b%32-14.2)**2)/.018);
  c.save();
  c.lineJoin='round';
  c.translate(0,3*drift);
  path(c,'M-800 -720H378Q492 -22 438 204Q371 449 504 804H-800Z',hair);
  path(c,'M-70 400Q80 70 230 -10 M347 346Q312 522 448 643 M299 345Q258 495 320 530 M43 282Q2 383 37 531',ink,2.3);
  path(c,'M115 273Q30 453 149 642L262 593L188 341Z',skin);
  path(c,'M118 291L192 333L161 411Z',hair);
  path(c,'M181 342Q156 463 103 561M202 352Q176 453 144 540',ink,2.5);
  path(c,'M105 315C90 281 88 170 178 102L387 96Q430 119 397 202C375 257 380 287 341 328C270 402 236 412 186 382Q149 361 105 315',skin);
  path(c,'M114 261Q79 333 81 416Q66 311 114 199Z',hair);
  path(c,'M109 309Q135 354 191 385 M310 278C307 299 331 301 299 317',hair,3.1);
  path(c,'M250 154Q282 158 286 181L266 180Q252 161 250 154M331 186Q334 173 338 173L358 166Q348 191 331 186',dark?pink:hair);
  c.save();c.translate(353,232);c.scale(.47,.68);c.rotate(.14);
  eye(c,t+.57,look,open,heat,11*gust,colors);c.restore();
  c.save();c.translate(222,226);
  eye(c,t,look,open,heat,14*gust,colors);c.restore();

  // Forelock and crown move against the face.
  c.save();c.translate(0,2*sin(t+.4));
  const fringe=`M-40 109L-40 -240H407Q443 39 436 118Q406 156 367 155Q393 112 ${364+gust*3} 55Q381 96 363 137Q327 136 274 146Q307 104 297 64Q298 100 270 134Q231 125 178 137L${166+gust*3} 149L97 81Z`;
  path(c,fringe,hair);path(c,fringe,ink,2.4);
  path(c,'M-30 152Q140 -10 183 -11 M-60 373Q35 197 76 155 M167 111L115 170 M165 148L234 58',ink,2.3);
  path(c,'M187 -28Q170 76 292 51Q420 46 414 -41Z',gold);
  path(c,'M160 87Q208 58 196 -20M175 91Q203 106 206 22M406 -21Q401 113 427 79M417 -26Q417 73 440 85',gold,11);
  c.restore();c.restore();
}
function fill(c:C,color:string){c.fillStyle=color;c.fillRect(0,0,1600,900)}
function head(c:C,b:number,a:RenderInput,x:number,y:number,size:number,night=false){
  c.save();c.translate(x,y);c.scale(size,size);c.translate(-236,-224);portrait(c,b,a,night);c.restore();
}

function title(c:C,x:number,y:number,w:number,h:number,stretch:number,color=pink){
  const gap=w*.022;
  type(c,'HINA',x,y,w*stretch,h,color);
  type(c,'MATSURI',x+w*stretch+gap,y,w*(1-stretch)-gap,h,color);
}
export function titleLogo(){
  const logo=document.createElement('canvas');
  logo.width=1800;logo.height=338;
  title(logo.getContext('2d')!,4,4,1792,330,.356,'#fff');
  return logo;
}
function info(c:C,x:number,y:number,w:number,color:string){
  type(c,'2027',x,y,w*.42,w*.13,color,500);
  type(c,'2.27',x,y+w*.18,w*.79,w*.26,color,600);
  c.save();c.translate(x+w,y+w*.18);c.rotate(PI/2);
  type(c,'SAT',0,0,w*.26,w*.138,color);c.restore();
  c.fillStyle=color;c.fillRect(x,y+w*.49,w,3);
  type(c,'17:00–22:00',x,y+w*.55,w,w*.14,color);
}
function wheel(c:C,b:number,a:RenderInput) {
  fill(c,'#100b39');
  const t=tau*b/16;
  c.translate(800,450);
  for(let j=0;j<4;j++){
    const cycle=(b/16+j)%4, scale=2**(cycle*1.67-3.28);
    c.save();
    c.rotate(t*(j%2?-1:1)+j*PI/5);
    c.scale(scale,scale);
    c.globalAlpha=Math.min(1,cycle*3,4-cycle);
    const n=8;
    for(let i=0;i<n;i++){
      c.rotate(tau/n);
      c.save();
      c.translate(0,-(147+17*sin(2*t)+13*a.sub));
      c.rotate(.62+.24*cos(t));
      oval(c,3,4,53,66,j%2?'#fce3e0':indigo,.42);
      fire(c,t+i,.3*17*cos(t),.4+a.bass);
      oval(c,0,0,34,43,'#e51847cc',.38);
      oval(c,0,0,11,19,deep,.24);
      oval(c,6,-6,4,7,'#fff');
      c.restore();
    }
    c.restore();
  }
}
function mosaic(c:C,b:number,a:RenderInput){
  const t=tau*b/16, w=Math.round(660+125*sin(t));
  const x=1600-w, h=Math.round(445+168*sin(2*t+.27)), sep=10;
  fill(c,'#0d0622');
  const cell=(x:number,y:number,w:number,h:number,col:string,draw:()=>void)=>{
    c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip();
    c.fillStyle=col;c.fillRect(0,0,w,h);draw();c.restore();
  };
  cell(0,0,x-sep,h-sep,indigo,()=>{
    c.translate((x-sep)/2,(h-sep)/2);
    const s=Math.max(x/215,h/140);
    c.scale(s,s);c.translate(-209-20*sin(t),-227);
    portrait(c,b,a);
  });
  cell(0,h,x-sep,900-h,pink,()=>{
    const r=x/4;
    for(let j=0;j<4;j++){
      c.save();c.translate((j+.5)*r,(900-h)/2);
      c.scale(r/2,(900-h)/2);c.rotate(t+j*PI/2);
      oval(c,0,0,.98,.98,deep);
      oval(c,0,.29,.65,.65,red);
      oval(c,0,.42,.34+a.sub*.16,.34+a.sub*.16,'#16082e');
      oval(c,0,.22,.11,.11,'white');c.restore();
    }
  });
  const top=Math.round(332+68*sin(t*2));
  cell(x,0,w,top-sep,straw,()=>{
    type(c,'HINA',11,11,w-22,top-sep-22,deep);
  });
  cell(x,top,w,900-top,deep,()=>{
    c.translate(w*.51,(900-top)*.56);c.rotate(t);
    for(let j=0;j<8;j++){
      c.rotate(PI/4);
      c.save();c.translate(0,-120-a.bass*19);c.rotate(-.46);
      fire(c,t*.5,14*cos(2*t),.8);c.restore();
    }
    oval(c,0,0,81,81,red);oval(c,5,0,43,66,deep,.24);oval(c,23,-9,15,24,light.skin);
  });
}
export function drawPoster(c:C,index:number,b:number,a:RenderInput){
  const t=tau*b/16;
  if(index===3)return wheel(c,b,a);
  if(index===4)return mosaic(c,b,a);
  if(index===0){
    fill(c,light.paper);
    const macro=(.5+.5*cos(t*.5))**4;
    const s=3.18+3.46*macro+.22*cos(t)+.28*a.sub;
    head(c,b,a,766-115*macro+83*sin(t),441+56*cos(t),s);
  }else if(index===1){
    fill(c,indigo);
    head(c,b,a,768+54*cos(t),467,2.1+.08*a.sub);
    title(c,37,30,1526,153,.343+.075*sin(t));
    type(c,'「音楽」×「グラフィック」×「和」',26,212,527,35,pink,700);
    type(c,'明かりをつけろ。',41,501+39*sin(t),405,52,'#ffe530');
    info(c,1188,552,368,pink);
    type(c,'@PUBLIC PUBLIC',1188,831,368,36,pink);
  }else{
    fill(c,night.paper);
    head(c,b,a,620+115*cos(t),492,2.33+.25*sin(t)+.2*a.bass,true);
    c.fillStyle='#f8b386';
    for(let j=1;j<=134;j++){
      const u=(j*.1357+b/32)%1, x=(j*433.07)%1600;
      const radius=(1.6+sin(27*j))*(1+1.7*a.high);
      c.globalAlpha=(.5+.48*cos(j*13+t*4))*sin(PI*u);
      oval(c,x+24*sin(u*tau+j),909-u*919,radius*.57,radius*1.6,'#ffb574',u-.5);
    }
    c.globalAlpha=1;
    const text='明かりをつけろ。';
    for(let i=0;i<text.length;i++)type(c,text[i]!,1415,94+i*91+sin(t-i*.4)*7,76,75,straw,600);
  }
}

// One fixed title, one moving strip. The bill is real operator input.
// Match a full portrait cycle to each pass, including odd-length lineups.
export function drawBill(c:C,b:number,a:RenderInput,artists:readonly Artist[]){
  const n=artists.length, cycle=b/(4*n);
  fill(c,indigo);
  c.save();c.beginPath();c.rect(0,0,877,900);c.clip();
  head(c,cycle*32,a,425,492,2.39+.09*a.bass);
  title(c,32,34,812,103,.35+.028*sin(tau*cycle));
  type(c,'「音楽」×「グラフィック」×「和」',24,161,610,39,pink,600);
  c.fillStyle=indigo;c.fillRect(21,668,277,214);
  info(c,40,693,238,pink);c.restore();
  c.fillStyle='#14114b';c.fillRect(877,0,723,900);
  c.beginPath();c.rect(877,0,723,900);c.clip();
  const scroll=b/4;
  for(let row=Math.floor(scroll)-3;row<=Math.ceil(scroll)+3;row++){
    const {name,role}=artists[(row%n+n)%n]!;
    const d=row-scroll, y=450+d*171, centre=exp(-3*d*d);
    if(y< -95||y>995)continue;
    const col=centre>.44?straw:light.skin;
    c.fillStyle=indigo;c.fillRect(909,y-86,660,2);
    if(role)type(c,role,913,y-68,Math.min(237,role.length*19),24,pink,700);
    const width=Math.min(650,Math.max(132,Array.from(name).length*95));
    type(c,name,914,y-(role?28:44),width,85+11*centre,col);
  }
}
