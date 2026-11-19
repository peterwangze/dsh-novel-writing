# REVIEW-COMPAT-024-R2 — 返工复审（delta）

- **审查对象**：COMPAT-024 返工（HEAD `31d7617` + 未提交改动；`git diff` 9 文件 +726/−84）
- **审查方式**：delta 复审（只审返工面 + 回归）+ 独立复跑变异 + 独立门禁
- **审查者**：Code Reviewer（独立于 Developer；**未修改任何产品代码**）
- **审查时间**：2026-11-19
- **结论**：**APPROVED_WITH_NOTES**（P0 = 0 / P1 = 0 / P2 = 1 / P3 = 6）
- **建议**：**可 merge/push**（无阻断项；P2 为测试可移植性，建议同批或紧随修复；P3 可选）

---

## 0. 结论摘要

R1 的两条 P1 均已实质修复，且**判别力经独立变异验证成立**：

- **P1-1**：① 改为环境感知强断言；独立复跑 M2（过滤可用 desktop-asar 平面 = 复现旧缺陷）⇒ `PREFLIGHT TEST FAILED (22)`，① 与 ⑧ 双红；真实读数回到 `decl-0.2.1 / 0.2.1-rc.2 / profile-resolve / OK`（旧缺陷）。**与 Developer 自报一致。**
- **P1-2**：`sourceProcessAncestor` 归档存在但不可读 ⇒ 产 `usable:false` 平面 + probeLog + 就地停止；独立复跑（伪 app 根 + 头损坏 asar + 清空显式点）⇒ `exit 3 / PLANE_UNUSABLE / planes=1 / reason 含 ASAR_UNREADABLE / sourceStatus=unusable`；回退该修复（M3）⇒ ⑥ 红。
- **P2-1**：纯桌面环境 ⇒ `NOT_RUN + PLANE_CLOSURE_UNRESOLVED`；独立复跑 ⇒ `exit 3 / fail=0 / rows=0 / errors[0]=PLANE_CLOSURE_UNRESOLVED`；移除该分支（M5）⇒ ⑧ 红。
- **P2-2 / P2-3 / P3-1~7**：逐项核实到位（见 §2）。

剩余 1 条 P2：**纯桌面环境 + 宿主注入 env 下，测试套件自身会红 2 项**（② 的 `errors 应仅含 ENV_UNDECIDABLE` 与 ① 的 NOT_RUN 报告形态），属测试可移植性/内部一致性问题，不影响产品代码；开发机与无桌面 CI 均绿。

---

## 1. 独立门禁读数（不采信自报）

| 门禁 | 命令 | 实测 | 自报 | 一致 |
|---|---|---|---|---|
| smoke | `node test/smoke.mjs` | `SMOKE DONE: 381 passed, 0 failed`，exit 0 | 381/0 | ✅ |
| anchors | `node scripts/verify-contract-anchors.mjs` | `共 78 段；FAIL = 0；WARN = 19`，exit 0 | 78 FAIL=0 | ✅ |
| validate-preset | `node test/validate-preset.mjs` | `PRESET VALIDATION PASSED（schema-face: PASS）`，exit 0 | PASSED | ✅ |
| preflight test | `node test/preflight-preset-rows.test.mjs` | `PREFLIGHT TEST PASSED (24)`，exit 0 | 24 | ✅ |
| preflight --json | `node scripts/preflight-preset-rows.mjs --json` | `schemaVersion=2`、`ok=true`、`generation=decl-0.2.2`、`hostVersion=0.2.2-rc.5`、`confidence=desktop`、`channel=desktop-asar`、`hostProtocolVersion=4`、`verdict=PLANE_MISMATCH`、`mixedPlane=true`、`resolver=profile-resolve@0.2.1-rc.2`、`planes=4`、`fail=0`，exit 0 | 同 | ✅ |
| preflight --surfaces | `node scripts/preflight-preset-rows.mjs --surfaces` | `total 30 / pass 24 / warn 6 / skip 0 / fail 0`，exit 0；`--json` 的 `schemaVersion=1`（AUX） | 同 | ✅ |
| preflight --strict | `node scripts/preflight-preset-rows.mjs --strict --json` | exit 1；`STRICT_MIXED_PLANE` + `STRICT_PLANE_MISMATCH` | 未自报 | — |
| explain schema | `--explain tool-subagent-list-agents --json` | `schemaVersion=1`（AUX） | P3-1 目标 | ✅ |

