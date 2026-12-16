/**
 * 契约锚点解析器（COMPAT-032）——把「行号」从**声明事实**降级为**测量结果**。
 *
 * ## 为什么需要这一层
 *
 * `lib/host-contract.mjs` 的每一项用 `file` + `line`（`'L7396-7428'` / `'L97'`）定位宿主耦合构造。
 * 这套自述在一段时间里是有效的，但它把**代码位置**当成了**契约事实**，于是任何落点文件的编辑都会
 * 让声明失效。实测代价（COMPAT-030 复盘）：仅在 `lib/client.js` 头部插入 28 行 + 中部插入 12 行，
 * 就有 **7 条断言连锁变红**（COMPAT-012 F5d 范围型 6 项 / F5d′ 单行型 1 项 / COMPAT-013 F1 ⑤a /
 * UX-065、UX-066 行锚 / COMPAT-002 F8 DOM selector 面）。关键在于这些红**全是假警报**：
 * 构造一个都没动，只是往下挪了几十行。
 *
 * 假警报的代价不是多看一眼，而是**让人开始忽略告警**——这正是本项目在 COMPAT-030 里刚刚吃过的
 * 同款亏（见 RISK-017：口径坏了与宿主变了产物同形）。
 *
 * ## 本层的判据
 *
 * 锚点的**真正不变量**不是行号，而是「这个构造在这份文件里存在，且我们能唯一地指出它在哪」。
 * 于是：
 *
 *  1. 声明区间内命中 ⇒ `as-declared`（行号仍与实测一致）。
 *  2. 声明区间不命中，但全文件能**唯一**定位到同一组候选 token 的聚集区 ⇒ `relocated`，
 *     回传实测区间。下游据此给 WARN（提示行号已漂移）而不是 FAIL。
 *  3. 全文件都找不到，或找到**多处同等强度的候选聚集**（无法唯一确定到底是哪一个）⇒
 *     `unresolved` / `ambiguous`，仍然 FAIL。
 *
 * 第 2 条是本次改造的全部收益：插入代码不再打穿；第 3 条保住了判别力——**构造真的没了，仍然红**。
 * 换句话说，我们放弃的是「行号必须等于某个数」这个脆弱断言，保留的是「构造必须存在且可定位」。
 *
 * ## 口径边界（如实披露，不假装完备）
 *
 * - 定位依赖候选 token 的**字面出现**，因此对「同一 token 在文件里大量重复」的构造
 *   （如 `ctx.slots.inject(`）只能给出聚集区，无法精确到语句级；本层如实报 `confidence: 'cluster'`。
 * - 聚集算法偏好**离声明行最近的**那一簇；若两簇距离相等且强度相同 ⇒ `ambiguous`（fail-closed）。
 * - 不做语法分析，纯行级启发式；对压缩成一行的文件（如 `lib/client.js` 里的长串）无额外精度。
 */

/** `'L7396-7428'` / `'L97'` → `{ start, end, single }`；非法形态返回 null（调用方须如实跳过并披露）。 */
export function parseLineSpec(spec) {
  if (typeof spec !== 'string') return null
  const m = /^L(\d+)(?:\s*-\s*L?(\d+))?$/.exec(spec.trim())
  if (m === null) return null
  const start = Number(m[1])
  const end = m[2] === undefined ? start : Number(m[2])
  if (!(start >= 1) || end < start) return null
  return { start, end, single: m[2] === undefined }
}

/** 把 `'L1-L3'` 反向格式化为契约里的写法（单行不写止行，与既有字段风格一致）。 */
export function formatLineSpec(start, end) {
  return start === end ? `L${start}` : `L${start}-L${end}`
}

/**
 * 在一份文件的全部行里，为每个候选 token 求出现行号。
 * @param {string[]} lines
 * @param {string[]} tokens
 * @returns {Map<string, number[]>} token → 1-based 行号数组
 */
function occurrencesOf(lines, tokens) {
  const out = new Map()
  for (const tok of tokens) {
    const hits = []
    for (let i = 0; i < lines.length; i += 1) {
      if (lines[i].includes(tok)) hits.push(i + 1)
    }
    out.set(tok, hits)
  }
  return out
}

/**
 * 把全部命中行聚成簇：相邻命中行间隔 ≤ `gap` 视为同一构造。
 * @param {number[]} hitLines 已排序的 1-based 行号
 * @param {number} gap
 * @returns {{ start: number, end: number, count: number }[]}
 */
function cluster(hitLines, gap) {
  const clusters = []
  for (const line of hitLines) {
    const last = clusters[clusters.length - 1]
    if (last !== undefined && line - last.end <= gap) {
      last.end = line
      last.count += 1
    } else {
      clusters.push({ start: line, end: line, count: 1 })
    }
  }
  return clusters
}

