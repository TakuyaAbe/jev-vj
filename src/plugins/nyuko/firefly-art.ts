import type {RenderInput} from '../../types';
import {box,dot,ellipse,fade,fill,gothic,grain,grotesk,label,line,mincho,points,ramp,TAU,type,type C} from './print-tools';
import {pizza,sakura,hishi} from './mochi';

const {sin,cos,PI,floor,abs}=Math;
const white='#fff7df', black='#171321';
const hash=(n:number)=>{const k=sin(n*9.1325)*81719.28;return k-floor(k)};
type Art=(c:C,j:number,b:number,a:RenderInput)=>void;
function sparkle(c:C,x:number,y:number,size:number,col:string){
  c.save();c.translate(x,y);c.scale(size,size);
  fill(c,'M-1 0Q0 0 0 -1Q0 0 1 0Q0 0 0 1Q0 0 -1 0',col);
  c.restore();
}

const glass:Art=(c,j,b,a)=>{
  const t=b*.54, bloom=ramp(b,9.25,13);
  const colors=[['#772436','#ff4299','#ffc375'],['#2e2264','#7b5ef8','#66fffa'],['#143a45','#67d396','#e3ff52'],['#283c5f','#ed5daf','#5bb8ff']][j]!;
  c.fillStyle=fade(c.createRadialGradient(480,264,5,480,264,492),colors[0]!,'#060513','#01000d');
  c.fillRect(0,0,960,540);
  c.save();c.translate(480,270);
  for(let k=0;k<125;k++){
    const v=hash(k+617)*TAU,r=hash(k)*561;
    dot(c,r*cos(v),r*sin(v),hash(k+1)*2,colors[2]!+'7f');
  }
  c.globalCompositeOperation='screen';
  for(let layer=0;layer<3;layer++){
    const count=5+j+layer;
    const size=(1.01-.215*layer)*(.76+.21*bloom+.09*a.bass);
    c.save();c.rotate((layer===1?-1:1)*(.1*t+.7*bloom)+layer*.51);
    for(let k=0;k<count;k++){
      c.rotate(TAU/count);
      c.save();c.scale(size*(.71+.2*sin(t+k)+.11*a.mid),size*(1+.1*cos(t-k)));
      const body=new Path2D('M0 0C-54 -31 -148 -162 -97 -248Q-62 -307 0 -273Q45 -310 88 -270C150 -207 69 -31 0 0Z');
      const outer=fade(c.createLinearGradient(-103,-238,104,-200),white,colors[1]!+'ac',colors[0]!+'40','#00000009',colors[2]!+'66','#ffffffd0');
      c.fillStyle=outer;c.fill(body);c.strokeStyle=outer;c.lineWidth=3;c.stroke(body);
      c.clip(body);
      for(let n=0;n<10;n++){
        const u=.09*n,r=138+37*sin(t+k);
        line(c,'M0 0Q'+(-146+u*98)+' '+(-r)+' '+(-102+u*93)+' -301',n%3===0?colors[2]!+'80':'#fff8ff56',n===0?6:1.1);
      }
      line(c,'M45 -255Q87 -298 103 -204Q121 -138 28 -58','#efffffbd',5);
      line(c,'M-99 -243Q-67 -301 0 -267Q44 -306 98 -256','#ffffffa4',7);
      ellipse(c,47,-215,14,36,'#fff6ff6b',.35);
      c.restore();
    }
    c.restore();
  }
  for(let n=0;n<42;n++){
    const d=(54+18*sin(n*2.4+t)+8*a.beatPulse)*(.7+.4*bloom);
    c.rotate(TAU/42);points(c,[0,0,0,-d],colors[1]!,1);dot(c,0,-d,3.5,white);
  }
  for(let n=0;n<26;n++){
    const r=65+hash(n)*231;
    sparkle(c,r*cos(n*2.3),r*sin(n*2.3),3+23*(.5+.5*cos(n+t*7))**5,white);
  }
  c.restore();
};