> 门禁在**变异前基线**与**还原后**各跑一次，读数一致；还原后 SHA256 与基线逐字节相同（§4）。

---

## 2. 逐项判定（返工面 + 回归）

### 2.1 返工项

| 项 | 判定 | 证据 |
|---|---|---|
| **P1-1** ① 环境感知强断言 + skip 计数 | **PASS** | `test:348-354` 以 `DSH_INSTALL_DIR` 含 `.asar` 或 `exePath` 旁 `resources/app.asar` 判定环境；`:362-393` 六条强断言（channel/generation/独立读档 hostVersion/hostProtocolVersion/asarPath/confidence/resolver/台账）；无桌面 ⇒ `skip()`（`:43`，只增 `skipped` 不增 `passed`）。M2 独立复跑 ⇒ **FAILED (22)**，① 与 ⑧ 双红 |
| **P1-2** 隐式源损坏 asar fail-closed | **PASS** | `plane-resolver:578-609`：`built.plane === null` ⇒ `failures.push(unusable(...))` + `probeLog.push({status:'unusable', asarPath, ppidChain, reason: built.detail})`（`:593-594`）；`:608` 有失败即返回 `[failures[0]]`（就地停止）。独立复跑：`exit=3 / NOT_RUN / plane.verdict=PLANE_UNUSABLE / planes=1 / reason 含 ASAR_UNREADABLE / sourceStatus=process-ancestor/unusable`。回退（M3）⇒ ⑥ 红 |
| **P2-1** 纯桌面整体 NOT_RUN | **PASS** | `preflight:896-901` `resolver === null && primary.channel === 'desktop-asar'` ⇒ `notRun('PLANE_CLOSURE_UNRESOLVED', …)`；`notRun` 单点构造（`:857-882`）。独立复跑：`exit=3 / verdict=NOT_RUN / channel=desktop-asar / resolver absent / fail=0 / rows=0 / errors[0]=PLANE_CLOSURE_UNRESOLVED / reason 含「不解包」`。移除分支（M5）⇒ ⑧ 红 |
| **P2-2** 契约注释按实测订正 | **PASS** | `host-contract:314-322`：明确「注入 **3 个**」+「契约事实但本机未观测到注入的 2 个」+ 全 asar 扫描取证（0/0 vs 25/20/19）。与 R1 实测一致 |
| **P2-3** hostPlane 补 7 项 + 死常数消费 + smoke 交叉核验 | **PASS** | `host-contract:332-345` 新增 `runnerFlag`/`runnerModuleFlag`/`profilesDirName`/`agentPresetRel`/`shimNames`/`entryCountCap`/`maxLinkHops`；`plane-resolver:482-490` `runner.flag` 被消费并经 `summarizePlane:837` 披露（实测 `plane.planes[].runner = {flag:'ELECTRON_RUN_AS_NODE', moduleFlag:'--input-type=module', …}`）；`smoke:3292-3327` 源码面同时扫 `plane-resolver.mjs` + `asar-reader.mjs`，9 个字面量 + shimNames + `entryCountCap/maxLinkHops` 与 asar-reader **真实导出**交叉核验 |
| **P3-1** 拆 SCHEMA_VERSION / AUX | **PASS** | `preflight:84` `SCHEMA_VERSION=2`（行级/NOT_RUN）；`:87` `SCHEMA_VERSION_AUX=1`；`:809`（surfaces）、`:1264`（explain）用 AUX。实测 `--surfaces --json` 与 `--explain --json` 均 `schemaVersion=1` |
| **P3-2** RISK-C11 文案 | **PASS** | `docs:505` 改为「**修复前**取后者 = 旧缺陷；**COMPAT-024 后**取桌面（身份平面），两平面代际不同时 PLANE_MISMATCH 显式报告」 |
| **P3-3** ppid 限制解析成功也披露 | **PASS** | `plane-resolver:562-566` 增 `ppidReason`；`:597-606` 解析成功时 `reason` 拼接 `ppidReason`；实测 `sourceStatus.reason` 含「Node 无父进程镜像路径 API…」 |
| **P3-4** 已知移植偏差段 | **PASS** | `asar-reader:38-47`（parse_index 首 `{` / read_json 兜底 / 错误码收敛三值→两值）；`plane-resolver:35-45`（`_sibling_executable` 未移植 / 无前缀不要求恰 1 命中 / profile 锚点上溯） |
| **P3-5** profileCandidates 全序 | **PASS** | `plane-resolver:189-207` 新增全序导出；`preset-schema-face:181-183` 改用 `profileCandidates` 逐个尝试，兜底恢复 |
| **P3-6** ⑦ link/环/跳数/content_base 用例 | **PASS（带注）** | `test:548-618`：自建最小合法 asar（`buildAsar` 的 `content_base = 8+payload_size` 自洽）；link 链 `a>b>c` + `readFile('a')='hi'` + `has/readFile` 缺失 + `entryCount=3` + 环 ⇒ ASAR_UNREADABLE + 8 跳通过/9 跳拒绝 + `parseHeader` 公式。**注**：环断言判别力弱（见 P3-2） |
| **P3-7** 身份平面不再混入解析字段 | **PASS（带注）** | `preflight:371-375` `primary = planeToLegacy(authority)`（不再覆盖 `dshDir/profile`）；`plane.dshPackage` 由 `identityPackageOf`（`:272-278`）给出 asar 形态；`plane.profile` 取 `resolver?.profile`（`:1009`）并在 `docs:344-347` 明示归属 |

