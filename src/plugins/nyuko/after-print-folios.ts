import {type C,TAU,box,points,ellipse,dot,fade,grain,mincho,gothic,type,label,ramp} from './print-tools';
import {column,minamimon,ruby} from './layout-type';
import type {Plate} from './after-print';

const {PI,sin,cos,abs,floor,min,max}=Math;
const stock='#eadfc6',ink='#191716',blue='#152c51',red='#c3281c';
const bg=(c:C,tone:string)=>box(c,0,0,1248,744,tone);
const top=(c:C,x:number,y:number,str:string,color:string)=>{
  c.font='400 14px '+mincho;c.textBaseline='middle';c.textAlign='left';
  c.fillStyle=color;c.fillText(str,x,y);
};

// Seven folding strips turn the line of type into a staircase. The last
// impression reads from right to left across the foot of the steps.
const binding:Plate=(c,{b,t,act,local,rise,peak,kick,low})=>{
  bg(c,'#210916');
  const pages=[
    ['山路を登りながら、','こう考えた。','　','　','　','　','夏目漱石『草枕』'],
    ['雛段を登りながら、','こう考えた。','あと一段、','あと一段、','あと一段。','　','三月三日　初校'],
    ['一段目に父。','二段目に母。','三段目に私。','四段目に父。','五段目に母。','六段目に私。','七段目に、'],
    ['山路を登りながら、','こう考えた。','さっきの私は、','まだ下に','いるだろうか。','　','三月三日　再校'],
  ];
  const page=pages[act]!;
  const stairs=(.5-.5*cos(t*4))*.64+.36*rise;
  const ghost='山路を登る雛段';
  for(let i=0;i<7;i++){
    const x=1110-162*i;
    const y=84+stairs*(i-3)*23+8*sin(i*.48+t*4)+kick*2;
    const w=162,h=561;
    c.fillStyle=fade(c.createLinearGradient(x-w*.5,0,x+w*.5,0),...(i%2?['#c9b9a1','#f7efdb']:['#f5edd9','#c9b9a1']));
    c.fillRect(x-w*.5,y,w+.5,h);
    const folded=ramp(local,10.7+(6-i)*.28,12.1+(6-i)*.28)-ramp(local,14.8,16);
    c.save();c.beginPath();c.rect(x-w*.5,y,w,h);c.clip();
    const size=i===6&&act!==2?26:i===0?48:44;
    column(c,page[i]!,x,y+44+folded*h,size,ink,size*1.15,mincho,600);
    if(folded>0){
      c.globalAlpha=folded;
      type(c,ghost[6-i]!,x-54,y+295+(1-folded)*243,108,159,red,mincho,700);
    }
    c.restore();
    label(c,String(7-i),x,y+529,14,red,600,'center');
  }
  // The peony on the reverse blooms across three consecutive folds.
  const retreat=ramp(local,10,13)-ramp(local,15,16);
  c.save();c.globalAlpha=(1-.82*retreat)*(act===2?.6:1);
  c.globalCompositeOperation='multiply';c.translate(448+69*rise,380-164*retreat);c.rotate(t);
  const radius=(132+71*low+108*peak)*(1-.53*retreat);
  for(let j=0;j<5;j++){
    c.rotate(TAU/5);
    ellipse(c,0,-radius*.68,radius*.55,radius*.91,'#ff9788b9');
  }
  dot(c,0,0,24+9*kick,red);c.restore();
  const mark=act===1?'雛':'山';
  const tuck=ramp(b%16,1,6)-ramp(b%16,9,13);
  if(tuck>0&&act!==2){
    c.save();c.globalAlpha=tuck;
    type(c,mark,301,181,326,333,ink,mincho,700);
    c.restore();
  }
  grain(c,.085);
};

