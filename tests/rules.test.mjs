import test from 'node:test'
import assert from 'node:assert/strict'
import {
  candidateRuleIds,
  globalEffectiveMembers,
  materializedIds,
  normalizeBody,
  normalizeTitle,
  pruneVersions,
  summaryFromBody,
  toRuleView,
  usageOfRule,
} from '../lib/host/core/rules.js'
import { BEGIN_MARKER } from '../lib/shared/constants.js'

const DAY = 86_400_000

function version(seq, createdAt) {
  return { id: `v${seq}`, seq, createdAt: new Date(createdAt).toISOString(), reason: 'save', title: `T${seq}`, body: '', categoryId: null, tagIds: [] }
}

function rule(id, status = 'active', extra = {}) {
  return {
    id, title: id, body: `Body ${id}`, categoryId: null, tagIds: [], status,
    statusBeforeDelete: null, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    revision: 1, versions: [], ...extra,
  }
}

function target(id, kind, members, extra = {}) {
  return {
    id, kind, path: `C:/fake/${id}/AGENTS.md`, workspacePath: kind === 'global' ? null : `C:/fake/${id}`,
    members: members.map(([ruleId, writeEnabled = true]) => ({ ruleId, writeEnabled, addedAt: '2026-01-01T00:00:00.000Z' })),
    revision: 1, updatedAt: '2026-01-01T00:00:00.000Z', ...extra,
  }
}

test('normalizes rule content and rejects managed markers', () => {
  assert.equal(normalizeTitle('  Title  '), 'Title')
  assert.throws(() => normalizeTitle('two\nlines'), (error) => error.code === 'VALIDATION')
  assert.throws(() => normalizeTitle(''), (error) => error.code === 'VALIDATION')
  assert.equal(normalizeBody('  a\r\nb  '), 'a\nb')
  assert.throws(() => normalizeBody(`oops ${BEGIN_MARKER}`), (error) => error.code === 'VALIDATION')
})

test('prunes old versions while keeping the floor and the hot window', () => {
  const now = Date.UTC(2026, 0, 5)
  const old = Array.from({ length: 10 }, (_, index) => version(index + 1, now - 3 * DAY))
  const limited = pruneVersions(old, now, { keep: 5, minKeep: 3, hotHours: 24 })
  assert.deepEqual(limited.map((item) => item.seq), [6, 7, 8, 9, 10])

  const mixed = [
    version(1, now - 48 * 3600_000),
    version(2, now - 30 * 3600_000),
    version(3, now - 25 * 3600_000),
    version(4, now - 23 * 3600_000),
    version(5, now - 20 * 3600_000),
    version(6, now - 16 * 3600_000),
    version(7, now - 8 * 3600_000),
    version(8, now - 2 * 3600_000),
  ]
  const hot = pruneVersions(mixed, now, { keep: 3, minKeep: 2, hotHours: 24 })
  assert.deepEqual(hot.map((item) => item.seq), [4, 5, 6, 7, 8])
})

test('keeps at least the newest versions even when older than the hot window', () => {
  const now = Date.UTC(2026, 0, 10)
  const versions = [version(1, now - 10 * DAY), version(2, now - 9 * DAY)]
  const kept = pruneVersions(versions, now, { keep: 3, minKeep: 3, hotHours: 24 })
  assert.deepEqual(kept.map((item) => item.seq), [1, 2])
})

test('derives global inheritance, workspace shadowing, and candidates', () => {
  const rules = new Map(['a', 'b', 'c', 'd', 'e', 'p'].map((id) => [id, rule(id, id === 'd' ? 'disabled' : 'active')]))
  rules.set('p', rule('p', 'active', { body: 'Paused member' }))
  const targets = new Map([
    ['global', target('global', 'global', [['a'], ['b'], ['p', false]])],
    ['ws', target('ws', 'workspace_file', [['a'], ['c'], ['d'], ['p', false]])],
  ])
  assert.deepEqual(globalEffectiveMembers(rules, targets), ['a', 'b'])
  assert.deepEqual(materializedIds(targets.get('global'), rules, targets), ['a', 'b'])
  assert.deepEqual(materializedIds(targets.get('ws'), rules, targets), ['c'])
  assert.deepEqual(candidateRuleIds(targets.get('ws'), rules, targets), ['e'])
  const usage = usageOfRule('a', targets)
  assert.deepEqual(usage.usedBy, ['global', 'ws'])
  assert.deepEqual(usage.inheritedBy, ['ws'])
})

test('a redundant local member resumes when its global copy stops being written', () => {
  const rules = new Map([['a', rule('a')]])
  const targets = new Map([['ws', target('ws', 'workspace_file', [['a']])]])
  assert.deepEqual(materializedIds(targets.get('ws'), rules, targets), ['a'])
  targets.set('global', target('global', 'global', [['a']]))
  assert.deepEqual(materializedIds(targets.get('ws'), rules, targets), [])
  targets.set('global', target('global', 'global', [['a', false]]))
  assert.deepEqual(materializedIds(targets.get('ws'), rules, targets), ['a'])
})

test('builds plain-text summaries and rule views without leaking versions', () => {
  const body = '# Heading\n\n**Bold** [label](https://example.com) `code`\n\n```js\nconst hidden = true\n```'
  const summary = summaryFromBody(body)
  assert.equal(summary, 'Heading Bold label code')
  const view = toRuleView(rule('a', 'active', { versions: [version(1, 0)] }))
  assert.equal(view.versionCount, 1)
  assert.equal('versions' in view, false)
})
