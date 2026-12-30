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

test('discovers workspace targets through DSH 0.4 environments without workspace.path', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rulekit-discovery-04-'))
  try {
    const dshHome = join(root, 'dsh-home')
    const alpha = join(root, 'alpha')
    const beta = join(root, 'beta')
    await mkdir(dshHome, { recursive: true })
    await mkdir(join(alpha, 'nested'), { recursive: true })
    await mkdir(beta, { recursive: true })
    await writeFile(join(alpha, 'AGENTS.md'), 'alpha root')
    await writeFile(join(alpha, 'nested', 'AGENTS.md'), 'alpha nested')
    await writeFile(join(beta, 'AGENTS.md'), 'beta root')

    const registry = {
      list: () => [
        { id: 'ws-alpha', title: 'Alpha', defaultEnvironmentId: 'env-alpha' },
        { id: 'ws-alpha-copy', title: 'Alpha copy', defaultEnvironmentId: 'env-alpha-copy' },
        { id: 'ws-beta', title: 'Beta', defaultEnvironmentId: 'env-beta' },
        { id: 'ws-broken', title: 'Broken', defaultEnvironmentId: 'env-missing' },
      ],
      environments: {
        mainDirectory: (id) => {
          if (id === 'env-alpha' || id === 'env-alpha-copy') return alpha
          if (id === 'env-beta') return beta
          throw new Error('ENVIRONMENT_UNKNOWN')
        },
      },
    }

    const targets = await discoverTargets({ dshHome, workspaceRegistry: registry, storedTargets: [] })
    assert.equal(targets[0].id, GLOBAL_TARGET_ID)
    const alphaTargets = targets.filter((target) => target.workspaceId === 'ws-alpha')
    assert.deepEqual(alphaTargets.map((target) => target.relativePath), ['AGENTS.md', 'nested/AGENTS.md'])
    assert.ok(alphaTargets.every((target) => target.workspacePath === resolve(alpha)))
    assert.equal(targets.some((target) => target.workspaceId === 'ws-alpha-copy'), false)
    assert.deepEqual(
      targets.filter((target) => target.workspaceId === 'ws-beta').map((target) => target.relativePath),
      ['AGENTS.md'],
    )
    assert.equal(targets.some((target) => target.workspaceId === 'ws-broken'), false)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('prefers the DSH 0.4 environment directory and falls back to legacy workspace.path', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rulekit-discovery-fallback-'))
  try {
    const dshHome = join(root, 'dsh-home')
    const environmentDir = join(root, 'environment-dir')
    const legacyDir = join(root, 'legacy-dir')
    const fallbackDir = join(root, 'fallback-dir')
    await mkdir(dshHome, { recursive: true })
    await mkdir(environmentDir, { recursive: true })
    await mkdir(legacyDir, { recursive: true })
    await mkdir(fallbackDir, { recursive: true })
    await writeFile(join(environmentDir, 'AGENTS.md'), 'environment')
    await writeFile(join(legacyDir, 'AGENTS.md'), 'legacy')
    await writeFile(join(fallbackDir, 'AGENTS.md'), 'fallback')

    const registry = {
      list: () => [
        {
          id: 'ws-env',
          title: 'Environment',
          path: legacyDir,
          defaultEnvironmentId: 'env-1',
        },
        { id: 'ws-legacy', title: 'Legacy', path: legacyDir },
        {
          id: 'ws-fallback',
          title: 'Fallback',
          path: fallbackDir,
          defaultEnvironmentId: 'env-throws',
        },
        { id: 'ws-empty', title: 'Empty', defaultEnvironmentId: 'env-empty' },
        { id: 'ws-none', title: 'None' },
      ],
      environments: {
        mainDirectory: (id) => {
          if (id === 'env-1') return environmentDir
          if (id === 'env-empty') return ''
          throw new Error('ENVIRONMENT_UNKNOWN')
        },
      },
    }

    const targets = await discoverTargets({ dshHome, workspaceRegistry: registry, storedTargets: [] })
    const rootPathFor = (workspaceId) => {
      const target = targets.find((item) => item.workspaceId === workspaceId && item.relativePath === 'AGENTS.md')
      return target?.workspacePath
    }
    assert.equal(rootPathFor('ws-env'), resolve(environmentDir))
    assert.equal(rootPathFor('ws-legacy'), resolve(legacyDir))
    assert.equal(rootPathFor('ws-fallback'), resolve(fallbackDir))
    assert.equal(targets.some((target) => target.workspaceId === 'ws-empty'), false)
    assert.equal(targets.some((target) => target.workspaceId === 'ws-none'), false)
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
