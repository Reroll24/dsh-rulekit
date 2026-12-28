import { randomUUID } from 'node:crypto'
import { DEFAULT_BACKUP_KEEP } from '../../shared/constants.ts'
import { DomainError, errorText } from '../../shared/errors.ts'
import type {
  AgentsCopyCard,
  AgentsCopyOutcome,
  AgentsDocument,
  AgentsParseResult,
  AppState,
  CategoryRecord,
  CreateRuleInput,
  PersistedRuleStatus,
  RuleDetail,
  RuleInput,
  RuleRecord,
  RuleVersion,
  TagRecord,
  TargetPreview,
  TargetRecord,
  TargetView,
  WriteFeedback,
} from '../../shared/types.ts'
import type { RulekitStore } from '../store/store.ts'
import { mergeManagedBlock, renderManagedBlock } from '../writeback/block.ts'
import type { FileSnapshot, WritebackPort } from '../writeback/port.ts'
import {
  agentsStyleOf,
  parseAgentsText,
  serializeAgentsText,
  toAgentsDocument,
  wouldModifyManagedBlock,
} from './agents.ts'
import { keyCase } from './paths.ts'
import {
  candidateRuleIds,
  compactVersions,
  globalEffectiveMembers,
  materializedIds,
  nameKey,
  nextVersion,
  normalizePolicy,
  normalizeRuleInput,
  normalizeTaxonomyName,
  promoteVersion,
  pruneVersions,
  RESOLVED_RETENTION,
  sameEditable,
  summaryFromBody,
  toRuleView,
  usageOfRule,
  type RetentionPolicy,
} from './rules.ts'

export interface RulekitEngineOptions {
  now?: () => number
  newId?: () => string
  retention?: RetentionPolicy
  backupKeep?: number
}

export interface MutationOutcome {
  message: string
  write: WriteFeedback
}

export interface AgentsSaveOutcome {
  message: string
  write: WriteFeedback
  document: AgentsDocument
}

type RuleMutation = { table: 'rules'; id: string; value: RuleRecord | null }
type CategoryMutation = { table: 'categories'; id: string; value: CategoryRecord | null }
type TagMutation = { table: 'tags'; id: string; value: TagRecord | null }
type TargetMutation = { table: 'targets'; id: string; value: TargetRecord | null }
type StoreMutation = RuleMutation | CategoryMutation | TagMutation | TargetMutation

interface Maps {
  rules: Map<string, RuleRecord>
  categories: Map<string, CategoryRecord>
  tags: Map<string, TagRecord>
  targets: Map<string, TargetRecord>
}

interface WritePlan {
  target: TargetRecord
  snapshot: FileSnapshot
  desired: string
}

interface WrittenPlan extends WritePlan {
  current: FileSnapshot
}

function materializedItems(
  target: Pick<TargetRecord, 'id' | 'kind' | 'members'> | undefined,
  rules: ReadonlyMap<string, RuleRecord>,
  targets: ReadonlyMap<string, TargetRecord>,
): RuleRecord[] {
  return materializedIds(target, rules, targets)
    .map((id) => rules.get(id))
    .filter((rule): rule is RuleRecord => rule !== undefined)
}

function outputSignature(rules: readonly RuleRecord[]): string {
  return JSON.stringify(rules.map((rule) => [rule.id, rule.title, rule.body]))
}

function asDomainError(error: unknown, fallbackCode: 'STORAGE_FAILED' | 'INTERNAL' = 'STORAGE_FAILED'): DomainError {
  if (error instanceof DomainError) return error
  return new DomainError(fallbackCode, `操作失败：${errorText(error)}`)
}

export class RulekitEngine {
  readonly store: RulekitStore
  readonly port: WritebackPort
  readonly retention: RetentionPolicy
  readonly backupKeep: number
  private readonly nowFn: () => number
  private readonly newIdFn: () => string
  private queue: Promise<void> = Promise.resolve()
  private lastWrite: WriteFeedback | null = null

  constructor(store: RulekitStore, port: WritebackPort, options: RulekitEngineOptions = {}) {
    this.store = store
    this.port = port
    this.nowFn = options.now ?? (() => Date.now())
    this.newIdFn = options.newId ?? (() => randomUUID())
    this.retention = normalizePolicy(options.retention ?? RESOLVED_RETENTION)
    this.backupKeep = Math.max(1, Math.trunc(options.backupKeep ?? DEFAULT_BACKUP_KEEP))
  }

  private now(): number {
    return this.nowFn()
  }

  private iso(ms = this.now()): string {
    return new Date(ms).toISOString()
  }

  private newId(): string {
    return this.newIdFn()
  }

  private async exclusive<T>(run: () => Promise<T>): Promise<T> {
    const result = this.queue.then(run, run)
    this.queue = result.then(() => undefined, () => undefined)
    return result
  }

  private loadMaps(): Maps {
    return {
      rules: new Map(this.store.listRules().map((item) => [item.id, item])),
      categories: new Map(this.store.listCategories().map((item) => [item.id, item])),
      tags: new Map(this.store.listTags().map((item) => [item.id, item])),
      targets: new Map(this.store.listTargets().map((item) => [item.id, item])),
    }
  }

