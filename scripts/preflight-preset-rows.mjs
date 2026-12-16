#!/usr/bin/env node
/**
 * scripts/preflight-preset-rows.mjs — 预设声明行级预检 CLI（COMPAT-021 核心交付；docs/COMPATIBILITY.md §7）
 *
 * 回答一个问题：**当前「宿主平面 × 预设声明源」组合是否自洽**——在宿主 agentPresets.register
 * 激活之前，把会让整棵预设挂载被否决的行（缺包 / exports 不匹配 / config schema 不合法 /
 * 双源漂移 / 未知代际）逐行找出来，带 row id / 包名 / 检查点 / 修复建议（§4 目标 3.6 失败可归因）。
 *
 * 数据与判定分层：
 *   · 代际清单（单一事实源）= lib/host-compat/generation-manifest.mjs（GENERATIONS /
 *     GENERATION_VARIANT / GENERATION_DROPPED / detectGeneration——纯数据 + 纯函数）；
 *   · 行投影 / 双源对账 = lib/host-compat/preset-projection.mjs（projectRows / reconcileDualSources）；
 *   · 本脚本只做**平面探测**（哪个宿主闭包在场）+ 检查编排 + 输出。
 *
 * 每行检查顺序（§7.2，顺序即语义）：形状 → 代际处置（只允许清单声明的差异）→ 包存在性（记录
 * 命中通道 profile-resolve / install-anchor / fixture / repo-local）→ **exports 解析**（读包
 * package.json 的 exports 映射判定，不靠 require.resolve「碰巧成功」）→ config schema（无 schema
 * 标 NO_SCHEMA，不伪造 PASS）→ dual 对账（0.1.x 源与 0.2.x patch 行差必须与 manifest 一致）。
 * 行状态 PASS / KNOWN_DROP / KNOWN_VARIANT / WARN / FAIL / NOT_RUN——**NOT_RUN 绝不渲染成 PASS**
 * （BUG-007 三态自洽口径）。
 *
 * C3 修复（平面误判，RISK-C3）：平面判定绑定 **profile 宿主平面**——先解析
 * `<profile>/node_modules/@deepseek-ai/dsh/package.json`（精确路径 → profile 锚点 node_modules
 * 上溯，与宿主 loader baseUrl=profile 同语义）；全局 npm 闭包（`npm root -g`）只作 **fallback**
 * 且标注通道。两平面指向不同代际 ⇒ `mixedPlane:true` ⇒ WARN；涉及 legacy-only 行时 **fail-closed**
 * （该行判 FAIL，不许静默跳过）——「不得仅凭全局 npm 安装的 0.2.1 包把 0.1.x profile 误判为 0.2.x」。
 *
 * COMPAT-024（平面探测覆盖桌面运行时）：平面识别改由 `lib/host-compat/plane-resolver.mjs` 统一提供
 * （P-08 移植自治理插件 `dsh_plane.py`，按契约 `host.planes.precedence` 逐源解析），本脚本新增
 * **desktop-asar 通道**：桌面应用把宿主包放在 `resources/app.asar` 内（磁盘无对应 node_modules），
 * 旧实现只探 profile / npm 全局 ⇒ 把「用户实际在跑的 0.2.2 桌面宿主」误判成未运行的 0.2.1 npm 全局，
 * 更严策略（`decl-0.2.2` 的 `listAgents='main-package'` / `failurePolicy='fail'`）被静默降级。
 * 报告因此分两轴披露：**身份平面**（`plane.channel`/`hostVersion`/`generation`/`hostProtocolVersion`
 * /`asarPath` = 谁在跑）+ **解析平面**（`plane.resolver` = 行检查实际用的磁盘闭包），
 * 二者代际不同即 `plane.verdict='PLANE_MISMATCH'` 显式报告（绝不静默取首项）。
 *
 * 退出码：0 = 全过或仅已知 variant/dropped 披露；1 = 硬失败（缺包 / exports 不匹配 / schema 不合法 /
 * 未知代际 / dual drift / mixed-plane fail-closed；`--strict` 下 mixedPlane 或 PLANE_MISMATCH 亦失败）；
 * 2 = 用法错误；3 = 环境不可判定（无可用平面且无 fixture）。unknown 代际恒 fail-closed（不投影、不默放）。
 *
 * 用法：
 *   node scripts/preflight-preset-rows.mjs [--patch <path>] [--legacy <path>] [--profile <dir>]
 *     [--generation <id>] [--fixture <dir>] [--json] [--explain <rowId>] [--strict] [--no-color]
 *     [--global-root <dir>]（诊断注入：覆盖 npm root -g 全局闭包；测试/混合平面排查用）
 *     [--desktop-root <dir>]（诊断注入：覆盖桌面安装根/asar；报告经 plane.desktopRootOverride 披露）
 * 示例（§8.2）：
 *   node scripts/preflight-preset-rows.mjs --json
 *   node scripts/preflight-preset-rows.mjs --explain tool-subagent-list-agents
 *   node scripts/preflight-preset-rows.mjs --fixture test/fixtures/host-generations/decl-0.2.2
 *   node scripts/preflight-preset-rows.mjs --fixture test/fixtures/host-generations/decl-0.2.2 --generation unknown --strict
 *
 * 只读纪律：只读组合文件、仓库文件与已装宿主包元数据/入口模块（静态 import 触发各包自身顶层求值，
 * 与 preset-schema-face 同口径）；不写任何宿主目录、不启动服务、不触碰端口。输出不含 token/密钥
 * （BC-05：evidence 只放路径 / 包版本 / 检查点）。日志前缀 `[nv-compat]`。
 */
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, isAbsolute, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import yamlMod from 'js-yaml'
import {
  GENERATIONS, GENERATION_IDS, GENERATION_VARIANT, GENERATION_DROPPED, HOST_PACKAGES, detectGeneration,
  SURFACE_EVIDENCE, SURFACE_EVIDENCE_STATUSES, parseCoreVersion,
} from '../lib/host-compat/generation-manifest.mjs'
import { dispositionFor, reconcileDualSources } from '../lib/host-compat/preset-projection.mjs'
import {
  PLANE_MISMATCH, PLANE_UNUSABLE, autoDetectProfileDir, planeVerdict, resolvePlanes, summarizePlane,
} from '../lib/host-compat/plane-resolver.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PATCH_DEFAULT = join(REPO_ROOT, 'cordis.patch.yml')
const LEGACY_DEFAULT = join(REPO_ROOT, 'agent-presets', 'novel-writing', 'agent.cordis.yml')
const EXIT = { OK: 0, FAIL: 1, USAGE: 2, ENV: 3 }
const GROUP_NAME = 'cordis:group' // 加载器内建 group 名（与 preset-schema-face 同字面量）
// 报告 schema 版本（COMPAT-024：1 → 2）。升版理由 = **语义变更**，不只是加字段：
//   · plane.channel / plane.via / plane.hostVersion / plane.dshPackage 的含义由「解析平面」（行检查
//     实际用的磁盘闭包）改为「**身份平面**」（谁在跑）——桌面 asar 可用时 channel='desktop-asar'、
//     dshPackage 形如 `<asar>!/dsh/node_modules/@deepseek-ai/dsh/package.json`；
//   · 旧语义完整保留在新增的 `plane.resolver`（channel/via/profile/dshPackage/hostVersion）；
//   · 新增 plane.generation / hostProtocolVersion / asarPath / planes[] / verdict / reason / sourceStatus，
//     以及 confidence 的 'desktop' 取值。
// 既有字段零删除；按 channel 分支的消费方改读 plane.resolver 即等价。
const SCHEMA_VERSION = 2
// 辅助维度（--surfaces / --explain）的载荷**未随 COMPAT-024 变化**，保持 v1：
// 升版只针对行级报告（plane 两轴语义变更），避免无谓地让下游按 v2 解析未变的载荷。
const SCHEMA_VERSION_AUX = 1

const yaml = yamlMod.default ?? yamlMod
/** 加载器方言（离线可构造）：`!!js` 标签按 preset-schema-face/smoke 同款降为 `{ __jsExpr }` 数据。 */
const JS_EXPR_TYPE = new yaml.Type('tag:yaml.org,2002:js', { kind: 'scalar', construct: (data) => ({ __jsExpr: data }) })
const ENTRY_SCHEMA = yaml.DEFAULT_SCHEMA.extend([JS_EXPR_TYPE])

// ── 用法与参数 ────────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const opts = { patch: PATCH_DEFAULT, legacy: LEGACY_DEFAULT, profile: null, generation: null, fixture: null, globalRoot: null, desktopRoot: null, json: false, explain: null, strict: false, color: true, patchExplicit: false, legacyExplicit: false, surfaces: false, surfacesEvidenceRoot: null }
  const need = (flag) => { const v = argv.shift(); if (v === undefined || v.startsWith('--')) die(`${flag} 需要一个值`); return v }
  let a
  while ((a = argv.shift()) !== undefined) {
    if (a === '--patch') { opts.patch = resolve(need('--patch')); opts.patchExplicit = true }
    else if (a === '--legacy') { opts.legacy = resolve(need('--legacy')); opts.legacyExplicit = true }
    else if (a === '--profile') opts.profile = resolve(need('--profile'))
    else if (a === '--generation') opts.generation = need('--generation')
    else if (a === '--fixture') opts.fixture = resolve(need('--fixture'))
    else if (a === '--global-root') opts.globalRoot = resolve(need('--global-root'))
    else if (a === '--desktop-root') opts.desktopRoot = resolve(need('--desktop-root'))
    else if (a === '--surfaces') opts.surfaces = true
    else if (a === '--surfaces-evidence-root') opts.surfacesEvidenceRoot = resolve(need('--surfaces-evidence-root'))
    else if (a === '--json') opts.json = true
    else if (a === '--explain') opts.explain = need('--explain')
    else if (a === '--strict') opts.strict = true
    else if (a === '--no-color') opts.color = false
    else if (a === '--help' || a === '-h') { usage(); process.exit(EXIT.OK) }
    else die(`未知参数：${a}`)
  }
  if (opts.generation !== null && !GENERATION_IDS.includes(opts.generation)) {
    die(`--generation 非法：${opts.generation}（合法值：${GENERATION_IDS.join(', ')}）`)
  }
  if (opts.surfaces === true && opts.explain !== null) {
    die('--surfaces 与 --explain 互斥（surfaces 是独立维度，不针对单行）')
  }
  if (opts.surfaces === true && (opts.fixture !== null || opts.profile !== null)) {
    die('--surfaces 不接受 --fixture/--profile（面证据对账 = manifest × 缓存证据 × 仓库文件，零宿主平面依赖）')
  }
  if (opts.surfacesEvidenceRoot !== null && opts.surfaces !== true) {
    die('--surfaces-evidence-root 仅在 --surfaces 模式下有效')
  }
  if (opts.surfacesEvidenceRoot !== null && !existsSync(opts.surfacesEvidenceRoot)) {
    die(`--surfaces-evidence-root 目录不存在：${opts.surfacesEvidenceRoot}`)
  }
  if (opts.fixture !== null && !existsSync(join(opts.fixture, 'node_modules'))) {
    die(`--fixture 目录缺少伪 node_modules 平面：${opts.fixture}`)
  }
  // --global-root 闭包存在性校验仅行级（真平面）模式需要——--surfaces 是零宿主平面依赖的独立维度
  // （main() 先分发 surfacesMode，不读 globalRoot）⇒ surfaces 模式跳过该诊断注入的校验
  // （CLEAN-014 / R2 N1：与 F3 同族——surfaces fail-fast 仅对 surfaces 自身输入）。
  if (opts.surfaces !== true && opts.globalRoot !== null && !existsSync(join(opts.globalRoot, '@deepseek-ai'))) {
    die(`--global-root 目录缺少 @deepseek-ai 闭包：${opts.globalRoot}`)
  }
  // 离线模式：fixture 自带最小行集（rows.patch.yml / rows.legacy.yml）；显式 --patch/--legacy 仍可覆盖
  // （negative 变体构造用）。真实仓内源 + fixture 平面的组合对诊断也有意义（平面与源解耦）。
  if (opts.fixture !== null) {
    if (!opts.patchExplicit) opts.patch = join(opts.fixture, 'rows.patch.yml')
    if (!opts.legacyExplicit) opts.legacy = join(opts.fixture, 'rows.legacy.yml')
  }
  // 行级源存在性校验仅行级模式需要——--surfaces 是独立维度（manifest × 缓存证据 × 仓库文件），
  // 不读 --patch/--legacy 源 ⇒ 跳过（R1 F3：残缺 checkout 下缺源文件不得误报 usage）。
  if (opts.surfaces !== true) {
    for (const [flag, path] of [['--patch', opts.patch], ['--legacy', opts.legacy]]) {
      if (!existsSync(path)) die(`${flag} 文件不存在：${path}`)
    }
    if (opts.profile !== null && !existsSync(opts.profile)) die(`--profile 目录不存在：${opts.profile}`)
  }
  return opts
}
function usage() {
  console.log('用法：node scripts/preflight-preset-rows.mjs [--patch <path>] [--legacy <path>] [--profile <dir>] [--generation <id>] [--fixture <dir>] [--json] [--explain <rowId>] [--strict] [--no-color]')
  console.log('  诊断注入（R1 F1，测试/排查用）：[--global-root <dir>]——覆盖 npm root -g 全局闭包（真平面模式生效；报告 plane.globalRoot 披露实际根）')
  console.log('  平面探测（COMPAT-024）：[--desktop-root <dir>]——覆盖桌面安装根（含 resources/app.asar 的应用根、asar 文件或含 app.asar 的目录；')
  console.log('    报告 plane.desktopRootOverride 披露注入；平面身份/解析两轴与 PLANE_MISMATCH 见 plane.planes[] / plane.verdict。')
  console.log('  依赖面维度（COMPAT-023）：[--surfaces] [--generation <id>]——契约六面 × 逐代际消费方存在性对账（manifest SURFACE_EVIDENCE × 缓存证据 × 仓库文件；')
  console.log('    证据缓存 = test/fixtures/host-generations/<gen>/surfaces/surfaces.json，由 scripts/collect-host-surface-evidence.mjs 只读再生；')
  console.log('    缓存缺失 ⇒ 显式 SKIP ≠ PASS（--strict 升红）；unknown 面 ⇒ WARN（非绿；--strict 升红）；断言不符 ⇒ FAIL。')
  console.log('    诊断注入（负例测试用）：[--surfaces-evidence-root <dir>]——覆盖证据缓存根（报告 surfacesEvidenceRoot 披露实际根）。')
}
function die(message) {
  console.error(`[nv-compat] 用法错误（exit 2）：${message}`)
  usage()
  process.exit(EXIT.USAGE)
}

