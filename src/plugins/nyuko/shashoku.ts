import type { RenderInput } from '../../types';
import { type C, TAU, ramp, fill, fade, box, type, ink, paper, gothic, mincho, label, line, grain } from './print-tools';
import { column, minamimon } from './layout-type';
import { burn, letterCase } from './spring-print';
import { sentence } from './negative';
import { phototype } from './phototype';
import { pizza } from './mochi';

export const shashokuFiles = [
  ['採字窓','ネガを滑らせて一字ずつ拾い「夜の底で、桃の花がひらく。」を焼き付ける'],
  ['変形レンズ','回転するレンズの切り替えで文字が長体、平体に伸び縮みする'],
  ['暗室の春','赤い安全灯の下で印画紙を揺らすと、桃の花と縦組みの一文が現れる'],
  ['一歯詰め','送りを詰めるたびに minamimon が組み上がり、印画紙を埋め尽くす'],
  ['写植指定','赤鉛筆の指定に沿って原稿の文字が太り、詰まり、踊り出す'],
] as const;

const {sin,cos,PI}=Math;
function teeth(c:C,b:number,a:RenderInput) {
  const squeeze=ramp(b,2,11)*(1-ramp(b,14,16));
  const pitch=326-168*squeeze;
  box(c,0,0,1600,900,paper);
  for(let j=0;j<25;j++){
    const x=1514-j*61;
    const offset=638*j-b/16*pitch*12;
    minamimon(c,x,41,56,818,pitch,offset,j%5?'#131114':'#bd301d');
  }
  const at=800+589*sin(PI*b/4)*squeeze;
  box(c,at-1,41,2+a.bass*3,818,'#e5503bc2');
  fill(c,'M'+(at-17)+' 900l17 -40l17 40Z','#c31f12');
}
function specification(c:C,b:number,a:RenderInput) {
  const blue='#355585', red='#d22e17';
  box(c,0,0,1600,900,'#4b3223');
  for(let j=0;j<70;j++)box(c,0,j*13,1600,1,'#d5a1721d');
  const t=TAU*b/16;
  const close=ramp(b,1,6)*(1-ramp(b,12,16));
  c.translate(800,450);c.scale(1+.065*close,1+.065*close);c.translate(-800,-450);
  box(c,183,51,1213,819,'#0007');
  box(c,175,42,1213,819,'#f6f0da');
  label(c,'写　植　指　定　紙',251,99,27,blue,700);
  label(c,'南門印刷　　原稿 03 — 03　　　　縮尺 100 %',854,104,18,blue,600);
  box(c,245,140,1075,3,blue);
  for(let j=0;j<=20;j++){
    box(c,273+50*j,186,1,550,'#7395aa7b');
    if(j<=11)box(c,273,186+j*50,1000,1,'#7395aa7b');
  }
  const guide=['極太明朝','120 Q','一歯ツメ','天地中央'];
  const block=['春','来','る'];
  const press=ramp(b,4,7)*(1-ramp(b,13,16));
  for(let j=0;j<3;j++){
    const y=209+j*(186-24*press);
    type(c,block[j]!,874-53*press,y,206+106*press,151,ink,mincho,press>.5?800:400);
  }
  column(c,'第03回　桃の節句',1201,215,37,ink,52);
  column(c,sentence,714,211,26,ink,39);
  column(c,'三月三日　南門会館',654,211,26,ink,39);
  let px=563,py=246;
  for(const [j,s] of guide.entries()){
    const u=ramp(b,j*2,1.65+j*2);
    if(!u)continue;
    const y=252+j*122;
    c.save();c.translate(303,y); c.rotate(-.07);
    c.beginPath();c.rect(-10,-42,293*u,88);c.clip();
    label(c,s,0,0,39,red,600);line(c,'M0 30Q110 17 241 24',red,3);c.restore();
    const v=ramp(b,1.2+j*2,2+j*2);
    if(v>0){
      c.save();c.setLineDash([700*v,900]);
      line(c,'M543 '+y+'Q714 '+(y-71)+' 811 '+(y+25),red,2.8);c.restore();
    }
    px=303+240*u+268*v;py=y-8+33*v-38*sin(v*PI);
  }
  const ok=ramp(b,9,10.25)*(1-ramp(b,14,16));
  if(ok>0){
    c.save();c.translate(505,670);c.rotate(-.23);c.scale(ok,ok);
    c.strokeStyle=red;c.lineWidth=6;c.beginPath();c.arc(0,0,66,0,TAU);c.stroke();
    label(c,'校了',0,2,47,red,800,'center'); c.restore();
  }
  grain(c,.09);
  // Finger grip, pencil ferrule and lacquer, laid above the proof.
  c.save();c.translate(px+390*ok,py+102*ok+7*a.beatPulse); c.rotate(.72+.19*cos(4*t));
  fill(c,'M0 0L96 -22L96 22Z','#dbb180');fill(c,'M0 0L30 -7L30 7Z',red);
  for(const [x,w,colors] of [
    [87,569,['#831913','#f55b38','#c11617','#740a06']],
    [656,73,['#342d27','#ece9d4','#655c54','#f0e4d1','#645746']],
  ] as const){
    c.fillStyle=fade(c.createLinearGradient(0,-22,0,22),...colors);c.fillRect(x,-22,w,44);
  }
  label(c,'M I N A M I    /    0 3',228,0,15,'#f6d698',650);
  box(c,729,-22,51,44,'#ec9479',4);c.restore();
}

function pie(c:C,b:number,a:RenderInput) {
  box(c,0,0,1600,900,'#17100f');
  const progress=ramp(b,.32,7.42)*(1-ramp(b,13.11,15.92));
  c.save();c.beginPath();c.rect(0,0,1600*progress,900);c.clip();
  box(c,0,0,1600,900,'#ffedc6');
  for(const [j,text] of ['OKACHI','DOMINO','CLUB'].entries())
    type(c,text,58,69+215*j,703,201,'#bf2217');
  label(c,'南 門 写 植　　／　　三 月 三 日',68,810,29,ink,700);
  type(c,'菱餅ピザ',909,75,374,77,ink,gothic,900);
  c.save();c.translate(1152,514);c.rotate(.4+.15*sin(TAU*b/4));
  pizza(c,0,0,641+a.bass*28,ramp(b,8,10)*(1-ramp(b,11.87,13)));c.restore();
  c.restore();
  if(progress<.99) {
    const s=1600*progress;
    c.fillStyle=fade(c.createLinearGradient(s-69,0,s+12,0),'#ffca4400','#ffed88ce','#fffffb','#ff8f1720');
    c.fillRect(s-69,0,81,900);
  }
}

const proofs=[teeth,specification,pie,letterCase,burn];
export function drawShashokuFile(c:C,i:number,b:number,a:RenderInput):void {
  phototype(c,i,b%16,a,proofs[i-3]);
}
