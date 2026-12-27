export type InlineNode =
  | { type: 'text'; text: string }
  | { type: 'break' }
  | { type: 'code'; text: string }
  | { type: 'strong'; children: InlineNode[] }
  | { type: 'em'; children: InlineNode[] }
  | { type: 'del'; children: InlineNode[] }
  | { type: 'link'; href: string; children: InlineNode[] }

export type MarkdownBlock =
  | { type: 'heading'; level: number; children: InlineNode[] }
  | { type: 'paragraph'; children: InlineNode[] }
  | { type: 'code'; lang: string; text: string }
  | { type: 'quote'; children: MarkdownBlock[] }
  | { type: 'list'; ordered: boolean; items: InlineNode[][] }
  | { type: 'hr' }

function findClosing(text: string, marker: string, from: number): number {
  let index = text.indexOf(marker, from)
  while (index !== -1) {
    let slashes = 0
    for (let back = index - 1; back >= from && text[back] === '\\'; back -= 1) slashes += 1
    if (slashes % 2 === 0) return index
    index = text.indexOf(marker, index + 1)
  }
  return -1
}

function safeHref(raw: string): string | null {
  const href = raw.trim()
  if (/^(https?:|mailto:)/i.test(href) || href.startsWith('#') || href.startsWith('/')) return href
  return null
}

/** Small, dependency-free inline Markdown parser. Raw HTML stays plain text. */
export function parseInline(source: string): InlineNode[] {
  const nodes: InlineNode[] = []
  let plain = ''
  const flush = () => {
    if (plain !== '') {
      nodes.push({ type: 'text', text: plain })
      plain = ''
    }
  }
  let i = 0
  while (i < source.length) {
    const ch = source[i]!
    if (ch === '\\' && i + 1 < source.length) {
      plain += source[i + 1]!
      i += 2
      continue
    }
    if (ch === '\n') {
      flush()
      nodes.push({ type: 'break' })
      i += 1
      continue
    }
    if (ch === '`') {
      const close = source.indexOf('`', i + 1)
      if (close > i + 1) {
        flush()
        nodes.push({ type: 'code', text: source.slice(i + 1, close) })
        i = close + 1
        continue
      }
    }
    if (source.startsWith('**', i) || source.startsWith('__', i)) {
      const marker = source.slice(i, i + 2)
      const close = findClosing(source, marker, i + 2)
      if (close > i + 2) {
        flush()
        nodes.push({ type: 'strong', children: parseInline(source.slice(i + 2, close)) })
        i = close + 2
        continue
      }
    }
    if (source.startsWith('~~', i)) {
      const close = findClosing(source, '~~', i + 2)
      if (close > i + 2) {
        flush()
        nodes.push({ type: 'del', children: parseInline(source.slice(i + 2, close)) })
        i = close + 2
        continue
      }
    }
    if (ch === '*' || ch === '_') {
      const close = findClosing(source, ch, i + 1)
      if (close > i + 1 && source[i + 1] !== ' ' && source[close - 1] !== ' ') {
        flush()
        nodes.push({ type: 'em', children: parseInline(source.slice(i + 1, close)) })
        i = close + 1
        continue
      }
    }
    if (ch === '[') {
      const labelEnd = source.indexOf('](', i + 1)
      if (labelEnd !== -1) {
        const urlEnd = source.indexOf(')', labelEnd + 2)
        if (urlEnd !== -1) {
          const href = safeHref(source.slice(labelEnd + 2, urlEnd))
          if (href !== null) {
            flush()
            nodes.push({ type: 'link', href, children: parseInline(source.slice(i + 1, labelEnd)) })
            i = urlEnd + 1
            continue
          }
        }
      }
    }
    plain += ch
    i += 1
  }
  flush()
  return nodes
}

function isBlockStart(line: string): boolean {
  return /^\s{0,3}(?:#{1,6}\s|>|```|~~~|[-*+]\s|\d+[.)]\s)/.test(line)
    || /^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)
}

/** Block parser for the subset of Markdown shown in rules and history. */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/gu, '\n').split('\n')
  const blocks: MarkdownBlock[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]!
    if (line.trim() === '') {
      i += 1
      continue
    }
    const fence = /^\s{0,3}(```|~~~)\s*(\S*)\s*$/.exec(line)
    if (fence !== null) {
      const marker = fence[1]!
      const lang = fence[2] ?? ''
      i += 1
      const code: string[] = []
      while (i < lines.length && !lines[i]!.trim().startsWith(marker)) {
        code.push(lines[i]!)
        i += 1
      }
      if (i < lines.length) i += 1
      blocks.push({ type: 'code', lang, text: code.join('\n') })
      continue
    }
    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (heading !== null) {
      blocks.push({ type: 'heading', level: heading[1]!.length, children: parseInline(heading[2]!) })
      i += 1
      continue
    }
    if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line)) {
      blocks.push({ type: 'hr' })
      i += 1
      continue
    }
    if (/^\s{0,3}>\s?/.test(line)) {
      const quote: string[] = []
      while (i < lines.length && /^\s{0,3}>\s?/.test(lines[i]!)) {
        quote.push(lines[i]!.replace(/^\s{0,3}>\s?/, ''))
        i += 1
      }
      blocks.push({ type: 'quote', children: parseMarkdown(quote.join('\n')) })
      continue
    }
    const unordered = /^\s{0,3}[-*+]\s+(.*)$/.exec(line)
    const ordered = /^\s{0,3}\d+[.)]\s+(.*)$/.exec(line)
    if (unordered !== null || ordered !== null) {
      const isOrdered = ordered !== null
      const pattern = isOrdered ? /^\s{0,3}\d+[.)]\s+(.*)$/ : /^\s{0,3}[-*+]\s+(.*)$/
      const items: InlineNode[][] = []
      while (i < lines.length) {
        const match = pattern.exec(lines[i]!)
        if (match === null) break
        items.push(parseInline(match[1]!))
        i += 1
      }
      blocks.push({ type: 'list', ordered: isOrdered, items })
      continue
    }
    const paragraph: string[] = [line]
    i += 1
    while (i < lines.length && lines[i]!.trim() !== '' && !isBlockStart(lines[i]!)) {
      paragraph.push(lines[i]!)
      i += 1
    }
    blocks.push({ type: 'paragraph', children: parseInline(paragraph.join('\n')) })
  }
  return blocks
}
