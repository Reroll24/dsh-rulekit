import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppState, RuleView, TagRecord, TargetView } from '../shared/types.ts'
import { api } from './api.ts'
import { AgentsManager, AgentsManagerMenu } from './AgentsManager.tsx'
import { apiErrorMessage, type TranslationKey, type Translator } from './i18n.ts'
import { RuleWorkbench, type RuleWorkbenchActions } from './RuleWorkbench.tsx'
import { SelectMenu } from './Select.tsx'
import { MarkdownPane, MarkdownView } from './markdown.tsx'
import {
  CategoryPill,
  EmptyState,
  Icon,
  Modal,
  Portal,
  TagList,
  useDialogFocus,
  cx,
  statusText,
} from './ui.tsx'
import { useUiZoomFactor } from './zoom.ts'

type Translate = Translator
type WriteStatus = 'idle' | 'writing' | 'written' | 'unchanged' | 'failed'

export type RulesActions = RuleWorkbenchActions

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
  onRefresh: () => void
  onState: (state: AppState) => void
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
  const zoom = useUiZoomFactor()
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
  const width = Math.min(370 * zoom, window.innerWidth - 24)
  const left = Math.max(12, Math.min(x + 18, window.innerWidth - width - 12))
  const top = Math.max(12, Math.min(y - 8, window.innerHeight - 440 * zoom))
  const category = rule.categoryId ? state.categories.find((item) => item.id === rule.categoryId) : undefined
  const tags = rule.tagIds.map((id) => state.tags.find((tag) => tag.id === id)).filter((tag): tag is TagRecord => tag !== undefined)
  const usedBy = state.targets.filter((target) => target.members.some((member) => member.ruleId === rule.id))
  const globalTarget = state.targets.find((target) => target.kind === 'global')
  const inheritedBy = globalTarget?.members.some((member) => member.ruleId === rule.id && member.writeEnabled) && rule.status === 'active'
    ? state.targets.filter((target) => target.kind === 'workspace_file').length
    : 0
  return (
    <Portal>
      <aside ref={ref} className="dsh-rk-popover" role="dialog" aria-label={rule.title} style={{ left: left / zoom, top: top / zoom, width: width / zoom }}>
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

export function RulesPage({ state, t, busy, writeStatus, writeMessage, writeTargetId, statusLabel, onRetry, actions, onOpenRule, onRefresh, onState }: Props): ReactNode {
  const [scope, setScope] = useState('global')
  const [selectedByScope, setSelectedByScope] = useState<Record<string, string>>({})
  const [popover, setPopover] = useState<PopoverState | null>(null)
  const [previewTarget, setPreviewTarget] = useState<TargetView | null>(null)
  const [manageTarget, setManageTarget] = useState<TargetView | null>(null)

  const rules = useMemo(() => new Map(state.rules.map((rule) => [rule.id, rule])), [state.rules])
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

  const popoverRule = popover ? rules.get(popover.ruleId) : undefined
  const writeHere = writeTargetId === null || writeTargetId === target?.id
  const shownWriteStatus = writeHere ? writeStatus : 'idle'
  const shownWriteMessage = writeHere ? writeMessage : ''
  const shownStatusLabel = writeHere ? statusLabel : t('rules.ready')
  const statusClass = shownWriteStatus === 'failed' ? 'is-error' : shownWriteStatus === 'writing' ? 'is-working' : shownWriteStatus === 'idle' ? 'is-idle' : 'is-ok'

  if (!target) {
    return <div className="dsh-rk-workarea"><EmptyState title={t('rules.emptyLocal')} /></div>
  }

  const openDetail = (ruleId: string, point: { x: number; y: number }) => {
    if (busy) return
    setPopover({ ruleId, x: point.x, y: point.y })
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
          <AgentsManagerMenu
            state={state}
            t={t}
            currentTarget={target}
            busy={busy}
            onChoose={(next) => { setPopover(null); setManageTarget(next) }}
          />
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

      <RuleWorkbench
        state={state}
        t={t}
        target={target}
        busy={busy}
        actions={actions}
        onOpenDetail={openDetail}
        onBeginDrag={() => setPopover(null)}
      />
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
      {manageTarget ? (
        <AgentsManager
          key={manageTarget.id}
          state={state}
          t={t}
          target={manageTarget}
          onClose={() => setManageTarget(null)}
          onRefresh={onRefresh}
          onState={onState}
        />
      ) : null}
    </div>
  )
}
