// Renders the Šviesa app icons (PNG) used by the web app manifest from inline SVG.
// Run with: node scripts/make-icons.mjs
import { Resvg } from '@resvg/resvg-js'
import { writeFileSync } from 'node:fs'

// Šviesa: a traffic light whose lamps run yellow, green, red (the Lithuanian flag).
const light = (scale) => `
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
    <rect x="23" y="9" width="18" height="46" rx="9" fill="#1C2129"/>
    <circle cx="32" cy="19" r="5.5" fill="#FDB913"/>
    <circle cx="32" cy="32" r="5.5" fill="#006A44"/>
    <circle cx="32" cy="45" r="5.5" fill="#C1272D"/>
  </g>`
const rounded = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#0E1116"/>${light(1)}</svg>`
// maskable: full-bleed background, artwork inside the 80% safe zone
const maskable = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#0E1116"/>${light(0.78)}</svg>`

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