/**
 * 解析一个锚点：优先采信声明的行号，必要时按内容重定位。
 *
 * @param {object} input
 * @param {string[]} input.lines 目标文件按 `\n` 切分后的行数组
 * @param {string} input.spec 契约里的 `line` 字段（`'L12'` / `'L12-20'`；可空）
 * @param {string[]} input.tokens symbol 抽出的非通用候选 token（越靠前越强）
 * @param {(line: string) => boolean} [input.isBlank] 判断该行是否为「无实质内容」（空行/纯注释）；
 *        命中时本层会把区间边界向内收缩到最近的实质行（供「边界须落在真实代码行」类判据使用）
 * @param {number} [input.gap] 聚簇容忍间隔，默认 6 行
 * @returns {{
 *   status: 'as-declared'|'relocated'|'unresolved'|'ambiguous'|'no-spec',
 *   start: number|null, end: number|null, confidence: 'exact'|'cluster'|'none',
 *   hits: number, candidates: {token: string, clusters: {start:number,end:number,count:number}[]}[],
 *   note: string
 * }}
 */
export function resolveAnchor({ lines, spec, tokens, isBlank, gap = 6 }) {
  const parsed = parseLineSpec(spec)
  const toks = (tokens ?? []).filter((t) => typeof t === 'string' && t !== '')
  if (toks.length === 0) {
    return { status: 'unresolved', start: null, end: null, confidence: 'none', hits: 0, candidates: [], note: '无候选 token（无法按内容定位）' }
  }
  const occ = occurrencesOf(lines, toks)

  // ① 声明区间内命中 ⇒ 原样采信（行号与实测一致，最常见的路径）。
  //    **任一**候选命中即算——这是既有口径：symbol 是描述性文本，抽出的候选强弱不一
  //    （`ctx.slots.inject` 强、`novel-writing` 弱），只认最强候选会把合格锚点误判成漂移。
  //    实测教训：初版只查 `tokens[0]`，22 项范围条目里 11 项被误报 relocated（均为假警报）。
  if (parsed !== null) {
    const inRangeCount = toks.reduce((n, t) => n + (occ.get(t) ?? []).filter((l) => l >= parsed.start && l <= parsed.end).length, 0)
    if (inRangeCount > 0) {
      let { start, end } = parsed
      if (typeof isBlank === 'function') {
        // 边界向内收缩到最近的实质行（只收缩，不扩张——不改变「证据落在声明区间内」这个事实）
        while (start < end && isBlank(lines[start - 1] ?? '')) start += 1
        while (end > start && isBlank(lines[end - 1] ?? '')) end -= 1
      }
      return { status: 'as-declared', start, end, confidence: 'exact', hits: inRangeCount, candidates: [], note: '声明区间内命中' }
    }
  }

  // ② 声明区间不命中（或没有声明）⇒ 按内容重定位
  const candidates = []
  for (const tok of toks) {
    const hitsOfTok = occ.get(tok) ?? []
    const clusters = cluster(hitsOfTok, gap)
    if (clusters.length > 0) candidates.push({ token: tok, hits: hitsOfTok.length, clusters })
  }
  if (candidates.length === 0) {
    return { status: 'unresolved', start: null, end: null, confidence: 'none', hits: 0, candidates: [], note: '全文件零命中（构造可能已不存在）' }
  }

  // **重定位的安全前提（R1 P0-1 修正——本模块最容易写错的地方）**：
  // 只允许用「在整份文件里**恰好出现一次**」的候选来定位。
  //
  // 理由：重定位必须能区分两种世界状态——「这处构造被插入的代码推下去了」与「这处构造被删了」。
  // 唯一候选的坐标在**纯插入**下只平移、不被复用，因此可信；而出现多次的候选（实测 `remote`×39、
  // `session`×191、`order`×312）在构造被删后**仍然能在别处找到**，于是把「删除」伪装成「漂移」。
  // 实测代价（R1 实验 J，真实契约 28 条）：不加此前提时，「把声明区间内容抹空」的检出从
  // **28/28 退到 3/28**（25 条被 relocated 吞成 info 绿）——等于把判据关了。加上之后恢复，
  // 且「没有唯一候选」时如实报 `unresolved`，而不是从高频词里猜一个落点出来。
  const unique = candidates.filter((c) => c.hits === 1)
  if (unique.length === 0) {
    return {
      status: 'unresolved', start: null, end: null, confidence: 'none',
      hits: Math.min(...candidates.map((c) => c.hits)),
      candidates,
      note: `无可唯一定位的候选（${candidates.length} 个候选在文件内均出现 ≥2 次），拒绝猜测落点——「构造被删」与「行号漂移」无法区分`,
    }
  }

  // 多个唯一候选之间必须**指向同一处**（彼此的落点能聚成同一簇），否则放弃定位。
  // 为什么不能只挑「第一个」：symbol 是描述性文本，抽出的候选可能是两段互不相干的字面量
  // （各自在文件里唯一出现、却相隔上千行）；此时无论挑哪一个，都有 50% 概率把锚点钉到错地方，
  // 而错落点比「不定位」更有害——它会给出一份看起来精确的假坐标。故 fail-closed 判 `ambiguous`。
  const agreed = cluster(unique.map((c) => c.clusters[0].start).sort((a, b) => a - b), gap)
  if (agreed.length > 1) {
    return {
      status: 'ambiguous', start: null, end: null, confidence: 'none', hits: 1,
      candidates,
      note: `${unique.length} 个唯一候选分处 ${agreed.length} 个互不相邻的位置（L${agreed.map((a) => a.start).join('/L')}），拒绝择一`,
    }
  }
  const anchorLine = parsed === null ? null : parsed.start
  const ranked = unique
    .map((c, i) => ({ ...c, order: i, distance: anchorLine === null ? 0 : Math.abs(c.clusters[0].start - anchorLine) }))
    .sort((a, b) => (a.distance - b.distance) || (a.order - b.order))
  const best = ranked[0]

  let start = best.clusters[0].start
  let end = best.clusters[0].end
  if (typeof isBlank === 'function') {
    // 重定位后同样把边界推到实质行：唯一出现的那一行可能恰好是注释（候选常取自 symbol 的描述文字）
    let guard = 0
    while (start < end && isBlank(lines[start - 1] ?? '') && guard < 200) { start += 1; guard += 1 }
    guard = 0
    while (end > start && isBlank(lines[end - 1] ?? '') && guard < 200) { end -= 1; guard += 1 }
  }
  return {
    status: 'relocated', start, end, confidence: 'exact',
    hits: 1, candidates,
    note: parsed === null
      ? `无声明行号，按文件内唯一候选定位到 L${start}-L${end}`
      : `声明 ${formatLineSpec(parsed.start, parsed.end)} 未命中，按文件内唯一候选重定位到 L${start}-L${end}`,
  }
}

