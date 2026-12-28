import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { matchRoute, RulekitApi } from '../lib/host/api.js'
import { RulekitEngine } from '../lib/host/core/engine.js'
import { MemoryRulekitStore } from '../lib/host/store/memory.js'
import { MemoryWritebackPort } from '../lib/host/writeback/memory-port.js'
import { API_PREFIX, BEGIN_MARKER, END_MARKER } from '../lib/shared/constants.js'

const GLOBAL_PATH = 'C:/fake/dsh/AGENTS.md'
const WS1_PATH = 'C:/fake/ws1/AGENTS.md'
const HOST = '127.0.0.1:13666'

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
  const views = () => [view('global', GLOBAL_PATH, 'global'), view('ws1', WS1_PATH)]
  const api = new RulekitApi({
    prefix: API_PREFIX,
    engine,
    listTargets: async () => views().map((item) => {
      const stored = store.getTarget(item.id)
      return stored ? { ...item, members: stored.members, revision: stored.revision, updatedAt: stored.updatedAt } : item
    }),
  })
  return { api, store, port, engine }
}

async function call(api, method, path, body, headers = {}) {
  const payload = body === undefined ? undefined : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8')
  const req = Readable.from(payload === undefined ? [] : [payload])
  req.method = method
  req.url = `${API_PREFIX}${path}`
  req.headers = { host: HOST, ...headers }
  let text = ''
  const res = {
    writableEnded: false,
    destroyed: false,
    statusCode: 200,
    headers: {},
    setHeader(name, value) { this.headers[name.toLowerCase()] = value },
    end(chunk) {
      if (chunk !== undefined) text += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8')
      this.writableEnded = true
    },
  }
  await api.handle(req, res)
  return { status: res.statusCode, headers: res.headers, json: text === '' ? null : JSON.parse(text) }
}

test('matches the AGENTS.md management routes and rejects wrong methods', () => {
  const p = API_PREFIX
  const cases = [
    ['GET', '/targets/ws1/agents', { name: 'agents-document', targetId: 'ws1' }],
    ['PUT', '/targets/ws1/agents', { name: 'agents-save', targetId: 'ws1' }],
    ['POST', '/targets/ws1/agents', { name: 'agents-save', targetId: 'ws1' }],
    ['POST', '/targets/ws1/agents/parse', { name: 'agents-parse', targetId: 'ws1' }],
    ['POST', '/targets/ws1/agents/copy-rules', { name: 'agents-copy', targetId: 'ws1' }],
  ]
  for (const [method, path, expected] of cases) {
    assert.deepEqual(matchRoute(method, `${p}${path}`, p), expected, `${method} ${path}`)
  }
  for (const [method, path] of [
    ['GET', '/targets/ws1/agents/parse'],
    ['DELETE', '/targets/ws1/agents'],
    ['POST', '/targets/ws1/agents/unknown'],
    ['GET', '/targets/ws1/agents/copy-rules'],
  ]) {
    assert.equal(matchRoute(method, `${p}${path}`, p), null, `${method} ${path}`)
  }
})

test('HTTP reads, guards and saves an AGENTS.md document', async () => {
  const { api, port } = setup()
  port.put(WS1_PATH, '\uFEFF# Old\r\nBody\r\n')

  let response = await call(api, 'GET', '/targets/ws1/agents')
  assert.equal(response.status, 200)
  const doc = response.json.document
  assert.equal(doc.text, '# Old\nBody\n')
  assert.equal(doc.bom, true)
  assert.equal(doc.eol, 'crlf')

  response = await call(api, 'PUT', '/targets/ws1/agents', { text: '# New\nBody\n', expectedVersion: doc.version })
  assert.equal(response.status, 200)
  assert.equal(response.json.write.status, 'written')
  assert.equal(port.textOf(WS1_PATH), '\uFEFF# New\r\nBody\r\n')
  const savedDoc = response.json.document

  response = await call(api, 'PUT', '/targets/ws1/agents', { text: 'stale', expectedVersion: doc.version })
  assert.equal(response.status, 409)
  assert.equal(response.json.error.code, 'WRITE_CONFLICT')
  assert.equal(port.textOf(WS1_PATH), '\uFEFF# New\r\nBody\r\n')

  response = await call(api, 'PUT', '/targets/ws1/agents', { text: 'missing version' })
  assert.equal(response.status, 400)
  response = await call(api, 'PUT', '/targets/ws1/agents', { text: 42, expectedVersion: savedDoc.version })
  assert.equal(response.status, 422)
  response = await call(api, 'PUT', '/targets/ws1/agents', { text: 'x', expectedVersion: savedDoc.version, confirmBlockChange: 'yes' })
  assert.equal(response.status, 400)
  response = await call(api, 'PUT', '/targets/ws1/agents', { text: 'x', expectedVersion: savedDoc.version }, { origin: 'http://evil.test' })
  assert.equal(response.status, 403)
})

