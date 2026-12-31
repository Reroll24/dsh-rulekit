import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { CategoryRecord, RuleStatus, RuleView, TagRecord } from '../shared/types.ts'
import type { TranslationKey } from './i18n.ts'
import { useUiZoomFactor, zoomStyle } from './zoom.ts'

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string

export function Portal({ children }: { children: ReactNode }): ReactNode {
  const zoom = useUiZoomFactor()
  return createPortal(<div className="dsh-rk-portal" style={zoomStyle(zoom)}>{children}</div>, document.body)
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * Basic dialog focus contract: move focus inside on open, keep Tab inside,
 * and restore the trigger on close. Use on portalled modal/popover content.
 */
export function useDialogFocus<T extends HTMLElement>(external?: RefObject<T>): RefObject<T> {
  const internal = useRef<T>(null)
  const ref = external ?? internal
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusable = (): HTMLElement[] => [...node.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)]
    if (!previous || !node.contains(document.activeElement)) {
      const preferred = node.querySelector<HTMLElement>('[data-autofocus], [autofocus]') ?? focusable()[0] ?? node
      preferred.focus({ preventScroll: true })
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return
      const items = focusable()
      if (items.length === 0) {
        event.preventDefault()
        node.focus({ preventScroll: true })
        return
      }
      const first = items[0]!
      const last = items[items.length - 1]!
      const active = document.activeElement
      const index = items.indexOf(active as HTMLElement)
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault()
          last.focus({ preventScroll: true })
        }
      } else if (index === -1 || index === items.length - 1) {
        event.preventDefault()
        first.focus({ preventScroll: true })
      }
    }
    node.addEventListener('keydown', onKeyDown)
    return () => {
      node.removeEventListener('keydown', onKeyDown)
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [ref])
  return ref
}

export function RulekitIcon({ size = 20, active = false }: { size?: number; active?: boolean }): ReactNode {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true" style={{ display: 'block', opacity: active ? 1 : 0.86 }}>
      <rect x="4.5" y="3.5" width="17" height="23" rx="4" fill="currentColor" fillOpacity=".13" stroke="currentColor" strokeWidth="1.7" />
      <path d="M9.5 10h7M9.5 14.5h7M9.5 19h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="22" cy="22" r="7" fill="var(--dsw-alias-brand-primary, currentColor)" />
      <path d="m18.8 22.2 2.1 2.1 4.2-4.4" stroke="var(--dsw-alias-bg-layer-1, #111)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type IconName = 'plus' | 'close' | 'check' | 'search' | 'grip' | 'chevron' | 'file' | 'folder' | 'history' | 'trash' | 'arrow' | 'eye' | 'restore' | 'edit' | 'sliders'

export function Icon({ name, size = 15, className = '' }: { name: IconName; size?: number; className?: string }): ReactNode {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
    className,
    style: { display: 'block', flex: 'none' },
  }
  if (name === 'plus') return <svg {...common}><path d="M8 3v10M3 8h10" /></svg>
  if (name === 'close') return <svg {...common}><path d="m4 4 8 8M12 4l-8 8" /></svg>
  if (name === 'check') return <svg {...common}><path d="m3.2 8.4 3.1 3.1 6.5-7" /></svg>
  if (name === 'search') return <svg {...common}><circle cx="7" cy="7" r="4.2" /><path d="m10.3 10.3 3 3" /></svg>
  if (name === 'grip') return <svg {...common}><circle cx="5.5" cy="4" r=".8" fill="currentColor" stroke="none" /><circle cx="10.5" cy="4" r=".8" fill="currentColor" stroke="none" /><circle cx="5.5" cy="8" r=".8" fill="currentColor" stroke="none" /><circle cx="10.5" cy="8" r=".8" fill="currentColor" stroke="none" /><circle cx="5.5" cy="12" r=".8" fill="currentColor" stroke="none" /><circle cx="10.5" cy="12" r=".8" fill="currentColor" stroke="none" /></svg>
  if (name === 'chevron') return <svg {...common}><path d="m4 6 4 4 4-4" /></svg>
  if (name === 'file') return <svg {...common}><path d="M4 2.5h5l3 3V13a.5.5 0 0 1-.5.5h-7A.5.5 0 0 1 4 13V3a.5.5 0 0 1 .5-.5Z" /><path d="M9 2.5v3h3M6 8h4M6 10.5h3" /></svg>
  if (name === 'folder') return <svg {...common}><path d="M2.5 4.5A1.5 1.5 0 0 1 4 3h2l1.5 2H12a1.5 1.5 0 0 1 1.5 1.5V11A1.5 1.5 0 0 1 12 12.5H4A1.5 1.5 0 0 1 2.5 11V4.5Z" /></svg>
  if (name === 'history') return <svg {...common}><path d="M3 5.5A5.5 5.5 0 1 1 2.8 8M3 2.5v3h3M8 5v3.2l2.2 1.3" /></svg>
  if (name === 'trash') return <svg {...common}><path d="M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8h5.8l.6-8M6.7 7v3.3M9.3 7v3.3" /></svg>
  if (name === 'arrow') return <svg {...common}><path d="M3 8h10M9 4l4 4-4 4" /></svg>
  if (name === 'eye') return <svg {...common}><path d="M1.7 8s2.2-4 6.3-4 6.3 4 6.3 4-2.2 4-6.3 4S1.7 8 1.7 8Z" /><circle cx="8" cy="8" r="1.8" /></svg>
  if (name === 'restore') return <svg {...common}><path d="M3 5.5A5.5 5.5 0 1 1 2.8 8M3 2.5v3h3" /></svg>
  if (name === 'sliders') return <svg {...common}><path d="M2.5 4h3M8.5 4h5M2.5 8h6.5M12 8h1.5M2.5 12h1.5M7 12h6.5" /><circle cx="7" cy="4" r="1.5" /><circle cx="10.5" cy="8" r="1.5" /><circle cx="5.5" cy="12" r="1.5" /></svg>
  return <svg {...common}><path d="m9.8 2.8 3.4 3.4-7.8 7.8H2v-3.4l7.8-7.8ZM8.2 4.4l3.4 3.4" /></svg>
}

