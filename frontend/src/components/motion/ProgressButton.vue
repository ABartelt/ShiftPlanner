<script setup lang="ts">
/**
 * Primary button that turns into a progress bar while `busy` and into a check mark on `success`. Pass the app's
 * own button classes; the pink ground is drawn here. Without `progress` (0–1) the bar creeps towards the end,
 * because the server does not report how far it is.
 */
withDefaults(
  defineProps<{
    busy?: boolean
    success?: boolean
    progress?: number | null
    busyLabel: string
    successLabel?: string
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  {
    busy: false,
    success: false,
    progress: null,
    successLabel: '',
    type: 'button',
    disabled: false,
  },
)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || busy"
    :aria-busy="busy || undefined"
    class="progress-button"
    :class="{ 'is-busy': busy, 'is-success': success && !busy }"
  >
    <span class="ground" aria-hidden="true">
      <span
        v-if="busy"
        class="fill"
        :class="{ creeping: progress === null }"
        :style="progress === null ? undefined : { transform: `scaleX(${progress})` }"
      />
      <svg v-if="success && !busy" viewBox="0 0 24 24" class="check">
        <path d="m5 12 5 5L20 7" />
      </svg>
    </span>
    <span class="label"><slot /></span>
    <span class="status" role="status">{{ busy ? busyLabel : success ? successLabel : '' }}</span>
  </button>
</template>

<style scoped>
.progress-button {
  position: relative;
  isolation: isolate;
  background: transparent;
}
.progress-button.is-busy,
.progress-button.is-success {
  opacity: 1;
}
.ground {
  position: absolute;
  z-index: -1;
  top: 0;
  left: 50%;
  width: 100%;
  height: 100%;
  overflow: hidden;
  border-radius: inherit;
  background: var(--primary);
  transform: translateX(-50%);
  transition:
    top var(--motion-duration) cubic-bezier(0.3, 1.35, 0.5, 1),
    width var(--motion-duration) cubic-bezier(0.3, 1.35, 0.5, 1),
    height var(--motion-duration) cubic-bezier(0.3, 1.35, 0.5, 1),
    background-color 0.15s;
}
.progress-button:hover:not(:disabled) .ground {
  background: color-mix(in oklab, var(--primary) 90%, transparent);
}
.is-busy .ground {
  top: 18%;
  height: 8px;
  background: var(--surface-raised);
}
.is-success .ground,
.progress-button.is-success:hover:not(:disabled) .ground {
  width: 2.75rem;
  border-radius: 999px;
  background: var(--status-green);
}
.label {
  display: inline-flex;
  align-items: center;
  gap: inherit;
  transition: opacity 0.12s;
}
.is-busy .label,
.is-success .label {
  opacity: 0;
}
.status {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  overflow: hidden;
  color: var(--foreground);
  font-size: 0.75rem;
  line-height: 1.3;
  text-overflow: ellipsis;
  opacity: 0;
}
.is-busy .status {
  opacity: 1;
}
.fill {
  position: absolute;
  inset: 0;
  background: var(--primary-ink);
  transform-origin: left;
  transition: transform 0.3s ease-out;
}
.creeping {
  animation: creep 12s cubic-bezier(0.1, 0.7, 0.3, 1) forwards;
}
.check {
  position: absolute;
  inset: 0;
  width: 1.25rem;
  height: 1.25rem;
  margin: auto;
  fill: none;
  stroke: var(--background);
  stroke-width: 2.5;
  animation: pop var(--motion-duration) var(--motion-spring);
}
@keyframes creep {
  from {
    transform: scaleX(0);
  }
  to {
    transform: scaleX(0.94);
  }
}
@keyframes pop {
  from {
    transform: scale(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ground,
  .label,
  .fill {
    transition: none;
  }
  .check {
    animation: none;
  }
}
</style>
