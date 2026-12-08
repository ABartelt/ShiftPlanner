/** DTOs of the ShiftPlanner API (camelCase JSON). Dates are ISO-8601 UTC strings, durations .NET "c" strings. */

export type Guid = string
/** ISO-8601 UTC, e.g. 2026-07-10T08:00:00Z */
export type IsoDate = string
/** .NET TimeSpan "c" format: [-][d.]hh:mm:ss */
export type Duration = string

export const EMPTY_GUID: Guid = '00000000-0000-0000-0000-000000000000'

export interface AppSettings {
  title: string
  subtitle: string
  contact: string
  startTime: Duration
  endTime: Duration
  greeting: string
  memberName: string
  /** Visitors without a login may browse free shifts (anonymous /public API). */
  publicBrowsingEnabled: boolean
  contactHref?: string
}
export interface GetAppSettingsResponse {
  settings: AppSettings
}
/** GET /public/info: settings and season are only present when public browsing is on. */
export interface PublicInfoResponse {
  publicBrowsingEnabled: boolean
  settings?: AppSettings | null
  currentSeason?: SeasonResponse | null
}
export type UpdateAppSettingsRequest = Omit<AppSettings, 'contactHref'>

export interface SeasonResponse {
  id: Guid
  name: string
  startDate: IsoDate
  endDate: IsoDate
  isSelectedAsCurrent: boolean
}
export interface CreateSeasonRequest {
  name: string
  startDate: IsoDate
  endDate: IsoDate
  copyFromSeasonId?: Guid | null
}
export interface UpdateSeasonRequest extends CreateSeasonRequest {
  id: Guid
}

export interface ShiftTypeResponse {
  id: Guid
  name: string
  color: string
  startingTimeShift: Duration
  onlyAssignableByAdmin: boolean
  description?: string | null
}
export interface CreateShiftTypeRequest {
  name: string
  color: string
  startingTimeShift: Duration
  onlyAssignableByAdmin: boolean
  seasonId: Guid
  description?: string | null
}
export interface UpdateShiftTypeRequest extends CreateShiftTypeRequest {
  id: Guid
}

export interface ShiftTypeCountResponse {
  shiftType: ShiftTypeResponse
  count: number
}
export interface FrameworkResponse {
  id: Guid
  name: string
  secondsPerShift: number
  shiftTypeCounts: ShiftTypeCountResponse[]
}
export interface ShiftTypeCountDto {
  shiftTypeId: Guid
  count: number
}
export interface CreateFrameworkRequest {
  name: string
  secondsPerShift: number
  seasonId: Guid
  typeCounts: ShiftTypeCountDto[]
}
export interface UpdateFrameworkRequest extends CreateFrameworkRequest {
  id: Guid
}

export interface LocationTypeResponse {
  id: Guid
  name: string
  adminOnly: boolean
}
export interface CreateLocationTypeRequest {
  name: string
  adminOnly: boolean
}

export interface ContainerResponse {
  id: Guid
  start: IsoDate
  totalShifts: number
  color: string
  framework: FrameworkResponse
}
export interface CreateContainerRequest {
  frameworkId: Guid
  locationId: Guid
  start: IsoDate
  totalShifts: number
  color: string
}
export interface UpdateContainerRequest {
  id: Guid
  frameworkId: Guid
  start: IsoDate
  totalShifts: number
  color: string
}

export interface LocationResponse {
  id: Guid
  name: string
  type: LocationTypeResponse
  containers?: ContainerResponse[] | null
}
export interface CreateLocationRequest {
  name: string
  typeId: Guid
  seasonId: Guid
}
export interface UpdateLocationRequest {
  id: Guid
  name: string
  typeId: Guid
  seasonId: Guid
}

export interface ShiftsCountResponse {
  id: Guid
  totalShifts: number
  assignedShifts: number
}

export interface ShiftResponse {
  id: Guid
  containerId: Guid
  locationId: Guid
  employeeId: Guid
  employeeFullName?: string | null
  start: IsoDate
  end: IsoDate
  type?: ShiftTypeResponse | null
  blockReason?: string | null
}
export interface CreateShiftRequest {
  employeeKeycloakId: Guid
  start: IsoDate
  shiftTypeId: Guid
  blockReason?: string | null
}

