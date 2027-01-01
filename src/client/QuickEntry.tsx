import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { PLUGIN_ID } from '../shared/constants.ts'
import {
  optimisticAdd,
  optimisticRemove,
  optimisticReorder,
  optimisticRestoreMember,
  optimisticToggle,
} from '../shared/optimistic.ts'
import { buildQuickGroups, resolveQuickTarget } from '../shared/quick.ts'
import type { AppState, RuleView, TargetView } from '../shared/types.ts'
import { api } from './api.ts'
import { apiErrorMessage, useTranslator, type Translator } from './i18n.ts'
import { QuickAgentsMenu, QuickAgentsPreview } from './QuickAgents.tsx'
import { RuleWorkbench, type RuleWorkbenchActions } from './RuleWorkbench.tsx'
import { QUICK_CSS } from './quickStyles.ts'
import { CSS } from './styles.ts'
import { EmptyState, Icon, Portal, RulekitIcon, cx, useDialogFocus } from './ui.tsx'

interface QuickContext {
  get?: (name: string) => unknown
}

interface QuickSessionSnapshot {
  byId?: Record<string, { cwd?: string }>
}

type UseSessionsLike = <T>(selector: (state: QuickSessionSnapshot) => T) => T

type WriteUiState = 'idle' | 'writing' | 'written' | 'unchanged' | 'failed'

interface UndoOperation {
  optimistic: (state: AppState, nowIso: string) => AppState
  method: string
  path: string
  body: Record<string, unknown>
  message: string
}

interface MutationOperation {
  optimistic: (state: AppState, nowIso: string) => AppState
  method: string
  path: string
  body: Record<string, unknown>
  fallbackMessage: string
  preferFallback?: boolean
  undo?: UndoOperation
}

interface ToastState {
  id: number
  message: string
  undo?: UndoOperation
}

export interface QuickEntryProps extends Record<string, unknown> {
  clientContext?: QuickContext
  sessionId?: string
  useSessions?: UseSessionsLike
}

function useEmptySessions<T>(selector: (state: QuickSessionSnapshot) => T): T {
  return selector({ byId: {} })
}

function layoutService(ctx: QuickContext | null): { selectPanel?: (panelId: string) => void } | null {
  try {
    return (ctx?.get?.('layout') as { selectPanel?: (panelId: string) => void } | undefined) ?? null
  } catch {
    return null
  }
}

function pathPart(id: string): string {
  return encodeURIComponent(id)
}

function buildMemberActions(t: Translator, run: (operation: MutationOperation) => void): RuleWorkbenchActions {
  return {
    add(target: TargetView, rule: RuleView): void {
      run({
        optimistic: (current, now) => optimisticAdd(current, target.id, rule.id, now),
        method: 'POST',
        path: `/targets/${pathPart(target.id)}/members`,
        body: { ruleId: rule.id },
        fallbackMessage: t('rules.toast.added', { title: rule.title }),
        undo: {
          optimistic: (current, now) => optimisticRemove(current, target.id, rule.id, now),
          method: 'POST',
          path: `/targets/${pathPart(target.id)}/members/${pathPart(rule.id)}/remove`,
          body: {},
          message: t('toast.undone'),
        },
      })
    },
    toggle(target: TargetView, rule: RuleView, next: boolean): void {
      run({
        optimistic: (current, now) => optimisticToggle(current, target.id, rule.id, next, now),
        method: 'PATCH',
        path: `/targets/${pathPart(target.id)}/members/${pathPart(rule.id)}`,
        body: { writeEnabled: next },
        fallbackMessage: next
          ? t('rules.toast.toggledOn', { title: rule.title })
          : t('rules.toast.toggledOff', { title: rule.title }),
        undo: {
          optimistic: (current, now) => optimisticToggle(current, target.id, rule.id, !next, now),
          method: 'PATCH',
          path: `/targets/${pathPart(target.id)}/members/${pathPart(rule.id)}`,
          body: { writeEnabled: !next },
          message: t('toast.undone'),
        },
      })
    },
    remove(target: TargetView, rule: RuleView, previousWriteEnabled: boolean): void {
      const position = target.members.findIndex((item) => item.ruleId === rule.id)
      const restorePosition = position >= 0 ? position : undefined
      run({
        optimistic: (current, now) => optimisticRemove(current, target.id, rule.id, now),
        method: 'POST',
        path: `/targets/${pathPart(target.id)}/members/${pathPart(rule.id)}/remove`,
        body: {},
        fallbackMessage: t('rules.toast.removed', { title: rule.title }),
        undo: {
          optimistic: (current, now) => optimisticRestoreMember(current, target.id, rule.id, previousWriteEnabled, now, restorePosition),
          method: 'POST',
          path: `/targets/${pathPart(target.id)}/members`,
          body: {
            ruleId: rule.id,
            writeEnabled: previousWriteEnabled,
            restore: true,
            ...(restorePosition === undefined ? {} : { position: restorePosition }),
          },
          message: t('toast.undone'),
        },
      })
    },
    reorder(target: TargetView, ruleIds: string[]): void {
      const previousOrder = target.members.map((item) => item.ruleId)
      const path = `/targets/${pathPart(target.id)}/members/order`
      run({
        optimistic: (current, now) => optimisticReorder(current, target.id, ruleIds, now),
        method: 'PUT',
        path,
        body: { ruleIds },
        fallbackMessage: t('rules.toast.reordered'),
        undo: {
          optimistic: (current, now) => optimisticReorder(current, target.id, previousOrder, now),
          method: 'PUT',
          path,
          body: { ruleIds: previousOrder },
          message: t('toast.undone'),
        },
      })
    },
  }
}

