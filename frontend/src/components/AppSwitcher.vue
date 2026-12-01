<script setup lang="ts">
import { computed, ref, watch, type Component } from 'vue'
import { useI18n } from 'vue-i18n'
import { AppWindow, CalendarClock, Store, Ticket, UsersRound } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useAuth } from '@/auth/useAuth'
import { useConfig } from '@/config'
import { visibleApps, type AppsResponse, type VisibleApp } from '@/domain/appSwitcher'
import { cn } from '@/lib/utils'

/**
 * Switch between the tohoop tools from the header (3×3 grid icon → tile grid). The list comes from the crew app
 * (config `appsUrl`), filtered by the roles in our own access token; this app is marked as the current one.
 */
const { t } = useI18n()
const auth = useAuth()
const config = useConfig()
const open = ref(false)
const loaded = ref<AppsResponse | null>(null)
const failed = ref(false)
const ICONS: Record<string, Component> = {
  crew: UsersRound,
  pretix: Ticket,
  shifts: CalendarClock,
  odoo: Store,
}
const tile =
  'flex min-h-20 flex-col items-center justify-center gap-1.5 rounded-lg px-2 py-3 text-center text-xs font-medium transition-colors'

const apps = computed<VisibleApp[]>(() =>
  loaded.value ? visibleApps(loaded.value, auth.claims.value, window.location.href) : [],
)

async function load(): Promise<void> {
  if (loaded.value || !config.appsUrl) return
  try {
    const response = await fetch(config.appsUrl, { headers: { Accept: 'application/json' } })
    if (!response.ok) throw new Error(String(response.status))
    loaded.value = (await response.json()) as AppsResponse
    failed.value = false
  } catch {
    failed.value = true
  }
}
watch(open, (isOpen) => isOpen && void load())
</script>

<template>
  <Popover v-if="config.appsUrl && auth.isAuthenticated.value" v-model:open="open">
    <PopoverTrigger as-child>
      <Button variant="ghost" size="icon" :title="t('apps_switch')" :aria-label="t('apps_switch')">
        <!-- 3×3 squares: the usual app-switcher glyph. -->
        <svg class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <template v-for="row in 3" :key="row">
            <rect
              v-for="col in 3"
              :key="col"
              :x="(col - 1) * 6"
              :y="(row - 1) * 6"
              width="4"
              height="4"
              rx="0.75"
            />
          </template>
        </svg>
      </Button>
    </PopoverTrigger>
    <PopoverContent align="end" class="w-72 p-2">
      <p
        class="px-2 pb-2 pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
      >
        {{ t('apps_title') }}
      </p>
      <p v-if="failed" class="px-2 pb-2 text-sm text-muted-foreground">{{ t('error_title') }}</p>
      <ul v-else class="grid grid-cols-3 gap-1" data-testid="app-switcher">
        <li v-for="app in apps" :key="app.key">
          <a
            :href="app.url"
            :target="app.current ? undefined : '_blank'"
            :rel="app.current ? undefined : 'noopener'"
            :aria-current="app.current ? 'true' : undefined"
            :class="
              cn(
                tile,
                app.current ? 'bg-primary/15 text-primary-ink' : 'text-foreground hover:bg-accent',
              )
            "
            @click="open = false"
          >
            <component
              :is="ICONS[app.key] ?? AppWindow"
              :class="cn('size-6', !app.current && 'text-primary-ink')"
              aria-hidden="true"
            />
            <span class="truncate">{{ app.label }}</span>
            <span v-if="app.current" class="text-[10px] font-normal text-muted-foreground">{{
              t('apps_here')
            }}</span>
          </a>
        </li>
      </ul>
    </PopoverContent>
  </Popover>
</template>
