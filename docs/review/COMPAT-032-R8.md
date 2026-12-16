# COMPAT-032 增量三 · R8 独立评审（契约十项行号回写 + 回写工具）

- **评审对象**：HEAD `2bea4a3` + **staged** 3 个文件：`lib/host-contract.mjs`（10 增/10 删，仅 `line:` 字段）、`scripts/rebase-contract-lines.mjs`（新增 115 行）、`scripts/acceptance-smoke.mjs`（新增 28 行）；未提交。
- **轮次/基线（重要）**：`docs/review/COMPAT-032-R4.md` 是 HEAD 中**增量二 R4**（`b1d5258…`，被 `.governance/review-COMPAT-032-R2.md` 钉住），不得覆盖；R5/R6/R7 也已存在。**R7（基线 e02b4ac，报告随 e50ec0d 提交）以「撤回回写工具」为 APPROVED 基线（385/0，无工具）**；本轮是 R7 之后**重新引入** `rebase-contract-lines.mjs` + 包装器 + 十条（390/0），故按序记为 **R8**。R7 的撤回结论被本轮反转，需 lead 的决策记录说明；否则属 C-04/治理一致性风险。
- **工作树说明**：另有未 staged 的 `.governance/*`、`README.md`、`CHANGELOG.md`、`package.json` 变化，不属本次 R8 staged 集，未纳入评审。
- **方法**：只读源码 + 门禁实跑 + 临时 git 仓库副本（未改任何产品文件）。
- **日期**：2026-12-16

审查结论：NEEDS_CHANGE

**摘要**：十项 `items[].line` 回写**本身正确**——逐段与 `e50ec0d` 对应区间的内容**完全相等**，F5d/F5d′/anchors 全绿，smoke **390/0**。但新增回写工具在「多段 line 中某段映射为 null」时会**部分写入**（已用临时仓库复现，违反其自述「不猜落点」），且工具/包装器没有 P-04 看护；重复使用旧 `--rev e50ec0d` 会**二次位移**（已 dry-run 复现）。因此 R8 不能按当前工具放行；十项行号无需再改，修工具/补看护后复跑即可。

## 一、十项行号核对（全部通过）

以 `e50ec0d:lib/client.js` 为基准，对每条新 `line` 的**每一段**做逐行比对：内容与基准区间**完全相同**（纯插入/删除的精确平移，不是 token 猜测）。F5d（范围型）、F5d′（单行型）、`verify-contract-anchors` 均绿。

| 条目 | 旧 → 新 | 实读锚点 |
|---|---|---|
| 2.3 | `L7620` → `L7735` | `const inject = ['slots']` |
| 2.10 | `L2266-L2325` → `L2361-L2420` | `function makeSessionsHookReactive(ctx) {` … `}`；区间含 `sessions.list`/`getSnapshot`/`subscribe` |
| 2.11 | `L2408-L2457` → `L2503-L2552` | `const launcher = {` … `return false`；区间含 `launcher.sessions`/`sessions.open` |
| 2.12 | `L7656-L7664` → `L7771-L7779` | `const offServiceEvent = typeof ctx.on === 'function'` … `})`；含 `ctx.on('internal/service')` |
| 2.13 | `L7704-L7736` → `L7819-L7851` | `ctx.slots.inject('settings.section', …` … `))`；含三槽位与 register |
| 3.3 | `L1877-L1927 / L1780-L1865 / L1531-L1543` → `L1964-L2014 / L1867-L1952 / L1531-L1543` | `applyDrawer()`、`snapshotViewArea()`、`VIEW_AREA_TOKEN_VALUES` |
| 3.4 | `L6676 / L6735 / L6934` → `L6791 / L6850 / L7049` | `6791` 为 `--dsw-alias-*` 映射；`6850/7049` 为 `--nv-*` 消费块（旧契约同段，非本次新增） |
| 3.5 | `L2074-L2083` → `L2161-L2170` | `taClose` / `dsh:split-claim` CustomEvent / `findConversationRoot` |
| 3.6 | `L2097-L2112 / L2116-L2124` → `L2189-L2204 / L2208-L2216` | `ResizeObserver` / `MutationObserver(attributeFilter:['data-phase'])` |
| 3.7 | `L1502 / L1510 / L1511 / L1599 / L7781 / L8134` → `L1502 / L1510 / L1511 / L1599 / L7896 / L8249` | 六个持久化键；前四段在插入点之前，保持原位 |

人工抽查 2.10 / 2.11 / 3.4 / 3.7 均命中 symbol 声明的构造；3.4 的 6850/7049 是 `--nv-*` 消费块而非宿主 `--dsw-alias` 字面量，但旧契约同段、本轮只做平移，不构成本次新错位。

