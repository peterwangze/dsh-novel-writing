# 发布检查清单 — v0.7.0（2026-12-16）

- **关联任务**：COMPAT-030（DSH 0.3.0 兼容面核查，含 `decl-0.3.0` 代际）、COMPAT-031（宿主 0.3.0 客户端布局：① 修复 + ② 稳定性硬化）、COMPAT-032（契约锚点双轨合一，三个增量）
- **版本**：`0.7.0`（minor——本版承载一整批兼容性看护工程 + 用户可见布局修复，按 0.x 阶段「次要版本承载功能批」口径升级）
- **发布通道**：GitHub annotated tag `v0.7.0`；该包不在 npm registry，不执行 npm publish
- **上一版本 / 回滚点**：`v0.6.4`
- **变更类型**：兼容性（宿主 0.3.0 适配）+ 修复（用户可见）+ 看护
- **数据迁移**：无新增迁移；沿用 `studio.v2` / `theme.v1` / `typography.v1`，回滚无需迁移数据

## 修复（用户可见）

| 缺陷 | 症状（用户视角） | 修复 |
|---|---|---|
| COMPAT-031① | 升级 DSH 0.3.0 后，从顶栏打开「对话」抽屉，抽屉**盖在会话上**而不是把会话让到右边；主题与纸色却一切正常，看起来像抽屉坏了 | 宿主 0.3.0 把会话根的直接子元素换成 `display:contents` 槽位锚点（不生成盒子），插件写的 **13 个**几何/外观属性（18 属性快照集的一部分）全部静默无效。现在按真实布局盒解析：`[data-conversation-content]`（0.3.0 的会话内容根 `.body`；与 0.2.x 时代 `root.children[1]` 的等价性是 **UNKNOWN**，见「已知边界」）→ 视图区槽位首子 → `root.children[1]` 兜底，且**每层都要过槽位锚点守卫**（`data-slot*` 接缝属性 + computed `display:contents`） |
| COMPAT-031②（**稳定性硬化，非修复已确证症状**） | —（未观测到对应症状；见下方「已知边界」） | 0.3.0 侧栏根类名哈希化（`wtg9ga_root`），`aside` 与 `[class*=SidebarRoot]` 已落空；旧兜底靠**偶然**命中布局包的 `.sidebarCol`（`mP3x-q_sidebarCol`，含子串 `sidebar`）继续工作。现改走 `[data-slot="sidebar"]` 槽位锚点的首个元素子节点，不再依赖哈希类名子串；命中来源经 `reportAnchor()` 输出（此前只有 8 处赋值、0 处读取，是死状态） |

## 兼容性（宿主 0.3.0）

- **COMPAT-030**：新增 `decl-0.3.0` 代际（纯数据适配，0 行插件代码改动）；修两个看护工具自身的假阴性（反引号模板字面量槽位注册、写死的 5 包白名单）；新增 `VERSION_BEYOND_EVIDENCE` 判据；桌面 asar 只读通道采集六面证据。
- **COMPAT-032**（三个增量）：契约 `file:line` 锚点由「内容指纹 + 整群位移猜测」改为 **git hunk 精确映射**（`lib/host-compat/line-map.mjs`），六个断言面统一走映射；增量一只保留为历史记录（`inferShift` 已删，死代码不留）。
  - 实测收益：`client.js` 前插 40 行 / `install.ps1` 前插 40 行，smoke 与 `verify-contract-anchors` **均保持全绿**（改前分别是 15 条与 7 条连锁失效）。
  - 反向验证：改写 `require('react')` 后契约面**仍然变红**（映射不是万能跳过）。

## 看护新增

- `test/smoke.mjs`：**385 → 391 项断言**
  - COMPAT-032：映射语义断言（纯插入 hunk 的 `oldStart` 是插入点**前一行**，R4 P1-1 的真 bug 用 E5 锁住）、双轨一致性、多文件选文件顺序
  - COMPAT-031：5 条——①内容区解析优先级 ∧ 锚点守卫被**实际调用**（`pick`/header/sidebar 三处）；①b 开/重锚定两条路径都不许再直取 `root.children[0]/[1]`；②侧栏钩子优先于旧选择器；②b `LAST_ANCHOR_SOURCE` 有唯一消费方 `reportAnchor` 且在三条路径上被调用；③三个新 selector 与接缝属性前缀 `data-slot*` 全部入册 `regionLiterals`（`domSelectors` / `domAttributes` 双向 ⊆ 闭环）
- `scripts/verify-contract-anchors.mjs`：**80 段**，接入 git hunk 映射后对**插入不敏感**。

## 发布前核验（本版实跑）

| 命令 | 结果 |
|---|---|
| `node --check lib/client.js` / `lib/host-contract.mjs` / `test/smoke.mjs` | PASS |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED**（schema-face: PASS） |
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (26)** |
| `node test/smoke.mjs` | 见下方「实跑读数」 |
| `node scripts/verify-contract-anchors.mjs` | 见下方「实跑读数」 |

### 实跑读数（发布时回填，禁止编造）

> 本节由发布执行时**实测**填写；未实跑的项必须写明 `NOT RUN` 与原因。

