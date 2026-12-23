import { setTimeout as sleep } from 'node:timers/promises'
import { LaunchError } from './diagnostics.mjs'

const status = 'window.__APP_CONFIG__ && document.readyState !== "loading" && window.chrome?.i18n?.getUILanguage?.()'
const chinese = '(' + status + ') === "zh-CN" && document.documentElement.lang === "zh-CN"'

export async function enableChinese(call, log) {
  const evaluate = async expression => (await call('Runtime.evaluate',{expression})).result
  const properties = obj => call('Runtime.getProperties',{objectId:obj.objectId,ownProperties:true})
  const incompatible = new LaunchError('无法识别原生接口，请检查 Antigravity 版本。')

  // Only inspect local scopes, never the bundle or global scope.
  async function locals(fn) {
    const scopes = (await properties(fn)).internalProperties?.find(p => p.name === '[[Scopes]]')?.value
    if (!scopes) throw incompatible
    const entries = []
    for (const {value} of (await properties(scopes)).result.slice(0,2)) {
      if (!/^(Block|Closure) \(/.test(value?.description)) break
      entries.push(...(await properties(value)).result)
    }
    return entries
  }

  for (let i=0; !(await evaluate(status)).value; i++) {
    if (i >= 60) throw new LaunchError('等待国际化初始化超时')
    await sleep(200)
  }
  if ((await evaluate(chinese)).value) return log('界面已是 zh-CN，跳过切换')
  log('定位原生国际化接口')
  const getter = await evaluate('window.chrome.i18n.getUILanguage')
  const candidates = []
  for (const {value} of await locals(getter)) {
    if (value?.description !== 'Object') continue
    const fields = (await properties(value)).result
    const method = name => fields.find(p => p.name === name && p.value?.type === 'function')?.value
    if (method('setEnabled') && method('setLocale') && method('getSnapshot')) {
      candidates.push({instance:value, setter:method('setLocale')})
    }
  }
  if (candidates.length !== 1) throw incompatible
  const [{instance,setter}] = candidates
  // The public wrapper always persists. Resolve its delegate by binding, not a fixed minified name.
  const wrapper = setter.description.replace(/\s/g,'')
  const delegate = /^\(?([$\w]+)\)?=>([$\w]+)\(\1,\{persist:(?:!0|true)\}\)$/.exec(wrapper)?.[2]
  if (!delegate) throw incompatible
  const delegates = (await locals(setter)).filter(({name,value}) =>
    value?.type === 'function' && name === delegate)
  if (delegates.length !== 1) throw incompatible
  log('启用简体中文，不保存语言偏好')
  const {result} = await call('Runtime.callFunctionOn',{
    objectId:instance.objectId, arguments:[{objectId:delegates[0].value.objectId}],
    awaitPromise:true, returnByValue:true,
    functionDeclaration:`async function(change) {
      for (let i=0; i<60 && !Object.keys(this.messages).length; i++)
        await new Promise(resolve => setTimeout(resolve,200))
      if (this.isDisposed || !Object.keys(this.messages).length) return false
      const wasEnabled = this.enabled
      try {
        if (!wasEnabled) await this.setEnabled(true)
        await change('zh-CN',{persist:false})
        return this.enabled && this.locale === 'zh-CN' && Object.keys(this.messages).length > 0
      } finally {
        if (!wasEnabled && this.locale !== 'zh-CN') await this.setEnabled(false)
      }
    }`
  })
  if (!result?.value || !(await evaluate(chinese)).value) throw new LaunchError('原生接口切换失败，未验证到中文界面')
}
