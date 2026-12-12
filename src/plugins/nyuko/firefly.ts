import {mark} from './marks';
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
  'OKACHI DOMINO CLUB　桜餅と菱餅が宇宙を漂うピザの惑星。レコード広告。',
  'ひな壇を地層のように積んで。手でちぎった色紙。屏風とお人形、重なる影。',
  'ぼんぼりを月まで飛ばして。夜の湖、満月、きらきらした水面。絵本の挿絵。'
];
const styles=['Blown glass','Woodblock print','Doodle','Liquid metal','Underwater','Space advertising','Layered paper','Storybook'];
const choice=[1,2,3,0,1,2,1,0];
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
function ui(c:C,i:number,style=styles[i]!){
  const txt=(s:string,x:number,y:number,col=white,w=450,size=12.5)=>label(c,s,x,y,size,col,w);
  const arrow=(x:number,y:number)=>points(c,[x,y,x+4,y+4,x+8,y],dim,1.2);
  box(c,0,0,1600,900,'#161618');
  box(c,0,0,1600,60,'#222224');box(c,0,59,1600,1,border);
  for(let j=0;j<3;j++)box(c,21,24+j*5,16,1.4,white);
  mark(c,10,73,30,32,gradient(c,56,14,32,32));
  txt('Home',630,31,dim);txt('Create',701,31);txt('Explore',778,31,dim);txt('Files',862,31,dim);
  box(c,700,57,40,2,white);
  txt('Give feedback',1327,31,dim);txt('?',1456,30,white,500,14);
  c.strokeStyle=dim;c.lineWidth=1.4;c.beginPath();c.arc(1460,30,9,0,TAU);c.stroke();
  for(let j=0;j<9;j++)dot(c,1498+j%3*5,25+floor(j/3)*5,1.45,white);
  dot(c,1551,30,15,'#fea0ba');label(c,'桃',1551,31,13,'#490831',550,'center');
  box(c,0,60,77,840,'#202022');box(c,77,60,267,840,'#29292b');
  box(c,343,60,1,840,border);box(c,76,60,1,840,border);
  ['Image','Video','Edit','Audio','Text','History'].forEach((text,j)=>{
    const y=j===5?833:99+74*j;
    if(!j)box(c,10,y-21,56,59,'#394271',10);
    icon(c,38,y,j,j?dim:white);
    label(c,text,38,y+23,11,j?dim:white,480,'center');
  });
  txt('General settings',97,93,white,590,14);
  txt('Reset all',273,93,'#a8b6ff',500,12);
  const menu=(name:string,v:string,y:number)=>{
    txt(name,97,y,dim,450,12);box(c,97,y+16,226,35,border,6);box(c,98,y+17,224,33,'#202022',5);
    txt(v,110,y+34);arrow(301,y+32);
  };
  menu('Model','Image 4',131);
  box(c,212,156,36,17,'#3957df',4);txt('NEW',218,165,white,600,10);
  menu('Aspect ratio','▭    Widescreen (16:9)',211);
  box(c,97,283,226,1,border);
  txt('Content type',97,308,white,560,13.5);
  txt('Auto',251,308,dim,450,12);box(c,289,300,32,16,'#606064',13);dot(c,298,308,6,white);
  const photo=i===0||i===4;
  for(let j=0;j<2;j++){
    const active=Number(photo)===j;
    box(c,97+j*116,332,109,37,active?'#424d80':border,7);
    c.save();c.translate(127+j*116,350);c.scale(.7,.7);icon(c,0,0,j?0:2);c.restore();
    label(c,j?'Photo':'Art',162+j*116,351,12.5,active?'#dddfff':white,500,'center');
  }
  box(c,97,390,226,1,border);
  txt('Visual intensity',97,416,white,550,13);txt('72',303,416,dim);
  box(c,99,443,221,3,'#59595e');box(c,99,443,159,3,'#8ea2ff');dot(c,258,445,6,white);
  box(c,97,474,226,1,border);txt('Composition',97,498,white,560,13.5);arrow(308,496);
  box(c,97,523,226,1,border);
  txt('Styles',97,550,white,560,13.5);points(c,[308,553,312,549,316,553],dim,1.2);
  txt('Reference image',97,580,dim,450,12);
  c.save();c.setLineDash([4,4]);c.strokeStyle='#66666a';c.strokeRect(99,599,222,76);c.restore();
  txt('Replace',222,636,white,460,12);txt('×',298,636,dim,400,16);
  txt('Strength',97,699,dim,450,12);box(c,174,697,148,3,'#59595e');box(c,174,697,90,3,'#8ea2ff');dot(c,264,699,5,white);
  txt('Effects',97,741,white,560,13.5);txt('View all',278,741,'#a8b6ff',450,12);
  box(c,97,762,226,31,'#3e4672',16);
  txt('✦    '+style,111,778);txt('×',297,778,white,450,16);
  box(c,97,816,226,1,border);txt('Color and tone',97,839,white,560,13);arrow(308,837);
  box(c,97,861,226,1,border);txt('Lighting',97,883,white,560,13);arrow(308,881);
}
function compose(c:C,i:number,b:number,style=styles[i]!,prompt=prompts[i]!){
  const running=b>=3&&b<6.8;
  const v=ramp(b,3,6.8);
  c.fillStyle=gradient(c,398,750,1100,120);
  c.beginPath();c.roundRect(400,743,1148,136,18);c.fill();
  box(c,401.5,744.5,1145,133,'#262629',17);
  const text=prompt.slice(0,round(prompt.length*ramp(b,0,2.6)));
  label(c,text||'Describe the image you want to generate',424,782,17,text?white:dim,440);
  if(b<2.7&&floor(b*5)%2===0)box(c,425+c.measureText(text).width,771,1.5,22,white);
  box(c,422,821,85,33,'#38383d',17);label(c,'+   Add',444,838,13,white,450);
  box(c,516,821,178,33,'#38383d',17);label(c,'✦   '+style,531,838,12.5,white,450);
  label(c,'×',670,838,15,dim);
  label(c,'▭   16:9     ⌄       Image 4    ⌄',1367,838,13,dim,450,'right');
  box(c,1390,817,138,42,running?'#434359':action,23);
  label(c,running?'Generating  '+round(v*100)+'%':b>6.8?'✦   Generate again':'✦   Generate',1459,839,13.5,white,560,'center');
  if(running)box(c,422,875,1100*v,3,'#a794ff',3);
}

