import type { RenderInput } from '../../types';
import { phototype } from './phototype';
import { box, ellipse, fade, gothic, mincho, ramp, TAU, type, type C } from './print-tools';

export const poemNames=['雨の番地','月の活字','花信','すきま風','水の校正','夜行','たましいの送り','ひとり分','折り返し','始発前'] as const;
const verses=[
  ['屋根から','ひとつずつ','雨に番地が','振られる'],
  ['月を','一字だけ','空に残して','帰った'],
  ['ひらく音が','聞こえるほど','近くに','桃がある'],
  ['風は','すきまから','紙の向こうへ','抜けていく'],
  ['川面の','誤植を','指で直すと','橋が揺れた'],
  ['夜汽車の','窓辺の席を','桃の枝に','譲った'],
  ['消した字は','どの光に','乗って','帰るのか'],
  ['匙の上に','残っている','ひとり分の','春の海'],
  ['おもての','道を折ると','うらの夜に','出会う'],
  ['駅の灯が','まだ消えない','雛の頬が','先に明けた'],
] as const;
const base=['#071524','#170d08','#230914','#050512','#0c2545','#0c0d0f','#211004','#0a1b12','#110b27','#160717'];
const light=['#91d4f9','#f5c683','#ff526d','#eeff7c','#77dec8','#ec4930','#ef883f','#aee49a','#aba4ff','#ff755e'];
const white='#f7ecd8';
const {sin,cos,PI,floor}=Math;

