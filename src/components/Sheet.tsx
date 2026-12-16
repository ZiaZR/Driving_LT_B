import { useEffect, type ReactNode } from 'react'

/** Bottom sheet with a scrim. Replaces window.confirm and hosts detail views. */
export function Sheet({ open, onClose, title, children, label }: { open: boolean; onClose: () => void; title?: ReactNode; children: ReactNode; label?: string }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : undefined)}>
      <button type="button" aria-label="Close" className="animate-fade-in absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="animate-sheet-up relative max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-2xl bg-white px-5 pb-safe shadow-e3 dark:bg-cockpit-raised">
        <div className="sticky top-0 -mx-5 flex justify-center bg-inherit pb-2 pt-3">
          <span className="h-1 w-9 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        {title && <h2 className="mb-3 text-title3 font-bold">{title}</h2>}
        <div className="pb-5">{children}</div>
      </div>
    </div>
  )
}

/** Confirm dialog as a bottom sheet: one clear primary action, one way out. */
export function ConfirmSheet({
  open,
  title,
  text,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  text?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  danger?: boolean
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
        <button type="button" onClick={onCancel} className="btn-ghost btn-lg w-full">
          {cancelLabel}
        </button>
      </div>
    </Sheet>
  )
}
