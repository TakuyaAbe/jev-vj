// Keep WebKit's synchronous part of JPEG capture off the input thread.
const surface=new OffscreenCanvas(1,1);
const ctx=surface.getContext('2d',{alpha:false})!;
self.onmessage=async({data:{frame,ticket}}:MessageEvent<{frame:ImageBitmap;ticket:number}>)=>{
  try{
    if(surface.width!==frame.width||surface.height!==frame.height){
      surface.width=frame.width;surface.height=frame.height;
    }
    ctx.drawImage(frame,0,0);
    const blob=await surface.convertToBlob({type:'image/jpeg',quality:.92});
    self.postMessage({ticket,blob});
  }catch{
    self.postMessage({ticket,blob:null});
  }finally{frame.close()}
};
export {};
