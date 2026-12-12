import { defineCanvasScene } from '../api';
import { gothic, grotesk, imprint, ink, mincho, paper } from './composition';

// The last leaf. Falling commas settle into the full stop in the title.
export default defineCanvasScene({
  id: 'colophon', name: '春の奥付', group: 'press',
  description: '「また、春に。」と組んだ余白に読点が降る。小さな奥付にミームデザイン学校の名を記した、終演のための一枚。',
  short: '読点が舞う奥付。また、春に。余韻・アウトロ',
  render(c, input) {
    const { w,h,t,beatPulse,bass,intensity,palette } = input;
    const em = Math.min(w/8,h/8);
    c.save();
    c.fillStyle = paper;
    c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);
    c.scale(em,em);
    const wx = w/em, hy = h/em;
    c.fillStyle = '#f04053';
    c.beginPath();
    c.arc(.04,.34,1.97+.12*intensity*(bass+beatPulse),0,2*Math.PI);
    c.fill();
    c.globalAlpha = .19;
    c.fillStyle = palette.a;
    c.fill();
    c.globalAlpha = 1;
    for (let i=0;i<78;i++) {
      const p = (i*.618+t*(.041+.008*(i%6)))%1;
      const x = Math.sin(i*78.97)*wx*.52+.44*Math.sin(p*9+i);
      const y = (p-.5)*(hy+1);
      if (Math.abs(x)<2.2 && Math.abs(y)<3.1) continue;
      c.save();
      c.translate(x,y);
      c.rotate(2*i+p*5);
      c.fillStyle = i%3 ? '#fc7386' : ink;
      c.beginPath();
      c.moveTo(.08,.066);
      c.bezierCurveTo(-.16,.025,-.11,-.17,.025,-.013);
      c.closePath();
      c.fill();
      c.restore();
    }
    const face = '600 240px '+mincho;
    const gap = .09*Math.sin(t)+.09*bass;
    imprint(c,'ま',face,.2,-3.13-gap,1.41,1.54,ink);
    imprint(c,'た',face,.2,-1.36,1.54,1.45,ink);
    imprint(c,'、',face,1.34,.37+gap,.36,.37,ink);
    imprint(c,'春',face,-1.98,-1.11-gap,1.97,1.86,ink);
    imprint(c,'に',face,-1.84,1.08,1.46,1.42,ink);
    imprint(c,'。',face,-.63,2.76+gap,.4,.4,ink);
    const top = .42;
    imprint(c,'MeMe Design School','bold 100px '+grotesk,-wx/2+top,-hy/2+top,2.47,.24,ink);
    imprint(c,'ミームデザイン学校　卒業生','600 100px '+gothic,-wx/2+top,-hy/2+.8,2.47,.182,ink);
    imprint(c,'桃 の 節 句','600 100px '+mincho,wx/2-1.9,hy/2-.75,1.5,.32,ink);
    c.restore();
  },
});
