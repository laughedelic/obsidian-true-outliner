import DefaultTheme from 'vitepress/theme';
import type { Theme } from 'vitepress';
import Clip from './Clip.vue';
import Shot from './Shot.vue';
import Landing from '../components/Landing.vue';
import DemoGallery from '../components/DemoGallery.vue';
import Layout from './Layout.vue';
import TryOutline from './outline/TryOutline.vue';
import './media.css';
import './outline/outline.css';
import './custom.css';
import './hallmark/landing.css';

// The default theme plus the site's own components: `Clip` and `Shot` for the
// media captured from real Obsidian by `website/capture/` (raw `<video>` and
// `<img>` markup in markdown is served from the site root, not from `base`,
// and these resolve it), `TryOutline` for a page's invitation to switch the
// docs to their outline view, and the front page with its demo player.
export default {
  extends: DefaultTheme,
  // The default layout with the outline view in front of every docs page.
  Layout,
  enhanceApp({ app }) {
    app.component('Clip', Clip);
    app.component('Shot', Shot);
    app.component('Landing', Landing);
    app.component('DemoGallery', DemoGallery);
    app.component('TryOutline', TryOutline);
  },
} satisfies Theme;
