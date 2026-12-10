<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useData, withBase } from 'vitepress';
import DemoGallery from './DemoGallery.vue';
import Clip from '../theme/Clip.vue';
import CompareSlider from './CompareSlider.vue';

const logseqFile = `- ## Kitchen renovation
  id:: 6624a82c-3b11-4d44-9d3f-d9c7e8f0a1b3
  collapsed:: true
	- Plan
	  id:: 6624a82c-9a22-4e55-be40-eaf8d9015c2a
		- demolition weekend
		  id:: 6624a82c-7c33-4f66-cf51-f0a9eb126d3b
		- electrics and plumbing
		  id:: 6624a82c-5d44-4077-d062-01baf1237e4c
	- Materials
	  collapsed:: false
		- tile: reclaimed terracotta`;

const ourFile = `# Kitchen renovation

## Plan

1. demolition weekend
2. electrics and plumbing

## Materials

- tile: reclaimed terracotta
- handles: undecided
	- brass ages well`;

// A still from `website/public/media/shots/` in the variant matching the
// site's colour scheme, swapped after mount as Shot.vue does.
const { isDark } = useData();
const mounted = ref(false);
onMounted(() => {
  mounted.value = true;
});
const shot = (name: string) => withBase(`/media/shots/${name}-${mounted.value && isDark.value ? 'dark' : 'light'}.png`);

const REPO = 'laughedelic/obsidian-true-outliner';
const copied = ref(false);
const repoCode = ref<HTMLElement | null>(null);
let copiedTimer = 0;
/** Copies the repository id; where the clipboard is refused, selects it instead. */
async function copyRepo() {
  try {
    await navigator.clipboard.writeText(REPO);
    copied.value = true;
    window.clearTimeout(copiedTimer);
    copiedTimer = window.setTimeout(() => (copied.value = false), 2000);
  } catch {
    const range = document.createRange();
    if (repoCode.value) range.selectNodeContents(repoCode.value);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  }
}
onBeforeUnmount(() => window.clearTimeout(copiedTimer));
</script>