const note = (message) => `[nv-compat] ${message}`

// ── 源加载（bundle patch（真 0.2.x 形态）或行列表（fixture 形态））────────────
function loadSource(path) {
  let parsed
  try {
    parsed = yaml.load(readFileSync(path, 'utf8'), { schema: ENTRY_SCHEMA })
  } catch (error) {
    die(`源文件不是合法 YAML（加载器方言）：${path}（${String(error.message).split('\n')[0]}）`)
  }
  if (!Array.isArray(parsed)) die(`源文件必须是顶层行列表 / patch 行列表：${path}`)
  const isPatchEnvelope = parsed.some((row) => row !== null && typeof row === 'object' && Array.isArray(row.insert))
  if (isPatchEnvelope) {
    const rows = parsed.flatMap((patch) => (patch && Array.isArray(patch.insert)) ? patch.insert : [])
    const declaration = rows.find((row) => row && row.name === HOST_PACKAGES.declaration)
    if (declaration === undefined) die(`bundle patch 内未找到声明行（name: ${HOST_PACKAGES.declaration}）：${path}`)
    if (!Array.isArray(declaration.config?.plugins)) die(`声明行 config.plugins 不是行列表：${path}`)
    return { path, shape: 'bundle-patch', structuralRows: rows.filter((row) => row !== declaration), plugins: declaration.config.plugins, declaration }
  }
  return { path, shape: 'row-list', structuralRows: [], plugins: parsed, declaration: null }
}

// ── 宿主平面探测（只读；C3 绑定 profile 平面，全局闭包仅 fallback）────────────
function readPkgJson(path) {
  try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return null }
}

function npmGlobalRoot() {
  try {
    const root = execFileSync('npm', ['root', '-g'], { encoding: 'utf8', shell: process.platform === 'win32' }).trim()
    return root === '' ? null : root
  } catch { return null }
}

/** 全局闭包根：--global-root 覆盖优先（诊断/测试注入——R1 F1；输出经 plane.globalRoot 披露），默认 `npm root -g`。 */
function resolveGlobalRoot(opts) {
  return opts.globalRoot !== null ? opts.globalRoot : npmGlobalRoot()
}

/** 声明代标记包是否在**给定 dsh 包闭包**内（嵌套 node_modules / 平面锚点；绝不跨平面借证——C3）。 */
function probeAgentPreset(dshDir, extraAnchorDir = null) {
  const nested = join(dshDir, 'node_modules', '@deepseek-ai', 'dsh-agent-preset', 'package.json')
  if (existsSync(nested)) return true
  try {
    createRequire(join(dshDir, 'node_modules', '__nv_preflight_anchor__.js')).resolve(HOST_PACKAGES.declaration + '/package.json')
    return true
  } catch { /* 嵌套闭包不可达 → 平面锚点 */ }
  if (extraAnchorDir !== null) {
    try {
      createRequire(join(extraAnchorDir, '__nv_preflight_anchor__.js')).resolve(HOST_PACKAGES.declaration + '/package.json')
      return true
    } catch { /* 平面直连亦不可达 */ }
  }
  return false
}

function planeFromDshPackageJson(pkgJsonPath, channel, via, profileDir) {
  const pkg = readPkgJson(pkgJsonPath)
  if (pkg === null || typeof pkg.version !== 'string') return null
  const dshDir = dirname(pkgJsonPath)
  // fixture 伪平面：@deepseek-ai/* 全部是 dsh 的**同层兄弟**（无嵌套闭包）⇒ 探同层；
  // 真平面：探 dsh 嵌套闭包（安装锚点真相）+ 平面锚点（C3：绝不跨平面借证）。
  const hasAgentPreset = channel === 'fixture'
    ? existsSync(join(dirname(dshDir), 'dsh-agent-preset', 'package.json'))
    : probeAgentPreset(dshDir, channel === 'profile-resolve' ? profileDir : null)
  return {
    channel, via, profile: profileDir ?? null,
    dshDir, hostVersion: pkg.version,
    hasAgentPreset,
  }
}

/**
 * profile 自动探测（--profile 显式优先）。
 * COMPAT-024：候选序**单一事实源** = `lib/host-compat/plane-resolver.mjs` 的
 * `PROFILE_CANDIDATE_ORDER`（`$DSH_PROFILE_DIR` → `profiles/desktop` → `profiles/web` →
 * `profiles` → `home`）。旧实现写死 `[web, profiles, home]` 从不探 `profiles/desktop`，
 * 而桌面运行时用的正是 desktop profile（`DSH_PROFILE=desktop`）⇒ 平面判错。
 */
function autoDetectProfile() {
  return autoDetectProfileDir({ env: process.env })
}

/** 把 plane-resolver 的平面投影成 preflight 既有的 primary/secondary 形状（字段只增不减）。 */
function planeToLegacy(plane) {
  return {
    channel: plane.channel,
    via: plane.via,
    profile: plane.profile,
    dshDir: plane.dshDir,
    dshPackage: plane.dshDir === null || plane.dshDir === undefined ? null : join(plane.dshDir, 'package.json'),
    hostVersion: plane.hostVersion,
    hasAgentPreset: plane.hasAgentPreset,
    asarPath: plane.asarPath,
    asarEntry: plane.asarEntry ?? null,
    hostProtocolVersion: plane.hostProtocolVersion,
  }
}

/** 身份平面的宿主包位置（桌面 asar 用 `<asar>!<归档内条目>` 形态，磁盘平面用真实路径）。 */
function identityPackageOf(plane) {
  if (plane === null || plane === undefined) return null
  if (plane.channel === 'desktop-asar' && plane.asarPath !== null && plane.asarPath !== undefined) {
    return `${plane.asarPath}!${plane.asarEntry ?? '/'}`
  }
  return plane.dshDir === null || plane.dshDir === undefined ? null : join(plane.dshDir, 'package.json')
}

/**
 * 平面探测（COMPAT-024 重写：识别统一走 plane-resolver，本函数只做**编排与两轴选择**）。
 *
 * 两轴（报告必须分别披露，不得混为一谈）：
 *   · **身份平面** `primary` = precedence 序首个可用平面（谁在跑）——桌面 asar 可用时即它；
 *   · **解析平面** `resolver` = 首个带**真实磁盘闭包**的可用平面（行检查实际用哪个 node_modules）。
 *     桌面 asar 的闭包在归档内（Node 无法 require），故不能当解析平面——这是如实的能力边界。
 *
 * 降级语义（照搬 dsh_plane.py §3.4）：显式点不可用 ⇒ `PLANE_UNUSABLE` 且**不落到后续源**；
 * 隐式源无可识别 ⇒ 跳过（`probeLog` 记 `unavailable`/`skipped`，不伪造）。
 */
