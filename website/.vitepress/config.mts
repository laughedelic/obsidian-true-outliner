import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';

// Served from GitHub Pages under the repository path, so every internal link
// and asset URL has to carry the base. The deploy workflow builds with the
// same value, and `vitepress dev` serves the site at it too.
export default defineConfig({
  vite: {
    resolve: {
      alias: {
        // The live demos import the plugin's editor extensions straight from
        // `src/`, which import `obsidian`; the shim stands in for the few
        // symbols they reach.
        obsidian: fileURLToPath(new URL('../demo/obsidian-shim.ts', import.meta.url)),
      },
    },
    ssr: {
      // The editor extensions are bundled for the browser only; the shim
      // touches `Element.prototype` at import time.
      noExternal: ['@codemirror/state', '@codemirror/view', '@codemirror/commands', '@codemirror/language'],
    },
  },
  title: 'True Outliner',
  description: 'A true outliner for Obsidian — any note, plain markdown, structure that cannot break.',
  base: '/obsidian-true-outliner/',
  lang: 'en-US',
  cleanUrls: true,
  lastUpdated: false,
  head: [
    ['link', { rel: 'icon', href: '/obsidian-true-outliner/favicon.svg', type: 'image/svg+xml' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400&display=swap' }],
    ['link', { rel: 'preconnect', href: 'https://api.fontshare.com' }],
    ['link', { rel: 'preconnect', href: 'https://cdn.fontshare.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap' }],
  ],
  themeConfig: {
    logo: '/favicon.svg',
    nav: [
      { text: 'Guide', link: '/guide/', activeMatch: '^/guide/' },
      { text: 'Reference', link: '/reference/settings', activeMatch: '^/reference/' },
      { text: 'Compared', link: '/compare/', activeMatch: '^/compare/' },
      { text: 'Releases', link: 'https://github.com/laughedelic/obsidian-true-outliner/releases' },
    ],
    sidebar: {
      '/': [
        {
          text: 'Guide',
          items: [
            { text: 'Introduction', link: '/guide/' },
            {
              text: 'Start',
              items: [
                { text: 'Installation', link: '/guide/installation' },
                { text: 'Getting started', link: '/guide/getting-started' },
              ],
            },
            {
              text: 'The outline',
              items: [
                { text: 'How a note becomes an outline', link: '/guide/how-notes-become-outlines' },
                { text: 'Outline mode', link: '/guide/outline-mode' },
                { text: 'Appearance', link: '/guide/appearance' },
              ],
            },
            {
              text: 'Editing',
              items: [
                { text: 'Structural editing', link: '/guide/structural-editing' },
                { text: 'Selection and the caret', link: '/guide/selection-and-caret' },
              ],
            },
            {
              text: 'Finding the way',
              items: [
                { text: 'Folding', link: '/guide/folding' },
                { text: 'Zoom', link: '/guide/zoom' },
                { text: 'Structured backlinks', link: '/guide/backlinks' },
              ],
            },
            { text: 'Mobile', link: '/guide/mobile' },
          ],
        },
        {
          text: 'Compared to',
          items: [
            { text: 'Where we stand', link: '/compare/' },
            { text: 'At a glance', link: '/compare/at-a-glance' },
            { text: "Obsidian's outliner plugins", link: '/compare/obsidian-plugins' },
            {
              text: 'Outliners',
              items: [
                { text: 'Logseq', link: '/compare/logseq' },
                { text: 'Workflowy and Dynalist', link: '/compare/workflowy' },
                { text: 'Roam Research', link: '/compare/roam' },
                { text: 'Tana', link: '/compare/tana' },
                { text: 'outl', link: '/compare/outl' },
                { text: 'Orca Note', link: '/compare/orca-note' },
                { text: 'Thymer', link: '/compare/thymer' },
                { text: 'Org-mode', link: '/compare/org-mode' },
              ],
            },
            {
              text: 'Note apps',
              items: [
                { text: 'Notion', link: '/compare/notion' },
                { text: 'Capacities', link: '/compare/capacities' },
                { text: 'Anytype', link: '/compare/anytype' },
                { text: 'Reflect', link: '/compare/reflect' },
              ],
            },
          ],
        },
        {
          text: 'Reference',
          items: [
            { text: 'Settings', link: '/reference/settings' },
            { text: 'Commands and keys', link: '/reference/commands-and-keys' },
            { text: 'CSS variables', link: '/reference/css-variables' },
            { text: 'Known limitations', link: '/reference/limitations' },
          ],
        },
      ],
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/laughedelic/obsidian-true-outliner' }],
    search: { provider: 'local' },
    footer: {
      message: 'Released under the MPL-2.0 License.',
      copyright: 'True Outliner is an independent plugin, not affiliated with Obsidian.',
    },
    outline: { level: [2, 3] },
  },
});
