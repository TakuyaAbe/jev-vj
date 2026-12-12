import {type C,TAU,fade,fill,line,points,ellipse,dot} from './print-tools';

const {cos,sin,PI}=Math;
const hishiLayers=[
  ['#a4d058','#58822b','#325c29'],['#fffce8','#f5e3bd','#d9b991'],['#ffabc1','#f1718c','#bc4566'],
] as const;

export function hishi(c:C,x:number,y:number,width:number){
  c.save();c.translate(x,y);c.scale(width/200,width/200);c.lineJoin='round';
  for(let k=0;k<3;k++){
    const [top,lit,dark]=hishiLayers[k]!;
    const v=6-k*20;
    points(c,[-100,v,0,v+43,0,v+64,-100,v+20],lit);
    points(c,[100,v,0,v+43,0,v+64,100,v+20],dark);
    points(c,[-100,v,0,v-42,100,v,0,v+43],top);
    points(c,[-98,v+1,0,v+43,98,v+1],'#fff8e792',2.4);
  }
  for(let k=0;k<64;k++){
    const xx=sin(k*23.4)*82;
    ellipse(c,xx,-34+(1-Math.abs(xx/90))*31*sin(k*4),2.1,1.4,k%2?'#fff0d86e':'#b4596733');
  }
  c.restore();
}

export function sakura(c:C,x:number,y:number,width:number){
  c.save();c.translate(x,y);c.scale(width/200,width/200);
  fill(c,'M-97 36 Q-101 -42 -59 -59 Q13 -94 100 -53 L57 53 Q-42 98 -97 36','#506424');
  const pink=fade(c.createRadialGradient(-32,-52,7,4,5,91),'#fff6e7','#ffb3bd','#e4657f');
  ellipse(c,0,1,89,70,pink,-.24);
  c.save();c.clip();
  for(let j=0;j<202;j++){
    const xx=sin(j*5.3)*89,yy=sin(j*53.1)*68;
    ellipse(c,xx,yy,7+(j%5),5+(j%4),j%3?'#ffecce51':'#da3a5d42',j*9);
  }
  c.restore();
  fill(c,'M-99 -12 Q-57 38 -5 4 Q41 -22 100 -54 Q88 10 48 47 Q-30 104 -97 34Z',
    fade(c.createLinearGradient(-53,1,32,50),'#869936','#67782d','#384e18'));
  line(c,'M-108 49 Q-21 64 98 -53','#b9b965',3);
  for(let k=0;k<7;k++){
    const v=k/7,xx=-77+151*v,yy=49-21*v-64*v*v;
    line(c,'M'+xx+' '+yy+'q22 4 54 -6M'+xx+' '+yy+'q-1 -13 5 -29','#cfd07790',1.5);
  }
  c.restore();
}

