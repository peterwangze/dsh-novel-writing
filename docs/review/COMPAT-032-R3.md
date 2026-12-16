# COMPAT-032 增量一 R3 定向复核

*复核人：reviewer-compat032b（独立 Code Reviewer，未修改产品代码/测试）。*
*范围：仅复核 lead 指定的 4 项修复与 5 个问题（a~e）；R2 已判 PASS 的面不再重查。*

## 〇、结论

结论：APPROVED

unresolved_blockers=0；P0=0；P1=0；P2=2；P3=5

- 4 项指定修复全部**实质闭合**：F5d′ 与 F5d 的两路径语义一致（§二）、共识存在时平移窗口无证据确判红且无回退（§三）、共识层新增判别力断言且 `inferShift` 收紧生效（§四）、CHANGELOG 两个实验数字逐字复现（§五）。
- 无阻塞项；2 条 P2 为**机制残余**（注释/弱证据仍可判绿；delta 口径偏移会误拒纯插入），不构成本轮验收阻塞，建议随增量二处理（§七）。
- R2 §4.4 的同一世界（`lib/client.js` 前插 100 行 + 抹空 2.13 的真实块）本轮重跑为 `364 passed, 21 failed`（F5d 红），R2 为 `364 passed, 20 failed`（F5d 绿）——同一份最终文件、仅 F5d 一项翻转，直接证明 P1-3 已闭合（§3.1）。

## 一、复核快照与方法

| 文件 | SHA256(16) | mtime |
|---|---|---|
| `test/smoke.mjs` | E8F4C235445F6743 | 09:06:25 |
| `lib/host-compat/anchor-resolver.mjs` | 78BEE121611AD006 | 09:06:45 |
| `lib/host-contract.mjs` | 8A8A7EDDCA182889 | 09:07:48 |
| `CHANGELOG.md` | E74A81B033000A61 | 09:08:23 |
| `README.md` | 50F799D8D9A2ABF8 | 09:07:00 |

- `git diff --numstat`：`test/smoke.mjs` **+148/−9**、`CHANGELOG.md` +13/−0、`README.md` 1/1；smoke 的 10 个 hunk 全部落在 3392-3863 的 COMPAT-032 段内（C-04 范围纯）。
- `lib/client.js` 与 `lib/host-contract.mjs` 的 ` M` 均为**行尾假阳性**：与 `git cat-file -p HEAD:...` 在 CRLF 归一后逐字节相同（两文件均 `same-after-eol: true`），mtime 变化来自工具重写。
- 方法：`%TEMP%\compat032-r3` 全量副本（与仓库 6 个行为文件 SHA256 全 SAME，node_modules 用 junction）；真实 smoke 9 次（clean / 2.2 L500 / 前插 40 / 前插 100 / `package.json` 纯前插 100 / 前插 100+2.14 越界声明 / 前插 100+删真实 2.13 块 / 前插 100+2.13 换注释 / 仓库 clean），突变逐次 SHA256 还原；抹空类实验用 `replica3.mjs` 逐行复刻 smoke 的两路径判定 + `resolveAnchor`/`inferShift` 直测。

## 二、(a) F5d 与 F5d′ 判据语义是否等价

逐条对照 `test/smoke.mjs:3743-3755`（F5d）与 `:3796-3806`（F5d′）：

