#!/usr/bin/env node
/**
 * 验收命令包装器（COMPAT-031 / 治理 loop 的「整段 stdout 精确匹配」口径）。
 *
 * 治理侧 `command_observation_passes()` 要求**完整 stdout** 等于声明的期望串（只容忍行尾换行）。
 * 而 `node test/smoke.mjs` 会打印数百行 `ok ...`，直接当 `--check-command` 永远不可能匹配。
 *
 * 本包装器：跑 smoke → 只把**末行汇总**打到 stdout → 用 smoke 的退出码退出。
 * 于是「期望输出 = `SMOKE DONE: <n> passed, 0 failed`」既精确又保真：
 * 任何一条断言失败都会让末行的 `0 failed` 变化，判定随之转红。
 *
 * 用法：node scripts/acceptance-smoke.mjs
 */

import { execFileSync } from 'node:child_process'

let out = ''
let code = 0
try {
  out = execFileSync(process.execPath, ['test/smoke.mjs'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
} catch (err) {
  out = String(err?.stdout ?? '')
  code = typeof err?.status === 'number' ? err.status : 1
}

const summary = out.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('SMOKE DONE:')).pop()
process.stdout.write((summary ?? 'SMOKE DONE: (no summary line)') + '\n')
process.exit(code === 0 && summary?.endsWith('0 failed') ? 0 : (code || 1))
