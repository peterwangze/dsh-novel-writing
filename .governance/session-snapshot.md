# 会话快照（2026-12-16：COMPAT-031 修复 + COMPAT-032 增量三重交付 + v0.7.0 发布）

## 本轮（2026-12-16 第三轮）交付

| 项 | 产物 | 结论 |
|---|---|---|
| **COMPAT-031 修复** | `lib/client.js`：`resolveConversationViewArea` / `resolveConversationHeader` / `isContentsBox` / `reportAnchor` / `findSidebarEl` 槽位钩子；契约 items 3.2/3.8 + `regionLiterals.domSelectors/domAttributes` | 提交 **2bea4a3**（5 文件 +259/−15） |
| **COMPAT-032 增量三** | `scripts/rebase-contract-lines.mjs`（hunk 为唯一事实源 / 逐条独立映射 / 全有或全无 / 默认 dry-run）+ `test/rebase-contract-lines.test.mjs`（五场景，15 断言）+ `scripts/acceptance-smoke.mjs` | 十条 `items[].line` 按 e50ec0d 回写；smoke 385 → **391** |
| **v0.7.0 发布** | `package.json` 0.7.0、`CHANGELOG.md` 0.7.0 段、`README.md`、`docs/release/release-checklist-0.7.0.md`（实跑读数回填） | 提交 **0dd244d**；annotated tag **v0.7.0**（0ddb9caa）；已推送 origin（main + tag） |
| 评审 | `COMPAT-031-R1/R2/R3`（R3 APPROVED）、`COMPAT-032-R8/R9/R10`（R10 **APPROVED，unresolved_blockers=0**） | R8/R9 的 P1 与三个 P0 全部当场闭环 |
| 决策 | **DEC-168**（回写工具重交付，反转 R7 的撤回结论） | 依据：hunk 事实源 + 全有或全无 + 五场景测试 |
| 证据 | EVD-177（发布读数）、EVD-178（tag/push 落地） | — |

## 门禁读数（提交后复跑）

smoke **391 passed / 0 failed** · `verify-contract-anchors` **80 段 FAIL=0（WARN=19）** · `validate-preset` **PASS** · `preflight-preset-rows` **26 PASS** · `rebase-contract-lines.test` **15 PASS**。

## 必须记住的三条事实

1. **治理验收命令口径**：`command_observation_passes()` 要求**整段 stdout 完全相等**，所以登记 `node test/smoke.mjs` 永远不可能通过（数百行 `ok …`）。必须用 `scripts/acceptance-smoke.mjs` 这类只输出末行汇总的包装器。COMPAT-031 单元因此成了永不可能通过的死登记，已如实记入发布清单「已知边界」，**不记为通过**。
2. **单元契约登记后不可改写**：`loop start` 对已存在单元报 `different_contract`；带 `--check-command` 的单元**不接受 G6 评审回执**（`_validate_review_inputs` 直接拒绝）。因此「需要评审回执的提交」必须用**不带 `--check-command`** 的单元，再 `review-record --unit … --gate G6 --bind-file …` → `loop gate` 落地回执。
3. **评审角色名必须是注册表键**：`loop-engineering-registry.json` 的 `reviewer_gates` 里 G6 只认 **`code reviewer`**（带空格）；写 `reviewer` 会被 `reviewer_gates()` 判为不签 G6，回执对提交钩子无效。

## 未做 / 待跟踪

- COMPAT-031 的**真机像素级目检**未做（探针夹具 401 / GUI 停在登录页）⇒ 登记 **COMPAT-033**（几何断言）。
- COMPAT-031② 是**稳定性硬化**，不是修复已确证症状（旧兜底偶然命中 `.sidebarCol`）。
- `.ta_splitClose` / `dsh:split-claim` 在 0.3.0 宿主 0 命中，插件侧保持 no-op。