| 维度 | F5d（范围型） | F5d′（单行型） | 判定 |
|---|---|---|---|
| 进入路径 A 的条件 | `typeof shiftForThis === 'number' && shiftForThis !== 0`（`:3743`） | `typeof shift === 'number' && shift !== 0`（`:3797`） | 同 |
| 路径 A 的证据范围 | 平移后**整个窗口**任一行含候选（`:3745`） | 平移后**单行**含候选（`:3798`） | 结构差异（范围 vs 单行），语义同 |
| 路径 A 不命中 | 红 + `continue`（`:3749-3750`） | 红 + `continue`（`:3802-3803`） | 同 |
| 路径 B | `resolved.status !== 'as-declared'` 即红（`:3752-3755`） | `!hitAt(ln)` 即红（`:3805`） | 同（resolver 的 `relocated`/`unresolved`/`ambiguous` 全部落红） |
| `relocated` 放行 | 无分支 | 无分支 | 同（R2 P0-1 的两处漏洞均消失） |
| `shift === 0` | 落路径 B（`:3743`） | 落路径 B（`:3797`） | 同 |
| `files.length > 1` | `shiftForThis = null`（`:3733`） | `shift = null`（`:3796`） | 同 |
| 候选集为空 | 路径 A `some` 为假 ⇒ 红；路径 B resolver `unresolved` ⇒ 红 | 显式红（`:3785`） | 同（结果一致） |
| 边界/截断 ③④ | 仅路径 B 执行（`:3757-3764`） | 无对应判据 | 结构差异（单行无边界概念） |
| **大小写** | `l.includes(c.tok)` 大小写敏感（`:3745`） | `toLowerCase()` 大小写不敏感（`:3789`） | **不对称（见 P3-1）** |

**结论**：除「大小写折叠」外，两条判据在可达输入上的通过/拒绝语义一致；两处结构差异（窗口 vs 单行、③④ 仅范围型）是类型固有差异，不产生「一方绿一方红」的路径。带共识的平移场景两者都只认 `声明+d` 后的位置，均不再接受 resolver 的 `relocated` 坐标。

## 三、(b) 共识存在但平移后无证据：是否真判红、有无旁路

### 3.1 真实 smoke（与 R2 同一世界，本轮重跑）

`lib/client.js` 前插 100 行 + 抹空**真实块** L7804-L7836（= 声明 L7704-L7736 + 100）

```
info COMPAT-032 整群位移 lib/client.js: 100 行（2/3 条强证据一致）
FAIL … F5d … bad=["2.13:整群位移 +100 行后 L7804-L7836 仍无构造证据"]
info COMPAT-032 范围型锚点重定位 … 13 项（不含 2.13）
SMOKE DONE: 364 passed, 21 failed
```

⇒ 构造确被删除、共识仍成立（2/3），2.13 **判红且无回退**；其余 13 条按 `声明+100` 判漂移。`F5d′` 不受影响（3 条单行均 +100 正确命中 L197/L7720/L1331）。与 R2 的 `364/20`（F5d 绿）对照，失败数 20→21，增量恰为 F5d 这一项。

### 3.2 副本复刻（可批量构造删除世界）

| 世界 | 结果 |
|---|---|
| 洁净 | 28/28 通过 |
| 逐条抹空（28 次，每次只抹该条声明区间） | **28/28 红**（R2 为 25/28，改前 28/28） |
| 全量抹空 | **28/28 红**（R2 为 26/28） |
| 原坐标抹 2.13 + 前插 100（R2 同世界） | `bad=["2.13:A"]`；`client.js=100(3)` ⇒ 路径 A 判红，无 `as-declared` 回退 |

⇒ **P0-1 闭合**：F5d′ 的单行型删除（2.2/2.3/5.6）不再依赖「唯一候选落注释」放绿；28 条删除全部可检出。

### 3.3 旁路排查（逐项）

