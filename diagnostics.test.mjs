import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { diagnose, LaunchError } from './diagnostics.mjs'

function directory(t) {
  const dir = mkdtempSync(join(tmpdir(), 'ag-log-'))
  t.after(() => rmSync(dir, {recursive:true, force:true}))
  return dir
}

test('normal success does not create a log', async t => {
  const dir = directory(t)
  assert.equal(await diagnose(false, log => log('OK'), [dir]), 0)
  assert.deepEqual(readdirSync(dir), [])
})

test('debug success writes a trace and falls back if the first path fails', async t => {
  const dir = directory(t)
  assert.equal(await diagnose(true, log => log('connected'), [join(dir,'missing'),dir]), 0)
  const text = readFileSync(join(dir,'antigravity-zh-debug.log'), 'utf8')
  assert.match(text, /connected/)
  assert.match(text, /已启用简体中文/)
})

test('normal failure saves safe context without raw exception data', async t => {
  const dir = directory(t)
  const result = await diagnose(false, async log => {
    log('CDP')
    throw Error('ws://127.0.0.1:1234/user?token=secret')
  }, [dir])
  assert.equal(result, 1)
  const text = readFileSync(join(dir,'antigravity-zh-debug.log'), 'utf8')
  assert.match(text, /CDP/)
  assert.doesNotMatch(text, /127\.0|secret|token|diagnostics.test/)
})

test('debug failure keeps an actionable error and replaces the previous report', async t => {
  const dir = directory(t)
  await diagnose(true, log => log('previous run'), [dir])
  assert.equal(await diagnose(true, () => { throw new LaunchError('验证超时') }, [dir]), 1)
  const text = readFileSync(join(dir,'antigravity-zh-debug.log'), 'utf8')
  assert.match(text, /验证超时/)
  assert.doesNotMatch(text, /previous run/)
})
