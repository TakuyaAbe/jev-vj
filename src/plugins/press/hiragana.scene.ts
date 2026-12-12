import { defineCanvasScene } from '../api';
import { bars, ease, paper } from './composition';

// Cutting patterns for five 100-unit sorts. Each piece turns around its own
// centre of mass. Keeping the paths separate preserves the butt joints.
type Block = [x: number, y: number, ink: number, width: number, path: string];
const patterns: Block[][] = [
  [ // ひ
    [19,19,1,19,'M3 19H34'],
    [25,42,0,19,'M34 19Q19 39 19 63'],
    [46,80,2,19,'M19 63A26 26 0 0 0 71 63'],
    [71,37,5,19,'M71 63V11'],
    [82,31,4,19,'M71 12Q76 35 94 45'],
  ],
  [ // な
    [23,39,2,17,'M35 4L11 70'],
    [26,24,3,17,'M3 24H49'],
    [76,24,1,17,'M62 15L91 33'],
    [69,59,0,16,'M69 42V77'],
    [52,79,4,15,'M69 77C69 99 34 96 34 78C34 62 60 59 91 86'],
  ],
  [ // ま
    [58,40,5,16,'M58 3V77'],
    [50,18,0,16,'M10 18H90'],
    [50,43,3,16,'M16 43H84'],
    [37,78,1,15,'M58 77C58 96 21 97 21 78C21 69 29 65 42 65'],
    [69,75,2,15,'M42 65Q66 65 89 87'],
  ],
  [ // つ
    [30,30,1,20,'M4 34Q36 24 58 24'],
    [77,38,4,20,'M58 24Q86 24 86 50'],
    [72,70,0,20,'M86 50Q86 83 32 83'],
  ],
  [ // り
    [25,38,2,19,'M25 10V60'],
    [33,49,3,13,'M23 60L39 41'],
    [74,28,5,20,'M74 6V47'],
    [61,75,1,20,'M74 47Q74 85 32 90'],
  ],
];
let pieces: Path2D[][] | undefined;

export default defineCanvasScene({
  id: 'hiragana', group: 'press', name: 'かなの積木',
  description: '「ひなまつり」の画を色の積木に分けた。音に乗って一文字ずつ回り、拍に合わせて元の字に戻る。',
  short: '原色のかなが分かれて組み上がる。軽快なグルーヴ・ビルド',
  render(c, input) {
    pieces ??= patterns.map(glyph => glyph.map(b => new Path2D(b[4])));
    const { w,h,beatPulse,bass,high,intensity,palette } = input;
    const vertical = h > w;
    const span = Math.max(w,h), across = Math.min(w,h);
    const pitch = Math.min(.186*span,.54*across);
    const clock = bars(input);
    const colors = ['#1841c7','#f23621','#008269','#f4ad00','#f76897',palette.bg];
    c.save();
    c.fillStyle = paper;
    c.fillRect(0,0,w,h);
    c.translate(w/2,h/2);
    // Cropped semicircles, triangles and square offcuts run along both selvedges.
    c.save();
    if (vertical) c.rotate(Math.PI/2);
    const unit = Math.min(pitch*.79,across*.38);
    for (const side of [-1,1]) {
      c.save();
      c.scale(side,side);
      c.translate((clock*.55%6)*unit,across*.5+unit*(.49-.07*high*intensity));
      const n = Math.ceil(span/unit*.5);
      for (let i=-n-7;i<=n;i++) {
        const x = i*unit, k = ((i%6)+6)%6;
        c.fillStyle = colors[k]!;
        c.beginPath();
        if (k%3===0) c.arc(x,0,unit*.89,Math.PI*1.5,Math.PI*2);
        else if (k%3===1) c.lineTo(x+unit,-unit*.92);
        else {
          c.moveTo(x,-unit*.84);
          c.lineTo(x+unit,-unit*.84);
        }
        c.lineTo(x+unit,0);
        c.lineTo(x,0);
        c.fill();
      }
      c.restore();
    }
    c.restore();
    c.lineCap = 'butt';
    for (let i=0; i<5; i++) {
      const offset = (i-2)*pitch;
      const phase = clock*4-i-.5;
      const distance = Math.abs(((phase+12.5)%5)-2.5);
      const split = (1-ease(distance/.56))*(.42+.58*intensity);
      c.save();
      c.translate(vertical ? 0 : offset,vertical ? offset : 0);
      const s = pitch*(.0087+.00044*beatPulse*intensity);
      c.scale(s,s);
      for (let j=0; j<patterns[i]!.length; j++) {
        const [x,y,ink,weight] = patterns[i]![j]!;
        const d = j%2 ? -1 : 1;
        c.save();
        c.translate((x-50)*(1+.23*split), (y-50)*(1+.58*split)+d*split*(13+15*bass));
        c.rotate(d*split*Math.PI*.5);
        c.translate(-x,-y);
        c.lineWidth = weight;
        c.strokeStyle = colors[ink]!;
        c.stroke(pieces[i]![j]!);
        if (ink===4) {
          c.strokeStyle = palette.a;
          c.globalAlpha = .17+.26*high;
          c.stroke(pieces[i]![j]!);
        }
        c.restore();
      }
      c.restore();
    }
    c.restore();
  },
});
