// Only match the i18n initializer verified in Antigravity App 2.41.3.
export const initializer = 'dRe({enabled:MQe(T,()=>Y.then(vb=>vb.storageService)),appConfigLocale:window.__APP_CONFIG__?.locale||void 0})'

export function enableChinese(source) {
  const index = source.indexOf(initializer)
  if (index < 0 || source.lastIndexOf(initializer) !== index) {
    throw Error('版本不匹配，已保留原脚本')
  }
  return source.replace(initializer, 'dRe({enabled:true,locationSearch:"?locale=zh-CN"})')
}
