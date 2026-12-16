import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Relative base so the same build works on GitHub Pages (/Driving_LT_B/) and at a domain root.
export default defineConfig({
  base: './',
  plugins: [react()],
})
