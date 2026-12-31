import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ZOOM_DEFAULT_PERCENT,
  ZOOM_MAX_PERCENT,
  ZOOM_MIN_PERCENT,
  ZOOM_STORAGE_KEY,
  normalizeZoomPercent,
  parseStoredZoomPercent,
} from '../lib/shared/uiZoom.js'

test('normalizes zoom percentages into the supported range', () => {
  assert.equal(normalizeZoomPercent(100), 100)
  assert.equal(normalizeZoomPercent('125'), 125)
  assert.equal(normalizeZoomPercent(12), ZOOM_MIN_PERCENT)
  assert.equal(normalizeZoomPercent(999), ZOOM_MAX_PERCENT)
  assert.equal(normalizeZoomPercent(112.6), 115)
  assert.equal(normalizeZoomPercent(113), 115)
  assert.equal(normalizeZoomPercent(82), 80)
  assert.equal(normalizeZoomPercent('abc'), ZOOM_DEFAULT_PERCENT)
  assert.equal(normalizeZoomPercent(null), ZOOM_DEFAULT_PERCENT)
  assert.equal(normalizeZoomPercent(undefined), ZOOM_DEFAULT_PERCENT)
  assert.equal(normalizeZoomPercent(Number.NaN), ZOOM_DEFAULT_PERCENT)
})

test('reads stored zoom percentages safely', () => {
  assert.equal(parseStoredZoomPercent(null), 100)
  assert.equal(parseStoredZoomPercent(''), 100)
  assert.equal(parseStoredZoomPercent('   '), 100)
  assert.equal(parseStoredZoomPercent('125'), 125)
  assert.equal(parseStoredZoomPercent('113'), 115)
  assert.equal(parseStoredZoomPercent('70'), ZOOM_MIN_PERCENT)
  assert.equal(parseStoredZoomPercent('garbage'), ZOOM_DEFAULT_PERCENT)
  assert.equal(ZOOM_STORAGE_KEY, 'dsh-rulekit.ui-zoom')
})
