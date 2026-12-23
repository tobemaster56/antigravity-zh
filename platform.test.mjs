import test from 'node:test'
import assert from 'node:assert/strict'
import { windowsPaths, ownsPort, shouldLaunchWindows } from './platform.mjs'

test('uses Windows install roots and the roaming Electron profile', () => {
  const paths = windowsPaths({
    LOCALAPPDATA: 'C:\\Users\\小明\\AppData\\Local',
    ProgramFiles: 'C:\\Program Files',
    APPDATA: 'D:\\Roaming'
  })
  assert.deepEqual(paths.apps, [
    'C:\\Users\\小明\\AppData\\Local\\Programs\\Antigravity\\Antigravity.exe',
    'C:\\Program Files\\Antigravity\\Antigravity.exe'
  ])
  assert.equal(paths.portFile, 'D:\\Roaming\\Antigravity\\DevToolsActivePort')
})

test('invalid ports are rejected before calling system tools', () => {
  for (const port of [0, -1, 65536, 3.5, NaN]) assert.equal(ownsPort(port), false)
})

test('Windows skips a second launch and explains an existing non-debug tray instance', () => {
  assert.equal(shouldLaunchWindows(false, false), true)
  assert.equal(shouldLaunchWindows(true, true), false)
  assert.throws(() => shouldLaunchWindows(true, false), /系统托盘/)
})

test('Windows detects a tray process and reuses its verified port', {
  skip: process.platform !== 'win32'
}, async t => {
  const { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } = await import('node:fs')
  const { tmpdir } = await import('node:os')
  const { join, dirname } = await import('node:path')
  const { spawn } = await import('node:child_process')
  const { once } = await import('node:events')
  const { startApp } = await import('./platform.mjs')
  const root = mkdtempSync(join(tmpdir(), 'ag-zh-'))
  const { apps: [exe], portFile } = windowsPaths({ LOCALAPPDATA:root, APPDATA:root })
  mkdirSync(dirname(exe), { recursive:true })
  mkdirSync(dirname(portFile), { recursive:true })
  copyFileSync(process.execPath, exe)
  const child = spawn(exe, ['-e', `
    const server = require('node:net').createServer()
    server.listen(0, '127.0.0.1', () => console.log(server.address().port))
  `])
  const original = { LOCALAPPDATA:process.env.LOCALAPPDATA, APPDATA:process.env.APPDATA }
  t.after(async () => {
    Object.assign(process.env, original)
    const exit = once(child, 'close')
    child.kill()
    await exit
    rmSync(root, { recursive:true, force:true })
  })
  const [port] = await once(child.stdout, 'data')
  process.env.LOCALAPPDATA = process.env.APPDATA = root
  assert.throws(startApp, /系统托盘/)
  writeFileSync(portFile, port)
  assert.equal(startApp().portFile, portFile)
})
