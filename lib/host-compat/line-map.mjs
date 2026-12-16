/**
 * 契约行号的「提交时 → 工作树」映射（COMPAT-032 增量二）。
 *
 * ## 为什么不是内容指纹
 *
 * 增量一试图用「symbol 里的候选 token 在文件内唯一定位」来猜落点。实测失败：
 * 候选提取出来的东西常常**只出现一次，但那一次根本不是原来那一处**——client.js 里
 * 2.12 的候选唯一落在 L2300（真值 L7656，偏 −5356 行）、2.14 偏 +19、3.8 偏 +49。
 * 更糟的是把中文散文当候选时，11/22 项会命中注释里的描述词。
 *
 * 根因不是候选太弱，而是**「唯一出现」不等于「就是原来那一处」**，这条推理本身不成立。
 *
 * ## 正确的事实源
 *
 * 契约里的 `file:line` 描述的是**已提交文件**的行号。那么「这个行号在工作树里现在是第几行」
 * 这个问题，版本控制本来就有精确答案：`git diff` 的 hunk 就是行号的映射表。
 * 纯插入 ⇒ 位移可精确算出；该行被删除或改写 ⇒ 映射不存在（构造已变，必须判红）。
 * 没有任何猜测，也不会出现「唯一但错位」的假落点。
 *
 * 实测（COMPAT-032 增量二）：`lib/client.js` 前插 40 行 ⇒ 28/28 条契约全部映射到 +40，
 * 零歧义；把 2.2 的 `require('react')` 改写 ⇒ 该条映射为 `null` 并判红。
 *
 * ## 边界
 *
 * - 文件干净（无 hunk）⇒ 恒等映射，此时行为与「按声明行号核内容」完全一致。
 * - git 不可用（非仓库 / 无 git）⇒ `available: false`，调用方必须退回恒等口径并**如实提示**，
 *   不许静默降级成「看起来通过」。
 * - 纯插入 hunk 的 `oldCount === 0`，其 `oldStart` 指插入点**前一行**，因此不会把任何行判成
 *   「已改动」——这是「在区间内部插入几行」不误伤的前提。
 */

import { execFileSync } from 'node:child_process'

/** `git diff -U0` 的 hunk 头 → 结构化区间（纯函数，便于用合成样本自测） */
export function parseHunks(diffText) {
  const hunks = []
  for (const m of String(diffText ?? '').matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    hunks.push({
      oldStart: Number(m[1]),
      oldCount: m[2] === undefined ? 1 : Number(m[2]),
      newStart: Number(m[3]),
      newCount: m[4] === undefined ? 1 : Number(m[4]),
    })
  }
  return hunks
}

/**
 * 把「提交时的行号」映射到工作树。
 * @returns {{ line: number|null, shift: number, changed: boolean }}
 *          `line === null` 表示该行自身被删除或改写（`changed: true`）
 */
export function mapLine(hunks, n) {
  let shift = 0
  for (const h of hunks) {
    // 纯插入（oldCount === 0）：git 的 `oldStart` 是**插入点前一行**，即 `@@ -97,0 +98,5 @@`
    // 表示「在第 97 行之后插入 5 行」——第 97 行本身没有动。因此 `n <= oldStart` 必须 break，
    // 不能累加位移（否则在 L97 下方紧插 5 行会把 97 映射成 102，凭空造出「构造不见了」的假红）。
    if (h.oldCount === 0) {
      if (n <= h.oldStart) break
      shift += h.newCount
      continue
    }
    const oldEnd = h.oldStart + h.oldCount - 1
    if (n < h.oldStart) break
    if (n <= oldEnd) return { line: null, shift, changed: true }
    shift += h.newCount - h.oldCount
  }
  return { line: n + shift, shift, changed: false }
}

/**
 * 取某个文件的 hunk 列表。
 * @returns {{ available: boolean, hunks: Array, note: string }}
 */
export function buildLineMap(file, { cwd = process.cwd() } = {}) {
  try {
    const out = execFileSync('git', ['diff', '-U0', '--no-color', 'HEAD', '--', file], {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    })
    return { available: true, hunks: parseHunks(out), note: '' }
  } catch (err) {
    // 不是仓库 / 没有 git / 文件未跟踪 —— 一律视为「无法映射」，由调用方退回恒等口径
    return { available: false, hunks: [], note: String(err?.message ?? err).split('\n')[0] }
  }
}