function detectPlane(opts) {
  // §8.3 故障注入（仅测试环境）：NV_COMPAT_PLANE=fixture|profile|install-anchor|desktop 约束可用通道；
  // 未知值忽略（生产安全）；生效时输出标注 injected（不得当成真实证据）。
  const planeEnv = typeof process.env.NV_COMPAT_PLANE === 'string' ? process.env.NV_COMPAT_PLANE.trim() : ''
  const constraintAlias = { desktop: 'desktop-asar', 'desktop-asar': 'desktop-asar', profile: 'profile-resolve', 'install-anchor': 'install-anchor', fixture: 'fixture' }
  const channelConstraint = constraintAlias[planeEnv] ?? null
  // 未知值忽略（生产安全）：只有**被识别**的约束才进报告，避免把无效注入当成生效约束
  opts.channelConstraint = channelConstraint === null ? null : planeEnv
  opts.injected = channelConstraint !== null
  if (opts.fixture !== null) {
    const pkgPath = join(opts.fixture, 'node_modules', '@deepseek-ai', 'dsh', 'package.json')
    const plane = planeFromDshPackageJson(pkgPath, 'fixture', 'fixture-pseudo-node-modules', opts.fixture)
    if (plane === null) die(`fixture 缺少伪宿主包：${pkgPath}`)
    const fixturePlane = {
      channel: 'fixture', source: 'fixture', via: plane.via, hostVersion: plane.hostVersion,
      generation: detectGeneration({ hostVersion: plane.hostVersion, hasAgentPreset: plane.hasAgentPreset }),
      hasAgentPreset: plane.hasAgentPreset, dshDir: plane.dshDir, nodeModules: join(opts.fixture, 'node_modules'),
      profile: opts.fixture, asarPath: null, asarEntry: null, hostProtocolVersion: null, usable: true, informational: false, reason: null,
    }
    return {
      primary: plane, resolver: plane, secondary: null, globalRoot: null, profileProbe: opts.fixture,
      planes: [fixturePlane], verdict: { verdict: 'OK', reason: '' }, probeLog: [], desktopRoot: null,
    }
  }
  const profileDir = opts.profile ?? autoDetectProfile()
  const globalRoot = resolveGlobalRoot(opts) // --global-root 覆盖优先（诊断注入；报告经 plane.globalRoot 披露实际根）
  const probeLog = []
  // 显式点只有 `--profile`（`$DSH_PROFILE_DIR` 由 resolver 内部按显式处理）；自动探测结果作为
  // **隐式偏好**传入——可用则优先，不可用则继续扫描/落到安装锚点（保留旧 fallback 语义）。
  const explicitProfile = opts.profile
  const preferredProfile = opts.profile === null ? profileDir : null
  let planes = resolvePlanes({ env: process.env, explicitProfile, preferredProfile, desktopRoot: opts.desktopRoot, probeLog })
  // 通道约束（故障注入）：只保留被约束通道；约束到 fixture 但没给 --fixture ⇒ 空集（如实 NOT_RUN）
  if (channelConstraint !== null) {
    planes = planes.filter((plane) => plane.channel === channelConstraint || (channelConstraint === 'install-anchor' && plane.channel === 'path-shim'))
  }
  // --desktop-root 是**显式诊断覆盖**：把它提到身份平面首位（否则 DSH_INSTALL_DIR 会按 precedence
  // 压过它，flag 形同无效）。resolvePlanes 本身仍严格按契约 precedence 解析，这里只调整报告口径。
  if (opts.desktopRoot !== null) {
    const index = planes.findIndex((plane) => plane.source === 'cli:--desktop-root')
    if (index > 0) planes = [planes[index], ...planes.slice(0, index), ...planes.slice(index + 1)]
  }
  // 显式点不可用 ⇒ fail-closed：**就地停止**，连注入的全局平面也不得把它「救回来」（dsh_plane.py §3.4）
  const baseVerdict = planeVerdict(planes)
  if (baseVerdict.verdict === PLANE_UNUSABLE) {
    return {
      primary: null, resolver: null, secondary: null, globalRoot, profileProbe: profileDir,
      planes, verdict: baseVerdict, probeLog, desktopRoot: opts.desktopRoot,
    }
  }
  // --global-root 注入的安装锚点平面（诊断注入：via 标 global-root-override，注入不得冒充自然根，R2 N1）
  let injectedGlobalPlane = null
  if (globalRoot !== null && channelConstraint !== 'profile-resolve' && channelConstraint !== 'desktop-asar') {
    const globalPkg = join(globalRoot, '@deepseek-ai', 'dsh', 'package.json')
    const pkg = existsSync(globalPkg) ? readPkgJson(globalPkg) : null
    if (pkg !== null && typeof pkg.version === 'string') {
      const hasAgentPreset = probeAgentPreset(dirname(globalPkg), null)
      injectedGlobalPlane = {
        channel: 'install-anchor', source: opts.globalRoot !== null ? 'cli:--global-root' : 'npm-root-g',
        via: opts.globalRoot !== null ? 'global-root-override' : 'npm-root-g', profile: null,
        dshDir: dirname(globalPkg), nodeModules: globalRoot, hostVersion: pkg.version, hasAgentPreset,
        generation: detectGeneration({ hostVersion: pkg.version, hasAgentPreset }),
        asarPath: null, asarEntry: null, hostProtocolVersion: null, usable: true, informational: false, reason: null,
      }
      planes = [...planes, injectedGlobalPlane]
    }
  }
  const verdict = planeVerdict(planes)
  const usable = planes.filter((plane) => plane.usable === true)
  const authority = usable[0] ?? null
  // 解析平面：桌面 asar 的闭包在归档内（Node 不能 require）⇒ 只取真实磁盘闭包；informational
  // 平面（PATH 垫片）不作解析平面——它只是「PATH 上还有一份安装」的事实披露。
  const resolverPlane = usable.find((plane) => plane.channel !== 'desktop-asar' && plane.informational !== true
    && typeof plane.dshDir === 'string' && plane.dshDir !== '') ?? null
  if (authority === null) {
    return {
      primary: null, resolver: null, secondary: null, globalRoot, profileProbe: profileDir,
      planes, verdict, probeLog, desktopRoot: opts.desktopRoot,
    }
  }
  // 身份平面 = **纯身份字段**（channel/via/hostVersion/hasAgentPreset/asarPath/asarEntry/
  // hostProtocolVersion + 身份包位置）。COMPAT-024 R1 P3-7：不再把解析平面的 `dshDir`/`profile`
  // 混进来——解析平面单独在 `resolver` 里披露，两轴语义不交叉（报告字段名即事实）。
  const primary = planeToLegacy(authority)
  const resolver = resolverPlane === null ? null : planeToLegacy(resolverPlane)
  // 混合平面对照（C3）：优先用注入的全局闭包（诊断场景语义不变），否则取首个**代际不同**的可用平面
  let secondary = null
  if (injectedGlobalPlane !== null) {
    secondary = planeToLegacy(injectedGlobalPlane)
  } else {
    const other = usable.find((plane) => plane !== authority && plane.generation !== authority.generation)
    if (other !== undefined) secondary = planeToLegacy(other)
  }
  return { primary, resolver, secondary, globalRoot, profileProbe: profileDir, planes, verdict, probeLog, desktopRoot: opts.desktopRoot }
}

// ── 包存在性 + exports 解析（读 package.json exports 映射，不靠 require.resolve 碰巧成功）──
function splitSpec(name) {
  const parts = name.split('/')
  if (name.startsWith('@')) return [parts.slice(0, 2).join('/'), parts.slice(2).join('/') || null]
  return [parts[0], parts.slice(1).join('/') || null]
}

/** 条件对象取值（Node exports 条件解析的检查用子集：import → require → node → default）。 */
function pickCondition(value) {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    for (const item of value) { const hit = pickCondition(item); if (hit !== null) return hit }
    return null
  }
  if (value !== null && typeof value === 'object') {
    for (const key of ['import', 'require', 'node', 'default']) {
      if (value[key] !== undefined) { const hit = pickCondition(value[key]); if (hit !== null) return hit }
    }
  }
  return null
}

/**
 * exports 映射匹配（检查用子集：精确键 + 单 `*` 模式最长前缀；非完整 Node 解析器——足够回答
 * 「该子路径是否被 exports 允许」，这正是 ERR_PACKAGE_PATH_NOT_EXPORTED 的判定面）。
 * @returns {{ ok: true, target: string|null, via: string } | { ok: false, code: 'ERR_PACKAGE_PATH_NOT_EXPORTED', exportsKeys: string[] }}
 */
function matchExports(pkgJson, subpath) {
  const exportsMap = pkgJson.exports
  if (exportsMap === undefined || exportsMap === null) {
    return { ok: true, target: subpath === '.' ? (pkgJson.main ?? 'index.js') : null, via: 'no-exports-legacy' }
  }
  if (typeof exportsMap === 'string') {
    if (subpath === '.') return { ok: true, target: exportsMap, via: 'exports-string' }
    return { ok: false, code: 'ERR_PACKAGE_PATH_NOT_EXPORTED', exportsKeys: ['.'] }
  }
  const keys = Object.keys(exportsMap)
  const isSubpathMap = keys.includes('.') || keys.some((k) => k.startsWith('./'))
  if (!isSubpathMap) {
    if (subpath === '.') {
      const target = pickCondition(exportsMap)
      if (target !== null) return { ok: true, target, via: 'root-conditions' }
    }
    return { ok: false, code: 'ERR_PACKAGE_PATH_NOT_EXPORTED', exportsKeys: keys }
  }
  if (exportsMap[subpath] !== undefined) {
    const target = pickCondition(exportsMap[subpath])
    if (target !== null) return { ok: true, target, via: 'exact' }
    return { ok: false, code: 'ERR_PACKAGE_PATH_NOT_EXPORTED', exportsKeys: keys }
  }
  let best = null
  for (const key of keys) {
    const star = key.indexOf('*')
    if (star < 0) continue
    const prefix = key.slice(0, star)
    const suffix = key.slice(star + 1)
    if (subpath.startsWith(prefix) && subpath.endsWith(suffix) && subpath.length >= prefix.length + suffix.length) {
      if (best === null || prefix.length > best.prefix.length) best = { key, prefix, suffix }
    }
  }
  if (best !== null) {
    const matched = pickCondition(exportsMap[best.key])
    if (matched !== null) {
      const remainder = subpath.slice(best.prefix.length, subpath.length - best.suffix.length)
      return { ok: true, target: matched.replace('*', remainder), via: `pattern:${best.key}` }
    }
  }
  return { ok: false, code: 'ERR_PACKAGE_PATH_NOT_EXPORTED', exportsKeys: keys }
}

/** 解析行包根目录（fixture 直查伪 node_modules；真平面按嵌套闭包 → 平面锚点 → 全局闭包 fallback）。 */
function resolvePackage(name, ctx) {
  const [pkgName] = splitSpec(name)
  if (pkgName === 'dsh-novel-writing') {
    const pkg = readPkgJson(join(REPO_ROOT, 'package.json'))
    return { channel: 'repo-local', pkgDir: REPO_ROOT, pkg, via: 'repo-root' }
  }
  if (ctx.fixture !== null) {
    const pkgPathParts = splitSpec(name)[0].split('/')
    const pkgDir = join(ctx.fixture, 'node_modules', ...pkgPathParts)
    const pkg = readPkgJson(join(pkgDir, 'package.json'))
    return pkg === null ? null : { channel: 'fixture', pkgDir, pkg, via: 'fixture-pseudo-node-modules' }
  }
  const plane = ctx.plane
  const attempts = []
  attempts.push(['plane-closure', () => {
    const resolved = createRequire(join(plane.dshDir, 'node_modules', '__nv_preflight_row_anchor__.js')).resolve(pkgName + '/package.json')
    return { pkgDir: dirname(resolved), via: 'plane-closure-resolve' }
  }])
  attempts.push(['plane-closure-entry', () => {
    const entry = createRequire(join(plane.dshDir, 'node_modules', '__nv_preflight_row_anchor__.js')).resolve(pkgName)
    return { pkgDir: findPkgDirOf(dirname(entry), pkgName), via: 'plane-closure-entry-walkup' }
  }])
  if (plane.profile !== null) {
    attempts.push(['profile-anchor', () => {
      const resolved = createRequire(join(plane.profile, '__nv_preflight_row_anchor__.js')).resolve(pkgName + '/package.json')
      return { pkgDir: dirname(resolved), via: 'profile-anchor-resolve' }
    }])
  }
  if (ctx.globalRoot !== null) {
    attempts.push(['install-anchor', () => {
      const parts = pkgName.startsWith('@') ? pkgName.split('/').slice(1) : pkgName.split('/')
      const pkgDir = join(ctx.globalRoot, '@deepseek-ai', 'dsh', 'node_modules', ...parts)
      if (!existsSync(join(pkgDir, 'package.json'))) throw new Error('not found')
      return { pkgDir, via: 'npm-root-g-closure' }
    }])
  }
  for (const [label, attempt] of attempts) {
    try {
      const hit = attempt()
      if (hit === null || hit.pkgDir === null) continue
      const pkg = readPkgJson(join(hit.pkgDir, 'package.json'))
      if (pkg !== null) return { channel: label === 'install-anchor' ? 'install-anchor' : plane.channel, pkgDir: hit.pkgDir, pkg, via: hit.via }
    } catch { /* 该通道不可达 → 下一通道 */ }
  }
  return null
}

function findPkgDirOf(dir, pkgName) {
  let cur = dir
  for (let i = 0; i < 8; i += 1) {
    const pkg = readPkgJson(join(cur, 'package.json'))
    if (pkg !== null && pkg.name === pkgName) return cur
    const parent = dirname(cur)
    if (parent === cur) return null
    cur = parent
  }
  return null
}

// ── !!js 求值（仓库自控文件；与宿主 loader 同信任域——loader 自身就求值这些表达式）──
function evaluateJsExpr(expr, baseUrl) {
  const fn = new Function('process', 'console', 'baseUrl', `"use strict"; return (${expr})`)
  return fn(process, console, baseUrl)
}
function interpolateConfig(value, baseUrl) {
  if (value !== null && typeof value === 'object') {
    if (!Array.isArray(value) && typeof value.__jsExpr === 'string') return evaluateJsExpr(value.__jsExpr, baseUrl)
    if (Array.isArray(value)) return value.map((v) => interpolateConfig(v, baseUrl))
    const out = {}
    for (const key of Object.keys(value)) out[key] = interpolateConfig(value[key], baseUrl)
    return out
  }
  return value
}

// ── schema 检查（真平面：import 入口模块取 Config + 平面 cordis resolveConfig；fixture → NOT_RUN）──
const moduleCache = new Map()
async function importModuleOnce(fileUrl) {
  if (!moduleCache.has(fileUrl)) {
    moduleCache.set(fileUrl, await import(fileUrl).then((m) => m, (error) => ({ __error: error })))
  }
  return moduleCache.get(fileUrl)
}
let resolveConfigFn
async function loadResolveConfig(ctx) {
  if (ctx.fixture !== null) return null
  if (resolveConfigFn !== undefined) return resolveConfigFn
  try {
    const req = createRequire(join(ctx.plane.dshDir, 'node_modules', '__nv_preflight_cordis_anchor__.js'))
    const mod = await import(pathToFileURL(req.resolve('@deepseek-ai/cordis')).href)
    resolveConfigFn = typeof mod.resolveConfig === 'function' ? mod.resolveConfig : null
  } catch { resolveConfigFn = null }
  return resolveConfigFn
}
const unwrapExports = (exports) => {
  if (exports === null || exports === undefined) return exports
  let value = exports.default !== undefined && exports.default !== null ? exports.default : exports
  if (value && value.__esModule) value = value.default !== undefined && value.default !== null ? value.default : value
  return value
}

