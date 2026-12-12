import type {RenderInput} from '../../types';
import {box,dot,ellipse,gothic,label,line,mincho,points,ramp,TAU,type C} from './print-tools';
import {cell,column,ruby} from './layout-type';

export interface Book {
  title:string;
  chapter:string;
  folio:number;
  rows:number;
  paper:string;
  ink:string;
  reading:[string,string];
  paragraphs:string[];
}
interface Line {text:string; heading:boolean; paragraph:number}
const {sin,cos,PI}=Math;
const pageWidth=492,top=98,body=544;
const accent=['#245273','#694835','#8b4334','#1a343e','#2e425d','#443c32'];
const forbiddenStart='、。！？」』）】〕〉ぁぃぅぇぉっゃゅょァィゥェォッャュョー々';
const forbiddenEnd='「『（【〔〈';

// One character cell per full-width glyph. Punctuation can hang into the
// margin. A small kana or opening quote takes its preceding text along.
function compose(book:Book,i:number){
  const lines:Line[]=[];
  book.paragraphs.forEach((s,paragraph)=>{
    const heading=s.startsWith('＊');
    let text=heading?s.slice(1):'「『　'.includes(s[0]!)?s:'　'+s;
    while(text){
      const capacity=i===5&&paragraph>=6?16:book.rows;
      let count=Math.min(capacity,text.length);
      if(text.length>count){
        if('、。'.includes(text[count]!))count++;
        else while(count>2&&(forbiddenStart.includes(text[count]!)||forbiddenEnd.includes(text[count-1]!)))count--;
      }
      lines.push({text:text.slice(0,count),heading,paragraph});
      text=text.slice(count);
    }
  });
  return lines;
}

function furniture(c:C,book:Book,i:number){
  const {ink,paper,title,chapter,folio}=book;
  const tone=accent[i]!;
  box(c,128,23,987,707,'#1717185c');
  box(c,132,19,984,706,paper);
  for(const side of [-1,1]){
    const x=624+side*pageWidth,xx=x-side*59;
    const number=String(folio+(side<0?1:0)),head=side===1?title:chapter;
    const align=side===1?'right':'left';
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=tone;
    c.font='400 12px '+mincho;
    c.fillText(head,xx,58);
    if(i===1||i===4){
      box(c,xx,73,-side*369,.6,tone);
      label(c,number,xx,677,12,ink,450,align);
    }else if(i===3){
      box(c,xx,73,-side*27,.8,tone);
      label(c,number,xx,677,12,ink,450,align);
    }else{
      label(c,number,x-side*246,680,13,ink,410,'center');
    }
    const shade=c.createLinearGradient(624,0,624+side*22,0);
    shade.addColorStop(0,'#41322413');shade.addColorStop(1,'#41322400');
    c.fillStyle=shade;c.fillRect(624,19,side*22,706);
  }
  box(c,623.5,19,1,706,'#50402954');
  if(i===2){
    column(c,'三',1037,112,16,tone,22,mincho,400);
    box(c,1037,148,.6,39,tone);
    column(c,chapter,1037,209,31,ink,39,mincho,500);
    c.save();c.translate(1038,376);c.rotate(.5);
    ellipse(c,0,0,9,17,'#bb7c6c');ellipse(c,3,-14,3,5,paper);c.restore();
  }
  if(i===1){
    c.save();c.translate(211,549);c.rotate(-.18);
    c.fillStyle='#42624f';
    c.fill(new Path2D('M-16 13Q-2 -2 1 -19Q8 -30 21 -24L25 -13Q18 -12 17 0Q12 25 -12 23L-37 33L-25 17Z'));
    points(c,[24,-17,34,-15,24,-12],'#af8039');dot(c,14,-19,1.8,paper);
    line(c,'M7 1Q2 14 -14 12',paper,1.5);c.restore();
  }
  if(i===5)figure(c,267,535,ink,paper);
}