### 2.2 回归项（R1 已 PASS）

| 项 | 判定 | 证据 |
|---|---|---|
| A1 `content_base=8+payload_size` | **PASS** | `asar-reader:101`、`:326` 未变；⑦ 用例再证 |
| A2 link 跳转 + 环检测 | **PASS** | `asar-reader:198`（跳数）、`:200`（环）未变 |
| A3 `count_entries` 有界 | **PASS** | `asar-reader:216` `seen >= cap` 未变 |
| A4 代际判定 + asar 内 hasAgentPreset | **PASS** | 真跑 `decl-0.2.2`/`0.2.2-rc.5` 未变 |
| B6 `PLANE_UNUSABLE` 不落后续源 | **PASS** | `plane-resolver:764` 早退未变；③ 仍绿 |
| B7 隐式/显式语义 | **PASS** | 显式 6 点/隐式 3 源未变；⑥⑧ 新增用例验证 |
| D11/D12 零 spawn / 零写 | **PASS** | imports 未变（`asar-reader:54`、`plane-resolver:47-49`）；grep 仅注释命中 |
| E15 smoke 双向 ⊆ | **PASS（增强）** | env 项真双向；新增 9 字面量 + shim + 数值交叉核验 |
| E16 items/revisions/anchors | **PASS** | 实测 items=53、revisions=31、last=COMPAT-024、faces=6；anchors 78 FAIL=0 |
| F17 schemaVersion 1→2 | **PASS（修正）** | 行级=2、AUX=1；docs §7.3 同步 |
| F18 `--desktop-root` 首位 | **PASS** | `preflight:330-331` 未变；披露未变 |
| F19 preset-schema-face | **PASS（增强）** | 改用 `profileCandidates` 全序 |
| F20 超范围改动 | **PASS** | `git diff -w` ≡ `git diff`（无空白-only 改动）；numstat 与自报面一致；无新增产品文件 |

---

## 3. 新增用例判别力（⑥⑦⑧）

| 用例 | 判别力 | 独立变异证据 |
|---|---|---|
| ⑥ process-ancestor 损坏 asar | **强** | M3（回退 P1-2 为静默跳过）⇒ `FAILED (23)`，⑥ 红：`exit 0 ≠ 3`、`verdict OK ≠ PLANE_UNUSABLE`、`planes 3 ≠ 1`、`仍产出 profile-resolve` |
| ⑦ asar-reader 纯函数面 | **强（环子断言弱）** | M4（删 `chain.includes` 环检测）⇒ **`PASSED (24)` 仍绿**——环被跳数上限（9 跳）以同一 `ASAR_UNREADABLE` 捕获，环断言无法区分「环检测」与「跳数上限」。link/readFile/8-9 跳/content_base 子断言独立（删 link 跟随 ⇒ `readFile('a')≠'hi'` 红；删跳数 ⇒ 9 跳不抛红） |
| ⑧ 纯桌面 NOT_RUN | **强** | M5（`if (false)` 移除分支）⇒ `FAILED (23)`，⑧ 红：`exit 1 ≠ 3`、`errors[0] MODULE_NOT_FOUND ≠ PLANE_CLOSURE_UNRESOLVED`、`summary.fail 43 ≠ 0`、`rows 61 ≠ 0` |

