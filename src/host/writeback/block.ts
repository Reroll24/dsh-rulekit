/*
 * Portions adapted from dsh-rules-commands 0.3.0
 * (commit 6947e5cda474c4af8d05ae62c07a206397a3e74f),
 * Copyright (c) 2026 dsh-rules-commands contributors.
 * Those portions remain under the MIT License; see LICENSE-MIT.
 */
import { BEGIN_MARKER, BLOCK_NOTICE, EMPTY_BLOCK_NOTICE, END_MARKER } from '../../shared/constants.ts'
import { DomainError } from '../../shared/errors.ts'
import type { RuleRecord } from '../../shared/types.ts'

export interface ManagedBlockRange {
  begin: number
  end: number
}

export function detectEol(text: string): '\n' | '\r\n' {
  return text.includes('\r\n') ? '\r\n' : '\n'
}

/** Locate the single plugin-owned block; partial, duplicated, or reversed markers are fatal. */
export function locateManagedBlock(text: string): ManagedBlockRange | null {
  if (typeof text !== 'string') return null
  const begin = text.indexOf(BEGIN_MARKER)
  const end = text.indexOf(END_MARKER)
  if (begin === -1 && end === -1) return null
  if (begin === -1 || end === -1 || end < begin) {
    throw new DomainError(
      'MARKER_INVALID',
      'AGENTS.md 中的 dsh-rulekit 托管标记不完整或顺序错误，已拒绝写入。请先手工修复或移除残留标记。',
    )
  }
  const secondBegin = text.indexOf(BEGIN_MARKER, begin + BEGIN_MARKER.length)
  const secondEnd = text.indexOf(END_MARKER, end + END_MARKER.length)
  if (secondBegin !== -1 || secondEnd !== -1) {
    throw new DomainError('MARKER_INVALID', 'AGENTS.md 中存在多组 dsh-rulekit 托管标记，已拒绝写入。')
  }
  return { begin, end: end + END_MARKER.length }
}

/** Render the complete managed block, including both markers. */
export function renderManagedBlock(rules: readonly Pick<RuleRecord, 'title' | 'body'>[], eol: '\n' | '\r\n' = '\n'): string {
  const lines: string[] = [BEGIN_MARKER, BLOCK_NOTICE, '']
  if (rules.length === 0) {
    lines.push(EMPTY_BLOCK_NOTICE)
  } else {
    for (const rule of rules) {
      lines.push(`### ${rule.title}`, '')
      const body = rule.body.replace(/\r\n?/gu, '\n').trim()
      if (body !== '') lines.push(...body.split('\n'), '')
    }
  }
  lines.push(END_MARKER)
  return lines.join(eol)
}

/**
 * Compute the next file text. Everything outside the managed block is kept
 * verbatim. Passing `null` for an absent file only creates it when there is
 * something to write.
 */
export function mergeManagedBlock(existingText: string | null, materialized: readonly Pick<RuleRecord, 'title' | 'body'>[]): string | null {
  if (existingText === null) {
    if (materialized.length === 0) return null
    return `${renderManagedBlock(materialized, '\n')}\n`
  }
  const range = locateManagedBlock(existingText)
  const eol = detectEol(existingText)
  const block = renderManagedBlock(materialized, eol)
  if (range !== null) {
    return existingText.slice(0, range.begin) + block + existingText.slice(range.end)
  }
  if (materialized.length === 0) return existingText
  if (existingText === '') return `${block}${eol}`
  let separator = `${eol}${eol}`
  if (existingText.endsWith(`${eol}${eol}`)) separator = ''
  else if (existingText.endsWith(eol)) separator = eol
  return `${existingText}${separator}${block}${eol}`
}

/** Text currently inside the plugin block, or null when the file has no block. */
export function readManagedBlock(text: string | null): string | null {
  if (text === null) return null
  const range = locateManagedBlock(text)
  return range === null ? null : text.slice(range.begin, range.end)
}
