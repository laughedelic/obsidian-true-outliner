# Tasks

## 1. Take the structural paste

- [x] 1.1 Write the clipboard-text choice in `src/paste-text.ts` as a pure function of the
  clipboard's entries and file count, with the HTML inspection (sanitized, serialized, a lone image
  or not) and the converter passed in as functions of strings; the handler passes Obsidian's. It
  returns the text and its source: the plain text, Markdown, or converted HTML. Unit-test it in
  `tests/paste-text.test.ts` with stand-ins for the two functions, against Obsidian's order
  (`docs/research/obsidian-smart-list-paste`, "A version-independent entry point"). Every fixture
  that holds Markdown or HTML also holds a `text/plain` that differs from it, as a real clipboard
  does. The rows:
  - Obsidian's own copy gives its plain text, from the plain text, also before `text/markdown`;
    `text/markdown` wins over HTML;
  - other HTML goes through the inspection, then the converter, also beside a file, from HTML;
  - HTML the inspection calls a lone image, beside a file, gives the plain text, where Obsidian's
    paste would insert the file; without a file it is converted;
  - a plain text beside a file, with no HTML or Markdown, is the plain text when its first line is a
    list item, where Obsidian's paste would insert the file (the maintainer's decisions); two
    paragraphs, and a heading with a paragraph, beside a file give nothing;
  - a plain text beside a different `text/uri-list`, a `text/uri-list` alone, files alone and
    `obsidian/properties` give nothing;
  - plain text alone is itself, from the plain text.

  Negative control: a choice that prefers `text/plain` fails the Markdown and HTML rows; one that
  gives nothing whenever files are present fails the HTML-beside-a-file and the two
  plain-beside-a-file rows; one that gives any plain text beside files fails the paragraphs row
  (round 4 of the review); one that names every source plain fails the source rows.
- [x] 1.2 Write the decision whether to take a paste as a structural one as a pure function of the
  editor state and the text, and unit-test it: taken for each payload of the note's
  version-independent table (case 1's, the sibling and the deep payload, the task and numbered
  destinations, a non-empty item's start, a first-line task, the HTML list's Markdown); not taken for
  a lone childless item, plain lines with no block structure, two ranges, a nested editor's state, a
  read-only state, or outline mode off. Negative control: a decision that takes every text paste
  fails the not-taken cases; one that ignores the read-only state fails its row (round 4 of the
  review).
