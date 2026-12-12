import { defineCanvasScene } from '../api';
import { gothic, imprint, ease } from '../press/composition';
import { cycle } from './score';

const ink = '#130f23', white = '#fff5dd', yellow = '#ffe238', red = '#fc3729', blue = '#2348b5';
const tau = Math.PI * 2;

export default defineCanvasScene({
  id: 'a01', name: '句点の席', group: 'etude',
  description: '一段目からこぼれた句点。雛が順に膝を詰めて一席空けると、行頭にいた句点が飛び込む。',
  short: '群青の雛が詰めて朱の句点を迎える。ユーモラスな間奏',
  render(c, input) {
    const { w,h,beatPulse,intensity } = input;
    const p = cycle(input), beat = p*16;
    const kick = beatPulse*intensity;
    const lift = ease((beat-7.75)/2.25), exit = ease((beat-13.65)/2.1);
    const arrived = lift-exit;
    const landing = Math.exp(-6*Math.abs(beat-10.1));
    const bow = ease((beat-11.5)*2)-ease((beat-12.8)*2);
    c.save();
    c.fillStyle = yellow;
    c.fillRect(0,0,w,h);
    if (w<h) {
      c.translate(w/2,h/2);
      c.rotate(-Math.PI*.5);
    } else c.translate(w/2,h/2);
    const scale = Math.min(Math.max(w,h)/1000,Math.min(w,h)/550);
    c.scale(scale,scale);
    c.translate(-500,-275);
    const pill = (x:number, y:number, a:number, b:number, fill:string) => {
      c.fillStyle=fill;
      c.beginPath();
      c.ellipse(x,y,a,b,0,0,tau);
      c.fill();
    };
    const poly = (fill:string,...pts:number[]) => {
      c.fillStyle=fill;
      c.beginPath();
      for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j]!,pts[j+1]!);
      c.fill();
    };
    const look = ease((beat-1.6)*3);
    for(let i=0;i<5;i++) {
      const slide = ease((beat-2.6-i)*2)-ease((beat-13.8-(4-i)*.26)*1.25);
      const squish = 1-slide*.161;
      const nod = ease((beat-2.6-i)*2)-ease((beat-3.05-i)*2);
      const x = 26+(i+.5)*190*squish;
      const face = i%2===0;
      c.save();
      c.translate(x,341);
      c.scale(squish,1);
      const bend = 22*nod+58*bow+4*kick;
      // The head sinks into the collar. The eyes follow the same stop that will end the line.
      c.save();
      c.translate(-12*nod,-210+bend);
      c.rotate(.16*nod+.14*Math.sin(i*.8+beat*1.6)*(1-look));
      if(face){
        pill(0,-6,73,71,ink);
        c.fillStyle=ink;
        c.fillRect(-73,-3,146,108);
        for(let k=-1;k<=1;k++)pill(k*22,-72-Math.cos(1.5*k)*13,12,12,red);
      }else{
        pill(0,-64,32,46,ink);
        pill(0,-20,59,62,ink);
      }
      pill(0,0,54,55,white);
      if(face){
        pill(-27,-38,35,21,ink);
        pill(27,-38,35,21,ink);
      }else{
        c.fillStyle=ink;
        c.fillRect(-57,-53,114,28);
        pill(0,-54,10,10,yellow);
      }
      const side = (arrived*2-1)*look;
      const blink = 1-ease((Math.cos((beat-1.9-i*.08)*1.39)-.968)*35);
      for(const sign of [-1,1]){
        pill(20*sign+7*side,1+(1-arrived)*look*8,4+bow*6,1+7*(1-bow)*blink,ink);
        pill(35*sign,17,8,4,face?'#ff9280':'#fac5ae');
      }
      pill(0,26,6,2.5+landing*4,red);
      c.restore();
      poly(face?blue:ink, -93,0,-86,-98,-48,-165,0,-139,48,-165,86,-98,93,0);
      poly(white, -48,-165,0,-139,48,-165,0,-121);
      poly(face?red:blue,-48,-165,0,-121,48,-165,0,-108);
      imprint(c,'ひなまつり'[i]!,'900 150px '+gothic,-52,-106,104,99,white);
      c.restore();
    }
    c.fillStyle=ink;
    c.fillRect(-2000,341,5000,10);
    // The lower line rejustifies after the forbidden character has departed.
    for(let j=0;j<4;j++) {
      const k=ease((beat-8.2-j*.22)*1.55)-ease((beat-13.1+j*.16)*1.45);
      const step=190+k*48;
      imprint(c,'また来年'[j]!,'900 210px '+gothic,37+190*(1-k)+j*step,371,step-22,151,ink);
    }
    function stop(t:number, radius:number, color:string) {
      const d=ease((t-7.75)/2.25)-ease((t-13.65)/2.1);
      const drop=Math.sin(t*Math.PI)*Math.exp(-1.7*Math.max(0,t))*120;
      const x=115+773*d;
      const y=448-187*d-212*Math.sin(d*Math.PI)-drop-12*kick*(1-d);
      c.strokeStyle=color;
      c.lineWidth=radius*.55;
      c.beginPath();
      c.ellipse(x,y,radius*(1+.11*landing),radius*(1-.15*landing),0,0,tau);
      c.stroke();
    }
    if((beat>7.75&&beat<10.3)||(beat>13.65&&beat<15.95)){
      for(let j=3;j>0;--j) {
        c.globalAlpha=.17*(4-j);
        stop(beat-j*.092,55-j*5,red);
      }
      c.globalAlpha=1;
    }
    stop(beat,57,red);
    c.restore();
  },
});
