import { EditorSelection } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { htmlToMarkdown, sanitizeHTMLToDom } from 'obsidian';
import { isOutlineMode } from './outline-state';
import { isNestedEditor } from './nested-editor';
import { linkPerRange, pastedText, takesAsStructural, textPerRange, withoutRepeatedMarker, type HtmlInspection } from '../paste-text';

function inspectHtml(html: string): HtmlInspection {
  const holder = createDiv();
  // eslint-disable-next-line no-restricted-syntax -- detached DOM: serialised here, as Obsidian's paste does, never mounted
  holder.appendChild(sanitizeHTMLToDom(html));
  const serialized = holder.innerHTML.trim();
  return { html: serialized, loneImage: /^<img [^>]+>$/.test(serialized) };
}

/** Takes a structural paste in an outline-mode editor before Obsidian's own paste
 * hook can rewrite it, and inserts it over the selection as Obsidian's paste would;
 * writes a list item pasted at an item's content start without repeating the item's
 * marker; and inserts HTML, and the links Obsidian makes of it, converted whatever
 * Obsidian's setting says. The same on every build. */
export const structuralPaste = EditorView.domEventHandlers({
  paste(event, view) {
    const site = { outlineMode: isOutlineMode(view.state), nested: isNestedEditor(view), readOnly: view.state.readOnly, ranges: view.state.selection.ranges.length };
    if (!site.outlineMode || site.nested || site.readOnly || !event.clipboardData) return false;
    const choice = pastedText(event.clipboardData, inspectHtml, htmlToMarkdown);
    if (choice === undefined) return false;
    const state = view.state;
    const ranges = state.selection.ranges;
    const shapes = ranges.map((r) => ({ empty: r.empty, oneLine: state.doc.lineAt(r.from).number === state.doc.lineAt(r.to).number }));
    const links = linkPerRange(shapes, choice.text);
    if (links !== undefined) {
      // Obsidian's paste writes these links from the converted HTML only while its conversion is on.
      if (choice.source !== 'html') return false;
      const changes = ranges.map((r, i) => ({
        from: r.from,
        to: r.to,
        insert: r.empty ? links[i]! : `[${state.sliceDoc(r.from, r.to)}](${links[i]!})`,
      }));
      view.dispatch({ changes, userEvent: 'input.paste' });
      return true;
    }
    const plain = choice.source === 'plain';
    const text = plain
      ? state.facet(EditorView.clipboardInputFilter).reduce((t, filter) => filter(t, state), choice.text)
      : choice.text;
    if (takesAsStructural(site, text)) {
      view.dispatch(state.replaceSelection(text), { userEvent: 'input.paste', scrollIntoView: plain });
      return true;
    }
    const pieces = textPerRange(text, ranges.length, plain);
    let rewritten = false;
    let i = 0;
    const spec = state.changeByRange((range) => {
      const piece = pieces[i++]!;
      const line = state.doc.lineAt(range.from);
      const marker = withoutRepeatedMarker(state.sliceDoc(line.from, range.from), piece);
      if (marker) {
        rewritten = true;
        const from = line.from + marker.from;
        return { changes: { from, to: range.to, insert: marker.insert }, range: EditorSelection.cursor(from + state.toText(marker.insert).length) };
      }
      return { changes: { from: range.from, to: range.to, insert: piece }, range: EditorSelection.cursor(range.from + state.toText(piece).length) };
    });
    if (!rewritten && choice.source !== 'html' && !choice.besideFiles) return false;
    view.dispatch(spec, { userEvent: 'input.paste', scrollIntoView: plain });
    return true;
  },
});