// ── 主流程 ───────────────────────────────────────────────────────────────────
const colorOf = (status, use) => {
  if (!use) return (s) => s
  const map = { PASS: '\x1b[32m', FAIL: '\x1b[31m', WARN: '\x1b[33m', KNOWN_DROP: '\x1b[36m', KNOWN_VARIANT: '\x1b[36m', NOT_RUN: '\x1b[90m', SKIP: '\x1b[90m' }
  return (s) => (map[status] ?? '') + s + '\x1b[0m'
}

/**
 * --surfaces 模式（COMPAT-023）：「宿主代际 × 依赖面」消费方存在性对账。
 *
 * 数据与判定分层（职责三分，与行级预检同式）：
 *   · 声明 = lib/host-compat/generation-manifest.mjs SURFACE_EVIDENCE（纯数据：哪代哪面有什么证据）；
 *   · 证据 = 证据缓存 JSON（scripts/collect-host-surface-evidence.mjs 只读再生，npm tarball 扫描摘要）
 *     + 仓库文件（fixture-record 面：安装锚点/预设机制/版本判据）；
 *   · 本模式 = 对账编排 + 输出（不产生新事实）。
 *
 * 行状态：PASS / WARN（unknown 面——fail-closed，非绿）/ SKIP（verified 面的缓存证据缺失——显式
 * 披露 ≠ PASS）/ FAIL（声明与证据不符 / 覆盖缺格 / 锚点或版本判据失真）。
 * 关键面升级（BUG-012 教训）：面 2/3（客户端槽位/DOM）对**已知代际**的覆盖缺口 = FAIL（看护优先级
 * 等同预设面——docs/COMPATIBILITY.md §3 分级修正），由契约 cross-check 行承担。
 * 退出码：0 = 无 FAIL（WARN/SKIP 如实披露）；1 = 有 FAIL（或 --strict 下 WARN/SKIP 升红）；
 *         2 = 用法错误（parseArgs）。surfaces 模式**不用** exit 3（零宿主平面依赖 = 无环境不可判定面；
 *         证据缓存缺失按 SKIP 披露而非环境错误——离线 CI 语义见 §8.2）。
 */
