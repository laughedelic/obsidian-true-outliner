import { describe, expect, it } from 'vitest';
import {
  linkPerRange,
  pastedText,
  takesAsStructural,
  textPerRange,
  withoutRepeatedMarker,
  type ClipboardEntries,
  type HtmlInspection,
  type PasteSite,
} from '../src/paste-text';

// The clipboard-text choice, the take-or-leave decision, the marker rule, the distribution across
// ranges and the link test, against Obsidian's `handleDataTransfer` as
// docs/research/obsidian-smart-list-paste reads it ("A version-independent entry point").

const LONE_IMAGE = '<img src="x.png">';

function clipboard(entries: Record<string, string>, files = 0): ClipboardEntries {
  return { getData: (type) => entries[type] ?? '', files: { length: files } };
}

const inspect = (html: string): HtmlInspection => ({ html: `sanitized(${html})`, loneImage: html === LONE_IMAGE });
const toMarkdown = (html: string) => `md(${html})`;
const choose = (entries: Record<string, string>, files = 0) => pastedText(clipboard(entries, files), inspect, toMarkdown);

describe('pastedText', () => {
  it("takes Obsidian's own copy as its plain text, also before text/markdown", () => {
    expect(choose({ 'text/html': '<!-- obsidian --><ul><li>a</li></ul>', 'text/plain': '- a' })).toEqual({ text: '- a', source: 'plain', besideFiles: false });
    expect(choose({ 'text/html': '<!-- obsidian --><p>a</p>', 'text/markdown': '- m', 'text/plain': '- a' })).toEqual({ text: '- a', source: 'plain', besideFiles: false });
  });

  it('prefers text/markdown over HTML and the plain text', () => {
    expect(choose({ 'text/markdown': '- m', 'text/html': '<p>h</p>', 'text/plain': 'p' })).toEqual({ text: '- m', source: 'markdown', besideFiles: false });
  });

  it('converts other HTML after the inspection, also beside a file', () => {
    expect(choose({ 'text/html': '<p>h</p>', 'text/plain': 'p' })).toEqual({ text: 'md(sanitized(<p>h</p>))', source: 'html', besideFiles: false });
    expect(choose({ 'text/html': '<p>h</p>', 'text/plain': 'p' }, 1)).toEqual({ text: 'md(sanitized(<p>h</p>))', source: 'html', besideFiles: false });
  });

  it('falls to the plain text for a lone image beside a file, and converts it without one', () => {
    expect(choose({ 'text/html': LONE_IMAGE, 'text/plain': '- a' }, 1)).toEqual({ text: '- a', source: 'plain', besideFiles: true });
    expect(choose({ 'text/html': LONE_IMAGE, 'text/plain': '- a' })).toEqual({ text: `md(sanitized(${LONE_IMAGE}))`, source: 'html', besideFiles: false });
  });

  it('takes a plain text beside a file only when its first line is a list item', () => {
    expect(choose({ 'text/plain': '- a\n  - b' }, 1)).toEqual({ text: '- a\n  - b', source: 'plain', besideFiles: true });
    expect(choose({ 'text/plain': '- a' }, 1)).toEqual({ text: '- a', source: 'plain', besideFiles: true });
    expect(choose({ 'text/plain': 'a\n\nb' }, 1)).toBeUndefined();
    expect(choose({ 'text/plain': '# H\n\np' }, 1)).toBeUndefined();
  });

  it('gives nothing where Obsidian links the clipboard or inserts its files', () => {
    expect(choose({ 'text/plain': 'a', 'text/uri-list': 'https://example.com/other' })).toBeUndefined();
    expect(choose({ 'text/uri-list': 'https://example.com/other' })).toBeUndefined();
    expect(choose({}, 1)).toBeUndefined();
    expect(choose({ 'obsidian/properties': '{}', 'text/plain': '- a' })).toBeUndefined();
  });

  it('gives nothing for a text/uri-list that does not decode', () => {
    expect(choose({ 'text/plain': '- a\n  - b', 'text/uri-list': 'https://example.com/%zz' })).toBeUndefined();
  });

  it('keeps a plain text whose text/uri-list is the same URL', () => {
    expect(choose({ 'text/plain': 'https://example.com', 'text/uri-list': 'https://example.com' })).toEqual({ text: 'https://example.com', source: 'plain', besideFiles: false });
  });

  it('takes plain text alone as itself', () => {
    expect(choose({ 'text/plain': 'a\nb' })).toEqual({ text: 'a\nb', source: 'plain', besideFiles: false });
  });
});

