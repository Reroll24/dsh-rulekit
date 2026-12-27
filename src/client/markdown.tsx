import { useMemo, useRef, useState, type ReactNode } from 'react'
import { parseMarkdown, type InlineNode, type MarkdownBlock } from '../shared/markdown.ts'
import type { TranslationKey } from './i18n.ts'
import { Icon, cx } from './ui.tsx'

type Translate = (key: TranslationKey, params?: Record<string, string | number>) => string

function renderInline(nodes: readonly InlineNode[], keyPrefix: string): ReactNode[] {
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`
    if (node.type === 'text') return <span key={key}>{node.text}</span>
    if (node.type === 'break') return <br key={key} />
    if (node.type === 'code') return <code key={key} className="dsh-rk-md-inline-code">{node.text}</code>
    if (node.type === 'strong') return <strong key={key}>{renderInline(node.children, key)}</strong>
    if (node.type === 'em') return <em key={key}>{renderInline(node.children, key)}</em>
    if (node.type === 'del') return <del key={key}>{renderInline(node.children, key)}</del>
    const external = /^https?:/iu.test(node.href)
    return (
      <a key={key} href={node.href} {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}>
        {renderInline(node.children, key)}
      </a>
    )
  })
}

function renderBlocks(blocks: readonly MarkdownBlock[], keyPrefix = 'b'): ReactNode[] {
  return blocks.map((block, index) => {
    const key = `${keyPrefix}-${index}`
    if (block.type === 'heading') {
      const level = Math.min(6, Math.max(1, block.level))
      const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
      return <Tag key={key}>{renderInline(block.children, key)}</Tag>
    }
    if (block.type === 'paragraph') return <p key={key}>{renderInline(block.children, key)}</p>
    if (block.type === 'code') {
      return (
        <pre key={key} className="dsh-rk-md-code" data-lang={block.lang || undefined}>
          <code>{block.text}</code>
        </pre>
      )
    }
    if (block.type === 'quote') return <blockquote key={key}>{renderBlocks(block.children, key)}</blockquote>
    if (block.type === 'list') {
      const items = block.items.map((item, itemIndex) => <li key={`${key}-${itemIndex}`}>{renderInline(item, `${key}-${itemIndex}`)}</li>)
      return block.ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>
    }
    return <hr key={key} />
  })
}

/** Renders the simple Markdown subset as React nodes; raw HTML is never injected. */
export function MarkdownView({ source, className }: { source: string; className?: string }): ReactNode {
  const blocks = useMemo(() => parseMarkdown(source), [source])
  return <div className={cx('dsh-rk-md', className)}>{renderBlocks(blocks)}</div>
}

/** Read-only Markdown block with a one-click raw text / rendered toggle. */
export function MarkdownPane({
  source,
  t,
  className,
  defaultMode = 'rendered',
  emptyText,
}: {
  source: string
  t: Translate
  className?: string
  defaultMode?: 'rendered' | 'raw'
  emptyText?: string
}): ReactNode {
  const [mode, setMode] = useState<'rendered' | 'raw'>(defaultMode)
  const empty = emptyText ?? t('rules.detail.noBody')
  return (
    <div className={cx('dsh-rk-mdpane', mode === 'raw' && 'is-raw', className)}>
      <div className="dsh-rk-mdpane-bar">
        <span className="dsh-rk-mdpane-mode">{mode === 'rendered' ? t('markdown.rendered') : t('markdown.raw')}</span>
        <button
          type="button"
          className="dsh-rk-md-toggle"
          onClick={() => setMode((current) => current === 'rendered' ? 'raw' : 'rendered')}
          aria-label={mode === 'rendered' ? t('markdown.toggleToRaw') : t('markdown.toggleToRendered')}
        >
          <Icon name={mode === 'rendered' ? 'file' : 'eye'} size={12} />
          {mode === 'rendered' ? t('markdown.toggleToRaw') : t('markdown.toggleToRendered')}
        </button>
      </div>
      <div className="dsh-rk-mdpane-body">
        {mode === 'rendered'
          ? (source.trim() === '' ? <p className="dsh-rk-md-empty">{empty}</p> : <MarkdownView source={source} />)
          : <pre className="dsh-rk-md-raw">{source === '' ? empty : source}</pre>}
      </div>
    </div>
  )
}

interface SelectionEdit {
  text: string
  start: number
  end: number
}

/** Rule body editor: light formatting toolbar plus a rendered preview toggle. */
export function MarkdownEditor({
  value,
  onChange,
  t,
  disabled = false,
  placeholder,
}: {
  value: string
  onChange: (next: string) => void
  t: Translate
  disabled?: boolean
  placeholder?: string
}): ReactNode {
  const [preview, setPreview] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const applySelection = (transform: (text: string, start: number, end: number) => SelectionEdit) => {
    if (disabled) return
    const textarea = textareaRef.current
    const start = textarea?.selectionStart ?? value.length
    const end = textarea?.selectionEnd ?? value.length
    const result = transform(value, start, end)
    onChange(result.text)
    window.requestAnimationFrame(() => {
      const element = textareaRef.current
      if (!element) return
      element.focus()
      element.setSelectionRange(result.start, result.end)
    })
  }

  const wrap = (left: string, right: string, placeholder: string) => {
    applySelection((text, start, end) => {
      const selected = text.slice(start, end) || placeholder
      const before = text.slice(0, start) + left
      return { text: before + selected + right + text.slice(end), start: before.length, end: before.length + selected.length }
    })
  }

  const prefixLines = (makePrefix: (index: number) => string) => {
    applySelection((text, start, end) => {
      const lineStart = text.lastIndexOf('\n', start - 1) + 1
      const foundEnd = text.indexOf('\n', end)
      const lineEnd = foundEnd === -1 ? text.length : foundEnd
      const lines = text.slice(lineStart, lineEnd).split('\n')
      const prefixes = lines.map((_, index) => makePrefix(index))
      const allHave = lines.every((line, index) => line.startsWith(prefixes[index]!))
      const next = lines.map((line, index) => allHave ? line.slice(prefixes[index]!.length) : prefixes[index]! + line).join('\n')
      return { text: text.slice(0, lineStart) + next + text.slice(lineEnd), start: lineStart, end: lineStart + next.length }
    })
  }

  const insertLink = () => {
    applySelection((text, start, end) => {
      const label = text.slice(start, end) || t('markdown.linkLabel')
      const before = text.slice(0, start) + `[${label}](`
      const url = 'https://'
      return { text: before + url + ')' + text.slice(end), start: before.length, end: before.length + url.length }
    })
  }

  const insertAtCursor = (snippet: string, selectFrom: number, selectTo: number) => {
    applySelection((text, start, end) => {
      const at = start + snippet.length
      return { text: text.slice(0, start) + snippet + text.slice(end), start: at + selectFrom, end: at + selectTo }
    })
  }

  return (
    <div className={cx('dsh-rk-mdeditor', preview && 'is-preview', disabled && 'is-disabled')}>
      <div className="dsh-rk-md-toolbar" role="toolbar" aria-label={t('markdown.toolbar')}>
        {!preview ? (
          <div className="dsh-rk-md-tools">
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.heading')} aria-label={t('markdown.heading')} disabled={disabled} onClick={() => prefixLines(() => '## ')}>H2</button>
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.bold')} aria-label={t('markdown.bold')} disabled={disabled} onClick={() => wrap('**', '**', t('markdown.boldPlaceholder'))}><strong>B</strong></button>
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.italic')} aria-label={t('markdown.italic')} disabled={disabled} onClick={() => wrap('*', '*', t('markdown.italicPlaceholder'))}><em>I</em></button>
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.strike')} aria-label={t('markdown.strike')} disabled={disabled} onClick={() => wrap('~~', '~~', t('markdown.strikePlaceholder'))}><s>S</s></button>
            <span className="dsh-rk-md-tool-sep" aria-hidden="true" />
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.quote')} aria-label={t('markdown.quote')} disabled={disabled} onClick={() => prefixLines(() => '> ')}>❝</button>
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.bulletList')} aria-label={t('markdown.bulletList')} disabled={disabled} onClick={() => prefixLines(() => '- ')}>•</button>
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.orderedList')} aria-label={t('markdown.orderedList')} disabled={disabled} onClick={() => prefixLines((index) => `${index + 1}. `)}>1.</button>
            <span className="dsh-rk-md-tool-sep" aria-hidden="true" />
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.inlineCode')} aria-label={t('markdown.inlineCode')} disabled={disabled} onClick={() => wrap('`', '`', t('markdown.codePlaceholder'))}>&lt;/&gt;</button>
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.codeBlock')} aria-label={t('markdown.codeBlock')} disabled={disabled} onClick={() => wrap('\n```\n', '\n```\n', t('markdown.codePlaceholder'))}>▤</button>
            <button type="button" className="dsh-rk-md-tool is-text" title={t('markdown.link')} aria-label={t('markdown.link')} disabled={disabled} onClick={insertLink}>{t('markdown.linkShort')}</button>
            <button type="button" className="dsh-rk-md-tool" title={t('markdown.hr')} aria-label={t('markdown.hr')} disabled={disabled} onClick={() => insertAtCursor('\n\n---\n\n', 0, 0)}>—</button>
          </div>
        ) : <span className="dsh-rk-md-preview-label">{t('markdown.previewLabel')}</span>}
        <button
          type="button"
          className={cx('dsh-rk-md-toggle', preview && 'is-active')}
          onClick={() => setPreview((current) => !current)}
          aria-pressed={preview}
        >
          <Icon name={preview ? 'edit' : 'eye'} size={12} />
          {preview ? t('markdown.backToEdit') : t('markdown.preview')}
        </button>
      </div>
      {preview ? (
        <div className="dsh-rk-md-preview dsh-rk-mdpane-body">
          {value.trim() === '' ? <p className="dsh-rk-md-empty">{t('rules.detail.noBody')}</p> : <MarkdownView source={value} />}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          className="dsh-rk-md-textarea"
          value={value}
          rows={14}
          spellCheck={false}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          onDragStart={(event) => event.stopPropagation()}
          draggable={false}
        />
      )}
    </div>
  )
}
