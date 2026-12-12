// 32 bars at 128 BPM, starting at bar index 16 of the demo mix. Mono PCM16LE.
export function foley(pcmBuffer) {
  const rate = 48000, beat = rate * 60 / 128
  const fx = new Float32Array(pcmBuffer.length / 2)
  let seed = 303
  const noise = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648) - 1
  function play(b, seconds, sample) {
    const at = Math.round(b * beat)
    const n = Math.min(Math.round(seconds * rate), fx.length - at)
    for (let k = 0; k < n; k++) fx[at + k] += sample(k / rate, k / n)
  }
  // The plastic shell rings after the switch. Releases are quieter and higher.
  function strike(b, hz, level) {
    const pitch = hz * (1 + noise() * .044)
    let low = 0
    play(b, .085, t => {
      const p = Math.PI * 2 * pitch * t
      low += .46 * (noise() - low)
      const snap = (low + .3 * Math.sin(3.45 * p)) * Math.exp(-690 * t)
      const shell = .44 * Math.sin(p) * Math.exp(-153 * t) + .26 * Math.sin(.39 * p) * Math.exp(-94 * t)
      return level * (snap + shell) * Math.min(1, t * 8000)
    })
  }
  function click(b, hold = .15, gain = .27) {
    strike(b, 2430, gain)
    strike(b + hold, 3120, gain * .64)
  }
  function key(b, gain) {
    strike(b, 965, gain)
    strike(b + .022, 504, gain * .73)
    strike(b + .142, 1680, gain * .42)
  }
  function paper(b, length, gain) {
    let fast = 0, slow = 0
    play(b, length * beat / rate, (_, u) => {
      const x = noise()
      fast += (.18 + .35 * u) * (x - fast)
      slow += .055 * (x - slow)
      const flutter = .72 + .2 * Math.sin(34 * u) + .08 * Math.sin(150 * u)
      return gain * flutter * Math.sin(Math.PI * u) ** 2 * (fast - slow)
    })
  }
  function bell(b, hz, level) {
    play(b, .7, t => {
      const p = 2 * Math.PI * hz * t
      return level * Math.min(1, t * 500) * Math.exp(-10 * t) * (Math.sin(p) + .23 * Math.sin(2.015 * p))
    })
  }

  click(0, 6)
  paper(5.25, 1.5, .22)
  for (let b = 17; b <= 30; b++) key(b, b % 4 ? .18 : .26)
  for (const b of [31, 32]) {
    key(b - .23, .15)
    key(b, .32)
  }
  for (let b = 36; b < 48; b += 3) click(b, 1.75)
  click(48, 1.55)
  // The tunnel swallows the tools. The page edge comes back into earshot first.
  paper(63, 2, .23)
  for (let b = 66; b < 78; b += 2) paper(b, .95, .11)
  for (let b = 83; b < 92; b++) key(b, .135)
  key(92, .21)
  paper(92, 1.2, .12)
  for (let b = 96; b < 108; b += b < 104 ? 1 : .5) click(b, .13, .17)
  for (let b = 108; b < 118; b += b < 112 ? 1 : b < 116 ? .5 : .25) key(b, .18)
  click(118)
  bell(120, 880, .12)
  bell(120.25, 1318.51, .095)
  bell(125, 659.255, .078)
  click(127.65, .166, .35)

  // Cut the snare roll before the full-page proof. Leave the last click dry.
  const ramp = x => Math.max(0, Math.min(1, x))
  for (let i = 0; i < fx.length; i++) {
    const b = i / beat
    const music = ramp(b * 50) * ramp((124 - b) * 2) * (1 - .78 * ramp((b - 117.75) * 4) * ramp((120 - b) * 8))
    const x = pcmBuffer.readInt16LE(2 * i) / 32768 * music + fx[i]
    const peak = Math.abs(x)
    const y = peak > .8 ? Math.sign(x) * (.8 + .14 * Math.tanh((peak - .8) / .14)) : x
    // Budget for reconstructed peaks after AAC compression.
    pcmBuffer.writeInt16LE(Math.round(y * .71 * 32767), 2 * i)
  }
}
