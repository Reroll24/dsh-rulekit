import test from 'node:test'
import assert from 'node:assert/strict'
import { RulekitEngine } from '../lib/host/core/engine.js'
import { MemoryRulekitStore } from '../lib/host/store/memory.js'
import { MemoryWritebackPort } from '../lib/host/writeback/memory-port.js'
import { DomainError } from '../lib/shared/errors.js'

const GLOBAL_PATH = 'C:/fake/dsh/AGENTS.md'
const WS1_PATH = 'C:/fake/ws1/AGENTS.md'
const WS2_PATH = 'C:/fake/ws2/AGENTS.md'

function view(id, path, kind = 'workspace_file', extra = {}) {
  return {
    id, kind, path, workspacePath: kind === 'global' ? null : path.replace(/\/AGENTS\.md$/, ''),
    workspaceId: kind === 'global' ? null : id, workspaceLabel: id,
    relativePath: 'AGENTS.md', available: true, members: [], revision: 0, updatedAt: '', ...extra,
  }
}

function setup(options = {}) {
  let clock = Date.UTC(2026, 0, 1, 8, 0, 0)
  let sequence = 0
  const store = new MemoryRulekitStore()
  const port = new MemoryWritebackPort()
  const engine = new RulekitEngine(store, port, {
    now: () => clock,
    newId: () => `id-${++sequence}`,
    ...options,
  })
  return { store, port, engine, advance: (ms) => { clock += ms } }
}

const globalView = () => view('global', GLOBAL_PATH, 'global')
const ws1 = () => view('ws1', WS1_PATH)
const ws2 = () => view('ws2', WS2_PATH)

async function onlyRule(store) {
  const rules = store.listRules()
  assert.equal(rules.length, 1)
  return rules[0]
}