1. **`shift === 0`**：落路径 B（`:3743`/`:3797`）。0 位移时「平移后窗口 = 声明窗口」，路径 B 就是旧判据——这是**声明的下限**，不是回退旁路。若删除的构造在声明窗口内恰好留下候选词，仍可绿，但这与改前逐项等价（§七 P2-1 的弱证据问题）。
2. **`files.length > 1`**：路径 B。实测当前 28 条锚点**没有**多文件条目（22 范围 + 6 单行均单文件；多文件条目 1.5/1.7/1.9/1.10/4.1-4.5/4.7/5.5 均不在两判据覆盖集内）⇒ 分支为防御性死代码，不构成现实旁路；若增量二加入多文件范围锚，共识不会套用（需另行设计）。
3. **大小写**：F5d′ 用 `toLowerCase`，F5d 用原样 `includes`；F5d′ 更宽松，理论上可在「平移后单行只有不同大小写 token」时绿而 F5d 红。当前 28 条无此实例（洁净全绿、100 行平移全绿/红一致），列为 P3-1。
4. **平移窗口内的弱证据（含注释）**：见 §7 P2-1。`2.13` 的真实块被替换成一行**提及 `ctx.slots.inject` 的注释**（前插 100）后，真实 smoke **F5d 全绿**（`365 passed, 20 failed`，14 项 relocated 含 2.13）。这是路径 A 仍以「候选子串命中」为证据的残余；`lineIsComment` 在 `:3757` 只用于路径 B 的严格面边界，未用于路径 A 的窗口。
5. **负位移越界**：`lines.slice(start-1+d, end+d)`（`:3744`）在 `d` 为负且 `start-1+d < 0` 时会按「从尾部计数」取窗，取代价是长度不匹配 ⇒ 判红（非假绿）；`F5d′` 的 `lines[ln+shift-1]` 越界得 `''` ⇒ 红。行为一致，无旁路，仅建议补 `d` 的范围守卫（P3 级，未单列）。

## 四、(c) `inferShift` 新规则：是否会误拒真实位移

直测 `lib/host-compat/anchor-resolver.mjs:227-244`：

| 输入 | 输出 | 说明 |
|---|---|---|
| `[40,40]` | `{40,2,2}` | 2 条一致即成立 |
| `[40,40,9]` | `{40,2,3}` | **真实 40 插入 + 1 条错位 ⇒ 通过**（lead 关心的 2×1） |
| `[40,40,9,9]` | `null` | 2v2 拒绝（占比 0.5） |
| `[40,40,9,9,9]` | `null` | 9 得 3/5=0.6 过比例，但 3 < 2×2 ⇒ dominance 拒绝 |
| `[40,40,40,9,9]` | `null` | 3v2 拒绝（3 < 4）——失败了 fail-closed |
| `[40,40,40,9]` | `{40,3,4}` | 3v1 通过 |
| `[0,0]` | `{0,2,2}` | smoke 侧 `shift !== 0` 使其落路径 B |
| `[100,-5296,100]` | `{100,2,3}` | 垃圾单票不影响结论 |

**结论**：
- 2v2 拒绝**可接受**（fail-closed，宁可不认漂移；代价是真实漂移条目在路径 B 判红，属已知的「插入容忍未达成」）。
- `[40,40,9]` 通过，lead 声称的「2 条可定位 + 1 条错位 ⇒ 2×1 通过」成立。
- 但存在**非单调**：3v2 拒绝而 3v1 通过，`[40,40,40,9,9]` 的 40 明明是多票数；多一条噪声反而从「有共识」翻成「无共识」。这是 dominance 的固有代价，可接受但应在注释中写明（当前 `:238-241` 的注释举例把 9 说成「占 60% 的少数位」，与 3/5 的多数事实相反，见 P3-2）。

**真实场景的误拒风险（新发现，P2-2）**：delta 定义为 `relocated.start − declaredStart`（`test/smoke.mjs:3711`），而 `relocated.start` 是**唯一候选所在行**，通常不是范围起点。于是**纯插入 d 行**在候选不落首行时会得到 `d+k`，同一文件内的位移样本分裂成 `d, d+1, d+2…`。实测：`package.json` 前插 100 行（纯插入、内容未动）后，4.6 的候选落在范围第 2 行 ⇒ delta=101；6.2 候选落首行 ⇒ delta=100 ⇒ `[101,100]` 无共识，**完好的 4.6/6.2 被判红**（真实 smoke：`380 passed, 5 failed`，bad 三条全部「无整群位移共识」）。CHANGELOG `L15` 把插入容忍失败只归因于「候选质量」，遗漏了「delta 口径含候选行偏移」这一半根因。

## 五、(d) CHANGELOG 新数字复跑（全部自跑真实 smoke 进程）

