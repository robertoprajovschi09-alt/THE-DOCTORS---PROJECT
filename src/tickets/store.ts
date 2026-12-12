import { scopedKey } from '../demo/session.ts'
import { useSyncExternalStore } from 'react'

type Selections = { cart: string[]; tickets: string[] }
const empty: Selections = { cart: [], tickets: [] }
const key = scopedKey('doctors.demo.selection')

function load(): Selections {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved?.cart) && Array.isArray(saved?.tickets)) return saved
  } catch { /* use temporary memory when storage is disabled */ }
  return empty
}

let state = load()
const listeners = new Set<() => void>()

function update(next: Selections) {
  state = next
  try { sessionStorage.setItem(key, JSON.stringify(state)) } catch { /* session only */ }
  listeners.forEach(listener => listener())
}

export function useSelection() {
  return useSyncExternalStore(
    listener => (listeners.add(listener), () => listeners.delete(listener)),
    () => state,
  )
}

export function addToCart(id: string) {
  if (state.cart.includes(id) || state.tickets.includes(id)) return
  update({ ...state, cart: [...state.cart, id] })
}

export function removeFromCart(id: string) {
  update({ ...state, cart: state.cart.filter(x => x !== id) })
}

export function confirmDemo() {
  update({ cart: [], tickets: [...new Set([...state.tickets, ...state.cart])] })
}

export function clearSelection() { update(empty) }
