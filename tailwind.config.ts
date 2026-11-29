import type { Config } from 'tailwindcss'
import colors from 'tailwindcss/colors'

export default {
  darkMode: 'class',
  content: [],
  theme: {
    extend: {
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'] },
      // Warna utama aplikasi: semua kelas "amber-*" dialihkan ke palet ini. Ganti colors.blue untuk warna lain.
      colors: { amber: colors.blue },
    },
  },
} satisfies Config