// Each exposure is a syntactic unit. A full line stays on the bed so that
// a listener who arrives between two exposures can recover the sentence.
function lineOfType(c:C,text:string,x:number,y:number,size:number,color:string,face=mincho){
  c.font='600 '+size+'px '+face;
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y);
}
function aperture(c:C,x:number,y:number,w:number,h:number){
  c.beginPath();c.rect(x,y,w,h);c.clip();
}
function proof(c:C,i:number,b:number,a:RenderInput){
  const words=verses[i]!,page=floor(b/16)%4,word=words[page]!,all=words.join('')+'。';
  const t=TAU*b/64,u=b%16,hit=a.beatPulse;
  const stock=base[i]!,ink=light[i]!,show=ramp(u,1,8),leave=ramp(u,12,16);
  const active=.5-.5*cos(PI*u/8),selector=floor(u*word.length/16);
  const font=i%2?gothic:mincho;
  box(c,0,0,1600,900,stock);
  c.save();aperture(c,0,0,1600,764);
  switch(i){
    case 0:{
      // Movable strips of negative in the rain, stopping in reading order.
      for(let j=0;j<23;j++){
        const x=1493-63*j,at=j*31+(j%2?-1:1)*97*b;
        box(c,x-29,0,1,764,ink+'55');
        c.globalAlpha=.26;
        for(let k=-1;k<12;k++){
          const m=(k+floor(at/73)+256*all.length)%all.length;
          lineOfType(c,all[m]!,x,k*73+(at%73),51,ink);
        }
      }
      c.globalAlpha=1;
      for(let k=0;k<word.length;k++){
        const w=1334/word.length,x=134+k*w;
        const y=84+sin(t*4+.8*k)*88*(1-active)+ramp(u,12+k*.44,16)*696;
        box(c,x,y,w-8,578,stock);
        type(c,word[k]!,x+12,y+18,w-32,542,k===selector?ink:white,font,600);
      }
      break;
    }
    case 1:{
      // A photographic eclipse. A circle is the mask and its own type case.
      const x=740+376*sin(t*2),y=393,r=272+82*active+11*hit;
      ellipse(c,x,y,r+41,r+41,fade(c.createRadialGradient(x,y,r-3,x,y,r+41),ink,ink+'00'));
      ellipse(c,x,y,r,r,ink);
      type(c,word,126,142,1348,489,white,gothic);
      c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
      ellipse(c,x+118*cos(t*2),y,r*.96,r*.96,stock);
      c.globalCompositeOperation='difference';
      type(c,word,126,142,1348,489,ink,gothic);c.restore();
      for(let j=0;j<64;j++){
        const q=j*TAU/64+t;
        c.save();c.translate(x,y);c.rotate(q);box(c,0,-r-62,2,j%8?7:27,white);c.restore();
      }
      break;
    }
    case 2:{
      // Five petals recur around the selected word like the blades of a lens.
      c.translate(800,364);c.rotate(t*2);
      for(let k=0;k<30;k++){
        const q=TAU*k/30-.083*sin(u*PI/2);
        c.save();c.rotate(q);
        const y=170+68*sin(q*5+3*t)+103*active;
        c.globalAlpha=.54+.36*cos(q*5+t);
        type(c,word[k%word.length]!, -49,-y-127,98,143,k%3?ink:white,mincho,700);
        c.restore();
      }
      ellipse(c,0,0,132+31*a.bass,132+31*a.bass,ink);
      c.rotate(-t*2);lineOfType(c,word[selector]!,0,3,189,stock);break;
    }
    case 3:{
      const w=1507/word.length;
      for(let k=0;k<word.length;k++){
        const x=47+k*w;
        for(let j=0;j<14;j++){
          const y=48+48*j;
          c.save();aperture(c,0,y,1600,45);
          const dx=sin(j*.42+t*8+k)*(.09+active)*139+hit*31;
          type(c,word[k]!,x+dx,48,w-10,660,ink,gothic);
          c.restore();
        }
      }
      break;
    }
    case 4:{
      const h=217+119*active;
      type(c,word,150,373-h,1300,h,white);
      box(c,0,379,1600,2,ink);
      for(let j=0;j<30;j++){
        const dx=sin(t*12+j*.52)*(12+95*active)+j*a.bass;
        c.save();aperture(c,0,385+12*j,1600,8);
        c.translate(dx,758);c.scale(1,-1);
        type(c,word,150,373-h,1300,h,ink);c.restore();
      }
      break;
    }
    case 5:{
      const w=235*(1.34-.47*active);
      for(let j=-3;j<12;j++){
        const x=w*(j-u%2/2);
        for(const y of [44,678]){
          box(c,x+4,y,w-14,49,ink+'bc',8);box(c,x+w-5,y+9,4,31,white);
        }
      }
      for(let k=-1;k<3;k++){
        const x=800+(k-leave)*1483;
        box(c,x-726,119,1452,533,k===0?ink:'#968875',11);
        type(c,words[(k+page+4)%4]!,x-682,163,1364,448,stock,gothic);
        const s=16+13*hit;
        for(let j=0;j<4;j++)box(c,x-714+j*364,120,s,530,stock+'88');
      }
      break;
    }
    case 6:{
      const y=331+112*cos(t*2);
      c.globalCompositeOperation='lighter';
      for(let j=15;j>=0;j--){
        c.globalAlpha=j?.055+.025*a.high:1;
        const d=j*(.21+active*.79);
        type(c,word,155+18*d*sin(t*5),y-235-15*d*cos(t*5),1290,466,j?ink:white,mincho,600);
      }
      break;
    }
    case 7:{
      c.translate(800,390);
      for(let r=0;r<4;r++){
        const radius=131+86*r+active*34;
        const n=all.length*(r>1?2:1);
        for(let j=0;j<n;j++){
          const q=TAU*j/n+t*(r%2?-1:1)+.26*sin(u*PI/4);
          c.save();c.rotate(q);
          lineOfType(c,all[j%all.length]!,0,-radius,40+j%4,ink+(r===page?'ff':'ae'),gothic);
          c.restore();
        }
      }
      const r=89+15*hit;ellipse(c,0,0,r,r,ink);
      lineOfType(c,word[selector]!,0,0,127,stock,gothic);break;
    }
    case 8:{
      // Register the reverse by reflecting around the crease itself. Both
      // sheets share the same point on the baseline even as the fold moves.
      const hinge=1540-918*(show-leave)+28*sin(4*t);
      const squash=1-.27*active;
      type(c,word,93,90,1414,548,white,mincho,700);
      c.save();aperture(c,hinge,0,1600-hinge,764);
      box(c,hinge,0,1600-hinge,764,ink);
      c.translate(hinge*(1+squash),0);c.scale(-squash,1);
      type(c,word,93,90,1414,548,stock,mincho,700);
      c.restore();
      c.fillStyle=fade(c.createLinearGradient(hinge-115,0,hinge+91,0),'#0000','#000a','#fff8','#0000');
      c.fillRect(hinge-115,0,206,764);
      box(c,hinge,0,3,764,white);
      for(let k=-1;k<22;k++){
        const x=k*76+76*(b%2/2);
        const d=x-hinge;
        box(c,x,687-.13*Math.max(d,0),45,8,d>0?stock:ink);
      }
      break;
    }
    case 9:{
      // An exposure moves from left to right like the first train. Keep one
      // black sort sharp against the lamp even as the rest of the page fades.
      const w=1420/word.length;
      const exposed=ramp(u,0,11);
      const x=92+w*.5+exposed*(1420-w);
      const lit=Math.round(exposed*(word.length-1));
      c.fillStyle=fade(c.createRadialGradient(x,370,0,x,370,960),'#ffe5ae',ink+'e0','#32104400');c.fillRect(0,0,1600,764);
      for(let j=0;j<42;j++)box(c,0,699-j*16,1600,1+(42-j)*.069,'#2a0d3155');
      for(let k=0;k<word.length;k++){
        const gain=ramp(u,k*1.18,k*1.18+3.5)*(1-leave);
        const h=255+295*gain+11*hit;
        type(c,word[k]!,92+w*k,685-h,w-20,h,white,mincho,600);
      }
      const pos=92+w*lit;
      box(c,pos-4,44,w-12,678,white);
      type(c,word[lit]!,pos+10,68,w-40,617,stock,mincho,800);
      box(c,x,0,4+4*hit,764,ink);
      break;
    }
  }
  c.restore();
  // Lead-in and perforations stay fixed as the negative travels.
  box(c,54,776,1492,2,ink);
  for(let j=0;j<4;j++)box(c,66+j*25,815,17,25,j===page?white:ink+'60');
  lineOfType(c,all,800,824,35,white,mincho);
  lineOfType(c,String(101+i)+' / 0'+(1+page),1464,824,25,ink,'monospace');
}
export function nightProof(c:C,i:number,b:number,a:RenderInput){
  // Keep both the glass and the scanner on the existing optical rig.
  // Sweep into the letterforms in the middle of the phrase, always coming
  // back to the wide bed for the start and end of each new exposure.
  const travel=8-(i%3===0?7.87:5.68)*sin(b*PI/16);
  phototype(c,[3,4,5,7][i%4]!,travel,a,sheet=>proof(sheet,i,b,a));
}
