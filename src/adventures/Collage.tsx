import { scopedKey } from '../demo/session.ts'
import { useEffect, useState } from 'react'
import { Download, ImagePlus, Lock, Share2, X } from 'lucide-react'
import s from './Media.module.css'

type Gallery = { photos: string[]; saved: boolean }
type Story = { file: File; url: string; photos: string[] }
const empty = ['', '', '']
const memory = new Map<string, Gallery>()

// Keep optional photos off the network. The first Summer validation scopes each
// collection. Only an explicit opt-in saves the resized JPEGs beyond this tab.
function localPhotos(scope: string, write?: string[]) {
  return new Promise<string[]>((resolve, reject) => {
    const open = indexedDB.open(scopedKey('nibiru.summer'), 1)
    open.onerror = open.onblocked = () => reject(new Error())
    open.onupgradeneeded = () => open.result.createObjectStore('photos')
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction('photos', write ? 'readwrite' : 'readonly')
      const store = tx.objectStore('photos')
      const read = write ? null : store.get(scope)
      if (write) {
        if (write.some(Boolean)) store.put(write, scope)
        else store.delete(scope)
      }
      tx.oncomplete = () => resolve(read?.result || empty)
      tx.onabort = tx.onerror = () => reject(new Error())
      db.close()
    }
  })
}

async function load(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

async function resize(file: File) {
  if (file.size > 20000000 || file.type === 'image/svg+xml') throw new Error()
  const url = URL.createObjectURL(file)
  try {
    const img = await load(url)
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 1500 / Math.max(img.naturalWidth, img.naturalHeight))
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.9)
  } finally { URL.revokeObjectURL(url) }
}

// Photo centres, frame sizes and rotation in a 1080 × 1920 story.
const arrangements = [
  [[540, 1100, 898, 1160, -4]],
  [[513, 805, 851, 596, -5], [568, 1398, 851, 596, 5]],
  [[540, 791, 869, 553, -4], [295, 1431, 472, 621, -6], [778, 1414, 468, 634, 6]],
]

async function poster(photos: string[]) {
  const images = await Promise.all(photos.filter(Boolean).map(load))
  await document.fonts.ready
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const c = canvas.getContext('2d')!
  const pink = '#ff95cc', ink = '#090909', gold = '#ffcc5e'
  c.fillStyle = pink
  c.fillRect(0, 0, 1080, 1920)
  c.textAlign = 'center'
  function title(word: string, x: number, y: number, size: number, width: number) {
    c.font = '900 ' + size + 'px Inter, sans-serif'
    c.fillStyle = ink
    c.fillText(word, x, y, width)
  }
  title('SUMMER', 540, 245, 220, 947)
  title('DUMP', 429, 422, 221, 735)
  title('N I B I R U', 151, 66, 34, 196)
  title('COSTINEȘTI', 908, 66, 34, 231)
  c.fillStyle = ink
  c.fillRect(279, 49, 477, 5)
  function flare(x: number, y: number, r: number) {
    c.beginPath()
    for (let i = 0; i < 28; i++) {
      const radius = r * (i % 2 ? 0.67 : 1)
      c.lineTo(x + radius * Math.cos(i * Math.PI / 14), y + radius * Math.sin(i * Math.PI / 14))
    }
    c.closePath()
    c.fillStyle = gold
    c.fill()
    c.strokeStyle = ink
    c.lineWidth = 6
    c.stroke()
  }
  flare(916, 347, 109)
  c.save()
  c.translate(916, 347)
  c.rotate(-0.2)
  c.beginPath()
  c.arc(0, 0, 45, 0.25, Math.PI - 0.25)
  c.stroke()
  for (const x of [-18, 18]) {
    c.beginPath()
    c.ellipse(x, -19, 6, 15, 0, 0, Math.PI * 2)
    c.fillStyle = ink
    c.fill()
  }
  c.restore()

  images.forEach((image, i) => {
    const [x, y, w, h, angle] = arrangements[images.length - 1][i]
    c.save()
    c.translate(x, y)
    c.rotate(angle * Math.PI / 180)
    c.fillStyle = ink
    c.fillRect(-w / 2 + 11, -h / 2 + 14, w, h)
    c.fillStyle = '#fffefa'
    c.fillRect(-w / 2, -h / 2, w, h)
    c.strokeStyle = ink
    c.lineWidth = 5
    c.strokeRect(-w / 2, -h / 2, w, h)
    const iw = w - 42, ih = h - 85
    const scale = Math.max(iw / image.naturalWidth, ih / image.naturalHeight)
    const sw = iw / scale, sh = ih / scale
    c.drawImage(image, (image.naturalWidth - sw) / 2, (image.naturalHeight - sh) / 2,
      sw, sh, -w / 2 + 21, -h / 2 + 21, iw, ih)
    title('NIBIRU   /   0' + (i + 1), 0, h / 2 - 22, 27, w - 55)
    c.restore()
  })
  flare(133, 597, 60)
  c.fillStyle = ink
  c.fillRect(0, 1810, 1080, 110)
  c.fillStyle = '#fff'
  c.font = '900 42px Inter, sans-serif'
  c.fillText('PAȘAPORTUL MEU     ·     NIBIRU', 540, 1880, 930)
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => b ? resolve(b) : reject(new Error()), 'image/jpeg', 0.94))
  return new File([blob], 'nibiru-summer-dump.jpg', { type: blob.type })
}

