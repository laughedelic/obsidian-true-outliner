/**
 * The paste differential (openspec/changes/own-structural-paste, task 2.4): generated clipboards,
 * pasted as synthetic `paste` events with outline mode off (Obsidian's own paste) and on, onto the
 * empty item of `- A` / `- `, over the word `see` selected in `x see y`, and over `beta` selected in
 * `- beta`, each note ending in a newline as a saved note does. Each outline-mode paste is held to the
 * rule the delta states for it, with Obsidian's own paste into an empty note as the oracle of its
 * text. The probe it comes from, with the empty note and the drop as destinations, is in
 * docs/research/prototypes/paste-differential/.
 */
import { browser } from '@wdio/globals';
import { parse } from '../src/parse';
import { isStructuralBlockSequence } from '../src/classify';

const LIST = '<ul><li>a<ul><li>b</li></ul></li></ul>';
const LONE_IMAGE = '<img src="https://example.com/x.png">';

/** The clipboard axes. Every combination is one clipboard. */
export const AXES = {
  plain: [null, '- a\n  - b', '  - a\n  - b', 'a\n\nb', '- a', 'https://example.com/page', '- a\r\n  - b', '- a\r\n', '> - a\n> - b'],
  markdown: [null, '- m\n  - n'],
  html: [
    null,
    LIST,
    '<!-- obsidian -->' + LIST,
    LIST + '<p><img src="https://example.com/x.png"></p>',
    LIST + '<p><img src="data:image/png;base64,' + 'A'.repeat(1200) + '"></p>',
    '<ul><li><a href="javascript:alert(1)">a</a><ul><li>b</li></ul></li></ul>',
    LONE_IMAGE,
    '<p>a</p><p>b</p>',
    '<ul><li><b>a</b></li></ul>',
    // A code editor's copy, in the shape VS Code writes: a line per <div>, white space kept.
    '<div style="white-space: pre;"><div><span>- a</span></div><div><span>&nbsp;&nbsp;- b</span></div></div>',
    '<p><a href="https://example.com/x">x</a></p>',
    '<a href="https://example.com/x">https://example.com/x</a>',
    // Google Docs wraps its copy in a <b> with a generated id.
    '<meta charset="utf-8"><b style="font-weight:normal;" id="docs-internal-guid-1a2b"><ul><li dir="ltr"><p dir="ltr"><span>a</span></p></li><ul><li dir="ltr"><p dir="ltr"><span>b</span></p></li></ul></ul></b>',
    '<table><tr><td>a</td><td>b</td></tr></table>',
    '<html><body><!--StartFragment--><ul><li>a<ul><li>b</li></ul></li></ul><!--EndFragment--></body></html>',
    // A URL as text, which converts to the bare URL and so meets the link test over a selection.
    '<span>https://example.com/x</span>',
  ],
  uri: [null, 'same', 'https://example.com/other'],
  files: [0, 1],
} as const;

/** "Smart lists" and "Convert pasted HTML to Markdown", in every combination; the first is the
 * default and the oracle's. */
export const SETTINGS = [
  { smartIndentList: true, autoConvertHtml: true },
  { smartIndentList: false, autoConvertHtml: true },
  { smartIndentList: true, autoConvertHtml: false },
  { smartIndentList: false, autoConvertHtml: false },
] as const;

/** One clipboard, by its index on each axis. */
export interface Spec {
  readonly p: number;
  readonly m: number;
  readonly h: number;
  readonly u: number;
  readonly f: number;
}

/** The clipboards with this HTML value and file count. */
export function slice(h: number, f: number): Spec[] {
  const out: Spec[] = [];
  for (let p = 0; p < AXES.plain.length; p++)
    for (let m = 0; m < AXES.markdown.length; m++) for (let u = 0; u < AXES.uri.length; u++) out.push({ p, m, h, u, f });
  return out;
}

/** What one destination shows after a paste: the note with outline mode off and on, the text the
 * plugin's own dispatch inserted (null where it took no part), that dispatch's user event, and the
 * caret and the note's length with outline mode on. */
