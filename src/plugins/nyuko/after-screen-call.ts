import type {RenderInput} from '../../types';
import {applyArtwork} from './artwork';
import {controls,overlay,portrait} from './meet';
import {box,dot,points,type,ellipse,mincho,fade,TAU,black,paper,lacquer,peach,ice,lime,
  seed,frac,crop,stroke,ring,score,type Score,type C} from './after-screen-score';

export const callNames=['六人の暗室','声の短冊','隣席のネガ','瞳の回線','活字の向こう',
  '皆既の面影','円卓の反射','心音のリレー','二人の花吹雪','窓辺の合唱'] as const;
const {sin,cos,PI,floor}=Math;
type Feed=(c:C,j:number,id:number,s:Score)=>void;
// Cameras are framed in a common square. Each window keeps its own crop.
function face(c:C,id:number,x=0,y=0,z=1,flip=1){
  c.save();c.translate(x,y);c.scale(z*flip,z);
  c.drawImage(portrait(id),-230,-160,460,320);c.restore();
}

const darkroom:Feed=(c,j,id,{t,tap,grow,turn,ghost})=>{
  box(c,-600,-180,1200,360,'#230d0e');
  const x=230*cos(j+t*4);
  face(c,id,0,12,1.2+grow*.7+tap*.16);
  c.globalCompositeOperation='multiply';
  const light=fade(c.createLinearGradient(x-300,0,x+300,0),'#4d0612',ghost>.61?ice:lacquer,'#fff6d5','#5e1121');
  c.fillStyle=light;c.fillRect(-600,-180,1200,360);
  c.globalCompositeOperation='difference';
  box(c,x-9-turn*94,-150,18+turn*188,300,paper);
};

const relay:Feed=(c,j,id,{t,grow,turn,tap,ghost})=>{
  const center=(id===1||id===4)?-94:0;
  for(let k=-9;k<=9;k++){
    const x=k*9;
    c.save();crop(c,x,-150,9,300);
    const y=cos(j+t*4+k*.67)*(9+28*grow+52*tap);
    const shift=44*cos(k*.8+t*5)*turn;
    face(c,(id+(k%3===0&&ghost>.4?1:0))%6,center+shift,y,1.25+grow*.39);
    c.restore();
  }
  c.globalCompositeOperation='multiply';box(c,-300,-151,600,302,ice);
};

const transfer:Feed=(c,j,id,{t,grow,turn,ghost,tap})=>{
  const theta=4*t+j*.77;
  const x=(123+grow*82)*cos(theta);
  c.globalCompositeOperation='screen';
  for(const d of [-1,1]){
    c.save();c.globalAlpha=.62+d*.29*sin(theta);
    face(c,d===1?id:(id+1)%6,d*x,11,1.18+turn*1.2+tap*.13,d);c.restore();
  }
  c.globalCompositeOperation='difference';
  box(c,-280,-165,560,330,j%2?(ghost>.5?paper:lacquer):'#004473');
};

const iris:Feed=(c,j,id,{t,grow,tap,turn,ghost})=>{
  const h=(41+91*grow)*(.68+.27*sin(8*t+j)+tap*.25);
  c.beginPath();c.moveTo(-217,0);
  c.quadraticCurveTo(0,-2*h,217,0);c.quadraticCurveTo(0,2*h,-217,0);
  c.fillStyle=paper;c.fill();
  c.save();c.clip();
  const x=(92+turn*39)*sin(t*5+j);
  c.translate(x,0);c.scale(.44,1);
  dot(c,0,0,139,'#432132');
  c.beginPath();c.arc(0,0,132,0,TAU);c.clip();
  face(c,id,0,4,1.08+turn*.58);
  c.globalCompositeOperation='multiply';box(c,-222,-150,444,300,j%2?peach:ice);
  c.restore();
  for(let k=-4;k<=4;k++){
    const v=k/5,y=h*(1-v*v);
    points(c,[v*217,-y,v*236,-y-23-19*ghost],paper,2.5);
  }
};

const stencil:Feed=(c,j,id,{b,t,grow,turn,tap,ghost})=>{
  face(c,id,0,11,1.62+tap*.23);
  c.globalCompositeOperation='difference';
  const word=['春眠不覚暁。','処処聞啼鳥。','夜来風雨声。','花落知多少。'][floor(b/16)]!;
  const z=202+86*grow+62*turn;
  type(c,word[j]!, -z/2+38*grow*sin(j+t*4),-z/2+16*cos(t*3+j),z,z,ghost>.5?ice:peach,mincho);
};

const eclipse:Feed=(c,j,id,{t,tap,grow,turn,ghost})=>{
  const x=120*cos(j+t*4),r=107+26*grow+31*tap;
  const corona=fade(c.createRadialGradient(0,0,8,0,0,r+66),black,'#923429',black);
  c.fillStyle=corona;c.fillRect(-260,-150,520,300);
  c.save();c.beginPath();c.arc(0,0,r,0,TAU);c.clip();
  face(c,id,0,4,1.45+.9*turn);
  dot(c,x,0,r-8,black);c.restore();
  for(let k=0;k<5;k++)ring(c,0,0,r+k*(3+3*ghost),k?'#eb94715d':paper,1.3);
};