let pie:HTMLCanvasElement|undefined;
function bake(){
  const el=document.createElement('canvas');el.width=el.height=1280;
  const g=el.getContext('2d')!;g.translate(640,640);g.scale(1.2,1.2);
  let state=303;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const edge=(r:number,col:string|CanvasGradient)=>{
    g.beginPath();
    for(let j=0;j<=230;j++){
      const t=j/230*TAU,d=r+5*sin(9*t)+3*cos(23*t)+6*cos(4*t);
      g.lineTo(cos(t)*d,sin(t)*d);
    }
    g.closePath();g.fillStyle=col;g.fill();
  };
  edge(493,'#a64614');
  const crust=g.createRadialGradient(-10,-17,417,0,-8,502);
  for(const [j,col] of ['#ae4512','#ed7b1f','#ffbf56','#f79d3a','#8b3512'].entries())crust.addColorStop(j/4,col);
  edge(487,crust);
  for(let k=0;k<1950;k++){
    const t=rand()*TAU,d=423+rand()*58,r=rand()**5*9+1;
    ellipse(g,d*cos(t),d*sin(t),r,r*.7,k%6===0?'#6d1d08ba':k%3?'#ffe8a459':'#b238048f',t);
  }
  edge(427,'#dd3019');
  edge(403,'#ffbe25');
  for(let j=0;j<520;j++){
    const t=rand()*TAU,d=rand()**.5*391;
    ellipse(g,d*cos(t),d*sin(t),12+rand()*26,10+rand()*24,
      ['#fff3a2','#ffda53','#fa8b19','#fff3ae','#fff299','#ffc333'][j%6]!,t*3);
  }
  for(let k=0;k<8;k++){
    g.save();g.rotate(k*PI/4);
    for(const [x,y,r] of [[-57,-311,44],[31,-129,37],[-74,-369,23]] as const){
      dot(g,x,y+4,r,'#b53512');dot(g,x,y,r,'#ec3a1a');
      dot(g,x-3,y,r*.82,'#c51e0b');
      for(let j=0;j<15;j++){
        const t=rand()*TAU,dist=rand()*.7*r;
        dot(g,x+dist*cos(t),y+dist*sin(t),rand()*4,.5<rand()?'#ffb021':'#ffa387');
      }
    }
    for(const [x,y] of [[75,-337],[-26,-182]] as const){
      g.save();g.translate(x,y);g.rotate(rand()*4);
      fill(g,'M0 0 Q-52 -47 0 -89 Q51 -50 0 0','#1e592e');
      fill(g,'M0 0 Q-50 -44 0 -89 L2 -49Z','#6fab35');
      line(g,'M0 5L0 -77 M0 -22l14 -22 M0 -41l-16 -17','#b7d951',2);
      g.restore();
    }
    g.rotate(.04);g.translate(0,-257);g.rotate(k%2?-.18:.06);
    ellipse(g,4,28,89,59,'#943a0a6e',-.14);
    if(k%2)sakura(g,0,-4,170);
    else hishi(g,0,0,191);
    g.restore();
  }
  for(let j=0;j<500;j++){
    const t=rand()*TAU,d=rand()**.5*407;
    ellipse(g,d*cos(t),d*sin(t),rand()*4,2,rand()<.4?'#7b2b0b9e':'#496d2f8f',rand()*6);
  }
  for(let j=0;j<8;j++){
    const t=j*PI/4-PI/8;
    points(g,[0,0,sin(t)*483,-cos(t)*483],'#8a310dd0',3.4);
  }
  return el;
}

// Slice from a single baked texture to keep crumbs and toppings aligned.
export function pizza(c:C,x:number,y:number,width:number,lift=0,
  flight?:{x:number;y:number;angle:number;scale:number}){
  const src=pie??=bake();
  c.save();c.translate(x,y);c.scale(width/1000,width/1000);
  const slice=(inverse:boolean)=>{
    c.beginPath();c.moveTo(0,0);
    const direction=flight?PI:-PI/4;
    c.arc(0,0,840,direction-PI/8,direction+PI/8);c.closePath();
    if(inverse)c.rect(-590,-590,1180,1180);
    c.clip('evenodd');
  };
  if(lift<=.001)c.drawImage(src,-533,-533,1066,1066);
  else if(flight){
    // The west-facing slice carries a three-layer mochi. Swing the cut
    // around that topping, leaving its exact wedge missing from the pie.
    c.save();slice(true);c.drawImage(src,-533,-533,1066,1066);c.restore();
    const {x:dx,y:dy,angle,scale}=flight;
    const stretch=Math.max(0,1+dx/480);
    if(stretch>0)for(let k=1;k<=8;k++){
      const px=-42*k,py=(k%2?1:-1)*px*.414;
      const tx=(px+257)*scale,ty=py*scale;
      const endX=dx-257+tx*cos(angle)-ty*sin(angle),endY=dy+tx*sin(angle)+ty*cos(angle);
      c.beginPath();c.moveTo(px,py);
      c.quadraticCurveTo((px+endX)/2,(py+endY)/2+lift*(38+k*6),endX,endY);
      c.strokeStyle='#ffc74a';c.lineWidth=(8+sin(k))*stretch;c.stroke();
    }
    c.save();c.translate(dx-257,dy);c.rotate(angle);c.scale(scale,scale);c.translate(257,0);
    slice(false);c.drawImage(src,-533,-533,1066,1066);c.restore();
  }else{
    c.save();slice(true);c.drawImage(src,-533,-533,1066,1066);c.restore();
    const d=172*lift;
    for(let k=0;k<9;k++){
      const u=k*30;
      const px=k%2?u:.414*u,py=k%2?-.414*u:-u;
      line(c,'M'+px+' '+py+'q'+d*.44+' '+(-d*.6+lift*(57+41*sin(k*7)))+' '+d+' '+(-d),'#ffc74a',7-3*lift+2*sin(k));
    }
    c.save();c.translate(d,-d);slice(false);c.drawImage(src,-533,-533,1066,1066);c.restore();
  }
  c.restore();
}
