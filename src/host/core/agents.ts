import { BEGIN_MARKER, END_MARKER, RULE_BODY_MAX, RULE_TITLE_MAX } from '../../shared/constants.ts'
import { DomainError } from '../../shared/errors.ts'
import type {
  AgentsCandidate,
  AgentsDocument,
  AgentsEol,
  AgentsParseResult,
  AgentsUncovered,
  AgentsUncoveredReason,
} from '../../shared/types.ts'
import { locateManagedBlock } from '../writeback/block.ts'
import type { FileSnapshot } from '../writeback/port.ts'

interface SourceLine {
  text: string
  start: number
  end: number
}

interface Heading {
  line: number
  underlineLine?: number
  level: number
  raw: string
}

export interface AgentsStyle {
  bom: boolean
  eol: AgentsEol
}

export function agentsStyleOf(raw: string): AgentsStyle {
  const bom = raw.startsWith('\uFEFF')
  const body = bom ? raw.slice(1) : raw
  return { bom, eol: body.includes('\r\n') ? 'crlf' : 'lf' }
}

/** Editable text: BOM removed and line endings normalized to LF. */
export function displayAgentsText(raw: string): string {
  const body = raw.startsWith('\uFEFF') ? raw.slice(1) : raw
  return body.replace(/\r\n?/gu, '\n')
}

export function serializeAgentsText(text: string, style: AgentsStyle): string {
  const normalized = text.replace(/\r\n?/gu, '\n')
  const body = style.eol === 'crlf' ? normalized.replace(/\n/gu, '\r\n') : normalized
  return `${style.bom ? '\uFEFF' : ''}${body}`
}

export function toAgentsDocument(targetId: string, path: string, snapshot: FileSnapshot): AgentsDocument {
  const raw = snapshot.text ?? ''
  const style = raw === '' ? { bom: false, eol: 'lf' as const } : agentsStyleOf(raw)
  const text = displayAgentsText(raw)
  let markerError: string | undefined
  try {
    locateManagedBlock(text)
  } catch (error) {
    if (error instanceof DomainError) markerError = error.message
    else markerError = error instanceof Error ? error.message : String(error)
  }
  return {
    targetId,
    path,
    exists: snapshot.exists,
    version: snapshot.version,
    text,
    bom: style.bom,
    eol: style.eol,
    ...(markerError === undefined ? {} : { markerError }),
  }
}

/**
 * True when saving the proposed text would rewrite the plugin-owned managed
 * block or its markers. Invalid/partial marker states are treated as needing
 * confirmation whenever the text changes, so a repair is always explicit.
 */
export function wouldModifyManagedBlock(currentRaw: string, proposedRaw: string): boolean {
  const oldText = displayAgentsText(currentRaw)
  const newText = displayAgentsText(proposedRaw)
  const oldHasMarkers = oldText.includes(BEGIN_MARKER) || oldText.includes(END_MARKER)
  const newHasMarkers = newText.includes(BEGIN_MARKER) || newText.includes(END_MARKER)
  if (!oldHasMarkers && !newHasMarkers) return false
  try {
    const oldRange = locateManagedBlock(oldText)
    const newRange = locateManagedBlock(newText)
    if (oldRange !== null && newRange !== null) {
      return oldText.slice(oldRange.begin, oldRange.end) !== newText.slice(newRange.begin, newRange.end)
    }
    return oldRange !== newRange
  } catch {
    return true
  }
}

function truncateCodePoints(text: string, max: number): string {
  if (text.length <= max) return text
  let out = ''
  for (const char of text) {
    if (out.length + char.length > max - 1) break
    out += char
  }
  return `${out}…`
}

