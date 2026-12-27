import { DomainError } from '../../shared/errors.ts'
import { keyCase } from '../core/paths.ts'
import type { TargetRecord } from '../../shared/types.ts'
import type { FileSnapshot, WritebackPort } from './port.ts'

interface MemoryFile {
  text: string
  version: string
}

/** Deterministic file port for tests and local harnesses (no disk access). */
export class MemoryWritebackPort implements WritebackPort {
  readonly files = new Map<string, MemoryFile>()
  readonly backups: Array<{ targetId: string; text: string }> = []
  readonly unavailable = new Set<string>()
  private revision = 0
  failNextWrite: DomainError | null = null
  failBackupFor: string | null = null
  writeCalls = 0
  failWriteCalls = new Set<number>()

  put(path: string, text: string): string {
    const version = `v${++this.revision}`
    this.files.set(keyCase(path), { text, version })
    return version
  }

  textOf(path: string): string | undefined {
    return this.files.get(keyCase(path))?.text
  }

  async preflight(target: TargetRecord): Promise<FileSnapshot> {
    if (this.unavailable.has(target.id)) throw new DomainError('TARGET_UNAVAILABLE', `目标不可用：${target.path}`)
    const current = this.files.get(keyCase(target.path))
    return current === undefined
      ? { exists: false, version: null, text: null }
      : { exists: true, version: current.version, text: current.text }
  }

  async write(target: TargetRecord, nextText: string, expected: FileSnapshot): Promise<FileSnapshot> {
    this.writeCalls += 1
    if (this.failNextWrite !== null) {
      const error = this.failNextWrite
      this.failNextWrite = null
      throw error
    }
    if (this.failWriteCalls.has(this.writeCalls)) {
      throw new DomainError('WRITE_FAILED', `模拟第 ${this.writeCalls} 次写入失败`)
    }
    if (this.unavailable.has(target.id)) throw new DomainError('TARGET_UNAVAILABLE', `目标不可用：${target.path}`)
    const key = keyCase(target.path)
    const current = this.files.get(key)
    if ((current?.version ?? null) !== expected.version) {
      throw new DomainError('WRITE_CONFLICT', `目标文件在写入前被修改：${target.path}`)
    }
    const version = `v${++this.revision}`
    this.files.set(key, { text: nextText, version })
    return { exists: true, version, text: nextText }
  }

  async remove(target: TargetRecord, current: FileSnapshot): Promise<void> {
    const key = keyCase(target.path)
    const existing = this.files.get(key)
    if (existing !== undefined && existing.version !== current.version) {
      throw new DomainError('WRITE_CONFLICT', `目标文件在撤销前被修改：${target.path}`)
    }
    this.files.delete(key)
  }

  async backup(target: TargetRecord, snapshot: FileSnapshot): Promise<void> {
    if (this.failBackupFor === target.id) throw new DomainError('WRITE_FAILED', '模拟备份失败')
    if (snapshot.exists && snapshot.text !== null) this.backups.push({ targetId: target.id, text: snapshot.text })
  }
}
