import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { PLUGIN_ID } from '../shared/constants.ts'
import { optimisticToggle } from '../shared/optimistic.ts'
import {
  availableQuickTags,
  buildQuickGroups,
  quickEntriesForTag,
  resolveQuickTarget,
  type QuickGroups,
  type QuickRuleEntry,
} from '../shared/quick.ts'
import type { AppState, TargetView } from '../shared/types.ts'
import { api } from './api.ts'
import { apiErrorMessage, useTranslator, type Translator } from './i18n.ts'
import { QUICK_CSS } from './quickStyles.ts'
import { Icon, RulekitIcon, cx } from './ui.tsx'

interface QuickContext {
  get?: (name: string) => unknown
}

interface QuickSessionSnapshot {
  byId?: Record<string, { cwd?: string }>
}

type UseSessionsLike = <T>(selector: (state: QuickSessionSnapshot) => T) => T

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

function EmptyGroups(): QuickGroups {
  return { inherited: [], local: [], activeCount: 0 }
}

function RuleMeta({ entry, state, t }: { entry: QuickRuleEntry; state: AppState; t: Translator }): ReactNode {
  const category = entry.rule.categoryId ? state.categories.find((item) => item.id === entry.rule.categoryId) : undefined
  const tags = entry.rule.tagIds
    .map((id) => state.tags.find((tag) => tag.id === id))
    .filter((tag): tag is NonNullable<typeof tag> => tag !== undefined)
  if (category === undefined && tags.length === 0) return null
  return (
    <div className="dsh-rk-qe-meta">
      {category ? <span className="dsh-rk-qe-pill is-category">{category.name}</span> : null}
      {tags.slice(0, 4).map((tag) => <span key={tag.id} className="dsh-rk-qe-pill">#{tag.name}</span>)}
      {tags.length > 4 ? <span className="dsh-rk-qe-pill">+{tags.length - 4}</span> : null}
    </div>
  )
}

function RuleRow({
  entry,
  state,
  target,
  t,
  busyRuleId,
  onToggle,
}: {
  entry: QuickRuleEntry
  state: AppState
  target: TargetView
  t: Translator
  busyRuleId: string | null
  onToggle: (ruleId: string, next: boolean) => void
}): ReactNode {
  const activeEffective = entry.rule.status === 'active' && entry.member.writeEnabled
  const stateLabel = !entry.member.writeEnabled
    ? t('quick.paused')
    : entry.rule.status !== 'active'
      ? t('quick.inactive')
      : t('rules.active')
  return (
    <div className={cx('dsh-rk-qe-row', !entry.inherited && !activeEffective && 'is-paused')}>
      <div className="dsh-rk-qe-row-main">
        <h3 className="dsh-rk-qe-row-title">{entry.rule.title || t('app.untitled')}</h3>
        {entry.rule.summary ? <p className="dsh-rk-qe-row-summary">{entry.rule.summary}</p> : null}
        <RuleMeta entry={entry} state={state} t={t} />
      </div>
      <div className="dsh-rk-qe-side">
        {entry.inherited ? (
          <span className="dsh-rk-qe-badge-inherit">{t('rules.badge.inherited')}</span>
        ) : (
          <>
            <span className={cx('dsh-rk-qe-state', activeEffective && 'is-on')}>{stateLabel}</span>
            <button
              type="button"
              role="switch"
              aria-checked={entry.member.writeEnabled}
              aria-label={t('quick.switchAria', { title: entry.rule.title })}
              title={t('quick.switchAria', { title: entry.rule.title })}
              className="dsh-rk-qe-switch"
              disabled={busyRuleId !== null || entry.rule.status !== 'active' || !target.available}
              onClick={() => onToggle(entry.rule.id, !entry.member.writeEnabled)}
            >
              <span className="dsh-rk-qe-switch-thumb" />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export function QuickEntry(props: QuickEntryProps): ReactNode {
  const ctx = props.clientContext ?? null
  const t = useTranslator(ctx)
  const sessionId = props.sessionId
  const selectSessions = props.useSessions ?? useEmptySessions
  const cwd = selectSessions((snapshot) => sessionId ? snapshot.byId?.[sessionId]?.cwd ?? '' : '')
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<AppState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busyRuleId, setBusyRuleId] = useState<string | null>(null)
  const [tagFilter, setTagFilter] = useState('all')
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const requestRef = useRef(0)
  const mountedRef = useRef(true)
  const focusedOpenRef = useRef(false)
  const panelId = useId()

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const load = useCallback(async (): Promise<void> => {
    const request = ++requestRef.current
    setLoading(true)
    setError('')
    const response = await api.getState()
    if (!mountedRef.current || request !== requestRef.current) return
    if (response.ok && response.state) {
      setState(response.state)
      setError('')
    } else {
      setError(response.ok ? t('quick.loadFailed') : apiErrorMessage(t, response.error))
    }
    setLoading(false)
  }, [t])

  useEffect(() => {
    if (open) void load()
  }, [open, load])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setOpen(false)
      triggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null)
      return
    }
    const place = () => {
      const trigger = triggerRef.current
      const panel = panelRef.current
      if (!trigger || !panel) return
      const rect = trigger.getBoundingClientRect()
      const width = panel.offsetWidth
      const height = panel.offsetHeight
      const margin = 12
      const gap = 8
      let left = rect.left
      if (width > 0) left = Math.min(Math.max(left, margin), Math.max(margin, window.innerWidth - width - margin))
      let top = rect.top - gap - height
      if (top < margin) top = rect.bottom + gap
      top = Math.min(Math.max(top, margin), Math.max(margin, window.innerHeight - height - margin))
      setPosition((current) => current && Math.abs(current.left - left) < 0.5 && Math.abs(current.top - top) < 0.5 ? current : { left, top })
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    let observer: ResizeObserver | undefined
    if (typeof ResizeObserver !== 'undefined' && panelRef.current) {
      observer = new ResizeObserver(place)
      observer.observe(panelRef.current)
    }
    return () => {
      observer?.disconnect()
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, state, loading, error, tagFilter])

  useEffect(() => {
    if (!open) {
      focusedOpenRef.current = false
      return
    }
    if (position === null || focusedOpenRef.current) return
    focusedOpenRef.current = true
    panelRef.current?.focus({ preventScroll: true })
  }, [open, position])

  const resolved = useMemo(() => state ? resolveQuickTarget(state, cwd) : null, [state, cwd])
  const target = resolved?.target ?? null
  const groups = useMemo<QuickGroups>(() => state ? buildQuickGroups(state, target) : EmptyGroups(), [state, target])
  const tags = useMemo(() => state ? availableQuickTags(state.tags, groups) : [], [state, groups])
  const activeTag = tagFilter !== 'all' && tags.some((tag) => tag.id === tagFilter) ? tagFilter : 'all'
  const visibleInherited = quickEntriesForTag(groups.inherited, activeTag)
  const visibleLocal = quickEntriesForTag(groups.local, activeTag)
  const layout = layoutService(ctx)
  const canOpenWorkbench = typeof layout?.selectPanel === 'function'

  const toggleRule = async (targetId: string, ruleId: string, next: boolean): Promise<void> => {
    if (state === null || busyRuleId !== null) return
    const current = target
    if (current === null || !current.available) return
    const previous = state
    setBusyRuleId(ruleId)
    setError('')
    setState(optimisticToggle(state, targetId, ruleId, next, new Date().toISOString()))
    const response = await api.mutation(
      'PATCH',
      `/targets/${encodeURIComponent(targetId)}/members/${encodeURIComponent(ruleId)}`,
      { writeEnabled: next },
    )
    if (!mountedRef.current) return
    if (response.ok) {
      if (response.state) setState(response.state)
    } else {
      setState(previous)
      setError(apiErrorMessage(t, response.error))
    }
    setBusyRuleId(null)
  }

  const openWorkbench = () => {
    try {
      layout?.selectPanel?.(PLUGIN_ID)
      setOpen(false)
    } catch {
      // The host may be navigating; leaving the popover open is harmless.
    }
  }

  const subtitle = target === null
    ? t('quick.subtitleGlobal')
    : target.kind === 'global'
      ? t('quick.subtitleGlobal')
      : t('quick.subtitleWorkspace', { workspace: target.workspaceLabel, file: target.relativePath })
  const noWorkspace = state !== null && cwd.trim() !== '' && resolved !== null && !resolved.matchedWorkspace

  return (
    <div className="dsh-rk-qe-wrap">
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
      {open ? createPortal(
        <div
          ref={panelRef}
          id={panelId}
          className="dsh-rk-qe-panel"
          role="dialog"
          aria-modal="false"
          aria-label={t('quick.panelAria')}
          tabIndex={-1}
          style={position === null ? { left: 0, top: 0, visibility: 'hidden' } : { left: position.left, top: position.top }}
        >
          <header className="dsh-rk-qe-head">
            <div className="dsh-rk-qe-title-row">
              <span className="dsh-rk-qe-title-icon"><RulekitIcon size={20} /></span>
              <div className="dsh-rk-qe-title-text">
                <h2 className="dsh-rk-qe-title">{t('quick.title')}</h2>
                <p className="dsh-rk-qe-subtitle">
                  {subtitle}
                  {state ? ` · ${t('quick.activeCount', { count: groups.activeCount })}` : ''}
                </p>
              </div>
            </div>
            <button type="button" className="dsh-rk-qe-icon-btn" aria-label={t('app.close')} title={t('app.close')} onClick={() => setOpen(false)}>
              <Icon name="close" size={14} />
            </button>
          </header>

          {error ? (
            <div className="dsh-rk-qe-banner" role="alert">
              <span>{error}</span>
              <button type="button" className="dsh-rk-qe-link" onClick={() => { void load() }}>{t('app.retry')}</button>
            </div>
          ) : null}
          {noWorkspace ? <div className="dsh-rk-qe-banner is-note" role="status">{t('quick.noWorkspace')}</div> : null}
          {target && !target.available ? <div className="dsh-rk-qe-banner is-note" role="status">{t('quick.unavailable')}</div> : null}

          {tags.length > 0 ? (
            <div className="dsh-rk-qe-tags" role="group" aria-label={t('quick.filterAria')}>
              <button type="button" className="dsh-rk-qe-chip" aria-pressed={activeTag === 'all'} onClick={() => setTagFilter('all')}>{t('quick.allTags')}</button>
              {tags.map((tag) => (
                <button key={tag.id} type="button" className="dsh-rk-qe-chip" aria-pressed={activeTag === tag.id} onClick={() => setTagFilter(tag.id)}>#{tag.name}</button>
              ))}
            </div>
          ) : null}

          {state === null && error === '' ? (
            <div className="dsh-rk-qe-loading"><span className="dsh-rk-qe-spinner" />{t('quick.loading')}</div>
          ) : null}

          {state !== null && target !== null ? (
            <div className="dsh-rk-qe-body">
              {visibleInherited.length > 0 ? (
                <section className="dsh-rk-qe-group" aria-label={t('rules.inherited')}>
                  <div className="dsh-rk-qe-group-head">
                    <span className="dsh-rk-qe-group-title"><i />{t('rules.inherited')}</span>
                    <span className="dsh-rk-qe-group-note">{t('rules.inheritedNote')}</span>
                  </div>
                  {visibleInherited.map((entry) => (
                    <RuleRow key={entry.rule.id} entry={entry} state={state} target={target} t={t} busyRuleId={busyRuleId} onToggle={(ruleId, next) => { void toggleRule(target.id, ruleId, next) }} />
                  ))}
                </section>
              ) : null}

              {visibleLocal.length > 0 ? (
                <section className="dsh-rk-qe-group" aria-label={target.kind === 'global' ? t('quick.groupGlobal') : t('quick.groupLocal')}>
                  <div className="dsh-rk-qe-group-head">
                    <span className="dsh-rk-qe-group-title is-local"><i />{target.kind === 'global' ? t('quick.groupGlobal') : t('quick.groupLocal')}</span>
                  </div>
                  {visibleLocal.map((entry) => (
                    <RuleRow key={entry.rule.id} entry={entry} state={state} target={target} t={t} busyRuleId={busyRuleId} onToggle={(ruleId, next) => { void toggleRule(target.id, ruleId, next) }} />
                  ))}
                </section>
              ) : null}

              {visibleInherited.length === 0 && visibleLocal.length === 0 ? (
                <div className="dsh-rk-qe-empty">{activeTag === 'all' ? t('quick.empty') : t('quick.emptyFiltered')}</div>
              ) : null}
              {target.kind === 'workspace_file' && activeTag === 'all' && groups.local.length === 0 ? (
                <p className="dsh-rk-qe-hint-line">{t('quick.localEmpty')}</p>
              ) : null}
            </div>
          ) : null}

          {state !== null && target === null ? (
            <div className="dsh-rk-qe-body"><div className="dsh-rk-qe-empty">{t('quick.empty')}</div></div>
          ) : null}

          <footer className="dsh-rk-qe-foot">
            <span className="dsh-rk-qe-hint">{t('quick.footerHint')}</span>
            {canOpenWorkbench ? <button type="button" className="dsh-rk-qe-link" onClick={openWorkbench}>{t('quick.openWorkbench')}</button> : null}
          </footer>
        </div>,
        document.body,
      ) : null}
    </div>
  )
}