export function QuickEntry(props: QuickEntryProps): ReactNode {
  const ctx = props.clientContext ?? null
  const t = useTranslator(ctx)
  const sessionId = props.sessionId
  const selectSessions = props.useSessions ?? useEmptySessions
  const cwd = selectSessions((snapshot) => sessionId ? snapshot.byId?.[sessionId]?.cwd ?? '' : '')
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  return (
    <div className="dsh-rk-qe-wrap">
      <style>{CSS}</style>
      <style>{QUICK_CSS}</style>
      <button
        ref={triggerRef}
        type="button"
        className="dsh-rk-qe-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={t('quick.triggerAria')}
        title={t('quick.triggerAria')}
        onClick={() => setOpen((current) => !current)}
      >
        <RulekitIcon size={16} active={open} />
        <span className="dsh-rk-qe-trigger-label">{t('quick.trigger')}</span>
      </button>
      {open ? (
        <QuickEntryDialog
          id={panelId}
          ctx={ctx}
          cwd={cwd}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  )
}

function QuickEntryDialog({
  id,
  ctx,
  cwd,
  onClose,
}: {
  id: string
  ctx: QuickContext | null
  cwd: string
  onClose: () => void
}): ReactNode {
  const t = useTranslator(ctx)
  const modalRef = useRef<HTMLElement>(null)
  useDialogFocus(modalRef)

  const [state, setState] = useState<AppState | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [busy, setBusy] = useState(false)
  const [writeStatus, setWriteStatus] = useState<WriteUiState>('idle')
  const [writeMessage, setWriteMessage] = useState('')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [agentsPreview, setAgentsPreview] = useState<TargetView | null>(null)

  const mountedRef = useRef(true)
  const busyRef = useRef(false)
  const loadSeqRef = useRef(0)
  const retryRef = useRef<(() => void) | null>(null)
  const toastTimerRef = useRef<number | null>(null)
  const stateRef = useRef<AppState | null>(null)
  stateRef.current = state
  const agentsTriggerRef = useRef<HTMLButtonElement>(null)
  const agentsPreviewRef = useRef<TargetView | null>(null)
  agentsPreviewRef.current = agentsPreview

  const clearToastTimer = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
      toastTimerRef.current = null
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  const load = useCallback(async (): Promise<void> => {
    const ticket = ++loadSeqRef.current
    setLoading(true)
    setLoadError('')
    setActionError('')
    const response = await api.getState()
    if (!mountedRef.current || ticket !== loadSeqRef.current) return
    if (response.ok && response.state) {
      setState(response.state)
      setLoadError('')
    } else {
      setState(null)
      setLoadError(response.ok ? t('quick.loadFailed') : apiErrorMessage(t, response.error))
    }
    setLoading(false)
  }, [t])

  useEffect(() => {
    void load()
  }, [load])

  const closeDialog = useCallback(() => {
    if (busyRef.current) return
    onClose()
  }, [onClose])

  const closeAgentsPreview = useCallback(() => {
    setAgentsPreview(null)
    window.requestAnimationFrame(() => agentsTriggerRef.current?.focus({ preventScroll: true }))
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      // The stacked preview handles its own Escape and returns focus to the menu trigger.
      if (agentsPreviewRef.current !== null) return
      event.preventDefault()
      closeDialog()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [closeDialog])

  const showToast = (message: string, undo?: UndoOperation) => {
    clearToastTimer()
    const toastId = Date.now() + Math.random()
    setToast({ id: toastId, message, ...(undo === undefined ? {} : { undo }) })
    toastTimerRef.current = window.setTimeout(() => {
      setToast((current) => current?.id === toastId ? null : current)
      toastTimerRef.current = null
    }, 8000)
  }

  const runMutation = async (operation: MutationOperation): Promise<void> => {
    if (busyRef.current) return
    const previous = stateRef.current
    if (previous === null) return
    busyRef.current = true
    retryRef.current = null
    setBusy(true)
    setActionError('')
    setWriteStatus('writing')
    setWriteMessage('')
    const nowIso = new Date().toISOString()
    setState((current) => current === null ? current : operation.optimistic(current, nowIso))
    const response = await api.mutation(operation.method, operation.path, operation.body)
    if (!mountedRef.current) return
    if (response.ok) {
      if (response.state) setState(response.state)
      setWriteStatus(response.write?.status === 'unchanged' ? 'unchanged' : 'written')
      const message = t.language === 'zh' && response.message && !operation.preferFallback
        ? response.message
        : operation.fallbackMessage
      setWriteMessage(message)
      showToast(message, operation.undo)
    } else {
      setState(response.state ?? previous)
      const message = apiErrorMessage(t, response.error)
      setActionError(message)
      setWriteStatus('failed')
      setWriteMessage(message)
      retryRef.current = () => { void runMutation(operation) }
      clearToastTimer()
      setToast(null)
    }
    busyRef.current = false
    setBusy(false)
  }

  const runUndo = (undo: UndoOperation): void => {
    clearToastTimer()
    setToast(null)
    void runMutation({
      optimistic: undo.optimistic,
      method: undo.method,
      path: undo.path,
      body: undo.body,
      fallbackMessage: undo.message,
      preferFallback: true,
    })
  }

  const actions = buildMemberActions(t, (operation) => { void runMutation(operation) })

  const resolved = useMemo(() => state ? resolveQuickTarget(state, cwd) : null, [state, cwd])
  const target = resolved?.target ?? null
  const groups = useMemo(() => state ? buildQuickGroups(state, target) : null, [state, target])
  const activeCount = groups?.activeCount ?? 0
  const noWorkspace = state !== null && cwd.trim() !== '' && resolved !== null && !resolved.matchedWorkspace
  const layout = layoutService(ctx)
  const canOpenWorkbench = typeof layout?.selectPanel === 'function'

  const subtitle = target === null
    ? t('quick.subtitleGlobal')
    : target.kind === 'global'
      ? t('quick.subtitleGlobal')
      : t('quick.subtitleWorkspace', { workspace: target.workspaceLabel, file: target.relativePath })

  const statusLabel = writeStatus === 'writing'
    ? t('rules.writing')
    : writeStatus === 'failed'
      ? t('rules.failed')
      : writeStatus === 'written'
        ? t('rules.written')
        : writeStatus === 'unchanged'
          ? t('rules.unchanged')
          : t('rules.ready')
  const statusClass = writeStatus === 'failed'
    ? 'is-error'
    : writeStatus === 'writing'
      ? 'is-working'
      : writeStatus === 'idle'
        ? 'is-idle'
        : 'is-ok'

  const openWorkbench = () => {
    try {
      layout?.selectPanel?.(PLUGIN_ID)
      onClose()
    } catch {
      // The host may be navigating; leaving the dialog open is harmless.
    }
  }

  return (
    <>
    <Portal>
      <div
        className="dsh-rk-modal-backdrop dsh-rk-qe-backdrop"
        onMouseDown={(event) => { if (event.target === event.currentTarget) closeDialog() }}
      >
        <section
          ref={modalRef}
          id={id}
          className="dsh-rk-modal dsh-rk-qe-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`${id}-title`}
          aria-busy={busy || loading}
          tabIndex={-1}
        >
          <header className="dsh-rk-qe-dialog-head">
            <div className="dsh-rk-qe-heading">
              <span className="dsh-rk-title-icon" aria-hidden="true"><RulekitIcon size={24} active={busy} /></span>
              <div className="dsh-rk-qe-heading-text">
                <h2 id={`${id}-title`} tabIndex={-1} data-autofocus>{t('quick.title')}</h2>
                <p className="dsh-rk-qe-subtitle">
                  {subtitle}
                  {state ? ` · ${t('quick.activeCount', { count: activeCount })}` : ''}
                </p>
              </div>
            </div>
            <div className="dsh-rk-qe-head-tail">
              {state !== null && target !== null ? (
                <QuickAgentsMenu
                  state={state}
                  t={t}
                  currentTarget={target}
                  busy={busy}
                  triggerRef={agentsTriggerRef}
                  onChoose={setAgentsPreview}
                />
              ) : null}
              <span className={cx('dsh-rk-write-status', statusClass)} role="status" aria-live="polite" title={writeMessage}>
                {writeStatus === 'writing' ? <span className="dsh-rk-spinner is-small" /> : <i className="dsh-rk-write-dot" />}
                {statusLabel}
              </span>
              <button
                type="button"
                className="dsh-rk-icon-btn"
                aria-label={t('app.close')}
                title={t('app.close')}
                disabled={busy}
                onClick={closeDialog}
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          </header>

          <div className="dsh-rk-qe-modal-body">
            {loadError || actionError || noWorkspace || (target && !target.available) ? (
              <div className="dsh-rk-qe-notices">
                {loadError ? (
                  <div className="dsh-rk-alert is-error" role="alert">
                    <span>{loadError}</span>
                    <button type="button" className="dsh-rk-btn is-small" onClick={() => { void load() }}>{t('rules.retry')}</button>
                  </div>
                ) : null}
                {actionError ? (
                  <div className="dsh-rk-alert is-error" role="alert">
                    <span>{actionError}</span>
                    <button
                      type="button"
                      className="dsh-rk-btn is-small"
                      disabled={busy}
                      onClick={() => { const retry = retryRef.current; retry?.() }}
                    >
                      {t('rules.retry')}
                    </button>
                  </div>
                ) : null}
                {noWorkspace ? <div className="dsh-rk-alert is-warn" role="status">{t('quick.noWorkspace')}</div> : null}
                {target && !target.available ? <div className="dsh-rk-alert is-warn" role="status">{t('quick.unavailable')}</div> : null}
              </div>
            ) : null}

            {state === null && loading ? (
              <div className="dsh-rk-preview-loading"><span className="dsh-rk-spinner" />{t('quick.loading')}</div>
            ) : null}

            {state !== null && target !== null ? (
              <div className="dsh-rk-qe-workbench">
                <RuleWorkbench
                  state={state}
                  target={target}
                  t={t}
                  busy={busy}
                  actions={actions}
                />
              </div>
            ) : null}

            {state !== null && target === null ? (
              <div className="dsh-rk-qe-empty-state"><EmptyState title={t('quick.empty')} /></div>
            ) : null}
          </div>

          <footer className="dsh-rk-qe-modal-foot">
            <span className="dsh-rk-qe-foot-hint">{t('quick.footerHint')}</span>
            {canOpenWorkbench ? (
              <button type="button" className="dsh-rk-btn is-ghost is-small" disabled={busy} onClick={openWorkbench}>
                {t('quick.openWorkbench')}
                <Icon name="arrow" size={13} />
              </button>
            ) : null}
          </footer>
        </section>
      </div>
      {toast ? (
        <div className="dsh-rk-toast dsh-rk-qe-toast" role="status" key={toast.id}>
          <span className="dsh-rk-toast-mark"><Icon name="check" size={13} /></span>
          <span className="dsh-rk-toast-text">{toast.message}</span>
          {toast.undo ? (
            <button type="button" className="dsh-rk-toast-undo" disabled={busy} onClick={() => { if (toast.undo) runUndo(toast.undo) }}>
              {t('rules.toast.undo')}
            </button>
          ) : null}
          <span className="dsh-rk-toast-timer" aria-hidden="true" />
        </div>
      ) : null}
    </Portal>
    {agentsPreview ? (
      <QuickAgentsPreview
        key={agentsPreview.id}
        target={agentsPreview}
        t={t}
        onClose={closeAgentsPreview}
      />
    ) : null}
    </>
  )
}
