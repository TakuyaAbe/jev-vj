import type {RenderInput} from '../../types';
import {applyArtwork} from './artwork';
import {box,cursor,dot,fade,fill,label,line,points,ramp,TAU,type C} from './print-tools';
import {art} from './firefly-art';

export const fireflyFiles=[
  ['硝子の開花','透明な桃の花を生成。選んだ標本が低音を吸って万華鏡のようにほどける。'],
  ['富士に円盤','富士を描く四枚の木版画。空から来た一枚の皿が町ごと吸い上げる。'],
  ['猫の手を増やす','猫に制作を手伝ってもらう。鉛筆を持った手が次々に生えてくる。'],
  ['溶ける春','春の一文字をクロームで鋳造し、反射ごと波打たせる。'],
  ['終点は深海','青いトンネルへ。非常灯を追い越したら水母が浮かんでいた。'],
] as const;
const prompts=[
  '桃の花を吹きガラスでつくって。透明な花びら、虹色の反射、黒い背景。',
  '江戸の町と富士山の多色木版画。空に大きな空飛ぶ円盤を一枚。',
  '締切前なので猫の手を借りたい。手は多め。へにゃっとした線の落書き。',
  '「春」の一文字。鏡面のクローム、映り込む夕焼け、溶けた金属。',
  '地下鉄の終点は深海。光る水母の群れ、消失点、シネマスコープ。',
  'OKACHI DOMINO CLUB　桜餅と菱餅が宇宙を漂うピザの惑星。レコード広告。'
];
const styles=['吹きガラス','多色木版画','落書き','液体金属','深海写真','宇宙広告'];
const choice=[1,2,3,0,1,2];
const white='#f8f8f9',dim='#b4b4b9',border='#454548',action='#526eff';
const {floor,round,sin,cos}=Math;
const gradient=(c:C,x:number,y:number,w:number,h:number)=>fade(c.createLinearGradient(x,y,x+w,y+h),'#ff5b27','#fb207b','#b236ff','#4b68fe');
const icons=[
 'M5 3H19Q22 3 22 6V18Q22 21 19 21H5Q2 21 2 18V6Q2 3 5 3ZM3 17L10 11L14 15L17 12L22 17M17 7a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0',
 'M3 5H16V19H3ZM16 10L22 6V18L16 14',
 'M4 20L7 14L17 4Q22 1 21 7L11 17ZM8 14L11 17',
 'M3 9V15H7L14 21V3L7 9ZM17 8Q21 12 17 16M20 5Q27 12 20 19',
 'M3 5H21V10M12 5V21M8 21H16M3 5V10',
 'M2 11A10 10 0 1 1 6 20M1 5L2 11L8 10M12 6V12L17 15',
];
function icon(c:C,x:number,y:number,n:number,col=white){
  c.save();c.translate(x-12,y-12);c.lineJoin='round';c.lineCap='round';line(c,icons[n]!,col,1.65);c.restore();
}
function ui(c:C,i:number){
  box(c,0,0,1600,900,'#151516');
  box(c,0,0,1600,60,'#222224');box(c,0,59,1600,1,border);
  for(let j=0;j<3;j++)box(c,21,23+j*6,19,1.7,white);
  c.save();c.translate(66,13);
  fill(c,'M0 31L10 1H27L37 31H25L18 10L10 31ZM11 24L18 18L23 31H15Z',gradient(c,0,1,32,31));
  c.restore();
  label(c,'Adobe Firefly',114,31,21,white,750);
  label(c,'／',271,31,16,dim);label(c,'画像を生成',305,31,16,white,650);
  label(c,'ファイル　　編集　　表示',446,31,14,dim,500);
  label(c,'フィードバック　　　？　　⋮',1511,30,15,dim,550,'right');
  dot(c,1551,30,17,'#fea0ba');label(c,'桃',1551,31,16,'#490831',700,'center');
  box(c,0,60,77,840,'#202022');box(c,77,60,267,840,'#29292b');
  box(c,343,60,1,840,border);box(c,76,60,1,840,border);
  ['画像','動画','編集','音声','文字','履歴'].forEach((text,j)=>{
    const y=j===5?820:100+87*j;
    if(!j)box(c,8,y-25,60,69,'#394271',12);
    icon(c,38,y,j,j?dim:white);
    label(c,text,38,y+26,12,j?dim:white,650,'center');
  });
  label(c,'一般設定',97,100,18,white,700);
  label(c,'リセット',322,100,13,'#9db0ff',550,'right');
  const menu=(name:string,v:string,y:number)=>{
    label(c,name,97,y,14,white,550);box(c,97,y+18,226,41,border,8);box(c,98,y+19,224,39,'#202022',7);
    label(c,v,111,y+39,14,white,550);label(c,'⌄',300,y+35,19,dim);
  };
  menu('モデル','Firefly Image 4',146);
  menu('縦横比','▭    ワイドスクリーン (16:9)',242);
  box(c,97,323,226,1,border);
  label(c,'コンテンツタイプ',97,353,15,white,650);
  label(c,'自動',277,353,12,dim,500,'right');box(c,287,344,35,18,'#606064',14);dot(c,297,353,7,white);
  const photo=i===0||i===4;
  for(let j=0;j<2;j++){
    const active=Number(photo)===j;
    box(c,97+j*116,380,109,40,active?'#424d80':border,8);
    label(c,j?'写真':'アート',151+j*116,401,14,active?'#dddfff':white,600,'center');
  }
  box(c,97,442,226,1,border);
  label(c,'視覚的な適用量',97,473,14,white,650);
  box(c,99,504,221,4,'#59595e');box(c,99,504,159,4,'#8ea2ff');dot(c,258,506,7,white);
  box(c,97,538,226,1,border);
  label(c,'スタイル',97,566,16,white,650);label(c,'⌃',301,568,18,dim);
  label(c,'参照',97,610,14,dim,600);
  c.save();c.setLineDash([4,4]);c.strokeStyle='#66666a';c.strokeRect(99,631,222,78);c.restore();
  label(c,'参照画像   ×',221,670,14,white,600);
  label(c,'効果',97,746,14,white,600);label(c,'すべて表示',323,746,13,'#9db0ff',500,'right');
  box(c,97,770,226,36,'#3e4672',18);
  label(c,'✦    '+styles[i],112,789,14,white,600);label(c,'×',299,789,18,white,500);
  label(c,'カラーとトーン',97,854,14,white,600);label(c,'＋',299,854,17,white,600);
}
function compose(c:C,i:number,b:number){
  const running=b>=3&&b<6.8;
  const v=ramp(b,3,6.8);
  c.fillStyle=gradient(c,398,750,1100,120);
  c.beginPath();c.roundRect(400,743,1148,136,20);c.fill();
  box(c,402,745,1144,132,'#262629',18);
  const text=prompts[i]!.slice(0,round(prompts[i]!.length*ramp(b,0,2.6)));
  label(c,text||'生成したい画像の説明を入力',429,785,23,text?white:dim,550);
  if(b<2.7&&floor(b*5)%2===0)box(c,430+c.measureText(text).width,769,2,30,white);
  label(c,'＋　追加　　　✦　'+styles[i]+'　 ×',429,842,15,dim,550);
  label(c,'▭   16:9     ⌄       Firefly Image 4    ⌄',1344,843,15,dim,550,'right');
  box(c,1365,812,159,52,running?'#434359':action,27);
  label(c,running?'生成中　'+round(v*100)+'%':b>6.8?'✦   再生成':'✦   生成',1444,839,17,white,700,'center');
  if(running){box(c,422,874,1100*v,4,'#a794ff',4);}
}