const ferry:Plate=(c,{t,act,rise,peak,kick,air})=>{
  bg(c,'#10243f');
  const lines=act%2?['夏でも底に','冷たさをもつ','青いそら、']:['あの','イーハトーヴォの','すきとおった風、'];
  const water=437+32*sin(t*2);
  const wind=sin(t*4)*(.14+.13*rise);
  for(let i=0;i<3;i++){
    const x=1012-i*227,edge=water+24*sin(t*4+i*.66);
    const text=lines[i]!;
    const sz=Math.min(84,354/text.length);
    const y=edge-21-text.length*sz*1.07;
    c.save();c.translate(x,edge);c.transform(1,0,wind,1,0,0);
    column(c,text,0,y-edge,sz,'#dcecd1',sz*1.07,mincho,600);c.restore();
    c.save();c.translate(x,edge);c.transform(1,0,-wind,-.81,0,0);
    column(c,text,0,y-edge,sz,'#6da6cb',sz*1.07,mincho,600);c.restore();
  }
  c.save();c.globalCompositeOperation='difference';
  for(let k=0;k<27;k++){
    c.beginPath();
    for(let j=0;j<=82;j++){
      const x=j*16;
      c.lineTo(x,water+(k-13)*(3+3*peak)+24*sin(t*4+(1012-x)*.66/227)+8*cos(t*11-j*.29+k*.74));
    }
    c.strokeStyle='#a2c7fa';c.lineWidth=k%4?1:3;c.stroke();
  }
  c.restore();
  const x=1110-958*(.5-.5*cos(t));
  dot(c,x,water-233*abs(sin(4*t)),28+kick*12+air*6,'#ff642f');
  const word=['風','青','風','空'][act]!;
  type(c,word,57,99,346,317+67*rise,'#ff653d',mincho,700);
  top(c,52,43,'宮沢賢治　　ポラーノの広場','#c4b9ac');top(c,1161,699,String(117+act),'#c4b9ac');
};

// One fixed text block. Its four square metres trade their proportions,
// but the outer type area and all three gutter widths stay constant.
const room:Plate=(c,{t,act,peak,rise,kick,low})=>{
  bg(c,'#e7d9c0');
  const x=624+331*sin(t*3)*(1-.55*peak)+19*kick;
  const h=368+191*cos(t*5)+22*low;
  const text=['軒下の空','二階の海','三月の窓','四角い春'][act]!;
  const rects=[[x+6,52,1180-x,h-58],[x+6,h+6,1180-x,676-h],[63,52,x-69,h-58],[63,h+6,x-69,676-h]];
  rects.forEach(([x0=0,y=0,w=0,d=0],i)=>{
    type(c,text[i]!,x0,y,w,d,i===act?'#b5261a':ink,i%2?mincho:gothic,i%2?700:900);
  });
  top(c,61,27,'小説　　四軒長屋',ink);top(c,1152,27,String(16+act),ink);
  const y=694-600*rise;
  box(c,0,y,1248,31,'#282114');
  top(c,66,y+16,'一坪ずつに切った空を、父は戸口に置いていった。　　私の番になると、いつも夕暮れだった。',stock);
  grain(c,.085);
};

const phone:Plate=(c,{t,act,local,rise,kick,low})=>{
  bg(c,'#121014');
  const lines=[
    '　三月三日の午前二時、階下の電話が鳴った。',
    '出てみると、向こうでも電話が鳴っている。',
    '　誰も出ない。やがて、階段を下りてくる',
    '音がした。一段だけ軋むところで、一度、',
    '足音がやんだ。受話器を持ち上げる気配。',
    '　私は名前を言おうとして、息を呑んだ。',
    '「さっきから、どこへかけているんです」',
    '　相手の声が、私の声にひどく似ていた。',
  ];
  const tone='#f1d3ac';
  column(c,'月下の電話',1141,72,37,tone,48);
  column(c,'二時三分',102,532,23,tone,34);
  for(let i=0;i<8;i++){
    const x=987-98*i;
    column(c,lines[i]!,x,78,22,tone,26);
    const n=lines[i]!.length;
    const gap=2+floor((.5+.5*sin(t*4+i*.46))*(n-9));
    const veil=(i>>1)===act?1-ramp(local,0,5):.84+.15*rise;
    c.save();c.globalAlpha=veil;
    box(c,x-19,79,38,26*gap,'#87221c');
    box(c,x-19,79+26*(gap+3),38,26*(n-gap-3),'#87221c');c.restore();
  }
  c.save();c.globalCompositeOperation='difference';c.translate(624,362);c.rotate(t*2);
  for(let j=0;j<10;j++){
    const radius=196+62*rise;
    c.rotate(TAU/11);dot(c,0,-radius,32+8*low+7*kick,'#f4bc91');
  }
  c.restore();grain(c,.11);
};

