import type { ObjectDirective } from 'vue'

/** Micro-interactions of the tohoop apps ("verspielt"). The matching easings live in motion.css. */

const matches = (query: string): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(query).matches

export const prefersReducedMotion = (): boolean => matches('(prefers-reduced-motion: reduce)')

/** Toggle squash: the thumb stretches along its way and settles again. The switch sets the origin to the side it moves to, so it never leaves the track. */
export function squash(el: Element | null | undefined): void {
  if (!el || typeof el.animate !== 'function' || prefersReducedMotion()) return
  el.animate(
    [
      { scale: '1 1' },
      { scale: '1.5 0.72', offset: 0.4 },
      { scale: '0.88 1.08', offset: 0.75 },
      { scale: '1 1' },
    ],
    { duration: 540 },
  )
}

const REACH = 40 // px around the element in which the pointer attracts it
const MAX_SHIFT = 22

const listeners = new WeakMap<HTMLElement, (event: PointerEvent) => void>()

/** v-magnetic: the element leans towards a nearby mouse pointer. Does nothing on touch devices. */
export const vMagnetic: ObjectDirective<HTMLElement> = {
  mounted(el) {
    if (!matches('(hover: hover) and (pointer: fine)') || prefersReducedMotion()) return
    el.style.transition =
      'translate var(--motion-duration) var(--motion-spring), background-color 0.1s, scale 0.1s'
    const onMove = (event: PointerEvent): void => {
      const rect = el.getBoundingClientRect()
      // Measure against the resting place, not the place the element was already pulled to.
      const [x = 0, y = 0] = getComputedStyle(el)
        .translate.split(' ')
        .map((v) => Number.parseFloat(v) || 0)
      const dx = event.clientX - (rect.left - x + rect.width / 2)
      const dy = event.clientY - (rect.top - y + rect.height / 2)
      const near = Math.abs(dx) < rect.width / 2 + REACH && Math.abs(dy) < rect.height / 2 + REACH
      const pull = (d: number): number => Math.max(-MAX_SHIFT, Math.min(MAX_SHIFT, d * 0.45))
      el.style.translate = near ? `${pull(dx)}px ${pull(dy)}px` : ''
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    listeners.set(el, onMove)
  },
  beforeUnmount(el) {
    const onMove = listeners.get(el)
    if (onMove) window.removeEventListener('pointermove', onMove)
  },
}