test('creates a shared rule, writes only its manifest, and keeps outside text', async () => {
  const { store, port, engine } = setup()
  port.put(GLOBAL_PATH, '# Hand-written header\n\nKeep this.\n')
  await engine.createRule({ title: 'Alpha', body: 'Alpha body', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  assert.equal(rule.versions.length, 1)
  assert.equal(port.textOf(GLOBAL_PATH), '# Hand-written header\n\nKeep this.\n')

  await engine.addMember(globalView(), rule.id)
  const text = port.textOf(GLOBAL_PATH)
  assert.ok(text.startsWith('# Hand-written header\n\nKeep this.\n\n'))
  assert.match(text, /<!-- dsh-rulekit:begin -->/)
  assert.match(text, /### Alpha\n\nAlpha body/)
  assert.ok(text.endsWith('Keep this.\n') === false)
  assert.equal(port.backups.length, 1)
  assert.equal(port.backups[0].text, '# Hand-written header\n\nKeep this.\n')

  const saved = await engine.saveRule(rule.id, { title: 'Alpha', body: 'Alpha body', categoryId: null, tagIds: [] }, rule.revision)
  assert.equal(saved.write.status, 'unchanged')
  assert.equal((await onlyRule(store)).versions.length, 1)
})

test('explicit saves create versions; no-op saves do not; restoring an existing version promotes it', async () => {
  const { store, port, engine, advance } = setup()
  await engine.createRule({ title: 'V1', body: 'Body one', categoryId: null, tagIds: [] })
  const original = await onlyRule(store)
  await engine.addMember(globalView(), original.id)
  advance(1000)
  await engine.saveRule(original.id, { title: 'V2', body: 'Body two', categoryId: null, tagIds: [] }, original.revision)
  let current = await onlyRule(store)
  assert.equal(current.revision, 2)
  assert.equal(current.versions.length, 2)
  advanced: {
    advance(1000)
    await engine.saveRule(current.id, { title: 'V3', body: 'Body three', categoryId: null, tagIds: [] }, current.revision)
  }
  current = await onlyRule(store)
  assert.equal(current.versions.length, 3)
  assert.match(port.textOf(GLOBAL_PATH), /Body three/)
  const noOp = await engine.saveRule(current.id, { title: 'V3', body: 'Body three', categoryId: null, tagIds: [] }, current.revision)
  assert.equal(noOp.write.status, 'unchanged')
  assert.equal((await onlyRule(store)).versions.length, 3)

  await engine.restoreVersion(current.id, current.versions[0].id)
  current = await onlyRule(store)
  assert.equal(current.title, 'V1')
  assert.equal(current.body, 'Body one')
  assert.equal(current.versions.length, 3)
  assert.equal(current.versions.at(-1).id, original.versions[0].id)
  assert.equal(current.versions.at(-1).seq, 4)
  assert.equal(current.versions.at(-1).reason, 'restore')
  assert.equal(current.versions.at(-1).createdAt, new Date(Date.UTC(2026, 0, 1, 8, 0, 2)).toISOString())
  assert.equal(current.versions.at(-1).restoredFromVersionId, undefined)
  assert.equal(new Set(current.versions.map((version) => version.body)).size, 3)
  assert.match(port.textOf(GLOBAL_PATH), /Body one/)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Body three/)

  const again = await engine.restoreVersion(current.id, current.versions.at(-1).id)
  assert.equal(again.write.status, 'unchanged')
  assert.equal(store.getRule(current.id).versions.length, 3)
})

test('saving content equal to an older version promotes that entry instead of duplicating it', async () => {
  const { store, port, engine, advance } = setup()
  await engine.createRule({ title: 'Alpha', body: 'Body one', categoryId: null, tagIds: [] })
  let rule = await onlyRule(store)
  const first = rule.versions[0]
  await engine.addMember(globalView(), rule.id)
  advance(60_000)
  await engine.saveRule(rule.id, { title: 'Beta', body: 'Body two', categoryId: null, tagIds: [] }, rule.revision)
  rule = store.getRule(rule.id)
  const second = rule.versions.find((version) => version.body === 'Body two')
  assert.equal(rule.versions.length, 2)
  assert.match(port.textOf(GLOBAL_PATH), /Body two/)

  advance(60_000)
  await engine.saveRule(rule.id, { title: 'Alpha', body: 'Body one', categoryId: null, tagIds: [] }, rule.revision)
  rule = store.getRule(rule.id)
  assert.equal(rule.body, 'Body one')
  assert.equal(rule.versions.length, 2)
  assert.equal(new Set(rule.versions.map((version) => version.body)).size, 2)
  assert.equal(rule.versions.at(-1).id, first.id)
  assert.equal(rule.versions.at(-1).seq, 3)
  assert.equal(rule.versions.at(-1).reason, 'save')
  assert.equal(rule.versions.at(-1).createdAt, new Date(Date.UTC(2026, 0, 1, 8, 2, 0)).toISOString())
  assert.equal(rule.versions[0].id, second.id)
  assert.match(port.textOf(GLOBAL_PATH), /Body one/)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Body two/)

  const noOp = await engine.saveRule(rule.id, { title: 'Alpha', body: 'Body one', categoryId: null, tagIds: [] }, rule.revision)
  assert.equal(noOp.write.status, 'unchanged')
  assert.equal(store.getRule(rule.id).versions.length, 2)

  advance(60_000)
  await engine.restoreVersion(rule.id, second.id)
  rule = store.getRule(rule.id)
  assert.equal(rule.body, 'Body two')
  assert.equal(rule.versions.length, 2)
  assert.equal(rule.versions.at(-1).id, second.id)
  assert.equal(rule.versions.at(-1).seq, 4)
  assert.equal(rule.versions.at(-1).reason, 'restore')
  assert.match(port.textOf(GLOBAL_PATH), /Body two/)
})

test('reconcile collapses duplicate historical snapshots left by older builds', async () => {
  const { store, engine, advance } = setup()
  await engine.createRule({ title: 'Alpha', body: 'Body one', categoryId: null, tagIds: [] })
  let rule = await onlyRule(store)
  advance(60_000)
  await engine.saveRule(rule.id, { title: 'Beta', body: 'Body two', categoryId: null, tagIds: [] }, rule.revision)
  rule = store.getRule(rule.id)
  const duplicate = { ...rule.versions[0], id: 'legacy-duplicate', seq: 3, createdAt: new Date().toISOString(), reason: 'restore' }
  await store.putRule({ ...rule, versions: [...rule.versions, duplicate] })
  assert.equal(store.getRule(rule.id).versions.length, 3)

  const result = await engine.reconcile([])
  assert.deepEqual(result.issues, [])
  const compacted = store.getRule(rule.id)
  assert.equal(compacted.versions.length, 2)
  assert.equal(compacted.versions.some((version) => version.id === rule.versions[0].id), false)
  assert.equal(compacted.versions.at(-1).id, 'legacy-duplicate')
  assert.deepEqual(new Set(compacted.versions.map((version) => version.body)), new Set(['Body one', 'Body two']))
})

test('toggle pauses membership, remove returns it, and removal can undo back to paused', async () => {
  const { store, port, engine } = setup()
  await engine.createRule({ title: 'Alpha', body: 'Alpha body', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  await engine.addMember(globalView(), rule.id)
  assert.match(port.textOf(GLOBAL_PATH), /Alpha body/)

  await engine.toggleMember('global', rule.id, false)
  assert.equal(store.getTarget('global').members[0].writeEnabled, false)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Alpha body/)
  assert.match(port.textOf(GLOBAL_PATH), /dsh-rulekit:begin/)

  await engine.toggleMember('global', rule.id, true)
  assert.match(port.textOf(GLOBAL_PATH), /Alpha body/)
  await engine.removeMember('global', rule.id)
  assert.deepEqual(store.getTarget('global').members, [])
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Alpha body/)

  await engine.toggleMember('global', rule.id, false).catch((error) => assert.equal(error.code, 'NOT_FOUND'))
  await engine.addMember(globalView(), rule.id, undefined, false)
  assert.equal(store.getTarget('global').members[0].writeEnabled, false)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Alpha body/)
})

