import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAgentsText, displayAgentsText, serializeAgentsText, agentsStyleOf } from '../lib/host/core/agents.js'
import { BEGIN_MARKER, END_MARKER, RULE_TITLE_MAX } from '../lib/shared/constants.js'

test('splits multi-heading documents by section and reports the preamble', () => {
  const source = [
    'Loose intro',
    '',
    '# Project rules',
    '',
    '## Alpha',
    'Alpha body',
    '',
    '### Nested',
    'Nested body',
    '',
    '## Beta',
    'Beta body',
    '',
    '```md',
    '## Not a heading',
    '```',
    '',
  ].join('\n')
  const result = parseAgentsText(source)
  assert.deepEqual(result.candidates.map((item) => item.title), ['Alpha', 'Nested', 'Beta'])
  assert.equal(result.candidates[0].body, 'Alpha body')
  assert.equal(result.candidates[1].body, 'Nested body')
  assert.ok(result.candidates[2].body.startsWith('Beta body'))
  assert.ok(result.candidates[2].body.includes('## Not a heading'))
  assert.equal(result.candidates[0].lineStart, 5)
  assert.equal(result.candidates[0].lineEnd, 6)
  assert.equal(result.uncovered.length, 1)
  assert.equal(result.uncovered[0].reason, 'preamble')
  assert.equal(result.uncovered[0].text, 'Loose intro')
  assert.equal(result.empty, false)
})

test('falls back to top-level list items when there are not multiple headings', () => {
  const source = [
    '# Rules',
    '',
    '- First rule',
    '  - detail',
    '- **Second** rule',
    '  continuation',
    '',
    'Loose tail',
    '',
    '- [Third](https://example.test) `rule`',
    '',
  ].join('\n')
  const result = parseAgentsText(source)
  assert.deepEqual(result.candidates.map((item) => item.title), ['First rule', 'Second rule', 'Third rule'])
  assert.equal(result.candidates[0].body, 'First rule\n  - detail')
  assert.match(result.candidates[1].body, /Second/u)
  assert.equal(result.uncovered.length, 1)
  assert.equal(result.uncovered[0].reason, 'loose')
  assert.equal(result.uncovered[0].text, 'Loose tail')
})

test('falls back to independent paragraphs when there are no headings or list items', () => {
  const source = 'First paragraph line 1\nline 2\n\nSecond paragraph\n\n---\n\nThird paragraph\n'
  const result = parseAgentsText(source)
  assert.deepEqual(result.candidates.map((item) => item.title), ['First paragraph line 1', 'Second paragraph', 'Third paragraph'])
  assert.equal(result.candidates[0].body, 'First paragraph line 1\nline 2')
  assert.equal(result.candidates[2].body, 'Third paragraph')
  assert.equal(result.uncovered.length, 1)
  assert.equal(result.uncovered[0].reason, 'loose')
  assert.equal(result.uncovered[0].text, '---')
})

test('supports setext headings and ignores headings inside fenced blocks', () => {
  const source = 'Alpha\n=====\nAlpha body\n\n```\nBeta\n----\n```\n\nBeta\n-----\nBeta body\n'
  const result = parseAgentsText(source)
  assert.deepEqual(result.candidates.map((item) => item.title), ['Alpha', 'Beta'])
  assert.equal(result.candidates[0].body, 'Alpha body\n\n```\nBeta\n----\n```')
  assert.equal(result.candidates[1].body, 'Beta body')
})

test('excludes the managed block from candidates and reports an empty outside area', () => {
  const source = [
    '## Kept',
    'Outside body',
    '',
    '## Second',
    'Second body',
    '',
    BEGIN_MARKER,
    'managed notice',
    '### Managed rule',
    'Should never be parsed',
    END_MARKER,
    '',
  ].join('\n')
  const result = parseAgentsText(source)
  assert.equal(result.managedBlockFound, true)
  assert.deepEqual(result.candidates.map((item) => item.title), ['Kept', 'Second'])
  assert.ok(!result.candidates[0].body.includes('Managed'))
  assert.equal(result.uncovered.length, 0)

  const onlyBlock = `${BEGIN_MARKER}\n### Inside\nBody\n${END_MARKER}\n`
  const empty = parseAgentsText(onlyBlock)
  assert.equal(empty.managedBlockFound, true)
  assert.equal(empty.candidates.length, 0)
  assert.equal(empty.uncovered.length, 0)
  assert.equal(empty.empty, true)
})

test('rejects partial, duplicated or reversed managed markers', () => {
  for (const source of [
    `${BEGIN_MARKER}\ntext`,
    `text\n${END_MARKER}`,
    `${END_MARKER}\ntext\n${BEGIN_MARKER}`,
    `${BEGIN_MARKER}\na\n${END_MARKER}\n${BEGIN_MARKER}\nb\n${END_MARKER}`,
  ]) {
    assert.throws(() => parseAgentsText(source), (error) => error.code === 'MARKER_INVALID')
  }
})

test('skips managed-block lines inside a section while keeping text after the block', () => {
  const source = [
    '# Doc',
    '',
    '## Section',
    'before',
    '',
    BEGIN_MARKER,
    '### Hidden',
    'inside managed block',
    END_MARKER,
    '',
    'after',
    '',
  ].join('\n')
  const result = parseAgentsText(source)
  assert.deepEqual(result.candidates.map((item) => item.title), ['Section'])
  const body = result.candidates[0].body
  assert.ok(body.startsWith('before'))
  assert.ok(body.endsWith('after'))
  assert.ok(!body.includes('Hidden'))
  assert.ok(!body.includes('inside managed block'))
  assert.ok(!body.includes('<!--'))
})

test('truncates long titles and reports oversized sections as uncovered', () => {
  const longTitle = 'T'.repeat(RULE_TITLE_MAX + 40)
  const oversized = 'x'.repeat(100_001)
  const source = `## ${longTitle}\nshort body\n\n## Huge\n${oversized}\n`
  const result = parseAgentsText(source)
  assert.equal(result.candidates.length, 1)
  assert.equal(result.candidates[0].title.length, RULE_TITLE_MAX)
  assert.ok(result.candidates[0].title.endsWith('…'))
  assert.equal(result.uncovered.length, 1)
  assert.equal(result.uncovered[0].reason, 'oversized')
  assert.ok(result.uncovered[0].text.length > 100_000)
})

test('normalizes BOM and CRLF for display while restoring the original style on save', () => {
  const raw = '\uFEFF## Alpha\r\n\r\nAlpha body\r\n\r\n## Beta\r\nBeta body\r\n'
  const text = displayAgentsText(raw)
  assert.equal(text, '## Alpha\n\nAlpha body\n\n## Beta\nBeta body\n')
  const style = agentsStyleOf(raw)
  assert.deepEqual(style, { bom: true, eol: 'crlf' })
  assert.equal(serializeAgentsText('# Changed\nBody\n', style), '\uFEFF# Changed\r\nBody\r\n')
  const parsed = parseAgentsText(raw)
  assert.deepEqual(parsed.candidates.map((item) => item.title), ['Alpha', 'Beta'])
})