const kaleido:Feed=(c,j,id,{t,grow,turn,tap,ghost})=>{
  const count=8;
  c.rotate(t*(j%2?1:-1));
  for(let k=0;k<count;k++){
    c.save();c.rotate(TAU*k/count);
    c.beginPath();c.moveTo(0,0);c.arc(0,0,500,-PI/count,PI/count+.005);c.closePath();c.clip();
    c.scale(1,k%2?-1:1);c.rotate(.18*sin(t*6)+turn*PI/2);
    face(c,id,81+94*grow,21*cos(t*3+j),1.38+tap*.17);
    c.restore();
  }
  dot(c,0,0,15+49*ghost,lacquer);dot(c,0,0,8,black);
};

const pulse:Feed=(c,j,id,{t,grow,turn,ghost,tap,low})=>{
  c.globalAlpha=.57;
  face(c,id,0,26,1.8+turn*.63);
  c.globalAlpha=1;
  const phase=frac(t*5/TAU);
  for(let k=-4;k<=4;k++){
    c.beginPath();
    for(let q=0;q<=80;q++){
      const x=q*5.5-220,p=((q/80+j)/6-phase);
      const d=p-Math.round(p);
      const level=Math.exp(-d*d*(220-166*grow));
      const y=cos(138*d+k*.32)*level*(43+55*tap+23*low);
      c.lineTo(x,y+k*(4+18*ghost));
    }
    stroke(c,k?'#68ebbb98':paper,k===0?4:2);
  }
};

const flurry:Feed=(c,j,id,{t,tap,grow,turn,ghost})=>{
  const direction=j%2?-1:1;
  face(c,id,-55*direction,12,1.15+.46*grow+tap*.17,direction);
  c.globalCompositeOperation='multiply';box(c,-320,-180,640,360,j%2?ice:peach);
  c.globalCompositeOperation='source-over';
  for(let n=0;n<65;n++){
    const phase=frac(seed(n)+t/PI);
    const x=(phase*720-360)-j*322;
    const y=(seed(139+n)-.5)*280+28*cos(t*9+n);
    const z=(2+5*seed(n+6))*(1+grow+ghost);
    ellipse(c,x+161,y,z,z*(.4+.18*turn),n%3?paper:lacquer,t*8+n);
  }
};

const windows:Feed=(c,j,id,{t,tap,grow,turn,ghost})=>{
  const col=[ice,peach,'#ff7c3c',paper,'#8383ef',lime][j%6]!;
  c.save();crop(c,-166,-152,332,374,166);
  box(c,-180,-160,360,320,col);
  c.save();c.scale(2.7,1);
  face(c,id,(id===1||id===4)?-67:0,22,1.17+tap*.11+.61*turn);
  c.restore();
  c.globalCompositeOperation='multiply';
  box(c,-180,-160,360,320,col);
  const width=7+15*grow+9*ghost;
  for(let k=-4;k<=4;k++){
    box(c,-185,42*k+35*cos(5*t+j+k*.23),370,width,'#593959');
  }
  c.restore();
};

const treatments=[darkroom,relay,transfer,iris,stencil,eclipse,kaleido,pulse,flurry,windows];
const layouts=[[3,2],[5,1],[2,2],[2,3],[3,2],[4,2],[3,2],[3,2],[2,1],[6,1]] as const;
export function callScreen(c:C,i:number,b:number,a:RenderInput){
  const s=score(b,a);
  const [cols,rows]=layouts[i]!;
  const count=cols*rows;
  const active=floor(b/2)%count;
  const tiles=Array.from({length:count},(_,j)=>{
    const col=j%cols,row=floor(j/cols);
    const slide=(u:number)=>u===0||u===cols?0:sin(s.t*4+u)*s.grow*99/cols;
    const x=18+col*1576/cols+slide(col),right=18+(col+1)*1576/cols+slide(col+1);
    return {x,y:58+row*744/rows,w:right-x-12,h:744/rows-12,id:i===8?j?4:1:(j+1)%6};
  });
  box(c,0,0,1600,900,'#202124');c.save();
  c.beginPath();
  for(const tile of tiles)c.roundRect(tile.x,tile.y,tile.w,tile.h,16);
  c.clip();
  tiles.forEach((tile,j)=>{
    const {x,y,w,h,id}=tile;
    c.save();crop(c,x,y,w,h);box(c,x,y,w,h,black);
    c.translate(x+w/2,y+h/2);
    // Square pixels for photographic projections, responsive width for
    // graphics that intentionally run from edge to edge across the call.
    c.scale(i===1||i===5||i===8?h/300:w/434,h/300);
    treatments[i]!(c,j,id,s);
    c.restore();
  });
  applyArtwork(c,18,58,1564,732);
  c.restore();
  tiles.forEach((tile,j)=>overlay(c,tile,j,0,b%16,a,j===active));
  controls(c,0,b%16,count);
}