describe('takesAsStructural', () => {
  const site: PasteSite = { outlineMode: true, nested: false, readOnly: false, ranges: 1 };

  it.each([
    ["case 1's payload", '  - c2\n- S\n  - t1\n  - t2'],
    ['the sibling payload', '  - a\n  - b'],
    ['a deep payload', '    - x\n      - y'],
    ['a payload with a child', '- p\n  - q'],
    ['a first-line task', '- [ ] a\n  - b'],
    ['a numbered payload', '1. a\n2. b'],
    ["the HTML list's Markdown", '- a\n    - b'],
  ])('takes %s', (_name, text) => {
    expect(takesAsStructural(site, text)).toBe(true);
  });

  it.each([
    ['a lone childless item', site, '- a'],
    ['plain lines with no block structure', site, 'a\nb'],
    ['two ranges', { ...site, ranges: 2 }, '- a\n  - b'],
    ['a nested editor', { ...site, nested: true }, '- a\n  - b'],
    ['a read-only editor', { ...site, readOnly: true }, '- a\n  - b'],
    ['outline mode off', { ...site, outlineMode: false }, '- a\n  - b'],
    ['an empty text', site, ''],
  ])('leaves %s', (_name, at, text) => {
    expect(takesAsStructural(at, text)).toBe(false);
  });
});

describe('withoutRepeatedMarker', () => {
  it.each([
    ['an empty item', '- ', '- a', { from: 0, insert: '- a' }],
    ['an empty task item', '- [ ] ', '- a', { from: 0, insert: '- [ ] a' }],
    ['a pasted task', '- ', '- [x] a', { from: 0, insert: '- [x] a' }],
    ['a pasted task on an empty task item', '- [ ] ', '- [x] a', { from: 0, insert: '- [x] a' }],
    ['a numbered item', '2. ', '- a', { from: 0, insert: '2. a' }],
    ["an indented item's start", '  - ', '- a', { from: 2, insert: '- a' }],
    ['a lone item ending in a CRLF', '- ', '- a\r\n', { from: 0, insert: '- a\r\n' }],
    ['a quoted list, its first line only', '- ', '> - a\n> - b', { from: 0, insert: '- a\n> - b' }],
  ])('writes %s once', (_name, before, text, expected) => {
    expect(withoutRepeatedMarker(before, text)).toEqual(expected);
  });

  it.each([
    ["the middle of an item's text", '- be', '- a'],
    ['a paragraph', 'x ', '- a'],
    ['a text with no list prefix', '- ', 'a'],
    ["a quote's prefix with no marker", '> ', '- a'],
  ])('leaves %s', (_name, before, text) => {
    expect(withoutRepeatedMarker(before, text)).toBeUndefined();
  });
});

describe('textPerRange', () => {
  it('gives a plain text a line each when the lines match the ranges', () => {
    expect(textPerRange('- a\n- b', 2, true)).toEqual(['- a', '- b']);
    expect(textPerRange('- a\r\n- b', 2, true)).toEqual(['- a', '- b']);
  });

  it('gives the whole text to each range otherwise', () => {
    expect(textPerRange('- a\n- b', 3, true)).toEqual(['- a\n- b', '- a\n- b', '- a\n- b']);
    expect(textPerRange('- a', 1, true)).toEqual(['- a']);
  });

  it('gives Markdown and converted HTML whole to each range', () => {
    expect(textPerRange('- a\n- b', 2, false)).toEqual(['- a\n- b', '- a\n- b']);
  });
});

describe('linkPerRange', () => {
  const word = { empty: false, oneLine: true };
  const caret = { empty: true, oneLine: true };

  it.each([
    ['a URL over a selected word', [word], 'https://example.com', ['https://example.com']],
    ['mailto: over a selected word', [word], 'mailto:a@example.com', ['mailto:a@example.com']],
    ['two URL lines over two selections', [word, word], 'https://a.example\nhttps://b.example', ['https://a.example', 'https://b.example']],
    ['a URL over a selection beside a caret', [word, caret], 'https://example.com', ['https://example.com', 'https://example.com']],
  ])('links %s', (_name, ranges, text, expected) => {
    expect(linkPerRange(ranges, text)).toEqual(expected);
  });

  it.each([
    ['a URL at a caret alone', [caret], 'https://example.com'],
    ['a selection across lines', [{ empty: false, oneLine: false }], 'https://example.com'],
    ['a text with a space', [word], 'see https://example.com'],
    ['a URL the parser accepts with a space in it', [word], 'https://example.com/a b'],
    ['two URL lines over one selection', [word], 'https://a.example\nhttps://b.example'],
  ])('leaves %s', (_name, ranges, text) => {
    expect(linkPerRange(ranges, text)).toBeUndefined();
  });
});
