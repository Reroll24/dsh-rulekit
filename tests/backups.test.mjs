import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BackupManager } from '../lib/host/writeback/port.js'

test('rotates backups per target and keeps exact previous text', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rulekit-backups-'))
  try {
    const backups = new BackupManager(root, 3)
    for (let index = 0; index < 6; index += 1) await backups.backup('ws:one', `text-${index}`)
    const dir = backups.dirFor('ws:one')
    const names = (await readdir(dir)).filter((name) => name.endsWith('.bak')).sort()
    assert.equal(names.length, 3)
    for (const name of names) assert.match(await readFile(join(dir, name), 'utf8'), /^text-\d$/)
    await backups.backup('global', 'only')
    assert.equal((await readdir(backups.dirFor('global'))).length, 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
