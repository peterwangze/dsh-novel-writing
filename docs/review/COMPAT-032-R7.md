# COMPAT-032 增量三 · R7 定向复核

- 评审对象：工作区**已暂存**改动（增量三按 R6 收缩后的版本：撤回回写工具 + 修 verify 多文件选文件顺序）
- 基线：`e02b4ac`（main）；node v24.13.1；`core.autocrlf=true`
- 方法：干净树门禁 + 独立临时副本（`%TEMP%\compat032-r7lab`，`git archive` LF 导出）+ 只读代码审阅；所有破坏性实验在临时副本完成，仓库内只新增本报告。
- 范围：R6 P0-1（工具撤回）、R6 P1-2（选文件顺序）、R6 P2-5/P2-6（文档/记录）；F1/F2 判据；回归。

结论：APPROVED

unresolved_blockers=0；P0=0；P1=0；P2=4；P3=3

## 1. 撤回核验（a）：干净

| 项 | 结果 | 证据 |
|---|---|---|
| `scripts/rebake-contract-anchors.mjs` | **不存在** | `scripts/` 列表无此文件；`git status` 无该文件 |
| smoke 活性断言 | **已删除** | `test/smoke.mjs` 无 `rebake` / `parsedN` / spawn 该工具；`smoke` 385/0 |
| README 命令 | **已删除** | `README.md` 只有 `verify-contract-anchors.mjs` 等命令；全仓 `grep rebake` 无 README 命中 |
| 全仓 `rebake` 引用 | **仅历史** | 字面 `rebake` 只在 `docs/review/COMPAT-032-R6.md`（历史评审）；`CHANGELOG.md:19-26` 用“回写工具”描述撤回；无代码/命令引用 |
| 工具相关文档 | **已改为撤回陈述** | `CHANGELOG.md:19-26` 写明“本轮撤回，未交付”+ 根因；`EVD-176`、`session-snapshot` 一致 |

- `git diff --cached -- test/smoke.mjs` 只剩 **1 行空行**（新增在 `test/smoke.mjs:3854`），不是注释；无功能影响，但属 C-04 冗余修改（P3-2）。
- `rebake` 在 R6 历史评审中出现是预期的；若要求字面 0，需删除历史评审引用（不建议）。运行面已零残留。

## 2. verify 新选文件顺序（b）：主场景已修，边缘 SKIP 有问题

代码顺序已改为“每个候选文件各自把声明区间映射过去，再比命中数”（`scripts/verify-contract-anchors.mjs:119-132`），最终判据仍对选中的文件再映射（`:143-154`）。

| 场景 | 实测 | 结果 |
|---|---|---|
| 干净树 | 78 段；FAIL=0；WARN=19 | 通过 |
| `lib/client.js` 前插 40 行 | 78 段；FAIL=0；WARN=19；`2.1` 显示 `L92-94→L132-134` | 通过 |
| 同期 smoke（client +40） | **385/0** | 与 verify 一致 |
| `install.ps1` 前插 40 行 | **78 段；FAIL=0；WARN=19**；4.1 第一段 `install.ps1 L156-158→L196-198`，第二段 `install.sh L72-81`（hits=5） | R6 P1-2 假 FAIL 已消除 |
| 所有候选都存在但全部映射为 null（同时改 `install.ps1`/`install.sh` 的 L156 与 L72） | **78 段；FAIL=2**；4.1 两段均 `FAIL：声明区间…映射失效` | **没有**静默 SKIP |
| 第一个候选文件缺失 + 第二个候选映射为 null（删除 `install.ps1`，改 `install.sh` L72） | 文本模式：渲染崩溃（`TypeError: … reading 'join'`，`:198`）；`--json`：**exit 0**，4.1 两段 `SKIP（文件缺失/无法解析）` | **P2-2**：不是 FAIL，且 JSON 退出码为 0 |
| 无 `.git` 副本 | 78 段；FAIL=0；WARN=19，**无任何 git/恒等口径提示** | **P2-3**（R6 P2-4 未修） |

- 关键判据：`mapLine` 返回 `line:null` 的候选被 `continue` 跳过（`:126`）；**所有候选都存在时**，循环后 `lines` 仍非空，最终 `:146-152` 会判 FAIL（实测 FAIL=2）。因此 lead 担心的“全候选 null ⇒ 静默 SKIP”在主路径**不成立**。
- 但 `:136` 的 SKIP 行只填 `item/face/file/range/verdict`，缺 `suggest/start/end/hits/isFail`：
  - 文本渲染在 `:198` 对 `r.suggest.join` 崩溃（exit 1，非静默但非清晰判定）；
  - `--json` 分支不渲染，`failCount` 只统计 `isFail`（`:189`），SKIP 行不计失败 ⇒ **`process.exit(0)`**（`:202`）。这是“文件缺失”路径的既有口径缺陷，不是本次 null 映射直接造成的，但新选文件逻辑会走到它；建议给 SKIP 行补 `suggest: []`、`isFail: true`（或直接判 FAIL），并让 SKIP 不返回 0。
