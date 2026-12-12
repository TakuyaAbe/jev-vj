import type { RenderInput, Scene } from '../../types';
import { defineCanvasScene } from '../api';
import { gothic, grotesk, ink, paper } from '../press/composition';

// References are part of the print, independent of the optional performance
// log. Each line credits the particular work, not the animation on stage.
const plates = [
  ['字間', '誌面を走る組み線と字間の伸縮。静かな導入', '白井敬尚　『アイデア』アートディレクション・デザイン'],
  ['欧文の間', '欧文の字形とカーニングを拡大。間奏', '髙岡昌生　『欧文組版 タイポグラフィの基礎とマナー』'],
  ['箔の干渉', '金銀の線が重なり浮かぶ桃。テクノ・ビルド', '「AYDA」古平正義（AD）・木村浩康（Webデザイン）', '『LIQUID』高智之（山田写真製版所・PD）'],
  ['花の骨格', '花を切り分けて組み替える構成。軽快な展開', '髙田唯「一花一日」　小林一毅「GOOD SUMMER」', '岡﨑真理子「第8回横浜トリエンナーレ」総合グラフィック'],
  ['揺れる活字', 'ひなまつりの文字を吊ったモビール。浮遊・ブレイク', '大原大次郎　〈もじゅうりょく〉'],
  ['花を拾う', '桃の花を九つの升に集める。明るい安定進行', '矢後直規「Biollan」　藤田佳子「おさんぽBINGO」'],
  ['桃の路線図', '記号が道をつくる春の案内図。前進するビルド', '色部義昭「Osaka Metro」CI　鈴木功「AXIS Font」'],
  ['光の本', 'ピクセルが頁になる電子の本。デジタルなブレイク', '田中良治「光るグラフィック展2」企画・宣伝美術', '飯沢未央 ＋ 萩原俊矢 ＋ 畑ユリエ「TRANS BOOKS DOWNLOADs」'],
  ['かなの色', '漢字と仮名の大小で生む縦組みの呼吸。静かな間奏', '味岡伸太郎　かな書体「小町」「良寛」'],
  ['紙の仕掛け', '切り抜いた紙と文字が跳ねる。明るいドロップ', '祖父江慎　『ぺぱぷんたす』アートディレクション'],
] as const;

export function tribute(index: number, draw: (c: CanvasRenderingContext2D, input: RenderInput) => void): Scene {
  const [name, short, ...references] = plates[index - 1]!;
  const label = index.toString().padStart(2,'0');
  return defineCanvasScene({
    id: 'meme_'+label, group: 'meme', name: label+' '+name, short,
    description: short+'。参照作品・講座　'+references.join(' ／ '),
    render(c,input) {
      const { w,h } = input;
      const small = w < h*1.14;
      const em = Math.min(w/(small ? 36 : 56),h*.034);
      const area = Math.round(h-em*(small ? 5.45 : 3.9));
      c.save();
      c.beginPath();
      c.rect(0,0,w,area);
      c.clip();
      draw(c,{...input,h:area});
      c.restore();

      c.save();
      c.translate(0,area);
      c.fillStyle = paper;
      c.fillRect(0,0,w,h-area);
      c.fillStyle = ink;
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = 'bold '+em+'px '+grotesk;
      const baseline = em*(small ? 1.17 : 1.95);
      c.fillText('MeMe 2024   /   '+label,em,baseline,9*em);
      c.font = '600 '+em*.82+'px '+gothic;
      const x = small ? em : 14.4*em;
      const y = em*((small ? 3.28 : 1.95)-(references.length-1)*.69);
      references.forEach((text,i)=>c.fillText(text,x,y+i*em*1.38,w-x-em));
      c.fillStyle = '#e3394a';
      c.font = 'bold '+em*.78+'px '+gothic;
      c.fillText('参 照',small ? w-3*em : 11.4*em,baseline,2*em);
      c.restore();
    },
  });
}