async function surfacesMode(opts, { compatRunId, useColor }) {
  const { hostContract } = await import('../lib/host-contract.mjs')
  const evidenceRoot = opts.surfacesEvidenceRoot ?? join(REPO_ROOT, 'test', 'fixtures', 'host-generations')
  const generations = opts.generation !== null ? [opts.generation] : GENERATION_IDS
  const contractSlots = hostContract.regionLiterals.slotNames
  const requiredExports = hostContract.hostSurface.requiredExports
  const contractCurrent = hostContract.hostSurface.current

  const evidenceCache = new Map()
  /** gen → 证据对象 | null（缓存缺失）| { unreadable }（坏 JSON）。声明 evidenceFile=null 的代际恒 null。 */
  const loadEvidence = (gen) => {
    if (evidenceCache.has(gen)) return evidenceCache.get(gen)
    const claim = SURFACE_EVIDENCE[gen]
    let value = null
    const path = claim?.evidenceFile ? join(evidenceRoot, gen, 'surfaces', 'surfaces.json') : null
    if (path !== null && existsSync(path)) {
      try { value = JSON.parse(readFileSync(path, 'utf8')) } catch { value = { unreadable: true, path } }
    }
    evidenceCache.set(gen, value)
    return value
  }

  const rows = []
  const errors = []
  const pushRow = (row) => { rows.push(row); if (row.status === 'FAIL') errors.push(...row.errors) }
  const mkErr = (code, generation, face, message, fix) => ({ code, generation, face, rowId: null, package: null, check: `surface-face${face}`, message, fix })
  const FIX_EVIDENCE = '重新采集：node scripts/collect-host-surface-evidence.mjs --gens <gen>（只读 npm view/pack），再按产物核对/更新 manifest SURFACE_EVIDENCE'
  const FIX_MANIFEST = '按证据产物修正 lib/host-compat/generation-manifest.mjs SURFACE_EVIDENCE（无证据面标 unknown——不得默认绿）'

  for (const gen of generations) {
    const claim = SURFACE_EVIDENCE[gen]
    for (const face of [1, 2, 3, 4, 5, 6]) {
      const base = { generation: gen, face, item: `surfaces.${gen}.face${face}` }
      const cell = claim?.faces?.[face]
      if (cell === undefined) {
        pushRow({ ...base, status: 'FAIL', code: 'SURFACE_COVERAGE_GAP', message: 'manifest SURFACE_EVIDENCE 缺格：六面 × 逐代际必须每格有 status 或显式 unknown', evidence: null, errors: [mkErr('SURFACE_COVERAGE_GAP', gen, face, 'manifest SURFACE_EVIDENCE 缺格', '补格：有证据填 verified/fixture-record，无证据显式 unknown（fail-closed）')] })
        continue
      }
      if (!SURFACE_EVIDENCE_STATUSES.includes(cell.status)) {
        pushRow({ ...base, status: 'FAIL', code: 'SURFACE_BAD_STATUS', message: `status '${cell.status}' ∉ ${SURFACE_EVIDENCE_STATUSES.join('/')}`, evidence: null, errors: [mkErr('SURFACE_BAD_STATUS', gen, face, `非法 status '${cell.status}'`, FIX_MANIFEST)] })
        continue
      }
      if (cell.status === 'unknown') {
        pushRow({ ...base, status: 'WARN', code: 'SURFACE_UNKNOWN', message: `unknown 面（fail-closed，非绿）：${cell.reason ?? '无消费方证据'}`, evidence: null, errors: [] })
        continue
      }

      if (face === 1) {
        const ev = loadEvidence(gen)
        if (ev === null) {
          pushRow({ ...base, status: 'SKIP', code: 'SURFACE_EVIDENCE_CACHE_MISSING', message: `verified 面但缓存证据缺失（${join(evidenceRoot, gen, 'surfaces', 'surfaces.json')}）——SKIP ≠ PASS`, evidence: null, errors: [] })
          continue
        }
        if (ev.unreadable === true) {
          pushRow({ ...base, status: 'FAIL', code: 'SURFACE_EVIDENCE_UNREADABLE', message: '缓存证据不是合法 JSON', evidence: ev.path, errors: [mkErr('SURFACE_EVIDENCE_UNREADABLE', gen, face, '缓存证据 JSON 解析失败', FIX_EVIDENCE)] })
          continue
        }
        const problems = []
        for (const [pkg, claimPkg] of Object.entries(cell.packages ?? {})) {
          const actual = ev.server?.[pkg]
          if (actual === undefined) { problems.push(`看护包 ${pkg} 无导出面记录`); continue }
          if (typeof claimPkg.version === 'string' && actual.version !== claimPkg.version) problems.push(`${pkg}@${actual.version} ≠ 声明 ${claimPkg.version}`)
          for (const name of claimPkg.keyExports) if (!(actual.exports ?? []).includes(name)) problems.push(`${pkg} 导出面缺 ${name}`)
        }
        for (const [section, assertion] of Object.entries(cell.crossSections ?? {})) {
          const hitsOf = (key) => ev.client?.crossSection?.[key]
          for (const key of assertion.present ?? []) {
            const hits = hitsOf(key)
            if (!Array.isArray(hits) || hits.length === 0) problems.push(`断面 ${section} 应在场键 ${key} 证据 0 命中`)
          }
          for (const key of assertion.absent ?? []) {
            const hits = hitsOf(key)
            if (Array.isArray(hits) && hits.length > 0) problems.push(`断面 ${section} 应缺席键 ${key} 却 ${hits.length} 命中（首处 ${hits[0].package} ${hits[0].file ?? ''}）`)
          }
        }
        pushRow(problems.length === 0
          ? { ...base, status: 'PASS', code: null, message: `8 看护包 keyExports + settings/sessions 断面全部对上（${Object.keys(cell.packages ?? {}).length} 包）`, evidence: claim.evidenceFile, errors: [] }
          : { ...base, status: 'FAIL', code: 'SURFACE_EVIDENCE_MISMATCH', message: `${problems.length} 项声明-证据不符：${problems.join('；')}`, evidence: claim.evidenceFile, errors: [mkErr('SURFACE_EVIDENCE_MISMATCH', gen, face, problems.join('；'), FIX_EVIDENCE)] })
        continue
      }

      if (face === 2) {
        const ev = loadEvidence(gen)
        if (ev === null) {
          pushRow({ ...base, status: 'SKIP', code: 'SURFACE_EVIDENCE_CACHE_MISSING', message: `verified 面但缓存证据缺失（${join(evidenceRoot, gen, 'surfaces', 'surfaces.json')}）——SKIP ≠ PASS`, evidence: null, errors: [] })
          continue
        }
        if (ev.unreadable === true) {
          pushRow({ ...base, status: 'FAIL', code: 'SURFACE_EVIDENCE_UNREADABLE', message: '缓存证据不是合法 JSON', evidence: ev.path, errors: [mkErr('SURFACE_EVIDENCE_UNREADABLE', gen, face, '缓存证据 JSON 解析失败', FIX_EVIDENCE)] })
          continue
        }
        const problems = []
        for (const [slot, claimSlot] of Object.entries(cell.slots ?? {})) {
          const actual = ev.client?.slots?.[slot]
          if (actual === undefined) { problems.push(`槽 ${slot} 无证据条目`); continue }
          for (const form of claimSlot.registrationForms ?? []) {
            if (!(actual.registration ?? []).some((h) => h.form === form)) problems.push(`槽 ${slot} 注册声明形态 ${form} 0 命中`)
          }
          const consumptionKind = { renderSlot: 'renderSlot', 'slots.inject': 'injectDoc' }
          for (const form of claimSlot.consumptionForms ?? []) {
            const kind = consumptionKind[form]
            if (kind !== undefined && !((actual[kind] ?? []).length > 0)) problems.push(`槽 ${slot} 消费形态 ${form} 0 命中`)
          }
          const allHits = [...(actual.registration ?? []), ...(actual.renderSlot ?? []), ...(actual.injectDoc ?? []), ...(actual.entryName ?? [])]
          for (const pkg of claimSlot.consumers ?? []) {
            if (!allHits.some((h) => h.package === pkg)) problems.push(`槽 ${slot} 消费包 ${pkg} 0 命中（消费证据应在宿主 client 包栈——BUG-012 阶段 A 判定）`)
          }
        }
        pushRow(problems.length === 0
          ? { ...base, status: 'PASS', code: null, message: `${Object.keys(cell.slots ?? {}).length} 槽位注册+消费形态全部对上（消费包：宿主 client 包栈）`, evidence: claim.evidenceFile, errors: [] }
          : { ...base, status: 'FAIL', code: 'SURFACE_EVIDENCE_MISMATCH', message: `${problems.length} 项声明-证据不符：${problems.join('；')}`, evidence: claim.evidenceFile, errors: [mkErr('SURFACE_EVIDENCE_MISMATCH', gen, face, problems.join('；'), FIX_EVIDENCE)] })
        continue
      }

      if (face === 3) {
        const ev = loadEvidence(gen)
        if (ev === null) {
          pushRow({ ...base, status: 'SKIP', code: 'SURFACE_EVIDENCE_CACHE_MISSING', message: `verified 面但缓存证据缺失（${join(evidenceRoot, gen, 'surfaces', 'surfaces.json')}）——SKIP ≠ PASS`, evidence: null, errors: [] })
          continue
        }
        if (ev.unreadable === true) {
          pushRow({ ...base, status: 'FAIL', code: 'SURFACE_EVIDENCE_UNREADABLE', message: '缓存证据不是合法 JSON', evidence: ev.path, errors: [mkErr('SURFACE_EVIDENCE_UNREADABLE', gen, face, '缓存证据 JSON 解析失败', FIX_EVIDENCE)] })
          continue
        }
        const problems = []
        for (const [key, claimAnchor] of Object.entries(cell.domAnchors ?? {})) {
          const hits = ev.client?.domAnchors?.[key]
          if (!Array.isArray(hits) || hits.length === 0) { problems.push(`DOM 锚点 ${key}（${claimAnchor.literal}）0 命中`); continue }
          for (const pkg of claimAnchor.consumers ?? []) {
            if (!hits.some((h) => h.package === pkg)) problems.push(`DOM 锚点 ${key} 消费包 ${pkg} 0 命中`)
          }
        }
        pushRow(problems.length === 0
          ? { ...base, status: 'PASS', code: null, message: `${Object.keys(cell.domAnchors ?? {}).length} 个 DOM 物化锚点全部对上`, evidence: claim.evidenceFile, errors: [] }
          : { ...base, status: 'FAIL', code: 'SURFACE_EVIDENCE_MISMATCH', message: `${problems.length} 项声明-证据不符：${problems.join('；')}`, evidence: claim.evidenceFile, errors: [mkErr('SURFACE_EVIDENCE_MISMATCH', gen, face, problems.join('；'), FIX_EVIDENCE)] })
        continue
      }

      if (face === 4 || face === 5) {
        const checks = face === 4 ? (cell.anchors ?? []).flatMap((anchor) => anchor.checks.map((c) => ({ ...c, mechanism: anchor.mechanism }))) : (cell.checks ?? [])
        const problems = []
        for (const check of checks) {
          const abs = join(REPO_ROOT, check.file)
          if (!existsSync(abs)) { problems.push(`${check.mechanism ?? '机制'}：文件不存在 ${check.file}`); continue }
          if (!readFileSync(abs, 'utf8').includes(check.literal)) problems.push(`${check.mechanism ?? '机制'}：${check.file} 缺字面量 ${check.literal}`)
        }
        const code = face === 4 ? 'SURFACE_ANCHOR_MISSING' : 'SURFACE_MECHANISM_MISSING'
        pushRow(problems.length === 0
          ? { ...base, status: 'PASS', code: null, message: `${checks.length} 项仓库锚点/机制字面量全部命中（fixture-record：源 = 仓库自身事实）`, evidence: 'repo', errors: [] }
          : { ...base, status: 'FAIL', code, message: `${problems.length} 项锚点/机制失真：${problems.join('；')}`, evidence: 'repo', errors: [mkErr(code, gen, face, problems.join('；'), '锚点字面量随仓库演进失真——按当前 install 脚本/预设源更新 manifest SURFACE_EVIDENCE（COMPAT-023）')] })
        continue
      }

      if (face === 6) {
        const assertion = cell.detectRoundTrip
        const problems = []
        if (assertion === undefined) {
          problems.push('缺 detectRoundTrip 断言')
        } else {
          const verdict = detectGeneration({ hostVersion: assertion.hostVersion, hasAgentPreset: assertion.hasAgentPreset })
          if (verdict !== assertion.expect) problems.push(`detectGeneration(${assertion.hostVersion}, ${assertion.hasAgentPreset}) = ${verdict} ≠ ${assertion.expect}`)
          if (GENERATIONS[gen]?.hostCriteria !== undefined && assertion.hostVersion !== claim.representativeVersion) problems.push('detectRoundTrip.hostVersion ≠ representativeVersion（口径漂移）')
        }
        pushRow(problems.length === 0
          ? { ...base, status: 'PASS', code: null, message: '版本探测断言成立（代表版本 × 声明代在场 ⇒ 判回本代际）', evidence: 'manifest-invariant', errors: [] }
          : { ...base, status: 'FAIL', code: 'SURFACE_VERSION_PROBE_MISMATCH', message: problems.join('；'), evidence: 'manifest-invariant', errors: [mkErr('SURFACE_VERSION_PROBE_MISMATCH', gen, face, problems.join('；'), '版本判据与代表版本失真——按 GENERATIONS hostCriteria 核对 SURFACE_EVIDENCE faces[6]')] })
        continue
      }
    }
  }

  // ── 契约 cross-check（BUG-012 教训的落地断言；恒跑全代际——--generation 收窄不豁免覆盖缺口）──
  const crossCheck = { contractSlots, requiredExportPackages: Object.keys(requiredExports), slotCoverage: {}, requiredExportCoverage: {} }
  for (const gen of GENERATION_IDS.filter((g) => g !== 'unknown')) {
    const face2 = SURFACE_EVIDENCE[gen].faces[2]
    const missingSlots = face2.status === 'unknown' ? [...contractSlots] : contractSlots.filter((slot) => face2.slots?.[slot] === undefined)
    if (missingSlots.length > 0) {
      pushRow({ generation: gen, face: 2, item: `surfaces.contract-slots.${gen}`, status: 'FAIL', code: 'SURFACE_COVERAGE_GAP', message: `契约登记槽位无本代际证据（关键面——BUG-012 教训：客户端面看护优先级等同预设面）：${missingSlots.join(', ')}`, evidence: null, errors: [mkErr('SURFACE_COVERAGE_GAP', gen, 2, `契约槽位 ${missingSlots.join(', ')} 在 ${gen} 无 surfaceEvidence`, '补采证据（collect-host-surface-evidence）或显式登记差异——已知代际的关键面不得无据')] })
    }
    crossCheck.slotCoverage[gen] = missingSlots.length === 0 ? 'covered' : `${missingSlots.length} missing`

    const face1 = SURFACE_EVIDENCE[gen].faces[1]
    const missingPkgs = face1.status === 'unknown' ? Object.keys(requiredExports).map((p) => p.replace('@deepseek-ai/', '')) : Object.keys(requiredExports).map((p) => p.replace('@deepseek-ai/', '')).filter((p) => face1.packages?.[p] === undefined)
    if (missingPkgs.length > 0) {
      pushRow({ generation: gen, face: 1, item: `surfaces.contract-required-exports.${gen}`, status: 'FAIL', code: 'SURFACE_COVERAGE_GAP', message: `契约 requiredExports 包无本代际证据：${missingPkgs.join(', ')}`, evidence: null, errors: [mkErr('SURFACE_COVERAGE_GAP', gen, 1, `requiredExports 包 ${missingPkgs.join(', ')} 在 ${gen} 无 surfaceEvidence`, '补采证据或显式登记差异（面 1 看护清单 = 契约 hostSurface.packages 口径）')] })
    }
    crossCheck.requiredExportCoverage[gen] = missingPkgs.length === 0 ? 'covered' : `${missingPkgs.length} missing`
  }
  // requiredExports 名单的**导出名级**对账：契约现行闭包（hostSurface.current = 0.1.5-rc.2）的每个
  // 必需导出名 MUST ⊆ legacy-0.1 代际的 keyExports（契约 provenance；其他代际走 crossSections 断面）。
  {
    const gen = 'legacy-0.1'
    const face1 = SURFACE_EVIDENCE[gen].faces[1]
    if (face1.status !== 'unknown') {
      const problems = []
      for (const [fullPkg, names] of Object.entries(requiredExports)) {
        const short = fullPkg.replace('@deepseek-ai/', '')
        const claimPkg = face1.packages?.[short]
        if (claimPkg === undefined) continue // 缺包已由上一行 FAIL 覆盖
        for (const name of names) if (!claimPkg.keyExports.includes(name)) problems.push(`${short} 缺 ${name}`)
      }
      if (problems.length > 0) {
        pushRow({ generation: gen, face: 1, item: `surfaces.contract-required-export-names.${gen}`, status: 'FAIL', code: 'SURFACE_COVERAGE_GAP', message: `契约 requiredExports 导出名 ∉ ${contractCurrent} 代际 keyExports：${problems.join('；')}`, evidence: null, errors: [mkErr('SURFACE_COVERAGE_GAP', gen, 1, problems.join('；'), `契约 requiredExports 的 provenance = hostSurface.current（${contractCurrent}）；keyExports 必须覆盖`)] })
      }
    }
  }

  // 汇总与判定
  const summary = { total: rows.length, pass: 0, warn: 0, skip: 0, fail: 0 }
  for (const row of rows) {
    if (row.status === 'PASS') summary.pass += 1
    else if (row.status === 'WARN') summary.warn += 1
    else if (row.status === 'SKIP') summary.skip += 1
    else summary.fail += 1
  }
  let hardFail = summary.fail > 0
  if (opts.strict === true && summary.warn > 0) {
    hardFail = true
    errors.push({ code: 'STRICT_SURFACE_UNKNOWN', generation: null, face: null, rowId: null, package: null, check: 'surfaces-strict', message: `--strict：${summary.warn} 个 unknown 面（fail-closed 升红）`, fix: '补采证据（collect-host-surface-evidence）或在 manifest 显式登记差异' })
  }
  if (opts.strict === true && summary.skip > 0) {
    hardFail = true
    errors.push({ code: 'STRICT_SURFACE_SKIP', generation: null, face: null, rowId: null, package: null, check: 'surfaces-strict', message: `--strict：${summary.skip} 个 verified 面缓存证据缺失（SKIP ≠ PASS，严格口径升红）`, fix: '重新采集：node scripts/collect-host-surface-evidence.mjs（只读 npm view/pack）' })
  }
  const ok = !hardFail
  const report = {
    schemaVersion: SCHEMA_VERSION_AUX,
    compatRunId,
    ok,
    mode: 'surfaces',
    generations,
    surfacesEvidenceRoot: evidenceRoot,
    ...(opts.surfacesEvidenceRoot !== null ? { surfacesEvidenceRootOverride: true } : {}),
    rows,
    summary,
    crossCheck,
    errors,
  }
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    console.log(note(`依赖面消费证据对账（manifest SURFACE_EVIDENCE × 缓存证据 × 仓库文件；代际 = ${generations.join(', ')}）`))
    console.log(note(`  证据根 = ${evidenceRoot}${opts.surfacesEvidenceRoot !== null ? '（诊断注入覆盖）' : ''}；契约槽位对账面 = ${contractSlots.join(' / ')}`))
    for (const row of rows) {
      const c = colorOf(row.status, useColor)
      console.log(c(`  ${row.status.padEnd(5)} ${row.generation.padEnd(10)} 面${row.face}  ${row.message}`))
    }
    console.log(note(`  汇总：total ${summary.total} | pass ${summary.pass} | warn ${summary.warn}（unknown，非绿） | skip ${summary.skip}（缓存缺失 ≠ PASS） | fail ${summary.fail}`))
    for (const error of errors) console.error(colorOf('FAIL', useColor)(`  ERROR ${error.code} [${error.generation ?? '-'} 面${error.face ?? '-'}] ${error.message}`))
  }
  process.exit(ok ? EXIT.OK : EXIT.FAIL)
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const useColor = opts.color === true && opts.json !== true && process.stdout.isTTY === true
  const compatRunId = 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6)

  // ── --surfaces：依赖面消费证据对账（COMPAT-023；独立维度——零宿主平面依赖，先于源加载）──
  if (opts.surfaces === true) {
    return surfacesMode(opts, { compatRunId, useColor })
  }

  const patchSource = loadSource(opts.patch)
  const legacySource = loadSource(opts.legacy)

  // ── --explain：<rowId> 在各代际的处置（纯 manifest + 源在场性；无需平面）─────
  if (opts.explain !== null) {
    return explainMode(opts, { patchSource, legacySource, compatRunId, useColor })
  }

  const { primary, resolver, secondary, globalRoot, profileProbe, planes, verdict, probeLog, desktopRoot } = detectPlane(opts)
  const planeLedger = planes.map(summarizePlane)
  // NOT_RUN 报告的唯一构造点（两处 fail-closed 出口共用，避免 plane 块漂移）
  const notRun = (code, reason, fix) => {
    // COMPAT-024 R2 P3-1：NOT_RUN 也输出**统一顶层字段**（generation/hostVersion/confidence）——
    // 值从身份平面推导（无平面时为 null），消费者不必按 verdict 分支取字段。
    const identityGeneration = primary === null ? null : detectGeneration({ hostVersion: primary.hostVersion, hasAgentPreset: primary.hasAgentPreset })
    const identityConfidence = primary === null
      ? null
      : opts.fixture !== null
        ? 'fixture'
        : primary.channel === 'desktop-asar'
          ? 'desktop'
          : primary.channel === 'profile-resolve'
            ? 'profile'
            : 'install-anchor'
    const report = {
      schemaVersion: SCHEMA_VERSION, compatRunId, ok: false, verdict: 'NOT_RUN', reason,
      generation: identityGeneration,
      hostVersion: primary?.hostVersion ?? null,
      confidence: identityConfidence,
      rows: [], summary: { total: 0, pass: 0, knownDrop: 0, knownVariant: 0, warn: 0, fail: 0, notRun: 0 },
      dual: { status: 'NOT_RUN', problems: 0 },
      plane: {
        channel: primary?.channel ?? null,
        hostVersion: primary?.hostVersion ?? null,
        generation: identityGeneration,
        hostProtocolVersion: primary?.hostProtocolVersion ?? null,
        asarPath: primary?.asarPath ?? null,
        profile: resolver?.profile ?? profileProbe,
        dshPackage: primary === null ? null : identityPackageOf(primary),
        globalRoot,
        ...(opts.globalRoot !== null ? { globalRootOverride: true } : {}),
        ...(desktopRoot !== null ? { desktopRootOverride: true } : {}),
        ...(resolver === null ? {} : { resolver: { channel: resolver.channel, via: resolver.via, profile: resolver.profile, dshPackage: resolver.dshPackage, hostVersion: resolver.hostVersion } }),
        planes: planeLedger, verdict: verdict.verdict, reason: verdict.reason,
        ...(probeLog.length === 0 ? {} : { sourceStatus: probeLog }),
      },
      errors: [{ code, message: reason, fix }],
    }
    if (opts.json) console.log(JSON.stringify(report, null, 2))
    else console.error(note(`NOT_RUN（exit ${EXIT.ENV}）：${reason}`))
    process.exit(EXIT.ENV)
  }
  if (primary === null) {
    // fail-closed：显式点不可用（PLANE_UNUSABLE）或一个平面都没识别到（NOT_RUN）——绝不默认 PASS
    const reason = opts.fixture !== null
      ? '环境不可判定（fixture 平面缺宿主包）'
      : verdict.verdict === PLANE_UNUSABLE
        ? `环境不可判定（${verdict.reason}）——平面不可用，就地停止（不落到后续源）`
        : `环境不可判定：未找到可用宿主平面（profile 探测=${profileProbe ?? '无'}；npm 全局闭包=${globalRoot ?? '无'}）。提供 --profile <dir> 或 --fixture <dir>，或设置 $DSH_HOME`
    notRun('ENV_UNDECIDABLE', reason, '用 --fixture <dir> 离线跑代际 fixture，或 --profile 指向含宿主闭包的 profile 目录')
  }
  // COMPAT-024 R1 P2-1：身份平面 = 桌面 asar，但没有**磁盘**闭包 ⇒ 行检查无法进行。
  // 桌面 asar 的包全在归档内（Node 不能 require，解包被明令禁止），若照常逐行解析，43 行会以
  // MODULE_NOT_FOUND 渲染成「包缺失」假 FAIL——那是把「闭包不可达」误报成「预设损坏」。
  // 故整体 NOT_RUN（exit 3）+ 专用码，如实说明能力边界；绝不默认 PASS、也不伪造 FAIL。
  if (resolver === null && primary.channel === 'desktop-asar') {
    notRun('PLANE_CLOSURE_UNRESOLVED',
      `身份平面 = 桌面 asar（${primary.hostVersion}），但磁盘上没有可用的宿主闭包：行级检查需要可 require 的 node_modules，`
        + '而桌面运行时的包位于归档内（只读识别、不解包）——本环境无法做行级校验（NOT_RUN ≠ PASS，也不是预设损坏）',
      '设置 $DSH_HOME 指向含宿主闭包的 profile，或用 --profile <dir> 指定磁盘闭包；纯桌面环境请以宿主实机加载结果为准')
  }

  const detected = detectGeneration({ hostVersion: primary.hostVersion, hasAgentPreset: primary.hasAgentPreset })
  const secondaryGeneration = secondary === null ? null : detectGeneration({ hostVersion: secondary.hostVersion, hasAgentPreset: secondary.hasAgentPreset })
  const mixedPlane = secondaryGeneration !== null && secondaryGeneration !== detected && detected !== 'unknown' && secondaryGeneration !== 'unknown'
  // mixedPlane 且两代对 legacy-only 行处置相反 ⇒ 该行 fail-closed（不许静默跳过——C3）
  const droppedDispositionConflicts = mixedPlane
    && (dispositionFor(detected, GENERATION_DROPPED.name).action !== dispositionFor(secondaryGeneration, GENERATION_DROPPED.name).action)

  let generation = detected
  let overridden = false
  let injected = false
  if (opts.generation !== null) { generation = opts.generation; overridden = true }
  else if (typeof process.env.NV_COMPAT_FAKE_GENERATION === 'string' && GENERATION_IDS.includes(process.env.NV_COMPAT_FAKE_GENERATION)) {
    generation = process.env.NV_COMPAT_FAKE_GENERATION
    overridden = true
    injected = true // 故障注入（§8.3）：输出必须标记，避免被当成真实证据；生产对未知值忽略
  }
  // confidence 口径（COMPAT-024 增 'desktop'）：身份平面来自桌面 asar ⇒ desktop；profile ⇒ profile；其余 ⇒ install-anchor
  const confidence = opts.fixture !== null
    ? 'fixture'
    : overridden
      ? 'override'
      : primary.channel === 'desktop-asar'
        ? 'desktop'
        : primary.channel === 'profile-resolve'
          ? 'profile'
          : 'install-anchor'
  const generationUnknown = generation === 'unknown' || GENERATIONS[generation] === undefined

  // ctx.plane = **解析平面**（行检查实际用的磁盘闭包；桌面 asar 闭包在归档内、Node 不能 require）
  const ctx = { opts, fixture: opts.fixture, plane: resolver ?? primary, globalRoot, generation, mixedPlane, droppedDispositionConflicts, secondaryGeneration }
  const rows = []
  const errors = []

  const pushRow = (row) => { rows.push(row); if (row.status === 'FAIL') errors.push(...row.errors) }

  const enumerate = async (list, source, at) => {
    for (const [index, row] of list.entries()) {
      const positional = at === '' ? `row ${index + 1}` : `${at} row ${index + 1}`
      await checkRow(row, source, positional, ctx, pushRow, { legacySource, patchSource })
    }
  }

  if (generationUnknown) {
    const reason = `代际不可判定（hostVersion=${primary.hostVersion} / hasAgentPreset=${primary.hasAgentPreset}${overridden ? ' / 已被覆盖为 unknown' : ''}）——fail-closed：不投影、不逐行检查（绝不默认成任意一代）`
    for (const source of [patchSource, legacySource]) {
      const flat = flatten(source.plugins)
      for (const row of flat) {
        pushRow({ id: typeof row.id === 'string' && row.id !== '' ? row.id : '(shape)', name: typeof row.name === 'string' ? row.name : '', source: source === patchSource ? 'patch' : 'legacy', status: 'NOT_RUN', checks: [], schemaStatus: 'NOT_RUN', message: '代际 unknown——本行未做任何检查（NOT_RUN ≠ PASS）', errors: [] })
      }
    }
    errors.push({ code: 'UNKNOWN_GENERATION', message: reason, rowId: null, package: HOST_PACKAGES.host, check: 'generation', fix: '按 docs/COMPATIBILITY.md §10.3 升级检查清单补 manifest/fixture；或用 --generation <id> 显式覆盖做诊断（输出会标 overridden:true）' })
  } else {
    // 0.2.x 源：bundle 形态时先检查结构行（插件 bundle 行等），再递归声明行 plugins
    await enumerate(patchSource.structuralRows, 'patch', '')
    await enumerate(patchSource.plugins, 'patch', '')
    // 0.1.x 源
    await enumerate(legacySource.plugins, 'legacy', '')
    // dual 对账（manifest 单源化；§7.2 第 7 步）
    const dual = reconcileDualSources(patchSource.plugins, legacySource.plugins)
    for (const problem of dual.problems) {
      errors.push({ code: problem.code, rowId: problem.rowId ?? null, package: problem.name ?? null, check: 'dual', message: problem.message, fix: '行差只允许 GENERATION_VARIANT（同行换包名）/ GENERATION_DROPPED（legacy-only 整行）——见 lib/host-compat/generation-manifest.mjs' })
    }
    rows.push({ id: 'dual', name: `${opts.patch} ↔ ${opts.legacy}`, source: 'dual', status: dual.ok ? 'PASS' : 'FAIL', checks: ['dual'], schemaStatus: 'NOT_RUN', message: dual.ok ? '双源行差与 manifest 一致（dropped/variant 成对，行序一致）' : `${dual.problems.length} 项 DUAL_SOURCE_DRIFT`, errors: [] })
    ctx.dualStatus = dual.ok ? 'PASS' : 'FAIL'
    ctx.dualProblems = dual.problems.length
  }

  // 汇总与判定
  const summary = { total: rows.length, pass: 0, knownDrop: 0, knownVariant: 0, warn: 0, fail: 0, notRun: 0 }
  for (const row of rows) {
    if (row.status === 'PASS') summary.pass += 1
    else if (row.status === 'KNOWN_DROP') summary.knownDrop += 1
    else if (row.status === 'KNOWN_VARIANT') summary.knownVariant += 1
    else if (row.status === 'WARN') summary.warn += 1
    else if (row.status === 'FAIL') summary.fail += 1
    else summary.notRun += 1
  }
  let hardFail = errors.length > 0 || generationUnknown

  /**
   * COMPAT-026 ①（VERSION_BEYOND_EVIDENCE）：**证据比宿主旧**必须可判。
   *
   * 盲区（本轮实证）：代际区间是 `[0.3.0, 0.4.0)`，一旦宿主升到 0.3.1 / 0.3.5，detectGeneration 仍
   * 判回 `decl-0.3.0`、六面证据仍「verified」、门禁仍全绿——但证据其实取自 0.3.0-rc.2，**新版本里
   * 的任何破坏都没有人采过样**。「区间内 ⇒ 全绿」把「同代际」误当成「同证据」，这是升级后最危险的
   * 假绿形态。故：宿主版本 > 该代证据代表版本 ⇒ 判 `VERSION_BEYOND_EVIDENCE`（非 strict 记 warn 字段，
   * strict 升红），提示「要么补采证据、要么显式确认无变化」。
   *
   * 只比核心版本（X.Y.Z）：预发布后缀（-rc.2 ≠ -rc.5）不参与比较——rc 之间 API 面通常只差修复，
   * 且发布流程里 rc 号会频繁抖动，若参与比较会把噪声当信号。
   */
  let evidenceStaleness = null
  if (!generationUnknown) {
    const hostCore = parseCoreVersion(primary.hostVersion)
    const evidenceCore = parseCoreVersion(SURFACE_EVIDENCE[generation]?.representativeVersion)
    if (hostCore !== null && evidenceCore !== null) {
      const newer = hostCore[0] !== evidenceCore[0] ? hostCore[0] > evidenceCore[0]
        : hostCore[1] !== evidenceCore[1] ? hostCore[1] > evidenceCore[1]
          : hostCore[2] > evidenceCore[2]
      if (newer) {
        evidenceStaleness = {
          code: 'VERSION_BEYOND_EVIDENCE',
          generation,
          hostVersion: primary.hostVersion,
          representativeVersion: SURFACE_EVIDENCE[generation].representativeVersion,
          message: `宿主 ${primary.hostVersion} 已超出 ${generation} 的证据代表版本 ${SURFACE_EVIDENCE[generation].representativeVersion}——六面证据是旧版本采的样，本版本的任何破坏都不会被本门禁发现`,
          fix: `补采证据：${SURFACE_EVIDENCE[generation].regenerate ?? 'node scripts/collect-host-surface-evidence.mjs'}（只读），或在 manifest 说明为何该版本无需重采`,
        }
        if (opts.strict === true) {
          hardFail = true
          errors.push({ code: 'STRICT_VERSION_BEYOND_EVIDENCE', rowId: null, package: null, check: 'evidence-staleness', message: `--strict：${evidenceStaleness.message}`, fix: evidenceStaleness.fix })
        }
      }
    }
  }

  // WARN 为保留枚举（R1 F4 口径）：mixedPlane 不落行级 WARN——非 strict 下经 mixedPlane/mixedPlaneDetail
  // 字段与人类可读头行披露；涉 legacy-only 行时已 fail-closed（该行 FAIL），--strict 再判 STRICT_MIXED_PLANE。
  if (opts.strict === true && mixedPlane === true) {
    hardFail = true
    errors.push({ code: 'STRICT_MIXED_PLANE', message: `--strict：混合平面（身份平面=${detected} / 对照平面=${secondaryGeneration}）`, rowId: null, package: null, check: 'plane', fix: '先对齐两平面（升级 profile 或全局 dsh），或用 --fixture/--generation 显式圈定诊断面' })
  }
  // COMPAT-024：多平面代际不同（PLANE_MISMATCH）在非 strict 下如实披露（plane.verdict + 人类可读头行），
  // strict 下升红——「不得静默取第一个」的可执行形态。
  if (opts.strict === true && verdict.verdict === PLANE_MISMATCH) {
    hardFail = true
    errors.push({ code: 'STRICT_PLANE_MISMATCH', message: `--strict：${verdict.reason}`, rowId: null, package: null, check: 'plane', fix: '对齐同机多代际安装（升级/卸载其一），或用 --profile/--desktop-root/--fixture 显式圈定诊断面' })
  }
  const ok = !hardFail
  const report = {
    schemaVersion: SCHEMA_VERSION,
    compatRunId,
    ok,
    generation,
    detectedGeneration: detected,
    confidence,
    hostVersion: primary.hostVersion,
    hasAgentPreset: primary.hasAgentPreset,
    overridden,
    ...((evidenceStaleness !== null) ? { evidenceStaleness } : {}),
    ...((injected || opts.injected === true) ? { injected: true } : {}),
    ...(opts.channelConstraint !== null && opts.channelConstraint !== undefined ? { channelConstraint: opts.channelConstraint } : {}),
    plane: {
      // ── 身份平面（COMPAT-024：谁在跑）──
      channel: primary.channel,
      profile: resolver?.profile ?? primary.profile,
      via: primary.via,
      hostVersion: primary.hostVersion,
      generation: detected,
      ...(primary.hostProtocolVersion === null || primary.hostProtocolVersion === undefined ? {} : { hostProtocolVersion: primary.hostProtocolVersion }),
      ...(primary.asarPath === null || primary.asarPath === undefined ? {} : { asarPath: primary.asarPath }),
      dshPackage: identityPackageOf(primary),
      globalRoot,
      ...(opts.globalRoot !== null ? { globalRootOverride: true } : {}), // R2 N1：注入可审计——仅注入时出现，无注入不得有此标记
      ...(desktopRoot !== null ? { desktopRootOverride: true } : {}), // COMPAT-024：--desktop-root 注入同样必须可审计
      ...(secondary !== null ? { secondary: { channel: secondary.channel, via: secondary.via, hostVersion: secondary.hostVersion, generation: secondaryGeneration } } : {}),
      // ── 解析平面（行检查实际用的磁盘闭包；桌面 asar 闭包在归档内 ⇒ 与身份平面可能不同代）──
      ...(resolver === null ? {} : { resolver: { channel: resolver.channel, via: resolver.via, profile: resolver.profile, dshPackage: join(resolver.dshDir, 'package.json'), hostVersion: resolver.hostVersion } }),
      // ── 平面台账 + 判定（PLANE_MISMATCH 必须显式报告，不得静默取首项）──
      planes: planeLedger,
      verdict: verdict.verdict,
      reason: verdict.reason,
      ...(probeLog.length === 0 ? {} : { sourceStatus: probeLog }),
    },
    mixedPlane,
    ...(mixedPlane ? { mixedPlaneDetail: { primaryGeneration: detected, secondaryGeneration, droppedDispositionConflicts: droppedDispositionConflicts } } : {}),
    sources: {
      patch: { path: opts.patch, shape: patchSource.shape, rows: patchSource.plugins.length },
      legacy: { path: opts.legacy, shape: legacySource.shape, rows: legacySource.plugins.length },
    },
    rows: rows.map(({ errors: _rowErrors, ...rest }) => rest),
    summary,
    dual: { status: generationUnknown ? 'NOT_RUN' : (ctx.dualStatus ?? 'PASS'), problems: generationUnknown ? 0 : (ctx.dualProblems ?? 0) },
    errors,
  }

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    const c = (status) => colorOf(status, useColor)
    console.log(note(`preflight-preset-rows compatRunId=${compatRunId} schema=v${SCHEMA_VERSION}`))
    console.log(note(`patch=${opts.patch}（${patchSource.shape}，声明 plugins ${patchSource.plugins.length} 行）legacy=${opts.legacy}（${legacySource.shape}，${legacySource.plugins.length} 行）`))
    console.log(note(`plane: channel=${primary.channel}（${primary.via}）profile=${primary.profile ?? '-'} dsh=${primary.hostVersion} agentPreset=${primary.hasAgentPreset}`
      + (primary.hostProtocolVersion === null || primary.hostProtocolVersion === undefined ? '' : ` hostProtocolVersion=${primary.hostProtocolVersion}`)
      + (primary.asarPath === null || primary.asarPath === undefined ? '' : ` asar=${primary.asarPath}`)
      + (secondary !== null ? ` | 对照平面: ${secondary.channel} dsh=${secondary.hostVersion} → ${secondaryGeneration}` : '')
      + (opts.globalRoot !== null ? ` | globalRootOverride=true（--global-root 注入，非自然根——不得当成真实证据）` : '')
      + (desktopRoot !== null ? ` | desktopRootOverride=true（--desktop-root 注入：${desktopRoot}）` : '')))
    console.log(note(`planes: ${planeLedger.length} 个（${planeLedger.map((plane) => `${plane.channel}@${plane.hostVersion ?? '?'}→${plane.generation}`).join(' / ')}）verdict=${verdict.verdict}`
      + (resolver === null ? ' | 解析平面=无（行检查无磁盘闭包）' : ` | 解析平面=${resolver.channel}@${resolver.hostVersion ?? '?'}（${resolver.dshPackage}）`)
      + (verdict.verdict === PLANE_MISMATCH ? ` —— ${verdict.reason}` : '')))
    console.log(note(`generation=${generation} confidence=${confidence} mixedPlane=${mixedPlane} overridden=${overridden}${injected ? ' injected=true' : ''}（代际清单 lib/host-compat/generation-manifest.mjs）`))
    if (generationUnknown) console.error(note(`UNKNOWN_GENERATION：${errors.find((e) => e.code === 'UNKNOWN_GENERATION')?.message ?? ''}`))
    if (evidenceStaleness !== null) {
      console.error(note(`VERSION_BEYOND_EVIDENCE：${evidenceStaleness.message}`))
      console.error(note(`  fix: ${evidenceStaleness.fix}`))
    }
    console.log('  ── 行状态（source / status / id / name / 版本 / 报文）──')
    const mark = { PASS: '✓', FAIL: '✗', WARN: '!', KNOWN_DROP: '·', KNOWN_VARIANT: '·', NOT_RUN: '○' }
    for (const row of rows) {
      console.log('  ' + c(row.status)(mark[row.status] ?? '?') + ` ${row.status.padEnd(13)} ${String(row.source).padEnd(6)} ${String(row.id).padEnd(26)} ${String(row.name).padEnd(52)} ${row.version ?? '-'} ${row.message}`)
    }
    console.log(`  dual 对账：${report.dual.status}${report.dual.status === 'PASS' ? '' : '（' + report.dual.problems + ' 项 DUAL_SOURCE_DRIFT）'}`)
    console.log(`  汇总：total ${summary.total} | pass ${summary.pass} | knownDrop ${summary.knownDrop} | knownVariant ${summary.knownVariant} | warn ${summary.warn} | fail ${summary.fail} | notRun ${summary.notRun}（NOT_RUN ≠ PASS）`)
    for (const error of errors) {
      console.error(c('FAIL')(note(`FAIL [${error.code}]${error.rowId !== null && error.rowId !== undefined ? ' 行 ' + error.rowId : ''}${error.package ? '（' + error.package + '）' : ''} @${error.check ?? '?'}：${error.message}`)))
      if (error.fix !== undefined) console.error(note(`  修复建议：${error.fix}`))
    }
    console.log(note(ok ? `判定：OK（exit 0）` : `判定：FAIL（exit 1，${errors.length} 项硬错误）`))
  }
  process.exit(ok ? EXIT.OK : EXIT.FAIL)
}

