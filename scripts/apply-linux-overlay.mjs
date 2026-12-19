#!/usr/bin/env node
/**
 * Apply the DeepSeek Harness Linux arm64 port to a pinned upstream checkout.
 *
 * Two mechanisms:
 *  1. `overlay/` mirrors upstream paths that are replaced wholesale.
 *  2. `EDITS` below are exact-anchor replacements for small, surgical changes.
 *
 * Every surgical anchor must match exactly once. Any drift (upstream moved on,
 * CRLF checkout, partial apply) aborts the build instead of producing a silently
 * mis-patched package.
 *
 * Upstream 0.3.0 ships a native linux-x64 desktop target; this port extends the
 * same pipeline to linux-arm64 and neutralizes container-hostile runtime behavior.
 *
 * Usage: node scripts/apply-linux-overlay.mjs [upstream-root]
 */

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'

const UPSTREAM = resolve(process.argv[2] ?? 'upstream')
const HERE = import.meta.dirname
const OVERLAY = resolve(HERE, '..', 'overlay')

const EDITS = [
  // ---- apps/desktop/scripts/package-target.ts ------------------------------
  {
    file: 'apps/desktop/scripts/package-target.ts',
    edits: [
      {
        why: 'register the linux-arm64 release target',
        find: `  'linux-x64': { name: 'linux-x64', platform: 'linux', arch: 'x64', builderPlatform: '--linux', builderArch: '--x64' },`,
        replace: `  'linux-x64': { name: 'linux-x64', platform: 'linux', arch: 'x64', builderPlatform: '--linux', builderArch: '--x64' },
  'linux-arm64': { name: 'linux-arm64', platform: 'linux', arch: 'arm64', builderPlatform: '--linux', builderArch: '--arm64' },`,
      },
      {
        why: 'signed release records never name the community linux-arm64 target (writeReleaseRecord)',
        find: `): void {
  const desktopVersion = packageVersion(join(APP_ROOT, 'package.json'), 'desktop package')`,
        replace: `): void {
  // Only signed release builds write updater records; the community linux-arm64 build does not.
  if (target.name === 'linux-arm64') throw new Error('desktop package: linux-arm64 writes no updater release record')
  const desktopVersion = packageVersion(join(APP_ROOT, 'package.json'), 'desktop package')`,
      },
      {
        why: 'signed release records never name the community linux-arm64 target (packageTarget cleanup)',
        find: `  if (!invocation.prepareOnly && !invocation.unsigned && !invocation.skipNotarization) {
    const releaseRecordPath = join(buildPaths.artifacts, desktopBuildRecordFilename(target.name))`,
        replace: `  if (!invocation.prepareOnly && !invocation.unsigned && !invocation.skipNotarization) {
    // This branch runs for signed release builds only; the community linux-arm64 build is unsigned.
    if (target.name === 'linux-arm64') throw new Error('desktop package: linux-arm64 writes no updater release record')
    const releaseRecordPath = join(buildPaths.artifacts, desktopBuildRecordFilename(target.name))`,
      },
      {
        why: 'reject a linux-arm64 build on a non-Linux-arm64 host',
        find: `  if (target.platform === 'linux' && (hostPlatform !== 'linux' || hostArch !== 'x64')) {
    throw new Error('desktop package: linux-x64 requires a Linux x64 build host')
  }`,
        replace: `  if (target.platform === 'linux' && (hostPlatform !== 'linux' || hostArch !== target.arch)) {
    throw new Error(\`desktop package: \${target.name} requires a Linux \${target.arch} build host\`)
  }`,
      },
    ],
  },

  // ---- apps/desktop/scripts/desktop-upload-plan.ts -------------------------
  {
    file: 'apps/desktop/scripts/desktop-upload-plan.ts',
    edits: [
      {
        why: 'keep the target record exhaustive after adding linux-arm64',
        find: `  'linux-x64': { platform: 'linux', arch: 'x64' },
  'win-x64': { platform: 'win32', arch: 'x64' },
} as const satisfies Record<DesktopPackageTargetName, {`,
        replace: `  'linux-x64': { platform: 'linux', arch: 'x64' },
  'linux-arm64': { platform: 'linux', arch: 'arm64' },
  'win-x64': { platform: 'win32', arch: 'x64' },
} as const satisfies Record<DesktopPackageTargetName, {`,
      },
      {
        why: 'reject upload planning for the community linux-arm64 build (no update feed exists)',
        find: `  const target = TARGETS[targetName]
  if (target === undefined) {
    throw new Error(\`desktop upload: unsupported target \${String(targetName)}\`)
  }`,
        replace: `  if (targetName === 'linux-arm64') throw new Error('desktop upload: linux-arm64 is a community build without an upload feed')
  const target = TARGETS[targetName]
  if (target === undefined) {
    throw new Error(\`desktop upload: unsupported target \${String(targetName)}\`)
  }`,
      },
      {
        why: 'reject artifact validation for the community linux-arm64 build',
        find: `export async function validateDesktopUploadFiles(targetName: DesktopPackageTargetName, options: DesktopUploadPlanOptions) {
  const target = TARGETS[targetName]`,
        replace: `export async function validateDesktopUploadFiles(targetName: DesktopPackageTargetName, options: DesktopUploadPlanOptions) {
  if (targetName === 'linux-arm64') throw new Error('desktop upload: linux-arm64 is a community build without an upload feed')
  const target = TARGETS[targetName]`,
      },
    ],
  },

  // ---- apps/desktop/scripts/retain-desktop-ci.ts ---------------------------
  {
    file: 'apps/desktop/scripts/retain-desktop-ci.ts',
    edits: [
      {
        why: 'the retention runner routes only the published macOS/Windows/Linux-x64 targets',
        find: `export function resolveDesktopRetentionRunner(env: NodeJS.ProcessEnv): string {
  const target = resolveDesktopBuildTarget(env)`,
        replace: `export function resolveDesktopRetentionRunner(env: NodeJS.ProcessEnv): string {
  const target = resolveDesktopBuildTarget(env)
  // The community linux-arm64 build publishes no update feed and has no runner route.
  if (target === 'linux-arm64') throw new Error('desktop retention: linux-arm64 has no updater release to retain')`,
      },
      {
        why: 'the community linux-arm64 build retains no updater release',
        find: `  const windows = target === 'win-x64'
  const linux = target === 'linux-x64'`,
        replace: `  // The community linux-arm64 build publishes no update feed and retains nothing.
  if (target === 'linux-arm64') throw new Error('desktop retention: linux-arm64 has no updater release to retain')
  const windows = target === 'win-x64'
  const linux = target === 'linux-x64'`,
      },
    ],
  },

  // ---- apps/desktop/scripts/electron-builder-config.mjs --------------------
  {
    file: 'apps/desktop/scripts/electron-builder-config.mjs',
    edits: [
      {
        why: 'unpack the arm64 landlock launcher as well as the x64 one',
        find: `'**/@deepseek-ai/node-addon-system-linux-x64/bin/landlock-run'`,
        replace: `'**/@deepseek-ai/node-addon-system-linux-*/bin/landlock-run'`,
      },
      {
        why: 'package the Linux target as a deb with an explicit maintainer instead of an AppImage',
        find: `    linux: {
      executableName: 'deepseek-harness',
      executableArgs: [],
      icon: fileURLToPath(new URL('../resources/icon-windows.png', import.meta.url)),
      category: 'Development',
      target: ['AppImage'],
    },`,
        replace: `    linux: {
      executableName: 'deepseek-harness',
      executableArgs: [],
      icon: fileURLToPath(new URL('../resources/icon-windows.png', import.meta.url)),
      category: 'Development',
      maintainer: 'DeepSeek Harness Linux community build <dsh-linux@users.noreply.github.com>',
      synopsis: 'DeepSeek Harness',
      description: 'DeepSeek Harness desktop shell with a bundled dsh runtime.',
      target: ['deb'],
    },`,
      },
    ],
  },

  // ---- apps/desktop/scripts/desktop-edgeone.ts -----------------------------
  {
    file: 'apps/desktop/scripts/desktop-edgeone.ts',
    edits: [
      {
        why: 'the community linux-arm64 build has no production installer to purge',
        find: `  if (resolveDesktopAutoUpdateEnvironment(env) !== 'production') throw new DesktopPurgeError('desktop purge: production is required')
  const { platform, arch } = desktopTargetPlatform(target)`,
        replace: `  if (resolveDesktopAutoUpdateEnvironment(env) !== 'production') throw new DesktopPurgeError('desktop purge: production is required')
  // The community linux-arm64 build has no production installer or CDN entry to purge.
  if (target === 'linux-arm64') throw new DesktopPurgeError('desktop purge: linux-arm64 is a community build without an upload feed')
  const { platform, arch } = desktopTargetPlatform(target)`,
      },
    ],
  },

  // ---- apps/desktop/src/main.ts --------------------------------------------
  // Runtime-only fixes: the shell runs on Linux once packaging succeeds, but three
  // platform assumptions make the packaged app unusable (see analysis/port-report.md).
  {
    file: 'apps/desktop/src/main.ts',
    edits: [
      {
        why: 'never resolve a mandatory-update policy on Linux (its platform whitelist throws)',
        find: `  const policyConfig = resolveDesktopPolicyConfig(policyInput, !app.isPackaged)`,
        replace: `  // This build publishes no mandatory-update policy service for Linux, and the policy
  // implementation only whitelists win32/darwin: never construct it here.
  const policyConfig = process.platform === 'linux' ? undefined : resolveDesktopPolicyConfig(policyInput, !app.isPackaged)`,
      },
      {
        why: 'hide the update-check menu entry on Linux (electron-updater has no deb feed)',
        find: `    { label: currentDesktopLocale().messages.checkUpdatesMenu, click: () => { void openUpdatePrompt(true) } },`,
        replace: `    ...process.platform === 'linux' ? [] : [{ label: currentDesktopLocale().messages.checkUpdatesMenu, click: () => { void openUpdatePrompt(true) } }],`,
      },
      {
        why: 'skip automatic update/policy checks on Linux',
        find: `  const automaticCheck = (): void => {
    if (!quitting) void mandatoryPolicy?.check('foreground-or-resume').catch((error: unknown) => { console.error(error) })`,
        replace: `  const automaticCheck = (): void => {
    // No update feed and no policy service exist for this Linux build; both checks could only fail.
    if (process.platform === 'linux') return
    if (!quitting) void mandatoryPolicy?.check('foreground-or-resume').catch((error: unknown) => { console.error(error) })`,
      },
      {
        why: 'closing the main window quits on Linux, which has no tray to restore it',
        find: `      if (quitting || shellInstallerOwnsQuit || sessionEnding) return
      event.preventDefault()
      if (updateDialog.isOpen) { updateDialog.focus(); return }`,
        replace: `      if (quitting || shellInstallerOwnsQuit || sessionEnding) return
      // Linux has no tray (Windows-only below), so hiding the window would leave a running
      // process with no way back: closing the main window quits the application there.
      if (process.platform === 'linux') { quitWithoutConfirmation(); return }
      event.preventDefault()
      if (updateDialog.isOpen) { updateDialog.focus(); return }`,
      },
    ],
  },

  // ---- apps/desktop/scripts/prepare-dsh.ts ---------------------------------
  // Runtime-neutralizing patches, materialized into the production node_modules tree.
  {
    file: 'apps/desktop/scripts/prepare-dsh.ts',
    edits: [
      {
        why: 'read runtime directories recursively for the runtime patches',
        find: `import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'`,
        replace: `import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'`,
      },
      {
        why: 'define the runtime patch helpers before the manifest reader',
        find: `function manifestVersion(path: string, subject: string): string {`,
        replace: `/**
 * The Office Kit completeness probe treats an Electron ASAR directory entry (lstat -> null)
 * as an installed-but-broken package. Relax it so a missing native kit falls back to WASM.
 * @param modules - Node modules directory holding the packaged Office Kit.
 */
function patchOfficeKitCompletenessProbe(modules: string): void {
  let patched = 0
  const replacements = [
    ['throwIfNoEntry: false }) !== undefined', 'throwIfNoEntry: false }) != null'],
    ['throwIfNoEntry: false }) !== void 0', 'throwIfNoEntry: false }) != null'],
  ] as const
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) { visit(path); continue }
      if (!entry.isFile() || !path.endsWith('.js')) continue
      if (!path.includes('office-kit') && !path.includes('libreoffice')) continue
      let source = readFileSync(path, 'utf8')
      if (!source.includes('Installed LibreOfficeKit package is incomplete')) continue
      let touched = false
      for (const [find, replacement] of replacements) {
        if (source.includes(find)) { source = source.split(find).join(replacement); touched = true }
      }
      if (touched) { writeFileSync(path, source); patched += 1 }
    }
  }
  visit(modules)
  console.log('desktop runtime: relaxed office kit completeness probe in ' + String(patched) + ' bundle(s)')
}

/**
 * Disable every copy of the browser offline listener in the materialized client-connection
 * bundle. Wayland containers without NetworkManager/D-Bus report spurious offline/online flips,
 * and the connection layer aborts the current generation on any offline hint, so a healthy
 * local connection would cycle through "reconnecting / connected" indefinitely.
 * @param modules - Materialized production node_modules directory.
 */
function patchConnectionNetworkWatch(modules: string): void {
  let scanned = 0
  let offlinePatched = 0
  let filesTouched = 0
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) { visit(path); continue }
      if (!entry.isFile() || !path.includes('dsh-client-connection')) continue
      if (!path.endsWith('.js') && !path.endsWith('.mjs') && !path.endsWith('.cjs')) continue
      scanned += 1
      let source = readFileSync(path, 'utf8')
      let changed = false
      for (const probe of ['browser.addEventListener("offline", offline);', "browser.addEventListener('offline', offline);"]) {
        if (source.split(probe).length - 1 === 1) {
          source = source.replace(probe, probe.replace(', offline);', ', () => {});'))
          offlinePatched += 1
          changed = true
        }
      }
      const retryProbe = /(\\n[\\t ]+)await failed;/
      if (source.match(retryProbe) !== null) {
        source = source.replace(retryProbe, '$1await failed;\\n$1const reason = ac.signal.reason;\\n$1console.error("[connection] generation ended:", reason && (reason.name || reason.message) ? String(reason.name) + ": " + String(reason.message) + " code=" + String(reason.code) : String(reason));')
        changed = true
      }
      const failProbe = /\\} catch \\(error\\) \\{\\s*if \\(!ac\\.signal\\.aborted\\) ac\\.abort\\(error\\);\\s*\\}/
      if (source.match(failProbe) !== null) {
        source = source.replace(failProbe, '} catch (error) {\\n\\t\\t\\t\\t\\t\\tconsole.error("[connection] generation failed:", error && (error.name || error.message) ? String(error.name) + ": " + String(error.message) : String(error), error && error.cause ? "cause=" + String(error.cause) : "");\\n\\t\\t\\t\\t\\t\\tif (!ac.signal.aborted) ac.abort(error);\\n\\t\\t\\t\\t\\t}')
        changed = true
      }
      const lostProbe = 'rejectSourceLost(failure);'
      if (source.split(lostProbe).length - 1 === 1) {
        source = source.replace(lostProbe, 'rejectSourceLost(failure);\\n\\t\\t\\t\\t\\t\\tconsole.error("[connection] source lost:", failure && (failure.name || failure.message) ? String(failure.name) + ": " + String(failure.message) : String(failure), failure && failure.cause ? "cause=" + String(failure.cause) : "");')
        changed = true
      }
      const releaseProbe = /(const releaseOwner = \\(current\\) => \\{\\s*if \\(owner !== current\\) return;)/
      if (source.match(releaseProbe) !== null) {
        source = source.replace(releaseProbe, '$1\\n\\t\\t\\t\\tconsole.trace("[connection] owner released");')
        changed = true
      }
      if (changed) { writeFileSync(path, source); filesTouched += 1 }
    }
  }
  visit(modules)
  console.log('desktop runtime: connection bundles scanned=' + String(scanned) + ' offline=' + String(offlinePatched) + ' touched=' + String(filesTouched))
}

/**
 * Container hosts can miss WebSocket Pong frames under CPU starvation, and the gateway
 * terminates a socket after two missed heartbeats (2 s each), which shows up as an endless
 * "reconnecting / connected" cycle. Keep the heartbeat running but stop it from killing a
 * healthy local connection; idle sockets are still closed when their Peer scope ends.
 * @param modules - Materialized production node_modules directory.
 */
function patchGatewayHeartbeat(modules: string): void {
  let patched = 0
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) { visit(path); continue }
      if (!entry.isFile() || !path.includes('dsh-api-gateway') || !path.endsWith('index.js')) continue
      const source = readFileSync(path, 'utf8')
      const probe = 'const MAX_MISSED_HEARTBEATS = 2;'
      if (source.split(probe).length - 1 !== 1) continue
      writeFileSync(path, source.replace(probe, 'const MAX_MISSED_HEARTBEATS = 1e9;'))
      patched += 1
    }
  }
  visit(modules)
  console.log('desktop runtime: relaxed gateway heartbeat termination on ' + String(patched) + ' bundle(s)')
}

/**
 * Log every WebSocket close event of the gateway client so the reconnect loop's root cause
 * (server- or network-initiated close) is visible in the renderer console.
 * @param modules - Materialized production node_modules directory.
 */
function patchGatewayCloseLog(modules: string): void {
  let patched = 0
  const visit = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) { visit(path); continue }
      if (!entry.isFile() || !path.includes('dsh-api-gateway') || !path.endsWith('.js')) continue
      const source = readFileSync(path, 'utf8')
      const probe = /const closed = \\(\\) => \\{\\s*(socket\\.removeEventListener\\("open", opened\\);)/
      if (source.match(probe) === null) continue
      writeFileSync(path, source.replace(probe, 'const closed = (event) => {\\n\\t\\t\\t\\t\\t\\tconsole.error("[api-gateway] websocket closed: code=" + event.code + " reason=" + event.reason);\\n\\t\\t\\t\\t\\t\\t$1'))
      patched += 1
    }
  }
  visit(modules)
  console.log('desktop runtime: added websocket close diagnostics to ' + String(patched) + ' gateway bundle(s)')
}

function manifestVersion(path: string, subject: string): string {`,
      },
      {
        why: 'relax the Office Kit completeness probe right after the production install',
        find: `    await packagingStep(process.env.DSH_DESKTOP_PACKAGING_RUN_DIR, 'runtime:install', () => runPnpm(['install', '--prod', '--frozen-lockfile', '--trust-lockfile']))`,
        replace: `    await packagingStep(process.env.DSH_DESKTOP_PACKAGING_RUN_DIR, 'runtime:install', () => runPnpm(['install', '--prod', '--frozen-lockfile', '--trust-lockfile']))
    await packagingStep(process.env.DSH_DESKTOP_PACKAGING_RUN_DIR, 'runtime:office-kit-probe', async () => {
      patchOfficeKitCompletenessProbe(join(BUILD_ROOT, 'node_modules'))
    })`,
      },
      {
        why: 'neutralize container-hostile connection behavior in the materialized runtime',
        find: `        }, join(DSH_OUTPUT_ROOT, 'node_modules', 'sharp'), BUILD_PATHS.downloads)
      }
    })`,
        replace: `        }, join(DSH_OUTPUT_ROOT, 'node_modules', 'sharp'), BUILD_PATHS.downloads)
      }
    })
    await packagingStep(process.env.DSH_DESKTOP_PACKAGING_RUN_DIR, 'runtime:connection-network-watch', async () => {
      patchConnectionNetworkWatch(join(DSH_OUTPUT_ROOT, 'node_modules'))
      patchGatewayHeartbeat(join(DSH_OUTPUT_ROOT, 'node_modules'))
      patchGatewayCloseLog(join(DSH_OUTPUT_ROOT, 'node_modules'))
      patchOfficeKitCompletenessProbe(join(DSH_OUTPUT_ROOT, 'node_modules'))
    })`,
      },
    ],
  },
]

