import { useEffect, useMemo, useRef, useState, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import type { AppState, RuleView, TagRecord, TargetView } from '../shared/types.ts'
import { api } from './api.ts'
import { apiErrorMessage, type TranslationKey, type Translator } from './i18n.ts'
import { SelectMenu } from './Select.tsx'
import { MarkdownPane, MarkdownView } from './markdown.tsx'
import {
  CategoryPill,
  EmptyState,
  Icon,
  Modal,
  Portal,
  Switch,
  TagList,
  categoryTone,
  useDialogFocus,
  cx,
  formatTime,
  statusText,
} from './ui.tsx'

type Translate = Translator
type WriteStatus = 'idle' | 'writing' | 'written' | 'unchanged' | 'failed'

export interface RulesActions {
  add(target: TargetView, rule: RuleView): void
  toggle(target: TargetView, rule: RuleView, next: boolean): void
  remove(target: TargetView, rule: RuleView, previousWriteEnabled: boolean): void
  reorder(target: TargetView, ruleIds: string[]): void
}

interface Props {
  state: AppState
  t: Translate
  busy: boolean
  writeStatus: WriteStatus
  writeMessage: string
  writeTargetId: string | null
  statusLabel: string
  onRetry: () => void
  actions: RulesActions
  onOpenRule: (ruleId: string) => void
}

interface WorkspaceGroup {
  key: string
  id: string
  label: string
  path: string
  targets: TargetView[]
}

interface PopoverState {
  ruleId: string
  x: number
  y: number
}

function targetName(target: TargetView, t: Translate): string {
  if (target.kind === 'global') return t('rules.scopeGlobal')
  return `${target.workspaceLabel} / ${target.relativePath}`
}

function RuleMeta({ rule, categories, tags }: {
  rule: RuleView
  categories: Map<string, { id: string; name: string; order: number }>
  tags: Map<string, TagRecord>
}): ReactNode {
  const category = rule.categoryId ? categories.get(rule.categoryId) : undefined
  const ruleTags = rule.tagIds.map((id) => tags.get(id)).filter((tag): tag is TagRecord => tag !== undefined)
  if (!category && ruleTags.length === 0) return null
  return (
    <div className="dsh-rk-card-meta">
      <CategoryPill category={category} />
      <TagList tags={ruleTags} max={4} />
    </div>
  )
}

function DetailPopover({
  rule,
  state,
  t,
  x,
  y,
  onClose,
  onEdit,
}: {
  rule: RuleView
  state: AppState
  t: Translate
  x: number
  y: number
  onClose: () => void
  onEdit: () => void
}): ReactNode {
  const ref = useRef<HTMLDivElement>(null)
  useDialogFocus(ref)
  useEffect(() => {
    const onPointer = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose()
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose])
  const width = Math.min(370, window.innerWidth - 24)
  const left = Math.max(12, Math.min(x + 18, window.innerWidth - width - 12))
  const top = Math.max(12, Math.min(y - 8, window.innerHeight - 440))
  const category = rule.categoryId ? state.categories.find((item) => item.id === rule.categoryId) : undefined
  const tags = rule.tagIds.map((id) => state.tags.find((tag) => tag.id === id)).filter((tag): tag is TagRecord => tag !== undefined)
  const usedBy = state.targets.filter((target) => target.members.some((member) => member.ruleId === rule.id))
  const globalTarget = state.targets.find((target) => target.kind === 'global')
  const inheritedBy = globalTarget?.members.some((member) => member.ruleId === rule.id && member.writeEnabled) && rule.status === 'active'
    ? state.targets.filter((target) => target.kind === 'workspace_file').length
    : 0
  return (
    <Portal>
      <aside ref={ref} className="dsh-rk-popover" role="dialog" aria-label={rule.title} style={{ left, top, width }}>
        <header className="dsh-rk-popover-head">
          <div className="dsh-rk-popover-kicker">
            {category ? <CategoryPill category={category} /> : <span className="dsh-rk-pill is-muted">{t('rules.detail.category')} —</span>}
            <span className={`dsh-rk-status-inline is-${rule.status}`}><i />{statusText(t, rule.status)}</span>
          </div>
          <button type="button" className="dsh-rk-icon-btn" aria-label={t('app.close')} onClick={onClose}><Icon name="close" /></button>
        </header>
        <h2>{rule.title}</h2>
        <div className="dsh-rk-popover-meta">
          <TagList tags={tags} />
          <span className="dsh-rk-muted">{t('rules.detail.versions', { count: rule.versionCount })}</span>
        </div>
        <div className="dsh-rk-popover-section">
          <MarkdownPane source={rule.body} t={t} className="is-popover" />
        </div>
        <div className="dsh-rk-popover-section">
          <h3>{t('rules.detail.usage')}</h3>
          {usedBy.length === 0 && inheritedBy === 0 ? <p className="dsh-rk-muted">{t('rules.detail.noUsage')}</p> : (
            <ul className="dsh-rk-usage-list">
              {usedBy.length > 0 ? <li>{t('rules.detail.usedBy', { count: usedBy.length })}<span>{usedBy.map((item) => targetName(item, t)).join(t('common.listSeparator'))}</span></li> : null}
              {inheritedBy > 0 ? <li>{t('rules.detail.inheritedBy', { count: inheritedBy })}</li> : null}
            </ul>
          )}
        </div>
        <footer className="dsh-rk-popover-foot">
          <button type="button" className="dsh-rk-btn is-primary" onClick={onEdit}>{t('rules.detail.edit')}</button>
        </footer>
      </aside>
    </Portal>
  )
}

function PreviewDialog({ target, t, onClose }: { target: TargetView; t: Translate; onClose: () => void }): ReactNode {
  const [tab, setTab] = useState<'proposed' | 'current'>('proposed')
  const [rendered, setRendered] = useState(false)
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof api.previewTarget>> | null>(null)
  useEffect(() => {
    let alive = true
    void api.previewTarget(target.id).then((result) => {
      if (alive) setPreview(result)
    })
    return () => { alive = false }
  }, [target.id])
  let content: ReactNode
  if (preview === null) {
    content = <div className="dsh-rk-preview-loading"><span className="dsh-rk-spinner" />{t('rules.preview.loading')}</div>
  } else if (!preview.ok) {
    content = <div className="dsh-rk-alert is-error">{apiErrorMessage(t, preview.error)}</div>
  } else {
    const data = preview.preview
    const text = tab === 'proposed' ? data.proposedText : data.currentText
    content = (
      <>
        <div className="dsh-rk-preview-path"><Icon name="file" />{data.path}</div>
        {data.markerError ? <div className="dsh-rk-alert is-error">{t.language === 'zh' ? data.markerError : t('rules.preview.unavailableDetail')}</div> : null}
        {!data.markerError ? (
          <div className={cx('dsh-rk-preview-sync', data.inSync ? 'is-synced' : 'is-pending')}>
            <span>{data.inSync ? <Icon name="check" size={13} /> : <Icon name="edit" size={13} />}</span>
            {!data.available ? t('rules.preview.unavailable') : data.inSync ? t('rules.preview.inSync') : t('rules.preview.outOfSync')}
          </div>
        ) : null}
        <div className="dsh-rk-preview-bar">
          <div className="dsh-rk-preview-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === 'proposed'} className={tab === 'proposed' ? 'is-active' : ''} onClick={() => setTab('proposed')}>{t('rules.preview.proposed')}</button>
            <button type="button" role="tab" aria-selected={tab === 'current'} className={tab === 'current' ? 'is-active' : ''} onClick={() => setTab('current')}>{t('rules.preview.current')}</button>
          </div>
          <button type="button" className="dsh-rk-md-toggle" onClick={() => setRendered((current) => !current)}>
            <Icon name={rendered ? 'file' : 'eye'} size={12} />
            {rendered ? t('markdown.toggleToRaw') : t('markdown.toggleToRendered')}
          </button>
        </div>
        {rendered && text !== null && text !== ''
          ? <div className="dsh-rk-preview-rendered"><MarkdownView source={text} /></div>
          : <pre className="dsh-rk-preview-code">{text === null || text === '' ? '—' : text}</pre>}
        <p className="dsh-rk-preview-note">{t('rules.preview.excerptNote')}</p>
      </>
    )
  }
  return (
    <Modal title={t('rules.preview.title')} onClose={onClose} closeLabel={t('app.close')} width={720} footer={<button type="button" className="dsh-rk-btn" onClick={onClose}>{t('app.close')}</button>}>
      {content}
    </Modal>
  )
}

export function RulesPage({ state, t, busy, writeStatus, writeMessage, writeTargetId, statusLabel, onRetry, actions, onOpenRule }: Props): ReactNode {
  const [scope, setScope] = useState('global')
  const [selectedByScope, setSelectedByScope] = useState<Record<string, string>>({})
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [dragOver, setDragOver] = useState<'stage' | 'candidates' | null>(null)
  const [dragging, setDragging] = useState<{ ruleId: string; source: 'candidate' | 'local' } | null>(null)
  const [dropHint, setDropHint] = useState<{ ruleId: string; position: 'before' | 'after' } | null>(null)
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [previewTarget, setPreviewTarget] = useState<TargetView | null>(null)

  const rules = useMemo(() => new Map(state.rules.map((rule) => [rule.id, rule])), [state.rules])
  const categories = useMemo(() => new Map(state.categories.map((item) => [item.id, item])), [state.categories])
  const tags = useMemo(() => new Map(state.tags.map((item) => [item.id, item])), [state.tags])
  const workspaceGroups = useMemo<WorkspaceGroup[]>(() => {
    const map = new Map<string, WorkspaceGroup>()
    for (const target of state.targets) {
      if (target.kind === 'global') continue
      const id = target.workspaceId ?? target.workspacePath ?? 'workspace'
      let group = map.get(id)
      if (!group) {
        group = { key: `ws:${id}`, id, label: target.workspaceLabel, path: target.workspacePath ?? '', targets: [] }
        map.set(id, group)
      }
      group.targets.push(target)
    }
    for (const group of map.values()) {
      group.targets.sort((a, b) => {
        if (a.relativePath === 'AGENTS.md') return -1
        if (b.relativePath === 'AGENTS.md') return 1
        return a.relativePath.localeCompare(b.relativePath)
      })
    }
    return [...map.values()]
  }, [state.targets])

  useEffect(() => {
    if (scope !== 'global' && !workspaceGroups.some((group) => group.key === scope)) setScope('global')
  }, [scope, workspaceGroups])

  const activeGroup = scope === 'global' ? null : workspaceGroups.find((group) => group.key === scope) ?? null
  const scopeTargets = activeGroup ? activeGroup.targets : state.targets.filter((target) => target.kind === 'global')
  const target = scopeTargets.find((item) => item.id === selectedByScope[scope]) ?? scopeTargets[0]

  useEffect(() => {
    if (!target) return
    if (selectedByScope[scope] !== target.id) {
      setSelectedByScope((current) => ({ ...current, [scope]: target.id }))
    }
  }, [scope, target, selectedByScope])

  useEffect(() => {
    setPopover(null)
  }, [target?.id])

  const globalTarget = state.targets.find((item) => item.kind === 'global')
  const inheritedIds = useMemo(() => {
    if (!target || target.kind === 'workspace_file') {
      if (!target) return []
      const ids: string[] = []
      for (const member of globalTarget?.members ?? []) {
        if (rules.get(member.ruleId)?.status === 'active' && member.writeEnabled && !ids.includes(member.ruleId)) ids.push(member.ruleId)
      }
      return ids
    }
    return []
  }, [globalTarget, rules, target])
  const inheritedSet = useMemo(() => new Set(inheritedIds), [inheritedIds])
  const inheritedRules = inheritedIds.map((id) => rules.get(id)).filter((rule): rule is RuleView => rule !== undefined)
  const localMembers = (target?.members ?? []).filter((member) => !inheritedSet.has(member.ruleId))
  const localCards = localMembers.map((member) => ({ member, rule: rules.get(member.ruleId) })).filter((item): item is { member: typeof item.member; rule: RuleView } => item.rule !== undefined)
  const totalStaged = inheritedRules.length + localCards.length
  const enabledStaged = inheritedRules.length + localCards.filter((item) => item.member.writeEnabled && item.rule.status === 'active').length

  const candidates = useMemo(() => {
    if (!target) return []
    const memberIds = new Set(target.members.map((member) => member.ruleId))
    const needle = search.trim().toLowerCase()
    return state.rules
      .filter((rule) => rule.status === 'active' && !inheritedSet.has(rule.id) && !memberIds.has(rule.id))
      .filter((rule) => categoryFilter === 'all' || rule.categoryId === categoryFilter)
      .filter((rule) => tagFilter === 'all' || rule.tagIds.includes(tagFilter))
      .filter((rule) => {
        if (needle === '') return true
        const categoryName = rule.categoryId ? categories.get(rule.categoryId)?.name ?? '' : ''
        const tagText = rule.tagIds.map((id) => tags.get(id)?.name ?? '').join(' ')
        return `${rule.title}\n${rule.summary}\n${categoryName}\n${tagText}`.toLowerCase().includes(needle)
      })
  }, [categories, categoryFilter, inheritedSet, search, state.rules, t, tagFilter, tags, target])

  const popoverRule = popover ? rules.get(popover.ruleId) : undefined
  const writeHere = writeTargetId === null || writeTargetId === target?.id
  const shownWriteStatus = writeHere ? writeStatus : 'idle'
  const shownWriteMessage = writeHere ? writeMessage : ''
  const shownStatusLabel = writeHere ? statusLabel : t('rules.ready')
  const statusClass = shownWriteStatus === 'failed' ? 'is-error' : shownWriteStatus === 'writing' ? 'is-working' : shownWriteStatus === 'idle' ? 'is-idle' : 'is-ok'

  useEffect(() => {
    if (categoryFilter !== 'all' && !state.categories.some((item) => item.id === categoryFilter)) setCategoryFilter('all')
  }, [categoryFilter, state.categories])

  useEffect(() => {
    if (tagFilter !== 'all' && !state.tags.some((item) => item.id === tagFilter)) setTagFilter('all')
  }, [state.tags, tagFilter])

  if (!target) {
    return <div className="dsh-rk-workarea"><EmptyState title={t('rules.emptyLocal')} /></div>
  }

  const openDetail = (ruleId: string, event: ReactMouseEvent) => {
    if (busy) return
    const rectTarget = event.currentTarget as HTMLElement
    if ((event.target as HTMLElement).closest('button, select, input, a')) return
    setPopover({ ruleId, x: event.clientX || rectTarget.getBoundingClientRect().right, y: event.clientY || rectTarget.getBoundingClientRect().top })
  }

  const clearDrag = () => {
    setDragging(null)
    setDragOver(null)
    setDropHint(null)
  }

  const handleStageDrop = (event: ReactDragEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const info = dragging ?? { ruleId: event.dataTransfer.getData('text/dsh-rule-id'), source: 'candidate' as const }
    clearDrag()
    const ruleId = info.ruleId
    if (!ruleId || busy || !target.available) return
    if (info.source === 'local') {
      const visibleIds = localMembers.map((member) => member.ruleId)
      if (!visibleIds.includes(ruleId)) return
      const nextOrder = [...visibleIds.filter((id) => id !== ruleId), ruleId]
      if (nextOrder.join('|') !== visibleIds.join('|')) actions.reorder(target, nextOrder)
      return
    }
    const rule = rules.get(ruleId)
    if (!rule || rule.status !== 'active') return
    const inherited = inheritedSet.has(ruleId)
    const member = target.members.find((item) => item.ruleId === ruleId)
    if (inherited || member) return
    actions.add(target, rule)
  }

  const handleLocalDragOver = (ruleId: string, event: ReactDragEvent<HTMLElement>) => {
    if (dragging?.source !== 'local' || dragging.ruleId === ruleId || busy || !target.available) return
    event.preventDefault()
    event.stopPropagation()
    event.dataTransfer.dropEffect = 'move'
    const rect = event.currentTarget.getBoundingClientRect()
    const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
    setDragOver('stage')
    setDropHint((current) => current?.ruleId === ruleId && current.position === position ? current : { ruleId, position })
  }

  const handleLocalDrop = (targetRuleId: string, event: ReactDragEvent<HTMLElement>) => {
    if (dragging?.source !== 'local') return
    event.preventDefault()
    event.stopPropagation()
    const draggedId = dragging.ruleId
    const rect = event.currentTarget.getBoundingClientRect()
    const position = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
    clearDrag()
    if (draggedId === targetRuleId || busy || !target.available) return
    const visibleIds = localMembers.map((member) => member.ruleId)
    if (!visibleIds.includes(draggedId) || !visibleIds.includes(targetRuleId)) return
    const nextOrder = visibleIds.filter((id) => id !== draggedId)
    const at = nextOrder.indexOf(targetRuleId)
    nextOrder.splice(position === 'after' ? at + 1 : at, 0, draggedId)
    if (nextOrder.join('|') !== visibleIds.join('|')) actions.reorder(target, nextOrder)
  }

  return (
    <div className="dsh-rk-workarea">
      <section className="dsh-rk-toolbar" aria-label={t('rules.targetLabel')}>
        <span className="dsh-rk-toolbar-label">{t('rules.targetLabel')}</span>
        <div className="dsh-rk-toolbar-flow">
          <SelectMenu
            className="is-workspace dsh-rk-toolbar-select"
            ariaLabel={t('rules.workspace')}
            value={scope}
            disabled={busy}
            icon={<Icon name="folder" />}
            caption={t('rules.workspace')}
            options={[
              { value: 'global', label: t('rules.scopeGlobal') },
              ...workspaceGroups.map((group) => ({ value: group.key, label: group.label })),
            ]}
            onChange={(next) => {
              setScope(next)
              setPopover(null)
              setPreviewTarget(null)
            }}
          />
          <span className="dsh-rk-flow-arrow" aria-hidden="true"><Icon name="arrow" /></span>
          <SelectMenu
            className="is-file dsh-rk-toolbar-select"
            ariaLabel={t('rules.file')}
            value={target.id}
            disabled={busy || scopeTargets.length <= 1}
            disabledHint={scopeTargets.length <= 1 && !busy ? t('rules.noOtherOptions') : undefined}
            icon={<Icon name="file" />}
            caption={t('rules.file')}
            options={scopeTargets.map((item) => ({ value: item.id, label: item.relativePath }))}
            onChange={(next) => {
              setSelectedByScope((current) => ({ ...current, [scope]: next }))
              setPopover(null)
            }}
          />
          <span className="dsh-rk-filecount">{t('rules.fileCount', { count: scopeTargets.length })}</span>
        </div>
        <div className="dsh-rk-toolbar-tail">
          {!target.available ? <span className="dsh-rk-write-detail" title={t.language === 'zh' ? target.unavailableReason : t('rules.preview.unavailableDetail')}>{t('rules.unavailable')}</span> : null}
          <button type="button" className="dsh-rk-btn is-ghost" disabled={busy} onClick={() => setPreviewTarget(target)}>
            <Icon name="eye" size={14} />{t('rules.preview')}
          </button>
          <span className={`dsh-rk-write-status ${statusClass}`} title={shownWriteMessage}>
            {shownWriteStatus === 'writing' ? <span className="dsh-rk-spinner is-small" /> : <i className="dsh-rk-write-dot" />}
            {shownStatusLabel}
          </span>
          {shownWriteStatus === 'failed' && shownWriteMessage ? <span className="dsh-rk-write-detail">{shownWriteMessage}</span> : null}
          {shownWriteStatus === 'failed' ? <button type="button" className="dsh-rk-btn is-danger is-small" disabled={busy} onClick={onRetry}>{t('rules.retry')}</button> : null}
        </div>
      </section>

      <div className="dsh-rk-two-col">
        <section
          className={cx('dsh-rk-card dsh-rk-stage', dragOver === 'stage' && 'is-dragover')}
          onDragOver={(event) => {
            if (busy || !target.available) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            if (dragOver !== 'stage') setDragOver('stage')
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) {
              setDragOver((current) => current === 'stage' ? null : current)
              setDropHint(null)
            }
          }}
          onDrop={handleStageDrop}
        >
          <header className="dsh-rk-card-head">
            <div>
              <h2>{t('rules.left.title')}<span className="dsh-rk-count">{totalStaged}</span></h2>
              <p>{t('rules.left.hint')}</p>
            </div>
            <span className="dsh-rk-stat-pill">{t('rules.left.enabled', { enabled: enabledStaged, total: totalStaged })}</span>
          </header>
          <div className="dsh-rk-stage-scroll">
            {target.kind === 'workspace_file' ? (
              <div className="dsh-rk-stage-group is-inherited">
                <div className="dsh-rk-group-head">
                  <span className="dsh-rk-group-title"><i className="dsh-rk-group-dot is-blue" />{t('rules.inherited')}</span>
                  <small>{t('rules.inheritedNote')}</small>
                </div>
                {inheritedRules.length === 0 ? <p className="dsh-rk-group-empty">{t('rules.emptyInherited')}</p> : inheritedRules.map((rule) => (
                  <article
                    key={rule.id}
                    className="dsh-rk-rulecard is-inherited"
                    tabIndex={0}
                    onClick={(event) => openDetail(rule.id, event)}
                    onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setPopover({ ruleId: rule.id, x: window.innerWidth / 2, y: window.innerHeight / 2 }) } }}
                  >
                    <div className="dsh-rk-rulecard-main">
                      <div className="dsh-rk-rulecard-title"><h3>{rule.title}</h3><span className="dsh-rk-badge is-inherit">{t('rules.badge.inherited')}</span></div>
                      <p className="dsh-rk-rulecard-summary">{rule.summary || t('rules.detail.noBody')}</p>
                      <RuleMeta rule={rule} categories={categories} tags={tags} />
                    </div>
                  </article>
                ))}
              </div>
            ) : null}

            <div className="dsh-rk-stage-group is-local">
              {target.kind === 'workspace_file' ? (
                <div className="dsh-rk-group-head">
                  <span className="dsh-rk-group-title"><i className="dsh-rk-group-dot is-green" />{t('rules.local')}</span>
                  <small>{t('rules.localNote')}</small>
                </div>
              ) : null}
              {localCards.length === 0 ? (
                <div className="dsh-rk-drop-empty"><span className="dsh-rk-drop-icon"><Icon name="plus" size={18} /></span>{t('rules.emptyLocal')}</div>
              ) : localCards.map(({ member, rule }) => {
                const active = rule.status === 'active'
                const paused = !active || !member.writeEnabled
                const stateLabel = !member.writeEnabled ? t('rules.paused') : !active ? t('rules.inactive') : t('rules.active')
                return (
                  <article
                    key={rule.id}
                    className={cx(
                      'dsh-rk-rulecard is-local',
                      paused && 'is-paused',
                      dragging?.source === 'local' && dragging.ruleId === rule.id && 'is-dragging',
                      dropHint?.ruleId === rule.id && `is-drop-${dropHint.position}`,
                    )}
                    draggable={!busy && target.available}
                    tabIndex={0}
                    onClick={(event) => openDetail(rule.id, event)}
                    onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); setPopover({ ruleId: rule.id, x: window.innerWidth / 2, y: window.innerHeight / 2 }) } }}
                    onDragStart={(event) => {
                      if (busy || !target.available || (event.target as HTMLElement).closest('button')) {
                        event.preventDefault()
                        return
                      }
                      event.dataTransfer.effectAllowed = 'move'
                      event.dataTransfer.setData('text/dsh-rule-id', rule.id)
                      setDragging({ ruleId: rule.id, source: 'local' })
                      setPopover(null)
                      setDropHint(null)
                    }}
                    onDragEnd={clearDrag}
                    onDragOver={(event) => handleLocalDragOver(rule.id, event)}
                    onDrop={(event) => handleLocalDrop(rule.id, event)}
                  >
                    <span className="dsh-rk-grip" aria-hidden="true" title={t('rules.dragHandle')}><Icon name="grip" /></span>
                    <div className="dsh-rk-rulecard-main">
                      <div className="dsh-rk-rulecard-title"><h3>{rule.title}</h3></div>
                      <p className="dsh-rk-rulecard-summary">{rule.summary || t('rules.detail.noBody')}</p>
                      <RuleMeta rule={rule} categories={categories} tags={tags} />
                    </div>
                    <div className="dsh-rk-rulecard-side">
                      <div className="dsh-rk-rulecard-controls">
                        <Switch
                          checked={member.writeEnabled}
                          disabled={busy || !active || !target.available}
                          label={rule.title}
                          onChange={(next) => actions.toggle(target, rule, next)}
                        />
                        <button
                          type="button"
                          className="dsh-rk-remove-btn"
                          aria-label={t('rules.removeAria', { title: rule.title })}
                          title={t('rules.remove')}
                          disabled={busy || !target.available}
                          onClick={(event) => { event.stopPropagation(); actions.remove(target, rule, member.writeEnabled) }}
                        >
                          <Icon name="close" size={13} />
                        </button>
                      </div>
                      <span className={cx('dsh-rk-card-state', !paused && 'is-on')}><i />{stateLabel}</span>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        </section>

        <section
          className={cx('dsh-rk-card dsh-rk-candidates', dragOver === 'candidates' && 'is-dragover')}
          onDragOver={(event) => {
            if (dragging?.source !== 'local' || busy || !target.available) return
            event.preventDefault()
            event.dataTransfer.dropEffect = 'move'
            if (dragOver !== 'candidates') setDragOver('candidates')
            if (dropHint !== null) setDropHint(null)
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) {
              setDragOver((current) => current === 'candidates' ? null : current)
            }
          }}
          onDrop={(event) => {
            if (dragging?.source !== 'local') return
            event.preventDefault()
            event.stopPropagation()
            const { ruleId } = dragging
            clearDrag()
            if (busy || !target.available) return
            const member = target.members.find((item) => item.ruleId === ruleId)
            const rule = rules.get(ruleId)
            if (member && rule) actions.remove(target, rule, member.writeEnabled)
          }}
        >
          <header className="dsh-rk-card-head">
            <div>
              <h2>{t('rules.right.title')}<span className="dsh-rk-count">{candidates.length}</span></h2>
              <p>{t('rules.right.hint')}</p>
            </div>
          </header>
          <div className="dsh-rk-filters">
            <label className="dsh-rk-search">
              <Icon name="search" size={14} />
              <input
                type="search"
                value={search}
                placeholder={t('rules.searchPlaceholder')}
                aria-label={t('rules.searchPlaceholder')}
                disabled={busy}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search ? <button type="button" className="dsh-rk-search-clear" aria-label={t('app.close')} onClick={() => setSearch('')}><Icon name="close" size={11} /></button> : null}
            </label>
            <SelectMenu
              className="is-tag-filter"
              ariaLabel={t('rules.allTags')}
              value={tagFilter}
              disabled={busy}
              options={[
                { value: 'all', label: t('rules.allTags') },
                ...state.tags.map((tag) => ({ value: tag.id, label: `# ${tag.name}` })),
              ]}
              onChange={setTagFilter}
            />
          </div>
          <div className="dsh-rk-cat-filters" role="group" aria-label={t('rules.allCategories')}>
            <button type="button" className={cx('dsh-rk-filter-chip', categoryFilter === 'all' && 'is-active')} onClick={() => setCategoryFilter('all')}>{t('rules.allCategories')}</button>
            {state.categories.map((category) => (
              <button key={category.id} type="button" className={cx('dsh-rk-filter-chip', categoryFilter === category.id && 'is-active')} data-tone={categoryTone(category)} onClick={() => setCategoryFilter(category.id)}>{category.name}</button>
            ))}
          </div>
          <div className="dsh-rk-candidate-scroll">
            {candidates.length === 0 ? (
              <EmptyState title={t('rules.noCandidates')} hint={t('rules.noCandidatesHint')} />
            ) : candidates.map((rule) => (
              <article
                key={rule.id}
                className={cx('dsh-rk-rulecard is-candidate', dragging?.source === 'candidate' && dragging.ruleId === rule.id && 'is-dragging')}
                draggable={!busy && target.available}
                tabIndex={0}
                onClick={(event) => openDetail(rule.id, event)}
                onKeyDown={(event) => { if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); setPopover({ ruleId: rule.id, x: window.innerWidth / 2, y: window.innerHeight / 2 }) } }}
                onDragStart={(event) => {
                  if (busy || !target.available || (event.target as HTMLElement).closest('button')) {
                    event.preventDefault()
                    return
                  }
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/dsh-rule-id', rule.id)
                  setDragging({ ruleId: rule.id, source: 'candidate' })
                  setPopover(null)
                }}
                onDragEnd={clearDrag}
              >
                <span className="dsh-rk-grip" aria-hidden="true"><Icon name="grip" /></span>
                <div className="dsh-rk-rulecard-main">
                  <div className="dsh-rk-rulecard-title"><h3>{rule.title}</h3></div>
                  <p className="dsh-rk-rulecard-summary">{rule.summary || t('rules.detail.noBody')}</p>
                  <RuleMeta rule={rule} categories={categories} tags={tags} />
                </div>
                <div className="dsh-rk-rulecard-side">
                  <button type="button" className="dsh-rk-btn is-add is-small" disabled={busy || !target.available} onClick={(event) => { event.stopPropagation(); actions.add(target, rule) }}>
                    <Icon name="plus" size={12} />{t('app.add')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {popover && popoverRule ? (
        <DetailPopover
          rule={popoverRule}
          state={state}
          t={t}
          x={popover.x}
          y={popover.y}
          onClose={() => setPopover(null)}
          onEdit={() => { setPopover(null); onOpenRule(popoverRule.id) }}
        />
      ) : null}
      {previewTarget ? <PreviewDialog target={previewTarget} t={t} onClose={() => setPreviewTarget(null)} /> : null}
    </div>
  )
}
