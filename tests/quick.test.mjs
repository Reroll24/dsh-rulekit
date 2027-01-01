import test from 'node:test'
import assert from 'node:assert/strict'
import { availableQuickTags, buildQuickGroups, quickAgentsTargets, quickCandidates, quickEntriesForTag, resolveQuickTarget } from '../lib/shared/quick.js'

function rule(id, status = 'active', tagIds = []) {
  return {
    id, title: id, body: '', summary: `${id} summary`, categoryId: null, tagIds, status,
    statusBeforeDelete: null, createdAt: '', updatedAt: '', revision: 1,
  }
}

function member(ruleId, writeEnabled = true) {
  return { ruleId, writeEnabled, addedAt: '' }
}

function target(kind, id, workspacePath, relativePath, members = []) {
  return {
    id, kind, path: workspacePath ? `${workspacePath}/${relativePath}` : 'C:/dsh/AGENTS.md',
    workspacePath, workspaceId: workspacePath ? id : null, workspaceLabel: workspacePath ? id : '全局',
    relativePath, available: true, members, revision: 0, updatedAt: '',
  }
}

const globalTarget = target('global', 'global', null, 'AGENTS.md', [
  member('g1'), member('g2', false), member('g3'), member('g4'),
])
const rootTarget = target('workspace_file', 'ws1-root', 'C:\\Work\\Alpha', 'AGENTS.md', [
  member('g1'), member('l1'), member('l2', false), member('l3'), member('ghost'),
])
const subTarget = target('workspace_file', 'ws1-docs', 'C:\\Work\\Alpha', 'docs/AGENTS.md')
const betaTarget = target('workspace_file', 'ws2-root', 'C:\\Work\\AlphaBeta', 'AGENTS.md')

const state = {
  rules: [
    rule('g1', 'active', ['t1']),
    rule('g2', 'active', ['t2']),
    rule('g3', 'disabled', ['t1']),
    rule('g4', 'active', ['t2']),
    rule('l1', 'active', ['t1']),
    rule('l2', 'active', ['t2']),
    rule('l3', 'disabled', ['t1']),
  ],
  targets: [globalTarget, rootTarget, subTarget, betaTarget],
  tags: [{ id: 't1', name: 'One', order: 0 }, { id: 't2', name: 'Two', order: 1 }, { id: 't3', name: 'Unused', order: 2 }],
}

test('resolves the workspace root target from a session cwd, including Windows case and nested paths', () => {
  assert.equal(resolveQuickTarget(state, 'c:/work/alpha/').target?.id, 'ws1-root')
  assert.equal(resolveQuickTarget(state, 'C:/work/alpha').matchedWorkspace, true)
  assert.equal(resolveQuickTarget(state, 'C:\\Work\\Alpha\\docs\\nested').target?.id, 'ws1-root')
  assert.equal(resolveQuickTarget(state, 'C:\\Work\\AlphaBeta\\sub').target?.id, 'ws2-root')
  const unmatched = resolveQuickTarget(state, 'D:\\Elsewhere')
  assert.equal(unmatched.target?.id, 'global')
  assert.equal(unmatched.matchedWorkspace, false)
  assert.equal(resolveQuickTarget(state, '').target?.id, 'global')
})

test('keeps read-only inherited global rules separate from toggleable local members', () => {
  const workspaceGroups = buildQuickGroups(state, rootTarget)
  assert.deepEqual(workspaceGroups.inherited.map((entry) => entry.rule.id), ['g1', 'g4'])
  assert.deepEqual(workspaceGroups.local.map((entry) => entry.rule.id), ['l1', 'l2', 'l3'])
  assert.ok(workspaceGroups.inherited.every((entry) => entry.inherited))
  assert.ok(workspaceGroups.local.every((entry) => !entry.inherited))
  assert.equal(workspaceGroups.activeCount, 3)

  const globalGroups = buildQuickGroups(state, globalTarget)
  assert.deepEqual(globalGroups.inherited, [])
  assert.deepEqual(globalGroups.local.map((entry) => entry.rule.id), ['g1', 'g2', 'g3', 'g4'])
  assert.equal(globalGroups.activeCount, 2)

  assert.deepEqual(buildQuickGroups(state, null), { inherited: [], local: [], activeCount: 0 })
})

test('offers only used tags and filters inherited and local rules independently', () => {
  const groups = buildQuickGroups(state, rootTarget)
  assert.deepEqual(availableQuickTags(state.tags, groups).map((tag) => tag.id), ['t1', 't2'])
  assert.deepEqual(quickEntriesForTag(groups.inherited, 't2').map((entry) => entry.rule.id), ['g4'])
  assert.deepEqual(quickEntriesForTag(groups.local, 't2').map((entry) => entry.rule.id), ['l2'])
  assert.equal(quickEntriesForTag(groups.local, 'all').length, 3)
  assert.deepEqual(quickEntriesForTag(groups.local, 'missing'), [])
})

test('offers only active library rules that are neither inherited nor already members', () => {
  assert.deepEqual(quickCandidates(state, rootTarget).map((item) => item.id), ['g2'])
  assert.deepEqual(quickCandidates(state, globalTarget).map((item) => item.id), ['l1', 'l2'])
  assert.deepEqual(quickCandidates(state, null), [])
})

test('lists the global file and every AGENTS.md of the quick target workspace for preview', () => {
  const fromRoot = quickAgentsTargets(state, rootTarget)
  assert.equal(fromRoot.global?.id, 'global')
  assert.equal(fromRoot.workspace?.label, rootTarget.workspaceLabel)
  assert.deepEqual(fromRoot.workspace?.targets.map((item) => item.id), ['ws1-root', 'ws1-docs'])

  const fromSubdir = quickAgentsTargets(state, subTarget)
  assert.deepEqual(fromSubdir.workspace?.targets.map((item) => item.id), ['ws1-root', 'ws1-docs'])

  const otherWorkspace = quickAgentsTargets(state, betaTarget)
  assert.deepEqual(otherWorkspace.workspace?.targets.map((item) => item.id), ['ws2-root'])

  const forGlobal = quickAgentsTargets(state, globalTarget)
  assert.equal(forGlobal.global?.id, 'global')
  assert.equal(forGlobal.workspace, null)
  assert.deepEqual(quickAgentsTargets(state, null), { global: globalTarget, workspace: null })
})

test('sorts the root AGENTS.md before subdirectory files in the preview menu', () => {
  const extra = {
    ...state,
    targets: [
      ...state.targets,
      target('workspace_file', 'ws1-z', 'C:\\Work\\Alpha', 'z/AGENTS.md'),
      target('workspace_file', 'ws1-a', 'C:\\Work\\Alpha', 'a/AGENTS.md'),
    ],
  }
  assert.deepEqual(
    quickAgentsTargets(extra, rootTarget).workspace?.targets.map((item) => item.id),
    ['ws1-root', 'ws1-a', 'ws1-docs', 'ws1-z'],
  )
})
