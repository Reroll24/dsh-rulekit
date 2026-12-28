import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import type {
  ApiFailure,
  ApiSuccess,
  AppState,
  RuleDetail,
  RuleStatus,
  RuleVersion,
  RuleView,
  TagRecord,
  TargetView,
  VersionReason,
} from '../shared/types.ts'
import { api } from './api.ts'
import { apiErrorMessage, type TranslationKey, type Translator } from './i18n.ts'
import { SelectMenu } from './Select.tsx'
import { MarkdownEditor, MarkdownPane } from './markdown.tsx'
import {
  CategoryPill,
  EmptyState,
  Icon,
  Modal,
  Switch,
  TagList,
  categoryTone,
  cx,
  formatTime,
  statusText,
} from './ui.tsx'

type Translate = Translator
type Mutate = (method: string, path: string, body?: unknown) => Promise<ApiSuccess | ApiFailure>

interface Props {
  state: AppState
  t: Translate
  busy: boolean
  focusRule: { id: string; nonce: number } | null
  onMutation: Mutate
  onRefresh: () => Promise<void> | void
}

type StatusFilter = 'all' | RuleStatus
type PendingSwitch = { kind: 'select'; id: string; applyFocus?: boolean } | { kind: 'create' }
type PendingRestore = { kind: 'version'; versionId: string } | { kind: 'deleted' }

interface Draft {
  title: string
  body: string
  categoryId: string | null
  tagIds: string[]
}

const EMPTY_DRAFT: Draft = { title: '', body: '', categoryId: null, tagIds: [] }

function draftFrom(view: Pick<RuleView, 'title' | 'body' | 'categoryId' | 'tagIds'>): Draft {
  return { title: view.title, body: view.body, categoryId: view.categoryId, tagIds: [...view.tagIds] }
}

function draftKey(draft: Draft): string {
  return JSON.stringify([draft.title, draft.body, draft.categoryId, draft.tagIds])
}

function targetName(target: TargetView, t: Translate): string {
  if (target.kind === 'global') return t('rules.scopeGlobal')
  return `${target.workspaceLabel} / ${target.relativePath}`
}

function reasonLabel(t: Translate, reason: VersionReason): string {
  return t(`lib.versionReason.${reason}` as TranslationKey)
}

function sameVersionContent(version: RuleVersion, view: RuleView): boolean {
  return version.title === view.title
    && version.body === view.body
    && version.categoryId === view.categoryId
    && version.tagIds.length === view.tagIds.length
    && version.tagIds.every((id, index) => id === view.tagIds[index])
}

function ConfirmDialog({
  t,
  title,
  body,
  confirmLabel,
  cancelLabel,
  secondaryLabel,
  danger = false,
  secondaryDanger = false,
  busy,
  onConfirm,
  onSecondary,
  onCancel,
}: {
  t: Translate
  title: string
  body: string
  confirmLabel: string
  cancelLabel?: string
  secondaryLabel?: string
  danger?: boolean
  secondaryDanger?: boolean
  busy: boolean
  onConfirm: () => void
  onSecondary?: () => void
  onCancel: () => void
}): ReactNode {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      closeLabel={t('app.close')}
      width={440}
      footer={(
        <>
          <button type="button" className="dsh-rk-btn" disabled={busy} onClick={onCancel}>{cancelLabel ?? t('app.cancel')}</button>
          {secondaryLabel && onSecondary ? (
            <button type="button" className={cx('dsh-rk-btn', secondaryDanger ? 'is-danger-ghost' : '')} disabled={busy} onClick={onSecondary}>{secondaryLabel}</button>
          ) : null}
          <button type="button" className={cx('dsh-rk-btn', danger ? 'is-danger' : 'is-primary')} disabled={busy} onClick={onConfirm}>{confirmLabel}</button>
        </>
      )}
    >
      <p className="dsh-rk-dialog-text">{body}</p>
    </Modal>
  )
}

