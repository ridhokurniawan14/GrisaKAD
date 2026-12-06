/** Peran & hak akses pengguna dari /me (GrisaID). `can('journals.view')`, `hasRole('guru_bk')`. */
export const usePermissions = () => {
  const auth = useAuth()
  const info = computed(() => (auth.me.value ?? {}) as { roles?: string[]; permissions?: string[] })

  const can = (perm: string) => (info.value.permissions ?? []).includes(perm)
  const hasRole = (role: string) => (info.value.roles ?? []).includes(role)

  return { can, hasRole, roles: computed(() => info.value.roles ?? []) }
}