export function Switch({
  checked,
  disabled = false,
  label,
  onChange,
}: {
  checked: boolean
  disabled?: boolean
  label: string
  onChange: (next: boolean) => void
}): ReactNode {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`dsh-rk-switch${checked ? ' is-on' : ''}`}
      onClick={(event) => {
        event.stopPropagation()
        onChange(!checked)
      }}
    >
      <span className="dsh-rk-switch-knob" />
    </button>
  )
}

export function CategoryPill({ category }: { category: CategoryRecord | undefined }): ReactNode {
  if (!category) return null
  const tone = categoryTone(category)
  return <span className={`dsh-rk-pill dsh-rk-cat-tone-${tone}`}>{category.name}</span>
}

export function categoryTone(category: CategoryRecord): number {
  return Math.abs(category.order) % 5
}

export function TagList({ tags, max }: { tags: TagRecord[]; max?: number }): ReactNode {
  if (tags.length === 0) return null
  const shown = max === undefined ? tags : tags.slice(0, max)
  return (
    <span className="dsh-rk-tags">
      {shown.map((tag) => <span key={tag.id} className="dsh-rk-tag"><i />#{tag.name}</span>)}
      {max !== undefined && tags.length > max ? <span className="dsh-rk-tag-more">+{tags.length - max}</span> : null}
    </span>
  )
}

export function StatusDot({ status }: { status: RuleStatus }): ReactNode {
  return <span className={`dsh-rk-status-dot is-${status}`} aria-hidden="true" />
}

export function statusText(t: Translate, status: RuleStatus): string {
  return t(`status.${status}` as TranslationKey)
}

export function formatTime(iso: string, withDate = false): string {
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms) || ms <= 0) return '—'
  const date = new Date(ms)
  const time = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (!withDate) return time
  return `${date.toLocaleDateString([], { month: '2-digit', day: '2-digit' })} ${time}`
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  width = 480,
  closeLabel,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  width?: number
  closeLabel: string
}): ReactNode {
  const ref = useDialogFocus<HTMLElement>()
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <Portal>
      <div className="dsh-rk-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
        <section ref={ref} tabIndex={-1} className="dsh-rk-modal" role="dialog" aria-modal="true" aria-label={title} style={{ width: `min(${width}px, calc((100vw - 32px) / var(--rk-zoom)))` }}>
          <header className="dsh-rk-modal-head">
            <h2>{title}</h2>
            <button type="button" className="dsh-rk-icon-btn" aria-label={closeLabel} onClick={onClose}><Icon name="close" /></button>
          </header>
          <div className="dsh-rk-modal-body">{children}</div>
          {footer ? <footer className="dsh-rk-modal-foot">{footer}</footer> : null}
        </section>
      </div>
    </Portal>
  )
}

export function EmptyState({ title, hint }: { title: string; hint?: string }): ReactNode {
  return (
    <div className="dsh-rk-empty">
      <div className="dsh-rk-empty-mark" aria-hidden="true"><Icon name="file" size={22} /></div>
      <div className="dsh-rk-empty-title">{title}</div>
      {hint ? <div className="dsh-rk-empty-hint">{hint}</div> : null}
    </div>
  )
}

export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

export function styleVars(values: Record<string, string | number>): CSSProperties {
  return values as CSSProperties
}

export type { RuleView }
