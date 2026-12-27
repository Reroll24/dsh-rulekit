import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { ApiFailure, ApiSuccess, AppState, RuleView, TargetView } from '../shared/types.ts'
import { api } from './api.ts'
import { useTranslator, type TranslationKey } from './i18n.ts'
import { optimisticAdd, optimisticRemove, optimisticRestoreMember, optimisticToggle } from './optimistic.ts'
import { LibraryPage } from './LibraryPage.tsx'
import { RulesPage } from './RulesPage.tsx'
import { Icon, Portal, RulekitIcon } from './ui.tsx'
import { CSS } from './styles.ts'

export interface LocaleContext {
  get?: (name: string) => unknown
}

type WriteUiState = 'idle' | 'writing' | 'written' | 'unchanged' | 'failed'

interface UndoOperation {
  optimistic: (state: AppState, nowIso: string) => AppState
  method: string
  path: string
  body: Record<string, unknown>
  message: string
}

interface OptimisticOperation {
  optimistic: (state: AppState, nowIso: string) => AppState
  method: string
  path: string
  body: Record<string, unknown>
  fallbackMessage: string
  undo?: UndoOperation
}

interface ToastState {
  id: number
  message: string
  undo?: UndoOperation
}

export function App({ ctx }: { ctx: LocaleContext }): ReactNode {
  const t = useTranslator(ctx)
  const [state, setState] = useState<AppState | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [writeStatus, setWriteStatus] = useState<WriteUiState>('idle')
  const [writeMessage, setWriteMessage] = useState('')
  const [page, setPage] = useState<'rules' | 'library'>('rules')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [focusRule, setFocusRule] = useState<{ id: string; nonce: number } | null>(null)
  const [sidebarPulse, setSidebarPulse] = useState(false)
  const toastTimer = useRef<number | null>(null)
  const retryRef = useRef<(() => void) | null>(null)
  const mounted = useRef(true)

  const clearToastTimer = () => {
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current)
      toastTimer.current = null
    }
  }

  const showToast = (message: string, undo?: UndoOperation) => {
    clearToastTimer()
    const id = Date.now() + Math.random()
    setToast({ id, message, ...(undo === undefined ? {} : { undo }) })
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => current?.id === id ? null : current)
      toastTimer.current = null
    }, 8000)
  }

  const refreshState = async (initial = false): Promise<void> => {
    if (initial) setLoading(true)
    const response = await api.getState()
    if (!mounted.current) return
    if (response.ok && response.state) {
      setState(response.state)
      setLoadError('')
    } else {
      setLoadError(response.ok ? t('rules.preview.failed') : response.error.message)
    }
    if (initial) setLoading(false)
  }

  useEffect(() => {
    mounted.current = true
    void refreshState(true)
    return () => {
      mounted.current = false
      clearToastTimer()
    }
  }, [])

  useEffect(() => {
    if (!sidebarPulse) return
    const timer = window.setTimeout(() => setSidebarPulse(false), 1400)
    return () => window.clearTimeout(timer)
  }, [sidebarPulse])

  const runOptimistic = async (operation: OptimisticOperation): Promise<void> => {
    if (busy) return
    retryRef.current = null
    setBusy(true)
    setWriteStatus('writing')
    setWriteMessage('')
    setSidebarPulse(true)
    const nowIso = new Date().toISOString()
    setState((current) => current === null ? current : operation.optimistic(current, nowIso))
    const response = await api.mutation(operation.method, operation.path, operation.body)
    if (!mounted.current) return
    if (response.ok) {
      if (response.state) setState(response.state)
      const status = response.write?.status === 'unchanged' ? 'unchanged' : 'written'
      setWriteStatus(status)
      const message = response.message || operation.fallbackMessage
      setWriteMessage(message)
      showToast(message, operation.undo)
    } else {
      if (response.state) setState(response.state)
      else await refreshState(false)
      setWriteStatus('failed')
      setWriteMessage(response.error.message)
      showToast(response.error.message)
      retryRef.current = () => { void runOptimistic(operation) }
    }
    setBusy(false)
  }

  const runUndo = async (undo: UndoOperation): Promise<void> => {
    if (busy) return
    clearToastTimer()
    setToast(null)
    setBusy(true)
    setWriteStatus('writing')
    const nowIso = new Date().toISOString()
    setState((current) => current === null ? current : undo.optimistic(current, nowIso))
    const response = await api.mutation(undo.method, undo.path, undo.body)
    if (!mounted.current) return
    if (response.ok) {
      if (response.state) setState(response.state)
      setWriteStatus(response.write?.status === 'unchanged' ? 'unchanged' : 'written')
      setWriteMessage(undo.message)
      showToast(undo.message)
    } else {
      if (response.state) setState(response.state)
      else await refreshState(false)
      setWriteStatus('failed')
      setWriteMessage(response.error.message)
      showToast(response.error.message)
    }
    setBusy(false)
  }

  const firstPageActions = {
    add(target: TargetView, rule: RuleView): void {
      void runOptimistic({
        optimistic: (current, now) => optimisticAdd(current, target.id, rule.id, now),
        method: 'POST',
        path: `/targets/${encodeURIComponent(target.id)}/members`,
        body: { ruleId: rule.id },
        fallbackMessage: t('rules.toast.added', { title: rule.title }),
        undo: {
          optimistic: (current, now) => optimisticRemove(current, target.id, rule.id, now),
          method: 'POST',
          path: `/targets/${encodeURIComponent(target.id)}/members/${encodeURIComponent(rule.id)}/remove`,
          body: {},
          message: t('toast.undone'),
        },
      })
    },
    toggle(target: TargetView, rule: RuleView, next: boolean): void {
      void runOptimistic({
        optimistic: (current, now) => optimisticToggle(current, target.id, rule.id, next, now),
        method: 'PATCH',
        path: `/targets/${encodeURIComponent(target.id)}/members/${encodeURIComponent(rule.id)}`,
        body: { writeEnabled: next },
        fallbackMessage: next ? t('rules.toast.toggledOn', { title: rule.title }) : t('rules.toast.toggledOff', { title: rule.title }),
        undo: {
          optimistic: (current, now) => optimisticToggle(current, target.id, rule.id, !next, now),
          method: 'PATCH',
          path: `/targets/${encodeURIComponent(target.id)}/members/${encodeURIComponent(rule.id)}`,
          body: { writeEnabled: !next },
          message: t('toast.undone'),
        },
      })
    },
    remove(target: TargetView, rule: RuleView, previousWriteEnabled: boolean): void {
      void runOptimistic({
        optimistic: (current, now) => optimisticRemove(current, target.id, rule.id, now),
        method: 'POST',
        path: `/targets/${encodeURIComponent(target.id)}/members/${encodeURIComponent(rule.id)}/remove`,
        body: {},
        fallbackMessage: t('rules.toast.removed', { title: rule.title }),
        undo: {
          optimistic: (current, now) => optimisticRestoreMember(current, target.id, rule.id, previousWriteEnabled, now),
          method: 'POST',
          path: `/targets/${encodeURIComponent(target.id)}/members`,
          body: { ruleId: rule.id, writeEnabled: previousWriteEnabled },
          message: t('toast.undone'),
        },
      })
    },
  }

  const genericMutation = async (method: string, path: string, body?: unknown): Promise<ApiSuccess | ApiFailure> => {
    setBusy(true)
    const response = await api.mutation(method, path, body)
    if (!mounted.current) return response
    if (response.ok) {
      if (response.state) setState(response.state)
      if (response.message) showToast(response.message)
    } else {
      if (response.state) setState(response.state)
      showToast(response.error.message)
    }
    setBusy(false)
    return response
  }

  const openInLibrary = (ruleId: string): void => {
    setFocusRule({ id: ruleId, nonce: Date.now() })
    setPage('library')
  }

  const statusText = writeStatus === 'writing'
    ? t('rules.writing')
    : writeStatus === 'failed'
      ? t('rules.failed')
      : writeStatus === 'written'
        ? t('rules.written')
        : writeStatus === 'unchanged'
          ? t('rules.unchanged')
          : t('rules.ready')

  return (
    <div className="dsh-rk-root">
      <style>{CSS}</style>
      <header className="dsh-rk-pagehead">
        <div className="dsh-rk-title-wrap">
          <span className="dsh-rk-title-icon" aria-hidden="true"><RulekitIcon size={24} active={sidebarPulse} /></span>
          <h1>{t('app.title')}</h1>
        </div>
        <div className="dsh-rk-segment" role="tablist" aria-label={t('app.title')}>
          <span className="dsh-rk-segment-thumb" data-page={page} aria-hidden="true" />
          <button type="button" role="tab" aria-selected={page === 'rules'} className={page === 'rules' ? 'is-active' : ''} onClick={() => setPage('rules')}>
            {t('app.rulesTab')}
          </button>
          <button type="button" role="tab" aria-selected={page === 'library'} className={page === 'library' ? 'is-active' : ''} onClick={() => setPage('library')}>
            {t('app.libraryTab')}
          </button>
        </div>
      </header>

      {loading ? (
        <div className="dsh-rk-loading"><span className="dsh-rk-spinner" />{t('app.loading')}</div>
      ) : state === null ? (
        <div className="dsh-rk-fatal">
          <h2>{t('app.loadFailed')}</h2>
          <p>{loadError}</p>
          <button type="button" className="dsh-rk-btn is-primary" onClick={() => { void refreshState(true) }}>{t('app.retry')}</button>
        </div>
      ) : (
        <>
          <div className="dsh-rk-view" hidden={page !== 'rules'}>
            <RulesPage
              state={state}
              t={t}
              busy={busy}
              writeStatus={writeStatus}
              writeMessage={writeMessage}
              statusLabel={statusText}
              onRetry={() => retryRef.current?.()}
              actions={firstPageActions}
              onOpenRule={openInLibrary}
            />
          </div>
          <div className="dsh-rk-view" hidden={page !== 'library'}>
            <LibraryPage
              state={state}
              t={t}
              busy={busy}
              focusRule={focusRule}
              onMutation={genericMutation}
              onRefresh={() => refreshState(false)}
            />
          </div>
        </>
      )}

      {toast ? (
        <Portal>
          <div className="dsh-rk-toast" role="status" key={toast.id}>
            <span className="dsh-rk-toast-mark"><Icon name="check" size={13} /></span>
            <span className="dsh-rk-toast-text">{toast.message}</span>
            {toast.undo ? (
              <button type="button" className="dsh-rk-toast-undo" disabled={busy} onClick={() => { if (toast.undo) void runUndo(toast.undo) }}>
                {t('rules.toast.undo')}
              </button>
            ) : null}
            <span className="dsh-rk-toast-timer" aria-hidden="true" />
          </div>
        </Portal>
      ) : null}
    </div>
  )
}

export { translate } from './i18n.ts'
export type { TranslationKey }
