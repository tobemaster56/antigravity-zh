import test from 'node:test'
import assert from 'node:assert/strict'
import { enableChinese, initializer } from './patch.mjs'

test('only the i18n options change', () => {
  assert.equal(enableChinese(`x();const lang=${initializer};y()`),
    'x();const lang=dRe({enabled:true,locationSearch:"?locale=zh-CN"});y()')
})

test('rejects a changed initializer', () => {
  assert.throws(() => enableChinese(initializer.replace('MQe', 'other')), /版本不匹配/)
})

test('rejects duplicate matches', () => {
  assert.throws(() => enableChinese(initializer + ';' + initializer), /版本不匹配/)
})
