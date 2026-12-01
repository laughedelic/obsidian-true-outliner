# Mobile

True Outliner runs on Obsidian for iOS and Android with the same features as on the desktop. Every behaviour in this guide holds on a phone or tablet; the differences below are about the surface, not the outline.

## What is different on a phone

- **The ribbon icon is the mode indicator.** There is no status bar on mobile, so the list-tree icon in the ribbon carries the on/off state.
	- It is the quickest way to toggle outline mode.
	- The command palette works as usual.
- **Narrower steps by default.** With **Outline width** on *Auto*, one level steps by the Compact width on a phone or tablet, where every bit of horizontal space matters, and by the Roomy width on a desktop. Pick a fixed width to use the same step everywhere.
- **Tap a marker to zoom.** Tapping a heading's or paragraph's marker, or a list item's bullet, zooms into that node, the same as a click on the desktop.
- **No dragging by touch.** A finger on a mark zooms or scrolls and never picks the node up; [drag and drop](./structural-editing#drag-and-drop) needs a mouse, trackpad or pen. On a phone the marks sit too close together to land a finger on one, and the finger hides the place it aims at.
- **The backlinks footer adapts.** Its header shrinks to *Backlinks* with the two counts, and the filter row wraps, when the footer is narrow.
- **Structural keys need a keyboard that has them.**
	- Tab, Shift+Tab, Shift+Enter and Mod+Shift+Arrow are available with an external keyboard.
	- From the on-screen keyboard, use the commands: **Indent node**, **Outdent node**, **Move node up**, **Move node down**, **Zoom in to node**, all available from Obsidian's mobile toolbar once added to it under Settings → Toolbar.

<Shot name="mobile-outline" width="360" alt="A note in outline mode on a phone-sized screen" caption="The same note on a phone: the Compact step keeps the grid readable at 390 pixels wide." />

## Tablets

A tablet is treated like a phone for the default outline width, and like a desktop for everything else.

## Testing

Every feature is exercised in an automated mobile run on each change, alongside the desktop run, so the two do not drift apart.
