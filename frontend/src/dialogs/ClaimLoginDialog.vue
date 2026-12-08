<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { Button } from '@/components/ui/button'
import ResponsiveDialog from '@/components/ResponsiveDialog.vue'
import { useAuth } from '@/auth/useAuth'
import { typeColor, type ShiftCard } from '@/domain/shifts'
import { formatDayLong, formatTime } from '@/domain/time'

/**
 * For visitors without a login who picked a free shift: sends them to the login or registration. The
 * choice travels in the return URL, so the location page can open the booking dialog for it afterwards.
 */
const props = defineProps<{ open: boolean; card: ShiftCard | null; locationName: string }>()
const emit = defineEmits<{ 'update:open': [value: boolean] }>()

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const auth = useAuth()

function go(register: boolean): void {
  if (!props.card) return
  const claim = { claimType: props.card.type.id, claimStart: props.card.start.toISOString() }
  void auth.login(router.resolve({ query: { ...route.query, ...claim } }).fullPath, { register })
}
</script>

<template>
  <ResponsiveDialog
    :open="open"
    :title="t('claim_title')"
    @update:open="emit('update:open', $event)"
  >
    <div v-if="card" class="space-y-4">
      <div class="rounded-lg border-2 px-3 py-2" :style="{ borderColor: typeColor(card.type) }">
        <p class="font-semibold" :style="{ color: typeColor(card.type) }">{{ card.type.name }}</p>
        <p class="text-sm">
          {{ formatDayLong(card.start) }}, {{ formatTime(card.start, card.offsetMinutes) }} –
          {{ formatTime(card.end, card.offsetMinutes) }}
        </p>
        <p class="text-sm text-muted-foreground">{{ locationName }}</p>
        <p v-if="card.type.description" class="mt-1 text-sm italic text-muted-foreground">
          {{ card.type.description }}
        </p>
      </div>
      <p class="text-sm text-muted-foreground">{{ t('claim_text') }}</p>
      <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
        <Button variant="ghost" @click="emit('update:open', false)">{{ t('btn_cancel') }}</Button>
        <Button variant="outline" @click="go(true)">{{ t('claim_register') }}</Button>
        <Button @click="go(false)">{{ t('login') }}</Button>
      </div>
    </div>
  </ResponsiveDialog>
</template>
