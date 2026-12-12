import type { RenderInput } from '../../types';
import { box, cursor, dot, label } from './desk';
import { bounds, figBoard, remote, type FigFile } from './figma';
import { ease, gothic, grotesk, mincho, imprint } from '../press/composition';
import { doll } from './raster';
import { pizza, hishi, sakura } from './mochi';

type C=CanvasRenderingContext2D;
const {sin,cos,PI,floor}=Math;
const tau=2*PI,ink='#101019',paper='#fff5db',red='#fb392b',blue='#098ffd',violet='#9950ff';
const step=(b:number,x:number,y:number)=>ease((b-x)/(y-x));
const sans='900 150px '+grotesk;
export const figmaFiles=[
  ['試聴中','プレーヤーからレコードが飛び出し、音の溝が試聴画面を埋める。'],
  ['終電を延ばす','経路検索の路線をつまんで、始発まで延長する。'],
  ['花見の宿','山あいの宿の予約画面。カレンダーの日付が三月三日に染まる。'],
  ['押せないボタン','クリックで状態が伝染。最後の一つだけ逃げ続ける。'],
  ['雛壇マスター','親コンポーネントを差し替えると雛壇の全員が女雛になる。'],
] as const;
const files:FigFile[]=[
  {title:'NEEDLE',pages:['試聴中','アルバム','アイコン'],layers:['Phone / 01','ジャケット','盤面','レーベル','曲名','再生時間','シークバー','再生コントロール','音量','ステータスバー'],size:[332,666],swatch:'C8FB31'},
  {title:'夜間鉄道',pages:['経路検索','終電案内','駅一覧'],layers:['路線図','桃色線','弥生駅','上巳駅','山の手線','雛見線','白酒駅','桃源駅','現在地','到着時刻'],size:[974,638],swatch:'ED2B31'},
  {title:'山荘 弥生',pages:['宿泊予約','お部屋','季節の便り'],layers:['Desktop','メインビジュアル','朝霧','桃の枝','空室照会','日付','大人','お子さま','宿泊日数','予約ボタン'],size:[948,640],swatch:'89442A'},
  {title:'押すな',pages:['状態一覧','仕様','色見本'],layers:['Button','状態 = 通常','文字','塗り','状態 = 押下','文字','塗り','状態 = 無効','文字','塗り'],size:[918,600],swatch:'FD4928'},
  {title:'御殿飾り',pages:['インスタンス','衣装','小道具'],layers:['ひな壇','女雛 / 親','緋毛氈','内裏雛','三人官女','五人囃子','随身','仕丁','金屏風','菱餅'],size:[926,654],swatch:'F43135'},
  {title:'OKACHI DOMINO',pages:['ご注文','ご注文完了','店舗一覧'],layers:['Web / 注文','菱餅ピザ','チーズ','桜餅','菱餅','枚数を選ぶ','マイナス','プラス','お会計','注文ボタン','レシート'],size:[972,648],swatch:'F83628'},
];