function surface(w:number,h:number){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')!;
}
const thumbs:C[]=[];
let chrome:C|undefined, active=-1;
function prepare(i:number,a:RenderInput){
  if(active===i)return;
  active=i;
  chrome??=surface(1600,900);ui(chrome,i);
  for(let j=0;j<4;j++){
    const d=thumbs[j]??=surface(608,342);
    d.save();d.scale(608/960,608/960);
    art[i]!(d,j,9.25,a);d.restore();
  }
  chrome.drawImage(thumbs[(choice[i]!+2)%4]!.canvas,111,643,96,54);
}
const px=(j:number)=>394+586*(j%2);
const py=(j:number)=>77+328*floor(j/2);
const tw=568,th=tw*9/16;

function preview(c:C,j:number,b:number,a:RenderInput){
  const x=px(j),y=py(j),t=ramp(b,3.1+j*.33,5.65+j*.38);
  c.save();c.beginPath();c.roundRect(x,y,tw,th,11);c.clip();
  if(b>=3&&t<1){
    c.fillStyle=gradient(c,x+90*cos(b),y,tw,th);c.fillRect(x,y,tw,th);
    c.save();
    c.globalCompositeOperation='screen';
    for(let k=0;k<6;k++){
      const u=x+tw*(.5+.42*sin(b*1.9+j+k)),v=y+th*(.5+.44*cos(k*3-b*1.54));
      const spot=fade(c.createRadialGradient(u,v,1,u,v,206),k%2?'#38adffe7':'#ff8171af','#ff005500');
      c.fillStyle=spot;c.fillRect(u-208,v-208,416,416);
    }
    c.restore();
    c.globalAlpha=t;
  }
  if(b<3){
    // A single reference spans all four panes. Generating splits it into
    // independent interpretations without changing the position of the grid.
    const zoom=1.11-.11*ramp(b,0,2.75)+.016*a.bass;
    const ref=thumbs[(choice[active]!+2)%4]!.canvas;
    const w=ref.width/zoom,h=ref.height/zoom;
    c.drawImage(ref,(ref.width-w)/2+(j%2)*w/2,(ref.height-h)/2+floor(j/2)*h/2,w/2,h/2,x,y,tw,th);
  }else c.drawImage(thumbs[j]!.canvas,x,y,tw,th);
  c.globalAlpha=1;
  applyArtwork(c,x,y,tw,th);
  if(b>=3&&t<1){
    c.beginPath();c.arc(x+284,y+160,19,b*6,b*6+TAU*.7);c.lineWidth=3;c.strokeStyle=white;c.stroke();
  }
  c.restore();
}

