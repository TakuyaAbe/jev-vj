import { defineCanvasScene } from '../api';
import { cycle } from './score';

type Pen = CanvasRenderingContext2D;
const ink = '#191229', vermilion = '#ed352c', shell = '#fff6dc', gold = '#ffce56', jade = '#07a393';
const tau = 2*Math.PI;
function step(x: number, a: number, b: number) {
  const u = Math.max(0, Math.min(1, (x-a)/(b-a)));
  return u*u*(3-2*u);
}
function path(g: Pen, d: string, fill: string, outline = '', weight = 2) {
  const p = new Path2D(d);
  if (fill) { g.fillStyle = fill; g.fill(p); }
  if (outline) { g.strokeStyle = outline; g.lineWidth = weight; g.stroke(p); }
}
function oval(g: Pen, x: number,y: number,w: number,h: number,color: string) {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(x,y,w,h,0,0,tau); g.fill();
}
function crest(g: Pen, x: number, y: number, r: number, color: string, center: string) {
  g.save(); g.translate(x,y);
  for (let k=0;k<5;k++) {
    oval(g,0,-.58*r,.36*r,.44*r,color); g.rotate(tau/5);
  }
  oval(g,0,0,.24*r,.24*r,center);
  g.restore();
}

// The upper half of the puppet theatre is a single unmoving print.
function print(g: Pen, bride: boolean) {
  const robe = bride ? vermilion : '#174296';
  if (bride) {
    path(g,'M-132 424L-112 191Q-90 99 0 107Q99 102 111 191L135 420Z',ink);
  }
  path(g,'M-56 291L-217 414L-231 633L230 633L218 414L54 291Z',robe);
  for (let layer=0;layer<5;layer++) {
    const offset=12*layer;
    g.save(); g.translate(0,-offset);
    path(g,'M-252 651Q-220 575 0 554Q210 570 252 651Z',[ink,gold,shell,jade,robe][layer]!);
    g.restore();
  }
  for (const s of [-1,1]) {
    g.save(); g.scale(s,1);
    path(g,'M-21 431L-65 297L-154 342Q-242 421 -253 617L-106 576Z',robe,ink,4);
    const sleeve = 'M-60 327L-149 364Q-219 442 -229 584L-115 555Z';
    g.save(); g.clip(new Path2D(sleeve));
    for(let i=0;i<6;++i) for(let j=0;j<4;++j) {
      const x=-80-54*j-(i%2)*27, y=350+48*i;
      if (bride) crest(g,x,y,19,(i+j)%2 ? '#ff9791' : gold,vermillionDot);
      else path(g,'M'+x+' '+(y-19)+'l22 19 -22 19 -22 -19Z','',jade,5);
    }
    g.restore();
    path(g,'M-65 287L16 411L-10 452L-123 326Z',shell);
    path(g,'M-87 296L8 432L-7 445L-106 305Z',jade);
    path(g,'M-201 582L-92 550L-67 471L-164 491Z',gold);
    path(g,'M-189 569L-96 540L-69 483L-154 503Z',ink);
    oval(g,-74,478,35,22,shell);
    g.restore();
  }
  if (bride) {
    path(g,'M0 535L-136 412Q0 309 136 412Z',shell,ink,4);
    for(let i=-6;i<=6;i++) {
      g.save(); g.translate(0,535); g.rotate(i*.138);
      path(g,'M0 0V-174','',gold,i%2 ? 17:3);
      if (i%2===0) crest(g,0,-144,15,vermillionDot,ink);
      g.restore();
    }
    oval(g,0,530,8,8,ink);
  } else {
    path(g,'M-51 510L-30 348L27 348L49 510Z','#b9673b',ink,4);
    path(g,'M-41 502L-25 351L20 351L34 502Z',gold);
    crest(g,-3,383,17,ink,gold);
  }
  // Deliberately unchanging expression, even on the loudest accent.
  oval(g,0,218,113,116,ink);
  oval(g,0,238,98,95,shell);
  path(g,'M-100 237Q-4 172 0 154Q44 207 100 218L95 147Q0 79 -99 146Z',ink);
  for(const s of [-1,1]) {
    g.save(); g.scale(s,1);
    oval(g,43,214,9,6,'#695749');
    path(g,'M24 245Q42 250 68 239Q48 256 24 245Z',ink);
    oval(g,68,267,16,7,'#ffbdac');
    g.restore();
  }
  path(g,'M-8 292Q-2 286 0 291Q2 286 8 292Q0 305 -8 292',vermillionDot);
  if (bride) {
    path(g,'M-81 141L-80 89L-37 112L0 46L37 112L80 89L81 141Z',gold,ink,4);
    crest(g,0,109,33,vermilion,shell);
    for (const s of [-1,1]) {
      path(g,'M'+(s*100)+' 144v115','',gold,3);
      for (let j=0;j<5;j++) oval(g,s*100,145+j*24,8,8,j%2 ? gold : vermilion);
      crest(g,s*100,144,23,gold,ink);
    }
  } else {
    path(g,'M-74 148L-45 116Q-53 27 2 20Q41 34 47 113L77 148Z',ink);
    path(g,'M-47 111L45 111M0 30L0 107','',gold,3);
    crest(g,0,72,17,gold,ink);
  }
}
const vermillionDot = '#c92146';
let actors: HTMLCanvasElement | undefined;
function stage() {
  const c = document.createElement('canvas');
  c.width=2700; c.height=1400;
  const g=c.getContext('2d')!;
  g.scale(2,2); g.translate(675,0);
  for(const s of [-1,1]){
    g.save(); g.translate(267*s,0); print(g,s>0); g.restore();
    g.save(); g.translate(589*s,0);
    path(g,'M0 150V641','',ink,11);
    path(g,'M-60 650L0 594L60 650Z',ink);
    oval(g,0,250,74,99,ink);
    oval(g,0,250,68,93,shell);
    for (let j=-4;j<=4;j++) {
      const half=65*Math.sqrt(1-j*j/25);
      path(g,'M'+(-half)+' '+(250+18*j)+'h'+(2*half),'','#efac81',2);
    }
    crest(g,0,250,30,vermilion,gold);
    g.restore();
  }
  return c;
}

