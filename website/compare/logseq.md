# Compared to Logseq

Logseq is the existence proof and the cautionary tale: it showed that a true outliner can run on markdown files, and in 2026 it moved on from them.

- The file-based app, now called **Logseq OG**, last shipped as 0.10.15 in December 2025, and its makers have said it will keep getting bug and security fixes.
- Development moved to a database-first **Logseq** (2.0 in beta since July 2026, at 2.0.4 in December).
	- Its SQLite store is canonical.
	- Its files, where they exist, are written from the database: an export, and on the desktop a markdown mirror.

::: info Checked December 2026
What we read for this page is listed under [Sources](#sources).
:::

## What Logseq got right

Logseq brought Roam's model to files a person owns, with the keyboard grammar and the linked references done properly.

- **Roam's model, free and local.** For years it was the answer to "Roam, but mine".
	- Block references, embeds, daily journals, and linked references with breadcrumbs and children.
	- All of it on files a person owns, under an open-source licence, with a large plugin ecosystem.
- **Selection and moves by block.** A selection covers blocks; a move takes the subtree; Enter and Tab do what an outliner does.
	- The keyboard grammar is what we aim at.
- **Linked references done properly.** Each reference shown in its tree, grouped by page, filterable.
	- Our backlinks footer is a descendant.

## Where it falls short

The tree was paid for in the files, and the file-based version is no longer developed.

- **The files paid for the tree.** To keep block identity across edits and devices, Logseq OG writes into the note.
	- It writes `id:: <uuid>` the moment a block is referenced, `collapsed:: true` when it is folded, and a bullet on every line.
	- A note opened anywhere else carries that.
	- The request to keep `collapsed::` out of files was closed, and a whole Obsidian plugin exists to clean Logseq artefacts out of shared vaults.
	- Ours keeps identity positional and fold state in plugin data, and writes nothing.
- **Everything is a bullet.** A heading in Logseq is a bullet with a heading property; prose is a bullet.
	- Markdown written elsewhere reads as one flat list.
	- Ours takes headings, paragraphs and lists as they are.
- **The file-based version is over.** Logseq's own team concluded that markdown-as-database, as they had built it, was a dead end.
	- The successor's export is "standard markdown, no block properties", one way.
	- Its desktop beta also keeps a markdown mirror of the graph; we could not confirm that edits to the mirror flow back.
	- Whatever a Logseq DB graph becomes, it is not the files.
- **Sync and data loss.** Sync has been a weak point in both versions.
	- File-based sync had a history of edits not reaching disk.
	- The database beta carries an explicit data-loss warning.
	- Sync is a paid tier with the price unannounced.
	- Obsidian's vault syncs by whatever already syncs a folder.

## What we take from it

We take the most from Logseq, including a lesson learned by watching:

- The whole ambition: a true outliner whose source of truth is markdown a person owns.
- The linked-references design.
- The lesson that node identity must not be bought with metadata in the file.

## What we leave aside

Everything that made a Logseq note more than plain markdown:

- Bullet-only documents.
- Properties as `key:: value` lines in the note.
- Fold state in the file.
- A database behind the files.

## Head to head

| | Logseq OG | Logseq DB | Obsidian + True Outliner |
| --- | --- | --- | --- |
| Notes are plain files | ✓ | export and mirror only | ✓ |
| What the outliner writes into them | `id::`, `collapsed::`, bullets | n/a | nothing |
| Headings and paragraphs as nodes | bullets with properties | bullets with properties | ✓ |
| Subtree moves, selection by node, zoom, fold | ✓ | ✓ | ✓ |
| Backlinks with structure | ✓ | ✓ | ✓ |
| Block references and embeds | ✓, writes `id::` | ✓ | Obsidian's `^id` links |
| Sync | file sync, paid Logseq Sync | paid, unannounced | any folder sync, or Obsidian Sync |
| Status | maintenance only | beta | early preview |
| Licence | AGPL-3.0 | AGPL-3.0 | MPL-2.0 plugin on closed-source Obsidian |

## Switching

A Logseq OG graph is markdown, so it opens in a vault as it is.

- The `id::` and `collapsed::` lines and the property blocks come along, and Obsidian shows them as text.
- Removing them is a find-and-replace or a cleanup plugin.
- After that the notes are ordinary notes, and every one of them is an outline.

## Sources

- Logseq's [releases](https://github.com/logseq/logseq/releases) and [README](https://github.com/logseq/logseq), for the versions, the beta status and the data-loss warning.
- The forum's [Logseq DB changelog](https://discuss.logseq.com/t/logseq-db-changelog/30013) and its [May 2026 update](https://discuss.logseq.com/t/whats-new-with-logseq-db-may-16th-2026/35020), for the markdown mirror.