test('archive, disable, delete and restore preserve membership and write eligibility', async () => {
  const { store, port, engine } = setup()
  await engine.createRule({ title: 'Life', body: 'Lifecycle body', categoryId: null, tagIds: [] })
  let rule = await onlyRule(store)
  await engine.addMember(globalView(), rule.id)
  assert.match(port.textOf(GLOBAL_PATH), /Lifecycle body/)

  await engine.setRuleStatus(rule.id, 'archived', rule.revision)
  rule = await onlyRule(store)
  assert.equal(store.getTarget('global').members.length, 1)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Lifecycle body/)
  assert.equal(rule.versions.length, 1)
  await assert.rejects(() => engine.addMember(ws1(), rule.id), (error) => error.code === 'CONFLICT')

  await engine.setRuleStatus(rule.id, 'active', rule.revision)
  assert.match(port.textOf(GLOBAL_PATH), /Lifecycle body/)
  rule = await onlyRule(store)
  await engine.setRuleStatus(rule.id, 'disabled', rule.revision)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Lifecycle body/)
  rule = await onlyRule(store)
  await engine.setRuleStatus(rule.id, 'active', rule.revision)
  rule = await onlyRule(store)
  await engine.deleteRule(rule.id, rule.revision)
  rule = await onlyRule(store)
  assert.equal(rule.status, 'deleted')
  assert.equal(rule.statusBeforeDelete, 'active')
  assert.equal(rule.versions.length, 1)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Lifecycle body/)
  assert.equal(store.getTarget('global').members.length, 1)

  await engine.restoreDeletedRule(rule.id)
  rule = await onlyRule(store)
  assert.equal(rule.status, 'active')
  assert.equal(rule.statusBeforeDelete, null)
  assert.equal(rule.versions.length, 1)
  assert.equal(rule.versions[0].reason, 'create')
  assert.match(port.textOf(GLOBAL_PATH), /Lifecycle body/)
})

