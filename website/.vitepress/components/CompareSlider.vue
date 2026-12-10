<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useData, withBase } from 'vitepress';

// Two stills of one note under a divider the reader drags: above the divider
// is `before`, below it `after`. The divider runs across because outline mode
// moves every line sideways and none up or down, so a line reads whole on
// either side of it. The stills come from `website/public/media/shots/` in the
// variant matching the site's colour scheme, swapped after mount as Shot.vue
// does. The range input carries the keyboard and the screen reader; a mouse
// drags anywhere in the frame, a finger drags the handle, so a swipe over the
// frame still scrolls the page.
const props = defineProps<{
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  alt: string;
}>();

const { isDark } = useData();
const mounted = ref(false);
onMounted(() => {
  mounted.value = true;
});
const src = (name: string) =>
  withBase(`/media/shots/${name}-${mounted.value && isDark.value ? 'dark' : 'light'}.png`);

const position = ref(50);
const frame = ref<HTMLElement | null>(null);
const dragging = ref(false);

function moveTo(clientY: number) {
  const box = frame.value?.getBoundingClientRect();
  if (!box || box.height === 0) return;
  position.value = Math.round(Math.min(100, Math.max(0, ((clientY - box.top) / box.height) * 100)));
}
function onDown(e: PointerEvent) {
  const onHandle = (e.target as HTMLElement).closest('.to-compare-handle') !== null;
  if (e.pointerType !== 'mouse' && !onHandle) return;
  e.preventDefault();
  dragging.value = true;
  frame.value?.setPointerCapture(e.pointerId);
  moveTo(e.clientY);
}
function onMove(e: PointerEvent) {
  if (dragging.value) moveTo(e.clientY);
}
function onUp(e: PointerEvent) {
  if (!dragging.value) return;
  dragging.value = false;
  frame.value?.releasePointerCapture(e.pointerId);
}
// The range counts up as the divider rises, so the Up and Down keys move the
// divider the way they point.
const rangeValue = computed({
  get: () => 100 - position.value,
  set: (v: number) => (position.value = 100 - v),
});

const beforeClip = computed(() => `inset(0 0 ${100 - position.value}% 0)`);
const afterClip = computed(() => `inset(${position.value}% 0 0 0)`);
</script>

<template>
  <figure class="to-compare">
    <div
      ref="frame"
      class="to-compare-frame"
      :class="{ 'is-dragging': dragging }"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
    >
      <img class="to-compare-img" :src="src(after)" :alt="alt" width="760" height="800" :style="{ clipPath: afterClip }" />
      <img class="to-compare-img" :src="src(before)" alt="" width="760" height="800" :style="{ clipPath: beforeClip }" />
      <span class="to-compare-tag to-compare-tag-before" :class="{ 'is-hidden': position < 12 }">{{ beforeLabel }}</span>
      <span class="to-compare-tag to-compare-tag-after" :class="{ 'is-hidden': position > 88 }">{{ afterLabel }}</span>
      <div class="to-compare-divider" :style="{ top: `${position}%` }" aria-hidden="true">
        <span class="to-compare-handle">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m7 9 5-5 5 5" />
            <path d="m7 15 5 5 5-5" />
          </svg>
        </span>
      </div>
      <input
        v-model.number="rangeValue"
        class="to-compare-range"
        type="range"
        min="0"
        max="100"
        step="1"
        :aria-label="`Where the note changes from ${beforeLabel} to ${afterLabel}`"
        :aria-valuetext="`${position}% ${beforeLabel}, ${100 - position}% ${afterLabel}`"
      />
    </div>
    <figcaption>Drag the divider: one file, drawn two ways.</figcaption>
  </figure>
</template>
