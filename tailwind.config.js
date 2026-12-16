/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cockpit: {
          bg: '#090D16',
          surface: '#111827',
          raised: '#172033',
          line: '#1F2A3D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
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
