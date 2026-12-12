import {mark} from './marks';
// All coordinates are in the 1600 × 900 projection. The mock tools are drawn
// straight to the canvas. They have no access to the viewer's OS or files.
import { doll } from './portrait';
import { shell } from './shell';

type C = CanvasRenderingContext2D;
interface TypeSettings {
  font:string; style:string; size:number; leading:number; tracking:number; page:number;
  zoom:number; kerning?:number; outline?:boolean;
}
export type App = 'raster' | 'vector' | 'layout';
const charcoal = '#29292c', fg = '#eeeeee', muted = '#b8b8bc';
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
  'M5 16Q-1 9 8 5C22 -3 33 13 20 17C13 22 4 17 3 23C2 30 19 29 11 17',
  'M14 2V26M2 14H26M6 10L2 14L6 18M22 10L26 14L22 18M10 6L14 2L18 6M10 22L14 26L18 22',
  'M3 2L22 16H12L8 24ZM17 20L22 26M24 21V27M21 24H27',
  'M1 22L17 6L22 11L6 26H2ZM13 5L23 15M18 6L22 2Q27 0 26 6L22 11',
  'M3 3H25V25H3ZM3 14H25M14 3V25',
  'M3 26L25 3',
  'M2 2H12V12H2ZM16 16H26V26H16ZM2 12L16 26M12 2L26 16',
  'M5 3H25V23H5ZM2 7V1H9M22 26H28V19M1 19V27H9M18 1H28V9',
  'M22 10A10 10 0 1 0 24 17M22 3V11H14',
  'M8 3H22M15 3V24M6 24H23M3 7V20M1 10L3 7L5 10M1 17L3 20L5 17',
  'M3 18H25V22H3ZM7 18Q7 13 12 12L10 6C10 0 18 0 18 6L16 12Q21 13 21 18M4 25H25',
  'M14 1Q7 12 6 17A8 8 0 1 0 22 17Q21 12 14 1ZM10 17Q10 21 14 21',
  'M4 4H24V24H4Z',
  'M3 14H25M14 3V25M6 6L22 22M22 6L6 22',
  'M2 24V9Q2 5 7 5H11L14 9H26V24Z',
  'M5 7H23M10 7V3H18V7M7 7L8 25H20L21 7M12 11V21M16 11V21',
  'M4 4H24V24H4ZM8 14H20M14 8V20',
  'M2 21L5 18L13 26L10 28ZM3 20L10 13L15 18L9 24M12 15L23 4L26 7L15 18',
  'M1 3V24M7 3V24M13 3V24M19 3V24M25 3V24M1 8H25M1 14H25M1 20H25',
].map(p=>new Path2D(p));

