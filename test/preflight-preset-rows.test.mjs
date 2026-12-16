/**
 * test/preflight-preset-rows.test.mjs — 行级预检 CLI 的独立测试（COMPAT-021；smoke 侧接线机检见 test/smoke.mjs COMPAT-023 ④）
 *
 * 覆盖面（docs/COMPATIBILITY.md §7.4/§9.2/§12.1「严格校验」）：
 *   ① 六个离线 fixture（spawn `scripts/preflight-preset-rows.mjs --fixture …`）——四代际 exit 0 /
 *      unknown exit 1（fail-closed，全行 NOT_RUN）/ negative exit 1 且输出含 ERR_PACKAGE_PATH_NOT_EXPORTED；
 *      逐 fixture 对照 `expected.json`（verdict / generation / 退出码 / 行状态表）；
 *   ② 真实仓内真跑（--patch cordis.patch.yml --legacy agent-presets/novel-writing/agent.cordis.yml）：
 *      断言**可移植结构不变量**（R1 F2：generation ∈ 已知声明代 + ok:true + 0 FAIL + dual PASS +
 *      双披露恰 1/1——不硬钉本机版本）；无宿主平面的环境（CI）该面按 BUG-007 三态口径断言
 *      exit 3 + verdict=NOT_RUN（**NOT_RUN 绝不断言成 PASS**），并用故障注入
 *      NV_COMPAT_PLANE=profile + 空 $DSH_HOME 确定性复现 exit 3；
 *   ③ 用法错误面（未知参数 / 非法 --generation）exit 2；--strict 下 unknown 仍 exit 1 且 overridden:true。
 *   ⑤ 端到端混合平面 fail-closed（R1 F1）：`--global-root <dir>` 诊断注入伪全局闭包（与伪 profile 双平面
 *      代际不同 ⇒ legacy-only 行必 FAIL MIXED_PLANE_FAIL_CLOSED 而非 KNOWN_DROP；注入时 JSON 必含
 *      plane.globalRootOverride 审计标记——注入不得冒充自然根，§8.3 injected 纪律）。
 *   ⑥ COMPAT-023 --surfaces 维度端到端：pristine 30 格（24 PASS + 6 WARN 集中 unknown 代）/
 *      tamper 负向（缓存副本抹 shell.overlay ⇒ decl-0.2.2 面 2 FAIL SURFACE_EVIDENCE_MISMATCH）/
 *      缓存缺面（12 SKIP ≠ PASS + 12 PASS + 6 WARN，exit 0 三态；--strict 升红双码）/ 用法面 exit 2。
 *
 * 汇总行：`PREFLIGHT TEST PASSED/FAILED (n)`。退出码 0/1。
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const REPO_ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SCRIPT = join(REPO_ROOT, 'scripts', 'preflight-preset-rows.mjs')
const FIXTURES = join(REPO_ROOT, 'test', 'fixtures', 'host-generations')
const NODE = process.execPath

// COMPAT-030：代际清单从 manifest 派生（单一事实源）——新增代际时本测试**零改动**。
// 旧写法把代际 id / 6 面基数 / 「4 代」等写在断言里，每次宿主升级都要人工改 6 处数字，
// 结果是把「被测机制」变成「被测常量」：升级本身必红，而真正的机制回归反而淹没在噪声里。
const { GENERATION_IDS, SURFACE_EVIDENCE } = await import(
  pathToFileURL(join(REPO_ROOT, 'lib', 'host-compat', 'generation-manifest.mjs')).href
)
const GEN_IDS = [...GENERATION_IDS]
const GEN_KNOWN = GEN_IDS.filter((g) => g !== 'unknown' && SURFACE_EVIDENCE[g] !== undefined)
const FACE_COUNT = 6

/**
 * 清空桌面宿主注入的环境变量：本文件里「伪 profile / 伪全局根」类用例必须独占身份平面。
 * 旧写法依赖「本机桌面恰好也是 0.2.2」这一巧合——桌面升到 0.3.0 后主平面变成 decl-0.3.0，
 * 伪 profile 的 0.2.2 断言随即误红（不是因为插件坏了，而是用例没隔离干净）。
 */
const DESKTOP_ENV_OFF = {
  DSH_INSTALL_DIR: '', DSH_DESKTOP_APP_DIR: '', DSH_PROFILE_DIR: '', DSH_HARNESS_NODE_MODULES: '', DSH_NODE_EXECUTABLE: '',
}

let passed = 0
let failed = 0
let skipped = 0
const fail = (name, detail) => { failed += 1; console.error('FAIL ' + name + (detail === '' ? '' : '：' + detail)) }
const ok = (name) => { passed += 1; console.log('ok   ' + name) }
/**
 * SKIP ≠ PASS（COMPAT-024 R1 P1-1）：环境不具备该用例的前提时**显式跳过并打印原因**，
 * 计入 skipped、不计入 passed——避免「取不到就降级成弱断言」把判别力洗成绿。
 */
const skip = (name, reason) => { skipped += 1; console.log('skip ' + name + '：' + reason) }

/** spawn CLI；stdoutFull/stderrFull 合并供 mustContain 断言（negative 的报文可能在任一流）。 */
function run(args, env = {}) {
  const result = spawnSync(NODE, [SCRIPT, ...args], { cwd: REPO_ROOT, encoding: 'utf8', env: { ...process.env, ...env } })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', combined: (result.stdout ?? '') + '\n' + (result.stderr ?? '') }
}

function tryJson(text) {
  try { return JSON.parse(text) } catch { return null }
}

// ── ① 离线 fixture（每个代际一个；新增代际 MUST 在此登记，否则 fixture 的行断言成为死数据）──
// 教训（COMPAT-030 R1 P1-1）：`decl-0.3.0` 建好后忘了登记，导致**当前推荐代际没有回归网**——
// fixture 在仓库里躺着、expected.json 也有人维护，但没有任何测试读过它。这类「死数据」
// 比缺数据更危险：看目录会以为有覆盖。新增代际时同步改这里，或改为按 `GENERATION_IDS` 派生。
for (const fixture of ['legacy-0.1', 'decl-0.2.0', 'decl-0.2.1', 'decl-0.2.2', 'decl-0.3.0', 'unknown', 'negative-missing-export']) {
  const expectedPath = join(FIXTURES, fixture, 'expected.json')
  if (!existsSync(expectedPath)) { fail(`${fixture} fixture 缺 expected.json`, ''); continue }
  const expected = JSON.parse(readFileSync(expectedPath, 'utf8'))
  const result = run(['--fixture', join(FIXTURES, fixture), '--json'])
  const report = tryJson(result.stdout)
  if (report === null) { fail(`${fixture} fixture 输出不是 JSON`, String(result.combined).slice(0, 200)); continue }
  const bad = []
  if (result.status !== expected.exitCode) bad.push(`exit ${result.status} ≠ ${expected.exitCode}`)
  if (report.generation !== expected.expectedGeneration) bad.push(`generation ${report.generation} ≠ ${expected.expectedGeneration}`)
  if (report.ok !== (expected.verdict === 'pass')) bad.push(`ok ${report.ok} ≠ ${expected.verdict === 'pass'}`)
  for (const [source, rows] of Object.entries(expected.rows ?? {})) {
    for (const [rowId, wantStatus] of Object.entries(rows)) {
      const actual = report.rows.filter((row) => row.source === source && row.id === rowId)
      if (actual.length === 0) { bad.push(`${source}:${rowId} 未出现在 rows`); continue }
      const first = actual[0]
      if (first.status !== wantStatus) bad.push(`${source}:${rowId} status ${first.status} ≠ ${wantStatus}`)
    }
  }
  for (const needle of expected.mustContain ?? []) {
    if (!result.combined.includes(needle)) bad.push(`输出未含 ${needle}`)
  }
  // BUG-007 三态自洽：unknown fixture 的行全部 NOT_RUN，绝无 PASS
  if (fixture === 'unknown') {
    const passCount = report.rows.filter((row) => row.status === 'PASS').length
    if (passCount !== 0) bad.push(`unknown fixture 出现 ${passCount} 个 PASS（NOT_RUN 不得渲染成 PASS）`)
  }
  if (bad.length === 0) ok(`${fixture} fixture：exit=${result.status} generation=${report.generation} verdict=${expected.verdict}（行状态表与 expected.json 全等）`)
  else fail(`${fixture} fixture`, bad.join('；'))
}

