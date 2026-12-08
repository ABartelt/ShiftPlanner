<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { Button } from '@/components/ui/button'
import ResponsiveDialog from '@/components/ResponsiveDialog.vue'
import { useAuth } from '@/auth/useAuth'
import { createClaim, saveClaim } from '@/domain/pendingClaim'
import type { ShiftCard } from '@/domain/shifts'
import { typeColor } from '@/domain/shifts'
import { formatDayLong, formatTime } from '@/domain/time'

/**
 * Shown to visitors without a login who picked a free shift: remembers the choice and sends them to the
 * login or registration. After coming back, the location page opens the booking dialog for this shift.
 */
const props = defineProps<{
  open: boolean
  card: ShiftCard | null
  locationId: string
  locationName: string
}>()
const emit = defineEmits<{ 'update:open': [value: boolean] }>()

const { t } = useI18n()
const route = useRoute()
const auth = useAuth()
const leaving = ref(false)

const color = computed(() => typeColor(props.card?.type))

async function go(register: boolean): Promise<void> {
  const card = props.card
  if (!card) return
  leaving.value = true
  saveClaim(
    createClaim({
      locationId: props.locationId,
      containerId: card.containerId,
      start: card.start,
      shiftTypeId: card.type.id,
    }),
  )
  try {
    // Back to exactly this page and day once the login is done.
    await auth.login(route.fullPath, { register })
  } catch (error) {
    leaving.value = false
    throw error
  }
}
</script>

<template>
  <ResponsiveDialog
    :open="open"
    :title="t('claim_title')"
    @update:open="emit('update:open', $event)"
  >
    <div v-if="card" class="space-y-4">
      <div class="rounded-lg border-2 px-3 py-2" :style="{ borderColor: color }">
        <p class="font-semibold" :style="{ color }">{{ card.type.name }}</p>
        <p class="text-sm">
          {{ formatDayLong(card.start) }},
          {{ formatTime(card.start, card.offsetMinutes) }} –
          {{ formatTime(card.end, card.offsetMinutes) }}
        </p>
        <p class="text-sm text-muted-foreground">{{ locationName }}</p>
        <p v-if="card.type.description" class="mt-1 text-sm italic text-muted-foreground">
          {{ card.type.description }}
        </p>
      </div>

      <p class="text-sm text-muted-foreground">{{ t('claim_text') }}</p>

      <div class="flex flex-wrap items-center justify-end gap-2 pt-2">
        <Button variant="ghost" :disabled="leaving" @click="emit('update:open', false)">{{
          t('btn_cancel')
        }}</Button>
        <Button variant="outline" :disabled="leaving" @click="go(true)">{{
          t('claim_register')
        }}</Button>
        <Button :disabled="leaving" @click="go(false)">{{ t('login') }}</Button>
      </div>
    </div>
  </ResponsiveDialog>
</template>
