# Antigravity 中文启动器

为 macOS 上的 **Antigravity App 2.41.3** 启用内置简体中文界面。通过 Chrome DevTools Protocol（CDP）在当前窗口启用国际化，保留原应用文件和签名。适用于独立桌面应用，Antigravity IDE 不适用。

> **使用前请保存工作。** 启动器会刷新主窗口一次。调试端口仅监听本机回环地址，但本机其他进程可能通过它读取或控制页面。启动器退出后端口仍然开放，直到完全退出 Antigravity。请仅在可信设备上使用。

## 快速开始

需要 macOS、安装在 `/Applications/Antigravity.app` 的原版应用，以及 Node.js 22.4 或更高版本。无需安装 npm 依赖。已在 Apple Silicon 和 Node.js 22.20.0 上测试。

先用 ⌘Q 完全退出 Antigravity，再运行以下命令。

```sh
git clone https://github.com/tobemaster56/antigravity-zh.git
cd antigravity-zh
node launch.mjs
```

启动完成后，主窗口应显示「新建对话」和「设置」。部分文案和 macOS 原生菜单仍会显示英文。

## 从 Dock 启动

在仓库目录运行以下命令。

```sh
./build.sh
open -R "Antigravity 中文版.app"
```

将 Finder 选中的应用移到个人「应用程序」文件夹，再拖到 Dock。构建脚本在本机复制原版图标，并对启动器做临时签名。启动器仍需本机 Node.js，默认从 Volta、Homebrew 或 `/usr/local/bin` 查找。若终端可运行而双击提示找不到 node，请检查 [AppleScript 的 PATH](launcher.applescript)。

启动器与原版应用分别拥有自己的 Dock 图标。更新启动器前，请先移走仓库目录中旧的构建产物。

## 工作原理

1. [launch.mjs](launch.mjs) 以随机本机调试端口启动 Antigravity，检查端口所属进程，并连接主窗口。
2. 通过 CDP Fetch 暂停主脚本响应。[patch.mjs](patch.mjs) 仅在国际化初始化调用恰好匹配一次时，将启用参数设为 `true`，并指定 `zh-CN`。
3. Chromium 执行修改后的内存副本，应用自行加载内置的 `i18n/zh-CN.json`。启动器检查界面语言、资源请求和中文文本后断开连接。

仓库不分发 Antigravity 安装包、图标或翻译文件。启动器不会更改账号的服务端实验设置。

## 常见问题

| 现象 | 处理方法 |
| --- | --- |
| 找不到可调试的主窗口 | 从原版入口启动的进程可能未开启 CDP。保存工作，按 ⌘Q 退出后从中文入口重启。 |
| 刷新后恢复英文 | 注入仅针对当前主窗口。保存工作后重新运行启动器。新窗口可能仍为英文。 |
| 提示版本不匹配 | 当前只验证了 2.41.3。新版压缩代码可能变化，匹配失败时会放行原脚本。请在 Issues 提供版本号及报错，避免上传会话、调试地址或完整日志。 |
| 想恢复默认设置 | 按 ⌘Q 完全退出，再打开原版 Antigravity。卸载时移除 Dock 快捷方式、中文启动器和克隆目录即可。 |

## 开发与许可

运行 `node --test` 检查唯一匹配、版本变化和重复匹配。测试无需启动 Antigravity。

CDP 注入思路参考 [Antigravity-Hans](https://github.com/yuexps/Antigravity-Hans)。本项目独立开发，与 Google 无隶属关系。启动器源码采用 [MIT 许可](LICENSE)。