  private afterMaps(before: Maps, mutations: readonly StoreMutation[]): Maps {
    const after: Maps = {
      rules: new Map(before.rules),
      categories: new Map(before.categories),
      tags: new Map(before.tags),
      targets: new Map(before.targets),
    }
    for (const mutation of mutations) {
      const table = after[mutation.table] as Map<string, unknown>
      if (mutation.value === null) table.delete(mutation.id)
      else table.set(mutation.id, mutation.value)
    }
    return after
  }

  private async putMutation(mutation: StoreMutation): Promise<void> {
    if (mutation.table === 'rules') {
      if (mutation.value === null) await this.store.deleteRule(mutation.id)
      else await this.store.putRule(mutation.value)
    } else if (mutation.table === 'categories') {
      if (mutation.value === null) await this.store.deleteCategory(mutation.id)
      else await this.store.putCategory(mutation.value)
    } else if (mutation.table === 'tags') {
      if (mutation.value === null) await this.store.deleteTag(mutation.id)
      else await this.store.putTag(mutation.value)
    } else {
      if (mutation.value === null) await this.store.deleteTarget(mutation.id)
      else await this.store.putTarget(mutation.value)
    }
  }

  private async rollbackStore(applied: readonly StoreMutation[], before: Maps): Promise<string[]> {
    const problems: string[] = []
    for (const mutation of [...applied].reverse()) {
      const previous = (before[mutation.table] as Map<string, unknown>).get(mutation.id)
      const restore = { table: mutation.table, id: mutation.id, value: previous ?? null } as StoreMutation
      try {
        await this.putMutation(restore)
      } catch (error) {
        problems.push(`恢复 ${mutation.table}/${mutation.id} 失败：${errorText(error)}`)
      }
    }
    return problems
  }

  private async restoreWrittenFiles(written: readonly WrittenPlan[]): Promise<string[]> {
    const problems: string[] = []
    for (const plan of [...written].reverse()) {
      try {
        if (plan.snapshot.exists && plan.snapshot.text !== null) {
          await this.port.write(plan.target, plan.snapshot.text, plan.current)
        } else {
          await this.port.remove(plan.target, plan.current)
        }
      } catch (error) {
        problems.push(`恢复 ${plan.target.path} 失败：${errorText(error)}`)
      }
    }
    return problems
  }

  private async commit(mutations: readonly StoreMutation[], successMessage: string): Promise<MutationOutcome> {
    if (mutations.length === 0) {
      return { message: successMessage, write: { status: 'unchanged', at: this.iso() } }
    }
    const before = this.loadMaps()
    const after = this.afterMaps(before, mutations)
    const targetIds = new Set([...before.targets.keys(), ...after.targets.keys()])
    const plans: WritePlan[] = []

    // Preflight every affected target before touching durable state.
    let preflightingTargetId: string | null = null
    try {
      for (const targetId of targetIds) {
        preflightingTargetId = targetId
        const beforeTarget = before.targets.get(targetId)
        const afterTarget = after.targets.get(targetId)
        const fileTarget = afterTarget ?? beforeTarget
        if (fileTarget === undefined) continue
        const beforeItems = materializedItems(beforeTarget, before.rules, before.targets)
        const afterItems = afterTarget === undefined ? [] : materializedItems(afterTarget, after.rules, after.targets)
        if (outputSignature(beforeItems) === outputSignature(afterItems)) continue
        const snapshot = await this.port.preflight(fileTarget)
        const desired = mergeManagedBlock(snapshot.text, afterItems)
        if (desired === snapshot.text || desired === null) continue
        plans.push({ target: fileTarget, snapshot, desired })
      }
    } catch (error) {
      const failure = asDomainError(error)
      this.lastWrite = {
        status: 'failed',
        at: this.iso(),
        message: failure.message,
        ...(preflightingTargetId === null ? {} : { targetIds: [preflightingTargetId] }),
      }
      throw failure
    }

    const applied: StoreMutation[] = []
    try {
      for (const mutation of mutations) {
        await this.putMutation(mutation)
        applied.push(mutation)
      }
    } catch (error) {
      const rollbackProblems = await this.rollbackStore(applied, before)
      const failure = asDomainError(error)
      this.lastWrite = { status: 'failed', at: this.iso(), message: failure.message, targetIds: plans.map((plan) => plan.target.id) }
      if (rollbackProblems.length > 0) {
        throw new DomainError(failure.code, `${failure.message}；回滚未完全成功：${rollbackProblems.join('；')}`, failure.details)
      }
      throw failure
    }

    const written: WrittenPlan[] = []
    try {
      for (const plan of plans) {
        await this.port.backup(plan.target, plan.snapshot)
        const current = await this.port.write(plan.target, plan.desired, plan.snapshot)
        written.push({ ...plan, current })
      }
    } catch (error) {
      const failure = asDomainError(error, 'INTERNAL')
      const fileProblems = await this.restoreWrittenFiles(written)
      const storeProblems = await this.rollbackStore(applied, before)
      const problems = [...fileProblems, ...storeProblems]
      this.lastWrite = { status: 'failed', at: this.iso(), message: failure.message, targetIds: plans.map((plan) => plan.target.id) }
      if (problems.length > 0) {
        throw new DomainError(
          failure.code,
          `${failure.message}；自动回滚未完全成功，打开面板时将重新对账：${problems.join('；')}`,
          { ...failure.details, rollbackProblems: problems },
        )
      }
      throw failure
    }

    const write: WriteFeedback = written.length > 0
      ? { status: 'written', at: this.iso(), message: successMessage, targetIds: written.map((plan) => plan.target.id) }
      : { status: 'unchanged', at: this.iso(), message: successMessage }
    this.lastWrite = write
    return { message: successMessage, write }
  }

