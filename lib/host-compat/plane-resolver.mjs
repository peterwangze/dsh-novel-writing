/**
 * lib/host-compat/plane-resolver.mjs — 宿主**平面**识别（COMPAT-024）。
 *
 * 目的：回答「用户实际在跑哪个 DSH 宿主？」。一个 *plane* = 一种可执行的宿主安装形态：
 * 桌面 asar 面 / 磁盘 node_modules 面（npm 全局安装锚点）/ profile 升高树面 / PATH 垫片面。
 * 本机现实（COMPAT-024 动因）：桌面应用 `D:\app\dsh`（0.2.2-rc.5，用户实际运行）与 npm 全局 CLI
 * （0.2.1-rc.2，未运行）**同时存在**——旧预检只探 profile/安装锚点，于是把 0.2.1 当成宿主，
 * 导致更严策略（`decl-0.2.2` 的 `listAgents='main-package'` / `failurePolicy='fail'`）
 * 被静默降级成 `decl-0.2.1` 的 `unavailable` / `degrade`。
 *
 * 来源（P-08 禁止自造轮子）：**移植**自同机治理插件
 * `@peterwangze/software-project-governance-plugin` v0.99.0
 * （`D:\AI\agent\claude\coding\project_management_workflow\skills\software-project-governance\infra\dsh_plane.py`，
 * 27KB；FEAT-113 S1 §3.2/§3.3/§3.4）。移植面 = 按 `host.planes.precedence` 逐源解析
 * （`_source_env_install_dir` / `_source_env_desktop_app_dir` / `_source_process_ancestor` /
 * `_source_env_harness_node_modules` / `_source_home_profile` / `_source_path`）、
 * `plane_verdict` 的降级语义、以及 asar 内部前缀切分（`_split_asar_component`）。
 * 契约事实（precedence / env 名 / asar 相对路径 / 探针上限）与同插件
 * `adapters/dsh/host-contract.json` → `host.planes` **逐字一致**；本模块不保留第二份副本以外的解释。
 *
 * 降级语义（照搬 `dsh_plane.py` §3.4，**违反即返工**）：
 *   · **显式**点（`DSH_INSTALL_DIR` / `DSH_DESKTOP_APP_DIR` / `DSH_HARNESS_NODE_MODULES` / `DSH_PROFILE_DIR`
 *     或调用方传入的 `explicitProfile`）设了但不可用 ⇒ 产出 `usable:false` 的 `PLANE_UNUSABLE` 平面并
 *     **就地停止**，绝不静默落到后续源；
 *   · **隐式**源（process probe / profile 扫描 / PATH）无可识别 ⇒ 跳过，不产平面、不报错。
 *
 * 明确**不做**：
 *   · 不 spawn 任何进程（不启动宿主、不调 `npm root -g`、不调 wmic/pwsh 查进程）；
 *   · 不写任何文件（不改 `D:\app\dsh`、不改 `~/.dsh`）；
 *   · **不伪造** process-ancestor：Node 没有「父进程镜像路径」API，本模块只采信可信信号
 *     （`process.execPath` / `DSH_NODE_EXECUTABLE` 指向带 `resources/app.asar` 的应用），
 *     `process.ppid` 链按 `unavailable` 如实标注，不猜；
 *   · 不猜 `~/.dsh`：`dshHome` 未给时 `home-profile` 源不产平面（探测侧安全属性，参考实现同款）。
 *
 * 与参考实现的**已知移植偏差**（COMPAT-024 R1 P3-4，逐条给出理由，不静默）：
 *   ① `_sibling_executable`（在 asar 旁找 `dsh` 可执行文件）**未移植**：本仓从不执行 asar 平面
 *      （只读识别），该函数只服务于「用宿主 CLI 跑探针」的场景，移植即引入未消费代码；
 *   ② 无内部前缀时，参考实现要求安装锚点**恰 1 命中**（`dsh_plane.py:264-266`）；本实现改为
 *      「候选逐个按包名 `@deepseek-ai/dsh` 核验，命中即用，全不中才报命中数」——桌面归档里
 *      同时存在 `/dsh/package.json`（desktop-runtime）与 `/dsh/node_modules/@deepseek-ai/dsh/package.json`，
 *      纯「恰 1 命中」在按尾段匹配时仍成立，但按包名核验能挡住「同名但非宿主包」的伪命中；
 *   ③ `_profile_plane` 的 `dsh_version` 只读 `<nm>/@deepseek-ai/dsh/package.json`；本实现增加
 *      `createRequire` 锚点上溯（`profile-anchor-walkup`）——pnpm workspace 的 profile 把宿主包
 *      放在 `profiles/node_modules` 镜像里，只读精确路径会判成「无宿主包」（本机实测即如此）。
 */

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

import {
  ASAR_ENTRY_COUNT_CAP,
  AsarError,
  AsarReader,
  findEntries,
} from './asar-reader.mjs'
import { detectGeneration } from './generation-manifest.mjs'

// ── 契约事实（`host.planes` / `host.install`；单一事实源 = 契约，禁止在别处再抄一份解释）──
/** 平面解析优先序（契约 `host.planes.precedence`，逐字照搬）。 */
export const PLANE_PRECEDENCE = Object.freeze([
  'env:DSH_INSTALL_DIR',
  'env:DSH_DESKTOP_APP_DIR',
  'process-ancestor',
  'env:DSH_HARNESS_NODE_MODULES',
  'home-profile',
  'path',
])

/** 环境变量名（契约 `host.planes.env.desktop_app_dir` / `profile_dir` + `host.install.env_overrides`）。 */
export const PLANE_ENV = Object.freeze({
  desktopAppDir: 'DSH_DESKTOP_APP_DIR',
  profileDir: 'DSH_PROFILE_DIR',
  installDir: 'DSH_INSTALL_DIR',
  harnessNodeModules: 'DSH_HARNESS_NODE_MODULES',
  home: 'DSH_HOME',
  // 桌面宿主注入的宿主可执行文件（本机实测 = `D:\app\dsh\DeepSeek Harness.exe`；
  // process-ancestor 源的第二可信信号，与 process.execPath 同值）
  nodeExecutable: 'DSH_NODE_EXECUTABLE',
})

