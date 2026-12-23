import { LaunchError, diagnose } from './diagnostics.mjs'
import { enableChinese } from './runtime.mjs'
import { useLegacyPatch, enableChinese as patchScript } from './patch.mjs'
import { startApp, debugPort } from './platform.mjs'
import { setTimeout as sleep } from 'node:timers/promises'

async function findPage(portFile, log) {
  log('等待本机 CDP 调试端口')
  let verified = false
  const deadline = Date.now() + 25000
  while (Date.now() < deadline) {
    await sleep(350)
    try {
      const port = debugPort(portFile)
      if (!port) continue
      if (!verified) log('端口归属已验证，查找主窗口')
      verified = true
      const host = '127.0.0.1:'+port
      const pages = await (await fetch('http://'+host+'/json/list', {signal: AbortSignal.timeout(2000), redirect:'error'})).json()
      const page = pages.find(t => t.type === 'page' && /^http:\/\/127\.0\.0\.1:\d+\/(?:c\/[^/?#]+)?(?:[?#]|$)/.test(t.url)
        && t.webSocketDebuggerUrl.startsWith('ws://'+host+'/devtools/page/'))
      if (page) return page
    } catch { /* Electron is still starting. */ }
  }
  if (!verified) throw new LaunchError('未找到可验证的 CDP 调试端口，请完全退出 Antigravity 后重试。')
  throw new LaunchError('未找到可调试的主窗口，请完全退出 Antigravity 后重新运行。')
}

async function switchLanguage(page, version, log) {
  log('已找到主窗口，连接 CDP')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  const pending = new Map()
  let id = 0
  function call(method, params = {}) {
    return new Promise((resolve,reject) => {
      pending.set(++id, {resolve,reject,method})
      ws.send(JSON.stringify({id,method,params}))
    })
  }
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new LaunchError('验证超时，请检查窗口。')), 30000)
  })
  async function run() {
    await new Promise((resolve,reject) => { ws.onopen = resolve; ws.onerror = reject })
    log('CDP 已连接，检查界面语言')
    function handleReply(msg) {
      const job = pending.get(msg.id)
      if (!job) return
      pending.delete(msg.id)
      if (msg.error) job.reject(new LaunchError(`CDP ${job.method} 调用失败`))
      else job.resolve(msg.result)
    }
    if (!useLegacyPatch(version)) {
      log('使用原生国际化接口')
      ws.onmessage = event => handleReply(JSON.parse(event.data))
      return enableChinese(call, log)
    }
    log('使用旧版脚本补丁')
    async function evaluate(expression) {
      return (await call('Runtime.evaluate',{expression,returnByValue:true})).result.value
    }
    let patched = false, failure
    ws.onmessage = async event => {
      const msg = JSON.parse(event.data)
      if (msg.id) return handleReply(msg)
      if (msg.method === 'Fetch.requestPaused') {
        const {requestId, responseStatusCode, responseHeaders} = msg.params
        try {
          log('已拦截 main.js，HTTP ' + (Number.isInteger(responseStatusCode) ? responseStatusCode : '未知'))
          if (responseStatusCode !== 200) throw new LaunchError('main.js 响应异常')
          const {body,base64Encoded} = await call('Fetch.getResponseBody',{requestId})
          const js = base64Encoded ? Buffer.from(body,'base64').toString() : body
          const result = patchScript(js, log)
          await call('Fetch.fulfillRequest',{requestId,responseCode:200,
            responseHeaders:responseHeaders.filter(h=>!/^(content-length|content-encoding|transfer-encoding|etag|cache-control)$/i.test(h.name))
              .concat({name:'Cache-Control',value:'no-store'}),
            body:Buffer.from(result).toString('base64')})
          log('已返回修改后的脚本，验证中文资源和界面')
          patched = true
        } catch (err) {
          failure = err
          await call('Fetch.continueRequest',{requestId}).catch(()=>{})
        }
      }
    }
    const status = 'window.chrome?.i18n?.getUILanguage?.()'
    for (let i=0; i<50 && !await evaluate(status); i++) await sleep(200)
    if (await evaluate(status) === 'zh-CN') return log('界面已是 zh-CN，跳过注入')
    log('定位主脚本')
    const main = await evaluate('window.__APP_CONFIG__ && [...document.scripts].find(s=>new URL(s.src||location.href).pathname==="/main.js")?.src')
    if (!main || new URL(main).origin !== new URL(page.url).origin) throw new LaunchError('无法确认主脚本')
    await call('Fetch.enable',{patterns:[{urlPattern:new URL(main).origin+'/main.js*',resourceType:'Script',requestStage:'Response'}]})
    log('刷新窗口，等待 main.js 响应')
    await call('Page.reload',{ignoreCache:true})
    for (let i=0; i<80; i++) {
      await sleep(200)
      if (failure) throw failure
      if (patched && await evaluate(status+'==="zh-CN" && document.documentElement.lang==="zh-CN" && performance.getEntriesByType("resource").some(e=>new URL(e.name).pathname==="/i18n/zh-CN.json") && /[一-龥]/.test(document.body.innerText)')) return
    }
    if (!patched) throw new LaunchError('未拦截到 main.js 响应')
    throw new LaunchError('未验证到中文界面')
  }
  try {
    await Promise.race([run(), timeout])
  } finally {
    clearTimeout(timer)
    ws.close()
  }
}

const args = process.argv.slice(2)
const debug = args.length === 1 && args[0] === '--debug'
if (args.length && !debug) {
  console.log('用法: antigravity-zh [--debug | --help]\n启动前请先保存工作并完全退出原应用。失败时自动保存日志，--debug 同时输出并保存完整诊断步骤。')
  if (args.length !== 1 || !['--help', '-h'].includes(args[0])) process.exitCode = 1
} else {
  process.exitCode = await diagnose(debug, async log => {
    log('查找 Antigravity App')
    const {portFile, version} = await startApp(log)
    await switchLanguage(await findPage(portFile, log), version, log)
  })
}