function flatten(rows, out = []) {
  for (const row of rows ?? []) {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) continue
    out.push(row)
    if (row.group === true && Array.isArray(row.config)) flatten(row.config, out)
  }
  return out
}

/** 单行检查（§7.2 顺序：形状 → 代际处置 → 包存在性 → exports → config schema）。 */
async function checkRow(row, source, positional, ctx, pushRow, sources) {
  const record = (overrides) => pushRow({
    id: null, name: '', source, status: 'PASS', checks: [], schemaStatus: 'NOT_RUN', message: '', version: null, channel: null, evidence: '', errors: [], ...overrides,
  })
  const isPatchSource = source === 'patch'
  const baseUrl = pathToFileURL(isPatchSource ? sources.patchSource.path : sources.legacySource.path).href

  // 1. 形状
  if (row === null || typeof row !== 'object' || Array.isArray(row)) {
    return record({ id: positional, status: 'FAIL', checks: ['shape'], message: '不是插件行（需要 name 字符串）', errors: [{ code: 'ROW_SHAPE', rowId: positional, check: 'shape', message: `${positional} 不是插件行（需要 name 字符串）`, fix: '行必须是带 name 的映射；group 行 name=cordis:group 且 config=子行列表' }] })
  }
  const id = typeof row.id === 'string' && row.id !== '' ? row.id : null
  const name = typeof row.name === 'string' ? row.name : ''
  const isGroup = Boolean(row.group)
  if (!isGroup && name === '') {
    return record({ id: id ?? positional, status: 'FAIL', checks: ['shape'], message: '不是插件行（name 非空必填）', errors: [{ code: 'ROW_SHAPE', rowId: id ?? positional, check: 'shape', message: `${positional} 缺 name（id/name 非空是形状硬要求）`, fix: '补齐行 name（包名或 cordis:group）' }] })
  }
  if (id === null && !isGroup) {
    return record({ id: positional, status: 'FAIL', checks: ['shape'], message: '缺 id（id/name 非空是形状硬要求）', errors: [{ code: 'ROW_SHAPE', rowId: positional, check: 'shape', message: `${positional} 缺 id`, fix: '补齐行 id（行身份键，双源对账按 id:name 比较）' }] })
  }
  if (isGroup) {
    const groupErrors = []
    if (row.name !== GROUP_NAME) groupErrors.push({ code: 'GROUP_NAME_UNRESOLVED', rowId: id, check: 'shape', message: `group 名必须是 "${GROUP_NAME}"（加载器内建）；实际 ${JSON.stringify(row.name)}`, fix: `group 行 name 固定为 ${GROUP_NAME}` })
    if (!Array.isArray(row.config)) groupErrors.push({ code: 'ROW_SHAPE', rowId: id, check: 'shape', message: `group ${id} 必须携带插件行列表（config 数组）`, fix: 'config: [ …子行 ]' })
    if (groupErrors.length > 0) return record({ id, name, status: 'FAIL', checks: ['shape'], message: groupErrors[0].message, errors: groupErrors })
    let groupDisabled
    try { groupDisabled = row.disabled !== undefined && row.disabled !== null ? Boolean(interpolateConfig(row.disabled, baseUrl)) : false } catch (error) {
      return record({ id, name, status: 'FAIL', checks: ['shape'], message: `group disabled !!js 表达式抛错：${String(error.message).split('\n')[0]}`, errors: [{ code: 'DISABLED_EXPR_ERROR', rowId: id, check: 'shape', message: String(error.message).split('\n')[0], fix: 'disabled 表达式必须可求值（加载器在挂载期同样会抛）' }] })
    }
    record({ id, name, status: 'PASS', checks: ['shape'], message: groupDisabled ? 'group disabled——子行继承跳过（逐行披露为 NOT_RUN）' : `group 内建——枚举 ${row.config.length} 个子行` })
    for (const [child, childRow] of row.config.entries()) {
      if (groupDisabled) {
        const childId = childRow && typeof childRow.id === 'string' && childRow.id !== '' ? childRow.id : `${id} row ${child + 1}`
        record({ id: childId, name: childRow && typeof childRow.name === 'string' ? childRow.name : '', status: 'NOT_RUN', checks: ['shape'], message: `未启动——继承祖先 group "${id}" 的 disabled（本行未做模块/exports/schema 检查）` })
      } else {
        await checkRow(childRow, source, `${id} row ${child + 1}`, ctx, pushRow, sources)
      }
    }
    return undefined
  }
  if (Array.isArray(row.config)) {
    return record({ id, name, status: 'FAIL', checks: ['shape'], message: 'config 是列表但不是 group 行（加载器会把该列表当作本行 config）', errors: [{ code: 'ROW_SHAPE', rowId: id, check: 'shape', message: `${id} 的 config 是列表但行未标 group:true`, fix: 'group 行需 group: true；普通行 config 是映射' }] })
  }

  // 2. disabled（跳过模块解析但记录——NOT_RUN 绝不渲染成 PASS）
  let disabled = false
  if (row.disabled !== undefined && row.disabled !== null) {
    try { disabled = Boolean(interpolateConfig(row.disabled, baseUrl)) } catch (error) {
      return record({ id, name, status: 'FAIL', checks: ['shape'], message: `disabled !!js 表达式抛错：${String(error.message).split('\n')[0]}`, errors: [{ code: 'DISABLED_EXPR_ERROR', rowId: id, check: 'shape', message: String(error.message).split('\n')[0], fix: 'disabled 表达式必须可求值' }] })
    }
    if (disabled) return record({ id, name, status: 'NOT_RUN', checks: ['shape'], message: '本行 disabled（平台分流）——跳过模块解析，仅记录（NOT_RUN ≠ PASS）' })
  }

  // 加载器内建行：无模块可解析
  if (name.startsWith('cordis:')) {
    return record({ id, name, status: 'PASS', checks: ['shape'], message: '加载器内建——无模块可 import，无 schema 可比对' })
  }

  const checks = ['shape']
  const rowErrors = []
  const failRow = (code, check, message, fix, extra = {}) => rowErrors.push({ code, rowId: id, package: name, check, message, fix, ...extra })

  // 3. 代际处置（在包存在性**之前**——§7.2 顺序；只允许清单声明的差异）
  const disposition = dispositionFor(ctx.generation, name)
  checks.push('generation')
  const variantRow = name === GENERATION_VARIANT.legacy.name || name === GENERATION_VARIANT.current.name
  if (name === GENERATION_DROPPED.name && !isPatchSource) {
    if (disposition.action === 'keep') {
      // legacy-0.1 平面：原生行，继续完整检查（缺包/exports 失配仍是真故障）
    } else {
      const conflict = ctx.droppedDispositionConflicts === true
      if (conflict) {
        failRow('MIXED_PLANE_FAIL_CLOSED', 'generation', `混合平面（profile 平面=${ctx.generation} / 全局闭包=${ctx.secondaryGeneration}）且两代对本 legacy-only 行处置相反——fail-closed，不许静默跳过（RISK-C3）`, '先对齐两平面（升级 profile 或全局 dsh）后重跑预检')
        return record({ id, name, status: 'FAIL', checks, message: 'MIXED_PLANE_FAIL_CLOSED：legacy-only 行在混合平面下无法安全处置', errors: rowErrors })
      }
      return record({ id, name, status: 'KNOWN_DROP', checks, schemaStatus: 'SKIPPED', message: `已知代际删除行（${disposition.reason}）——0.2.x 平面不解析该行模块（单独披露，不计 PASS）`, evidence: `manifest GENERATION_DROPPED；listAgents=${GENERATIONS[ctx.generation]?.listAgents ?? '?'}` })
    }
  }
  if (name === GENERATION_DROPPED.name && isPatchSource) {
    failRow('DECLARED_DROPPED_ROW', 'generation', `0.2.x 源声明了 legacy-only 行 ${name}（${disposition.reason}）`, `0.2.2 请使用主包行 ${GENERATION_DROPPED.replacementName}，勿声明 ./list-agents`)
    // 不 return：继续包存在性/exports 检查——在 exports 已移除的平面上同时给出 ERR_PACKAGE_PATH_NOT_EXPORTED（= 宿主真实失败面）
  }
  if (variantRow && disposition.action === 'replace') {
    // 变体行在「对侧代际」平面：按清单披露为 KNOWN_VARIANT（对侧行由 dual 对账互钉）
    return record({ id, name, status: 'KNOWN_VARIANT', checks, schemaStatus: 'SKIPPED', message: `已知代际变体行（${disposition.reason}）——本平面按清单不解析，对侧行由 dual 对账钉住（单独披露，不计 PASS）`, evidence: `manifest GENERATION_VARIANT → ${disposition.replacementName}` })
  }

  // 4. 包存在性
  const hit = resolvePackage(name, ctx)
  if (hit === null) {
    failRow('MODULE_NOT_FOUND', 'package', `无法从宿主平面解析：${name}（plane-closure / profile-anchor / install-anchor 均不可达）`, `确认包在当前代际平面在场（${ctx.fixture !== null ? 'fixture 伪 node_modules' : 'profile / 全局安装闭包'}）；若属代际差异行，登记进 lib/host-compat/generation-manifest.mjs 而非删行`)
    return record({ id, name, status: 'FAIL', checks, message: `MODULE_NOT_FOUND：${name}`, errors: rowErrors })
  }
  checks.push('package')
  const channel = hit.channel

  // 5. exports 解析（读 exports 映射；不靠 require.resolve 碰巧成功）
  const [, subpathRaw] = splitSpec(name)
  const subpath = subpathRaw === null ? '.' : './' + subpathRaw
  const matched = matchExports(hit.pkg, subpath)
  if (matched.ok !== true) {
    failRow('ERR_PACKAGE_PATH_NOT_EXPORTED', 'exports', `包 ${splitSpec(name)[0]} 的 exports 不允许子路径 ${subpath}（exports keys：${matched.exportsKeys.join(', ')}）——宿主 agentPresets.register 激活期将抛 ERR_PACKAGE_PATH_NOT_EXPORTED，整棵预设挂载被否决`, `0.2.2 请使用主包行，勿声明 ./list-agents；或升级行声明到当前代际的 exports 面（见 lib/host-compat/generation-manifest.mjs）`)
    return record({ id, name, status: 'FAIL', checks, version: hit.pkg.version ?? null, channel, message: `ERR_PACKAGE_PATH_NOT_EXPORTED：${subpath} 不在 ${splitSpec(name)[0]} exports 面`, evidence: `exports=[${matched.exportsKeys.join(', ')}]`, errors: rowErrors })
  }
  checks.push('exports')
  let entryFile = null
  if (matched.target !== null) {
    const target = join(hit.pkgDir, matched.target)
    const candidates = matched.via === 'no-exports-legacy' && subpathRaw !== null
      ? [target, target + '.js', target + '.cjs', join(target, 'index.js')]
      : [target]
    entryFile = candidates.find((p) => ctx.fixture !== null ? matched.via !== 'no-exports-legacy' : existsSync(p)) ?? null
    if (entryFile === null && ctx.fixture === null) {
      failRow('EXPORTS_TARGET_MISSING', 'exports', `exports 目标文件不存在：${matched.target}（包目录 ${hit.pkgDir}）`, '包安装可能不完整——重装该包或修正 exports 映射')
      return record({ id, name, status: 'FAIL', checks, version: hit.pkg.version ?? null, channel, message: `exports 目标缺失：${matched.target}`, errors: rowErrors })
    }
  }

  // 6. config schema（fixture 元数据平面无真实模块 → NOT_RUN；无 Config 导出 → NO_SCHEMA 不伪造 PASS）
  let schemaStatus = 'NOT_RUN'
  let schemaNote = ctx.fixture !== null ? 'fixture 元数据平面无真实模块——schema 检查未运行（NOT_RUN ≠ PASS）' : ''
  if (ctx.fixture === null && entryFile !== null) {
    const mod = await importModuleOnce(pathToFileURL(entryFile).href)
    if (mod !== null && mod.__error !== undefined) {
      failRow('IMPORT_ERROR', 'config', `import 失败 ${entryFile}：${String(mod.__error.message).split('\n')[0]}`, '检查包安装完整性与 Node 版本（engines.node>=20）')
    } else {
      const unwrapped = unwrapExports(mod)
      const Config = unwrapped && unwrapped.Config
      if (!Config) {
        schemaStatus = 'NO_SCHEMA'
        schemaNote = '该模块不导出 Config schema——本工具无法校验此行 config（不对加载器随后如何处理它作任何断言）'
      } else {
        const resolveConfig = await loadResolveConfig(ctx)
        if (resolveConfig === null) {
          schemaStatus = 'NOT_RUN'
          schemaNote = '平面 cordis resolveConfig 不可达——config 未与 schema 比对（NOT_RUN ≠ PASS）'
        } else {
          let config
          try {
            config = interpolateConfig(row.config, baseUrl)
          } catch (error) {
            failRow('CONFIG_EXPR_ERROR', 'config', `config !!js 表达式抛错：${String(error.message).split('\n')[0]}`, '修正组合文件里的 !!js 表达式（加载器在挂载期同样会抛）')
          }
          if (rowErrors.length === 0) {
            try {
              resolveConfig({ Config }, config)
              schemaStatus = 'PASS'
            } catch (error) {
              schemaStatus = 'FAIL'
              failRow('CONFIG_INVALID', 'config', String(error.message).split('\n').join(' ').slice(0, 300), '对照宿主插件 Config schema 修正该行 config（键名/必填/类型）——正是启动时报错的那次调用')
            }
          }
        }
      }
    }
  }
  checks.push('config')

  const status = rowErrors.length > 0 ? 'FAIL' : 'PASS'
  return record({
    id, name, status, checks, schemaStatus, version: hit.pkg.version ?? null, channel,
    message: status === 'FAIL' ? rowErrors[0].message : (schemaNote !== '' ? `（schema=${schemaStatus}）${schemaNote}` : '全部已执行检查通过'),
    evidence: `channel=${channel} via=${hit.via} exports=${matched.via}${matched.target !== null ? `→${matched.target}` : ''}${entryFile !== null ? '' : '（fixture：不核目标文件）'}`,
    errors: rowErrors,
  })
}

