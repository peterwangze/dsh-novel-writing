# COMPAT-032-R9 终审（v0.7.0 发布放行判断）

- **评审对象**：HEAD `2bea4a3` + 当前工作树的 v0.7.0 发布批（含 3 个已 staged 文件与其余未 staged/未跟踪文件；索引不一致见 §2）。
- **方法**：只读源码 + 四道门禁实跑 + 独立临时 git 仓库（mixed-null 字节级复现，未改产品文件）。
- **日期**：2026-12-16

审查结论：NEEDS_CHANGE

**摘要**：R8 的 P1（mixed-null 部分写入）、P2（基版守卫）、P-04（行为测试）在**工作树**中已真实修复；smoke 391/0、anchors 80 段 FAIL=0/WARN=19、preflight 26、validate PASS、`REBASE TEST PASSED (15)`，独立 mixed-null 复现也证明**契约字节完全未变**。但**当前不能按原样提交/tag/push**：索引里是旧工具与 0.6.4；REL-011 的验收是 390 而最终树是 391；CHANGELOG 仍写「工具撤回、未交付」。这三项是发布阻断，均只差发布装配/记录修正，**不需要再改产品代码**。

## 一、代码与工具复核（通过）

### P1 mixed-null：独立复现字节不变

临时 LF 仓库（30 行；第 20 行删掉；条目 `1.1: L10-L20` + `1.2: L25`，`1.2` 本可映射到 `L24`）：

```
~ 1.2 [src/target.js]
    L25
 -> L24
! 1.1 declared line was deleted/rewritten: L10-L20

REFUSED: 1 条可映射，但有 1 条未解决 ⇒ 一个字节都不写（全有或全无）
exit=2 bytesSame=True
```

即：**多段条目任一段 null → 整条不写；同次其它可映射条目也不写；文件字节不变**。R8 P1 已闭合。

### P2 基版守卫

`node scripts/rebase-contract-lines.mjs --rev e50ec0d --skip 3.2,3.8`（只读）在真实契约上 exit 2：5 条计划写入、5 条被 symbol 候选守卫判可疑，输出 `REFUSED`，未写盘。注意守卫是启发式（2.10/2.11/3.3/3.4/3.7 的候选仍能匹配，未逐条拦下）；**全有或全无**保证了本次仍不落盘，因此不构成发布阻断，列为 P3 加固项。

### P-04 与门禁

| 命令 | 实跑读数 |
|---|---|
| `node test/rebase-contract-lines.test.mjs` | **REBASE TEST PASSED (15)** |
| `node test/smoke.mjs` | **SMOKE DONE: 391 passed, 0 failed** |
| `node scripts/acceptance-smoke.mjs` | **SMOKE DONE: 391 passed, 0 failed** |
| `node scripts/verify-contract-anchors.mjs` | **共 80 段；FAIL = 0；WARN = 19** |
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (26)** |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED（schema-face: PASS）** |
| `node scripts/rebase-contract-lines.mjs`（默认 HEAD） | **NO CHANGE** |
| `node --check`（tool/test/smoke/contract/client） | 全 0 |

## 二、P0-1：索引里不是发布字节（发布阻断）

`git diff --cached --stat` 只有 3 个文件（153/10）；实际发布批多数在**工作树**：

- `git show :package.json` = **0.6.4**；工作树 = **0.7.0**；
- `git show :scripts/rebase-contract-lines.mjs` = **旧 115 行版本**（含 R8 P1 的 `UNRESOLVED`/部分写路径）；工作树 = 修正后 **159 行**；
- staged `test/smoke.mjs` 不含 391 断言；工作树才含；
- `test/rebase-contract-lines.test.mjs`、`docs/release/release-checklist-0.7.0.md`、`.governance/*`（DEC-168/EVD-177/plan/runtime/ledger）均**未 staged 或未跟踪**；`CHANGELOG.md`/`README.md`/`package.json`/`test/smoke.mjs` 为未 staged 修改。

**结论**：现在执行 `git commit` 会提交 **0.6.4 + 旧工具 + 无 391 看护**，不是评审过的 v0.7.0 树；发布后 smoke 的 391 断言和测试文件也不在提交里。

**最小修法**：只 stage 发布所需集合（不碰 R4~R8 历史报告），然后逐项核验：

```text
git show :package.json                      # 必须 0.7.0
git show :scripts/rebase-contract-lines.mjs # 必须 159 行/“全有或全无”
git show :test/smoke.mjs                    # 必须含 391 断言
git show :test/rebase-contract-lines.test.mjs
git show :docs/release/release-checklist-0.7.0.md
git diff --cached --check                   # 必须 0
```

