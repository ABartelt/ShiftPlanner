import { http } from '../http'
import type {
  AppSettings,
  GetAppSettingsResponse,
  PublicInfoResponse,
  UpdateAppSettingsRequest,
} from '../types'

export const settingsApi = {
  get: async (): Promise<AppSettings> =>
    (await http.get<GetAppSettingsResponse>('/settings')).settings,
  update: (body: UpdateAppSettingsRequest) => http.put('/settings', body),
  /** Reachable without a login: is public browsing on, plus branding and current season if so. */
  publicInfo: () => http.get<PublicInfoResponse>('/public/info', undefined, false),
  version: async (): Promise<string> =>
    (await http.get<{ version: string }>('/version', undefined, false)).version,
}
