# COMPAT-031-R3 终审（放行判断）

- **评审对象**：HEAD `e50ec0d` + R2 staged + R3 工作树改动（5 个产品文件 vs HEAD：259 insertions / 15 deletions；R3 部分当前**未 staged**，`git status` 为 `MM`）
- **评审方式**：只读源码/宿主 asar + 门禁实跑（未提交、未改产品代码）
- **日期**：2026-12-16

结论：R3 通过，可提交
审查结论：APPROVED

**摘要**：R2 的 2 条 P1 全部闭环；6 条 P2 中 4 条实质闭环，R2-P2-5 / R2-P2-6 仅剩文案级残留（P3，不阻断）。3.2 四段与 3.8 边界逐行精确。当前 smoke 387/3、verifier FAIL=1 均为**预提交行映射叠加**（R3 改动未 staged，HEAD 仍近似 R2 坐标）；把 R3 五个文件 stage 后提交、映射退化为恒等，预期 smoke 390/0、verifier FAIL=0。**提交前必须 `git add`，否则三项不会转绿。**

## 一、R2 闭环核对

| 项 | 结论 | 证据（实读） |
|---|---|---|
| R2-P1-1 计数 389→390 | ✓ | `README.md:207` 390；`CHANGELOG.md:29`「385 → **390 项**」+「新增 5 条」自洽；发布清单 `:26` 390。实测 smoke 总数 = 387 passed + 3 failed = **390**，③ 并入原 check，未新增断言。 |
| R2-P1-2 P-10 接缝属性 | ✓ | `lib/client.js:1672-1690`：`getAttributeNames().some(name => name.startsWith('data-slot'))` 为第一道判据，`hasAttribute('data-slot'/'data-slot-factory')` 仅为不支持 `getAttributeNames` 的兜底；`lib/host-contract.mjs:281` `domAttributes: ['data-slot']`（前缀表，注释 `:276-280` 写明覆盖 factory/children 等变体）；smoke `:6246` ③ 双向：实测 `srcAttrs=["data-slot","data-slot-factory"]`、`contract=["data-slot"]`，双向覆盖成立，两侧同删会红。 |
| R2-P2-1 console 可见性 | ✓ | `lib/client.js:1659-1660` 改为「DevTools 打开 Verbose 级别后可见（debug 属 Verbose，默认级别不显示）」。 |
| R2-P2-2 3.8 终点 | ✓ | `lib/host-contract.mjs:181` `L4144-L4175`；`lib/client.js:4144` = `function findSidebarEl() {`，`:4175` = 闭括号，未越界到下一函数。 |
| R2-P2-3 发布清单 | ✓ | `:3`「① 修复 + ② 稳定性硬化」；`:14`「13 个几何/外观属性（18 属性快照集的一部分）」+ 0.2.x 等价性 UNKNOWN；`:26` 390；`:49`「控制台左缘探测（② 为稳定性硬化）」。 |
| R2-P2-4 `data-slot*` 前缀 | ✓ | 由 P1-2 的前缀判据覆盖 `data-slot-children` / `data-slot-factory-children` / `data-slot-error` / `data-slot-item`；错误占位（无 `ANCHOR_STYLE`）也会被前缀命中而跳过，不再可能把几何写到死占位上。 |
| R2-P2-5 CHANGELOG「修复」措辞 | ◐ 残留 | `CHANGELOG.md:125` 仍写「同族 ①② 两处已在 COMPAT-031 **修复**」——② 是硬化，见四-1。 |
| R2-P2-6 契约注释歧义 | ◐ 残留 | `lib/host-contract.mjs:273` 仍写「`aside/nav` 全落空」；作为标签探测成立，但易被读成整个旧 selector 落空，见四-2。 |

## 二、3.2 / 3.8 边界逐段核对（全部精确）

- `L2173-L2174`：`open()` 的 `resolveConversationHeader(root)` / `resolveConversationViewArea(root)` 两行 ✓
- `L2247-L2248`：`syncAnchor()` 的同样两行 ✓
- `L1692-L1716`：`function resolveConversationViewArea(root) {` 起，到 `}` 止（1691 的 JSDoc 不在区间内）✓
- `L1718-L1727`：`function resolveConversationHeader(root) {` 起，到 `}` 止（1717 的 JSDoc 不在区间内）✓
- `L4144-L4175`：`function findSidebarEl() {` 起，到闭括号止；区间内包含 slot / ancestor / legacy 三条返回路径与 `reportAnchor('sidebar')` ✓
- 起点均非注释/空行；终点均未越界到下一函数。

## 三、门禁实跑与提交后预期

