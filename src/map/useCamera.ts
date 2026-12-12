import { useEffectEvent, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { Point } from './walk'

type Camera = { x: number; y: number; k: number }
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
const limit = (k: number) => clamp(k, 0.175, 3.8)
function bound(c: Camera, r: DOMRect) {
  const mx = r.left + r.width / 2, my = r.top + r.height / 2
  // Always keep part of the site in reach, even while scrolling beyond its edge.
  const dx = Math.min(140 * c.k, r.width / 3), dy = Math.min(100 * c.k, r.height / 3)
  return { ...c, x: clamp(c.x, mx - 1700*c.k + dx, mx - dx), y: clamp(c.y, my - 913*c.k + dy, my - dy) }
}
function zoomAt(c: Camera, factor: number, x: number, y: number, r: DOMRect) {
  const k = limit(c.k * factor)
  return bound({ x: x + (c.x - x)*k/c.k, y: y + (c.y - y)*k/c.k, k }, r)
}
function framePoints(a: Point[], r: DOMRect, cap: number) {
  const xs = a.map(p => p[0]), ys = a.map(p => p[1])
  const x = Math.min(...xs), y = Math.min(...ys)
  const w = Math.max(...xs) - x, h = Math.max(...ys) - y
  const floor = Math.min(.175, Math.max(.09,(r.height - 80) / Math.max(h,1)))
  const k = Math.max(floor,Math.min((r.width - 80) / Math.max(w,1), (r.height - 105) / Math.max(h,1), cap))
  return bound({ x: r.left + r.width / 2 - (x + w/2)*k, y: r.top + r.height / 2 - (y + h/2)*k + 8, k },r)
}
function initial(r: DOMRect) {
  if (window.innerWidth < 800 && window.innerHeight > 475) {
    // At phone scale prioritise legible central landmarks. The overview fits both entrances.
    const k = limit(Math.min((r.width - 22)/633, Math.max(r.height/830,.395)))
    return {x:r.left+r.width/2-k*1135,y:r.top+r.height/2-k*465,k}
  }
  const tight = r.width < 630 && r.height > 420
  const k = limit(Math.min((r.width - (tight ? 36 : 52)) / (tight ? 873 : 1030), r.height / (tight ? 758 : 856)))
  return { x:r.left + r.width/2 - k*(tight ? 1125 : 1152), y:r.top+r.height/2 - k*(tight ? 470 : 449), k }
}
function gesture(points: Map<number,Point>) {
  const [a, b] = Array.from(points.values())
  return b ? [(a[0]+b[0])/2, (a[1]+b[1])/2, Math.hypot(a[0]-b[0], a[1]-b[1])] : [...a, 0]
}
export function useCamera(focus: Point[], selected: boolean, key: string, close: () => void, embedded = false) {
  const canvas = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [cam, move] = useState<Camera>({x:0,y:0,k:0})
  const [dragging, setDragging] = useState(false)
  const contacts = useRef(new Map<number,Point>())
  const moved = useRef(false)
  const down = useRef<Point>([0,0])

  // In an embedded map the parent may scroll. Keep geometry and gestures
  // relative to the canvas, including while its viewport position changes.
  const rect = () => {
    const r = frame.current!.getBoundingClientRect()
    if (!embedded) return r
    const box = canvas.current!.getBoundingClientRect()
    return new DOMRect(r.left - box.left, r.top - box.top, r.width, r.height)
  }
  const pointer = (e: { clientX:number; clientY:number }):Point => {
    const box = embedded ? canvas.current!.getBoundingClientRect() : null
    return [e.clientX - (box?.left ?? 0), e.clientY - (box?.top ?? 0)]
  }
  const reset = () => {
    const r = rect()
    const base = initial(r)
    if (embedded && focus.length) move(framePoints(focus,r,2.1))
    else if (!focus.length) move(base)
    else move(framePoints(focus,r,selected ? (focus.length > 1 ? 2.45 : Math.min(1.8, Math.max(1.05, base.k*1.35))) : Math.max(1, base.k*1.45)))
  }
  const reframe = useEffectEvent(reset)
  useLayoutEffect(() => {
    const observer = new ResizeObserver(reframe)
    observer.observe(frame.current!)
    return () => observer.disconnect()
  }, [key])

  const handleWheel = useEffectEvent((e:WheelEvent) => {
    if (embedded && !e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const r = rect()
    const factor = Math.exp(clamp(-e.deltaY * (e.deltaMode || e.ctrlKey ? 0.03 : 0.003), -.55, .55))
    const [x,y] = pointer(e)
    move(c => zoomAt(c, factor,x,y,r))
  })
  useLayoutEffect(() => {
    const el = canvas.current!
    const wheel = (e:WheelEvent) => handleWheel(e)
    el.addEventListener('wheel',wheel,{passive:false})
    return () => el.removeEventListener('wheel',wheel)
  }, [])

  const zoom = (factor:number) => {
    const r = rect()
    move(c=>zoomAt(c,factor,r.left+r.width/2,r.top+r.height/2,r))
  }
  const fit = (points:Point[]) => move(framePoints(points,rect(),3.4))
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button!==0) return
    const points = contacts.current
    if (!points.size) {
      down.current = [e.clientX,e.clientY]
      moved.current = false
    } else moved.current = true
    points.set(e.pointerId, pointer(e))
    // Keep ordinary taps targeted at the original button.
    const target = e.target as Element
    const surface = target.closest('button') ?? e.currentTarget
    surface.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const points = contacts.current
    if (!points.has(e.pointerId)) return
    if (!moved.current && Math.hypot(e.clientX-down.current[0],e.clientY-down.current[1]) < 5) return
    moved.current = true
    setDragging(true)
    const [x,y,d] = gesture(points)
    points.set(e.pointerId, pointer(e))
    const [nx,ny,nd] = gesture(points)
    const r = rect()
    move(c => {
      const k = d > 1 && nd > 1 ? limit(c.k*nd/d) : c.k
      return bound({x:nx+(c.x-x)*k/c.k,y:ny+(c.y-y)*k/c.k,k},r)
    })
  }
  const up = (e: PointerEvent<HTMLDivElement>) => {
    contacts.current.delete(e.pointerId)
    if (!contacts.current.size) setDragging(false)
  }
  const onKeyDown = (e:KeyboardEvent) => {
    const delta:Record<string,Point> = { ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60] }
    if (Object.hasOwn(delta,e.key)) {
      const [x,y] = delta[e.key]
      const r = rect()
      move(c => bound({...c,x:c.x+x,y:c.y+y},r))
    } else if (e.key==='+' || e.key==='=') zoom(1.45)
    else if (e.key==='-') zoom(1/1.45)
    else if (e.key==='Home') reset()
    else if (e.key==='Escape') { e.stopPropagation(); close() }
    else return
    e.preventDefault()
  }
  return { canvas, frame, cam, zoom, fit, reset, dragging, moved, controls: {
    onPointerDown, onPointerMove, onPointerUp:up, onPointerCancel:up, onLostPointerCapture:up, onKeyDown,
  }}
}
