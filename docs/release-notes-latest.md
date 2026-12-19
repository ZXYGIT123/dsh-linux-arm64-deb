# DeepSeek Harness · Linux arm64 桌面版（社区构建）

基于官方开源仓库 [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) 的
`dsh-v0.3.0-rc.4` 源码，在 GitHub Actions 原生 `ubuntu-24.04-arm` 上构建。**非官方发布**，不含任何密钥。

## 本版变化

- 跟随上游 `0.3.0-rc.4`。该版本上游首次自带 Linux（x64）打包管线；本社区构建把同一套管线扩展到
  **linux-arm64**：注册 arm64 目标、按目标架构校验构建主机、输出 `linux-arm64-unpacked` 目录，
  并把 `node-addon-system-linux-arm64` 的 Landlock 启动器一并从 ASAR 解包。
- 运行时继续包含社区版容器兼容补丁：
  - 中和浏览器 `offline` 事件对本地连接的误判（Wayland 容器无 NetworkManager/D-Bus 时状态抖动）；
  - 放宽网关 WebSocket 心跳淘汰阈值，避免 CPU 饥饿时误踢本机回环连接；
  - 修复 Electron ASAR 环境下 Office Kit 完整性探测（`lstatSync` 返回 `null` 被误判为已损坏）；
  - 保留连接断开链路诊断日志（`[connection]` / `[api-gateway]`）。
- 启动器默认附加 `--force-prefers-reduced-motion`，避免低帧率环境里弹窗/下拉入场动画跳变；
  需要恢复动画可设置 `DSH_HARNESS_KEEP_ANIMATIONS=1`。

## 下载

| 文件 | 说明 |
| --- | --- |
| `deepseek-harness_*_arm64.deb` | 安装包（arm64 / aarch64，Debian/Ubuntu） |
| `desktop.png` | CI 内 `apt install` 后真实启动的截图（Xvfb） |

## 安装 / 升级

```bash
sudo apt install ./deepseek-harness_*_arm64.deb
deepseek-harness      # 图形界面
dsh --help            # 内置 CLI
sudo apt purge deepseek-harness
```

安装到 `/opt/deepseek-harness`；`/usr/bin/deepseek-harness` 为启动器，`/usr/bin/dsh` 为 CLI 软链；
同时注册 `.desktop` 菜单项、hicolor 图标与 `dsh://` 协议处理器。

## 已知限制

- **未签名**：请核对构建日志/发布页中的 SHA-256。
- **不参与自动更新**：无更新源，隐藏“检查更新”并跳过自动检查。
- **仅 arm64**；系统库按 Ubuntu 24.04 / Debian 13 的 `t64` 包名声明。
- 无托盘：关闭主窗口即退出。
- 无 GPU 的虚拟机/容器里如遇 GPU 进程崩溃，可用 `deepseek-harness --disable-gpu` 启动。
- 桌面壳与内置 Office 引擎沿用上游 Linux 实现；本仓库仅做 arm64 移植与上述运行时修补。

## 构建来源

- 构建仓库：<https://github.com/ZXYGIT123/dsh-linux-arm64-deb>
- 上游许可：MIT；Electron/Chromium 及其它第三方组件许可见上游 `THIRD_PARTY_NOTICES.md`。
