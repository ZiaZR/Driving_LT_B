/**
 * Small rewards that make answering feel alive: haptics, optional sounds and confetti.
 * Everything fails silently where a device or browser does not support it.
 */
import { readStorage } from '../hooks/useLocalStorage'

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function haptic(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* not supported */
  }
}

let ctx: AudioContext | null = null
function tone(freqs: number[], step = 0.09, gain = 0.06) {
  if (!readStorage<boolean>('sound', true)) return
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    ctx ??= new AC()
    const t0 = ctx.currentTime
    freqs.forEach((f, i) => {
      const osc = ctx!.createOscillator()
      const g = ctx!.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      const t = t0 + i * step
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(gain, t + 0.015)
      g.gain.exponentialRampToValueAtTime(0.0001, t + step * 1.8)
      osc.connect(g).connect(ctx!.destination)
      osc.start(t)
      osc.stop(t + step * 2)
    })
  } catch {
    /* audio blocked */
  }
}

export const feedback = {
  tap: () => haptic(8),
  correct: () => {
    haptic(15)
    tone([660, 990])
  },
  wrong: () => {
    haptic([30, 40, 30])
    tone([300, 220], 0.12, 0.05)
  },
  celebrate: () => {
    haptic([20, 40, 20, 40, 40])
    tone([523, 659, 784, 1046], 0.1)
    confetti()
  },
}

const CONFETTI_COLOURS = ['#0A7D4F', '#34C486', '#FDB913', '#C1272D', '#FFFFFF']

/** A short burst of confetti in the brand colours. */
export function confetti(pieces = 70) {
  if (typeof document === 'undefined' || reducedMotion()) return
  const host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < pieces; i++) {
    const p = document.createElement('span')
    p.className = 'confetti-piece'
    p.style.left = `${Math.random() * 100}vw`
    p.style.background = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length]
    p.style.animationDelay = `${Math.random() * 0.35}s`
    p.style.animationDuration = `${1.4 + Math.random() * 1}s`
    p.style.transform = `rotate(${Math.random() * 360}deg)`
    host.appendChild(p)
  }
  document.body.appendChild(host)
  window.setTimeout(() => host.remove(), 3000)
}