function surface(w:number,h:number){
  const el=document.createElement('canvas');el.width=w;el.height=h;return el.getContext('2d')!;
}
const thumbs:C[]=[];
let chrome:C|undefined, active=-1;
export function nightGeneration(c:C,i:number,b:number,style:string,prompt:string,paint:(ctx:C)=>void){
  const changed=active!==i+8;
  if(changed){
    active=i+8;
    chrome??=surface(1600,900);
    ui(chrome,i,style);
  }
  c.save();c.drawImage(chrome!.canvas,0,0);
  compose(c,i,b*.5,style,prompt);
  const open=ramp(b,24,29)-ramp(b,47,51);
  const x=398*(1-open),y=77*(1-open),w=1152+448*open,h=w*9/16;
  c.save();c.beginPath();c.roundRect(x,y,w,h,11*(1-open));c.clip();
  c.save();c.translate(x,y);c.scale(w/960,w/960);
  paint(c);
  c.restore();
  // Keep an unprinted reference chip outside the effect boundary.
  if(changed)chrome!.drawImage(c.canvas,x,y,w,h,111,610,96,54);
  applyArtwork(c,x,y,w,h);
  c.restore();
  if(changed&&open===0)c.drawImage(chrome!.canvas,111,610,96,54,111,610,96,54);
  if(b<6.5){
    const approach=ramp(b,0,5.9);
    cursor(c,443+1004*approach,782+56*approach-42*sin(approach*Math.PI),b>5.79);
  }
  c.restore();
}
function prepare(i:number,a:RenderInput){
  if(active===i)return;
  active=i;
  chrome??=surface(1600,900);ui(chrome,i);
  for(let j=0;j<4;j++){
    const d=thumbs[j]??=surface(608,342);
    d.save();d.scale(608/960,608/960);
    art[i]!(d,j,9.25,a);d.restore();
  }
  chrome.drawImage(thumbs[(choice[i]!+2)%4]!.canvas,111,610,96,54);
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
      label(c,'✓   Select',px(j)+tw-71,py(j)+th-34,13,white,500,'center');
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