// A small engraved figure with staggered hatching, set inside the text wrap.
function figure(c:C,x:number,y:number,col:string,paper:string){
  c.save();c.translate(x,y);
  const loop=(r:number,w:number)=>{
    c.beginPath();
    for(let n=0;n<=144;n++){
      const t=TAU*n/144,rad=r+.65*sin(11*t)+.4*cos(17*t);
      c.lineTo(rad*cos(t),rad*sin(t));
    }
    c.closePath();c.strokeStyle=col;c.lineWidth=w;c.stroke();
  };
  loop(58,1.15);loop(51,.72);
  for(let k=0;k<8;k++){
    c.save();c.rotate(k*PI/4);
    points(c,[0,0,21,-51],col,.7);
    for(let m=0;m<7;m++)points(c,[-18+m*5,-52,-15+m*5,-55],col,.6);
    dot(c,4,-17,3.5,col);dot(c,-8,-42,4,col);dot(c,-8,-42,2.5,paper);
    if(k%2){
      ellipse(c,0,-32,9,6,col,.1);
      line(c,'M-7 -31Q-4 -27 6 -34',paper,1.6);
    }else{
      points(c,[-11,-33,0,-39,11,-33,0,-27,-11,-33],col,.9);
      points(c,[-11,-33,-11,-29,0,-23,11,-29,11,-33],col,.8);
      points(c,[0,-27,0,-23],col,.7);
    }
    c.restore();
  }
  label(c,'図１',0,81,12,col,470,'center');c.restore();
}
interface Spread {
  sheet:HTMLCanvasElement;
  left:number;
  right:number;
  pitch:number;
  em:number;
  columns:number[];
  lead:Line;
  next:Line;
}
let current:Book|undefined,cache:Spread|undefined;

function run(c:C,text:string,x:number,y:number,em:number,pitch:number,book:Book,variant=0){
  column(c,text,x,y,em,book.ink,pitch,variant?gothic:mincho,variant?500:400);
  const [word,kana]=book.reading;
  const at=text.indexOf(word);
  if(at>=0)ruby(c,kana,x,y+at*pitch,em,pitch*word.length,book.ink);
}
function composeSpread(book:Book,i:number){
  const sheet=document.createElement('canvas');
  sheet.width=2496;sheet.height=1488;
  const c=sheet.getContext('2d')!;c.scale(2,2);
  furniture(c,book,i);
  const lines=compose(book,i);
  const split=[11,11,8,10,10,10][i]!;
  const pitch=body/book.rows;
  const em=pitch*[.91,.86,.89,.93,.87,.905][i]!;
  const center=(n:number)=>{
    const recto=n<split;
    const start=recto?(i===2?946:1046):554;
    const width=recto&&i===2?246:352;
    const count=recto?split:lines.length-split;
    return start-width*(recto?n:n-split)/(count-1);
  };
  const aim=[0,7,0,6,4,4][i]!;
  const moving=lines.findIndex((row,k)=>row.paragraph===aim&&row.text.length===book.rows&&lines[k+1]?.paragraph===aim);
  const target=moving<0?0:moving;
  lines.forEach((row,n)=>{
    if(n===target||n===target+1)return;
    const x=center(n);
    if(row.heading){
      box(c,x-2,top+3,4,4,accent[i]!);
      run(c,row.text,x,top+20,em*.82,pitch*.93,book,1);
    }else run(c,row.text,x,top,em,pitch,book);
  });
  return {sheet,columns:lines.map((_,n)=>center(n)),lead:lines[target]!,next:lines[target+1]!,right:center(target),left:center(target+1),pitch,em};
}

