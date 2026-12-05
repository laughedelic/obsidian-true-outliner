/**
 * Cuts the README's tour GIF from the clips `capture-media.ts` encoded:
 *
 *   npm run docs:readme-tour
 *
 * The outline toggle, indent and outdent, Enter's split, node selection and
 * zoom, light theme, played back to back at 8 fps and 700px wide with a
 * shared 128-colour palette, which is what keeps the GIF near a megabyte.
 */

import { spawnSync } from 'node:child_process';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const clips = path.join(root, 'website', 'public', 'media', 'clips');
const out = path.join(root, 'website', 'public', 'media', 'readme-tour.gif');
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';

const TOUR = ['outline-toggle', 'indent-outdent', 'enter-split', 'select-nodes', 'zoom-in-out'];

const inputs = TOUR.flatMap((name) => ['-i', path.join(clips, `${name}-light.mp4`)]);
const joined = TOUR.map((_, i) => `[${i}:v]`).join('');
const graph =
  `${joined}concat=n=${TOUR.length}:v=1:a=0,fps=8,scale=700:-2:flags=lanczos,split[a][b];` +
  `[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`;

const r = spawnSync(ffmpeg, ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', graph, out], {
  cwd: root,
  stdio: 'inherit',
});
if (r.status !== 0) {
  console.error(`[readme-tour] ffmpeg exited ${r.status}`);
  process.exit(r.status ?? 1);
}
console.log(`[readme-tour] wrote ${path.relative(root, out)}`);
