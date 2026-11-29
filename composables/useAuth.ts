import type { Me, Tokens } from '~/types'

const TOKEN_KEY = 'grisakad.tokens'
const PKCE_KEY = 'grisakad.pkce'
const FORCE_KEY = 'grisakad.force_login'
const SCOPES = 'me:read bills:read profile:write gate:scan'

const store = {
  get(k: string, session = false): string | null {
    try { return (session ? sessionStorage : localStorage).getItem(k) } catch { return null }
  },
  set(k: string, v: string, session = false) {
    try { (session ? sessionStorage : localStorage).setItem(k, v) } catch { /* mode privat / diblokir */ }
  },
  del(k: string, session = false) {
    try { (session ? sessionStorage : localStorage).removeItem(k) } catch { /* abaikan */ }
  },
}

let refreshing: Promise<boolean> | null = null

export const useAuth = () => {
  const cfg = useRuntimeConfig().public
  const tokens = useState<Tokens | null>('auth.tokens', () => null)
  const me = useState<Me | null>('auth.me', () => null)
  const restored = useState('auth.restored', () => false)

  const redirectUri = () => `${window.location.origin}/auth/callback`

  function restore() {
    if (restored.value) return
    restored.value = true
    const raw = store.get(TOKEN_KEY)
    if (raw) {
      try { tokens.value = JSON.parse(raw) as Tokens } catch { store.del(TOKEN_KEY) }
    }
  }

  function save(t: Tokens | null) {
    tokens.value = t
    if (t) store.set(TOKEN_KEY, JSON.stringify(t)); else store.del(TOKEN_KEY)
  }

  const loggedIn = computed(() => !!tokens.value?.access)

  /** Mulai login: buka halaman masuk GrisaID (PKCE). */
  async function login() {
    const { verifier, challenge } = await pkcePair()
    const state = randomString(24)
    store.set(PKCE_KEY, JSON.stringify({ verifier, state }), true)

    const params = new URLSearchParams({
      client_id: cfg.clientId,
      redirect_uri: redirectUri(),
      response_type: 'code',
      scope: SCOPES,
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    })

    // Setelah "Keluar", paksa masuk ulang supaya HP/komputer bersama tidak otomatis masuk dengan akun sebelumnya.
    if (store.get(FORCE_KEY)) {
      params.set('prompt', 'login')
      store.del(FORCE_KEY)
    }

    window.location.href = `${cfg.grisaidUrl}/oauth/authorize?${params.toString()}`
  }

  function applyToken(res: { access_token: string; refresh_token?: string; expires_in: number }) {
    save({
      access: res.access_token,
      refresh: res.refresh_token ?? tokens.value?.refresh ?? '',
      expiresAt: Date.now() + res.expires_in * 1000,
    })
  }

  /** Dipanggil halaman /auth/callback. */
  async function handleCallback(code: string, state: string) {
    const saved = (() => { try { return JSON.parse(store.get(PKCE_KEY, true) ?? 'null') } catch { return null } })()
    store.del(PKCE_KEY, true)

    if (!saved || saved.state !== state) throw new Error('Sesi login tidak cocok. Silakan coba masuk lagi.')

    const res = await $fetch<any>('/proxy/id/oauth/token', {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: cfg.clientId,
        redirect_uri: redirectUri(),
        code_verifier: saved.verifier,
        code,
      }),
    })

    applyToken(res)
    await loadMe()
  }

  function refresh(): Promise<boolean> {
    if (!tokens.value?.refresh) return Promise.resolve(false)

    refreshing ??= $fetch<any>('/proxy/id/oauth/token', {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tokens.value.refresh, client_id: cfg.clientId, scope: '' }),
    })
      .then((res) => { applyToken(res); return true })
      .catch(() => false)
      .finally(() => { refreshing = null })

    return refreshing
  }

  function logout(force = true) {
    save(null)
    me.value = null
    if (force) store.set(FORCE_KEY, '1')
    navigateTo('/masuk', { replace: true })
  }

  /** Panggil API (id = GrisaID, pay = GrisaPay) dengan token; otomatis memperbarui token yang kedaluwarsa. */
  async function api<T>(base: 'id' | 'pay', path: string, opts: { method?: 'GET' | 'POST' | 'DELETE'; body?: BodyInit | Record<string, any>; responseType?: 'json' | 'blob' } = {}): Promise<T> {
    if (tokens.value && tokens.value.expiresAt - 30_000 < Date.now()) await refresh()

    const run = () => $fetch<T>(`/proxy/${base}${path}`, {
      method: opts.method ?? 'GET',
      body: opts.body as any,
      responseType: opts.responseType as any,
      headers: { Authorization: `Bearer ${tokens.value?.access ?? ''}`, Accept: 'application/json' },
    })

    try {
      return await run()
    } catch (e: any) {
      if ((e?.status ?? e?.response?.status) === 401) {
        if (await refresh()) return await run()
        logout(false)
      }
      throw e
    }
  }

  async function loadMe() {
    const res = await api<{ data: Me }>('id', '/api/v1/me')
    me.value = res.data
    return me.value
  }

  return { tokens, me, loggedIn, restore, login, handleCallback, logout, api, loadMe }
}

/** Pesan galat yang ramah untuk ditampilkan ke pengguna. */
export function errorText(e: any): string {
  const s = e?.status ?? e?.response?.status
  if (s === 404) return e?.data?.message || 'Data tidak ditemukan.'
  if (s === 401 || s === 403) return 'Sesi berakhir atau tidak berhak. Silakan masuk lagi.'
  if (s === 429) return 'Terlalu sering memuat. Coba lagi sebentar.'
  if (!s) return 'Tidak bisa terhubung ke server. Periksa koneksi internet.'
  return 'Terjadi kesalahan. Coba lagi.'
}
