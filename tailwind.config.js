/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // dark theme surfaces (kept the old name so existing screens follow)
        cockpit: {
          bg: '#0E1116',
          surface: '#171B22',
          raised: '#1F2430',
          line: '#2A303C',
        },
        app: '#F4F5F7',
        ink: '#14171C',
        // brand accents from the logo / Lithuanian flag
        brand: {
          green: '#0A7D4F',
          greenDark: '#08663F',
          greenBright: '#2FBF7F',
          greenSoft: '#E6F4EC',
          yellow: '#FDB913',
          yellowSoft: '#FFF6DB',
          red: '#C1272D',
          redSoft: '#FBE9EA',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans Variable"', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        // numbers use the same typeface with tabular figures (see index.css), not a code font
        mono: ['"Plus Jakarta Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        blink: { '0%, 49%': { opacity: '1' }, '50%, 100%': { opacity: '0.1' } },
        flash: { '0%, 49%': { opacity: '1' }, '50%, 100%': { opacity: '0.2' } },
      },
      animation: {
        blink: 'blink 0.9s steps(1) infinite',
        flash: 'flash 0.5s steps(1) infinite',
      },
    },
  },
  plugins: [],
}
