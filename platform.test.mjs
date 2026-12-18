import test from 'node:test'
import assert from 'node:assert/strict'
import { windowsPaths, ownsPort } from './platform.mjs'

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
