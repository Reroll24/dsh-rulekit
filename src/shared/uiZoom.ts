export const ZOOM_STORAGE_KEY = 'dsh-rulekit.ui-zoom'
export const ZOOM_MIN_PERCENT = 80
export const ZOOM_MAX_PERCENT = 160
export const ZOOM_STEP_PERCENT = 5
export const ZOOM_DEFAULT_PERCENT = 100

export function normalizeZoomPercent(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number.parseFloat(String(value ?? ''))
  if (!Number.isFinite(numeric)) return ZOOM_DEFAULT_PERCENT
  const clamped = Math.min(ZOOM_MAX_PERCENT, Math.max(ZOOM_MIN_PERCENT, Math.round(numeric)))
  return ZOOM_MIN_PERCENT + Math.round((clamped - ZOOM_MIN_PERCENT) / ZOOM_STEP_PERCENT) * ZOOM_STEP_PERCENT
}

export function parseStoredZoomPercent(raw: string | null | undefined): number {
  if (raw === null || raw === undefined || raw.trim() === '') return ZOOM_DEFAULT_PERCENT
  return normalizeZoomPercent(raw)
}