- [x] 1.3 Write the marker rule, the distribution across ranges and the link test in
  `src/paste-text.ts` as pure functions: from the line's text before the range and the range's text,
  where to start and what to write; the text each of several ranges receives, by source; and the
  URL each range receives where Obsidian's paste writes a text as links over the selection. Unit-test them on the rows of
  the note's fourth-prototype table: an empty item, an empty task item, a pasted task, a pasted task
  on an empty task item (both boxes), a numbered item, a non-empty item's start, two ranges a line
  each, three ranges with a two-line text (the whole text in each); on two ranges with a two-line
  Markdown or HTML text (the whole text in each); a lone item ending in a CRLF line break; a quoted
  list `> - a` / `> - b` on an empty item, written `- a` / `> - b` (the `> ` dropped from the
  first line only, the maintainer's decision of round 5); and on what they must leave: a range in the middle
  of an item's text, on a paragraph, a text with no list prefix, a quote's `> ` prefix with no
  marker. The link test: a URL over a selected word, `mailto:` over it, two URL lines over two
  selections, and a URL over a selection beside a caret (the URL itself at the caret) are links; a
  URL at a caret alone, over a selection across lines, a text with a space, and two URL lines over
  one selection are not. Negative control: a rule that also matches mid-text
  fails the mid-text row; one that keeps the item's box over the pasted one fails the both-boxes
  row; one that ignores the pasted box fails the pasted-task row; a distribution that splits every
  source fails the Markdown and HTML rows; a link test that ignores empty ranges fails the caret
  row.
- [x] 1.4 Register the CodeMirror `paste` handler at default precedence with the enforcement's
  extensions in `transaction-filter.ts`, with Obsidian's `sanitizeHTMLToDom` and `htmlToMarkdown`
  behind the inspection and the converter. A read-only editor returns false, whatever the paste. Where the link test
  gives URLs, converted HTML dispatches the links (the selected text linked to its URL, the URL at an
  empty range) and any other text returns false. Apply the state's `clipboardInputFilter`s to the
  plain text only. A structural paste over one range
  dispatches `replaceSelection(text)`; otherwise, when the marker rule rewrites at least one range,
  the text is converted HTML, or the text is a list the choice took in place of files, it
  dispatches the ranges' changes, placing each caret from `state.toText(insert).length` so a CRLF
  counts as one line break (round 5 of the review). Every dispatch carries
  `userEvent: 'input.paste'`, and `scrollIntoView` for the plain text only; it returns true, and
  false when none of these applies. Verify with `npm test`, `npm run lint` and `npm run typecheck`.

## 2. In the app, on 1.13.7, 1.14.4 and 1.15.1

Every run in this group is made on three builds (`OBSIDIAN_VERSION=1.13.7`, `=1.14.4` and
`=1.15.1`, the newest, which the suites run once 3.1 removes the pin), desktop and `--mobile`.
"Every build" below means these three, and a result held to 1.14.4 holds to 1.15.1 too, whose paste
code is 1.14.4's with one branch added (the note, "Obsidian 1.15.1"). Setting up the builds in a
cloud session is in the research note's last section.

- [x] 2.1 Run the three failing cases in narrow mode: `61-selection-enforcement` "pasting a
  mixed-depth", `62-outline-edit-enforcement` "SOLE child at a deep level" and `80-outline-zoom` "a
  paste at a root WITH children". Negative control: with the handler unregistered, each fails on
  1.14.4 and 1.15.1 and passes on 1.13.7.
- [x] 2.2 Add drawn cases under `e2e-tests/cases/node-edit-enforcement/` for the payloads whose
  first-line indentation decides the tree: the sibling payload (`  - a` / `  - b`) into the empty
  item of `- A` / `- `, and a mixed-depth one whose first line is deeper than a later root
  (`  - a` / `- b` / `  - c`) into the empty child of `- A` / `  - `. Record them with `--record` on
  each build and platform, which must agree, and check them against "Pasting into an empty list item
  replaces it" before they are committed. Negative control: both fail on 1.14.4 with the handler
  unregistered. A payload that is only deep, `    - x` / `      - y`, keeps its tree through 1.14.4's
  collapse (round 3 of the review), so it is not one of them. A structural paste on an empty task
  item is left out: it lands after the item on every build, against that scenario, the defect #374.
  Add drawn cases for the marker rule beside them: a lone item on an empty item, on an empty task
  item, a pasted task, a pasted task on an empty task item, a numbered item, a non-empty item's
  start, and a quoted list `> - a` / `> - b` on an empty item, each recorded on every build and both platforms, with each clipboard ending in `∅`: a
  clipboard column otherwise ends in a newline, which pushes the item's text onto a line of its own
  (round 4 of the review). Negative control: each gives `- - a` (or its like) on 1.13.7 with the
  handler unregistered.
- [x] 2.3 In `62-outline-edit-enforcement`, add the pastes a case file cannot hold:
  - an HTML clipboard (a list `a` with a nested `b`, written with `ClipboardItem`) into an empty item
    two levels deep: alone, with an `<img>` from a web address in the HTML, with a `data:` image over
    1000 characters in it, and beside an `image/png`;
  - the same list as raw HTML holding a `javascript:` link, through a synthetic `paste` event, since
    the asynchronous clipboard sanitizes on write: the text inserted equals Obsidian's paste of it
    with outline mode off;
  - a `clipboardInputFilter` the test registers: it changes a plain-text paste and not an HTML one,
    as Obsidian's paste does with outline mode off on 1.13.7;
  - a plain structural text beside an `image/png`, taken: `b` under `a` and no file, on every build;
    and a plain paragraph beside it, left to Obsidian: the file inserted, as with outline mode off;
  - a paste on a gap line after a linewise copy (two carets with empty selections, ⌘C), which lands
    at the caret, inside the node above. Not committed: on a gap line holding a tab or two spaces,
    caret past column 0, the result was the same with the handler and without it on 1.13.7, so the
    row had no negative control; the shape where the two differ is unmeasured;
  - case 1's paste and `- a` on an empty item with "Smart lists" off, through
    `app.vault.setConfig('smartIndentList', false)` in the test only, restored afterwards: the
    tree of case 1, and `- a`;
  - the HTML list, and the lone HTML item `<b>a</b>` on an empty item, with "Convert pasted HTML to
    Markdown" off, through `app.vault.setConfig('autoConvertHtml', false)` in the test only, restored
    afterwards: converted all the same, `- **a**` for the lone item;
  - `- a` beside an `image/png` on an empty item: `- a`, no file; and the same beside the image's
    own `<img>` as HTML;
  - with "Convert pasted HTML to Markdown" off, `<p><b>a</b></p>` beside the plain text `- x`, pasted
    at the end of the paragraph `p`: `p**a**` on every build; and the HTML text `https://example.com`
    beside the plain text `x`, over the selected word `see` in `x see y`:
    `x [see](https://example.com) y` on every build, where outline mode off gives `x x y`;
  - a structural plain text and a two-paragraph one, each beside an `image/png`, on the empty item of
    `- A` / `- `: the list taken, no file; the paragraphs left to Obsidian, the file inserted;
  - a structural paste, and a lone `- a`, into an editor made read-only by the test: nothing
    inserted, as with outline mode off;
  - `- a` beside an `image/png`, pasted at the end of the paragraph `x `: `x - a`, no file, on both
    builds, where outline mode off inserts the file (the maintainer's decision of round 5);
  - `- a` followed by a CRLF line break, through a synthetic `paste` event, on the empty item of
    `- A` / `- ` in a note that ends in a newline, and in one that does not: each the same as the
    LF text `- a⏎` there (`- A` / `- a` / and the caret on a new empty line; `- A` / `- a┃` at
    the very end), the caret never past the document's end; and at the content start of the last
    item of `- A` / `- be`: `- A` / `- a` / `be`, the caret before `be` (measured in round 5, where
    the string's length put it one later);
  - an `editor-paste` listener, registered by the test, that handles the paste: the note keeps only
    what the listener inserted;
  - two carets in two empty items with a two-line clipboard: `- a` and `- b` on every build; two
    carets in two paragraphs with the two-line structural clipboard `- a` / `  - b`, and a lone
    childless item in the middle of an item's text and on a paragraph, each asserting the result
    equals the same paste with outline mode off on the same build.

  Negative control: the four HTML pastes fail on 1.14.4 with the handler unregistered; the
  synthetic `javascript:` paste fails with the inspection unsanitized; the filter case fails with
  the filters applied on every branch; the
  linewise case fails with the handler unregistered, on every build; the `editor-paste` case fails
  with the handler at `Prec.highest`; the two-paragraph case fails on 1.13.7 with the handler taking
  every number of ranges; the list beside a file fails on 1.14.4 with a choice that gives nothing
  beside files; the "Smart lists" off `- a` fails on 1.14.4 with the handler unregistered; the
  conversion-off paragraph fails with the handler leaving HTML that is not structural; the URL over
  a selection fails with the handler leaving HTML links to Obsidian; the paragraphs beside a file
  fail with a choice that takes any plain text beside files; the read-only case fails without the
  read-only check; the lone item beside a file at the paragraph fails with the handler leaving a
  list beside files to Obsidian away from a marker; the CRLF cases fail with the caret placed from
  the string's length.

  The test's read-only state and its `clipboardInputFilter` go on the test's own editor only, as a
  `Compartment` appended with `StateEffect.appendConfig`, and are reconfigured to nothing in an
  `afterEach`: `registerEditorExtension` has no public way back, and a spec that leaves either
  registered fails every paste after it in the same app (round 5 of the review).
- [x] 2.4 Add `e2e-tests/specs/69-paste-differential.e2e.ts` from the probe in
  `docs/research/prototypes/paste-differential/`: the same generated clipboards, a web link, Google
  Docs' wrapper, a table and a `StartFragment` copy among them, and two plain texts the probe lacks,
  a lone item ending in CRLF and a quoted list `> - a` / `> - b`, pasted as synthetic events into the
  oracle's empty note, and with outline mode off and on onto the empty item of `- A` / `- `, over
  the word `see` selected in `x see y`, and over `beta` selected in `- beta`, under the four
  combinations of the two settings (set through `app.vault.setConfig` in the test only, restored
  afterwards). The analysis's rules become the assertions: a URL over a selection is linked, a
  structural oracle text is taken with the oracle's text, a list item at the marker is written by
  the marker rule, other converted HTML is inserted as it is, a list chosen in place of files is
  inserted as text wherever it lands, a paste whose clipboard Obsidian links or inserts as files is
  left to it, judged from the clipboard's entries rather than the text's shape
  (round 4 of the review), and a taken paste gives the same result under every setting. The spec
  also records each dispatch's `userEvent` and the caret it leaves: every paste the handler takes
  carries `input.paste`, and the marker rule's caret sits after the text it wrote (round 5). The drop and
  the empty note stay in the probe. Split it into one `it` per settings combination and HTML value
  (84 clipboards each), each well inside mocha's 60 s, and wait for the editors' text to change, up
  to 1.5 s, rather than a fixed time (round 3). Measure its time on both platforms and quote it in
  the PR; it runs in the `selection` group its prefix falls in, needing no system clipboard, unless
  that time asks for a group of its own. Negative control: with the sanitizer, the filter rule, the
  file rule, the list test beside files, the marker rule, the HTML fallthrough, the link writer or
  the dispatch's `userEvent` removed from the handler, the spec fails and names the clipboards. The
  caret placed from the string's length is 2.3's CRLF control: the sweep's item destination ends the
  note, where the caret lands at the note's last line either way.
  The 128 `it`s took 8 to 12 minutes per platform in CI, longer than the rest of `selection`
  together, so the spec has a group of its own, `paste-differential`.
- [x] 2.5 Run the `clipboard` and `drawn-cases` groups on every build, desktop and mobile, one run at
  a time (the groups share the machine's clipboard), and quote the counts in the PR. Push the
  checkpoint and read CI's jobs, which run on the pinned build until 3.1.

## 3. The pin and the record

- [x] 3.1 Remove the CI pin #359 added: delete `env.obsidian-version` and its comment from
  `.github/workflows/ci.yml`, and restore the header comment, the `workflow_dispatch` input's
  description and the `inputs.obsidian-version || 'latest'` expressions of both e2e jobs. Verify that
  the PR's required `clipboard` jobs then run on the newest build and pass.
- [x] 3.2 Update `docs/research/obsidian-smart-list-paste` with what group 2 measured on the built
  change, replacing the prototypes' source with a pointer to the module.
- [x] 3.3 Run `openspec validate own-structural-paste --strict` with the CLI `Landed` installs
  (`@fission-ai/openspec@1.13.1`); 2.2's strict mode also flags requirement text over 500
  characters, which all three requirements are.