| 命令 | 实跑读数 |
|---|---|
| `node --check`（client / contract / smoke） | 0 / 0 / 0 |
| `node test/smoke.mjs` | **387 passed / 3 failed**（总 **390**）。失败：F5d `bad=["3.8:映射到 L4259-L4290 后无构造证据"]`；COMPAT-013 F3 `commentStart=["3.8@L4259"]`（golden 0）；A-F9 `declared=390 actual=388`。 |
| `node scripts/verify-contract-anchors.mjs` | **80 段；FAIL = 1；WARN = 23**。FAIL：3.2 段 `L2173-2174→L2268-2269` 零命中（映射叠加）；3.8 / 其余 3.2 段为映射后 WARN。 |
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (26)** |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED（schema-face: PASS）** |
| 属性对账实测 | `srcAttrs=["data-slot","data-slot-factory"]`；`contract=["data-slot"]`；smoke ③ `ok`。 |

**提交后三项为何会转绿（逐条）**：

1. **F5d**：提交后 `HEAD→工作树` 映射为恒等；`L4144-L4175` 内 `findSidebarEl` 命中 ⇒ `resolveAnchor` 返回 `as-declared`。F5d 的 ③ 只覆盖严格面 2（3.8 不在内）；④ 只在终点行以点号调用起行时生效，4175 是 `}` ⇒ 不触发。**会绿。**
2. **F3**：提交后起点 4144 是函数代码行、非注释；`GOLDEN_RANGE_COMMENT_START = 0`，其余非严格面起段均为代码行 ⇒ `commentStart=[]`。**会绿。**
3. **A-F9**：总断言 390；三项全绿时执行到 A-F9 的 `passed + 1 = 390` ≡ 声明 390。**会绿。**
4. **verifier**：恒等后 3.2 seg1 的 2173-2174 命中 `resolveConversationHeader/ViewArea`，3.8 起点命中 `findSidebarEl` ⇒ 预期 FAIL=0（**未实跑，ENV-BLOCKED**；WARN 会随映射消失而减少）。

**提交动作前置（关键）**：当前 5 个产品文件均为 `MM`（R2 已 staged、R3 修复未 staged）。若直接 `git commit` 只提交 R2 内容，HEAD 仍是旧坐标，映射不会退化，上述三项**仍会红**。提交前 MUST:

```
git add README.md CHANGELOG.md lib/client.js lib/host-contract.mjs test/smoke.mjs
（如发布清单也入 commit，另加 docs/release/release-checklist-0.7.0.md）
```

## 四、非阻断文案残留（P3，建议同批顺手改）

1. `CHANGELOG.md:125`「同族 ①② 两处已在 COMPAT-031 **修复**」→「① 已修复、② 已硬化」。
2. `lib/host-contract.mjs:273`「`aside/nav` 全落空」→「`aside`/`nav` 标签与 `SidebarRoot` 类名均落空；仅 `[class*="sidebar"]` 偶然命中 `.sidebarCol`（列容器），见 3.8 note」。
3. `lib/host-contract.mjs:175`（3.2 note）「守卫两道（`data-slot`/`data-slot-factory` 接缝属性 + computed `display:contents`）」→ 明写第一道为 `data-slot*` **前缀**（fallback 才用两个精确名）。
4. `lib/host-contract.mjs:276-280`（domAttributes 注释）的提取口径只写了 `startsWith('data-slot')` 与 `hasAttribute(...)`；smoke 实际还提取 `getAttribute/setAttribute/removeAttribute/toggleAttribute`。建议补全口径，避免下一位维护者按注释加 `setAttribute('data-*')` 时被 smoke 判红而找不到依据。
5. `docs/release/release-checklist-0.7.0.md:68` 回滚段「控制台左缘会退回本版修复前的退化状态」——② 为硬化、未观测到该症状，宜与 `:49` 同口径。

以上均不影响行为/门禁/契约事实，**不构成放行阻断**。

## 五、残余验证限制

- 提交后 smoke/verifier 复跑未执行（评审禁止提交，ENV-BLOCKED）；上述 390/0 与 FAIL=0 为恒等映射下的预期，非实测。
- 真机像素级几何未验证（ENV-BLOCKED，无 CDP/真机通道）；0.2.x 代际 DOM 等价性 UNKNOWN（本机无 0.2.x 宿主包）。

unresolved_blockers=none（残余验证限制：提交后门禁未实跑〔评审禁止提交，ENV-BLOCKED〕；真机像素级几何未验证〔ENV-BLOCKED〕；0.2.x 代际 DOM 等价性 UNKNOWN）