// Local palette and metrics keep the artwork, captions and other desks
// independent of the density of these three application shells.
const graphite='#383839', panel='#454546', hair='#242425', text='#dcdcdf';
const editor = {
  raster:{id:1, mode:'RGB/8',ext:'psd',menu:'File Edit Image Layer Type Select Filter View Plugins Window Help',
    tools:[14,13,7,14,6], icons:[14,25,13,15,2,16,30,6,23,8,7,10,24,3,4,0,5,11,12]},
  vector:{id:2, mode:'CMYK/Preview',ext:'ai',menu:'File Edit Object Type Select Effect View Window Help',
    tools:[15,0,19,0,5,4], icons:[0,15,3,4,18,25,5,6,8,7,21,19,17,10,16,20,11,12]},
  layout:{id:3, mode:'High Quality Display',ext:'indd',menu:'File Edit Layout Type Object Table View Window Help',
    tools:[4,4,4,11,0],icons:[0,15,20,4,18,3,8,1,25,5,7,21,10,16,31,11,12]},
};
function ui(c:C,s:string,x:number,y:number,size=11.5,color=text,weight=400,align:CanvasTextAlign='left') {
  label(c,s,x,y,size,color,weight,align);
}
function icon(c:C,id:number,x:number,y:number,size=17,color=text) {
  c.save();c.translate(x-size/2,y-size/2);c.scale(size/28,size/28);
  c.lineWidth=1.35*28/size;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.fillStyle=color;
  if(id===0) c.fill(glyphs[id]!);
  else if(id===4)ui(c,'T',14,16,28,color,600,'center');
  else {
    c.stroke(glyphs[id]!);
    if(id===10)for(let j=0;j<5;j++){
      c.globalAlpha=.9-j*.18;box(c,3+j*4.5,6,4.5,16,color);
    }
  }
  c.restore();
}
function tri(c:C,x:number,y:number,color=muted) {
  c.fillStyle=color; c.beginPath(); c.moveTo(x-3,y-1.5);c.lineTo(x+3,y-1.5);c.lineTo(x,y+2);c.fill();
}
function header(c:C,y:number,names:string[]) {
  box(c,1338,y,262,28,graphite);
  let x=1338;
  for(const [j,name] of names.entries()){
    const w=Math.ceil(name.length*6.1)+18;
    box(c,x,y,w,28,j?graphite:panel); box(c,x+w,y,1,27,hair);
    ui(c,name,x+9,y+14.5,11.5,j?muted:fg,j?450:550); x+=w+1;
  }
  for(let k=0;k<3;k++)box(c,1579,y+10+k*3,11,1,muted);
}
function field(c:C,x:number,y:number,w:number,t:string) {
  box(c,x,y,w,21,'#626263',3);box(c,x+1,y+1,w-2,19,'#303031',2);
  box(c,x+w-17,y+1,16,19,'#414142',1);
  ui(c,t,x+7,y+11);tri(c,x+w-9,y+11,text);
}
function check(c:C,x:number,y:number,s:string,on:boolean) {
  box(c,x,y-6,12,12,'#919192',2);box(c,x+1,y-5,10,10,on?'#cbcbce':graphite,1);
  if(on)ui(c,'✓',x+6,y,11,charcoal,750,'center');
  ui(c,s,x+18,y);
}
function button(c:C,x:number,y:number,w:number,s:string) {
  box(c,x,y,w,22,'#818183',11);box(c,x+1,y+1,w-2,20,panel,10);
  ui(c,s,x+w/2,y+11.5,11.5,text,500,'center');
}
function alignIcon(c:C,k:number,x:number,y:number) {
  c.save();c.translate(x,y);if(k>2)c.rotate(Math.PI*.5);
  const axis=(k%3-1)*8;
  box(c,axis,-9,1.25,18,text);box(c,axis*.5-4,-6,8.5,4,text);box(c,axis*.12-7,1,14,5,text);c.restore();
}
function menus(c:C,app:App) {
  const ed=editor[app];
  box(c,0,0,1600,31,'#282829');
  ['#ff6159','#febc2f','#27c940'].forEach((color,k)=>dot(c,17+k*19,15,5.9,color));
  mark(c,ed.id,89,15,17);
  let x=115;
  for(const name of ed.menu.split(' ')) {
    ui(c,name,x,16,12.5,fg); x+=Math.ceil(c.measureText(name).width)+20;
  }
  ui(c,'Essentials',1412,16,11.5);tri(c,1482,16);
  box(c,1503,7,1,17,'#555');icon(c,12,1528,15,15);
  dot(c,1569,15,9,'#8296bf'); ui(c,'M',1569,16,10,'white',600,'center');
}
function options(c:C,app:App,tool:number,title?:string,latin?:TypeSettings) {
  box(c,0,32,1600,43,panel);
  icon(c,tool,24,53,19,fg);tri(c,43,54);
  box(c,58,40,1,26,hair);
  if(app==='layout'||latin){
    ui(c,'T',76,54,15,fg,600);field(c,99,43,177,latin?.font??'Hiragino Mincho ProN');
    field(c,282,43,96,latin?.style??(title?'W3':'W6'));
    const values=latin?[latin.size+' pt',latin.leading+' pt',app==='layout'?'Metrics':'','100%']:
      [title?'13 Q':'66 Q',title?'23 H':'82 H','Metrics','100%'];
    for(const [k,value] of values.entries()){
      const x=397+114*k;
      ui(c,['T','↕','VA','↔'][k]!,x,54,12,fg); field(c,x+22,43,82,value);
    }
    box(c,863,41,1,24,hair);
    ui(c,'AA       Tᵀ       Tₜ       U        S',886,54,12,fg,550);
    field(c,1058,43,134,'[No Style]');
    field(c,1204,43,108,latin?'English':'Japanese');
  } else if(app==='vector'){
    ui(c,tool===15?'Anchor Point':tool===19?'Blend':'Path',75,54);
    box(c,163,40,1,26,hair);
    for(const [k,col] of ['#ff3562',fg].entries()){
      box(c,180+k*46,43,21,21,'#19191a');box(c,181+k*46,44,19,19,col);
      if(k)box(c,231,48,11,11,panel);
      tri(c,210+k*46,54);
    }
    ui(c,'Stroke',280,54);field(c,324,43,78,'1 pt');field(c,410,43,125,'Uniform');
    field(c,545,43,131,'Basic');ui(c,'Opacity',696,54);field(c,743,43,80,'100%');
    ui(c,'Style',844,54);box(c,880,44,19,19,fg);tri(c,908,54);
    for(let k=0;k<6;k++)alignIcon(c,k,961+k*33,54);
    button(c,1184,42,119,'Recolor Artwork');
  } else {
    if(tool===14){
      check(c,77,54,'Auto-Select',true);field(c,171,43,90,'Layer');
      check(c,283,54,'Show Transform Controls',false);
      box(c,463,41,1,25,hair);
      for(let k=0;k<6;k++)alignIcon(c,k,487+k*33,54);
    } else if(tool===13) {
      for(let k=0;k<4;k++){if(!k)box(c,71,40,27,26,hair,3);icon(c,25,84+31*k,53,14);if(k)icon(c,25,88+31*k,56,10)}
      ui(c,'Feather',219,54);field(c,270,43,76,'0 px');check(c,367,54,'Anti-alias',true);
      button(c,468,42,124,'Select and Mask…');
    } else {
      dot(c,91,55,9,fg);tri(c,115,54);
      ui(c,'Mode',144,54);field(c,183,43,106,tool===7?'Brush':'Normal');
      ui(c,'Opacity',314,54);field(c,362,43,68,'100%');ui(c,'Flow',458,54);field(c,491,43,66,'100%');
      ui(c,'Smoothing',579,54);field(c,649,43,67,'10%');
    }
  }
  button(c,1377,42,81,'Share');box(c,1480,41,1,24,hair);
  icon(c,17,1511,54,16);icon(c,20,1556,54,17);tri(c,1576,54);
}
function tabs(c:C,app:App,title?:string,latin?:TypeSettings) {
  const ed=editor[app];
  box(c,51,76,1284,25,'#2c2c2d');
  const doc=(title??'ひなまつり_最終_修正_最終2_入稿用')+'.'+ed.ext+' @ 100% ('+ed.mode+') *';
  ui(c,doc,79,89); const end=latin?427:Math.ceil(c.measureText(doc).width)+100;
  box(c,51,76,end-51,25,'#505051');
  ui(c,'×',61,88,12);ui(c,doc,79,89,11.5,fg);
  ui(c,'×     桃の花_切り抜き.psd @ 66.7% (RGB/8)',end+10,89,11,muted);
}
function toolbar(c:C,app:App,i:number) {
  const ed=editor[app];
  box(c,0,76,49,824,panel);box(c,0,76,49,22,graphite);
  ui(c,'»',24,87,14,muted,600,'center');
  let y=117;
  for(const [n,id] of ed.icons.entries()){
    if(n===4||n===12||n===ed.icons.length-2){rule(c,8,y-15,33);y+=6}
    if((ed.tools[i]??ed.tools[0])===id){box(c,7,y-14,35,29,'#666',4);box(c,7,y-14,35,28,'#29292a',4)}
    icon(c,id,24,y,17.5);
    if(![14,11,12,15,18].includes(id)){
      c.fillStyle=muted;c.beginPath();c.moveTo(34,y+10);c.lineTo(38,y+10);c.lineTo(38,y+6);c.fill();
    }
    y+=31;
  }
  ui(c,'•••',24,y,12,fg,500,'center');
  rule(c,8,y+18,33);
  box(c,19,y+47,22,22,hair);box(c,20,y+48,20,20,fg);
  if(app!=='raster')box(c,24,y+52,12,12,graphite);
  box(c,7,y+34,22,22,fg);box(c,8,y+35,20,20,app==='vector'?swatches[0]!:hair);
  ui(c,'⇄',32,y+37,11,muted);box(c,8,y+61,7,7,'black');box(c,11,y+64,7,7,'white');
  rule(c,8,y+81,33);icon(c,20,24,y+104,16);
}
function rulers(c:C) {
  box(c,51,102,1269,14,graphite);box(c,51,116,21,744,graphite);
  for(let k=0;k<156;k++) {
    const n=k%10===0, len=n?10:k%5===0?6:3;
    const x=72+8*k;
    box(c,x,116-len,.9,len,'#929294');
    if(n)ui(c,String(10*k),x+3,108,8.5,muted);
    if(k<93){
      box(c,72-len,116+8*k,len,.9,'#929294');
      if(n){c.save();c.translate(57,119+8*k);c.rotate(1.57);ui(c,String(10*k),0,0,8.5,muted);c.restore()}
    }
  }
  box(c,1320,102,15,758,charcoal);box(c,1323,290,9,319,'#616162',5);
}
function status(c:C,app:App) {
  box(c,50,862,1285,38,graphite);field(c,59,870,78,'100%');
  if(app==='raster')ui(c,'1920 px × 1080 px  (350 ppi)',155,881,11.5,muted);
  else {
    ui(c,'|‹     ‹',155,881,13);field(c,192,870,70,'1');ui(c,'›     ›|',278,881,13);
    if(app==='vector')ui(c,'Selection',391,881,11.5,muted);
  }
  box(c,620,874,690,12,charcoal,6);box(c,790,875,289,10,'#666669',5);
}
function colors(c:C,vector:boolean) {
  header(c,77,vector?['Color','Color Guide']:['Color','Swatches','Gradients']);
  box(c,1361,129,23,23,hair);box(c,1362,130,21,21,fg);
  box(c,1349,116,23,23,fg);box(c,1350,117,21,21,swatches[0]!);
  if(vector) {
    for(const [k,name] of ['C','M','Y','K'].entries()){
      const y=122+k*28, n=[0,94,42,0][k]!;
      ui(c,name,1398,y,11);
      const g=c.createLinearGradient(1416,0,1521,0);
      g.addColorStop(0,fg);g.addColorStop(1,['#08e6f8','#f30298','#f9ef13','#080809'][k]!);
      c.fillStyle=g;c.fillRect(1416,y-3,100,7);tri(c,1416+n,y-6,fg);
      field(c,1531,y-10,56,n+'%');
    }
  } else {
    const g=c.createLinearGradient(1392,0,1557,0);
    g.addColorStop(0,'#fff');g.addColorStop(1,swatches[0]!);
    c.fillStyle=g;c.fillRect(1392,116,165,110);
    const shade=c.createLinearGradient(0,116,0,226);
    shade.addColorStop(0,'#0000'); shade.addColorStop(1,'#000');
    c.fillStyle=shade;c.fillRect(1392,116,165,110);
    for(let j=0;j<110;j++)box(c,1569,116+j,15,1.2,'hsl('+j*360/110+' 100% 50%)');
  }
  header(c,238,['Swatches','Brushes','Libraries']);
  swatches.forEach((col,j)=>box(c,1350+(j%12)*20,277+Math.floor(j/12)*20,18,18,col));
  for(let j=0;j<12;j++){
    const u=j*23;box(c,1350+j*20,317,18,18,'rgb('+u+','+u+','+u+')');
  }
}
function character(c:C,book:boolean,latin?:TypeSettings) {
  header(c,77,['Character','Paragraph','Glyphs']);
  field(c,1350,119,237,latin?.font??'Hiragino Mincho ProN');
  field(c,1350,147,237,latin?.style??(book?'W3':'W6'));
  for(const [j,name] of ['T','↕','VA','VA','↨','↔','A↑','∠'].entries()){
    const x=1352+123*(j%2),y=184+31*Math.floor(j/2);
    ui(c,name,x,y+11,12,fg,500);
    field(c,x+25,y,87,[latin?latin.size+' pt':book?'13 Q':'66 Q',latin?latin.leading+' pt':book?'23 H':'82 H',latin?.kerning==null?'Metrics':'','','100%','100%','0 pt','0°'][j]!);
  }
  rule(c,1348,310,241); ui(c,'Language',1350,332,11.5,muted); field(c,1424,321,162,latin?'English: UK':'Japanese');
  if(latin?.kerning!=null)return;
  check(c,1351,360,latin?'Ligatures':'Vertical Type',true);check(c,1475,360,latin?'Hyphenate':'Kinsoku',!latin);
  header(c,380,['Pages','Layers','Links']);
  ui(c,'[None]',1354,424);ui(c,'A-Parent',1354,450);
  for(let j=0;j<3;j++) box(c,j===0?1567:1549+(j-1)*18,j?439:413,16,21,j?'#eeecea':'#b8b8ba');
  rule(c,1339,467,261);
  ui(c,latin?'64 Pages in 33 Spreads':'10 Pages in 5 Spreads',1350,840,11,muted);
}
function layerControls(c:C){
  header(c,349,['Layers','Channels','Paths']);
  field(c,1349,387,77,'Kind');
  for(let k=0;k<5;k++)icon(c,[1,5,4,25,17][k]!,1443+26*k,397,14);
  box(c,1570,390,13,14,'#29292a',6);dot(c,1576,395,4,'#888');
  field(c,1349,414,115,'Normal');ui(c,'Opacity',1473,425,11);field(c,1519,414,68,'100%');
  ui(c,'Lock',1351,452,11);for(let j=0;j<4;j++)icon(c,[17,6,14,25][j]!,1391+j*21,452,13);
  ui(c,'Fill',1494,452,11);field(c,1519,441,68,'100%');
}
function inspector(c:C,app:App,title?:string,latin?:TypeSettings) {
  box(c,1338,77,262,823,panel);
  if(app==='layout')character(c,!!title,latin);
  else{
    if(latin)character(c,true,latin);
    else colors(c,app==='vector');
    if(app==='raster')layerControls(c);
    else {
      header(c,349,['Align','Transform','Properties']);
      header(c,626,['Pathfinder','Stroke']);
      ui(c,'Shape Modes',1352,675);button(c,1515,690,72,'Expand');
      ui(c,'Pathfinders',1352,746);
    }
  }
  rule(c,1338,856,262);
  if(app==='raster'){
    ui(c,'∞',1370,878,17);ui(c,'ƒx',1401,878,15);
    box(c,1434,873,15,11,text);dot(c,1441,878,3.5,panel);
    dot(c,1477,878,6.5,fg);box(c,1471,871,6,14,graphite);
  }
  for(let k=0;k<3;k++)icon(c,[27,29,28][k]!,1510+k*34,878,15);
}
function pages(c:C,i:number,b:number,tracking:number,errors:number,latin?:TypeSettings) {
  ui(c,String(tracking),1507,226);
  const start=latin?32:1, selected=latin?latin.page-start+1:i===0?3:1+Math.floor(b/1.6);
  for(let j=0;j<10;j++){
    const x=1429+(j%2)*41, y=480+Math.floor(j/2)*70, active=selected===j+1;
    box(c,x-2,y-2,43,51,active?blue:hair);
    box(c,x,y,39,47,active?'#e2efff':'#efede9');
    if(latin)for(let k=0;k<11;k++)box(c,x+5,y+7+3*k,k===10?18:29,1,'#737175');
    else for(let k=0;k<7;k++)box(c,x+6+4.45*k,y+6+(k%3===0?2:0),1,k===0?14+(j*13)%15:32,'#737175');
    if(j%2===0) {
      if(selected===j+1||selected===j+2)box(c,1447,y+51,44,15,'#27558a');
      ui(c,(j+start)+'–'+(j+start+1),1469,y+59,10.5,fg,400,'center');
    }
  }
  dot(c,390,881,5.4,errors?'#f04449':'#67c944');
  ui(c,errors?errors+(errors===1?' error':' errors'):'No errors',405,882);
  tri(c,480,882);
}