| # | CHANGELOG 声称 | 本轮实测 | 判定 |
|---|---|---|---|
| D1 | `L14`：契约 2.2 `line`→`'L500'` ⇒ `FAIL F5d′`、bad=`["2.2:L500 未命中构造（无整群位移共识，不承认漂移）"]` | `FAIL … F5d′ … bad=["2.2:L500 未命中构造（无整群位移共识，不承认漂移）"]`；同轮另有 F3（smoke 注释 L3674 的 `2.2 L97` 与改后 `L500` 不符）与 A-F9 计数红，`382 passed, 3 failed` | ✅ 逐字一致 |
| D2 | `L15`：`lib/client.js` 前插 40 行 ⇒ `SMOKE DONE: 378 passed, 7 failed`（F5d / F5d′ / F1⑤a / F3 / UX-065 / UX-066 / A-F9） | `SMOKE DONE: 378 passed, 7 failed`，FAIL 集合完全相同；F5d′ bad=2.2/2.3/2.4 三条 | ✅ |
| D3 | `L15`：共识层报「无共识（可定位条目 1 条）」 | `info COMPAT-032 整群位移 lib/client.js: 无共识（可定位条目 1 条）` | ✅ |
| D4 | `L16`：插入场景下 F5d′ 由「1 项红」变为「3 项红」 | 从未出现「1 项红」：R2 版本（relocated 放行）为 **0 项红**，HEAD 版本为 **3 项红**，本轮为 **3 项红** | ❌ 数字错（P3-4） |
| D5 | `L17`：「32 条抹空实验只能检出 3 条」 | 本轮/上轮口径均为 **28 条**（R1 实测 3/28） | ❌ 仍旧（P3-4） |

另注：`L15` 的第二句「22 项中 11 项的"最强"候选是中文注释散文」为既有分析数据，本轮未重算（不构成新主张）；`L9` 的「7 条断言（…F8）」组成错误属 R2 已报、本轮未改，仍为 P3 存量。

## 六、(e) `confidence: 'exact'` 是否仍误导

- 重定位分支仍返回 `confidence: 'exact'`（`lib/host-compat/anchor-resolver.mjs:192`），而 `'cluster'` 在 JSDoc `:104`/文件头 `:33` 中被描述为可能值，实际**永不返回**。
- 本轮 smoke 已**不再消费** `confidence`：`grep` 全文件仅 `probe.res.start`（`:3711`，仅取位移）与 `resolved.start`（`:3756`，仅 as-declared 时等于声明值）两处，路径 A 的输出坐标是 `声明+d`，不是 resolver 坐标。因此本增量的**用户可见输出不受误导**。
- 结论：**对增量一不阻塞**；但增量二的 `line` 回写工具若直接采用 `start` 并把 `exact` 当可信坐标，会把 R2 实测偏 3-6 行的落点（2.2→L194、2.3→L7714）写回契约。建议在增量二开工前把 relocated 的 `confidence` 降级为 `'candidate'`（或新增 `offset`/`matches` 字段），并删除 `'cluster'` 的 JSDoc 声称。列 P3-3。

## 七、问题清单（R3- 前缀，逐条指到文件:行）

### P2（2 项，机制残余，不阻塞本轮）

**R3-P2-1 `test/smoke.mjs:3745` — 路径 A 的「证据」仍是候选子串，注释也算命中，删除构造可据此判绿**
- 实锤：前插 100 行 + 把 2.13 真实块（L7804-L7836）替换为一行提及 `ctx.slots.inject` 的注释 ⇒ 真实 smoke `365 passed, 20 failed`，**F5d 无 FAIL**，info 把 2.13 列为 relocated（14 项含 2.13）。
- 说明：这不是 R2 P1-3 的 `as-declared` 回退（那条已闭合，§3.1），而是路径 A 命中判据的固有宽度；`lineIsComment` 只在路径 B 的严格面边界使用（`:3757`）。改「注释不算证据」有代价：当前 11/22 条的最强候选正是中文注释散文（CHANGELOG `L15` 自述），需与候选质量提升一并做。

