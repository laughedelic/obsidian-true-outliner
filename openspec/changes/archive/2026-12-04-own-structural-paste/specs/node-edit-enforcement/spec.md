## ADDED Requirements

### Requirement: A structural paste is taken before Obsidian's paste handling
In an outline-mode editor, a paste over one selection range whose clipboard text is a structural
block sequence SHALL insert that text over the selection as a plain paste, before Obsidian's own
paste handling runs and after its `editor-paste` listeners, so the enforcement judges the same paste
on every Obsidian build. The clipboard text SHALL be the one Obsidian's paste chooses, except that
HTML SHALL be converted whatever Obsidian's "Convert pasted HTML to Markdown" says, and a plain text
whose first line is a list item SHALL be the text where Obsidian's paste would insert the
clipboard's files instead; that text SHALL be inserted over every selection range wherever the paste
lands, and no file inserted. A paste a listener handled SHALL be left alone, as SHALL every paste
into an editor that is read-only, and any other paste SHALL be left to Obsidian unless "An HTML
paste is inserted as converted on every build" or "A pasted list item does not repeat its
destination's marker" takes it.

*(Added `own-structural-paste`: Obsidian 1.14.4's paste hook rewrites a list pasted at a list item's
content start into a replacement of the item's marker and drops the first pasted line's
indentation; the enforcement passed that replacement as an ordinary edit
(`docs/research/obsidian-smart-list-paste`).)*

#### Scenario: A list pasted into an empty item lands at the item's depth
- **WHEN** the clipboard is `  - c2` / `- S` / `  - t1` / `  - t2` and the user pastes on the empty
  item of `- DEST` / `  - d1` / `  - `
- **THEN** the note reads `- DEST` / `  - d1` / `  - c2` / `  - S` / `    - t1` / `    - t2` on every
  Obsidian build, with "Smart lists" on or off

#### Scenario: The clipboard's first-line indentation still decides its tree
- **WHEN** the clipboard is `  - a` / `  - b` and the user pastes on the empty item of `- A` / `- `
- **THEN** `a` and `b` are siblings, and the note reads `- A` / `- a` / `- b`

#### Scenario: A paste at the start of an item with children lands in its child scope
- **WHEN** the clipboard is `- p` / `  - q` and the user pastes with the caret at the content start
  of `- beta` in `- alpha` / `- beta` / `  - beta child` / `- gamma`
- **THEN** the note reads `- alpha` / `- beta` / `  - p` / `    - q` / `  - beta child` / `- gamma`

#### Scenario: An HTML clipboard is pasted as its Markdown
- **WHEN** the clipboard holds an HTML list `a` with a nested `b`, and the user pastes on the empty
  item of `- top` / `  - mid` / `    - `
- **THEN** `b` is `a`'s child, and the note reads `- top` / `  - mid` / `    - a` / `      - b`

#### Scenario: A structural HTML paste is converted whatever the conversion setting says
- **WHEN** Obsidian's "Convert pasted HTML to Markdown" is off, the clipboard holds an HTML list `a`
  with a nested `b` beside the plain text `a` / `b`, and the user pastes on the empty item of
  `- top` / `  - mid` / `    - `
- **THEN** the HTML is converted, `b` is `a`'s child, and the note reads `- top` / `  - mid` /
  `    - a` / `      - b`

#### Scenario: A non-structural paste away from a marker is Obsidian's
- **WHEN** the clipboard holds only a plain text, a lone childless item `- a` or lines with no block
  structure, and the user pastes on a paragraph line or in the middle of an item's text
- **THEN** the paste goes through Obsidian's own handling, as it does outside outline mode, and
  `- a` pasted inside `beta` gives `be- ata`

#### Scenario: A structural paste over several ranges away from a marker is Obsidian's
- **WHEN** the user has a caret in each of two paragraphs and pastes a structural plain text
- **THEN** the paste goes through Obsidian's own handling

#### Scenario: A paste another plugin handled is left alone
- **WHEN** a listener of Obsidian's `editor-paste` event handles a structural paste and marks the
  event handled
- **THEN** the outline inserts nothing of its own

#### Scenario: A list beside an image is taken
- **WHEN** the clipboard holds an HTML list `a` with a nested `b` and also an image, inside the HTML
  (from a web address, or inline as `data:`) or as a file beside it, and the user pastes on the empty
  item of `- top` / `  - mid` / `    - `
