/** Paginasi sisi klien; kembali ke halaman 1 bila daftar berubah (cari/filter). */
export function usePager<T>(list: Ref<T[]> | ComputedRef<T[]>, size = 15) {
  const page = ref(1)
  const pages = computed(() => Math.max(1, Math.ceil(list.value.length / size)))
  watch(() => list.value.length, () => { if (page.value > pages.value) page.value = 1 })
  const reset = () => { page.value = 1 }
  const slice = computed(() => list.value.slice((page.value - 1) * size, page.value * size))
  return { page, pages, slice, reset, size, total: computed(() => list.value.length) }
}