  async createRule(input: Partial<CreateRuleInput>): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const before = this.loadMaps()
      const normalized = normalizeRuleInput(input, [...before.categories.values()], [...before.tags.values()])
      const status = input.status ?? 'active'
      if (status !== 'active' && status !== 'disabled' && status !== 'archived') {
        throw new DomainError('VALIDATION', '规则状态无效。')
      }
      const nowMs = this.now()
      const now = this.iso(nowMs)
      const rule: RuleRecord = {
        id: this.newId(),
        ...normalized,
        status,
        statusBeforeDelete: null,
        createdAt: now,
        updatedAt: now,
        revision: 1,
        versions: [{
          id: this.newId(),
          seq: 1,
          createdAt: now,
          reason: 'create',
          ...normalized,
          tagIds: [...normalized.tagIds],
        }],
      }
      return this.commit([{ table: 'rules', id: rule.id, value: rule }], `已创建规则「${rule.title}」。`)
    })
  }

  async saveRule(id: string, input: Partial<RuleInput>, expectedRevision?: number): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const before = this.loadMaps()
      const current = before.rules.get(id)
      if (current === undefined) throw new DomainError('NOT_FOUND', '这条规则不存在，可能已被删除。')
      if (current.status === 'deleted') throw new DomainError('CONFLICT', '已删除的规则不能直接编辑，请先恢复。')
      if (expectedRevision !== undefined && current.revision !== expectedRevision) {
        throw new DomainError('STALE_REVISION', '规则已被其他操作更新，请重新载入后再保存。', { currentRevision: current.revision })
      }
      const normalized = normalizeRuleInput(input, [...before.categories.values()], [...before.tags.values()])
      if (sameEditable(current, normalized)) {
        return { message: '没有实际修改，未生成新版本。', write: { status: 'unchanged', at: this.iso() } }
      }
      const nowMs = this.now()
      const now = this.iso(nowMs)
      const existing = [...current.versions].sort((a, b) => b.seq - a.seq).find((version) => sameEditable(version, normalized))
      if (existing !== undefined) {
        const next: RuleRecord = {
          ...current,
          ...normalized,
          tagIds: [...normalized.tagIds],
          updatedAt: now,
          revision: current.revision + 1,
          versions: pruneVersions(promoteVersion(current.versions, existing.id, { createdAt: now, reason: 'save' }), nowMs, this.retention),
        }
        return this.commit([{ table: 'rules', id, value: next }], `已保存规则「${next.title}」，相同内容的历史版本已提升为最新。`)
      }
      const version = nextVersion(current, normalized, { id: this.newId(), createdAt: now, reason: 'save' })
      const next: RuleRecord = {
        ...current,
        ...normalized,
        tagIds: [...normalized.tagIds],
        updatedAt: now,
        revision: current.revision + 1,
        versions: pruneVersions([...current.versions, version], nowMs, this.retention),
      }
      return this.commit([{ table: 'rules', id, value: next }], `已保存规则「${next.title}」。`)
    })
  }

  async setRuleStatus(id: string, status: PersistedRuleStatus, expectedRevision?: number): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const current = this.store.getRule(id)
      if (current === undefined) throw new DomainError('NOT_FOUND', '这条规则不存在，可能已被删除。')
      if (current.status === 'deleted') throw new DomainError('CONFLICT', '已删除的规则请使用恢复操作。')
      if (status !== 'active' && status !== 'disabled' && status !== 'archived') {
        throw new DomainError('VALIDATION', '规则状态无效。')
      }
      if (expectedRevision !== undefined && current.revision !== expectedRevision) {
        throw new DomainError('STALE_REVISION', '规则已被其他操作更新，请刷新后重试。', { currentRevision: current.revision })
      }
      if (current.status === status) return { message: '规则状态没有变化。', write: { status: 'unchanged', at: this.iso() } }
      const now = this.iso()
      const next: RuleRecord = { ...current, status, updatedAt: now, revision: current.revision + 1 }
      const label: Record<PersistedRuleStatus, string> = { active: '启用', disabled: '停用', archived: '归档' }
      return this.commit([{ table: 'rules', id, value: next }], `已将规则「${next.title}」设为${label[status]}。`)
    })
  }

  async deleteRule(id: string, expectedRevision?: number): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const current = this.store.getRule(id)
      if (current === undefined) throw new DomainError('NOT_FOUND', '这条规则不存在。')
      if (current.status === 'deleted') throw new DomainError('CONFLICT', '这条规则已经在「已删除」中。')
      if (expectedRevision !== undefined && current.revision !== expectedRevision) {
        throw new DomainError('STALE_REVISION', '规则已被其他操作更新，请刷新后重试。', { currentRevision: current.revision })
      }
      const now = this.iso()
      const next: RuleRecord = {
        ...current,
        status: 'deleted',
        statusBeforeDelete: current.status,
        updatedAt: now,
        revision: current.revision + 1,
      }
      return this.commit([{ table: 'rules', id, value: next }], `已将规则「${next.title}」移入「已删除」，成员关系已保留。`)
    })
  }

  async restoreDeletedRule(id: string): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const current = this.store.getRule(id)
      if (current === undefined) throw new DomainError('NOT_FOUND', '这条规则不存在。')
      if (current.status !== 'deleted') throw new DomainError('CONFLICT', '这条规则当前不在「已删除」中。')
      const now = this.iso()
      const restoredStatus = current.statusBeforeDelete ?? 'disabled'
      const draft: RuleRecord = { ...current, status: restoredStatus, statusBeforeDelete: null, updatedAt: now, revision: current.revision + 1 }
      return this.commit([{ table: 'rules', id, value: draft }], `已恢复规则「${draft.title}」。`)
    })
  }

  async restoreVersion(id: string, versionId: string): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const current = this.store.getRule(id)
      if (current === undefined) throw new DomainError('NOT_FOUND', '这条规则不存在。')
      if (current.status === 'deleted') throw new DomainError('CONFLICT', '请先从「已删除」恢复这条规则，再恢复历史版本。')
      const version = current.versions.find((item) => item.id === versionId)
      if (version === undefined) throw new DomainError('NOT_FOUND', '所选历史版本不存在或已被清理。')
      const categoryExists = version.categoryId !== null && this.store.getCategory(version.categoryId) !== undefined
      const tagIds = version.tagIds.filter((tagId) => this.store.getTag(tagId) !== undefined)
      const snapshot = {
        title: version.title,
        body: version.body,
        categoryId: categoryExists ? version.categoryId : null,
        tagIds,
      }
      const nowMs = this.now()
      const now = this.iso(nowMs)
      if (sameEditable(current, snapshot)) {
        return { message: '当前内容已与所选版本一致，未生成新版本。', write: { status: 'unchanged', at: now } }
      }
      const matching = [...current.versions].sort((a, b) => b.seq - a.seq).find((item) => sameEditable(item, snapshot))
      let versions: RuleVersion[]
      if (matching !== undefined) {
        versions = promoteVersion(current.versions, matching.id, { createdAt: now, reason: 'restore' })
      } else {
        versions = [...current.versions, nextVersion(current, snapshot, {
          id: this.newId(),
          createdAt: now,
          reason: 'restore',
          restoredFromVersionId: versionId,
        })]
      }
      const next: RuleRecord = {
        ...current,
        ...snapshot,
        updatedAt: now,
        revision: current.revision + 1,
        versions: pruneVersions(versions, nowMs, this.retention),
      }
      const message = matching !== undefined
        ? `已将规则「${next.title}」恢复到第 ${version.seq} 版的内容，并将该版本提升为最新。`
        : `已将规则「${next.title}」恢复到第 ${version.seq} 版，并生成新版本。`
      return this.commit([{ table: 'rules', id, value: next }], message)
    })
  }

  async createCategory(rawName: unknown): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const categories = this.store.listCategories()
      const name = normalizeTaxonomyName(rawName, '分类')
      if (categories.some((item) => nameKey(item.name) === nameKey(name))) {
        throw new DomainError('CONFLICT', `分类「${name}」已存在。`)
      }
      const record: CategoryRecord = {
        id: this.newId(),
        name,
        order: categories.reduce((max, item) => Math.max(max, item.order), -1) + 1,
      }
      return this.commit([{ table: 'categories', id: record.id, value: record }], `已创建分类「${name}」。`)
    })
  }

  async renameCategory(id: string, rawName: unknown): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const current = this.store.getCategory(id)
      if (current === undefined) throw new DomainError('NOT_FOUND', '分类不存在。')
      const name = normalizeTaxonomyName(rawName, '分类')
      if (this.store.listCategories().some((item) => item.id !== id && nameKey(item.name) === nameKey(name))) {
        throw new DomainError('CONFLICT', `分类「${name}」已存在。`)
      }
      if (current.name === name) return { message: '分类名称没有变化。', write: { status: 'unchanged', at: this.iso() } }
      return this.commit([{ table: 'categories', id, value: { ...current, name } }], `已将分类重命名为「${name}」。`)
    })
  }

  async deleteCategory(id: string): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const category = this.store.getCategory(id)
      if (category === undefined) throw new DomainError('NOT_FOUND', '分类不存在。')
      const now = this.iso()
      const mutations: StoreMutation[] = [{ table: 'categories', id, value: null }]
      for (const rule of this.store.listRules()) {
        if (rule.categoryId !== id) continue
        mutations.push({
          table: 'rules',
          id: rule.id,
          value: { ...rule, categoryId: null, updatedAt: now, revision: rule.revision + 1 },
        })
      }
      return this.commit(mutations, `已删除分类「${category.name}」，相关规则归为未分类。`)
    })
  }

  async createTag(rawName: unknown): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const tags = this.store.listTags()
      const name = normalizeTaxonomyName(rawName, '标签')
      if (tags.some((item) => nameKey(item.name) === nameKey(name))) {
        throw new DomainError('CONFLICT', `标签「${name}」已存在。`)
      }
      const record: TagRecord = {
        id: this.newId(),
        name,
        order: tags.reduce((max, item) => Math.max(max, item.order), -1) + 1,
      }
      return this.commit([{ table: 'tags', id: record.id, value: record }], `已创建标签「${name}」。`)
    })
  }

  async renameTag(id: string, rawName: unknown): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const current = this.store.getTag(id)
      if (current === undefined) throw new DomainError('NOT_FOUND', '标签不存在。')
      const name = normalizeTaxonomyName(rawName, '标签')
      if (this.store.listTags().some((item) => item.id !== id && nameKey(item.name) === nameKey(name))) {
        throw new DomainError('CONFLICT', `标签「${name}」已存在。`)
      }
      if (current.name === name) return { message: '标签名称没有变化。', write: { status: 'unchanged', at: this.iso() } }
      return this.commit([{ table: 'tags', id, value: { ...current, name } }], `已将标签重命名为「${name}」。`)
    })
  }

  async deleteTag(id: string): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const tag = this.store.getTag(id)
      if (tag === undefined) throw new DomainError('NOT_FOUND', '标签不存在。')
      const now = this.iso()
      const mutations: StoreMutation[] = [{ table: 'tags', id, value: null }]
      for (const rule of this.store.listRules()) {
        if (!rule.tagIds.includes(id)) continue
        mutations.push({
          table: 'rules',
          id: rule.id,
          value: { ...rule, tagIds: rule.tagIds.filter((item) => item !== id), updatedAt: now, revision: rule.revision + 1 },
        })
      }
      return this.commit(mutations, `已删除标签「${tag.name}」并从相关规则中移除。`)
    })
  }

  private storedTargetRecord(view: TargetView, existing: TargetRecord | undefined): TargetRecord {
    if (existing !== undefined) return existing
    return {
      id: view.id,
      kind: view.kind,
      path: view.path,
      workspacePath: view.workspacePath,
      members: [],
      revision: 0,
      updatedAt: this.iso(0),
    }
  }

  async addMember(
    target: TargetView,
    ruleId: string,
    expectedTargetRevision?: number,
    writeEnabled = true,
    options: { restore?: boolean; position?: number } = {},
  ): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const before = this.loadMaps()
      const rule = before.rules.get(ruleId)
      if (rule === undefined) throw new DomainError('NOT_FOUND', '要加入的规则不存在。')
      const restoring = options.restore === true
      if (!restoring && rule.status !== 'active') throw new DomainError('CONFLICT', '只有启用中的规则可以加入目标。')
      if (!target.available) throw new DomainError('TARGET_UNAVAILABLE', target.unavailableReason || '目标当前不可用。')
      const existing = before.targets.get(target.id)
      const revision = existing?.revision ?? 0
      if (expectedTargetRevision !== undefined && expectedTargetRevision !== revision) {
        throw new DomainError('STALE_REVISION', '目标组合已被其他操作更新，请刷新后重试。', { currentRevision: revision })
      }
      if (existing?.members.some((member) => member.ruleId === ruleId)) {
        throw new DomainError('CONFLICT', '这条规则已在当前目标的预备生效区中。')
      }
      if (!restoring && target.kind === 'workspace_file' && globalEffectiveMembers(before.rules, before.targets).includes(ruleId)) {
        throw new DomainError('CONFLICT', '这条规则已由全局目标继承，不需要重复加入。')
      }
      const now = this.iso()
      const base = this.storedTargetRecord(target, existing)
      const members = [...base.members]
      const entry = { ruleId, writeEnabled, addedAt: now }
      if (restoring) {
        // Undo of a removal is an exact inverse: restore the original slot
        // (and allow a member whose rule is currently inactive) so neither the
        // managed-block order nor a disabled/archived membership is lost.
        const at = Math.max(0, Math.min(members.length, Math.trunc(options.position ?? members.length)))
        members.splice(at, 0, entry)
      } else {
        members.push(entry)
      }
      const next: TargetRecord = {
        ...base,
        members,
        revision: revision + 1,
        updatedAt: now,
      }
      return this.commit(
        [{ table: 'targets', id: target.id, value: next }],
        restoring
          ? `已恢复规则「${rule.title}」的成员关系。`
          : writeEnabled ? `已加入规则「${rule.title}」。` : `已加入规则「${rule.title}」（暂停写回）。`,
      )
    })
  }

  async toggleMember(targetId: string, ruleId: string, writeEnabled: boolean, expectedTargetRevision?: number): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const existing = this.store.getTarget(targetId)
      if (existing === undefined) throw new DomainError('NOT_FOUND', '目标组合不存在。')
      if (expectedTargetRevision !== undefined && existing.revision !== expectedTargetRevision) {
        throw new DomainError('STALE_REVISION', '目标组合已被其他操作更新，请刷新后重试。', { currentRevision: existing.revision })
      }
      const member = existing.members.find((item) => item.ruleId === ruleId)
      if (member === undefined) throw new DomainError('NOT_FOUND', '这条规则不在当前目标的预备生效区中。')
      if (member.writeEnabled === writeEnabled) return { message: '写回开关没有变化。', write: { status: 'unchanged', at: this.iso() } }
      const rule = this.store.getRule(ruleId)
      const now = this.iso()
      const next: TargetRecord = {
        ...existing,
        members: existing.members.map((item) => item.ruleId === ruleId ? { ...item, writeEnabled } : item),
        revision: existing.revision + 1,
        updatedAt: now,
      }
      const title = rule?.title ?? '规则'
      return this.commit(
        [{ table: 'targets', id: targetId, value: next }],
        writeEnabled ? `已开启规则「${title}」的写回。` : `已暂停规则「${title}」，成员关系保留。`,
      )
    })
  }

  async removeMember(targetId: string, ruleId: string, expectedTargetRevision?: number): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const existing = this.store.getTarget(targetId)
      if (existing === undefined) throw new DomainError('NOT_FOUND', '目标组合不存在。')
      if (expectedTargetRevision !== undefined && existing.revision !== expectedTargetRevision) {
        throw new DomainError('STALE_REVISION', '目标组合已被其他操作更新，请刷新后重试。', { currentRevision: existing.revision })
      }
      if (!existing.members.some((item) => item.ruleId === ruleId)) {
        throw new DomainError('NOT_FOUND', '这条规则不在当前目标的预备生效区中。')
      }
      const rule = this.store.getRule(ruleId)
      const now = this.iso()
      const next: TargetRecord = {
        ...existing,
        members: existing.members.filter((item) => item.ruleId !== ruleId),
        revision: existing.revision + 1,
        updatedAt: now,
      }
      return this.commit([{ table: 'targets', id: targetId, value: next }], `已移除规则「${rule?.title ?? '规则'}」。`)
    })
  }

  /**
   * Reorder the listed members over the slots they currently occupy. The
   * list may be a subset (for example visible local members while redundant
   * ones stay shadowed); unlisted members keep their positions unchanged.
   */
  async reorderMembers(targetId: string, rawOrder: unknown, expectedTargetRevision?: number): Promise<MutationOutcome> {
    return this.exclusive(async () => {
      const existing = this.store.getTarget(targetId)
      if (existing === undefined) throw new DomainError('NOT_FOUND', '目标组合不存在。')
      if (expectedTargetRevision !== undefined && existing.revision !== expectedTargetRevision) {
        throw new DomainError('STALE_REVISION', '目标组合已被其他操作更新，请刷新后重试。', { currentRevision: existing.revision })
      }
      if (!Array.isArray(rawOrder) || rawOrder.some((id) => typeof id !== 'string')) {
        throw new DomainError('VALIDATION', '规则顺序格式无效。')
      }
      const order = rawOrder as string[]
      const byId = new Map(existing.members.map((item) => [item.ruleId, item]))
      if (new Set(order).size !== order.length || order.some((id) => !byId.has(id))) {
        throw new DomainError('VALIDATION', '成员顺序与当前目标不一致，请刷新后重试。')
      }
      const listed = new Set(order)
      let cursor = 0
      const members = existing.members.map((item) => listed.has(item.ruleId) ? byId.get(order[cursor++]!)! : item)
      if (members.every((item, index) => item === existing.members[index])) {
        return { message: '规则顺序没有变化。', write: { status: 'unchanged', at: this.iso() } }
      }
      const now = this.iso()
      const next: TargetRecord = { ...existing, members, revision: existing.revision + 1, updatedAt: now }
      return this.commit([{ table: 'targets', id: targetId, value: next }], '已调整规则顺序。')
    })
  }

  async preview(target: TargetView): Promise<TargetPreview> {
    const maps = this.loadMaps()
    const stored = maps.targets.get(target.id)
    const pseudo = stored ?? this.storedTargetRecord(target, undefined)
    const items = materializedItems(stored, maps.rules, maps.targets)
    const idealBlock = renderManagedBlock(items)
    const empty: TargetPreview = {
      targetId: target.id,
      path: target.path,
      available: target.available,
      exists: false,
      currentText: null,
      idealBlock,
      proposedText: idealBlock,
      inSync: false,
      ...(target.available ? {} : { markerError: target.unavailableReason }),
    }
    if (!target.available) return empty
    let snapshot: FileSnapshot
    try {
      snapshot = await this.port.preflight(pseudo)
    } catch (error) {
      return {
        ...empty,
        available: false,
        markerError: error instanceof DomainError ? error.message : errorText(error),
      }
    }
    try {
      const desired = mergeManagedBlock(snapshot.text, items)
      return {
        targetId: target.id,
        path: target.path,
        available: true,
        exists: snapshot.exists,
        currentText: snapshot.text,
        idealBlock,
        proposedText: desired ?? idealBlock,
        inSync: desired === snapshot.text,
      }
    } catch (error) {
      if (error instanceof DomainError && error.code === 'MARKER_INVALID') {
        return {
          ...empty,
          available: true,
          exists: snapshot.exists,
          currentText: snapshot.text,
          proposedText: snapshot.text ?? idealBlock,
          markerError: error.message,
        }
      }
      return {
        ...empty,
        available: false,
        markerError: error instanceof DomainError ? error.message : errorText(error),
      }
    }
  }

  private targetRecordFor(target: TargetView): TargetRecord {
    if (!target.available) {
      throw new DomainError('TARGET_UNAVAILABLE', target.unavailableReason || '目标当前不可用。')
    }
    return this.storedTargetRecord(target, this.store.getTarget(target.id))
  }

  async readAgentsDocument(target: TargetView): Promise<AgentsDocument> {
    return this.exclusive(async () => {
      const record = this.targetRecordFor(target)
      const snapshot = await this.port.preflight(record)
      return toAgentsDocument(target.id, target.path, snapshot)
    })
  }

  async saveAgentsDocument(
    target: TargetView,
    input: { text: string; expectedVersion: string | null; confirmBlockChange?: boolean },
  ): Promise<AgentsSaveOutcome> {
    if (typeof input.text !== 'string') throw new DomainError('VALIDATION', 'AGENTS.md 内容必须是文本。')
    if (input.expectedVersion !== null && typeof input.expectedVersion !== 'string') {
      throw new DomainError('BAD_REQUEST', 'expectedVersion 必须是文本或 null。')
    }
    return this.exclusive(async () => {
      const record = this.targetRecordFor(target)
      const snapshot = await this.port.preflight(record)
      if (snapshot.version !== input.expectedVersion) {
        throw new DomainError('WRITE_CONFLICT', 'AGENTS.md 已被其他程序修改，未覆盖当前文件。请重新载入后再保存。')
      }
      const oldRaw = snapshot.text ?? ''
      const style = snapshot.exists ? agentsStyleOf(oldRaw) : { bom: false, eol: 'lf' as const }
      const nextText = serializeAgentsText(input.text, style)
      const changed = snapshot.exists ? nextText !== oldRaw : nextText !== ''
      if (!changed) {
        return {
          message: '没有实际修改，未写入 AGENTS.md。',
          write: { status: 'unchanged', at: this.iso() },
          document: toAgentsDocument(target.id, target.path, snapshot),
        }
      }
      if (input.confirmBlockChange !== true && wouldModifyManagedBlock(oldRaw, nextText)) {
        throw new DomainError(
          'BLOCK_CONFIRM_REQUIRED',
          '保存会改动 dsh-rulekit 托管区块或其标记。确认后仍会保存；下次规则写回可能覆盖手工改动的托管区块内容。',
        )
      }
      if (snapshot.exists) await this.port.backup(record, snapshot)
      const written = await this.port.write(record, nextText, snapshot)
      const message = snapshot.exists ? '已保存 AGENTS.md，原文已备份。' : '已新建 AGENTS.md。'
      return {
        message,
        write: { status: 'written', at: this.iso(), message, targetIds: [target.id] },
        document: toAgentsDocument(target.id, target.path, written),
      }
    })
  }

  async parseAgentsDocument(
    target: TargetView,
    expectedVersion: string | null,
  ): Promise<{ document: AgentsDocument; parse: AgentsParseResult }> {
    if (expectedVersion !== null && typeof expectedVersion !== 'string') {
      throw new DomainError('BAD_REQUEST', 'expectedVersion 必须是文本或 null。')
    }
    return this.exclusive(async () => {
      const record = this.targetRecordFor(target)
      const snapshot = await this.port.preflight(record)
      if (snapshot.version !== expectedVersion) {
        throw new DomainError('WRITE_CONFLICT', 'AGENTS.md 已被其他程序修改，请重新载入或重新拆解。')
      }
      const document = toAgentsDocument(target.id, target.path, snapshot)
      const parse = parseAgentsText(document.text)
      return { document, parse }
    })
  }

  async copyAgentsRules(
    target: TargetView,
    expectedVersion: string | null,
    rawCards: unknown,
  ): Promise<AgentsCopyOutcome> {
    if (expectedVersion !== null && typeof expectedVersion !== 'string') {
      throw new DomainError('BAD_REQUEST', 'expectedVersion 必须是文本或 null。')
    }
    if (!Array.isArray(rawCards) || rawCards.length === 0) {
      throw new DomainError('VALIDATION', '没有可复制的规则。')
    }
    return this.exclusive(async () => {
      const record = this.targetRecordFor(target)
      const snapshot = await this.port.preflight(record)
      if (snapshot.version !== expectedVersion) {
        throw new DomainError('WRITE_CONFLICT', 'AGENTS.md 已被其他程序修改，请重新载入或重新拆解后再复制。')
      }
      const before = this.loadMaps()
      const categories = [...before.categories.values()]
      const tags = [...before.tags.values()]
      const seen = new Set([...before.rules.values()].map((rule) => `${rule.title}\u0000${rule.body}`))
      const accepted: RuleInput[] = []
      const skippedTitles: string[] = []
      for (let index = 0; index < rawCards.length; index += 1) {
        const raw = rawCards[index]
        if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
          throw new DomainError('VALIDATION', `第 ${index + 1} 张卡片格式无效。`)
        }
        const card = raw as Partial<AgentsCopyCard>
        let normalized: RuleInput
        try {
          normalized = normalizeRuleInput({
            title: card.title,
            body: card.body,
            categoryId: card.categoryId ?? null,
            tagIds: card.tagIds ?? [],
          }, categories, tags)
        } catch (error) {
          if (error instanceof DomainError) {
            throw new DomainError(error.code, `第 ${index + 1} 张卡片：${error.message}`)
          }
          throw error
        }
        const key = `${normalized.title}\u0000${normalized.body}`
        if (seen.has(key)) {
          skippedTitles.push(normalized.title)
          continue
        }
        seen.add(key)
        accepted.push(normalized)
      }
      if (accepted.length === 0) {
        const skippedCount = skippedTitles.length
        return {
          message: `未复制新规则：${skippedCount} 条内容与规则库已有规则相同。`,
          write: { status: 'unchanged', at: this.iso() },
          createdCount: 0,
          skippedCount,
          skippedTitles,
          ruleIds: [],
        }
      }
      const nowMs = this.now()
      const now = this.iso(nowMs)
      const mutations: RuleMutation[] = []
      const ruleIds: string[] = []
      for (const normalized of accepted) {
        const id = this.newId()
        const rule: RuleRecord = {
          id,
          ...normalized,
          tagIds: [...normalized.tagIds],
          status: 'active',
          statusBeforeDelete: null,
          createdAt: now,
          updatedAt: now,
          revision: 1,
          versions: [{
            id: this.newId(),
            seq: 1,
            createdAt: now,
            reason: 'create',
            ...normalized,
            tagIds: [...normalized.tagIds],
          }],
        }
        ruleIds.push(id)
        mutations.push({ table: 'rules', id, value: rule })
      }
      const skippedCount = skippedTitles.length
      const skippedNote = skippedCount > 0 ? `（跳过 ${skippedCount} 条重复）` : ''
      const message = `已复制 ${accepted.length} 条规则到规则库${skippedNote}，原 AGENTS.md 未改动。`
      const outcome = await this.commit(mutations, message)
      return {
        message: outcome.message,
        write: outcome.write,
        createdCount: accepted.length,
        skippedCount,
        skippedTitles,
        ruleIds,
      }
    })
  }

  /**
   * Repair drift or finish a materialization interrupted after durable state
   * was committed. Never changes rule data and never writes outside our block.
   */
  async reconcile(views: readonly TargetView[]): Promise<{ repaired: string[]; issues: Array<{ targetId: string; message: string }> }> {
    return this.exclusive(async () => {
      const maps = this.loadMaps()
      const repaired: string[] = []
      const issues: Array<{ targetId: string; message: string }> = []
      for (const rule of maps.rules.values()) {
        const versions = compactVersions(rule.versions)
        if (versions.length === rule.versions.length) continue
        try {
          const compacted: RuleRecord = { ...rule, versions }
          await this.store.putRule(compacted)
          maps.rules.set(rule.id, compacted)
        } catch (error) {
          issues.push({ targetId: `rule:${rule.id}`, message: `版本去重失败：${errorText(error)}` })
        }
      }
      for (const view of views) {
        const stored = maps.targets.get(view.id)
        if (stored === undefined) continue
        const items = materializedItems(stored, maps.rules, maps.targets)
        try {
          const snapshot = await this.port.preflight(stored)
          const desired = mergeManagedBlock(snapshot.text, items)
          if (desired === snapshot.text || desired === null) continue
          await this.port.backup(stored, snapshot)
          await this.port.write(stored, desired, snapshot)
          repaired.push(stored.id)
        } catch (error) {
          issues.push({ targetId: view.id, message: error instanceof DomainError ? error.message : errorText(error) })
        }
      }
      if (repaired.length > 0) {
        this.lastWrite = {
          status: 'written',
          at: this.iso(),
          message: `已对账并修复 ${repaired.length} 个目标文件。`,
          targetIds: repaired,
        }
      }
      if (issues.length > 0) {
        this.lastWrite = {
          status: 'failed',
          at: this.iso(),
          message: `对账未完成：${issues.map((issue) => `${issue.targetId}（${issue.message}）`).join('；')}`,
          targetIds: issues.map((issue) => issue.targetId),
        }
      }
      return { repaired, issues }
    })
  }

  ruleDetail(id: string): RuleDetail {
    const rule = this.store.getRule(id)
    if (rule === undefined) throw new DomainError('NOT_FOUND', '这条规则不存在。')
    const maps = this.loadMaps()
    const usage = usageOfRule(id, maps.targets)
    return {
      rule,
      usedBy: usage.usedBy,
      inheritedBy: rule.status === 'active' ? usage.inheritedBy : [],
    }
  }

  candidateIdsFor(target: TargetView): string[] {
    const maps = this.loadMaps()
    return candidateRuleIds(maps.targets.get(target.id), maps.rules, maps.targets)
  }

  buildState(targetViews: TargetView[]): AppState {
    const retained = normalizePolicy(this.retention)
    return {
      rules: this.store.listRules()
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title))
        .map(toRuleView),
      categories: this.store.listCategories().sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
      tags: this.store.listTags().sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
      targets: targetViews,
      retention: { keep: retained.keep, hotHours: retained.hotHours, minKeep: retained.minKeep },
      backupKeep: this.backupKeep,
      lastWrite: this.lastWrite === null ? null : { ...this.lastWrite },
      storageReady: true,
    }
  }

  async close(): Promise<void> {
    await this.queue
    await this.store.close()
  }
}

export function summarizeRule(rule: Pick<RuleRecord, 'body'>): string {
  return summaryFromBody(rule.body)
}
