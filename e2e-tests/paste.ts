/**
 * Paste helpers for the node-edit-enforcement specs: a synthetic `paste` event with any clipboard
 * entries and files, selections by offset, the two paste settings, and extensions a test appends to
 * its own editor and takes off again.
 *
 * A synthetic event reaches the same DOM `paste` handlers a real ⌘V does (Obsidian's, then the
 * plugin's, then CodeMirror's built-in one), without the machine's clipboard, and can carry what the
 * asynchronous clipboard sanitizes or refuses: raw HTML, a `text/uri-list`, several entries beside a
 * file (docs/research/obsidian-smart-list-paste).
 */
import { browser } from '@wdio/globals';

/** The entries of a clipboard, by MIME type, and whether it also carries a PNG file. */
export interface Clipboard {
  readonly entries: Readonly<Record<string, string>>;
  readonly png?: boolean;
}

/** Fires a `paste` event carrying `clipboard` at the active editor, then waits for the editor to
 * settle. */
export async function synthPaste(clipboard: Clipboard): Promise<void> {
  await browser.executeObsidian(({ app }, c) => {
    const cm = (app.workspace.activeEditor!.editor as unknown as { cm: { contentDOM: HTMLElement } }).cm;
    const data = new DataTransfer();
    for (const [type, value] of Object.entries(c.entries)) data.setData(type, value);
    if (c.png) {
      // A 1×1 transparent PNG.
      const bytes = Uint8Array.from(
        atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII='),
        (ch) => ch.charCodeAt(0),
      );
      data.items.add(new File([bytes], 'x.png', { type: 'image/png' }));
    }
    cm.contentDOM.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, clipboard);
  await browser.pause(300);
}

/** Sets the active editor's selection to these `[anchor, head]` offset pairs. */
export async function selectOffsets(ranges: readonly (readonly [number, number])[]): Promise<void> {
  await browser.executeObsidian(({ app }, rs) => {
    const cm = (app.workspace.activeEditor!.editor as unknown as { cm: any }).cm;
    const Selection = cm.state.selection.constructor;
    cm.dispatch({ selection: Selection.create(rs.map(([a, h]: [number, number]) => Selection.range(a, h))) });
    cm.focus();
  }, ranges as [number, number][]);
}

/** Every selection range of the active editor, as offsets. */
export function selectionOffsets(): Promise<{ anchor: number; head: number }[]> {
  return browser.executeObsidian(({ app }) => {
    const cm = (app.workspace.activeEditor!.editor as unknown as { cm: any }).cm;
    return cm.state.selection.ranges.map((r: { anchor: number; head: number }) => ({ anchor: r.anchor, head: r.head }));
  });
}

/** Obsidian's "Smart lists" (`smartIndentList`) and "Convert pasted HTML to Markdown"
 * (`autoConvertHtml`), set for one test through the vault's private config and restored by
 * `restorePasteSettings`. */
export type PasteSetting = 'smartIndentList' | 'autoConvertHtml';

export async function setPasteSetting(key: PasteSetting, value: boolean): Promise<void> {
  await browser.executeObsidian(({ app }, k, v) => {
    (app.vault as unknown as { setConfig(key: string, value: unknown): void }).setConfig(k, v);
  }, key, value);
}

export async function restorePasteSettings(): Promise<void> {
  await setPasteSetting('smartIndentList', true);
  await setPasteSetting('autoConvertHtml', true);
}

/** What a test appends to its own editor: the read-only state, or a `clipboardInputFilter` that
 * appends `⟦F⟧` to the text it filters. */
export type TestExtension = 'readOnly' | 'filter';

/** Appends `kind` to the active editor in a compartment of its own, so `takeOffTestExtensions` can
 * reconfigure it to nothing. `registerEditorExtension` has no public way back, and an extension left
 * on would change every later paste in the same app. The classes come from the live editor, which
 * holds the plugin's and Obsidian's compartments. */
export async function appendTestExtension(kind: TestExtension): Promise<void> {
  await browser.executeObsidian(({ app }, k) => {
    const cm = (app.workspace.activeEditor!.editor as unknown as { cm: any }).cm;
    const existing = [...cm.state.config.compartments.keys()][0];
    const Compartment = existing.constructor;
    const StateEffect = existing.reconfigure([]).constructor;
    const compartment = new Compartment();
    const extension =
      k === 'readOnly'
        ? cm.state.constructor.readOnly.of(true)
        : cm.constructor.clipboardInputFilter.of((text: string) => text + '⟦F⟧');
    cm.dispatch({ effects: StateEffect.appendConfig.of(compartment.of(extension)) });
    const w = window as unknown as { __pasteTestCompartments?: { cm: unknown; compartment: unknown }[] };
    (w.__pasteTestCompartments ??= []).push({ cm, compartment });
  }, kind);
}

export async function takeOffTestExtensions(): Promise<void> {
  await browser.executeObsidian(() => {
    const w = window as unknown as { __pasteTestCompartments?: { cm: any; compartment: any }[] };
    for (const { cm, compartment } of w.__pasteTestCompartments ?? []) {
      if (!cm.dom.isConnected) continue;
      cm.dispatch({ effects: compartment.reconfigure([]) });
    }
    w.__pasteTestCompartments = [];
  });
}

/** Registers an `editor-paste` listener that handles the next paste by inserting `insert`, and
 * returns once it is registered; `unregisterPasteListener` takes it off. */
export async function registerPasteListener(insert: string): Promise<void> {
  await browser.executeObsidian(({ app }, text) => {
    const w = window as unknown as { __pasteTestListener?: unknown };
    w.__pasteTestListener = app.workspace.on('editor-paste', (event: ClipboardEvent, editor: { replaceSelection(t: string): void }) => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      editor.replaceSelection(text);
    });
  }, insert);
}

export async function unregisterPasteListener(): Promise<void> {
  await browser.executeObsidian(({ app }) => {
    const w = window as unknown as { __pasteTestListener?: Parameters<typeof app.workspace.offref>[0] };
    if (w.__pasteTestListener) app.workspace.offref(w.__pasteTestListener);
    delete w.__pasteTestListener;
  });
}

/** The vault's files whose names start with "Pasted image", which a paste of a file creates. */
export function pastedImages(): Promise<string[]> {
  return browser.executeObsidian(({ app }) =>
    app.vault.getFiles().filter((f) => f.name.startsWith('Pasted image')).map((f) => f.path),
  );
}

/** Deletes every "Pasted image" file, so a later test starts without them. */
export async function deletePastedImages(): Promise<void> {
  await browser.executeObsidian(async ({ app }) => {
    for (const f of app.vault.getFiles().filter((file) => file.name.startsWith('Pasted image'))) await app.vault.delete(f);
  });
}
