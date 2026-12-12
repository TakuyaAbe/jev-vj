// One 32-bar edit of the demo, bars 8–39 (zero-based). Mono 48 kHz PCM16LE.
// All cues, including the opening A minor add9, are synthesized here.
export function foley(pcmBuffer) {
  const rate = 48000, beat = rate * 60 / 128, tau = 2 * Math.PI
  const s = new Float32Array(pcmBuffer.length / 2)
  const sat = n => Math.min(1, Math.max(0, n))
  const { sin, exp } = Math
  let seed = 303
  const noise = () => (seed = Math.imul(seed, 48271) >>> 0) / 2147483648 - 1
  function play(b, length, fn) {
    const offset = Math.round(beat * b)
    const n = Math.min(Math.round(rate * length), s.length - offset)
    for (let j = 0; j < n; j++) s[offset+j] += fn(j/rate, j/n) * sat((n-1-j)/160)
  }
  // Two tuned resonances of the keycap and the spring return.
  function tap(b, key = false, amp = .36, hold = .13) {
    for (const up of [0, 1]) {
      const hz = (key ? 892 : 2340) * (1 + .32 * up + .064 * noise())
      play(b + up * hold, .078, t => {
        const p = tau * t * hz
        const body = (.48 * sin(p) + .29 * sin(.47*p)) * exp(-143*t)
        return amp * (1 - .42 * up) * sat(t*6000) * (body + noise() * .75 * exp(-620*t))
      })
    }
  }
  function ring(b, note, amp = .094, decay = .17) {
    const hz = 440 * 2**(note/12)
    play(b, decay * 6, t => {
      const p = tau * t * hz
      const wave = sin(p + 1.3*exp(-31*t)*sin(2.01*p)) + .18*sin(p*2.005) + .24*sin(p*.997)
      return amp * wave * sat(t*350) * exp(-t/decay)
    })
  }
  function air(b, beats, gain) {
    let y=0, base=0
    play(b, beats*beat/rate, (_,u) => {
      const x = noise()
      y += (.055 + u*.6)*(x-y)
      base += .035*(x-base)
      return (y-base) * gain * sin(Math.PI*u)**2 * (.67 + .33*sin(6*tau*u))
    })
  }

  // Boot, spring-loaded folder, then the falling stack of Finder windows.
  ;[-24,-5,0,3,14].forEach((n,i) => ring(i*.045,n,.141-i*.015,.69))
  tap(2); tap(2.32); tap(4); ring(4.05,7); ring(4.28,12)
  for (let i=0;i<16;i++) {
    const b = 6 + i*.75 - i*i*.018
    tap(b,false,.25)
    ring(b,[12,10,7,3,0,-2,-5,-9][i%8],.084,.081)
  }
  air(12,4,.17)
  // Raster cut, blending paths, then one keypress per reduction in tracking.
  tap(16,false,.44,6); air(21,2,.3)
  tap(32,false,.46,1.55)
  for (let b=34;b<=40;b++) tap(b,true,.3)
  air(42,6,.19)
  for (let b=51;b<=60;b++) tap(b,true,.29)
  ring(60,12,.18); ring(60.22,19,.14); air(60,1.15,.22)

  // The remote pointers answer in different registers. The prototype links
  // pull those voices into a single arpeggio before the keys multiply.
  for(let i=0;i<40;i++) {
    const b = 64+i*.36 + .108*noise()
    tap(b,false,.275,.115)
    if(i%3===0) ring(b,[0,7,15,10,3][i%5],.079,.092)
  }
  for(let i=0;i<32;i++) ring(80+i*.5,[0,7,10,15,19,12,10,3][i%8],.079,.088)
  air(92,4,.17)
  for(let b=96;b<111;b+=b<99?1:b<105?.5:.25) tap(b,true,.255,.094)
  // Stalled at 99%. Drop out, one last double-click, then the render chime.
  tap(112); tap(118); tap(118.3)
  for(let b=119;b<123;b++) ring(b,7,.057,.073)
  air(123,1,.18)
  for(const [j,n] of [-12,0,7,12,19].entries()) ring(124+.14*j,n,.154-j*.018,.33)
  tap(127,false,.28)

  for(let i=0;i<s.length;i++) {
    const b = i/beat
    const duck = (.17+.83*sat((b-2)/2)) * (1-.92*sat((b-117.5)*2)*sat(124-b))
    const x = pcmBuffer.readInt16LE(2*i)/32768 * duck + s[i]
    const y = Math.abs(x)>.76 ? Math.sign(x)*(.76+.16*Math.tanh((Math.abs(x)-.76)/.16)) : x
    const envelope = sat(i/512) * sat((s.length-i-1)/9600)
    pcmBuffer.writeInt16LE(Math.round(32767*.72*y*envelope),i*2)
  }
}