export interface Side {
  off: string;
  on: string;
  taken: string | null;
  event: string | null;
  head: number;
  length: number;
}

export interface Row extends Spec {
  k: number;
  oracle: string | null;
  item: Side;
  para: Side;
  selItem: Side;
}

/** Opens the seven notes the sweep pastes into, each in a tab of its own, and appends to every
 * editor a `clipboardInputFilter` that appends `⟦F⟧`, so a row shows which branch a paste took. */
export async function setUp(): Promise<void> {
  await browser.executeObsidian(async ({ app }) => {
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const plugin = (app as any).plugins.plugins['true-outliner'];
    const open = async (path: string, outline: boolean) => {
      const existing = app.vault.getAbstractFileByPath(path);
      if (existing) await app.vault.delete(existing);
      if (!app.vault.getAbstractFileByPath('Scratch')) await app.vault.createFolder('Scratch');
      const file = await app.vault.create(path, '');
      const leaf = app.workspace.getLeaf('tab');
      await leaf.openFile(file);
      app.workspace.setActiveLeaf(leaf, { focus: true });
      await wait(200);
      if (plugin.activeTabOutlineMode() !== outline) {
        (app as any).commands.executeCommandById('true-outliner:toggle-outline-mode');
        await wait(200);
      }
      if (plugin.activeTabOutlineMode() !== outline) throw new Error(`outline mode not ${outline} in ${path}`);
      return (leaf.view as any).editor.cm;
    };
    const ed: Record<string, any> = {
      oracle: await open('Scratch/pd-oracle.md', false),
      itemOff: await open('Scratch/pd-item-off.md', false),
      itemOn: await open('Scratch/pd-item-on.md', true),
      paraOff: await open('Scratch/pd-para-off.md', false),
      paraOn: await open('Scratch/pd-para-on.md', true),
      selItemOff: await open('Scratch/pd-sel-item-off.md', false),
      selItemOn: await open('Scratch/pd-sel-item-on.md', true),
    };
    const compartments: unknown[] = [];
    for (const cm of Object.values(ed)) {
      const existing = [...cm.state.config.compartments.keys()][0];
      const compartment = new existing.constructor();
      const StateEffect = existing.reconfigure([]).constructor;
      cm.dispatch({ effects: StateEffect.appendConfig.of(compartment.of(cm.constructor.clipboardInputFilter.of((t: string) => t + '⟦F⟧'))) });
      compartments.push([cm, compartment]);
    }
    const logs: Record<string, { args: any[]; stack: string }[]> = {};
    for (const name of ['itemOn', 'paraOn', 'selItemOn']) {
      const log: { args: any[]; stack: string }[] = [];
      const cm = ed[name];
      const dispatch = cm.dispatch.bind(cm);
      cm.dispatch = (...args: any[]) => {
        log.push({ args, stack: new Error().stack ?? '' });
        return dispatch(...args);
      };
      logs[name] = log;
    }
    (window as any).__pd = { ed, logs, compartments };
  });
}

/** Takes the filters off and closes the tabs `setUp` opened. */
export async function tearDown(): Promise<void> {
  await browser.executeObsidian(({ app }) => {
    const pd = (window as any).__pd;
    if (!pd) return;
    for (const [cm, compartment] of pd.compartments) cm.dispatch({ effects: compartment.reconfigure([]) });
    for (const leaf of app.workspace.getLeavesOfType('markdown'))
      if (((leaf.view as any).file?.path ?? '').startsWith('Scratch/pd-')) leaf.detach();
    delete (window as any).__pd;
  });
}

/** Pastes every clipboard of `specs` under setting `k`, the oracle too when `k` is 0, and returns
 * the rows. */