// ── ② 真实仓内真跑（可移植口径，R1 F2：不硬钉本机版本——fail-loud 而非假绿）────────
const real = run(['--patch', 'cordis.patch.yml', '--legacy', 'agent-presets/novel-writing/agent.cordis.yml', '--json'])
if (real.status === 3) {
  // 无宿主平面的环境（CI）：BUG-007 三态口径——断言 NOT_RUN 披露，绝不断言成 PASS
  const report = tryJson(real.stdout)
  const bad = []
  if (report === null) bad.push('exit 3 但输出不是 JSON')
  else {
    if (report.ok !== false) bad.push('ok 必须为 false')
    if (report.verdict !== 'NOT_RUN') bad.push(`verdict ${report.verdict} ≠ NOT_RUN`)
    // COMPAT-024 R2 P2-1：NOT_RUN 有两种正确码——无平面（ENV_UNDECIDABLE）/ 纯桌面环境闭包不可达
    // （PLANE_CLOSURE_UNRESOLVED）。断言「码 ∈ 封闭集合」而不是钉死单一码。
    const NOT_RUN_CODES = ['ENV_UNDECIDABLE', 'PLANE_CLOSURE_UNRESOLVED']
    const codes = (report.errors ?? []).map((e) => e.code)
    if (codes.length === 0) bad.push('errors 为空（NOT_RUN 必须给出可归因码）')
    if (codes.some((code) => !NOT_RUN_CODES.includes(code))) bad.push(`errors 含未知码：${JSON.stringify(codes)}（允许 ${NOT_RUN_CODES.join(' | ')}）`)
    // COMPAT-024 R2 P3-1：NOT_RUN 报告也必须携带统一顶层字段（值可为 null），消费者无需分支
    for (const field of ['generation', 'hostVersion', 'confidence']) {
      if (!(field in report)) bad.push(`NOT_RUN 报告缺顶层字段 ${field}（契约一致性）`)
    }
  }
  if (bad.length === 0) ok('真实仓内真跑（无宿主平面环境）：exit 3 + verdict=NOT_RUN（NOT_RUN ≠ PASS，如实披露）')
  else fail('真实仓内真跑（无宿主平面环境）', bad.join('；'))
} else {
  // 有宿主平面：断结构不变量（generation ∈ 已知声明代 + ok + 0 FAIL + dual PASS + 双披露恰 1/1）
  const report = tryJson(real.stdout)
  const bad = []
  if (report === null) { bad.push('输出不是 JSON') }
  else {
    if (real.status !== 0) bad.push(`exit ${real.status} ≠ 0`)
    if (report.ok !== true) bad.push('ok ≠ true')
    const knownDecl = GEN_IDS.filter((g) => g.startsWith('decl-'))
    if (!knownDecl.includes(report.generation)) bad.push(`generation ${report.generation} ∉ ${knownDecl.join('/')}（环境代际未知——fail-loud）`)
    if (!['profile', 'install-anchor', 'desktop'].includes(report.confidence)) bad.push(`confidence ${report.confidence} ∉ profile/install-anchor/desktop`)
    // COMPAT-024：身份平面可以是桌面 asar（宿主包在归档内）——此时必须同时披露解析平面与平面台账
    if (report.confidence === 'desktop') {
      if (report.plane?.channel !== 'desktop-asar') bad.push(`confidence=desktop 但 plane.channel=${report.plane?.channel} ≠ desktop-asar`)
      if (typeof report.plane?.asarPath !== 'string' || !existsSync(report.plane.asarPath)) bad.push('confidence=desktop 但 plane.asarPath 缺失/不存在')
      if (!Array.isArray(report.plane?.planes) || report.plane.planes.length === 0) bad.push('plane.planes[] 缺失（平面台账必须披露）')
      if (typeof report.plane?.verdict !== 'string') bad.push('plane.verdict 缺失')
    }
    const failRows = report.rows.filter((row) => row.status === 'FAIL')
    if (failRows.length !== 0) bad.push(`${failRows.length} 个 FAIL 行（首个：${failRows[0].source}:${failRows[0].id}）`)
    if (report.dual?.status !== 'PASS') bad.push(`dual ${report.dual?.status} ≠ PASS`)
    if (report.summary?.knownDrop !== 1) bad.push(`knownDrop ${report.summary?.knownDrop} ≠ 1（legacy 源恰 1 行 legacy-only 披露）`)
    if (report.summary?.knownVariant !== 1) bad.push(`knownVariant ${report.summary?.knownVariant} ≠ 1（legacy 源 worker-thread 变体披露）`)
    if (report.plane?.globalRootOverride !== undefined) bad.push('无注入运行出现 plane.globalRootOverride 标记（R2 N1：标记仅注入时允许出现）')
  }
  if (bad.length === 0) ok(`真实仓内真跑（本机平面）：exit=0 ok=true generation=${report.generation}（hostVersion=${report.hostVersion}，confidence=${report.confidence}）行集 0 FAIL`)
  else fail('真实仓内真跑（本机平面）', bad.join('；'))
}

// exit 3 的确定性复现（故障注入 §8.3）：空 $DSH_HOME + NV_COMPAT_PLANE=profile（禁安装锚点 fallback）
// COMPAT-024：桌面宿主会把 DSH_INSTALL_DIR/DSH_PROFILE_DIR 等注入子进程环境——必须一并清空，
// 否则「本机有桌面平面」会让本用例不再复现 exit 3（那是真实结果，不是 bug）。
{
  const emptyHome = mkdtempSync(join(tmpdir(), 'nv-preflight-empty-'))
  const result = run(['--json'], {
    DSH_HOME: emptyHome, NV_COMPAT_PLANE: 'profile',
    DSH_INSTALL_DIR: '', DSH_DESKTOP_APP_DIR: '', DSH_PROFILE_DIR: '', DSH_HARNESS_NODE_MODULES: '', DSH_NODE_EXECUTABLE: '',
  })
  const report = tryJson(result.stdout)
  const bad = []
  if (result.status !== 3) bad.push(`exit ${result.status} ≠ 3`)
  if (report === null || report.verdict !== 'NOT_RUN' || report.ok !== false) bad.push('未按 NOT_RUN 披露')
  rmSync(emptyHome, { recursive: true, force: true })
  if (bad.length === 0) ok('环境不可判定面：空 DSH_HOME + NV_COMPAT_PLANE=profile ⇒ exit 3 + NOT_RUN（fail-closed，非崩溃）')
  else fail('环境不可判定面', bad.join('；'))
}

// ── ③ 用法与覆盖语义 ─────────────────────────────────────────────────────────
{
  const bad1 = run(['--bogus'])
  const bad2 = run(['--generation', 'nope', '--fixture', join(FIXTURES, 'decl-0.2.2')])
  const strictUnknown = run(['--fixture', join(FIXTURES, 'decl-0.2.2'), '--generation', 'unknown', '--strict', '--json'])
  const report = tryJson(strictUnknown.stdout)
  const bad = []
  if (bad1.status !== 2) bad.push(`未知参数 exit ${bad1.status} ≠ 2`)
  if (bad2.status !== 2) bad.push(`非法 --generation exit ${bad2.status} ≠ 2`)
  if (strictUnknown.status !== 1) bad.push(`--strict unknown exit ${strictUnknown.status} ≠ 1`)
  if (report === null || report.overridden !== true || report.generation !== 'unknown') bad.push('--generation 覆盖未标 overridden:true / generation 未生效')
  if (bad.length === 0) ok('用法错误面（exit 2）与 --generation 覆盖语义（overridden:true；--strict unknown 仍 exit 1）')
  else fail('用法与覆盖语义', bad.join('；'))
}

// ── ④ C3 混合平面判据与投影 fail-closed（纯函数单元面；混合平面无法在本机端到端构造，判据核心在此钉死）──
{
  const { pathToFileURL } = await import('node:url')
  const { dispositionFor, projectRows } = await import(pathToFileURL(join(REPO_ROOT, 'lib', 'host-compat', 'preset-projection.mjs')).href)
  const { GENERATION_DROPPED, detectGeneration } = await import(pathToFileURL(join(REPO_ROOT, 'lib', 'host-compat', 'generation-manifest.mjs')).href)
  const bad = []
  // 两平面代际对 legacy-only 行处置相反 = CLI droppedDispositionConflicts 的判定核心（MIXED_PLANE_FAIL_CLOSED）
  const legacyAction = dispositionFor('legacy-0.1', GENERATION_DROPPED.name).action
  const declAction = dispositionFor('decl-0.2.1', GENERATION_DROPPED.name).action
  if (legacyAction !== 'keep' || declAction !== 'drop') bad.push(`dropped 处置 ${legacyAction}/${declAction} ≠ keep/drop（混合平面 fail-closed 判据前提失真）`)
  // unknown 绝不投影（不返回行数组）
  const u = projectRows('unknown', [{ id: 'x', name: '@deepseek-ai/dsh-tool-fs' }])
  if (Array.isArray(u) || u?.error !== 'unknown-generation') bad.push(`projectRows('unknown') 未 fail-closed：${JSON.stringify(u)}`)
  // 判据双轴矛盾 ⇒ unknown（0.1.x 版本 + 声明代在场；0.2.x 版本 + 缺席；≥0.4.0；不可解析）
  // COMPAT-030：0.3.x 已审阅并入册（decl-0.3.0），故「未审阅未来代际」的下界从 0.3.0 上移到 0.4.0。
  for (const [hostVersion, hasAgentPreset] of [['0.1.5-rc.2', true], ['0.2.1-rc.2', false], ['0.4.0', true], ['0.3.0', false], ['banana', true]]) {
    if (detectGeneration({ hostVersion, hasAgentPreset }) !== 'unknown') bad.push(`detectGeneration(${hostVersion},${hasAgentPreset}) 应为 unknown`)
  }
  if (bad.length === 0) ok('C3 判据核心：legacy/decl 对 legacy-only 行处置相反（keep≠drop ⇒ 混合平面 fail-closed 前提）∧ projectRows(unknown) 不投影 ∧ 判据双轴矛盾恒 unknown')
  else fail('C3 判据核心', bad.join('；'))
}

