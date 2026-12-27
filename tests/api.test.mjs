import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { matchRoute, RulekitApi } from '../lib/host/api.js'
import { RulekitEngine } from '../lib/host/core/engine.js'
import { MemoryRulekitStore } from '../lib/host/store/memory.js'
import { MemoryWritebackPort } from '../lib/host/writeback/memory-port.js'
import { API_PREFIX } from '../lib/shared/constants.js'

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

test('matches every route used by the client and rejects wrong methods', () => {
  const p = API_PREFIX
  const cases = [
    ['GET', '/state', { name: 'state' }],
    ['GET', '/rules/r1', { name: 'rule', id: 'r1' }],
    ['GET', '/targets/global/preview', { name: 'target-preview', targetId: 'global' }],
    ['POST', '/rules', { name: 'rule', id: '' }],
    ['PUT', '/rules/r1', { name: 'rule', id: 'r1' }],
    ['POST', '/rules/r1/status', { name: 'rule-status', id: 'r1' }],
    ['POST', '/rules/r1/delete', { name: 'rule-delete', id: 'r1' }],
    ['POST', '/rules/r1/restore', { name: 'rule-restore', id: 'r1' }],
    ['POST', '/rules/r1/versions/v1/restore', { name: 'version-restore', id: 'r1', versionId: 'v1' }],
    ['POST', '/categories', { name: 'category-create' }],
    ['POST', '/categories/c1/rename', { name: 'category-rename', id: 'c1' }],
    ['POST', '/categories/c1', { name: 'category-rename', id: 'c1' }],
    ['POST', '/categories/c1/delete', { name: 'category-delete', id: 'c1' }],
    ['POST', '/tags', { name: 'tag-create' }],
    ['POST', '/tags/t1/rename', { name: 'tag-rename', id: 't1' }],
    ['POST', '/tags/t1', { name: 'tag-rename', id: 't1' }],
    ['POST', '/tags/t1/delete', { name: 'tag-delete', id: 't1' }],
    ['POST', '/targets/global/members', { name: 'member-add', targetId: 'global' }],
    ['PATCH', '/targets/global/members/r1', { name: 'member-toggle', targetId: 'global', ruleId: 'r1' }],
    ['POST', '/targets/global/members/r1/remove', { name: 'member-remove', targetId: 'global', ruleId: 'r1' }],
    ['PUT', '/targets/global/members/order', { name: 'member-reorder', targetId: 'global' }],
  ]
  for (const [method, path, expected] of cases) {
    assert.deepEqual(matchRoute(method, `${p}${path}`, p), expected, `${method} ${path}`)
  }
  const rejected = [
    ['PUT', '/rules/r1/delete'], ['PATCH', '/rules/r1/restore'], ['PUT', '/rules/r1/status'],
    ['DELETE', '/rules/r1'], ['POST', '/rules/r1'], ['POST', '/targets/global/members/order'],
    ['GET', '/categories/c1/rename'], ['POST', '/targets/global/members/r1'], ['PUT', '/targets/global/members/r1'],
  ]
  for (const [method, path] of rejected) {
    assert.equal(matchRoute(method, `${p}${path}`, p), null, `${method} ${path}`)
  }
})

test('category and tag rename work end to end over HTTP', async () => {
  const { api } = setup()
  let response = await call(api, 'POST', '/categories', { name: ' Work ' })
  assert.equal(response.status, 200)
  const category = response.json.state.categories[0]
  assert.equal(category.name, 'Work')
  response = await call(api, 'POST', `/categories/${category.id}/rename`, { name: ' Home ' })
  assert.equal(response.status, 200)
  assert.equal(response.json.state.categories[0].name, 'Home')
  response = await call(api, 'POST', `/categories/${category.id}`, { name: 'Legacy path' })
  assert.equal(response.status, 200)
  assert.equal(response.json.state.categories[0].name, 'Legacy path')

  response = await call(api, 'POST', '/tags', { name: 'Focus' })
  const tag = response.json.state.tags[0]
  response = await call(api, 'POST', `/tags/${tag.id}/rename`, { name: ' Deep work ' })
  assert.equal(response.status, 200)
  assert.equal(response.json.state.tags[0].name, 'Deep work')
  response = await call(api, 'POST', `/tags/${tag.id}`, { name: 'Legacy tag' })
  assert.equal(response.status, 200)
  assert.equal(response.json.state.tags[0].name, 'Legacy tag')
  response = await call(api, 'POST', `/tags/${tag.id}/delete`, {})
  assert.equal(response.status, 200)
  assert.deepEqual(response.json.state.tags, [])
})

