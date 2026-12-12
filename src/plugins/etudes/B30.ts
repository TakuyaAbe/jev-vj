import { defineCanvasScene } from '../api';
import { ease } from '../press/composition';
import { cycle } from './score';

type Pen = CanvasRenderingContext2D;
const tau=Math.PI*2;
const ink='#130e23', paper='#ffe6c0', red='#f43425';
function oval(c:Pen,x:number,y:number,w:number,h:number,color:string) {
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fill();
}

// A fan tail in two layers. The ribs and membrane share the same travelling bend.
function fish(c:Pen,phase:number,k:number) {
  c.save();
  const swim=(x:number)=>Math.sin(phase-x*.047)*(.55+.45*k);
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    const fan=(u:number)=>{
      const x=-30-90*u, y=swim(x)*22*side*u;
      return [x,y+u*(32-22*Math.sin(3*u))] as const;
    };
    c.fillStyle=side===1?'#fe7a31':'#f52e23';
    c.beginPath();c.moveTo(-17,0);
    const tip=fan(1);
    c.bezierCurveTo(-88,8,-76,tip[1]+36,...tip);
    c.bezierCurveTo(-75,tip[1]-5,-60,-14,-17,0);c.fill();
    c.strokeStyle='#ffbf64';c.lineWidth=.9;
    for(let j=0;j<8;j++){
      const v=j/8;
      c.beginPath();c.moveTo(-22,1);
      c.bezierCurveTo(-60,-10+23*v,-77,tip[1]-7+38*v,-119+36*v,tip[1]+v*13);
      c.stroke();
    }
    c.translate(10,15);c.rotate(.3*swim(-60)*side);
    c.fillStyle='#ff5f24';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-49,2,-38,35);c.quadraticCurveTo(-12,30,0,0);c.fill();
    c.restore();
  }
  const g=c.createLinearGradient(-12,-30,23,30);
  g.addColorStop(0,'#ffe48e');g.addColorStop(.35,'#ff5617');g.addColorStop(.9,'#e21513');
  c.fillStyle=g;c.beginPath();c.moveTo(-50,0);
  c.bezierCurveTo(-29,-10,-16,-37,22,-23);c.bezierCurveTo(57,-10,57,10,22,23);
  c.bezierCurveTo(-16,37,-29,10,-50,0);c.fill();
  c.strokeStyle='#ffe29595';c.lineWidth=1.2;
  for(let j=0;j<6;j++)for(let i=-2;i<3;i++){
    const r=1-Math.abs(j-4)*.115;
    c.beginPath();c.arc(-27+8*j,(i+(j%2)*.5)*7.6*r,5*r,1.9,4.35);c.stroke();
  }
  for(const s of [-1,1]){
    oval(c,32,s*15,6,5,'#ffcd76');oval(c,34,s*15,3.8,3.7,ink);oval(c,35,s*14,1,1,paper);
  }
  c.restore();
}
let grain:HTMLCanvasElement|undefined;
function fibre(){
  const tile=document.createElement('canvas');tile.width=tile.height=240;
  const c=tile.getContext('2d')!;
  let v=8234;
  for(let j=0;j<13000;j++){
    v=(v*16807)%2147483647;
    c.fillStyle=v%3?'#f7ede815':'#11082320';
    c.fillRect(v%240,Math.floor(v/240)%240,j%12===0?5:1.1,1.2);
  }
  return tile;
}