**结论**：⑥⑧ 有独立判别力；⑦ 整体有判别力，但**环子断言不独立**（P3-2）。无「恒真」用例。

---

## 4. 独立变异复跑记录

**基线 SHA256**（与 Developer 自报一致）：

```
plane-resolver.mjs  F40ADB0567A4B6E090C478BCDE9094763DD27FED79C50F0DC0101406765EC511
asar-reader.mjs     3C76E412A8A34CFB5C533287049F3EE496926AD617E26BD886EBEC0652B233F8
preflight script    695F2818CAF207ECA71DDAAC6A2BA6E7D04597D51CCCA56C83F9B8DA2905E6EC
```

### M2（Developer 同款）— `resolvePlanes` 末尾过滤可用 desktop-asar 平面

```diff
-  return planes
+  return planes.filter((plane) => !(plane.channel === 'desktop-asar' && plane.usable === true))
```

| 读数 | 实测 |
|---|---|
| 变异后 `preflight --json` | `exit=0 generation=decl-0.2.1 hostVersion=0.2.1-rc.2 confidence=profile channel=profile-resolve verdict=OK ok=true` |
| 变异后 preflight test | **`PREFLIGHT TEST FAILED (22)`**，exit 1；红项 = ①（7 条断言）+ ⑧（3 条断言） |
| 变异后 smoke | `SMOKE DONE: 381 passed, 0 failed`，exit 0（smoke 不 spawn CLI，不承担平面解析判别力——Developer 已如实说明） |

### M3 — 回退 P1-2（`return failures.length > 0 ? [failures[0]] : planes` → `return planes`）

`PREFLIGHT TEST FAILED (23)`，⑥ 红（`exit 0 ≠ 3`、`verdict OK ≠ PLANE_UNUSABLE`、`planes 3 ≠ 1`、`仍产出 profile-resolve`）。

### M4 — 删除 `chain.includes` 环检测（保留跳数上限）

`PREFLIGHT TEST PASSED (24)` —— ⑦ 仍绿，证明环子断言不独立（P3-2）。

### M5 — `if (resolver === null && primary.channel === 'desktop-asar')` → `if (false)`

`PREFLIGHT TEST FAILED (23)`，⑧ 红（`exit 1 ≠ 3`、`errors[0] MODULE_NOT_FOUND`、`summary.fail 43`、`rows 61`）。

### 还原核验

| 文件 | 基线 SHA256 | 还原后 | 一致 |
|---|---|---|---|
| `plane-resolver.mjs` | `F40ADB05…5EC511` | 同左 | ✅ |
| `asar-reader.mjs` | `3C76E412…B233F8` | 同左 | ✅ |
| `scripts/preflight-preset-rows.mjs` | `695F2818…05E6EC` | 同左 | ✅ |

还原后 `git status --porcelain` 与基线一致（9 M + 3 原有 ?? + `docs/review/COMPAT-024-R1.md`）；`git diff --stat` = 9 files, +726/−84。**无残留。**

---

## 5. P2（1 条）

### P2-1 纯桌面环境 + 宿主注入 env 下测试套件自身红 2 项

- **问题**：在「只有桌面应用、无 npm 全局」的目标环境里，若测试从宿主子进程运行（`DSH_INSTALL_DIR` 被注入），套件红 2 项：
  - ② 顶层真跑分支（`test:89-100`）断言 `errors 应仅含 ENV_UNDECIDABLE`，而正确结果是 `PLANE_CLOSURE_UNRESOLVED`；
  - ① 强断言（`test:366-387`）读取 NOT_RUN 报告缺失的顶层 `generation`/`hostVersion`/`confidence` ⇒ 4 条误报。
- **证据**（模拟 `DSH_INSTALL_DIR=<真桌面 asar>`、`DSH_HOME=<空>`、`PATH=<空>`、`DSH_NODE_EXECUTABLE=''`）：
  ```
  FAIL 真实仓内真跑（无宿主平面环境）：errors 应仅含 ENV_UNDECIDABLE
  FAIL COMPAT-024 ① 本机真跑（桌面平面强断言）：generation undefined ≠ decl-0.2.2；hostVersion undefined ≠ 归档内实测 0.2.2-rc.5；…；confidence undefined ≠ desktop
  PREFLIGHT TEST FAILED (22)
  ```