const layerNames=['Left Eye','Right Eye','Hair Ornament','Peach Branch','Empress','Emperor','Red Carpet','Background'];
function layers(c:C,i:number,b:number,n:number,title?:string){
  const names=title?['Exposure 1','Hue/Saturation 1','Paper Grain','Highlights',title,'Layer Mask','Shadow','Background']:layerNames;
  for(let j=0;j<8;j++){
    const y=469+48*j,x=1357;
    const active=title?Math.floor(b/3)+1===j:i===0?j===0:i===3?j===(b>=4&&b<6||b>=10&&b<12?1:0):j===4;
    if(!title&&i===0&&j>n)continue;
    if(active)box(c,1339,y,261,47,'#686869');
    box(c,1339,y+47,261,1,'#303031');box(c,1373,y,1,47,'#393939');
    const visible=title||i!==3||(j===0?b<2||b>=6&&b<8||b>=12:j===1?b<4||b>=10:true);
    if(visible){
      c.strokeStyle=text;c.lineWidth=1.35;c.beginPath();c.moveTo(x-7,y+24);
      c.quadraticCurveTo(x,y+15,x+7,y+24);c.quadraticCurveTo(x,y+33,x-7,y+24);
      c.stroke();dot(c,x,y+24,2.5,text);
    }
    box(c,1380,y+7,42,34,active?fg:'#252526');
    box(c,1382,y+9,38,30,'#d4d4d5');
    for(let r=0;r<6;r++)for(let k=0;k<7;k++)if((r+k)%2)box(c,1382+5*k,y+9+5*r,5,5,'#ececef');
    const full=(!title&&i===0)||j===4||j===5;
    if(full)doll(c,1401,y+10,.046);
    else if(i===3&&j<2&&!title)dot(c,1401,y+24,5,charcoal);
    else{
      box(c,1382,y+9,38,30,swatches[j*3]!);
      dot(c,1401,y+24,12,swatches[j+10]!);
    }
    const mask=(j===4||title&&j<2)&&!(i===0&&!title);
    if(mask){
      box(c,1433,y+8,34,32,hair);dot(c,1450,y+24,9,'#dedede');
      ui(c,'∞',1427,y+24,10,fg,400,'center');
    }
    const name=!title&&i===0?n>j?'Empress copy '+(n-j):'Empress':names[j]!;
    c.save();c.beginPath();c.rect(1428,y,162,47);c.clip();
    ui(c,name,mask?1476:1432,y+25,11.5,active?fg:text);c.restore();
  }
  if(!title&&i===3&&b<13){
    const toggles=[0,0,1,0,0,1,0,0,0],k=Math.floor(b/2),d=b%2;
    const row=toggles[k]!+(toggles[k+1]!-toggles[k]!)*Math.max(0,d-1.55)/.45;
    cursor(c,1357+Math.sin(3*b)*2,493+48*row,b>=2&&d<.24);
  }
}