// 注：没有「批量解析」入口是**有意为之**（C-04 修改纯粹 / C-02 防架构腐化）：批量语义的
// 唯一真实消费方是计划中的 `line` 回写工具（COMPAT-032 增量二）；在那之前写出来就是死代码，
// 且没人调用就没人验证，反而会在真正接线时才发现口径不对。接线时连同该工具一起加。

/**
 * 从一批「声明位置 → 唯一候选实测位置」的位移样本里，推断该文件是否发生了**整群平移**。
 *
 * ## 为什么需要它（这是「插入容忍」能成立的全部前提）
 *
 * 单条锚点看，两种世界状态无法区分：
 *   - W1「有人在上面插了 40 行」⇒ 构造还在，只是位置变成 `原+40`；
 *   - W2「这处构造被删了」⇒ 位置无从谈起。
 * 单条内容定位在 W2 里仍可能碰巧命中文件别处的同名 token，于是把删除伪装成漂移
 * （R1 实验 J 实测：仅靠「文件内唯一候选」重定位，28 条抹空构造只能检出 14 条）。
 *
 * 但**整群**看，两者截然可分：纯插入对同一文件里的**所有**锚点施加**同一个**位移
 * （同一份 `lib/client.js` 里，头部插 40 行 ⇒ 每一条都在 `原+40`）；而删除只会让个别条目
 * 凭空消失，位移量互不相同、不会形成共识。
 *
 * 因此判据是：**先由强证据（文件内唯一候选、可直接定位的条目）投票出位移量，再用它去校验
 * 其余条目**。没有共识 ⇒ 不承认任何漂移 ⇒ 逐条按其原位判红（回到改前强度）。
 *
 * @param {number[]} deltas 每条可定位条目的位移（实测位置 − 声明位置）
 * @param {{minSupport?: number, ratio?: number, dominance?: number}} [opts]
 *        至少几条一致样本、占全部样本的最低比例、以及**领先第二名几倍**才算「压倒性共识」
 * @returns {{ shift: number, support: number, total: number } | null} `null` = 无共识
 */
export function inferShift(deltas, { minSupport = 2, ratio = 0.6, dominance = 2 } = {}) {
  const list = (deltas ?? []).filter((d) => Number.isInteger(d))
  if (list.length < minSupport) return null
  const counts = new Map()
  for (const d of list) counts.set(d, (counts.get(d) ?? 0) + 1)
  const ranked = [...counts].map(([shift, support]) => ({ shift, support }))
    .sort((a, b) => (b.support - a.support) || (Math.abs(a.shift) - Math.abs(b.shift)))
  const best = ranked[0] ?? null
  if (best === null) return null
  if (best.support < minSupport) return null
  if (best.support / list.length < ratio) return null
  // 领先性：第二名票数必须落后 `dominance` 倍以上。
  // 为什么仅靠比例不够：`[40, 40, 9, 9, 9]` 的 9 占 60%，落在「看似多数」的比例门槛内，
  // 但它其实是被 3 票异质位移包围的少数位——若采纳，会把整份文件按错的位移量重基（R2 P2-5）。
  // 纯插入的正确位移对**所有**可定位条目都成立，因此真正的共识一定是压倒性的。
  const runnerUp = ranked[1]?.support ?? 0
  if (best.support < runnerUp * dominance) return null
  return { shift: best.shift, support: best.support, total: list.length }
}
