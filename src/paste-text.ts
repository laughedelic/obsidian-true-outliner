import { parse } from './parse';
import { isStructuralBlockSequence } from './classify';

/**
 * The text Obsidian's paste takes from a clipboard, read in the order of its
 * `handleDataTransfer`, with the DOM work passed in so it runs without a DOM.
 */

/** The comment Obsidian's copy puts at the head of the HTML it writes. */
const OBSIDIAN_HTML = '<!-- obsidian -->';

/** What the paste reads from a clipboard: a `DataTransfer` has both. */
export interface ClipboardEntries {
  getData(type: string): string;
  readonly files: { readonly length: number };
}

/** Sanitized HTML, serialized, and whether it is a lone image. */
export interface HtmlInspection {
  readonly html: string;
  readonly loneImage: boolean;
}

/** The text a paste in outline mode takes, and where it came from: Obsidian's paste sends
 * the plain text through CodeMirror's own paste, and inserts Markdown and converted HTML
 * with `replaceSelection`. */
export interface PastedText {
  readonly text: string;
  readonly source: 'plain' | 'markdown' | 'html';
  /** A plain text taken where Obsidian's paste would insert the clipboard's files. */
  readonly besideFiles: boolean;
}

/** The text Obsidian's paste would insert from this clipboard, in the order of its
 * `handleDataTransfer`, with HTML converted whatever its setting says, or `undefined` where
 * its paste makes a URL or a link of the clipboard, or inserts its files. Where Obsidian's
 * paste would insert the files, a plain text that opens with a list item is returned instead:
 * the outline takes a list as text. The DOM work is passed in, so this runs without one. */
export function pastedText(
  data: ClipboardEntries,
  inspect: (html: string) => HtmlInspection,
  toMarkdown: (html: string) => string,
): PastedText | undefined {
  if (data.getData('obsidian/properties')) return undefined;
  const html = data.getData('text/html');
  const plain = data.getData('text/plain');
  const markdown = data.getData('text/markdown');
  if (html && html.includes(OBSIDIAN_HTML) && plain) {
    // Obsidian's own copy: its plain text.
  } else if (markdown) {
    return { text: markdown, source: 'markdown', besideFiles: false };
  } else if (html) {
    const seen = inspect(html);
    const converted = data.files.length > 0 && seen.loneImage ? '' : toMarkdown(seen.html);
    if (converted) return { text: converted, source: 'html', besideFiles: false };
  } else if (data.getData('text/uri-list')) {
    const uri = data.getData('text/uri-list');
    if (!plain) return undefined;
    if (!sameUri(uri, plain)) return undefined;
  }
  if (!plain || (data.files.length > 0 && !opensWithListItem(plain))) return undefined;
  return { text: plain, source: 'plain', besideFiles: data.files.length > 0 };
}

/** Whether a `text/uri-list` names the plain text's own URL, compared as Obsidian compares them. A
 * URI that does not decode is a different one, so the paste stays Obsidian's. */
function sameUri(uri: string, plain: string): boolean {
  if (uri.toLowerCase() === plain.toLowerCase()) return true;
  try {
    return decodeURIComponent(uri.toLowerCase()) === plain.toLowerCase();
  } catch {
    return false;
  }
}

/** A list line's prefix, as Obsidian's paste reads it: indentation and `>` quotes,
 * a bullet or number marker, then an optional task box. */
const LIST_PREFIX = /^([>\s]*)(([*+-] |(\d+)([.)] ))(?:\[(.)\] )?)?/;

/** Whether a text's first line is a list item, the text Obsidian's collapse rewrites. */
function opensWithListItem(text: string): boolean {
  return Boolean(LIST_PREFIX.exec(text.split(/\r\n?|\n/, 1)[0]!)?.[2]);
}

/** Where a list item pasted at an item's content start is written without its own
 * marker: from the start of the item's marker, the item's marker, the pasted task box
 * (or the item's), then the pasted text after its first line's prefix. `before` is the
 * line's text up to the insertion point. */
export function withoutRepeatedMarker(before: string, text: string): { readonly from: number; readonly insert: string } | undefined {
  const dest = LIST_PREFIX.exec(before);
  if (!dest?.[2] || dest[0] !== before) return undefined;
  const pasted = LIST_PREFIX.exec(text.split('\n', 1)[0]!);
  if (!pasted?.[2]) return undefined;
  const box = pasted[6] ?? dest[6];
  return { from: dest[1]!.length, insert: dest[3]! + (box ? `[${box}] ` : '') + text.slice(pasted[0].length) };
}

/** The text each range of a paste receives. CodeMirror's own paste, which takes the plain
 * text, gives a line each when the lines match the ranges one for one; Obsidian's
 * `replaceSelection`, which takes Markdown and converted HTML, gives the whole text to each. */
export function textPerRange(text: string, ranges: number, plain: boolean): readonly string[] {
  const lines = text.split(/\r\n?|\n/);
  return plain && ranges > 1 && lines.length === ranges ? lines : Array.from({ length: ranges }, () => text);
}

/** Whether Obsidian's paste reads a text as a URL: no space, and the URL parser takes it. */
function isUrl(text: string): boolean {
  if (!text || text.includes(' ')) return false;
  try {
    return Boolean(new URL(text));
  } catch {
    return false;
  }
}

/** A selection range, as Obsidian's paste reads it before making links of a URL. */
export interface RangeShape {
  readonly empty: boolean;
  readonly oneLine: boolean;
}

/** The URL each range receives where Obsidian's paste makes links of the text over the
 * selection, or `undefined` where it does not: a range is not empty, none spans lines, and the
 * text is a URL, or a URL a line with one line for each range. An empty range takes the URL
 * itself, any other a link over its text, as Obsidian's `tryPasteUrl` writes them. */
export function linkPerRange(ranges: readonly RangeShape[], text: string): readonly string[] | undefined {
  if (!ranges.some((r) => !r.empty) || !ranges.every((r) => r.empty || r.oneLine)) return undefined;
  if (!text.includes('\n')) return isUrl(text) ? ranges.map(() => text) : undefined;
  const lines = text.split('\n');
  return lines.length === ranges.length && lines.every(isUrl) ? lines : undefined;
}

/** What the paste handler reads of the editor before taking a paste. */
export interface PasteSite {
  readonly outlineMode: boolean;
  readonly nested: boolean;
  readonly readOnly: boolean;
  readonly ranges: number;
}

/** Whether the handler takes a paste of `text` as a structural one: in an outline-mode editor
 * that is neither nested nor read-only, over one range, with text the classifier reads as a
 * structural block sequence. */
export function takesAsStructural(site: PasteSite, text: string): boolean {
  return site.outlineMode && !site.nested && !site.readOnly && site.ranges === 1 && text !== '' && isStructuralBlockSequence(parse(text).children);
}
