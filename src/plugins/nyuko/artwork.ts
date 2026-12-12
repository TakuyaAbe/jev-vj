type C=CanvasRenderingContext2D;
type Filter=(c:C,x:number,y:number,w:number,h:number)=>void;
const filters=new WeakMap<C,Filter>();
export function setArtworkFilter(c:C,filter:Filter|undefined) {
  if(filter) filters.set(c,filter);
  else filters.delete(c);
}

// Called at the boundary between the document and its surrounding chrome.
// Use the actual camera transform, including a dive into the artboard.
export function applyArtwork(c:C,x:number,y:number,w:number,h:number,stage:C=c) {
  const filter=filters.get(stage);
  if(!filter)return;
  const m=c.getTransform();
  const left=Math.max(0,Math.ceil(m.a*x+m.e));
  const top=Math.max(0,Math.ceil(m.d*y+m.f));
  const right=Math.min(c.canvas.width,Math.floor(m.a*(x+w)+m.e));
  const bottom=Math.min(c.canvas.height,Math.floor(m.d*(y+h)+m.f));
  if(right<=left||bottom<=top)return;
  c.save();
  try {
    c.resetTransform();
    c.globalAlpha=1;
    c.globalCompositeOperation='source-over';
    c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
    filter(c,left,top,right-left,bottom-top);
  } finally {c.restore()}
}
