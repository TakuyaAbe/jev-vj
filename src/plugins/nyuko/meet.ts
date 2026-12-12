import type { RenderInput } from '../../types';
import { applyArtwork } from './artwork';
import { mark } from './marks';
import { doll } from './portrait';
import { hishi, pizza, sakura } from './mochi';
import { type C, box, cursor, dot, ellipse, fill, line, label, mincho, points, ramp, TAU, type } from './print-tools';

export const meetFiles = [
  ['分身会議','発言するたびカメラが分裂して、同じ顔が何十人にも増えていく'],
  ['共有の合わせ鏡','画面を共有した女雛が、共有中の自分の中へ吸い込まれる'],
  ['リアクション花火','一人の拍手から始まって、参加者の画面いっぱいに反応が弾ける'],
  ['全員ミュート','ミュートのまま熱弁をふるう。マイクを開くと声が字になって飛び出す'],
  ['挙手の大波','手を挙げた順に腕が伸び、全員そろってウェーブする'],
] as const;
const {sin,cos,PI,floor}=Math;
const white='#fafbfe',dark='#202124',black='#1a1229',blue='#8ab4f8',cream='#fff0d4';
const bg=['#110f14','#0c1014','#0b0d0e','#0d0d11','#130e0d','#090c11'];
const people=['女雛','版下さん','紙井 いろは','字間くん','桃山','ねこ先生'];
const who=['Gallery view','Presenting','Reactions','Sound check','Raise hand','OKACHI DOMINO CLUB','Tiered gallery','Light sync'];
const pulse=(b:number,a:RenderInput)=>.27*a.beatPulse+.37*a.bass+.36*Math.exp(-6*(b%1));
const peak=(b:number)=>ramp(b,1,7)-ramp(b,12,16);
const icons=[
  'M-5 -9a5 5 0 0 1 10 0V1a5 5 0 0 1-10 0ZM-10 0a10 10 0 0 0 20 0M0 10V15M-5 15H5',
  'M-13 -9H5V9H-13ZM5 -3L14 -9V9L5 3',
  'M-14 -10H14V10H-14ZM-2 -4H-8V4H-2M9 -4H3V4H9',
  'M13 0A13 13 0 1 1-13 0A13 13 0 1 1 13 0M-5 -4v1M5 -4v1M-6 3Q0 10 6 3',
  'M-14 -11H14V9H-14ZM-7 14H7M0 4V-6L-5 -1M0 -6L5 -1',
  'M-11 1V-8Q-9 -12 -6 -8V-2V-12Q-3 -16 -1 -12V-2V-14Q2 -18 4 -14V-2V-10Q8 -13 9 -9V3L13 -3Q17 -5 16 0L9 11Q-5 22 -11 1Z',
  'M0 -9v1M0 -1v1M0 7v1',
  'M13 0A13 13 0 1 1-13 0A13 13 0 1 1 13 0M0 -6v1M0 -1V6',
  'M5 -5A5 5 0 1 1-5 -5A5 5 0 1 1 5 -5M-10 10C-10 0 10 0 10 10ZM8 -10Q18 -6 8 0M12 2Q19 4 16 10H12',
  'M-14 -12H14V7H-6L-14 14ZM-8 -6H8M-8 0H3',
  'M0 -13L-6 -4H6ZM-12 3H-3V12H-12ZM14 8A5 5 0 1 1 4 8A5 5 0 1 1 14 8',
];
function symbol(c:C,n:number,x:number,y:number,s=1,col=white,muted=false){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  line(c,icons[n]!,col,n===6?4.1:2.2);
  if(muted){line(c,'M-13 -13L13 13',dark,6);line(c,'M-13 -13L13 13',col,2.5)}
  c.restore();
}
// A photographic negative drawn in value planes. Two screens of different
// pitch turn cheek highlights into paper and the falloff into coarse ink.
const proofs:HTMLCanvasElement[]=[];
const ink='#090907',shade='#414140',mid='#91918f',silver='#e8e8e3';
function profile(c:C,k:number){
  const femme=k===4;
  // Shoulder, throat, collar and the cast shadow under the jaw.
  fill(c,'M-211 192L-153 111L-78 72L-57 12L3 6Q-37 61 6 108L83 121L122 198Z',shade);
  fill(c,'M-137 159L-43 43L-3 9L-5 96L68 143Z',mid);
  fill(c,'M-70 -18L31 34L-24 97L-45 124L-29 58L-85 89Z',ink);
  fill(c,'M-224 176Q-180 129 -120 109L-71 72L-16 134L-15 105L54 124L143 191Z',ink);
  fill(c,'M-120 109L-71 72L-21 129L-72 103L-165 159Z',mid);
  const mask=femme?
    'M-66 -82C-29 -142 49 -131 71 -81Q82 -56 77 -26Q74 -14 79 -6L99 23Q103 28 95 31L87 34L84 44L93 48Q93 54 85 55Q96 61 82 67L80 78Q79 89 66 90L34 84Q-14 74 -42 31L-64 12Z':
    'M-66 -82C-29 -142 49 -131 71 -81Q82 -55 81 -45L78 -36L83 -14L88 -6Q89 0 83 4Q94 20 110 31Q115 36 109 39L91 43L91 51L98 55Q92 62 87 62Q97 68 92 72L87 75Q84 78 88 85C90 101 73 107 54 103L8 89L-31 62L-64 12Z';
  c.save();c.clip(new Path2D(mask));
  const g=c.createLinearGradient(-53,60,96,-55);
  g.addColorStop(0,'#201f1c');g.addColorStop(.38,'#565653');g.addColorStop(.82,'#c2c2bc');g.addColorStop(1,'#fafaf2');
  c.fillStyle=g;c.fillRect(-120,-135,250,265);
  fill(c,'M-48 28L8 -11L46 -23L67 -36L88 -42L91 -23L62 -23L37 -17L18 2L49 9L91 7L112 24L71 41L48 60L42 91L-10 51Z',mid);
  fill(c,'M20 -110L84 -90L78 -17L61 -29L14 -18L37 -49Z',silver);
  fill(c,'M-21 16L14 46L36 56L39 92L1 80L-53 48Z',shade);
  fill(c,'M10 -2L33 -26L71 -34L89 -23L80 7L57 5L43 12L28 5Z',shade);
  fill(c,'M12 -8Q22 -33 56 -30L76 -22L43 -22Z',ink);
  fill(c,'M41 -4L77 -15L72 -4L46 1Z',silver);
  fill(c,'M38 -4Q60 -18 86 -11L80 -7L74 -8Q74 -2 66 -2L59 -9Z',ink);
  line(c,'M28 -5L57 -18L72 -18M39 5L61 3',ink,1.1);
  fill(c,'M20 16L68 7L56 19L61 29L29 53Z',silver);
  if(femme){
    fill(c,'M67 -2L82 4L103 26L89 29L80 24ZM68 34L88 30L84 44L70 45L52 54Z',silver);
    fill(c,'M64 30L73 26L81 28L78 32ZM55 56L80 46L94 46L93 55L81 56L74 61Z',ink);
    fill(c,'M75 57L93 57L83 63L70 62ZM77 68L89 80L76 86L58 75Z',silver);
    fill(c,'M37 -8L53 -17L79 -9L69 -2L51 -5L21 -16Z',ink);
    dot(c,66,-6,1.4,silver);
  }else{
  fill(c,'M82 4L117 34L98 37L79 29Z',silver);
  fill(c,'M74 15L81 32L112 35L93 47L74 38L64 40L62 34Z',shade);
  fill(c,'M72 36Q82 31 89 38L78 40Z',ink);
  fill(c,'M70 42L91 41L90 52L99 54L77 53L57 59Z',silver);
  fill(c,'M58 61Q81 48 98 55L90 61L81 60L73 64Z',ink);
  fill(c,'M77 64L95 63Q87 74 67 66Z',silver);
  fill(c,'M73 71L92 70L86 79L97 89L84 97L72 87L59 83Z',shade);
  fill(c,'M81 77L96 89L89 94L62 86Z',silver);
  }
  c.restore();
  fill(c,'M-46 -13Q-62 -31 -68 -11Q-71 17 -48 31L-36 16L-42 -2Z',mid);
  fill(c,'M-47 -10Q-68 -22 -57 2L-50 -3L-55 14L-43 18Z',shade);
  if(femme){
    fill(c,'M-127 172Q-150 79 -113 5C-152 -86 -74 -166 -4 -147Q90 -146 84 -54L65 -72L41 -71Q-1 -98 -48 -32L-40 -5L-66 -26Q-81 13 -54 21L-49 53Q-89 86 -73 145Z',ink);
    fill(c,'M-100 -65Q-49 -177 52 -111Q-26 -134 -100 -65M-117 -40Q-113 -8 -146 43L-119 74Z',shade);
    ellipse(c,-105,-91,52,46,ink,-.48);
    for(let j=0;j<13;j++)line(c,'M'+(53-j*6)+' '+(-104-j*.5)+'Q-111 -45 -83 '+(51+j*8),j%3?shade:mid,.73);
    line(c,'M-47 15L-53 65',silver,1.35);ellipse(c,-53,66,3,8,silver);
  }else{
    fill(c,'M-104 67L-93 31Q-147 -77 -69 -115L-36 -120L-18 -147L-20 -132Q62 -179 88 -91L71 -61L62 -78L44 -69L18 -78L-13 -52L-16 4L-30 16L-44 -18Q-69 -36 -66 -5L-61 29L-83 43Z',ink);
    fill(c,'M-83 -84L-18 -133L6 -122L34 -148L62 -121L25 -119L43 -108L11 -96L-51 -83Z',shade);
    for(let j=0;j<20;j++)line(c,'M'+(44-j*4)+' '+(-107+sin(j)*16)+'Q-76 -55 -85 '+(14-j*5),j%3?mid:shade,.9);
    c.strokeStyle=ink;c.lineWidth=4;c.beginPath();c.ellipse(69,-2,26,31,-.19,0,TAU);c.stroke();
    line(c,'M-50 -21L45 -12L57 -9M94 3L99 4',ink,5);
    line(c,'M-30 -19L45 -14M46 5Q50 33 76 27',silver,1.5);
    fill(c,'M44 -13L60 -27L76 -28L49 3Z','#f7f7efbb');
  }
}
function frontal(c:C,k:number){
  const man=k===3,bob=k===2;
  fill(c,'M-210 194L-170 124L-67 78L-52 22L46 0L54 76L155 123L212 201Z',shade);
  fill(c,'M-66 48L3 78L11 107L59 77L47 19Z',ink);
  fill(c,'M-116 114L-56 68L-13 113L3 171L46 108L82 91L119 145L175 180Z',mid);
  fill(c,'M-246 190L-141 110L-90 81L-42 146L-30 109L15 146L62 78L154 125L223 187Z',ink);
  fill(c,'M-87 87L-5 165L-78 122L-103 161L-175 143Z',shade);
  if(bob)fill(c,'M-145 115L-114 -36Q-142 -157 -6 -163C144 -164 103 -17 137 116L84 107L60 95L-69 84Z',ink);
  for(const s of [-1,1])ellipse(c,s*74,-4,16,30,s>0?shade:mid,s*.14);
  const mask=man?'M-75 -65Q-46 -149 40 -115Q93 -87 74 7L68 44L26 93L-22 88L-62 46L-75 -6Z':'M-80 -67Q-33 -157 42 -117Q96 -79 75 3L55 50L14 92L-12 91L-62 43L-78 5Z';
  c.save();c.clip(new Path2D(mask));
  const g=c.createLinearGradient(-80,5,79,60);g.addColorStop(0,'#ffe');g.addColorStop(.43,'#b0afac');g.addColorStop(.57,'#585758');g.addColorStop(1,'#171714');
  c.fillStyle=g;c.fillRect(-100,-152,200,276);
  fill(c,'M-73 -44L-31 -88L17 -78L4 -44L-19 -25L-54 -37Z',silver);
  fill(c,'M14 -108L91 -83L81 -22L40 -35L9 -17L-7 -30Z',shade);
  fill(c,'M-83 -31L-49 -37L-13 -28L-7 -11L-31 1L-67 0Z',mid);
  fill(c,'M1 -32L39 -47L77 -39L90 6L55 22L12 9Z',ink);
  fill(c,'M-74 -4L-23 8L-15 23L-48 46L-65 25Z',silver);
  fill(c,'M8 13L19 0L59 -2L54 10L22 26L44 79L15 76Z',shade);
  fill(c,'M-66 19L-22 25L-17 51L13 67L-10 84L-46 63Z',mid);
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    fill(c,'M11 -28L32 -36L58 -33L69 -25L47 -29L17 -23Z',ink);
    fill(c,'M15 -10Q32 -25 57 -14Q37 -5 15 -10',s<0?silver:mid);
    fill(c,'M14 -9Q32 -31 57 -17L67 -19L55 -13Q35 -19 14 -9',ink);
    dot(c,35,-15,7,ink);dot(c,32,-17,1.95,silver);
    line(c,'M15 -6Q31 -4 50 -9M20 -20Q34 -27 52 -21',shade,1.4);
    c.restore();
  }
  fill(c,'M-9 -25L-4 -12L-7 9L-17 22L-6 24L6 21L0 14L1 -13Z',silver);
  fill(c,'M3 -18L8 8L19 21L10 29L-2 25L10 19Z',ink);
  fill(c,'M-18 26L-12 22L-5 27L-16 28Z',shade);
  fill(c,'M-29 49L-7 41L-1 43L6 40L27 47L12 48L-6 50Z',ink);
  fill(c,'M-23 50Q-1 61 19 49Q0 67 -23 50',shade);
  fill(c,'M-19 52L5 51L-2 55Z',silver);
  fill(c,'M-21 66L-1 61L19 63L3 69Z',shade);
  if(man)fill(c,'M-77 -8L-60 23L-27 52L-7 60L17 58L51 28L74 -3L65 81L0 112L-70 67Z',shade);
  c.restore();
  if(bob){
    fill(c,'M-136 131L-103 -51Q-108 -157 -8 -165Q103 -171 107 -41L135 121L78 107L57 73Q75 3 61 -52L37 -44L31 -69L27 -43L-13 -43L-10 -58L-19 -42L-58 -36L-54 -79Q-78 -33 -52 114Z',ink);
    for(let j=0;j<21;j++)line(c,'M'+(-34+j*2)+' -150Q'+(-90-2*j)+' -101 '+(-80-j*1.8)+' '+(118-2*j),j%5?shade:mid,.56);
    fill(c,'M-124 -23L-80 -92L-112 -1L-110 31Z',shade);
  }else if(man){
    fill(c,'M-86 14L-99 -49L-84 -96L-90 -127L-73 -118Q-49 -157 -12 -138L24 -148L75 -121L94 -79L82 8L64 -28L57 -65L27 -74L5 -93L-9 -70L-31 -81L-61 -67L-61 -24Z',ink);
    for(let j=0;j<65;j++)line(c,'M'+(-78+j*1.94)+' '+(-88+sin(j)*5)+'l-13 '+(-17-cos(j)*13),j%3?shade:mid,1.2);
    fill(c,'M-29 46L-18 35L-1 33L1 39L7 33L25 38L30 47L0 43Z',shade);
  }else{
    fill(c,'M-92 20L-101 -38Q-100 -165 21 -134L47 -122Q124 -98 79 13L71 -60L26 -92Q2 -60 -75 -38Z',ink);
    fill(c,'M-79 -100L-37 -133L14 -135L-17 -119L5 -125L-51 -92L-66 -68Z',mid);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      line(c,'M5 -15L10 -27Q41 -36 68 -24Q74 9 40 12Q9 15 5 -15M0 -14H6M70 -19L88 -25',ink,4);
      line(c,'M13 0Q37 26 59 5',silver,1.6);
      fill(c,'M13 -24L34 -29L9 -8Z','#fff9e78d');c.restore();
    }
  }
}
export function portrait(id:number){
  if(proofs[id])return proofs[id]!;
  const el=document.createElement('canvas');el.width=920;el.height=640;
  const c=el.getContext('2d')!;c.scale(2,2);c.translate(230,160);
  const light=c.createLinearGradient(-170,-100,230,110);
  light.addColorStop(0,'#858486');light.addColorStop(.36,'#242321');light.addColorStop(1,'#050405');
  c.fillStyle=light;c.fillRect(-230,-160,460,320);
  fill(c,'M-230 12L-143 -160H-73L-230 89Z','#9fa09a54');
  if(!id)doll(c,0,-161,.69,.73);
  else if(id===1||id===4)profile(c,id);
  else frontal(c,id);
  const pixels=c.getImageData(0,0,920,640),d=pixels.data;
  const color=[[248,216,167],[190,209,214],[231,219,199],[234,225,204],[231,199,170],[203,213,226]][id]!;
  const grain=new Float32Array(3050);
  for(let j=0;j<grain.length;j++)grain[j]=cos(j*TAU/21);
  let seed=721+id;
  for(let y=0;y<640;y++)for(let x=0;x<920;x++){
    seed=Math.imul(seed,1664525)+1013904223|0;
    const z=(y*920+x)*4;
    const noise=(seed>>16)/32768;
    const screen=grain[x*2+y]!+grain[920+2*y-x]!;
    const l=(d[z]!+2*d[z+1]!+d[z+2]!)/1020+.11*noise+.12*screen;
    const v=(l<.22?.015:l<.58?.36:.98)+.06*noise;
    // Feather the plate edges so the off-axis cameras never reveal a rectangle.
    const edge=Math.min(x,919-x,2*y,1278-2*y);
    if(edge<88)d[z+3]=edge*255/88;
    d[z]=11+v*color[0]!;d[z+1]=11+v*color[1]!;d[z+2]=15+v*color[2]!;
  }
  c.putImageData(pixels,0,0);return proofs[id]=el;
}
function face(c:C,k:number,b:number,vol:number){
  const t=b*PI/8+k;
  const shift=sin(t*3)*4,scale=.97+.034*sin(t*2)+.049*vol;
  c.save();c.translate((k===1?-41:k===4?32:0)+shift,-3-vol*5);
  c.rotate((k===2?.088:k===5?-.15:0)+.034*sin(t*2));c.scale(k===4||k===5?-scale:scale,scale);
  c.drawImage(portrait(k),-230,-160,460,320);
  const left=-68+118*sin(2*t);
  const beam=c.createLinearGradient(left,-68,left+112,6);
  beam.addColorStop(0,'#ffe6b300');beam.addColorStop(.53,'#ffd4990c');
  beam.addColorStop(.54,'#ffd69925');beam.addColorStop(.78,'#ffdbb100');
  c.fillStyle=beam;c.fillRect(-320,-218,640,436);
  if(k===2||k===3||k===5){
    const mouth=(Math.abs(sin(b*PI*2.5))*.65+.35)*vol;
    if(mouth>.14)ellipse(c,-1,49+mouth*4,18+mouth*4,mouth*8,ink);
    if(mouth>.41)ellipse(c,-5,49+mouth*2,11,mouth*1.3,silver);
  }
  c.restore();
}

