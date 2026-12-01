/**
 * The tohoop app switcher: the crew app serves the list of all tools with the roles that unlock each of them
 * (`/api/v1/apps.json`); this client filters it by the roles in its own access token. Holders of `adminRole` see
 * everything, the app we are in is always listed and marked as current.
 */
export interface AppRequirement {
  /** Any of these realm roles. */
  realmRoles?: string[]
  /** Any realm role starting with this prefix (e.g. "pretix-"). */
  realmRolePrefix?: string
  /** Any client role of this Keycloak client. */
  clientRoles?: string
}

export interface AppLink {
  key: string
  label: string
  url: string
  requires?: AppRequirement
}

export interface AppsResponse {
  adminRole: string
  apps: AppLink[]
}

export interface VisibleApp extends AppLink {
  current: boolean
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : []
}

/** Realm roles of the token (`realm_access.roles`). */
export function realmRolesOf(claims: Record<string, unknown>): string[] {
  const access = claims.realm_access as { roles?: unknown } | undefined
  return strings(access?.roles)
}

/** Client roles of the token (`resource_access.<client>.roles`). */
export function clientRolesOf(claims: Record<string, unknown>, client: string): string[] {
  const access = claims.resource_access as Record<string, { roles?: unknown }> | undefined
  return strings(access?.[client]?.roles)
}

function sameOrigin(a: string, b: string): boolean {
  try {
    return new URL(a).origin === new URL(b).origin
  } catch {
    return false
  }
}

/** The apps this token may open, the one at `currentUrl` flagged (and always kept). */
export function visibleApps(
  response: AppsResponse,
  claims: Record<string, unknown>,
  currentUrl: string,
): VisibleApp[] {
  const realm = realmRolesOf(claims)
  const admin = realm.includes(response.adminRole)
  const allowed = (r: AppRequirement | undefined): boolean => {
    if (!r) return true
    if (r.realmRoles && r.realmRoles.some((role) => realm.includes(role))) return true
    if (r.realmRolePrefix && realm.some((role) => role.startsWith(r.realmRolePrefix!))) return true
    if (r.clientRoles && clientRolesOf(claims, r.clientRoles).length > 0) return true
    return false
  }
  return response.apps
    .map((app) => ({ ...app, current: sameOrigin(app.url, currentUrl) }))
    .filter((app) => app.current || admin || allowed(app.requires))
}
