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

export function isRootAgentsFile(target: TargetView): boolean {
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

export interface QuickAgentsGroup {
  label: string
  targets: TargetView[]
}

export interface QuickAgentsMenuData {
  global: TargetView | null
  workspace: QuickAgentsGroup | null
}

function sameWorkspace(a: TargetView, b: TargetView): boolean {
  const aPath = typeof a.workspacePath === 'string' && a.workspacePath.trim() !== '' ? pathKey(a.workspacePath) : ''
  const bPath = typeof b.workspacePath === 'string' && b.workspacePath.trim() !== '' ? pathKey(b.workspacePath) : ''
  if (aPath !== '' && bPath !== '') return aPath === bPath
  const aId = typeof a.workspaceId === 'string' ? a.workspaceId.trim() : ''
  const bId = typeof b.workspaceId === 'string' ? b.workspaceId.trim() : ''
  return aId !== '' && aId === bId
}

function compareAgentsTargets(a: TargetView, b: TargetView): number {
  const aRoot = isRootAgentsFile(a)
  const bRoot = isRootAgentsFile(b)
  if (aRoot && !bRoot) return -1
  if (!aRoot && bRoot) return 1
  return a.relativePath.localeCompare(b.relativePath)
}

/**
 * AGENTS.md files offered by the quick-entry preview menu: the global file,
 * then every workspace file discovered for the workspace of the quick
 * target (root AGENTS.md first, subdirectory files by relative path). When
 * the quick target falls back to the global file there is no workspace group.
 */
export function quickAgentsTargets(
  state: Pick<AppState, 'targets'>,
  target: TargetView | null,
): QuickAgentsMenuData {
  const global = state.targets.find((item) => item.kind === 'global') ?? null
  if (target === null || target.kind !== 'workspace_file') return { global, workspace: null }
  const siblings = state.targets.filter((item) => item.kind === 'workspace_file' && sameWorkspace(item, target))
  const targets = (siblings.length > 0 ? siblings : [target]).slice().sort(compareAgentsTargets)
  return { global, workspace: { label: target.workspaceLabel, targets } }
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
