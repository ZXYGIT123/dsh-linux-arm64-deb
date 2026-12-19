# DeepSeek Harness · Linux arm64 `.deb` (Community Build)

**English** | [简体中文](README.md)

[![Build linux-arm64 deb](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/workflows/build-linux-arm64-deb.yml/badge.svg)](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/workflows/build-linux-arm64-deb.yml)
[![Platform](https://img.shields.io/badge/platform-linux%20arm64-2f81f7?style=flat-square)](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/latest)
[![Package](https://img.shields.io/badge/package-.deb-f97316?style=flat-square)](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/latest)
[![Unofficial](https://img.shields.io/badge/status-unofficial%20community%20build-8b5cf6?style=flat-square)](#disclaimer)

> **Unofficial community build — not affiliated with DeepSeek.** Upstream project: [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) (MIT).

An installable `.deb` that packages the official Electron desktop shell and the bundled dsh runtime for **Linux arm64 (aarch64)**: arm64 Linux desktops, ARM servers, and Android-hosted Linux containers.

<p align="center"><img src="docs/assets/desktop.png" width="520" alt="DeepSeek Harness first-launch welcome screen"></p>
<p align="center"><sub>First-launch welcome screen · captured by CI after a real install and launch on Ubuntu 24.04 arm64 under Xvfb</sub></p>

## Current release

| Item | Value |
| --- | --- |
| Upstream source | [`dsh-v0.3.0-rc.4`](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.4) (2026-12-17) |
| Release page | [**dsh-0.3.0-rc.4-linux-arm64-r67**](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/tag/dsh-0.3.0-rc.4-linux-arm64-r67) |
| Package | [`deepseek-harness_0.3.0.rc.4-67_arm64.deb`](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/download/dsh-0.3.0-rc.4-linux-arm64-r67/deepseek-harness_0.3.0.rc.4-67_arm64.deb) |
| Size | 321,045,466 bytes (~306 MiB); ~1.2 GiB installed |
| SHA-256 | `467ba0c14c658be67679b0b7a581747803e0a1e2909d520e1217dd608f614741` |
| Arch / OS | arm64 (aarch64) · Ubuntu 24.04 / Debian 13-era `t64` library names |
| Build & verification | [Actions run #50483368979](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/runs/50483368979) · 64/64 deb checks · `STARTUP_OK` · `UNINSTALL_OK` |

> Note: GitHub normalizes `~` in release asset names to `.`, so the downloaded file is named `deepseek-harness_0.3.0.rc.4-67_arm64.deb`. The Debian version inside is still `0.3.0~rc.4-67`, and `apt` installs it directly. The release page also carries the CI screenshot `desktop.png`.

## Install

```bash
# 1. Download
wget -O deepseek-harness_0.3.0.rc.4-67_arm64.deb \
  https://github.com/ZXYGIT123/dsh-linux-arm64-deb/releases/download/dsh-0.3.0-rc.4-linux-arm64-r67/deepseek-harness_0.3.0.rc.4-67_arm64.deb

# 2. Verify (optional, recommended)
sha256sum deepseek-harness_0.3.0.rc.4-67_arm64.deb
# Expected: 467ba0c14c658be67679b0b7a581747803e0a1e2909d520e1217dd608f614741

# 3. Install
sudo apt update
sudo apt install ./deepseek-harness_0.3.0.rc.4-67_arm64.deb
```

Launch and remove:

```bash
deepseek-harness                 # desktop app
dsh --help                       # bundled CLI (same package)
sudo apt purge deepseek-harness  # uninstall
```

- The application lives in `/opt/deepseek-harness`.
- `/usr/bin/deepseek-harness` is the launcher; `/usr/bin/dsh` points at the bundled CLI.
- The package registers a `.desktop` entry, hicolor icons and a `dsh://` protocol handler.

Requirements: an arm64 (aarch64) machine; Ubuntu 24.04 arm64 or Debian 13-era library names; about 1.2 GiB of disk space; `sudo` for installation. On GPU-less VMs/containers, launch with `deepseek-harness --disable-gpu` if the GPU process fails.

## What's in this release

- **Follows upstream `0.3.0-rc.4`**: upstream now ships a Linux (x64) desktop packaging pipeline; this repo extends it to **linux-arm64**:
  - registers the arm64 target and checks the build host against the target architecture;
  - recognizes the `linux-arm64-unpacked/` output directory;
  - unpacks the arm64 `node-addon-system-linux-arm64` Landlock launcher out of ASAR and bundles the arm64 native Office engine;
  - rejects the community arm64 target only at local upload/retention entry points, leaving upstream publish routing untouched.
- **Container-friendly runtime patches** (for Android-hosted Linux containers):
  - neutralizes the client connection layer's reaction to browser `offline` events (Wayland containers without NetworkManager/D-Bus report spurious offline/online flips);
  - relaxes the gateway WebSocket heartbeat eviction threshold so CPU-starved containers do not kill a healthy loopback connection;
  - fixes the Office Kit integrity probe under Electron ASAR (`lstatSync` returns `null` for a missing entry, which was treated as a broken install);
  - keeps connection diagnostics (`[connection]` / `[api-gateway]`).
- **Launcher**: adds `--force-prefers-reduced-motion` by default to avoid janky dialog/dropdown motion on low-frame-rate environments; run `DSH_HARNESS_KEEP_ANIMATIONS=1 deepseek-harness` to restore animations.
- **CI environment**: Node 24.22.3 (satisfies upstream `engines`) + pnpm 11.28.5, native build on `ubuntu-24.04-arm`, no cross-compilation.

## Verification

The last successful build (r67) ran on CI:

- `tools/verify_deb.py`: **all 64 structural checks passed** (ar, control, md5sums, ELF AArch64, ownership, icons, desktop entry, etc.).
- `scripts/ci-smoke-test.sh`: on a clean runner, `apt install` → Xvfb launch of Electron → window appeared and was captured → `apt purge`, printing `STARTUP_OK` and `UNINSTALL_OK`.
- Runtime smoke: CLI offline plugin install/remove, bundled Office skills listing/loading, and **DOCX / XLSX / PPTX → PDF, image rendering, conversion and recalculation** all passed.
- Build log: [actions/runs/50483368979](https://github.com/ZXYGIT123/dsh-linux-arm64-deb/actions/runs/50483368979)

## Known limitations

- **Unsigned**: neither the Debian package nor its binaries carry a publisher signature; verify the SHA-256 above and the CI log.
- **No auto-update**: there is no update feed. “Check for updates” is hidden and automatic checks are skipped. Upgrade manually by downloading a newer `.deb` and running `apt install` again.
- **arm64 (aarch64) only**: no `amd64` build is provided by this repo.
- **System dependencies**: declared for Ubuntu 24.04 / Debian 13-era `t64` package names; older distributions may need dependency adjustments.
- **No tray icon**: closing the main window quits the app on Linux.
- **GPU-less VMs/containers**: if the GPU process crashes, launch with `deepseek-harness --disable-gpu`.
- **Office**: uses the bundled Linux glibc native engine selected by upstream (`libreoffice-kit-linux-arm64-glibc`); CI covers conversion, rendering and recalculation.
- **Meaning of “startup OK”**: CI verifies that the window is created under Xvfb, the process stays alive, the screenshot is captured and the automated smoke checks pass — it is not a manual acceptance test of every interaction.
- **Community build**: unofficial, not supported by DeepSeek; upstream licensing is MIT.

## Building from source

`.github/workflows/build-linux-arm64-deb.yml` runs:

1. Checkout this repo and upstream `dsh-v0.3.0-rc.4`.
2. Apply the port with `scripts/apply-linux-overlay.mjs`: 2 overlay files + 20 exact-anchor patches across 7 upstream files; any unmatched anchor fails the build instead of silently producing a mis-patched package.
3. Install system dependencies, Node 24.22.3 and pnpm 11.28.5, then run `pnpm install --frozen-lockfile`.
4. `pnpm --filter @deepseek-ai/dsh-desktop run package:dir linux-arm64 --unsigned` (aggregate build, Node/Python runtime download, desktop runtime preparation, electron-builder `--linux --arm64 --dir`).
5. `packaging/build-deb.sh` assembles the `.deb`.
6. `tools/verify_deb.py` and `scripts/ci-smoke-test.sh` verify it.
7. Upload artifacts and publish the GitHub Release.

You can also trigger `build-linux-arm64-deb.yml` manually from the Actions tab with `upstream_ref` and `debian_revision`. `probe-linux-arm64.yml` is a faster probe that applies the patches and runs `build --profile local` only.

### Why not just rename an archive

The desktop payload bundles the Electron shell, the dsh runtime (Node + Python), native modules (node-pty, koffi, Landlock sandbox, LibreOffice engine) and their target-specific binaries. Those are tied to CPU architecture, OS and libc, so they must be built or supplied for the target architecture. Upstream 0.3.0 registers only `linux-x64` for desktop packaging, which is why arm64 needs this repo's target registration and patches.

## Repository layout

| Path | Purpose |
| --- | --- |
| `.github/workflows/build-linux-arm64-deb.yml` | build → assemble deb → verify → install/launch smoke → publish release |
| `.github/workflows/probe-linux-arm64.yml` | fast probe: patches + `build --profile local` only |
| `scripts/apply-linux-overlay.mjs` | overlay copy + exact-anchor patches |
| `overlay/` | files replacing upstream copies (`desktop-build-paths.mjs` and its `.d.mts`) |
| `packaging/build-deb.sh` | deb assembly (control, maintainer scripts, docs, icons, md5sums) |
| `packaging/` | `.desktop`, launcher, postinst/prerm/postrm, icons |
| `tools/verify_deb.py` | pure-stdlib deb verifier |
| `scripts/ci-smoke-test.sh` | end-to-end `apt install` → launch → screenshot → purge check |
| `docs/assets/` | README screenshot and social preview artwork |

## Disclaimer

This is an unofficial community build and is not affiliated with or endorsed by DeepSeek. DeepSeek Harness upstream code is released under the MIT license; licenses for Electron, Chromium and other third-party components are included in the package and in upstream's `THIRD_PARTY_NOTICES.md`. Please file issues about this build in this repository, not with DeepSeek as official support.
