import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Eye, Flag, Lightbulb, Play, RotateCcw, TriangleAlert, X } from 'lucide-react'
import { Car, SceneDefs } from '../components/TrafficSceneRenderer'
import { egoY, HAZARD_CLIPS, sample, scoreClip, type Actor, type HazardClip } from '../content/hazards'
import { useHotkeys, useLocalStorage } from '../hooks/useLocalStorage'
import { feedback } from '../lib/feedback'
import FeedbackBanner from '../components/FeedbackBanner'
import { TOPIC_TINT } from '../components/topicIcons'

type Phase = 'list' | 'intro' | 'playing' | 'result' | 'review'

const EGO_SCREEN_Y = 320
const ASPHALT = '#2b303b'
const MARK = '#e5e7eb'

export default function HazardPerception({ onFocusChange }: { onFocusChange?: (focus: boolean) => void }) {
  const [best, setBest] = useLocalStorage<Record<string, number>>('hazard.best', {})
  const [how, setHow] = useState(false)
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
          if (score === 5) feedback.celebrate()
          else if (score >= 3) feedback.correct()
          else feedback.wrong()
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
  const inClip = phase !== 'list'

  // A clip runs full screen, like a Learn session; the list keeps the app chrome.
  useEffect(() => {
    onFocusChange?.(inClip)
  }, [inClip, onFocusChange])
  useEffect(() => () => onFocusChange?.(false), [onFocusChange])

  if (phase === 'list') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-title1 font-black leading-tight">Spot hazards early</h1>
          <p className="mt-1 text-callout text-slate-600 dark:text-slate-300">Tap the moment a hazard starts to develop. Earlier taps score more.</p>
          <button type="button" onClick={() => setHow((v) => !v)} aria-expanded={how} className="mt-1 flex min-h-[44px] items-center gap-1 text-callout font-bold text-brand-green dark:text-brand-greenBright">
            How scoring works <ChevronDown size={18} className={`transition-transform ${how ? 'rotate-180' : ''}`} />
          </button>
          {how && (
            <p className="mt-1 rounded-lg bg-slate-100 p-4 text-callout text-slate-700 dark:bg-cockpit-raised dark:text-slate-200">
              A hazard is something that would make you slow down, steer or stop. Each clip scores up to 5 points: the earlier you tap inside the hazard window, the more you get. Tapping constantly
              scores nothing.
            </p>
          )}
        </div>

        <section className="card flex items-center gap-4 p-4">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-md ${TOPIC_TINT[1]}`}>
            <Eye size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold">
              Best total <span className="tabular-nums">{total}</span>
              <span className="text-slate-500 dark:text-slate-400">/{HAZARD_CLIPS.length * 5}</span>
            </p>
            <div className="mt-2 flex gap-1.5" aria-hidden="true">
              {HAZARD_CLIPS.map((c) => {
                const b = best[c.id]
                return <span key={c.id} className={`h-2.5 flex-1 rounded-full ${b === undefined ? 'bg-slate-200 dark:bg-cockpit-line' : b >= 4 ? 'bg-brand-green dark:bg-brand-greenBright' : b >= 2 ? 'bg-brand-yellow' : 'bg-brand-red/70'}`} />
              })}
            </div>
          </div>
        </section>

        <ul className="grid gap-3 sm:grid-cols-2">
          {HAZARD_CLIPS.map((c, i) => (
            <li key={c.id} className="stagger-item" style={{ animationDelay: `${i * 50}ms` }}>
              <button type="button" onClick={() => play(i)} className="card group flex w-full items-center gap-4 p-3 text-left transition active:scale-[0.98]">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-[#0d1320]">
                  <HazardScene clip={c} t={c.window.start} />
                  <span className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-brand-yellow text-amber-950 shadow-e1">
                    <TriangleAlert size={16} strokeWidth={2.5} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold text-slate-900 dark:text-white">{c.title}</p>
                  <p className="text-caption text-slate-500 dark:text-slate-400">{c.setting}</p>
                  <Stars score={best[c.id]} />
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-greenSoft text-brand-green dark:bg-brand-green/15 dark:text-brand-greenBright">
                  <Play size={18} className="fill-current" />
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="text-caption text-slate-500 dark:text-slate-400">
          Practice skill: the Regitra theory exam uses written questions, but spotting hazards early is what the risk-perception questions (topic 1) test.
        </p>
      </div>
    )
  }

  const done = phase === 'result' || phase === 'review'
  const last = clipIndex >= HAZARD_CLIPS.length - 1
  const verdict = result.score === 5 ? 'Perfect! 5/5' : result.score >= 3 ? `${result.score}/5 — well spotted` : result.score > 0 ? `${result.score}/5 — a bit late` : 'Missed it — 0/5'

  return (
    <div className="flex min-h-[calc(100dvh-1rem)] flex-col">
      <div className="sticky top-0 z-20 -mx-4 flex items-center gap-2 bg-app/95 px-2 py-2 backdrop-blur dark:bg-cockpit-bg/95">
        <button
          type="button"
          onClick={() => {
            setPhase('list')
            window.scrollTo({ top: 0 })
          }}
          disabled={phase === 'playing'}
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/60 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-cockpit-raised"
          aria-label="Back to all clips"
        >
          <X size={26} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-caption font-bold text-slate-500 dark:text-slate-400">
            Clip {clipIndex + 1} of {HAZARD_CLIPS.length}
          </p>
          <h1 className="truncate text-title3 font-black">{clip.title}</h1>
        </div>
      </div>

      <div className={`flex-1 pt-2 ${done ? 'pb-64' : phase === 'playing' ? 'pb-32' : 'pb-8'}`}>
        <div className="relative select-none">
          <div
            className={`aspect-square overflow-hidden rounded-2xl border-2 bg-[#0d1320] ${phase === 'playing' ? 'cursor-crosshair border-brand-green' : 'border-transparent'}`}
            onPointerDown={register}
            role={phase === 'playing' ? 'button' : undefined}
            aria-label={phase === 'playing' ? 'Hazard! Tap when you see a developing hazard' : undefined}
          >
            <HazardScene clip={clip} t={phase === 'intro' ? 0 : t} highlight={phase === 'review'} />
          </div>
          {phase === 'intro' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-2xl bg-black/60 p-6 text-center backdrop-blur-sm">
              <p className="text-body font-semibold text-white">{clip.setting}</p>
              <button type="button" className="btn-primary btn-lg px-8" onClick={start} autoFocus>
                <Play size={20} className="fill-current" /> Start clip
              </button>
              <p className="text-callout text-slate-200">
                Tap the scene<span className="desktop-only"> or press Space</span> when you see a hazard developing.
              </p>
            </div>
          )}
          {phase === 'playing' && clicks.length > 0 && (
            <div className="pointer-events-none absolute right-3 top-3 flex gap-1">
              {clicks.map((c) => (
                <Flag key={c} size={18} className="animate-pop fill-brand-yellow text-amber-400" />
              ))}
            </div>
          )}
        </div>

        <section className="card mt-4 p-4">
          <p className="label-caps mb-2">Timeline</p>
          <Timeline clip={clip} t={t} clicks={clicks} showWindow={done} />
        </section>

        {done && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <button type="button" className="btn-ghost" onClick={() => setPhase('review')} disabled={phase === 'review'}>
              <Eye size={18} /> Show hazard
            </button>
            <button type="button" className="btn-ghost" onClick={() => play()}>
              <RotateCcw size={18} /> Try again
            </button>
          </div>
        )}
      </div>

      {phase === 'playing' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-app/95 pb-safe backdrop-blur dark:border-cockpit-line dark:bg-cockpit-bg/95">
          <div className="mx-auto max-w-xl px-4 py-3">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault()
                register()
              }}
              className="btn btn-lg w-full bg-brand-yellow text-title2 font-black text-amber-950 shadow-[0_5px_0_#B7860B] active:translate-y-[3px] active:scale-[0.98] active:shadow-[0_2px_0_#B7860B]"
            >
              <TriangleAlert size={24} strokeWidth={2.5} /> Hazard!
            </button>
          </div>
        </div>
      )}

      {done && (
        <FeedbackBanner
          key={`${clip.id}-${clicks.join()}`}
          correct={result.score >= 3}
          title={verdict}
          detail={
            <span className="text-callout">
              {result.cheating
                ? 'Too many taps — tapping in a pattern scores 0.'
                : result.hit !== undefined
                  ? `Spotted ${((result.hit - clip.window.start) / 1000).toFixed(1)} s after it began to develop. Best: ${best[clip.id] ?? 0}/5.`
                  : clicks.length
                    ? 'Your taps were outside the hazard window.'
                    : 'No tap — the hazard was missed.'}
            </span>
          }
          why={
            <div className="space-y-3">
              <p className="flex gap-2 text-callout text-slate-700 dark:text-slate-200">
                <Eye size={18} className="mt-0.5 shrink-0 text-brand-green dark:text-brand-greenBright" />
                <span>
                  <span className="font-bold">Early clue: </span>
                  {clip.clue}
                </span>
              </p>
              <p className="flex gap-2 text-callout leading-relaxed text-slate-700 dark:text-slate-200">
                <Lightbulb size={18} className="mt-0.5 shrink-0 text-amber-500" />
                {clip.debrief}
              </p>
            </div>
          }
          onContinue={() => (last ? setPhase('list') : play(clipIndex + 1))}
          continueLabel={last ? 'All clips' : 'Next clip'}
        />
      )}
    </div>
  )
}

function Stars({ score }: { score?: number }) {
  if (score === undefined) return <p className="mt-1 text-caption text-slate-400">Not attempted</p>
  return (
    <p className="mt-1 flex items-center gap-1 text-caption text-slate-500 dark:text-slate-400" aria-label={`Best score ${score} of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} className={`h-2 w-4 rounded-full ${i < score ? 'bg-brand-yellow' : 'bg-slate-200 dark:bg-cockpit-line'}`} />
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
              className="absolute inset-y-0 flex items-center justify-center border-r border-white/30 text-caption font-black text-white"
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
      {showWindow && <p className="mt-2 text-caption text-slate-500 dark:text-slate-400">Green: the scoring window — earlier taps score more. Yellow flags: your taps. The blue car is you.</p>}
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
        <Car color="#0ea5e9" you />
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