/** asar 事实（契约 `host.planes.asar`）：内容基址公式、runner 旗标、runtime 清单相对路径、条目上限。 */
export const ASAR_FACTS = Object.freeze({
  contentBaseFormula: '8+payload_size',
  runnerFlag: 'ELECTRON_RUN_AS_NODE',
  runnerModuleFlag: '--input-type=module',
  runtimeRel: 'resources/runtime/versions.json',
  resourcesDirName: 'resources',
  asarFileName: 'app.asar',
  unpackedCannotServe: true,
  entryCountCap: ASAR_ENTRY_COUNT_CAP,
})

/** 安装锚点（契约 `host.install.anchor_rel` = `@deepseek-ai/dsh/package.json`）。 */
export const INSTALL_ANCHOR_REL = Object.freeze(['@deepseek-ai', 'dsh', 'package.json'])
/** 声明代标记包（`detectGeneration` 的第二轴；须在**同一平面**内）。 */
const AGENT_PRESET_REL = '@deepseek-ai/dsh-agent-preset/package.json'
/** 桌面运行时的内部事实清单（本机实测：`/dsh/desktop-runtime.json` 携带 release.hostProtocolVersion）。 */
const DESKTOP_RUNTIME_BASENAME = 'desktop-runtime.json'
/** profile 目录名（契约 `host.install.profiles_dir_name`）。 */
export const PROFILES_DIR_NAME = 'profiles'
/** 进程祖先探针上限（契约 `host.planes.process_probe.max_ancestors`）；本机 Node 侧不可达，仅留事实。 */
export const PROCESS_PROBE_MAX_ANCESTORS = 4

/** 平面通道枚举（本仓口径；`fixture` 仅预检 CLI 的离线伪平面）。 */
export const PLANE_CHANNELS = Object.freeze(['desktop-asar', 'profile-resolve', 'install-anchor', 'path-shim', 'fixture'])

/** 判定码（工具侧封闭枚举，不写进 plane 对象以外的地方）。 */
export const PLANE_OK = 'OK'
export const PLANE_UNUSABLE = 'PLANE_UNUSABLE'
export const PLANE_MISMATCH = 'PLANE_MISMATCH'
export const PLANE_NOT_RUN = 'NOT_RUN'

/**
 * profile 候选序（COMPAT-024 核心修复）：`$DSH_PROFILE_DIR`（显式）→ `<home>/profiles/desktop`
 * → `<home>/profiles/web` → `<home>/profiles` → `<home>`。
 *
 * 旧实现的候选写死 `[web, profiles, home]`，**从不探 `profiles/desktop`** ⇒ 桌面运行时的 profile
 * 永远判不到（用户实际跑的是 desktop profile，见 `DSH_PROFILE=desktop`）。
 */
export const PROFILE_CANDIDATE_ORDER = Object.freeze([
  'env:DSH_PROFILE_DIR',
  'profiles/desktop',
  'profiles/web',
  'profiles',
  '',
])

const asPosix = (value) => String(value ?? '').replace(/\\/g, '/')
const trimText = (value) => (typeof value === 'string' ? value.trim() : '')

/** 读 JSON（只读，失败 → null；绝不抛）。 */
function readJsonQuiet(filePath) {
  try {
    return JSON.parse(readFileSync(filePath, 'utf8'))
  } catch {
    return null
  }
}

/** 目录是否「有内容」（is_dir + 非空）。 */
function hasEntries(dirPath) {
  try {
    if (!statSync(dirPath).isDirectory()) return false
    return readdirSync(dirPath).length > 0
  } catch {
    return false
  }
}

/** `DSH_HOME` 解析（显式优先；调用方未给则用 `USERPROFILE|HOME` + `.dsh`——旧 CLI 行为保留）。 */
export function resolveDshHome({ env = {}, dshHome = null } = {}) {
  const explicit = trimText(dshHome)
  if (explicit !== '') return explicit
  const fromEnv = trimText(env[PLANE_ENV.home])
  if (fromEnv !== '') return fromEnv
  const userHome = trimText(env.USERPROFILE) || trimText(env.HOME)
  return userHome === '' ? null : join(userHome, '.dsh')
}

/**
 * profile 自动探测（**候选序单一事实源**；预检 CLI 与 validate-preset 都从这里取）。
 * @returns {string|null} 首个存在的 profile 目录（含 `package.json` 或 `node_modules`）
 */
export function autoDetectProfileDir({ env = {}, dshHome = null } = {}) {
  const home = resolveDshHome({ env, dshHome })
  for (const candidate of PROFILE_CANDIDATE_ORDER) {
    let dir = null
    if (candidate === 'env:DSH_PROFILE_DIR') {
      const explicit = trimText(env[PLANE_ENV.profileDir])
      if (explicit === '') continue
      dir = explicit
    } else {
      if (home === null) continue
      dir = candidate === '' ? home : join(home, ...candidate.split('/'))
    }
    if (existsSync(join(dir, 'package.json')) || existsSync(join(dir, 'node_modules'))) return dir
  }
  return null
}

/**
 * profile 候选目录**全序**（存在者；按 `PROFILE_CANDIDATE_ORDER` 顺序）。
 *
 * 与 `autoDetectProfileDir` 的区别：后者只返回**首个**存在者（预检 CLI 的「一个平面」语义），
 * 本函数返回全序供调用方**逐个尝试**（如 preset-schema-face 需要「该候选不含宿主闭包 ⇒ 试下一个」）。
 * COMPAT-024 R1 P3-5：单候选会丢掉兜底能力。
 */
