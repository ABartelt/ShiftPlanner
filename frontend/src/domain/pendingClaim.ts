import type { Guid, IsoDate } from '@/api/types'

/**
 * The free shift a visitor picked before being sent to the login. It is kept in localStorage (not
 * sessionStorage) so it survives the Keycloak round trip even when the e-mail verification of a new
 * account opens in another tab. Holds no personal data.
 */
export interface PendingClaim {
  locationId: Guid
  containerId: Guid
  /** exact slot start */
  start: IsoDate
  shiftTypeId: Guid
  createdAt: IsoDate
}

export const CLAIM_KEY = 'pendingShiftClaim'
export const CLAIM_TTL_MS = 24 * 60 * 60 * 1000

export function createClaim(
  shift: { locationId: Guid; containerId: Guid; start: Date; shiftTypeId: Guid },
  now = new Date(),
): PendingClaim {
  return {
    locationId: shift.locationId,
    containerId: shift.containerId,
    start: shift.start.toISOString(),
    shiftTypeId: shift.shiftTypeId,
    createdAt: now.toISOString(),
  }
}

/** Null for empty, malformed or expired input. */
export function parseClaim(raw: string | null | undefined, now = new Date()): PendingClaim | null {
  if (!raw) return null
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (!value || typeof value !== 'object') return null
  const c = value as Record<string, unknown>
  for (const key of ['locationId', 'containerId', 'start', 'shiftTypeId', 'createdAt'])
    if (typeof c[key] !== 'string' || !c[key]) return null
  const start = Date.parse(c.start as string)
  const created = Date.parse(c.createdAt as string)
  if (Number.isNaN(start) || Number.isNaN(created)) return null
  if (now.getTime() - created > CLAIM_TTL_MS) return null
  return {
    locationId: c.locationId as string,
    containerId: c.containerId as string,
    start: c.start as string,
    shiftTypeId: c.shiftTypeId as string,
    createdAt: c.createdAt as string,
  }
}

type ClaimStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function storage(): ClaimStorage | null {
  try {
    return window.localStorage
  } catch {
    return null // storage blocked (private mode): the claim is simply not remembered
  }
}

export function saveClaim(claim: PendingClaim, store: ClaimStorage | null = storage()): void {
  try {
    store?.setItem(CLAIM_KEY, JSON.stringify(claim))
  } catch {
    /* quota or private mode */
  }
}

/** The remembered claim, or null; an expired or broken one is removed. */
export function readClaim(
  store: ClaimStorage | null = storage(),
  now = new Date(),
): PendingClaim | null {
  try {
    const raw = store?.getItem(CLAIM_KEY) ?? null
    const claim = parseClaim(raw, now)
    if (!claim && raw) store?.removeItem(CLAIM_KEY)
    return claim
  } catch {
    return null
  }
}

export function clearClaim(store: ClaimStorage | null = storage()): void {
  try {
    store?.removeItem(CLAIM_KEY)
  } catch {
    /* nothing to clear */
  }
}
