# Structural editing

In outline mode the keys that reshape a note act on **nodes**.

- A node and everything under it moves as one unit.
- A split produces two well-formed nodes.
- An edit that would break the tree is either rewritten into the well-formed equivalent or refused.
- Every operation is one undo step, however many lines it touched. Undo restores the note and the caret together.

This page lists the rules. The [mapping page](./how-notes-become-outlines) explains why they are what they are.

## Indent and outdent

| Key | Command | Action |
| --- | --- | --- |
| **Tab** | Indent node | Move the node one level deeper |
| **Shift+Tab** | Outdent node | Move the node one level shallower |

The node is the one the caret is in, or every node covered by a [block selection](./selection-and-caret). Its whole subtree travels with it.

<Clip name="indent-outdent" caption="Shift+Tab makes the item a sibling of its former parent; Tab makes it the last child of the item above." />

What the keys do depends on the node's kind.

- **Headings change level.**
	- Tab on `## Budget` makes it `### Budget`, and every heading inside the section shifts one level too; the tree re-derives from the new levels.
	- Shift+Tab does the reverse.
	- A heading first consumes a skipped level before it leaves its parent: `### Monday` under `# Log` becomes `## Monday`, still inside `Log`.
	- Tab is refused at level 6 and Shift+Tab at level 1.
- **Everything else moves between parents.**
	- **Tab** makes the node the last child of its previous sibling.
		- With no previous sibling there is nowhere to go and the key is refused (*Nothing above to indent under*).
	- **Shift+Tab** makes the node the next sibling of its former parent.
		- Any siblings that followed it under that parent become its own trailing children, because that is the only place markdown can put them.
		- At the top level the key is refused (*Already at the top level*).

A moved node takes the encoding of its new neighbours.

- A paragraph indented under a paragraph becomes a list item.
- An item outdented to sit among paragraphs becomes a paragraph.
- An item that lands in a `1.` list is numbered for its place.
- Indentation is copied from the siblings at the destination, so a tab-indented note stays tab-indented and a space-indented one stays space-indented.
	- Where there is nothing to copy from, Tab and Shift+Tab use Obsidian's **Indent using tabs** editor setting.

Two placements have no markdown encoding and are refused with *Markdown can't express that nesting here*.

- Nesting something under an atom: a code block, table, callout, quote or `---`.
- Any move that would leave a list item directly after a paragraph at section level, which markdown would read as the paragraph adopting it.

## Move up and down

| Key | Command | Action |
| --- | --- | --- |
| **Mod+Shift+ArrowUp** | Move node up | Swap with the previous sibling |
| **Mod+Shift+ArrowDown** | Move node down | Swap with the next sibling |

A move swaps the node, subtree included, with its neighbour at the same level.

- Nothing changes level and nothing is re-encoded, except that a run of ordered items is renumbered.
- Heading sections swap whole.

<Clip name="move-node" caption="An item with children moves up past two siblings and back down, children in tow." />

Three kinds of swap are refused.

- With no neighbour to swap with: *Nothing above to move past*, *Nothing below to move past*.
- A swap that would leave a section-level list item directly after a paragraph: *Markdown would nest that under the paragraph instead*. This holds whether it is the moved node or the displaced one that would end up there.
- Headings only swap with headings of the same level: *Sections only swap with same-level sections*.

These two commands ship with default hotkeys, matching the Outliner plugin and Logseq. Rebind or remove them under Settings → Hotkeys.

## Drag and drop

A node can be picked up by its mark and dropped anywhere the outline can hold it.

- **Press a mark and move.** The mark is the gutter icon of a heading or paragraph, a list item's bullet or number, or a task's checkbox.
	- The pointer turns into a grab cursor over a mark that can be dragged.
	- A press that does not move is still the click it always was: a marker zooms, a checkbox toggles.
	- A press with a modifier key held is left alone.
- **What travels is the selection.** Pressing a mark inside a [block selection](./selection-and-caret) drags everything the selection covers. Pressing any other mark drags that node, subtree included, and selects it first, so what is in flight is always what is drawn as selected.
- **Up and down picks the place, left and right picks the depth.** Between two nodes the pointer's horizontal position chooses how deep the run lands, from a sibling of the node below up to a child of the deepest node above that can hold one.
	- Only places markdown can express are offered. The pointer simply names no destination where the drop has nowhere legal to go.
	- A heading can also be dropped shallower, to close the section it lands in and stand beside its parent.
- **The preview is the result.** A line marks the landing place, starting at the column the run will sit at, with the mark it will have there and, for more than one node, how many are in flight.
	- A heading dropped into a list shows the bullet it will become.
	- Where a dropped heading takes the following siblings into its new section, those rows are drawn where they will end up.
	- The note does not change until the release.