export function profileCandidates({ env = {}, dshHome = null } = {}) {
  const home = resolveDshHome({ env, dshHome })
  const out = []
  for (const candidate of PROFILE_CANDIDATE_ORDER) {
    let dir = null
    if (candidate === 'env:DSH_PROFILE_DIR') {
      const explicit = trimText(env[PLANE_ENV.profileDir])
      if (explicit === '') continue
      dir = explicit
    } else {
      if (home === null) continue
      dir = candidate === '' ? home : join(home, ...candidate.split('/'))
    }
    if (existsSync(join(dir, 'package.json')) || existsSync(join(dir, 'node_modules'))) {
      if (!out.includes(dir)) out.push(dir)
    }
  }
  return out
}

// ── 路径工具 ────────────────────────────────────────────────────────────────
/** `<appDir>/resources/app.asar`（契约 `runtime_rel` 的首段即 resources 目录名）。 */
function asarFromAppDir(appDir) {
  if (trimText(appDir) === '') return null
  const candidate = join(appDir, ASAR_FACTS.resourcesDirName, ASAR_FACTS.asarFileName)
  try {
    return statSync(candidate).isFile() ? candidate : null
  } catch {
    return null
  }
}

/**
 * `<...>/x.asar[/<内部前缀>]` 切分（对齐 `dsh_plane._split_asar_component`）。
 * `DSH_INSTALL_DIR` 在桌面宿主内实测为
 * `D:\app\dsh\resources\app.asar\dsh\node_modules\@deepseek-ai\dsh`（asar 内部前缀形态）。
 */
export function splitAsarComponent(value) {
  const segments = asPosix(value).split('/').filter((part) => part !== '')
  for (let index = segments.length - 1; index >= 0; index -= 1) {
    if (segments[index].toLowerCase().endsWith('.asar')) {
      return { asarPath: segments.slice(0, index + 1).join('/'), prefix: segments.slice(index + 1).join('/') }
    }
  }
  return null
}

/**
 * asar 路径解析（`--desktop-root` 注入 / app 目录两用）：
 * 接受 `*.asar` 文件、含 `app.asar` 的目录、含 `resources/app.asar` 的应用根。
 */
export function resolveAsarPath(root) {
  const raw = trimText(root)
  if (raw === '') return null
  const isFile = (candidate) => {
    try {
      return statSync(candidate).isFile()
    } catch {
      return false
    }
  }
  if (raw.toLowerCase().endsWith('.asar') && isFile(raw)) return raw
  const direct = join(raw, ASAR_FACTS.asarFileName)
  if (isFile(direct)) return direct
  const nested = join(raw, ASAR_FACTS.resourcesDirName, ASAR_FACTS.asarFileName)
  if (isFile(nested)) return nested
  return null
}

// ── 平面对象 ────────────────────────────────────────────────────────────────
/**
 * 构造平面对象（唯一构造点——所有源都经这里，字段集合不会漂移）。
 *
 * @param {object} input
 * @returns {object} plane
 */
function makePlane(input) {
  const hostVersion = typeof input.hostVersion === 'string' ? input.hostVersion : null
  const hasAgentPreset = input.hasAgentPreset === true
  const generation = input.generation ?? detectGeneration({ hostVersion: hostVersion ?? undefined, hasAgentPreset })
  return {
    channel: input.channel,
    source: input.source,
    via: input.via,
    hostVersion,
    hasAgentPreset,
    generation,
    dshDir: input.dshDir ?? null,
    nodeModules: input.nodeModules ?? null,
    asarPath: input.asarPath ?? null,
    asarEntry: input.asarEntry ?? null,
    profile: input.profile ?? null,
    hostProtocolVersion: input.hostProtocolVersion ?? null,
    runtime: input.runtime ?? null,
    runner: input.runner ?? null,
    exists: input.exists !== false,
    usable: input.usable !== false,
    reason: input.reason ?? null,
    detail: input.detail ?? '',
    informational: input.informational === true,
  }
}

const unusable = (channel, source, via, anchor, detail) => makePlane({
  channel, source, via, usable: false, reason: PLANE_UNUSABLE, detail,
  dshDir: anchor.dshDir ?? null, asarPath: anchor.asarPath ?? null,
  nodeModules: anchor.nodeModules ?? null, profile: anchor.profile ?? null,
  exists: anchor.exists !== false,
})

// ── 平面识别：磁盘闭包（profile / 安装锚点 / PATH）────────────────────────────
/** 平面闭包内是否含声明代标记包（同一平面判据；绝不跨平面借证）。 */
function hasAgentPresetIn(dshDir, anchorDir) {
  if (dshDir !== null) {
    if (existsSync(join(dshDir, 'node_modules', ...AGENT_PRESET_REL.split('/')))) return true
    try {
      createRequire(join(dshDir, 'node_modules', '__nv_plane_anchor__.js')).resolve(AGENT_PRESET_REL)
      return true
    } catch { /* 嵌套闭包不可达 → 试平面锚点 */ }
  }
  if (anchorDir !== null) {
    try {
      createRequire(join(anchorDir, '__nv_plane_anchor__.js')).resolve(AGENT_PRESET_REL)
      return true
    } catch { /* 平面直连亦不可达 */ }
  }
  return false
}

/**
 * 一个磁盘 node_modules 平面的宿主包解析（精确路径 → 锚点上溯，= 宿主 loader 的解析语义）。
 * @returns {{dshDir:string, via:string, hostVersion:string, hasAgentPreset:boolean}|null}
 */