function seg(c:C,x:number,y:number,u:number,v:number,col:string,w=1) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke();
}
function crop(c:C,x:number,y:number,w:number,h:number,r=0){
  c.beginPath();c.roundRect(x,y,w,h,r);c.clip();
}
function disc(c:C,x:number,y:number,r:number,t:number,col:string){
  c.save();c.translate(x,y);c.rotate(t);c.scale(r/130,r/130);
  dot(c,0,0,130,ink);
  for(let k=0;k<24;k++){
    c.beginPath();c.arc(0,0,54+3.1*k,0,tau);
    c.strokeStyle=k%5?'#41414a':'#767381';c.lineWidth=.95;c.stroke();
  }
  for(let k=0;k<2;k++){
    c.rotate(PI);c.beginPath();c.moveTo(0,0);c.arc(0,0,129,.31,.84);
    c.fillStyle='#ffffff24';c.fill();
  }
  dot(c,0,0,49,col);
  imprint(c,'33',sans,-26,-33,52,22,ink);label(c,'NEEDLE',0,22,11,ink,900,'center');
  dot(c,0,0,6,ink);dot(c,0,0,3,paper);c.restore();
}
const sleeves=['#ff5b2e','#d5f931','#94baff'];
function player(c:C,b:number,a:RenderInput) {
  const scratch=step(b,5,9)-step(b,12,15);
  for(let j=-1;j<=1;j++){
    c.save();c.translate(774+j*365,435);c.rotate(j*scratch*.14);
    const color=sleeves[j+1]!;
    label(c,'#  0'+(j+2)+'   /   NOW PLAYING',-162,-350,14,'#acb3c8',600);
    box(c,-166,-333,332,666,'#24242a',29);
    label(c,'9:41',-137,-307,13,'white',700);box(c,-47,-317,94,23,'#000',19);
    label(c,'◼ ◼ ▰',135,-307,11,'white',600,'right');
    label(c,'⌄',-134,-271,22);label(c,'N E E D L E',0,-265,14,color,800,'center');label(c,'•••',116,-265,16);
    box(c,-145,-232,290,290,color,3);
    for(let k=0;k<7;k++)seg(c,-141,-220+k*23,139,-63+k*20,ink,4);
    disc(c,0,-87,128+6*a.beatPulse,b*1.12+j,color);
    label(c,['白酒ソーダ','桃源郷 03','五人囃子'][j+1]!,-142,99,28,'white',750);
    label(c,'YAYOI    /    SIDE '+(j+2),-141,130,14,'#bcbdc6',500);
    label(c,'♡',136,109,28,color,500,'right');
    const p=b/16;
    box(c,-142,164,284,4,'#55555b');box(c,-142,164,284*p,4,color);dot(c,-142+284*p,166,7,color);
    label(c,'0:0'+floor(b*.46875),-140,186,11); label(c,'0:08',139,186,11,'white',500,'right');
    label(c,'◀◀',-93,228,18,'white',600,'center');label(c,'▶▶',93,228,18,'white',600,'center');
    dot(c,0,228,32,color);box(c,-9,216,6,24,ink);box(c,3,216,6,24,ink);
    for(let k=0;k<54;k++) {
      const h=3+17*(.5+.5*cos(k*2.83+b*4.4))*(.6+.5*a.bass);
      box(c,-135+5*k,289-h/2,3,h,color);
    }
    box(c,-50,316,100,4,'white',8);c.restore();
  }
  if(scratch>0){
    c.save();c.translate(774,348);c.scale(scratch,scratch);
    for(let k=0;k<20;k++){
      const t=k*tau/20+b*.47;
      const r=205+240*(k%2)+60*a.bass;
      disc(c,cos(t)*r,sin(t)*r,95,k+b,sleeves[k%3]!);
    }
    disc(c,0,0,255+30*a.beatPulse,-b*1.3,'#d5f931');c.restore();
  }
  cursor(c,632+284*b/16,601-264*scratch,b>4&&b<11.9);
}

