import type { RenderInput } from '../../types';
import { blender } from './blender';
import { modelNames } from './after-space-model';
import { poemNames, nightProof } from './after-space-type';
import { nightGeneration } from './firefly';
import { TAU, box, ellipse, fade, grain, points, ramp, type C } from './print-tools';

const generated=['鱗の夜','真空菱餅','金環食','玉虫校正','花の音叉','脈を打つ山','御徒町海峡','段飾りの地図','墨の公転','折り鶴の星座'] as const;
export const spaceNames=[modelNames,poemNames,generated] as const;
const references=[
  ['Silk engraving','A school of copper koi circling a black well, tails drawn with silk filaments.'],
  ['Soft glass','Three layers of sweet rice cake, suspended in vacuum. Frosted laboratory glass.'],
  ['Solar print','A hole in black photographic paper. Burn the edge until only gold remains.'],
  ['Iridescence','A beetle spreading a pair of engraved wings. Midnight specimen, iridescent ink.'],
  ['Interference','Peach blossoms printed by two tuning forks on dark indigo satin.'],
  ['Phosphor','Mount Fuji recorded on a long exposure oscilloscope. Cold green afterglow.'],
  ['Wet exposure','A city after rain. Let the inverted city drift away on its own current.'],
  ['Topography','Turn a seven-tiered festival platform into the contour lines of a new island.'],
  ['Reverse print','Two pools of white ink, held in orbit by an invisible string.'],
  ['Paper folding','Fold the night sky into migrating cranes. Exposed fibres, red paper and silver.'],
] as const;
const {sin,cos,exp,PI,sqrt,pow,abs,floor}=Math;
const black='#0a0911',pearl='#fff2cc',rose='#ff4364',ice='#9adadb',gold='#efa841';
function haze(c:C,x:number,y:number,r:number,tint:string){
  c.fillStyle=fade(c.createRadialGradient(x,y,0,x,y,r),tint,tint.slice(0,7)+'00');
  c.fillRect(x-r,y-r,r*2,r*2);
}
function stroke(c:C,color:string,w:number){
  c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function render(c:C,i:number,b:number,a:RenderInput){
  const t=b*TAU/64,kick=a.beatPulse,low=a.bass;
  const section=(beat:number)=>ramp(b,beat-12,beat+1)-ramp(b,beat+5,beat+16);
  const p=section(16),q=section(32),r=section(48);
  box(c,0,0,960,540,black);
  c.save();c.translate(480,270);
  switch(i){
    case 0:{
      haze(c,0,0,462,'#144843');
      for(let j=0;j<3;j++){
        const turn=TAU*j/3+t*2;
        c.save();c.rotate(turn);c.translate(0,-168+47*p+39*q*sin(turn));
        c.rotate(.28+q*.74*cos(t*2+j));
        const hue=[rose,pearl,gold][j]!;
        for(let k=0;k<23;k++){
          const d=k-11;
          c.beginPath();
          c.moveTo(-69,d*.63);
          c.bezierCurveTo(-142,44*(sin(t*12+j)+.5)+d,-167,15+d*3,-242+cos(k)*13,83+d*(3+2*r)+53*sin(t*8+j));
          stroke(c,hue+'ce',1.25);
        }
        for(let n=0;n<28;n++){
          const u=n/28,sz=9+33*pow(sin(PI*u),.78)+low*6;
          const x=-90+182*u,y=22*sin(t*8+j+u*3.86)*(1-u);
          ellipse(c,x,y,21,sz,hue);
          ellipse(c,x-5,y,15,sz-2,black);
          ellipse(c,x-1,y,13,sz*.82,hue);
        }
        ellipse(c,91,0,22,18,hue);ellipse(c,101,-5,6,6,black);
        ellipse(c,102,-6,2,2,pearl);c.restore();
      }
      break;
    }
    case 1:{
      // Three frosted, beveled prisms. Vertical glints follow a turning edge.
      haze(c,-17,34,467,'#36304e');
      for(let j=0;j<3;j++){
        const col=['#60e9a4','#fff9d9','#ff668f'][j]!;
        const y=(1-j)*(66+38*p)+sin(t*4+2*j)*14;
        const x=133*q*sin(t*3+j*TAU/3);
        const h=45+4*low;
        const corners=Array.from({length:4},(_,k)=>{
          const angle=t*2+j*(.12+.34*r)+PI*k/2;
          return [x+259*sin(angle),y+87*cos(angle)] as const;
        });
        c.save();c.lineJoin='round';
        for(let k=0;k<4;k++){
          const [x1,y1]=corners[k]!,[x2,y2]=corners[(k+1)%4]!;
          if(x1>x2)continue;
          const pane=[x1,y1,x2,y2,x2,y2+h,x1,y1+h];
          points(c,pane,col+'8e');
          c.fillStyle=fade(c.createLinearGradient(x1,0,x2,0),'#fff9','#26314799',col+'bc','#ffffffaa');
          c.fill();stroke(c,col,1.3);
        }
        c.beginPath();for(const [u,v] of corners)c.lineTo(u,v);
        c.closePath();
        c.fillStyle=fade(c.createLinearGradient(x-239,y-20,x+200,y+18),col+'ec','#fff7',col+'ae',col+'b5','#fff8');
        c.fill();stroke(c,'#fffc',2);
        for(const [u,v] of corners)haze(c,u,v,34+8*kick,col+'b4');
        c.restore();
      }
      break;
    }
    case 2:{
      const dx=153*sin(t*2),rad=138+33*q+8*low;
      haze(c,dx,0,400,'#9d3312');
      c.translate(dx,0);
      for(let k=0;k<420;k++){
        const u=k*TAU/420+t;
        const d=rad+28+26*cos(u*7+3*t)+11*sin(k*427)+p*62*(1+cos(u*5+2*t));
        const e=.37*r*sin(u*3+3*t);
        c.beginPath();c.moveTo(rad*cos(u),rad*sin(u));
        c.quadraticCurveTo(d*.89*cos(u+e*.36),d*.89*sin(u+e*.36),d*cos(u+e),d*sin(u+e));
        stroke(c,k%7?gold+'a4':pearl,k%19?.85:2.4);
      }
      ellipse(c,0,0,rad+3,rad+3,pearl);
      ellipse(c,22*sin(t*2)+27*p,0,rad,rad,'#10060a');
      break;
    }
    case 3:{
      // The wing cases uncover a pair of colour fans. Each feeler takes its
      // swatch from the outer edge, and changes the proof on the next pass.
      haze(c,0,0,396,'#251940');
      const spread=.42+.52*p+.58*q+.34*r+.075*sin(12*t)+.048*kick;
      const ink=(v:number)=>'hsl('+(176+168*v+65*sin(t*3)+16*low)+' 89% '+(50+12*cos(v*TAU))+'%)';
      const scale=1.055-.135*ramp(spread,.62,.99);
      c.translate(0,21+12*spread);c.scale(scale,scale);c.rotate(.12*sin(2*t));
      for(const s of [-1,1]){
        c.save();c.scale(s,1);
        for(let k=0;k<3;k++){
          const x=207+31*k+13*sin(t*9+k),y=132-166*k;
          c.beginPath();c.moveTo(16,35-47*k);c.lineTo(143,72-94*k);c.lineTo(x,y);
          stroke(c,'#bea993',3.5);
          box(c,x-9,y-9,18,18,ink(k/2));
        }
        c.translate(12,-67);
        const count=27;
        for(let j=0;j<count;j++){
          const v=j/count,alpha=.08+v*spread*1.91,step=spread*1.91/count;
          const d=237+105*pow(sin(PI*v),.78)+6*low;
          c.save();c.rotate(-alpha);
          const layer=ink(v);
          points(c,[0,18,1,d,sin(step)*d,d*cos(step),2,18],layer);
          points(c,[0,22,.8,d-39,sin(step)*d*.85,d-39,2,22],j%2?'#0a07286b':'#0a0728cc');
          points(c,[1,33,1,d],black,1.4);
          if(j%3===0)ellipse(c,step*d*.44,d-19,2.7,2.7,pearl);
          c.restore();
        }
        c.rotate(-1.94*spread);
        c.beginPath();c.moveTo(2,-3);c.bezierCurveTo(133,-61,137,185,18,244);
        c.quadraticCurveTo(-4,224,2,-3);c.fillStyle=fade(c.createLinearGradient(0,0,108,8),black,ink(.96),ink(.68),'#1e1a44');c.fill();
        stroke(c,gold,2);
        for(let j=0;j<19;j++){
          const v=j/19;c.beginPath();c.moveTo(3,0);
          c.bezierCurveTo(v*119,-45,v*154,180,18,242);
          stroke(c,j%4?'#170e3da9':'#fffacf9a',1.4);
        }
        c.restore();
      }
      ellipse(c,0,-86,46,47,black);
      for(let k=0;k<17;k++){
        const v=k/17,w=57*sqrt(1-v*v);
        ellipse(c,0,-52+k*11,w,22,fade(c.createLinearGradient(-w,0,w,0),black,gold,pearl,'#61303e',black));
      }
      for(const s of [-1,1]){
        const x=s*(103+57*r),y=-192+sin(t*5)*13;
        c.beginPath();c.moveTo(s*14,-105);c.quadraticCurveTo(s*49,-198,x,y);stroke(c,gold,3);
        ellipse(c,x,y,10+3*kick,10+3*kick,ink(s>0?.84:.17));
        ellipse(c,s*21,-102,10+kick*2,9,ice);
      }
      break;
    }
    case 4:{
      haze(c,48,0,516,'#291860');
      c.globalCompositeOperation='lighter';
      for(const sign of [-1,1]){
        for(let j=0;j<75;j++){
          const v=j/75;
          c.beginPath();
          for(let k=0;k<=120;k++){
            const u=k*TAU/120;
            const rad=36+v*151+(48+67*p)*cos(u*5+t*3*sign+v*2)+low*14;
            const x=(93+104*q)*sign+rad*cos(u+sign*r);
            c.lineTo(x,rad*sin(u+sign*r));
          }
          stroke(c,sign>0?'#fe426ba1':'#388cf68d',j%9?1:2.8);
        }
      }
      break;
    }
    case 5:{
      haze(c,10,8,479,'#08372e');
      ellipse(c,115+160*sin(t),-99,57,57,'#ff6a36');
      for(let k=0;k<65;k++){
        const y=-55+k*4.28;
        c.beginPath();
        for(let j=0;j<=174;j++){
          const x=5.4*(j-87),z=x+52*sin(.057*k+3*t);
          const ridge=Math.min(141,199*exp(-abs(z)*.0098));
          const pulse=42*p*cos(.09*x+t*11+k*.12)+22*r*sin(k*.41+.038*x+t*5);
          const h=ridge*(1.06+q*.2+.09*low)+pulse*exp(-abs(z)*.0045);
          c.lineTo(x,y-h+sin(j*1.5+k+t*2)*(2+3*low));
        }
        stroke(c,k%6?'#65d9a4':'#f9ffcc',k%6?2.2:4.6);
        c.lineTo(477,283);c.lineTo(-477,283);
        c.fillStyle='#071411';c.fill();
      }
      break;
    }
    case 6:{
      const wet='#080c1c';
      box(c,-480,-270,960,540,wet);
      haze(c,134,-18,484,'#ec4d37');
      ellipse(c,126-173*q,-117,84,84,pearl);
      for(let j=0;j<63;j++){
        const x=(j*37+b*999/64)%999-499;
        const h=46+64*(1+sin(j*677.7))+32*p*cos(t*6+j*3);
        box(c,x,31-h,34,h,wet);
        const color=j%7===0?rose:j%2?gold:ice;
        for(let k=0;k<h/17-1;k++)if(sin(j*45+k*5)>-.27)
          box(c,x+4,39-h+k*17,18,3,color);
        for(let k=0;k<13;k++){
          const y=36+k*18;
          const d=(4+8*q+k*.97)*sin(17*t+j*.16+k*2.21);
          box(c,x+d-81*r*k/12,y+1.5*cos(j+k),11+17*k/12,2+3*low,color+(k%3?'91':'44'));
        }
      }
      break;
    }
    case 7:{
      haze(c,-72,20,490,'#3d100f');
      for(let j=0;j<63;j++){
        const layer=floor(j/9),z=j%9;
        const w=135+28*layer+2*z;
        const y=-133+45*layer+2*z+9*cos(layer+t*4);
        const col=layer%2?gold:rose;
        c.beginPath();
        for(let k=0;k<=112;k++){
          const u=TAU*k/112;
          const irregular=1+.13*p*sin(7*u+t*8+z*.05)+.11*q*cos(u*5+t+layer*.9);
          const x=w*irregular*Math.sign(cos(u))*sqrt(abs(cos(u)));
          c.lineTo(x+86*r*cos(layer+t*4),y+(34+31*p)*sin(u)+7*q*cos(x*.042+t*5));
        }
        stroke(c,z===0?pearl:col,z===0?2.4:1);
      }
      break;
    }
    case 8:{
      box(c,-480,-270,960,540,'#110e1c');
      c.rotate(-.21);
      for(let j=0;j<208;j++){
        const u=j*TAU/208;
        const x=292*sin(2*u+t*3)+93*p*sin(u*5+t*6);
        const y=178*cos(3*u+t*2+q*PI/2);
        const d=9+42*pow(.5+.5*cos(u*3+t*2),4)+12*low;
        ellipse(c,x,y,d,d*.71,j%61===0?rose:'#ece3cf',u);
        if(j%3===0)ellipse(c,x+93*sin(j*34.16+t),y+67*r*cos(j+.3),2+4*sin(j)**2,3,pearl);
      }
      ellipse(c,211*cos(t*5),186*sin(t*6),21+5*kick,21+5*kick,'#e4351c');
      break;
    }
    case 9:{
      haze(c,-160,61,576,'#65213a');
      for(let j=0;j<20;j++){
        const u=(j*83+b*18.75)%1200-600;
        const y=173*sin(11*j+t*3)+66*p*sin(t*8+j);
        c.save();c.translate(u,y);c.rotate(.28*sin(t*4+j)+q*.8);
        const scale=j===19?2.7:.31+.69*abs(cos(7*j));
        c.scale(scale,scale);
        const wing=66*sin(t*12+j*7)*(1-.66*r)-24*low;
        points(c,[-61,9,-23,-wing,15,3],ice);
        points(c,[-65,28,-15,-14,53,-18,12,19],pearl);
        points(c,[14,7,47,-49,53,-18],rose);
        points(c,[47,-49,69,-27,52,-29],gold);
        points(c,[-41,-1,-57,-wing,13,7],j%2?rose:'#de7140');
        points(c,[-41,-1,-57,-wing,-11,6],'#741d39');
        c.restore();
      }
      break;
    }
  }
  c.restore();grain(c,.066);
}

export function afterSpace(c:C,bank:number,i:number,b:number,a:RenderInput){
  if(bank===6)blender(c,i+8,b,a);
  else if(bank===9)nightProof(c,i,b,a);
  else {
    const [style,prompt]=references[i]!;
    nightGeneration(c,i,b,style,prompt,sheet=>render(sheet,i,b,a));
  }
}
