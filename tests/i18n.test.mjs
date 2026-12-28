import test from 'node:test'
import assert from 'node:assert/strict'
import { zh, en, translateWith, apiErrorMessage, successMessageKey } from '../lib/shared/i18n.js'

const CJK = /[\u3400-\u9fff]/u

function placeholders(text) {
  return [...text.matchAll(/\{([a-zA-Z0-9_]+)\}/gu)].map((match) => match[1]).sort()
}

function translator(language) {
  const t = (key, params) => translateWith(language, key, params)
  t.language = language
  return t
}

test('English covers every Chinese key without leaking CJK or breaking placeholders', () => {
  const zhKeys = Object.keys(zh).sort()
  const enKeys = Object.keys(en).sort()
  assert.deepEqual(enKeys, zhKeys)
  assert.ok(zhKeys.length >= 198, `expected at least the original 198 UI keys, got ${zhKeys.length}`)
  for (const key of zhKeys) {
    assert.ok(typeof zh[key] === 'string' && zh[key].length > 0, `empty Chinese entry for ${key}`)
    assert.ok(typeof en[key] === 'string' && en[key].length > 0, `missing English entry for ${key}`)
    assert.equal(CJK.test(en[key]), false, `English entry ${key} contains CJK characters: ${en[key]}`)
    assert.deepEqual(placeholders(en[key]), placeholders(zh[key]), `placeholder mismatch for ${key}`)
  }
})

test('interpolation works in both languages and leaves unknown placeholders untouched', () => {
  assert.equal(translateWith('en', 'rules.toast.added', { title: 'Alpha' }), 'Added rule "Alpha"')
  assert.equal(translateWith('zh', 'rules.toast.added', { title: 'Alpha' }), '已加入规则「Alpha」')
  assert.equal(translateWith('en', 'lib.historyNote', { keep: 50, minKeep: 3, hotHours: 24 }), 'The latest 3 version(s) are always kept; all versions within 24 hours are kept; beyond that, each rule keeps its latest 50 version(s) (the hot window is exempt from this cap).')
  assert.equal(translateWith('en', 'rules.left.enabled', { enabled: 2 }), '2/{total} enabled')
})

test('server errors keep specific Chinese copy and are localized by code in English', () => {
  const tZh = translator('zh')
  const tEn = translator('en')
  const serverCodes = [
    'BAD_REQUEST', 'FORBIDDEN', 'NOT_FOUND', 'VALIDATION', 'STALE_REVISION', 'CONFLICT',
    'TARGET_UNAVAILABLE', 'MARKER_INVALID', 'BLOCK_CONFIRM_REQUIRED', 'WRITE_CONFLICT', 'WRITE_FAILED', 'STORAGE_FAILED', 'INTERNAL',
  ]
  for (const code of serverCodes) {
    const error = { code, message: `服务器原始提示-${code}` }
    assert.equal(apiErrorMessage(tZh, error), error.message, `Chinese should keep the server detail for ${code}`)
    const english = apiErrorMessage(tEn, error)
    assert.equal(english, translateWith('en', `error.${code}`))
    assert.equal(CJK.test(english), false, `English error for ${code} contains CJK`)
  }
  assert.equal(apiErrorMessage(tEn, { code: 'SOMETHING_NEW', message: '服务器原始提示' }), translateWith('en', 'error.UNKNOWN'))
  assert.equal(apiErrorMessage(tZh, { code: 'SOMETHING_NEW', message: '服务器原始提示' }), '服务器原始提示')
})

test('transport and malformed-response errors are localized without the raw server text', () => {
  const tZh = translator('zh')
  const tEn = translator('en')
  for (const t of [tZh, tEn]) {
    assert.equal(apiErrorMessage(t, { code: 'NETWORK', message: 'Failed to fetch' }), t('error.network'))
    assert.equal(apiErrorMessage(t, { code: 'BAD_RESPONSE', message: 'invalid JSON response' }), t('error.badResponse'))
    assert.equal(apiErrorMessage(t, { code: 'BAD_RESPONSE', message: 'invalid JSON response', details: { status: 502 } }), t('error.badResponseStatus', { status: 502 }))
  }
  assert.match(apiErrorMessage(tEn, { code: 'BAD_RESPONSE', message: 'invalid JSON response', details: { status: 502 } }), /HTTP 502/u)
})

test('mutation routes map to the right localized success toast in English', () => {
  const cases = [
    ['POST', '/rules', 'toast.ruleCreated'],
    ['PUT', '/rules/r%201', 'toast.ruleSaved'],
    ['POST', '/rules/r1/status', 'toast.ruleStatus'],
    ['POST', '/rules/r1/delete', 'toast.ruleDeleted'],
    ['POST', '/rules/r1/restore', 'toast.ruleRestored'],
    ['POST', '/rules/r1/versions/v1/restore', 'toast.versionRestored'],
    ['POST', '/categories', 'toast.categoryCreated'],
    ['POST', '/categories/c1', 'toast.categoryRenamed'],
    ['POST', '/categories/c1/rename', 'toast.categoryRenamed'],
    ['POST', '/categories/c1/delete', 'toast.categoryDeleted'],
    ['POST', '/tags', 'toast.tagCreated'],
    ['POST', '/tags/t1', 'toast.tagRenamed'],
    ['POST', '/tags/t1/rename', 'toast.tagRenamed'],
    ['POST', '/tags/t1/delete', 'toast.tagDeleted'],
    ['POST', '/targets/global/members', 'toast.operationDone'],
  ]
  for (const [method, path, key] of cases) {
    assert.equal(successMessageKey(method, path), key, `${method} ${path}`)
    assert.equal(CJK.test(translateWith('en', key)), false, `English success toast ${key} contains CJK`)
  }
})