const routes=[
  [[-30,138],[106,138],[220,252],[430,252],[534,356],[713,356],[1004,65]],
  [[-40,480],[87,353],[534,353],[700,519],[1012,519]],
  [[176,602],[326,452],[326,175],[467,34]],
  [[-12,554],[180,554],[490,244],[727,244],[840,131],[1000,131]],
  [[515,610],[603,522],[603,198],[660,141],[660,32]],
];
function network(c:C,b:number,a:RenderInput) {
  const drag=step(b,2,9), warp=step(b,7,12)*(1-step(b,13,16));
  const colors=['#1440ef','#ff4428','#fca901','#54bc83','#db48a6'];
  const x=287,y=113;
  bounds(c,x,y,974,638,blue,'#　終電検索　／　路線図');
  c.save();c.translate(x,y);crop(c,0,0,974,638);
  box(c,0,0,974,638,'#fffdf4');
  for(let i=0;i<40;i++){
    seg(c,0,i*25,974,i*25,'#eae7dc');
    seg(c,i*25,0,i*25,638,'#eae7dc');
  }
  c.save();crop(c,0,82,974,473);c.translate(487,324);c.rotate(warp*PI*.5);c.scale(1+.46*warp,1+.46*warp);c.translate(-487,-324);
  const bend=(x:number,y:number)=>[x+warp*60*cos(y*.014+b),y+warp*(84+43*a.bass)*sin(x*.015+b)] as const;
  c.lineJoin='round';c.lineCap='round';
  for(let j=4;j>=0;j--){
    const route=routes[j]!;
    const path=new Path2D();
    for(let k=1;k<route.length;k++){
      const from=route[k-1]!,to=route[k]!;
      for(let l=0;l<=18;l++){
        const t=l/18;
        path.lineTo(...bend(from[0]!*(1-t)+to[0]!*t,from[1]!*(1-t)+to[1]!*t));
      }
    }
    c.strokeStyle=colors[j]!;c.lineWidth=j===0?16:11;c.stroke(path);
    route.forEach(([x,y],k)=>{
      const [u,v]=bend(x!,y!);
      dot(c,u,v,11,ink); dot(c,u,v,7,'white');
      if(!j||k===1||k===3){
        const name=[['西口','白酒','弥生','雛見','上巳','桃源','終点'],['北野','扇町','東口','菱餅'],['北口','三月','新庄','御所'],['中野','吉野','市役所','右京'],['前川','朝日','左京','花川']][j]![k];
        if(name) label(c,name,u+7,v-27,20,ink,700);
      }
    });
  }
  const length=60+575*drag;
  const target=bend(220+length,252);
  const pivot=bend(220,252);
  seg(c,...pivot,...target,red,14);
  dot(c,...pivot,13,ink);dot(c,...pivot,8,paper);
  dot(c,...target,25+8*a.beatPulse,'#f43b2b44');dot(c,...target,15,red);dot(c,...target,8,'white');
  if(b<8)cursor(c,...target,b>2);
  c.restore();
  box(c,0,0,974,82,ink);label(c,'夜間鉄道',26,41,29,paper,800);
  label(c,'乗換案内　　時刻表　　遅延情報',945,41,17,'#fff',500,'right');
  box(c,0,555,974,83,'#ffdc39');
  const mins=Math.round(88+drag*215);
  label(c,'23:58　弥生　→　'+String((23+floor(mins/60))%24).padStart(2,'0')+':'+String(mins%60).padStart(2,'0')+'　桃源',24,597,28,ink,800);
  box(c,729,569,224,55,ink,8);label(c,b<8?'終電を延ばす':'始発になりました',841,596,21,paper,700,'center');
  c.restore();
}

