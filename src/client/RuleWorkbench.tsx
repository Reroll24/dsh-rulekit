import {
  useEffect,
  useMemo,
  useState,
  type DragEvent as ReactDragEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react'
import { buildQuickGroups, quickCandidates } from '../shared/quick.ts'
import type { AppState, RuleView, TagRecord, TargetView } from '../shared/types.ts'
import type { Translator } from './i18n.ts'
import { SelectMenu } from './Select.tsx'
import {
  CategoryPill,
  EmptyState,
  Icon,
  Switch,
  TagList,
  categoryTone,
  cx,
} from './ui.tsx'

export interface RuleWorkbenchActions {
  add(target: TargetView, rule: RuleView): void
  toggle(target: TargetView, rule: RuleView, next: boolean): void
  remove(target: TargetView, rule: RuleView, previousWriteEnabled: boolean): void
  reorder(target: TargetView, ruleIds: string[]): void
}

export interface RuleDetailPoint {
  x: number
  y: number
}

interface Props {
  state: AppState
  t: Translator
  target: TargetView
  busy: boolean
  actions: RuleWorkbenchActions
  onOpenDetail?: (ruleId: string, point: RuleDetailPoint) => void
  onBeginDrag?: () => void
  className?: string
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

/**
 * Shared rule composition surface: "Staged to apply" on the left and
 * "Available rules" on the right. The full workbench and the quick-entry
 * dialog both use this component so cards, drag behavior and filters stay in
 * sync. Callers own persistence and optimistic state rollback.
 */
export function RuleWorkbench({
  state,
  t,
  target,
  busy,
  actions,
  onOpenDetail,
  onBeginDrag,
  className,
}: Props): ReactNode {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [tagFilter, setTagFilter] = useState('all')
  const [dragOver, setDragOver] = useState<'stage' | 'candidates' | null>(null)
  const [dragging, setDragging] = useState<{ ruleId: string; source: 'candidate' | 'local' } | null>(null)
  const [dropHint, setDropHint] = useState<{ ruleId: string; position: 'before' | 'after' } | null>(null)

  const rules = useMemo(() => new Map(state.rules.map((rule) => [rule.id, rule])), [state.rules])
  const categories = useMemo(() => new Map(state.categories.map((item) => [item.id, item])), [state.categories])
  const tags = useMemo(() => new Map(state.tags.map((item) => [item.id, item])), [state.tags])
  const groups = useMemo(() => buildQuickGroups(state, target), [state, target])
  const inheritedRules = useMemo(() => groups.inherited.map((entry) => entry.rule), [groups])
  const inheritedSet = useMemo(() => new Set(groups.inherited.map((entry) => entry.rule.id)), [groups])
  const localCards = groups.local
  const localMembers = useMemo(() => groups.local.map((entry) => entry.member), [groups])
  const totalStaged = inheritedRules.length + localCards.length
  const enabledStaged = groups.activeCount

  const availableCandidates = useMemo(() => quickCandidates(state, target), [state, target])
  const candidates = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return availableCandidates
      .filter((rule) => categoryFilter === 'all' || rule.categoryId === categoryFilter)
      .filter((rule) => tagFilter === 'all' || rule.tagIds.includes(tagFilter))
      .filter((rule) => {
        if (needle === '') return true
        const categoryName = rule.categoryId ? categories.get(rule.categoryId)?.name ?? '' : ''
        const tagText = rule.tagIds.map((id) => tags.get(id)?.name ?? '').join(' ')
        return `${rule.title}\n${rule.summary}\n${categoryName}\n${tagText}`.toLowerCase().includes(needle)
      })
  }, [availableCandidates, categories, categoryFilter, search, tagFilter, tags])

  useEffect(() => {
    if (categoryFilter !== 'all' && !state.categories.some((item) => item.id === categoryFilter)) setCategoryFilter('all')
  }, [categoryFilter, state.categories])

  useEffect(() => {
    if (tagFilter !== 'all' && !state.tags.some((item) => item.id === tagFilter)) setTagFilter('all')
  }, [state.tags, tagFilter])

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

  const openDetail = (ruleId: string, event: ReactMouseEvent<HTMLElement>) => {
    if (!onOpenDetail || busy) return
    if ((event.target as HTMLElement).closest('button, select, input, a')) return
    const rect = event.currentTarget.getBoundingClientRect()
    onOpenDetail(ruleId, {
      x: event.clientX || rect.right,
      y: event.clientY || rect.top,
    })
  }

  const openDetailByKeyboard = (ruleId: string) => {
    if (!onOpenDetail || busy) return
    onOpenDetail(ruleId, { x: window.innerWidth / 2, y: window.innerHeight / 2 })
  }

  const startDrag = (
    ruleId: string,
    source: 'candidate' | 'local',
    event: ReactDragEvent<HTMLElement>,
  ) => {
    if (busy || !target.available || (event.target as HTMLElement).closest('button')) {
      event.preventDefault()
      return
    }
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/dsh-rule-id', ruleId)
    setDragging({ ruleId, source })
    if (source === 'local') setDropHint(null)
    onBeginDrag?.()
  }

  return (
    <div className={cx('dsh-rk-two-col dsh-rk-workbench', !onOpenDetail && 'is-passive', className)}>
      <section
        className={cx('dsh-rk-card dsh-rk-stage', dragOver === 'stage' && 'is-dragover')}
        aria-label={t('rules.left.title')}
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
                  data-rule-id={rule.id}
                  tabIndex={onOpenDetail ? 0 : undefined}
                  onClick={onOpenDetail ? (event) => openDetail(rule.id, event) : undefined}
                  onKeyDown={onOpenDetail ? (event) => {
                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault()
                      openDetailByKeyboard(rule.id)
                    }
                  } : undefined}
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
                  data-rule-id={rule.id}
                  draggable={!busy && target.available}
                  tabIndex={onOpenDetail ? 0 : undefined}
                  onClick={onOpenDetail ? (event) => openDetail(rule.id, event) : undefined}
                  onKeyDown={onOpenDetail ? (event) => {
                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault()
                      openDetailByKeyboard(rule.id)
                    }
                  } : undefined}
                  onDragStart={(event) => startDrag(rule.id, 'local', event)}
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
        aria-label={t('rules.right.title')}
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
              data-rule-id={rule.id}
              draggable={!busy && target.available}
              tabIndex={onOpenDetail ? 0 : undefined}
              onClick={onOpenDetail ? (event) => openDetail(rule.id, event) : undefined}
              onKeyDown={onOpenDetail ? (event) => {
                if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                  event.preventDefault()
                  openDetailByKeyboard(rule.id)
                }
              } : undefined}
              onDragStart={(event) => startDrag(rule.id, 'candidate', event)}
              onDragEnd={clearDrag}
            >
              <span className="dsh-rk-grip" aria-hidden="true" title={t('rules.dragHandle')}><Icon name="grip" /></span>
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
  )
}
