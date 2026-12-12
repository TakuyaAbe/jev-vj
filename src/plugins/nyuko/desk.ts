// All coordinates are in the 1600 × 900 projection. The mock tools are drawn
// straight to the canvas. They have no access to the viewer's OS or files.
import { doll } from './portrait';

type C = CanvasRenderingContext2D;
export type App = 'raster' | 'vector' | 'layout';
const charcoal = '#29292c', surface = '#424245', fg = '#eeeeee', muted = '#b8b8bc';
const blue = '#77adfa';
const swatches = [
  '#ff306b','#ff6223','#ffb900','#ffdc94','#ffefcf','#eeabca','#be2344','#692227',
  '#192278','#005ce6','#008bde','#00cdeb','#20dfa6','#a5e864','#fbff5e','#fffcf2',
  '#ede4f1','#caacf8','#a44fff','#57219d','#323464','#252436','#13131b','#090909',
];
export function box(c:C, x:number, y:number, w:number, h:number, fill:string, r=0) {
  c.fillStyle=fill;
  if (!r) return c.fillRect(x,y,w,h);
  c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
}
export function label(c:C, str:string, x:number, y:number, size=14, color=fg, weight=450, align:CanvasTextAlign='left') {
  c.fillStyle=color;
  c.font=weight+' '+size+'px -apple-system, BlinkMacSystemFont, "Helvetica Neue","Hiragino Sans", "Yu Gothic", sans-serif';
  c.textBaseline='middle'; c.textAlign=align;
  c.fillText(str,x,y);
}
export function dot(c:C, x:number,y:number,r:number,color:string) {
  c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
}
function rule(c:C,x:number,y:number,w:number) {
  box(c,x,y,w,1,'#202023'); box(c,x,y+1,w,1,'#525254');
}
const pointer = new Path2D('M0 0 L0 34 L8.8 25.4 L15 40 L22 37 L15.4 22.7 L28 22.7 Z');
export function cursor(c:C,x:number,y:number,down=false) {
  c.save(); c.translate(x,y);
  c.globalAlpha=1; c.globalCompositeOperation='source-over'; c.setLineDash([]);
  if (down) {
    c.strokeStyle='#68adff'; c.lineWidth=2.5;
    c.beginPath(); c.arc(0,0,18,0,Math.PI*2); c.stroke();
    c.scale(.88,.88);
  }
  c.fillStyle='white'; c.strokeStyle='#121214'; c.lineWidth=3; c.lineJoin='round';
  c.shadowBlur=4; c.shadowColor='#0009'; c.shadowOffsetY=2; c.stroke(pointer);
  c.shadowColor='transparent'; c.fill(pointer);
  c.restore();
}
const glyphs = [
  'M3 1V22L10 16L15 26L19 24L14 14H23Z',
  'M4 4H24V23H4ZM4 4L24 23M24 4L4 23',
  'M7 2V21H26M2 7H21V26M4 24L24 4',
  'M1 26L7 10L19 5L24 10L18 22ZM1 26L11 16M10 14a2 2 0 1 1 4 0a2 2 0 1 1 -4 0ZM18 2L27 11',
  'M4 8V3H24V8M14 3V25M8 25H20M12 3V25',
  'M3 15a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z',
  'M2 26C8 22 1 15 12 16L22 3Q28 0 25 6L15 19Q13 27 2 26ZM11 16L16 20',
  'M2 18L16 3L26 12L12 26H10ZM8 12L18 20M12 26H26',
  'M2 26L4 21L19 5L24 10L8 25ZM17 6L24 13M16 2L27 13',
  'M3 21L21 3L26 8L8 26H3ZM17 7L22 12M7 4L8 2M3 8H1M5 6L2 3',
  'M2 5H26V23H2ZM5 6V22M8 6V22M11 6V22M15 6V22M20 6V22',
  'M10 25L3 16Q0 9 8 14V5Q9 1 12 5V13V3Q14 -1 16 3V12V4Q19 1 20 5V14V8Q24 5 24 11V18L21 25Z',
  'M19 19L27 27M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0ZM7 12H17M12 7V17',
].map(p=>new Path2D(p));
const editor = {
  raster:{title:'暗室', color:'#74c4ff', mode:'RGB/8', ext:'psd', tools:[0,1,7,0,6], options:'自動選択     レイヤー    ⌄      ｜    変形コントロールを表示'},
  vector:{title:'作図', color:'#ffac4f', mode:'CMYK', ext:'ai', tools:[3,0,3,0,5], options:'塗り         線          1 pt    ⌄     ｜    線幅プロファイル     等幅     ⌄'},
  layout:{title:'組版', color:'#ff79ad', mode:'高品質表示', ext:'indd', tools:[4,4,4,11,0], options:'書体      ヒラギノ明朝 ProN   ⌄     W6     ⌄     ｜    66 Q     ⌄      ｜     縦組み     ⌄      ｜    約物半角'},
};
function header(c:C,x:number,y:number,names:string[]) {
  box(c,x,y,262,35,'#303033');
  let dx=x;
  names.forEach((name,i)=>{
    const width=24+14*name.length;
    if (!i) box(c,dx,y+1,width,34,surface);
    label(c,name,dx+12,y+18,13,i ? muted : fg,600);
    dx+=width;
  });
  for(let k=0;k<3;k++) box(c,x+237,y+13+k*4,14,1,muted);
}
function field(c:C,x:number,y:number,w:number,t:string) {
  box(c,x,y,w,26,charcoal,3);
  label(c,t,x+8,y+13,13);
  label(c,'⌄',x+w-17,y+10,14,muted);
}
function staticDesk(c:C,app:App,i:number,title?:string) {
  const ed=editor[app];
  box(c,0,0,1600,900,'#1d1d20');
  box(c,0,0,1600,33,'#363638');
  ['#ff6159','#ffbf30','#31c647'].forEach((col,j)=>dot(c,18+j*22,16,6.3,col));
  label(c,ed.title,98,17,15,ed.color,800);
  label(c,'ファイル　 編集　 オブジェクト　 書式　 選択　 表示　 ウィンドウ　 ヘルプ',160,17,13);
  label(c,'ワークスペース　 基本  ⌄',1570,17,13,muted,500,'right');
  box(c,0,34,1600,41,surface);
  label(c,app==='layout'?'文字':app==='raster'?'移動':'パス',16,55,14,fg,650);
  box(c,70,42,1,26,charcoal);
  label(c,ed.options,90,55,14);
  if (app==='vector') {
    box(c,123,44,21,21,'#ff3869'); box(c,187,44,21,21,fg);
    box(c,191,48,13,13,surface);
  }
  label(c,'不透明度',1182,54,13,muted,500,'right');
  field(c,1196,41,96,'100 %'); field(c,1338,41,113,'通常'); field(c,1463,41,121,'初期設定');
  box(c,51,76,1269,25,charcoal);
  box(c,51,76,480,25,'#535355');
  label(c,'×',65,88,16);
  label(c,(title??'ひなまつり_最終_修正_最終2_入稿用')+'.'+ed.ext+'  @  100%  ('+ed.mode+')  *',86,89,13,fg,500);
  label(c,'桃の花_切り抜き.psd　×',547,89,13,muted);
  box(c,0,76,49,824,surface);
  label(c,'»',24,89,15,muted,600,'center');
  c.save(); c.lineJoin='round'; c.lineCap='round';
  glyphs.forEach((path,j)=>{
    const y=108+j*41;
    if(ed.tools[i]===j) box(c,4,y-3,41,37,'#1e1e20',4);
    c.save(); c.translate(12,y+3); c.scale(.9,.9); c.lineWidth=2;
    c.strokeStyle='#e8e8eb'; c.fillStyle='#e8e8eb';
    if (!j) c.fill(path); else c.stroke(path); c.restore();
    if (j%3) label(c,'▸',40,y+29,8,muted);
  });
  c.restore();
  rule(c,4,651,40);
  box(c,18,686,27,27,fg); box(c,5,674,28,28,fg); box(c,7,676,24,24,'#161616');
  label(c,'⇄',33,674,14); label(c,'•••',24,745,18,fg,500,'center');
  box(c,51,102,1269,14,'#3d3d40'); box(c,51,116,21,744,'#3d3d40');
  for(let k=0;k<156;k++) {
    const n=k%10===0, len=n?10:k%5===0?6:3;
    const x=72+8*k;
    box(c,x,116-len,1,len,muted);
    if(n) label(c,String(10*k),x+3,108,9,fg);
    if(k<93){
      box(c,72-len,116+8*k,len,1,muted);
      if(n) label(c,String(10*k),53,122+8*k,9);
    }
  }
  box(c,50,863,1270,37,'#38383b'); field(c,61,868,106,'100 %');
  label(c,'1920 × 1080 px     350 ppi',186,882,13,muted);
  box(c,742,875,556,10,charcoal,5); box(c,898,875,240,10,'#69696c',5);
  box(c,1320,102,15,758,'#262629'); box(c,1323,284,9,313,'#69696c',5);
  box(c,1338,77,262,823,surface);
  if (app==='layout') {
    header(c,1338,77,['文字','段落','字形']);
    field(c,1353,129,231,'ヒラギノ明朝 ProN'); field(c,1353,163,231,'W6');
    ['T','↕','VA','↔','↑','%'].forEach((name,j)=>{
      const x=1354+119*(j%2),y=207+40*Math.floor(j/2);
      label(c,name,x,y+13,15,muted);
      field(c,x+26,y,84,['66 Q','82 H','自動','','0 H','100 %'][j]!);
    });
    label(c,'日本語　　⌄　　　縦中横　　禁則',1354,350,14);
    header(c,1338,377,['ページ','リンク','レイヤー']);
    label(c,'A - 親ページ',1354,446);
  } else {
    header(c,1338,77,['カラー','スウォッチ']);
    box(c,1367,148,33,33,fg); box(c,1350,131,34,34,fg); box(c,1352,133,30,30,swatches[0]!);
    const g=c.createLinearGradient(1414,0,1550,0);
    for(const [j,col] of ['#fff','#ff306b'].entries()) g.addColorStop(j,col);
    c.fillStyle=g; c.fillRect(1414,130,136,111);
    const shade=c.createLinearGradient(0,130,0,241);
    shade.addColorStop(0,'#0000'); shade.addColorStop(1,'#000');
    c.fillStyle=shade; c.fillRect(1414,130,136,111);
    for(let j=0;j<111;j++){
      c.fillStyle='hsl('+j*360/111+' 100% 50%)'; c.fillRect(1562,130+j,18,1.2);
    }
    swatches.forEach((col,j)=>box(c,1351+(j%8)*29,265+Math.floor(j/8)*26,27,24,col));
    header(c,1338,360,app==='vector'?['整列','変形','パスファインダー']:['レイヤー','チャンネル','パス']);
    if(app==='raster'){
      field(c,1350,411,102,'通常'); label(c,'不透明度',1464,424,12);
      field(c,1520,411,69,'100%');
    }
  }
  rule(c,1338,856,262);
  label(c,'＋　　 ◩　　 ◫　　 □　　 ×',1468,878,17,fg,500,'center');
  c.clearRect(72,116,1248,744);
}

