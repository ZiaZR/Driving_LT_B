import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Nunito: rounded, friendly and highly legible; covers Lithuanian and Cyrillic (RU glossary).
import '@fontsource-variable/nunito'
import './index.css'
import App from './App'
import { migrateLegacyStorage } from './lib/migrate'

migrateLegacyStorage()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline support (production only, so the dev server is never cached)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined)
  })
}
