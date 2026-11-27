export type ThemeMode = 'system' | 'light' | 'dark'
const KEY = 'grisakad.theme'

/** Tema: ikut perangkat (bawaan), terang, atau gelap. Pilihan disimpan di perangkat. */
export const useTheme = () => {
  const mode = useState<ThemeMode>('theme.mode', () => 'system')
  const isDark = useState('theme.dark', () => false)

  const media = () => (typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null)

  function apply() {
    const dark = mode.value === 'dark' || (mode.value === 'system' && !!media()?.matches)
    isDark.value = dark
    document.documentElement.classList.toggle('dark', dark)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0b0b0d' : '#f59e0b')
  }

  function set(m: ThemeMode) {
    mode.value = m
    try { localStorage.setItem(KEY, m) } catch { /* diblokir */ }
    apply()
  }

  function toggle() { set(isDark.value ? 'light' : 'dark') }

  function init() {
    try {
      const saved = localStorage.getItem(KEY)
      if (saved === 'light' || saved === 'dark' || saved === 'system') mode.value = saved
    } catch { /* abaikan */ }
    apply()
    media()?.addEventListener?.('change', () => { if (mode.value === 'system') apply() })
  }

  return { mode, isDark, set, toggle, init }
}
