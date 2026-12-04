# node-edit-enforcement Specification

## Purpose
Defines node-boundary edit enforcement, built on the transaction-classification
funnel: how a `boundary-crossing-edit` transaction resolves to a `pass`, `rewrite`,
or `veto` verdict via a pure function over edit facts and the parsed tree —
structural deletion of whole subtrees (with their trailing gaps), content-adjacent
node merges under the per-kind algebra, boundary-respecting paste/drop splicing and
re-indentation, chrome-transparent intent recognition (gap width and marker
internals never change editing semantics), and the undo/byte-fidelity contract for
every rewrite and veto. Architecture and rationale: the outline-edit-enforcement
change's design.md (D9–D16 for the chrome-transparency, merge, cursor-placement, and
paste-re-indentation amendments from five real-vault manual passes); deferred
threads: docs/research/open-questions (Q17 outdent-in-place and heading-Enter-split, Q20 the
redo-cursor investigation), docs/research/decoration-follow-ups–13 (gap-line visual/cursor UX).

## Requirements

### Requirement: User edit transactions receive a verdict
Every transaction classified `boundary-crossing-edit` in an outline-mode editor SHALL
receive exactly one verdict — `pass`, `rewrite`, or `veto` — computed by a pure
function over the edit facts and the parsed tree, unit- and property-tested
independently of Obsidian. `within-node-edit` transactions SHALL always pass
unmodified. Transactions of every other class (`programmatic`, `composition`,
`plugin-own`, `selection-only`) SHALL never receive a verdict and keep their existing
pass-through and selection-escalation behavior byte-for-byte.

#### Scenario: Within-node authoring is never enforced
- **WHEN** the user types `# ` at the start of a paragraph node, changing its parsed
  kind
- **THEN** the transaction passes unmodified — structure-changing within-node edits
  are authoring, not violations

#### Scenario: Sync reconciliation is never enforced
- **WHEN** an external file change is reconciled into the open editor (the
  `set`-annotated path) with a diff spanning several nodes
- **THEN** the transaction is classified `programmatic` and applied byte-identically,
  with no verdict computed

### Requirement: Rewritten edits always yield a valid tree
Every `rewrite` verdict SHALL delegate to the pure structural operations, and its
output SHALL re-parse to a well-formed tree with no partially deleted, partially
merged, or orphaned nodes — verified by property tests over generated documents and
edits.

#### Scenario: No half-node remainders
- **WHEN** any user deletion whose range crosses node boundaries is applied through
  the funnel
- **THEN** the resulting document parses to a tree in which every remaining node is
  complete and every child has its parent

### Requirement: Deleting across boundaries removes whole subtrees with their gaps
A user deletion (or type-over) whose change range crosses node boundaries, OR whose
range exactly covers one or more whole subtrees, SHALL be rewritten to the structural
deletion of the range's whole-subtree cover, including each covered subtree's
trailing gap lines. Ranges already escalated by selection enforcement, exact
single-node covers, and stale mid-node ranges (e.g. a programmatically restored
selection) SHALL all resolve through the same subtree-cover rule. Typed-over text
SHALL be inserted as new content at the deletion site within the same transaction.

When the deletion's selection consists of SEVERAL ranges, each exactly covering
whole subtrees, every covered subtree SHALL be removed with its owned trailing gap
in the same transaction, forming one undo step.

The rewritten transaction's caret SHALL come from `caret-placement-policy`: the content
end of the node preceding the deleted region in document order, never inside a
focus-capturing node. The enforcement layer SHALL NOT compute a caret of its own, and
SHALL NOT read the caret as a node identity — it locates the surviving neighbour it
splices against by the deletion result's structural ANCHOR (`structural-operations`), so
the caret convention and the splice target are independent.