test('workspace files never duplicate inherited globals and resume a shadowed local member', async () => {
  const { store, port, engine } = setup()
  port.put(WS1_PATH, 'Workspace content\n')
  await engine.createRule({ title: 'Shared', body: 'Shared body', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  await engine.addMember(ws1(), rule.id)
  assert.match(port.textOf(WS1_PATH), /Shared body/)
  assert.equal(port.files.has(GLOBAL_PATH.toLowerCase()), false)

  await engine.addMember(globalView(), rule.id)
  assert.match(port.textOf(GLOBAL_PATH), /Shared body/)
  assert.doesNotMatch(port.textOf(WS1_PATH), /Shared body/)
  assert.deepEqual(store.getTarget('ws1').members.map((item) => item.ruleId), [rule.id])
  await assert.rejects(() => engine.addMember(ws2(), rule.id), (error) => error.code === 'CONFLICT')

  await engine.removeMember('global', rule.id)
  assert.match(port.textOf(WS1_PATH), /Shared body/)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Shared body/)
})

test('failed multi-target save rolls back the stored rule and already-written files', async () => {
  const { store, port, engine } = setup()
  port.put(WS1_PATH, 'One\n')
  port.put(WS2_PATH, 'Two\n')
  await engine.createRule({ title: 'Atomic', body: 'Before', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  await engine.addMember(ws1(), rule.id)
  await engine.addMember(ws2(), rule.id)
  assert.match(port.textOf(WS1_PATH), /Before/)
  assert.match(port.textOf(WS2_PATH), /Before/)

  port.failWriteCalls.add(port.writeCalls + 2)
  await assert.rejects(
    () => engine.saveRule(rule.id, { title: 'Atomic', body: 'After', categoryId: null, tagIds: [] }, rule.revision),
    (error) => error instanceof DomainError && error.code === 'WRITE_FAILED',
  )
  const current = store.getRule(rule.id)
  assert.equal(current.body, 'Before')
  assert.equal(current.revision, rule.revision)
  assert.equal(current.versions.length, 1)
  assert.doesNotMatch(port.textOf(WS1_PATH), /After/)
  assert.doesNotMatch(port.textOf(WS2_PATH), /After/)
  assert.match(port.textOf(WS1_PATH), /Before/)
  assert.match(port.textOf(WS2_PATH), /Before/)
  assert.equal(engine.buildState([]).lastWrite?.status, 'failed')
})

test('preflight refuses malformed markers or unavailable targets without changing stored membership', async () => {
  const { store, port, engine } = setup()
  await engine.createRule({ title: 'Guard', body: 'Guard body', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  port.put(WS1_PATH, '<!-- dsh-rulekit:begin -->\nbroken')
  await assert.rejects(() => engine.addMember(ws1(), rule.id), (error) => error.code === 'MARKER_INVALID')
  assert.equal(store.getTarget('ws1'), undefined)
  assert.equal(port.textOf(WS1_PATH), '<!-- dsh-rulekit:begin -->\nbroken')

  await assert.rejects(
    () => engine.addMember(view('missing', 'C:/fake/missing/AGENTS.md', 'workspace_file', { available: false, unavailableReason: '缺失' }), rule.id),
    (error) => error.code === 'TARGET_UNAVAILABLE',
  )
  port.unavailable.add('ws2')
  await assert.rejects(() => engine.addMember(ws2(), rule.id), (error) => error.code === 'TARGET_UNAVAILABLE')
  assert.equal(store.getTarget('ws2'), undefined)
})

test('reconcile repairs drift using rule data as authority', async () => {
  const { store, port, engine } = setup()
  port.put(WS1_PATH, 'Original\n')
  await engine.createRule({ title: 'Repair', body: 'Repair body', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  await engine.addMember(ws1(), rule.id)
  assert.match(port.textOf(WS1_PATH), /Repair body/)

  port.put(WS1_PATH, 'Original\n')
  const result = await engine.reconcile([{ ...ws1(), members: store.getTarget('ws1').members }])
  assert.deepEqual(result.repaired, ['ws1'])
  assert.match(port.textOf(WS1_PATH), /Repair body/)
  assert.equal(engine.buildState([]).lastWrite?.status, 'written')
})

test('taxonomy lifecycle updates current rules without deleting them and keeps history snapshots', async () => {
  const { store, engine } = setup()
  await engine.createCategory(' Work ')
  await engine.createTag('Focus')
  const category = store.listCategories()[0]
  const tag = store.listTags()[0]
  await engine.createRule({ title: 'Classified', body: 'Body', categoryId: category.id, tagIds: [tag.id] })
  let rule = await onlyRule(store)
  assert.equal(rule.categoryId, category.id)
  assert.deepEqual(rule.tagIds, [tag.id])

  await engine.deleteTag(tag.id)
  rule = await onlyRule(store)
  assert.deepEqual(rule.tagIds, [])
  assert.deepEqual(rule.versions[0].tagIds, [tag.id])
  await engine.deleteCategory(category.id)
  rule = await onlyRule(store)
  assert.equal(rule.categoryId, null)
  assert.equal(rule.versions.length, 1)
  assert.equal(store.listRules().length, 1)
})

test('preflight failure is recorded as the latest failed write without changing stored data', async () => {
  const { store, port, engine } = setup()
  await engine.createRule({ title: 'Guard', body: 'Before', categoryId: null, tagIds: [] })
  let rule = await onlyRule(store)
  await engine.addMember(globalView(), rule.id)
  assert.equal(engine.buildState([]).lastWrite?.status, 'written')

  port.put(GLOBAL_PATH, '<!-- dsh-rulekit:begin -->\nbroken')
  rule = store.getRule(rule.id)
  await assert.rejects(
    () => engine.saveRule(rule.id, { title: 'Guard', body: 'After', categoryId: null, tagIds: [] }, rule.revision),
    (error) => error.code === 'MARKER_INVALID',
  )
  assert.equal(store.getRule(rule.id).body, 'Before')
  const failed = engine.buildState([]).lastWrite
  assert.equal(failed?.status, 'failed')
  assert.deepEqual(failed?.targetIds, ['global'])
  assert.match(failed?.message ?? '', /标记/)
})

test('reconcile issues surface through lastWrite instead of leaving a stale success', async () => {
  const { store, port, engine } = setup()
  await engine.createRule({ title: 'Repair', body: 'Repair body', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  await engine.addMember(globalView(), rule.id)
  assert.equal(engine.buildState([]).lastWrite?.status, 'written')

  port.put(GLOBAL_PATH, '<!-- dsh-rulekit:begin -->\nbroken')
  const result = await engine.reconcile([globalView()])
  assert.deepEqual(result.repaired, [])
  assert.equal(result.issues.length, 1)
  assert.equal(result.issues[0].targetId, 'global')
  const feedback = engine.buildState([]).lastWrite
  assert.equal(feedback?.status, 'failed')
  assert.deepEqual(feedback?.targetIds, ['global'])
  assert.match(feedback?.message ?? '', /对账未完成/)
})

test('preview keeps the current file text when managed markers are malformed', async () => {
  const { store, port, engine } = setup()
  await engine.createRule({ title: 'Broken', body: 'Broken body', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  await engine.addMember(globalView(), rule.id)
  const broken = '# Hand written\n<!-- dsh-rulekit:begin -->\nunterminated\n'
  port.put(GLOBAL_PATH, broken)

  const preview = await engine.preview(globalView())
  assert.equal(preview.available, true)
  assert.equal(preview.exists, true)
  assert.equal(preview.currentText, broken)
  assert.equal(preview.proposedText, broken)
  assert.equal(preview.inSync, false)
  assert.ok(preview.markerError)
})

test('undo of a removal restores the original slot and an inactive membership', async () => {
  const { store, port, engine } = setup()
  await engine.createRule({ title: 'Alpha', body: 'Alpha body', categoryId: null, tagIds: [] })
  await engine.createRule({ title: 'Beta', body: 'Beta body', categoryId: null, tagIds: [] })
  const alpha = store.listRules().find((item) => item.title === 'Alpha')
  const beta = store.listRules().find((item) => item.title === 'Beta')
  await engine.addMember(globalView(), alpha.id)
  await engine.addMember(globalView(), beta.id)
  assert.ok(port.textOf(GLOBAL_PATH).indexOf('Alpha body') < port.textOf(GLOBAL_PATH).indexOf('Beta body'))

  await engine.removeMember('global', alpha.id)
  assert.deepEqual(store.getTarget('global').members.map((item) => item.ruleId), [beta.id])
  await engine.addMember(globalView(), alpha.id, undefined, true, { restore: true, position: 0 })
  assert.deepEqual(store.getTarget('global').members.map((item) => item.ruleId), [alpha.id, beta.id])
  assert.ok(port.textOf(GLOBAL_PATH).indexOf('Alpha body') < port.textOf(GLOBAL_PATH).indexOf('Beta body'))

  await engine.setRuleStatus(alpha.id, 'disabled', store.getRule(alpha.id).revision)
  await engine.removeMember('global', alpha.id)
  await assert.rejects(
    () => engine.addMember(globalView(), alpha.id),
    (error) => error.code === 'CONFLICT',
  )
  await engine.addMember(globalView(), alpha.id, undefined, true, { restore: true, position: 0 })
  assert.deepEqual(store.getTarget('global').members.map((item) => item.ruleId), [alpha.id, beta.id])
  assert.equal(store.getTarget('global').members[0].writeEnabled, true)
  assert.equal(store.getRule(alpha.id).status, 'disabled')
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Alpha body/)
  assert.match(port.textOf(GLOBAL_PATH), /Beta body/)
})

test('backup failure rolls back durable changes and a target already written in the same save', async () => {
  const { store, port, engine } = setup()
  port.put(WS1_PATH, 'One\n')
  port.put(WS2_PATH, 'Two\n')
  await engine.createRule({ title: 'Atomic', body: 'Before', categoryId: null, tagIds: [] })
  const rule = await onlyRule(store)
  await engine.addMember(ws1(), rule.id)
  await engine.addMember(ws2(), rule.id)
  assert.match(port.textOf(WS1_PATH), /Before/)
  assert.match(port.textOf(WS2_PATH), /Before/)

  port.failBackupFor = 'ws2'
  await assert.rejects(
    () => engine.saveRule(rule.id, { title: 'Atomic', body: 'After', categoryId: null, tagIds: [] }, rule.revision),
    (error) => error.code === 'WRITE_FAILED',
  )
  const current = store.getRule(rule.id)
  assert.equal(current.body, 'Before')
  assert.equal(current.revision, rule.revision)
  assert.equal(current.versions.length, 1)
  assert.match(port.textOf(WS1_PATH), /Before/)
  assert.doesNotMatch(port.textOf(WS1_PATH), /After/)
  assert.match(port.textOf(WS2_PATH), /Before/)
  assert.doesNotMatch(port.textOf(WS2_PATH), /After/)
  assert.equal(engine.buildState([]).lastWrite?.status, 'failed')
})

test('reorder accepts a visible subset and preserves shadowed members and block order', async () => {
  const { store, port, engine } = setup()
  for (const title of ['Alpha', 'Beta', 'Gamma']) {
    await engine.createRule({ title, body: `${title} body`, categoryId: null, tagIds: [] })
  }
  const byTitle = (title) => store.listRules().find((rule) => rule.title === title)
  for (const title of ['Alpha', 'Beta', 'Gamma']) await engine.addMember(ws1(), byTitle(title).id)
  await engine.addMember(globalView(), byTitle('Beta').id)
  assert.deepEqual(store.getTarget('ws1').members.map((item) => item.ruleId), [byTitle('Alpha').id, byTitle('Beta').id, byTitle('Gamma').id])

  await engine.reorderMembers('ws1', [byTitle('Gamma').id, byTitle('Alpha').id])
  assert.deepEqual(store.getTarget('ws1').members.map((item) => item.ruleId), [byTitle('Gamma').id, byTitle('Beta').id, byTitle('Alpha').id])
  assert.ok(port.textOf(WS1_PATH).indexOf('Gamma body') < port.textOf(WS1_PATH).indexOf('Alpha body'))
  assert.doesNotMatch(port.textOf(WS1_PATH), /Beta body/)
  assert.match(port.textOf(GLOBAL_PATH), /Beta body/)

  const noOp = await engine.reorderMembers('ws1', [byTitle('Gamma').id, byTitle('Alpha').id])
  assert.equal(noOp.write.status, 'unchanged')
  await assert.rejects(() => engine.reorderMembers('ws1', ['missing']), (error) => error.code === 'VALIDATION')
})