export default defineCanvasScene({
  id:'b30',group:'encore',name:'瞳の池',
  description:'月と金魚の池が瞳の中に収まり、まばたきで魚を抱いた一滴が落ちる。',
  short:'月の池から雛のまなざしへ。静かな間奏',
  render(c,input){
    const {w,h,beatPulse,high,intensity}=input;
    const t=cycle(input), a=t*tau;
    const s=(lo:number,hi:number)=>ease((t-lo)/(hi-lo));
    const out=s(.232,.51)*(1-s(.862,.995));
    const blink=s(.526,.581)*(1-s(.598,.65));
    const drop=s(.707,.867)**2, pop=s(.57,.651)*(1-s(.84,.88));
    // Let the drop hang for a beat before its weight pulls it off the lid.
    const radius=1.72*pop;
    const world=Math.min(w/1040,h/720);
    const zoom=world*(1+((Math.hypot(w,h)/world)/270-1)*(1-out)**2);
    c.save();c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-52*out,-88*out);
    const skin=c.createRadialGradient(240,255,6,240,255,685);
    skin.addColorStop(0,'#f79d89');skin.addColorStop(.52,paper);skin.addColorStop(1,'#ffefcd');
    c.fillStyle=skin;c.fillRect(-5000,-5000,10000,10000);
    c.fillStyle=ink;
    c.beginPath();c.moveTo(-4000,-3000);c.lineTo(-170,-1500);c.quadraticCurveTo(-340,-30,-670,650);c.lineTo(-4000,2000);c.fill();
    for(let i=0;i<10;i++){
      c.strokeStyle=i%3 ? ink : red;c.lineWidth=1+i*.25;
      c.beginPath();c.moveTo(-247+i*9,-1080);c.quadraticCurveTo(-343,20,-695+i*19,490);c.stroke();
    }
    c.beginPath();c.moveTo(-402,-219);c.quadraticCurveTo(-232,-335,203,-207);
    c.bezierCurveTo(281,-146,266,-154,182,-167);c.quadraticCurveTo(-111,-237,-402,-219);c.fill();
    // Lids meet on the same spline. Water and its highlights stay behind them.
    const lid=()=>{
      const y=-142+205*blink;
      c.bezierCurveTo(-119,y,91,y+30,354,20);
    };
    c.save();
    c.beginPath();c.moveTo(-377,-46);lid();
    c.bezierCurveTo(91,166-73*blink,-119,136-73*blink,-377,-46);
    c.clip();c.fillStyle='#fff7da';c.fillRect(-500,-260,1000,520);
    c.beginPath();c.arc(0,0,176,0,tau);c.clip();
    const sea=c.createLinearGradient(-20,-163,12,164);
    sea.addColorStop(0,'#011128');sea.addColorStop(.52,'#004d81');sea.addColorStop(1,'#082649');
    c.fillStyle=sea;c.fillRect(-180,-180,360,360);
    oval(c,18,-20,41,41,'#ffe8aa');
    for(let i=0;i<136;i++){
      const y=(i*67)%346-173,x=190*Math.sin(i*141+a)+7*Math.sin(y*.24+a*4);
      const light=Math.abs(x-18)<26 && y>19;
      c.strokeStyle=light?'#ffe39b':(i%2?'#67adc588':'#1f689a');
      c.lineWidth=(light?1.6:.5)+.43*high;
      c.beginPath();c.moveTo(x-12,y);c.quadraticCurveTo(x,y+.7,x+13+i%19,y);c.stroke();
    }
    c.save();c.scale(1,.4);
    for(let j=0;j<5;j++){
      const r=((t*2+j/5)%1)*154;
      c.strokeStyle='#fffadd88';c.lineWidth=.6+.55*high;
      c.beginPath();c.arc(18,-17,r,-1.3+j*.65,1.25+j*.65);c.stroke();
    }
    c.restore();
    const turn=a+1.31;
    if(t<.59 || t>.8){
      // Keep the fish in the dark crescent below the moon until the blink.
      const turnDown=s(.285,.475)*(1-s(.57,.65));
      c.save();c.translate(61*Math.cos(turn)-22*turnDown,33*Math.sin(turn)+5+75*turnDown);
      c.rotate(Math.atan2(33*Math.cos(turn),-61*Math.sin(turn))+.15*turnDown);
      const size=.77*(1-s(.554,.588)+s(.82,.959));
      if(size>0){c.scale(size,size);fish(c,a*5,beatPulse*intensity);}
      c.restore();
    }
    c.restore();
    c.fillStyle=ink;
    c.beginPath();c.moveTo(-377,-46);lid();
    c.bezierCurveTo(86,-150+217*blink,-111,-209+229*blink,-442,-112);
    c.quadraticCurveTo(-412,-52,-377,-46);c.fill();
    c.strokeStyle=red;c.lineWidth=9;
    c.beginPath();c.moveTo(-414,-59);c.quadraticCurveTo(-334,14,-201,44+18*blink);c.stroke();
    if(pop>.001){
      c.save();c.translate(84,90+66*radius+355*drop);c.scale(radius,radius);
      c.fillStyle='#00558e';c.beginPath();c.moveTo(0,-66);
      c.bezierCurveTo(8,-40,83,64,0,64);c.bezierCurveTo(-83,64,-8,-40,0,-66);c.fill();
      c.clip();
      oval(c,-21,18,4.7,11,'#c9fbff');
      oval(c,-15,1,2.1,3.7,'#c9fbff');
      c.translate(6,27);c.rotate(1.38+.14*Math.sin(a*4));c.scale(.48,.48);fish(c,a*6,.94);c.restore();
    }
    c.restore();
    grain??=fibre();
    c.save();c.fillStyle=c.createPattern(grain,'repeat')!;c.fillRect(0,0,w,h);c.restore();
  }
});
