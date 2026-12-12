import { mincho, ramp, type C } from './print-tools';

export const sentence='夜の底で、桃の花がひらく。';
export const cols=32, rows=18, pitch=.245;
const characters=[
  '春夏秋冬東西南北朝昼夕夜山川海原雲霞空雪雨露霜風光星月花鳥風景',
  '天地玄黄宇宙洪荒日月盈昃辰宿列張寒来暑往秋収冬蔵閏余成歳律呂調陽',
  '一二三四五六七八九十百千万億兆円年月日曜明治大正昭和平成人令和度',
  '桜桃梅椿苺柿梨葡萄桐竹笹柳葉花梢枝庭緑紅白金銀青朱若草萌香色紋様',
  '印刷活字版面大中小写植文字書体紙組行間詰校正指定写真現像感光機械',
  '雛祭姫殿冠髪飾檜扇菱餅盃膳宴鼓笛楽舞歌声調灯明絹衣裳重袂袖襟帯紅',
  '武蔵野上水暗闇森夢並木夜霧茜花影残雪白塔光線梯遠近渡川群修境姉弟',
  'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみ',
  'むめもやゆよらりるれろわをんがぎぐげござじずぜぞだぢづでどばびぶ',
  '空気吸放鏡底銀粒潮沖波寄浜岸流深浅舟古池蛙飛音響窓戸家旅地駅路橋',
  '春望国破山河在城春草木深感時花濺涙恨別鳥驚心烽火連三月家書抵万金',
  'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミ',
  'ムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブ',
  '声情穏謡歌車窓硝子抱老父娘働夫人少私話笑別離近来次回待乗駅帰道明',
  '色匂散我世誰常有為奥山今日越浅夢見酔京江戸道花鳥南門北庭朝野暮煙',
  '現像液光学精密明朝透明陽画陰画約物圏点振仮名濁半濁句読欧文校閲本',
  '街海船泊波止場巨人客室十階台卓椅子踊靴絵画照真似瓶杯湯茶飯炊夕餉',
  '，。、「」『』（）［］〈〉・？！：…々〇〒１２３４５６７８９０％',
];
// Local kana and punctuation sorts keep a full traverse inside the two rails.
// The repeated の uses the very same piece of glass.
const positions:Record<string,[number,number]>={
  夜:[13,7],の:[17,10],底:[12,9],で:[16,6],'、':[19,9],桃:[14,10],
  花:[12,6],が:[17,8],ひ:[15,11],ら:[19,7],く:[14,8],'。':[17,6],
};
export function sortAt(x:number,y:number){
  const found=Object.keys(positions).find(k=>positions[k]![0]===x&&positions[k]![1]===y);
  return found??characters[y]?.[x]??'・';
}
export function exposure(b:number){
  const last=sentence.length-1, n=Math.min(last,Math.floor(b)), sub=b%1;
  const here=positions[sentence[n]!]!, next=positions[sentence[(n+1)%sentence.length]!]!;
  const move=n===last?ramp(b,15.05,15.94):ramp(sub,.49,.95);
  const offset=(k:number)=>here[k]!+(next[k]!-here[k]!)*move;
  const flash=b>=sentence.length?0:(1-ramp(sub,.14,.46))*(.86+.14*Math.cos(9*sub));
  const advance=Math.min(sentence.length,Math.floor(b)+ramp(sub,.47,.86))*(1-ramp(b,15,16));
  return {x:offset(0),y:offset(1),n,move,flash,advance};
}
export function negative(c:C,size:number) {
  c.fillStyle='#080b0d';c.fillRect(0,0,size*cols,size*rows);
  c.font='500 '+(.79*size)+'px '+mincho;
  c.textAlign='center';c.textBaseline='middle';
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    c.fillStyle=(x%8===0||y%6===0)?'#e5bb78':'#fff3dc';
    c.fillText(sortAt(x,y),(x+.5)*size,(y+.52)*size);
    c.fillStyle='#877755';
    if(x%4===0)c.fillRect(x*size,y*size,x%8===0?2:1,size);
    if(y%3===0)c.fillRect(x*size,y*size,size,y%6===0?2:1);
  }
}
