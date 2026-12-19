# DeepSeek Harness · Linux arm64 `.deb` 社区构建

[English](README.en.md) | **简体中文**

[![Build linux-arm64 deb](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/workflows/build-linux-arm64-deb.yml/badge.svg)](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/workflows/build-linux-arm64-deb.yml)
[![Platform](https://img.shields.io/badge/platform-linux%20arm64-2f81f7?style=flat-square)](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/latest)
[![Package](https://img.shields.io/badge/package-.deb-f97316?style=flat-square)](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/latest)
[![Unofficial](https://img.shields.io/badge/status-unofficial%20community%20build-8b5cf6?style=flat-square)](#免责声明)

> **非官方社区构建，与 DeepSeek 官方无关。** 上游项目：[deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness)（MIT）。

把官方 Electron 桌面端和内置 dsh 运行时一起装进一个可 `apt install` 的 `.deb`，专为 **Linux arm64（aarch64）** 构建：桌面 Linux、ARM 服务器，以及 Android 手机上托管的 Linux 容器都能用。

<p align="center"><img src="docs/assets/desktop.png" width="520" alt="DeepSeek Harness 首次启动界面"></p>
<p align="center"><sub>第一次启动的欢迎页 · CI 在 Ubuntu 24.04 arm64 上真实安装并启动后截取</sub></p>

## 下载当前版本

| 项 | 值 |
| --- | --- |
| 上游源码 | [`dsh-v0.3.0-rc.4`](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4)（2026-12-17） |
| 发布页 | [**dsh-0.3.0-rc.4-linux-arm64-r67**](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/tag/dsh-0.3.0-rc.4-linux-arm64-r67) |
| 安装包 | [`deepseek-harness_0.3.0.rc.4-67_arm64.deb`](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/download/dsh-0.3.0-rc.4-linux-arm64-r67/deepseek-harness_0.3.0.rc.4-67_arm64.deb) |
| 大小 | 321,045,466 字节（约 306 MiB）；安装后约 1.2 GiB |
| SHA-256 | `467ba0c14c658be67679b0b7a581747803e0a1e2909d520e1217dd608f614741` |
| 架构 / 系统 | arm64（aarch64）· Ubuntu 24.04 / Debian 13 一代（`t64` 库名） |
| 构建与验证 | [Actions run #50483368979](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/runs/50483368979) · deb 校验 64 项全过 · `STARTUP_OK` · `UNINSTALL_OK` |

> 说明：GitHub 会把发布资源名中的 `~` 规范成 `.`，所以下载文件名是 `deepseek-harness_0.3.0.rc.4-67_arm64.deb`；包内 Debian 版本仍是 `0.3.0~rc.4-67`，`apt` 可直接安装。发布页另附 CI 截图 `desktop.png`。

## 安装

```bash
# 1. 下载
wget -O deepseek-harness_0.3.0.rc.4-67_arm64.deb \
  https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/download/dsh-0.3.0-rc.4-linux-arm64-r67/deepseek-harness_0.3.0.rc.4-67_arm64.deb

# 2. 核对（可选，但推荐）
sha256sum deepseek-harness_0.3.0.rc.4-67_arm64.deb
# 期望：467ba0c14c658be67679b0b7a581747803e0a1e2909d520e1217dd608f614741

# 3. 安装
sudo apt update
sudo apt install ./deepseek-harness_0.3.0.rc.4-67_arm64.deb
```

启动与卸载：

```bash
deepseek-harness                 # 图形界面
dsh --help                       # 内置 CLI（同一个安装包提供）
sudo apt purge deepseek-harness  # 卸载
```

- 应用安装在 `/opt/deepseek-harness`；
- `/usr/bin/deepseek-harness` 是启动器，`/usr/bin/dsh` 指向内置 CLI；
- 同时注册 `.desktop` 菜单项、hicolor 图标和 `dsh://` 协议处理器。

系统要求：arm64（aarch64）设备；Ubuntu 24.04 arm64 或 Debian 13 一代的库名；约 1.2 GiB 磁盘空间；需要 `sudo` 安装。没有 GPU 的虚拟机 / 容器如果遇到 GPU 进程崩溃，可以用 `deepseek-harness --disable-gpu` 启动。

## 本版改了什么

- **跟进上游 `0.3.0-rc.4`**：上游从该版开始自带 Linux（x64）桌面打包管线，本仓库把它扩展到 **linux-arm64**：
  - 注册 arm64 目标、按目标架构校验构建主机；
  - 识别 `linux-arm64-unpacked/` 输出目录；
  - 把 `node-addon-system-linux-arm64` 的 Landlock 启动器解包出 ASAR，并把 arm64 的 Office 原生引擎纳入包内；
  - 只在本地上传/归档入口拦截社区 arm64 目标，不改上游的发布路由。
- **容器兼容运行期补丁**（面向 Android 托管的 Linux 容器）：
  - 中和客户端连接层对浏览器 `offline` 事件的误判（Wayland 容器没有 NetworkManager / D-Bus 时会误报断网）；
  - 放宽网关 WebSocket 心跳淘汰阈值，避免 CPU 饥饿时踢掉本机回环连接；
  - 修补 Office Kit 在 Electron ASAR 下的完整性探测（`lstatSync` 缺失时返回 `null` 被误当成“安装损坏”）；
  - 保留连接诊断日志（`[connection]` / `[api-gateway]`）。
- **启动器**：默认附加 `--force-prefers-reduced-motion`，避免低帧率环境下弹窗、下拉动画跳变；想恢复动画可运行 `DSH_HARNESS_KEEP_ANIMATIONS=1 deepseek-harness`。
- **CI 环境**：Node 24.22.3（满足上游 `engines` 要求）+ pnpm 11.28.5，在 `ubuntu-24.04-arm` 上原生构建，不交叉编译。

## 验证情况

最近一次成功构建（r67）在 CI 上完成了：

- `tools/verify_deb.py`：**64 项结构校验全部通过**（ar、control、md5sums、ELF AArch64 架构、权限、图标、desktop 等）。
- `scripts/ci-smoke-test.sh`：干净 runner 上 `apt install` → Xvfb 启动 Electron → 窗口出现并截图 → `apt purge`，输出 `STARTUP_OK`、`UNINSTALL_OK`。
- 运行时冒烟：CLI 离线插件安装/移除、内置 Office skills 加载，以及 **DOCX / XLSX / PPTX 转 PDF、图片渲染、转换与重算**全部通过。
- 构建日志：[actions/runs/50483368979](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/runs/50483368979)

## 已知限制

- **未签名**：Debian 包和二进制没有发行方签名；请核对上面的 SHA-256 与构建日志。
- **不参与自动更新**：没有更新源；隐藏“检查更新”并跳过自动检查。升级请手动下载新 `.deb` 后再 `apt install`。
- **仅 arm64（aarch64）**：`amd64` 不在本仓库范围内。
- **系统依赖**：按 Ubuntu 24.04 / Debian 13 一代的 `t64` 库名声明；更老的发行版可能需要调整依赖。
- **无托盘**：Linux 构建没有托盘图标，关闭主窗口即退出。
- **无 GPU 的虚拟机 / 容器**：如果遇到 GPU 进程崩溃，用 `deepseek-harness --disable-gpu` 启动。
- **Office**：使用随包携带、由上游选中的 Linux glibc 原生引擎（`libreoffice-kit-linux-arm64-glibc`）；CI 已覆盖转换、渲染与重算。
- **“启动成功”的口径**：CI 验证的是窗口在 Xvfb 下创建、进程存活并截图，以及上面的自动化冒烟，不等于人工验收了所有交互路径。
- **社区构建**：非官方发布，不受 DeepSeek 官方支持；上游许可见其仓库（MIT）。

## 从源码构建

`.github/workflows/build-linux-arm64-deb.yml` 的流程：

1. checkout 本仓库和上游固定 tag `dsh-v0.3.0-rc.4`；
2. 用 `scripts/apply-linux-overlay.mjs` 应用移植补丁：2 个 overlay 文件 + 7 个上游文件上的 20 处精确锚点；任何锚点对不上会直接失败，不会静默产出错误包；
3. 安装系统依赖、Node 24.22.3、pnpm 11.28.5，并执行 `pnpm install --frozen-lockfile`；
4. `pnpm --filter @deepseek-ai/dsh-desktop run package:dir linux-arm64 --unsigned`（内部完成全量构建、下载 Node/Python 运行时、准备桌面 runtime、执行 electron-builder `--linux --arm64 --dir`）；
5. `packaging/build-deb.sh` 组装 `.deb`；
6. `tools/verify_deb.py` 与 `scripts/ci-smoke-test.sh` 验证；
7. 上传产物并发布 GitHub Release。

也可以在 Actions 页面手动运行 `build-linux-arm64-deb.yml`，填写 `upstream_ref` 和 `debian_revision`。`probe-linux-arm64.yml` 是只做补丁 + `build --profile local` 的快速探针。

### 为什么不能直接“改后缀”

上游桌面包把 Electron 壳、内置 dsh 运行时（Node + Python）、原生模块（node-pty、koffi、Landlock 沙箱、LibreOffice 引擎）一起打包；这些二进制与 CPU 架构、操作系统和 libc 绑定，需要在目标架构上原生编译或提供对应架构的预编译包。上游 0.3.0 的桌面打包脚本只注册了 `linux-x64`，所以 arm64 需要本仓库这套目标注册与补丁。

## 仓库结构

| 路径 | 作用 |
| --- | --- |
| `.github/workflows/build-linux-arm64-deb.yml` | 构建 → 组装 deb → 校验 → 安装启动冒烟 → 发布 Release |
| `.github/workflows/probe-linux-arm64.yml` | 只做补丁 + `build --profile local` 的快速探针 |
| `scripts/apply-linux-overlay.mjs` | overlay 复制 + 精确锚点补丁 |
| `overlay/` | 替换上游的文件（`desktop-build-paths.mjs` 及 `.d.mts`） |
| `packaging/build-deb.sh` | deb 组装（control、maintainer scripts、docs、图标、md5sums） |
| `packaging/` | `.desktop`、启动器、postinst/prerm/postrm、图标 |
| `tools/verify_deb.py` | 纯标准库 deb 校验器 |
| `scripts/ci-smoke-test.sh` | `apt install` → 启动 → 截图 → 卸载的端到端验证 |
| `docs/assets/` | README 截图与社交预览图 |

## 免责声明

本项目是非官方社区构建，与 DeepSeek 官方没有隶属或背书关系。DeepSeek Harness 的上游代码以 MIT 许可发布；Electron、Chromium 及其他第三方组件的许可见包内文件及上游 `THIRD_PARTY_NOTICES.md`。使用本构建产生的任何问题请在本仓库提 Issue，不要当作官方支持渠道。
