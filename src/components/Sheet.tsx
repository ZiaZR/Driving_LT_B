import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** Bottom sheet with a scrim. Drag it down (or tap outside) to close. Replaces window.confirm and hosts detail views. */
export function Sheet({ open, onClose, title, children, label }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; label?: string }) {
  const panel = useRef<HTMLDivElement>(null)
  const start = useRef<number | null>(null)
  const [drag, setDrag] = useState(0)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null

  // Swipe down to dismiss, but only when the sheet is scrolled to the top.
  const down = (e: PointerEvent) => {
    if ((panel.current?.scrollTop ?? 0) > 0 || (e.target as HTMLElement).closest('button, a, input, select')) return
    start.current = e.clientY
  }
  const move = (e: PointerEvent) => {
    if (start.current === null) return
    setDrag(Math.max(0, e.clientY - start.current))
  }
  const up = () => {
    if (start.current === null) return
    start.current = null
    const dismiss = drag > 90
    setDrag(0)
    if (dismiss) onClose()
  }

  // Rendered into <body> so no animated ancestor can break position: fixed.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : undefined)}>
      <button type="button" aria-label="Close" className="animate-fade-in absolute inset-0 bg-black/40" style={{ opacity: 1 - Math.min(drag / 400, 0.6) }} onClick={onClose} />
      <div
        ref={panel}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        style={{ transform: drag ? `translateY(${drag}px)` : undefined, transition: drag ? 'none' : 'transform 0.25s cubic-bezier(.2,.9,.3,1)' }}
        className="animate-sheet-up relative max-h-[88dvh] w-full max-w-xl touch-pan-y overflow-y-auto rounded-t-2xl bg-white px-5 pb-safe shadow-e3 dark:bg-cockpit-raised"
      >
        <div className="sticky top-0 z-10 -mx-5 flex cursor-grab justify-center bg-inherit pb-2 pt-3">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        {title && <h2 className="mb-3 text-title3 font-bold">{title}</h2>}
        <div className="pb-5">{children}</div>
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmSheet({
  open,
  title,
  text,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = false,
  cancelDanger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  text?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  danger?: boolean
  /** The way out is the risky choice (e.g. "End session"): show it in red. */
  cancelDanger?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Sheet open={open} onClose={onCancel} title={title}>
      {text && <p className="text-body text-slate-600 dark:text-slate-300">{text}</p>}
      <div className="mt-5 grid gap-3">
        <button
          type="button"
          onClick={onConfirm}
          className={danger ? 'btn btn-lg w-full bg-brand-red text-white shadow-[0_4px_0_#8A1C20] active:translate-y-[2px] active:shadow-[0_2px_0_#8A1C20]' : 'btn-primary btn-lg w-full'}
        >
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel} className={cancelDanger ? 'btn btn-lg w-full text-brand-red hover:bg-brand-redSoft dark:text-rose-300 dark:hover:bg-rose-500/10' : 'btn-ghost btn-lg w-full'}>
          {cancelLabel}
        </button>
      </div>
    </Sheet>
  )
}
