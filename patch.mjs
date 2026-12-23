import { LaunchError } from './diagnostics.mjs'

export function useLegacyPatch(version) {
  return /^2\.(41|42)(?:\.\d+){0,2}$/.test(version)
}

// Match the flag call and verify its storage accessor against the i18n options.
const id = String.raw`[$A-Za-z_][$\w]*`
const config = String.raw`,\s*appConfigLocale\s*:\s*window\.__APP_CONFIG__\?\.locale\s*\|\|\s*void\s+0\s*\}\s*\)`
// 2.41 passes an inline accessor. 2.42 also calls the same getter for storageService.
const inline = String.raw`\(\s*\)\s*=>\s*${id}\.then\(\s*(?<item>${id})\s*=>\s*\k<item>\.storageService\s*\)\s*\)\s*(?=${config})`
const shared = String.raw`(?<getter>${id})\s*\)\s*(?=,\s*storageService\s*:\s*\k<getter>\(\s*\)\s*${config})`
const initializer = new RegExp(
  String.raw`\(\s*\{\s*enabled\s*:\s*${id}\(\s*${id}\s*,\s*(?:${inline}|${shared})`, 'g')

export function enableChinese(source, log) {
  const matches = [...source.matchAll(initializer)]
  log?.(`i18n 初始化匹配数量 ${matches.length}`)
  if (matches.length !== 1) throw new LaunchError('版本不匹配，已保留原脚本')
  const [match] = matches
  return source.slice(0, match.index) + '({enabled:true,locationSearch:"?locale=zh-CN"' +
    source.slice(match.index + match[0].length)
}