// ── ⑤ 端到端混合平面 fail-closed（R1 F1 返工：C3 接线的仓内回归守卫）────────────
// 构造（纯临时目录，mkdtemp，跑完即清）：伪 profile = decl-0.2.2 fixture 平面副本
// （dsh@0.2.2-rc.1 + agent-preset 在场 ⇒ decl-0.2.2）；伪全局闭包 = legacy-0.1 fixture
// 平面副本（dsh@0.1.5-rc.2 无 agent-preset ⇒ legacy-0.1），经 --global-root 注入——
// 两平面代际不同且对 legacy-only 行处置相反（drop vs keep）⇒ 该行必须 FAIL
// MIXED_PLANE_FAIL_CLOSED（而非 KNOWN_DROP 静默跳过），--strict 再加 STRICT_MIXED_PLANE。
// 变异自测（已做，见任务报告）：把 CLI 的 conflict 接线短路（droppedDispositionConflicts
// 恒 false）后本用例必红；恢复后全绿——断言对 C3 回归真有判别力。
{
  const profileDir = mkdtempSync(join(tmpdir(), 'nv-mixed-profile-'))
  const globalDir = mkdtempSync(join(tmpdir(), 'nv-mixed-global-'))
  try {
    cpSync(join(FIXTURES, 'decl-0.2.2', 'node_modules'), join(profileDir, 'node_modules'), { recursive: true })
    cpSync(join(FIXTURES, 'legacy-0.1', 'node_modules', '@deepseek-ai'), join(globalDir, '@deepseek-ai'), { recursive: true })
    // 临时副本元数据补齐（不动 shipped fixtures）：支持 `/package.json` 解析 + 入口 stub
    //（真平面模式的包解析路径需要；stub 为空 CJS 模块 ⇒ schema 检查落 NO_SCHEMA，不引入其它 FAIL）
    for (const pkgName of ['dsh-agent-preset', 'dsh-tool-subagent-control', 'dsh-workflow-ptc']) {
      const pkgPath = join(profileDir, 'node_modules', '@deepseek-ai', pkgName, 'package.json')
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
      pkg.exports = { ...pkg.exports, './package.json': './package.json' }
      writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n')
    }
    for (const pkgName of ['dsh-tool-subagent-control', 'dsh-workflow-ptc']) {
      mkdirSync(join(profileDir, 'node_modules', '@deepseek-ai', pkgName, 'lib'), { recursive: true })
      writeFileSync(join(profileDir, 'node_modules', '@deepseek-ai', pkgName, 'lib', 'index.js'), 'module.exports = {}\n')
    }
    const baseArgs = ['--profile', profileDir, '--global-root', globalDir,
      '--patch', join(FIXTURES, 'decl-0.2.2', 'rows.patch.yml'),
      '--legacy', join(FIXTURES, 'decl-0.2.2', 'rows.legacy.yml')]
    // 必须屏蔽桌面宿主环境：否则身份平面取自本机 app.asar（现为 0.3.0），伪 profile 的 0.2.2
    // 就不是主平面了——该用例要测的是「两平面代际冲突」，不是「本机桌面版本是多少」。
    const mixed = run([...baseArgs, '--json'], DESKTOP_ENV_OFF)
    const report = tryJson(mixed.stdout)
    const bad = []
    const auditBad = []
    if (report === null) { bad.push('输出不是 JSON：' + String(mixed.combined).slice(0, 160)) }
    else {
      if (mixed.status !== 1) bad.push(`exit ${mixed.status} ≠ 1`)
      if (report.generation !== 'decl-0.2.2') bad.push(`generation ${report.generation} ≠ decl-0.2.2（主平面 = 伪 profile）`)
      if (report.plane?.secondary?.generation !== 'legacy-0.1') bad.push(`secondary ${report.plane?.secondary?.generation} ≠ legacy-0.1`)
      if (report.mixedPlane !== true) bad.push('mixedPlane ≠ true')
      if (report.mixedPlaneDetail?.droppedDispositionConflicts !== true) bad.push('droppedDispositionConflicts ≠ true')
      const droppedRow = report.rows.find((row) => row.source === 'legacy' && row.id === 'tool-subagent-list-agents')
      if (droppedRow === undefined) bad.push('legacy 源未出现 tool-subagent-list-agents 行')
      else {
        if (droppedRow.status !== 'FAIL') bad.push(`legacy-only 行 status ${droppedRow.status} ≠ FAIL（静默跳过 = RISK-C3 复活）`)
        if (droppedRow.status === 'KNOWN_DROP') bad.push('legacy-only 行被披露为 KNOWN_DROP（混合平面下必须 fail-closed）')
        if (!String(droppedRow.message).includes('MIXED_PLANE_FAIL_CLOSED')) bad.push('行报文未含 MIXED_PLANE_FAIL_CLOSED')
      }
      if (!report.errors.some((e) => e.code === 'MIXED_PLANE_FAIL_CLOSED' && e.rowId === 'tool-subagent-list-agents')) bad.push('errors 未含 rowId 命中的 MIXED_PLANE_FAIL_CLOSED')
      const strict = run([...baseArgs, '--strict', '--json'], DESKTOP_ENV_OFF)
      const strictReport = tryJson(strict.stdout)
      if (strict.status !== 1) bad.push(`--strict exit ${strict.status} ≠ 1`)
      if (strictReport === null || !strictReport.errors.some((e) => e.code === 'STRICT_MIXED_PLANE')) bad.push('--strict 未加判 STRICT_MIXED_PLANE')
      // R2 N1（独立断言组）：注入可审计性——注入时 JSON 必含 override 标记；无注入运行不得出现（下方 ② 真跑组反向覆盖）
      if (report.plane?.globalRootOverride !== true) auditBad.push('注入运行未含 plane.globalRootOverride=true（注入不得冒充自然根）')
      if (report.plane?.secondary?.via !== 'global-root-override') auditBad.push(`secondary.via ${report.plane?.secondary?.via} ≠ global-root-override`)
    }
    if (bad.length === 0) ok('端到端混合平面（伪 profile=decl-0.2.2 × 伪全局闭包=legacy-0.1，--global-root 注入）：exit 1 ∧ mixedPlane=true ∧ droppedDispositionConflicts=true ∧ legacy-only 行 FAIL（MIXED_PLANE_FAIL_CLOSED，非 KNOWN_DROP）∧ --strict 加 STRICT_MIXED_PLANE')
    else fail('端到端混合平面 fail-closed', bad.join('；'))
    if (auditBad.length === 0 && bad.length === 0) ok('注入可审计性（R2 N1）：--global-root 注入运行 JSON 含 plane.globalRootOverride=true ∧ secondary.via=global-root-override（§8.3 injected 纪律——注入不得冒充自然根；无注入运行零标记，由 ② 真跑组的 plane 字段实跑佐证）')
    else fail('注入可审计性（R2 N1）', auditBad.join('；'))
  } finally {
    rmSync(profileDir, { recursive: true, force: true })
    rmSync(globalDir, { recursive: true, force: true })
  }
}

