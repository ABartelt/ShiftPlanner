<script setup lang="ts">
import type { TabsListProps } from 'reka-ui'
import type { HTMLAttributes } from 'vue'
import { reactiveOmit } from '@vueuse/core'
import { cn } from 'cn'
import { TabsList } from 'reka-ui'
import GlidePill from '@/components/motion/GlidePill.vue'

const props = defineProps<TabsListProps & { class?: HTMLAttributes['class'] }>()

const delegatedProps = reactiveOmit(props, 'class')
</script>

<template>
  <TabsList
    data-slot="tabs-list"
    v-bind="delegatedProps"
    :class="
      cn(
        'bg-muted text-muted-foreground relative isolate inline-flex h-9 w-fit items-center justify-center rounded-lg p-0.75',
        props.class,
      )
    "
  >
    <GlidePill
      class="rounded-md bg-background shadow-sm dark:border dark:border-input dark:bg-input/30"
    />
    <slot />
  </TabsList>
</template>