- **THEN** `b` is `a`'s child on every Obsidian build

#### Scenario: A list beside a file is taken as text
- **WHEN** the clipboard holds the plain text `- a` / `  - b` and an image file, with no Markdown,
  and no HTML or only the image's own `<img>`, and the user pastes on the empty item of `- top` /
  `  - mid` / `    - `
- **THEN** `b` is `a`'s child, the note reads `- top` / `  - mid` / `    - a` / `      - b`, and no
  file is inserted, on every Obsidian build

#### Scenario: A lone item beside a file is taken as text away from a marker
- **WHEN** the clipboard holds the plain text `- a` and an image file, with no HTML or Markdown, and
  the user pastes at the end of the paragraph `x `
- **THEN** the line reads `x - a`, and no file is inserted, on every Obsidian build

#### Scenario: A read-only editor is left alone
- **WHEN** an outline-mode editor is read-only and the user pastes `- a` / `  - b` on the empty item
  of `- A` / `- `
- **THEN** nothing is inserted, as outside outline mode

#### Scenario: A clipboard whose paste is not its text is Obsidian's
- **WHEN** the clipboard holds files and no text, files beside a plain text whose first line is not a
  list item (two paragraphs, say), Obsidian's properties, or a plain text beside a different
  `text/uri-list`
- **THEN** the paste goes through Obsidian's own handling

