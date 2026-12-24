/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: '#0B0D10',
        surface: '#14181F',
        elevated: '#1C222B',
        accent: '#FF6B00',
        'accent-secondary': '#FF9E44',
        border: '#262E3A',
        'text-primary': '#F4F6F8',
        'text-muted': '#8E9AAB',
        'status-on-track': '#22C55E',
        'status-buffer': '#F59E0B',
        'status-at-risk': '#EF4444',
      },
      fontFamily: {
        heading: ['SpaceGrotesk_700Bold'],
        'heading-semibold': ['SpaceGrotesk_600SemiBold'],
        sans: ['PlusJakartaSans_400Regular'],
        'sans-medium': ['PlusJakartaSans_500Medium'],
        'sans-semibold': ['PlusJakartaSans_600SemiBold'],
        'sans-bold': ['PlusJakartaSans_700Bold'],
        mono: ['JetBrainsMono_400Regular'],
        'mono-medium': ['JetBrainsMono_500Medium'],
        'mono-bold': ['JetBrainsMono_700Bold'],
      },
    },
  },
  plugins: [],
};
