import test from 'node:test'
import assert from 'node:assert/strict'
import { parseInline, parseMarkdown } from '../lib/shared/markdown.js'

test('parses headings, paragraphs, fenced code, quotes, lists and rules', () => {
  const blocks = parseMarkdown([
    '## Heading *one*',
    '',
    'First line',
    'second line',
    '',
    '```js',
    'const a = 1 < 2',
    '```',
    '',
    '> quoted **bold**',
    '',
    '- item one',
    '- item two',
    '',
    '1. first',
    '2. second',
    '',
    '---',
  ].join('\n'))
  assert.deepEqual(blocks.map((block) => block.type), ['heading', 'paragraph', 'code', 'quote', 'list', 'list', 'hr'])
  assert.equal(blocks[0].level, 2)
  assert.equal(blocks[0].children[1].type, 'em')
  assert.equal(blocks[1].children[1].type, 'break')
  assert.equal(blocks[2].lang, 'js')
  assert.equal(blocks[2].text, 'const a = 1 < 2')
  assert.equal(blocks[3].children[0].type, 'paragraph')
  assert.equal(blocks[3].children[0].children[1].type, 'strong')
  assert.equal(blocks[4].ordered, false)
  assert.equal(blocks[4].items.length, 2)
  assert.equal(blocks[5].ordered, true)
  assert.equal(blocks[5].items[1][0].text, 'second')
})

test('parses safe inline links and formatting while keeping HTML as plain text', () => {
  const nodes = parseInline('**bold** and `code` and [site](https://example.com/a?b=1) and <b>x</b> and ~~old~~')
  const types = nodes.map((node) => node.type)
  assert.deepEqual(types, ['strong', 'text', 'code', 'text', 'link', 'text', 'del'])
  const link = nodes.find((node) => node.type === 'link')
  assert.equal(link.href, 'https://example.com/a?b=1')
  assert.equal(link.children[0].text, 'site')
  assert.ok(nodes.some((node) => node.type === 'text' && node.text.includes('<b>x</b>')))

  const unsafe = parseInline('[click](javascript:alert(1))')
  assert.deepEqual(unsafe.map((node) => node.type), ['text'])
  assert.equal(unsafe[0].text, '[click](javascript:alert(1))')
})

test('unclosed fences and empty input stay stable', () => {
  assert.deepEqual(parseMarkdown(''), [])
  const blocks = parseMarkdown('```\nplain\nstill code')
  assert.equal(blocks.length, 1)
  assert.equal(blocks[0].type, 'code')
  assert.equal(blocks[0].text, 'plain\nstill code')
})