type Tile={x:number,y:number,w:number,h:number,id:number,kind?:'share'|'voice'|'menu'};
function layout(i:number,b:number,a:RenderInput){
  const tiles:Tile[]=[];
  if(i===6){
    const levels=1+4*(ramp(b,0,7)-ramp(b,14,16));
    const h=744/levels;
    for(let r=0;r<Math.ceil(levels);r++){
      const t=Math.min(1,levels-r);
      for(let n=0;n<=r;n++){
        const w=Math.min(1408/(r+1),h*1.84);
        const w0=(w-11)*t,h0=(h-11)*t;
        tiles.push({x:800+(n-r/2)*w-w0/2,y:58+r*h,w:Math.max(1,w0),h:Math.max(1,h0),id:tiles.length%6});
      }
    }
  }else if(i===2){
    // Make room for each speaker, passing the extra width to the next
    // column without opening a gap between their video tiles.
    const active=floor(b)%6,next=(active+1)%6;
    const pass=ramp(b%1,.45,1),lift=peak(b)*(.63+.34*a.bass);
    let y=58;
    for(let row=0;row<2;row++){
      const speaking=(row===floor(active/3)?1-pass:0)+(row===floor(next/3)?pass:0);
      const h=372+lift*(2*speaking-1)*110;
      let x=18;
      for(let col=0;col<3;col++){
        const id=row*3+col;
        const share=(id===active?1-pass:0)+(id===next?pass:0);
        const w=1576/3+lift*(3*share-speaking)*144;
        tiles.push({x,y,w:w-12,h:h-12,id});
        x+=w;
      }
      y+=h;
    }
  }else if(i===1||i===3||i===5){
    tiles.push({x:18,y:58,w:1182,h:732,id:0,kind:i===1?'share':i===3?'voice':'menu'});
    for(let j=0;j<4;j++)tiles.push({x:1212,y:58+186*j,w:370,h:174,id:[1,2,0,5][j]!});
  }else{
    const grid=i===0?[[2,2],[3,2],[4,3],[6,4],[8,6],[12,8]][Math.min(5,floor(Math.min(b,16-b)/1.35))]!:[3,2];
    const cols=grid[0]!,rows=grid[1]!;
    for(let j=0;j<cols*rows;j++){
      const x=j%cols,y=floor(j/cols);
      tiles.push({x:18+x*1576/cols,y:58+y*744/rows,w:1576/cols-12,h:744/rows-12,
        id:i===0?floor(b/2)%6:j});
    }
  }
  return tiles;
}
function mirror(c:C,b:number,a:RenderInput){
  const drift=peak(b),q=pulse(b,a);
  box(c,0,0,1182,732,'#13121b');
  // Nested cameras contain only the footage. All controls are drawn outside.
  c.save();c.translate(591,366);
  const phase=(b*.5)%1,z=Math.pow(1.67,phase);
  c.scale(z,z);
  for(let n=0;n<10;n++){
    const j=n+floor(b*.5);
    c.save();c.beginPath();c.roundRect(-591,-366,1182,732,16);c.clip();
    box(c,-591,-366,1182,732,bg[j%6]!,16);
    for(let k=0;k<2;k++){
      c.save();c.beginPath();c.rect(k?0:-591,-366,591,732);c.clip();
      c.translate(k?448:-448,46*sin(k+b*PI/2));
      c.rotate((k?1:-1)*.09);
      const zoom=2.55+.27*q;c.scale(k?zoom:-zoom,zoom);
      c.drawImage(portrait(0),-230,-160,460,320);c.restore();
    }
    line(c,'M-590 -358H590V358H-590Z','#d0c19d63',2.75);
    c.restore();
    c.rotate(drift*.145*sin(b*PI/4));c.scale(1/1.67,1/1.67);
    box(c,-605,-380,1210,760,'#191821',22);
  }
  c.restore();
}
function voice(c:C,b:number,a:RenderInput){
  const p=peak(b),q=pulse(b,a);
  box(c,0,0,1182,732,'#0b090b');
  c.save();c.translate(591,371-162*p);const z=2.54+p*(4.9+q*1.45);
  c.scale(z,z);face(c,3,b,.24+.72*q);c.restore();
  if(b>=8)for(let j=0;j<5;j++){
    const u=(j/5+b*.5)%1,t=j*2.4+b*.78,r=48+u*600;
    const s=17+u*180;
    type(c,'あ',591+cos(t)*r-s*.5,447+sin(t)*r-s*.5,s,s,j%2?'#e9dfc4':'#b23830',mincho);
  }
}
function lunch(c:C,b:number,a:RenderInput){
  const q=pulse(b,a),p=peak(b);
  box(c,0,0,1182,732,'#37141d');
  for(let x=-8;x<=8;x++)for(let y=-5;y<=5;y++){
    if((x+y)%2)box(c,591+80*x,366+80*y,80,80,'#4e2022');
  }
  const spread=ramp(p,.03,.78);
  const x=878-287*spread;
  if(spread<.98){
    c.save();c.globalAlpha=1-spread;
    for(const [j,name] of ['OKACHI','DOMINO','CLUB'].entries()){
      type(c,name,49,121+j*169,509,146,cream);
    }
    c.restore();
  }
  if(spread>0){
    c.save();c.globalAlpha=spread;
    type(c,'OKACHI',32,42,1118,197,cream);
    type(c,'DOMINO CLUB',28,492,1126,169,cream);
    c.restore();
  }
  c.save();c.translate(x,361);
  c.rotate(b*PI/8);
  if(spread>0)for(let j=0;j<4;j++){
    const t=j*PI/2,rad=spread*(366+115*p+51*q);
    (j%2?sakura:hishi)(c,rad*cos(t),rad*.72*sin(t),spread*(142+q*38));
  }
  dot(c,0,0,267+47*p,cream);
  pizza(c,0,0,513+89*p+q*29,p*(.72+.48*q));
  c.restore();
}
function palm(c:C,x:number,y:number,s:number,tilt:number,col:string){
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(x>0?s:-s,s);
  const d='M-38 406L-36 40C-64 15 -98 -49 -77 -57Q-65 -61 -46 -35V-115C-46 -134 -23 -134 -23 -115V-52V-136C-23 -154 1 -154 1 -136V-52V-125C1 -146 25 -146 25 -125V-52V-97C25 -114 47 -114 47 -97V-9Q46 18 32 40L52 406Z';
  fill(c,d,col);c.clip(new Path2D(d));
  fill(c,'M-46 -135L-35 -111L-32 -57L-25 -35L-33 -32L-46 -39ZM-19 -150L-13 -66L-8 -42L-22 -51ZM5 -134L14 -76L16 -52L4 -61ZM27 -120L37 -73L39 -47L23 -50ZM-94 -63L-61 -32L-21 0L-6 18L32 -19L59 -84L81 400H-28L-16 47Z','#393531');
  line(c,'M-45 -33Q-12 -30 -8 8M-31 -27L10 -13L26 -23M-15 17Q-2 5 26 -4M-25 32L16 28M-38 -86L-27 -88M-19 -106L-7 -103M6 -96L19 -94',black,1.5);
  c.beginPath();
  for(let j=0;j<62;j++){c.moveTo(-62,4*j);c.lineTo(58,4*j-133);}
  c.strokeStyle='#14131252';c.lineWidth=1.4;c.stroke();
  c.restore();
}
// Each feed is printed once on two separate screens. Slide the red plate on
// its own, then line up the windows to reveal a single face across the tier.
const screens:HTMLCanvasElement[][]=[];
function portraitPlate(id:number,ch:number){
  const pair=screens[id]??=[];
  if(pair[ch])return pair[ch]!;
  const source=document.createElement('canvas');source.width=380;source.height=228;
  const p=source.getContext('2d')!;
  box(p,0,0,380,228,'white');
  p.translate(190,124);
  if(id===6)doll(p,0,-183,.89,.94);
  else if(!id)doll(p,0,-116,.52);
  else{p.scale(.87,.87);face(p,id,3,.27);}
  const pixels=p.getImageData(0,0,380,228).data;
  // Only the merged plate is enlarged beyond the height of a participant.
  const scale=id===6?3:2;
  const output=document.createElement('canvas');output.width=380*scale;output.height=228*scale;
  const g=output.getContext('2d')!;
  g.scale(scale/3,scale/3);
  g.fillStyle=ch?'#b62632':'#13202e';
  const step=id===6?4:6;
  for(let y=0;y<228;y+=step){
    g.beginPath();
    for(let x=0;x<380;x+=step){
      const u=3*(x+((y/step)%2)*step*.5),v=y*3;
      const value=pixels[(y*380+x)*4+(ch?2:0)]!/255;
      const darkness=(id>0&&id<6)?.86*(1-value):1-value;
      if(darkness<.03)continue;
      const radius=step*(.41+1.48*darkness);
      g.moveTo(u+radius,v);g.arc(u,v,radius,0,TAU);
    }
    g.fill();
  }
  pair[ch]=output;
  return output;
}
function printFace(c:C,t:Tile,j:number,b:number,a:RenderInput){
  const merge=ramp(b,7.25,9.3)-ramp(b,12.7,14);
  const slip=sin(b*1.57+j*.36)*(.025+.11*pulse(b,a))*(1-ramp(b,10,11.75));
  const zoom=ramp(b,9,12.3)-ramp(b,13,14);
  box(c,0,0,t.w,t.h,j%2?'#e9dcc4':'#d5cebf');
  c.save();c.globalCompositeOperation='multiply';
  if(merge<1){
    const s=t.h*(1.02+.13*pulse(b,a)+.1*sin(j*1.74+b));
    c.globalAlpha=1-merge;
    for(let k=0;k<2;k++)c.drawImage(portraitPlate(t.id,k),t.w/2-s*.833+k*slip*s,t.h/2-s/2,s*1.667,s);
  }
  if(merge>0){
    c.globalAlpha=merge;
    const w=1080+1190*zoom,h=w*.6;
    // Crop at the tile before blending, avoiding 15 full-screen composites.
    for(let k=0;k<2;k++){
      const image=portraitPlate(6,k);
      const dx=t.x-800+w*.5-w*k*slip*.27,dy=t.y-353+h*.48;
      const sx=Math.max(0,dx),sy=Math.max(0,dy);
      const sw=Math.min(w,dx+t.w)-sx,sh=Math.min(h,dy+t.h)-sy;
      const scale=image.width/w;
      if(sw>0&&sh>0)c.drawImage(image,sx*scale,sy*scale,sw*scale,sh*scale,sx-dx,sy-dy,sw,sh);
    }
  }
  c.restore();
}

