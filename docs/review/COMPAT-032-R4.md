# COMPAT-032 增量二 独立 Code Review（R4）

- 评审对象：工作区**未提交**改动（COMPAT-032 增量二：契约行号判据换为「版本控制行映射」）
- 评审者：reviewer-compat032c（独立评审；未修改任何产品代码/测试，唯一写入 = 本报告）
- 环境：`D:\AI\agent\deepseek\harness\writing-workflow`，node **v24.13.1**，`core.autocrlf=true`，`git diff` 内容基线 = HEAD
- 涉及文件：新增 `lib/host-compat/line-map.mjs`；改 `test/smoke.mjs`（+103/−92）、`lib/host-compat/anchor-resolver.mjs`（−43）、`CHANGELOG.md`（+31/−1）；另有 `.governance/*`（3 份，非产品代码）
- 还原纪律：每次突变前 `Copy-Item` 备份到 `%TEMP%\compat032-r4\`，还原后以 `[IO.File]::WriteAllText(..., UTF8Encoding($false))` 写回 LF；每次均核对 `git diff --numstat -- lib/client.js` 为空 **且** `git hash-object lib/client.js` == `git rev-parse HEAD:lib/client.js` == `606075a64ab3f07094ccf1d6bf7b92b6629a841e`（12 轮全部命中，逐轮记录见 §十一）

结论：NEEDS_CHANGE

unresolved_blockers=1；P0=0；P1=1；P2=2；P3=8

---

## 〇、一句话判断：换法成立，但实现有 1 处边界算错

**这个「换法」是真的更正确，不是换了个更容易过的判据**——理由是可验证的三组对照：

| 场景 | 增量一口径（把 `buildLineMap` 强制成 `available:false`，即退回旧判据） | 增量二实测 |
|---|---|---|
| 干净树 | 385/0 | 385/0 |
| `client.js` 前插 40 行 | **378 passed / 7 failed** | **385 passed / 0 failed** |
| 构造改写一个字符（2.2 `'react'`→`"react"`） | 红 | **红**（`2.2:声明行在本次改动中被删除/改写（L97 映射失效）`） |
| 契约 `line` 写错（2.2 `L97`→`L500`，文件干净） | 红 | **红**（`2.2:L500 未命中构造`） |

即：旧的 7 项红在插入下全部消失，而删除/改写/错写的检出**没有一起丢失**；且「映射不可用」时**不判绿**而是退回恒等口径（§五 实测 378/7）。必查的反例 (b)(c)(d)(e) 全部按预期方向响应；(a) 的 range 型已实跑红，single 型因 smoke 在模块加载阶段即崩（与判据无关）改以判据层证据闭合——详见 §三。

但新判据在**「插入点紧贴声明行下方」**这一种情形算错了行号，产生了一个此前不存在的假警报（§一 P1-1，实证 `383/2`）。这是一行代码的差一错误，但它是本轮核心函数的边界，且现有的判别力断言恰好绕过了该点，故不通过。

---

## 一、P1-1（唯一阻断项）`mapLine` 对纯插入 hunk 的边界行差一行

- 位置：`lib/host-compat/line-map.mjs:53-63`（判定在 `:57` `if (n < h.oldStart) break`，累加在 `:60`）
- git 事实（我用临时仓库实探，见 §三证据）：删除/改写 hunk 的 `oldStart` 是**首条被改行**；而**纯插入** hunk（`oldCount === 0`，如 `@@ -97,0 +98,5 @@`）的 `oldStart` 是**插入点前一行**（我自己验证：在 L5 后插 3 行 ⇒ `@@ -5,0 +6,3 @@`）。
- 于是 `n === oldStart` 时：`oldEnd = oldStart-1`，`n <= oldEnd` 为假 ⇒ 走到 `:60` 累加位移 ⇒ 该行被**平移了新插入的行数**。但这一行**根本没变**。
- 实测（`lib/client.js` 第 97 行 `let react = require('react')` **下方**插入 5 行注释，L97 内容原封不动）：

```
git diff -U0 → @@ -97,0 +98,5 @@ window.__ModuleLoader__.load({
mapLine(hunks, 97) → {"line":102,"shift":5,"changed":false}      ← 正确值应为 97
SMOKE DONE: 383 passed, 2 failed
  FAIL COMPAT-012 N2 F5d′ … bad=["2.2:L102 未命中构造（由 L97 映射而来）"]
```

- 为什么是「新增的假警报」而不是「一直如此」：同场景把映射关掉（=增量一口径）得 `379 passed, 6 failed`，**F5d′ 是绿的**（内容仍在 L97），红的是 F5d/⑤a/F3/UX-065/UX-066。也就是说该点由「绿」变「红」，同时另外 5 项由红转绿——净改进（6→2），但没有闭合。
- 影响面：range 型不报错但**报错位置**（`start` 平移、`end` 保持，窗口整体错 k 行；因 `shifted=true` 又跳过边界/截断判据，见 `test/smoke.mjs:3730-3738`）；single 型直接假红。仓库里有 6 个单行锚点（`1.1/1.2/2.2/2.3/2.4/5.6`）+ 22 个 range 起点，共 **28 个锚行位置**暴露在「紧贴下方插入」这一形态下（range 型表现为位置报错而非变红）。
- 最小修法：`if (h.oldCount === 0) { if (n <= h.oldStart) break }`（纯插入时 `n <= oldStart` 即「在本 hunk 之前」），并让 `test/smoke.mjs:3835-3844` 增加一条 `n === oldStart` 的样本（现样本只有 990 与 1010，**恰好跳过 1000**——这就是它逃逸的原因，§五）。
- 模块自己的文档也把这一点写成了安全结论：`line-map.mjs:28-29`「其 `oldStart` 指插入点**前一行**，因此不会把任何行判成『已改动』」——不判改动是对的，但**会平移到错行**，文档结论只覆盖了一半。

---

## 二、必查 1：插入容忍是否真的达成 —— PASS（目标场景）

| 实验 | 结果 | 判定 |
|---|---|---|
| 干净树 `node test/smoke.mjs` | `SMOKE DONE: 385 passed, 0 failed`（3.2s） | 基线 |
| `lib/client.js` **前插 40 行** | **`SMOKE DONE: 385 passed, 0 failed`** | **达成** |
| 同上，info 输出 | `范围型锚点重定位 14 项 …（映射位移 +40）` / `单行型 3 项 2.2 L97→L137 / 2.3 L7620→L7660 / 2.4 L1231→L1271` | 与实现者自述一致 |
| 完成判定后还原 | `git diff --numstat -- lib/client.js` 空，`git hash-object` == HEAD blob | 仓库未被污染 |

实现者自述的 `385/0` **逐字复现**；增量一的 `378/7` 也在同一环境被我以「映射关掉」的方式复现（§五），两者互为对照。

---

## 三、必查 2：反例矩阵（(a)~(e)）

### (b) 改写构造（改一个字符）—— PASS，必红
`L97` `require('react')` → `require("react")`，hunk `@@ -97 +97 @@`：
`SMOKE DONE: 383 passed, 2 failed`，`FAIL F5d′ :: bad=["2.2:声明行在本次改动中被删除/改写（L97 映射失效）"]`（另一红为 A-F9 计数联动，属既有设计）。

### (c) 先插 40 行、再改写构造 —— PASS，必红
hunks = `[@@ -0,0 +1,40 @@, @@ -97 +137 @@]`：
`383 passed, 2 failed`，`bad=["2.2:声明行在本次改动中被删除/改写（L97 映射失效）"]`。多 hunk 叠加与「映射存在但该行被改动 ⇒ null」两条语义都成立。

### (d) 契约 `line` 写错（`2.2: 'L97'` → `'L500'`，文件干净）—— PASS，必红
`382 passed, 3 failed`：`F5d′ bad=["2.2:L500 未命中构造"]`；同时 `COMPAT-015 F3` 报 `stale=["L3675: 2.2 L97 ∉ [500,500]"]`（陈旧副本联检，正向）。恒等映射没有把错行号放过去。

### (e) 在声明区间内部插入 —— PASS，应绿
2.13（`L7704-L7736`）内、L7710 之后插 5 行，hunk `@@ -7710,0 +7711,5 @@`：
`mapLine(7704)=7704`、`mapLine(7736)=7741`（起止各自正确）⇒ `SMOKE DONE: 385 passed, 0 failed`。
说明 `oldCount === 0` 的「不误判删除」对**内部**插入是成立的（错的是紧贴边界那一行，见 P1-1）。

### (a) 删除构造（整行删掉）—— 部分可实跑，判据成立
- **range 型（可实跑）**：删掉 2.13 的 33 行，hunk `@@ -7704,33 +7703,0 @@` ⇒
  `SMOKE DONE: 367 passed, 18 failed`，其中
  `FAIL F5d :: bad=["2.13:声明区间在本次改动中被删除/改写（L7704-L7736 映射失效）"]`，
  且 `COMPAT-013 F1 ⑤a` 因映射失效被跳过 ⇒ 覆盖 0 对 ≠ golden 2 ⇒ **也红**（不是静默跳过）。其余 16 红是删除 slots 注册块的正常行为级连锁。
- **single 型（不可端到端实跑，需说明）**：删掉 `L97` 后 smoke 在**模块加载阶段**即崩（`TypeError: Cannot read properties of null (reading 'makeHostApi')` @ `test/smoke.mjs:2512`），走不到 F5d′——与构造是否改动无关，是 `client.js` 被 import 的必然结果（R2 已记录同一现象）。此时判据层证据仍确定：hunk `@@ -97 +96,0 @@` ⇒ `mapLine(hunks,97)` ⇒ `{"line":null,...,"changed":true}` ⇒ 命中 `test/smoke.mjs:3782` 的 `singleBad.push(...映射失效)` 分支。**我把它记为「判据成立、实跑受限」，不当作未验证放过，也不据此升级为缺陷。**

---

## 四、必查 3：`mapLine` / `parseHunks` 正确性与边界

以**真实 git 签发的 hunk 头**为真值逐条直测（临时仓库探得形态：堆顶插入 `@@ -0,0 +1,3 @@`、行后插入 `@@ -5,0 +6,3 @@`、单行删 `@@ -5 +4,0 @@`、改 `@@ -5 +5 @@`、首/尾/整文件删 `@@ -1,20 +1 @@`）：

| 输入 hunk | n | 期望 | 实测 | 判定 |
|---|---|---|---|---|
| `@@ -0,0 +1,40 @@`（真实顶插） | 97 | 137 | 137 | ok |
| `@@ -1,0 +1,40 @@`（smoke 合成样本） | 97 | 137 | 137 | ok（结果巧合一致） |
| `@@ -5,0 +6,3 @@`（行**后**插入） | 5 | **5** | **8** | **P1-1** |
| `@@ -5,0 +6,3 @@` | 6 | 9 | 9 | ok |
| `@@ -5 +4,0 @@`（删行） | 5 / 6 | null / 5 | null / 5 | ok |
| `@@ -5 +5 @@`（改行） | 5 | null | null | ok |
| `@@ -1,2 +0,0 @@`（删文件头 2 行） | 1 / 3 | null / 1 | null / 1 | ok |
| 三 hunk 叠加（+40 / 后插 5 / 改 1） | 50 / 100 / 101 / 200 / 201 | 90 / **140** / 146 / null / 246 | 90 / **145** / 146 / null / 246 | 仅边界错 |

- **多 hunk `shift` 累加逻辑正确**（`:54-61` 顺序遍历 + 累加 `newCount-oldCount`，git 保证按 `oldStart` 升序）。
- **`-1` 无逗号 / `-1,0` / `+0,0` / 文件首尾**均被 `:37` 正覆盖（缺省计数补 1 于 `:40/:42`）；`oldStart=0`（顶插、新文件）不会误判；**无整数溢出**（`Number`，行号 ≤ 1e4）。
- **整文件删除**（`@@ -1,N +0,0 @@`）⇒ 任何 `n∈[1,N]` 返回 null，正确；`n>N` 的映射无意义但不会崩。
- **失败路径语义**：`buildLineMap`（`:69-78`）`stdio` 吞掉 stderr、异常一律 `available:false`，由调用方退回恒等 —— 实测**不会变成「看起来通过」**（§五）。`available:false` 的 `note` 被 smoke 打进 info（`test/smoke.mjs:3699-3700`），非静默。
- 遗留风险（P3-7）：未跟踪文件 `git diff HEAD -- f` 退出码 0、输出空 ⇒ `available:true`+空 hunk ⇒ **静默恒等**；`cwd` 依赖 `process.cwd()`（`line-map.mjs:69`），而 smoke 读内容用 `import.meta.url`（`smoke.mjs:3710`）——两者基准不同，从非仓库根运行时会出现「内容读对了、映射算错/算空」的组合，且无告警。

---

## 五、必查 5：断言是否被喂饱 / `available:false` 是否判绿 —— 大体达标，但漏了边界样本

1. **`available:false` 不判绿**（PASS，实证）：把 `buildLineMap` 强制返回 `available:false`：
   - 干净树 ⇒ `385 passed, 0 failed`，并打印 `info COMPAT-032 行映射不可用（退回恒等口径，行号漂移将无法容忍）: <12 个文件>`（措辞准确、不误导）；
   - 前插 40 行 ⇒ **`378 passed, 7 failed`**（F5d / F5d′ / ⑤a / F3 / UX-065 / UX-066 / A-F9），与增量一最终态完全一致 ⇒ 退回的是**旧判据强度**，不是「直接通过」。
2. **退化防护**（PASS）：`e1===137 ∧ e2===null ∧ e3===null ∧ (e4a 990/未改动) ∧ (e4b 1015)`（`test/smoke.mjs:3835-3844`）能挡住「恒等」与「恒加 40」两种退化——前者 e1 变 97，后者 e2/e3 变数值、e4a 变 1030。
3. **但样本被喂饱在一点上**（FAIL，与 P1-1 同源）：E4 只取 `990`（插入点前）与 `1010`（插入点后），**没有取 `1000`（插入锚行本身）**，而 P1-1 恰好只在该点出错；且合成头形态与 git 实际签发不符（`-1,0` 应为 `-0,0`；`+97,0` 应为 `+96,0`——后者虽不影响 `mapLine`，但样本不是「git 会产出的东西」）。
4. **info 是否误导**：正常情况下 `（映射位移 +40）` 与实际相符；P1-1 场景会打出 `L97→L102（映射位移 +5）` 这种**错误但自信**的 info，属于「判据自证」的轻度残留。

---

## 六、必查 4：死代码 / 半死代码 —— PASS

- `inferShift` 已整体删除（`lib/host-compat/anchor-resolver.mjs` 尾部 −43），全仓 `git grep inferShift` 只剩 CHANGELOG/EVD 的历史叙述，**无残留调用/断言/变量**（`shiftByFile`/`resolveForShift`/`deltas`/「共识」在 `test/smoke.mjs` 中零命中）。
- 余下三个导出各有真实消费：`resolveAnchor` ← `smoke.mjs:3714/3807-3820`；`formatLineSpec` ← `smoke.mjs:3733`；`parseLineSpec` 无外部消费者但被 `resolveAnchor` 内部调用（`anchor-resolver.mjs:110`），属既有状态，非本轮新增死代码。
- `line-map.mjs` 三个导出全部被 `smoke.mjs:3397/5490/5748` 使用，无未用导出。

---

## 七、必查 6：文档一致性 —— 部分 PASS

- `CHANGELOG.md:37` 已把增量一段落改名「**已被增量二取代**」——形式上满足要求。
- 但正文保留了大量**现在时**断言，与新段直接冲突（P3-4）：`:41`「判据统一为两条路径…有整群位移共识」、`:44`「（无整群位移共识，不承认漂移）」、`:45`「插入容忍尚未达成…要达成插入容忍必须提升候选质量…属增量二」、`:48`「本增量未覆盖（COMPAT-032 增量二）：⑤a / UX-065/UX-066 行锚 / F3 仍按绝对行号」——而增量二恰恰**没有**提升候选质量（改换机制）且已覆盖上述四面。建议在这三行前加「（增量一口径，已被下一节取代）」或删除。
- 新段逐条可核性：
  - `:9` `385/0`、`改前 7 项红` —— **实测成立**（我分别跑出 385/0 与 378/7）。
  - `:15`「纯插入 ⇒ 位移可算，编辑期**不产生假警报**」—— **不成立**（P1-1 反例 `383/2`）。
  - `:16`「该行被删除或改写 ⇒ null ⇒ 判红」—— 对**锚行本身**成立；对 range 型只有首/尾两行被映射，**内部行改动不检出**（实测：2.13 内 `order: 20`→`order: 25` ⇒ `385/0` 全绿）。措辞需限定（P3-1）。
  - `:18` `available:false` 不静默降级 —— **实测成立**。
  - `:30-31` 判别力护栏 —— 与断言一致，但样本集不含边界（§五）。
  - `:33-35`「未覆盖」三条 —— 第 1 条 **实测成立**（见 §八），第 2/3 条为事实陈述。

---

## 八、必查 7：回归 —— 全部 PASS

| 命令 | 期望 | 实测 |
|---|---|---|
| `node test/smoke.mjs` | 385/0 | **385 passed, 0 failed** |
| `node scripts/verify-contract-anchors.mjs` | 78 段 FAIL=0 | **共 78 段；FAIL = 0；WARN = 19** |
| `node test/preflight-preset-rows.test.mjs` | 26 | **PREFLIGHT TEST PASSED (26)** |
| `node test/validate-preset.mjs` | PASSED | **PRESET VALIDATION PASSED（schema-face: PASS）** |

**但**：同一 `verify-contract-anchors.mjs` 在**前插 40 行**下 ⇒ `共 78 段；FAIL = 15；WARN = 27`。CHANGELOG `:33` 已如实披露「未接入本映射」，故不算隐瞒；不过它与 README `:209` 的手工门禁描述、以及本增量的「不再假警报」卖点形成**双轨口径**（P2-2）：下次有人只跑 README 给的命令，会以为自己的插入打断了 15 条契约。

---

## 九、必查 8：C-04 修改纯粹性 —— PASS（两处瑕疵见 P3）

- `anchor-resolver.mjs` 的 −43 行**全部**是 `inferShift` 及其文档块，无夹带。
- `smoke.mjs` 的改动全部落在六个判据面 + 判别力断言 + 必要 import/注释，无与本任务无关的行为改动。文案核对：`F5d` 标题改为「按 git hunk 映射…∧ 未被删除/改写」（`:3754`），与实现同向（唯一超范围处见 P3-1）。
- 瑕疵：`:3397` 的 `const { buildLineMap, mapLine, parseHunks } = …` **顶格无缩进**（块内其余代码为 2 空格）；`:3392-3395` 的注释未随本轮更新（仍写「解析统一走 anchor-resolver」「接入列为 COMPAT-032 增量二」，而本轮既把主路径换成 line-map、又没有接入该脚本）——P3-2/P3-3。

---

## 十、问题清单

### P0（0）
无。

### P1（1）
- **P1-1** `lib/host-compat/line-map.mjs:53-63`（判定 `:57`、累加 `:60`）：纯插入 hunk 的 `oldStart` 是「插入点前一行」，`n === oldStart` 时被错误地累加位移 ⇒ 该行虽未改动却被平移到错行。实证 `@@ -97,0 +98,5 @@` 下 `mapLine(97)=102`；`smoke` 得 `383/2`，`F5d′` 报 `2.2:L102 未命中构造（由 L97 映射而来）`（该点在增量一口径下为绿 ⇒ 新增假警报）。修法：`oldCount === 0` 时改用 `n <= h.oldStart` 作为 break 条件；并补一条 `n === oldStart` 的判别力样本（`test/smoke.mjs:3835-3844`），同时把 `line-map.mjs:28-29` 的结论补全为「不会判改动，但边界行必须不位移」。

### P2（2）
- **P2-1** `test/smoke.mjs:3719-3727` 与 `CHANGELOG.md:34`：契约 `line` 的人工重基**在代码提交前不可验证**。实测：前插 40 行 + 把 2.2 改成 `'L137'`（= 正确的新行号）⇒ `mapLine(137)=177` ⇒ `FAIL … 2.2:L177 未命中构造（由 L137 映射而来）` + `COMPAT-015 F3 stale=["2.2 L97 ∉ [137,137]"]`（`382/3`）。也就是说「靠 info 输出人工重基」这条路只有**先把代码提交**再重基才走通，且按 C-05 原子提交（代码+契约同一 commit）时提交前拿不到任何校验。CHANGELOG 未写这个前置条件。
- **P2-2** `scripts/verify-contract-anchors.mjs`（README `:209` 文档化的手工门禁）在纯插入 40 行下 **FAIL=15**，而 smoke 全绿：同一需求两个门禁口径分裂。CHANGELOG `:33` 已披露「未接入」，但 README 与该脚本输出无任何提示；建议 README 该行加一句「仍按绝对行号，编辑期插入会报红（COMPAT-032 增量二未覆盖）」。

### P3（8）
1. `CHANGELOG.md:15`「纯插入 ⇒ 编辑期不产生假警报」超出实际（P1-1 反例）；`test/smoke.mjs:3754` 标题「未被删除/改写」对 range 型仅边界两行成立（实测 2.13 内部 `order: 20→25` 全绿）。
2. `test/smoke.mjs:3392-3395` 陈旧注释：仍称「解析统一走 `anchor-resolver.mjs`」「`verify-contract-anchors` 接入列为 COMPAT-032 增量二」——本轮主判据已换 line-map，且该接入**未做**。
3. `test/smoke.mjs:3397` 顶格缩进（块内唯一 0 缩进行）。
4. `CHANGELOG.md:41/44/45/48` 增量一段落正文仍以现在时描述已删除的 `inferShift`/两条路径，并与新段结论冲突（标题已标「已被增量二取代」，属半改）。
5. `.governance/plan-tracker.md:184` 状态列仍 `🔄 增量一完成`（描述已写「增量二完成」）；`EVD-174` 未标注「已被 EVD-175 取代」。
6. `test/smoke.mjs:3835-3844` 判别力样本为手写合成头，形态与 git 实际签发不符（`-1,0` vs 真实 `-0,0`；`+97,0` vs 真实 `+96,0`），且缺 `n === oldStart` 样本（P1-1 逃逸根因）。
7. `lib/host-compat/line-map.mjs:69-78`：`cwd` 依赖与内容读取基准不一致；未跟踪文件 ⇒ `available:true`+空 hunk 的**静默恒等**；每次 smoke 对 12 个文件各 spawn 一次 `git diff`，`UX-065/UX-066` 又各建一次（`smoke.mjs:5490/5748`），可合并为一次全仓调用。
8. 工作树 `git status` 显示 ` M lib/client.js` 但 `git diff` 为空、`hash-object` == HEAD blob（stat 缓存脏，**评审开始前即存在**，疑为实现者还原 LF 后遗留）：建议交付前 `git add --refresh lib/client.js` 清掉，避免后续 `git add -A` 之外的人误判。

---

## 十一、附录：突变实验全记录（含还原校验）

| # | 突变 | 结果 | 还原校验 |
|---|---|---|---|
| 1 | 干净树 | 385/0 | — |
| 2 | 前插 40 行（L1 起） | **385/0**；info 14 range + 3 single（+40） | diff 空 / blob 同 |
| 3 | `L97` 改双引号 | **383/2**；`2.2 … L97 映射失效` | 同上 |
| 4 | 前插 40 + 改原 L97（新 L137） | **383/2**；同一消息 | 同上 |
| 5 | 契约 `2.2 → 'L500'`（文件干净） | **382/3**；`2.2:L500 未命中构造` + F3 stale | 同上 |
| 6 | 2.13 区间内 L7710 后插 5 行 | **385/0** | 同上 |
| 7 | **L97 下方紧插 5 行**（L97 未动） | **383/2**；`2.2:L102 未命中构造（由 L97 映射而来）` | 同上 |
| 8 | 删 2.13 整块（33 行） | **367/18**；`2.13 … 映射失效` + ⑤a 覆盖 0 对 | 同上 |
| 9 | 删 L97 整行 | smoke 崩于 import（`smoke.mjs:2512`）；判据层 `mapLine(97)=null` | 同上 |
| 10 | 删 2.13 内部注释行 L7720 | 385/0（未检出，非边界行） | 同上 |
| 11 | 改 2.13 内部 `order: 20→25` | **385/0（未检出）** | 同上 |
| 12 | `buildLineMap` 强制 `available:false` + 干净 | 385/0 + info「行映射不可用…」 | line-map 文本逐字还原 |
| 13 | 同上 + 前插 40 | **378/7** | 同上 |
| 14 | 同上 + L97 下方插 5 | 379/6（F5d′ **绿**——证明 #7 是新引入的假警报） | 同上 |
| 15 | 前插 40 + 跑 anchors | **78 段 FAIL=15** | diff 空 / blob 同 |
| 16 | 前插 40 + 契约改 `L137` | **382/3**（`L177 未命中`） | 两张表均还原 |

还原证据统一为：`git diff --numstat -- lib/client.js` → 空；`git hash-object lib/client.js` = `git rev-parse HEAD:lib/client.js` = `606075a64ab3f07094ccf1d6bf7b92b6629a841e`；`lib/host-contract.mjs` 还原后文本逐字相等且 `git diff` 为空；`lib/host-compat/line-map.mjs` 还原后文本逐字相等。评审结束时的唯一新增写入为 `docs/review/COMPAT-032-R4.md`。