function resolveDiskHostPackage(nodeModulesDir, anchorDir) {
  const exact = join(nodeModulesDir, ...INSTALL_ANCHOR_REL)
  const exactPkg = readJsonQuiet(exact)
  if (exactPkg !== null && typeof exactPkg.version === 'string') {
    const dshDir = dirname(exact)
    return { dshDir, via: 'profile-exact-node-modules', hostVersion: exactPkg.version, hasAgentPreset: hasAgentPresetIn(dshDir, anchorDir) }
  }
  try {
    const resolved = createRequire(join(anchorDir, '__nv_plane_anchor__.js')).resolve('@deepseek-ai/dsh/package.json')
    const pkg = readJsonQuiet(resolved)
    if (pkg !== null && typeof pkg.version === 'string') {
      const dshDir = dirname(resolved)
      return { dshDir, via: 'profile-anchor-walkup', hostVersion: pkg.version, hasAgentPreset: hasAgentPresetIn(dshDir, anchorDir) }
    }
  } catch { /* 不可达 → null（由调用方决定 unusable 还是跳过） */ }
  return null
}

/** profile 升高树可用性判据（对齐 `dsh_plane._elevation_tree`）：node_modules 存在且真有包。 */
const isElevationTree = (nodeModulesDir) => hasEntries(nodeModulesDir)

function profilePlane({ profileDir, nodeModulesDir, source }) {
  const hit = resolveDiskHostPackage(nodeModulesDir, profileDir)
  // 宿主包不可解析 ⇒ 该平面**不可用**（不是「版本未知」）：调用方按显式/隐式分别处置
  // （显式 ⇒ PLANE_UNUSABLE 就地停止；隐式 ⇒ 跳过并继续）。
  return makePlane({
    channel: 'profile-resolve',
    source,
    via: hit?.via ?? 'profile-node-modules-unresolved',
    hostVersion: hit?.hostVersion ?? null,
    hasAgentPreset: hit?.hasAgentPreset === true,
    dshDir: hit?.dshDir ?? null,
    nodeModules: nodeModulesDir,
    profile: profileDir,
    usable: hit !== null,
    reason: hit === null ? PLANE_UNUSABLE : null,
    detail: hit === null ? `profile ${profileDir} 闭包内无可解析的 ${INSTALL_ANCHOR_REL.join('/')}` : '',
  })
}

function diskPlane({ nodeModulesDir, source, channel, via, informational = false }) {
  const hit = resolveDiskHostPackage(nodeModulesDir, nodeModulesDir)
  return makePlane({
    channel, source, via: hit?.via ?? via,
    hostVersion: hit?.hostVersion ?? null,
    hasAgentPreset: hit?.hasAgentPreset === true,
    dshDir: hit?.dshDir ?? null,
    nodeModules: nodeModulesDir,
    informational,
    usable: hit !== null,
    reason: hit === null ? PLANE_UNUSABLE : null,
    detail: hit === null ? `无 ${INSTALL_ANCHOR_REL.join('/')}（${nodeModulesDir}）` : '',
  })
}

// ── 平面识别：桌面 asar ─────────────────────────────────────────────────────
/** 读桌面运行时的 node 版本（契约 runtime_rel 旁的磁盘清单；不可读 → null，不伪造）。 */
function diskRuntimeFact(appDir) {
  const manifest = readJsonQuiet(join(appDir, ...ASAR_FACTS.runtimeRel.split('/')))
  if (manifest === null || typeof manifest !== 'object') return null
  const nodeVersion = typeof manifest.node === 'string' ? manifest.node : null
  return { source: ASAR_FACTS.runtimeRel, nodeVersion }
}

/**
 * 桌面 asar 平面。不可用 → `{plane:null, detail}`（由调用方决定降级还是 PLANE_UNUSABLE）。
 *
 * 读到的三样事实：① 安装锚点包版本（= 宿主版本）；② 同平面 `dsh-agent-preset` 在场性
 * （`detectGeneration` 第二轴）；③ `desktop-runtime.json` 的 `release.hostProtocolVersion`
 * （COMPAT-024 新增观测字段——**仅观测**，不据此做 fail 判定）。
 */