function alignment(c:C,i:number,b:number) {
  for(let j=0;j<2;j++){
    const y=398+73*j;
    ui(c,j?'Distribute Objects':'Align Objects',1352,y);
    for(let k=0;k<6;k++){
      const x=1365+41*k;
      if(i===1&&!j&&k===(b<4?1:4))box(c,x-14,y+14,28,27,charcoal,3);
      if(!j)alignIcon(c,k,x,y+27);
      else{
        c.save();c.translate(x,y+27);if(k>2)c.rotate(1.57);
        for(let a=0;a<3;a++) box(c,-5-a*2,-8+7*a,10+4*a,3,text);
        box(c,8*(k%3-1),-11,1.3,23,text);c.restore();
      }
    }
  }
  ui(c,'Distribute Spacing',1352,545);ui(c,'Align To',1529,545);
  for(let k=0;k<2;k++)alignIcon(c,k?4:1,1364+k*35,574);
  field(c,1423,563,72,'0 px');icon(c,20,1544,574);tri(c,1565,574);
  check(c,1352,605,'Use Preview Bounds',false);
  for(let j=0;j<4;j++){
    const x=1367+j*40,y=701;
    if(i===4&&Math.floor(b/4)===j)box(c,x-14,y-13,28,27,charcoal,3);
    box(c,x-8,y-8,11,11,text);box(c,x-2,y-2,11,11,text);
    if(j===1||j===2)box(c,x-1,y-1,9,9,panel);
    if(j>=2)box(c,x-2,y-2,6,6,j===2?text:panel);
  }
  for(let k=0;k<6;k++)icon(c,[17,19,25,1,21,19][k]!,1366+41*k,778,16);
  rule(c,1352,801,234);ui(c,'Precision',1352,828);field(c,1420,818,90,'0.028 pt');
}