<template>
  <div class="hm">
    <svg class="hm-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="hm-press" x="-5%" y="-10%" width="110%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="noise" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.5" result="mask" />
        <feComposite in="SourceGraphic" in2="mask" operator="in" />
      </filter>
    </svg>

    <section class="hm-hero">
      <div class="container hm-hero-grid">
        <div class="hm-hero-text">
          <h1>A true outliner for notes that stay markdown</h1>
          <p class="lead">Any Obsidian note becomes a tree you move, fold and zoom.</p>
          <div class="hm-actions">
            <a class="hm-btn hm-btn-ink" :href="withBase('/guide/installation')">Install with BRAT</a>
            <a class="hm-btn hm-btn-stock" :href="withBase('/guide/')">Read the guide</a>
          </div>
        </div>
        <div class="hm-hero-stage">
          <div class="hm-sheet hm-hero-sheet">
            <CompareSlider
              before="hero-stock"
              after="hero-outline"
              before-label="Stock Obsidian"
              after-label="Outline mode"
              alt="One note about a kitchen renovation: flat text in stock Obsidian above the divider, and below it the same lines on the outline grid, with a marker per block and guide lines"
            />
          </div>
        </div>
      </div>
    </section>

    <section class="hm-section">
      <div class="container">
        <DemoGallery id="demo" class="hm-gallery" />
      </div>
    </section>

    <section class="hm-section">
      <div class="container">
        <h2 class="hm-head">Two things people think they have to choose between</h2>
        <div class="hm-bento">
          <article class="hm-tile hm-tile-shot">
            <div class="hm-tile-text">
              <h3>A true outliner</h3>
              <p>
                The document is a tree of nodes, and every gesture respects node boundaries. A subtree moves whole. A
                selection covers nodes.
              </p>
            </div>
            <img :src="shot('block-selection')" alt="A list item selected together with its children and the quote under it" width="760" height="800" loading="lazy" />
          </article>
          <article class="hm-tile hm-tile-board">
            <h3>File over app</h3>
            <p>
              Obsidian’s promise is that the notes are plain files that outlive any tool. No database, no export step,
              no format anyone has to migrate off.
            </p>
          </article>
          <article class="hm-tile hm-tile-lead">
            <div class="hm-tile-text">
              <h3>The bet is that the tree is already in the markdown</h3>
              <p>
                Headings nest by level, list items nest by indentation, a paragraph owns the list under it. Read that
                structure, draw it, and make every operation work on it, and the file needs nothing added.
              </p>
            </div>
            <Clip name="outline-toggle" caption="Outline mode off, then on: the same file both times." class="hm-tile-clip" />
          </article>
          <article class="hm-tile hm-tile-fact">
            <h3>Any note</h3>
            <p>Headings, paragraphs, list items, code, tables and callouts are all nodes of one tree. Nothing to convert.</p>
          </article>
          <article class="hm-tile hm-tile-fact">
            <h3>Every operation on the tree</h3>
            <p>A node carries its children; a selection covers whole nodes; a fold follows its node.</p>
          </article>
          <article class="hm-tile hm-tile-fact">
            <h3>Byte for byte</h3>
            <p>Parse a note, write it back: identical. A structural edit changes the lines it moved and nothing else.</p>
          </article>
          <article class="hm-tile hm-tile-fact">
            <h3>Public APIs only</h3>
            <p>Obsidian’s documented editor and plugin APIs, desktop and mobile, any theme.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="hm-section">
      <div class="container hm-show">
        <div class="hm-show-text">
          <h2>One grid for every kind of block</h2>
          <p>
            In outline mode every block steps right per level, whatever its kind. Guide lines run from a parent down
            past its children, a marker in the gutter names each block, and the caret’s place in the tree is
            highlighted as it moves. Switch outline mode off and the note is stock Obsidian.
          </p>
          <p>
            Two readings of markdown make this work and are worth knowing: a list right after a paragraph belongs to
            that paragraph, and one blank line decides whether indented text is a continuation or a child. The guide
            page on the mapping explains both in a minute.
          </p>
          <p class="hm-more"><a :href="withBase('/guide/how-notes-become-outlines')">How a note becomes an outline</a></p>
        </div>
        <figure class="hm-sheet hm-show-shot">
          <div class="hm-crop hm-crop-grid">
            <img :src="shot('guides-markers')" alt="A note with headings, paragraphs and nested lists on one grid, with guide lines and a marker per block" width="760" height="800" loading="lazy" />
          </div>
        </figure>
      </div>
    </section>

    <section class="hm-section">
      <div class="container">
        <div class="hm-head hm-head-split">
          <h2>The markdown you see is the markdown you wrote</h2>
          <p class="lead">
            No identifiers, no fold state, no forced bullets, no metadata block. What the outliner needs to remember,
            such as which nodes are folded, lives in plugin data. The note is what it would have been without the plugin.
          </p>
        </div>
        <div class="hm-files">
          <figure class="hm-sheet hm-file hm-file-theirs">
            <figcaption>Logseq, pages/kitchen.md</figcaption>
            <pre class="fig">{{ logseqFile }}</pre>
          </figure>
          <figure class="hm-sheet hm-file">
            <figcaption>Obsidian with True Outliner, Kitchen renovation.md</figcaption>
            <pre class="fig">{{ ourFile }}</pre>
            <p class="hm-pressed">Nothing added</p>
          </figure>
        </div>
        <dl class="hm-three">
          <div>
            <dt>Diff-friendly</dt>
            <dd>A move is the lines that moved. Sync and version control see an edit, not a rewrite.</dd>
          </div>
          <div>
            <dt>Plugin-friendly</dt>
            <dd>Every other plugin, and every other app, reads the same note. Dataview, templates, publish, all unchanged.</dd>
          </div>
          <div>
            <dt>Leave-friendly</dt>
            <dd>Turn it off, or uninstall it, and there is nothing to clean up. The notes were never anything else.</dd>
          </div>
        </dl>
      </div>
    </section>

    <section class="hm-section">
      <div class="container hm-show hm-show-flip">
        <figure class="hm-sheet hm-show-shot">
          <img :src="shot('backlinks-footer')" alt="The structured backlinks footer below a note, listing references grouped by note, each shown with its ancestors" width="760" height="800" loading="lazy" />
        </figure>
        <div class="hm-show-text">
          <h2>Every reference, in the tree it came from</h2>
          <p>
            Obsidian’s backlinks show a line of context. Below every note in outline mode, True Outliner shows each
            reference with its ancestors above it, the node itself and one level of children, grouped by note,
            sortable, filterable by kind, folder and tag, and one click from the source. It is the bidirectional
            outlining that Roam and Logseq are known for, built on Obsidian’s own link index, with nothing written to
            any note.
          </p>
          <p class="hm-more"><a :href="withBase('/guide/backlinks')">Structured backlinks</a></p>
        </div>
      </div>
    </section>

    <section class="hm-section">
      <div class="container">
        <div class="hm-head">
          <h2>We like their ideas. We do not want their trade-offs</h2>
          <p>
            Roam, Tana and Notion keep the notes in a database. Logseq keeps them in markdown and writes into the files to
            manage them. Obsidian’s outliner plugins add keys to flat text. Each got something right, and the comparison
            pages say what, app by app. The short version is the table.
          </p>
        </div>
        <p class="hm-table-hint">The table scrolls sideways.</p>
        <div class="hm-table-wrap" tabindex="0" role="region" aria-label="True Outliner next to other outliners">
          <table class="hm-table">
            <thead>
              <tr>
                <td></td>
                <th scope="col">Obsidian with True Outliner</th>
                <th scope="col">Obsidian with the Outliner plugin</th>
                <th scope="col">Logseq</th>
                <th scope="col">Workflowy, Roam, Tana</th>
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row">Notes are plain markdown files</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td>with <code>id::</code> and <code>collapsed::</code> lines</td><td>database</td></tr>
              <tr><th scope="row">Nothing written into files for the outliner</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-no"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg><span class="hm-sr">no</span></td><td>n/a</td></tr>
              <tr><th scope="row">Headings and paragraphs are nodes</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td>lists only</td><td>everything is a bullet</td><td>everything is a bullet</td></tr>
              <tr><th scope="row">Subtree moves, wherever the caret is</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td>partial</td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td></tr>
              <tr><th scope="row">Selection snaps to nodes</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-no"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg><span class="hm-sr">no</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td></tr>
              <tr><th scope="row">Zoom, fold, backlinks with structure</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td>zoom via a second plugin</td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td></tr>
              <tr><th scope="row">Drag and drop</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td></tr>
              <tr><th scope="row">Block references and mirrors</th><td>via <code>^id</code> links</td><td>via <code>^id</code> links</td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td></tr>
              <tr><th scope="row">Works with every other Obsidian plugin</th><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-yes"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg><span class="hm-sr">yes</span></td><td class="is-no"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg><span class="hm-sr">no</span></td><td class="is-no"><svg class="hm-mark" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg><span class="hm-sr">no</span></td></tr>
            </tbody>
          </table>
        </div>
        <p class="hm-more"><a :href="withBase('/compare/')">The comparisons, app by app</a></p>
      </div>
    </section>

    <section class="hm-band">
      <div class="container hm-band-grid">
        <div class="hm-band-text">
          <h2>Install</h2>
          <p>
            An early preview, not yet in the community plugin directory. Install it through BRAT from the repository, or by hand from the
            <a href="https://github.com/laughedelic/obsidian-true-outliner/releases/latest">latest release</a>. There is
            nothing to migrate: it is the vault you have.
          </p>
        </div>
        <div class="hm-sheet hm-band-steps">
          <ol class="hm-steps">
            <li>Enable <strong>BRAT</strong> from Community plugins.</li>
            <li>In BRAT’s settings, choose <strong>Add beta plugin</strong>.</li>
            <li>
              Enter
              <span class="hm-copy">
                <code ref="repoCode">{{ REPO }}</code>
                <button type="button" class="hm-copy-btn" :aria-label="copied ? 'Copied' : 'Copy the repository id'" @click="copyRepo">
                  <svg v-if="copied" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
                  <svg v-else viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="14" height="14" rx="2" /><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" /></svg>
                </button>
                <span class="hm-sr" aria-live="polite">{{ copied ? 'Copied' : '' }}</span>
              </span>
              and confirm.
            </li>
            <li>Open any note. Outline mode is on for new tabs.</li>
          </ol>
          <div class="hm-actions">
            <a class="hm-btn hm-btn-ink" :href="withBase('/guide/installation')">Installation details</a>
            <a class="hm-btn hm-btn-stock" :href="withBase('/reference/limitations')">Known limitations</a>
          </div>
        </div>
        <figure class="hm-sheet hm-band-shot">
          <div class="hm-crop hm-crop-phone">
            <img :src="shot('mobile-outline')" alt="A note in outline mode on a phone" width="390" height="844" loading="lazy" />
          </div>
          <figcaption>Desktop and mobile, any theme</figcaption>
        </figure>
      </div>
    </section>

    <footer class="hm-mast">
      <div class="container">
        <p class="hm-wordmark">True Outliner</p>
        <nav class="hm-mast-links" aria-label="Site">
          <a :href="withBase('/guide/')">Guide</a>
          <a :href="withBase('/reference/settings')">Reference</a>
          <a :href="withBase('/compare/')">Compared</a>
          <a href="https://github.com/laughedelic/obsidian-true-outliner/releases">Releases</a>
          <a href="https://github.com/laughedelic/obsidian-true-outliner">GitHub</a>
        </nav>
        <p class="hm-mast-legal">
          Released under the MPL-2.0 License. True Outliner is an independent plugin, not affiliated with Obsidian.
        </p>
      </div>
    </footer>
  </div>
</template>