*(Amendment 2026-07-25, `fix-orphan-gap-on-node-deletion`: deleting one
exactly-selected node left its blank line behind, because the change span read as
within-node and never reached this requirement at all. Multi-range deletions passed
unenforced for the same structural reason — the verdict layer declined any
transaction with more than one change range. Amendment 2026-07-29,
`caret-placement-policy`: the caret after a deletion moves from the surviving node's
content start to the preceding node's content end, which is where this capability already
places a merge's caret.)*

#### Scenario: Deleting one exactly-selected node takes its gap
- **WHEN** the user selects exactly one node's whole subtree and deletes it
- **THEN** the node and its owned trailing gap are both removed, and no blank line
  is left where it was beyond the one blank line the seam between its neighbours takes, where
  that seam lies outside a list and was not already separated

#### Scenario: Deleting an escalated selection
- **WHEN** the user presses Backspace on a selection escalated to two sibling
  subtrees separated by a blank gap line
- **THEN** both subtrees and their trailing gap lines are removed, and the remaining
  neighbors are direct siblings with no leftover blank lines from the deleted nodes; where the
  seam between them lies outside a list and holds none, it gains one, per `structural-operations`' `A seam at an operation's edit site is separated`

#### Scenario: Deleting a multi-range selection of exact covers
- **WHEN** the user deletes a selection of two ranges, each exactly covering a whole
  subtree
- **THEN** both subtrees and their owned gaps are removed in one transaction, and
  the result re-parses to a well-formed tree

#### Scenario: Stale mid-node selection deletion
- **WHEN** a selection crossing from mid-node A to mid-node B was applied
  programmatically (never escalated) and the user presses Delete
- **THEN** the edit is rewritten to the structural deletion of the subtree cover of
  A and B, not a character-level splice

#### Scenario: Deleting every node degrades cleanly
- **WHEN** the user deletes a selection covering all nodes of the document
- **THEN** the resulting document (empty or preamble-only) is valid and the editor
  remains fully functional

#### Scenario: The caret lands where typing resumes
- **WHEN** a block deletion completes
- **THEN** the caret is at the content end of the node above the removed region — the
  same seam a merge lands on — and typing continues there

#### Scenario: A deletion next to a table does not strand undo
- **WHEN** the node immediately after a table is deleted
- **THEN** the caret lands outside the table, so undo applies to the note's own history
  rather than a nested cell editor's

#### Scenario: A type-over splices against the same node as before
- **WHEN** the user types over a whole-subtree selection, replacing it with text
- **THEN** the replacement is spliced against the same surviving neighbour as before this
  change, because the splice target is the deletion's anchor and not its caret

### Requirement: Editing semantics are chrome-transparent

Gap lines and structural markers are encoding chrome: no user-facing editing
semantic SHALL depend on gap width, gap ownership, or marker internals. An edit
expressing a content-level intent SHALL be interpreted in content space — the space
of node contents and the boundaries between them — with the chrome maintained by the
system.

The former exception — an edit made with the cursor placed ON a gap line, operating on
the gap itself, stays native — is REMOVED as an in-mode escape hatch. Deliberate
whitespace authoring remains fully available by toggling outline mode off for the note,
which is already how this plugin offers raw character-level editing. This was the
resolution anticipated when the gap escape hatch was first written
(`docs/research/selection-follow-ups`, "Gap-line cursor transparency": _the escape hatch stays the mode
toggle, not an in-outline-mode exception_).

The caret CAN rest on a gap line, in two ways, and an earlier version of this requirement
asserted that neither could occur — that `content-space-caret` made gap lines unreachable, so
no in-mode gap edit was left to exempt. That was never true of the split operation, and is
emphatically not true now that provisional positions are named:

- A PROVISIONAL POSITION, the blank line an accepted Enter or Shift+Enter leaves the caret on
  (`outline-keyboard-grammar`). Text typed there materializes the node or continuation line
  the position stands for, by the parse alone and with no rewrite — it is a place the user
  was sent to type. A DELETION gesture there is not a gap edit at all: the position stands
  for an empty node, so Backspace or Delete removes the whole place by cancelling the
  keypress that created it (`structural-history-integration`), rather than narrowing the
  surrounding gap by one line. That is the chrome-transparent reading — the user is deleting
  the empty node they can see, not authoring whitespace they cannot.
- A `programmatic` placement that `content-space-caret` deliberately leaves uncorrected: a
  workspace restore, a search-result jump, any unannotated transaction whose caret lands on a
  gap line. No keypress of ours put it there and none is on top of the history, so an edit
  made from it is left NATIVE and unrewritten — the pre-existing behavior, unchanged.

The two are told apart by whether a structural keypress of ours created the position, which
is the same guard the cleanup itself uses, not by anything about the gap.

No editing semantic reads gap WIDTH even so. The distinction between Enter's provisional
position and Shift+Enter's is carried by what SEPARATES the position from its neighbours,
which determines what the text parses as, not by how wide any gap happens to be: the parse
answers "new node" or "continuation line" without anything inspecting a blank-line count.

Off-mode notes are unaffected in every respect: gap lines are ordinary text there, and
no enforcement applies.

_(Amendment 2026-07-21, real-vault manual pass: the original single-separator merge
rule made every merge require first manually deleting the gap, one newline per
keystroke, with confusing intermediate states — gap ownership leaking into editing
semantics. This requirement pins the general principle; the merge requirement below
is its first application. Amendment 2026-07-25, `content-space-caret`: the
principle is extended from edits to caret placement. Amendment 2026-08-07,
`enter-and-shift-enter-grammar`: the claim that a caret can never rest on a gap line is
corrected — provisional positions are exactly that case, and the principle is restated in
the form that survives them. Amendment 2026-09-08,
`fix-heading-content-start-backspace`: the principle was stated over all markers and
applied only to list markers, so Backspace at a heading's content start deleted the
marker's trailing space instead of being read as an intent. Marker KIND is a marker
internal too, and the scenario below now says so.)_

#### Scenario: Gap width never changes merge behavior

- **WHEN** the user presses Backspace at a node's first content character, with zero,
  one, or three blank lines separating it from the previous node
- **THEN** the outcome is identical in all three cases — the merge (or its veto)
  behaves as if the gap did not exist, and an accepted merge consumes the gap whole

#### Scenario: Editing the gap itself stays native

- **WHEN** the user places the cursor on a blank gap line and presses Backspace or
  Delete to shrink the gap, with outline mode OFF for that note
- **THEN** the edit applies exactly as stock — deliberate whitespace authoring is
  never rewritten
- **AND** in outline mode the same gesture stays native when the caret reached that gap line
  through a `programmatic` placement `content-space-caret` leaves uncorrected — a workspace
  restore or a search-result jump — because no keypress of ours is behind it to cancel

#### Scenario: A deletion at a programmatic gap-line caret stays native

- **WHEN** a workspace restore or a search-result jump leaves the caret on a gap line and the
  user presses Backspace there
- **THEN** the gap narrows exactly as stock, nothing is cancelled and nothing is rewritten —
  the cancel path applies only to a position one of our own keypresses created

#### Scenario: Typing on a provisional position needs no verdict

- **WHEN** the user types on the blank line an Enter or a Shift+Enter left the caret on
- **THEN** the text becomes a new node or the node above's continuation line purely from
  how the position is separated from its neighbours — the verdict layer is not involved,
  and no rule inspects a blank-line count

#### Scenario: Marker internals never change editing semantics

- **WHEN** the user presses Backspace at a node's content start, whatever marker
  precedes it — a bullet, an ordered number, an ATX heading's `#` run — and whatever
  its indentation width
- **THEN** the edit is recognized as a merge intent, never as a deletion of the
  marker's trailing space
- **AND** the node's KIND is a marker internal like the rest: a heading and a list item
  at their own content starts are recognized alike, and differ only in the verdict the
  recognized merge then receives

#### Scenario: A marker's surplus whitespace is content, and Backspace removes it

- **WHEN** the marker's whitespace run is wider than the one character it needs — `-  a`,
  `- [ ]  bar`, `##  Two` — and the user presses Backspace at the node's content start
- **THEN** the character before the caret is deleted natively, leaving the marker with its
  one space and the node otherwise unchanged; no merge is recognized and no veto is raised
- **AND** the run's inner columns are not places the caret can rest, so the content start
  is the one column the surplus can be removed from, and a second Backspace there — with the
  run down to one character — is the merge intent the scenario above describes

### Requirement: Content-adjacent deletions become merges or vetoes

A deletion expressing "join this node with its content-space neighbor" SHALL be
rewritten to the structural merge of the two nodes when the merge is expressible
under the per-kind algebra, and SHALL be vetoed with the rejection cue when it is
not. The recognized shapes, all cursor-derived and input-agnostic (any gesture
producing the same edit from the same cursor position is enforced identically):

- Backspace with the cursor at a node's first content character — deleting backward
  into chrome (the separator newline, a gap line's newline, or a marker's trailing
  space) — merges that node into its content-space predecessor (the node whose content
  ends nearest above; possibly its parent or a previous sibling's deepest descendant).
  The marker may be of ANY kind the encoding uses: a list bullet or number, or an ATX
  heading's `#` run. A TASK item has TWO such positions, and BOTH SHALL be recognized:
  after its list marker, where Home lands, and after its task marker, where the item's
  own text begins. A position INSIDE a marker SHALL NOT be — inside a task item's
  `[ ]`, or inside a heading's `#` run — those characters are the marker's own, and
  deleting one is ordinary editing that leaves the node's kind for the parse to decide.
  Nor SHALL a content start whose marker run is wider than one character: the deletion
  there removes the run's surplus and is ordinary editing (see the chrome-transparency
  requirement above).
- Delete with the cursor at a node's last content character — deleting forward into
  chrome — merges the node's content-space successor into it. When no successor
  exists, the edit passes natively (trailing whitespace editing, nothing structural
  below).
- A node with no content-space predecessor (the document's first node) vetoes its
  Backspace-merge with the cue rather than passing a chrome-corrupting deletion.

An accepted merge SHALL append the absorbed node's content directly to the end of
the surviving node's content (no continuation-line remnant standing in for the old
gap), consume the intervening gap entirely, re-parent the absorbed node's children
per the algebra, and form one undo step. The resulting cursor SHALL land at the
JOIN point — immediately after the surviving node's own original last line of
content, before the absorbed content now appended there — not at the merged node's
start, so that a follow-up keystroke continues naturally from where the user was
editing.

#### Scenario: Cursor lands at the join point, not the merged node's start

- **WHEN** a merge succeeds (any of the scenarios below)
- **THEN** the cursor sits exactly between the surviving node's original last
  character and the first character of the absorbed content — a follow-up
  keystroke inserts there, not at the merged node's first line

#### Scenario: Paragraph joins across a gap in one keystroke

- **WHEN** the cursor is at the first character of a paragraph separated from the
  previous paragraph by a blank line and the user presses Backspace
- **THEN** the two paragraphs merge into one node with the second's text appended
  directly after the first's, the gap gone, as a single structural edit

#### Scenario: List item merges into its parent paragraph

- **WHEN** the cursor is at the content start of the first list item under a
  paragraph (after the `- ` marker) and the user presses Backspace
- **THEN** the item's text is appended to the paragraph's text, the item's children
  re-parent under the merged node, and no marker fragment is left behind

#### Scenario: Structure-corrupting merge is vetoed

- **WHEN** the user presses Backspace at the first character of a heading (a merge
  that would absorb the heading and destroy its section's anchor)
- **THEN** the document is unchanged and the rejection cue is shown
- **AND** this holds at the heading's own content column, immediately after its `#`
  run and the space that follows — not only at the start of its line — so the heading
  keeps its marker, its section keeps its anchor, and its children keep their parent

#### Scenario: A heading with no predecessor vetoes rather than deleting its section

- **WHEN** the cursor sits at the content start of a heading that is the document's
  first node and the user presses Backspace
- **THEN** the document is unchanged and the rejection cue is shown — the keypress is
  never widened into a deletion of the heading, its section, or the document

#### Scenario: Editing a heading's own marker characters stays ordinary

- **WHEN** the cursor sits inside a heading's `#` run — between two `#` characters, or
  immediately after the first of several — and the user presses Backspace
- **THEN** the character is deleted natively, the heading's level changes as the parse
  reads it, and no merge is recognized and no veto is raised

#### Scenario: Backspace where a task item's text begins merges it

- **WHEN** the cursor sits immediately after `- [ ] ` on `- [ ] bar`, below `- [x] foo`, and
  Backspace is pressed
- **THEN** the two items become `- [x] foobar` in one undo step, with the cursor at the join
  point — not a character deletion leaving a broken `- [ ]bar` and two nodes

#### Scenario: Both of a task item's content-start positions behave alike

- **WHEN** Backspace is pressed at either the position after `- ` or the position after
  `- [ ] ` on the same task item
- **THEN** both are recognized as the same merge intent and produce the same result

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

### Requirement: Vetoed edits leave no trace and surface a cue
A `veto` verdict SHALL leave the document byte-identical, SHALL add no undo-history
entry, and SHALL surface the existing transient rejection cue naming the reason. The
cue SHALL NOT be emitted from inside the transaction filter itself.

#### Scenario: Veto is invisible to history
- **WHEN** a vetoed Backspace is followed by undo
- **THEN** the undo reverts the last *accepted* edit — the veto contributed no
  history entry

### Requirement: Rewritten edits are single, faithful undo steps
Each rewritten edit SHALL dispatch as one transaction carrying a plugin-own
`userEvent`, forming exactly one undo step whose undo restores the pre-edit buffer
byte-identically, and SHALL NOT be re-processed by the funnel (no rewrite loops).

#### Scenario: Undo after a structural deletion
- **WHEN** the user deletes an escalated selection (rewritten to a subtree deletion)
  and presses undo
- **THEN** the buffer is byte-identical to its state before the deletion, in one step

### Requirement: Enforcement meets the latency budget on the enforced path
Verdict computation and rewrite construction SHALL stay within budget (≤ 3 ms
median, ≤ 8 ms p95 per transaction on a ~2000-line note), measured by the stats
surface's per-verdict timings on real boundary-crossing edits. The median is
looser than transaction-classification's own ≤ 1 ms (D7): this path does real
tree surgery (parse/encode/structural ops) on top of classification, not just a
shape check, and CI's shared runners measured 1.3-2 ms medians here even where
the classification-only path stayed under 1 ms in the same runs.

#### Scenario: Enforced-path timings recorded
- **WHEN** the evidence suite drives boundary deletions, merges, and structural
  pastes on the stress note
- **THEN** recorded per-verdict timings satisfy the budget and are written into the
  change documentation

### Requirement: Enforcement is observable and hard-to-automate paths are still verified
The stats surface SHALL count verdicts per class (`pass`/`rewrite`/`veto`) readable
by automated tests, with per-transaction verdict logging behind the existing debug
setting. The find-and-replace panel and HTML5 drag-drop paths — Phase A's known
automation gaps, now enforced paths — SHALL each get a renewed automation attempt
and, where automation remains infeasible, a scripted manual-pass scenario whose
verdict is recorded before the change is archived.

#### Scenario: Verdict counters drive e2e assertions
- **WHEN** an e2e scenario triggers a rewrite
- **THEN** the stats surface shows the incremented `rewrite` count for the expected
  class

#### Scenario: Automation gap is closed or consciously carried
- **WHEN** the change reaches verification and a gap path still cannot be automated
- **THEN** its scripted manual scenario and observed verdict are recorded in the
  change documentation, not silently skipped

### Requirement: Enforcement is bounded by an active zoom scope
While a zoom scope is active (`outline-zoom`), enforcement SHALL take the scope as an input and
SHALL veto — with no document change and with the zoom rejection cue — any edit whose enforced
result would place content outside the zoom root's subtree. Every enforced shape is subject to
it: a merge, a single-range deletion, a multi-range deletion, a type-over and a structural paste.
With no zoom active, nothing here changes: the scope is absent and every verdict is exactly what
it was.

The judgement SHALL be `outline-zoom`'s, applied to the change enforcement would DISPATCH rather
than to the keystroke's own range. A structural paste is rewritten to splice at a node boundary,
so a caret inside the subtree can still produce an insertion outside it; judging the raw range
would pass exactly that case. Enforcement SHALL NOT state a scope rule of its own — one
judgement, two callers.

The zoom veto SHALL be evaluated only where a verdict is already being computed, and SHALL NOT
change which transactions are classified as boundary-crossing. An edit that is never enforced
today — within-node authoring, gap editing, a deletion at a programmatic gap-line caret — is not
enforced while zoomed either. This is a deliberate limit rather than a claim that such an edit
cannot reach the scope: this capability's own "Editing a heading's own marker characters stays
ordinary" scenario keeps a marker edit native and lets the heading's level change as the parse
sees it, and a level change DOES change which nodes the zoom root's subtree contains. What it cannot do is alter content the user
cannot see, so the visible range narrows honestly rather than the document changing behind it.

Where the existing rules ALREADY veto an edit, their reason SHALL be preserved rather than
replaced by the zoom's: a zoom root that is the document's first node still reports the first-node
veto, and a merge that markdown cannot express still reports the inexpressible-merge veto. The
zoom reason is for edits that would otherwise have succeeded.

#### Scenario: A merge into hidden content is vetoed
- **WHEN** the caret sits at the zoom root's first content character, the node above it is hidden
  by the zoom, and the user presses Backspace
- **THEN** the edit is vetoed with the zoom cue, the buffer is byte-identical, and history records
  nothing — the same invisibility every other veto has

#### Scenario: A forward merge that would pull in hidden content is vetoed
- **WHEN** the caret sits at the last content character of the zoom root's last visible node and
  the user presses Delete
- **THEN** the edit is vetoed with the zoom cue and the hidden successor is untouched

#### Scenario: A merge strictly inside the subtree is unaffected
- **WHEN** the caret sits at a direct child's content start and the user presses Backspace,
  merging it into the zoom root
- **THEN** the merge is rewritten and applied exactly as it is with no zoom

#### Scenario: A structural paste is judged by where it splices, not where the caret is
- **WHEN** the same block is pasted at the zoom root's content start and again at the end of the
  root's last visible content line
- **THEN** the first is vetoed with the zoom cue, because the splice rule places it beside the
  root, and the second is applied, because the splice rule places it inside the subtree

#### Scenario: A deletion that absorbs a hidden node is vetoed even though it removes one character
- **WHEN** the caret sits at the end of the zoom root's last visible content line, the hidden
  next node would be merged into it, and the only text removed is the line break between them
- **THEN** the edit is vetoed — the size of the removal is not the question, the disappearance of
  a node from outside the subtree is

#### Scenario: A multi-range deletion with one escaping range is vetoed as a whole
- **WHEN** several ranges each exactly cover whole subtrees and one of them reaches outside the
  zoom root's subtree
- **THEN** no range is applied, matching how a multi-root structural operand is refused as a whole

#### Scenario: An existing veto keeps its own reason
- **WHEN** the zoom root is the document's first node and the user presses Backspace at its
  content start
- **THEN** the first-node veto fires with its own cue, not the zoom cue

#### Scenario: Within-node authoring is still never enforced
- **WHEN** the user types, or edits a gap line, anywhere inside the zoom scope
- **THEN** the transaction is classified and passes exactly as it does with no zoom, with no
  verdict computed for it

### Requirement: A pasted payload's blank lines are written empty
A structural paste, at a caret or over a selection, SHALL write every blank line between the
payload's nodes as an EMPTY line, whatever whitespace the clipboard carried on it. A blank line's
whitespace says nothing in Markdown, and a clipboard writes it in its own unit, so carrying it over
leaves lines of stray spaces or tabs between the pasted nodes that the outline gives no caret
position to clean up.

A whitespace-only line inside a code block or another atom is one of the atom's own lines, not a
blank line between nodes, and SHALL be kept as it is. The note's own blank lines SHALL NOT be
touched by a paste.

#### Scenario: A clipboard's blank line of spaces lands empty
- **WHEN** a list whose blank line holds two spaces is pasted into a tab-indented list
- **THEN** that line lands empty, and the items around it land with tabs

#### Scenario: A blank line in a pasted code block stays
- **WHEN** a list item holding a fenced block with a whitespace-only line in its code is pasted
- **THEN** that line is written as the code had it

#### Scenario: A paste over a selection empties its blank lines too
- **WHEN** a payload with a whitespace-only blank line replaces a selected node
- **THEN** that line lands empty

### Requirement: The blank lines before a pasted attached id are written empty
A structural paste SHALL write the blank lines between a pasted node's own lines and its attached
block id (`document-tree-mapping`) as EMPTY lines, as it writes the blank lines between the
payload's nodes. They are blank lines of the same kind, and their whitespace says no more.

#### Scenario: A clipboard's blank line above an id lands empty
- **WHEN** `- p` with `^idp` attached after a line of two spaces is pasted into a tab-indented
  list
- **THEN** the line between `- p` and `^idp` lands empty, and `^idp` is still attached to `- p`

### Requirement: A rewritten deletion of an ordered item keeps its own numbers
A deletion or merge of an ordered list item SHALL receive the same verdict whether or not
Obsidian's live list renumbering appended new numbers for the items after it to the user's
transaction (`transaction-classification`, "A transaction is judged on the user's own
changes"). When the verdict is a `rewrite`, the numbers the note ends with SHALL
be the ones the structural operation writes (`structural-operations`, "Ordered-run
renumbering"), and no line outside the runs the operation changes SHALL be renumbered. An edit
that passes keeps whatever Obsidian appended, as a native edit does.

#### Scenario: A block deletion of a nested ordered item
- **WHEN** `   2. b` is block-selected in `1. p` / `   1. a` / `   2. b` / `   3. c` /
  `2. q`, with each nested item at three columns, and the user presses Backspace
- **THEN** the note reads `1. p` / `   1. a` / `   2. c` / `2. q`, with no empty line
  where `b` was

#### Scenario: Backspace removes an emptied middle item
- **WHEN** the caret is at the end of `2. a` in `1. p` / `2. a` / `3. q` and the user
  presses Backspace twice
- **THEN** the note reads `1. p` / `2. q` and the caret is at the end of `p`, as it is
  when `2. a` is the last item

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