function paperLight(c:C,j:number,b:number,a:RenderInput,unity:number){
  const swing=sin(b*1.8+.55*j),wave=cos(2*PI*j/6-b*PI*.5);
  const hue=['#d2865a','#ecc181','#c97856','#d59c73','#c37852','#dcad72'][j]!;
  const glow=.35+.49*(wave*.5+.5)+pulse(b,a)*.16;
  c.save();c.rotate(.08*swing);
  const ring=c.createRadialGradient(0,0,3,0,0,235);
  ring.addColorStop(0,hue+'db');ring.addColorStop(1,hue+'00');
  c.globalAlpha=glow;c.fillStyle=ring;c.fillRect(-235,-235,470,470);c.globalAlpha=1;
  box(c,-5,-225,10,446,'#130c21');
  const skin=c.createRadialGradient(0,-6,3,0,0,130);
  skin.addColorStop(0,'#fffdee');skin.addColorStop(.61,hue);skin.addColorStop(1,'#8a1529');
  c.save();c.scale(.82,1);
  ellipse(c,0,0,119,119,'#251534');
  c.globalAlpha=glow;ellipse(c,0,0,119,119,skin);c.globalAlpha=1;
  // The call becomes a shadow show projected onto the paper shades.
  c.save();c.beginPath();c.ellipse(0,0,118,118,0,0,TAU);c.clip();
  c.globalCompositeOperation='multiply';
  const fade=ramp(unity,.37,.96);
  for(let k=0;k<2;k++){
    const strength=k?fade:1-fade,id=k?0:j;
    if(!strength)continue;
    c.save();c.globalAlpha=(.61+.16*glow)*strength;
    c.translate(8*sin(b*PI/4+id),15);c.scale(id===4?-1:1,1);
    c.drawImage(portrait(id),-207,-144,414,288);
    c.restore();
  }
  c.restore();
  for(let k=0;k<6;k++){
    c.beginPath();c.ellipse(0,0,1+115*sin(k*.287),119,0,0,TAU);c.strokeStyle='#210927ab';c.lineWidth=2;c.stroke();
  }
  for(let k=-10;k<=10;k++){
    const x=Math.sqrt(119*119-(10*k)**2);
    points(c,[-x,k*10,x,k*10],'#631c4736',1);
  }
  for(let k=0;k<7;k++){
    const theta=TAU*k/7+b*.25;
    for(let n=0;n<5;n++)ellipse(c,69*cos(theta)+8*cos(n*TAU/5),69*sin(theta)+8*sin(n*TAU/5),5,7,'#7319399b',n*TAU/5-PI*.5);
  }
  c.restore();
  for(const side of [-1,1]){
    box(c,-51,side*112-7,102,14,'#1a1129',3);
    box(c,-43,side*112-1,86,2,'#c08a46');
  }
  c.restore();
}
function lightFeed(c:C,t:Tile,j:number,b:number,a:RenderInput){
  const unity=ramp(b,5.7,9.2)-ramp(b,12,15.5);
  box(c,0,0,t.w,t.h,'#141011');
  const x=(.5*t.w)*(1-unity)+(800-t.x)*unity;
  const y=(.5*t.h+15*sin(b+j))*(1-unity)+(424-t.y)*unity;
  const z=t.h/296*(1+1.67*unity+.09*pulse(b,a));
  c.save();c.translate(x,y);c.scale(z,z);
  paperLight(c,unity>.97?1:j,b,a,unity);
  c.restore();
  if(unity>.35){
    c.save();c.globalCompositeOperation='screen';
    c.globalAlpha=ramp(unity,.35,1)*.66;
    for(let k=0;k<2;k++){
      const dots=new Path2D();
      for(let v=0;v<t.h;v+=15)for(let u=0;u<t.w;u+=15){
        const d=Math.hypot(u-x,v-y);
        const r=(.5+.5*cos(.047*d-2*b+1.9*k))**3*(3+4*a.bass);
        dots.moveTo(u+r,v);dots.arc(u,v,r,0,TAU);
      }
      c.fillStyle=k?'#ad5035':'#486578';c.fill(dots);
    }
    c.restore();
  }
}

