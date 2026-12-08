import { settingsApi, type PublicInfoResponse } from '@/api'
import { useSeasonStore } from '@/stores/season'
import { useSettingsStore } from '@/stores/settings'
import { useAuth } from './useAuth'

let info: Promise<PublicInfoResponse | null> | null = null

/**
 * For a visitor without a login: true when a super-admin allows public browsing. Branding and the current
 * season then come from the public info. If the server cannot be asked, everything stays behind the login.
 */
export async function enterGuestMode(): Promise<boolean> {
  info ??= settingsApi.publicInfo().catch(() => (info = null))
  const result = await info
  if (!result?.publicBrowsingEnabled) return false
  if (!useAuth().isAuthenticated.value) {
    if (result.settings) useSettingsStore().set(result.settings)
    useSeasonStore().applyPublic(result.currentSeason ?? null)
  }
  return true
}
