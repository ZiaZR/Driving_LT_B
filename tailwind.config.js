/**
 * Šviesa design tokens (design system v1, December 2026).
 *
 * Colour roles come from the Lithuanian flag and the logo: brand green (primary, success),
 * flag yellow (streaks, highlights) and flag red (wrong, fail, destructive), on a warm
 * green-grey neutral. Tailwind's palette names are remapped onto these roles so every screen
 * uses them: slate = neutral, emerald/green/lime = brand green, amber/yellow/orange = flag
 * yellow, rose/red = flag red, sky/blue/cyan/violet = one muted info blue (use sparingly).
 */

const neutral = {
  50: '#F5F6F4',
  100: '#EEF0ED',
  200: '#E3E6E2',
  300: '#CBD1CD',
  400: '#93A39B',
  500: '#4E5F57',
  600: '#3B4A43',
  700: '#27332D',
  800: '#1E2522',
  900: '#141A17',
  950: '#0D1110',
}
const green = {
  50: '#E3F3EA',
  100: '#C7E8D5',
  200: '#9FD8B8',
  300: '#6CC497',
  400: '#34C486',
  500: '#12A066',
  600: '#0A7D4F',
  700: '#08663F',
  800: '#075233',
  900: '#053D26',
  950: '#03261A',
}
const yellow = {
  50: '#FFF4D1',
  100: '#FFEBA8',
  200: '#FEDD75',
  300: '#FDC93F',
  400: '#FDB913',
  500: '#E5A300',
  600: '#A87700',
  700: '#8A6100',
  800: '#5E4200',
  900: '#3A2A00',
  950: '#261C00',
}
const red = {
  50: '#FCE8E9',
  100: '#F9D0D2',
  200: '#F2A7AA',
  300: '#EC8084',
  400: '#F0646A',
  500: '#D93A40',
  600: '#C1272D',
  700: '#A11F24',
  800: '#7F191D',
  900: '#3A1416',
  950: '#260C0E',
}
const info = {
  50: '#EAF1FE',
  100: '#D5E3FD',
  200: '#ABC7FB',
  300: '#7AA7FF',
  400: '#4F86F5',
  500: '#2F6EEB',
  600: '#2563EB',
  700: '#1D4FBD',
  800: '#173E93',
  900: '#102A63',
  950: '#0A1A3D',
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  // Hover styles only on devices that can hover, so taps never leave a "stuck" hover.
  future: { hoverOnlyWhenSupported: true },
  theme: {
    extend: {
      colors: {
        slate: neutral,
        gray: neutral,
        emerald: green,
        green,
        lime: green,
        amber: yellow,
        yellow,
        orange: yellow,
        rose: red,
        red,
        sky: info,
        blue: info,
        cyan: info,
        violet: info,
        // dark theme surfaces
        cockpit: {
          bg: '#0D1110',
          surface: '#161B19',
          raised: '#1E2522',
          line: '#2C3532',
        },
        app: '#F3F6F2',
        ink: '#0F1A14',
        brand: {
          green: '#0A7D4F',
          greenDark: '#08663F',
          greenBright: '#34C486',
          greenSoft: '#E3F3EA',
          yellow: '#FDB913',
          yellowSoft: '#FFF4D1',
          red: '#C1272D',
          redSoft: '#FCE8E9',
        },
      },
      fontFamily: {
        sans: ['"Nunito Variable"', 'ui-rounded', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'Roboto', 'sans-serif'],
        // numbers use the same typeface with tabular figures (see index.css), not a code font
        mono: ['"Nunito Variable"', 'ui-rounded', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      // Type scale (16 px root). 14 px is the floor for text; micro (12 px) is for badges only.
      fontSize: {
        micro: ['0.8125rem', { lineHeight: '1.125rem', letterSpacing: '0.02em' }],
        caption: ['0.875rem', { lineHeight: '1.25rem' }],
        callout: ['0.9375rem', { lineHeight: '1.375rem' }],
        body: ['1rem', { lineHeight: '1.5rem' }],
        title3: ['1.125rem', { lineHeight: '1.5rem', letterSpacing: '-0.01em' }],
        title2: ['1.375rem', { lineHeight: '1.75rem', letterSpacing: '-0.015em' }],
        title1: ['1.75rem', { lineHeight: '2.125rem', letterSpacing: '-0.015em' }],
        display: ['2.125rem', { lineHeight: '2.5rem', letterSpacing: '-0.02em' }],
        hero: ['3rem', { lineHeight: '3.25rem', letterSpacing: '-0.02em' }],
        xs: ['0.875rem', { lineHeight: '1.25rem' }],
        sm: ['0.9375rem', { lineHeight: '1.375rem' }],
        base: ['1rem', { lineHeight: '1.5rem' }],
        lg: ['1.125rem', { lineHeight: '1.5rem' }],
        xl: ['1.375rem', { lineHeight: '1.75rem' }],
        '2xl': ['1.75rem', { lineHeight: '2.125rem' }],
        '3xl': ['2.125rem', { lineHeight: '2.5rem' }],
        '4xl': ['3rem', { lineHeight: '3.25rem' }],
      },
      // Five radii: 8 (chips), 12 (inputs, small buttons), 16 (cards, options, buttons), 24 (hero, sheets), full.
      borderRadius: {
        sm: '0.5rem',
        DEFAULT: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
        xl: '1rem',
        '2xl': '1.5rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        e1: '0 1px 2px rgba(16,24,20,.06), 0 1px 1px rgba(16,24,20,.04)',
        e2: '0 8px 24px -8px rgba(16,24,20,.18)',
        e3: '0 -8px 32px rgba(16,24,20,.16)',
      },
      transitionTimingFunction: {
        enter: 'cubic-bezier(.2,.9,.3,1)',
        state: 'cubic-bezier(.4,0,.2,1)',
        spring: 'cubic-bezier(.34,1.56,.64,1)',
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