function feed(c:C,t:Tile,j:number,i:number,b:number,a:RenderInput,active:boolean){
  c.save();c.translate(t.x,t.y);
  c.beginPath();c.roundRect(0,0,t.w,t.h,16);c.clip();
  const q=pulse(b,a),p=peak(b);
  if(i===6)printFace(c,t,j,b,a);
  else if(i===7)lightFeed(c,t,j,b,a);
  else if(t.kind==='share')mirror(c,b,a);
  else if(t.kind==='voice')voice(c,b,a);
  else if(t.kind==='menu')lunch(c,b,a);
  else{
    const k=t.id,phase=j*.58+b*PI/2,vol=active?.15+.85*q:.08+.07*cos(phase);
    box(c,0,0,t.w,t.h,bg[i===0?(j+k)%6:k]!);
    const z=t.h/301*(1+vol*.17);
    c.translate(.5*t.w,.5*t.h);
    c.scale(z,z);
    if(i===0){
      c.rotate(.039*sin(phase));c.translate(17*cos(phase),9*sin(phase*2));
      if(j%2)c.scale(-1,1);
    }
    face(c,k,b+(i===0?j*.21:0),vol);
    if(i===4){
      const lift=ramp(b,.36*j,.36*j+1.2)-ramp(b,13+.3*j,14+.3*j);
      if(lift){
        const side=j%2?-1:1;
        const y=335-lift*(257+42*sin(phase)+q*24);
        palm(c,side*(124+cos(phase)*19),y,1+.25*p,.28*sin(phase+side),['#96836a','#988f82','#b19e87'][j%3]!);
      }
    }
  }
  c.restore();
}
const reactions=['💙','👏','😂','😮','🎉','👍','❤️','🔥','🌸'];
const glyphs:HTMLCanvasElement[]=[];
const printedMarks:HTMLCanvasElement[]=[];
function printMark(i:number){
  if(printedMarks[i])return printedMarks[i]!;
  const el=document.createElement('canvas');el.width=el.height=256;
  const c=el.getContext('2d')!;
  c.translate(128,128);
  const paper=['#ff4939','#ffd758','#fff2c6'][i%3]!;
  const rays=[8,5,0,12,4,6,10,7,4][i]!;
  if(!rays)fill(c,'M0 108C-216 -35 -75 -164 0 -69C75 -164 216 -35 0 108Z',paper);
  else{
    c.beginPath();
    for(let j=0;j<rays*2;j++){
      const angle=PI*j/rays-PI/2,r=j%2?39+7*(i%3):121;
      c.lineTo(r*cos(angle),r*sin(angle));
    }
    c.closePath();c.fillStyle=paper;c.fill();
    c.globalCompositeOperation='destination-out';
    dot(c,0,0,i%2?22:11,'black');
  }
  return printedMarks[i]=el;
}
function reaction(i:number){
  if(glyphs[i])return glyphs[i]!;
  const el=document.createElement('canvas');el.width=el.height=224;
  const ctx=el.getContext('2d')!;
  label(ctx,reactions[i]!,112,112,180,white,400,'center');
  return glyphs[i]=el;
}
function storm(c:C,tiles:Tile[],b:number,a:RenderInput){
  const p=peak(b),q=pulse(b,a),chorus=ramp(b,5,8)-ramp(b,11,14);
  // The first mark rises from the reaction tray. On the third bar the
  // replies spread to all six feeds, still clipped below the controls.
  for(const t of tiles){
    const lead=t.id===floor(b)%6,delay=lead?0:.07*(t.id+1);
    const age=b%1-delay,amount=lead?1:chorus;
    if(age<0||!amount)continue;
    const flight=ramp(age,0,.44),fade=1-ramp(age,.48,.99-delay);
    const reach=(1-(1-age)**3)*(142+p*174+88*a.bass)*amount;
    const x=t.x+t.w*.5,y=t.y+t.h*.48;
    c.save();c.translate(x,y);
    c.globalAlpha=amount*fade;
    const launch=1-ramp(b,0,.65);
    const size=amount*(75+p*175+98*q)*(1-flight*.84);
    c.drawImage(printMark((floor(b)+t.id)%9),(634-x)*launch-size*.5,(735-y)*launch-size*.5,size,size);
    if(b>=1)for(let j=0;j<12;j++){
      const angle=TAU*j/12+t.id+.36*age;
      const r=reach*(j%2?.69:1);
      const s=(36+50*p+52*a.high)*(j%2?.64:1)*Math.sqrt(flight);
      c.save();c.rotate(angle);
      box(c,r*(.52+.41*flight),-3,r*(.48-.41*flight),6,j%2?'#ff583e':'#ffe2a0');
      c.drawImage(printMark((j+t.id)%9),r-s/2,-s/2,s,s);
      c.restore();
    }
    c.restore();
  }
}
export function overlay(c:C,t:Tile,j:number,i:number,b:number,a:RenderInput,active:boolean){
  const {x,y,w,h}=t,q=pulse(b,a);
  const person=i===6?['女雛','男雛','桃山','紅','緋','藍','笛','太鼓','小鼓','大鼓','謡','仕丁 一','仕丁 二','仕丁 三','橘'][j]!:i===7?'Light '+String(j+1).padStart(2,'0'):people[t.id]!;
  const title=t.kind==='share'?'女雛 (Presentation)':t.kind==='menu'?'OKACHI DOMINO CLUB':t.kind==='voice'?'字間くん':person+(i===0?' ('+(j+1)+')':'');
  const s=Math.min(1,w/230);
  if(active){
    c.strokeStyle=blue;c.lineWidth=2.5+3*q;
    c.beginPath();c.roundRect(x,y,w,h,16);c.stroke();
  }
  c.save();c.translate(x+w-22*s,y+22*s);c.scale(s,s);
  dot(c,0,0,13,active?'#1967d2':'#11151db8');
  if(active)for(let k=-1;k<=1;k++){
    const height=4+13*q+4*cos(k*3+b*PI*2);
    box(c,5*k-1.5,-height/2,3,height,white,1.5);
  } else symbol(c,0,0,0,.47,white,true);
  c.restore();
  c.save();c.translate(x+10*s,y+h-10*s);c.scale(s,s);
  c.font='400 13px -apple-system, sans-serif';
  box(c,0,-24,17+c.measureText(title).width,24,'#10111899',6);label(c,title,8,-12,13,white,400);
  c.restore();
  if(i===4&&b>.36*j+.6&&b<14+.3*j){
    box(c,x+10,y+10,117,28,'#d3e3fd',14);symbol(c,5,x+27,y+24,.54,dark);label(c,'Hand raised',x+44,y+25,12,dark,450);
  }
}
function pointer(c:C,x:number,y:number,down:boolean){
  c.save();c.translate(x,y);c.scale(.56,.56);cursor(c,0,0,down);c.restore();
}
export function controls(c:C,i:number,b:number,count:number){
  const muted=i===3&&b<8,raised=i===4&&b>1&&b<14;
  const title=who[i]!;
  label(c,'7:03 PM',24,849,15,white,450);
  box(c,98,840,1,17,'#aaaaaf');
  label(c,i===5?title:'Hinamatsuri  /  '+title,115,849,15,white,400);
  const active=i===1||i===5;
  if(active){
    box(c,18,9,1564,37,'#323437',19);
    dot(c,42,27,13,'#ea465f');label(c,'雛',42,27,13,white,500,'center');
    label(c,(i===5?'OKACHI DOMINO CLUB':'女雛')+' is presenting',66,28,14,white,420);
    box(c,1446,13,126,29,'#c2e7ff',15);label(c,'Stop presenting',1509,28,13,dark,500,'center');
  }else{
    mark(c,8,36,28,27);
    box(c,65,19,1,17,'#636568');
    label(c,'ひな祭り   卒業生の会',82,29,13,white,400);
    label(c,'Meeting security',1544,28,13,'#bcc0c8',410,'right');
    line(c,'M1557 20L1566 17L1575 20V27Q1575 34 1566 39Q1557 34 1557 27ZM1561 27L1565 31L1571 24',white,1.6);
  }
  const px=[589,678,737,794,851,908,965];
  for(let k=0;k<7;k++){
    const x=px[k]!,on=k===4&&active||k===5&&raised||i===2&&k===3;
    if(k<2){
      box(c,x-53,826,75,44,'#333538',22);
      points(c,[x-42,850,x-37,845,x-32,850],white,1.7);
    }
    box(c,x-22,826,44,44,k===0&&muted?'#f9dedc':on?'#a8c7fa':'#444746',k<2?22:14);
    symbol(c,k,x,848,.76,on||k===0&&muted?dark:white,k===0&&muted);
  }
  box(c,999,826,68,44,'#e53935',23);
  fill(c,'M1018 849Q1033 836 1048 849L1044 855L1038 852V848H1028V852L1022 855Z',white);
  for(let k=0;k<4;k++)symbol(c,7+k,1398+51*k,848,.77);
  dot(c,1459,829,10,'#484a4e');label(c,String(count),1459,830,11,white,490,'center');
  if(i===2){
    box(c,605,738,389,49,'#262932f2',26);
    for(let k=0;k<9;k++)c.drawImage(reaction(k),619+41*k,748,29,29);
    pointer(c,634+41*(floor(b*2)%9),762,b%1<.25);
  }
  if(i===3){
    const text=muted?'Your microphone is muted':'あー、聞こえますか？';
    box(c,433,699,352,52,'#25262af2',10);
    symbol(c,0,463,725,.72,muted?'#ff837b':blue,muted);
    label(c,text,623,725,muted?15:19,white,440,'center');
    pointer(c,589,842,b>7.7&&b<8.3);
  }
  if(i===4||i===1)pointer(c,i===4?908:851,849,b%1<.14);
}
export function drawMeetFile(c:C,i:number,b:number,a:RenderInput):void{
  b=(b%16+16)%16;
  const tiles=layout(i,b,a);
  const active=i===3?(b<8?-1:0):i===1||i===5?0:floor(b*(i===0?4:1))%tiles.length;
  c.save();
  box(c,0,0,1600,900,dark);
  c.save();
  // The union of rounded screens masks every gutter. One pass before names,
  // raised-hand badges, speaker borders, and the control bars.
  c.beginPath();
  for(const t of tiles)c.roundRect(t.x,t.y,t.w,t.h,16);
  c.clip();
  tiles.forEach((t,j)=>feed(c,t,j,i,b,a,j===active));
  if(i===2)storm(c,tiles,b,a);
  applyArtwork(c,18,58,1564,732);
  c.restore();
  tiles.forEach((t,j)=>overlay(c,t,j,i,b,a,j===active));
  controls(c,i,b,tiles.length);
  c.restore();
}
