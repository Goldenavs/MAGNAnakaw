/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        bg: '#0B0D10',
        surface: '#13171E',
        elevated: '#1B212C',
        accent: '#FF6B00',
        'accent-secondary': '#FF9E44',
        border: '#232B36',
        hairline: '#1A2029',
        'text-primary': '#F4F6F8',
        'text-muted': '#7D899C',
        'text-dim': '#4D5768',
        'status-on-track': '#22C55E',
        'status-buffer': '#F59E0B',
        'status-at-risk': '#EF4444',
      },
      fontFamily: {
        display: ['Syne_700Bold'],
        'display-heavy': ['Syne_800ExtraBold'],
        sans: ['BricolageGrotesque_400Regular'],
        'sans-medium': ['BricolageGrotesque_500Medium'],
        'sans-semibold': ['BricolageGrotesque_600SemiBold'],
        'sans-bold': ['BricolageGrotesque_700Bold'],
        mono: ['IBMPlexMono_400Regular'],
        'mono-medium': ['IBMPlexMono_500Medium'],
        'mono-semibold': ['IBMPlexMono_600SemiBold'],
        'mono-bold': ['IBMPlexMono_700Bold'],
      },
    },
  },
  plugins: [],
};
