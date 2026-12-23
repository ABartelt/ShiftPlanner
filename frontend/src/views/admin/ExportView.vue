<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Download, Printer } from '@lucide/vue'
import { useRouter } from 'vue-router'
import PageHeader from '@/components/PageHeader.vue'
import FormField from '@/components/FormField.vue'
import ProgressButton from '@/components/motion/ProgressButton.vue'
import { Button, buttonVariants } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { locationsApi } from '@/api'
import { useLocationsStore } from '@/stores/locations'
import { useErrors } from '@/composables/useErrors'
import { downloadBlob, slug } from '@/domain/download'

const { t } = useI18n()
const router = useRouter()
const locations = useLocationsStore()
const { report } = useErrors()
const locationId = ref('')
const anonymous = ref(false)
const busy = ref(false)
const downloaded = ref(false)

watch(
  () => locations.items,
  (items) => {
    if (!locationId.value && items[0]) locationId.value = items[0].id
  },
  { immediate: true },
)

async function download(): Promise<void> {
  const loc = locations.byId.get(locationId.value)
  if (!loc) return
  busy.value = true
  try {
    const blob = await locationsApi.exportXlsx(loc.id, anonymous.value)
    downloadBlob(blob, `${anonymous.value ? 'anonymous-' : ''}${slug(loc.name)}.xlsx`)
    downloaded.value = true
    window.setTimeout(() => (downloaded.value = false), 1600)
  } catch (error) {
    await report(error)
  } finally {
    busy.value = false
  }
}

function openPoster(): void {
  if (!locationId.value) return
  const href = router.resolve({ name: 'admin-poster', params: { id: locationId.value } }).href
  window.open(href, '_blank', 'noopener')
}
</script>

<template>
  <div class="mx-auto max-w-xl">
    <PageHeader :title="t('admin_export_title')" />
    <div class="space-y-4 rounded-xl border border-border bg-card p-4">
      <FormField :label="t('admin_export_location')">
        <Select v-model="locationId">
          <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="l in locations.items" :key="l.id" :value="l.id">{{
              l.name
            }}</SelectItem>
          </SelectContent>
        </Select>
      </FormField>
      <label class="flex items-center gap-2 text-sm">
        <Checkbox :model-value="anonymous" @update:model-value="anonymous = $event === true" />
        {{ t('admin_export_anonymous') }}
      </label>
      <ProgressButton
        :class="buttonVariants()"
        :busy="busy"
        :success="downloaded"
        :busy-label="t('admin_export_running')"
        :success-label="t('admin_export_done')"
        :disabled="!locationId"
        @click="download"
        ><Download /> {{ t('admin_export_download') }}</ProgressButton
      >
      <div class="space-y-2 border-t border-border pt-4">
        <p class="text-sm text-muted-foreground">{{ t('admin_export_poster_hint') }}</p>
        <Button variant="secondary" :disabled="!locationId" @click="openPoster"
          ><Printer /> {{ t('admin_export_poster') }}</Button
        >
      </div>
    </div>
  </div>
</template>
