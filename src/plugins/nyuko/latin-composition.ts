import type {RenderInput} from '../../types';
import {box,ramp,type C} from './print-tools';

const face='Baskerville, "Times New Roman", serif';
const paper='#13161c', ink='#ebdfcb', red='#ff593e';
const measure=380, em=15.75, pitch=em*14/11, top=111, rows=27;
const word='minamimon';
const story=[
  'On the third night of March one of the five musicians put down his drum. A small bare foot had appeared under the hem of the empress’s gown.',
  '“Mind the stairs,” he said.',
  'She took the seven steps in a single bound. At the bottom she slipped off eleven of her twelve robes and folded them neatly on the red felt. In the twelfth she went out to catch the last train of the evening.',
  'It was a little after midnight. The man at the ticket window was asleep with his cheek on a map of the river. She put a peach stone in the brass dish and waited.',
  '“How far?” he said, without opening his eyes.',
  'She had quite forgotten the name. Six hundred years had gone by since anyone had asked her that.',
  'A train passed overhead. The loose panes in the window began to rattle and there it was, the name of her station, over and over in the glass.',
];

function movement(b:number) {
  const inspect=ramp(b,1.5,5)-ramp(b,11,15);
  const zoom=1+1.85*inspect+1.16*(ramp(b,5,8)-ramp(b,9,11));
  return {inspect,zoom};
}

// The middle line is the active text range. Its neighbours follow outwards.
function tracking(b:number,offset:number){
  const delay=Math.abs(offset)*.21;
  const tight=ramp(b,3.2+delay,6.8+delay)-ramp(b,11.6-delay,15.2-delay);
  return Math.round(102-140*tight);
}

export function latinCompositionState(b:number) {
  return {font:'Baskerville',style:'Regular',size:11,leading:14,
    tracking:tracking(b,0),zoom:Math.round(100*movement(b).zoom),page:37};
}

function verso(c:C,bodySize:number) {
  c.fillStyle=red;c.textAlign='center';c.font='italic 22px '+face;
  c.fillText('iii',378,127);
  c.fillStyle=ink;c.font='italic 46px '+face;
  c.fillText('The South Gate',378,184);
  c.textAlign='left';c.font=bodySize+'px '+face;
  let y=top+pitch*6;
  const space=c.measureText(' ').width;
  for(const [paragraph,text] of story.entries()){
    const words=text.split(' ');
    const widths=words.map(s=>c.measureText(s).width);
    for(let start=0;start<words.length;){
      const indent=!start&&paragraph?bodySize:0;
      const width=measure-indent;
      let end=start, occupied=0;
      while(end<words.length&&(end===start||occupied+widths[end]!+(end-start)*space*.83<=width)){
        occupied+=widths[end++]!;
      }
      const gap=end===words.length||end===start+1?space:(width-occupied)/(end-start-1);
      let x=188+indent;
      for(let k=start;k<end;k++){
        c.fillText(words[k]!,x,y);
        x+=widths[k]!+gap;
      }
      start=end;y+=pitch;
    }
  }
}

function compose(){
  const sheet=document.createElement('canvas');
  sheet.width=1968;sheet.height=1412;
  const c=sheet.getContext('2d')!;
  c.scale(2,2);c.translate(-132,-19);
  box(c,132,19,984,706,paper);
  box(c,623.5,19,1,706,'#00070d');
  c.textAlign='center';c.fillStyle=ink;
  for(const x of [378,870]){
    c.font='11px '+face;c.letterSpacing='2.25px';
    c.fillText(x===378?'THE THIRD NIGHT':'THE SOUTH GATE',x,64);
    c.letterSpacing='0px';c.font='15px '+face;
    c.fillText(x===378?'36':'37',x,683);
  }
  // Match the advance of Baskerville on hosts with a different serif.
  // Set the actual type size before breaking lines, keeping glyphs unscaled.
  c.font=em+'px '+face;
  const bodySize=em*(em*4.938)/c.measureText(word).width;
  verso(c,bodySize);
  return {sheet,bodySize,width:c.measureText(word).width};
}

let edition:ReturnType<typeof compose>|undefined;

function recto(c:C,b:number,{bodySize,width}:ReturnType<typeof compose>,zoom:number,a:RenderInput){
  c.font=bodySize+'px '+face;c.textBaseline='alphabetic';c.textAlign='left';
  const opacity=c.globalAlpha;
  const selected=b>=3.6&&b<5.25;
  for(let i=0;i<rows;i++){
    const offset=i-(rows-1)/2, y=top+i*pitch;
    const units=tracking(b,offset), spacing=em*units/1000;
    const w=width+(word.length-1)*spacing;
    // Anchor the two ends of the line. A fifth word can enter once the
    // spaces between each outer pair and the new word clear a thin space.
    const room=measure-4*w;
    const resolved=room>=w+em*.72;
    const gap=resolved?(room-w)/4:Math.min(em*(.4-.22*ramp(room-w,-em,em*.72)),room/3);
    const left=680+w+gap,right=1060-2*w-gap;
    const middle=870-w/2;
    const active=selected&&!offset;
    c.letterSpacing=spacing+'px';
    if(active)box(c,left-.5,y-em*.9,w+1,pitch,'#3873c7');
    c.fillStyle=ink;
    c.fillText(word,680,y);c.fillText(word,1060-w,y);
    c.fillText(word,right,y);
    if(active)c.fillStyle='white';
    c.fillText(word,left,y);
    if(resolved){
      c.fillStyle=red;
      c.globalAlpha=opacity*(.82+.18*a.beatPulse);
      c.fillText(word,middle,y);
      c.globalAlpha=opacity;
      if(!offset&&!active&&b%1<.62)box(c,middle+w+1,y-em*.9,1.35/zoom,pitch,ink);
    }
  }
}

export function latinComposition(c:C,b:number,a:RenderInput):void{
  edition??=compose();
  const {inspect,zoom}=movement(b);
  c.save();c.beginPath();c.rect(0,0,1248,744);c.clip();
  box(c,0,0,1248,744,'#4c4e51');
  c.translate(624,372);c.scale(zoom,zoom);
  c.translate(-624-246*inspect,-372);
  box(c,129,22,987,707,'#0b0b0e78');
  c.drawImage(edition.sheet,132,19,984,706);
  recto(c,b,edition,zoom,a);
  if(inspect>0){
    c.strokeStyle='#bf4c9f';c.globalAlpha*=inspect*.55;
    c.lineWidth=.65/zoom;c.strokeRect(680,top-em*.9,measure,rows*pitch);
  }
  c.restore();
}