function inn(c:C,b:number,a:RenderInput) {
  const x=300,y=109;
  bounds(c,x,y,948,640,blue,'#　山荘 弥生　／　空室照会');
  c.save();c.translate(x,y);crop(c,0,0,948,640);
  box(c,0,0,948,640,'#f8f3e9');
  const day=step(b,0,8),moon=step(b,10,15);
  c.save();crop(c,0,0,508,640);
  const wash=c.createLinearGradient(0,0,0,520);
  wash.addColorStop(0,'#f9c19a');wash.addColorStop(.7,'#fff2cb');wash.addColorStop(1,'#ffab81');
  c.fillStyle=wash;c.fillRect(0,0,508,640);
  dot(c,180,377-205*day,86+5*a.beatPulse,'#d73c28');
  for(let k=0;k<8;k++){
    c.beginPath();c.moveTo(0,640);
    for(let j=0;j<=510;j+=3) {
      const t=j+19*b/(9-k);
      c.lineTo(j,347+32*k+57*sin(t*.009+3*k)+18*cos(t*.026+k)+5*sin(t*.1+k)+2*cos(t*.36));
    }
    c.lineTo(510,640);c.fillStyle=['#e3b497','#bf928e','#9c7069','#635861','#394449','#1e3035','#16252d','#0c1719'][k]!;c.fill();
  }
  for(let k=0;k<45;k++){
    const t=(b*.11+k*.618)%1,xx=(k*135%509)+42*cos(t*4+k);
    c.save();c.translate(xx,677*t);c.rotate(9*t+k);c.scale(.75,.4);
    dot(c,0,0,4+k%9,'#ffd6d5');c.restore();
  }
  imprint(c,'山荘 弥生','500 126px '+mincho,52,552,227,46,paper);
  label(c,'Y A Y O I',465,586,14,paper,600,'right');
  c.restore();
  label(c,'お部屋　　 お料理　　 交通案内　　 ご予約',726,52,15,'#463527',500,'center');
  seg(c,548,91,905,91,'#ab9687');
  imprint(c,'春を泊める。','500 96px '+mincho,548,134,299,50,'#33271f');
  label(c,'三月　　　空 室 カ レ ン ダ ー',551,229,17,'#6d4e38',550);
  for(let k=0;k<35;k++){
    const x=575+k%7*51,y=278+floor(k/7)*50;
    const u=step(b,3.8+k*.17,4.3+k*.17);
    const pix=1-.93*sin(PI*u);
    c.save();c.translate(x,y);c.scale(1,pix);
    if(u>.5 || k===2)dot(c,0,0,20,moon>.5?'#202627':'#bd3f2b');
    if(k<31||u>.5)label(c,String(u>.5?3:k+1),0,0,19,u>.5||k===2?paper:ink,500,'center');
    c.restore();
  }
  box(c,548,531,356,63,moon>.5?'#232721':'#89442a');
  label(c,moon>.5?'満 室 御 礼':'空 室 を さ が す',726,562,19,paper,500,'center');
  cursor(c,677+108*day,279+280*step(b,3,9),b>9&&b<11);
  c.restore();
}

function buttons(c:C,b:number,a:RenderInput){
  const x=315,y=128;
  bounds(c,x,y,918,600,violet,'❖　Button　／　状態一覧');
  box(c,x,y,918,600,ink);
  const t=step(b,1,8);
  let lastX=0,lastY=0;
  for(let j=0;j<20;j++){
    const col=j%4,row=floor(j/4),p=step(b,1+row*.95+col*.52,2+row*.95+col*.52);
    const last=j===19;
    const jump=step(b,7,8);
    const cx=x+123+col*224-(last?jump*(392+272*cos(PI*floor(b))):0);
    const cy=y+68+row*116-(last?jump*(250+176*sin(PI*floor(b)/2)):0);
    c.save();c.translate(cx,cy);
    if(last){lastX=cx;lastY=cy;}
    const r=last?1:1-.88*sin(p*PI);
    const pr=last?1+.12*a.beatPulse:1;
    c.scale(pr,r*pr);
    const on=p>.5&&!last;
    const color=last?'#e9ff61':on?'#33333a':(col+row)%2?'#ef5b27':'#b39aff';
    box(c,-106,-52,212,104,color,52);
    if(last)label(c,'押すな',0,0,37,ink,850,'center');
    else imprint(c,on?'済':'押', '900 82px '+gothic,-34,-34,68,68,on?'#817d84':ink);
    c.restore();
  }
  const frac=b%1,run=1-step(frac,0,.84);
  if(b<7)cursor(c,x+119+t*662,y+66+462*t,frac<.24);
  else cursor(c,lastX+131*run,lastY+61*run,frac>.84);
  if(b>11.5)remote(c,622+210*sin(b),340+155*cos(b),3,1.4,0,true);
}