export interface ShiftTypesCountResponse {
  type: ShiftTypeResponse
  availableCount: number
  totalCount: number
  start: IsoDate
  end: IsoDate
  locationId: Guid
}

export interface EmployeeResponse {
  id: Guid
  firstName?: string | null
  lastName?: string | null
  fullName: string
}

export interface CreatedResponse {
  id: Guid
}

export type PromotionChannelKind = 'Telegram' | 'Slack' | 'Signal'
export type PromotionRunKind = 'Daily' | 'Recruiting' | 'LastCall' | 'Manual' | 'Test'
export type PromotionFormat = 'Plain' | 'WhatsApp' | 'Signal' | 'Telegram' | 'Slack'
export type PromotionLogStatus = 'Sent' | 'Failed' | 'Skipped'

export interface PromotionChannelConfig {
  /** Telegram chat id or Signal group id */
  target: string
  targetName: string
  signalNumber: string
  serviceUrl: string
  /** empty = all locations */
  locationIds: Guid[]
}
export interface PromotionChannelResponse {
  id: Guid
  seasonId: Guid
  name: string
  kind: PromotionChannelKind
  enabled: boolean
  config: PromotionChannelConfig
  /** the secret itself is never returned */
  hasSecret: boolean
  secretHint?: string | null
  lastTestAt?: IsoDate | null
  lastTestOk?: boolean | null
  lastTestMessage?: string | null
}
export interface CreatePromotionChannelRequest {
  name: string
  kind: PromotionChannelKind
  enabled: boolean
  config: PromotionChannelConfig
  secret?: string | null
}
export interface UpdatePromotionChannelRequest {
  id: Guid
  name: string
  enabled: boolean
  config: PromotionChannelConfig
  /** null keeps the stored secret, '' removes it */
  secret: string | null
}
/** .NET DayOfWeek: 0 = Sunday */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6
export interface PromotionSchedule {
  enabled: boolean
  timeZone: string
  publicBaseUrl: string
  minOpenShifts: number
  dailyEnabled: boolean
  dailySendTime: Duration
  dailyLookaheadDays: number
  recruitingEnabled: boolean
  recruitingDay: DayOfWeek
  recruitingSendTime: Duration
  lastCallEnabled: boolean
  lastCallHoursBefore: number
  quietFrom: Duration
  quietUntil: Duration
}
export interface PromotionScheduleResponse {
  schedule: PromotionSchedule
  nextRuns: { kind: PromotionRunKind; sendAt: IsoDate }[]
  enabledChannels: number
}
export interface PromotionPreviewResponse {
  text: string
  totalOpen: number
  signUpUrl: string
}
export interface PromotionLogResponse {
  id: Guid
  channelId?: Guid | null
  channelName: string
  runKind: PromotionRunKind
  sentAt: IsoDate
  openShifts: number
  status: PromotionLogStatus
  error?: string | null
}
export interface PromotionTestResponse {
  ok: boolean
  message: string
}
export interface TelegramChatResponse {
  id: string
  title: string
  type: string
}
export interface SignalGroupResponse {
  id: string
  name: string
}

export type NotificationChannel = 'Telegram' | 'WhatsApp' | 'Signal' | 'Email'
export interface NotificationChannelResponse {
  channel: NotificationChannel
  /** Masked, e.g. +49•••123 or m•••@example.org */
  address: string
  /** False after STOP/unsubscribe; linking again re-enables */
  enabled: boolean
  linkedAt: IsoDate
}
export interface GetNotificationSettingsResponse {
  remindDayBefore: boolean
  remindShortBefore: boolean
  channels: NotificationChannelResponse[]
  /** Channels this installation offers */
  availableChannels: NotificationChannel[]
}
export interface UpdateNotificationSettingsRequest {
  remindDayBefore: boolean
  remindShortBefore: boolean
}
export interface CreateChannelLinkResponse {
  channel: NotificationChannel
  /** True when linked right away (e-mail); otherwise the user sends `code` to the bot */
  linked: boolean
  code?: string | null
  expiresAt?: IsoDate | null
  /** Opens the messenger with the bot, code prefilled where the app supports it */
  deepLink?: string | null
  instructions: string
}
