import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import { RULE_BODY_MAX, RULE_TITLE_MAX } from '../shared/constants.ts'
import type {
  AgentsDocument,
  AgentsUncovered,
  AppState,
  TargetView,
} from '../shared/types.ts'
import { api } from './api.ts'
import { apiErrorMessage, type TranslationKey, type Translator } from './i18n.ts'
import { MarkdownEditor, MarkdownView } from './markdown.tsx'
import { SelectMenu } from './Select.tsx'
import {
  EmptyState,
  Icon,
  Modal,
  Portal,
  Switch,
  cx,
  useDialogFocus,
} from './ui.tsx'
import { useUiZoomFactor } from './zoom.ts'

type Translate = Translator

export function AgentsManagerMenu({
  state,
  t,
  currentTarget,
  busy,
  onChoose,
}: {
  state: AppState
  t: Translate
  currentTarget: TargetView
  busy: boolean
  onChoose: (target: TargetView) => void
}): ReactNode {
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState({ left: 0, top: 0 })
  const [active, setActive] = useState(0)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const zoom = useUiZoomFactor()
  const zoomRef = useRef(zoom)

  useEffect(() => {
    if (zoomRef.current === zoom) return
    zoomRef.current = zoom
    setOpen(false)
  }, [zoom])

  const globalTarget = state.targets.find((target) => target.kind === 'global')
  const options = useMemo(() => {
    const list: Array<{ target: TargetView; label: string; hint: string; icon: 'file' | 'folder' }> = []
    if (globalTarget) {
      list.push({
        target: globalTarget,
        label: t('agents.menuGlobal'),
        hint: currentTarget.kind === 'global' ? t('agents.menuGlobalHint') : t('agents.menuGlobalHint'),
        icon: 'folder',
      })
    }
    if (currentTarget.kind !== 'global') {
      list.push({
        target: currentTarget,
        label: t('agents.menuCurrent'),
        hint: t('agents.menuCurrentHint', { workspace: currentTarget.workspaceLabel, file: currentTarget.relativePath }),
        icon: 'file',
      })
    }
    return list
  }, [currentTarget, globalTarget, t])

  const close = (returnFocus = false) => {
    setOpen(false)
    if (returnFocus) window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }))
  }

  const openMenu = () => {
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const width = 264 * zoom
      const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
      const estimated = (options.length * 58 + 12) * zoom
      const below = window.innerHeight - rect.bottom
      const top = below >= estimated + 10 ? rect.bottom + 7 : Math.max(8, rect.top - estimated - 8)
      setPlacement({ left: left / zoom, top: top / zoom })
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
  }, [open])

  const choose = (index: number) => {
    const option = options[index]
    if (!option) return
    close(true)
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
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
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
        aria-label={t('agents.manageAria')}
        title={t('agents.manageAria')}
        disabled={busy}
        onClick={() => { if (open) close(false); else openMenu() }}
      >
        <Icon name="file" size={14} />
        {t('agents.manage')}
        <span className={cx('dsh-rk-agents-manage-caret', open && 'is-open')} aria-hidden="true"><Icon name="chevron" size={11} /></span>
      </button>
      {open ? (
        <Portal>
          <div
            ref={menuRef}
            className="dsh-rk-agents-menu"
            role="menu"
            aria-label={t('agents.manage')}
            tabIndex={-1}
            style={{ left: placement.left, top: placement.top }}
            onKeyDown={onKeyDown}
          >
            {options.map((option, index) => (
              <button
                key={option.target.id}
                type="button"
                role="menuitem"
                className={cx('dsh-rk-agents-menu-item', active === index && 'is-active')}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(index)}
              >
                <span className="dsh-rk-agents-menu-icon"><Icon name={option.icon} size={14} /></span>
                <span className="dsh-rk-agents-menu-text">
                  <span>{option.label}</span>
                  <small>{option.hint}</small>
                </span>
              </button>
            ))}
          </div>
        </Portal>
      ) : null}
    </div>
  )
}

