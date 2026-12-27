import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { discoverTargets } from '../lib/host/discovery.js'
import { targetIdForPath } from '../lib/host/core/paths.js'
import { matchRoute } from '../lib/host/api.js'
import { API_PREFIX, GLOBAL_TARGET_ID } from '../lib/shared/constants.js'

test('discovers global and bounded workspace targets without duplicates', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rulekit-discovery-'))
  try {
    const dshHome = join(root, 'dsh-home')
    const parent = join(root, 'parent')
    const child = join(parent, 'packages', 'child')
    const missing = join(root, 'missing')
    await mkdir(dshHome, { recursive: true })
    await mkdir(join(parent, 'packages', 'web'), { recursive: true })
    await mkdir(join(parent, '.git'), { recursive: true })
    await mkdir(join(parent, 'node_modules', 'pkg'), { recursive: true })
    await mkdir(child, { recursive: true })
    await writeFile(join(dshHome, 'AGENTS.md'), 'global')
    await writeFile(join(parent, 'AGENTS.md'), 'parent root')
    await writeFile(join(parent, 'packages', 'web', 'AGENTS.md'), 'web')
    await writeFile(join(parent, '.git', 'AGENTS.md'), 'skip git')
    await writeFile(join(parent, 'node_modules', 'pkg', 'AGENTS.md'), 'skip modules')
    await writeFile(join(child, 'AGENTS.md'), 'child')

    const storedRoot = {
      id: targetIdForPath(resolve(join(parent, 'AGENTS.md'))),
      kind: 'workspace_file',
      path: resolve(join(parent, 'AGENTS.md')),
      workspacePath: resolve(parent),
      members: [{ ruleId: 'r1', writeEnabled: false, addedAt: '2026-01-01T00:00:00.000Z' }],
      revision: 3,
      updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const registry = {
      list: () => [
        { id: 'ws-parent', path: parent, title: 'Parent' },
        { id: 'ws-child', path: child, title: 'Child' },
        { id: 'ws-missing', path: missing, title: 'Missing' },
      ],
    }
    const targets = await discoverTargets({ dshHome, workspaceRegistry: registry, storedTargets: [storedRoot] })
    assert.equal(targets[0].id, GLOBAL_TARGET_ID)
    assert.equal(targets[0].kind, 'global')
    assert.equal(targets[0].available, true)
    const parentTargets = targets.filter((target) => target.workspaceId === 'ws-parent')
    assert.deepEqual(parentTargets.map((target) => target.relativePath), ['AGENTS.md', 'packages/web/AGENTS.md'])
    assert.equal(parentTargets[0].id, storedRoot.id)
    assert.deepEqual(parentTargets[0].members, storedRoot.members)
    assert.equal(parentTargets[0].revision, 3)
    assert.equal(parentTargets[1].available, true)
    const childTargets = targets.filter((target) => target.workspaceId === 'ws-child')
    assert.deepEqual(childTargets.map((target) => target.relativePath), ['AGENTS.md'])
    assert.equal(targets.some((target) => target.path.includes('.git') || target.path.includes('node_modules')), false)
    const missingTargets = targets.filter((target) => target.workspaceId === 'ws-missing')
    assert.equal(missingTargets.length, 1)
    assert.equal(missingTargets[0].available, false)
    assert.ok(missingTargets[0].unavailableReason)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('matches the host API routes deterministically', () => {
  assert.deepEqual(matchRoute('GET', `${API_PREFIX}/state`, API_PREFIX), { name: 'state' })
  assert.deepEqual(matchRoute('GET', `${API_PREFIX}/rules/abc`, API_PREFIX), { name: 'rule', id: 'abc' })
  assert.deepEqual(matchRoute('POST', `${API_PREFIX}/rules`, API_PREFIX), { name: 'rule', id: '' })
  assert.deepEqual(matchRoute('POST', `${API_PREFIX}/targets/ws1/members`, API_PREFIX), { name: 'member-add', targetId: 'ws1' })
  assert.deepEqual(matchRoute('PATCH', `${API_PREFIX}/targets/ws1/members/r1`, API_PREFIX), { name: 'member-toggle', targetId: 'ws1', ruleId: 'r1' })
  assert.deepEqual(matchRoute('POST', `${API_PREFIX}/targets/ws1/members/r1/remove`, API_PREFIX), { name: 'member-remove', targetId: 'ws1', ruleId: 'r1' })
  assert.deepEqual(matchRoute('GET', `${API_PREFIX}/targets/ws1/preview`, API_PREFIX), { name: 'target-preview', targetId: 'ws1' })
  assert.deepEqual(matchRoute('POST', `${API_PREFIX}/rules/r1/versions/v1/restore`, API_PREFIX), { name: 'version-restore', id: 'r1', versionId: 'v1' })
  assert.equal(matchRoute('GET', '/other/state', API_PREFIX), null)
})
