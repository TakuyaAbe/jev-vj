import { mincho } from '../press/composition';

type C = CanvasRenderingContext2D;

// Coordinates refer to the horizontal centre and the top of the first em.
// Use full em advances so side bearings and kana rhythm survive the rotation.
export function cell(c:C, ch:string, x:number, y:number, em:number) {
  if (ch === '　') return;
  if ('、。，．'.includes(ch)) {
    c.fillText(ch, x + .53*em, y - .54*em);
  } else if ('「」『』【】（）［］〈〉《》…／—〜'.includes(ch)) {
    c.save(); c.translate(x,y); c.rotate(Math.PI/2); c.fillText(ch,0,0); c.restore();
  } else if (ch === 'ー') {
    c.save(); c.translate(x,y); c.rotate(Math.PI/2); c.scale(1,-1); c.fillText(ch,0,0); c.restore();
  } else if ('ぁぃぅぇぉゃゅょっァィゥェォャュョッヵヶ'.includes(ch)) {
    c.fillText(ch, x+.08*em, y-.09*em);
  } else {
    c.fillText(ch,x,y,em);
  }
}

export function column(c:C, text:string, x:number, top:number, em:number, color:string,
  pitch=em*1.12, family=mincho, weight=500) {
  c.font=weight+' '+em+'px '+family;
  c.fillStyle=color; c.textAlign='center'; c.textBaseline='middle';
  let y=top+em*.5;
  // Two half-width numerals share one em (縦中横).
  for (let j=0; j<text.length; j++) {
    let ch=text[j]!;
    if (ch>='0' && ch<='9' && j+1<text.length && text[j+1]!>='0' && text[j+1]!<='9')
      ch+=text[++j]!;
    cell(c,ch,x,y,em); y+=pitch;
  }
}

export function ruby(c:C, text:string, x:number, top:number, em:number, length:number, color:string) {
  const pitch=Math.min(length/text.length,em*.57), size=Math.min(em*.48,pitch);
  column(c,text,x+em*.79,top+(length-pitch*text.length+pitch-size)/2,size,color,pitch);
}

// One unbroken Latin line wraps down the page. Offset and pitch share
// the same units so a word cut by the bottom continues in the next column.
const river='minamimon'.repeat(12);
export function minamimon(c:C,x:number,y:number,width:number,height:number,
  pitch:number,offset:number,color:string) {
  if(height<.01) return;
  c.save(); c.translate(x+width/2,y); c.rotate(Math.PI/2);
  c.beginPath(); c.rect(0,0,height,width); c.clip();
  c.font='900 80px "Helvetica Neue", Helvetica, Arial, sans-serif';
  c.textBaseline='alphabetic'; c.textAlign='left'; c.fillStyle=color;
  const measure=c.measureText(river);
  c.translate(-((offset%pitch)+pitch)%pitch,0);
  c.scale(12*pitch/measure.width,width/(measure.actualBoundingBoxAscent+measure.actualBoundingBoxDescent));
  c.fillText(river,0,measure.actualBoundingBoxAscent);
  c.restore();
}