- **影响**：仅测试可移植性/内部一致性；产品代码行为正确（⑧ 已断言 PLANE_CLOSURE_UNRESOLVED）。开发机（桌面+npm 全局）与无桌面 CI 均绿。
- **修法**（二选一或并用）：
  1. ② 的 exit-3 分支接受 `ENV_UNDECIDABLE` **或** `PLANE_CLOSURE_UNRESOLVED`（后者转 ⑧ 口径断言）；
  2. ① 在 `report.verdict === 'NOT_RUN'` 时改断言 `plane.channel==='desktop-asar'` + `errors[0].code==='PLANE_CLOSURE_UNRESOLVED'`，跳过 generation/hostVersion/confidence 三条；
  3. （可选，产品侧）`notRun` 报告在 `primary !== null` 时补顶层 `generation`/`hostVersion`/`confidence`，使 NOT_RUN 报告与完整报告同形。

---

## 6. P3（6 条）

| # | 项 | 证据 | 建议 |
|---|---|---|---|
| P3-1 | NOT_RUN 报告缺顶层 `generation`/`hostVersion`/`confidence`（即使身份平面已知） | `preflight:857-882`；P2-1 的 ① 误报即由此放大 | 在 `primary !== null` 时补三字段（与 docs §7.3 示例同形） |
| P3-2 | ⑦ 环子断言不独立 | M4 删环检测后 ⑦ 仍绿（跳数上限以同一 `ASAR_UNREADABLE` 捕获） | 断言 `error.detail` 含「环」（环文案）而非仅错误码；或断言 `linkChain` 长度 |
| P3-3 | 失败时 `sourceStatus` 出现重复 `process-ancestor` 条目 | `plane-resolver:594`（逐失败）+ `:597-606`（汇总）⇒ 实测 `process-ancestor/unusable \| process-ancestor/unusable` | 合并为一条（逐失败细节放 `failures[]` 子字段） |
| P3-4 | SKIP 汇总行未含 skip 数 | `test:657-658`：`PREFLIGHT SKIPPED (2)` 与 `PREFLIGHT TEST PASSED (22)` 分两行；CI 只 grep 末行会漏读 | 末行改为 `PASSED (22, skipped 2)` 或 CI 显式 grep SKIPPED |
| P3-5 | smoke「双向 ⊆」仍只对 env 项真双向 | `smoke:3292-3327`：9 字面量 + shimNames 为契约→源码单向；数值上限为交叉核验 | 标题/注释如实标注「env 双向、其余单向」，或补源码→契约提取 |
| P3-6 | `plane.profile` 仍取 `resolver.profile`（身份平面自身 profile 为 null） | `preflight:1009`；`docs:344-347` 已明示归属 | 可接受（已文档化）；若追求字段名即事实，可改名 `resolverProfile` 或在身份平面省略该键 |

---

## 7. 新增风险检查

| 检查 | 结论 |
|---|---|
| 新 fail-open？ | **无**。P1-2 修复把隐式源损坏改为硬失败；P2-1 把「闭包不可达」改为 NOT_RUN（既不 PASS 也不假 FAIL） |
| 新 spawn？ | **无**。两模块 imports 未变（`node:fs` 只读 API + `createRequire` + `node:path`）；预检脚本的 `execFileSync('npm', …)` 为既有代码 |
| 新写宿主路径？ | **无**。两模块零写 API；预检脚本不写宿主目录 |
| 语义扩大风险 | `sourceProcessAncestor` 现在对「可执行文件旁任何不可读/非 DSH 的 `resources/app.asar`」硬失败（不再仅 DSH 宿主）。属 P1-2 要求的有意收紧；detail 区分「归档不可读」与「无安装锚点」，可接受 |
| 回归破坏？ | **无**（§2.2 全 PASS） |

---

## 8. 还原与纪律

- 变异仅触及 `lib/host-compat/plane-resolver.mjs`、`lib/host-compat/asar-reader.mjs`、`scripts/preflight-preset-rows.mjs`，全部在 `finally` 中从 `%TEMP%` 备份还原。
- 还原后 SHA256 与基线逐字节一致（§4 表）；`git status --porcelain` 与基线一致；`git diff --stat` = 9 files, +726/−84。
- 未 commit、未写 `.governance/`、未修改任何产品代码（仅本报告为新增交付物）。

---

**最终判定：APPROVED_WITH_NOTES**（P0=0 / P1=0 / P2=1 / P3=6）。R1 两条 P1 已实质修复且判别力经独立变异验证；建议 merge/push，P2-1（测试可移植性）同批或紧随修复，P3 可选。

