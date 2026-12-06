# Compared to outl

outl is the app whose stance is closest to ours: an open-source outliner in which plain markdown is the source of truth and nothing is written into the files to keep the tree.

- Its identifiers live in a sidecar next to each note.
- A tree CRDT syncs devices peer to peer.
- An MCP server hands the notes to a language model.

It is in beta, at 0.13 in December 2026: terminal-first, with desktop clients for macOS, Windows and Linux and mobile clients in beta.

::: info Checked December 2026
What we read for this page is listed under [Sources](#sources).
:::

## What outl got right

outl keeps the note clean and says plainly what it guarantees.

- **The markdown seen is the markdown written.** No `id::` lines, no HTML comments, no front matter added for the app's sake.
	- Block identity lives in a `.outl` sidecar file and is re-attached after outside edits by matching content.
	- It is the same instinct this plugin runs on.
- **Sync with guarantees.** A tree CRDT with the properties written down: same operations, same tree, in any order, without silent loss.
	- Peer to peer, no account.
- **Fold state out of the file.** Folds live in the operation log, not in the note.
- **Honest comparison pages.** Its "vs" pages say what Roam, Logseq and Obsidian got right before saying what they did not.
	- This section is written in the same spirit.

## Where it falls short

Its tree is bullets only, and it is a new app rather than a view inside one.

- **Everything is a bullet.** outl's format is an unordered list; headings and paragraphs are not nodes.
	- A heading or a free paragraph in a note is kept as it is, with a parser warning.
	- An Obsidian vault of ordinary notes, with sections and prose, does not fit its tree.
	- Ours takes every block as the markdown says it nests.
- **Its own app.** outl is a new editor, TUI first, with a GUI and mobile clients in beta.
	- Everything Obsidian already has, links, search, properties, canvas, four thousand plugins, would be rebuilt or done without.
	- Ours is a view inside the editor people already use.
- **Sidecars and references.** The `.outl` file beside each note and the `((blk-…))` reference syntax are outl-specific.
	- The markdown is clean, the folder is not quite.
- **Early.** A small project with one maintainer and a beta on every platform.

## What we take from it

We take outl's position whole, and two of its practices:

- The stance, stated as plainly as outl states it: the markdown is the note, and the outliner adds nothing to it.
- The fold-state-out-of-the-file rule.
- The comparison format.

## What we leave aside

What Obsidian or positional identity already covers:

- A separate app.
- Sidecar files.
	- Our identity is positional and needs no file at all.
- Peer-to-peer sync.
	- A vault syncs by whatever syncs a folder, and Obsidian Sync exists for those who want it.

## Head to head

| | outl | Obsidian + True Outliner |
| --- | --- | --- |
| Notes are plain files | ✓ | ✓ |
| What the outliner writes | a `.outl` sidecar per note | nothing |
| Nodes | bullets | every markdown block |
| Subtree moves, zoom, fold, backlinks with context | ✓ | ✓ |
| Selection by node | partial: a visual mode in the terminal client | ✓ |
| Block references and embeds | `((blk-id))`, `!((blk-id))` | Obsidian's `^id` links and embeds |
| Sync | peer-to-peer CRDT | any folder sync, or Obsidian Sync |
| Platforms | TUI; desktop on macOS, Windows, Linux; iOS and Android in beta | everywhere Obsidian runs |
| Licence | MIT | MPL-2.0 plugin on closed-source Obsidian |

## Using both

An outl workspace is a folder of markdown, and so is a vault.

- outl reads a vault as bullet lists.
- True Outliner reads an outl workspace as notes whose lists are outlines and whose sidecars are extra files.
- The two are not in conflict on disk, only in which one holds the keyboard.

## Sources

- [outl.app](https://outl.app/) and the [repository](https://github.com/outlmd/outl), with its [client notes](https://github.com/outlmd/outl/blob/main/docs/clients.md) and [releases](https://github.com/outlmd/outl/releases).