## 二、工具判别力（P1：mixed-null 部分写入）

**复现**（`%TEMP%\r4-rebase-null-test`，临时 git 仓库，复制工具与 `line-map.mjs`，未触仓库）：

- 基准文件 30 行；工作树在头部插 10 行并删除原第 30 行；契约条目 `line: 'L10-L20 / L30'`。
- 执行 `node scripts/rebase-contract-lines.mjs --rev HEAD --write`：

```
~ T.1 ... L10-L20 / L30 -> L20-L30 / L30
! T.1 ... declared line was deleted/rewritten: L30
written: lib/host-contract.mjs (1 item(s))
UNRESOLVED: 1 —— 这些条目必须人工重算，工具不猜
tool_exit=2
```

**结果**：文件被写成 `L20-L30 / L30`——第一段已位移、第二段保留旧值，**部分写入**且退出码 2。这直接违反工具头注释「映射结果为 null ⇒ 不写」与最终提示「工具不猜」。单段 null 会跳过整条（安全），但 `item.line` 多段（3.3/3.6/3.7 等）时 `touched` 仍会被另一段置真，进入 `if (write)` 分支。**P1（fail-closed 违例；本次十项未触发，但工具是本次交付物）**。

## 三、重复执行与 --skip（P2/P3）

- `node scripts/rebase-contract-lines.mjs --rev e50ec0d --skip 3.2,3.8`（dry-run，只读）明确显示十条**再次**平移：2.3 `L7735→L7850`、2.10 `L2361-L2420→L2456-L2515`、3.3 首段 `L1964→L2051`、3.7 后两段 `L7896→L8011`/`L8249→L8364`……即复制同一命令再跑一次会**二次位移**，工具无幂等/基版标记拦截。**P2**。
- `--skip 3.2,3.8` 是**本基版专用**的一次性列表，不随 `--rev` 自动推导；换基版后复用会漏回写或误跳过，命令本身没有记录基版。**P2**。
- `--rev` 默认 `HEAD`；提交后工作树干净时工具输出 `no change`（实测），对「提交后才发现十条过期」的修复无效，只能显式给旧 rev；头注释却把默认值描述为「自检」，易误导。**P3**。
- 当前契约 50 个 `line` 值无重复、51 个 `line:` 字段值也无重复，`source.replace` 的「首处替换」暂不会打错条目；但工具未做唯一性校验，属潜在风险。**P3**。
- 工具头注释称 COMPAT-031 实测「2.3 / 2.10 / 2.11 / 2.13 / 3.7 **五个**条目」，实际本次是**十条**；文档计数陈旧。**P3**。

## 四、C-04 / P-04

- **C-04 通过（代码层）**：staged 契约仅 10/10 行 `line:` 字段变化；两个脚本均为本任务所需的回写/验收接入，无冗余产品改动。**但决策层需注意**：R7 已批准「撤回工具」，本轮重新引入工具反转该结论；若任务/决策记录未更新，C-04 的一致性不成立（非代码冗余，属治理决策）。
- **P-04 未通过**：`test/smoke.mjs` 与 `scripts/*.mjs` 对 `rebase-contract-lines`、`acceptance-smoke` **零引用**；目前只有 `node --check`（两者均 0）。工具的核心逻辑（null、mixed-null、skip、重复执行）没有行为级看护，本次 P1 正是测试可捕获的类型。**必须补**（最小：临时 git 仓库 fixture 覆盖「纯插入映射 / 单段 null 不写 / mixed-null 不写 / 重复基版拒绝」；包装器可用 fixture 命令测 exit 与末行）。
- `acceptance-smoke.mjs` 自身行为正确：实跑输出恰为 `SMOKE DONE: 390 passed, 0 failed`，exit 0；但同样无测试。**P3**。

## 五、门禁（工作树，staged 内容）

| 命令 | 读数 |
|---|---|
| `node test/smoke.mjs` | **390 passed / 0 failed**（395 行 stdout；末行 `SMOKE DONE: 390 passed, 0 failed`） |
| `node scripts/verify-contract-anchors.mjs` | **80 段；FAIL = 0；WARN = 19** |
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (26)** |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED（schema-face: PASS）** |
| `node --check`（contract / rebase / wrapper） | 0 / 0 / 0 |
| `git diff --cached --check` | 0 |

这些门禁验证的是**回写结果**，不覆盖工具的 null/重复执行逻辑；不能替代 P-04。

## 六、流程死锁确认（COMPAT-031，写进报告，不改代码）