function Preview({ photos }: { photos: string[] }) {
  const [story, setStory] = useState<Story>()
  const [error, setError] = useState('')
  useEffect(() => {
    let closed = false
    let url = ''
    poster(photos).then(file => {
      if (closed) return
      url = URL.createObjectURL(file)
      setError('')
      setStory({ file, url, photos })
    }).catch(() => { if (!closed) setError('Nu am putut crea poza. Alege altă fotografie.') })
    return () => {
      closed = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [photos])

  if (!story || story.photos !== photos) return <p role="status">{error || 'Pregătesc colajul…'}</p>
  const data = { files: [story.file] }
  const share = async () => {
    try { await navigator.share(data) } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setError('Descarcă imaginea și distribuie-o din galerie.')
    }
  }
  return (
    <>
      <img className={s.story} src={story.url} alt="Colaj Summer Dump" />
      <div className={s.pair}>
        <a href={story.url} download={story.file.name}><Download size={16} />Descarcă</a>
        {navigator.canShare?.(data) && <button type="button" onClick={share}><Share2 size={16} />Distribuie</button>}
      </div>
      {error && <p className={s.note} role="status">{error}</p>}
    </>
  )
}

function Editor({ count, scope }: { count: number; scope: string }) {
  const [gallery, setGallery] = useState(() => memory.get(scope))
  const [working, setWorking] = useState(false)
  const [pending, setPending] = useState<boolean>()
  const [error, setError] = useState('')
  useEffect(() => {
    if (memory.has(scope)) return
    let cancelled = false
    void localPhotos(scope).catch(() => empty).then(photos => {
      if (!cancelled) setGallery({ photos, saved: photos.some(Boolean) })
    })
    return () => { cancelled = true }
  }, [scope])

  if (!gallery) return <p className={s.note} role="status">Deschid colajul…</p>
  const { photos, saved } = gallery
  const selected = photos.some(Boolean)

  async function change(keep: boolean, index?: number, file?: File) {
    setWorking(true)
    if (index === undefined) setPending(keep)
    setError('')
    try {
      const next = photos.slice()
      if (index !== undefined) next[index] = file ? await resize(file) : ''
      if (saved || keep) {
        try {
          await localPhotos(scope, keep ? next : empty)
        } catch {
          setError(saved ? 'Nu am putut actualiza copia locală. Încearcă din nou.' : 'Nu pot salva în browser. Descarcă imaginea înainte de a închide fila.')
          if (saved) return
          keep = false
        }
      }
      const updated = { photos: index === undefined ? photos : next, saved: keep && next.some(Boolean) }
      memory.set(scope, updated)
      setGallery(updated)
    } catch { setError('Alege o fotografie JPG sau PNG de maximum 20 MB.') }
    finally { setWorking(false); setPending(undefined) }
  }

  return (
    <section className={s.editor} aria-label="Colaj Summer Dump">
      <strong>Colajul tău <span>9 × 16</span></strong>
      <p className={s.note}>Pozele pentru colaj sunt opționale și rămân pe dispozitivul tău.</p>
      <div className={s.photos}>
        {photos.map((photo, i) => (
          <div className={s.slot} key={i}>
            {i >= count ? <Lock size={18} aria-label="Se deblochează la următoarea scanare" /> : (
              <>
                <label className={s.file}>
                  {photo ? <img src={photo} alt="" /> : <><ImagePlus size={22} />0{i + 1}</>}
                  <input type="file" accept="image/*" aria-label={(photo ? 'Înlocuiește' : 'Adaugă') + ' fotografia ' + (i + 1)}
                    disabled={working} onChange={e => {
                      const file = e.target.files?.[0]
                      e.target.value = ''
                      if (file) void change(saved, i, file)
                    }} />
                </label>
                {photo && <button type="button" aria-label={'Șterge fotografia ' + (i + 1)}
                  disabled={working} onClick={() => void change(saved, i)}><X size={16} /></button>}
              </>
            )}
          </div>
        ))}
      </div>
      {working && <p className={s.note} role="status">Pregătesc pozele…</p>}
      {error && <p className={s.warning} role="alert">{error}</p>}
      {selected && (
        <>
          <label className={s.stay}>
            <input type="checkbox" checked={pending ?? saved} disabled={working} onChange={e => void change(e.target.checked)} />
            Păstrează pozele în acest browser
          </label>
          {!saved && <p className={s.note}>Fără salvare, pozele dispar la reîncărcarea paginii.</p>}
          <Preview photos={photos} />
        </>
      )}
    </section>
  )
}

export function Collage({ count, scope = 'local' }: { count: number; scope?: string }) {
  if (!count) return <p className={s.note}>La prima scanare deblochezi colajul foto opțional.</p>
  return <Editor key={scope} count={count} scope={scope} />
}
