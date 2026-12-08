import { defineStore } from 'pinia'
import { ref } from 'vue'
import { publicApi, type PublicInfoResponse } from '@/api'
import { useAuth } from '@/auth/useAuth'
import { useSettingsStore } from './settings'
import { useSeasonStore } from './season'

/**
 * Whether visitors without a login may browse the schedule ("public browsing", a super-admin setting).
 * When the server cannot be asked, the answer is no and everything stays behind the login.
 */
export const useAccessStore = defineStore('access', () => {
  const auth = useAuth()
  const info = ref<PublicInfoResponse | null>(null)
  let pending: Promise<boolean> | null = null

  /** Asks the server once whether public browsing is on. */
  function ensureLoaded(): Promise<boolean> {
    pending ??= publicApi
      .info()
      .then((result) => {
        info.value = result
        return result.publicBrowsingEnabled === true
      })
      .catch(() => {
        pending = null
        return false
      })
    return pending
  }

  /**
   * Prepares the app for a visitor without a login: branding and current season come from the public
   * info instead of the protected endpoints. Returns false when public browsing is off.
   */
  async function enterGuestMode(): Promise<boolean> {
    const enabled = await ensureLoaded()
    if (!enabled || auth.isAuthenticated.value) return enabled
    const settings = useSettingsStore()
    const season = useSeasonStore()
    if (info.value?.settings) settings.applyPublic(info.value.settings)
    season.applyPublic(info.value?.currentSeason ?? null)
    return true
  }

  return { info, ensureLoaded, enterGuestMode }
})