- 无 git 时 `buildLineMap` 返回 `available:false`，脚本退回恒等口径；`:102` 注释承诺“在报告尾部如实提示”，实际报告尾部无提示（R6 P2-4 未闭环）。打包目录/无 git 下手工信道会得到“看起来通过”。

## 3. F1/F2 判据（c）：仍在跑

- 代码仍在：F1 `:162-167`（起点 ±2 行主构造）、F2 `:171`（区间内关键词零命中）；映射为 null 时 `:146-152` 先判 FAIL，这是**新增的严格判据**，不是削弱。
- F1 实测（临时副本，仅改契约）：把 3.8 的 `line` 从 `L4049-L4059` 改为 `L4043-L4059` → 行 49：`FAIL：起点±2 行未命中主构造「findSidebarEl」`。
- F2 实测（临时副本，仅改契约）：把 2.1 的 `symbol` 改为 `zzz-nonexistent-symbol` → 行 17：`FAIL：区间内 symbol 关键词零命中（证据全在区间外）`。
- 两处契约突变均在临时副本完成，实验后已还原；仓库契约未动。

## 4. 文档与记录（d）：撤回陈述基本一致，遗留三类问题

- `CHANGELOG.md:9-26`：撤回段（`:19-26`）与 EVD/snapshot 一致，根因（跨条目正则、回验只看 `files[0]`、任一段命中即过、活性断言太弱）记录完整。
- **但** `CHANGELOG.md:11-12` 仍写“把 require('react') 改写一个字符，两处**同时**报红”。实测 smoke 是在 `test/smoke.mjs:2512` 因 `clientExports` 为 null **崩溃**（未执行锚点断言）；verify 才是锚点 FAIL=1。两者都红，但“同时报红”作为判据陈述不成立（R6 P2-5 未改）。
- `CHANGELOG.md:16` 仍写“smoke 386/0”；当前/本次交付为 **385/0**（R6 时含活性断言才是 386）。作为历史注记可解释，但新段内未标注“R6 当时”，与 `README.md:207` 的 385 口径并列时易误读。
- `README.md:213-217`：开头说“现共用同一映射，两个命令结论一致”，但紧接着“verify 仍按绝对行号……该脚本 FAIL=15……接入同一映射列入 COMPAT-032 增量三；在此之前……”。已标“历史注记”，但“仍按/列入增量三”是旧时态，与当前已接入的事实冲突（P3-1；无残留命令，不影响运行）。
- `.governance/plan-tracker.md:186`（**COMPAT-034**，P2 DOM 钩子任务，与增量三无关）仍被改成“✅ 增量三完成（双轨合一 + 多文件选文件顺序修正）；回写工具因写坏契约撤回……”。R6 P2-6 的误改**未恢复**；这是 C-04/记录完整性问题（P2-1）。
- `.governance/plan-tracker.md:184` COMPAT-032 描述仍写“余量：`line` 回写工具、`verify-contract-anchors.mjs` 接入”，与行尾状态说明（工具撤回、verify 已接入）不一致（P3-3）。
- `EVD-176`（`.governance/evidence-log.md:630`）：陈述 385/0、install.ps1 FAIL=0、工具撤回与根因，未复述“两处同时红”，与实测一致。`session-snapshot` 同理。

## 5. 回归门禁

| 命令 | 结果 |
|---|---|
| `node test/smoke.mjs` | **385 passed / 0 failed** |
| `node scripts/verify-contract-anchors.mjs` | **78 段；FAIL=0；WARN=19** |
| `node --test test/preflight-preset-rows.test.mjs` | **pass 1 / fail 0**（26 条内部断言，与 lead 口径一致） |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED** |
| client +40（临时副本） | smoke **385/0**；anchors **78/0**；2.1 显示 `L92-94→L132-134` |
| install.ps1 +40（临时副本） | anchors **78/0**；4.1 第二段正确落在 `install.sh L72-81` |
| require 改写（临时副本） | verify **FAIL=1**（2.2 L97）；smoke **crash at 2512** |

工作区 `lib/client.js` 未被本次评审改动；仓库内无产品代码/测试修改，唯一新增为本报告。

## 6. 问题清单

### P2-1（记录，C-04）`plan-tracker` 的 COMPAT-034 仍被错误标成“增量三完成”

- 位置：`.governance/plan-tracker.md:186`。
- 证据：该行是 P2「客户端 DOM 钩子静态面入册」，状态列 `in-progress`，说明列却是“✅ 增量三完成（双轨合一 + 多文件选文件顺序修正）；回写工具因写坏契约撤回，登记为增量四前置”。
- 影响：把与增量三无关的 P2 任务标成完成，错误记录；R6 P2-6 未闭环。
- 修法：恢复该行原说明/状态（或明确“未开始，与增量三无关”）；不要复制 COMPAT-032 的状态。

### P2-2（健壮性）多文件条目“首个候选缺失 + 其余候选映射 null”落入 SKIP；文本渲染崩溃、`--json` 退出 0

