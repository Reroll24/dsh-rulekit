/*
 * Portions adapted from dsh-rules-commands 0.3.0
 * (commit 6947e5cda474c4af8d05ae62c07a206397a3e74f),
 * Copyright (c) 2026 dsh-rules-commands contributors.
 * Those portions remain under the MIT License; see LICENSE-MIT.
 */
import {
  BEGIN_MARKER,
  DEFAULT_RETENTION,
  END_MARKER,
  GLOBAL_TARGET_ID,
  RULE_BODY_MAX,
  RULE_TITLE_MAX,
} from '../../shared/constants.ts'
import { DomainError } from '../../shared/errors.ts'
import type {
  CategoryRecord,
  RuleInput,
  RuleRecord,
  RuleVersion,
  RuleView,
  TagRecord,
  TargetRecord,
} from '../../shared/types.ts'

export interface RetentionPolicy {
  keep: number
  hotHours: number
  minKeep: number
}

export const RESOLVED_RETENTION: RetentionPolicy = { ...DEFAULT_RETENTION }

export function normalizeTitle(value: unknown): string {
  if (typeof value !== 'string') throw new DomainError('VALIDATION', '规则标题不能为空。')
  const title = value.trim()
  if (title === '') throw new DomainError('VALIDATION', '规则标题不能为空。')
  if (/[\r\n]/u.test(title)) throw new DomainError('VALIDATION', '规则标题不能包含换行。')
  if (title.length > RULE_TITLE_MAX) {
    throw new DomainError('VALIDATION', `规则标题最多 ${RULE_TITLE_MAX} 个字符。`)
  }
  assertNoMarkers(title)
  return title
}

export function normalizeBody(value: unknown): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new DomainError('VALIDATION', '规则正文必须是文本。')
  const body = value.replace(/\r\n?/gu, '\n').trim()
  if (body.length > RULE_BODY_MAX) {
    throw new DomainError('VALIDATION', `规则正文最多 ${RULE_BODY_MAX} 个字符。`)
  }
  assertNoMarkers(body)
  return body
}

export function assertNoMarkers(value: string): void {
  if (value.includes(BEGIN_MARKER) || value.includes(END_MARKER)) {
    throw new DomainError('VALIDATION', '规则内容不能包含规则工具箱的托管区块标记。')
  }
}

export function normalizeTaxonomyName(value: unknown, label: string): string {
  if (typeof value !== 'string') throw new DomainError('VALIDATION', `${label}名称不能为空。`)
  const name = value.trim().replace(/\s+/gu, ' ')
  if (name === '') throw new DomainError('VALIDATION', `${label}名称不能为空。`)
  if (name.length > 40) throw new DomainError('VALIDATION', `${label}名称最多 40 个字符。`)
  return name
}

export function nameKey(name: string): string {
  return name.trim().toLocaleLowerCase()
}

export function normalizeRuleInput(
  input: Partial<RuleInput>,
  categories: readonly CategoryRecord[],
  tags: readonly TagRecord[],
): RuleInput {
  const title = normalizeTitle(input.title)
  const body = normalizeBody(input.body)
  let categoryId: string | null = null
  if (input.categoryId !== undefined && input.categoryId !== null && input.categoryId !== '') {
    if (typeof input.categoryId !== 'string' || !categories.some((item) => item.id === input.categoryId)) {
      throw new DomainError('VALIDATION', '所选分类不存在，请刷新后重试。')
    }
    categoryId = input.categoryId
  }
  const rawTags = input.tagIds ?? []
  if (!Array.isArray(rawTags)) throw new DomainError('VALIDATION', '标签列表格式无效。')
  const knownTags = new Set(tags.map((item) => item.id))
  const tagIds: string[] = []
  for (const value of rawTags) {
    if (typeof value !== 'string' || !knownTags.has(value)) {
      throw new DomainError('VALIDATION', '所选标签不存在，请刷新后重试。')
    }
    if (!tagIds.includes(value)) tagIds.push(value)
  }
  return { title, body, categoryId, tagIds }
}

export function sameEditable(a: Pick<RuleRecord, 'title' | 'body' | 'categoryId' | 'tagIds'>, b: RuleInput): boolean {
  return a.title === b.title
    && a.body === b.body
    && a.categoryId === b.categoryId
    && a.tagIds.length === b.tagIds.length
    && a.tagIds.every((value, index) => value === b.tagIds[index])
}

export function snapshotOf(rule: RuleRecord): Omit<RuleVersion, 'id' | 'seq' | 'createdAt' | 'reason' | 'restoredFromVersionId'> {
  return {
    title: rule.title,
    body: rule.body,
    categoryId: rule.categoryId,
    tagIds: [...rule.tagIds],
  }
}

export function nextVersion(
  rule: Pick<RuleRecord, 'versions'>,
  snapshot: Pick<RuleVersion, 'title' | 'body' | 'categoryId' | 'tagIds'>,
  meta: { id: string; createdAt: string; reason: RuleVersion['reason']; restoredFromVersionId?: string },
): RuleVersion {
  const seq = rule.versions.reduce((max, item) => Math.max(max, item.seq), 0) + 1
  return {
    id: meta.id,
    seq,
    createdAt: meta.createdAt,
    reason: meta.reason,
    title: snapshot.title,
    body: snapshot.body,
    categoryId: snapshot.categoryId,
    tagIds: [...snapshot.tagIds],
    ...(meta.restoredFromVersionId === undefined ? {} : { restoredFromVersionId: meta.restoredFromVersionId }),
  }
}

/**
 * Reuse an existing version that already has the content being saved or
 * restored: bump its sequence/time and action reason so it becomes the newest
 * entry instead of storing a duplicate snapshot.
 */
