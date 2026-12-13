import assert from 'node:assert/strict'
import { test } from 'node:test'
import { selectOptics, startupOptics } from '../src/rendering/versions.ts'

test('each version starts in its own renderer on a branch or via an explicit mode', () => {
  for (const [name, optics] of Object.entries({
    default: 'ink',
    photoreal: 'v2',
    'ink-v2': 'ink-v2',
  })) {
    const branch = 'version/' + name
    assert.equal(startupOptics('development', branch), optics)
    assert.equal(startupOptics('production', branch), optics)
    assert.equal(startupOptics(name, 'version/photoreal'), optics)
    assert.equal(startupOptics(name, ''), optics)
  }
  assert.equal(startupOptics('production', 'main'), 'ink')
  assert.equal(startupOptics('development', ''), 'ink')
})

test('old links and the developer switch override the branch, invalid choices fall back', () => {
  assert.equal(selectOptics('ink', 'photoreal'), 'v2')
  assert.equal(selectOptics('ink', 'v2'), 'v2')
  assert.equal(selectOptics('v2', 'ink'), 'ink')
  assert.equal(selectOptics('ink-v2', null), 'ink-v2')
  assert.equal(selectOptics('v2', 'unknown'), 'v2')
})
