// Two masters on the same sheet. Only the master moves: paper grain and
// fibres stay still as registration changes, including during a re-feed.
const vertex = `#version 300 es
void main() {
  gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform sampler2D image;
uniform sampler2D grain;
uniform vec2 size, registration;
uniform float scale, feed, drum, pressure;
uniform vec2 plates;
out vec4 color;

vec4 noiseAt(vec2 p) {return texture(grain,p/512.)-.5;}

// Neutral highlights favour pink, shadows favour blue. Preserve the warm
// and cool hue contrast even when the source colours have equal value.
vec2 separate(vec2 p) {
  vec2 bounds=vec2(textureSize(image,0));
  vec4 raw=texture(image,clamp(p,vec2(.5),size-.5)/bounds);
  vec3 rgb=mix(vec3(1.),raw.rgb,raw.a);
  float k=clamp((.975-dot(rgb,vec3(.27,.61,.12)))*1.04,0.,1.);
  float chroma=rgb.r-dot(rgb.gb,vec2(.36,.64));
  float duotone=k*(1.-k)*(.47-k)*1.4;
  vec2 coverage=vec2(k)+vec2(duotone,-duotone)+
    vec2(min(.82*chroma,1.08*chroma),-.73*chroma);
  return clamp(coverage,0.,1.);
}

// Using area, rather than radius, keeps the optical density linear. Start
// with round isolated dots and end with shrinking holes in a solid field.
float screenAt(vec2 p, vec2 axis, float spacing, float tone, float grit) {
  vec2 lattice=mat2(axis.x,-axis.y,axis.y,axis.x)*p/spacing;
  vec4 rnd=noiseAt(floor(lattice)+.5);
  vec2 d=fract(lattice)-.5+.094*rnd.xy;
  d*=vec2(1.+.22*rnd.z,1.-.22*rnd.z);
  float r=dot(d,d);
  float tail=max(0.,.5-r);
  float area=r<.25 ? 3.14159*r : 1.-3.43363*tail*tail;
  float coverage=tone+(.084*rnd.w+.16*grit)*tone*(1.-tone)*4.;
  float mark=smoothstep(area-.12,area+.12,coverage);
  // Some continuous ink holds fine type together below one screen cell.
  float strength=smoothstep(0.,.09,tone)*(1.-smoothstep(.91,1.,tone));
  return mix(tone,mark,.87*strength);
}

void main() {
  vec2 pixel=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  vec2 p=pixel/scale;
  vec4 tooth=noiseAt(p);
  vec4 coarse=noiseAt(p*.33);
  vec4 fibre=noiseAt(p*vec2(.071,.64));
  vec4 cloud=noiseAt(p*vec2(.026,.031));
  float delta=pixel.y/size.y-feed+cloud.z*.007+(pixel.x/size.x-.5)*drum*.017;
  float band=smoothstep(-.009,.008,delta)*(1.-smoothstep(.095,.39,delta));
  // The sheet slips just before the roller makes contact. The just-printed
  // edge has a little extra ink under pressure, then settles into register.
  float lip=smoothstep(-.044,-.009,delta)*(1.-smoothstep(-.009,.008,delta));
  vec2 slide=registration+drum*(band+.25*lip)*vec2(4.+pressure*6.,9.);
  vec2 r=pixel+scale*(slide*.66+coarse.xy*.5);
  vec2 b=pixel-scale*(slide*.34+coarse.zw*.5);
  vec2 levels=vec2(separate(r).x,separate(b).y);
  vec2 master=drum>0. ? vec2(.91,.03) : vec2(.03,.91);
  levels=min(vec2(1.),levels*(1.+(.23*lip-band)*master));
  vec2 textureInk=tooth.zw+.64*coarse.xy+.46*cloud.xy;
  vec2 ink=vec2(
    screenAt(r/scale,vec2(.965926,.258819),5.55,levels.x,textureInk.x),
    screenAt(b/scale,vec2(.798636,.601815),5.08,levels.y,textureInk.y)
  );
  // Dry ink reveals larger fibres and the occasional pinhole in the master.
  vec2 dry=smoothstep(vec2(.49),vec2(.89),textureInk+.21*fibre.zw);
  ink*=plates*clamp(.978+.062*textureInk+.05*cloud.wy-.36*dry,0.,1.);
  vec3 paper=vec3(1.,.97647,.91373)+.061*tooth.x+.036*coarse.w+.026*fibre.y+.018*cloud.w;
  vec3 pink=vec3(1.,.2,.49), blue=vec3(.0941,.32549,.85882);
  vec3 printColor=paper*mix(vec3(1.),pink,ink.x)*mix(vec3(1.),blue,ink.y);
  color=vec4(printColor,1.);
}`;

type Print = (source:HTMLCanvasElement,pass:number,x:number,y:number,feed:number,drum:number,bass:number)=>HTMLCanvasElement;
const seed = () => {
  let n=724031;
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)>>>24);
};

