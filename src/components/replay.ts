/**
 * Replay geometry for junction scenes. Paths are in a vehicle's local frame: the
 * vehicle starts at (0,0) heading up (−y); the junction box edge is at absolute y=250.
 */
import { useEffect, useState } from 'react'

export type ReplayMove = 'straight' | 'left' | 'right'
interface Pt {
  x: number
  y: number
}

function buildPath(move: ReplayMove, baseY: number): Pt[] {
  const edge = 250 - baseY
  const pts: Pt[] = [{ x: 0, y: 0 }, { x: 0, y: edge }]
  if (move === 'straight') {
    pts.push({ x: 0, y: -(baseY + 80) })
    return pts
  }
  const r = move === 'right' ? 25 : 75
  const cx = move === 'right' ? r : -r
  for (let i = 1; i <= 16; i++) {
    const t = i / 16
    const th = move === 'right' ? Math.PI * (1 + t / 2) : -Math.PI * (t / 2)
    pts.push({ x: cx + r * Math.cos(th), y: edge + r * Math.sin(th) })
  }
  const last = pts[pts.length - 1]
  pts.push({ x: last.x + (move === 'right' ? 320 : -420), y: last.y })
  return pts
}

/** Position and heading (degrees, 0 = up, clockwise) at fraction p of the path. */
export function pointOnPath(move: ReplayMove, baseY: number, p: number): { x: number; y: number; heading: number } {
  const pts = buildPath(move, baseY)
  const seg = pts.slice(1).map((b, i) => Math.hypot(b.x - pts[i].x, b.y - pts[i].y))
  const total = seg.reduce((a, b) => a + b, 0)
  let d = Math.max(0, Math.min(1, p)) * total
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const a = pts[i]
      const b = pts[i + 1]
      const f = seg[i] ? Math.min(1, d / seg[i]) : 0
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, heading: (Math.atan2(b.x - a.x, -(b.y - a.y)) * 180) / Math.PI }
    }
    d -= seg[i]
  }
  return { x: 0, y: 0, heading: 0 }
}

export const STAGE_MS = 1700
const MOVE_MS = 1500
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/**
 * Animates vehicles stage by stage whenever `token` changes (token 0 = idle).
 * Returns progress 0–1 per label, or null when idle.
 */
export function useReplay(stages: string[][] | undefined, token: number): Record<string, number> | null {
  const [progress, setProgress] = useState<Record<string, number> | null>(null)
  useEffect(() => {
    if (!stages || !token) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = reduced ? Number.POSITIVE_INFINITY : now - start
      const next: Record<string, number> = {}
      stages.forEach((s, i) => s.forEach((l) => (next[l] = ease(Math.max(0, Math.min(1, (t - i * STAGE_MS) / MOVE_MS))))))
      setProgress(next)
      if (t < stages.length * STAGE_MS) raf = requestAnimationFrame(tick)
      else setTimeout(() => setProgress(null), 600)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stages, token])
  return progress
}