| 命令 | 实跑读数（2026-12-16） | 判定 |
|---|---|---|
| `node --check lib/client.js` | 退出码 0 | PASS |
| `node --check lib/host-contract.mjs` | 退出码 0 | PASS |
| `node --check test/smoke.mjs` | 退出码 0 | PASS |
| `node test/validate-preset.mjs` | `PRESET VALIDATION PASSED（schema-face: PASS）` | PASS |
| `node test/preflight-preset-rows.test.mjs` | `PREFLIGHT TEST PASSED (26)` | PASS |
| `node test/smoke.mjs` | `SMOKE DONE: 391 passed, 0 failed` | PASS |
| `node test/rebase-contract-lines.test.mjs` | `REBASE TEST PASSED (15)` | PASS |
| `node scripts/verify-contract-anchors.mjs` | `共 80 段；FAIL = 0；WARN = 19` | PASS |

**提交序列**：`2bea4a3`（COMPAT-031 修复本体，含契约 items 3.2/3.8、`regionLiterals` 与 smoke 看护）→ 本提交（REL-012：契约行号回写 + 回写工具 + 版本 0.7.0）。

**门禁时序说明（如实登记）**：COMPAT-031 的提交发生在「契约 `line` 指向提交后位置 + 预提交映射再位移一次」的窗口内，故预提交 smoke 必然是红（F5d / F3 / A-F9 连锁）；提交后映射退化为恒等，四道门禁复跑全绿（读数见上表）。该时序是 COMPAT-032 增量二的已知形态，非回归。

## 已知边界

- **COMPAT-031 未做真机像素级目检**（如实登记）：本轮两条真机路径均环境阻断——
  `node scripts/probe-ops-matrix.mjs` 在夹具阶段 `ENV-BLOCKED`（`/api/novel-create` 返回 `401`，隔离实例缺少登录令牌）；
  以独立 Edge profile 通过 CDP 打开运行中的 GUI 则停在登录页（需登录令牌）。因此「抽屉让位是否恢复」「控制台左缘探测（② 为稳定性硬化）」的
  结论依据是**宿主 0.3.0 源码事实 + CSS 规范语义**，不是像素实测。真机几何验收登记为 **COMPAT-033**。
- **COMPAT-031② 是稳定性硬化，不是修复已确证的用户症状**：评审（COMPAT-031-R1 P1-1）实测核对 0.3.0 的 CSS Modules
  映射为 `"sidebarCol":"mP3x-q_sidebarCol"`，旧兜底 `[class*="sidebar"]` 在文档序里先命中的就是这个**侧栏列容器**
  （正确对象），不是其内的 `<nav>` 面板列表 ⇒ 原审计「量错对象/右缘偏窄」的因果不成立。若真机确有左缘缺陷，
  当前归因会误导定位；候选待验证假设是「`.sidebarCol` 零宽 → `left` 回落硬编码 280」，列入 COMPAT-033。
- **0.2.x 等价性 UNKNOWN**：0.3.0 的内容根 `.body` 是否就是 0.2.x 时代 `root.children[1]`，本机无 0.2.x 宿主可取证；
  审计附录另有把旧锚点映射为 `.viewArea` 的记载。已列入 COMPAT-033（0.2.x 与 0.3.0 各跑一次真机几何）。
- **`display:contents` 语义是规范行为**：锚点不生成盒子 ⇒ 对它写任何几何属性都无效且不报错。这是「半死形态」的根因，
  也是本版判断修复方向的关键证据（宿主 `scoped-slots.tsx`：`ANCHOR_STYLE = { display: 'contents' }`）。
- 跨插件分栏协议 `.ta_splitClose` / `dsh:split-claim` 在宿主 0.3.0 的 8,140 个文件中 **0 命中**，插件侧保持
  no-op（不报错、不影响自身分栏）；该协议若在未来宿主回归，需要重新协商，登记为后续项。
- 契约回写工具（按 `item:` 正则跨条目替换 `line`）在 COMPAT-032 期间**实测写坏过契约**（2.11 被写成 2.12 的行号、
  3.7 被写成 3.8 的），已撤回未交付。本版以 `scripts/rebase-contract-lines.mjs` 重新交付：事实源改为
  `git diff -U0 <rev>` 的 hunk（不猜内容）、逐条目独立映射、映射为 `null` 即拒绝写入并退 2、默认 dry-run。
  护栏对应关系：跨条目正则 → 逐条 `line` 字段精确替换；回验只看 `files[0]` → 每条按自己的 `file` 取 hunk；
  任一段命中即过 → 任一段映射失败即整体退 2。
- **治理侧登记缺陷（流程，不伪装通过）**：COMPAT-031 的单元验收命令在 `loop start` 时被登记为
  `node test/smoke.mjs` + 期望输出 `SMOKE DONE: 389 passed, 0 failed`，而治理侧
  `command_observation_passes()` 是**整段 stdout 完全相等**比较（smoke 会打印数百行 `ok …`）⇒ 该登记
  永远不可能通过；且该单元契约登记后不可改写、`review-record --gate` 又要求验收证据先通过，形成死锁。
  本版按用户裁决改用可满足的登记口径发布（包装器 `scripts/acceptance-smoke.mjs` 只输出末行汇总，
  与 `command_observation_passes()` 的全等比较一致），该单元的错误登记如实记录在此，**不记为通过**。

## 回滚

见 `docs/release/rollback-plan-0.6.0.md`。本版**无新增持久化键、无数据迁移**，回滚只需把插件目录换回 `v0.6.4`
（`git checkout v0.6.4` 侧载或重新安装该 tag）。回滚后唯一影响：DSH 0.3.0 上抽屉让位与控制台左缘会退回本版修复前的退化状态。