// One cached frame, rebuilt on tool or document changes. No image dependencies.
let shell: HTMLCanvasElement | undefined;
let key='';
export function desk(c:C,app:App,i:number,b:number,copies:number,tracking:number,errors:number,title?:string) {
  const fileKey=app+i+(title??'');
  if(!shell || key!==fileKey){
    shell??=document.createElement('canvas');
    shell.width=2000; shell.height=1125;
    const g=shell.getContext('2d')!;
    g.scale(1.25,1.25); staticDesk(g,app,i,title); key=fileKey;
  }
  c.drawImage(shell,0,0,1600,900);
  if(app==='layout') {
    label(c,String(tracking),1507,260,13);
    let page=3+Math.floor(b/2);
    if(i===0) page=3;
    for(let j=0;j<10;j++){
      const x=1413+(j%2)*56, y=478+Math.floor(j/2)*76;
      const active=page===j+1;
      box(c,x-3,y-3,60,63,active?blue:'#28282b');
      box(c,x,y,54,57,active?'#eafffc':'#e5e2dc');
      if(j%2) dot(c,x+26,y+19,13,j%4===1?'#ff4875':'#252432');
      for(let k=0;k<8;k++) box(c,x+6+6*k,y+(j%2?36:5),k%3===0?3:2,j%2?15:46,'#56555a');
      if (j%2===0) label(c,String(j+1)+'–'+(j+2),1468,y+66,11,fg,400,'center');
    }
    dot(c,413,882,7,errors?'#ff3d56':'#7af285');
    label(c,errors?errors+' 件のエラー':'エラーなし',431,882);
  } else {
    c.strokeStyle='#fff'; c.lineWidth=1.5; c.beginPath(); c.arc(1523+12*Math.sin(b*.77),147+6*Math.cos(b*2),6,0,Math.PI*2); c.stroke();
    if(app==='raster'&&title) fileLayers(c,title,b);
    else if(app==='raster') layers(c,i,b,copies);
    else alignment(c,i,b);
  }
}
function fileLayers(c:C,title:string,b:number){
  const names=['露光量','色相・彩度','紙目','ハイライト',title,'マスク','影','背景'];
  for(let j=0;j<8;j++){
    const y=451+50*j;
    if((Math.floor(b/3)+1)===j)box(c,1339,y,261,49,'#636365');
    rule(c,1340,y+48,259);
    label(c,'◉',1353,y+25,16);
    box(c,1386,y+7,45,34,swatches[5*j+2]!);
    dot(c,1408,y+24,13,swatches[j+10]!);
    label(c,names[j]!,1443,y+25,14);
  }
}
function layers(c:C,i:number,b:number,n:number){
  const names=['左目','右目','髪飾り','桃の枝','女雛','男雛','緋毛氈','背景'];
  for(let j=0;j<8;j++){
    const y=451+50*j, x=1360;
    const active=i===0 ? j===0 : i===3 ? j===(b>=4&&b<6||b>=10&&b<12?1:0) : j===4;
    if(active) box(c,1339,y,261,49,'#636365');
    rule(c,1340,y+48,259);
    const visible=i!==3 || (j===0?b<2 || b>=6&&b<8 || b>=12:j===1?b<4||b>=10:true);
    if(visible && (i!==0||j<=n)){
      c.strokeStyle=fg; c.beginPath(); c.moveTo(x-10,y+24);
      c.quadraticCurveTo(x,y+12,x+10,y+24); c.quadraticCurveTo(x,y+36,x-10,y+24);
      c.stroke(); dot(c,x,y+24,3.6,fg);
    }
    if(i===0&&j>n) continue;
    box(c,1386,y+7,45,34,'#f7ebcd');
    doll(c,1408,y+7,.053);
    if(i===3&&j<2) {box(c,1386,y+7,45,34,'#fff2dc'); dot(c,1408,y+24,6,charcoal)}
    label(c,i===0?n>j?'女雛 のコピー '+(n-j):'女雛':names[j]!,1443,y+25,14);
  }
  if (i===3) {
    const y=[0,0,1,0,0,1,0,0,0][Math.floor(b/2)]!;
    const next=[0,1,0,0,1,0,0,0][Math.floor(b/2)]!;
    const d=b%2;
    if (b<13) cursor(c,1360+Math.sin(3*b)*2,475+50*(y+(next-y)*Math.max(0,d-1.55)/.45),b>=2&&d<.24);
  }
}
function alignment(c:C,i:number,b:number) {
  for(let j=0;j<3;j++){
    const y=423+87*j;
    label(c,['オブジェクトの整列','オブジェクトの分布','等間隔に分布'][j]!,1352,y,13,muted);
    for(let k=0;k<6;k++){
      c.save(); c.translate(1368+40*k,y+32);
      if(i===1&&j===0&&k===(b<4?1:4)) box(c,-16,-15,32,31,charcoal,3);
      if(k>2) c.rotate(Math.PI*.5);
      const x=(k%3-1)*10;
      box(c,x,-12,1,24,fg); box(c,x*(1-.6)-6,-8,12,6,fg); box(c,x*.1-9,2,18,6,fg);
      c.restore();
    }
  }
  header(c,1338,682,['パスファインダー']);
  label(c,'形状モード',1353,744,13,muted);
  for(let j=0;j<4;j++) {
    const x=1379+j*57,y=790;
    if(i===4&&Math.floor(b/4)===j) box(c,x-21,y-21,44,44,charcoal,4);
    box(c,x-14,y-14,19,19,fg); box(c,x-6,y-6,19,19,fg);
    if(j===1||j===2) box(c,x-4,y-4,15,15,surface);
    if(j>=2) box(c,x-6,y-6,11,11,j===2?fg:surface);
  }
}