**Covered by**: `tests/paste-text.test.ts`;
`e2e-tests/specs/61-selection-enforcement.e2e.ts` ("pasting a mixed-depth payload normalizes its
roots to the destination depth"); `e2e-tests/specs/62-outline-edit-enforcement.e2e.ts` ("pasting
into an empty item that is the SOLE child at a deep level re-indents there, not top level (D16,
real-vault repro)", and the HTML, conversion-setting, list-beside-a-file, two-paragraph,
`editor-paste`, read-only and "Smart lists" off pastes); `e2e-tests/specs/69-paste-differential.e2e.ts`;
`e2e-tests/specs/80-outline-zoom.e2e.ts` ("a paste at a root WITH children lands in its child scope
(G1b)"); the drawn cases under `e2e-tests/cases/node-edit-enforcement/`

### Requirement: An HTML paste is inserted as converted on every build
In an outline-mode editor, a paste whose clipboard text is converted HTML, as "A structural paste is
taken before Obsidian's paste handling" chooses it, SHALL insert that text over every selection
range, whatever Obsidian's "Convert pasted HTML to Markdown" says. Where Obsidian's paste would
write the text as links over the selection, a URL over a non-empty range, outline mode SHALL write
those links: the selected text linked to the URL, and the URL itself at an empty range. The
enforcement then judges the paste as any paste.

*(Added `own-structural-paste`: the maintainer's decision. With the conversion off, Obsidian's paste
takes the clipboard's plain text instead, which on 1.14.4 its collapse rewrites at a list item; the
setting is read only through a private API, so outline mode converts on every build and setting
(`docs/research/obsidian-smart-list-paste`).)*

#### Scenario: Converted with the conversion off
- **WHEN** Obsidian's "Convert pasted HTML to Markdown" is off, the clipboard holds the HTML
  `<p><b>a</b></p>` beside the plain text `- x`, and the user pastes on the paragraph line `p`, at
  its end
- **THEN** the line reads `p**a**`, on every Obsidian build

#### Scenario: A URL over a selection is a link whatever the conversion setting says
- **WHEN** Obsidian's "Convert pasted HTML to Markdown" is off, the clipboard holds HTML whose text is
  the URL `https://example.com` beside the plain text `x`, and the user pastes over the selected word
  `see` in `x see y`
- **THEN** the line reads `x [see](https://example.com) y`, on every Obsidian build

**Covered by**: `tests/paste-text.test.ts`; `e2e-tests/specs/62-outline-edit-enforcement.e2e.ts`
(the conversion-off and URL-over-a-selection pastes); `e2e-tests/specs/69-paste-differential.e2e.ts`

### Requirement: A pasted list item does not repeat its destination's marker
In an outline-mode editor, for a paste not taken as structural, each selection range that sits right
after a list item's marker SHALL receive its text without the text's own first-line list prefix,
when that line has one: the item keeps its indentation and marker, and takes the pasted line's task
box, else its own. The prefix is the line's indentation, any `>` quote markers and the marker, as
Obsidian 1.14.4's paste reads it, so a quoted list loses its quote on its first line only. The
text SHALL be the clipboard text "A structural paste is taken before
Obsidian's paste handling" chooses, and the rule SHALL apply whatever Obsidian's "Smart lists" says.
Each range of a paste over several ranges SHALL be treated alike, and the result SHALL be the same
on every Obsidian build, a text whose lines end in CRLF included, with the caret after the text
inserted.

*(Added `own-structural-paste`: the maintainer's decision. Obsidian 1.13.7 wrote such a paste with
the marker repeated (`- - a`), and 1.14.4's paste hook wrote it once while "Smart lists" was on;
outline mode writes it once on every build and under either setting
(`docs/research/obsidian-smart-list-paste`). A text drop, and the mobile app's Paste command and
menu, insert without a paste event and are outside this requirement, #377.)*

#### Scenario: A lone item pasted on an empty item
- **WHEN** the clipboard is `- a` and the user pastes on the empty item of `- A` / `- `
- **THEN** the note reads `- A` / `- a`, with the caret after `a`

#### Scenario: An empty task item keeps its box
- **WHEN** the clipboard is `- a` and the user pastes after the box of the empty item `- [ ] `
- **THEN** the item reads `- [ ] a`

#### Scenario: A pasted task brings its box
- **WHEN** the clipboard is `- [x] a` and the user pastes on an empty item `- `
- **THEN** the item reads `- [x] a`

#### Scenario: A pasted box replaces the item's
- **WHEN** the clipboard is `- [x] a` and the user pastes after the box of the empty item `- [ ] `
- **THEN** the item reads `- [x] a`

#### Scenario: A numbered item keeps its number
- **WHEN** the clipboard is `- a` and the user pastes on the empty item of `1. A` / `2. `
- **THEN** the note reads `1. A` / `2. a`

#### Scenario: At the start of an item's text
- **WHEN** the clipboard is `- a` and the user pastes with the caret at the content start of `- beta`
- **THEN** the item reads `- abeta`, with the caret after `a`

#### Scenario: Each of several carets
- **WHEN** the user has a caret in each of the empty items of `- A` / `- ` / `- ` and pastes `- a` /
  `- b`
- **THEN** the note reads `- A` / `- a` / `- b`

#### Scenario: With "Smart lists" off
- **WHEN** Obsidian's "Smart lists" is off, the clipboard is `- a`, and the user pastes on the empty
  item of `- A` / `- `
- **THEN** the note reads `- A` / `- a`

#### Scenario: A text with CRLF line breaks
- **WHEN** the clipboard is `- a` followed by a CRLF line break, and the user pastes on the empty item
  of `- A` / `- `
- **THEN** the note reads as for `- a` followed by an LF line break, with the caret after the line
  break, on every Obsidian build: `- A` / `- a` and the caret on a new empty line in a note that
  ends in a newline

#### Scenario: A quoted list keeps its quote after its first line
- **WHEN** the clipboard is `> - a` / `> - b` and the user pastes on the empty item of `- A` / `- `
- **THEN** the note reads `- A` / `- a` / `> - b`, with the caret after `b`, in a note that ends in a
  newline, on every Obsidian build

#### Scenario: A lone HTML item is converted whatever the conversion setting says
- **WHEN** Obsidian's "Convert pasted HTML to Markdown" is off, the clipboard holds the HTML list
  item `<b>a</b>` beside the plain text `x`, and the user pastes on the empty item of `- A` / `- `
- **THEN** the note reads `- A` / `- **a**`

#### Scenario: A lone item beside a file is taken as text
- **WHEN** the clipboard holds the plain text `- a` and an image file, with no HTML or Markdown, and
  the user pastes on the empty item of `- A` / `- `
- **THEN** the note reads `- A` / `- a`, and no file is inserted

**Covered by**: `tests/paste-text.test.ts`; the drawn cases under
`e2e-tests/cases/node-edit-enforcement/`; `e2e-tests/specs/62-outline-edit-enforcement.e2e.ts` (the
two-caret, "Smart lists" off, lone HTML item, CRLF, quoted-list and lone-item-beside-a-file
pastes);
`e2e-tests/specs/69-paste-differential.e2e.ts`

## MODIFIED Requirements

### Requirement: Structural pastes splice at node boundaries
A paste or text drop whose inserted content parses as a STRUCTURAL block sequence — more than
one top-level block, OR a single top-level block that itself has children (a whole one-node
subtree copy) — and whose target position is inside a node SHALL be rewritten to insert the
parsed subtrees at the nearest node boundary of the target scope, re-indented to a valid depth
for that scope, preserving the copied content's own relative nesting exactly regardless of the
target's depth relative to the original. When the payload's encoding regime differs from the
destination's, the payload SHALL re-encode as a whole subtree per `structural-operations`' rule
for a payload landing in the other regime, rather than each block being re-encoded
independently. Inserted content parsing as a single CHILDLESS block or as bare continuation
lines SHALL pass through unmodified. When the target node is an EMPTY anchor — no content of
its own and no children — the paste SHALL replace that node with the pasted subtrees rather
than splicing after it and leaving it stranded.

A payload the target scope cannot express SHALL be VETOED with the transient cue naming the
reason, on every insertion path. It SHALL NOT fall through to the native insertion: the native
result concatenates the payload's first line onto the anchor's and leaves the remainder at its
source indentation, which is not the "editable text" the conservative default assumes.

The "nearest node boundary" a paste splices at is the one immediately AFTER the anchor's own
lines: BEFORE its first child where it has children, and after the node itself where it has none.
A node's trailing gap sits immediately before its first child, so a caret on a blank line the node
owns names the same boundary — and the outline draws that line as a slot nested under the node.
The boundary SHALL NOT be read as after the anchor's whole SUBTREE, which for a note's own top
heading is the end of the note.

On a GAP line the caret's COLUMN MAY ask for the shallower reading: to the left of the node's
child column the payload lands after the node, as a sibling. On the node's OWN lines there is no
such choice to express, the column there being a position in the node's text.

A pasted run SHALL keep the separation of the boundary it lands in, on both sides of itself, per
`structural-operations`' rule for a subtree insertion: inside a list that separation stands, and
every other seam at the paste's edit site, those inside the payload included, is separated per
`structural-operations`' `A seam at an operation's edit site is separated`. A TYPE-OVER reaches its destination through
a deletion, which takes the replaced run's own gap with it, so its replacement SHALL inherit the
separation that run had rather than whatever gap the payload's own text ended with. A type-over's payload
is new, so its outer seams and the seams inside it are at its edit site, as for any insertion: an
inherited separation of none gains one blank line outside a list, and stands inside one.

A gap the caret was in and that is WIDER than a single blank line SHALL collapse to one with the
insertion. A structural Enter opens a place there and widens the gap by two — a separator on each
side is what makes the place parse as a node rather than a continuation line — and the paste that
fills the place consumes it. A gap of one SHALL be left as it is: that is the separation the
document already had. A gap of none is separated only where the edit-site rule requires it. This is chrome maintenance, not an editing semantic: the resulting tree
is the same either way.

*(Amendment 2026-09-16, `paste-lands-where-it-is-pointed`: the cross-regime case was assumed by
this requirement's "preserving the copied content's own relative nesting exactly" but had no
rule behind it, and the guard that refused what could not be expressed ran on two of the three
insertion paths. Measured in `docs/research/paste-across-encoding-regimes`. Amendment 2026-09-18,
real-vault manual pass: "the nearest node boundary" resolved to after the anchor's whole subtree,
so a paste on the blank line under a note's `h1` landed at the bottom of the note re-levelled to
`h1`, and a paste with the caret on a heading's own line landed past that heading's section; and
the place a structural Enter opens survived the paste that filled it, leaving three blank lines
above the pasted content.)*

#### Scenario: A paste on the blank line under a node lands inside it
- **WHEN** a structural payload is pasted with the caret on the blank line between a node's own
  lines and its first child, at or past that node's child column
- **THEN** it lands as that node's first child — at the depth and, in a heading scope, the level
  that position gives it — rather than after the node's whole subtree

#### Scenario: A caret left of the child column still means a sibling
- **WHEN** the caret is on the same blank line but to the left of the node's child column
- **THEN** the payload lands after the node, the reading it has always had

#### Scenario: A paste with the caret on a heading's own line lands inside its section
- **WHEN** a structural payload is pasted with the caret anywhere on a heading's own line and
  that heading has content under it
- **THEN** it lands as that heading's first child, opening a section there, rather than after the
  heading's whole section

#### Scenario: A type-over keeps the separation of what it replaced
- **WHEN** a structural payload replaces a selection covering every node of a scope
- **THEN** the run is separated from what follows it as the replaced run was, save that an empty seam
  outside a list gains one blank line — no blank line in a tight list, the document's terminating
  newline where that run ended the file

#### Scenario: A paste onto a place leaves no widened gap behind
- **WHEN** a structural Enter opens a place and a structural payload is pasted onto it
- **THEN** the gap the place widened collapses to a single blank line, and the buffer holds no
  more than that one blank line above the pasted content

#### Scenario: A heading section pasted into a list lands coherently
- **WHEN** a heading with its paragraphs and nested lists is pasted inside a list scope
- **THEN** the whole subtree lands as list items at their own relative depths, each heading
  carrying its `#` run into its item's text, with the payload's hierarchy preserved

#### Scenario: A heading section pasted under a heading lands at the depth pointed at
- **WHEN** a heading section is pasted among the children of a heading several levels deeper
  than the payload's own
- **THEN** the payload re-levels to that depth rather than landing at the level it was written
  with

#### Scenario: An inexpressible payload is refused rather than passed through
- **WHEN** a payload that the target scope cannot express is pasted at a caret
- **THEN** the edit is vetoed and the cue is shown — the buffer is unchanged, and the payload
  is not inserted as raw text

#### Scenario: The insertion path does not change the answer
- **WHEN** one payload is pasted at one destination, at a caret, over a selection with a
  surviving sibling, and over a selection consuming the whole scope
- **THEN** all three produce the same verdict and the same resulting tree

#### Scenario: Block copy pasted mid-paragraph
- **WHEN** a multi-range block-level copy (whole subtrees) is pasted with the cursor mid-paragraph
  and that paragraph has NO children
- **THEN** the subtrees are inserted after that paragraph node at its depth, and the paragraph's
  own text is not merged with the pasted content

#### Scenario: Block copy pasted mid-paragraph, where the paragraph has children
- **WHEN** the same paste is made mid-paragraph and that paragraph DOES have children
- **THEN** the subtrees are inserted before its first child — the boundary after its own lines —
  rather than after its whole subtree

#### Scenario: A single node with nested children is still spliced and re-indented
- **WHEN** a copy of exactly one node that itself has children is pasted at a target depth
  different from where it was copied from
- **THEN** the whole subtree re-indents to the target depth, its own internal relative nesting
  preserved exactly

#### Scenario: Plain multi-line fragment stays native
- **WHEN** a multi-line plain-text fragment with no block structure is pasted mid-paragraph, from a
  clipboard that holds that text and no HTML or files
- **THEN** the paste applies exactly as stock Obsidian; a clipboard that also holds HTML takes the
  text "An HTML paste is inserted as converted on every build" chooses

#### Scenario: A single CHILDLESS block also stays native
- **WHEN** a copy of exactly one list item with no children of its own is pasted
  mid-paragraph, from a clipboard that holds no files beside it
- **THEN** the paste applies exactly as stock Obsidian — indistinguishable from
  continuation-line authoring, since there is no subtree structure to preserve; beside files the
  item is inserted as text, as "A structural paste is taken before Obsidian's paste handling"
  states

#### Scenario: Pasting into an empty list item replaces it
- **WHEN** a multi-block sequence is pasted with the cursor on a list item that has no content
  and no children
- **THEN** the empty item is replaced by the pasted subtrees

#### Scenario: An empty item WITH children still splices after it
- **WHEN** a multi-block sequence is pasted with the cursor on a list item that has
  no content of its own but DOES have children
- **THEN** the pasted subtrees are inserted after that item, which is left in place

#### Scenario: Replacing the SOLE empty child at a deep level re-indents to that depth
- **WHEN** a multi-block sequence is pasted with the cursor on an empty list item
  that is the ONLY child in its scope (no sibling before or after it to splice
  against)
- **THEN** the pasted subtrees are re-indented to the replaced item's own depth —
  never left at the pasted content's own original depth

#### Scenario: Typing over a selected block separates it from flush neighbours
- **WHEN** a single character is typed over a block-selected paragraph written with no blank line
  above or below it, between two non-list blocks
- **THEN** the typed paragraph is separated by a blank line from each of them