function plainFromMarkdown(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/gu, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1')
    .replace(/`([^`]+)`/gu, '$1')
    .replace(/[*_~]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim()
}

function deriveTitle(raw: string): string {
  const plain = plainFromMarkdown(raw)
  const fallback = plain === '' ? raw.replace(/\s+/gu, ' ').trim() : plain
  return truncateCodePoints(fallback, RULE_TITLE_MAX)
}

function splitSourceLines(text: string): SourceLine[] {
  const lines: SourceLine[] = []
  let start = 0
  for (let index = 0; index < text.length; index += 1) {
    if (text.charCodeAt(index) === 10) {
      lines.push({ text: text.slice(start, index), start, end: index })
      start = index + 1
    }
  }
  lines.push({ text: text.slice(start), start, end: text.length })
  return lines
}

function isBlank(lines: readonly SourceLine[], index: number): boolean {
  return lines[index]?.text.trim() === ''
}

function trimLineRange(lines: readonly SourceLine[], start: number, end: number): { start: number; end: number } | null {
  let first = start
  let last = end - 1
  while (first <= last && isBlank(lines, first)) first += 1
  while (last >= first && isBlank(lines, last)) last -= 1
  if (first > last) return null
  return { start: first, end: last }
}

function rangeText(lines: readonly SourceLine[], start: number, end: number, ignored?: readonly boolean[]): string {
  const chosen: string[] = []
  for (let index = start; index <= end; index += 1) {
    if (ignored?.[index]) continue
    chosen.push(lines[index]!.text)
  }
  return chosen.join('\n').trim()
}

function rangeSpan(lines: readonly SourceLine[], start: number, end: number): Pick<AgentsUncovered, 'sourceStart' | 'sourceEnd' | 'lineStart' | 'lineEnd'> {
  return {
    sourceStart: lines[start]!.start,
    sourceEnd: lines[end]!.end,
    lineStart: start + 1,
    lineEnd: end + 1,
  }
}

const LIST_ITEM_RE = /^( {0,3})(?:[-*+]|\d+[.)])[ \t]+(.*)$/u
const HEADING_RE = /^ {0,3}(#{1,6})[ \t]+(.*)$/u
const SETEXT_RE = /^ {0,3}(=+|-+)[ \t]*$/u
const HR_RE = /^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/u
const FENCE_OPEN_RE = /^ {0,3}(`{3,}|~{3,})/u
const FENCE_CLOSE_RE = /^ {0,3}(`{3,}|~{3,})[ \t]*$/u

function markFences(lines: readonly SourceLine[]): boolean[] {
  const fenced = new Array<boolean>(lines.length).fill(false)
  let open: { char: string; length: number } | null = null
  for (let index = 0; index < lines.length; index += 1) {
    const text = lines[index]!.text
    if (open !== null) {
      fenced[index] = true
      const close = FENCE_CLOSE_RE.exec(text)
      if (close && close[1]![0] === open.char && close[1]!.length >= open.length) open = null
      continue
    }
    const start = FENCE_OPEN_RE.exec(text)
    if (start) {
      open = { char: start[1]![0]!, length: start[1]!.length }
      fenced[index] = true
    }
  }
  return fenced
}

function findHeadings(lines: readonly SourceLine[], fenced: readonly boolean[]): Heading[] {
  const headings: Heading[] = []
  for (let index = 0; index < lines.length; index += 1) {
    if (fenced[index]) continue
    const text = lines[index]!.text
    const atx = HEADING_RE.exec(text)
    if (atx) {
      const raw = atx[2]!.trim().replace(/[ \t]+#+[ \t]*$/u, '').trim()
      if (raw !== '') headings.push({ line: index, level: atx[1]!.length, raw })
      continue
    }
    if (text.trim() === '' || LIST_ITEM_RE.test(text)) continue
    if (index + 1 >= lines.length || fenced[index + 1]) continue
    const setext = SETEXT_RE.exec(lines[index + 1]!.text)
    if (setext) {
      headings.push({
        line: index,
        underlineLine: index + 1,
        level: setext[1]![0] === '=' ? 1 : 2,
        raw: text.trim(),
      })
      index += 1
    }
  }
  return headings
}

function makeCandidate(
  lines: readonly SourceLine[],
  start: number,
  end: number,
  title: string,
  body: string,
): AgentsCandidate {
  return {
    title,
    body,
    ...rangeSpan(lines, start, end),
  }
}

function uncoveredFrom(
  lines: readonly SourceLine[],
  start: number,
  end: number,
  reason: AgentsUncoveredReason,
  ignored?: readonly boolean[],
): AgentsUncovered {
  return {
    text: rangeText(lines, start, end, ignored),
    ...rangeSpan(lines, start, end),
    reason,
  }
}

/**
 * Deterministic, offline split of an AGENTS.md text into candidate rules.
 * The managed block is excluded and never modified. Throws MARKER_INVALID when
 * the managed markers are partial, duplicated or reversed.
 */
export function parseAgentsText(text: string): AgentsParseResult {
  const source = displayAgentsText(text)
  const blockRange = locateManagedBlock(source)
  const masked = blockRange === null
    ? source
    : source.slice(0, blockRange.begin)
      + source.slice(blockRange.begin, blockRange.end).replace(/[^\n]/gu, ' ')
      + source.slice(blockRange.end)
  const lines = splitSourceLines(masked)
  const fenced = markFences(lines)
  const ignored = new Array<boolean>(lines.length).fill(false)
  if (blockRange !== null) {
    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index]!
      if (line.text.trim() === '' && line.end >= blockRange.begin && line.start <= blockRange.end) ignored[index] = true
    }
  }
  const headings = findHeadings(lines, fenced)
  const candidates: AgentsCandidate[] = []
  const uncovered: AgentsUncovered[] = []

  if (headings.length >= 2) {
    const preamble = trimLineRange(lines, 0, headings[0]!.line)
    if (preamble !== null) uncovered.push(uncoveredFrom(lines, preamble.start, preamble.end, 'preamble', ignored))
    for (let index = 0; index < headings.length; index += 1) {
      const heading = headings[index]!
      const contentStart = (heading.underlineLine ?? heading.line) + 1
      const contentEnd = index + 1 < headings.length ? headings[index + 1]!.line : lines.length
      const content = trimLineRange(lines, contentStart, contentEnd)
      if (content === null) continue
      const body = rangeText(lines, content.start, content.end, ignored)
      const title = deriveTitle(heading.raw)
      if (title === '') continue
      if (body.length > RULE_BODY_MAX) {
        uncovered.push(uncoveredFrom(lines, heading.line, content.end, 'oversized', ignored))
        continue
      }
      candidates.push(makeCandidate(lines, heading.line, content.end, title, body))
    }
    return { candidates, uncovered, managedBlockFound: blockRange !== null, empty: candidates.length === 0 && uncovered.length === 0 }
  }

  const structural = new Set<number>()
  for (const heading of headings) {
    structural.add(heading.line)
    if (heading.underlineLine !== undefined) structural.add(heading.underlineLine)
  }
  let topListIndent = Number.POSITIVE_INFINITY
  for (let index = 0; index < lines.length; index += 1) {
    if (fenced[index] || structural.has(index)) continue
    const match = LIST_ITEM_RE.exec(lines[index]!.text)
    if (match) topListIndent = Math.min(topListIndent, match[1]!.length)
  }
  const lineIsList = (index: number): boolean => {
    if (fenced[index] || structural.has(index)) return false
    const match = LIST_ITEM_RE.exec(lines[index]!.text)
    return match !== null && match[1]!.length === topListIndent
  }

  let firstListItem = -1
  for (let index = 0; index < lines.length; index += 1) {
    if (lineIsList(index)) { firstListItem = index; break }
  }

  if (firstListItem !== -1) {
    const covered = new Array<boolean>(lines.length).fill(false)
    let cursor = 0
    while (cursor < lines.length) {
      if (!lineIsList(cursor)) { cursor += 1; continue }
      const start = cursor
      const first = LIST_ITEM_RE.exec(lines[start]!.text)
      const itemLines: string[] = [first ? first[2]! : lines[start]!.text]
      let lastNonblank = start
      let next = start + 1
      let pendingBlank: number[] = []
      while (next < lines.length) {
        const raw = lines[next]!.text
        if (raw.trim() === '' && !fenced[next]) {
          pendingBlank.push(next)
          next += 1
          continue
        }
        if (structural.has(next)) break
        if (lineIsList(next)) break
        if (pendingBlank.length > 0) {
          const indented = /^(?: {2,}|\t)/u.test(raw)
          if (!indented && !fenced[next]) break
          for (const blank of pendingBlank) {
            if (!ignored[blank]) itemLines.push(lines[blank]!.text)
          }
          pendingBlank = []
        }
        itemLines.push(raw)
        lastNonblank = next
        next += 1
      }
      for (let index = start; index <= lastNonblank; index += 1) covered[index] = true
      const body = itemLines.join('\n').trim()
      const titleSource = (first ? first[2]! : '').trim() || body.split('\n').find((line) => line.trim() !== '') || ''
      const title = deriveTitle(titleSource)
      if (title !== '') {
        if (body.length > RULE_BODY_MAX) uncovered.push(uncoveredFrom(lines, start, lastNonblank, 'oversized', ignored))
        else candidates.push(makeCandidate(lines, start, lastNonblank, title, body))
      }
      cursor = Math.max(next, start + 1)
    }
    // Report non-list loose text and content separated from items by blank lines.
    let looseStart = -1
    let looseEnd = -1
    const flushLoose = () => {
      if (looseStart === -1) return
      const range = trimLineRange(lines, looseStart, looseEnd + 1)
      if (range !== null) {
        uncovered.push(uncoveredFrom(lines, range.start, range.end, range.start < firstListItem ? 'preamble' : 'loose', ignored))
      }
      looseStart = -1
      looseEnd = -1
    }
    for (let index = 0; index < lines.length; index += 1) {
      if (structural.has(index) || covered[index] || ignored[index] || isBlank(lines, index)) { flushLoose(); continue }
      if (looseStart === -1) looseStart = index
      looseEnd = index
    }
    flushLoose()
    return { candidates, uncovered, managedBlockFound: blockRange !== null, empty: candidates.length === 0 && uncovered.length === 0 }
  }

  // No headings and no top-level list items: fall back to independent paragraphs.
  let blockStart = -1
  let blockEnd = -1
  const flushBlock = () => {
    if (blockStart === -1) return
    const body = rangeText(lines, blockStart, blockEnd, ignored)
    const firstLine = lines[blockStart]!.text
    const title = deriveTitle(firstLine)
    if (title === '') {
      uncovered.push(uncoveredFrom(lines, blockStart, blockEnd, 'loose', ignored))
    } else if (body.length > RULE_BODY_MAX) {
      uncovered.push(uncoveredFrom(lines, blockStart, blockEnd, 'oversized', ignored))
    } else {
      candidates.push(makeCandidate(lines, blockStart, blockEnd, title, body))
    }
    blockStart = -1
    blockEnd = -1
  }
  for (let index = 0; index < lines.length; index += 1) {
    if (structural.has(index)) { flushBlock(); continue }
    const raw = lines[index]!.text
    if (!fenced[index] && HR_RE.test(raw)) {
      flushBlock()
      uncovered.push(uncoveredFrom(lines, index, index, 'loose'))
      continue
    }
    if (raw.trim() === '' && !fenced[index]) {
      flushBlock()
      continue
    }
    if (blockStart === -1) blockStart = index
    blockEnd = index
  }
  flushBlock()
  return { candidates, uncovered, managedBlockFound: blockRange !== null, empty: candidates.length === 0 && uncovered.length === 0 }
}