const saucer:Art=(c,j,b,a)=>{
  const [sky,cloud,sun,mid,near]=[
    ['#81b6cc','#fbe9c6','#c03a28','#3d6681','#1c2941'],
    ['#f8864c','#fce9b9','#fff0bb','#8e4240','#302d52'],
    ['#efcda2','#fff8dc','#da4129','#417c85','#172e47'],
    ['#274c75','#b2fdff','#fdc750','#4187ac','#0d1938'],
  ][j]!;
  const t=PI*b/8,pull=ramp(b,10.1,14);
  const side=j%2===0?1:-1, x=480+side*(133+16*sin(t*3)),y=126+20*sin(t*5);
  c.fillStyle=fade(c.createLinearGradient(0,0,0,420),sky!,cloud!);
  c.fillRect(0,0,960,540);
  dot(c,480-side*245,162,91,sun!);
  for(let k=0;k<33;k++){
    const xx=(hash(k)*1220+t*9)%1220-130,yy=31+hash(k+314)*254;
    box(c,xx,yy,122+hash(k)*96,2+(k%4)*1.4,cloud!);
  }
  c.save();c.translate(480,0);c.scale(side,1);c.translate(-480,0);
  fill(c,'M-40 397Q183 342 317 155L348 149L366 154L388 146L417 150Q573 344 981 406V539H-44Z',mid!);
  fill(c,'M234 245L317 155L348 149L366 154L388 146L417 150L500 227L405 182L432 215L389 190L371 245L360 194L275 285L327 187Z',white);
  for(let k=0;k<68;k++){
    const u=hash(k)*121-63;
    points(c,[368+u,176+abs(u)*.47,361+u*3.5,262+hash(k+444)*77],k%2?'#15153362':'#fff4db6d',1.5);
  }
  for(let k=0;k<4;k++){
    c.beginPath();c.moveTo(-10,550);
    for(let n=0;n<=970;n+=8)c.lineTo(n,348+k*45+25*sin(n*.008+3*k)+9*sin(n*.042+k)+3*hash(n*k));
    c.lineTo(970,551);c.fillStyle=k%2?near!:mid!;c.fill();
  }
  c.restore();
  const s=1.03+.19*pull+.045*a.beatPulse;
  if(pull>0){
    c.fillStyle=fade(c.createLinearGradient(0,y,0,469),'#fffddacc','#ffe76c8f','#fff9dc00');
    c.beginPath();c.moveTo(x-41,y+4);c.lineTo(x+41,y+4);c.lineTo(x+209,466);c.lineTo(x-201,466);c.fill();
  }
  for(let k=0;k<23;k++){
    const xx=k*47-32,yy=412+41*hash(k);
    const u=Math.max(0,1-abs(x-xx)/202);
    const lift=ramp(b,10+k%3*.21,12.8+hash(k))*(u>.35?1:0);
    c.save();c.translate(xx+(x-xx)*lift*.82,yy-lift*(155+98*hash(k)));
    c.rotate(lift*(hash(k)*3-1.5));c.scale(1-.47*lift,1-.47*lift);
    box(c,-23,-6,46,53,cloud!);box(c,-23,16,46,29,near!);
    for(let n=0;n<5;n++)box(c,-18+8*n,1,5,18,near!);
    fill(c,'M-43 0Q-22 -4 -7 -29H9Q25 -2 43 0L32 6H-32Z',near!);
    line(c,'M-28 -6Q-8 -16 -6 -28M6 -28Q11 -17 28 -6',white,1.6);
    c.restore();
  }
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(-side*.13+.05*cos(t*6));
  ellipse(c,0,0,67,57,near!);ellipse(c,0,1,62,52,cloud!);
  ellipse(c,-7,-12,47,37,mid!);ellipse(c,-31,-27,8,16,white,.67);
  ellipse(c,0,3,161,36,near!);ellipse(c,0,-3,156,30,sun!);
  ellipse(c,0,-13,122,18,near!);ellipse(c,0,-15,83,10,cloud!);
  for(let k=0;k<14;k++)dot(c,-133+20*k,16-(k-6.5)**2*.28,4,k===floor(4*b)%14?white:near!);
  c.restore();
  box(c,13,13,934,3,white);box(c,13,524,934,3,white);
  box(c,13,13,3,514,white);box(c,944,13,3,514,white);
  const u=side>0?48:841;
  box(c,u,45,67,213,white);box(c,u+3,48,61,207,near!);box(c,u+5,50,57,203,white);
  for(let k=0;k<4;k++)label(c,'富嶽異景'[k]!,u+34,79+48*k,35,near!,650,'center');
  box(c,u+10,269,46,51,'#cc3226');label(c,'皿',u+33,295,33,white,750,'center');
  grain(c,.16);
};