// ── ⑥ COMPAT-023 --surfaces 维度（全依赖面看护：30 格对账 + tamper 负向判别 + SKIP 语义 + --strict 晋升）──
// 与 smoke 的 COMPAT-023 ④（接线机检）互补：本组端到端真跑 CLI——pristine 24 PASS + 6 WARN（unknown
// 代六面全 WARN，fail-closed 不冒绿）；tamper 负向（缓存副本抹掉 shell.overlay 证据 ⇒ face2 必红
// ——BUG-012 教训：客户端面失据必须 FAIL 而非静默绿）；缓存缺面 ⇒ SKIP ≠ PASS（faces 1-3 = verified
// 依赖缓存、faces 4-6 = fixture-record 只看仓库文件 ⇒ 12 SKIP + 12 PASS + 6 WARN）；--strict 把
// WARN/SKIP 晋升为 exit 1（STRICT_SURFACE_UNKNOWN / STRICT_SURFACE_SKIP）；用法面 exit 2。
{
  const pristine = run(['--surfaces', '--json'])
  const pReport = tryJson(pristine.stdout)
  const pBad = []
  if (pristine.status !== 0) pBad.push(`pristine exit ${pristine.status} ≠ 0`)
  if (pReport === null || pReport.mode !== 'surfaces') pBad.push('输出不是 surfaces 模式 JSON')
  else {
    if (pReport.ok !== true) pBad.push('ok ≠ true')
    // COMPAT-030：计数从代际清单派生，不再钉字面量（新增一代际不应连带改这里 4 处数字）。
    const expectTotal = GEN_IDS.length * FACE_COUNT
    const expectPass = GEN_KNOWN.length * FACE_COUNT
    const s = pReport.summary
    if (s?.total !== expectTotal || s?.pass !== expectPass || s?.warn !== 6 || s?.skip !== 0 || s?.fail !== 0) {
      pBad.push(`summary ${JSON.stringify(s)} ≠ ${expectTotal}/${expectPass}/6/0/0（${GEN_IDS.length} 代 × ${FACE_COUNT} 面；已知代 ${GEN_KNOWN.length}）`)
    }
    const warnGens = new Set(pReport.rows.filter((r) => r.status === 'WARN').map((r) => r.generation))
    if (warnGens.size !== 1 || !warnGens.has('unknown')) pBad.push(`WARN 行代际 ${[...warnGens].join(',')} ≠ 恰 unknown（fail-closed）`)
    if ((pReport.errors ?? []).length !== 0) pBad.push('pristine 出现 errors（应零）')
  }
  if (pBad.length === 0) ok(`--surfaces 真跑（pristine）：exit 0 ∧ ${GEN_IDS.length * FACE_COUNT} 格 = ${GEN_KNOWN.length * FACE_COUNT} PASS + 6 WARN（WARN 全部集中于 unknown 代——fail-closed，非绿）+ 0 SKIP/FAIL ∧ 零 errors`)
  else fail('--surfaces pristine', pBad.join('；'))

  // tamper 负向：证据根副本（四代全量——缺代际会变 SKIP 混淆判读）只篡 decl-0.2.2——抹掉
  // shell.overlay 证据（字符串级替换）⇒ 该代面 2 必 FAIL，其余 29 格不受污染。
  const tamperRoot = mkdtempSync(join(tmpdir(), 'nv-surfaces-tamper-'))
  try {
    for (const gen23 of GEN_KNOWN) {
      cpSync(join(FIXTURES, gen23, 'surfaces'), join(tamperRoot, gen23, 'surfaces'), { recursive: true })
    }
    const tamperedPath = join(tamperRoot, 'decl-0.2.2', 'surfaces', 'surfaces.json')
    writeFileSync(tamperedPath, readFileSync(tamperedPath, 'utf8').replaceAll('"shell.overlay"', '"shell.tampered-by-test"'))
    const tampered = run(['--surfaces', '--surfaces-evidence-root', tamperRoot, '--json'])
    const tReport = tryJson(tampered.stdout)
    const tBad = []
    if (tampered.status !== 1) tBad.push(`tamper exit ${tampered.status} ≠ 1（篡改证据必须红）`)
    if (tReport === null) tBad.push('输出不是 JSON')
    else {
      if (tReport.ok !== false) tBad.push('ok ≠ false')
      const failRow = tReport.rows.find((r) => r.status === 'FAIL' && r.generation === 'decl-0.2.2' && r.face === 2)
      if (failRow === undefined) tBad.push('decl-0.2.2 面 2 无 FAIL 行')
      else if (failRow.code !== 'SURFACE_EVIDENCE_MISMATCH' || !String(failRow.message).includes('shell.overlay')) tBad.push(`FAIL 行 code/message 未指向 shell.overlay：${failRow.code} ${String(failRow.message).slice(0, 80)}`)
      if (!tReport.errors.some((e) => e.code === 'SURFACE_EVIDENCE_MISMATCH' && e.generation === 'decl-0.2.2' && e.face === 2)) tBad.push('errors 未含 decl-0.2.2 面 2 的 SURFACE_EVIDENCE_MISMATCH')
      // 全量证据根 + 仅污染 decl-0.2.2 面 2 ⇒ 恰 1 FAIL，其余格不受污染
      const tExpectPass = GEN_KNOWN.length * FACE_COUNT - 1
      const tExpectWarn = (GEN_IDS.length - GEN_KNOWN.length) * FACE_COUNT
      if (tReport.summary?.pass !== tExpectPass || tReport.summary?.fail !== 1 || tReport.summary?.warn !== tExpectWarn) {
        tBad.push(`summary ${JSON.stringify(tReport.summary)} ≠ ${tExpectPass} PASS + 1 FAIL + ${tExpectWarn} WARN（其余格不受污染）`)
      }
    }
    if (tBad.length === 0) ok(`--surfaces tamper 负向（缓存副本抹 shell.overlay）：exit 1 ∧ decl-0.2.2 面 2 FAIL（SURFACE_EVIDENCE_MISMATCH，指向 shell.overlay）∧ 其余 ${GEN_IDS.length * FACE_COUNT - 1} 格不受污染`)
    else fail('--surfaces tamper 负向', tBad.join('；'))
  } finally {
    rmSync(tamperRoot, { recursive: true, force: true })
  }

  // 缓存缺面：空证据根 ⇒ verified 面（1-3）全部 SKIP ≠ PASS；fixture-record 面（4-6）照常 PASS
  const emptyRoot = mkdtempSync(join(tmpdir(), 'nv-surfaces-empty-'))
  try {
    const missing = run(['--surfaces', '--surfaces-evidence-root', emptyRoot, '--json'])
    const mReport = tryJson(missing.stdout)
    const strictMissing = run(['--surfaces', '--surfaces-evidence-root', emptyRoot, '--strict', '--json'])
    const smReport = tryJson(strictMissing.stdout)
    const eBad = []
    if (missing.status !== 0) eBad.push(`cache-missing exit ${missing.status} ≠ 0（SKIP 不是失败——三态口径）`)
    if (mReport === null) eBad.push('输出不是 JSON')
    else {
      const s = mReport.summary
      const eSkip = GEN_KNOWN.length * 3 // faces 1-3（verified）依赖缓存证据
      const ePass = GEN_KNOWN.length * 3 // faces 4-6（fixture-record）不依赖缓存
      const eWarn = (GEN_IDS.length - GEN_KNOWN.length) * FACE_COUNT
      if (s?.skip !== eSkip || s?.pass !== ePass || s?.warn !== eWarn) {
        eBad.push(`summary ${JSON.stringify(s)} ≠ ${eSkip} SKIP + ${ePass} PASS + ${eWarn} WARN（faces1-3 verified × ${GEN_KNOWN.length} 代 = ${eSkip} 需缓存）`)
      }
      const skipRows = mReport.rows.filter((r) => r.status === 'SKIP')
      if (skipRows.some((r) => r.code !== 'SURFACE_EVIDENCE_CACHE_MISSING')) eBad.push('SKIP 行 code ≠ SURFACE_EVIDENCE_CACHE_MISSING')
      if (skipRows.some((r) => r.face > 3)) eBad.push('face>3（fixture-record）不该 SKIP——它们不依赖缓存')
    }
    if (strictMissing.status !== 1) eBad.push(`--strict cache-missing exit ${strictMissing.status} ≠ 1`)
    if (smReport === null || !smReport.errors.some((e) => e.code === 'STRICT_SURFACE_SKIP')) eBad.push('--strict 未判 STRICT_SURFACE_SKIP')
    if (smReport === null || !smReport.errors.some((e) => e.code === 'STRICT_SURFACE_UNKNOWN')) eBad.push('--strict 未判 STRICT_SURFACE_UNKNOWN（WARN 同场晋升）')
    if (eBad.length === 0) ok(`--surfaces 缓存缺面：空证据根 ⇒ ${GEN_KNOWN.length * 3} SKIP（SURFACE_EVIDENCE_CACHE_MISSING ≠ PASS；faces 4-6 fixture-record 照常 ${GEN_KNOWN.length * 3} PASS）+ 6 WARN ∧ exit 0（三态）；--strict ⇒ exit 1 + STRICT_SURFACE_SKIP ∧ STRICT_SURFACE_UNKNOWN`)
    else fail('--surfaces 缓存缺面/--strict', eBad.join('；'))
  } finally {
    rmSync(emptyRoot, { recursive: true, force: true })
  }

  // 用法面：--surfaces 与 --fixture/--profile/--explain 互斥；--surfaces-evidence-root 指向不存在目录
  const u1 = run(['--surfaces', '--fixture', join(FIXTURES, 'decl-0.2.2')])
  const u2 = run(['--surfaces', '--surfaces-evidence-root', join(tmpdir(), 'nv-surfaces-nonexistent-' + Date.now())])
  const uBad = []
  if (u1.status !== 2) uBad.push(`--surfaces --fixture exit ${u1.status} ≠ 2`)
  if (u2.status !== 2) uBad.push(`不存在证据根 exit ${u2.status} ≠ 2`)
  if (uBad.length === 0) ok('--surfaces 用法面：与 --fixture 互斥 exit 2 ∧ --surfaces-evidence-root 指向不存在目录 exit 2')
  else fail('--surfaces 用法面', uBad.join('；'))
}

