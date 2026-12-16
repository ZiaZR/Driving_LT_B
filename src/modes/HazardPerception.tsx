import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, CircleAlert, Eye, Flag, Lightbulb, Play, RotateCcw, TriangleAlert } from 'lucide-react'
import { Car, SceneDefs } from '../components/TrafficSceneRenderer'
import { egoY, HAZARD_CLIPS, sample, scoreClip, type Actor, type HazardClip } from '../content/hazards'
import { useHotkeys, useLocalStorage } from '../hooks/useLocalStorage'

type Phase = 'list' | 'intro' | 'playing' | 'result' | 'review'

const EGO_SCREEN_Y = 320
const ASPHALT = '#2b303b'
const MARK = '#e5e7eb'

export default function HazardPerception() {
  const [best, setBest] = useLocalStorage<Record<string, number>>('hazard.best', {})
  const [clipIndex, setClipIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('list')
  const [t, setT] = useState(0)
  const [clicks, setClicks] = useState<number[]>([])
  const startRef = useRef(0)
  const clicksRef = useRef<number[]>([])
  const clip = HAZARD_CLIPS[clipIndex]

  // playback loop for both scored attempts and the debrief replay
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'review') return
    let raf = 0
    startRef.current = performance.now()
    const tick = (now: number) => {
      const elapsed = now - startRef.current
      setT(Math.min(elapsed, clip.durationMs))
      if (elapsed < clip.durationMs) raf = requestAnimationFrame(tick)
      else {
        if (phase === 'playing') {
          const { score } = scoreClip(clicksRef.current, clip.window)
          setBest((b) => (score > (b[clip.id] ?? -1) ? { ...b, [clip.id]: score } : b))
        }
        setPhase('result')
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase, clip, setBest])

  const result = scoreClip(clicks, clip.window)

  const play = (i = clipIndex) => {
    setClipIndex(i)
    clicksRef.current = []
    setClicks([])
    setT(0)
    setPhase('intro')
    window.scrollTo({ top: 0 })
  }
  const start = () => {
    clicksRef.current = []
    setClicks([])
    setT(0)
    setPhase('playing')
  }
  const register = () => {
    if (phase !== 'playing') return
    clicksRef.current = [...clicksRef.current, performance.now() - startRef.current]
    setClicks(clicksRef.current)
  }

  useHotkeys((e) => {
    if (phase === 'playing' && (e.key === ' ' || e.key.toLowerCase() === 'h')) {
      e.preventDefault()
      register()
    } else if (phase === 'intro' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      start()
    }
  })

  const total = HAZARD_CLIPS.reduce((a, c) => a + (best[c.id] ?? 0), 0)

  if (phase === 'list') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-white">Spot developing hazards early</h1>
            <p className="mt-1 max-w-2xl text-callout text-slate-600 dark:text-slate-400">
              Watch each clip and tap the scene<span className="desktop-only"> (or press Space)</span> as soon as you see a hazard starting to develop — something that would make you slow
              down, steer or stop. The earlier you react, the more points you score, up to 5 per clip. Tapping constantly scores nothing.
            </p>
          </div>
          <div className="ml-auto text-right">
            <p className="label-caps">Best total</p>
            <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white">
              {total}
              <span className="text-body text-slate-400">/{HAZARD_CLIPS.length * 5}</span>
            </p>
          </div>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {HAZARD_CLIPS.map((c, i) => (
            <li key={c.id}>
              <button type="button" onClick={() => play(i)} className="card group flex w-full items-center gap-4 p-4 text-left transition-colors hover:border-brand-green/60">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#0d1320]">
                  <HazardScene clip={c} t={c.window.start} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-slate-900 dark:text-white">{c.title}</p>
                  <p className="text-caption text-slate-500 dark:text-slate-400">{c.setting}</p>
                  <Stars score={best[c.id]} />
                </div>
                <Play size={18} className="text-slate-400 group-hover:text-brand-green" />
              </button>
            </li>
          ))}
        </ul>
        <p className="text-caption text-slate-500 dark:text-slate-400">
          Practice skill: the Regitra theory exam itself uses written questions, but spotting hazards early is what the risk-perception questions (category 1) test.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn-ghost pl-2 pr-4" onClick={() => { setPhase('list'); window.scrollTo({ top: 0 }) }} disabled={phase === 'playing'}>
          <ChevronLeft size={20} /> All clips
        </button>
        <div>
          <p className="label-caps">
            Clip {clipIndex + 1} of {HAZARD_CLIPS.length}
          </p>
          <h1 className="text-title3 font-extrabold text-slate-900 dark:text-white">{clip.title}</h1>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="relative select-none">
          <div
            className={`aspect-square overflow-hidden rounded-xl border bg-[#0d1320] ${phase === 'playing' ? 'cursor-crosshair border-brand-green' : 'border-slate-200 dark:border-cockpit-line'}`}
            onPointerDown={register}
            role={phase === 'playing' ? 'button' : undefined}
            aria-label={phase === 'playing' ? 'Hazard! Tap when you see a developing hazard' : undefined}
          >
            <HazardScene clip={clip} t={phase === 'intro' ? 0 : t} highlight={phase === 'review'} />
          </div>
          {phase === 'intro' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-black/60 p-6 text-center backdrop-blur-sm">
              <p className="text-callout text-slate-200">{clip.setting}</p>
              <button type="button" className="btn-primary px-6 py-3 text-body" onClick={start} autoFocus>
                <Play size={18} /> Start clip
              </button>
              <p className="text-caption text-slate-300">
                Tap the scene<span className="desktop-only"> or press Space</span> when you see a hazard developing.
              </p>
            </div>
          )}
          {phase === 'playing' && clicks.length > 0 && (
            <div className="pointer-events-none absolute right-3 top-3 flex gap-1">
              {clicks.map((c) => (
                <Flag key={c} size={16} className="text-amber-400" />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <section className="card p-5">
            <p className="label-caps mb-2">Timeline</p>
            <Timeline clip={clip} t={t} clicks={clicks} showWindow={phase === 'result' || phase === 'review'} />
            {phase === 'playing' && (
              <button type="button" className="btn mt-4 w-full border border-amber-500/60 py-3 text-body text-amber-700 hover:bg-amber-500/10 dark:text-amber-300" onClick={register}>
                <TriangleAlert size={18} /> Hazard! <span className="kbd">Space</span>
              </button>
            )}
          </section>

          {(phase === 'result' || phase === 'review') && (
            <section className="card overflow-hidden">
              <div className="flex items-center gap-4 border-b border-slate-200 px-5 py-4 dark:border-cockpit-line">
                <div className="font-mono text-4xl font-bold text-slate-900 dark:text-white">
                  {result.score}
                  <span className="text-xl text-slate-400">/5</span>
                </div>
                <div className="text-callout">
                  {result.cheating ? (
                    <p className="flex items-center gap-1.5 font-semibold text-rose-600 dark:text-rose-400">
                      <CircleAlert size={15} /> Too many taps — tapping in a pattern scores 0.
                    </p>
                  ) : result.hit !== undefined ? (
                    <p className="font-semibold text-emerald-600 dark:text-emerald-400">Hazard spotted {((result.hit - clip.window.start) / 1000).toFixed(1)} s after it began to develop.</p>
                  ) : (
                    <p className="font-semibold text-rose-600 dark:text-rose-400">{clicks.length ? 'Your taps were outside the hazard window.' : 'No tap — the hazard was missed.'}</p>
                  )}
                  <p className="text-caption text-slate-500 dark:text-slate-400">Best: {best[clip.id] ?? 0}/5</p>
                </div>
              </div>
              <div className="space-y-3 px-5 py-4">
                <p className="flex gap-2 text-callout text-slate-700 dark:text-slate-300">
                  <Eye size={16} className="mt-0.5 shrink-0 text-brand-green dark:text-brand-greenBright" />
                  <span>
                    <span className="font-semibold">Early clue: </span>
                    {clip.clue}
                  </span>
                </p>
                <p className="flex gap-2 text-callout leading-relaxed text-slate-700 dark:text-slate-300">
                  <Lightbulb size={16} className="mt-0.5 shrink-0 text-amber-500" />
                  {clip.debrief}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-200 px-5 py-4 dark:border-cockpit-line">
                <button type="button" className="btn-ghost" onClick={() => setPhase('review')} disabled={phase === 'review'}>
                  <Eye size={15} /> Watch with hazard marked
                </button>
                <button type="button" className="btn-ghost" onClick={() => play()}>
                  <RotateCcw size={15} /> Try again
                </button>
                {clipIndex < HAZARD_CLIPS.length - 1 && (
                  <button type="button" className="btn-primary ml-auto" onClick={() => play(clipIndex + 1)}>
                    Next clip <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

function Stars({ score }: { score?: number }) {
  if (score === undefined) return <p className="mt-1 text-caption text-slate-400">Not attempted</p>
  return (
    <p className="mt-1 flex items-center gap-1 text-caption text-slate-500 dark:text-slate-400" aria-label={`Best score ${score} of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`h-1.5 w-4 rounded-full ${i < score ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-cockpit-line'}`} />
      ))}
      <span className="ml-1 font-mono">{score}/5</span>
    </p>
  )
}

function Timeline({ clip, t, clicks, showWindow }: { clip: HazardClip; t: number; clicks: number[]; showWindow: boolean }) {
  const pct = (ms: number) => `${(ms / clip.durationMs) * 100}%`
  const fifth = (clip.window.end - clip.window.start) / 5
  return (
    <div>
      <div className="relative h-8 overflow-hidden rounded-md bg-slate-100 dark:bg-cockpit-bg">
        {showWindow &&
          [5, 4, 3, 2, 1].map((pts, i) => (
            <div
              key={pts}
              className="absolute inset-y-0 flex items-center justify-center border-r border-white/30 text-micro font-bold text-white"
              style={{ left: pct(clip.window.start + i * fifth), width: pct(fifth), background: `rgba(16,185,129,${0.85 - i * 0.14})` }}
            >
              {pts}
            </div>
          ))}
        <div className="absolute inset-y-0 w-0.5 bg-sky-500" style={{ left: pct(t) }} />
        {clicks.map((c) => (
          <div key={c} className="absolute inset-y-0 z-10 w-1 bg-amber-400 shadow-[0_0_0_1px_rgba(0,0,0,0.6)]" style={{ left: pct(c) }}>
            <Flag size={12} className="absolute -left-0.5 -top-0.5 fill-amber-400 text-black" />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between font-mono text-caption text-slate-500 dark:text-slate-400">
        <span>0 s</span>
        <span>{(clip.durationMs / 1000).toFixed(0)} s</span>
      </div>
      {showWindow && <p className="mt-2 text-caption text-slate-500 dark:text-slate-400">Green: the scoring window — earlier clicks score more. Amber flags: your clicks.</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Scene                                                              */
/* ------------------------------------------------------------------ */

function HazardScene({ clip, t, highlight = false }: { clip: HazardClip; t: number; highlight?: boolean }) {
  const ey = egoY(clip, t)
  const sy = (worldY: number) => EGO_SCREEN_Y - (worldY - ey)
  const dashOffset = ey % 40
  const { parking, crossingY, sideRoadY } = clip.road
  return (
    <svg viewBox="0 0 400 400" className="h-full w-full" role="img" aria-label={`${clip.title} — top-down view`}>
      <SceneDefs />
      <rect width="400" height="400" fill="url(#grass)" />
      <rect x="80" y="0" width="40" height="400" fill="#3f4654" />
      <rect x={parking ? 320 : 280} y="0" width="40" height="400" fill="#3f4654" />
      <rect x="120" y="0" width={parking ? 200 : 160} height="400" fill={ASPHALT} />
      {parking && <line x1="280" y1="0" x2="280" y2="400" stroke={MARK} strokeOpacity="0.35" strokeWidth="2" strokeDasharray="6 8" />}
      {sideRoadY !== undefined && (
        <g>
          <rect x={parking ? 320 : 280} y={sy(sideRoadY) - 35} width="120" height="70" fill={ASPHALT} />
          <line x1={parking ? 325 : 285} y1={sy(sideRoadY) - 33} x2={parking ? 325 : 285} y2={sy(sideRoadY)} stroke={MARK} strokeWidth="3" strokeDasharray="6 5" />
          <line x1="300" y1={sy(sideRoadY)} x2="400" y2={sy(sideRoadY)} stroke={MARK} strokeOpacity="0.7" strokeWidth="2" strokeDasharray="12 10" />
        </g>
      )}
      <line x1="121" y1="0" x2="121" y2="400" stroke={MARK} strokeOpacity="0.6" strokeWidth="2" />
      <line x1="200" y1={-40 + dashOffset} x2="200" y2="440" stroke={MARK} strokeWidth="3" strokeDasharray="20 20" opacity="0.85" />
      {crossingY !== undefined &&
        Array.from({ length: 8 }).map((_, i) => <rect key={i} x={124 + i * 20} y={sy(crossingY) - 16} width="11" height="32" fill={MARK} opacity="0.9" />)}

      {clip.actors.map((a) => (
        <ActorNode key={a.id} actor={a} t={t} sy={sy} highlight={highlight && !!a.hazard} />
      ))}

      <g transform={`translate(240 ${EGO_SCREEN_Y})`}>
        <Car color="#0ea5e9" you label="You" />
      </g>
    </svg>
  )
}

function ActorNode({ actor, t, sy, highlight }: { actor: Actor; t: number; sy: (y: number) => number; highlight: boolean }) {
  const k = sample(actor.keyframes, t)
  if (!k) return null
  const y = sy(k.y)
  if (y < -80 || y > 480) return null
  const rot = k.rot ?? 0
  let body
  switch (actor.kind) {
    case 'car':
      body = <Car color={actor.color} beam={false} />
      break
    case 'door-car': {
      const a = ((k.open ?? 0) * 65 * Math.PI) / 180
      body = (
        <g>
          <Car color={actor.color} beam={false} />
          {actor.occupied && <circle cx="-5" cy="-1" r="4" fill="#fde68a" stroke="#0b1220" strokeWidth="1" />}
          <line x1="-13" y1="-10" x2={-13 - 18 * Math.sin(a)} y2={-10 + 18 * Math.cos(a)} stroke={actor.color} strokeWidth="4" strokeLinecap="round" />
        </g>
      )
      break
    }
    case 'bus':
      body = (
        <g>
          <rect x="-16" y="-55" width="32" height="110" rx="5" fill={actor.color ?? '#0f766e'} />
          <rect x="-12" y="-51" width="24" height="10" rx="2" fill="#0b1220" opacity="0.85" />
          {[-30, -10, 10, 30].map((wy) => (
            <rect key={wy} x="-14" y={wy - 6} width="28" height="12" fill="rgba(255,255,255,0.12)" />
          ))}
        </g>
      )
      break
    case 'child':
    case 'pedestrian': {
      const s = actor.kind === 'child' ? 0.8 : 1
      body = (
        <g transform={`scale(${s})`}>
          <ellipse rx="9" ry="5.5" fill={actor.kind === 'child' ? '#fb923c' : '#f472b6'} />
          <circle r="4.5" fill="#fde68a" />
        </g>
      )
      break
    }
    case 'ball':
      body = (
        <g>
          <circle r="5" fill="#f8fafc" />
          <path d="M -5 0 A 5 5 0 0 0 5 0 Z" fill="#ef4444" />
        </g>
      )
      break
    case 'cyclist':
      body = (
        <g>
          <rect x="-2" y="-14" width="4" height="28" rx="2" fill="#0b1220" />
          <ellipse rx="7" ry="4" fill="#22c55e" />
          <circle cy="-3" r="3.5" fill="#fde68a" />
        </g>
      )
      break
    case 'pothole':
      body = <ellipse rx="10" ry="7" fill="#0b0f17" stroke="#1f2937" strokeWidth="2" />
      break
  }
  return (
    <g transform={`translate(${k.x} ${y}) rotate(${rot})`}>
      {body}
      {highlight && <circle r="30" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="6 5" className="animate-blink" />}
    </g>
  )
}
