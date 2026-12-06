# Compared to Reflect

Reflect was a minimal, fast, end-to-end encrypted notes app around daily notes, backlinks and an AI assistant, with its notes as nested bullets in Reflect's cloud. In 2026 it changed its answer to where the notes live.

- The app its site now leads with, **Reflect Open**, is an open-source rewrite that keeps notes as a folder of markdown files.
- The cloud app is now **Reflect Classic**: still maintained, with an import into the new one, and no longer what the site offers a newcomer.

::: info Checked December 2026
What we read for this page is listed under [Sources](#sources).
:::

## What Reflect got right

Reflect does a small number of things quickly, and its rewrite put the notes where a person can reach them.

- **Speed and restraint.** A small feature set done quickly: daily notes, wiki links, backlinks, search.
- **Files as the source of truth, in the rewrite.** Reflect Open's notes are markdown in a folder, synced through iCloud Drive or Git, with no account needed.
	- Its search index is a database derived from the files, not the other way round.
	- It is the side of the choice Obsidian is on, reached from a cloud product.
- **Open source.** The rewrite is MIT-licensed, free on the Mac, with a subscription for the iPhone and iPad app.

## Where it falls short

It is a notes app, and outlining is not what it is for.

- **Not an outliner.** Neither its site nor its README names folding, zoom, selection by node or block references.
	- Classic's notes are nested bullets, and its outlining ends at indentation.
- **New again.** Reflect Open is in beta, on the Mac first.
	- The iPhone and iPad app is a beta, the Windows and Linux builds are unsigned, and Android is out of scope for now.
- **Classic is still the cloud.** Notes left in Classic are on Reflect's servers.
	- Its markdown export strips the links out of backlinks and tags.

## What we take from it

Two things a minimal product gets right, and one it showed this year:

- A notes tool can be small and fast.
- Backlinks are worth having even in a minimal product.
- A cloud notes app can choose files, which is the choice this plugin is built on.

## What we leave aside

Both are things a vault already settles:

- A hosted store, as in Classic.
- A separate app for a folder of markdown, which Obsidian already is.

## Head to head

| | Reflect Open | Reflect Classic | Obsidian + True Outliner |
| --- | --- | --- | --- |
| Notes are plain files | ✓ | –, JSON backups | ✓ |
| Nodes | not documented | nested bullets | every markdown block |
| Subtree moves | not documented | ✓ | ✓ |
| Selection by node, zoom, fold | not documented | partial | ✓ |
| Backlinks with structure | a list per note | with context | ancestors and children |
| Sync | iCloud Drive or Git | Reflect's cloud, encrypted | any folder sync, or Obsidian Sync |
| Price | free on the Mac; a subscription on iPhone and iPad | $10/mo | free |
| Licence | MIT | closed | MPL-2.0 plugin on closed-source Obsidian |

## Sources

- [reflect.app](https://reflect.app/), for the two products and what each costs.
- Reflect Open's [repository](https://github.com/team-reflect/reflect-open), for where notes are kept, how they sync, the platforms and the licence.
- Classic's price is as third-party listings gave it in December 2026; the site no longer shows one.