// The diary counts four dancers from the window. On the second pass the
// first is absent: the other three keep dancing around her empty cell.
function rehearsal(c:C,ch:string,b:number,a:RenderInput,lift:number){
  const ensemble=ramp(b,6,7.6)-ramp(b,9.8,11);
  const absent=ramp(b,7.7,8)-ramp(b,9,9.6);
  const size=1+lift*(1-ensemble)*(1.3+.28*a.bass);
  for(let n=3;n>=0;n--){
    if(n&&ensemble===0)continue;
    const phase=b*PI/2+n*PI/2;
    const jump=(.5+.5*sin(phase))**2;
    c.save();
    c.translate((1.5-n)*1.14*ensemble,ensemble*(.33-jump*(.76+.61*a.bass)));
    c.rotate(.16*ensemble*cos(phase));c.scale(size,size);
    if(!n&&absent){
      c.lineWidth=.027;c.strokeStyle='#184baa';c.strokeRect(-.5,-.5,1,1);
      c.globalAlpha=1-absent;
    }
    box(c,-.5,-.5,1,1,n%2?'#202a43':'#1754b5');
    c.fillStyle='#fffdf4';c.font='400 120px '+mincho;
    c.textAlign='center';c.textBaseline='middle';c.scale(1/120,1/120);
    cell(c,ch,0,0,110);
    c.restore();
  }
}

// On the eighth step the two strokes bow to each other. A second bow
// opens the opposite page, where the same glyph has arrived upside down.
function eighth(c:C,b:number,a:RenderInput,lift:number){
  const bow=(at:number)=>ramp(b,at,at+.62)-ramp(b,at+.75,at+1.46);
  const nod=bow(5.1)+bow(6.95);
  const reverse=ramp(b,7.85,8.6)-ramp(b,10,11.3);
  c.font='600 236px '+mincho;
  c.textAlign='center';c.textBaseline='middle';
  const imprint=()=>{
    for(const side of [-1,1]){
      c.save();
      c.translate(side*82,67);
      c.rotate(-side*nod*(.31+.19*a.bass));
      c.translate(-side*82,-67);
      c.beginPath();c.rect(side<0?-142:0,-140,142,280);c.clip();
      c.fillText('八',0,0);c.restore();
    }
  };
  const w=1+1.35*reverse;
  c.save();c.globalAlpha=lift*.97;
  box(c,-w*.5,-.5,w,1,'#fffaf1');
  c.restore();
  c.save();c.scale(1/236,1/236);
  c.translate(159*reverse,0);
  c.fillStyle='#151620';imprint();
  if(reverse>0){
    c.translate(-318,0);c.scale(-1,-1);
    c.globalAlpha=reverse;c.fillStyle='#bf2419';imprint();
  }
  c.restore();
  if(lift>.98){
    c.strokeStyle='#3267a8';c.lineWidth=.0028;
    c.strokeRect(-w/2,-.5,w,1);
    for(const x of [-w/2,w/2])for(const y of [-.5,.5])box(c,x-.012,y-.012,.024,.024,'#3267a8');
  }
}

