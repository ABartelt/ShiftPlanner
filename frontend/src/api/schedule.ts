import { useAuth } from '@/auth/useAuth'
import { locationsApi } from './endpoints/locations'
import { publicApi } from './endpoints/public'
import { shiftsApi } from './endpoints/shifts'
import type { Guid } from './types'

const loggedIn = () => useAuth().isAuthenticated.value

/**
 * The schedule reads that visitors without a login may use too. Logged-in callers get the normal API,
 * everyone else the anonymous /public one, which ignores `seasonId` (always the current season).
 * Booked shifts with names are deliberately not here: they stay behind the login.
 */
export const scheduleApi = {
  locations: (seasonId: Guid) => (loggedIn() ? locationsApi.list(seasonId) : publicApi.locations()),
  location: (id: Guid) => (loggedIn() ? locationsApi.get(id) : publicApi.location(id)),
  counts: (seasonId: Guid) => (loggedIn() ? locationsApi.counts(seasonId) : publicApi.counts()),
  count: (id: Guid) => (loggedIn() ? locationsApi.count(id) : publicApi.count(id)),
  availability: (id: Guid, startTime?: Date, endTime?: Date, limit = 0) =>
    loggedIn()
      ? locationsApi.availability(id, startTime, endTime, limit)
      : publicApi.availability(id, startTime, endTime, limit),
  availableTypes: (
    seasonId: Guid,
    options: { limit?: number; includeNonAvailable?: boolean; startingFrom?: Date } = {},
  ) => (loggedIn() ? shiftsApi.availableTypes(seasonId, options) : publicApi.availableTypes(options)),
}
