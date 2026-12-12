type C=CanvasRenderingContext2D;

// Keep a single composited frame so camera zooms sample across panel edges.
// Only the small strips which vary between cues need additional storage.
export function shell(scale:number,background?:string) {
  const canvas=document.createElement('canvas');
  canvas.width=1600*scale;canvas.height=900*scale;
  const context=canvas.getContext('2d')!;
  context.scale(scale,scale);
  if(background){
    context.fillStyle=background;context.fillRect(0,0,1600,900);
  }
  // All four edges must be integer pixels at the original render scale.
  function strip(x:number,y:number,w:number,h:number) {
    const images=new Map<string,HTMLCanvasElement>();
    let active:string|undefined;
    return (key:string,paint:(c:C)=>void)=>{
      if(active===key)return;
      let image=images.get(key);
      if(!image){
        image=document.createElement('canvas');
        image.width=w*scale;image.height=h*scale;
        const c=image.getContext('2d')!;
        c.setTransform(scale,0,0,scale,-x*scale,-y*scale);
        if(background){
          c.fillStyle=background;c.fillRect(x,y,w,h);
        }
        paint(c);
        images.set(key,image);
      }
      context.save();
      context.resetTransform();
      if(!background)context.clearRect(x*scale,y*scale,image.width,image.height);
      context.drawImage(image,x*scale,y*scale);
      context.restore();
      active=key;
    };
  }
  return {canvas,context,strip};
}
