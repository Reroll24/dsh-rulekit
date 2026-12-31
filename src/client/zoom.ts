import { useSyncExternalStore, type CSSProperties } from 'react'
import {
  ZOOM_DEFAULT_PERCENT,
  ZOOM_STORAGE_KEY,
  normalizeZoomPercent,
  parseStoredZoomPercent,
} from '../shared/uiZoom.ts'

function readStoredPercent(): number {
  try {
    if (typeof window === 'undefined') return ZOOM_DEFAULT_PERCENT
    return parseStoredZoomPercent(window.localStorage.getItem(ZOOM_STORAGE_KEY))
  } catch {
    return ZOOM_DEFAULT_PERCENT
  }
}

let currentPercent = readStoredPercent()
const listeners = new Set<() => void>()
let storageBound = false

function emit(): void {
  for (const listener of [...listeners]) listener()
}

function bindStorage(): void {
  if (storageBound || typeof window === 'undefined') return
  storageBound = true
  try {
    window.addEventListener('storage', (event) => {
      if (event.key !== ZOOM_STORAGE_KEY && event.key !== null) return
      let raw: string | null = event.newValue
      if (event.key === null) {
        try {
          raw = window.localStorage.getItem(ZOOM_STORAGE_KEY)
        } catch {
          raw = null
        }
      }
      const next = parseStoredZoomPercent(raw)
      if (next === currentPercent) return
      currentPercent = next
      emit()
    })
  } catch {
    // Storage events may be unavailable; the in-memory value still works.
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  bindStorage()
  return () => {
    listeners.delete(listener)
  }
}

export function getUiZoomPercent(): number {
  return currentPercent
}

export function setUiZoomPercent(value: number): void {
  const next = normalizeZoomPercent(value)
  if (next === currentPercent) return
  currentPercent = next
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(ZOOM_STORAGE_KEY, String(next))
  } catch {
    // Keep the in-memory zoom when persistence is unavailable.
  }
  emit()
}

export function useUiZoomPercent(): number {
  return useSyncExternalStore(subscribe, getUiZoomPercent, getUiZoomPercent)
}

export function useUiZoomFactor(): number {
  return useUiZoomPercent() / 100
}

export function zoomStyle(factor: number): CSSProperties {
  return { '--rk-zoom': factor } as CSSProperties
}