export async function run(k: number, specs: Spec[]): Promise<Row[]> {
  return browser.executeObsidian(
    async ({ app }, axes: any, settings: Record<string, boolean>[], kk: number, list: Spec[]) => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      const { ed, logs } = (window as any).__pd;
      for (const [key, value] of Object.entries(settings[kk]!)) (app.vault as any).setConfig(key, value);
      await wait(100);
      const ITEM = '- A\n- \n';
      const SELECTIONS: Record<string, [string, number, number]> = { para: ['x see y\n', 2, 5], selItem: ['- beta\n', 2, 6] };
      const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
      const png = () => new File([Uint8Array.from(atob(PNG), (c) => c.charCodeAt(0))], 'x.png', { type: 'image/png' });
      const LIST_LINE = /^([>\s]*)([*+-] |\d+[.)] )/;
      const LONE = '<img src="https://example.com/x.png">';

      // Where Obsidian's paste would insert the files, outline mode takes a plain text that opens with
      // a list item; the oracle pastes that text alone.
      const listBesideFiles = (s: any) => {
        const plain = axes.plain[s.p];
        const html = axes.html[s.h];
        const uri = axes.uri[s.u] === 'same' ? plain : axes.uri[s.u];
        if (!axes.files[s.f] || plain === null) return false;
        if (!LIST_LINE.test(plain.split(/\r\n?|\n/, 1)[0])) return false;
        if (html !== null && html.includes('<!-- obsidian -->')) return true;
        if (axes.markdown[s.m] !== null) return false;
        if (html === LONE) return true;
        return html === null && (!uri || uri.toLowerCase() === plain.toLowerCase());
      };
      const transfer = (s: any, oracle = false) => {
        const d = new DataTransfer();
        const plain = axes.plain[s.p];
        if (oracle && listBesideFiles(s)) {
          d.setData('text/plain', plain);
          return d;
        }
        if (plain !== null) d.setData('text/plain', plain);
        if (axes.markdown[s.m] !== null) d.setData('text/markdown', axes.markdown[s.m]);
        if (axes.html[s.h] !== null) d.setData('text/html', axes.html[s.h]);
        const uri = axes.uri[s.u] === 'same' ? plain : axes.uri[s.u];
        if (uri) d.setData('text/uri-list', uri);
        if (axes.files[s.f]) d.items.add(png());
        return d;
      };
      const inserted = (spec: any) => {
        const out: string[] = [];
        const changes = spec && spec.changes;
        if (changes && typeof changes.iterChanges === 'function') changes.iterChanges((_a: number, _b: number, _c: number, _d: number, text: any) => out.push(text.toString()));
        else if (Array.isArray(changes)) for (const c of changes) out.push(String(c.insert ?? ''));
        else if (changes && 'insert' in changes) out.push(String(changes.insert));
        return out.join('');
      };
      const eventOf = (args: any[]) => {
        for (const a of args) if (a && typeof a.userEvent === 'string') return a.userEvent;
        for (const a of args) if (a && a.annotations) return String(a.annotations.find?.((x: any) => typeof x.value === 'string')?.value ?? '');
        return null;
      };
      const normalize = (text: string) => text.replace(/Pasted image \d+( \d+)?\.png/g, 'Pasted image N.png');
      const paste = (v: any, d: DataTransfer) => v.contentDOM.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true }));
      const reset = (v: any, text: string, from: number, to: number) =>
        v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: text }, selection: { anchor: from, head: to } });
      const settle = async (views: any[], starts: string[]) => {
        const t0 = performance.now();
        while (performance.now() - t0 < 1500) {
          if (views.every((v, i) => v.state.doc.toString() !== starts[i])) break;
          await wait(10);
        }
        await wait(40);
      };
      const mine = (log: { args: any[]; stack: string }[]) => log.find((e) => e.stack.includes('plugin:true-outliner') && e.args[0] && e.args[0].changes);
      const side = (off: any, on: any, log: { args: any[]; stack: string }[]) => {
        const m = mine(log);
        return {
          off: normalize(off.state.doc.toString()),
          on: normalize(on.state.doc.toString()),
          taken: m ? normalize(inserted(m.args[0])) : null,
          event: m ? eventOf(m.args) : null,
          head: on.state.selection.main.head,
          length: on.state.doc.length,
        };
      };

      const rows: any[] = [];
      for (const s of list) {
        const views = [ed.itemOff, ed.itemOn, ed.paraOff, ed.paraOn, ed.selItemOff, ed.selItemOn];
        reset(ed.itemOff, ITEM, 6, 6);
        reset(ed.itemOn, ITEM, 6, 6);
        for (const [name, [text, from, to]] of Object.entries(SELECTIONS)) {
          reset(ed[name + 'Off'], text, from, to);
          reset(ed[name + 'On'], text, from, to);
        }
        if (kk === 0) {
          reset(ed.oracle, '', 0, 0);
          views.push(ed.oracle);
        }
        for (const l of Object.values(logs) as any[]) l.length = 0;
        const starts = views.map((v: any) => v.state.doc.toString());
        if (kk === 0) paste(ed.oracle, transfer(s, true));
        for (const v of views.slice(0, 6)) paste(v, transfer(s));
        await settle(views, starts);
        rows.push({
          ...s,
          k: kk,
          oracle: kk === 0 ? normalize(ed.oracle.state.doc.toString()) : null,
          item: side(ed.itemOff, ed.itemOn, logs.itemOn),
          para: side(ed.paraOff, ed.paraOn, logs.paraOn),
          selItem: side(ed.selItemOff, ed.selItemOn, logs.selItemOn),
        });
      }
      for (const [key, value] of Object.entries(settings[0]!)) (app.vault as any).setConfig(key, value);
      return rows;
    },
    AXES as unknown as Record<string, unknown[]>,
    SETTINGS as unknown as Record<string, boolean>[],
    k,
    specs,
  ) as unknown as Promise<Row[]>;
}