- **A drop is one structural operation.** It is one undo step, the moved run is re-encoded for its destination the way [indent and outdent](#indent-and-outdent) re-encode, folds travel with their nodes, and the moved run stays selected.
- **Changing one's mind is free.** Escape, or a release where no destination is shown, cancels: the note is untouched and nothing goes on the undo stack. Dropping a run back on its own place does the same.
- **Long notes scroll.** Holding the pointer near the top or bottom edge scrolls the note while dragging.
- **Folds and zoom are respected.** A drop on a folded node lands as its last child and unfolds it, and inside a [zoom](./zoom) only places within the zoomed view are offered.

Dragging works with a mouse, a trackpad or a pen. On a phone or tablet a touch on a mark is still the tap that zooms; see [Mobile](./mobile).

## Enter

Enter splits the node at the caret. Where the two halves land depends on where the caret is.

- **At the end of the content** → an empty position below.
	- If the node has children, the new position is inside the node, before its first child; otherwise it is the node's next sibling.
	- Enter at the end of a heading therefore opens a place for the section's first paragraph.
	- At the end of a heading whose children are list items it creates an empty first item.
- **At the start of the content**, including anywhere inside the marker → an empty position **above**, of the same kind.
	- The original keeps its children and its level.
	- Enter before `# Hello` gives an empty `# ` line above an untouched `# Hello`; the title is never demoted into a paragraph.
- **In the middle** → the text after the caret becomes a new node.
	- If the node has children, the new node is its first child; otherwise it is the next sibling of the same kind.
	- On a heading the remainder becomes the heading's first child, as a paragraph.

Three details hold for every split.

- Whitespace right after the split point is dropped.
- Splitting a task item carries the task box to the new item, unchecked.
- Splitting an ordered item renumbers the run.

<Clip name="enter-split" caption="Enter mid-item splits an ordered item and renumbers the run; Enter at the end opens an empty item to type into." />

Where the new empty node can be written as markdown, it is: an empty `- ` item in the list's own style, an empty `# ` heading.

- An empty paragraph has no markdown of its own, so there the caret lands on a blank line that is drawn as the paragraph it will become.
	- Typing creates it.
	- Moving away, or pressing Backspace or Delete, removes the blank line again as if Enter had never been pressed.
- No stray blank lines are left behind.

Three cases behave differently.

- **An empty list item** does not pile up blank bullets: Enter on an item with no text outdents it, exactly as Shift+Tab would.
	- When it cannot outdent, because it is at the top level or directly under a heading, the marker is removed and the line becomes an empty paragraph.
	- `- [ ]` with nothing after it counts as empty.
	- An empty item that has children and cannot outdent is refused rather than orphaning them.
- **Inside an atom**, Enter does what stock Obsidian does: a new line inside the code block, table or callout.
	- On a `---` line it is refused (*This block can't be split here*).
- **With a selection**, Enter first deletes it, character by character within one node or whole subtrees for a block selection, then splits at the caret.

## Shift+Enter

Shift+Enter continues the node instead of splitting it.

- **In a paragraph or item** it starts a new line inside the same node, indented to the item's content column so the tree reads it as a continuation and not as a child.
- **On a heading** it inserts a new sibling heading of the same level below the section, carrying whatever text followed the caret.
	- It is the way to add the next section without leaving the current one's title.

## Editing across node boundaries

Ordinary typing inside a node is never touched: a `# ` typed at the start of a paragraph makes it a heading, a `- ` deleted from an item makes it a paragraph.

The plugin only steps in when a single edit reaches across a boundary, and then it does one of three things.

- **Deleting across nodes deletes whole subtrees.** A deletion whose range crosses a boundary, or exactly covers one or more nodes, removes every covered node together with its children and the blank lines it owns.
	- Text typed over such a selection is inserted where the deletion happened.
	- The caret lands at the end of the node above.
- **Backspace and Delete at the edge of a node merge.**
	- Backspace with the caret at the first character of a node's content joins the node onto the end of the nearest content above, even across a blank line, in one keystroke; the joined node's children are re-parented.
	- Delete at the last character pulls the next node's content up.
	- The caret lands at the join, so typing continues where the two texts meet.
	- Where the two kinds cannot be joined, the key is refused.
		- *These blocks can't be joined into one*
		- *Joining here would leave a node's children without a parent*
		- *Nothing here to join with*, at the very top of the note
	- Backspace inside a marker (inside a heading's `#` run, inside a task's `[ ]`) is ordinary editing and is left alone.
- **Pastes with structure land on a boundary.** Pasting or dropping text that parses as more than one block, or as one block with children, splices the parsed subtrees at the nearest node boundary.
	- They are re-indented to a valid depth there, keeping their own relative nesting.
	- Pasting a single childless block or plain lines mid-paragraph is untouched.
	- Pasting onto an empty node replaces it.
	- Pasting text that cannot be expressed at the target, for example blocks inside a table, is refused (*Markdown can't express that content here*).

<Clip name="merge-backspace" caption="Backspace at the first character of a paragraph joins it onto the paragraph above, across the blank line; the same for an item after a gap." />

Refused and rewritten edits differ in what they leave behind.

- A refused edit leaves the document exactly as it was, adds nothing to the undo history, and shows the cue for a moment.
- A rewritten edit is one undo step that restores the original bytes.

## Cues

A refused operation shows a short notice for about a second and a half and changes nothing.

- One cue is shown per operation, not one per node, even when a block selection covers many.
- The full list of cues is in [Commands and keys](../reference/commands-and-keys#cues).

## Inside a zoom

While [zoomed in](./zoom), every operation is confined to the visible subtree. A split, move, indent or paste whose result would land outside it is refused with *That would move it outside the zoomed view*.