const feather:Plate=(c,{t,act,rise,peak,low,kick})=>{
  bg(c,'#d8d6c4');
  box(c,620,0,1,744,'#847f6c');
  top(c,77,55,'風 の 標 本',ink);top(c,1118,55,'三　　燕',ink);
  points(c,[78,76,1171,76],ink,.7);
  const lines=['　夜中に燕の羽が一枚、','障子の桟を渡っていった。','　鳥はまだ南の島にいる。','渡りの道を忘れないよう、','羽だけが先にやってきて、','古い巣のありかをたしかめ、','また海へ帰るのだという。'];
  for(let i=0;i<lines.length;i++)column(c,lines[i]!,1088-i*58,142,22,ink,29);
  ruby(c,'つばめ',1088,142+4*29,22,29,ink);
  c.save();c.translate(309,349);c.rotate(.59+sin(2*t)*.38);
  c.scale(1+1.4*peak,1+1.4*peak);
  for(let j=0;j<145;j++){
    const f=j/144,l=sin(f*PI)**.55;
    const y=238-488*f;
    const x=85*f*f-43;
    const d=l*(106+29*low+12*kick);
    const gap=rise*39*sin(12*f+4*t);
    c.beginPath();c.moveTo(x-1,y);
    c.quadraticCurveTo(x-d*.86,y+gap,x-d,y-131*l+gap);
    c.moveTo(x+2,y);c.quadraticCurveTo(x+d*.65,y-gap,x+d*.78,y-116*l-gap);
    c.strokeStyle=j%29===0?red:blue;c.lineWidth=j%5===0?2.4:1;c.stroke();
  }
  points(c,[266-309,312,266-309,238],blue,4.3);c.restore();
  top(c,271,645,'図 '+['一','二','三','四'][act]+'　 燕',ink);
  top(c,80,690,'043',ink);top(c,1134,690,'042',ink);grain(c,.12);
};

const ledger:Plate=(c,{b,t,rise,peak,kick,low})=>{
  bg(c,'#101e17');
  const jade='#b8ddbd';
  const lines=['　店を閉じてから、','父は毎晩帳簿の隅に','一円と書き足した。','　翌朝の開店と同時に','必ずその一円を消した。','　誰もいない間の','店番の賃金だった。'];
  for(let i=0;i<lines.length;i++){
    column(c,lines[i]!,1149-i*57,117+22*sin(t*3+i),24,jade,33);
  }
  const center=355+93*cos(t*2);
  const w=14+186*rise;
  c.font='400 20px "Menlo",monospace';c.textAlign='right';c.textBaseline='middle';
  for(let j=0;j<19;j++){
    const y=102+j*29;
    box(c,58,y+14,609,.7,'#426955');
    for(let i=0;i<4;i++){
      const total=floor(12220+11250*cos(i*7.8+j*.21+t*2)+low*300);
      c.fillStyle=j===floor(b%19)?'#ff9351':jade;
      c.fillText(total.toString().padStart(5,'0'),182+i*148+18*peak*sin(t*6+j*.32),y);
    }
  }
  box(c,center-w/2,32,w,681,'#16291e');
  minamimon(c,center-w/2,32,w,681,231+198*rise+14*kick,t*510,jade);
  box(c,48,33,225,40,'#101e17');
  top(c,59,54,'南 門 商 店　　現 金 出 納 帳',jade);
  top(c,1020,681,'三月三日　　閉店後',jade);
};

const light:Plate=(c,{t,peak,rise,kick,low})=>{
  bg(c,'#10060b');
  const x=624+367*sin(t*2),y=372+99*sin(3*t);
  const r=179+181*rise+17*kick+61*low;
  const lines=[
    '　祖父が夜食に出したのは、','小さな桃色の灯りだった。','　皿のふちに塩が振ってある。',
    '　おそるおそる箸を入れると、','障子に花のような湯気が立ち、','隣の部屋が少し暗くなった。',
    '　こぼさないようにね、と','祖父は椀を口へ持ってゆく。','　私も一つ、舌にのせた。','　すこし苦く、あとから甘い。','庭の雪洞がひとつ、消えた。',
  ];
  for(let j=0;j<lines.length;j++)column(c,lines[j]!,1090-j*93,145,23,'#603738',30);
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  c.fillStyle=fade(c.createRadialGradient(x,y,0,x,y,r),'#fffac2','#ffa944','#f22e14');c.fillRect(0,0,1248,744);
  for(let j=0;j<lines.length;j++)column(c,lines[j]!,1090-j*93,145,23,'#451018',30);
  for(let j=-10;j<=10;j++)box(c,x-r,y+j*r*.096,r*2,.9+1.4*peak,'#6a1b2188');
  c.restore();grain(c,.12);
};

