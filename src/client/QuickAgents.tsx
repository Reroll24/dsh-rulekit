import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import { isRootAgentsFile, quickAgentsTargets } from '../shared/quick.ts'
import type { AgentsDocument, AppState, TargetView } from '../shared/types.ts'
import { api } from './api.ts'
import { apiErrorMessage, type Translator } from './i18n.ts'
import { MarkdownPane } from './markdown.tsx'
import { Icon, Portal, cx, useDialogFocus } from './ui.tsx'
import { useUiZoomFactor } from './zoom.ts'

interface QuickAgentsOption {
  target: TargetView
  label: string
  hint: string
  icon: 'file' | 'folder'
  caption?: string
}

const MENU_WIDTH = 300

/**
 * Quick-entry AGENTS.md preview menu: the global file plus every AGENTS.md
 * discovered for the workspace the quick entry currently resolves to.
 * Choosing an item only opens a read-only preview; it never changes the
 * quick entry's writeback target.
 */
export function QuickAgentsMenu({
  state,
  t,
  currentTarget,
  busy,
  triggerRef,
  onChoose,
}: {
  state: AppState
  t: Translator
  currentTarget: TargetView
  busy: boolean
  triggerRef: RefObject<HTMLButtonElement>
  onChoose: (target: TargetView) => void
}): ReactNode {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [placement, setPlacement] = useState<{ left: number; top?: number; bottom?: number; maxHeight: number }>(
    { left: 0, maxHeight: 0 },
  )
  const menuRef = useRef<HTMLDivElement>(null)
  const zoom = useUiZoomFactor()
  const zoomRef = useRef(zoom)

  const options = useMemo<QuickAgentsOption[]>(() => {
    const data = quickAgentsTargets(state, currentTarget)
    const list: QuickAgentsOption[] = []
    if (data.global) {
      list.push({
        target: data.global,
        label: t('agents.menuGlobal'),
        hint: t('agents.menuGlobalHint'),
        icon: 'folder',
      })
    }
    if (data.workspace) {
      const caption = t('quick.agentsWorkspace', { workspace: data.workspace.label })
      data.workspace.targets.forEach((target, index) => {
        list.push({
          target,
          label: target.relativePath,
          hint: isRootAgentsFile(target) ? t('quick.agentsRootHint') : t('quick.agentsSubdirHint'),
          icon: 'file',
          ...(index === 0 ? { caption } : {}),
        })
      })
    }
    return list
  }, [currentTarget, state, t])

  useEffect(() => {
    if (zoomRef.current === zoom) return
    zoomRef.current = zoom
    setOpen(false)
  }, [zoom])

  useEffect(() => {
    if (active < options.length) return
    setActive(0)
  }, [active, options.length])

  const close = useCallback((returnFocus = false) => {
    setOpen(false)
    if (returnFocus) window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }))
  }, [triggerRef])

  const openMenu = () => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const gap = 7
      const margin = 8
      const width = Math.min(MENU_WIDTH * zoom, window.innerWidth - margin * 2)
      const left = Math.max(margin, Math.min(rect.right - width, window.innerWidth - width - margin))
      const cap = Math.min(window.innerHeight - margin * 2, 440 * zoom)
      const below = window.innerHeight - rect.bottom - gap - margin
      const above = rect.top - gap - margin
      const openBelow = below >= Math.min(cap, 220 * zoom) || below >= above
      const maxReal = Math.max(120 * zoom, Math.min(cap, openBelow ? below : above))
      if (openBelow) {
        setPlacement({ left: left / zoom, top: (rect.bottom + gap) / zoom, maxHeight: maxReal / zoom })
      } else {
        setPlacement({ left: left / zoom, bottom: (window.innerHeight - rect.top + gap) / zoom, maxHeight: maxReal / zoom })
      }
    }
    setActive(0)
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const menu = menuRef.current
    window.requestAnimationFrame(() => menu?.focus({ preventScroll: true }))
    const onPointer = (event: MouseEvent) => {
      const node = event.target as Node
      if (triggerRef.current?.contains(node) || menuRef.current?.contains(node)) return
      setOpen(false)
    }
    const onDismiss = () => setOpen(false)
    document.addEventListener('mousedown', onPointer)
    window.addEventListener('resize', onDismiss)
    window.addEventListener('scroll', onDismiss, true)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      window.removeEventListener('resize', onDismiss)
      window.removeEventListener('scroll', onDismiss, true)
    }
  }, [open, triggerRef])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopImmediatePropagation()
      close(true)
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [close, open])

  const choose = (index: number) => {
    const option = options[index]
    if (!option) return
    setOpen(false)
    onChoose(option.target)
  }

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((index) => (index + 1) % options.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => (index - 1 + options.length) % options.length)
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(active)
    } else if (event.key === 'Tab') {
      close()
    }
  }

  return (
    <div className="dsh-rk-agents-manage-wrap">
      <button
        ref={triggerRef}
        type="button"
        className="dsh-rk-btn is-ghost dsh-rk-agents-manage"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('quick.viewAgentsAria')}
        title={t('quick.viewAgentsAria')}
        disabled={busy || options.length === 0}
        onClick={() => { if (open) close(false); else openMenu() }}
      >
        <Icon name="file" size={14} />
        {t('quick.viewAgents')}
        <span className={cx('dsh-rk-agents-manage-caret', open && 'is-open')} aria-hidden="true">
          <Icon name="chevron" size={11} />
        </span>
      </button>
      {open ? (
        <Portal>
          <div
            ref={menuRef}
            className="dsh-rk-agents-menu dsh-rk-qe-agents-menu"
            role="menu"
            aria-label={t('quick.viewAgents')}
            tabIndex={-1}
            style={{
              left: placement.left,
              ...(placement.top === undefined ? {} : { top: placement.top }),
              ...(placement.bottom === undefined ? {} : { bottom: placement.bottom }),
              maxHeight: placement.maxHeight,
            }}
            onKeyDown={onKeyDown}
          >
            {options.map((option, index) => (
              <Fragment key={option.target.id}>
                {option.caption ? <div className="dsh-rk-qe-agents-group" role="presentation">{option.caption}</div> : null}
                <button
                  type="button"
                  role="menuitem"
                  className={cx('dsh-rk-agents-menu-item', active === index && 'is-active')}
                  title={`${option.label} · ${option.hint}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(index)}
                >
                  <span className="dsh-rk-agents-menu-icon"><Icon name={option.icon} size={14} /></span>
                  <span className="dsh-rk-agents-menu-text">
                    <span>{option.label}</span>
                    <small>{option.hint}</small>
                  </span>
                </button>
              </Fragment>
            ))}
          </div>
        </Portal>
      ) : null}
    </div>
  )
}

/**
 * Read-only AGENTS.md preview stacked above the quick-entry dialog. Content
 * is read from disk on every open; Markdown rendering is the default and a
 * plain-text toggle is always available. Nothing here writes files.
 */
export function QuickAgentsPreview({
  target,
  t,
  onClose,
}: {
  target: TargetView
  t: Translator
  onClose: () => void
}): ReactNode {
  const titleId = useId()
  const modalRef = useRef<HTMLElement>(null)
  useDialogFocus(modalRef)
  const mountedRef = useRef(true)
  const ticketRef = useRef(0)
  const [doc, setDoc] = useState<AgentsDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const load = useCallback(async (): Promise<void> => {
    const ticket = ++ticketRef.current
    setLoading(true)
    setLoadError('')
    const response = await api.readAgents(target.id)
    if (!mountedRef.current || ticket !== ticketRef.current) return
    if (response.ok && response.document) {
      setDoc(response.document)
      setLoadError('')
    } else {
      setDoc(null)
      setLoadError(response.ok ? t('agents.loadFailed') : apiErrorMessage(t, response.error))
    }
    setLoading(false)
  }, [t, target.id])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.preventDefault()
      event.stopImmediatePropagation()
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const scopeLabel = target.kind === 'global'
    ? t('agents.scopeGlobal')
    : t('agents.scopeWorkspace', { workspace: target.workspaceLabel, file: target.relativePath })

  return (
    <Portal>
      <div
        className="dsh-rk-modal-backdrop dsh-rk-qep-backdrop"
        onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}
      >
        <section
          ref={modalRef}
          className="dsh-rk-modal dsh-rk-qep-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          aria-busy={loading}
        >
          <header className="dsh-rk-agents-head">
            <div className="dsh-rk-agents-heading">
              <div className="dsh-rk-agents-kicker">
                <Icon name={target.kind === 'global' ? 'folder' : 'file'} size={13} />
                {scopeLabel}
              </div>
              <h2 id={titleId} tabIndex={-1} data-autofocus>{t('quick.agentsPreviewTitle')}</h2>
              <code className="dsh-rk-agents-path" title={target.path}>{target.path}</code>
            </div>
            <div className="dsh-rk-agents-head-actions">
              <button
                type="button"
                className="dsh-rk-icon-btn"
                aria-label={t('app.close')}
                title={t('app.close')}
                onClick={onClose}
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          </header>

          <div className="dsh-rk-agents-body dsh-rk-qep-body">
            {loading ? (
              <div className="dsh-rk-preview-loading"><span className="dsh-rk-spinner" />{t('agents.loading')}</div>
            ) : loadError || doc === null ? (
              <div className="dsh-rk-agents-load-error">
                <div className="dsh-rk-alert is-error" role="alert">
                  <span>{loadError || t('agents.loadFailed')}</span>
                </div>
                <button type="button" className="dsh-rk-btn" onClick={() => { void load() }}>{t('agents.retry')}</button>
              </div>
            ) : (
              <>
                {!doc.exists ? <div className="dsh-rk-alert" role="status">{t('quick.agentsMissing')}</div> : null}
                <MarkdownPane
                  source={doc.text}
                  t={t}
                  className="dsh-rk-qep-pane"
                  emptyText={t('agents.previewEmpty')}
                />
              </>
            )}
          </div>

          <footer className="dsh-rk-modal-foot">
            <button type="button" className="dsh-rk-btn" onClick={onClose}>{t('app.close')}</button>
          </footer>
        </section>
      </div>
    </Portal>
  )
}
