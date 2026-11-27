/** Memuat data dengan status loading/galat, dimuat ulang manual dan saat aplikasi kembali dibuka. */
export function useLoad<T>(fn: () => Promise<T>) {
  const data = ref<T | null>(null) as Ref<T | null>
  const error = ref('')
  const loading = ref(true)
  const updatedAt = ref<Date | null>(null)

  async function load(silent = false) {
    if (!silent) loading.value = true
    try {
      data.value = await fn()
      error.value = ''
      updatedAt.value = new Date()
    } catch (e) {
      error.value = errorText(e)
    } finally {
      loading.value = false
    }
  }

  const onVisible = () => { if (document.visibilityState === 'visible' && (!updatedAt.value || Date.now() - updatedAt.value.getTime() > 60_000)) load(true) }

  onMounted(() => { load(); document.addEventListener('visibilitychange', onVisible) })
  onBeforeUnmount(() => document.removeEventListener('visibilitychange', onVisible))

  return { data, error, loading, updatedAt, load }
}