export function promoteVersion(
  versions: readonly RuleVersion[],
  versionId: string,
  meta: { createdAt: string; reason: RuleVersion['reason'] },
): RuleVersion[] {
  const ordered = [...versions].sort((a, b) => a.seq - b.seq)
  const nextSeq = ordered.reduce((max, item) => Math.max(max, item.seq), 0) + 1
  return ordered.map((item) => {
    if (item.id !== versionId) return item
    const { restoredFromVersionId: _previousSource, ...base } = item
    return {
      ...base,
      seq: nextSeq,
      createdAt: meta.createdAt,
      reason: meta.reason,
    }
  })
}

/**
 * Collapse historical duplicates left by older builds: identical editable
 * content keeps only its newest sequence entry.
 */
export function compactVersions(versions: readonly RuleVersion[]): RuleVersion[] {
  const ordered = [...versions].sort((a, b) => a.seq - b.seq)
  const latest = new Map<string, RuleVersion>()
  for (const version of ordered) {
    latest.set(JSON.stringify([version.title, version.body, version.categoryId, version.tagIds]), version)
  }
  const keep = new Set([...latest.values()].map((version) => version.id))
  return ordered.filter((version) => keep.has(version.id))
}

/**
 * Keep the newest `minKeep` forever, keep everything inside the hot window,
 * then retain older versions only while the rule's total stays within `keep`.
 */
export function pruneVersions(
  versions: readonly RuleVersion[],
  nowMs: number,
  policy: RetentionPolicy = RESOLVED_RETENTION,
): RuleVersion[] {
  const ordered = [...versions].sort((a, b) => a.seq - b.seq)
  const normalized = normalizePolicy(policy)
  if (ordered.length <= normalized.keep) return ordered
  const protectedIds = new Set(ordered.slice(-normalized.minKeep).map((item) => item.id))
  const hotWindowMs = normalized.hotHours * 3_600_000
  const retained = new Set(protectedIds)
  const older = ordered.filter((item) => !protectedIds.has(item.id)).reverse()
  for (const version of older) {
    const at = Date.parse(version.createdAt)
    const hot = Number.isFinite(at) && nowMs - at < hotWindowMs
    if (hot) {
      retained.add(version.id)
    } else if (retained.size < normalized.keep) {
      retained.add(version.id)
    }
  }
  return ordered.filter((item) => retained.has(item.id))
}

export function normalizePolicy(policy: RetentionPolicy): RetentionPolicy {
  const minKeep = Math.max(1, Math.trunc(policy.minKeep))
  const keep = Math.max(minKeep, Math.trunc(policy.keep))
  return { keep, minKeep, hotHours: Math.max(0, policy.hotHours) }
}

export function summaryFromBody(body: string, limit = 88): string {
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

export function toRuleView(rule: RuleRecord): RuleView {
  const { versions, ...rest } = rule
  return {
    ...rest,
    tagIds: [...rest.tagIds],
    summary: summaryFromBody(rule.body),
    versionCount: versions.length,
  }
}

/** The rules the global target actually materializes, in member order. */
export function globalEffectiveMembers(rules: ReadonlyMap<string, RuleRecord>, targets: ReadonlyMap<string, TargetRecord>): string[] {
  const global = targets.get(GLOBAL_TARGET_ID)
  if (!global) return []
  const ids: string[] = []
  for (const member of global.members) {
    if (!member.writeEnabled) continue
    if (rules.get(member.ruleId)?.status !== 'active') continue
    if (!ids.includes(member.ruleId)) ids.push(member.ruleId)
  }
  return ids
}

/**
 * IDs written into one target's managed block. Workspace files never repeat a
 * rule currently inherited from the global target; a redundant local member
 * stays stored and resumes if the global copy stops being written.
 */
export function materializedIds(
  target: Pick<TargetRecord, 'id' | 'kind' | 'members'> | undefined,
  rules: ReadonlyMap<string, RuleRecord>,
  targets: ReadonlyMap<string, TargetRecord>,
): string[] {
  if (!target) return []
  const inherited = target.kind === 'workspace_file' ? new Set(globalEffectiveMembers(rules, targets)) : new Set<string>()
  const ids: string[] = []
  for (const member of target.members) {
    if (!member.writeEnabled) continue
    if (inherited.has(member.ruleId)) continue
    if (rules.get(member.ruleId)?.status !== 'active') continue
    if (!ids.includes(member.ruleId)) ids.push(member.ruleId)
  }
  return ids
}

export function candidateRuleIds(
  target: Pick<TargetRecord, 'id' | 'kind' | 'members'> | undefined,
  rules: ReadonlyMap<string, RuleRecord>,
  targets: ReadonlyMap<string, TargetRecord>,
): string[] {
  const inherited = target?.kind === 'workspace_file' ? new Set(globalEffectiveMembers(rules, targets)) : new Set<string>()
  const memberIds = new Set(target?.members.map((item) => item.ruleId) ?? [])
  return [...rules.values()]
    .filter((rule) => rule.status === 'active' && !inherited.has(rule.id) && !memberIds.has(rule.id))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title))
    .map((rule) => rule.id)
}

export function usageOfRule(ruleId: string, targets: ReadonlyMap<string, TargetRecord>): { usedBy: string[]; inheritedBy: string[] } {
  const usedBy: string[] = []
  for (const target of targets.values()) {
    if (target.members.some((member) => member.ruleId === ruleId)) usedBy.push(target.id)
  }
  const global = targets.get(GLOBAL_TARGET_ID)
  const globalUsesActive = global?.members.some((member) => member.ruleId === ruleId && member.writeEnabled) ?? false
  const inheritedBy = globalUsesActive
    ? [...targets.values()].filter((target) => target.kind === 'workspace_file').map((target) => target.id)
    : []
  return { usedBy, inheritedBy }
}