function TaxonomyManager({
  state,
  t,
  busy,
  onMutation,
  onClose,
}: {
  state: AppState
  t: Translate
  busy: boolean
  onMutation: Mutate
  onClose: () => void
}): ReactNode {
  const [kind, setKind] = useState<'categories' | 'tags'>('categories')
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const items = kind === 'categories' ? state.categories : state.tags
  const singular = kind === 'categories' ? 'categories' : 'tags'

  const switchKind = (next: 'categories' | 'tags') => {
    setKind(next)
    setEditingId(null)
    setDeletingId(null)
    setNewName('')
    setError('')
  }

  const add = async () => {
    const name = newName.trim()
    if (name === '') {
      setError(t('taxonomy.nameRequired'))
      return
    }
    setError('')
    const response = await onMutation('POST', `/${singular}`, { name })
    if (response.ok) setNewName('')
    else setError(apiErrorMessage(t, response.error))
  }

  const rename = async () => {
    if (!editingId) return
    if (editingName.trim() === '') {
      setError(t('taxonomy.nameRequired'))
      return
    }
    // Two-segment path is understood by both the current Host and the first
    // 0.1.0-dev.0 build, so renaming also works before the Host is reloaded.
    const response = await onMutation('POST', `/${singular}/${encodeURIComponent(editingId)}`, { name: editingName })
    if (response.ok) {
      setEditingId(null)
      setError('')
    } else setError(apiErrorMessage(t, response.error))
  }

  const remove = async (id: string) => {
    const response = await onMutation('POST', `/${singular}/${encodeURIComponent(id)}/delete`, {})
    if (response.ok) {
      setDeletingId(null)
      setError('')
    } else setError(apiErrorMessage(t, response.error))
  }

  const deleting = items.find((item) => item.id === deletingId)
  return (
    <Modal title={t('taxonomy.title')} onClose={onClose} closeLabel={t('app.close')} width={500} footer={<button type="button" className="dsh-rk-btn" onClick={onClose}>{t('app.close')}</button>}>
      <div className="dsh-rk-taxonomy-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={kind === 'categories'} className={kind === 'categories' ? 'is-active' : ''} onClick={() => switchKind('categories')}>{t('taxonomy.categories')}<span>{state.categories.length}</span></button>
        <button type="button" role="tab" aria-selected={kind === 'tags'} className={kind === 'tags' ? 'is-active' : ''} onClick={() => switchKind('tags')}>{t('taxonomy.tags')}<span>{state.tags.length}</span></button>
      </div>
      <div className="dsh-rk-taxonomy-add">
        <input
          type="text"
          value={newName}
          maxLength={40}
          placeholder={t('taxonomy.placeholder')}
          aria-label={t('taxonomy.placeholder')}
          disabled={busy}
          onChange={(event) => { setNewName(event.target.value); setError('') }}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void add() } }}
        />
        <button type="button" className="dsh-rk-btn is-primary" disabled={busy} onClick={() => { void add() }}><Icon name="plus" size={13} />{t('app.add')}</button>
      </div>
      {error ? <div className="dsh-rk-alert is-error">{error}</div> : null}
      <div className="dsh-rk-taxonomy-list">
        {items.length === 0 ? <div className="dsh-rk-taxonomy-empty">{t('taxonomy.empty')}</div> : items.map((item) => (
          <div className="dsh-rk-taxonomy-row" key={item.id}>
            {editingId === item.id ? (
              <>
                <input type="text" value={editingName} maxLength={40} autoFocus disabled={busy} onChange={(event) => setEditingName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void rename() } if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setEditingId(null) } }} />
                <button type="button" className="dsh-rk-btn is-primary is-small" disabled={busy} onClick={() => { void rename() }}>{t('app.save')}</button>
                <button type="button" className="dsh-rk-btn is-small" disabled={busy} onClick={() => setEditingId(null)}>{t('app.cancel')}</button>
              </>
            ) : (
              <>
                <span className="dsh-rk-taxonomy-name">{item.name}</span>
                <button type="button" className="dsh-rk-icon-btn" title={t('app.rename')} aria-label={`${t('app.rename')} ${item.name}`} disabled={busy} onClick={() => { setEditingId(item.id); setEditingName(item.name); setDeletingId(null); setError('') }}><Icon name="edit" /></button>
                <button type="button" className="dsh-rk-icon-btn is-danger" title={t('app.delete')} aria-label={`${t('app.delete')} ${item.name}`} disabled={busy} onClick={() => { setDeletingId(item.id); setEditingId(null); setError('') }}><Icon name="trash" /></button>
              </>
            )}
          </div>
        ))}
      </div>
      {deleting ? (
        <div className="dsh-rk-taxonomy-confirm">
          <span>{kind === 'categories' ? t('taxonomy.deleteCategoryConfirm', { name: deleting.name }) : t('taxonomy.deleteTagConfirm', { name: deleting.name })}</span>
          <div>
            <button type="button" className="dsh-rk-btn is-small" disabled={busy} onClick={() => setDeletingId(null)}>{t('app.cancel')}</button>
            <button type="button" className="dsh-rk-btn is-danger is-small" disabled={busy} onClick={() => { void remove(deleting.id) }}>{t('app.delete')}</button>
          </div>
        </div>
      ) : null}
    </Modal>
  )
}

