#!/usr/bin/env node
/**
 * `scripts/rebase-contract-lines.mjs` 的行为级测试（P-04 看护；COMPAT-032 增量三 R8 返工）。
 *
 * 在临时 git 仓库里造一个小契约 + 目标文件，覆盖五个场景：
 *   1. 纯插入 ⇒ 声明行号按 hunk 位移，且写入后内容命中；
 *   2. 单段 null（该行被改写）⇒ 该条不写、退出码 2、**文件字节未变**；
 *   3. mixed-null（多段条目里一段被删、另一段仍可映射）⇒ **整条不写**（R8 P1：不得部分写）；
 *   4. `--skip` ⇒ 被跳过的条目不写，其余照写；
 *   5. 重复使用同一 `--rev` ⇒ 映射后的区间找不到 symbol 候选 ⇒ 拒绝写入（幂等性守卫）。
 *
 * 运行：node test/rebase-contract-lines.test.mjs（打印 `REBASE TEST PASSED (n)`，失败退出 1）
 */

import { execFileSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const TOOL = resolve(ROOT, 'scripts/rebase-contract-lines.mjs')

let passed = 0
const failures = []
function check(name, ok, detail = '') {
  if (ok) { passed += 1; console.log('  ok  ' + name) } else { failures.push(name + (detail ? ' :: ' + detail : '')); console.log('  FAIL ' + name + (detail ? ' :: ' + detail : '')) }
}

const git = (dir, ...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
function runTool(args) {
  try {
    const stdout = execFileSync(process.execPath, [TOOL, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return { code: 0, stdout }
  } catch (err) {
    return { code: typeof err.status === 'number' ? err.status : 1, stdout: String(err.stdout ?? ''), stderr: String(err.stderr ?? '') }
  }
}

/** 造一个干净仓库：target.js 有 60 行，契约里三条：单行、范围、多段（用于 mixed-null） */
function makeRepo() {
  const dir = mkdtempSync(join(tmpdir(), 'rebase-lines-'))
  mkdirSync(join(dir, 'src'), { recursive: true })
  const body = []
  for (let i = 1; i <= 60; i += 1) {
    if (i === 10) body.push('const ALPHA_TOKEN = 1')
    else if (i === 20) body.push('const BETA_TOKEN = 2')
    else if (i === 30) body.push('const GAMMA_TOKEN = 3')
    else if (i === 40) body.push('const DELTA_TOKEN = 4')
    else if (i === 50) body.push('const EPSILON_TOKEN = 5')
    else body.push('// filler ' + i)
  }
  writeFileSync(join(dir, 'src', 'target.js'), body.join('\n') + '\n', 'utf8')
  const contract = `export const hostContract = {
  items: [
    { item: '1.1', file: 'src/target.js', line: 'L10', symbol: 'ALPHA_TOKEN 构造' },
    { item: '1.2', file: 'src/target.js', line: 'L20-L21', symbol: 'BETA_TOKEN 范围' },
    { item: '1.3', file: 'src/target.js', line: 'L30 / L40', symbol: 'GAMMA_TOKEN 与 DELTA_TOKEN' },
    { item: '1.4', file: 'src/target.js', line: 'L50', symbol: 'EPSILON_TOKEN 构造' }
  ]
}
`
  writeFileSync(join(dir, 'contract.mjs'), contract, 'utf8')
  git(dir, 'init', '-q')
  git(dir, 'config', 'user.email', 't@example.com')
  git(dir, 'config', 'user.name', 't')
  git(dir, 'config', 'core.autocrlf', 'false')
  git(dir, 'add', '-A')
  git(dir, 'commit', '-qm', 'base')
  return dir
}

const tmpDirs = []
try {
  // ── 1. 纯插入：在文件顶部插 5 行 ⇒ 全部 +5
  {
    const dir = makeRepo(); tmpDirs.push(dir)
    const target = join(dir, 'src', 'target.js')
    const orig = readFileSync(target, 'utf8')
    writeFileSync(target, '// head 1\n// head 2\n// head 3\n// head 4\n// head 5\n' + orig, 'utf8')
    const r = runTool(['--cwd', dir, '--contract', 'contract.mjs', '--rev', 'HEAD', '--write'])
    const text = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    check('纯插入：退出码 0', r.code === 0, 'code=' + r.code + ' ' + r.stdout.slice(0, 120))
    check('纯插入：单行条目 +5（L10 → L15）', text.includes("line: 'L15'"))
    check('纯插入：范围条目 +5（L20-L21 → L25-L26）', text.includes("line: 'L25-L26'"))
    check('纯插入：多段条目逐段 +5（L30 / L40 → L35 / L45）', text.includes("line: 'L35 / L45'"))
    check('纯插入：末条也 +5（L50 → L55）', text.includes("line: 'L55'"))
  }

  // ── 2. 单段 null：L10 那一行被改写成别的构造 ⇒ 该条失败、退出 2、契约字节未变
  {
    const dir = makeRepo(); tmpDirs.push(dir)
    const target = join(dir, 'src', 'target.js')
    const lines = readFileSync(target, 'utf8').split('\n')
    lines[9] = 'const RENAMED_TOKEN = 1'
    writeFileSync(target, lines.join('\n'), 'utf8')
    const before = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    const r = runTool(['--cwd', dir, '--contract', 'contract.mjs', '--rev', 'HEAD', '--write'])
    const after = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    check('单段 null：退出码 2', r.code === 2, 'code=' + r.code)
    check('单段 null：契约字节未变（全有或全无）', before === after)
  }

  // ── 3. mixed-null：多段条目 1.3 的 L40 被删、L30 仍可映射 ⇒ 1.3 整条不写（R8 P1）
  {
    const dir = makeRepo(); tmpDirs.push(dir)
    const target = join(dir, 'src', 'target.js')
    const lines = readFileSync(target, 'utf8').split('\n')
    writeFileSync(target, lines.filter((_, i) => i !== 39).join('\n'), 'utf8') // 删掉第 40 行（DELTA_TOKEN）
    const before = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    const r = runTool(['--cwd', dir, '--contract', 'contract.mjs', '--rev', 'HEAD', '--write'])
    const after = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    check('mixed-null：退出码 2', r.code === 2, 'code=' + r.code)
    check('mixed-null：契约字节未变（1.3 不得被部分写入）', before === after, 'changed=' + (before !== after))
  }

  // ── 4. --skip：跳过的条目保持旧值，其余照写
  {
    const dir = makeRepo(); tmpDirs.push(dir)
    const target = join(dir, 'src', 'target.js')
    const orig = readFileSync(target, 'utf8')
    writeFileSync(target, '// head 1\n// head 2\n// head 3\n// head 4\n// head 5\n' + orig, 'utf8')
    const r = runTool(['--cwd', dir, '--contract', 'contract.mjs', '--rev', 'HEAD', '--skip', '1.1,1.3', '--write'])
    const text = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    check('--skip：退出码 0', r.code === 0, 'code=' + r.code)
    check('--skip：1.1 保持原样', text.includes("line: 'L10'"))
    check('--skip：1.3 保持原样', text.includes("line: 'L30 / L40'"))
    check('--skip：未跳过条目照写（1.2 → L25-L26）', text.includes("line: 'L25-L26'"))
  }

  // ── 5. 重复基版：同一 --rev 跑两次 ⇒ 第二次映射到错位区间 ⇒ 拒绝写入（幂等性守卫）
  {
    const dir = makeRepo(); tmpDirs.push(dir)
    const target = join(dir, 'src', 'target.js')
    const orig = readFileSync(target, 'utf8')
    writeFileSync(target, '// head 1\n// head 2\n// head 3\n// head 4\n// head 5\n' + orig, 'utf8')
    const first = runTool(['--cwd', dir, '--contract', 'contract.mjs', '--rev', 'HEAD', '--write'])
    const mid = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    const second = runTool(['--cwd', dir, '--contract', 'contract.mjs', '--rev', 'HEAD', '--write'])
    const after = readFileSync(join(dir, 'contract.mjs'), 'utf8')
    check('重复基版：第一次成功', first.code === 0 && mid.includes("line: 'L15'"))
    check('重复基版：第二次至少不产生新的行号（拒绝或幂等）', second.code !== 0 || after === mid, 'code=' + second.code)
  }
} finally {
  for (const d of tmpDirs) { try { rmSync(d, { recursive: true, force: true }) } catch { /* ignore */ } }
}

if (failures.length > 0) {
  console.log('\nREBASE TEST FAILED (' + failures.length + ')')
  for (const f of failures) console.log('  - ' + f)
  process.exit(1)
}
console.log('\nREBASE TEST PASSED (' + passed + ')')