function asarPlane({ asarPath, internalPrefix = '', source, via, runnerProgram = null, runnerSource = 'none' }) {
  let reader
  try {
    reader = new AsarReader(asarPath)
  } catch (error) {
    return { plane: null, detail: `归档不可读（${error instanceof AsarError ? error.code : 'ASAR_UNREADABLE'}）：${error.message}` }
  }
  const anchorTail = INSTALL_ANCHOR_REL.join('/')
  // 内部前缀的两种真实形态都要认（本机实测 = ①）：
  //   ① 前缀 = **宿主包目录**（桌面宿主注入 `…/app.asar/dsh/node_modules/@deepseek-ai/dsh`）⇒ 锚点 = `<前缀>/package.json`；
  //   ② 前缀 = node_modules 根 / 应用根（参考实现 `_asar_plane` 的 `internal_prefix + anchor_rel` 口径）⇒ `<前缀>/@deepseek-ai/dsh/package.json`。
  // 两种都按「包名必须是 @deepseek-ai/dsh」核验，命中即用；都不中再退化为全档唯一命中。
  const prefix = asPosix(internalPrefix).replace(/^\/+|\/+$/g, '')
  const candidates = []
  if (prefix !== '') {
    candidates.push(`${prefix}/package.json`, `${prefix}/${anchorTail}`)
  } else {
    candidates.push(...findEntries(reader.index, INSTALL_ANCHOR_REL, ASAR_FACTS.entryCountCap))
  }
  let anchorEntry = null
  let anchorPayload = null
  for (const entry of candidates) {
    if (!reader.has(entry)) continue
    let payload
    try {
      payload = reader.readJson(entry)
    } catch {
      continue
    }
    if (payload !== null && typeof payload === 'object' && payload.name === '@deepseek-ai/dsh') {
      anchorEntry = entry
      anchorPayload = payload
      break
    }
  }
  if (anchorEntry === null) {
    return {
      plane: null,
      detail: prefix === ''
        ? `归档内安装锚点命中 ${candidates.length} 处且无一为 @deepseek-ai/dsh`
        : `归档内部前缀 ${internalPrefix} 下无 @deepseek-ai/dsh 安装锚点（试过 ${candidates.length} 个候选）`,
    }
  }
  const hostVersion = anchorPayload.version
  if (typeof hostVersion !== 'string') return { plane: null, detail: '安装锚点无 version 字符串' }

  // 内部 node_modules 前缀：锚点路径里 `node_modules` 段止（= 该平面的闭包根）
  const segments = anchorEntry.split('/')
  const nmIndex = segments.indexOf('node_modules')
  const internalNm = nmIndex >= 0 ? segments.slice(0, nmIndex + 1).join('/') : segments.slice(0, -1).join('/')
  const dshDirInternal = segments.slice(0, -1).join('/')
  const appRootInternal = nmIndex >= 0 ? segments.slice(0, nmIndex - 1).join('/') : ''

  const hasAgentPreset = reader.has(`${internalNm}/${AGENT_PRESET_REL}`)
  // 桌面运行时清单（观测字段）：先按内部 app 根取，退化到全档唯一命中
  let runtimeJson = null
  const runtimeCandidates = []
  if (appRootInternal !== '') runtimeCandidates.push(`${appRootInternal}/${DESKTOP_RUNTIME_BASENAME}`)
  const runtimeHits = findEntries(reader.index, [DESKTOP_RUNTIME_BASENAME], ASAR_FACTS.entryCountCap)
  if (runtimeHits.length === 1) runtimeCandidates.push(runtimeHits[0])
  for (const entry of runtimeCandidates) {
    try {
      runtimeJson = reader.readJson(entry)
      if (runtimeJson !== null) break
    } catch { /* 该候选不可读 → 下一个 */ }
  }
  const release = runtimeJson !== null && typeof runtimeJson.release === 'object' && runtimeJson.release !== null ? runtimeJson.release : null
  const hostProtocolVersion = typeof release?.hostProtocolVersion === 'number' ? release.hostProtocolVersion : null
  const runtimeVersion = typeof release?.version === 'string' ? release.version : null
  const nodeVersion = typeof release?.nodeVersion === 'string' ? release.nodeVersion : null

  const appDir = dirname(dirname(asarPath))
  const plane = makePlane({
    channel: 'desktop-asar',
    source,
    via,
    hostVersion,
    hasAgentPreset,
    dshDir: `${asPosix(asarPath)}/${dshDirInternal}`,
    nodeModules: `${asPosix(asarPath)}/${internalNm}`,
    asarPath: asPosix(asarPath),
    asarEntry: `/${asPosix(anchorEntry)}`,
    hostProtocolVersion,
    runtime: {
      source: `${asPosix(asarPath)}:/${runtimeHits[0] ?? '(none)'}`,
      desktopVersion: runtimeVersion,
      nodeVersion,
      disk: diskRuntimeFact(appDir),
    },
    runner: {
      program: runnerProgram === null ? null : asPosix(runnerProgram),
      // 契约 host.planes.asar.runner：asar 平面的**执行方式**事实（本仓只读识别、从不执行，
      // 但必须披露——否则「为什么不能直接 require 归档内模块」在报告里无据可查）。
      flag: ASAR_FACTS.runnerFlag,
      electronRunAsNode: true,
      moduleFlag: ASAR_FACTS.runnerModuleFlag,
      source: runnerSource,
    },
    detail: `asar ${asPosix(asarPath)}（entryCount ${reader.entryCount(ASAR_FACTS.entryCountCap)}，`
      + `content_base ${reader.header.contentBase}，padding ${reader.header.padding}）`,
  })
  return { plane, detail: '' }
}

// ── 逐源 handler（顺序 = 契约 precedence）─────────────────────────────────────
function sourceEnvInstallDir({ env, probeLog }) {
  const source = `env:${PLANE_ENV.installDir}`
  const raw = trimText(env[PLANE_ENV.installDir])
  if (raw === '') return []
  const split = splitAsarComponent(raw)
  if (split !== null) { // 形态②③：asar 文件 / asar 内部前缀（桌面宿主注入的实际形态）
    const built = asarPlane({ asarPath: split.asarPath, internalPrefix: split.prefix, source, via: 'env-asar-internal-prefix', runnerSource: 'env' })
    return [built.plane ?? unusable('desktop-asar', source, 'env-asar-internal-prefix', { asarPath: split.asarPath }, built.detail)]
  }
  const asarPath = asarFromAppDir(raw) // 形态①：应用根
  if (asarPath !== null) {
    const built = asarPlane({ asarPath, source, via: 'env-app-dir', runnerSource: 'env' })
    return [built.plane ?? unusable('desktop-asar', source, 'env-app-dir', { asarPath }, built.detail)]
  }
  for (const candidate of [raw, join(raw, 'node_modules')]) { // 形态④：磁盘 node_modules
    if (existsSync(join(candidate, ...INSTALL_ANCHOR_REL))) {
      return [diskPlane({ nodeModulesDir: candidate, source, channel: 'install-anchor', via: 'env-install-dir' })]
    }
  }
  probeLog.push({ source, status: 'unusable', reason: `${raw} 既非 app/asar 位置也非含 ${INSTALL_ANCHOR_REL.join('/')} 的 node_modules` })
  return [unusable('install-anchor', source, 'env-install-dir', { dshDir: raw }, `${raw} 既非 app/asar 位置也非含 ${INSTALL_ANCHOR_REL.join('/')} 的 node_modules`)]
}

