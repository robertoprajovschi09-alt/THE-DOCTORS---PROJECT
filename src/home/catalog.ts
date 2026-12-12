import { createContext, useContext, useEffect, useState } from 'react'
import * as fallback from './homeData'

type Catalog = typeof fallback
export const CatalogContext = createContext<Catalog>(fallback)
export const useCatalog = () => useContext(CatalogContext)

// The local copy also lets visitors browse if the demo network drops.
export function useHomeData() {
  const [catalog, setCatalog] = useState<Catalog>(fallback)
  useEffect(() => {
    const request = new AbortController()
    const timer = window.setTimeout(() => request.abort(), 8000)
    async function refresh() {
      try {
        const response = await fetch('/api/home', { signal: request.signal })
        if (!response.ok) return
        const { ok, data } = await response.json()
        if (!ok || !data || !Object.keys(fallback).every(k => Array.isArray(data[k]))) return
        if (!request.signal.aborted) setCatalog(data)
      } catch {
        // Keep the bundled catalog on network timeout or invalid JSON.
      } finally {
        window.clearTimeout(timer)
      }
    }
    void refresh()
    return () => { request.abort(); window.clearTimeout(timer) }
  }, [])
  return catalog
}