function HistoryDialog({
  t,
  view,
  detail,
  detailError,
  retention,
  busy,
  onRestore,
  onClose,
}: {
  t: Translate
  view: RuleView
  detail: RuleDetail | null
  detailError: string
  retention: AppState['retention']
  busy: boolean
  onRestore: (versionId: string) => void
  onClose: () => void
}): ReactNode {
  const [openId, setOpenId] = useState<string | null>(null)
  const versions = detail ? [...detail.rule.versions].sort((a, b) => b.seq - a.seq) : []
  return (
    <Modal title={t('lib.historyTitle')} onClose={onClose} closeLabel={t('app.close')} width={600} footer={<button type="button" className="dsh-rk-btn" onClick={onClose}>{t('app.close')}</button>}>
      <div className="dsh-rk-history-head">
        <strong>{view.title}</strong>
        <span>{t('lib.historyCount', { count: versions.length || view.versionCount })}</span>
      </div>
      <p className="dsh-rk-history-note">{t('lib.historyNote', { keep: retention.keep, hotHours: retention.hotHours, minKeep: retention.minKeep })}</p>
      {detailError ? <div className="dsh-rk-alert is-error">{detailError}</div> : detail === null ? <div className="dsh-rk-preview-loading"><span className="dsh-rk-spinner" />{t('rules.preview.loading')}</div> : versions.length === 0 ? <div className="dsh-rk-taxonomy-empty">{t('lib.historyEmpty')}</div> : (
        <div className="dsh-rk-history-list">
          {versions.map((version) => {
            const current = sameVersionContent(version, view)
            const source = version.restoredFromVersionId ? versions.find((item) => item.id === version.restoredFromVersionId) : undefined
            return (
              <article className="dsh-rk-history-item" key={version.id}>
                <div className="dsh-rk-history-line">
                  <span className="dsh-rk-history-seq">{t('lib.version', { seq: version.seq })}</span>
                  <span className={`dsh-rk-reason is-${version.reason}`}>{reasonLabel(t, version.reason)}</span>
                  {current ? <span className="dsh-rk-badge is-success">{t('lib.currentVersion')}</span> : null}
                  <time>{formatTime(version.createdAt, true)}</time>
                </div>
                <div className="dsh-rk-history-title">{version.title}</div>
                <div className="dsh-rk-history-sub">
                  {source ? t('lib.versionFrom', { seq: source.seq }) : version.reason === 'restore' && version.restoredFromVersionId ? t('lib.versionReason.restore') : null}
                </div>
                {openId === version.id ? <MarkdownPane source={version.body} t={t} className="is-history" /> : null}
                <div className="dsh-rk-history-actions">
                  <button type="button" className="dsh-rk-btn is-ghost is-small" onClick={() => setOpenId(openId === version.id ? null : version.id)}>
                    <Icon name="eye" size={13} />{openId === version.id ? t('lib.hideVersion') : t('lib.viewVersion')}
                  </button>
                  {view.status !== 'deleted' ? (
                    <button type="button" className="dsh-rk-btn is-small" disabled={busy} onClick={() => onRestore(version.id)}>
                      <Icon name="restore" size={13} />{t('lib.restoreVersion')}
                    </button>
                  ) : null}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </Modal>
  )
}

export function LibraryPage({ state, t, busy, focusRule, onMutation, onRefresh }: Props): ReactNode {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'updated' | 'title'>('updated')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT)
  const [pendingSwitch, setPendingSwitch] = useState<PendingSwitch | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [taxonomyOpen, setTaxonomyOpen] = useState(false)
  const [detail, setDetail] = useState<RuleDetail | null>(null)
  const [detailError, setDetailError] = useState<{ id: string; message: string } | null>(null)
  const [detailNonce, setDetailNonce] = useState(0)
  const [pendingRestore, setPendingRestore] = useState<PendingRestore | null>(null)

  const rulesById = useMemo(() => new Map(state.rules.map((rule) => [rule.id, rule])), [state.rules])
  const categories = useMemo(() => new Map(state.categories.map((item) => [item.id, item])), [state.categories])
  const tags = useMemo(() => new Map(state.tags.map((item) => [item.id, item])), [state.tags])
  const selectedView = selectedId ? rulesById.get(selectedId) : undefined

  const baseRules = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return state.rules
      .filter((rule) => categoryFilter === 'all' || (categoryFilter === 'none' ? rule.categoryId === null : rule.categoryId === categoryFilter))
      .filter((rule) => tagFilter === 'all' || rule.tagIds.includes(tagFilter))
      .filter((rule) => needle === '' || `${rule.title}\n${rule.summary}\n${rule.body}`.toLowerCase().includes(needle))
  }, [categoryFilter, search, state.rules, tagFilter])

  const counts = useMemo(() => ({
    all: baseRules.filter((rule) => rule.status === 'active' || rule.status === 'disabled').length,
    active: baseRules.filter((rule) => rule.status === 'active').length,
    disabled: baseRules.filter((rule) => rule.status === 'disabled').length,
    archived: baseRules.filter((rule) => rule.status === 'archived').length,
    deleted: baseRules.filter((rule) => rule.status === 'deleted').length,
  }), [baseRules])

  const visibleRules = useMemo(() => {
    const filtered = baseRules.filter((rule) => statusFilter === 'all' ? rule.status === 'active' || rule.status === 'disabled' : rule.status === statusFilter)
    return [...filtered].sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title, t.language === 'en' ? 'en' : 'zh-CN') : b.updatedAt.localeCompare(a.updatedAt))
  }, [baseRules, sort, statusFilter, t.language])

  const dirty = creating
    ? draft.title.trim() !== '' || draft.body.trim() !== '' || draft.categoryId !== null || draft.tagIds.length > 0
    : selectedView === undefined ? false : draftKey(draft) !== draftKey(draftFrom(selectedView))

  const doSelect = (id: string) => {
    setCreating(false)
    setSelectedId(id)
    setPendingSwitch(null)
    setConfirmDelete(false)
    const view = rulesById.get(id)
    if (view) setDraft(draftFrom(view))
  }

  const doCreate = () => {
    setCreating(true)
    setSelectedId(null)
    setPendingSwitch(null)
    setConfirmDelete(false)
    setHistoryOpen(false)
    setDraft({ ...EMPTY_DRAFT, tagIds: [] })
  }

  const requestSelect = (id: string) => {
    if (!creating && selectedId === id) return
    if (dirty) {
      setPendingSwitch({ kind: 'select', id })
      return
    }
    doSelect(id)
  }

  const requestCreate = () => {
    if (creating) return
    if (dirty) {
      setPendingSwitch({ kind: 'create' })
      return
    }
    doCreate()
  }

  useEffect(() => {
    if (creating) return
    if (selectedId === null) return
    const view = rulesById.get(selectedId)
    if (view) setDraft(draftFrom(view))
  }, [creating, selectedId])

  // Taxonomy edits mutate current rules server-side; drop references to items
  // that no longer exist from the draft so it neither looks dirty nor fails to save.
  useEffect(() => {
    setDraft((current) => {
      const categoryId = current.categoryId !== null && state.categories.some((item) => item.id === current.categoryId)
        ? current.categoryId
        : null
      const tagIds = current.tagIds.filter((id) => state.tags.some((item) => item.id === id))
      if (categoryId === current.categoryId && tagIds.length === current.tagIds.length) return current
      return { ...current, categoryId, tagIds }
    })
  }, [state.categories, state.tags])

  useEffect(() => {
    if (categoryFilter !== 'all' && categoryFilter !== 'none' && !state.categories.some((item) => item.id === categoryFilter)) {
      setCategoryFilter('all')
    }
  }, [categoryFilter, state.categories])

  useEffect(() => {
    if (tagFilter !== 'all' && !state.tags.some((item) => item.id === tagFilter)) setTagFilter('all')
  }, [state.tags, tagFilter])

  useEffect(() => {
    if (!selectedId || creating) {
      setDetail(null)
      setDetailError(null)
      return
    }
    let alive = true
    setDetail(null)
    setDetailError(null)
    void api.getRule(selectedId).then((response) => {
      if (!alive) return
      if (response.ok) {
        setDetail(response.detail)
      } else {
        setDetail(null)
        setDetailError({ id: selectedId, message: apiErrorMessage(t, response.error) })
      }
    })
    return () => { alive = false }
  }, [creating, detailNonce, selectedId, selectedView?.revision])

  useEffect(() => {
    if (!focusRule) return
    const view = rulesById.get(focusRule.id)
    if (!view) return
    const apply = () => {
      setSearch('')
      setCategoryFilter('all')
      setTagFilter('all')
      setStatusFilter(view.status === 'archived' ? 'archived' : view.status === 'deleted' ? 'deleted' : 'all')
      doSelect(view.id)
    }
    if (dirty) setPendingSwitch({ kind: 'select', id: view.id, applyFocus: true })
    else apply()
  }, [focusRule?.nonce])

  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  useEffect(() => {
    if (selectedId !== null || creating) return
    if (visibleRules.length > 0 && visibleRules[0]) {
      setSelectedId(visibleRules[0].id)
    }
  }, [creating, selectedId, visibleRules])

  const newRule = (body: Draft, tagIds = body.tagIds): Draft => ({ ...body, tagIds: [...tagIds] })

  const handleSave = async (): Promise<void> => {
    if (busy || !dirty) return
    if (draft.title.trim() === '') return
    if (creating) {
      const oldIds = new Set(state.rules.map((rule) => rule.id))
      const response = await onMutation('POST', '/rules', { ...draft, tagIds: [...draft.tagIds] })
      if (response.ok && response.state) {
        const created = response.state.rules.find((rule) => !oldIds.has(rule.id))
        setCreating(false)
        if (created) {
          setSelectedId(created.id)
          setDraft(draftFrom(created))
        }
      }
      return
    }
    if (!selectedView) return
    const response = await onMutation('PUT', `/rules/${encodeURIComponent(selectedView.id)}`, {
      ...draft,
      tagIds: [...draft.tagIds],
      expectedRevision: selectedView.revision,
    })
    if (response.ok && response.state) {
      const updated = response.state.rules.find((rule) => rule.id === selectedView.id)
      if (updated) setDraft(draftFrom(updated))
    }
  }

  const handleStatus = async (next: RuleStatus): Promise<void> => {
    if (!selectedView || busy || next === selectedView.status) return
    await onMutation('POST', `/rules/${encodeURIComponent(selectedView.id)}/status`, {
      status: next,
      expectedRevision: selectedView.revision,
    })
  }

  const handleDelete = async (): Promise<void> => {
    if (!selectedView || busy) return
    const response = await onMutation('POST', `/rules/${encodeURIComponent(selectedView.id)}/delete`, { expectedRevision: selectedView.revision })
    if (response.ok) setConfirmDelete(false)
  }

  const handleRestoreDeleted = async (keepDraft: boolean): Promise<void> => {
    if (!selectedView || busy) return
    const response = await onMutation('POST', `/rules/${encodeURIComponent(selectedView.id)}/restore`, {})
    if (response.ok && response.state && !keepDraft) {
      const updated = response.state.rules.find((rule) => rule.id === selectedView.id)
      if (updated) setDraft(draftFrom(updated))
    }
  }

  const requestRestoreDeleted = (): void => {
    if (busy) return
    if (dirty) {
      setPendingRestore({ kind: 'deleted' })
      return
    }
    void handleRestoreDeleted(false)
  }

  const handleRestoreVersion = async (versionId: string): Promise<void> => {
    if (!selectedView || busy) return
    const response = await onMutation('POST', `/rules/${encodeURIComponent(selectedView.id)}/versions/${encodeURIComponent(versionId)}/restore`, {})
    if (response.ok && response.state) {
      const updated = response.state.rules.find((rule) => rule.id === selectedView.id)
      if (updated) setDraft(draftFrom(updated))
    }
  }

  const requestRestoreVersion = (versionId: string): void => {
    if (busy) return
    if (dirty) {
      setHistoryOpen(false)
      setPendingRestore({ kind: 'version', versionId })
      return
    }
    void handleRestoreVersion(versionId)
  }

  const toggleDraftTag = (id: string) => {
    setDraft((current) => ({ ...current, tagIds: current.tagIds.includes(id) ? current.tagIds.filter((item) => item !== id) : [...current.tagIds, id] }))
  }

  const usedTargets = selectedView ? state.targets.filter((target) => target.members.some((member) => member.ruleId === selectedView.id)) : []
  const globalTarget = state.targets.find((target) => target.kind === 'global')
  const inheritedBy = selectedView && selectedView.status === 'active' && globalTarget?.members.some((member) => member.ruleId === selectedView.id && member.writeEnabled)
    ? state.targets.filter((target) => target.kind === 'workspace_file')
    : []
  const editorDisabled = busy || selectedView?.status === 'deleted'
  const editorOpen = creating || selectedView !== undefined
  const activeDetail = selectedView && detail?.rule.id === selectedView.id ? detail : null
  const activeDetailError = selectedView && detailError?.id === selectedView.id ? detailError.message : ''
  const draftCategory = draft.categoryId ? categories.get(draft.categoryId) : undefined
  const draftTone = draftCategory ? categoryTone(draftCategory) : undefined
  const onEditorKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      if (dirty && !editorDisabled) void handleSave()
    }
  }

  const statusRows: Array<{ key: StatusFilter; label: string }> = [
    { key: 'all', label: t('status.allFilter') },
    { key: 'active', label: t('status.activeFilter') },
    { key: 'disabled', label: t('status.disabledFilter') },
    { key: 'archived', label: t('status.archivedFilter') },
    { key: 'deleted', label: t('status.deletedFilter') },
  ]

  return (
    <div className="dsh-rk-workarea dsh-rk-library">
      <section className="dsh-rk-card dsh-rk-lib-filters" aria-label={t('lib.categories')}>
        <div className="dsh-rk-filter-block">
          {statusRows.map((row) => (
            <button key={row.key} type="button" className={cx('dsh-rk-status-filter', statusFilter === row.key && 'is-active')} onClick={() => setStatusFilter(row.key)}>
              {row.key !== 'all' ? <i className={`dsh-rk-status-dot is-${row.key}`} /> : <i className="dsh-rk-status-dot is-all" />}
              <span>{row.label}</span><b>{counts[row.key]}</b>
            </button>
          ))}
        </div>
        <div className="dsh-rk-filter-block">
          <h3>{t('lib.categories')}</h3>
          <button type="button" className={cx('dsh-rk-tax-filter', categoryFilter === 'all' && 'is-active')} onClick={() => setCategoryFilter('all')}>{t('app.all')}</button>
          <button type="button" className={cx('dsh-rk-tax-filter', categoryFilter === 'none' && 'is-active')} onClick={() => setCategoryFilter('none')}>{t('lib.uncategorized')}</button>
          {state.categories.map((category) => (
            <button key={category.id} type="button" className={cx('dsh-rk-tax-filter', categoryFilter === category.id && 'is-active')} data-tone={categoryTone(category)} onClick={() => setCategoryFilter(category.id)}><i className="dsh-rk-tax-dot" aria-hidden="true" />{category.name}</button>
          ))}
        </div>
        <div className="dsh-rk-filter-block">
          <h3>{t('lib.tags')}</h3>
          <div className="dsh-rk-taxonomy-filter-tags">
            <button type="button" className={cx('dsh-rk-filter-chip', tagFilter === 'all' && 'is-active')} onClick={() => setTagFilter('all')}>{t('app.all')}</button>
            {state.tags.map((tag) => (
              <button key={tag.id} type="button" className={cx('dsh-rk-filter-chip', tagFilter === tag.id && 'is-active')} onClick={() => setTagFilter(tag.id)}>#{tag.name}</button>
            ))}
          </div>
        </div>
        <button type="button" className="dsh-rk-btn is-ghost dsh-rk-manage-tax" disabled={busy} onClick={() => setTaxonomyOpen(true)}>
          <Icon name="edit" size={13} />{t('lib.manageTaxonomy')}
        </button>
      </section>

      <section className="dsh-rk-card dsh-rk-lib-list" aria-label={t('lib.newRule')}>
        <header className="dsh-rk-lib-list-head">
          <div><h2>{t('app.libraryTab')}<span className="dsh-rk-count">{visibleRules.length}</span></h2><p>{t('lib.rulesCount', { count: visibleRules.length })}</p></div>
          <button type="button" className="dsh-rk-btn is-primary" disabled={busy} onClick={requestCreate}><Icon name="plus" size={13} />{t('lib.newRule')}</button>
        </header>
        <div className="dsh-rk-lib-tools">
          <label className="dsh-rk-search">
            <Icon name="search" size={14} />
            <input type="search" value={search} placeholder={t('lib.searchPlaceholder')} aria-label={t('lib.searchPlaceholder')} onChange={(event) => setSearch(event.target.value)} />
            {search ? <button type="button" className="dsh-rk-search-clear" aria-label={t('app.close')} onClick={() => setSearch('')}><Icon name="close" size={11} /></button> : null}
          </label>
          <SelectMenu
            className="is-sort"
            ariaLabel={t('lib.sort.updated')}
            value={sort}
            options={[
              { value: 'updated', label: t('lib.sort.updated') },
              { value: 'title', label: t('lib.sort.title') },
            ]}
            onChange={(next) => setSort(next as 'updated' | 'title')}
          />
        </div>
        <div className="dsh-rk-lib-list-scroll">
          {visibleRules.length === 0 ? <EmptyState title={t('lib.emptyList')} /> : visibleRules.map((rule) => {
            const category = rule.categoryId ? categories.get(rule.categoryId) : undefined
            const ruleTags = rule.tagIds.map((id) => tags.get(id)).filter((tag): tag is TagRecord => tag !== undefined)
            const selected = !creating && selectedId === rule.id
            return (
              <article
                key={rule.id}
                className={cx('dsh-rk-lib-item', selected && 'is-selected', rule.status !== 'active' && 'is-muted')}
                tabIndex={0}
                role="button"
                aria-pressed={selected}
                onClick={() => requestSelect(rule.id)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); requestSelect(rule.id) } }}
              >
                <div className="dsh-rk-lib-item-top">
                  <h3>{rule.title}</h3>
                  {rule.status !== 'active' ? <span className={`dsh-rk-status-inline is-${rule.status}`}><i />{statusText(t, rule.status)}</span> : null}
                </div>
                <p>{rule.summary || t('rules.detail.noBody')}</p>
                <div className="dsh-rk-card-meta">
                  <CategoryPill category={category} />
                  <TagList tags={ruleTags} max={3} />
                </div>
              </article>
            )
          })}
        </div>
      </section>

      <section className="dsh-rk-card dsh-rk-lib-editor" data-cat-tone={draftTone} aria-label={creating ? t('lib.editor.createTitle') : t('lib.editor.editTitle')} onKeyDown={onEditorKeyDown}>
        {!editorOpen ? (
          <EmptyState title={t('lib.editor.selectHint')} />
        ) : (
          <>
            <header className="dsh-rk-card-head dsh-rk-editor-head">
              <div>
                <h2>{creating ? t('lib.editor.createTitle') : t('lib.editor.editTitle')}</h2>
                <p>{creating ? t('lib.editor.untitledHint') : selectedView?.status === 'deleted' ? t('lib.editor.ruleDeletedReadonly') : t('lib.editor.statusNote')}</p>
              </div>
              <div className="dsh-rk-editor-head-right">
                {creating || dirty ? <span className="dsh-rk-save-state is-dirty"><i />{t('lib.editor.unsaved')}</span> : selectedView ? <span className="dsh-rk-save-state"><i /><Icon name="check" size={12} />{t('lib.editor.savedAt', { time: formatTime(selectedView.updatedAt) })}</span> : null}
                {!creating && selectedView ? (
                  <button type="button" className="dsh-rk-btn is-ghost is-small" disabled={busy} onClick={() => { setDetailNonce((value) => value + 1); setHistoryOpen(true) }}>
                    <Icon name="history" size={14} />{t('lib.history')}<span className="dsh-rk-count is-mini">{detail?.rule.versions.length ?? selectedView.versionCount}</span>
                  </button>
                ) : null}
              </div>
            </header>
            <div className="dsh-rk-editor-scroll">
              {selectedView?.status === 'deleted' ? <div className="dsh-rk-alert is-warn">{t('lib.deletedNotice')}</div> : null}
              <label className="dsh-rk-field">
                <span>{t('lib.editor.titleLabel')}</span>
                <input
                  type="text"
                  value={draft.title}
                  maxLength={120}
                  disabled={editorDisabled}
                  placeholder={t('lib.editor.titlePlaceholder')}
                  onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                />
              </label>
              <div className="dsh-rk-field-row">
                <div className="dsh-rk-field">
                  <span>{t('lib.editor.categoryLabel')}</span>
                  <SelectMenu
                    className="is-field"
                    ariaLabel={t('lib.editor.categoryLabel')}
                    value={draft.categoryId ?? ''}
                    disabled={editorDisabled}
                    options={[
                      { value: '', label: t('lib.editor.categoryNone') },
                      ...state.categories.map((category) => ({ value: category.id, label: category.name })),
                    ]}
                    onChange={(next) => setDraft((current) => ({ ...current, categoryId: next === '' ? null : next }))}
                  />
                </div>
                {!creating && selectedView ? (
                  <div className="dsh-rk-field">
                    <span>{t('lib.editor.statusLabel')}</span>
                    <SelectMenu
                      className="is-field"
                      ariaLabel={t('lib.editor.statusLabel')}
                      value={selectedView.status}
                      disabled={busy || selectedView.status === 'deleted'}
                      options={[
                        ...(selectedView.status === 'deleted' ? [{ value: 'deleted', label: t('status.deleted'), leading: <i className="dsh-rk-status-dot is-deleted" aria-hidden="true" /> }] : []),
                        { value: 'active', label: t('status.active'), leading: <i className="dsh-rk-status-dot is-active" aria-hidden="true" /> },
                        { value: 'disabled', label: t('status.disabled'), leading: <i className="dsh-rk-status-dot is-disabled" aria-hidden="true" /> },
                        { value: 'archived', label: t('status.archived'), leading: <i className="dsh-rk-status-dot is-archived" aria-hidden="true" /> },
                      ]}
                      onChange={(next) => { void handleStatus(next as RuleStatus) }}
                    />
                  </div>
                ) : null}
              </div>
              <div className="dsh-rk-field">
                <span>{t('lib.editor.tagsLabel')}</span>
                {state.tags.length === 0 ? <span className="dsh-rk-muted">{t('lib.editor.noTags')}</span> : (
                  <div className="dsh-rk-tag-editor">
                    {state.tags.map((tag) => (
                      <button
                        key={tag.id}
                        type="button"
                        className={cx('dsh-rk-tag-toggle', draft.tagIds.includes(tag.id) && 'is-on')}
                        disabled={editorDisabled}
                        aria-pressed={draft.tagIds.includes(tag.id)}
                        onClick={() => toggleDraftTag(tag.id)}
                      >
                        <i />#{tag.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="dsh-rk-field dsh-rk-body-field">
                <span className="dsh-rk-field-between"><span>{t('lib.editor.bodyLabel')}</span><small>{t('lib.editor.charCount', { count: draft.body.length })}</small></span>
                <MarkdownEditor
                  value={draft.body}
                  t={t}
                  disabled={editorDisabled}
                  placeholder={t('lib.editor.bodyPlaceholder')}
                  onChange={(next) => setDraft((current) => ({ ...current, body: next }))}
                />
              </div>
              {selectedView && selectedView.status !== 'deleted' ? (
                <div className="dsh-rk-editor-usage">
                  <h3>{t('lib.usageTitle')}</h3>
                  {usedTargets.length === 0 && inheritedBy.length === 0 ? <p className="dsh-rk-muted">{t('lib.usageNone')}</p> : (
                    <>
                      {usedTargets.length > 0 ? <p>{t('lib.usageDirect', { targets: usedTargets.map((target) => targetName(target, t)).join(t('common.listSeparator')) })}</p> : null}
                      {inheritedBy.length > 0 ? <p>{t('lib.usageInherited', { count: inheritedBy.length })}</p> : null}
                    </>
                  )}
                </div>
              ) : null}
            </div>
            <footer className="dsh-rk-editor-foot">
              {selectedView?.status === 'deleted' ? (
                <button type="button" className="dsh-rk-btn is-primary" disabled={busy} onClick={requestRestoreDeleted}>
                  <Icon name="restore" size={14} />{t('lib.restoreRule')}
                </button>
              ) : (
                <>
                  {!creating && selectedView ? (
                    <button type="button" className="dsh-rk-btn is-danger-ghost" disabled={busy} onClick={() => setConfirmDelete(true)}>
                      <Icon name="trash" size={14} />{t('lib.delete')}
                    </button>
                  ) : <span />}
                  <div className="dsh-rk-editor-save">
                    <span className="dsh-rk-muted">{dirty ? t('lib.editor.unsaved') : creating ? '' : t('lib.editor.clean')}</span>
                    <button type="button" className="dsh-rk-btn is-primary" disabled={busy || !dirty || draft.title.trim() === ''} onClick={() => { void handleSave() }}>
                      {busy ? t('lib.editor.saving') : creating ? t('lib.editor.createRule') : t('lib.editor.saveRule')}
                    </button>
                  </div>
                </>
              )}
            </footer>
          </>
        )}
      </section>

      {pendingSwitch ? (
        <ConfirmDialog
          t={t}
          title={t('lib.leaveTitle')}
          body={t('lib.leaveBody')}
          confirmLabel={t('lib.leaveConfirm')}
          cancelLabel={t('lib.leaveCancel')}
          busy={false}
          onCancel={() => setPendingSwitch(null)}
          onConfirm={() => {
            const action = pendingSwitch
            setPendingSwitch(null)
            if (action.kind === 'select') {
              if (action.applyFocus) {
                const view = rulesById.get(action.id)
                if (view) {
                  setSearch('')
                  setCategoryFilter('all')
                  setTagFilter('all')
                  setStatusFilter(view.status === 'archived' ? 'archived' : view.status === 'deleted' ? 'deleted' : 'all')
                }
              }
              doSelect(action.id)
            } else doCreate()
          }}
        />
      ) : null}
      {pendingRestore && pendingRestore.kind === 'version' ? (
        <ConfirmDialog
          t={t}
          title={t('lib.restoreUnsavedTitle')}
          body={t('lib.restoreUnsavedBody')}
          confirmLabel={t('lib.restoreUnsavedConfirm')}
          cancelLabel={t('lib.leaveCancel')}
          danger
          busy={busy}
          onCancel={() => setPendingRestore(null)}
          onConfirm={() => {
            const action = pendingRestore
            setPendingRestore(null)
            void handleRestoreVersion(action.versionId)
          }}
        />
      ) : null}
      {pendingRestore && pendingRestore.kind === 'deleted' ? (
        <ConfirmDialog
          t={t}
          title={t('lib.restoreDeletedUnsavedTitle')}
          body={t('lib.restoreDeletedUnsavedBody')}
          confirmLabel={t('lib.restoreKeepDraft')}
          secondaryLabel={t('lib.restoreUnsavedConfirm')}
          secondaryDanger
          cancelLabel={t('app.cancel')}
          busy={busy}
          onCancel={() => setPendingRestore(null)}
          onConfirm={() => { setPendingRestore(null); void handleRestoreDeleted(true) }}
          onSecondary={() => { setPendingRestore(null); void handleRestoreDeleted(false) }}
        />
      ) : null}
      {confirmDelete && selectedView ? (
        <ConfirmDialog
          t={t}
          title={t('lib.deleteConfirmTitle', { title: selectedView.title })}
          body={dirty ? t('lib.deleteConfirmDirtyBody') : t('lib.deleteConfirmBody')}
          confirmLabel={t('lib.deleteConfirmButton')}
          danger
          busy={busy}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => { void handleDelete() }}
        />
      ) : null}
      {historyOpen && selectedView ? (
        <HistoryDialog
          t={t}
          view={selectedView}
          detail={activeDetail}
          detailError={activeDetailError}
          retention={state.retention}
          busy={busy}
          onRestore={requestRestoreVersion}
          onClose={() => setHistoryOpen(false)}
        />
      ) : null}
      {taxonomyOpen ? (
        <TaxonomyManager
          state={state}
          t={t}
          busy={busy}
          onMutation={onMutation}
          onClose={() => {
            setTaxonomyOpen(false)
            const latest = selectedId ? rulesById.get(selectedId) : undefined
            if (latest && !dirty) setDraft(draftFrom(latest))
            void onRefresh()
          }}
        />
      ) : null}
    </div>
  )
}
