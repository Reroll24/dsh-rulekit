import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import type { ApiFailure, ApiSuccess, AppState, RuleView, TargetView } from '../shared/types.ts'
import { api } from './api.ts'
import { apiErrorMessage, successMessageKey, useTranslator, type TranslationKey } from './i18n.ts'
import { optimisticAdd, optimisticRemove, optimisticRestoreMember, optimisticReorder, optimisticToggle } from '../shared/optimistic.ts'
import { LibraryPage } from './LibraryPage.tsx'
import { RulesPage } from './RulesPage.tsx'
import { SettingsPage } from './SettingsPage.tsx'
import { Icon, Portal, RulekitIcon } from './ui.tsx'
import { CSS } from './styles.ts'
import { useUiZoomFactor, zoomStyle } from './zoom.ts'

export interface LocaleContext {
  get?: (name: string) => unknown
}

type WriteUiState = 'idle' | 'writing' | 'written' | 'unchanged' | 'failed'

type PageKey = 'rules' | 'library' | 'settings'

interface UndoOperation {
  targetId: string
  optimistic: (state: AppState, nowIso: string) => AppState
  method: string
  path: string
  body: Record<string, unknown>
  message: string
}

interface OptimisticOperation {
  targetId: string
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
  scope: 'rules' | 'library'
}

