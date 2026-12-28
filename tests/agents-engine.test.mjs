import test from 'node:test'
import assert from 'node:assert/strict'
import { RulekitEngine } from '../lib/host/core/engine.js'
import { MemoryRulekitStore } from '../lib/host/store/memory.js'
import { MemoryWritebackPort } from '../lib/host/writeback/memory-port.js'
import { BEGIN_MARKER, END_MARKER } from '../lib/shared/constants.js'

const WS1_PATH = 'C:/fake/ws1/AGENTS.md'
const WS2_PATH = 'C:/fake/ws2/AGENTS.md'

function view(id, path, kind = 'workspace_file', extra = {}) {
  return {
    id, kind, path, workspacePath: kind === 'global' ? null : path.replace(/\/AGENTS\.md$/, ''),
    workspaceId: kind === 'global' ? null : id, workspaceLabel: id,
    relativePath: 'AGENTS.md', available: true, members: [], revision: 0, updatedAt: '', ...extra,
  }
}

function setup() {
  let clock = Date.UTC(2026, 0, 1, 8, 0, 0)
  let sequence = 0
  const store = new MemoryRulekitStore()
  const port = new MemoryWritebackPort()
  const engine = new RulekitEngine(store, port, { now: () => clock, newId: () => `id-${++sequence}` })
  return { store, port, engine }
}

const ws1 = (extra = {}) => view('ws1', WS1_PATH, 'workspace_file', extra)
const ws2 = () => view('ws2', WS2_PATH)

test('reads BOM/CRLF documents as normalized text and saves without touching the file when unchanged', async () => {
  const { port, engine } = setup()
  const raw = '\uFEFF# Title\r\n\r\nOld body\r\n'
  const version = port.put(WS1_PATH, raw)
  const doc = await engine.readAgentsDocument(ws1())
  assert.equal(doc.exists, true)
  assert.equal(doc.version, version)
  assert.equal(doc.bom, true)
  assert.equal(doc.eol, 'crlf')
  assert.equal(doc.text, '# Title\n\nOld body\n')
  assert.equal(doc.markerError, undefined)

  const noop = await engine.saveAgentsDocument(ws1(), { text: doc.text, expectedVersion: doc.version })
  assert.equal(noop.write.status, 'unchanged')
  assert.equal(port.textOf(WS1_PATH), raw)
  assert.equal(port.backups.length, 0)
  assert.equal(port.writeCalls, 0)
})

test('manual save preserves BOM and CRLF, backs up the old file, and advances the version', async () => {
  const { port, engine } = setup()
  const raw = '\uFEFF# Title\r\nold\r\n'
  port.put(WS1_PATH, raw)
  const doc = await engine.readAgentsDocument(ws1())
  const saved = await engine.saveAgentsDocument(ws1(), {
    text: '# Title\nnew\n',
    expectedVersion: doc.version,
  })
  assert.equal(saved.write.status, 'written')
  assert.equal(port.textOf(WS1_PATH), '\uFEFF# Title\r\nnew\r\n')
  assert.equal(port.backups.length, 1)
  assert.equal(port.backups[0].text, raw)
  assert.equal(saved.document.text, '# Title\nnew\n')
  assert.equal(saved.document.bom, true)
  assert.equal(saved.document.eol, 'crlf')
  assert.notEqual(saved.document.version, doc.version)
})

test('manual save rejects a stale version and keeps the external file intact', async () => {
  const { port, engine } = setup()
  port.put(WS1_PATH, 'original\n')
  const doc = await engine.readAgentsDocument(ws1())
  port.put(WS1_PATH, 'external change\n')
  await assert.rejects(
    engine.saveAgentsDocument(ws1(), { text: 'my draft\n', expectedVersion: doc.version }),
    (error) => error.code === 'WRITE_CONFLICT',
  )
  assert.equal(port.textOf(WS1_PATH), 'external change\n')
  assert.equal(port.backups.length, 0)
  assert.equal(port.writeCalls, 0)
})

