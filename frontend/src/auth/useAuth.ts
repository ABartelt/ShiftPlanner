import { computed, ref } from 'vue'
import type { User } from 'oidc-client-ts'
import { claimsOf, getUserManager, ROLE_ADMIN, ROLE_SUPER_ADMIN, rolesOf } from './oidc'

const user = ref<User | null>(null)
const ready = ref(false)
/** One silent renew at a time: parallel 403s or a tab switch during a renew share the same exchange. */
let renewing: Promise<User | null> | null = null

/** A token this old is renewed when the tab becomes visible again, so new roles arrive without a re-login. */
const STALE_AFTER_SECONDS = 60

function issuedAgoSeconds(u: User | null): number {
  const iat = claimsOf(u).iat
  return typeof iat === 'number' ? Math.floor(Date.now() / 1000) - iat : Number.POSITIVE_INFINITY
}

/**
 * Exchanges the refresh token now and returns the new access token (null when the session is gone).
 * Roles granted after login only live in a fresh token; the API answers 403 until the client holds one.
 */
export async function renewToken(): Promise<string | null> {
  const m = getUserManager()
  renewing ??= m
    .signinSilent()
    .catch(() => null)
    .finally(() => {
      renewing = null
    })
  const u = await renewing
  if (u) user.value = u
  return u && !u.expired ? u.access_token : null
}

export interface Profile {
  sub: string
  firstName: string
  fullName: string
  email: string
}

function profileOf(u: User | null): Profile | null {
  if (!u) return null
  const p = u.profile
  const first =
    (p.given_name as string | undefined) ?? (p.preferred_username as string | undefined) ?? ''
  const last = (p.family_name as string | undefined) ?? ''
  return {
    sub: p.sub,
    firstName: first,
    fullName: [first, last].filter(Boolean).join(' '),
    email: (p.email as string | undefined) ?? '',
  }
}

/** Reads the stored session once and wires the oidc-client events. */
export async function initAuth(): Promise<void> {
  const m = getUserManager()
  m.events.addUserLoaded((u) => {
    user.value = u
  })
  m.events.addUserUnloaded(() => {
    user.value = null
  })
  m.events.addSilentRenewError(() => {
    // The refresh token is gone (session expired in Keycloak): the next API call sends the user to login.
    user.value = null
  })
  m.events.addAccessTokenExpired(() => {
    user.value = null
  })
  // Coming back to a tab that sat in the background: pick up roles changed in the meantime.
  document.addEventListener('visibilitychange', () => {
    if (
      document.visibilityState === 'visible' &&
      user.value?.refresh_token &&
      issuedAgoSeconds(user.value) >= STALE_AFTER_SECONDS
    ) {
      void renewToken()
    }
  })
  try {
    const stored = await m.getUser()
    user.value = stored && !stored.expired ? stored : null
    if (stored?.expired && stored.refresh_token) {
      user.value = await m.signinSilent().catch(() => null)
    }
  } finally {
    ready.value = true
  }
}

export function useAuth() {
  const isAuthenticated = computed(() => !!user.value && !user.value.expired)
  const roles = computed(() => rolesOf(user.value))
  const claims = computed(() => claimsOf(user.value))
  const isSuperAdmin = computed(() => roles.value.includes(ROLE_SUPER_ADMIN))
  const isAdmin = computed(() => isSuperAdmin.value || roles.value.includes(ROLE_ADMIN))
  const profile = computed(() => profileOf(user.value))

  /** `register` opens Keycloak's registration form directly (OIDC prompt=create, Keycloak 24+). */
  async function login(returnTo?: string, options: { register?: boolean } = {}): Promise<void> {
    await getUserManager().signinRedirect({
      state: { returnTo: returnTo ?? window.location.pathname + window.location.search },
      ...(options.register ? { prompt: 'create' } : {}),
    })
  }

  async function logout(): Promise<void> {
    user.value = null
    await getUserManager().signoutRedirect()
  }

  /** Returns a valid access token or null when the session is gone. */
  async function getAccessToken(): Promise<string | null> {
    const m = getUserManager()
    let u = user.value ?? (await m.getUser())
    if (u && u.expired && u.refresh_token) {
      u = await m.signinSilent().catch(() => null)
      user.value = u
    }
    if (!u || u.expired) return null
    return u.access_token
  }

  return {
    user,
    ready,
    isAuthenticated,
    roles,
    claims,
    isAdmin,
    isSuperAdmin,
    profile,
    login,
    logout,
    getAccessToken,
    renewToken,
  }
}