function sourceEnvDesktopAppDir({ env, desktopRoot }) {
  const source = `env:${PLANE_ENV.desktopAppDir}`
  const explicitRoot = trimText(desktopRoot)
  const raw = trimText(env[PLANE_ENV.desktopAppDir])
  // --desktop-root 是**诊断注入**（调用方负责在报告里披露 override），语义同显式 env
  const root = explicitRoot !== '' ? explicitRoot : raw
  if (root === '') return []
  const via = explicitRoot !== '' ? 'cli-desktop-root-override' : 'env-desktop-app-dir'
  const asarPath = resolveAsarPath(root)
  if (asarPath === null) {
    return [unusable('desktop-asar', explicitRoot !== '' ? 'cli:--desktop-root' : source, via, { dshDir: root }, `${root} 下无 ${ASAR_FACTS.resourcesDirName}/${ASAR_FACTS.asarFileName}`)]
  }
  const built = asarPlane({ asarPath, source: explicitRoot !== '' ? 'cli:--desktop-root' : source, via, runnerSource: explicitRoot !== '' ? 'cli' : 'env' })
  return [built.plane ?? unusable('desktop-asar', explicitRoot !== '' ? 'cli:--desktop-root' : source, via, { asarPath }, built.detail)]
}

/**
 * process-ancestor 源（**如实标注能力边界，不伪造**）。
 *
 * 可信信号（无 spawn、无原生模块）：`process.execPath` 在 Electron-as-Node 下就是宿主可执行文件
 * （本机实测 `D:\app\dsh\DeepSeek Harness.exe`；宿主另注入 `DSH_NODE_EXECUTABLE` 同值），
 * 其旁的 `resources/app.asar` 即桌面归档。
 * 不可达信号：Node 无「父进程镜像路径」API（`process.ppid` 只有 PID、没有 exe 路径），
 * Windows 侧的 Toolhelp32 链需要原生模块/ctypes（参考实现用 Python ctypes 实现），
 * 本模块**不**为此 spawn 进程 ⇒ 记为 `unavailable`，绝不猜测。
 *
 * 返回字段语义（P3-3 订正）：`available` = **是否拿到可执行文件信号**（不代表祖先链可用）；
 * `ppidChain` 恒为 `'unavailable'` 并附 `ppidReason`——解析成功时也必须披露这条限制，
 * 否则读者会误以为「祖先链已探明」。
 */
export function probeProcessAncestors({ env = {}, execPath = null, maxAncestors = PROCESS_PROBE_MAX_ANCESTORS } = {}) {
  const exe = trimText(execPath) || trimText(process.execPath)
  const fromEnv = trimText(env[PLANE_ENV.nodeExecutable])
  const executables = []
  for (const candidate of [fromEnv, exe]) {
    if (candidate !== '' && !executables.includes(candidate)) executables.push(candidate)
  }
  return {
    available: executables.length > 0,
    maxAncestors,
    executables,
    ppidChain: 'unavailable',
    ppidReason: 'Node 无父进程镜像路径 API（process.ppid 仅 PID）；Windows Toolhelp32 链需原生模块，'
      + '本模块不 spawn 进程 ⇒ 只采信 process.execPath / DSH_NODE_EXECUTABLE 指向的应用根',
    reason: 'Node 无父进程镜像路径 API（process.ppid 仅 PID）；Windows Toolhelp32 链需原生模块，'
      + '本模块不 spawn 进程 ⇒ 只采信 process.execPath / DSH_NODE_EXECUTABLE 指向的应用根',
  }
}

/**
 * 解析 execPath/DSH_NODE_EXECUTABLE 旁的桌面归档。
 *
 * fail-closed（P1-2 返工）：归档**存在但不可读**时不再静默跳过——产出 `usable:false` 平面让
 * `planeVerdict` 判 `PLANE_UNUSABLE`，并把 `ASAR_UNREADABLE` 细节写进 probeLog。
 * 理由：这个源是**隐式**的，但「宿主就在那儿、归档坏了」不是「没有宿主」——静默跳过会让
 * 判定落到 npm 全局平面并报 `OK`（fail-open），正是 COMPAT-024 要消灭的那类静默降级。
 */
function sourceProcessAncestor({ env, probeLog, execPath }) {
  const probe = probeProcessAncestors({ env, execPath })
  const planes = []
  const seen = new Set()
  const failures = []
  for (const executable of probe.executables) {
    const appDir = dirname(executable)
    const asarPath = asarFromAppDir(appDir)
    if (asarPath === null || seen.has(asarPath)) continue
    const built = asarPlane({ asarPath, source: 'process-ancestor', via: 'process-exec-path', runnerProgram: executable, runnerSource: 'process-exec-path' })
    if (built.plane !== null) {
      seen.add(asarPath)
      planes.push(built.plane)
    } else {
      // 归档在场但不可读 ⇒ 显式不可用平面（不丢弃 detail）
      failures.push(unusable('desktop-asar', 'process-ancestor', 'process-exec-path', { asarPath }, built.detail))
      probeLog.push({ source: 'process-ancestor', status: 'unusable', asarPath, ppidChain: probe.ppidChain, reason: built.detail })
    }
  }
  probeLog.push({
    source: 'process-ancestor',
    status: failures.length > 0 ? 'unusable' : planes.length > 0 ? 'resolved' : 'unavailable',
    ppidChain: probe.ppidChain,
    reason: failures.length > 0
      ? `${failures.length} 个桌面归档不可读（fail-closed，不跳过）`
      : planes.length > 0
        ? `execPath=${probe.executables.join(' | ')}；${probe.ppidReason}`
        : probe.reason,
  })
  // 有失败即返回不可用平面（就地停止，不落到 npm 全局）；否则返回已识别平面
  return failures.length > 0 ? [failures[0]] : planes
}

