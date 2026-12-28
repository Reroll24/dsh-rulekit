import type { AppState, MemberRecord, RuleView, TagRecord, TargetView } from './types.ts'

export interface QuickTargetResolution {
  target: TargetView | null
  matchedWorkspace: boolean
}

export interface QuickRuleEntry {
  rule: RuleView
  member: MemberRecord
  inherited: boolean
}

export interface QuickGroups {
  inherited: QuickRuleEntry[]
  local: QuickRuleEntry[]
  activeCount: number
}

function pathKey(input: string): string {
  let path = input.trim().replace(/\\/gu, '/').replace(/\/+/gu, '/')
  if (path.length > 1) path = path.replace(/\/+$/u, '')
  // Windows drive paths are case-insensitive; POSIX paths keep their case.
  if (/^[a-zA-Z]:\//u.test(path)) path = path.toLowerCase()
  return path
}

function isRootAgentsFile(target: TargetView): boolean {
  return target.relativePath.replace(/\\/gu, '/').toLowerCase() === 'agents.md'
}

function pickWorkspaceTarget(targets: readonly TargetView[]): TargetView | null {
  return targets.find(isRootAgentsFile) ?? targets[0] ?? null
}

/**
 * Resolve the target the quick entry manages for a session working directory.
 * Exact workspace roots win; a nested cwd falls back to its longest workspace
 * ancestor. Sessions without a matching workspace use the global target.
 */
export function resolveQuickTarget(state: Pick<AppState, 'targets'>, cwd: string): QuickTargetResolution {
  const global = state.targets.find((target) => target.kind === 'global') ?? null
  const key = pathKey(cwd)
  if (key !== '') {
    const workspaceTargets = state.targets.filter((target) =>
      target.kind === 'workspace_file' && typeof target.workspacePath === 'string' && target.workspacePath.trim() !== '')
    const exact = workspaceTargets.filter((target) => pathKey(target.workspacePath!) === key)
    if (exact.length > 0) {
      const target = pickWorkspaceTarget(exact)
      if (target !== null) return { target, matchedWorkspace: true }
    }
    const byRoot = new Map<string, TargetView[]>()
    for (const target of workspaceTargets) {
      const root = pathKey(target.workspacePath!)
      const list = byRoot.get(root) ?? []
      list.push(target)
      byRoot.set(root, list)
    }
    let bestRoot = ''
    for (const root of byRoot.keys()) {
      const prefix = root.endsWith('/') ? root : `${root}/`
      if (key.startsWith(prefix) && root.length > bestRoot.length) bestRoot = root
    }
    if (bestRoot !== '') {
      const target = pickWorkspaceTarget(byRoot.get(bestRoot)!)
      if (target !== null) return { target, matchedWorkspace: true }
    }
  }
  return { target: global, matchedWorkspace: false }
}

/**
 * Effective rules shown by the quick entry: inherited global rules are
 * read-only for a workspace; the file's own members stay visible even while
 * paused or inactive so their switch can be turned back on.
 */
export function buildQuickGroups(state: Pick<AppState, 'rules' | 'targets'>, target: TargetView | null): QuickGroups {
  const inherited: QuickRuleEntry[] = []
  const local: QuickRuleEntry[] = []
  if (target === null) return { inherited, local, activeCount: 0 }
  const rules = new Map(state.rules.map((rule) => [rule.id, rule]))
  const seen = new Set<string>()
  if (target.kind === 'workspace_file') {
    const global = state.targets.find((item) => item.kind === 'global')
    for (const member of global?.members ?? []) {
      const rule = rules.get(member.ruleId)
      if (rule === undefined || rule.status !== 'active' || !member.writeEnabled || seen.has(rule.id)) continue
      seen.add(rule.id)
      inherited.push({ rule, member, inherited: true })
    }
  }
  for (const member of target.members) {
    if (seen.has(member.ruleId)) continue
    const rule = rules.get(member.ruleId)
    if (rule === undefined) continue
    seen.add(member.ruleId)
    local.push({ rule, member, inherited: false })
  }
  const activeLocal = local.filter((entry) => entry.rule.status === 'active' && entry.member.writeEnabled).length
  return { inherited, local, activeCount: inherited.length + activeLocal }
}

/**
 * Active library rules that can still be added to the target's own
 * composition. Inherited globals and existing members stay out of the
 * candidate pool, just like the full rule workbench.
 */
export function quickCandidates(
  state: Pick<AppState, 'rules' | 'targets'>,
  target: TargetView | null,
): RuleView[] {
  if (target === null) return []
  const groups = buildQuickGroups(state, target)
  const inheritedIds = new Set(groups.inherited.map((entry) => entry.rule.id))
  const memberIds = new Set(target.members.map((member) => member.ruleId))
  return state.rules.filter((rule) =>
    rule.status === 'active' && !inheritedIds.has(rule.id) && !memberIds.has(rule.id)
  )
}

/** Tags actually used by the rules currently offered in the quick entry. */
export function availableQuickTags(tags: readonly TagRecord[], groups: QuickGroups): TagRecord[] {
  const used = new Set<string>()
  for (const entry of [...groups.inherited, ...groups.local]) {
    for (const tagId of entry.rule.tagIds) used.add(tagId)
  }
  return tags.filter((tag) => used.has(tag.id))
}

export function quickEntriesForTag(entries: readonly QuickRuleEntry[], tagId: string): QuickRuleEntry[] {
  return tagId === 'all' ? [...entries] : entries.filter((entry) => entry.rule.tagIds.includes(tagId))
}
