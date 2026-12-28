/*
 * Portions adapted from dsh-rules-commands 0.3.0
 * (commit 6947e5cda474c4af8d05ae62c07a206397a3e74f),
 * Copyright (c) 2026 dsh-rules-commands contributors.
 * Those portions remain under the MIT License; see LICENSE-MIT.
 */
import { randomBytes } from 'node:crypto'
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { DomainError, errorText } from '../../shared/errors.ts'
import type { TargetRecord } from '../../shared/types.ts'

export interface FileSnapshot {
  exists: boolean
  version: string | null
  text: string | null
}

export interface WritebackPort {
  preflight(target: TargetRecord): Promise<FileSnapshot>
  write(target: TargetRecord, nextText: string, expected: FileSnapshot): Promise<FileSnapshot>
  remove(target: TargetRecord, current: FileSnapshot): Promise<void>
  backup(target: TargetRecord, snapshot: FileSnapshot): Promise<void>
}

/** Minimal structural contract of DSH's host `ctx.fs` service. */
export interface DshFsLike {
  resolve(path: string, opts?: { cwd?: string; signal?: AbortSignal }): Promise<{ targetKey: string; displayPath: string }>
  stat(target: { targetKey: string; displayPath: string }, signal?: AbortSignal): Promise<{ version: string; type: string } | undefined>
  readText(target: { targetKey: string; displayPath: string }, signal?: AbortSignal): Promise<string>
  writeText(
    target: { targetKey: string; displayPath: string },
    content: string,
    expected?: { kind: 'createIfAbsent' } | { kind: 'replaceIfVersion'; version: string },
    signal?: AbortSignal,
    sandboxPolicy?: { mode: 'danger-full-access'; workspaceRoot: string },
  ): Promise<{ version: string; operation: 'create' | 'update' }>
  deleteFile(
    target: { targetKey: string; displayPath: string },
    expected?: { version: string },
    signal?: AbortSignal,
    sandboxPolicy?: { mode: 'danger-full-access'; workspaceRoot: string },
  ): Promise<unknown>
}

export class BackupManager {
  private readonly root: string
  private readonly keep: number

  constructor(root: string, keep = 20) {
    this.root = root
    this.keep = Math.max(1, Math.trunc(keep))
  }

  dirFor(targetId: string): string {
    return join(this.root, targetId.replace(/[^a-zA-Z0-9_-]/gu, '_'))
  }

  async backup(targetId: string, text: string): Promise<void> {
    const dir = this.dirFor(targetId)
    await mkdir(dir, { recursive: true })
    const stamp = new Date().toISOString().replace(/[:.]/gu, '-')
    const name = `AGENTS.md-${stamp}-${randomBytes(2).toString('hex')}.bak`
    await writeFile(join(dir, name), text, 'utf8')
    const names = (await readdir(dir)).filter((item) => /^AGENTS\.md-.*\.bak$/u.test(item)).sort()
    for (const item of names.slice(0, Math.max(0, names.length - this.keep))) {
      await rm(join(dir, item), { force: true })
    }
  }
}

function fsErrorCode(error: unknown): string {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') return error.code
  return ''
}

/** File port over DSH's version-guarded atomic filesystem service. */
export class DshWritebackPort implements WritebackPort {
  private readonly fs: DshFsLike
  private readonly backups: BackupManager

  constructor(fs: DshFsLike, backups: BackupManager) {
    this.fs = fs
    this.backups = backups
  }

  async preflight(target: TargetRecord): Promise<FileSnapshot> {
    let resolved
    try {
      resolved = await this.fs.resolve(target.path)
    } catch (error) {
      throw new DomainError('TARGET_UNAVAILABLE', `无法访问目标文件：${target.path}（${errorText(error)}）`)
    }
    try {
      const info = await this.fs.stat(resolved)
      if (info === undefined) return { exists: false, version: null, text: null }
      if (info.type !== 'file') {
        throw new DomainError('TARGET_UNAVAILABLE', `目标不是普通文件：${target.path}`)
      }
      const text = await this.fs.readText(resolved)
      return { exists: true, version: info.version, text }
    } catch (error) {
      if (error instanceof DomainError) throw error
      throw new DomainError('TARGET_UNAVAILABLE', `读取目标文件失败：${target.path}（${errorText(error)}）`)
    }
  }

  async write(target: TargetRecord, nextText: string, expected: FileSnapshot): Promise<FileSnapshot> {
    let resolved
    try {
      resolved = await this.fs.resolve(target.path)
      const intent = expected.exists && expected.version !== null
        ? { kind: 'replaceIfVersion' as const, version: expected.version }
        : { kind: 'createIfAbsent' as const }
      // DSH's default fs provider is session-sandboxed. This is a trusted host
      // write explicitly requested by a panel action, so it opts out per call.
      const policy = { mode: 'danger-full-access' as const, workspaceRoot: target.workspacePath ?? dirname(target.path) }
      const outcome = await this.fs.writeText(resolved, nextText, intent, undefined, policy)
      return { exists: true, version: outcome.version, text: nextText }
    } catch (error) {
      if (fsErrorCode(error) === 'FS_STALE_VERSION' || fsErrorCode(error) === 'FS_NOT_OBSERVED') {
        throw new DomainError('WRITE_CONFLICT', `目标文件在写入前被其他程序修改：${target.path}。请重试。`)
      }
      throw new DomainError('WRITE_FAILED', `写入目标文件失败：${target.path}（${errorText(error)}）`)
    }
  }

  async remove(target: TargetRecord, current: FileSnapshot): Promise<void> {
    try {
      const resolved = await this.fs.resolve(target.path)
      const policy = { mode: 'danger-full-access' as const, workspaceRoot: target.workspacePath ?? dirname(target.path) }
      await this.fs.deleteFile(resolved, current.version === null ? undefined : { version: current.version }, undefined, policy)
    } catch (error) {
      throw new DomainError('WRITE_FAILED', `撤销新建目标文件失败：${target.path}（${errorText(error)}）`)
    }
  }

  async backup(target: TargetRecord, snapshot: FileSnapshot): Promise<void> {
    if (!snapshot.exists || snapshot.text === null) return
    try {
      await this.backups.backup(target.id, snapshot.text)
    } catch (error) {
      throw new DomainError('WRITE_FAILED', `写入前备份失败：${target.path}（${errorText(error)}）`)
    }
  }
}