function sourceEnvHarnessNodeModules({ env }) {
  const source = `env:${PLANE_ENV.harnessNodeModules}`
  const raw = trimText(env[PLANE_ENV.harnessNodeModules])
  if (raw === '') return []
  if (existsSync(join(raw, ...INSTALL_ANCHOR_REL))) {
    return [diskPlane({ nodeModulesDir: raw, source, channel: 'install-anchor', via: 'env-harness-node-modules' })]
  }
  return [unusable('install-anchor', source, 'env-harness-node-modules', { nodeModules: raw }, `无 ${INSTALL_ANCHOR_REL.join('/')}（${raw}）`)]
}

function sourceHomeProfile({ env, dshHome, explicitProfile, preferredProfile, probeLog }) {
  const explicit = trimText(explicitProfile) || trimText(env[PLANE_ENV.profileDir])
  const via = trimText(explicitProfile) !== '' ? 'cli-profile' : 'env-profile-dir'
  if (explicit !== '') {
    for (const [nodeModulesDir, directory] of [[join(explicit, 'node_modules'), explicit], [explicit, explicit]]) {
      if (isElevationTree(nodeModulesDir)) return [profilePlane({ profileDir: directory, nodeModulesDir, source: 'home-profile' })]
    }
    return [unusable('profile-resolve', 'home-profile', via, { profile: explicit }, `显式 profile ${explicit} 无 node_modules 升高树`)]
  }
  // 自动探测到的 profile 是**隐式偏好**（不是显式点）：可用则优先，不可用则继续扫描/落到后续源。
  // 只有 `--profile` / `$DSH_PROFILE_DIR` 才是显式点（不可用 ⇒ PLANE_UNUSABLE，不落到后续源）。
  const preferred = trimText(preferredProfile)
  if (preferred !== '') {
    for (const [nodeModulesDir, directory] of [[join(preferred, 'node_modules'), preferred], [preferred, preferred]]) {
      if (!isElevationTree(nodeModulesDir)) continue
      const plane = profilePlane({ profileDir: directory, nodeModulesDir, source: 'home-profile' })
      if (plane.usable === true) return [plane]
    }
    probeLog.push({ source: 'home-profile', status: 'skipped', reason: `自动探测的 profile ${preferred} 不可用（无升高树或宿主包不可解析）—— 继续扫描` })
  }
  const home = resolveDshHome({ env, dshHome })
  if (home === null) { // 永不猜 ~/.dsh（探测侧安全属性）
    probeLog.push({ source: 'home-profile', status: 'skipped', reason: '$DSH_HOME 未设置且无 user home —— 不猜 ~/.dsh' })
    return []
  }
  const profilesDir = join(home, PROFILES_DIR_NAME)
  const candidates = []
  let names = []
  try {
    names = readdirSync(profilesDir)
  } catch {
    names = []
  }
  for (const name of names) {
    const nodeModulesDir = join(profilesDir, name, 'node_modules')
    if (isElevationTree(nodeModulesDir)) {
      candidates.push({ dir: join(profilesDir, name), nodeModulesDir, mtime: mtimeOf(nodeModulesDir) })
    }
  }
  const mirror = join(profilesDir, 'node_modules')
  if (isElevationTree(mirror)) candidates.push({ dir: profilesDir, nodeModulesDir: mirror, mtime: mtimeOf(mirror) })
  candidates.sort((a, b) => b.mtime - a.mtime) // 最新在前（同参考实现）
  if (candidates.length === 0) {
    probeLog.push({ source: 'home-profile', status: 'skipped', reason: `${profilesDir} 下无升高树` })
  }
  // 扫描是**隐式**源：宿主包不可解析的 profile 直接跳过（不产 PLANE_UNUSABLE——否则隐式源会误判成硬失败）
  return candidates
    .map((candidate) => profilePlane({ profileDir: candidate.dir, nodeModulesDir: candidate.nodeModulesDir, source: 'home-profile' }))
    .filter((plane) => plane.usable === true)
}

function mtimeOf(target) {
  try {
    return statSync(target).mtimeMs
  } catch {
    return 0
  }
}

/** PATH 垫片（`dsh.cmd` 等）；walk-up 找含锚点的 node_modules。informational——不作主平面。 */
const SHIM_NAMES = Object.freeze(['dsh.exe', 'dsh.CMD', 'dsh.cmd', 'dsh.bat', 'dsh.com', 'dsh'])

function walkUpNodeModules(start) {
  let current = start
  for (let guard = 0; guard < 32; guard += 1) {
    if (asPosix(current).endsWith('/node_modules') && existsSync(join(current, ...INSTALL_ANCHOR_REL))) return current
    const candidate = join(current, 'node_modules')
    if (existsSync(join(candidate, ...INSTALL_ANCHOR_REL))) return candidate
    const parent = dirname(current)
    if (parent === current) return null
    current = parent
  }
  return null
}

function sourcePath({ env, probeLog }) {
  const pathValue = typeof env.PATH === 'string' ? env.PATH : ''
  const delimiter = process.platform === 'win32' ? ';' : ':'
  let shim = null
  for (const raw of pathValue.split(delimiter)) {
    const directory = raw.trim()
    if (directory === '') continue
    for (const name of SHIM_NAMES) {
      const candidate = join(directory, name)
      try {
        if (statSync(candidate).isFile()) { shim = candidate; break }
      } catch { /* 不存在 */ }
    }
    if (shim !== null) break
  }
  if (shim === null) {
    probeLog.push({ source: 'path', status: 'skipped', reason: 'PATH 内无 dsh 垫片' })
    return []
  }
  const nodeModules = walkUpNodeModules(dirname(shim))
  if (nodeModules === null) {
    probeLog.push({ source: 'path', status: 'skipped', reason: `${shim} 上溯未找到含安装锚点的 node_modules` })
    return []
  }
  return [diskPlane({ nodeModulesDir: nodeModules, source: 'path', channel: 'path-shim', via: 'path-shim-walkup', informational: true })]
}

