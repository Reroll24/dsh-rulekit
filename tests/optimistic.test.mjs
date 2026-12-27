import test from 'node:test'
import assert from 'node:assert/strict'
import {
  optimisticAdd,
  optimisticRemove,
  optimisticRestoreMember,
  optimisticReorder,
  optimisticToggle,
} from '../lib/shared/optimistic.js'

function baseState() {
  return {
    rules: [],
    categories: [],
    tags: [],
    targets: [{
      id: 'ws1', kind: 'workspace_file', path: 'C:/ws1/AGENTS.md', workspacePath: 'C:/ws1',
      members: [
        { ruleId: 'a', writeEnabled: true, addedAt: 't0' },
        { ruleId: 'b', writeEnabled: false, addedAt: 't0' },
      ],
      revision: 4, updatedAt: 't0', workspaceId: 'ws1', workspaceLabel: 'ws1', relativePath: 'AGENTS.md', available: true,
    }],
    retention: { keep: 50, hotHours: 24, minKeep: 3 },
    backupKeep: 20, lastWrite: null, storageReady: true,
  }
}

test('optimistic add, toggle and remove only touch the chosen target and bump its revision', () => {
  const state = baseState()
  const added = optimisticAdd(state, 'ws1', 'c', 't1')
  assert.deepEqual(added.targets[0].members.map((item) => item.ruleId), ['a', 'b', 'c'])
  assert.equal(added.targets[0].members[2].writeEnabled, true)
  assert.equal(added.targets[0].revision, 5)
  assert.equal(state.targets[0].members.length, 2)
  assert.deepEqual(optimisticAdd(added, 'ws1', 'c', 't2').targets[0].members.map((item) => item.ruleId), ['a', 'b', 'c'])

  const toggled = optimisticToggle(added, 'ws1', 'b', true, 't3')
  assert.deepEqual(toggled.targets[0].members.find((item) => item.ruleId === 'b'), { ruleId: 'b', writeEnabled: true, addedAt: 't0' })
  assert.equal(toggled.targets[0].members.find((item) => item.ruleId === 'a').addedAt, 't0')
  assert.equal(toggled.targets[0].revision, 6)

  const removed = optimisticRemove(toggled, 'ws1', 'a', 't4')
  assert.deepEqual(removed.targets[0].members.map((item) => item.ruleId), ['b', 'c'])
  assert.equal(removed.targets[0].revision, 7)
  assert.equal(toggled.targets[0].members.length, 3)
})

test('optimistic undo of a removal restores the original position and paused switch', () => {
  const state = baseState()
  const removed = optimisticRemove(state, 'ws1', 'a', 't1')
  const restored = optimisticRestoreMember(removed, 'ws1', 'a', true, 't2', 0)
  assert.deepEqual(restored.targets[0].members.map((item) => item.ruleId), ['a', 'b'])
  assert.equal(restored.targets[0].members[0].writeEnabled, true)
  assert.equal(restored.targets[0].revision, 6)

  const pausedRemoved = optimisticRemove(state, 'ws1', 'b', 't3')
  const pausedRestored = optimisticRestoreMember(pausedRemoved, 'ws1', 'b', false, 't4', 1)
  assert.deepEqual(pausedRestored.targets[0].members.map((item) => item.ruleId), ['a', 'b'])
  assert.equal(pausedRestored.targets[0].members[1].writeEnabled, false)
  assert.deepEqual(pausedRestored.targets[0].members.map((item) => item.ruleId), ['a', 'b'])

  // Restoring an already-present member only updates the switch; it never duplicates it.
  const existing = optimisticRestoreMember(state, 'ws1', 'b', true, 't5', 0)
  assert.deepEqual(existing.targets[0].members.map((item) => item.ruleId), ['a', 'b'])
  assert.equal(existing.targets[0].members[1].writeEnabled, true)
})

test('out-of-range restore positions clamp to the member list', () => {
  const state = baseState()
  const removed = optimisticRemove(state, 'ws1', 'a', 't1')
  assert.deepEqual(optimisticRestoreMember(removed, 'ws1', 'a', true, 't2', 99).targets[0].members.map((item) => item.ruleId), ['b', 'a'])
  assert.deepEqual(optimisticRestoreMember(removed, 'ws1', 'a', true, 't2', -3).targets[0].members.map((item) => item.ruleId), ['a', 'b'])
})

test('optimistic reorder reshuffles listed members over their existing slots', () => {
  const state = baseState()
  const reordered = optimisticReorder(state, 'ws1', ['b', 'a'], 't1')
  assert.deepEqual(reordered.targets[0].members.map((item) => item.ruleId), ['b', 'a'])
  assert.equal(reordered.targets[0].members[0].writeEnabled, false)
  assert.equal(reordered.targets[0].members[1].writeEnabled, true)
  assert.equal(reordered.targets[0].revision, 5)
  assert.equal(state.targets[0].members[0].ruleId, 'a')

  // Unlisted members keep their slots, and an identical order is a no-op.
  const partial = optimisticReorder(state, 'ws1', ['b'], 't2')
  assert.deepEqual(partial.targets[0].members.map((item) => item.ruleId), ['a', 'b'])
  assert.equal(partial.targets[0].revision, 4)
  const invalid = optimisticReorder(state, 'ws1', ['b', 'b'], 't3')
  assert.equal(invalid.targets[0].revision, 4)
  const missing = optimisticReorder(state, 'ws1', ['nope'], 't4')
  assert.equal(missing.targets[0].revision, 4)
})
