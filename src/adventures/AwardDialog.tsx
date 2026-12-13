import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { RotateCcw, X } from 'lucide-react'
import { Wordmark } from '../map/FestivalMap'
import { usePrefs } from '../ui/prefs'
import s from './Celebration.module.css'

type Props = {
  title: string; onClose: () => void; children: ReactNode
  preview?: boolean; onReplay?: () => void; color?: string; layout?: string
}

export function AwardDialog({ title, onClose, children, preview, onReplay, color='purple', layout }: Props) {
  const en = usePrefs().lang === 'en'
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    node.showModal()
    node.focus({preventScroll: true})
    return () => {
      node.close()
    }
  }, [])
  const action = onReplay ? (en ? 'Replay animation' : 'Reia animația') : (en ? 'Close map' : 'Închide harta')
  return createPortal(
    <dialog ref={dialog} className={s.wrap} style={{'--c': 'var(--'+color+')'} as CSSProperties}
      onCancel={e => { e.preventDefault(); e.stopPropagation(); onClose() }} aria-label={title}>
      <div className={s.sky} aria-hidden="true"/>
      <div className={s.viewport}><div className={layout ?? s.content}>
        <div className={s.brand}>
          {preview && <small>Demo</small>}
          <Wordmark/>
          <button type="button" onClick={onReplay ?? onClose} aria-label={action} title={action}>
            {onReplay ? <RotateCcw size={19}/> : <X size={21}/>}
          </button>
        </div>
        {children}
      </div></div>
    </dialog>, document.body,
  )
}
