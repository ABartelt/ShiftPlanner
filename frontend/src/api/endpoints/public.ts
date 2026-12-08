import { http, type Query } from '../http'
import type {
  Guid,
  LocationResponse,
  PublicInfoResponse,
  ShiftsCountResponse,
  ShiftTypesCountResponse,
} from '../types'

/** Anonymous requests: no token is attached, so these work before login. */
const get = <T>(path: string, query?: Query) => http.get<T>(path, query, false)

/**
 * Read-only API for visitors without a login (GET /public/*). Always the server's current season; only
 * counts and structure, never who booked a shift. Everything except `info` answers 404 while public
 * browsing is switched off.
 */
export const publicApi = {
  info: () => get<PublicInfoResponse>('/public/info'),
  locations: () => get<LocationResponse[]>('/public/locations'),
  location: (id: Guid) => get<LocationResponse>(`/public/locations/${id}`),
  counts: () => get<ShiftsCountResponse[]>('/public/locations/get-all-shifts-count'),
  count: (id: Guid) => get<ShiftsCountResponse>(`/public/locations/${id}/get-shifts-count`),
  availability: (id: Guid, startTime?: Date, endTime?: Date, limit = 0) =>
    get<ShiftTypesCountResponse[]>(`/public/locations/${id}/get-all-available-shifts-types`, {
      startTime,
      endTime,
      limit,
    }),
  availableTypes: (
    options: { limit?: number; includeNonAvailable?: boolean; startingFrom?: Date } = {},
  ) =>
    get<ShiftTypesCountResponse[]>('/public/shifts/available-types', {
      limit: options.limit,
      includeNonAvailable: options.includeNonAvailable ?? false,
      startingFrom: options.startingFrom,
    }),
}