/**
 * 按契约 precedence 逐源解析平面（只读、无 spawn、无写）。
 *
 * @param {object} [options]
 * @param {Record<string,string>} [options.env]         环境快照（**唯一** env 来源；不读 process.env）
 * @param {string|null} [options.dshHome]               `DSH_HOME` 覆盖（未给则按 env 解析）
 * @param {string|null} [options.explicitProfile]       显式 profile（`--profile`，视为显式点）
 * @param {string|null} [options.preferredProfile]      自动探测到的 profile（**隐式偏好**：可用则优先，不可用则继续）
 * @param {string|null} [options.desktopRoot]           `--desktop-root` 诊断注入（视为显式点）
 * @param {string|null} [options.execPath]              process-ancestor 探针的可执行文件覆盖（测试用）
 * @param {Array} [options.probeLog]                    收集每个隐式源的解析状态（`unavailable` 如实记录）
 * @returns {Array<object>} plane 列表（按 precedence；遇显式不可用即就地返回）
 */
export function resolvePlanes({
  env = {},
  dshHome = null,
  explicitProfile = null,
  preferredProfile = null,
  desktopRoot = null,
  execPath = null,
  probeLog = [],
} = {}) {
  const context = { env, dshHome, explicitProfile, preferredProfile, desktopRoot, execPath, probeLog }
  const handlers = {
    'env:DSH_INSTALL_DIR': () => sourceEnvInstallDir(context),
    'env:DSH_DESKTOP_APP_DIR': () => sourceEnvDesktopAppDir(context),
    'process-ancestor': () => sourceProcessAncestor(context),
    'env:DSH_HARNESS_NODE_MODULES': () => sourceEnvHarnessNodeModules(context),
    'home-profile': () => sourceHomeProfile(context),
    path: () => sourcePath(context),
  }
  const planes = []
  const byAsar = new Map() // 同一归档被多个源识别（env + process-ancestor）⇒ 合并，不重复计平面
  for (const source of PLANE_PRECEDENCE) {
    const handler = handlers[source]
    if (handler === undefined) {
      // 契约漂移必须出声，绝不跳过（参考实现 §13.4 rule 7 同款）
      throw new Error(`host.planes.precedence 含未知源 ${JSON.stringify(source)}`)
    }
    const produced = handler()
    for (const plane of produced) {
      if (plane.usable !== true) return [plane] // 显式 + 不可用：就地停止，不落到后续源
      if (plane.asarPath !== null) {
        const existing = byAsar.get(plane.asarPath)
        if (existing !== undefined) {
          existing.alsoVia = [...(existing.alsoVia ?? []), `${plane.source}:${plane.via}`]
          continue
        }
        byAsar.set(plane.asarPath, plane)
      }
      planes.push(plane)
    }
  }
  return planes
}

/**
 * 平面判定（对齐 `dsh_plane.plane_verdict` + COMPAT-024 新增交叉校验）。
 *
 * @param {Array<object>} planes
 * @returns {{verdict:string, reason:string}}
 *   · `PLANE_UNUSABLE` 显式点设了但不可用（⇒ 调用方按 NOT_RUN 处置，绝不默认 PASS）；
 *   · `PLANE_MISMATCH` 多平面代际不同（桌面 decl-0.2.2 × npm 全局 decl-0.2.1 即本机实况）
 *     ——**必须显式报告**，不得静默取第一个；
 *   · `NOT_RUN` 一个平面都没识别到；
 *   · `OK` 其余。
 */
export function planeVerdict(planes = []) {
  for (const plane of planes) {
    if (plane.usable !== true) {
      const detail = trimText(plane.detail)
      return { verdict: PLANE_UNUSABLE, reason: `${plane.reason ?? PLANE_UNUSABLE}${detail === '' ? '' : `: ${detail}`}` }
    }
  }
  const usable = planes.filter((plane) => plane.usable === true)
  if (usable.length === 0) return { verdict: PLANE_NOT_RUN, reason: '未识别到任何宿主平面（profile / 安装锚点 / 桌面 asar / PATH 均无）' }
  const byGeneration = new Map()
  for (const plane of usable) {
    if (plane.generation === undefined || plane.generation === null) continue
    if (!byGeneration.has(plane.generation)) byGeneration.set(plane.generation, [])
    byGeneration.get(plane.generation).push(plane)
  }
  if (byGeneration.size > 1) {
    const parts = [...byGeneration.entries()].map(([generation, group]) => {
      const label = group.map((plane) => `${plane.channel}@${plane.hostVersion ?? '?'}`).join(',')
      return `${generation}（${label}）`
    })
    return {
      verdict: PLANE_MISMATCH,
      reason: `同机识别到 ${byGeneration.size} 个不同代际的宿主平面：${parts.join(' vs ')}——不作静默取首项`,
    }
  }
  return { verdict: PLANE_OK, reason: '' }
}

/** 平面的 JSON 投影（报告/证据用；不暴露内部构造细节）。 */
export function summarizePlane(plane) {
  return {
    channel: plane.channel,
    source: plane.source,
    via: plane.via,
    hostVersion: plane.hostVersion,
    generation: plane.generation,
    hasAgentPreset: plane.hasAgentPreset,
    hostProtocolVersion: plane.hostProtocolVersion,
    asarPath: plane.asarPath,
    asarEntry: plane.asarEntry,
    dshDir: plane.dshDir,
    nodeModules: plane.nodeModules,
    profile: plane.profile,
    usable: plane.usable,
    informational: plane.informational,
    reason: plane.reason,
    // asar 平面的执行方式事实（只披露、不执行）：flag/moduleFlag 来自契约 host.planes.asar.runner
    ...(plane.runner === null || plane.runner === undefined ? {} : { runner: plane.runner }),
    ...(plane.alsoVia === undefined ? {} : { alsoVia: plane.alsoVia }),
    ...(trimText(plane.detail) === '' ? {} : { detail: plane.detail }),
  }
}
