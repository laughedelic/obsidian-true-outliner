/**
 * The logical groups the e2e specs are split into for CI.
 *
 * A group is derived from a spec's numeric prefix, so adding a spec never
 * requires editing this file or the workflow: the CI matrix is built from
 * `--list-groups`. An unrecognised decade still gets its own group, named
 * after the prefix, rather than being dropped from the run.
 *
 * Groups rather than `wdio --shard x/y` — which would balance better — so
 * that a failing check names what broke. Within-group imbalance is absorbed
 * by E2E_MAX_INSTANCES instead.
 */

import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const SPEC_DIR = path.join(root, 'e2e-tests', 'specs');

/** Prefix -> check name. A two-digit key wins over its decade, which is how a
 * single spec is lifted into a group of its own. */
const LABELS: Record<string, string> = {
  0: 'smoke',
  1: 'outline-mode',
  2: 'structural-commands',
  3: 'keyboard-grammar',
  4: 'shell',
  5: 'decorations',
  6: 'selection',
  7: 'backlinks',
  9: 'folding',
  // Its own group: the longest spec in the suite, and its own feature.
  55: 'position-indicators',
  // Its own group: the paste differential's 128 sweeps outlast the rest of `selection` together.
  69: 'paste-differential',
  // Its own group, for a different reason than 55's: this spec asserts a
  // decoration that persists at a fixed SCREEN POSITION after a real pointer
  // move — `guideColumnPoint`/`clickAtPoint` drive an actual OS-level cursor,
  // not a synthesised event. Under `max-instances` > 1, several Obsidian
  // windows share one Xvfb display and one OS cursor, and another worker's own
  // move can land on/near the same coordinates and steal it mid-test — few
  // specs depend on the cursor having STAYED somewhere (93 and 81 are the
  // others, each in a group of its own), so little else is exposed the same
  // way. Reproduced only on CI (twice,
  // identically): locally `E2E_MAX_INSTANCES` is unset, so there is only ever
  // one worker and nothing to contend with. Its own job removes the other
  // workers it could collide with, which — unlike `EXCLUSIVE_GROUPS` — also
  // costs nothing: the group holds one spec, so there is no sibling to
  // serialise against within it either.
  94: 'guide-pointer',
  // Its own group, for 94's reason: the hover cases hold a real OS cursor over
  // a mark and read the colour it takes, and a sibling worker's Obsidian window
  // opening on the shared Xvfb display (no window manager) maps on top and
  // takes the pointer from under the marked element. The other folding specs
  // drive no pointer, so they stay in `folding`.
  93: 'fold-chrome',
  // Lifted out of `selection` and run one-at-a-time: see EXCLUSIVE_GROUPS.
  61: 'clipboard',
  62: 'clipboard',
  67: 'clipboard',
  // Its own group, for 94's reason: the drag is driven by a real OS-level
  // cursor under a shared Xvfb display, so another worker's own pointer move
  // can land mid-gesture and steal it. A drag is more exposed than 94 is —
  // it holds the button across several moves rather than clicking once.
  81: 'dragging',
  // Zoom joined this group when its boundary catalogue gained the two paste
  // rows: a refusal whose splice lands beside the root, and an allowance whose
  // splice lands inside it. Both need a REAL paste, which is the one thing the
  // synthesised alternative below cannot be.
  80: 'clipboard',
  // Its own group: a drawn case pastes through the machine's clipboard (see EXCLUSIVE_GROUPS),
  // and the spec is small enough that a job of its own costs a launch.
  98: 'drawn-cases',
};

/**
 * Groups whose specs contend for a resource the MACHINE owns, and so cannot run
 * beside each other however many instances the runner is given.
 *
 * `clipboard` is the first, and `drawn-cases` the second: its cases press ⌘V with a clipboard
 * column through the same `pasteText`. The group holds one spec, so listing it costs nothing
 * today and keeps a second spec added to it from racing the first. `pasteText` writes the system clipboard and then
 * presses Mod+V, and 61 and 67 press Mod+C into that same system clipboard —
 * one clipboard per machine, four specs, and workers interleaving freely.
 * Observed twice on CI, in both directions: a paste receiving another spec's
 * copied fixture, and a copy losing its content before the spec could read it.
 *
 * Serialising them is the fix that keeps the tests honest. The tempting
 * alternative — synthesising a `paste` ClipboardEvent so no OS clipboard is
 * involved — would stop exercising a real paste, and the copy side cannot be
 * faked that way at all.
 *
 * Only these are serialised, so the rest of `selection` keeps its parallelism,
 * and the group is a CI job of its own (the matrix is built from
 * `--list-groups`) which runs alongside the others anyway. Zoom costs that job
 * its own former parallel slot, which is the price of its paste rows being real
 * pastes; splitting them into a spec of their own would buy the slot back at
 * the cost of a catalogue that no longer reads as one.
 */
export const EXCLUSIVE_GROUPS = new Set(['clipboard', 'drawn-cases']);

/**
 * Every spec as `{ [groupName]: absolutePath[] }`, ordered by prefix. A spec
 * not starting with two digits lands in `ungrouped`, so it still runs.
 */
export function specGroups(): Record<string, string[]> {
  const groups = new Map<string, string[]>();
  for (const file of readdirSync(SPEC_DIR).sort()) {
    if (!file.endsWith('.e2e.ts')) continue;
    const prefix = /^(\d\d)-/.exec(file)?.[1];
    const decade = prefix?.charAt(0);
    const name =
      prefix === undefined || decade === undefined
        ? 'ungrouped'
        : (LABELS[prefix] ?? LABELS[decade] ?? `${decade}x`);
    groups.set(name, [...(groups.get(name) ?? []), path.join(SPEC_DIR, file)]);
  }
  return Object.fromEntries(groups);
}
