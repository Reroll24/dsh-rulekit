import test from 'node:test'
import assert from 'node:assert/strict'
import {
  locateManagedBlock,
  mergeManagedBlock,
  readManagedBlock,
  renderManagedBlock,
} from '../lib/host/writeback/block.js'
import { BEGIN_MARKER, EMPTY_BLOCK_NOTICE, END_MARKER } from '../lib/shared/constants.js'

const alpha = { title: 'Alpha', body: 'First rule\n\nSecond paragraph' }
const beta = { title: 'Beta', body: 'Beta body' }

test('renders markers, notice, titles and bodies', () => {
  const block = renderManagedBlock([alpha])
  assert.ok(block.startsWith(BEGIN_MARKER))
  assert.ok(block.endsWith(END_MARKER))
  assert.match(block, /### Alpha\n\nFirst rule/)
  assert.match(renderManagedBlock([]), new RegExp(EMPTY_BLOCK_NOTICE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
})

test('creates a file only when there is something to write', () => {
  assert.equal(mergeManagedBlock(null, []), null)
  const created = mergeManagedBlock(null, [alpha])
  assert.ok(created?.endsWith('\n'))
  assert.equal(readManagedBlock(created), renderManagedBlock([alpha]))
  assert.equal(mergeManagedBlock('', []), '')
  assert.equal(mergeManagedBlock('existing text', []), 'existing text')
})

test('appends with sensible newline spacing and preserves existing text', () => {
  assert.equal(mergeManagedBlock('One line', [alpha]), `One line\n\n${renderManagedBlock([alpha])}\n`)
  assert.equal(mergeManagedBlock('One line\n', [alpha]), `One line\n\n${renderManagedBlock([alpha])}\n`)
  assert.equal(mergeManagedBlock('One line\n\n', [alpha]), `One line\n\n${renderManagedBlock([alpha])}\n`)
})

test('replaces only the managed block and keeps CRLF and BOM outside it', () => {
  const oldBlock = renderManagedBlock([alpha], '\r\n')
  const existing = `\uFEFFPrefix\r\n\r\n${oldBlock}\r\n\r\nSuffix untouched\r\n`
  const next = mergeManagedBlock(existing, [beta])
  assert.ok(next?.startsWith(`\uFEFFPrefix\r\n\r\n${BEGIN_MARKER}\r\n`))
  assert.ok(next?.endsWith(`${END_MARKER}\r\n\r\nSuffix untouched\r\n`))
  assert.equal(next?.includes('First rule'), false)
  assert.match(next ?? '', /### Beta\r\n\r\nBeta body/)
  assert.equal(next?.replace(renderManagedBlock([beta], '\r\n'), oldBlock), existing)
})

test('removing the final rule keeps an allocated empty block', () => {
  const existing = `Outside\n\n${renderManagedBlock([alpha])}\n`
  const next = mergeManagedBlock(existing, [])
  assert.ok(next?.startsWith('Outside\n\n'))
  assert.ok(next?.includes(EMPTY_BLOCK_NOTICE))
  assert.equal(next?.includes('First rule'), false)
  assert.ok(next?.endsWith(`${END_MARKER}\n`))
})

test('malformed, reversed and duplicate markers are rejected', () => {
  for (const text of [
    `text ${BEGIN_MARKER}`,
    `text ${END_MARKER}`,
    `${END_MARKER}${BEGIN_MARKER}`,
    `${BEGIN_MARKER}one${END_MARKER}${BEGIN_MARKER}two${END_MARKER}`,
  ]) {
    assert.throws(() => locateManagedBlock(text), (error) => error.code === 'MARKER_INVALID')
    assert.throws(() => mergeManagedBlock(text, [alpha]), (error) => error.code === 'MARKER_INVALID')
  }
})