function gpu():Print|undefined {
  const sheet=document.createElement('canvas');
  const gl=sheet.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
  if(!gl) return;
  const program=gl.createProgram()!;
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
    const shader=gl.createShader(type)!;
    gl.shaderSource(shader,source); gl.compileShader(shader);
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) {
    console.warn('RISO',gl.getProgramInfoLog(program)); return;
  }
  gl.useProgram(program);
  const uniform=(name:string)=>gl.getUniformLocation(program,name);
  const size=uniform('size'), reg=uniform('registration'), scale=uniform('scale');
  const pressure=uniform('pressure'), plates=uniform('plates'), drum=uniform('drum'), feed=uniform('feed');
  gl.uniform1i(uniform('grain'),1);
  const texture=(unit:number,wrap:number)=>{
    gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  }
  texture(gl.TEXTURE1,gl.REPEAT);
  const random=seed();
  const noise=new Uint8Array(512*512*4);
  for(let i=0;i<noise.length;i++)noise[i]=random();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,512,512,0,gl.RGBA,gl.UNSIGNED_BYTE,noise);
  texture(gl.TEXTURE0,gl.CLAMP_TO_EDGE);
  sheet.addEventListener('webglcontextlost',e=>{ e.preventDefault(); print=software(); });
  sheet.addEventListener('webglcontextrestored',()=>{ print=undefined; });
  // All documents fit inside the program frame. Keep the backing store and
  // GPU texture across cuts, and draw into the active bottom-left rectangle.
  sheet.width=1600;sheet.height=900;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,sheet.width,sheet.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  return (source,pass,x,y,front,plate,bass)=>{
    const {width:w,height:h}=source;
    gl.viewport(0,0,w,h);
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
    gl.uniform2f(size,w,h); gl.uniform1f(scale,Math.max(.66,Math.min(w/1248,h/744)));
    gl.uniform2f(reg,x,y); gl.uniform2f(plates,pass===2?0:1,pass===1?0:1);
    gl.uniform1f(feed,front); gl.uniform1f(drum,plate); gl.uniform1f(pressure,bass);
    gl.drawArrays(gl.TRIANGLES,0,3);
    return sheet;
  };
}

// Bound the readback on machines without WebGL. Cache the screen and
// paper separately from the changing RGB source. Output stays full size.
function software():Print {
  const work=document.createElement('canvas'), sheet=document.createElement('canvas');
  const ctx=work.getContext('2d',{willReadFrequently:true})!, dest=sheet.getContext('2d')!;
  let pink:Uint8Array, blue:Uint8Array, grain:Int8Array, result:ImageData;
  function screen(w:number,h:number,angle:number,spacing:number) {
    const mask=new Uint8Array(w*h), random=seed();
    const c=Math.cos(angle)/spacing, s=Math.sin(angle)/spacing;
    for(let y=0,j=0;y<h;y++) for(let x=0;x<w;x++,j++){
      const u=x*c+y*s, v=y*c-x*s;
      const r=(u-Math.floor(u)-.5)**2+(v-Math.floor(v)-.5)**2;
      mask[j]=Math.min(255,Math.max(0,255*(r<.25?Math.PI*r:1-3.43*(.5-r)**2)+.19*(random()-128)));
    }
    return mask;
  }
  const clamp=(n:number)=>n<0?0:n>1?1:n;
  const dot=(tone:number,threshold:number)=>.2*tone+.8*clamp((255*tone-threshold)/74+.5)*Math.min(1,tone*8);
  return (source,pass,x,y,front,drum,bass)=>{
    if(source.width!==sheet.width || source.height!==sheet.height || !result){
      const ratio=Math.min(1,820/source.width,600/source.height);
      sheet.width=source.width; sheet.height=source.height;
      const w=work.width=Math.max(1,Math.round(source.width*ratio));
      const h=work.height=Math.max(1,Math.round(source.height*ratio));
      pink=screen(w,h,.262,3.9); blue=screen(w,h,.646,3.54);
      const random=seed();
      grain=Int8Array.from({length:w*h},()=>.1*(random()-128));
      result=ctx.createImageData(w,h);
    }
    const {width:w,height:h}=work;
    ctx.fillStyle='white'; ctx.fillRect(0,0,w,h); ctx.drawImage(source,0,0,w,h);
    const src=ctx.getImageData(0,0,w,h).data, out=result.data;
    const scale=Math.max(.5,w/1248);
    for(let row=0;row<h;row++){
      const band=clamp((row/h-front)*55)*clamp((front+.39-row/h)*3.2);
      const dx=Math.round(scale*(x+drum*band*(6+8*bass)));
      const dy=Math.round(scale*(y+drum*band*14));
      const p=pass===2?0:drum>0?1-.91*band:1;
      const q=pass===1?0:drum<0?1-.91*band:1;
      const r=Math.min(h-1,Math.max(0,row+dy))*w;
      for(let k=0;k<w;k++){
        const i=r+Math.min(w-1,Math.max(0,k+dx)), j=row*w+k;
        const a=i*4,b=j*4;
        const red=clamp(1+(.58*src[a]!-.81*src[a+1]!-.77*src[a+2]!)/255);
        const cyan=clamp(1+(-src[b]!-.35*src[b+1]!+.35*src[b+2]!)/255);
        const m=dot(red,pink[i]!)*p, n=dot(cyan,blue[j]!)*q;
        const g=grain[j]!;
        out[b]=255*(1-.905*n)+g;
        out[b+1]=249*(1-.8*m)*(1-.675*n)+g;
        out[b+2]=233*(1-.51*m)*(1-.14*n)+g; out[b+3]=255;
      }
    }
    ctx.putImageData(result,0,0);
    dest.drawImage(work,0,0,sheet.width,sheet.height);
    return sheet;
  };
}

let print:Print|undefined;
/** 0 alternating feed, 1 pink, 2 blue, 3 registered, 4 off register. */
export function risograph(source:HTMLCanvasElement,pass:number,beat:number,bass:number):HTMLCanvasElement {
  if(!source.width || !source.height) return source;
  if(!print)print=gpu()??software();
  const t=beat*Math.PI/4, kick=Math.exp(-6*(beat%1));
  const shift=pass===4?17+8*bass+6*kick:pass===0?1.8+3.8*bass+3.2*kick:0;
  const x=shift*(.82+.31*Math.sin(t*3)),y=shift*(.17+.46*Math.cos(t*2));
  const feed=pass===0?(beat%4)*.375-.43:2;
  return print(source,pass,x,y,feed,beat%8<4?1:-1,bass);
}
