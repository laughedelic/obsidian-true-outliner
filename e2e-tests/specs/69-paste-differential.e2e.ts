/**
 * The paste differential (node-edit-enforcement, "A structural paste is taken before Obsidian's
 * paste handling", "An HTML paste is inserted as converted on every build", "A pasted list item does
 * not repeat its destination's marker"): every generated clipboard pasted with outline mode off and
 * on at three destinations, under the four combinations of "Smart lists" and "Convert pasted HTML to
 * Markdown", each paste held to its rule with Obsidian's own paste as the oracle of its text. One
 * `it` per setting, HTML value and file count; the default setting runs first, since it holds the
 * oracle and the results the others must agree with. The sweep's axes and rules are in
 * e2e-tests/paste-differential.ts.
 */
import { expect } from '@wdio/globals';
import { obsidianPage } from 'wdio-obsidian-service';
import * as h from '../helpers.js';
import { AXES, SETTINGS, breaches, run, setUp, slice, specKey, tearDown, type Row } from '../paste-differential.js';
import { deletePastedImages, restorePasteSettings } from '../paste.js';

describe('node-edit-enforcement: the paste differential', function () {
  const oracles = new Map<string, string>();
  const defaults = new Map<string, Row>();

  before(async function () {
    await obsidianPage.resetVault();
    await h.resetPluginState();
    await setUp();
  });

  after(async function () {
    await tearDown();
    await restorePasteSettings();
    await deletePastedImages();
  });

  for (let k = 0; k < SETTINGS.length; k++) {
    const setting = SETTINGS[k]!;
    for (let html = 0; html < AXES.html.length; html++) {
      for (let files = 0; files < AXES.files.length; files++) {
        const name = `Smart lists ${setting.smartIndentList ? 'on' : 'off'}, conversion ${setting.autoConvertHtml ? 'on' : 'off'}, HTML ${html}, ${files ? 'a PNG' : 'no file'}`;
        it(name, async function () {
          const rows = await run(k, slice(html, files));
          if (k === 0)
            for (const r of rows) {
              oracles.set(specKey(r), r.oracle!);
              defaults.set(specKey(r), r);
            }
          expect(breaches(rows, oracles, defaults)).toEqual([]);
        });
      }
    }
  }
});