export function drawFireflyFile(c:C,i:number,b:number,a:RenderInput):void {
  prepare(i,a);
  c.save();c.drawImage(chrome!.canvas,0,0);
  compose(c,i,b);
  const j=choice[i]!, hover=ramp(b,6.75,8.62);
  const open=ramp(b,9.25,10.75)-ramp(b,14.8,16);
  const full=ramp(b,11.5,12.82)-ramp(b,14,14.8);
  if(open<1)for(let k=0;k<4;k++)if(k!==j||open===0)preview(c,k,b,a);
  if(open>0){
    const w=tw+(1152-tw)*open+448*full,h=w*9/16;
    const x=(px(j)+(398-px(j))*open)*(1-full);
    const y=(py(j)+(77-py(j))*open)*(1-full);
    c.save();c.beginPath();c.roundRect(x,y,w,h,11*(1-full));c.clip();
    c.save();c.translate(x,y);c.scale(w/960,w/960);
    art[i]!(c,j,b,a);
    c.restore();applyArtwork(c,x,y,w,h);c.restore();
  }else{
    if(hover>.93){
      c.strokeStyle='#a49aff';c.lineWidth=3;
      c.beginPath();c.roundRect(px(j)-3,py(j)-3,tw+6,th+6,13);c.stroke();
      box(c,px(j)+tw-126,py(j)+th-54,110,39,'#141415ed',21);
      label(c,'✓　採用',px(j)+tw-71,py(j)+th-34,15,white,700,'center');
      const top=py(j)+(i===2?57:13);
      box(c,px(j)+tw-106,top,91,36,'#171719de',18);
      label(c,'♡　↓　⋯',px(j)+tw-60,top+18,17,white,700,'center');
    }
    const aim=ramp(b,.1,2.88);
    const x=737+710*aim+hover*(px(j)+tw-71-1447),y=823+16*aim+hover*(py(j)+th-34-839)-62*sin(hover*Math.PI);
    cursor(c,x,y,(b>2.84&&b<3.18)||b>9);
  }
  c.restore();
}
