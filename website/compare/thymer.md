# Compared to Thymer

Thymer calls itself the IDE for tasks, notes and planning: an outliner that is also a long-form editor.

- Transclusions, backreferences and queries.
- Split panes and a command palette.
- JavaScript plugins.
- End-to-end encrypted collaboration.
- A two-way "Markdown Mirror" of the workspace on disk.

It is in a private beta behind a waitlist, free while its makers settle the pricing.

::: info Checked December 2026
What we read for this page is listed under [Sources](#sources).
:::

## What Thymer got right

Thymer treats outlining and writing as one surface, and it plans for the day a person leaves.

- **Keyboard first, outliner and document at once.** Thymer treats the outliner and the long-form editor as one surface rather than a mode, which is what this plugin does with headings and paragraphs.
- **An honest eject story.** Few cloud apps say out loud that leaving should be easy.
	- A mirror of the workspace as plain markdown, in two-way sync, with properties in a block at the top of each file.
	- Self-hosting as a single file and an "ejectable" sync server, with self-hosting still marked as coming soon.
- **Plugins and an MCP server from the start.**

## Where it falls short

The plain files follow a store rather than being it, and everything else is new and unfinished.

- **The mirror is a mirror.** The Markdown Mirror shipped in 2026: a folder of markdown that edits flow into and out of.
	- Thymer's own page says to keep Thymer as the source of truth. The workspace is an encrypted store in the cloud, and the folder follows it.
	- What does not survive the round trip is not written down.
	- In a vault the file is the note, with nothing behind it.
- **Beta.** A waitlist, no final price, a licence unstated.
	- The stated intention is free for personal use and about $10 a user a month for teams.
	- Notes in a beta's format wait on that beta.
- **Its own everything.** A new editor, a new sync, a new plugin system, all to be rebuilt to Obsidian's level.

## What we take from it

Two convictions:

- A keyboard-driven outliner and a writing editor are one tool.
- The plain-files story is table stakes, not a feature.

## What we leave aside

A store with a mirror. Obsidian's vault is already the mirror, with nothing behind it.

## Head to head

| | Thymer | Obsidian + True Outliner |
| --- | --- | --- |
| Notes are plain files | a two-way mirror of a cloud workspace | ✓ |
| Nodes | blocks and outline items | every markdown block |
| Subtree moves, selection by node, zoom, fold | ✓ | ✓ |
| Transclusion | ✓ | Obsidian's embeds |
| Backlinks with structure | ✓ | ✓ |
| Collaboration | ✓, encrypted | not built in; Obsidian Sync or a shared folder |
| Plugins | JavaScript | Obsidian's 4,000+ |
| Status | private beta | early preview |

## Sources

- Thymer's [site](https://thymer.com/) and [documentation](https://thymer.com/docs/), for the beta, the pricing intentions and self-hosting.
- Its page on the [Markdown Mirror](https://thymer.com/markdown-mirror).
