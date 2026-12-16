// Renders the app icons (PNG) used by the web app manifest from inline SVG.
// Run with: node scripts/make-icons.mjs
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'

const sign = (scale) => `
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
    <rect x="14" y="14" width="36" height="36" transform="rotate(45 32 32)" fill="#fff"/>
    <rect x="20" y="20" width="24" height="24" transform="rotate(45 32 32)" fill="#F5B301"/>
  </g>`
const rounded = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#090D16"/>${sign(1)}</svg>`
// maskable: full-bleed background, artwork inside the 80% safe zone
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#090D16"/>${sign(0.72)}</svg>`

const out = [
  ['public/icons/icon-192.png', rounded, 192],
  ['public/icons/icon-512.png', rounded, 512],
  ['public/icons/maskable-512.png', maskable, 512],
  ['public/icons/apple-touch-icon.png', maskable, 180],
]
for (const [file, svg, size] of out) {
  writeFileSync(file, new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng())
  console.log('wrote', file)
}