// The calves hinge behind the curtain. A separate rotation at the ankle
// throws the split toe into the air, then lands the sole flat on the beat.
function kick(g: Pen, s: number, leg: number, time: number, drive:number, energy:number) {
  const sign = leg*s;
  const phase=(time+(sign>0 ? .5 : 0)+(time<7.5 && s>0 ? .25 : 0))%1;
  const lift=drive*Math.pow(Math.max(0,Math.sin(Math.PI*phase/.82)),1.5);
  const side = Math.sin(Math.PI*time);
  const dx=lift*(61*sign+54*side*s);
  const x=267*s+sign*78, y=914-(122+12*energy)*lift;
  oval(g,x+dx*.66,931,87-lift*19,12-lift*8,'#0b1739');
  g.save();
  g.translate(x+dx,y); g.scale(sign,1);
  // Herringbone stockings and a white cuff.
  const t=sign*dx;
  path(g,'M-32 -65L'+(-t-36)+' -391h72L32 -65Z',s>0?'#ee5536':'#14b9a6',ink,6);
  for(let j=0;j<10;j++) {
    const a=-68-j*32;
    path(g,'M'+(-31-t*(j*.098))+' '+a+'l31 9 32 -9','',shell,6);
  }
  g.rotate(-lift*(1.04+.23*side));
  path(g,'M-41 -105L32 -105Q27 -58 58 -50Q96 -49 97 -27Q98 -5 64 -3L-18 0Q-47 1 -42 -30Z','#fffdf3',ink,6);
  path(g,'M-39 -28Q-20 -35 -5 -15L58 -18Q62 -30 81 -31Q71 -44 60 -45Q78 -48 87 -41Q102 -36 96 -20Q93 -4 61 -3L-28 -1Q-44 -4 -39 -28Z','#b4def0');
  path(g,'M-40 -83L30 -83M-19 -81Q-22 -30 6 -15M-38 -10L66 -13Q90 -14 97 -24M64 -33Q92 -28 94 -42','',ink,3);
  path(g,'M-22 -97h10M-22 -67h10M-22 -54h10','',ink,3);
  g.restore();
  if (phase>.82 && drive>.1) {
    g.save(); g.translate(x,928); g.scale(sign,1);
    const f=(phase-.82)/.18;
    g.globalAlpha=drive*(1-f);
    for(let j=0;j<3;j++) {
      g.rotate(-.22);
      path(g,'M'+(97+25*f)+' -6l'+(22+energy*30)+' -12','',gold,6);
    }
    g.restore();
  }
}

export default defineCanvasScene({
  id:'c14', name:'足元の本番',group:'encore',
  description:'微動だにしない内裏雛。カメラが裾の下をのぞくと白足袋が踊り、全員が片足のまま一拍止まる。',
  short:'雛のすまし顔から白足袋のタップダンスへ。ブレイクと裏拍',
  render(g,input) {
    const {w,h,beatPulse,bass}=input;
    const beat=cycle(input)*16;
    const open=step(beat,3.36,4)-step(beat,14.14,14.98);
    const solo=step(beat,6.53,7)-step(beat,8.6,9.18);
    const wide=step(beat,9.19,9.86)-step(beat,14.18,14.95);
    const scale=Math.min(h/(714-96*open-256*solo+392*wide),w/(1100-520*solo));
    g.save();
    g.fillStyle=gold; g.fillRect(0,0,w,h);
    g.translate(w/2,h/2);
    g.scale(scale,scale);
    g.translate(-267*solo,-(343+380*open+53*solo-235*wide));
    // Pinwheel-flower silk behind the dolls.
    for(let j=0;j<6;j++) for(let i=-8;i<=8;i++) {
      crest(g,156*i+78*(j%2),38+121*j,47,'#ffb440',gold);
    }
    const floor = 650+305*open;
    g.fillStyle='#122866'; g.fillRect(-3000,650,6000,320);
    for(let i=-13;i<=13;i++) {
      path(g,'M'+(79*i)+' 650L'+(140*i)+' 960','', '#1a4193',3);
    }
    const clock=beat<10?beat:beat<11?10:beat-1;
    const drive=step(beat,3.96,4.34)-step(beat,13.67,14.14);
    for (const s of [-1,1]) for(const leg of [-1,1]) kick(g,s,leg,clock,drive,beat>=10 && beat<11 ?.7:beatPulse+bass*.3);
    actors??=stage();
    g.drawImage(actors,-675,0,1350,700);
    g.fillStyle=vermilion;
    g.fillRect(-3000,floor,6000,2000);
    g.fillStyle=ink;
    g.fillRect(-3000,floor,6000,11);
    g.fillStyle=gold;
    g.fillRect(-3000,floor+18,6000,4);
    g.restore();
  },
});
