import { defineCanvasScene } from '../api';
import { bars, ease, gothic, grotesk, imprint, ink, paper } from './composition';

// New Typography: all measures spring from the left edge of one oblique axis.
// The paper and spot plates are independent, so a kick can move the red plate.
export default defineCanvasScene({
  id: 'asymmetry', name: '斜めの版面', group: 'press',
  description: '斜めの軸を共有する欧文と和文。低音が朱の版を押し出し、拍に合わせて罫線が伸びる。',
  short: '朱色の円と非対称の欧文組版。硬質なテクノ・安定',
  render(c, input) {
    const {w,h,bass,beatPulse,intensity,palette,high} = input;
    const measure = Math.min(w/1.5,h);
    const bar = bars(input);
    const pulse = beatPulse*intensity;
    const turn = ease((1-Math.abs(bar%2-1)-.34)*3);
    c.save();
    c.fillStyle = paper;
    c.fillRect(0,0,w,h);
    c.translate(w*.5,h*.5);
    c.scale(measure,measure);
    c.rotate(-.30+.36*turn);
    c.translate(-.53,-.32);
    const radius = .395+.055*bass*intensity;
    c.beginPath();
    c.arc(.865+.11*Math.cos(bar*1.65), .20+.08*Math.sin(bar*2.1), radius, 0, Math.PI*2);
    c.fillStyle = '#fa331d';
    c.fill();
    c.globalAlpha = .14+.12*high;
    c.fillStyle = palette.a;
    c.fill();
    c.globalAlpha = 1;
    const font = 'bold 300px '+grotesk;
    imprint(c,'hina',font,0,0,.57+.19*turn,.254,ink);
    imprint(c,'matsuri',font,0,.283,.958+.095*turn,.24,ink);
    c.fillStyle = ink;
    c.fillRect(-.038,-2,.012,4);
    c.fillRect(0,.553,.95+.23*pulse,.011);
    imprint(c, '桃 の 節 句', '700 100px '+gothic, 0,.588,.226,.042, ink);
    imprint(c, 'MeMe Design School', font, .46,.588,.34,.037,ink);
    imprint(c, '卒 業 生', '700 100px '+gothic, .827,.588,.12,.033,ink);
    // Extend the spectral rules beyond the trim on the left.
    for (let i = 0; i < 16; ++i) {
      const level = (input.spectrum[3+i*6] ?? 0)/255;
      c.fillRect(-.07, .013+i*.033, -.1-.26*level*intensity-.38*ease((bar*2+i/16)%1), .013);
    }
    c.restore();
  },
});
