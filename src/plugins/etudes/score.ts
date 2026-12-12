import type { RenderInput } from '../../types';
import { bars } from '../press/composition';

/** One complete gesture every four bars. Stay on the same downbeat through cuts. */
export function cycle(input: RenderInput): number {
  const b = input.bpm > 0 ? bars(input) : input.t * (128 / 240);
  return (b % 4) * .25;
}