test('malformed or missing update fields are rejected without changing the rule', async () => {
  const { api } = setup()
  let response = await call(api, 'POST', '/rules', { title: 'Keep me', body: 'original body' })
  assert.equal(response.status, 200)
  const created = response.json.state.rules[0]
  assert.equal(created.body, 'original body')
  assert.equal(created.versionCount, 1)

  for (const body of [
    { title: 'Keep me', body: 12345, categoryId: null, tagIds: [], expectedRevision: created.revision },
    { title: 'Keep me', body: 'changed', categoryId: 7, tagIds: [], expectedRevision: created.revision },
    { title: 'Keep me', body: 'changed', categoryId: null, tagIds: 'nope', expectedRevision: created.revision },
  ]) {
    response = await call(api, 'PUT', `/rules/${created.id}`, body)
    assert.equal(response.status, 422)
    assert.equal(response.json.ok, false)
  }
  response = await call(api, 'PUT', `/rules/${created.id}`, { title: 'Only title', expectedRevision: created.revision })
  assert.equal(response.status, 422)

  response = await call(api, 'GET', `/rules/${created.id}`)
  assert.equal(response.status, 200)
  assert.equal(response.json.detail.rule.body, 'original body')
  assert.equal(response.json.detail.rule.revision, created.revision)
  assert.equal(response.json.detail.rule.versions.length, 1)

  response = await call(api, 'POST', '/rules', { title: 'Bad status', body: '', status: 'deleted' })
  assert.equal(response.status, 422)
  response = await call(api, 'POST', '/rules', { title: 'Bad status', body: '', status: 5 })
  assert.equal(response.status, 422)
})

test('wrong methods, cross-origin writes and oversized bodies are rejected', async () => {
  const { api } = setup()
  let response = await call(api, 'POST', '/rules', { title: 'Method', body: 'body' })
  const rule = response.json.state.rules[0]
  response = await call(api, 'PUT', `/rules/${rule.id}/delete`, {})
  assert.equal(response.status, 404)
  response = await call(api, 'GET', `/rules/${rule.id}`)
  assert.equal(response.json.detail.rule.status, 'active')

  response = await call(api, 'POST', '/tags', { name: 'Blocked' }, { origin: 'http://evil.test' })
  assert.equal(response.status, 403)
  assert.equal(response.json.error.code, 'FORBIDDEN')
  response = await call(api, 'POST', '/tags', { name: 'Allowed' }, { origin: `http://${HOST}` })
  assert.equal(response.status, 200)

  response = await call(api, 'POST', '/tags', '{not json')
  assert.equal(response.status, 400)
  response = await call(api, 'POST', '/tags', 'x'.repeat(1024 * 1024 + 1))
  assert.equal(response.status, 400)
  assert.equal(response.json.error.code, 'BAD_REQUEST')
})

test('a maximum-length body full of JSON-escaped control characters is accepted', async () => {
  const { api } = setup()
  const body = '\u0001'.repeat(100_000)
  assert.ok(Buffer.byteLength(JSON.stringify({ title: 'Escaped', body })) > 512 * 1024)
  const response = await call(api, 'POST', '/rules', { title: 'Escaped', body })
  assert.equal(response.status, 200)
  assert.equal(response.json.state.rules[0].body.length, 100_000)
})