test('a missing file can be read and created, while an empty new file stays absent', async () => {
  const { port, engine } = setup()
  const doc = await engine.readAgentsDocument(ws1())
  assert.equal(doc.exists, false)
  assert.equal(doc.version, null)
  assert.equal(doc.text, '')
  assert.equal(doc.bom, false)
  assert.equal(doc.eol, 'lf')

  const noop = await engine.saveAgentsDocument(ws1(), { text: '', expectedVersion: null })
  assert.equal(noop.write.status, 'unchanged')
  assert.equal(port.textOf(WS1_PATH), undefined)
  assert.equal(port.writeCalls, 0)

  const created = await engine.saveAgentsDocument(ws1(), { text: '# New\n', expectedVersion: null })
  assert.equal(created.write.status, 'written')
  assert.equal(port.textOf(WS1_PATH), '# New\n')
  assert.equal(created.document.exists, true)
  assert.equal(port.backups.length, 0)
})

test('editing outside the managed block needs no confirmation; editing inside it requires one', async () => {
  const { store, port, engine } = setup()
  const raw = [
    'before',
    '',
    BEGIN_MARKER,
    'notice',
    '### Rule',
    'Body',
    END_MARKER,
    '',
  ].join('\n')
  port.put(WS1_PATH, raw)
  const doc = await engine.readAgentsDocument(ws1())
  assert.equal(doc.markerError, undefined)

  const outside = await engine.saveAgentsDocument(ws1(), {
    text: doc.text.replace('before', 'after'),
    expectedVersion: doc.version,
  })
  assert.equal(outside.write.status, 'written')
  assert.match(port.textOf(WS1_PATH), /^after\n/u)
  assert.equal(port.backups.length, 1)
  assert.equal(store.listRules().length, 0)

  const doc2 = await engine.readAgentsDocument(ws1())
  await assert.rejects(
    engine.saveAgentsDocument(ws1(), {
      text: doc2.text.replace('Body', 'Changed'),
      expectedVersion: doc2.version,
    }),
    (error) => error.code === 'BLOCK_CONFIRM_REQUIRED',
  )
  assert.equal(port.textOf(WS1_PATH), doc2.text)
  assert.equal(port.backups.length, 1)

  const confirmed = await engine.saveAgentsDocument(ws1(), {
    text: doc2.text.replace('Body', 'Changed'),
    expectedVersion: doc2.version,
    confirmBlockChange: true,
  })
  assert.equal(confirmed.write.status, 'written')
  assert.match(port.textOf(WS1_PATH), /Changed/u)
  assert.equal(port.backups.length, 2)
})

test('repairing damaged managed markers requires explicit confirmation', async () => {
  const { port, engine } = setup()
  port.put(WS2_PATH, `broken\n${BEGIN_MARKER}\nno end\n`)
  const doc = await engine.readAgentsDocument(ws2())
  assert.ok(doc.markerError)
  const repairedText = `broken\n${BEGIN_MARKER}\n${END_MARKER}\n`
  await assert.rejects(
    engine.saveAgentsDocument(ws2(), { text: repairedText, expectedVersion: doc.version }),
    (error) => error.code === 'BLOCK_CONFIRM_REQUIRED',
  )
  const repaired = await engine.saveAgentsDocument(ws2(), {
    text: repairedText,
    expectedVersion: doc.version,
    confirmBlockChange: true,
  })
  assert.equal(repaired.write.status, 'written')
  assert.equal(repaired.document.markerError, undefined)
  assert.equal(port.textOf(WS2_PATH), repairedText)
})

test('parse checks the locked version and rejects invalid markers', async () => {
  const { port, engine } = setup()
  const version = port.put(WS2_PATH, '## Alpha\nAlpha body\n\n## Beta\nBeta body\n')
  const parsed = await engine.parseAgentsDocument(ws2(), version)
  assert.deepEqual(parsed.parse.candidates.map((item) => item.title), ['Alpha', 'Beta'])
  assert.equal(parsed.document.version, version)

  port.put(WS2_PATH, '## Changed\nBody\n')
  await assert.rejects(
    engine.parseAgentsDocument(ws2(), version),
    (error) => error.code === 'WRITE_CONFLICT',
  )

  const badVersion = port.put(WS2_PATH, `${BEGIN_MARKER}\nno end\n`)
  await assert.rejects(
    engine.parseAgentsDocument(ws2(), badVersion),
    (error) => error.code === 'MARKER_INVALID',
  )
})

