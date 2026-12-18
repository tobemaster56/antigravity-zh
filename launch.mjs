import { enableChinese } from './patch.mjs'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { setTimeout as sleep } from 'node:timers/promises'

const app = '/Applications/Antigravity.app'
const portFile = homedir() + '/Library/Application Support/Antigravity/DevToolsActivePort'
const run = (cmd, ...args) => execFileSync(cmd, args, {encoding:'utf8', stdio:['ignore','pipe','ignore']}).trim()
function pid() {
  try { return run('pgrep', '-x', 'Antigravity') } catch { return '' }
}
async function findPage() {
  for (let i = 0; i < 60; i++) {
    await sleep(350)
    try {
      const port = Number(readFileSync(portFile, 'utf8').split('\n')[0])
      const listeners = run('/usr/sbin/lsof','-nP','-a','-p',pid(),'-iTCP:'+port,'-sTCP:LISTEN')
      if (!listeners.includes('127.0.0.1:'+port+' ')) continue
      const host = '127.0.0.1:'+port
      const pages = await (await fetch('http://'+host+'/json/list')).json()
      const page = pages.find(t => t.type === 'page' && /^http:\/\/127\.0\.0\.1:\d+\/(?:[?#]|$)/.test(t.url)
        && t.webSocketDebuggerUrl.startsWith('ws://'+host+'/devtools/page/'))
      if (page) return page
    } catch { /* Electron is still starting. */ }
  }
  throw Error('未找到可调试的主窗口，请用 ⌘Q 退出 Antigravity 后重新运行。')
}

async function inject(page) {
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  const pending = new Map()
  let id = 0
  function call(method, params = {}) {
    return new Promise((resolve,reject) => {
      pending.set(++id, {resolve,reject})
      ws.send(JSON.stringify({id,method,params}))
    })
  }
  async function evaluate(expression) {
    return (await call('Runtime.evaluate',{expression,returnByValue:true})).result.value
  }
  const timer = setTimeout(() => { console.error('验证超时，请检查窗口。'); process.exit(1) }, 30000)
  try {
    await new Promise((resolve,reject) => { ws.onopen = resolve; ws.onerror = reject })
    let patched = false, failure
    ws.onmessage = async event => {
      const msg = JSON.parse(event.data)
      if (msg.id) {
        const job = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) job.reject(Error(msg.error.message))
        else job.resolve(msg.result)
      } else if (msg.method === 'Fetch.requestPaused') {
        const {requestId, responseStatusCode, responseHeaders} = msg.params
        try {
          if (responseStatusCode !== 200) throw Error('main.js 响应异常')
          const {body,base64Encoded} = await call('Fetch.getResponseBody',{requestId})
          const js = base64Encoded ? Buffer.from(body,'base64').toString() : body
          const result = enableChinese(js)
          await call('Fetch.fulfillRequest',{requestId,responseCode:200,
            responseHeaders:responseHeaders.filter(h=>!/^(content-length|content-encoding|transfer-encoding|etag|cache-control)$/i.test(h.name))
              .concat({name:'Cache-Control',value:'no-store'}),
            body:Buffer.from(result).toString('base64')})
          patched = true
        } catch (err) {
          failure = err
          await call('Fetch.continueRequest',{requestId}).catch(()=>{})
        }
      }
    }
    const status = 'window.chrome?.i18n?.getUILanguage?.()'
    for (let i=0; i<50 && !await evaluate(status); i++) await sleep(200)
    if (await evaluate(status) === 'zh-CN') return
    const main = await evaluate('window.__APP_CONFIG__ && [...document.scripts].find(s=>new URL(s.src||location.href).pathname==="/main.js")?.src')
    if (!main || new URL(main).origin !== new URL(page.url).origin) throw Error('无法确认主脚本')
    await call('Fetch.enable',{patterns:[{urlPattern:new URL(main).origin+'/main.js*',resourceType:'Script',requestStage:'Response'}]})
    await call('Page.reload',{ignoreCache:true})
    for (let i=0; i<80; i++) {
      await sleep(200)
      if (failure) throw failure
      if (patched && await evaluate(status+'==="zh-CN" && document.documentElement.lang==="zh-CN" && performance.getEntriesByType("resource").some(e=>new URL(e.name).pathname==="/i18n/zh-CN.json") && /[一-龥]/.test(document.body.innerText)')) return
    }
    throw Error('未验证到中文界面')
  } finally {
    clearTimeout(timer)
    ws.close()
  }
}

if (!pid()) run('open','-a',app,'--args','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0')
await inject(await findPage())
console.log('当前 Antigravity 主窗口已启用简体中文。')
