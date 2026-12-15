import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, NotAuthenticatedError, request } from '../http'

const getAccessToken = vi.fn<() => Promise<string | null>>()
const renewToken = vi.fn<() => Promise<string | null>>()

vi.mock('@/config', () => ({ useConfig: () => ({ apiBaseUrl: 'https://api.test' }) }))
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ getAccessToken, renewToken }) }))

function response(status: number, body = ''): Response {
  return new Response(body, { status, headers: { 'Content-Type': 'application/json' } })
}

describe('request', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    getAccessToken.mockResolvedValue('old-token')
    renewToken.mockResolvedValue(null)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('renews the token once on 403 and retries with the fresh one', async () => {
    fetchMock
      .mockResolvedValueOnce(response(403))
      .mockResolvedValueOnce(response(200, '{"ok":true}'))
    renewToken.mockResolvedValue('new-token')

    await expect(request<{ ok: boolean }>('/admin/things')).resolves.toEqual({ ok: true })

    expect(renewToken).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const headers = (call: number) =>
      fetchMock.mock.calls[call]![1]!.headers as Record<string, string>
    expect(headers(0).Authorization).toBe('Bearer old-token')
    expect(headers(1).Authorization).toBe('Bearer new-token')
  })

  it('reports the 403 when no fresh token is available', async () => {
    fetchMock.mockResolvedValueOnce(response(403, '"Forbidden"'))

    await expect(request('/admin/things')).rejects.toMatchObject({ status: 403 })

    expect(renewToken).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('reports the 403 when the renewed token is still refused, without renewing again', async () => {
    fetchMock.mockResolvedValue(response(403))
    renewToken.mockResolvedValue('new-token')

    await expect(request('/admin/things')).rejects.toBeInstanceOf(ApiError)

    expect(renewToken).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not renew on 403 for requests sent without a token', async () => {
    fetchMock.mockResolvedValueOnce(response(403))

    await expect(request('/public', { auth: false })).rejects.toBeInstanceOf(ApiError)

    expect(getAccessToken).not.toHaveBeenCalled()
    expect(renewToken).not.toHaveBeenCalled()
  })

  it('treats 401 as a missing session', async () => {
    fetchMock.mockResolvedValueOnce(response(401))

    await expect(request('/admin/things')).rejects.toBeInstanceOf(NotAuthenticatedError)

    expect(renewToken).not.toHaveBeenCalled()
  })
})
