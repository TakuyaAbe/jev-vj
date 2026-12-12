import { tribute } from './tribute';
import { bars, ease, gothic, imprint, ink, mincho, paper } from '../press/composition';

const tau = 2*Math.PI;

// Pivot lengths are in the drawing's own units. Flex each joint around
// its parent so every wire ends at its weight, even on a heavy downbeat.
const mobile = tribute(5, (c, input) => {
  const { w,h,t,bass,beatPulse,intensity,mid,palette } = input;
  const scale = Math.min(w/1130,h/650);
  const wind = .6+intensity*(.5+mid);
  const colors = [ink, '#e44b45', '#204ab8', ink, '#008074'];
  c.fillStyle = '#f1e5c9';
  c.fillRect(0,0,w,h);
  c.translate(w/2,h/2);
  c.scale(scale,scale);
  c.strokeStyle = ink;
  c.lineWidth = 2;
  const rod = (x1:number,y1:number,x2:number,y2:number) => {
    c.beginPath();
    c.moveTo(x1,y1);
    c.lineTo(x2,y2);
    c.stroke();
  };
  const pin = (x:number,y:number,r:number,col:string) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x,y,r,0,tau);
    c.fill();
  };
  c.translate(0,-201);
  rod(0,-h/scale,0,0);
  const pivot = .064*Math.sin(1.25*t)*wind+.027*bass;
  c.rotate(pivot);
  const arm = 230+18*Math.sin(t*.87);
  rod(-arm,0,arm,0);
  pin(0,0,13,ink);
  pin(0,0,6,palette.a);
  for (let side=0;side<2;side++) {
    c.save();
    c.translate(side ? arm : -arm,0);
    c.rotate(-pivot+.116*wind*Math.sin(t*1.57+side*3));
    const drop = side ? 149 : 73;
    rod(0,0,0,drop);
    c.translate(0,drop);
    c.rotate(.13*Math.cos(t*1.83+side*2.6)+.04*beatPulse*intensity);
    const width = side ? 223 : 325;
    rod(-width/2,0,width/2,0);
    pin(0,0,9,ink);
    for (let j=0; j<(side?2:3); j++) {
      const i = j+side*3;
      const length = [126,205,151,165,93][i]!;
      c.save();
      c.translate((j/(side ? 1 : 2)-.5)*width,0);
      c.rotate(.14*Math.sin(t*1.67+i*1.8)*wind+.056*bass);
      rod(0,0,0,length);
      pin(0,length,6,ink);
      c.translate(0,length+61);
      const extent = 1-.33*(1-Math.cos(t*.98+i*1.84));
      c.scale(extent,1);
      // Each kana swings on its own fine brass loop.
      const face = (i%2 ? '800 165px '+mincho : '900 165px '+gothic);
      imprint(c,'ひなまつり'[i]!,face,-60,-60,120,120,colors[i]!);
      c.restore();
    }
    c.restore();
  }
});

// Nine specimens share the same five-part anatomy. Different stroke fields
// and lengths grow out of the centre of each print as the sheet fills.
const bingo = tribute(6,(c,input)=>{
  const { w,h,palette,beatPulse,bass,intensity,high } = input;
  const s = Math.min(w,h)/3.25;
  const time = bars(input);
  const order = [5,2,8,7,0,4,1,6,3];
  c.fillStyle = '#173255';
  c.fillRect(0,0,w,h);
  c.translate(w/2,h/2);
  c.scale(s,s);
  const wide = w>1.45*h;
  const distance = wide ? Math.min(1.56,w/s/3.1) : 1;
  for(let i=0; i<9; i++) {
    c.save();
    c.translate((i%3-1)*distance,Math.floor(i/3)-1);
    const start = (time*2.25+9-order[i]!)%9;
    const bloom = .26+.74*ease(Math.min(1,start,9-start)*1.83);
    const stamp = i===4 || start>5;
    c.fillStyle = stamp ? '#f9949c' : '#173255';
    c.strokeStyle = paper;
    c.lineWidth = .006;
    c.fillRect(-distance/2,-.5,distance,1);
    c.strokeRect(-distance/2,-.5,distance,1);
    c.rotate(time*.36*(i%2?1:-1)+i);
    const size = bloom*(.84+.13*intensity*beatPulse+.08*bass);
    c.scale(size,size);
    c.strokeStyle = stamp ? ink : paper;
    const petals = 5+2*(i%3);
    for(let j=0;j<petals;j++) {
      c.rotate(tau/petals);
      const len = .435+.066*Math.sin(4*i+j*13+time*2.);
      const width = (.21+.09*Math.cos(i+j))*(6/petals);
      for(let k=0; k<12; k++) {
        const u = k/11;
        const a = width*(1.25+Math.sin(1.7*u+i)*.32);
        c.beginPath();
        c.moveTo(0,0);
        c.bezierCurveTo(-.12,.14,-a*u,len-.02,0,len);
        c.bezierCurveTo(a*u,len+.027,.12*u,.13,0,0);
        c.stroke();
      }
    }
    c.fillStyle = stamp ? paper : palette.a;
    for(let k=0; k<16; ++k) {
      c.rotate(tau/16);
      c.beginPath();
      c.arc(0,.113+high*.041,.013,0,tau);
      c.fill();
    }
    c.beginPath();
    c.arc(0,.0,.072,0,tau);
    c.fill();
    c.restore();
  }
});

export default [mobile,bingo];