// ── --explain：单行逐代际解释（§4 目标 4.2 可解释）────────────────────────────
function explainMode(opts, { patchSource, legacySource, compatRunId, useColor }) {
  const rowId = opts.explain
  const patchFlat = flatten(patchSource.plugins)
  const legacyFlat = flatten(legacySource.plugins)
  const byId = (list) => list.find((row) => row && row.id === rowId)
  const patchRow = byId(patchFlat)
  const legacyRow = byId(legacyFlat)
  const nameOf = patchRow?.name ?? legacyRow?.name ?? null
  if (nameOf === null) {
    die(`--explain ${rowId}：该行 id 既不在 ${opts.patch} 也不在 ${opts.legacy}（也无 manifest 特判登记）`)
  }
  const dispositions = GENERATION_IDS.map((id) => ({ generation: id, ...dispositionFor(id, nameOf) }))
  const payload = {
    schemaVersion: SCHEMA_VERSION_AUX, compatRunId, rowId, name: nameOf,
    sources: { patch: patchRow !== undefined, legacy: legacyRow !== undefined },
    listAgents: Object.fromEntries(GENERATION_IDS.filter((id) => id !== 'unknown').map((id) => [id, GENERATIONS[id].listAgents])),
    dispositions,
  }
  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2))
  } else {
    const c = colorOf('KNOWN_VARIANT', useColor)
    console.log(note(`行 ${rowId}（${nameOf}）在各代际的处置（清单 = lib/host-compat/generation-manifest.mjs）：`))
    for (const d of dispositions) {
      console.log(c(`  - ${d.generation.padEnd(10)} ${d.action.padEnd(12)} ${d.reason}${d.replacementName !== undefined ? `（替换为 ${d.replacementName}）` : ''}`))
    }
    console.log(note(`  list_agents 供给面：${Object.entries(payload.listAgents).map(([g, v]) => `${g}=${v}`).join('；')}`))
    console.log(note(`  源在场性：cordis.patch.yml=${payload.sources.patch ? '在场' : '不在场'}；agent.cordis.yml=${payload.sources.legacy ? '在场' : '不在场'}`))
  }
  process.exit(EXIT.OK)
}

main().catch((error) => {
  console.error(note(`内部错误（exit 1）：${String((error && error.stack) || error).split('\n').slice(0, 4).join('\n')}`))
  process.exit(EXIT.FAIL)
})