function variants(c:C,b:number,a:RenderInput){
  const x=311,y=101;
  box(c,x,y,926,654,'#271430');
  bounds(c,x,y,926,654,violet,'❖　御殿飾り　／　15 インスタンス');
  let n=0;
  for(const [row,count] of [2,3,5,2,3].entries()){
    const yy=y+88+127*row;
    box(c,x+28,yy+43,870,15,row%2?'#bf184e':'#f73a3e');
    box(c,x+28,yy+43,870,2,'#ffbc63');
    for(let j=0;j<count;j++,n++){
      const xx=774+(j-(count-1)/2)*166;
      const r=step(b,2+n*.48,2.58+n*.48);
      const scale=.18+.018*sin(6*b-n)+.01*a.beatPulse;
      c.save();c.translate(xx,yy);c.scale(1-.89*sin(PI*r),1);
      if(r>.5){
        if(n!==0)doll(c,0,-315*scale,scale,.5+.5*step(b,10,12));
      }
      else {
        c.rotate(PI/4);
        for(let z=0;z<4;z++)box(c,z%2*43-40,floor(z/2)*43-40,36,36,'#be7dff',3);
      }
      c.restore();
    }
  }
  const breakAway=step(b,11,14);
  const m=.18+.81*breakAway,swap=step(b,2,2.58);
  const xx=691+83*breakAway,yy=189+226*breakAway;
  if(swap>.5) {
    c.save();c.translate(xx,yy);c.scale(1-.89*sin(PI*swap),1);
    doll(c,0,-m*315,m,1);c.restore();
  }
  if(b<13){
    c.setLineDash([9,6]);bounds(c,xx-m*330,yy-m*315,m*660,m*630,violet,'');c.setLineDash([]);
    remote(c,xx+53,yy+38,2,1,0,true);
  }else{
    box(c,541,682,466,60,'#17141c',12);
    label(c,'インスタンスを切り離しました',774,712,22,'#fff',550,'center');
  }
}

