import { describe, expect, it } from 'vitest'
import {
  CLAIM_KEY,
  CLAIM_TTL_MS,
  clearClaim,
  createClaim,
  parseClaim,
  readClaim,
  saveClaim,
} from '../pendingClaim'

const now = new Date('2026-07-01T12:00:00Z')
const shift = {
  locationId: 'l1',
  containerId: 'c1',
  start: new Date('2026-07-10T08:00:00Z'),
  shiftTypeId: 't1',
}

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('pending claim', () => {
  it('survives a round trip through JSON', () => {
    const claim = createClaim(shift, now)
    expect(parseClaim(JSON.stringify(claim), now)).toEqual({
      locationId: 'l1',
      containerId: 'c1',
      start: '2026-07-10T08:00:00.000Z',
      shiftTypeId: 't1',
      createdAt: '2026-07-01T12:00:00.000Z',
    })
  })

  it('expires after 24 hours', () => {
    const raw = JSON.stringify(createClaim(shift, now))
    expect(parseClaim(raw, new Date(now.getTime() + CLAIM_TTL_MS))).not.toBeNull()
    expect(parseClaim(raw, new Date(now.getTime() + CLAIM_TTL_MS + 1))).toBeNull()
  })

  it('rejects empty, broken and incomplete input', () => {
    expect(parseClaim(null, now)).toBeNull()
    expect(parseClaim('', now)).toBeNull()
    expect(parseClaim('{not json', now)).toBeNull()
    expect(parseClaim('"text"', now)).toBeNull()
    const claim = createClaim(shift, now)
    expect(parseClaim(JSON.stringify({ ...claim, shiftTypeId: '' }), now)).toBeNull()
    expect(parseClaim(JSON.stringify({ ...claim, start: 'gestern' }), now)).toBeNull()
    expect(parseClaim(JSON.stringify({ ...claim, containerId: undefined }), now)).toBeNull()
  })

  it('is stored, read and cleared', () => {
    const store = memoryStorage()
    const claim = createClaim(shift, now)
    saveClaim(claim, store)
    expect(readClaim(store, now)).toEqual(claim)
    clearClaim(store)
    expect(readClaim(store, now)).toBeNull()
  })

  it('removes an expired or broken stored claim when read', () => {
    const expired = memoryStorage({ [CLAIM_KEY]: JSON.stringify(createClaim(shift, now)) })
    expect(readClaim(expired, new Date(now.getTime() + CLAIM_TTL_MS + 1))).toBeNull()
    expect(expired.data.has(CLAIM_KEY)).toBe(false)

    const broken = memoryStorage({ [CLAIM_KEY]: '{' })
    expect(readClaim(broken, now)).toBeNull()
    expect(broken.data.has(CLAIM_KEY)).toBe(false)
  })

  it('copes with storage that is not available', () => {
    expect(() => saveClaim(createClaim(shift, now), null)).not.toThrow()
    expect(readClaim(null, now)).toBeNull()
    expect(() => clearClaim(null)).not.toThrow()
  })
})