// ---- the rules each paste is held to ----------------------------------------

type Want = 'structural' | 'marker' | 'html' | 'text' | 'link' | 'obsidian';

const LIST_PREFIX = /^([>\s]*)(([*+-] |(\d+)([.)] ))(?:\[(.)\] )?)?/;
const FILTER = '⟦F⟧';
const firstLine = (text: string) => text.split(/\r\n?|\n/, 1)[0]!;

function isUrl(text: string): boolean {
  if (!text || text.includes(' ')) return false;
  try {
    return Boolean(new URL(text));
  } catch {
    return false;
  }
}

function clipboardOf(s: Spec) {
  const plain = AXES.plain[s.p] as string | null;
  const uriAxis = AXES.uri[s.u] as string | null;
  return {
    plain,
    markdown: AXES.markdown[s.m] as string | null,
    html: AXES.html[s.h] as string | null,
    uri: uriAxis === 'same' ? plain : uriAxis,
    files: Boolean(AXES.files[s.f]),
  };
}

/** Where the text outline mode takes comes from, by the delta's first requirement. */
function source(s: Spec): 'plain' | 'markdown' | 'html' | 'none' {
  const c = clipboardOf(s);
  if (c.html !== null && c.html.includes('<!-- obsidian -->') && c.plain !== null) return 'plain';
  if (c.markdown !== null) return 'markdown';
  if (c.html !== null && !(c.html === LONE_IMAGE && c.files)) return 'html';
  if (c.html === null && c.uri && (c.plain === null || c.uri.toLowerCase() !== c.plain.toLowerCase())) return 'none';
  return c.plain === null ? 'none' : 'plain';
}

const raw = (s: Spec, oracle: string) => (source(s) === 'plain' && oracle.endsWith(FILTER) ? oracle.slice(0, -FILTER.length) : oracle);

/** What outline mode is to make of the paste at a destination, from the oracle and the clipboard. */
function expectation(s: Spec, oracle: string, selection: boolean, marker: boolean): Want {
  const from = source(s);
  if (from === 'none') return 'obsidian';
  if (selection && isUrl(raw(s, oracle))) return 'link';
  if (oracle.includes('![[Pasted image')) return 'obsidian';
  if (oracle !== '' && isStructuralBlockSequence(parse(oracle).children)) return 'structural';
  const besideFiles = from === 'plain' && clipboardOf(s).files;
  if (LIST_PREFIX.exec(firstLine(oracle))?.[2] && marker) return 'marker';
  if (from === 'html') return 'html';
  return besideFiles ? 'text' : 'obsidian';
}

