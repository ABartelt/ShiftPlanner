<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * Background that glides to the active entry of a tab bar. Put it as the first child into a `relative isolate`
 * container and keep the entries themselves transparent; the pill finds the active one on its own.
 */
const props = withDefaults(defineProps<{ selector?: string }>(), {
  selector: '[aria-selected="true"], [aria-pressed="true"], [data-state="active"], .is-active',
})

const pill = ref<HTMLElement | null>(null)
let mutations: MutationObserver | null = null
let sizes: ResizeObserver | null = null
let current: HTMLElement | null = null

function place(glide: boolean): void {
  const el = pill.value
  const active = el?.parentElement?.querySelector<HTMLElement>(props.selector) ?? null
  if (!el) return
  // Coming from nowhere (first render, no active entry before) the pill just appears.
  const jump = !glide || current === null
  current = active
  el.style.opacity = active ? '1' : '0'
  if (!active) return
  if (jump) el.style.transition = 'none'
  el.style.width = `${active.offsetWidth}px`
  el.style.height = `${active.offsetHeight}px`
  el.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px)`
  if (jump) {
    void el.offsetWidth // apply the position before transitions are back on
    el.style.transition = ''
  }
}

onMounted(() => {
  const parent = pill.value?.parentElement
  if (!parent) return
  place(false)
  mutations = new MutationObserver((records) => {
    if (records.some((r) => r.target !== pill.value)) place(true)
  })
  mutations.observe(parent, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'aria-selected', 'aria-pressed', 'data-state'],
  })
  if (typeof ResizeObserver === 'function') {
    sizes = new ResizeObserver(() => place(false))
    sizes.observe(parent)
  }
})
onBeforeUnmount(() => {
  mutations?.disconnect()
  sizes?.disconnect()
})
</script>

<template>
  <span ref="pill" class="glide-pill" aria-hidden="true"><slot /></span>
</template>

<style scoped>
.glide-pill {
  position: absolute;
  top: 0;
  left: 0;
  z-index: -1;
  opacity: 0;
  pointer-events: none;
  transition:
    transform var(--motion-duration) var(--motion-spring),
    width var(--motion-duration) var(--motion-spring),
    height var(--motion-duration) var(--motion-spring);
}
@media (prefers-reduced-motion: reduce) {
  .glide-pill {
    transition: none;
  }
}
</style>