function proof(c:C,spread:Spread,book:Book,i:number,b:number,a:RenderInput){
  const {left,right,pitch,em,lead,next}=spread;
  const begin=[5.7,6.6,7,6.1,5.5,7.2][i]!;
  const end=[9.4,9,9.2,9.5,8.9,8.65][i]!;
  const move=ramp(b,begin,end)-ramp(b,15.2,16);
  const tighten=ramp(b,3.8,6.65)-ramp(b,15.2,16);
  const inspect=ramp(b,1.6,4.6)-ramp(b,11,14.9);
  const travel=sin(move*PI);
  const across=.5-.5*(1-2*move)**5;
  const x=left+(right-left)*across;
  const tight=body/(book.rows+1);
  const y=top+(body-tight)*ramp(move,.12,.88);
  const zoom=1+inspect*([1.45,.86,1.28,1.67,.91,.59][i]!+.018*a.bass);
  const focusX=x+([14,-16,26,-15,51,-68][i]!);
  const hold=i===3?ramp(b,4.1,5.9)-ramp(b,7.5,8.8):0;
  const focusY=(202+330*move)*(1-hold)+(top+pitch*11.5)*hold;
  c.save();c.translate(624,372);c.scale(zoom,zoom);
  const maxPan=Math.max(0,492-560/zoom);
  const pan=Math.max(-maxPan,Math.min(maxPan,(focusX-624)*inspect));
  c.translate(-624-pan,-372-(focusY-372)*inspect);
  c.drawImage(spread.sheet,0,0,1248,744);
  // Dance rehearsal: the typeset columns trade a single baseline like bodies
  // learning a step. The two live runs are composed underneath this pass.
  if(i===4||i===1){
    const open=i===4?(ramp(b,.25,2)-ramp(b,7,9)):(ramp(b,0,1.4)-ramp(b,4,6));
    for(const [n,cx] of spread.columns.entries()){
      if(cx===left||cx===right||(i===1&&n===spread.columns.length-1)||(i===4&&n%3))continue;
      const w=em*1.6;
      const dy=i===4?(16+5*a.beatPulse)*open*sin(n*1.7-b*PI/2):0;
      const dx=i===1?.56*em*open*sin(.68*n-b*.7):0;
      if(dx||dy){
        box(c,cx-w*.5,top-2,w,body+10,book.paper);
        c.drawImage(spread.sheet,(cx-w*.5)*2,(top-2)*2,w*2,(body+10)*2,cx-w*.5+dx,top-2+dy,w,body+10);
      }
    }
  }
  const p=pitch+(tight-pitch)*tighten;
  run(c,lead.text,right,top,em,p,book);
  const rest=ramp(move,.2,.8);
  run(c,next.text.slice(1),left,top+(1-rest)*pitch,em,pitch,book);
  // Leave a clear passage between columns for the selected sort.
  const selected=inspect>.84&&move<1&&hold<.45;
  const eighthStep=i===2&&next.text[0]==='八';
  const lift=eighthStep?ramp(b,3.45,5)-ramp(b,11.4,13.2):i===4?ramp(b,4,5.9)-ramp(b,11,12.7):0;
  if(lift){
    const sx=x+(624+pan-x)*lift;
    const sy=(y+em*.5)*(1-lift)+(372+(focusY-372)*inspect)*lift;
    const scale=em*1.12*(1-lift)+lift*((eighthStep?373:218)+34*a.sub)/zoom;
    c.save();c.translate(sx,sy);c.scale(scale,scale);
    if(eighthStep)eighth(c,b,a,lift);
    else rehearsal(c,next.text[0]!,b,a,lift);
    c.restore();
  }else{
    c.save();c.translate(x,y+em*.5);c.scale(1-.34*travel,1-.34*travel);c.translate(-x,-y-em*.5);
    if(selected)box(c,x-em*.56,y,em*1.12,pitch,'#1754b5');
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=selected?'white':book.ink;
    c.font='400 '+em+'px '+mincho;
    cell(c,next.text[0]!,x,y+em*.5,em);c.restore();
  }
  if(i===2&&b<4.2&&!lift){
    // Reveal a chapter from the title, following the right-to-left reading order.
    for(const [k,cx] of spread.columns.entries()){
      const start=.21*(k-6);
      const fraction=ramp(b,start,start+.83);
      if(fraction<1)box(c,cx-15,top-2+(body+18)*fraction,32,(body+18)*(1-fraction),book.paper);
    }
  }
  if(hold>0){
    const at=lead.text.indexOf(book.reading[0]);
    if(at>=0){
      const yy=top+at*p;
      c.save();c.globalAlpha=hold;
      box(c,right+em*.52,yy-1,em*.57,p+1,book.paper);
      ruby(c,book.reading[1],right+10*(1-hold),yy,em,p,book.ink);
      c.lineWidth=.45;c.strokeStyle='#466aaf';
      c.strokeRect(right+em*.49,yy-1,em*.61,p+2);c.restore();
    }
  }
  if(inspect>0){
    c.save();c.globalAlpha=inspect*.48;
    c.strokeStyle='#a6429b';c.lineWidth=.48/zoom;
    for(const edge of [188,680])c.strokeRect(edge,top-2,380,body+4);
    c.restore();
    if(move===1&&b%1<.68)box(c,x-em*.57,y+em,em*1.14,1.1/zoom,'#183768');
  }
  c.restore();
}

export function novel(c:C,book:Book,i:number,b:number,a:RenderInput){
  if(current!==book||!cache){
    current=book;cache=composeSpread(book,i);
  }
  c.save();c.beginPath();c.rect(0,0,1248,744);c.clip();
  box(c,0,0,1248,744,'#565759');
  proof(c,cache,book,i,b,a);
  c.restore();
}
