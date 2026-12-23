import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from 'node:inspector/promises'
import { enableChinese } from './runtime.mjs'

// Exercise real V8 scope inspection with a miniature in-memory locale service.
function fixture(options) {
  const state = {enabled:false, locale:'en', messages:{hello:'Hello'},
    async setEnabled(value) { this.enabled = value },
    getSnapshot() { return this.locale },
    setLocale: value => change(value, {persist:true})
  }
  function change(value, {persist}) {
    if (persist || !state.enabled || options.fail) return false
    state.locale = document.documentElement.lang = value
    state.messages = {hello:'你好'}
    return true
  }
  return {state, getUILanguage:() => state.locale}
}

test('switches through native scopes without persisting, and skips Chinese', async t => {
  const session = new Session()
  session.connect()
  t.after(() => { session.disconnect(); delete globalThis.window; delete globalThis.document })
  const call = (method, params) => session.post(method, params)
  globalThis.document = {documentElement:{lang:'en'}, readyState:'complete'}
  const options = {fail:true}
  const {state,getUILanguage} = fixture(options)
  globalThis.window = {chrome:{i18n:{getUILanguage}},__APP_CONFIG__:{}}
  await assert.rejects(enableChinese(call,()=>{}), /切换失败/)
  assert.equal(state.enabled,false)
  options.fail = false
  await enableChinese(call,()=>{})
  assert.equal(state.locale,'zh-CN')
  assert.equal(state.enabled,true)
  await enableChinese((method,params) => {
    assert.equal(method,'Runtime.evaluate')
    return call(method,params)
  },()=>{})
  state.locale = document.documentElement.lang = 'en'
  options.fail = true
  await assert.rejects(enableChinese(call,()=>{}), /切换失败/)
  assert.equal(state.enabled,true)
  state.setLocale = () => { throw Error('must not persist') }
  await assert.rejects(enableChinese(call,()=>{}), /原生接口/)
  window.chrome.i18n.getUILanguage = () => 'en'
  await assert.rejects(enableChinese(call,()=>{}), /原生接口/)
})
