import { writeFileSync, renameSync, rmSync } from 'node:fs'
import { homedir, release } from 'node:os'
import { dirname, join } from 'node:path'

// Only launcher-authored messages may enter the report. Never serialize CDP or OS errors.
export class LaunchError extends Error {}

function logDirectories() {
  const dirs = [homedir()]
  if (process.platform === 'win32' && process.versions.bun) dirs.unshift(dirname(process.execPath))
  return dirs
}

function saveReport(dirs, text) {
  for (const dir of dirs) {
    const path = join(dir, 'antigravity-zh-debug.log')
    const temp = path + '.' + process.pid
    try {
      writeFileSync(temp, text, {flag:'wx', mode:0o600})
      try { renameSync(temp, path) } catch (err) { rmSync(temp); throw err }
      console.error('诊断日志已保存至 ' + path)
      return
    } catch { /* Try the user home if the executable directory is read-only. */ }
  }
  console.error('无法保存诊断日志，请检查目录写入权限。')
}

export async function diagnose(debug, launch, dirs = logDirectories()) {
  const lines = []
  function log(message) {
    const line = new Date().toISOString() + ' ' + message
    lines.push(line)
    if (debug) console.error(line)
  }
  log(`antigravity-zh 0.1.2 | ${process.platform} ${release()} ${process.arch}`)
  let code = 0
  try {
    await launch(log)
    const success = '当前 Antigravity 主窗口已启用简体中文。'
    lines.push(success)
    console.log(success)
  } catch (err) {
    code = 1
    const message = err instanceof LaunchError ? err.message : '启动或连接失败，请检查上一步并完全退出 Antigravity 后重试。'
    lines.push('[ERROR] ' + message)
    console.error(message)
  }
  if (debug || code) saveReport(dirs, lines.join('\n') + '\n')
  return code
}
