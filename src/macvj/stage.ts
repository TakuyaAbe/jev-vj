import type { RenderInput } from '../types';
import { drawPoster, drawBill, posterNames, titleLogo } from './stage-poster';
import { drawTunnel, tunnelNames } from './stage-tunnels';
import { drawMark, markNames } from './stage-marks';
import { drawLineup, lineupNames, lineupBeats } from './stage-lineup';
import { drawNeedle } from './stage-needle';
import { banquetLogo, drawBroadside } from './stage-broadside';
import { drawEnkai } from './stage-enkai';

export const liveKeys='YUIOB';
export const liveBanks=['Hina','Tunnel','Logo','Lineup','Banquet'];
export const liveFiles=[posterNames,tunnelNames,markNames,['Playbill',...lineupNames],
  ['Broadside','Needle','Turntables','Bloom','Sake']];
export const festival=['HINA MATSURI','電子音楽','映像大宴会','グラフィック','和'].map(name=>({name,role:''}));
export type Show={logo:HTMLCanvasElement; artists:typeof festival; credit?:string};

export function duration(bank:number,file:number,count:number){
  if(bank!==3)return 64;
  return file===0?4*count:lineupBeats(file-1,count);
}

export function renderLive(c:CanvasRenderingContext2D,bank:number,file:number,b:number,a:RenderInput,show:Show){
  c.save();
  c.textAlign='left';c.textBaseline='alphabetic';
  c.globalCompositeOperation='source-over';
  c.globalAlpha=1;
  if(bank===0)drawPoster(c,file,b,a);
  else if(bank===1)drawTunnel(c,file,b,a);
  else if(bank===2)drawMark(c,file,b,a,show.logo);
  else if(bank===4){
    if(file===0)drawBroadside(c,b,a);
    else if(file===1)drawNeedle(c,b,a);
    else drawEnkai(c,file-2,b,a,show.credit);
  }
  else if(file===0)drawBill(c,b,a,show.artists);
  else drawLineup(c,file-1,b,a,show.artists);
  c.restore();
}

export function builtinLogo(brand:string){
  if(brand==='hina')return titleLogo();
  if(brand==='banquet')return banquetLogo();
  const logo=document.createElement('canvas');
  logo.width=1680;logo.height=484;
  const c=logo.getContext('2d')!;
  // Combine a cut pizza with the diagonal pips on a domino.
  c.fillStyle='white';c.translate(238,242);
  c.beginPath();c.moveTo(-7,0);c.arc(0,0,232,.03,tau-.69);c.closePath();c.fill();
  c.globalCompositeOperation='destination-out';
  for(const d of [-1,1]){
    c.beginPath();c.arc(d*76,d*86,58,0,tau);c.fill();
  }
  c.globalCompositeOperation='source-over';
  c.font='900 228px "Helvetica Neue", "Arial Black", sans-serif';
  for(const [i,line] of ['OKACHI','DOMINO CLUB'].entries()){
    c.save();c.translate(266,225*i-23);c.scale(1158/c.measureText(line).width,1.17);
    c.fillText(line,0,0);c.restore();
  }
  return logo;
}
const tau=2*Math.PI;
