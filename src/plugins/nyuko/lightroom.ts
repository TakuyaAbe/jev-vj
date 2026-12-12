import {mark} from './marks';
import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import {exposureLooks,filmCurve,exposeEdition} from './after-exposure';
import { springPrint, menuPrint } from './lightroom-print';
import { drawSculpture } from './blender';
import { type C, box, cursor, dot, fade, label, line, points, ramp } from './print-tools';

export const lightroomFiles = [
  ['露光量・銀残し','低音が光を増幅する。色を抑えて黒を締めた銀残しのルック'],
  ['カラーグレーディング・夜桜','影を群青に、ハイライトを桜色に染め分ける'],
  ['白黒・赤フィルター','赤い光を通し、音の強弱で空と肌の濃度を変える'],
  ['マスク・虹の光漏れ','レンズに入り込んだ虹色の光が、リズムに乗って横切る'],
  ['トーンカーブ・反転','階調を折り返し、印画紙のポジとネガを行き来する'],
] as const;
type Photo=HTMLCanvasElement|HTMLImageElement|HTMLVideoElement;
let input:Photo|null=null;
let fileName='';
let paused=false;
let displayed:ReturnType<typeof developFrame>|undefined;
let source:C|undefined,probe:C|undefined,menu:C|undefined,proof:C|undefined;
const previews:C[]=[];
const bins=[new Float32Array(104),new Float32Array(104),new Float32Array(104)];
const looks=['Bleach Bypass','Cherry Blossom','Red Filter','Light Leak','Solarize','Mochi Pizza','Vermilion Plate','Lantern Glow'];
const {sin,cos,PI,min,max,round,floor}=Math;
const white='#efefef',light='#b8b8ba',body='#313133',grey='#212123',black='#151516';
export function setLightroomPaused(value:boolean){paused=value}
export function setLightroomPhoto(photo:Photo|null,name:string,change:'source'|'frame'='source'):void{
  // A capture, Go Live, reset or disconnect replaces even a paused exposure.
  if(change==='source'||!photo)displayed=undefined;
  if(!photo&&!input){fileName=name;return}
  input=photo;fileName=name;
  // Native frames arrive as distinct Image objects. Reuse the buffers until
  // the fitted dimensions change, even if every frame has its own file name.
  if(!photo){
    source=proof=undefined;
    previews.length=0;
  }
}
function sheet(w:number,h:number,willReadFrequently=true){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  return el.getContext('2d',{willReadFrequently})!;
}
function dimensions(photo:Photo){
  if(photo instanceof HTMLVideoElement)return photo.readyState<2?[0,0] as const:[photo.videoWidth,photo.videoHeight] as const;
  if(photo instanceof HTMLImageElement)return [photo.naturalWidth,photo.naturalHeight] as const;
  return [photo.width,photo.height] as const;
}
function getPhoto(i:number,b:number,p:number){
  const [w,h]=input?dimensions(input):[0,0];
  const live=w&&h?input:null;
  if(i===5){
    menu??=sheet(1200,720);
    menuPrint(menu,b,p,live??undefined,w,h);
    return {photo:menu.canvas,hasInput:!!live};
  }
  return {photo:live??springPrint(),hasInput:!!live};
}
const lut=[new Uint8ClampedArray(256),new Uint8ClampedArray(256),new Uint8ClampedArray(256)] as const;
function intensity(i:number,b:number,a:RenderInput){
  const v=.5+.5*sin(b*PI/(i===4?4:2));
  return min(1,.06+.43*v+.22*a.bass+.11*a.mid+.08*a.high+.1*a.beatPulse);
}
// Channel curves in sRGB. The plot uses the same tables as the developed print.
function curves(i:number,p:number,b:number){
  if(i>=8)return filmCurve(lut,i-8,p,b);
  for(let j=0;j<256;j++){
    const x=j/255;
    for(let k=0;k<3;k++){
      let v=x;
      switch(i){
        case 0:v=((x-.44)*1.46+.41)*Math.pow(2,p*1.74-.85);break;
        case 1:{
          const hue=(1-x)*[.035,.01,.22][k]!+x*[1,.43+.41*p,.76][k]!;
          v=.17*x+.93*hue+(k===2?.24:-.11)*(1-x)*p;
          break;
        }
        case 2:v=(x-.46)*(1+p*1.46)+.45+.11*p;break;
        case 3:v=(x-.5)*1.09+.52;break;
        case 4:{
          const inv=.5-.5*cos(PI*b/4);
          const solar=.5-.5*cos((x*2+.32*k+b*.25)*PI);
          v=(x*(1-inv)+(1-x)*inv)*.64+solar*(.28+.34*p);
          break;
        }
        case 6:case 7:{
          const low=(i===6?[.018,.033,.14]:[.07,.018,.13])[k]!;
          const high=(i===6?[.58,.91,1]:[.54,.79,.91])[k]!;
          v=low+(high-low)*Math.pow(x,1.34)*(.86-.21*p);
          break;
        }
        default:v=(x-.5)*1.13+.54+[.06,.02,-.09][k]!*p;
      }
      lut[k]![j]=255*v;
    }
  }
}
function leak(c:C,w:number,h:number,b:number,p:number){
  const x=w*(.5+.76*sin(PI*b/4)),r=w*(.28+.22*p);
  c.save();c.globalCompositeOperation='screen';c.globalAlpha=.42+p*.58;
  c.fillStyle=fade(c.createLinearGradient(x-r,0,x+r,h*.26),'#ff043000','#fc2515','#ffad38','#fffecc','#429efa','#b44aff00');
  c.fillRect(0,0,w,h);
  c.fillStyle=fade(c.createRadialGradient(x,h*.32,1,x,h*.32,r),'#fff8bed4','#f91c5f00');
  c.fillRect(0,0,w,h);c.restore();
}
function develop(c:C,i:number,b:number,p:number){
  const {width:w,height:h}=c.canvas;
  const pix=c.getImageData(0,0,w,h),d=pix.data;
  const [r,g,bv]=lut;
  if(i===0||i===1||i===2||i>=6){
    const saturation=i===0?.26:i===1?.21:0;
    const red=i===2?.5+p*.43:.255,green=i===2?.97-red:.69;
    for(let k=0;k<d.length;k+=4){
      const rr=d[k]!,gg=d[k+1]!,bb=d[k+2]!;
      const l=(rr*red+gg*green+bb*(1-red-green))*(1-saturation);
      d[k]=r[(l+rr*saturation)|0]!;
      d[k+1]=g[(l+gg*saturation)|0]!;
      d[k+2]=bv[(l+bb*saturation)|0]!;
    }
  }else{
    for(let k=0;k<d.length;k+=4){d[k]=r[d[k]!]!;d[k+1]=g[d[k+1]!]!;d[k+2]=bv[d[k+2]!]!}
  }
  c.putImageData(pix,0,0);
  if(i===3)leak(c,w,h,b,p);
}
let plate:C|undefined,screen:C|undefined;
let lake:C|undefined;
function reflection(photo:HTMLCanvasElement,b:number,a:RenderInput){
  const tide=ramp(b,1,9)-ramp(b,9,15.75);
  if(!tide)return photo;
  const {width:w,height:h}=photo;
  if(!lake||lake.canvas.width!==w||lake.canvas.height!==h)lake=sheet(w,h,false);
  const c=lake;
  c.drawImage(photo,0,0);
  const swell=ramp(tide,0,.24);
  const shore=round(h*(.68-tide*(.23+.046*a.bass)+.024*swell*sin(b*PI/2)));
  const depth=h-shore;
  if(shore<2||depth<1)return photo;
  c.save();c.translate(0,shore);c.scale(1,-1);
  // Sample the exposed sky upside down. Advancing crests compress its
  // reflection into bands. No strip ever reuses a previous frame.
  const stride=Math.ceil(depth/88),reach=min(shore-1,depth*1.64);
  for(let y=0;y<depth;y+=stride){
    const band=min(stride,depth-y),u=y/depth;
    const phase=u*16+b*PI/2;
    const crest=(.5+.5*cos(phase))**8;
    const ripple=sin(61*u+PI*b)+.6*cos(124*u+b*PI/2);
    const edge=.108*u;
    const shift=(.011+.046*tide+.029*a.bass)*u*(.69*sin(phase)+.34*ripple);
    const v=min(1,max(0,u+.023*ripple*u+.055*tide*sin(phase)*min(1,5*u)));
    const sy=shore-v*reach,sh=min(sy,max(1,band*reach/depth));
    c.globalAlpha=swell;
    c.drawImage(photo,w*(edge+shift),sy-sh,w*(1-2*edge),sh,0,-y-band,w,band);
    c.globalAlpha=swell*(.22+u*.29);
    box(c,0,-y-band,w,band,'#130d53');
    if(crest>.1){
      c.globalAlpha=swell*crest*(.44+.44*a.high);
      for(let j=0;j<5;j++){
        const x=(j+.25+.21*sin(j*2.7+u*136+b*PI/2))*w/5;
        box(c,x,-y-band,w*(.072+.057*cos(u*121+j*2.5)),band*.55,'#ffc8dc');
      }
    }
  }
  c.restore();
  return c.canvas;
}
function expose(c:C,sculpture:HTMLCanvasElement,lamp:boolean,b:number,a:RenderInput,p:number){
  const {width:w,height:h}=c.canvas;
  const scale=min(h/686*1.13,w/(lamp?490:842)*1.1);
  const x=w*(.5+(lamp?.18:.064)*sin(PI*b/8))-640*scale;
  const y=(h-686*scale)*.5;
  c.save();
  c.globalCompositeOperation='screen';c.globalAlpha=.66+p*.31;
  c.drawImage(sculpture,x,y,1280*scale,686*scale);
  c.restore();
  // Ink dots are sampled from this frame, so shadows in a portrait or a
  // live source become a moving second plate over the sculpture.
  const n=8+round(3*a.bass);
  screen??=sheet(130,76);
  const grid=screen;
  const cols=Math.ceil(w/n),rows=Math.ceil(h/n);
  grid.drawImage(c.canvas,0,0,cols,rows);
  const rgb=grid.getImageData(0,0,cols,rows).data;
  // Thousands of arcs in one path stall WebKit. Blend each dot into the
  // opaque print, with a one-pixel antialiased rim at its original radius.
  const print=c.getImageData(0,0,w,h),pixels=print.data;
  const red=lamp?32:12,green=lamp?7:21,blue=lamp?46:57,opacity=.56+.22*p;
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    const idx=(j*cols+k)*4,light=(rgb[idx]!+2*rgb[idx+1]!+rgb[idx+2]!)/1020;
    const xx=(k+.25+.5*(j%2))*n,yy=(j+.5)*n;
    const r=(1-light)*n*(.32+.16*cos(xx*.012+yy*.016-b*PI/2));
    if(r<=.36)continue;
    const left=max(0,floor(xx-r)),right=min(w,Math.ceil(xx+r));
    const top=max(0,floor(yy-r)),bottom=min(h,Math.ceil(yy+r));
    for(let row=top;row<bottom;row++){
      const dy=yy-row-.5;
      let at=(row*w+left)*4;
      for(let col=left;col<right;col++,at+=4){
        const dx=xx-col-.5;
        const coverage=r+.5-Math.sqrt(dx*dx+dy*dy);
        if(coverage<=0)continue;
        const alpha=opacity*min(1,coverage);
        pixels[at]=pixels[at]!+alpha*(red-pixels[at]!);
        pixels[at+1]=pixels[at+1]!+alpha*(green-pixels[at+1]!);
        pixels[at+2]=pixels[at+2]!+alpha*(blue-pixels[at+2]!);
      }
    }
  }
  c.putImageData(print,0,0);
}
function histogram(c:C,photo:HTMLCanvasElement){
  probe??=sheet(97,60);probe.drawImage(photo,0,0,97,60);
  const d=probe.getImageData(0,0,97,60).data;
  const cols=['#e34246','#35a55a','#346cd7'];
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.68;
  for(let k=0;k<3;k++){
    const row=bins[k]!;row.fill(0);
    for(let j=k;j<d.length;j+=4){
      const n=1+floor(d[j]!*.396);
      row[n-1]=row[n-1]!+1;row[n]=row[n]!+2;row[n+1]=row[n+1]!+1;
    }
    c.beginPath();c.moveTo(1304,200);
    for(let j=0;j<104;j++)c.lineTo(1304+j*2.6,200-min(96,Math.sqrt(row[j]!)*2.7));
    c.lineTo(1572,200);c.closePath();c.fillStyle=cols[k]!;c.fill();
  }
  c.restore();
}
function text(c:C,t:string,x:number,y:number,size=11.5,col=light,align:CanvasTextAlign='left'){
  label(c,t,x,y,size,col,400,align);
}
function header(c:C,x:number,w:number,y:number,title:string,open=true){
  const left=x===0,tx=x+(left?13:w-14);
  box(c,x,y,w,28,'#29292b');box(c,x,y,w,1,'#515152');
  box(c,x,y+27,w,1,'#191919');
  points(c,open?[tx-4,y+11,tx+4,y+11,tx,y+17]:[tx-3,y+10,tx+3,y+14,tx-3,y+18],'#c1c1c2');
  text(c,title,x+(left?26:w-27),y+14,13,'#e6e6e6',left?'left':'right');
  if(left&&title!=='Navigator')text(c,'+',x+w-14,y+13,16,light,'center');
}
function tool(c:C,d:string,x:number,y:number,col='#c9c9c9'){
  c.save();c.translate(x,y);c.lineJoin='round';c.lineCap='round';
  line(c,d,col,1.45);c.restore();
}
function button(c:C,x:number,y:number,w:number,title:string){
  box(c,x,y,w,25,'#1d1d1f',3);box(c,x+1,y+1,w-2,23,'#444446',2);
  text(c,title,x+w/2,y+13,12,'#e2e2e2','center');
}
function fit(c:C,photo:Photo,x:number,y:number,w:number,h:number){
  const [pw,ph]=dimensions(photo);
  const scale=min(w/pw,h/ph),sw=pw*scale,sh=ph*scale;
  c.drawImage(photo,x+(w-sw)/2,y+(h-sh)/2,sw,sh);
}
function navigator(c:C,photo:Photo,name:string,i:number,p:number){
  box(c,0,49,223,675,body);
  header(c,0,223,50,'Navigator');
  text(c,'FIT    FILL    100%    ▾',211,64,10,'#aeaeae','right');
  box(c,10,88,203,134,grey);fit(c,photo,12,90,199,130);
  header(c,0,223,232,'Presets');
  text(c,'Amount',27,278);box(c,81,277,94,2,black);dot(c,81+94*p,278,3.6,white);
  text(c,String(round(100*p)),205,278,11,white,'right');
  text(c,'▸    Favorites',16,303);text(c,'▸    Adaptive: Portrait',16,324);
  text(c,'▾    User Presets',16,345,12,white);
  const list=i<8?looks:exposureLooks;
  const selected=i<8?i:i-8;
  const start=Math.max(0,selected-7);
  list.slice(start,start+8).forEach((title,j)=>{
    const y=363+16*j;
    if(selected===j+start)box(c,4,y-8,215,16,'#5a5a5d');
    text(c,String(start+j+1).padStart(2,'0')+'   '+title,41,y,11.5,selected===j+start?white:light);
    if(selected===j+start)text(c,'★',204,y,11,'#dedede','right');
  });
  header(c,0,223,484,'Snapshots',false);
  header(c,0,223,512,'History');
  box(c,4,545,215,21,'#535356');
  text(c,'Preset: '+list[selected]!,16,556,11.5,white);
  text(c,'Update Settings',16,578);text(c,round(100*p)+'%',202,578,11,light,'right');
  text(c,'Import',16,601);text(c,name.length>14?'…'+name.slice(-13):name,208,601,10.5,light,'right');
  header(c,0,223,618,'Collections',false);
  header(c,0,223,646,'Publish Services',false);
  button(c,8,688,100,'Copy…');button(c,114,688,100,'Paste');
}
function controls(c:C,i:number,p:number,b:number,photo:HTMLCanvasElement,hasInput:boolean){
  box(c,1286,49,314,675,body);header(c,1286,314,50,'Histogram');
  box(c,1304,95,269,106,'#18181a');
  for(let j=1;j<5;j++)box(c,1304+j*54,95,1,105,'#333');
  // Double exposures meter the original negative, before the second plate.
  histogram(c,i>=6&&proof?proof.canvas:photo);
  for(const x of [1305,1558]){
    box(c,x,96,13,13,'#161616',2);
    points(c,[x+2,106,x+6,99,x+11,106],'#b8b8b9');
  }
  text(c,hasInput?'Original':'Smart Preview',1305,215,11);
  text(c,photo.width+' × '+photo.height+' px       RGB',1572,215,11,light,'right');
  box(c,1295,229,295,1,'#1e1e20');
  const tools=[
    'M-9 -6H9M-9 0H9M-9 6H9M-3 -9V-3M4 -3V3M-4 3V9',
    'M-10 -6H6V10M-6 -10V6H10M-3 3L3 -3',
    'M-10 3L2 -9L9 -2L-3 10Z M-5 -2L2 5M-4 10H10',
    'M-11 0Q0 -14 11 0Q0 14 -11 0ZM4 0A4 4 0 1 1-4 0A4 4 0 1 1 4 0',
    'M9 0A9 9 0 1 1-9 0A9 9 0 1 1 9 0',
  ];
  tools.forEach((d,j)=>{
    const x=1330+56*j;
    c.save();if(j===4)c.setLineDash([2,2]);
    tool(c,d,x,248,j===(i===3?4:0)?white:'#acacaf');c.restore();
    if(j===(i===3?4:0))box(c,x-12,263,24,2,white);
  });
  header(c,1286,314,270,'Basic');
  text(c,'Profile',1303,313);text(c,i===2?'Monochrome':'Color',1377,313,11.5,white);
  tool(c,'M-7 -6H-1V0H-7ZM2 -6H8V0H2ZM-7 3H-1V9H-7ZM2 3H8V9H2Z',1569,311);
  text(c,'WB',1303,335);text(c,'Custom   ▾',1377,335,11.5,white);
  tool(c,'M-8 7L-5 2L4 -7L8 -3L-1 6ZM1 -7L9 1',1569,334);
  const values=[i===5?p:i===1?.42-.33*p:.51,i===1?.63+.35*p:.51,i===0?p:.52,
    i===2?.5+p*.45:.6,.58-.14*p,.37+.16*p,i===4?.2+.31*p:.48,.62-.21*p,
    i===3?p:(.46+.09*cos(b*PI/2)),[.13,.61,0,.77,.8,.65,.44,.55][i]??p];
  const active=[2,1,3,8,6,0,4,5][i]??9;
  let knob=0;
  const names=['Temp','Tint','Exposure','Contrast','Highlights','Shadows','Whites','Blacks','Clarity','Saturation'];
  const rows=[355,373,414,432,450,468,486,504,545,563];
  text(c,'Tone',1303,394,11.5,white);text(c,'Auto',1570,394,11,white,'right');
  text(c,'Presence',1303,526,11.5,white);
  names.forEach((title,k)=>{
    const y=rows[k]!,v=values[k]!;
    text(c,title,1371,y,11.5,k===active?white:light,'right');
    c.fillStyle=fade(c.createLinearGradient(1380,0,1532,0),k===0?'#308fff':k===1?'#60d581':'#121213',
      k===0?'#ffd52b':k===1?'#ef67c1':'#afafb1');
    c.fillRect(1380,y-1.5,152,3);
    box(c,1456,y-4,1,8,'#777');
    const x=1380+v*152;
    dot(c,x,y,4.4,black);dot(c,x,y,3.5,k===active?white:'#c4c4c6');
    if(k===active)knob=x;
    const val=k===0?String(round(2700+5400*v)):k===2?((v-.5)*1.74).toFixed(2):String(round(v*200-100));
    text(c,val,1579,y,11,white,'right');
  });
  header(c,1286,314,580,'Tone Curve');
  box(c,1304,616,269,63,'#161619');
  c.save();c.translate(0,70);c.scale(1,.855);
  for(let j=1;j<4;j++){box(c,1304+j*67,641,1,74,'#464648');box(c,1304,641+j*18,269,1,'#464648')}
  for(let k=0;k<3;k++){
    c.beginPath();
    for(let x=0;x<256;x+=2)c.lineTo(1304+x*1.05,713-lut[k]![x]!*70/255);
    c.lineWidth=1.8;c.strokeStyle=['#fa696d','#58dc8e','#8dc5ff'][k]!;c.stroke();
  }
  c.restore();
  button(c,1297,688,144,'Previous');button(c,1447,688,139,'Reset');
  c.save();c.translate(knob,rows[active]!+1);c.scale(.59,.59);cursor(c,0,0,b%1<.23);c.restore();
}
function film(c:C,photo:HTMLCanvasElement,developed:HTMLCanvasElement,name:string,i:number,b:number,p:number){
  box(c,0,724,1600,176,black);
  for(let j=0;j<2;j++){
    tool(c,'M-10 -7H10V6H-10ZM-4 9H4',25+35*j,742);
    text(c,String(j+1),25+35*j,742,10,white,'center');
  }
  tool(c,'M-7 0H7M0 -7L-7 0L0 7M19 0H33M26 -7L33 0L26 7',101,742);
  text(c,'All Photographs    /    12 photos    /    1 selected    /    '+name.slice(0,50),156,744,12);
  text(c,'Filter:      ★   ★   ★   ★   ★',1162,744);
  ['#d34145','#d5af30','#50a64c','#4369a9','#924291'].forEach((col,j)=>box(c,1333+j*15,738,11,11,col,2));
  box(c,1427,733,154,21,body,3);text(c,'Filters Off                          ▾',1436,744);
  // Reuse the small navigator proof across all presets. This avoids repeatedly
  // sampling a live video source while a new frame is arriving.
  for(let k=0;k<5;k++){
    const mini=previews[k]??=sheet(116,77);
    mini.fillStyle=black;mini.fillRect(0,0,116,77);
    fit(mini,photo,0,0,116,77);
    curves(k,p,b);develop(mini,k,b,p);
  }
  for(let j=0;j<12;j++){
    const x=12+j*132,on=j===(i<8?i+3:i-7);
    box(c,x,761,130,118,on?'#d7d7d7':'#4d4d50');
    box(c,x+6,775,118,79,'#191919');
    if(on)fit(c,developed,x+7,776,116,77);
    else if(j%6===5)fit(c,photo,x+7,776,116,77);
    else c.drawImage(previews[j%6]!.canvas,x+7,776);
    label(c,String(j+1),x+5,768,10,on?black:light);
    label(c,j%4?'★★★':'★★★★★',x+10,867,11,on?black:light);
    box(c,x+109,862,9,9,['#ef474a','#5d9eff','#85ca72','#ffc328'][j%4]!);
  }
  box(c,14,887,1570,5,body,2);box(c,14+(i<8?126*i:98*(i-8)),887,682,5,'#8d8d91',2);
}
function developFrame(i:number,b:number,a:RenderInput,p:number){
  // Submit the 3D pass before the CPU develops the negative.
  if(i===6||i===7)drawSculpture(plate??=sheet(1280,686,false),i===7,b,a);
  const {photo,hasInput}=getPhoto(i,b,p),[w,h]=dimensions(photo);
  const name=hasInput?fileName:i===5?'OKACHI_DOMINO_CLUB_0303.jpg':'桃の節句_富士と湖.jpg';
  const s=min(1030/w,595/h),dw=max(1,round(w*s)),dh=max(1,round(h*s));
  if(!source||source.canvas.width!==dw||source.canvas.height!==dh)source=sheet(dw,dh);
  source.fillStyle='#171719';source.fillRect(0,0,dw,dh);source.drawImage(photo,0,0,dw,dh);
  const z=min(201/dw,128/dh),pw=max(1,round(dw*z)),ph=max(1,round(dh*z));
  if(!proof||proof.canvas.width!==pw||proof.canvas.height!==ph)proof=sheet(pw,ph);
  proof.drawImage(source.canvas,0,0,pw,ph);
  curves(i,p,b);develop(source,i,b,p);
  if((i===6||i===7)&&plate)expose(source,plate.canvas,i===7,b,a,p);
  const print=i>=8?exposeEdition(source,i-8,b,a):i===1?reflection(source.canvas,b,a):source.canvas;
  return {print,preview:proof.canvas,name,hasInput};
}
export function drawLightroomFile(c:C,i:number,b:number,a:RenderInput):void{
  if(i<8)b=(b%16+16)%16;
  const p=intensity(i,b,a);
  // Keep the last developed image and its proof, before the live FX pass.
  // A video element keeps changing even if its reference remains the same.
  if(!paused||!displayed)displayed=developFrame(i,b,a,p);
  else curves(i,p,b); // film() also uses the shared LUT for the thumbnails.
  const {print,preview,name,hasInput}=displayed;
  const {width:dw,height:dh}=print;
  c.save();
  box(c,0,0,1600,900,black);box(c,223,50,1063,630,'#252527');
  const x=round(754-dw/2),y=round(365-dh/2);
  c.drawImage(print,x,y);
  applyArtwork(c,x,y,dw,dh);
  mark(c,11,32,25,26);
  const modules=['Library','Develop','Map','Book','Slideshow','Print','Web'];
  let pos=1555;
  for(let j=6;j>=0;j--){
    const t=modules[j]!;
    text(c,t,pos,27,16,j===1?white:'#939397','right');
    pos-=c.measureText(t).width+16;
    if(j>0)box(c,round(pos),19,1,16,'#444446');
    pos-=16;
  }
  box(c,223,680,1063,44,body);
  tool(c,'M-10 -7H10V7H-10ZM-7 -4H7V4H-7Z',249,702);
  tool(c,'M-11 -7H11V7H-11ZM0 -7V7',286,702);
  box(c,317,696,12,12,black,2);text(c,'Soft Proofing',338,702,12);
  text(c,'Fit    ▾',1101,702,12);box(c,1152,701,75,2,black);dot(c,1152+75*p,702,4,light);
  text(c,round(p*100)+'%',1269,702,12,white,'right');
  navigator(c,preview,name,i,p);controls(c,i,p,b,print,hasInput);
  film(c,preview,print,name,i,b,p);
  c.restore();
}
