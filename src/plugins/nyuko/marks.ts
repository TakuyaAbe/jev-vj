// Small geometric maker's marks shared by the Dock and the window headers.
const marks=[
  'M-9 -7H-2L1 -4H9V7H-9Z M-6 -1H6V4H-6Z',
  'M-9 -9H2V-4H-4V2H-9Z M-2 -2H9V9H-2Z M1 1H6V6H1Z',
  'M-10 8L-2 -9H3L-5 8Z M-1 8L4 -3L10 8Z',
  'M-9 -8L-1 -5V9L-9 6Z M1 -5L9 -8V6L1 9Z',
  'M-9 -9H-1V-1H-9Z M1 -5L5 -9L9 -5L5 -1Z M-9 1H-1V9H-9Z M1 1H9V9H1Z',
  'M-9 -9L0 0L-9 9Z M0 -9L9 0L0 9Z',
  'M0 -10L9 -5L0 0L-9 -5Z M-9 -2L-1 2V10L-9 6Z M9 -2L1 2V10L9 6Z',
  'M-4 -8A6 6 0 1 1-4 4A6 6 0 1 1-4 -8 M4 -4A6 6 0 1 1 4 8A6 6 0 1 1 4 -4',
  'M-10 -8H2V5H-4L-8 9V5H-10Z M4 -3L10 -7V4L4 0Z',
  'M-9 -9H9V-3L5 -6H2V6L6 9H-6L-2 6V-6H-5L-9 -3Z',
  'M-11 0Q-2 -2 0 -11Q2 -2 11 0Q2 2 0 11Q-2 2-11 0 M-3 0L0 -3L3 0L0 3Z M6 -8H9V-5H6Z',
  'M0 -10L9 -5V5L0 10L-9 5V-5Z M0 -6L5 3H-5Z',
].map(path=>new Path2D(path));
export const accent=['#8dccff','#62c3ff','#ffb465','#ff729c','#72dfbe','#bfa0ff','#f89d64','#ff77a8','#b5e190','#f8d495','#ff906d','#7bcaff'];
export function mark(c:CanvasRenderingContext2D,id:number,x:number,y:number,size:number,color:string|CanvasGradient=accent[id]!) {
  c.save();c.translate(x,y);c.scale(size/20,size/20);
  c.fillStyle=color;c.fill(marks[id]!,'evenodd');c.restore();
}
