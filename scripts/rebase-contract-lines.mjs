#!/usr/bin/env node
/**
 * 契约行号回写工具（COMPAT-032 增量三，R8 返工版）。
 *
 * ## 为什么需要它
 *
 * 契约 `items[].line` 描述的是**已提交文件**的行号（口径见 `lib/host-compat/line-map.mjs`）。
 * 一旦某次提交在文件里插入/删除行，**它后面所有条目的行号就同时过期**——不是「等下次改到它再说」，
 * 而是当轮就该回写，否则 `verify-contract-anchors` / `smoke` 的 F5d 会在一片红里指向错误的条目
 * （COMPAT-031 实测：插入 +115 行后，2.3 / 2.10 / 2.11 / 2.13 / 3.7 五个条目全部指到 115 行之前）。
 *
 * ## 口径
 *
 * - `--rev`：契约当前描述的是哪个版本（默认 `HEAD`——此时工作树干净，映射恒等，等于自检）。
 *   基版不是 HEAD 时工具会打印警告：**同一基版只可用一次**，重复使用会二次位移（幂等性无法从内容推断）。
 * - 用 `git diff -U0 <rev> -- <file>` 的 hunk 当行号映射表（与门禁同一事实源，不猜内容）。
 * - `--skip`：已经手工回写到新位置的条目（避免二次位移），逗号分隔。**仅对本次基版有效，换基版必须重算**。
 * - 映射结果为 `null`（该行自己被删/改写）⇒ **该条整条不写**（不是部分写），报告出来并以非零码退出。
 * - 目标区间里找不到该条 `symbol` 的候选 token ⇒ 同样视为**映射可疑**（典型成因：重复使用旧 `--rev`），
 *   该条整条不写并退 2。
 * - 默认 dry-run，只有 `--write` 才落盘；**任一条失败则一个字节都不写**（全有或全无）。
 *
 * ## 测试
 *
 * 行为级 fixture 见 `test/rebase-contract-lines.test.mjs`（纯插入 / 单段 null / mixed-null / skip / 重复基版）。
 */

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { mapLine, parseHunks } from '../lib/host-compat/line-map.mjs'

const SCRIPT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const args = process.argv.slice(2)
const opt = (name, fallback = null) => {
  const i = args.indexOf('--' + name)
  return i >= 0 && i + 1 < args.length ? args[i + 1] : fallback
}
const rev = opt('rev', 'HEAD')
const skip = new Set(String(opt('skip', '')).split(',').map((s) => s.trim()).filter(Boolean))
const write = args.includes('--write')
const ROOT = resolve(String(opt('cwd', SCRIPT_ROOT)))
const CONTRACT = opt('contract', 'lib/host-contract.mjs')

/** 通用词表：这些词出现在任何位置都不构成「映射对了」的证据 */
const GENERIC = new Set(['const', 'function', 'return', 'this', 'true', 'false', 'null', 'undefined', 'window', 'document', 'string', 'number', 'object', 'apply', 'props', 'value', 'label', 'class', 'style', 'async', 'await'])

function candidates(symbol) {
  const words = String(symbol ?? '').match(/[A-Za-z_$][A-Za-z0-9_$]{3,}/g) ?? []
  return [...new Set(words.filter((w) => !GENERIC.has(w) && !GENERIC.has(w.toLowerCase())))].slice(0, 8)
}

const hunkCache = new Map()
const fileCache = new Map()
function hunksFor(file) {
  if (!hunkCache.has(file)) {
    try {
      const out = execFileSync('git', ['diff', '-U0', '--no-color', rev, '--', file], {
        cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
      })
      hunkCache.set(file, parseHunks(out))
    } catch {
      hunkCache.set(file, null)
    }
  }
  return hunkCache.get(file)
}
function linesOf(file) {
  if (!fileCache.has(file)) {
    try { fileCache.set(file, readFileSync(resolve(ROOT, file), 'utf8').split('\n')) } catch { fileCache.set(file, null) }
  }
  return fileCache.get(file)
}

const TOKEN = /L(\d+)(?:-L(\d+))?/g

