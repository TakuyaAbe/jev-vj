import { defineCanvasScene } from '../api';
import { DEMO_BPM } from '../../demo-track';
import { PACKS } from '../../scenes/packs';
import type { RenderInput } from '../../types';
import { draw } from './show';

import { nyukoCues, macCues } from './scores';
import { drawMac } from './mac-show';
import { catalog, drawFile, clubCues, drawClub, festivalCues, drawFestival } from './catalog';

// Each cut has its own playhead. A fresh cue starts on frame zero, including
// when the analyzer has not acquired tempo yet. Slew to its nearest beat once
// locked, never jump an entire page when the downbeat estimate changes.
function clock() {
  let last = -1, phase = 0;
  return {
    reset() { last = -1; },
    next(a: RenderInput) {
      const dt = a.t - last;
      if (last < 0 || dt < 0 || dt > Math.max(.3, a.dt * 1.5)) phase = 0;
      else if (dt > 0) {
        const increment = dt * (a.bpm || DEMO_BPM) / 60;
        phase += increment;
        if (a.bpm > 0) {
          const error = a.beatPhase - phase;
          phase += Math.max(-increment * .8, (error - Math.round(error)) * Math.min(1, dt * 5));
        }
      }
      last = a.t;
      return phase;
    },
  };
}

function scenes(group: 'nyuko'|'macvj'|'files'|'club'|'festival', cues: ReadonlyArray<readonly [string,string]>, render: typeof draw) {
  const ids = PACKS.get(group)!;
  return cues.map(([name,description], index) => {
    const head = clock();
    return defineCanvasScene({
      id: ids[index]!, group, name, description, short: description,
      maxBars: index ? 4 : 32,
      reset: head.reset,
      render(c, a) {
        render(c, a, index, head.next(a) % (index ? 16 : 128));
      },
    });
  });
}

export default [...scenes('nyuko',nyukoCues,draw), ...scenes('macvj',macCues,drawMac),...scenes('files',catalog,drawFile),...scenes('club',clubCues,drawClub),...scenes('festival',festivalCues,drawFestival)];