const glass:Plate=(c,{t,rise,peak,kick,low})=>{
  bg(c,'#272030');
  const lines=['　この町では、誰かが','一時間だけ遅れている。','　待ち合わせのたびに','私はあの時計屋の前で','砂の落ちるのを見た。','　今朝、最後の一粒が','金色の枠にぶつかって','小さな音を立てた時、','向こうの角に、ようやく','あなたの傘が見えた。'];
  const x=629+153*sin(t);
  for(let i=0;i<lines.length;i++){
    const right=i<5;
    column(c,lines[i]!,right?1171-i*46:266-(i-5)*46,186,21,stock,29);
  }
  const height=280;
  const ratio=.5+.5*cos(t*2);
  const amp=(1+.31*rise)*258;
  for(const sign of [-1,1]){
    c.save();c.translate(x,372);c.scale(1,sign);
    const surface=(sign===1?ratio:1-ratio)*height;
    points(c,[-amp,-height,0,0,amp,-height],'#eeb861',1.2);
    for(let j=0;j<29;j++){
      const y=17+j*9;
      const width=amp*y/height;
      if(y>surface)box(c,-width,-y,width*2,5+kick,'#ed9d44');
    }
    c.restore();
  }
  for(let j=0;j<115;j++){
    const y=(j*137+t*1130)%300;
    const dx=sin(j*12.41)*y*(.11+.5*peak);
    dot(c,x+dx,372+y,1.4+low*2,stock);
  }
  top(c,102,668,'093',stock);top(c,1098,668,'092',stock);grain(c,.09);
};

const ticket:Plate=(c,{t,rise,peak,act,kick,low})=>{
  bg(c,'#e7e6d2');
  const lines=['　改札の手前で、','見知らぬ人から','切符を一枚あずかった。','　ひと駅ごとに違う人に','手渡してほしいと言う。','　家へ帰ってから、','私は上着のポケットに','小さな穴があることに','気づいた。指を入れると','海の匂いがして、','ずっと遠くで汽笛が鳴った。'];
  const inks=['#233984','#dd4123','#137659','#bc1667'];
  for(let i=0;i<lines.length;i++){
    const x=1110-i*98;
    const y=159+63*sin(t*3-i*.59);
    column(c,lines[i]!,x,y,24,ink,29);
    const col=inks[(i+act)%4]!;
    const end=y+29*lines[i]!.length+19;
    const dx=30+6*low;
    const by=645+33*cos(i*.6+t*6);
    c.beginPath();c.moveTo(x+dx,y);c.lineTo(x+dx,end);
    // The punch moves down one line of type, then boards its coloured line.
    const dest=x-70-254*rise;
    c.bezierCurveTo(x+dx,end+59,dest+92,by,dest,by);
    c.strokeStyle=col;c.lineWidth=6+6*peak;c.stroke();
    dot(c,x+dx,y,9,col);dot(c,x+dx,y,4,stock);
    dot(c,x+dx,end,12+kick,col);dot(c,x+dx,end,6,stock);
    dot(c,dest,by,9,col);
    const run=(1-cos(t*6-i*.44))*.5;
    dot(c,x+dx,y+(end-y)*run,11+5*kick,ink);
    dot(c,x+dx,y+(end-y)*run,6,stock);
  }
  top(c,67,49,'第三話　　途中下車',ink);top(c,1157,49,'83',ink);
  points(c,[66,70,1182,70],ink,.8);
};

const comma:Plate=(c,{t,local,act,peak,kick,low})=>{
  bg(c,'#110e16');
  const lines=['姉の手紙はいつも','句点のひとつ手前で','まるで息をするように','春になるとまた'];
  const phrase=lines[act]!,paper='#f6eacd',cinnabar='#ff513a';
  const breath=ramp(local,1,9)-ramp(local,12,16);
  const x=912+108*breath;
  const pitch=54,topY=341-phrase.length*pitch*.5;
  column(c,phrase,x,topY,49,paper,pitch,mincho,600);
  // The loose punctuation breathes away from the line, leaving its proof
  // mark in the original em. Each impression shares a single pointed nib.
  const y=topY+phrase.length*pitch+26;
  const comma=(x:number,y:number,scale:number,angle:number,col:string)=>{
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    c.beginPath();c.moveTo(-148,-128);
    c.bezierCurveTo(81,-65,194,25,127,108);c.bezierCurveTo(71,159,18,98,9,55);
    c.quadraticCurveTo(-32,-54,-148,-128);
    c.fillStyle=col;c.fill();c.restore();
  };
  const d=1.31+breath*.91+peak*.22+low*.08;
  const cx=x-369-breath*188,cy=375+51*cos(4*t);
  const spin=-.34*breath+.12*sin(8*t);
  comma(x+9,y,.105+.035*kick,0,cinnabar);
  for(let j=3;j>0;j--){
    const trail=j*(.019+.054*breath);
    comma(cx+j*(15+8*kick),cy+j*8,d-trail,spin+trail,cinnabar);
  }
  comma(cx,cy,d,spin,act===2?cinnabar:paper);
  top(c,1156,678,String(95+act),paper);grain(c,.075);
};
export const folios=[binding,ferry,room,phone,feather,ledger,light,glass,ticket,comma] as const;