test('HTTP undo restores a removed member in place, including an inactive rule', async () => {
  const { api, port } = setup()
  let response = await call(api, 'POST', '/rules', { title: 'Alpha', body: 'Alpha body' })
  const alpha = response.json.state.rules.find((rule) => rule.title === 'Alpha')
  response = await call(api, 'POST', '/rules', { title: 'Beta', body: 'Beta body' })
  const beta = response.json.state.rules.find((rule) => rule.title === 'Beta')
  for (const rule of [alpha, beta]) {
    response = await call(api, 'POST', '/targets/global/members', { ruleId: rule.id })
    assert.equal(response.status, 200)
  }
  assert.ok(port.textOf(GLOBAL_PATH).indexOf('Alpha body') < port.textOf(GLOBAL_PATH).indexOf('Beta body'))

  response = await call(api, 'POST', `/targets/global/members/${alpha.id}/remove`, {})
  assert.equal(response.status, 200)
  assert.deepEqual(response.json.state.targets[0].members.map((item) => item.ruleId), [beta.id])

  response = await call(api, 'POST', '/targets/global/members', { ruleId: alpha.id, writeEnabled: true, restore: true, position: 0 })
  assert.equal(response.status, 200)
  assert.deepEqual(response.json.state.targets[0].members.map((item) => item.ruleId), [alpha.id, beta.id])
  assert.ok(port.textOf(GLOBAL_PATH).indexOf('Alpha body') < port.textOf(GLOBAL_PATH).indexOf('Beta body'))

  response = await call(api, 'POST', `/rules/${alpha.id}/status`, { status: 'disabled', expectedRevision: alpha.revision })
  assert.equal(response.status, 200)
  response = await call(api, 'POST', `/targets/global/members/${alpha.id}/remove`, {})
  assert.equal(response.status, 200)
  response = await call(api, 'POST', '/targets/global/members', { ruleId: alpha.id, writeEnabled: true, restore: true, position: 0 })
  assert.equal(response.status, 200)
  assert.deepEqual(response.json.state.targets[0].members.map((item) => item.ruleId), [alpha.id, beta.id])
  assert.equal(response.json.state.targets[0].members[0].writeEnabled, true)
  assert.doesNotMatch(port.textOf(GLOBAL_PATH), /Alpha body/)
})

test('HTTP reorder rewrites the managed block in the new order and accepts a visible subset', async () => {
  const { api, port } = setup()
  const rules = []
  for (const title of ['Alpha', 'Beta', 'Gamma']) {
    const response = await call(api, 'POST', '/rules', { title, body: `${title} body` })
    rules.push(response.json.state.rules.find((rule) => rule.title === title))
  }
  for (const rule of rules) {
    const response = await call(api, 'POST', '/targets/global/members', { ruleId: rule.id })
    assert.equal(response.status, 200)
  }
  const [alpha, beta, gamma] = rules
  let response = await call(api, 'PUT', '/targets/global/members/order', { ruleIds: [gamma.id, alpha.id, beta.id] })
  assert.equal(response.status, 200)
  assert.equal(response.json.write.status, 'written')
  assert.deepEqual(response.json.state.targets[0].members.map((item) => item.ruleId), [gamma.id, alpha.id, beta.id])
  assert.ok(port.textOf(GLOBAL_PATH).indexOf('Gamma body') < port.textOf(GLOBAL_PATH).indexOf('Alpha body'))
  assert.ok(port.textOf(GLOBAL_PATH).indexOf('Alpha body') < port.textOf(GLOBAL_PATH).indexOf('Beta body'))

  // A subset only reshuffles the slots those members already occupy; Gamma stays first.
  response = await call(api, 'PUT', '/targets/global/members/order', { ruleIds: [beta.id, alpha.id] })
  assert.equal(response.status, 200)
  assert.deepEqual(response.json.state.targets[0].members.map((item) => item.ruleId), [gamma.id, beta.id, alpha.id])

  response = await call(api, 'PUT', '/targets/global/members/order', { ruleIds: [alpha.id, alpha.id, beta.id] })
  assert.equal(response.status, 422)
  response = await call(api, 'PUT', '/targets/global/members/order', { ruleIds: ['missing'] })
  assert.equal(response.status, 422)
  response = await call(api, 'POST', '/targets/global/members/order', { ruleIds: [alpha.id, beta.id] })
  assert.equal(response.status, 404)
})