test('copies only new rules atomically, skips duplicates, and never touches the source file or targets', async () => {
  const { store, port, engine } = setup()
  const category = await engine.createCategory('Work')
  const tag = await engine.createTag('Focus')
  await engine.createRule({ title: 'Existing', body: 'Existing body' })
  const existingCount = store.listRules().length
  const version = port.put(WS1_PATH, '# Existing\nExisting body\n')
  const writesBefore = port.writeCalls
  const backupsBefore = port.backups.length

  const outcome = await engine.copyAgentsRules(ws1(), version, [
    { title: 'Existing', body: 'Existing body', categoryId: null, tagIds: [] },
    { title: ' New One ', body: 'Body\r\nline', categoryId: category && store.listCategories()[0].id, tagIds: [store.listTags()[0].id] },
    { title: 'New One', body: 'Body\nline', categoryId: null, tagIds: [] },
  ])
  assert.equal(outcome.createdCount, 1)
  assert.equal(outcome.skippedCount, 2)
  assert.deepEqual(outcome.skippedTitles, ['Existing', 'New One'])
  assert.equal(outcome.write.status, 'unchanged')
  assert.equal(store.listRules().length, existingCount + 1)
  const created = store.listRules().find((rule) => rule.title === 'New One')
  assert.ok(created)
  assert.equal(created.status, 'active')
  assert.equal(created.body, 'Body\nline')
  assert.equal(created.versions.length, 1)
  assert.equal(created.categoryId, store.listCategories()[0].id)
  assert.deepEqual(created.tagIds, [store.listTags()[0].id])
  assert.equal(store.listTargets().length, 0)
  assert.equal(port.textOf(WS1_PATH), '# Existing\nExisting body\n')
  assert.equal(port.writeCalls, writesBefore)
  assert.equal(port.backups.length, backupsBefore)

  const again = await engine.copyAgentsRules(ws1(), version, [
    { title: 'Existing', body: 'Existing body', categoryId: null, tagIds: [] },
    { title: 'New One', body: 'Body\nline', categoryId: null, tagIds: [] },
  ])
  assert.equal(again.createdCount, 0)
  assert.equal(again.skippedCount, 2)
  assert.equal(store.listRules().length, existingCount + 1)
})

test('batch copy is atomic on validation failure and rejects a changed source version', async () => {
  const { store, port, engine } = setup()
  const version = port.put(WS1_PATH, '## Alpha\nBody\n')
  const before = store.listRules().length

  await assert.rejects(
    engine.copyAgentsRules(ws1(), version, [
      { title: 'Valid first', body: 'Body', categoryId: null, tagIds: [] },
      { title: '', body: 'Broken second', categoryId: null, tagIds: [] },
    ]),
    (error) => error.code === 'VALIDATION',
  )
  assert.equal(store.listRules().length, before)

  await assert.rejects(
    engine.copyAgentsRules(ws1(), version, [
      { title: 'Valid', body: 'Body', categoryId: null, tagIds: [] },
      { title: 'Bad tag', body: 'Body', categoryId: null, tagIds: ['missing'] },
    ]),
    (error) => error.code === 'VALIDATION',
  )
  assert.equal(store.listRules().length, before)

  port.put(WS1_PATH, '## Changed\nBody\n')
  await assert.rejects(
    engine.copyAgentsRules(ws1(), version, [
      { title: 'After change', body: 'Body', categoryId: null, tagIds: [] },
    ]),
    (error) => error.code === 'WRITE_CONFLICT',
  )
  assert.equal(store.listRules().length, before)

  await assert.rejects(
    engine.copyAgentsRules(ws1(), port.put(WS1_PATH, 'same'), []),
    (error) => error.code === 'VALIDATION',
  )
  assert.equal(store.listRules().length, before)
})
