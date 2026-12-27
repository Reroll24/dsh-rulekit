import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BackupManager, DshWritebackPort } from '../lib/host/writeback/port.js'

test('host fs writes and rollback deletions pass the explicit per-call sandbox policy', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rulekit-port-'))
  try {
    const calls = []
    const fakeFs = {
      async resolve(path) { return { targetKey: path, displayPath: path } },
      async stat() { return { version: 'v1', type: 'file' } },
      async readText() { return 'old' },
      async writeText(...args) { calls.push({ op: 'write', args }); return { version: 'v2', operation: 'update' } },
      async deleteFile(...args) { calls.push({ op: 'delete', args }) },
    }
    const port = new DshWritebackPort(fakeFs, new BackupManager(root, 3))
    const target = {
      id: 'ws1', kind: 'workspace_file', path: 'C:/fake/ws1/AGENTS.md', workspacePath: 'C:/fake/ws1',
      members: [], revision: 1, updatedAt: '2026-01-01T00:00:00.000Z',
    }
    const snapshot = await port.preflight(target)
    assert.deepEqual(snapshot, { exists: true, version: 'v1', text: 'old' })
    const written = await port.write(target, 'new', snapshot)
    assert.equal(written.version, 'v2')
    const writeCall = calls.find((item) => item.op === 'write')
    assert.deepEqual(writeCall.args[2], { kind: 'replaceIfVersion', version: 'v1' })
    assert.equal(writeCall.args[4].mode, 'danger-full-access')
    assert.equal(writeCall.args[4].workspaceRoot, 'C:/fake/ws1')
    await port.remove(target, written)
    const deleteCall = calls.find((item) => item.op === 'delete')
    assert.deepEqual(deleteCall.args[1], { version: 'v2' })
    assert.equal(deleteCall.args[3].mode, 'danger-full-access')
    await port.backup(target, snapshot)
    assert.equal(await calls.length, 2)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