/** 纯计算：返回该条的新 line 串，或 { error }。不写任何东西。 */
function planItem(item, hunks) {
  const spans = []
  const segments = [...item.line.matchAll(TOKEN)]
  if (segments.length === 0) return { skip: true }
  for (const m of segments) {
    const a = Number(m[1])
    const b = m[2] === undefined ? null : Number(m[2])
    const s = mapLine(hunks, a)
    const e = b === null ? s : mapLine(hunks, b)
    if (s.line === null || e.line === null) return { error: 'declared line was deleted/rewritten: ' + m[0] }
    spans.push({ raw: m[0], from: [a, b], to: [s.line, e.line], shift: s.shift })
  }
  let out = item.line
  for (const span of spans) {
    const replacement = span.from[1] === null ? 'L' + span.to[0] : 'L' + span.to[0] + '-L' + span.to[1]
    out = out.replace(span.raw, replacement)
  }
  if (out === item.line) return { unchanged: true, line: out }
  // 幂等性/基版守卫：映射后的区间里必须能找到 symbol 的候选 token
  const fileLines = linesOf(item.file)
  if (fileLines === null) return { error: 'cannot read target file ' + item.file }
  const end = Math.max(...spans.map((sp) => sp.to[1]))
  const start = Math.min(...spans.map((sp) => sp.to[0]))
  const slice = fileLines.slice(Math.max(0, start - 1), end).join('\n')
  const cands = candidates(item.symbol)
  if (cands.length > 0 && !cands.some((c) => slice.includes(c))) {
    return { error: 'mapped range L' + start + '-L' + end + ' has no symbol candidate (already rebased? wrong --rev?)' }
  }
  return { line: out, moved: out !== item.line }
}

async function main() {
  const { hostContract } = await import(pathToFileURL(resolve(ROOT, CONTRACT)).href)
  let source = readFileSync(resolve(ROOT, CONTRACT), 'utf8')

  const report = []
  const failures = []
  const plans = []

  if (rev !== 'HEAD') console.log('# 注意：基版 = ' + rev + '（非 HEAD）。同一基版只可用一次，重复使用会二次位移。\n')

  for (const item of hostContract.items ?? []) {
    if (!item.line || typeof item.line !== 'string') continue
    if (skip.has(String(item.item))) { report.push('= ' + item.item + ' skipped (--skip)'); continue }
    const hunks = hunksFor(item.file)
    if (hunks === null) { failures.push({ item: item.item, why: 'git diff 不可用（' + item.file + '）' }); continue }
    if (hunks.length === 0) continue
    const plan = planItem(item, hunks)
    if (plan.error) { failures.push({ item: item.item, why: plan.error }); continue }
    if (!plan.moved) continue
    plans.push({ item, line: plan.line })
    report.push('~ ' + item.item + ' [' + item.file + ']\n    ' + item.line + '\n -> ' + plan.line)
  }

  for (const row of report) console.log(row)
  for (const f of failures) console.log('! ' + f.item + ' ' + f.why)

  if (failures.length > 0) {
    for (const f of failures) void f
    if (plans.length > 0) console.log('\nREFUSED: ' + plans.length + ' 条可映射，但有 ' + failures.length + ' 条未解决 ⇒ 一个字节都不写（全有或全无）')
    else console.log('\nNO CHANGE')
    return 2
  }

  if (plans.length === 0) { console.log('\nNO CHANGE'); return 0 }

  if (!write) { console.log('\ndry-run: ' + plans.length + ' item(s) would change (add --write)'); return 0 }

  for (const { item, line } of plans) {
    const before = "line: '" + item.line + "'"
    if (!source.includes(before)) { console.log('! ' + item.item + ' 契约源码里找不到该 line 字段，中止（未写入）'); return 2 }
    source = source.replace(before, "line: '" + line + "'")
  }
  writeFileSync(resolve(ROOT, CONTRACT), source, 'utf8')
  console.log('\nwritten: ' + CONTRACT + ' (' + plans.length + ' item(s))')
  return 0
}

process.exitCode = await main()
