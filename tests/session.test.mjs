import test from 'node:test'
import assert from 'node:assert/strict'
import { hasCurrentSession } from '../lib/shared/session.js'

test('reports a current session from a main-view retention count', () => {
  assert.equal(hasCurrentSession({ byId: { a: { retainedBy: { mainView: 1 } } } }), true)
  assert.equal(hasCurrentSession({
    byId: {
      a: { retainedBy: { draft: 2 } },
      b: { retainedBy: { mainView: 1 } },
    },
  }), true)
})

test('has no current session without a retained main view', () => {
  assert.equal(hasCurrentSession({ byId: {} }), false)
  assert.equal(hasCurrentSession({ byId: { a: { retainedBy: { mainView: 0, draft: 1 } } } }), false)
  assert.equal(hasCurrentSession({ byId: { a: { retainedBy: {} } } }), false)
  assert.equal(hasCurrentSession({ byId: { a: {} } }), false)
  assert.equal(hasCurrentSession({ byId: { a: undefined } }), false)
  assert.equal(hasCurrentSession({}), false)
  assert.equal(hasCurrentSession(null), false)
  assert.equal(hasCurrentSession(undefined), false)
})
