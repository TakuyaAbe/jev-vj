import type {RenderInput} from '../../types';
import {type C,TAU,box,cursor,dot,ellipse,grain,ramp} from './print-tools';

const {sin,cos,pow,PI}=Math;
const dark='#060812',ivory='#ffedcf',vermilion='#ff3928';

// Silk fins are ruled surfaces. Their tips trail the body by up to half a
// beat, with a second, looser wake in the outer filaments.
function fish(c:C,phase:number,bass:number){
  const tail=(t:number)=>sin(phase-t*4.7)*t*t*(103+46*bass);
  const breadth=(t:number)=>118*Math.sqrt(Math.max(0,sin(PI*t)))*(1.32-t)+13;
  for(const side of [-1,1]){
    for(let j=0;j<105;j++){
      const u=j/104;
      const y=tail(1), flow=tail(1.37+u*.39);
      c.beginPath();c.moveTo(362,tail(.88));
      c.bezierCurveTo(546,y+side*(12+78*u),603,flow+side*(83+279*u),
        937-156*u+94*cos(PI*u),flow*.61+side*(13+194*u)+sin(phase*2+u*3.6)*49);
      c.strokeStyle=j%6?'#ffdbc896':vermilion;c.lineWidth=j%6?.84:2;c.stroke();
    }
    for(let j=0;j<40;j++){
      const u=j/40,x=148+144*u;
      c.beginPath();c.moveTo(x,tail(x/440)+side*50);
      c.quadraticCurveTo(184+u*160,side*176+tail(.61),411,side*(71+92*(1-u))+tail(.86));
      c.strokeStyle=j%4?'#ff442aac':'#ffd3bd';c.lineWidth=1.5;c.stroke();
    }
  }
  // Offset rows of scales follow the curvature of the flank.
  const body=new Path2D();
  for(const side of [1,-1]){
    for(let i=0;i<=80;i++){
      const t=side>0?i/80:1-i/80;
      body.lineTo(440*t,tail(t)+side*breadth(t));
    }
  }
  body.closePath();c.fillStyle=dark;c.fill(body);
  c.save();c.clip(body);
  for(let j=-13;j<=13;j++){
    const y=j/12;
    for(let n=0;n<=48;n++){
      const t=(n+(j%2)*.5)/48;
      const x=440*t;
      const k=sin(38*t+j*.15+phase)+.5*cos(28*t-j*.32);
      const y0=tail(t)+breadth(t)*y;
      const scar=(t<.26+y*y*.07||pow(t-.55,2)+.027*pow(y+.31,2)<.014);
      const r=(scar?5.8:2.95+1.4*k)*(.96-.52*t);
      ellipse(c,x,y0,r*.99,r*1.42,scar?vermilion:j%3?'#ffefdc':'#f6b9a2',-.48*y);
    }
  }
  c.restore();c.strokeStyle=ivory;c.lineWidth=1.6;c.stroke(body);
  const eyeY=tail(.17)-38;
  dot(c,69,eyeY,24,ivory);dot(c,65,eyeY,19,dark);dot(c,58,eyeY-6,5,ivory);
  c.beginPath();c.moveTo(1,4);c.quadraticCurveTo(32,15,53,2);c.strokeStyle=dark;c.lineWidth=6;c.stroke();
}
export function nocturne(c:C,b:number,a:RenderInput){
  const t=b*TAU/16,catchIt=ramp(b,5,8)*(1-ramp(b,10,14));
  const s=1+catchIt*1.32+.04*a.bass;
  box(c,0,0,1200,650,dark);
  c.save();c.translate(373+93*cos(t),320+38*sin(t*3));
  c.rotate(.41*sin(t*2));c.scale(s,s);
  for(let k=0;k<60;k++){
    const r=131+((k*14+b*21)%840);
    c.beginPath();c.arc(-83,0,r,.4*sin(t)+.019*k,5.8+.012*k);
    c.strokeStyle=k%5?'#35528864':'#ce797b80';c.lineWidth=k%5?.7:1.4;c.stroke();
  }
  dot(c,-83,0,116,vermilion);
  dot(c,-74,2,112,dark);
  const pull=144*(1-catchIt);
  c.save();c.translate(pull,0);
  fish(c,t*5,a.bass);
  c.restore();c.restore();
  grain(c,.12);
  // The lure is the actual size of a pointer at all zoom levels.
  if(b<8.2||b>11){
    c.save();c.translate(373+93*cos(t)-45+catchIt*45,319+38*sin(t*3)-10);
    c.rotate(-.7+sin(t*5)*.37);c.scale(.8,.8);cursor(c,0,0,b>7.89&&b<8.19);c.restore();
  }
}