**死锁成立**，且有**两道独立**不可满足条件：

1. **命令/期望本身不可能相等**：`.governance/flow-unit-runtime.json` 的 COMPAT-031 登记 `acceptance_command = ["node","test/smoke.mjs"]`、`expected_output = "SMOKE DONE: 389 passed, 0 failed"`；`infra/checks/loop_receipts.py:12-18` 的 `command_observation_passes()` 要求**完整 stdout** 相等（仅容忍 CRLF 与末尾一个换行）。实际 smoke 输出 **395 行**、末行 **390 passed**——直接命令永远不可能等于声明串；即使期望改成 390，395 行仍不可能等于单行。
2. **不能改登记**：COMPAT-031 已有 `acceptance_command`，故：
   - `loop start` 同 unit 走 `_prepare_start`（`infra/loop_workflow.py:678-688`）→ `unit_already_exists / different_contract` 拒绝；
   - `review-record --gate G6` 在 `start_review_work` 后调用 `_validate_review_inputs`（`infra/review_record.py:2173-2185`；`infra/loop_workflow.py:1293-1296`）→ 直接拒绝「this unit requires its declared acceptance evidence」，**不能**用 review 绕过；
   - `loop revise` 的 **authorization** 路径前提是：`root_contract.authority` 必须是具名授权人（当前为 **未指定**；`infra/loop_alignment.py:402-405` 直接拒绝）、已登记 `DEC-n`、带 `message_id/source/sha256/quote` 的原始用户响应、`base_revision`/`criteria`/`--decision` 等；但即使全部满足，`loop_alignment.py:1103-1104` 仍规定「**changing a fixed command requires a newly authorized unit and acceptance operation**」——**不能**改本 unit 的 `acceptance_command`；counterevidence 只接受原验收下的证据（`:1072-1073`、`:1100-1102`），也不能改命令。
   - 因此该 unit 的 G6 永远无法通过；`require_task_exit`（`loop_receipts.py:343-363`）要求该 task 所有 unit 已 certified exit，旧 unit 会永久阻塞。

**最合规解锁**（不伪造证据）：

- 按 `authority_exit_remedy`（`infra/loop_alignment.py:84-89`）与 `revise` 的同一句：**记录用户决定 → 以具名授权人 re-intake 一个「新 unit + 新 acceptance operation」**。新 unit 应使用 `--authority <person>`、原 `--acceptance`、`--check-command '["node","scripts/acceptance-smoke.mjs"]'`、`--expect-output "SMOKE DONE: 390 passed, 0 failed"`（inner/G6），再 `loop verify --unit <new>`；`acceptance-smoke.mjs` 已实测只输出该末行、exit 0，能精确匹配。
- 旧 unit 的登记**不可**在协议内改写；不要编辑 `flow-unit-runtime.json`/authority ledger，也不要伪造 observation。旧 task 应作为**已知治理死锁**登记（risk/incident），新 unit 需用**新 task ID**，否则 `require_task_exit` 仍会因旧 unit 阻塞；不存在合法的「就地关闭旧 unit」命令。
- `loop revise` 即使补上授权人/决策，也只能改**criteria**（且仅限无固定命令的 unit），**不能**改本 unit 的固定命令；不要把它当作解锁路径。

## 七、最小修法

1. **P1（必须）**：在 `scripts/rebase-contract-lines.mjs` 中先对 `item.line` 的所有 token 计算映射数组；任一段 `null` ⇒ 记录 failure、`continue`，**不得**置 `touched`；若有 failure，**不写文件**（或至少该条完全不写），退出 2。补一个临时 git 仓库 fixture（mixed-null 必须断言文件字节未变）。
2. **P2（必须）**：`--rev` 改为显式必填（或至少打印基版警告）；增加一次性/幂等防护（例如映射后校验目标区间仍含 symbol 的非通用 token，失败即拒绝；或写入 `rebased_from` 标记）；`--skip` 写明「仅对本基版有效，换基版必须重算」，不要把旧命令写进可复用文档。
3. **P-04（必须）**：为工具补行为级测试（纯插入、单段 null、mixed-null、skip、重复基版拒绝），并接入 smoke/CI；包装器加一个 fixture 的 exit/末行测试。
4. **流程（必须另走）**：按 §6 新 unit/task + 包装器 + 390；十项行号与本 commit 的契约输出无需再改。

unresolved_blockers=1（P1：rebase 工具 mixed-null 部分写入；P-04 看护缺失；R7 撤回结论反转需决策说明、COMPAT-031 验收死锁见 §6，均属流程而非本改动代码缺陷）