// ── ⑦ COMPAT-024 平面探测覆盖桌面运行时（asar 只读解析 + 平面台账 + fail-closed 负例）──────────
// 背景（Coordinator 实测）：本机同时存在桌面应用（0.2.2-rc.5，用户实际运行，宿主包只在
// resources/app.asar 内）与 npm 全局 CLI（0.2.1-rc.2，未运行）。旧实现只探 profile/安装锚点 ⇒
// generation 判成 decl-0.2.1，更严策略（listAgents=main-package / failurePolicy=fail）被静默降级。
{
  // ① 本机真跑：**环境感知的强断言**（COMPAT-024 R1 P1-1 返工）。
  //
  // 判别力要求（Reviewer 变异 M2：把 desktop-asar 可用平面过滤掉 = 精确复现旧缺陷）：
  //   本机**确实存在桌面安装**时，必须强制断言身份平面 = desktop-asar 且代际/版本来自归档内宿主包；
  //   取不到就降级成弱断言 = 变异全绿（旧缺陷回归零信号）。
  // 无桌面环境（CI）⇒ 显式 SKIP（计入 skip，不计入 pass；SKIP ≠ PASS），并打印跳过原因。
  const installDir = (process.env.DSH_INSTALL_DIR ?? '').trim()
  const exePath = (process.env.DSH_NODE_EXECUTABLE ?? '').trim() || process.execPath
  const desktopAppPresent = /\.asar/i.test(installDir)
    || (exePath !== '' && existsSync(join(dirname(exePath), 'resources', 'app.asar')))
  if (!desktopAppPresent) {
    skip('COMPAT-024 ① 本机真跑（桌面平面强断言）',
      '本机无桌面安装（$DSH_INSTALL_DIR 不含 .asar 且 execPath 旁无 resources/app.asar）——CI/纯 CLI 环境跳过，SKIP ≠ PASS')
  } else {
    const real = run(['--json'])
    const report = tryJson(real.stdout)
    const bad = []
    if (report === null) bad.push('输出不是 JSON')
    else if (report.verdict === 'NOT_RUN') {
      // COMPAT-024 R2 P2-2：纯桌面环境（无磁盘闭包）是**合法**结果——此时报告没有行集，
      // 顶层 generation/hostVersion/confidence 由 NOT_RUN 契约给出（P3-1）。断言点改为：
      // 身份平面仍是 desktop-asar（旧缺陷会退成 profile-resolve）+ 专用码 + 统一字段在场。
      if (report.plane?.channel !== 'desktop-asar') {
        bad.push(`NOT_RUN 下 plane.channel ${report.plane?.channel} ≠ desktop-asar——本机具备桌面 asar 却把别的平面当宿主（旧缺陷回归）`)
      }
      if (report.errors?.[0]?.code !== 'PLANE_CLOSURE_UNRESOLVED') {
        bad.push(`NOT_RUN 下 errors[0].code ${report.errors?.[0]?.code} ≠ PLANE_CLOSURE_UNRESOLVED`)
      }
      // COMPAT-030：不再钉具体版本字面量（每次宿主升级都红 = 只测「没升级」，不测机制）。
      // 改为机制断言：身份平面版本必须可解析、且能映射回一个**声明代**（这正是 detectGeneration 的职责）。
      if (typeof report.hostVersion !== 'string' || !/^\d+\.\d+\.\d+/.test(report.hostVersion)) {
        bad.push(`NOT_RUN 下 hostVersion ${report.hostVersion} 不是可解析版本（身份平面版本）`)
      } else if (!String(report.generation).startsWith('decl-')) {
        bad.push(`NOT_RUN 下 generation ${report.generation} 不是声明代（身份平面代际）`)
      }
      if (report.confidence !== 'desktop') bad.push(`NOT_RUN 下 confidence ${report.confidence} ≠ desktop`)
      if ((report.summary?.fail ?? -1) !== 0) bad.push(`NOT_RUN 下 summary.fail ${report.summary?.fail} ≠ 0（不得产出假 FAIL）`)
    } else {
      // 强断言 1：身份平面必须是桌面 asar（M2 变异在此必红）
      if (report.plane?.channel !== 'desktop-asar') {
        bad.push(`plane.channel ${report.plane?.channel} ≠ desktop-asar——本机具备桌面 asar 却把别的平面当宿主（旧缺陷回归）`)
      }
      // 强断言 2：代际必须是**本版本对应的声明代**（旧缺陷 = 静默降级成次一代）。
      // COMPAT-030 起不钉代际字面量，改为「身份平面版本 → 代际」的往返一致性：映射错了必红，
      // 而宿主正常升级不会误红（旧写法每次升级都要人工改，等于把被测机制改成被测常量）。
      const { detectGeneration } = await import(pathToFileURL(join(REPO_ROOT, 'lib', 'host-compat', 'generation-manifest.mjs')).href)
      const expectGeneration = detectGeneration({ hostVersion: report.hostVersion, hasAgentPreset: true })
      if (report.generation !== expectGeneration) {
        bad.push(`generation ${report.generation} ≠ detectGeneration(${report.hostVersion}) = ${expectGeneration}（代际映射与身份平面不一致）`)
      }
      if (!String(report.generation).startsWith('decl-')) bad.push(`generation ${report.generation} 不是声明代（宿主有 agent-preset 声明包）`)
      // 强断言 3：hostVersion 必须等于**独立读取**归档内宿主包的版本（不采信被测算方的自述）
      let asarVersion = null
      let asarProtocol = null
      if (typeof report.plane?.asarPath === 'string' && existsSync(report.plane.asarPath)) {
        try {
          const { AsarReader } = await import(pathToFileURL(join(REPO_ROOT, 'lib', 'host-compat', 'asar-reader.mjs')).href)
          const reader = new AsarReader(report.plane.asarPath)
          asarVersion = reader.readJson('dsh/node_modules/@deepseek-ai/dsh/package.json')?.version
            ?? reader.readJson('node_modules/@deepseek-ai/dsh/package.json')?.version
            ?? null
          // COMPAT-030：协议版本同源独立读（不采信被测方的 self-report），桌面运行时的权威事实源
          asarProtocol = reader.readJson('dsh/desktop-runtime.json')?.release?.hostProtocolVersion ?? null
        } catch { asarVersion = null }
      }
      if (asarVersion === null) bad.push('无法独立读取归档内宿主包版本（交叉校验缺证据）')
      else if (report.hostVersion !== asarVersion) bad.push(`hostVersion ${report.hostVersion} ≠ 归档内实测 ${asarVersion}`)
      // 强断言 4：协议版本必须等于归档 `release.hostProtocolVersion` 的**独立读数**（同源交叉校验），
      // 且不低于本插件声明支持的最低协议版本。COMPAT-030 教训：原先钉死字面值 4，宿主升到 5 即红，
      // 但测试真正要守的是「协议号取自 desktop-runtime.json 而不是猜的」——所以改成同源对账。
      if (asarProtocol === null) bad.push('无法独立读取归档内 release.hostProtocolVersion（协议号交叉校验缺证据）')
      else if (report.plane?.hostProtocolVersion !== asarProtocol) {
        bad.push(`plane.hostProtocolVersion ${report.plane?.hostProtocolVersion} ≠ 归档内实测 ${asarProtocol}`)
      }
      if (typeof report.plane?.hostProtocolVersion === 'number' && report.plane.hostProtocolVersion < 4) {
        bad.push(`plane.hostProtocolVersion ${report.plane.hostProtocolVersion} < 4（低于插件声明支持的最低协议）`)
      }
      if (!String(report.plane?.asarPath ?? '').endsWith('app.asar')) bad.push(`plane.asarPath ${report.plane?.asarPath} 不以 app.asar 结尾`)
      if (!['OK', 'PLANE_MISMATCH'].includes(report.plane?.verdict)) bad.push(`plane.verdict ${report.plane?.verdict} ∉ OK/PLANE_MISMATCH`)
      if (report.confidence !== 'desktop') bad.push(`confidence ${report.confidence} ≠ desktop（桌面身份平面）`)
      // 强断言 5：解析平面必须披露（行检查用哪个闭包可见）——纯桌面环境的 NOT_RUN 分支除外
      if (report.verdict !== 'NOT_RUN' && report.plane?.resolver === undefined) bad.push('桌面身份平面下未披露解析平面（rows 用哪个闭包必须可见）')
      // 强断言 6：桌面平面必须在台账里（不是靠别的通道蒙出来的 channel）
      if (!(report.plane?.planes ?? []).some((plane) => plane.channel === 'desktop-asar' && plane.usable === true)) {
        bad.push('plane.planes[] 无可用 desktop-asar 平面（台账与身份平面不一致）')
      }
    }
    if (bad.length === 0) {
      ok(report.verdict === 'NOT_RUN'
        ? `COMPAT-024 ① 本机真跑（纯桌面环境：无磁盘闭包 ⇒ NOT_RUN）：generation=${report.generation} hostVersion=${report.hostVersion} plane.channel=${report.plane.channel} errors[0]=${report.errors?.[0]?.code}（身份平面仍是桌面 asar，未退回 npm 全局）`
        : `COMPAT-024 ① 本机真跑：generation=${report.generation} hostVersion=${report.hostVersion}（独立读档核验）plane.channel=${report.plane.channel} hostProtocolVersion=${report.plane.hostProtocolVersion}（旧缺陷 decl-0.2.1/0.2.1-rc.2 已修复）`)
    } else fail('COMPAT-024 ① 本机真跑（桌面平面强断言）', bad.join('；'))
  }
}

