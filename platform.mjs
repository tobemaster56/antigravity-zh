import { execFileSync, spawn } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, win32 } from 'node:path'

const windows = process.platform === 'win32'
const flags = ['--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0']
const run = (cmd, ...args) => execFileSync(cmd, args, {
  encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore']
}).trim()

export function windowsPaths(env) {
  const exe = 'Antigravity\\Antigravity.exe'
  return {
    apps: [
      env.LOCALAPPDATA && win32.join(env.LOCALAPPDATA, 'Programs', exe),
      env.ProgramFiles && win32.join(env.ProgramFiles, exe)
    ].filter(Boolean),
    portFile: win32.join(env.APPDATA, 'Antigravity', 'DevToolsActivePort')
  }
}

function powershell(script) {
  const shell = join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe')
  return run(shell, '-NoProfile', '-NonInteractive', '-Command', script)
}

export function debugPort(portFile) {
  if (!existsSync(portFile)) return null
  const port = Number(readFileSync(portFile, 'utf8').split('\n')[0])
  return ownsPort(port) ? port : null
}

export function shouldLaunchWindows(running, hasPort) {
  if (running && !hasPort) {
    throw Error('Antigravity 已在运行但没有可用调试端口。请保存工作，在系统托盘右键退出 Antigravity 后重试。')
  }
  return !running
}

export function startApp() {
  if (windows) {
    const { apps, portFile } = windowsPaths(process.env)
    const app = apps.find(path => existsSync(path))
    if (!app) throw Error('未找到 Antigravity.exe，请检查安装目录。')
    const running = powershell(
      'if (Get-Process -Name Antigravity -ErrorAction SilentlyContinue) { "running" }'
    ) === 'running'
    if (!shouldLaunchWindows(running, running && debugPort(portFile))) return portFile
    const child = spawn(app, flags, { detached: true, stdio: 'ignore' })
    child.unref()
    return portFile
  }
  if (process.platform !== 'darwin') throw Error('仅支持 macOS 和 Windows。')
  const app = '/Applications/Antigravity.app'
  if (!existsSync(app)) throw Error('未找到 ' + app)
  run('/usr/bin/open', '-a', app, '--args', ...flags)
  return join(homedir(), 'Library/Application Support/Antigravity/DevToolsActivePort')
}

export function ownsPort(port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) return false
  if (windows) {
    return powershell(`$ids = (Get-Process -Name Antigravity).Id
       $owner = (Get-NetTCPConnection -ErrorAction SilentlyContinue -LocalAddress 127.0.0.1 -LocalPort ${port} -State Listen).OwningProcess
       if ($owner -and $ids -contains $owner) { 'ok' }`) === 'ok'
  }
  const pids = run('/usr/bin/pgrep', '-x', 'Antigravity').split(/\s+/)
  return run('/usr/sbin/lsof', '-nP', '-a', '-p', pids.join(','), '-iTCP:'+port, '-sTCP:LISTEN')
    .includes('127.0.0.1:'+port+' ')
}
