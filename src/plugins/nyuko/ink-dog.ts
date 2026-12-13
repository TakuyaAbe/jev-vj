import type {RenderInput} from '../../types';

const {cos,sin,PI}=Math;
const TAU=PI*2;
type P=[number,number];

// Keep the loose pen stroke, but move the skeleton continuously, even in
// half-time. All gestures, including the line weight, close over 16 beats.
export function inkDogPose(b:number,a:Pick<RenderInput,'bass'|'beatPhase'>) {
  const cycle=b*TAU/16, tremor=cycle*10;
  // A rounded nod anticipates the kick and settles after it. The drum
  // envelope itself resets abruptly and would teleport the entire head.
  const nod=(.5+.5*cos(TAU*a.beatPhase))**3;
  const x=254+112*sin(cycle*2)-42*a.bass, y=375-37*(1-cos(PI*b))-19*nod;
  const tail=867+83*sin((b-.72)*PI/4);
  const run=sin(PI*b), h=584;
  const wag=58*sin((b-.42)*PI);
  const p:P[]=[
    [x-43,y-1],[x+62,y+9],[x+90,y-101],[x+153,y-123],[x+203,y-93],
    [x+206,y+17],[x+148,y+45],[x+149,y-92],[x+245,y-64],
    [x+264,y-46],[tail-149,300-37*run],[tail-28,320],[tail+51,307],[tail+91+wag,198],
    [tail+74+wag,124],[tail+52+wag,203],[tail+104,352],[tail+80,452],
    [tail+140-61*run,h],[tail+23-61*run,h],[tail-24,442],
    [tail-91,434],[tail-84+56*run,h-70],[tail-171+56*run,h-61],[tail-136,436],
    [tail-243,480],[x+314,438],[x+373-74*run,h-23],[x+265-72*run,h-12],[x+265,428],
    [x+211,444],[x+195+68*run,h+6],[x+108+65*run,h],[x+169,427],
    [x+163,y+69],[x+97,y+48],[x+52,y+67],[x-29,y+50],[x-43,y-1],
  ];
  return {p,x,y,run,nod,tremor,width:5+.9*sin(cycle*3)};
}