## 三、P0-2：REL-011 验收 390 vs 最终 391；REL-012 缺失（发布阻断）

- `.governance/flow-unit-runtime.json` 的 **REL-011**（v0.7.0）登记 `["node","scripts/acceptance-smoke.mjs"]` + `SMOKE DONE: 390 passed, 0 failed`，gate history 也是 **390** 的 evidence；当前 wrapper 实跑是 **391**。
- 更早的 **REL-011 是 v0.6.3 发布**（plan-tracker:210，已发布）——发布 ID 被复用；**DEC-168 明确写「新增 REL-012 单元推进」并要求 391**，但 runtime 中**没有 REL-012**。
- 因此：现有 REL-011 的通过证据**不覆盖最终发布树**；release checklist `REL-011` + 391、EVD-177 仍写 390，三者互相矛盾。以 390 证据 tag v0.7.0 属于**用旧证据发布新树**。

**最小修法**：新建 **REL-012**（不要复用 REL-011），登记 `["node","scripts/acceptance-smoke.mjs"]` + `SMOKE DONE: 391 passed, 0 failed`（带用户裁决的 authority），`loop verify --unit REL-012` 通过后，把 checklist 提交序列、EVD-177（或新增 EVD）、plan-tracker 发布行统一改到 REL-012/391；REL-011 v0.6.3 保持历史。不要伪造 391 的 observation。

## 四、P0-3：CHANGELOG 仍写「工具撤回、未交付」（发布阻断）

v0.7.0 的 `CHANGELOG.md:60-63` 明写：

> **契约 `line` 回写工具本轮撤回，未交付**……已删除并把根因登记为增量四的前置

但同一 release 的 `CHANGELOG.md:36-37` 已写该工具行为测试接入，release checklist 也写「重新交付」，当前 staged/工作树确实交付 `scripts/rebase-contract-lines.mjs`。这是**用户可见发布说明的自相矛盾**：发布后用户会读到「未交付」。`plan-tracker` 的 COMPAT-032 行也仍写「回写工具因写坏契约撤回，登记为增量四前置」。

**最小修法**：按 **DEC-168** 改 0.7.0 段：说明旧工具已撤回、R8 返工版以 hunk 为唯一事实源并重新交付；删掉「本轮撤回/未交付/增量四前置」的当前时态；plan-tracker 同步。release checklist 已是正确口径，可对齐。

## 五、P3（明确不拦发布）

- `.governance/plan-tracker.md:183` 的 COMPAT-031 行标 `done` 且验收读数仍写 390，而旧 COMPAT-031 unit 仍 failed/active；release checklist「治理侧登记缺陷」已如实记录。建议改成「已随 v0.7.0 交付（旧 unit 失败登记见 checklist；发布验收由 REL-012 承载）」，避免被读成旧 unit 已通过。**不拦发布**（发布验收走 REL-012）。
- `git diff --check` 在工作树有 **581 行 trailing whitespace**（集中 `.governance/plan-tracker.md` 的整文件改写）；不拦功能发布，但建议提交前清理或避免整文件重写。staged `--check` 当前为 0。
- `plan-tracker` REL-011 v0.6.3 行与 runtime 新 REL-011 的 ID 冲突已在 P0-2 要求用 REL-012 解决；P3 仅提醒旧行保留。
- symbol 候选守卫是启发式（见 §1），不能证明「同一基版只用一次」；当前靠全有或全无兜底。建议后续加显式 rebase 基版标记；**不拦本次发布**。
- 工具成功路径用 `writeFileSync` 直接写、`source.replace` 首处替换；当前契约无重复 `line` 值，暂不触发。**不拦发布**。
- 本 R9 报告尚未跟踪；作为本轮 review 证据可按需 stage。R8 按要求保持不动（不要求，不拦发布）。

## 六、发布建议

**不放行当前索引的提交/tag/push**。按 §2~§4 修正后，代码与门禁本身已满足 v0.7.0（无需再改工具/契约/测试）；重新生成 REL-012 的 391 验收证据并复跑四道门禁即可发布。提交信息首行仍可用 `REL-012: 发布 v0.7.0（…）`，不要沿用旧 REL-011/390。

unresolved_blockers=3（P0：索引/版本/旧工具未 staged；REL-011 验收 390 vs 最终 391 且 REL-012 缺失；CHANGELOG 仍称工具撤回/未交付）