**R3-P2-2 `test/smoke.mjs:3711` + `lib/host-compat/anchor-resolver.mjs:215-220` — delta 含候选行偏移，「纯插入」的共识前提不总成立，会误拒完好条目**
- 实锤：`package.json` 前插 100 行（内容未动）⇒ 4.6 delta=101、6.2 delta=100 ⇒ `[101,100]` 无共识 ⇒ 4.6/6.2/6.1 全红（`380 passed, 5 failed`）。
- 影响：CHANGELOG `L15` 的根因只写「候选质量」，未披露「同一纯插入会因候选落点偏移产生多个 delta」；这也是 40/100 行插入结果非单调的另一半原因。建议：在增量二改为按「窗口起点映射」投票，或在注释/CHANGELOG 中如实披露该口径边界。

### P3（5 项）

**R3-P3-1 `test/smoke.mjs:3745` vs `:3789` — F5d 大小写敏感、F5d′ 不敏感**（`includes(c.tok)` vs `toLowerCase().includes(...)`），F5d′ 更宽松；当前 28 条无实例，但两判据并非完全同构。
**R3-P3-2 `lib/host-compat/anchor-resolver.mjs:238-241` + `test/smoke.mjs:3850,3860` — `[40,40,9,9,9]` 的注释/断言标题自相矛盾**：9 得 3/5=60% 是**多数**而非「少数位」，拒绝它的是 dominance 而非「多数未达比例」；且新断言只钉了拒绝侧（3v2），未钉 2v1 通过侧（`[40,40,9] → 40`），dominance 常量若被误改为 3 仍全绿。
**R3-P3-3 `lib/host-compat/anchor-resolver.mjs:192` / `:33` / `:104` — relocated 仍标 `confidence:'exact'`，`'cluster'` 永不返回**；本轮无消费者，增量二前需降级/改名（§六）。
**R3-P3-4 `CHANGELOG.md:16`「由 1 项红变 3 项红」错**（实为 0→3 或 3→3）；`CHANGELOG.md:17`「32 条」与 28 条口径不符（R2 P3-4 未修）。
**R3-P3-5 `test/smoke.mjs:3807` — F5d′ 标题仍写「每条声明行命中该条 symbol 候选」**，未反映「共识存在时认平移后行、无共识时 relocated 不算通过」的新语义（F5d 标题已在 `:3768` 降级，F5d′ 未同步）。

## 八、回归与还原

| 命令 | 实测 |
|---|---|
| `node test/smoke.mjs` | **`SMOKE DONE: 385 passed, 0 failed`** ✅ |
| `node scripts/verify-contract-anchors.mjs` | **共 78 段；FAIL = 0；WARN = 19** ✅ |
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (26)** ✅ |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED（schema-face: PASS）**（skills 29/29）✅ |
| 前插 100 行（无删除） | 共识 +100（2/3），14 范围 + 3 单行 relocated，`380 passed, 5 failed`（5 项均为已披露未覆盖面）✅ |

- 本轮**未修改仓库内任何产品代码/测试**：全部突变在 `%TEMP%\compat032-r3` 副本完成并 SHA256 还原（client.js / package.json / host-contract.mjs 逐次核对 `SAME`）；仓库侧唯一新增为 `docs/review/COMPAT-032-R3.md`。
- C-04：`test/smoke.mjs` 的 10 个 hunk 全在 COMPAT-032 段（3392-3863），`CHANGELOG.md` 仅改本条目，`README.md` 仅 383→385；`lib/client.js`/`lib/host-contract.mjs` 的 ` M` 为 CRLF 假阳性，内容与 HEAD 逐字节同。

## 九、验收建议

1. **本轮可验收**：4 项指定修复闭合，无 P0/P1。
2. **增量二必须带走**：R3-P2-1（注释/弱证据）与 R3-P2-2（delta 偏移）应与候选质量提升一并设计；R3-P3-3 在 `line` 回写工具接线前完成 `confidence` 降级。
3. 复跑口径：本文所有数字均可用 §一 的副本方法与 §三/§五 的命令复现；报告结论未经 Coordinator 复核不得视为最终处置。

---

*本报告为 COMPAT-032 第 3 轮定向复核；R2 已判 PASS 的面（解析器三态、文档一致性 D1/D2/D3/D7/D8/D9 等）未重复展开。*
