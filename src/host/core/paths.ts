/*
 * Portions adapted from dsh-rules-commands 0.3.0
 * (commit 6947e5cda474c4af8d05ae62c07a206397a3e74f),
 * Copyright (c) 2026 dsh-rules-commands contributors.
 * Those portions remain under the MIT License; see LICENSE-MIT.
 */
import { createHash } from 'node:crypto'
import { basename, isAbsolute, relative, sep } from 'node:path'

export function keyCase(path: string): string {
  return process.platform === 'win32' ? path.toLowerCase() : path
}

export function targetIdForPath(canonicalPath: string): string {
  return createHash('sha256').update(keyCase(canonicalPath), 'utf8').digest('hex').slice(0, 24)
}

export function isWithinDirectory(candidate: string, root: string): boolean {
  const rel = relative(keyCase(root), keyCase(candidate))
  if (rel === '') return true
  if (isAbsolute(rel)) return false
  return rel !== '..' && !rel.startsWith(`..${sep}`)
}

export function directoryLabel(path: string): string {
  return basename(path) || path
}

export function relativeDisplayPath(root: string, file: string): string {
  const rel = relative(root, file)
  if (rel === '' || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return basename(file)
  return rel.split(sep).join('/')
}
