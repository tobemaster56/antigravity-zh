# antigravity-zh

**一条命令，启用 Antigravity App 自带的简体中文。** 启动器根据应用版本选择切换方式，由应用自己加载内置的 `zh-CN` 语言包并渲染界面。

[macOS 安装与使用](#macos) · [Windows x64 安装与使用](#windows-x64) · [诊断日志](#诊断日志)

## 为什么用这种方式汉化

- **直接使用官方译文。** 已接入国际化的菜单、弹窗和动态提示都由应用生成。即使文案里带有文件名、数量等变量，也无需逐条匹配屏幕上的英文。官方补充译文后，兼容版本可直接使用新文案。
- **保留原版文件和签名。** 启动器只在内存中调整当前窗口的语言参数，不改写安装包，也无需给原应用重新签名。
- **随时恢复原有语言。** 启动器不覆盖已保存的语言偏好。完全退出 Antigravity，再从原来的入口打开即可恢复。
- **启动后无需常驻。** 下载的命令已包含运行环境，无需另装 Node.js、Bun 或语言包。确认中文生效后，启动器会断开连接并退出。

仅适用于独立桌面客户端 **Antigravity App**，不适用于 Antigravity IDE。界面翻译范围取决于当前版本的内置语言包，部分新文案和系统菜单仍会显示英文。

> **首次启动前请先保存工作，完全退出原应用。** 2.41.x 和 2.42.x 切换语言时会刷新主窗口。2.43.0 起无需刷新。调试端口仅监听本机回环地址，但其他本机进程可能通过它读取或控制页面。命令退出后端口仍会开放，直到完全退出 Antigravity。请仅在可信设备上使用。

## macOS

已在 Antigravity App 2.43.0 上验证原生切换接口。请确认原版应用位于 `/Applications/Antigravity.app`，按 ⌘Q 完全退出后，任选以下一种方式启动。

### 通过 Homebrew 安装（推荐）

在终端运行以下命令。Homebrew 会自动添加 [tobemaster56/tap](https://github.com/tobemaster56/homebrew-tap)，并根据 Mac 芯片类型下载对应版本。

```sh
brew install tobemaster56/tap/antigravity-zh
antigravity-zh
```

以后在终端运行 `antigravity-zh` 即可。用 `brew upgrade antigravity-zh` 更新，用 `brew uninstall antigravity-zh` 卸载。若以前手动安装过，运行 `which -a antigravity-zh` 检查终端是否优先使用了旧文件。

### 手动下载与运行

从 [GitHub Releases](https://github.com/tobemaster56/antigravity-zh/releases/latest) 下载适合你的 Mac 的文件。

| Mac 芯片 | 下载文件 |
| --- | --- |
| Apple Silicon | `antigravity-zh-macos-arm64` |
| Intel | `antigravity-zh-macos-x64` |

v0.1.3 的 macOS 发布文件使用 Developer ID 签名，已通过 Apple 公证。可用 `shasum -a 256 文件名` 与发布页的 `SHA256SUMS` 核对。

在下载目录打开终端。Apple Silicon 使用以下命令，Intel 请将文件名中的 `arm64` 换成 `x64`。

```sh
chmod +x antigravity-zh-macos-arm64
./antigravity-zh-macos-arm64
```

若要在任意目录运行 `antigravity-zh`，可将文件以该名称安装到 PATH 中的目录。

```sh
mkdir -p "$HOME/.local/bin"
install -m 755 antigravity-zh-macos-arm64 "$HOME/.local/bin/antigravity-zh"
```

若终端找不到命令，请确认 `~/.local/bin` 在 PATH 中。

## Windows x64

原生切换方案尚未在 Windows 上实测。请确认原版应用安装在 `%LOCALAPPDATA%\Programs\Antigravity` 或 `%ProgramFiles%\Antigravity`。启动器需要系统自带的 Windows PowerShell 和 `Get-NetTCPConnection`。

关闭窗口后应用可能仍在系统托盘中。若提示没有可用调试端口，请保存工作，右键托盘图标退出 Antigravity，再运行命令。已有可调试实例时直接复用，不会强制结束进程。

### 通过 Scoop 安装（推荐）

需要 [Scoop](https://scoop.sh/) 和 Git。先保存工作并从系统托盘完全退出 Antigravity，然后在普通 PowerShell 里运行以下命令。

```powershell
scoop bucket add antigravity-zh https://github.com/tobemaster56/antigravity-zh
scoop install antigravity-zh/antigravity-zh
antigravity-zh
```

添加软件源和安装只需做一次。以后在任意目录输入 `antigravity-zh` 即可。Scoop 会按[安装清单](bucket/antigravity-zh.json)校验下载文件的 SHA-256。

- 更新时先运行 `scoop update`，再运行 `scoop update antigravity-zh`。
- 卸载时运行 `scoop uninstall antigravity-zh`，需要移除软件源时再运行 `scoop bucket rm antigravity-zh`。
- 如果曾手动下载过，使用 `Get-Command antigravity-zh -All` 确认当前命令来自 Scoop 的 shims 目录。

### 手动下载与运行

从 [GitHub Releases](https://github.com/tobemaster56/antigravity-zh/releases/latest) 下载 `antigravity-zh.exe`。该文件未签名，可用 `Get-FileHash .\antigravity-zh.exe` 与发布页的 `SHA256SUMS` 核对。

在下载目录打开 PowerShell，运行以下命令。

```powershell
.\antigravity-zh.exe
```

如果希望在任意目录直接运行 `antigravity-zh`，将该文件移动到用户 PATH 中的目录。

## 诊断日志

从 v0.1.2 起，正常启动成功时不创建或更新日志。启动失败时，命令自动保存本次诊断步骤和错误，并在终端显示文件位置。每次写入都会覆盖同一目录中的上一份报告。

使用 Homebrew 或 Scoop 安装的用户可在终端运行以下命令。它会实际启动或连接应用，逐步输出诊断信息，无论成功还是失败都会保存日志。

```sh
antigravity-zh --debug
```

手动下载的 Windows 用户可以在 PowerShell 运行 `.\antigravity-zh.exe --debug`，也可以从 [Releases](https://github.com/tobemaster56/antigravity-zh/releases/latest) 下载 `debug.bat`，放在 EXE 旁边双击运行。窗口会保留到按键退出。

| 运行方式 | 日志位置 |
| --- | --- |
| macOS 或从源码运行 | `~/antigravity-zh-debug.log` |
| Windows 独立 EXE | EXE 同目录的 `antigravity-zh-debug.log` |
| Windows Scoop | 在 PowerShell 运行 `scoop prefix antigravity-zh`，在输出目录中找 `antigravity-zh-debug.log` |

Windows 的 EXE 目录不可写时，会尝试保存到 `%USERPROFILE%\antigravity-zh-debug.log`。两个位置均无法写入时终端会提示。使用 `--help` 只显示用法。

日志包含启动器、系统和可读取的客户端版本，以及已执行的端口检查、连接、语言切换和中文验证步骤。日志不记录页面正文、账号、令牌、调试地址或原始异常。反馈问题时请先检查文件内容，只分享相关步骤和错误。

## 工作原理与限制

[平台代码](platform.mjs) 在本机启动 Antigravity，读取 Electron 的 DevToolsActivePort 并核对监听进程。[命令入口](launch.mjs) 连接主窗口后按版本选择切换方式。

- **2.41.x 和 2.42.x** 使用[旧版补丁](patch.mjs)，刷新主窗口并在内存中替换 `main.js` 响应里的国际化初始化参数。仅在唯一匹配时替换，不修改磁盘文件。
- **2.43.0 及以后或无法识别的版本** 使用原生接口，失败时不会回退到旧版补丁。[语言切换模块](runtime.mjs) 通过 CDP 检查 `chrome.i18n.getUILanguage` 的闭包，定位国际化实例。需要时调用 `setEnabled(true)`，再通过 `setLocale` 的内部函数以 `persist: false` 切换到简体中文。启动器验证语言状态后断开，不拦截或改写 `main.js`，不刷新窗口，也不修改账号的实验开关。

- 启动成功后，可在主窗口看到「新建对话」和「设置」。
- 刷新或另开窗口后可能恢复英文。保存工作后可再次执行命令。
- 找不到主窗口时，请完全退出原应用，确认安装路径并重试。
- 应用更新后，如果内部接口或闭包结构发生变化，启动器可能需要适配。无法唯一识别接口时会停止切换。反馈问题时请提供系统、应用版本及报错，避免提交调试地址、完整日志或会话内容。
- 恢复默认语言只需完全退出后从原入口启动。手动安装的用户可直接删除命令文件。

## 源码运行与构建

如果系统阻止运行下载的文件，可先审阅源码，再使用 Node.js 22.4+ 直接运行，无需安装第三方包。

```sh
git clone https://github.com/tobemaster56/antigravity-zh.git
cd antigravity-zh
node --test
node launch.mjs
```

在 macOS 上安装 Bun 1.3.5 后执行 `./build.sh`，生成三个独立命令与校验文件，输出目录为 `dist/`。在 Windows 上构建本机版本可执行 `bun build --compile launch.mjs --outfile antigravity-zh.exe`。

CDP 注入思路参考 [Antigravity-Hans](https://github.com/yuexps/Antigravity-Hans)。本项目独立开发，与 Google 无隶属关系。启动器源码采用 [MIT 许可](LICENSE)。
