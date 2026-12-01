// Menangkap tombol "pasang aplikasi" bawaan browser sedini mungkin (event ini hanya terbit sekali, sering sebelum banner tampil).
export default defineNuxtPlugin(() => {
  const evt = useState<any>('install.evt', () => null)
  const installed = useState<boolean>('install.done', () => false)

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    evt.value = e
  })
  window.addEventListener('appinstalled', () => {
    installed.value = true
    evt.value = null
  })
})