test('HTTP save asks for confirmation when the managed block would change', async () => {
  const { api, port } = setup()
  const raw = `outside\n${BEGIN_MARKER}\n### Rule\nBody\n${END_MARKER}\n`
  port.put(WS1_PATH, raw)
  const doc = (await call(api, 'GET', '/targets/ws1/agents')).json.document
  const changed = doc.text.replace('Body', 'Changed body')
  let response = await call(api, 'PUT', '/targets/ws1/agents', { text: changed, expectedVersion: doc.version })
  assert.equal(response.status, 409)
  assert.equal(response.json.error.code, 'BLOCK_CONFIRM_REQUIRED')
  assert.equal(port.textOf(WS1_PATH), raw)
  assert.equal(port.backups.length, 0)

  response = await call(api, 'PUT', '/targets/ws1/agents', {
    text: changed,
    expectedVersion: doc.version,
    confirmBlockChange: true,
  })
  assert.equal(response.status, 200)
  assert.equal(response.json.write.status, 'written')
  assert.equal(port.backups.length, 1)
  assert.match(port.textOf(WS1_PATH), /Changed body/u)
})

test('HTTP parses and copies candidates without touching the source file', async () => {
  const { api, port } = setup()
  port.put(WS1_PATH, '# Source\n\n## Alpha\nAlpha body\n\n## Beta\nBeta body\n')
  const doc = (await call(api, 'GET', '/targets/ws1/agents')).json.document
  const original = doc.text

  let response = await call(api, 'POST', '/targets/ws1/agents/parse', { expectedVersion: doc.version })
  assert.equal(response.status, 200)
  assert.deepEqual(response.json.parse.candidates.map((item) => item.title), ['Alpha', 'Beta'])
  assert.equal(response.json.parse.uncovered.length, 0)

  response = await call(api, 'POST', '/targets/ws1/agents/copy-rules', {
    expectedVersion: doc.version,
    cards: [
      { title: 'Alpha', body: 'Alpha body', categoryId: null, tagIds: [] },
      { title: 'Alpha', body: 'Alpha body', categoryId: null, tagIds: [] },
    ],
  })
  assert.equal(response.status, 200)
  assert.equal(response.json.createdCount, 1)
  assert.equal(response.json.skippedCount, 1)
  assert.equal(response.json.state.rules.length, 1)
  assert.equal(response.json.state.rules[0].status, 'active')
  assert.equal(response.json.state.rules[0].versions, undefined)
  assert.ok(response.json.state.targets.every((target) => target.members.length === 0))
  assert.equal(port.textOf(WS1_PATH), original)
  assert.equal(port.writeCalls, 0)

  response = await call(api, 'POST', '/targets/ws1/agents/copy-rules', { expectedVersion: doc.version, cards: [] })
  assert.equal(response.status, 422)
  port.put(WS1_PATH, '# Changed\n')
  response = await call(api, 'POST', '/targets/ws1/agents/copy-rules', {
    expectedVersion: doc.version,
    cards: [{ title: 'Later', body: 'Body', categoryId: null, tagIds: [] }],
  })
  assert.equal(response.status, 409)
  assert.equal(response.json.error.code, 'WRITE_CONFLICT')

  response = await call(api, 'POST', '/targets/ws1/agents/parse', { expectedVersion: 'missing' })
  assert.equal(response.status, 409)
  response = await call(api, 'GET', '/targets/missing/agents')
  assert.equal(response.status, 404)
})
