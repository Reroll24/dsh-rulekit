import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import {
  ZOOM_DEFAULT_PERCENT,
  ZOOM_MAX_PERCENT,
  ZOOM_MIN_PERCENT,
  ZOOM_STEP_PERCENT,
  normalizeZoomPercent,
} from '../shared/uiZoom.ts'
import type { Translator } from './i18n.ts'
import { Icon } from './ui.tsx'
import { setUiZoomPercent, useUiZoomPercent } from './zoom.ts'

export function SettingsPage({ t }: { t: Translator }): ReactNode {
  const zoom = useUiZoomPercent()
  const [draft, setDraft] = useState(zoom)
  const dragging = useRef(false)
  const draftRef = useRef(draft)
  draftRef.current = draft
  const inputId = useId()
  const hintId = useId()

  useEffect(() => {
    setDraft(zoom)
  }, [zoom])

  const endDrag = () => {
    if (!dragging.current) return
    dragging.current = false
    setUiZoomPercent(draftRef.current)
  }

  useEffect(() => {
    window.addEventListener('pointerup', endDrag)
    window.addEventListener('pointercancel', endDrag)
    window.addEventListener('blur', endDrag)
    return () => {
      window.removeEventListener('pointerup', endDrag)
      window.removeEventListener('pointercancel', endDrag)
      window.removeEventListener('blur', endDrag)
    }
  }, [])

  const reset = () => {
    dragging.current = false
    setDraft(ZOOM_DEFAULT_PERCENT)
    setUiZoomPercent(ZOOM_DEFAULT_PERCENT)
  }

  return (
    <div className="dsh-rk-workarea dsh-rk-settings">
      <section className="dsh-rk-card dsh-rk-settings-card" aria-label={t('app.settingsTab')}>
        <header className="dsh-rk-card-head">
          <div>
            <h2>{t('settings.title')}</h2>
            <p>{t('settings.intro')}</p>
          </div>
        </header>
        <div className="dsh-rk-settings-section">
          <h3>{t('settings.appearance')}</h3>
          <div className="dsh-rk-setting-row">
            <div className="dsh-rk-setting-text">
              <label className="dsh-rk-setting-label" htmlFor={inputId}>
                <Icon name="sliders" size={14} />
                {t('settings.zoom.label')}
              </label>
              <p className="dsh-rk-setting-hint" id={hintId}>{t('settings.zoom.hint')}</p>
            </div>
            <div className="dsh-rk-setting-control">
              <input
                id={inputId}
                className="dsh-rk-range"
                type="range"
                min={ZOOM_MIN_PERCENT}
                max={ZOOM_MAX_PERCENT}
                step={ZOOM_STEP_PERCENT}
                value={draft}
                aria-valuetext={`${draft}%`}
                aria-describedby={hintId}
                onPointerDown={(event) => {
                  if (event.button !== 0 || !event.isPrimary) return
                  dragging.current = true
                }}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                onLostPointerCapture={endDrag}
                onChange={(event) => {
                  const next = normalizeZoomPercent(Number(event.target.value))
                  setDraft(next)
                  if (!dragging.current) setUiZoomPercent(next)
                }}
              />
              <output className="dsh-rk-zoom-value" htmlFor={inputId}>{draft}%</output>
              <button
                type="button"
                className="dsh-rk-btn is-small is-ghost"
                disabled={zoom === ZOOM_DEFAULT_PERCENT && draft === ZOOM_DEFAULT_PERCENT}
                onClick={reset}
              >
                {t('settings.zoom.reset')}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