interface DraftCard {
  key: string
  title: string
  body: string
  categoryId: string | null
  tagIds: string[]
  include: boolean
  expanded: boolean
  sourceStart: number
  sourceEnd: number
  lineStart: number
  lineEnd: number
}

interface SplitState {
  cards: DraftCard[]
  uncovered: AgentsUncovered[]
  frozenDoc: AgentsDocument
}

type Pending =
  | 'close'
  | 'readonly'
  | 'reload'
  | 'parse'
  | 'discard'
  | 'discard-close'
  | 'block'
  | null

interface Notice {
  tone: 'ok' | 'warn' | 'error' | 'info'
  text: string
}

function summaryOf(body: string, limit = 96): string {
  const plain = body
    .replace(/```[\s\S]*?```/gu, ' ')
    .replace(/`([^`]+)`/gu, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/gu, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+[.)])\s+/gmu, '')
    .replace(/[*_~]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
  if ([...plain].length <= limit) return plain
  return `${[...plain].slice(0, limit).join('')}…`
}

function ConfirmDialog({
  t,
  title,
  body,
  confirmLabel,
  cancelLabel,
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  t: Translate
  title: string
  body: string
  confirmLabel: string
  cancelLabel: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}): ReactNode {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      closeLabel={t('app.close')}
      width={460}
      footer={(
        <>
          <button type="button" className="dsh-rk-btn" disabled={busy} onClick={onCancel}>{cancelLabel}</button>
          <button type="button" className={cx('dsh-rk-btn', danger ? 'is-danger' : 'is-primary')} disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
        </>
      )}
    >
      <p className="dsh-rk-dialog-text">{body}</p>
    </Modal>
  )
}

export function AgentsManager({
  state,
  t,
  target,
  onClose,
  onRefresh,
  onState,
}: {
  state: AppState
  t: Translate
  target: TargetView
  onClose: () => void
  onRefresh: () => void
  onState: (state: AppState) => void
}): ReactNode {
  const titleId = useId()
  const modalRef = useRef<HTMLElement>(null)
  useDialogFocus(modalRef)
  const mountedRef = useRef(true)
  const loadTicketRef = useRef(0)

  const [doc, setDoc] = useState<AgentsDocument | null>(null)
  const [draft, setDraft] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [editMode, setEditMode] = useState(false)
  const [viewMode, setViewMode] = useState<'preview' | 'raw'>('preview')
  const [saving, setSaving] = useState(false)
  const [parsing, setParsing] = useState(false)
  const [copying, setCopying] = useState(false)
  const [split, setSplit] = useState<SplitState | null>(null)
  const [pending, setPending] = useState<Pending>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [errorCode, setErrorCode] = useState<string | null>(null)

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  const load = useCallback(async (): Promise<void> => {
    const ticket = ++loadTicketRef.current
    setLoading(true)
    setLoadError('')
    setNotice(null)
    setErrorCode(null)
    const response = await api.readAgents(target.id)
    if (!mountedRef.current || ticket !== loadTicketRef.current) return
    if (response.ok && response.document) {
      setDoc(response.document)
      setDraft(response.document.text)
      setEditMode(false)
      setViewMode('preview')
      setSplit(null)
    } else {
      setDoc(null)
      setLoadError(response.ok ? t('agents.loadFailed') : apiErrorMessage(t, response.error))
    }
    setLoading(false)
  }, [t, target.id])

  useEffect(() => {
    void load()
  }, [load])

  const dirty = editMode && doc !== null && draft !== doc.text
  const busy = saving || parsing || copying

  const showNotice = (tone: Notice['tone'], text: string) => {
    setNotice({ tone, text })
  }

  const requestClose = () => {
    if (busy) return
    if (editMode && dirty) { setPending('close'); return }
    if (split !== null && split.cards.length > 0) { setPending('discard-close'); return }
    onClose()
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (pending !== null) return
      event.preventDefault()
      requestClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  const doSave = useCallback(async (confirmBlockChange: boolean): Promise<void> => {
    if (doc === null || saving) return
    const wasExists = doc.exists
    setSaving(true)
    setNotice(null)
    setErrorCode(null)
    const response = await api.saveAgents(target.id, {
      text: draft,
      expectedVersion: doc.version,
      ...(confirmBlockChange ? { confirmBlockChange: true } : {}),
    })
    if (!mountedRef.current) return
    setSaving(false)
    if (response.ok && response.document) {
      setDoc(response.document)
      setDraft(response.document.text)
      setEditMode(false)
      setViewMode('preview')
      setPending(null)
      if (response.write?.status === 'unchanged') showNotice('info', t('agents.unchanged'))
      else showNotice('ok', wasExists ? t('agents.saved') : t('agents.savedNew'))
      onRefresh()
      return
    }
    if (!response.ok) {
      if (response.error.code === 'BLOCK_CONFIRM_REQUIRED') {
        setPending('block')
        return
      }
      setErrorCode(response.error.code)
      setNotice({
        tone: 'error',
        text: response.error.code === 'WRITE_CONFLICT' ? t('agents.conflict') : apiErrorMessage(t, response.error),
      })
    }
  }, [doc, draft, onRefresh, saving, t, target.id])

  useEffect(() => {
    if (!editMode || !dirty || split !== null) return
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!saving) void doSave(false)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [dirty, doSave, editMode, saving, split])

  const startParse = async (): Promise<void> => {
    if (doc === null || parsing) return
    setParsing(true)
    setNotice(null)
    setErrorCode(null)
    const response = await api.parseAgents(target.id, { expectedVersion: doc.version })
    if (!mountedRef.current) return
    setParsing(false)
    if (response.ok && response.document && response.parse) {
      const nextDoc = response.document
      setDoc(nextDoc)
      setDraft(nextDoc.text)
      setEditMode(false)
      setViewMode('preview')
      setSplit({
        frozenDoc: nextDoc,
        uncovered: response.parse.uncovered,
        cards: response.parse.candidates.map((candidate, index) => ({
          key: `c-${index}`,
          title: candidate.title,
          body: candidate.body,
          categoryId: null,
          tagIds: [],
          include: true,
          expanded: false,
          sourceStart: candidate.sourceStart,
          sourceEnd: candidate.sourceEnd,
          lineStart: candidate.lineStart,
          lineEnd: candidate.lineEnd,
        })),
      })
      return
    }
    if (!response.ok) {
      setErrorCode(response.error.code)
      const text = response.error.code === 'WRITE_CONFLICT'
        ? t('agents.externalChanged')
        : apiErrorMessage(t, response.error)
      setNotice({ tone: 'error', text })
    }
  }

  const requestParse = () => {
    if (doc === null || parsing) return
    if (doc.markerError || doc.text.trim() === '') return
    if (editMode && dirty) { setPending('parse'); return }
    setEditMode(false)
    setViewMode('preview')
    void startParse()
  }

  const requestReload = () => {
    if (busy) return
    setPending('reload')
  }

  const toggleEditing = () => {
    if (doc === null || saving) return
    if (editMode) {
      if (dirty) { setPending('readonly'); return }
      setDraft(doc.text)
      setEditMode(false)
      setViewMode('preview')
      return
    }
    setEditMode(true)
    setViewMode('raw')
    setNotice(null)
    setErrorCode(null)
  }

  const updateCard = (key: string, patch: Partial<DraftCard>) => {
    setSplit((current) => current === null ? current : {
      ...current,
      cards: current.cards.map((card) => card.key === key ? { ...card, ...patch } : card),
    })
  }

  const toggleTag = (card: DraftCard, tagId: string) => {
    const next = card.tagIds.includes(tagId)
      ? card.tagIds.filter((id) => id !== tagId)
      : [...card.tagIds, tagId]
    updateCard(card.key, { tagIds: next })
  }

  const includedCards = split === null ? [] : split.cards.filter((card) => card.include)
  const invalidCard = includedCards.some((card) => {
    const title = card.title.trim()
    const body = card.body.replace(/\r\n?/gu, '\n').trim()
    return title === '' || /[\r\n]/u.test(title) || title.length > RULE_TITLE_MAX || body.length > RULE_BODY_MAX
  })
  const copyDisabledReason = includedCards.length === 0
    ? t('agents.copyDisabledNone')
    : invalidCard ? t('agents.copyDisabledInvalid') : undefined
  const canCopy = split !== null && !copying && !parsing && !saving && includedCards.length > 0 && !invalidCard

  const doCopy = async (): Promise<void> => {
    if (split === null || !canCopy) return
    setCopying(true)
    setNotice(null)
    setErrorCode(null)
    const cards = includedCards.map((card) => ({
      title: card.title,
      body: card.body,
      categoryId: card.categoryId,
      tagIds: [...card.tagIds],
    }))
    const response = await api.copyAgents(target.id, {
      expectedVersion: split.frozenDoc.version,
      cards,
    })
    if (!mountedRef.current) return
    setCopying(false)
    if (response.ok) {
      if (response.state) onState(response.state)
      const created = typeof response.createdCount === 'number' ? response.createdCount : 0
      const skipped = typeof response.skippedCount === 'number' ? response.skippedCount : 0
      const text = created === 0
        ? t('agents.copyAllSkipped', { skipped })
        : skipped > 0
          ? t('agents.copySuccessSkipped', { created, skipped })
          : t('agents.copySuccess', { created })
      setDoc(split.frozenDoc)
      setDraft(split.frozenDoc.text)
      setSplit(null)
      setEditMode(false)
      setViewMode('preview')
      showNotice('ok', `${text} ${t('agents.copyNoApply')}`)
      return
    }
    setErrorCode(response.error.code)
    showNotice(
      'error',
      response.error.code === 'WRITE_CONFLICT'
        ? t('agents.externalChanged')
        : apiErrorMessage(t, response.error),
    )
  }

  const confirmPending = () => {
    const action = pending
    setPending(null)
    if (action === null) return
    if (action === 'block') { void doSave(true); return }
    if (action === 'reload') { void load(); return }
    if (action === 'close') { onClose(); return }
    if (action === 'readonly') {
      setDraft(doc?.text ?? '')
      setEditMode(false)
      setViewMode('preview')
      return
    }
    if (action === 'parse') {
      setDraft(doc?.text ?? '')
      setEditMode(false)
      setViewMode('preview')
      void startParse()
      return
    }
    if (action === 'discard') {
      setSplit(null)
      setDraft(doc?.text ?? '')
      setViewMode('preview')
      setNotice(null)
      setErrorCode(null)
      return
    }
    if (action === 'discard-close') onClose()
  }

  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  const sourceText = split !== null ? split.frozenDoc.text : draft
  const globalTarget = target.kind === 'global'
  const scopeLabel = globalTarget
    ? t('agents.scopeGlobal')
    : t('agents.scopeWorkspace', { workspace: target.workspaceLabel, file: target.relativePath })
  const parseDisabledReason = !doc
    ? undefined
    : doc.markerError
      ? t('agents.parseDisabledMarker')
      : doc.text.trim() === ''
        ? t('agents.parseDisabledEmpty')
        : undefined
  const parseDisabled = parsing || Boolean(parseDisabledReason) || saving || copying

  const confirmProps = (() => {
    if (pending === null) return null
    if (pending === 'block') {
      return {
        title: t('agents.blockConfirmTitle'),
        body: t('agents.blockConfirmBody'),
        confirmLabel: t('agents.blockConfirmButton'),
        cancelLabel: t('agents.blockConfirmCancel'),
        danger: false,
      }
    }
    if (pending === 'reload') {
      return {
        title: t('agents.reloadTitle'),
        body: t('agents.reloadBody'),
        confirmLabel: t('agents.reloadConfirm'),
        cancelLabel: t('app.cancel'),
        danger: true,
      }
    }
    if (pending === 'parse') {
      return {
        title: t('agents.leaveAndParseTitle'),
        body: t('agents.leaveAndParseBody'),
        confirmLabel: t('agents.leaveAndParseConfirm'),
        cancelLabel: t('agents.stillEdit'),
        danger: true,
      }
    }
    if (pending === 'discard' || pending === 'discard-close') {
      return {
        title: t('agents.discardTitle'),
        body: t('agents.discardBody'),
        confirmLabel: t('agents.discardConfirm'),
        cancelLabel: t('app.cancel'),
        danger: true,
      }
    }
    return {
      title: t('agents.leaveTitle'),
      body: t('agents.leaveBody'),
      confirmLabel: t('agents.leaveConfirm'),
      cancelLabel: t('agents.leaveCancel'),
      danger: true,
    }
  })()

  return (
    <Portal>
      <div
        className="dsh-rk-modal-backdrop dsh-rk-agents-backdrop"
        onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose() }}
      >
        <section
          ref={modalRef}
          className={cx('dsh-rk-modal dsh-rk-agents-modal', split !== null && 'is-split')}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          aria-busy={busy || loading}
        >
          <header className="dsh-rk-agents-head">
            <div className="dsh-rk-agents-heading">
              <div className="dsh-rk-agents-kicker"><Icon name="file" size={13} />{scopeLabel}</div>
              <h2 id={titleId} tabIndex={-1} data-autofocus>{t('agents.title')}</h2>
              <code className="dsh-rk-agents-path" title={target.path}>{target.path}</code>
            </div>
            <div className="dsh-rk-agents-head-actions">
              {split === null && doc !== null && !loading && !loadError ? (
                <button
                  type="button"
                  className={cx('dsh-rk-btn is-small', editMode && 'is-primary')}
                  disabled={saving || parsing}
                  aria-pressed={editMode}
                  onClick={toggleEditing}
                >
                  <Icon name={editMode ? 'check' : 'edit'} size={12} />
                  {editMode ? t('agents.doneEditing') : t('agents.edit')}
                </button>
              ) : null}
              {split === null && doc !== null && !loadError ? (
                <button
                  type="button"
                  className="dsh-rk-btn is-small is-add"
                  disabled={parseDisabled}
                  title={parseDisabledReason}
                  onClick={requestParse}
                >
                  {parsing ? <span className="dsh-rk-spinner is-small" /> : <Icon name="arrow" size={12} />}
                  {parsing ? t('agents.parsing') : t('agents.parse')}
                </button>
              ) : null}
              <button
                type="button"
                className="dsh-rk-icon-btn"
                aria-label={t('app.close')}
                title={t('app.close')}
                disabled={busy}
                onClick={requestClose}
              >
                <Icon name="close" size={15} />
              </button>
            </div>
          </header>

          {globalTarget ? (
            <div className="dsh-rk-agents-global-banner" role="note">
              <Icon name="file" size={13} />
              <span>{t('agents.globalWarning')}</span>
            </div>
          ) : null}

          <div className={cx('dsh-rk-agents-body', split !== null && 'is-split')}>
            {notice ? (
              <div
                className={cx(
                  'dsh-rk-alert',
                  notice.tone === 'error' && 'is-error',
                  notice.tone === 'warn' && 'is-warn',
                  notice.tone === 'ok' && 'is-ok',
                  'dsh-rk-agents-notice',
                )}
                role={notice.tone === 'error' ? 'alert' : 'status'}
              >
                <span>{notice.text}</span>
                {errorCode === 'WRITE_CONFLICT' ? (
                  <button type="button" className="dsh-rk-btn is-small" disabled={busy} onClick={requestReload}>
                    {t('agents.reload')}
                  </button>
                ) : null}
              </div>
            ) : null}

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
                {doc.markerError ? (
                  <div className="dsh-rk-alert is-warn" role="status">{t('agents.markerWarning')}</div>
                ) : null}
                {!doc.exists && split === null ? (
                  <div className="dsh-rk-alert" role="status">{t('agents.missingNotice')}</div>
                ) : null}

                {split !== null ? (
                  <div className="dsh-rk-agents-split">
                    <section className="dsh-rk-agents-source" aria-label={t('agents.sourceTitle')}>
                      <header className="dsh-rk-agents-pane-head">
                        <div>
                          <h3>{t('agents.sourceTitle')}</h3>
                          <span className="dsh-rk-agents-frozen"><i />{t('agents.sourceFrozen')}</span>
                        </div>
                        <div className="dsh-rk-agents-view-tabs" role="tablist">
                          <button type="button" role="tab" aria-selected={viewMode === 'preview'} className={viewMode === 'preview' ? 'is-active' : ''} onClick={() => setViewMode('preview')}>
                            {t('agents.preview')}
                          </button>
                          <button type="button" role="tab" aria-selected={viewMode === 'raw'} className={viewMode === 'raw' ? 'is-active' : ''} onClick={() => setViewMode('raw')}>
                            {t('agents.raw')}
                          </button>
                        </div>
                      </header>
                      <div className="dsh-rk-agents-source-body">
                        {viewMode === 'preview'
                          ? (sourceText.trim() === ''
                            ? <p className="dsh-rk-md-empty">{t('agents.previewEmpty')}</p>
                            : <div aria-label={t('agents.sourcePreviewAria')}><MarkdownView source={sourceText} /></div>)
                          : <pre className="dsh-rk-agents-pre">{sourceText === '' ? t('agents.previewEmpty') : sourceText}</pre>}
                      </div>
                    </section>

                    <div className="dsh-rk-agents-arrow" aria-hidden="true">
                      <span><Icon name="arrow" size={18} /></span>
                    </div>

                    <section className="dsh-rk-agents-candidates" aria-label={t('agents.candidatesTitle')}>
                      <header className="dsh-rk-agents-pane-head">
                        <div>
                          <h3>{t('agents.candidatesTitle')}<span className="dsh-rk-count">{split.cards.length}</span></h3>
                          <span className="dsh-rk-muted">{t('agents.candidatesCount', { count: split.cards.length })}</span>
                        </div>
                      </header>
                      <div className="dsh-rk-agents-candidate-scroll">
                        {split.uncovered.length > 0 ? (
                          <div className="dsh-rk-agents-uncovered">
                            <strong>{t('agents.uncoveredTitle')}</strong>
                            <p>{t('agents.uncoveredHint')}</p>
                            <ul>
                              {split.uncovered.slice(0, 5).map((item, index) => (
                                <li key={`${item.sourceStart}-${index}`}>
                                  <div className="dsh-rk-agents-uncovered-meta">
                                    <span className="dsh-rk-badge">{t(`agents.uncoveredReason.${item.reason}` as TranslationKey)}</span>
                                    <span>{t('agents.uncoveredLine', { start: item.lineStart, end: item.lineEnd })}</span>
                                  </div>
                                  <div className="dsh-rk-agents-uncovered-text">{item.text}</div>
                                </li>
                              ))}
                            </ul>
                            {split.uncovered.length > 5 ? (
                              <span className="dsh-rk-muted">{t('agents.uncoveredMore', { count: split.uncovered.length - 5 })}</span>
                            ) : null}
                          </div>
                        ) : null}
                        {split.cards.length === 0 ? (
                          <EmptyState title={t('agents.noCandidates')} hint={t('agents.noCandidatesHint')} />
                        ) : split.cards.map((card, index) => (
                          <article
                            key={card.key}
                            className={cx(
                              'dsh-rk-agentcard',
                              !card.include && 'is-excluded',
                              card.expanded && 'is-expanded',
                            )}
                            style={{ animationDelay: `${Math.min(index, 10) * 38}ms` }}
                            aria-label={t('agents.cardAria', { index: index + 1 })}
                          >
                            <header className="dsh-rk-agentcard-head">
                              <div className="dsh-rk-agentcard-title-row">
                                <span className="dsh-rk-agentcard-index">{index + 1}</span>
                                <h3>{card.title.trim() === '' ? t('app.untitled') : card.title}</h3>
                              </div>
                              <div className="dsh-rk-agentcard-controls">
                                <span className={cx('dsh-rk-card-state', card.include && 'is-on')}>
                                  <i />{card.include ? t('agents.cardIncluded') : t('agents.cardExcluded')}
                                </span>
                                <Switch
                                  checked={card.include}
                                  disabled={copying || saving}
                                  label={`${t('agents.cardIncluded')} · ${card.title.trim() || t('app.untitled')}`}
                                  onChange={(next) => updateCard(card.key, { include: next, ...(next ? {} : { expanded: false }) })}
                                />
                              </div>
                            </header>
                            {!card.expanded ? (
                              <p className="dsh-rk-agentcard-summary">
                                {summaryOf(card.body) || t('rules.detail.noBody')}
                              </p>
                            ) : (
                              <div className="dsh-rk-agentcard-editor">
                                <label className="dsh-rk-field">
                                  <span>{t('agents.cardTitle')}</span>
                                  <input
                                    type="text"
                                    value={card.title}
                                    maxLength={RULE_TITLE_MAX}
                                    disabled={!card.include || copying}
                                    placeholder={t('agents.cardTitlePlaceholder')}
                                    onChange={(event) => updateCard(card.key, { title: event.target.value })}
                                  />
                                </label>
                                <div className="dsh-rk-field dsh-rk-agentcard-body">
                                  <span>{t('agents.cardBody')}</span>
                                  <MarkdownEditor
                                    value={card.body}
                                    onChange={(next) => updateCard(card.key, { body: next })}
                                    t={t}
                                    disabled={!card.include || copying}
                                  />
                                </div>
                              </div>
                            )}
                            <div className="dsh-rk-agentcard-meta">
                              <div className="dsh-rk-agentcard-select">
                                <span>{t('agents.cardCategory')}</span>
                                <SelectMenu
                                  className="is-small"
                                  ariaLabel={t('agents.cardCategory')}
                                  value={card.categoryId ?? ''}
                                  disabled={!card.include || copying}
                                  options={[
                                    { value: '', label: t('agents.cardUncategorized') },
                                    ...state.categories.map((category) => ({ value: category.id, label: category.name })),
                                  ]}
                                  onChange={(next) => updateCard(card.key, { categoryId: next === '' ? null : next })}
                                />
                              </div>
                              <div className="dsh-rk-agentcard-tags">
                                <span>{t('agents.cardTags')}</span>
                                <div className="dsh-rk-tag-editor">
                                  {state.tags.length === 0
                                    ? <small className="dsh-rk-muted">{t('agents.cardNoTags')}</small>
                                    : state.tags.map((tag) => (
                                      <button
                                        key={tag.id}
                                        type="button"
                                        className={cx('dsh-rk-tag-toggle', card.tagIds.includes(tag.id) && 'is-on')}
                                        disabled={!card.include || copying}
                                        aria-pressed={card.tagIds.includes(tag.id)}
                                        onClick={() => toggleTag(card, tag.id)}
                                      >
                                        <i />#{tag.name}
                                      </button>
                                    ))}
                                </div>
                              </div>
                            </div>
                            <footer className="dsh-rk-agentcard-foot">
                              <span className="dsh-rk-muted">{t('agents.cardMeta', { start: card.lineStart, end: card.lineEnd })}</span>
                              <button
                                type="button"
                                className="dsh-rk-btn is-ghost is-small"
                                disabled={!card.include || copying}
                                onClick={() => updateCard(card.key, { expanded: !card.expanded })}
                              >
                                <Icon name={card.expanded ? 'check' : 'edit'} size={12} />
                                {card.expanded ? t('agents.cardCollapse') : t('agents.cardEdit')}
                              </button>
                            </footer>
                          </article>
                        ))}
                      </div>
                    </section>
                  </div>
                ) : (
                  <div className="dsh-rk-agents-single">
                    <div className="dsh-rk-agents-view-bar">
                      <div className="dsh-rk-agents-view-tabs" role="tablist">
                        <button type="button" role="tab" aria-selected={viewMode === 'preview'} className={viewMode === 'preview' ? 'is-active' : ''} onClick={() => setViewMode('preview')}>
                          {t('agents.preview')}
                        </button>
                        <button type="button" role="tab" aria-selected={viewMode === 'raw'} className={viewMode === 'raw' ? 'is-active' : ''} onClick={() => setViewMode('raw')}>
                          {t('agents.raw')}
                        </button>
                      </div>
                      <span className={cx('dsh-rk-agents-mode', editMode && 'is-editing')}>
                        <i />{editMode ? t('agents.editing') : t('agents.readOnly')}
                      </span>
                    </div>
                    <div className={cx('dsh-rk-agents-editor-pane', editMode && 'is-editing')}>
                      {viewMode === 'preview' ? (
                        draft.trim() === ''
                          ? <p className="dsh-rk-md-empty">{t('agents.previewEmpty')}</p>
                          : <MarkdownView source={draft} />
                      ) : editMode ? (
                        <textarea
                          className="dsh-rk-agents-textarea"
                          value={draft}
                          disabled={saving}
                          spellCheck={false}
                          aria-label={t('agents.editorAria')}
                          placeholder={t('agents.editorPlaceholder')}
                          onChange={(event) => { setDraft(event.target.value); setNotice(null); setErrorCode(null) }}
                        />
                      ) : (
                        <pre className="dsh-rk-agents-pre">{draft === '' ? t('agents.previewEmpty') : draft}</pre>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {doc !== null && !loading && !loadError ? (
            <footer className={cx('dsh-rk-modal-foot dsh-rk-agents-foot', split !== null && 'is-split')}>
              {split !== null ? (
                <>
                  <div className="dsh-rk-agents-foot-note"><Icon name="eye" size={12} /><span>{t('agents.copyNoApply')}</span></div>
                  <div className="dsh-rk-agents-foot-row">
                    <button type="button" className="dsh-rk-btn is-ghost" disabled={busy} onClick={() => setPending('discard')}>
                      {t('agents.discardAll')}
                    </button>
                    <span className="dsh-rk-agents-foot-spacer" />
                    <span className="dsh-rk-muted dsh-rk-agents-included-count">{t('agents.candidatesCount', { count: includedCards.length })}</span>
                    <button
                      type="button"
                      className="dsh-rk-btn is-primary"
                      disabled={!canCopy}
                      title={copyDisabledReason}
                      onClick={() => { void doCopy() }}
                    >
                      {copying ? <span className="dsh-rk-spinner is-small" /> : null}
                      {copying ? t('agents.copying') : t('agents.copy')}
                    </button>
                  </div>
                </>
              ) : (
                <div className="dsh-rk-agents-foot-row">
                  <span className="dsh-rk-agents-save-state">
                    {editMode && dirty ? t('agents.unsaved') : editMode ? t('agents.clean') : t('agents.readOnly')}
                  </span>
                  <span className="dsh-rk-agents-foot-spacer" />
                  {editMode ? (
                    <button
                      type="button"
                      className="dsh-rk-btn is-primary"
                      disabled={!dirty || saving}
                      onClick={() => { void doSave(false) }}
                    >
                      {saving ? <span className="dsh-rk-spinner is-small" /> : null}
                      {saving ? t('agents.saving') : t('agents.save')}
                    </button>
                  ) : (
                    <button type="button" className="dsh-rk-btn" disabled={busy} onClick={requestClose}>
                      {t('app.close')}
                    </button>
                  )}
                </div>
              )}
            </footer>
          ) : null}
        </section>
      </div>

      {confirmProps && pending !== null ? (
        <ConfirmDialog
          t={t}
          title={confirmProps.title}
          body={confirmProps.body}
          confirmLabel={confirmProps.confirmLabel}
          cancelLabel={confirmProps.cancelLabel}
          danger={confirmProps.danger}
          busy={saving || parsing || copying || loading}
          onConfirm={confirmPending}
          onCancel={() => setPending(null)}
        />
      ) : null}
    </Portal>
  )
}
