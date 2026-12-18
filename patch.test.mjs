import test from 'node:test'
import assert from 'node:assert/strict'
import { enableChinese } from './patch.mjs'

const config = 'appConfigLocale:window.__APP_CONFIG__?.locale||void 0'
const old = `dRe({enabled:MQe(T,()=>Y.then(vb=>vb.storageService)),${config}})`
const current = `x7e({enabled:b7e(U,aa),storageService:aa(),${config}})`

test('2.41.3 accepts renamed identifiers and leaves surrounding code intact', () => {
  const input = old.replace('MQe', '$flag').replace('dRe', '_init')
  assert.equal(enableChinese('x();'+input+';y()'),
    `x();_init({enabled:true,locationSearch:"?locale=zh-CN",${config}});y()`)
})

test('2.42.0 preserves the storage service and config without invoking the flag', () => {
  let calls = 0
  const evaluate = new Function('x7e', 'aa', 'window', 'return '+enableChinese(current))
  const options = evaluate(value => value, () => ++calls, {__APP_CONFIG__: {locale:'fr'}})
  assert.deepEqual(options, {
    enabled:true, locationSearch:'?locale=zh-CN', storageService:1, appConfigLocale:'fr'
  })
  assert.equal(calls, 1)
})

test('handles line wraps, repeated minifier renames and whitespace', () => {
  const input = current.replaceAll('aa', '$_2').replace('b7e(U,', 'f( arg,\n')
    .replace('storageService:', 'storageService : ')
  assert.match(enableChinese(input), /storageService : \$_2\(\)/)
})

test('rejects unrelated flags, mismatched storage, duplicate or unknown initializers', () => {
  for (const input of ['', old.replace('appConfigLocale','other'), current.replace('aa()', 'bad()'),
    current.replace('storageService','different'), old+';'+current, old+';'+old]) {
    assert.throws(() => enableChinese(input), /版本不匹配/)
  }
})
