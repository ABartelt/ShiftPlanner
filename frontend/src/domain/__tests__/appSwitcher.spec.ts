import { describe, expect, it } from 'vitest'
import { visibleApps, type AppsResponse } from '../appSwitcher'

const response: AppsResponse = {
  adminRole: 'crew-admin',
  apps: [
    {
      key: 'crew',
      label: 'Crew',
      url: 'https://crew.example.org/admin',
      requires: { realmRoles: ['crew-admin', 'floor-lead', 'crew-member'] },
    },
    {
      key: 'pretix',
      label: 'Ticketing (pretix)',
      url: 'https://pretix.example.org/control/',
      requires: { realmRolePrefix: 'pretix-' },
    },
    {
      key: 'shifts',
      label: 'Shifts',
      url: 'https://shifts.example.org',
      requires: { clientRoles: 'shift-planner-backend' },
    },
    {
      key: 'odoo',
      label: 'Odoo (Kasse)',
      url: 'https://pos.example.org',
      requires: { realmRolePrefix: 'odoo-' },
    },
  ],
}
const here = 'https://shifts.example.org/locations/bar'
const keys = (apps: { key: string }[]) => apps.map((a) => a.key)

describe('visibleApps', () => {
  it('shows crew-admins every app', () => {
    expect(keys(visibleApps(response, { realm_access: { roles: ['crew-admin'] } }, here))).toEqual([
      'crew',
      'pretix',
      'shifts',
      'odoo',
    ])
  })

  it('filters by realm roles, role prefixes and client roles', () => {
    const claims = {
      realm_access: { roles: ['crew-member', 'pretix-kasse'] },
      resource_access: { 'shift-planner-backend': { roles: ['viewer'] } },
    }
    expect(keys(visibleApps(response, claims, here))).toEqual(['crew', 'pretix', 'shifts'])
  })

  it('always keeps the app we are in and marks it as current', () => {
    const apps = visibleApps(response, {}, here)
    expect(keys(apps)).toEqual(['shifts'])
    expect(apps[0]!.current).toBe(true)
    expect(
      visibleApps(
        response,
        { realm_access: { roles: ['crew-member'] } },
        'https://crew.example.org/admin/me',
      )[0],
    ).toMatchObject({ key: 'crew', current: true })
  })

  it('survives tokens without role claims', () => {
    expect(visibleApps(response, { realm_access: 'nope' }, 'not a url')).toEqual([])
  })
})
