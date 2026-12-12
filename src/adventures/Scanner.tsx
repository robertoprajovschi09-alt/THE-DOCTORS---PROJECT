import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { ArrowRight, Image as Picture, Keyboard, ScanLine, X } from 'lucide-react'
import s from './Media.module.css'

type Props = { startOnly?:boolean; onCode: (code: string) => void; busy: boolean }
const fallback = 'Alege o imagine cu QR-ul sau introdu codul manual.'

// A poster can point at the public demo while the scanner runs on a private
// preview. Extract only its code. Never open a URL or send it to the API.
function extract(raw: string) {
  const trimmed = raw.trim()
  const value = trimmed.startsWith(location.origin + '/') ? trimmed.slice(location.origin.length) : trimmed
  const link = /^(?:https:\/\/[^/?#\s]+)?\/?#\/(scan|misiune|room)\/([^/?#\s]+)\/?$/i.exec(value)
  const code = link ? link[2] : value
  if (link?.[1].toLowerCase() === 'room') return /^[a-z2-9]{6}$/i.test(code) ? 'ROOM-' + code.toUpperCase() : null
  return /^[a-z0-9._-]{1,128}$/i.test(code) ? code : null
}

type Decoder = typeof import('jsqr')['default']
function decode(canvas: HTMLCanvasElement, qr: Decoder) {
  const { width, height } = canvas
  const pixels = canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, width, height)
  return qr(pixels.data, width, height)?.data
}

function Camera({ stream, read, close }: { stream: MediaStream | null; read: Props['onCode']; close: (error?: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const scanned = useEffectEvent(read)
  const finish = useEffectEvent(close)
  useEffect(() => {
    const player = video.current!
    let cancelled = false
    let frame = 0

    const hide = () => {
      cancelled = true
      finish()
    }
    const leave = () => { if (stream && document.hidden) hide() }
    const fail = () => { if (!cancelled) finish('Camera nu este disponibilă. ' + fallback) }
    const timeout = window.setTimeout(() => finish('Scanarea s-a oprit. Încearcă din nou sau scrie codul.'), 60000)

    async function start(source: MediaStream) {
      try {
        source.getVideoTracks()[0].addEventListener('ended', fail, { once: true })
        player.muted = true
        player.srcObject = source
        await player.play()
        const { default: qr } = await import('jsqr')
        if (cancelled) return
        setReady(true)
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        const tick = () => {
          if (cancelled) return
          try {
            const w = player.videoWidth, h = player.videoHeight, edge = Math.min(w, h)
            if (edge && player.readyState >= 2) {
              const size = Math.min(640, edge)
              if (size !== canvas.width) canvas.width = canvas.height = size
              ctx.drawImage(player, (w - edge) / 2, (h - edge) / 2, edge, edge, 0, 0, size, size)
              const result = decode(canvas, qr)
              if (result) return scanned(result)
            }
            frame = window.setTimeout(tick, 160)
          } catch { fail() }
        }
        tick()
      } catch { fail() }
    }
    player.scrollIntoView({block:'center'})
    if (stream) void start(stream)
    window.addEventListener('pagehide', hide)
    document.addEventListener('visibilitychange', leave)
    return () => {
      cancelled = true
      clearTimeout(frame)
      clearTimeout(timeout)
      window.removeEventListener('pagehide', hide)
      document.removeEventListener('visibilitychange', leave)
      player.srcObject = null
    }
  }, [stream])

  return (
    <div className={s.camera}>
      <video ref={video} playsInline muted autoPlay aria-label="Previzualizare QR" />
      <div className={s.frame} />
      <span role="status">{ready ? 'Încadrează codul QR' : 'Se deschide camera…'}</span>
      <button type="button" aria-label="Închide camera" onClick={() => close()}><X size={20} /></button>
    </div>
  )
}

async function fromPhoto(file: File) {
  if (file.size > 20000000 || file.type === 'image/svg+xml') throw new Error()
  const image = new Image()
  const url = URL.createObjectURL(file)
  try {
    image.src = url
    const [, { default: qr }] = await Promise.all([image.decode(), import('jsqr')])
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 1500 / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.round(ratio * image.naturalWidth)
    canvas.height = Math.round(ratio * image.naturalHeight)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return decode(canvas, qr)
  } finally { URL.revokeObjectURL(url) }
}

export function Scanner({ onCode, busy, startOnly }: Props) {
  const [mode, setMode] = useState<'idle' | 'camera' | 'manual' | 'file'>('idle')
  const [error, setError] = useState('')
  const [value, setValue] = useState('')
  const [stream, setStream] = useState<MediaStream | null>(null)
  const attempt = useRef(0)
  const alive = useRef(false)
  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; attempt.current++ }
  }, [])
  useEffect(() => () => { stream?.getTracks().forEach(track => track.stop()) }, [stream])

  function closeCamera(message = '') {
    attempt.current++
    setStream(null)
    setError(message)
    setMode(message && !startOnly ? 'manual' : 'idle')
  }

  // Request the stream in the tap handler, while the browser still has user activation.
  async function openCamera() {
    const id = ++attempt.current
    setError('')
    setMode('camera')
    try {
      const source = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } })
      if (id !== attempt.current || document.hidden) {
        source.getTracks().forEach(track => track.stop())
        if (id === attempt.current) closeCamera()
        return
      }
      setStream(source)
    } catch (e) {
      if (id !== attempt.current) return
      const denied = e instanceof DOMException && e.name === 'NotAllowedError'
      closeCamera((denied ? 'Permite accesul la cameră din browser. ' : 'Camera nu este disponibilă. ') + fallback)
    }
  }

  function read(raw: string) {
    const code = extract(raw)
    if (mode === 'camera') closeCamera()
    else if (mode !== 'manual') setMode('idle')
    if (!code) return setError('Cod nerecunoscut. Folosește QR-ul sau codul scurt de la punctul de validare.')
    setError('')
    setValue('')
    if (!busy) onCode(code)
  }

  async function pick(file: File) {
    setMode('file')
    setError('')
    try {
      const result = await fromPhoto(file)
      if (!alive.current) return
      if (result) { setMode('idle'); return read(result) }
      setError('Nu am găsit un QR. Încearcă o poză mai clară cu întregul cod.')
    } catch {
      if (!alive.current) return
      setError('Alege o imagine JPG sau PNG de maximum 20 MB.')
    }
    setMode('idle')
  }

  if (mode === 'camera') {
    return <Camera stream={stream} read={read} close={closeCamera} />
  }

  return (
    <fieldset className={s.scan} disabled={busy || mode === 'file'} aria-label="Validare misiune">
      <button className={s.main} type="button" onClick={openCamera}>
        <ScanLine size={21} />
        {busy ? 'Se verifică…' : mode === 'file' ? 'Citesc imaginea…' : 'Scanează QR'}
      </button>
      {!startOnly && <div className={s.pair}>
        <label className={s.file}>
          <Picture size={17} />Din galerie
          <input type="file" accept="image/*" aria-label="Alege o imagine QR"
            onChange={e => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (file) void pick(file)
            }} />
        </label>
        <button type="button" aria-expanded={mode === 'manual'} onClick={() => {
          setError('')
          setMode(mode === 'manual' ? 'idle' : 'manual')
        }}><Keyboard size={17} />Cod manual</button>
      </div>}
      {!startOnly && mode === 'manual' && (
        <form className={s.field} onSubmit={e => { e.preventDefault(); read(value) }}>
          <input aria-label="Cod de validare" placeholder="Scrie codul" value={value}
            onChange={e => setValue(e.target.value)} maxLength={512} autoComplete="off"
            autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" />
          <button type="submit" aria-label="Validează codul" disabled={!value.trim()}><ArrowRight size={22} /></button>
        </form>
      )}
      {error && <p className={s.warning} role="alert">{startOnly ? error.replace(fallback,'Folosește camera telefonului pentru QR-ul de pornire.') : error}</p>}
    </fieldset>
  )
}