// The printer can release thirty-three slips in under two seconds. Bake each
// number on its first appearance so the barcode and type travel together.
const tickets:HTMLCanvasElement[]=[];
function ticket(n:number,navy:string,tomato:string,cream:string) {
  if(tickets[n])return tickets[n]!;
  const el=document.createElement('canvas');el.width=168;el.height=232;
  const c=el.getContext('2d')!;
  c.translate(80,113);
  box(c,-76,-107,156,222,'#160c3044');
  box(c,-78,-111,156,222,cream);
  label(c,'OKACHI',0,-77,26,navy,900,'center');
  imprint(c,String(n+1).padStart(2,'0'),sans,-59,-39,118,79,tomato);
  for(let k=0;k<29;k++)box(c,-59+4*k,61,k%3===0?3:1,25,navy);
  tickets[n]=el;
  return el;
}
function order(c:C,b:number,a:RenderInput) {
  const navy='#172a85', tomato='#ed3229', cream='#fff7df', yellow='#ffe538';
  const total=1+Math.round(32*step(b,2,8));
  const price='¥'+(total*1500).toLocaleString('en-US');
  const add=step(b,.25,1.9), pay=step(b,8,9.6), confirm=step(b,10,10.7);
  bounds(c,288,105,972,648,blue,'#　OKACHI DOMINO CLUB　／　ご注文');
  c.save();c.translate(288,105);crop(c,0,0,972,648);
  box(c,0,0,972,648,cream);
  box(c,0,0,972,67,navy);
  c.save();c.translate(38,34);c.rotate(-.4);
  box(c,-12,-22,24,44,cream,4);
  box(c,-11,-1,22,2,navy);
  for(const j of [-1,1]){
    dot(c,0,j*11,2.7,tomato);
    dot(c,-6,j*11-6,2.7,tomato);
    dot(c,6,j*11+6,2.7,tomato);
  }
  c.restore();
  imprint(c,'OKACHI DOMINO CLUB',sans,70,21,326,25,cream);
  label(c,'メニュー　　　店舗を探す　　　ご注文履歴',941,34,15,cream,650,'right');
  box(c,0,67,508,581,tomato);
  for(let j=0;j<2;j++)for(let k=0;k<24;k++){
    if(k%2===j)box(c,22*k,67+j*22,22,22,cream);
    else box(c,22*k,604+j*22,22,22,cream);
  }
  box(c,508,67,21,581,cream);
  c.save();c.translate(255,357);c.rotate(b*.27+.47*step(b,2,8));
  dot(c,1,9,208+5*a.bass,'#89162f');
  pizza(c,0,0,425+10*a.bass,.65*(step(b,.2,1.6)-step(b,2,3)));
  c.restore();
  c.save();c.translate(98,193);c.rotate(-.26);
  dot(c,0,0,64,navy);dot(c,0,0,60,yellow);
  label(c,'3 / 3',0,-14,29,navy,900,'center');
  label(c,'当日限定',0,18,16,navy,850,'center');
  c.restore();
  const left=545;
  label(c,'SPRING SPECIAL    /    期間限定',left,115,15,tomato,800);
  imprint(c,'菱餅ピザ','900 130px '+gothic,left,146,301,69,navy);
  label(c,'M サイズ  25 cm　／　8 カット',left,251,18,navy,650);
  label(c,'¥1,500',934,251,24,navy,850,'right');
  seg(c,left,282,934,282,navy,2);
  hishi(c,579,330,64);sakura(c,774,330,59);
  label(c,'菱餅',624,329,20,navy,750);
  label(c,'桜餅',819,329,20,navy,750);
  seg(c,left,378,934,378,navy,2);
  label(c,'枚数',left,435,24,navy,750);
  dot(c,732,434,23,navy);label(c,'−',732,434,28,cream,650,'center');
  label(c,String(total),818,435,45,navy,900,'center');
  const held=b>=2&&b<8;
  dot(c,906,434,held?27+4*a.beatPulse:27,held?tomato:navy);
  label(c,'＋',906,434,25,cream,750,'center');
  seg(c,left,487,934,487,navy,2);
  box(c,left,527,389,79,navy,39);
  const press=6*(step(b,9.5,9.7)-step(b,9.9,10));
  box(c,left,521+press,389,79,tomato,39);
  label(c,'注文する',576,560+press,24,cream,800);
  label(c,price+'  →',900,560+press,25,cream,800,'right');
  if(!confirm)cursor(c,321+585*add-144*pay,317+117*add+127*pay,held||press>1);
  if(confirm>0){
    c.save();c.globalAlpha=confirm*.68;box(c,0,0,972,648,navy);c.restore();
    // The printer keeps spitting out one slip per pie.
    const count=Math.min(33,1+floor((b-10)*8));
    for(let j=0;j<count;j++){
      const n=step(b,10+j*.115,10.45+j*.115);
      const angle=j*2.4;
      c.save();c.translate(486+320*n*cos(angle),754+(243*sin(angle)-433)*n);
      c.rotate(.6*sin(angle));
      c.drawImage(ticket(j,navy,tomato,cream),-80,-113);
      c.restore();
    }
    c.save();c.translate(486,325);c.scale(confirm,confirm);c.rotate(-.08);
    box(c,-253,-102,514,220,navy,20);box(c,-257,-111,514,220,yellow,20);
    label(c,'OKACHI DOMINO CLUB',0,-67,21,navy,900,'center');
    imprint(c,'33 枚、承りました','900 120px '+gothic,-222,-27,444,60,tomato);
    label(c,'お受け取り　　御徒町店　／　注文番号 0303',0,72,17,navy,750,'center');
    c.restore();
  }
  c.restore();
}

export function drawFigmaFile(c:C,i:number,b:number,a:RenderInput):void {
  const draw=[player,network,inn,buttons,variants,order][i]!;
  figBoard(c,i===0?2:i===3?1:0,b,()=>draw(c,b,a),files[i]!);
}
