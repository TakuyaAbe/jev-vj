import { defineCanvasScene } from '../api';
import { bars, ease, gothic, imprint, ink, mincho, paper } from './composition';

// The type stays upright while its baseline turns through a quarter circle.
// A single moving strip of unprinted paper divides the two blocks of ink.
export default defineCanvasScene({
  id: 'tate_yoko', name: '縦から横へ', group: 'press',
  description: '画面を埋める「雛祭」の間で、ひらがな五文字が縦組みから横組みへ移る。低音で字間が開き、高音で地色が変わる。',
  short: '大きな明朝の雛祭と縦横に動くかな。強い拍・決め場',
  render(c, input) {
    const { w, h, intensity, beatPulse, bass, palette, high } = input;
    const unit = Math.min(w, h);
    const t = bars(input);
    const phase = t % 2;
    const turn = ease((Math.min(phase, 2-phase)-.29)*2.4);
    const angle = (1-turn)*Math.PI/2;
    const open = intensity * (bass*.4 + beatPulse*.6);
    const thickness = unit*(.164+open*.035);
    c.save();
    c.fillStyle = '#ff4065';
    c.fillRect(0,0,w,h);
    c.fillStyle = palette.a;
    c.globalAlpha = .17 + .18*high;
    c.fillRect(0,0,w,h);
    c.globalAlpha = 1;
    const narrow = w < h;
    const gap = thickness*(narrow ? turn : 1-turn);
    const advance = ((narrow ? h : w)+gap)*.5;
    for (let i = 0; i < 2; i++) {
      const x = narrow ? 0 : i*advance;
      const y = narrow ? i*advance : 0;
      const a = narrow ? w : advance-gap;
      const b = narrow ? advance-gap : h;
      const bleed = .04+open*.07;
      c.save();
      c.beginPath();
      c.rect(x,y,a,b);
      c.clip();
      imprint(c, i ? '祭' : '雛', '800 420px '+mincho,
        x-a*bleed, y-b*bleed, a*(1+2*bleed), b*(1+2*bleed), ink);
      c.restore();
    }
    c.translate(w/2,h/2);
    c.rotate(angle);
    c.fillStyle = paper;
    c.fillRect(-w-h,-thickness/2,2*(w+h),thickness);
    const pitch = (unit*.17 + (w-unit)*turn*.16)*(1+.08*open);
    const size = thickness*.66;
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate((i-2)*pitch,0);
      c.rotate(-angle);
      imprint(c, 'ひなまつり'[i]!, '900 160px '+gothic, -size/2,-size/2,size,size,i===2 ? '#e92943' : ink);
      c.restore();
    }
    c.restore();
  },
});
