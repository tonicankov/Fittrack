import { useEffect, useRef, type ReactNode } from 'react'
import { CloseIcon } from './Icons'

interface Props {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  /** Stays above the content while it scrolls, e.g. a search field. */
  toolbar?: ReactNode
}

/** A modal panel: slides up from the bottom on phones, centred on wide screens. */
export default function Sheet({ title, open, onClose, children, toolbar }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself
        if (e.target === ref.current) onClose()
      }}
    >
      {open && (
        <div className="sheet-body">
          <header className="sheet-head">
            <h2>{title}</h2>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <CloseIcon />
            </button>
          </header>
          {toolbar && <div className="sheet-toolbar">{toolbar}</div>}
          <div className="sheet-content">{children}</div>
        </div>
      )}
    </dialog>
  )
}