function staticDesk(){
  const {canvas,context,strip}=shell(1.5,'#202021');
  rulers(context);
  context.clearRect(72,116,1248,744);
  const menu=strip(0,0,1600,32),settings=strip(0,32,1600,44);
  const tools=strip(0,76,50,824),tab=strip(50,76,1286,26);
  const panel=strip(1336,76,264,824),footer=strip(50,860,1286,40);
  let active='';
  return (app:App,i:number,title?:string,latin?:TypeSettings)=>{
    const tool=editor[app].tools[latin?.outline?0:i]??editor[app].tools[0]!;
    const mode=app+(latin?'Latin':app==='layout'&&title?'Book':'');
    const file=mode+tool+(title??'');
    if(active!==file){
      menu(app,c=>menus(c,app));
      settings(mode+tool,c=>options(c,app,tool,title,latin));
      tools(app+tool,c=>toolbar(c,app,latin?.outline?0:i));
      tab(app+(title??''),c=>tabs(c,app,title,latin));
      panel(mode,c=>inspector(c,app,title,latin));
      footer(app,c=>status(c,app));
      active=file;
    }
    return canvas;
  };
}
let chrome:ReturnType<typeof staticDesk>|undefined;
export function desk(c:C,app:App,i:number,b:number,copies:number,tracking:number,errors:number,title?:string,latin?:TypeSettings) {
  c.drawImage((chrome??=staticDesk())(app,i,title,latin),0,0,1600,900);
  if(latin){
    const mode=latin.outline?'CMYK/Outline':editor[app].mode;
    box(c,77,77,341,23,'#505051');
    ui(c,title+'.'+editor[app].ext+' @ '+latin.zoom+'% ('+mode+') *',79,89,11.5,fg);
    field(c,59,870,78,latin.zoom+'%');
    field(c,192,870,70,String(latin.page));
    if(latin.kerning!=null){
      box(c,373,869,185,23,graphite);
      ui(c,latin.outline?'Direct Selection':'Type',391,881,11.5,muted);
      ui(c,String(latin.kerning),1384,226);
      ui(c,String(latin.kerning),654,54);
      ui(c,'0',1507,226);
    }
  }
  if(app==='layout')pages(c,i,b,tracking,errors,latin);
  else if(app==='raster'){
    c.strokeStyle='#fff';c.lineWidth=1.3;c.beginPath();
    c.arc(1523+12*Math.sin(b*.77),140+6*Math.cos(b*2),5,0,Math.PI*2);c.stroke();
    layers(c,i,b,copies,title);
  } else alignment(c,i,b);
}