- 位置：`scripts/verify-contract-anchors.mjs:126`（null 候选 `continue`）、`:136`（SKIP 行缺字段）、`:198`（`r.suggest.join`）、`:202`（exit）。
- 复现（临时副本）：删除 `install.ps1`，把 `install.sh` 的 L72 改一个字符；`verify` 文本模式在打印到 4.1 时崩溃：`TypeError: Cannot read properties of undefined (reading 'join')`；`--json` 返回 **exit 0**，4.1 两段都是 `SKIP（文件缺失/无法解析）`。
- 影响：默认文本模式是 fail-loud（退出 1），但 `--json` 自动化会把缺失文件当成通过；SKIP 行不被 `:189` 计为 `isFail`。
- 修法：SKIP 行补 `suggest: []`、`start: ''`、`end: ''`、`hits: 0`、`isFail: true`（或直接判 FAIL）；`--json`/`--only-fail` 也应把 SKIP 计入非零退出；会签“所有候选都失效 ⇒ 至少 FAIL/SKIP 显式可见”。
- 注：所有候选都存在但全映射 null 的场景实测 **FAIL=2**，不是 SKIP；本 P2 只覆盖“文件缺失 + 其余 null”的组合。

### P2-3（口径）无 git 时 verify 仍静默退回恒等，报告尾部无提示

- 位置：`scripts/verify-contract-anchors.mjs:101-102`（注释承诺“在报告尾部如实提示”），实际无对应输出。
- 复现：无 `.git` 的临时副本，78 段 FAIL=0 WARN=19，输出尾部无 git/恒等/映射不可用提示。
- 影响：R6 P2-4 未闭环；打包目录/无 git 环境的“78/0”不能证明映射生效。
- 修法：`lm.available === false` 时在报告尾部打印显著行（并在 `--json` 增加 `mapAvailable:false`）；或直接非零退出，禁止静默恒等。

### P2-4（文档）CHANGELOG 仍保留“两处同时报红”与旧 386 数字

- 位置：`CHANGELOG.md:11-12`、`:16`。
- 证据：require 改写时 verify FAIL=1；smoke 在 `test/smoke.mjs:2512` 崩溃，未执行锚点断言；`386/0` 是 R6 含活性断言时的历史值，当前 385/0。
- 影响：与 R6 P2-5 同类过度承诺；读者会把“两处同时红”当成锚点判据一致，实际 smoke 是 harness 崩溃。
- 修法：改为“verify FAIL=1（2.2 L97 映射失效）；smoke 在 client harness 崩溃（2512），未执行锚点断言”；把 386 标注为“R6 当时（含活性断言）”。

### P3-1（文档）README 的“历史注记”仍用现在时说 verify“仍按绝对行号/列入增量三”

- 位置：`README.md:213-217`。
- 证据：同段先说“现共用同一映射，两命令结论一致”，随后说“verify 仍按绝对行号……FAIL=15……接入同一映射列入增量三；在此之前……”。
- 影响：与已完成的接入事实冲突；不涉及运行时，但会误导读者。
- 修法：把“仍按/列入增量三/在此之前”改为“增量二时/当时”；保留历史数字，明确“增量三已完成接入，本段为旧口径记录”。

### P3-2（C-04）`test/smoke.mjs` 暂存 diff 只剩一个空行

- 位置：`test/smoke.mjs:3854`（新增空行）。
- 证据：`git diff --cached -- test/smoke.mjs` 为 `+` 一个空行；lead 描述为“1 行注释”，实际是空行。
- 影响：无功能影响，但属冗余修改，违反 C-04。
- 修法：删除该空行，让 smoke 恢复为 HEAD 原样（或若确有注释需求，写明内容）。

### P3-3（文档）COMPAT-032 描述仍写“余量：line 回写工具、verify 接入”

- 位置：`.governance/plan-tracker.md:184`（描述中段），与同行的状态说明“回写工具撤回、verify 已接入”矛盾。
- 影响：读者会以为工具仍在计划内、verify 未接入。
- 修法：把“余量”改为“已撤回（增量四前置）/已接入”；保留历史时可加“R6 前口径”。

## 7. 结论

按 R6 的收缩方案，**P0-1 工具撤回干净**；`install.ps1` 前插 40 行从假 FAIL=1 变为 **FAIL=0**，`client.js` 前插 40 行双轨仍 **385/0 + 78/0**；F1/F2 判据未被削弱；干净树门禁全绿。未发现 P0/P1。

遗留 4 个 P2（COMPAT-034 记录误改、缺失文件 + null 的 SKIP/`--json` exit 0、无 git 静默恒等、CHANGELOG 过度承诺）与 3 个 P3（README 历史时态、smoke 空行、COMPAT-032 余量描述）。均不阻断本轮代码合入；建议提交前一并修 P2-1（记录）与 P2-2（SKIP/exit 0），避免把“看起来通过”的边角带入下一轮。

结论：APPROVED

unresolved_blockers=0；P0=0；P1=0；P2=4；P3=3