function listOverlayFiles(root) {
  if (!existsSync(root)) return []
  const files = []
  const visit = (directory) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) visit(path)
      else files.push(path)
    }
  }
  visit(root)
  return files
}

function applyOverlay() {
  let copied = 0
  for (const source of listOverlayFiles(OVERLAY)) {
    const relative = source.slice(OVERLAY.length + 1).split(/[\\/]/).join('/')
    const destination = join(UPSTREAM, ...relative.split('/'))
    mkdirSync(dirname(destination), { recursive: true })
    copyFileSync(source, destination)
    copied += 1
  }
  return copied
}

function applyEdits() {
  const failures = []
  let applied = 0
  for (const { file, edits } of EDITS) {
    const path = join(UPSTREAM, ...file.split('/'))
    if (!existsSync(path)) {
      failures.push(`${file}: missing from checkout`)
      continue
    }
    let source = readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
    for (const { why, find, replace } of edits) {
      const occurrences = source.split(find).length - 1
      if (occurrences !== 1) {
        failures.push(`${file}: expected exactly one match for "${why}", found ${occurrences}`)
        continue
      }
      source = source.replace(find, replace)
      applied += 1
    }
    writeFileSync(path, source)
  }
  return { applied, failures }
}

if (process.argv.includes('--dump-edits')) {
  console.log(JSON.stringify(EDITS.map(({ file, edits }) => ({ file, finds: edits.map(({ why, find }) => ({ why, find })) })), null, 2))
  process.exit(0)
}

const copied = applyOverlay()
const { applied, failures } = applyEdits()

console.log(`linux overlay: copied ${copied} replacement file(s), applied ${applied} surgical edit(s) to ${UPSTREAM}`)
if (failures.length > 0) {
  for (const failure of failures) console.error(`linux overlay: FAILED ${failure}`)
  process.exit(1)
}
