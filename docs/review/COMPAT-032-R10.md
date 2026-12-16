# COMPAT-032-R10 发布终审（v0.7.0 staged 批次）

- **评审对象**：当前 staged index（29 文件，1537+/30−）；HEAD `2bea4a3`；工作树与 index 的 tracked 文件一致（`git diff --name-only` 为空）。
- **方法**：staged blob 直读 + 工作树实跑门禁 + `git diff --cached` 核验；未修改 R4/R5/R6/R7/R8/R9。
- **日期**：2026-12-16

审查结论：APPROVED

**摘要**：R9 的三个 P0 已消除。29 个 staged 文件是 v0.7.0 的完整发布字节：package 0.7.0、修正版回写工具、391 条 smoke 看护、153 行行为测试、91 行发布清单、REL-012 的 391 验收证据；worktree/staged 一致，`git diff --cached --check`=0。四道门禁与 REL-012 全部通过。可以按 `REL-012: 发布 v0.7.0（…）` 提交，并打 annotated tag `v0.7.0` + push。

## 一、发布字节核验（通过）

- `git diff --cached --stat`：**29 files, 1537 insertions(+), 30 deletions(-)**；无 `.lock`/`.scratch-*` 被 staged（两个零字节 `.lock` 仍是未跟踪文件，见 P3）。
- `git diff --name-only` 为空；`git diff --cached --check`=0；`git diff --check`=0。PowerShell 造成的混合行尾已清理，staged 统计回落到语义改动（plan-tracker 5 行、CHANGELOG 29 行、smoke +14、evidence +3）。
- `git show :package.json` ⇒ **`"version": "0.7.0"`**。
- `git show :scripts/rebase-contract-lines.mjs` ⇒ **159 行**（注：来函写 160，实测 staged 为 159；内容已含 `全有或全无`、`if (!write)` 默认 dry-run 守卫与 `REFUSED` 分支，非功能性差异）。
- `git show :test/smoke.mjs` ⇒ 含 R8 P-04 的行为测试断言块（调用 `test/rebase-contract-lines.test.mjs`，锁 `全有或全无` / `if (!write)`），且 A-F9 在实跑中为 391 ≡ 391。
- `test/rebase-contract-lines.test.mjs` = **153 行**，`docs/release/release-checklist-0.7.0.md` = **91 行**，均已在 staged。
- `EVD-177` = REL-012 / 391 / `REBASE TEST PASSED (15)`；release checklist 提交序列 = **REL-012**；plan-tracker 新增 REL-012 行（v0.7.0 / done）。
- `CHANGELOG.md` 0.7.0 段已改为「初版撤回、按四条根因重写后交付（DEC-168）」，不再有「本轮撤回/未交付/增量四前置」的当前时态；plan-tracker COMPAT-032 行同步为初版撤回/重写交付。
- R9 的独立 mixed-null 证据仍成立：多段 null、另一条可映射时工具 exit 2，契约字节不变；本轮工具与测试未回归（15 场景全绿）。

## 二、REL-012 验收与门禁（通过）

- `REL-012`：`["node","scripts/acceptance-smoke.mjs"]` + `SMOKE DONE: 391 passed, 0 failed`，gate G6 **passed / APPROVED**；evidence `99542e…` 的 stdout 为 `SMOKE DONE: 391 passed, 0 failed`。
- `REL-011` v0.6.3 的历史 plan-tracker 行未被改写。
- 实跑：

| 命令 | 结果 |
|---|---|
| `node test/smoke.mjs` | **SMOKE DONE: 391 passed, 0 failed**（A-F9 391≡391） |
| `node scripts/acceptance-smoke.mjs` | **SMOKE DONE: 391 passed, 0 failed**（exit 0） |
| `node scripts/verify-contract-anchors.mjs` | **共 80 段；FAIL = 0；WARN = 19** |
| `node test/rebase-contract-lines.test.mjs` | **REBASE TEST PASSED (15)** |
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (26)** |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED（schema-face: PASS）** |
| `node scripts/rebase-contract-lines.mjs` | **NO CHANGE**（exit 0，默认 dry-run） |
| `node --check`（tool/test/smoke/contract/client） | 全 0 |

## 三、P3（明确不拦发布；可在提交前/后清理）

1. `.governance/plan-tracker.md:183` 的 COMPAT-031 行仍写 `done` + `smoke 390/0`，未按来函所述补「旧 unit 失败登记 + REL-012 承载」；release checklist「治理侧登记缺陷」已如实说明旧 unit 不记为通过，故不改变发布结论，但建议把该行读数改为「见 REL-012/391」并注明旧 unit failed。
2. `.governance/flow-unit-runtime.json` 仍保留 **REL-011 v0.7.0 completed/passed @390**（这是 R9 前的废弃尝试）；发布记录已统一用 **REL-012 @391**，不构成发布 gate 冲突，但建议标记 `superseded` 或从 v0.7.0 单元表移除，避免审计歧义。
3. 来函称工具 160 行，staged 实测 **159 行**；内容/门禁均通过，仅计数陈述需校正。
4. `REL-012` 的 `root_contract.authority` 仍为 **「未指定」**；`loop verify` 已通过，且 DEC-168 有用户裁决依据，不拦发布，但建议补 authority 记录。
5. COMPAT-032 的 plan 行仍为 `in-progress`（增量三已交付）；属计划表状态未收口，不拦发布。
6. 两个未跟踪零字节锁文件 `.governance/plan-tracker.md.lock`、`.governance/plan-tracker.md.ops.jsonl.lock` 未 staged，不在 29 文件中；提交前可删除或忽略。
7. R10 报告本身未 staged（R9 已由本批 staged）。若流程要求「最终评审在提交内」，请在提交前补 stage R10；仅作为评审证据，不拦发布。
8. `CHANGELOG.md` 新纪律句「另一个字节都不写」应为「一个字节都不写」；文字问题，不拦发布。

**提交建议**：按 29 个 staged 文件提交，首行 `REL-012: 发布 v0.7.0（…）`；随后 annotated tag `v0.7.0` + push。R4/R5/R6/R7/R8/R9 内容均未被本轮修改。

unresolved_blockers=0
