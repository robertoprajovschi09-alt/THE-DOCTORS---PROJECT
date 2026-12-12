import { useMemo } from 'react'
import { create } from 'qrcode'

// Crisp on the phone and on A4, with a five-module white margin on every side.
export default function Code({ href, label }: { href: string; label: string }) {
  const { side, path } = useMemo(() => {
    const { modules: { size, data } } = create(href, { errorCorrectionLevel: 'M' })
    let path = ''
    for (let y = 0; y < size; y++) {
      let x = 0
      while (x < size) {
        const start = x
        while (x < size && data[y * size + x]) x++
        if (x > start) path += `M${start + 5} ${y + 5.5}h${x - start}`
        x++
      }
    }
    return { side: size + 10, path }
  }, [href])

  return <svg viewBox={`0 0 ${side} ${side}`} shapeRendering="crispEdges" aria-label={`Cod QR · ${label}`} role="img">
    <rect width={side} height={side} fill="#fff" />
    <path d={path} fill="none" stroke="#000" />
  </svg>
}