function scribble(c:C,p:number[],n:number,w=7,color=black){
  c.beginPath();c.moveTo(p[0]!,p[1]!);
  for(let k=2;k<p.length;k+=2){
    const x=p[k-2]!,y=p[k-1]!,dx=p[k]!-x,dy=p[k+1]!-y;
    const steps=Math.max(1,Math.round(Math.hypot(dx,dy)/13));
    for(let s=1;s<=steps;s++){
      const wiggle=(hash(n*191+30*k+s)-.5)*5;
      c.lineTo(x+dx*s/steps+wiggle,y+dy*s/steps+wiggle);
    }
  }
  c.lineJoin='round';c.lineCap='round';c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
const cat:Art=(c,j,b,a)=>{
  const f=floor(4*b),t=f*.25;
  const colors=['#ffaece','#b0edeb','#ff6748','#eeff3a'];
  const bg=colors[j]!;
  box(c,0,0,960,540,bg);
  c.save();c.translate(480,304);c.rotate(.07*sin(t*3));
  const count=2+2*j+2*floor(ramp(b,10,14)*6);
  for(let k=0;k<count;k++){
    c.save();c.rotate(k/count*TAU+.2*sin(t*.8));
    const len=261+39*sin(3*t+k)+27*a.beatPulse;
    const path=[108,0,182,35*cos(t*3+k),len-27,17,len,4,len+11,-19];
    scribble(c,path,f,33);scribble(c,path,f,20,white);
    c.translate(len,-6);c.rotate(t+k*5.4);
    box(c,-9,-97,19,177,black);box(c,-5,-91,11,167,'#fb263b');
    points(c,[-9,-97,0,-130,10,-97],black);
    dot(c,0,0,24,black);dot(c,0,0,17,white);
    for(let d=0;d<2;d++)scribble(c,[-10,d*9-6,1,d*9-7],f,3);
    c.restore();
  }
  c.scale(.94+.09*a.bass,.94+.09*a.beatPulse);
  scribble(c,[-168,-81,-159,-193,-144,-211,-82,-139,0,-146,78,-138,162,-212,174,-200,166,-67,192,-28,181,61,111,118,0,142,-119,117,-191,59,-200,-22,-168,-81],f,12);
  c.fillStyle=white;c.fill();
  for(const side of [-1,1]){
    const x=side*81;
    ellipse(c,x,-39,33,38,black);ellipse(c,x,-39,29,34,'white');
    dot(c,x+19*cos(t*3),-39+17*sin(t*3),11,black);
    for(let k=0;k<3;k++)scribble(c,[side*126,6+19*k,side*219,-24+45*k],f,5);
    scribble(c,[0,3,side*15,19,side*33,22,side*55,10],f,6);
  }
  points(c,[-17,-12,13,-9,0,10],black);
  scribble(c,[-26,42,-17,81,3,89,24,74,27,40,-26,42],f,6);
  c.fillStyle='#ff4832';c.fill();
  c.restore();
  label(c,['締切前','人手不足','猫の手','猫手不足'][j]!,29,37,37,black,900);
  label(c,'× '+count,926,46,55,black,900,'right');
  grain(c,.084);
};

const letters:HTMLCanvasElement[]=[];
function cast(j:number){
  if(letters[j])return letters[j]!;
  const canvas=document.createElement('canvas');
  canvas.width=760;canvas.height=528;
  const c=canvas.getContext('2d')!;
  const color=['#e88774','#aee3ff','#ffeda4','#ff3ce4'][j]!;
  const chrome=fade(c.createLinearGradient(0,32,0,485),'#060823','#74a4db','#e3fafb','#fff7c1',color,'#15051c','#054575','#a8fdff','#faf3fb','#341357');
  chrome.addColorStop(.482,'#ff9436');chrome.addColorStop(.487,'#171951');chrome.addColorStop(.496,'#fff3e7');
  for(let k=18;k>=0;k--){
    const col=k>7?(k%5===1?'#27247c':k%4?'#18173b':'#64aebc'):['#fffaff','#fffefe','#d5effc','#69a2c9','#121447','#02052b','#63a4f5','#1b0d36'][k]!;
    const d=k<=7?k:5;
    type(c,'春',63-k-d,35+k-d,636+2*d,432+2*d,col,j===2?mincho:gothic,900);
  }
  // Draw the front face separately to keep the metal gradient in world space.
  const mask=document.createElement('canvas');mask.width=760;mask.height=528;
  const g=mask.getContext('2d')!;
  type(g,'春',65,37,632,428,white,j===2?mincho:gothic,900);
  g.globalCompositeOperation='source-in';g.fillStyle=chrome;g.fillRect(0,0,760,528);
  c.drawImage(mask,0,0);
  letters[j]=canvas;
  return canvas;
}
const metal:Art=(c,j,b,a)=>{
  const colors=['#bc3522','#15175a','#bf8a3b','#812792'];
  const t=b*.8;
  c.fillStyle=fade(c.createLinearGradient(0,0,0,540),'#05021f',colors[j]!,white,'#101022','#030116');
  c.fillRect(0,0,960,540);
  dot(c,480,261,203+26*a.bass,'#fffacac9');
  for(let k=0;k<25;k++){
    const y=337+203*(k/24)**2;
    points(c,[0,y,960,y],'#cabae88a',1);
    points(c,[480+22*(k-12),337,480+133*(k-12),540],'#d5ccfd78',1);
  }
  const gleam=cast(j);
  const wave=8+52*ramp(b,10,14)+12*a.beatPulse;
  c.save();c.translate(480,271);c.rotate((j-1.5)*.055+.06*sin(t));c.transform(1,0,.08*sin(t*2),1,0,0);
  for(let x=0;x<760;x+=4){
    const v=sin(x*.018+t*2.6),drop=wave*(.54*v+(1+cos(x*.042-t*1.89))**3*.114);
    c.drawImage(gleam,x,0,4,528,x-380,-264+drop,4.5,528+drop*.4);
  }
  for(let k=0;k<20;k++){
    const x=hash(k+43)*602-301,y=hash(k+873)*391-196;
    sparkle(c,x,y,3+37*(.5+.5*cos(t*4+3*k))**4,white);
  }
  c.restore();
  label(c,'S P R I N G',34,35,17,white,850);
  label(c,'0 3     /     0 3',930,499,17,white,850,'right');
};

const undersea:Art=(c,j,b,a)=>{
  const aqua=['#58ffd6','#4de2ff','#ba72ff','#fc7498'][j]!;
  const t=b*.19;
  const cx=475+55*sin(t*4+j),cy=269+54*cos(t*3-j);
  c.fillStyle=fade(c.createRadialGradient(cx,cy,0,cx,cy,561),aqua,'#055587','#07173d','#02051e');
  c.fillRect(0,0,960,540);
  c.save();c.translate(cx,cy);c.rotate(.15*sin(t*3+j));
  c.globalCompositeOperation='screen';
  for(let k=0;k<50;k++){
    c.rotate(TAU/50);
    points(c,[0,-70,0,-675],k%5?aqua+'55':aqua+'b9',k%5?1:4);
    if(k%5===2)box(c,-10,-730,22,608,'#001e37');
  }
  for(let k=0;k<24;k++){
    const d=(k/24+t*1.5)%1,r=23+d**3*594;
    c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=1+4*d**2;c.strokeStyle=aqua+'7b';c.stroke();
    for(let n=0;n<6;n++){
      c.beginPath();c.arc(0,0,r,n*PI/3+.09,n*PI/3+.27);c.strokeStyle=white;c.lineWidth=1+d**6*8;c.stroke();
    }
  }
  c.restore();
  for(let k=0;k<142;k++)dot(c,hash(k)*960,540*((hash(k+103)-.45*t+19)%1),.4+hash(k+8)*2,white+'ab');
  for(let k=0;k<7;k++){
    const angle=t+TAU*k/7+.69*(j-1),dist=135+201*hash(k+4+j);
    const hero=k===6;
    const d=hero?1-ramp(b,9.25,12.6):1;
    const x=cx+d*dist*cos(angle),y=cy+d*dist*.65*sin(angle);
    const sz=(hero?.85+j*.3+.75*(1-d):.25+hash(k+j+5)*.5)*(1+.065*a.bass);
    c.save();c.translate(x,y);c.scale(sz,sz);c.rotate(.43*sin(t*5+k));
    c.globalCompositeOperation='screen';
    for(let n=-5;n<=5;n++){
      c.beginPath();
      for(let i=0;i<30;i++){
        const u=i/29;
        c.lineTo(11*n+u*(11+6*a.mid)*sin(u*9+n+b*2)+24*u*sin(u*3+b+k),u*(145+65*sin(n*1.2)));
      }
      c.strokeStyle=n%2?aqua+'c0':'#faecffbd';c.lineWidth=n%2?1.5:2.4;c.stroke();
    }
    c.scale(1,.88+.12*sin(b*4+k)+.12*a.beatPulse);
    const body='M-85 1C-85 -110 85 -110 85 1Q73 23 58 4Q44 21 30 4Q15 22 0 4Q-15 22 -30 4Q-45 21 -58 4Q-73 23 -85 1Z';
    fill(c,body,fade(c.createRadialGradient(0,-6,2,0,-6,81),'#ffffff9c',aqua+'5a',aqua+'8a','#fff7ffdf'));
    line(c,body,aqua,2.7);
    for(let n=0;n<6;n++)ellipse(c,-55+n*22,-33-14*sin(n*PI/5),8,14,white+'a6',-.9+n*.34);
    c.restore();
  }
};

const planet:Art=(c,j,b,a)=>{
  const t=PI*b/8,kick=.96+.06*a.beatPulse+.06*a.bass;
  const space=['#590f6e','#0e4a8f','#d62b55','#064d3c'][j]!;
  c.fillStyle=fade(c.createRadialGradient(620,272,3,620,272,586),space,space,'#130f42','#090825');c.fillRect(0,0,960,540);
  for(let k=0;k<151;k++){
    const x=(hash(k)*960+b*9)%960,y=hash(k+197)*540;
    if(k%6)dot(c,x,y,1+hash(k)*1.2,white+'a7');
    else sparkle(c,x,y,6+5*sin(k+b*3),white);
  }
  const x=j===1?295:643,y=259+22*cos(t*4);
  const rings=(front:boolean)=>{
    c.save();c.translate(x,y);c.rotate([.38,-.63,-.27,.71][j]!);
    for(let n=0;n<7;n++){
      c.beginPath();c.ellipse(0,0,281+n*9,43+n*8,0,front?0:PI,front?PI:TAU);
      c.strokeStyle=['#ffe833','#ff9282','#fb72bc','#fff4a5'][n%4]!;c.lineWidth=n%3===0?5:1;c.stroke();
    }
    for(let n=0;n<8;n++){
      const u=t*3+n*TAU/8;
      if((sin(u)>0)!==front)continue;
      c.save();c.translate(cos(u)*315,sin(u)*83);c.rotate(u);
      (n%2===0?sakura:hishi)(c,0,0,front?72:43);
      c.restore();
    }
    c.restore();
  };
  rings(false);
  c.save();c.translate(x,y);c.rotate(.54*t+(j-2)*.73);pizza(c,0,0,418*kick,.98*ramp(b,9.5,13));c.restore();
  rings(true);
  c.save();c.translate(j===1?552:35,j===0?32:74);c.rotate(j===0?.07:-.09);
  for(let n=0;n<3;n++){
    const word=['OKACHI','DOMINO','CLUB'][n]!;
    const w=n===2?251:340;
    type(c,word,8,9+115*n,w,101,j===1?'#039ade':'#fa245f',grotesk,900);
    type(c,word,0,115*n,w,101,j===3?'#f5ff52':white,grotesk,900);
  }
  c.restore();
  label(c,'MOCHI PIZZA    ★    03 / 03',j===1?579:51,476,21,'#ffe974',850);
  grain(c,.077);
};

const paperTiers:Art=(c,j,b,a)=>{
  const swatch=[
    ['#f3d887','#ea3628','#8e1132','#272842','#ffb1a2'],
    ['#ffa4b2','#dd2034','#7c1134','#251738','#ffcc53'],
    ['#f4a951','#134898','#091951','#1c0d25','#ff6575'],
    ['#a3d8bf','#088670','#155255','#1b263a','#ff8151'],
  ][j]!;
  const [bg,base,shadow,ink,gold]=swatch;
  const split=ramp(b,9.3,13),t=b*PI/4;
  box(c,0,0,960,540,bg!);
  dot(c,480,129,123+12*a.bass,gold!);
  for(let k=0;k<13;k++){
    const x=hash(3+k)*1002-70+53*sin(t+k),y=23+hash(k+38)*194;
    box(c,x,y,104,4,white);box(c,x+27,y+7,122,2,white);
  }
  c.save();c.translate(480,270);c.scale(1-.17*split,1-.14*split);
  for(let n=0;n<6;n++){
    const x=n*89-267;
    const h=n%2?-17:0;
    points(c,[x,-202-h,x+89,-185+h,x+89,-59,x,-63],n%2?'#fdc65c':'#f8e08c');
    points(c,[x,-202-h,x+89,-185+h],ink!,2);
    for(let k=0;k<21;k++)dot(c,x+82*hash(n*21+k),-169+85*hash(402+k*18+n),1+hash(k),white);
  }
  const groups=[2,3,5,2,3];
  for(let r=0;r<5;r++){
    const width=452+r*128,y=-92+74*r;
    const d=(r-2)*24*split;
    const slide=(r%2?1:-1)*112*split*sin(2*t-.39*r);
    c.save();c.translate(slide,y+d);c.rotate(.055*split*cos(4*t+r));
    const edge=(offset:number,color:string)=>{
      c.beginPath();c.moveTo(-width/2,65+offset);
      for(let k=0;k<=102;k++)c.lineTo(-width/2+k/102*width,offset+hash(k+r*99)*5);
      c.lineTo(width/2,75+offset);c.fillStyle=color;c.fill();
    };
    edge(0,base!);edge(19,shadow!);edge(30,ink!);edge(48,gold!);edge(53,shadow!);
    for(let k=0;k<25;k++)dot(c,(k/24-.5)*(width-12),40,2.6,gold!);
    const count=groups[r]!;
    for(let k=0;k<count;k++){
      const x=(k-(count-1)/2)*Math.min(164,width/(count+.75));
      c.save();c.translate(x,4-8*a.beatPulse);c.scale(r?1:1.31,r?1:1.31);
      ellipse(c,0,0,59,6,ink!+'a0');
      const dress=(k+r)%2?ink!:base!;
      points(c,[-57,-4,0,-51,57,-4],ink!);
      points(c,[-51,-7,0,-50,51,-7],gold!);
      points(c,[-43,-9,0,-53,43,-9],dress);
      for(let v=-1;v<=1;v+=2)points(c,[0,-40,v*21,-9,v*31,-9],white);
      dot(c,0,-52,22,ink!);dot(c,0,-49,16,white);
      for(let v=-1;v<=1;v+=2){dot(c,v*7,-49,1.8,ink!);dot(c,v*12,-45,2.1,base!);}
      if(k%2)for(let m=0;m<3;m++)dot(c,-13+13*m,-70+(m-1)**2*5,4.5,gold!);
      else box(c,-6,-88,12,23,ink!,5);
      c.restore();
    }
    c.restore();
  }
  c.restore();grain(c,.17);
};

const moon:Art=(c,j,b,a)=>{
  const hues=[['#0b1544','#984476','#ffd06c'],['#331634','#d4495d','#fff1ac'],['#07304f','#108f8a','#ff9051'],['#34164c','#804dc8','#ffd29e']][j]!;
  const [night,sky,lamp]=hues, rise=ramp(b,9.25,14.05);
  const mx=[351,659,215,739][j]!,my=142;
  c.fillStyle=fade(c.createLinearGradient(0,0,0,430),night!,sky!,lamp!);
  c.fillRect(0,0,960,540);
  for(let k=0;k<139;k++){
    const x=hash(k)*960,y=hash(222+k)*330;
    if(k%9)dot(c,x,y,.5+hash(k+432),white);
    else sparkle(c,x,y,5+4*cos(3*b+k),white);
  }
  dot(c,mx,my,115+7*a.bass,white);
  for(let k=0;k<4;k++){
    c.beginPath();c.moveTo(0,510);
    for(let n=0;n<=970;n+=7)c.lineTo(n,264+38*k+36*sin(n*.009+k)+19*sin(n*.025+k*3)+hash(n+k)*5);
    c.lineTo(970,522);c.fillStyle=k%2?night!:sky!;c.fill();
  }
  box(c,0,388,960,152,night!);
  for(let k=0;k<472;k++){
    const y=hash(k+177)*152;
    const x=k%3?hash(k+1222)*960:mx+(hash(k)*2-1)*(y*.62+61);
    box(c,x+10*sin(b*2.2+k),388+y,7+26*hash(k+326),1+2.4*hash(k),k%3?sky!+'7d':lamp!+'e7',2);
  }
  for(let k=0;k<22;k++){
    const hero=k===21;
    const x=hero?697-235*rise+21*sin(b):hash(k+5*j+21)*972+19*sin(b+k);
    const y=hero?304-167*rise:341-(hash(k+807)*258+154*rise)%400;
    const size=hero?1.26+.37*rise:.14+hash(k+939)*.45;
    c.save();c.translate(x,y);c.scale(size,size);c.rotate(.12*sin(2*b+k));
    const halo=fade(c.createRadialGradient(0,0,3,0,0,131),lamp!+'fa',lamp!+'53',lamp!+'00');
    c.fillStyle=halo;c.fillRect(-131,-131,262,262);
    const silk=fade(c.createRadialGradient(0,0,1,0,0,67),'#fff8c9',lamp!,'#ee5636');
    ellipse(c,0,0,51,67,silk);
    for(let n=0;n<4;n++){
      c.beginPath();c.ellipse(0,0,3+n*14,67,0,0,TAU);c.strokeStyle=night!+'b0';c.lineWidth=1.65;c.stroke();
    }
    for(const side of [-1,1])box(c,-27,side*60-5,54,10,night!,4);
    dot(c,0,-71,6,night!);
    points(c,[0,66,0,85,14*sin(b+k),116],lamp!,3);
    dot(c,0,83,5,'#fb5b45');
    c.restore();
  }
  grain(c,.13);
};

export const art:Art[]=[glass,saucer,cat,metal,undersea,planet,paperTiers,moon];