export function App({
  ctx,
  canReturnToSession = false,
}: {
  ctx: LocaleContext
  canReturnToSession?: boolean
}): ReactNode {
  const t = useTranslator(ctx)
  const zoom = useUiZoomFactor()
  const [state, setState] = useState<AppState | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [writeStatus, setWriteStatus] = useState<WriteUiState>('idle')
  const [writeMessage, setWriteMessage] = useState('')
  const [writeTargetId, setWriteTargetId] = useState<string | null>(null)
  const [page, setPage] = useState<PageKey>('rules')
  const [toast, setToast] = useState<ToastState | null>(null)
  const [focusRule, setFocusRule] = useState<{ id: string; nonce: number } | null>(null)
  const [sidebarPulse, setSidebarPulse] = useState(false)
  const toastTimer = useRef<number | null>(null)
  const retryRef = useRef<(() => void) | null>(null)
  const mounted = useRef(true)
  const baseId = useId()

  const clearToastTimer = () => {
    if (toastTimer.current !== null) {
      window.clearTimeout(toastTimer.current)
      toastTimer.current = null
    }
  }

  const showToast = (message: string, undo: UndoOperation | undefined, scope: ToastState['scope']) => {
    clearToastTimer()
    const id = Date.now() + Math.random()
    setToast({ id, message, scope, ...(undo === undefined ? {} : { undo }) })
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
      if (initial) {
        const last = response.state.lastWrite
        setWriteStatus(last?.status ?? 'idle')
        setWriteMessage(t.language === 'zh' ? (last?.message ?? '') : '')
        setWriteTargetId(last?.targetIds?.length === 1 ? last.targetIds[0]! : null)
      }
    } else {
      setLoadError(response.ok ? t('rules.preview.failed') : apiErrorMessage(t, response.error))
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

  const returnToSession = () => {
    try {
      const layout = ctx.get?.('layout') as { selectPanel?: (panelId: string | null) => void } | undefined
      layout?.selectPanel?.(null)
    } catch {
      // Keep the workbench visible if the host layout cannot switch panels.
    }
  }

  const runOptimistic = async (operation: OptimisticOperation): Promise<void> => {
    if (busy) return
    retryRef.current = null
    const previous = state
    setBusy(true)
    setWriteTargetId(operation.targetId)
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
      const message = t.language === 'zh' && response.message ? response.message : operation.fallbackMessage
      setWriteMessage(message)
      showToast(message, operation.undo, 'rules')
    } else {
      if (response.state) setState(response.state)
      else if (previous !== null) setState(previous)
      else await refreshState(false)
      const message = apiErrorMessage(t, response.error)
      setWriteStatus('failed')
      setWriteMessage(message)
      showToast(message, undefined, 'rules')
      retryRef.current = () => { void runOptimistic(operation) }
    }
    setBusy(false)
  }

  const runUndo = async (undo: UndoOperation): Promise<void> => {
    if (busy) return
    clearToastTimer()
    setToast(null)
    retryRef.current = null
    const previous = state
    setBusy(true)
    setWriteTargetId(undo.targetId)
    setWriteStatus('writing')
    const nowIso = new Date().toISOString()
    setState((current) => current === null ? current : undo.optimistic(current, nowIso))
    const response = await api.mutation(undo.method, undo.path, undo.body)
    if (!mounted.current) return
    if (response.ok) {
      if (response.state) setState(response.state)
      setWriteStatus(response.write?.status === 'unchanged' ? 'unchanged' : 'written')
      setWriteMessage(undo.message)
      showToast(undo.message, undefined, 'rules')
    } else {
      if (response.state) setState(response.state)
      else if (previous !== null) setState(previous)
      else await refreshState(false)
      const message = apiErrorMessage(t, response.error)
      setWriteStatus('failed')
      setWriteMessage(message)
      showToast(message, undefined, 'rules')
      retryRef.current = () => { void runUndo(undo) }
    }
    setBusy(false)
  }

  const firstPageActions = {
    add(target: TargetView, rule: RuleView): void {
      void runOptimistic({
        targetId: target.id,
        optimistic: (current, now) => optimisticAdd(current, target.id, rule.id, now),
        method: 'POST',
        path: `/targets/${encodeURIComponent(target.id)}/members`,
        body: { ruleId: rule.id },
        fallbackMessage: t('rules.toast.added', { title: rule.title }),
        undo: {
          targetId: target.id,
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
        targetId: target.id,
        optimistic: (current, now) => optimisticToggle(current, target.id, rule.id, next, now),
        method: 'PATCH',
        path: `/targets/${encodeURIComponent(target.id)}/members/${encodeURIComponent(rule.id)}`,
        body: { writeEnabled: next },
        fallbackMessage: next ? t('rules.toast.toggledOn', { title: rule.title }) : t('rules.toast.toggledOff', { title: rule.title }),
        undo: {
          targetId: target.id,
          optimistic: (current, now) => optimisticToggle(current, target.id, rule.id, !next, now),
          method: 'PATCH',
          path: `/targets/${encodeURIComponent(target.id)}/members/${encodeURIComponent(rule.id)}`,
          body: { writeEnabled: !next },
          message: t('toast.undone'),
        },
      })
    },
    remove(target: TargetView, rule: RuleView, previousWriteEnabled: boolean): void {
      const position = target.members.findIndex((item) => item.ruleId === rule.id)
      const restorePosition = position >= 0 ? position : undefined
      void runOptimistic({
        targetId: target.id,
        optimistic: (current, now) => optimisticRemove(current, target.id, rule.id, now),
        method: 'POST',
        path: `/targets/${encodeURIComponent(target.id)}/members/${encodeURIComponent(rule.id)}/remove`,
        body: {},
        fallbackMessage: t('rules.toast.removed', { title: rule.title }),
        undo: {
          targetId: target.id,
          optimistic: (current, now) => optimisticRestoreMember(current, target.id, rule.id, previousWriteEnabled, now, restorePosition),
          method: 'POST',
          path: `/targets/${encodeURIComponent(target.id)}/members`,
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
      const path = `/targets/${encodeURIComponent(target.id)}/members/order`
      void runOptimistic({
        targetId: target.id,
        optimistic: (current, now) => optimisticReorder(current, target.id, ruleIds, now),
        method: 'PUT',
        path,
        body: { ruleIds },
        fallbackMessage: t('rules.toast.reordered'),
        undo: {
          targetId: target.id,
          optimistic: (current, now) => optimisticReorder(current, target.id, previousOrder, now),
          method: 'PUT',
          path,
          body: { ruleIds: previousOrder },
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
      else await refreshState(false)
      if (response.message) {
        const message = t.language === 'zh' ? response.message : t(successMessageKey(method, path))
        showToast(message, undefined, 'library')
      }
    } else {
      if (response.state) setState(response.state)
      else await refreshState(false)
      showToast(apiErrorMessage(t, response.error), undefined, 'library')
    }
    setBusy(false)
    return response
  }

  const openInLibrary = (ruleId: string): void => {
    setFocusRule({ id: ruleId, nonce: Date.now() })
    setPage('library')
  }

  const tabs: Array<{ key: PageKey; label: string }> = [
    { key: 'rules', label: t('app.rulesTab') },
    { key: 'library', label: t('app.libraryTab') },
    { key: 'settings', label: t('app.settingsTab') },
  ]
  const tabDomId = (key: PageKey): string => `${baseId}-tab-${key}`
  const panelDomId = (key: PageKey): string => `${baseId}-panel-${key}`
  const selectTab = (next: PageKey): void => {
    setPage(next)
    window.requestAnimationFrame(() => {
      document.getElementById(tabDomId(next))?.focus()
    })
  }
  const onTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number): void => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    selectTab(tabs[nextIndex]!.key)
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
    <div className="dsh-rk-root" style={zoomStyle(zoom)}>
      <style>{CSS}</style>
      <header className="dsh-rk-pagehead">
        <div className="dsh-rk-pagehead-left">
          {canReturnToSession ? (
            <button type="button" className="dsh-rk-btn is-ghost dsh-rk-back-session" onClick={returnToSession}>
              <span className="dsh-rk-back-icon" aria-hidden="true"><Icon name="arrow" size={13} /></span>
              {t('app.backToSession')}
            </button>
          ) : null}
          <div className="dsh-rk-title-wrap">
            <span className="dsh-rk-title-icon" aria-hidden="true"><RulekitIcon size={24} active={sidebarPulse} /></span>
            <h1>{t('app.title')}</h1>
          </div>
        </div>
        <div className="dsh-rk-segment" role="tablist" aria-label={t('app.pagesLabel')}>
          <span className="dsh-rk-segment-thumb" data-page={page} aria-hidden="true" />
          {tabs.map((tab, index) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              id={tabDomId(tab.key)}
              aria-selected={page === tab.key}
              aria-controls={tab.key === 'settings' || state !== null ? panelDomId(tab.key) : undefined}
              tabIndex={page === tab.key ? 0 : -1}
              className={page === tab.key ? 'is-active' : ''}
              onClick={() => setPage(tab.key)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {state === null ? (
        page !== 'settings' ? (
          loading ? (
            <div className="dsh-rk-loading"><span className="dsh-rk-spinner" />{t('app.loading')}</div>
          ) : (
            <div className="dsh-rk-fatal">
              <h2>{t('app.loadFailed')}</h2>
              <p>{loadError}</p>
              <button type="button" className="dsh-rk-btn is-primary" onClick={() => { void refreshState(true) }}>{t('app.retry')}</button>
            </div>
          )
        ) : null
      ) : (
        <>
          <div className="dsh-rk-view" id={panelDomId('rules')} role="tabpanel" aria-labelledby={tabDomId('rules')} hidden={page !== 'rules'}>
            <RulesPage
              state={state}
              t={t}
              busy={busy}
              writeStatus={writeStatus}
              writeMessage={writeMessage}
              writeTargetId={writeTargetId}
              statusLabel={statusText}
              onRetry={() => retryRef.current?.()}
              actions={firstPageActions}
              onOpenRule={openInLibrary}
              onRefresh={() => { void refreshState(false) }}
              onState={(next) => setState(next)}
            />
          </div>
          <div className="dsh-rk-view" id={panelDomId('library')} role="tabpanel" aria-labelledby={tabDomId('library')} hidden={page !== 'library'}>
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
      <div className="dsh-rk-view" id={panelDomId('settings')} role="tabpanel" aria-labelledby={tabDomId('settings')} hidden={page !== 'settings'}>
        <SettingsPage t={t} />
      </div>

      {toast && toast.scope === page ? (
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