/** A list item written after a destination's marker: its marker, the pasted box, the rest. */
function withMarkerRule(before: string, oracle: string): string {
  const pasted = LIST_PREFIX.exec(oracle.split('\n', 1)[0]!)!;
  return before + '- ' + (pasted[6] ? `[${pasted[6]}] ` : '') + oracle.slice(pasted[0].length);
}

const DESTINATIONS = [
  { name: 'item', side: (r: Row) => r.item, selection: false, insert: (o: string) => `- A\n- ${o}\n`, marker: (o: string) => withMarkerRule('- A\n', o) + '\n', link: null },
  { name: 'para', side: (r: Row) => r.para, selection: true, insert: (o: string) => `x ${o} y\n`, marker: null, link: (u: string) => `x [see](${u}) y\n` },
  { name: 'selItem', side: (r: Row) => r.selItem, selection: true, insert: (o: string) => `- ${o}\n`, marker: (o: string) => withMarkerRule('', o) + '\n', link: (u: string) => `- [beta](${u})\n` },
] as const;

/** Every paste that breaks its rule, one line each; `oracles` holds the default setting's oracle for
 * each clipboard, and `defaults` its outline-mode results, against which a taken paste under another
 * setting must agree. */
export function breaches(rows: Row[], oracles: Map<string, string>, defaults: Map<string, Row>): string[] {
  const out: string[] = [];
  const key = (s: Spec) => `${s.p}.${s.m}.${s.h}.${s.u}.${s.f}`;
  const show = (r: Row, extra: Record<string, unknown>) =>
    JSON.stringify({ plain: AXES.plain[r.p], md: AXES.markdown[r.m], html: AXES.html[r.h]?.slice(0, 50) ?? null, uri: AXES.uri[r.u], files: AXES.files[r.f], k: r.k, ...extra });
  for (const r of rows) {
    const oracle = oracles.get(key(r));
    if (oracle === undefined) throw new Error(`no oracle for ${key(r)}`);
    for (const d of DESTINATIONS) {
      const side = d.side(r);
      const want = expectation(r, oracle, d.selection, d.marker !== null);
      const fail = (why: string) => out.push(`${d.name}: ${want}, ${why} ${show(r, { oracle, off: side.off, on: side.on, taken: side.taken, event: side.event })}`);
      if (side.taken !== null && side.event !== 'input.paste') fail(`dispatched as ${side.event}`);
      if (want === 'link') {
        if (side.on !== d.link!(raw(r, oracle))) fail('not linked');
      } else if (want === 'structural') {
        if (side.taken !== oracle) fail(side.taken === null ? 'left' : 'taken, the text differs');
      } else if (want === 'marker') {
        // Over a selection the enforcement may then separate a pasted quote from the item, as it
        // separates the same blocks typed there.
        const unblank = (t: string) => t.replace(/\n{2,}/g, '\n');
        if (side.on !== d.marker!(oracle) && !(d.selection && unblank(side.on) === unblank(d.marker!(oracle)))) fail('not as the marker rule writes it');
        else if (side.head !== side.length - 1) fail(`caret at ${side.head}, not after the text`);
      } else if (want === 'html' || want === 'text') {
        if (side.on !== d.insert(oracle)) fail('not inserted as it is');
      } else if (side.taken !== null) fail("taken where the paste is Obsidian's");
      if (want !== 'obsidian' && r.k !== 0) {
        const base = defaults.get(key(r));
        if (base && d.side(base).on !== side.on) fail(`depends on the settings: ${JSON.stringify(d.side(base).on)}`);
      }
    }
  }
  return out;
}

export { key as specKey };
function key(s: Spec): string {
  return `${s.p}.${s.m}.${s.h}.${s.u}.${s.f}`;
}