{
  // ② asar 头损坏负例 ⇒ ASAR_UNREADABLE fail-closed（造一个 [0:4]≠4 的坏归档 + 一个 <16 字节的截断归档）
  const root = mkdtempSync(join(tmpdir(), 'nv-asar-bad-'))
  const badAsar = join(root, 'app.asar')
  const truncated = join(root, 'short.asar')
  const goodMagicBadPayload = Buffer.alloc(32)
  goodMagicBadPayload.writeUInt32LE(7, 0) // magic ≠ 4
  writeFileSync(badAsar, goodMagicBadPayload)
  writeFileSync(truncated, Buffer.from([4, 0, 0, 0]))
  const bad = []
  try {
    const r1 = run(['--desktop-root', badAsar, '--json'])
    const j1 = tryJson(r1.stdout)
    if (r1.status !== 3) bad.push(`坏头 asar exit ${r1.status} ≠ 3（fail-closed）`)
    if (j1 === null) bad.push('坏头 asar 输出不是 JSON')
    else {
      if (j1.plane?.verdict !== 'PLANE_UNUSABLE') bad.push(`plane.verdict ${j1.plane?.verdict} ≠ PLANE_UNUSABLE`)
      if (!String(j1.reason ?? '').includes('ASAR_UNREADABLE')) bad.push(`reason 未含 ASAR_UNREADABLE：${String(j1.reason).slice(0, 120)}`)
      if (j1.ok !== false) bad.push('ok 必须为 false（损坏不得降级成 PASS）')
    }
    const r2 = run(['--desktop-root', truncated, '--json'])
    const j2 = tryJson(r2.stdout)
    if (r2.status !== 3) bad.push(`截断 asar exit ${r2.status} ≠ 3`)
    if (j2 !== null && !String(j2.reason ?? '').includes('ASAR_UNREADABLE')) bad.push('截断 asar reason 未含 ASAR_UNREADABLE')
    // 直接单元面：parseHeader 的两种拒绝
    const { parseHeader, AsarError, ASAR_UNREADABLE } = await import(pathToFileURL(join(REPO_ROOT, 'lib', 'host-compat', 'asar-reader.mjs')).href)
    for (const [label, buf] of [['magic≠4', goodMagicBadPayload], ['<16 字节', Buffer.from([4, 0, 0, 0])]]) {
      try {
        parseHeader(buf)
        bad.push(`parseHeader(${label}) 未抛错`)
      } catch (error) {
        if (!(error instanceof AsarError) || error.code !== ASAR_UNREADABLE) bad.push(`parseHeader(${label}) 错误码 ${error?.code} ≠ ASAR_UNREADABLE`)
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  if (bad.length === 0) ok('COMPAT-024 ② asar 头损坏负例：magic≠4 / <16 字节 ⇒ ASAR_UNREADABLE ∧ CLI exit 3 + PLANE_UNUSABLE（fail-closed，绝不降级成跳过）')
  else fail('COMPAT-024 ② asar 头损坏负例', bad.join('；'))
}

{
  // ③ 显式 env 不可用负例 ⇒ PLANE_UNUSABLE 且**不落到后续源**（本机 profile 明明可用也不许用）
  const bogus = join(tmpdir(), 'nv-nope-' + Date.now(), 'app.asar', 'dsh', 'node_modules', '@deepseek-ai', 'dsh')
  const result = run(['--json'], { DSH_INSTALL_DIR: bogus })
  const report = tryJson(result.stdout)
  const bad = []
  if (result.status !== 3) bad.push(`exit ${result.status} ≠ 3（显式不可用 ⇒ NOT_RUN，不是 0）`)
  if (report === null) bad.push('输出不是 JSON')
  else {
    if (report.plane?.verdict !== 'PLANE_UNUSABLE') bad.push(`plane.verdict ${report.plane?.verdict} ≠ PLANE_UNUSABLE`)
    if (report.verdict !== 'NOT_RUN' || report.ok !== false) bad.push('未按 NOT_RUN 披露')
    const planes = report.plane?.planes ?? []
    if (planes.length !== 1) bad.push(`planes ${planes.length} ≠ 1（显式不可用必须就地停止，不得继续解析后续源）`)
    if (planes.some((plane) => plane.channel === 'profile-resolve')) bad.push('显式不可用后仍产出了 profile-resolve 平面（静默落到后续源）')
    if (!String(report.reason ?? '').includes('不落到后续源')) bad.push('reason 未声明「不落到后续源」')
  }
  if (bad.length === 0) ok('COMPAT-024 ③ 显式 env 不可用：DSH_INSTALL_DIR 指向不存在的 asar ⇒ exit 3 + PLANE_UNUSABLE ∧ planes 恰 1（不落到后续源）')
  else fail('COMPAT-024 ③ 显式 env 不可用', bad.join('；'))
}

{
  // ④ PLANE_MISMATCH 负例：--global-root 注入不同代际的安装锚点 ⇒ 必须显式报告，不得静默取首项
  const profileDir = mkdtempSync(join(tmpdir(), 'nv-c024-profile-'))
  const globalDir = mkdtempSync(join(tmpdir(), 'nv-c024-global-'))
  const bad = []
  try {
    cpSync(join(FIXTURES, 'decl-0.2.2', 'node_modules'), join(profileDir, 'node_modules'), { recursive: true })
    cpSync(join(FIXTURES, 'legacy-0.1', 'node_modules', '@deepseek-ai'), join(globalDir, '@deepseek-ai'), { recursive: true })
    const baseArgs = ['--profile', profileDir, '--global-root', globalDir,
      '--patch', join(FIXTURES, 'decl-0.2.2', 'rows.patch.yml'),
      '--legacy', join(FIXTURES, 'decl-0.2.2', 'rows.legacy.yml')]
    const mixed = run([...baseArgs, '--json'], DESKTOP_ENV_OFF)
    const report = tryJson(mixed.stdout)
    if (report === null) bad.push('输出不是 JSON')
    else {
      if (report.plane?.verdict !== 'PLANE_MISMATCH') bad.push(`plane.verdict ${report.plane?.verdict} ≠ PLANE_MISMATCH`)
      const generations = new Set((report.plane?.planes ?? []).map((plane) => plane.generation))
      if (generations.size < 2) bad.push(`planes 代际集合 ${JSON.stringify([...generations])} 少于 2 个（交叉校验未生效）`)
      if (!String(report.plane?.reason ?? '').includes('不作静默取首项')) bad.push('plane.reason 未声明「不作静默取首项」')
      if (report.plane?.secondary?.generation !== 'legacy-0.1') bad.push(`secondary ${report.plane?.secondary?.generation} ≠ legacy-0.1（对照平面必须披露注入代际）`)
    }
    const strict = run([...baseArgs, '--strict', '--json'], DESKTOP_ENV_OFF)
    const strictReport = tryJson(strict.stdout)
    if (strict.status !== 1) bad.push(`--strict exit ${strict.status} ≠ 1`)
    if (strictReport === null || !strictReport.errors.some((e) => e.code === 'STRICT_PLANE_MISMATCH')) bad.push('--strict 未判 STRICT_PLANE_MISMATCH')
  } finally {
    rmSync(profileDir, { recursive: true, force: true })
    rmSync(globalDir, { recursive: true, force: true })
  }
  if (bad.length === 0) ok('COMPAT-024 ④ PLANE_MISMATCH 负例：--global-root 注入 legacy-0.1 锚点 ⇒ plane.verdict=PLANE_MISMATCH ∧ planes 含 ≥2 代际 ∧ --strict 判 STRICT_PLANE_MISMATCH')
  else fail('COMPAT-024 ④ PLANE_MISMATCH 负例', bad.join('；'))
}

{
  // ⑤ 桌面根不存在 ⇒ 优雅降级（不崩、无异常栈、如实标注 PLANE_UNUSABLE）
  const missingRoot = join(tmpdir(), 'nv-c024-missing-' + Date.now())
  const result = run(['--desktop-root', missingRoot, '--json'])
  const report = tryJson(result.stdout)
  const bad = []
  if (result.status !== 3) bad.push(`exit ${result.status} ≠ 3`)
  if (report === null) bad.push('输出不是 JSON（崩溃？）')
  else {
    if (report.plane?.verdict !== 'PLANE_UNUSABLE') bad.push(`plane.verdict ${report.plane?.verdict} ≠ PLANE_UNUSABLE`)
    if (report.plane?.desktopRootOverride !== true) bad.push('plane.desktopRootOverride 未披露（注入必须可审计）')
    if (!String(report.plane?.reason ?? '').includes('resources/app.asar')) bad.push('reason 未说明缺 resources/app.asar')
    if (report.ok !== false) bad.push('ok 必须为 false')
  }
  if (/at .*\.mjs:\d+:\d+/.test(result.stderr)) bad.push('stderr 出现异常栈（应优雅降级而非崩溃）')
  if (bad.length === 0) ok('COMPAT-024 ⑤ 桌面根不存在：--desktop-root 指向缺失目录 ⇒ exit 3 + PLANE_UNUSABLE ∧ desktopRootOverride 披露 ∧ 无异常栈')
  else fail('COMPAT-024 ⑤ 桌面根不存在', bad.join('；'))
}

{
  // ⑥ process-ancestor 隐式源：execPath 旁**存在但损坏**的 asar ⇒ 不得静默跳过（COMPAT-024 R1 P1-2）
  // 旧行为：丢弃 detail、probeLog 只写 ppid 固定文案 ⇒ 落到 npm 全局平面并判 OK（fail-open）。
  const appRoot = mkdtempSync(join(tmpdir(), 'nv-c024-app-'))
  const bad = []
  try {
    mkdirSync(join(appRoot, 'resources'), { recursive: true })
    const corrupt = Buffer.alloc(32)
    corrupt.writeUInt32LE(7, 0) // magic ≠ 4 ⇒ ASAR_UNREADABLE
    writeFileSync(join(appRoot, 'resources', 'app.asar'), corrupt)
    // 显式点全部清空，只留 process-ancestor 源（DSH_NODE_EXECUTABLE 指向伪桌面应用）
    const result = run(['--json'], {
      DSH_INSTALL_DIR: '', DSH_DESKTOP_APP_DIR: '', DSH_HARNESS_NODE_MODULES: '', DSH_PROFILE_DIR: '',
      DSH_NODE_EXECUTABLE: join(appRoot, 'FakeApp.exe'),
    })
    const report = tryJson(result.stdout)
    if (result.status !== 3) bad.push(`exit ${result.status} ≠ 3（隐式源损坏也必须 fail-closed）`)
    if (report === null) bad.push('输出不是 JSON')
    else {
      if (report.plane?.verdict !== 'PLANE_UNUSABLE') bad.push(`plane.verdict ${report.plane?.verdict} ≠ PLANE_UNUSABLE（不得判 OK）`)
      if (!String(report.reason ?? '').includes('ASAR_UNREADABLE')) bad.push(`reason 未含 ASAR_UNREADABLE：${String(report.reason).slice(0, 120)}`)
      const status = (report.plane?.sourceStatus ?? []).find((entry) => entry.source === 'process-ancestor' && entry.status === 'unusable')
      if (status === undefined) bad.push('sourceStatus 缺 process-ancestor/unusable 条目（detail 被丢弃）')
      else if (!String(status.reason ?? '').includes('ASAR_UNREADABLE')) bad.push('sourceStatus.reason 未含 ASAR_UNREADABLE')
      if ((report.plane?.planes ?? []).length !== 1) bad.push(`planes ${(report.plane?.planes ?? []).length} ≠ 1（损坏即就地停止，不落到 npm 全局）`)
      if ((report.plane?.planes ?? []).some((plane) => plane.channel === 'profile-resolve')) bad.push('损坏后仍产出 profile-resolve 平面（静默落到后续源）')
    }
  } finally {
    rmSync(appRoot, { recursive: true, force: true })
  }
  if (bad.length === 0) ok('COMPAT-024 ⑥ process-ancestor 隐式源：execPath 旁 asar 存在但头损坏 ⇒ exit 3 + PLANE_UNUSABLE ∧ reason/sourceStatus 均含 ASAR_UNREADABLE ∧ 不落到 npm 全局（fail-closed，非跳过）')
  else fail('COMPAT-024 ⑥ process-ancestor 损坏 asar', bad.join('；'))
}

{
  // ⑦ asar-reader 纯函数面：link 链 / 环 / 跳数上限（COMPAT-024 R1 P3-6；Reviewer 曾手工验证）
  const root = mkdtempSync(join(tmpdir(), 'nv-c024-asar-'))
  const bad = []
  /** 造一个最小合法 asar：header + json + 4 字节对齐填充 + content（content_base = 16 + padded）。 */
  const buildAsar = (indexObject, content) => {
    const json = Buffer.from(JSON.stringify(indexObject), 'utf8')
    const padded = Math.ceil(json.length / 4) * 4
    const payloadSize = 8 + padded
    const header = Buffer.alloc(16)
    header.writeUInt32LE(4, 0)
    header.writeUInt32LE(payloadSize, 4)
    header.writeUInt32LE(payloadSize - 4, 8)
    header.writeUInt32LE(json.length, 12)
    return Buffer.concat([header, json, Buffer.alloc(padded - json.length), content])
  }
  try {
    const { AsarReader, parseHeader, ASAR_UNREADABLE, MAX_LINK_HOPS } = await import(pathToFileURL(join(REPO_ROOT, 'lib', 'host-compat', 'asar-reader.mjs')).href)
    // ① link 链 a→b→c 解析到真实条目
    const chainPath = join(root, 'chain.asar')
    writeFileSync(chainPath, buildAsar({ files: { a: { link: 'b' }, b: { link: 'c' }, c: { size: 2, offset: '0' } } }, Buffer.from('hi')))
    const chain = new AsarReader(chainPath)
    const resolved = chain.resolve('a')
    if (resolved.linkChain.join('>') !== 'a>b>c') bad.push(`linkChain ${JSON.stringify(resolved.linkChain)} ≠ a>b>c`)
    if (chain.readFile('a') !== 'hi') bad.push(`readFile(a) ${JSON.stringify(chain.readFile('a'))} ≠ "hi"（link 未跟随到内容）`)
    if (chain.has('nope') !== false) bad.push('has(缺失) 应为 false')
    if (chain.readFile('nope') !== null) bad.push('readFile(缺失) 应为 null')
    if (chain.entryCount() !== 3) bad.push(`entryCount ${chain.entryCount()} ≠ 3`)
    // ② 环 ⇒ ASAR_UNREADABLE（不是静默 null / 死循环）
    const loopPath = join(root, 'loop.asar')
    writeFileSync(loopPath, buildAsar({ files: { loop1: { link: 'loop2' }, loop2: { link: 'loop1' } } }, Buffer.alloc(0)))
    const loop = new AsarReader(loopPath)
    try {
      loop.resolve('loop1')
      bad.push('link 环未抛错（应 ASAR_UNREADABLE）')
    } catch (error) {
      if (error?.code !== ASAR_UNREADABLE) bad.push(`link 环错误码 ${error?.code} ≠ ASAR_UNREADABLE`)
    }
    // ③ 跳数上限：8 跳通过 / 9 跳拒绝
    const makeChain = (links) => {
      const files = {}
      for (let i = 0; i < links; i += 1) files[`h${i}`] = { link: `h${i + 1}` }
      files[`h${links}`] = { size: 1, offset: '0' }
      return { files }
    }
    const okPath = join(root, 'hops8.asar')
    writeFileSync(okPath, buildAsar(makeChain(MAX_LINK_HOPS), Buffer.from('x')))
    const okReader = new AsarReader(okPath)
    try {
      if (okReader.readFile('h0') !== 'x') bad.push(`${MAX_LINK_HOPS} 跳未解析到内容`)
    } catch (error) {
      bad.push(`${MAX_LINK_HOPS} 跳应通过，实抛 ${error?.code}`)
    }
    const tooDeepPath = join(root, 'hops9.asar')
    writeFileSync(tooDeepPath, buildAsar(makeChain(MAX_LINK_HOPS + 1), Buffer.from('x')))
    try {
      new AsarReader(tooDeepPath).resolve('h0')
      bad.push(`${MAX_LINK_HOPS + 1} 跳未抛错（应拒绝）`)
    } catch (error) {
      if (error?.code !== ASAR_UNREADABLE) bad.push(`${MAX_LINK_HOPS + 1} 跳错误码 ${error?.code} ≠ ASAR_UNREADABLE`)
    }
    // ④ 头公式：content_base = 8 + payload_size，且 padding = content_base − (16 + json_size)
    const head = parseHeader(readFileSync(chainPath).subarray(0, 16))
    if (head.contentBase !== 8 + head.payloadSize) bad.push(`contentBase ${head.contentBase} ≠ 8 + payloadSize ${head.payloadSize}`)
    if (head.padding !== head.contentBase - (16 + head.jsonSize)) bad.push('padding 口径与 content_base 不一致')
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  if (bad.length === 0) ok('COMPAT-024 ⑦ asar-reader 纯函数面：link 链 a→b→c 解析/读内容 ∧ 环 ⇒ ASAR_UNREADABLE ∧ 8 跳通过/9 跳拒绝 ∧ content_base = 8+payload_size（padding 自洽）')
  else fail('COMPAT-024 ⑦ asar-reader 纯函数面', bad.join('；'))
}

{
  // ⑧ 纯桌面环境（无磁盘闭包）⇒ 整体 NOT_RUN + 专用码，不得渲染成 43 行 MODULE_NOT_FOUND 假 FAIL
  // （COMPAT-024 R1 P2-1）。前提 = 本机有可用桌面 asar；无桌面环境显式 SKIP。
  const installDir = (process.env.DSH_INSTALL_DIR ?? '').trim()
  const asarMatch = /^(.*?\.asar)[\\/]/.exec(installDir)
  const desktopAsar = asarMatch === null ? null : asarMatch[1]
  if (desktopAsar === null || !existsSync(desktopAsar)) {
    skip('COMPAT-024 ⑧ 纯桌面环境 NOT_RUN', '本机无可用桌面 asar（$DSH_INSTALL_DIR 不含现存 .asar）——跳过，SKIP ≠ PASS')
  } else {
    const emptyHome = mkdtempSync(join(tmpdir(), 'nv-c024-pure-'))
    const bad = []
    try {
      // PATH 清空 ⇒ npm root -g 不可得、无 dsh 垫片；profile 全空 ⇒ 只剩桌面 asar 身份平面
      const result = run(['--json'], {
        DSH_HOME: emptyHome, DSH_PROFILE_DIR: '', DSH_DESKTOP_APP_DIR: '', DSH_HARNESS_NODE_MODULES: '',
        DSH_NODE_EXECUTABLE: '', PATH: '', DSH_INSTALL_DIR: installDir,
      })
      const report = tryJson(result.stdout)
      if (result.status !== 3) bad.push(`exit ${result.status} ≠ 3（闭包不可达 ⇒ NOT_RUN，不是 FAIL）`)
      if (report === null) bad.push('输出不是 JSON')
      else {
        if (report.verdict !== 'NOT_RUN' || report.ok !== false) bad.push(`verdict ${report.verdict}/ok ${report.ok} ≠ NOT_RUN/false`)
        if (report.errors?.[0]?.code !== 'PLANE_CLOSURE_UNRESOLVED') bad.push(`errors[0].code ${report.errors?.[0]?.code} ≠ PLANE_CLOSURE_UNRESOLVED`)
        if (report.plane?.channel !== 'desktop-asar') bad.push(`plane.channel ${report.plane?.channel} ≠ desktop-asar`)
        if (report.plane?.resolver !== undefined) bad.push('resolver 应为空（无磁盘闭包）')
        if ((report.summary?.fail ?? -1) !== 0) bad.push(`summary.fail ${report.summary?.fail} ≠ 0（不得产出假 FAIL）`)
        if ((report.rows ?? []).length !== 0) bad.push(`rows ${(report.rows ?? []).length} ≠ 0（NOT_RUN 不逐行渲染）`)
        if (!String(report.reason ?? '').includes('不解包')) bad.push('reason 未说明「只读识别、不解包」的能力边界')
      }
    } finally {
      rmSync(emptyHome, { recursive: true, force: true })
    }
    if (bad.length === 0) ok('COMPAT-024 ⑧ 纯桌面环境（无磁盘闭包）：exit 3 + NOT_RUN ∧ errors[0]=PLANE_CLOSURE_UNRESOLVED ∧ summary.fail=0 ∧ rows=0（不再渲染 43 行 MODULE_NOT_FOUND 假 FAIL）')
    else fail('COMPAT-024 ⑧ 纯桌面环境 NOT_RUN', bad.join('；'))
  }
}

{
  // COMPAT-026 ①（VERSION_BEYOND_EVIDENCE）判别力：宿主版本**在同代际区间内**前进（0.3.0 → 0.3.1）
  // 时，detectGeneration 仍判 decl-0.3.0、六面证据仍 verified ⇒ 门禁照旧全绿，但证据其实是 0.3.0-rc.2
  // 采的样。旧口径下这是**完全静默**的假绿（升级后最危险形态）；本用例钉住新判据：
  // 非 strict 披露 evidenceStaleness + 仍 exit 0；--strict 升红 STRICT_VERSION_BEYOND_EVIDENCE。
  // 变异验证（已做）：把判据里的 `newer` 恒置 false 后本用例必红——判别力成立。
  const profileDir = mkdtempSync(join(tmpdir(), 'nv-stale-' + Date.now() + '-'))
  const bad = []
  try {
    cpSync(join(FIXTURES, 'decl-0.3.0', 'node_modules'), join(profileDir, 'node_modules'), { recursive: true })
    // 只在同代际区间内抬版本（0.3.1 仍 < 0.4.0 上界 ⇒ 仍判 decl-0.3.0）
    const dshPkgPath = join(profileDir, 'node_modules', '@deepseek-ai', 'dsh', 'package.json')
    const dshPkg = JSON.parse(readFileSync(dshPkgPath, 'utf8'))
    dshPkg.version = '0.3.1'
    writeFileSync(dshPkgPath, JSON.stringify(dshPkg, null, 2) + '\n')
    // 真平面模式要求入口可解析：补齐空 CJS 入口（schema 落 NO_SCHEMA，不引入其它 FAIL）
    for (const pkgName of ['dsh-tool-subagent-control', 'dsh-workflow-ptc']) {
      mkdirSync(join(profileDir, 'node_modules', '@deepseek-ai', pkgName, 'lib'), { recursive: true })
      writeFileSync(join(profileDir, 'node_modules', '@deepseek-ai', pkgName, 'lib', 'index.js'), 'module.exports = {}\n')
    }
    const baseArgs = ['--profile', profileDir,
      '--patch', join(FIXTURES, 'decl-0.3.0', 'rows.patch.yml'),
      '--legacy', join(FIXTURES, 'decl-0.3.0', 'rows.legacy.yml')]
    const loose = run([...baseArgs, '--json'], DESKTOP_ENV_OFF)
    const report = tryJson(loose.stdout)
    if (loose.status !== 0) bad.push(`非 strict exit ${loose.status} ≠ 0（stale 是警告不是失败）`)
    if (report === null) bad.push('输出不是 JSON')
    else {
      if (report.generation !== 'decl-0.3.0') bad.push(`generation ${report.generation} ≠ decl-0.3.0（0.3.1 仍在 [0.3.0,0.4.0) 区间内）`)
      if (report.evidenceStaleness?.code !== 'VERSION_BEYOND_EVIDENCE') bad.push('evidenceStaleness.code ≠ VERSION_BEYOND_EVIDENCE（升级后假绿未被告警）')
      if (report.evidenceStaleness?.hostVersion !== '0.3.1') bad.push(`evidenceStaleness.hostVersion ${report.evidenceStaleness?.hostVersion} ≠ 0.3.1`)
      if (report.evidenceStaleness?.representativeVersion !== '0.3.0-rc.2') bad.push(`representativeVersion ${report.evidenceStaleness?.representativeVersion} ≠ 0.3.0-rc.2`)
    }
    const strict = run([...baseArgs, '--strict', '--json'], DESKTOP_ENV_OFF)
    const strictReport = tryJson(strict.stdout)
    if (strict.status !== 1) bad.push(`--strict exit ${strict.status} ≠ 1`)
    if (strictReport === null || !(strictReport.errors ?? []).some((e) => e.code === 'STRICT_VERSION_BEYOND_EVIDENCE')) {
      bad.push('--strict 未判 STRICT_VERSION_BEYOND_EVIDENCE')
    }
  } finally {
    rmSync(profileDir, { recursive: true, force: true })
  }
  if (bad.length === 0) ok('COMPAT-026 ① 证据滞后判据：宿主 0.3.1（同代际区间内前进）⇒ generation 仍 decl-0.3.0 ∧ 非 strict 披露 evidenceStaleness=VERSION_BEYOND_EVIDENCE（exit 0）∧ --strict 升红 STRICT_VERSION_BEYOND_EVIDENCE')
  else fail('COMPAT-026 ① 证据滞后判据（VERSION_BEYOND_EVIDENCE）', bad.join('；'))
}

if (skipped > 0) console.log(`\nPREFLIGHT SKIPPED (${skipped})（SKIP ≠ PASS：环境不具备前提，未做断言）`)
console.log(`\nPREFLIGHT TEST ${failed === 0 ? 'PASSED' : 'FAILED'} (${passed})`)
process.exit(failed === 0 ? 0 : 1)
