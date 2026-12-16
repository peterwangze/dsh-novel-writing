# COMPAT-031-R1 独立代码评审

- **评审对象**：`e50ec0d`（HEAD）+ 工作树 staged 未提交变更（`git diff --cached --numstat`：5 文件，183 insertions / 13 deletions）
- **评审范围**：COMPAT-031 变更的 D1 一致性、P-01 诚实性、P-02/P-03 回归面、C-02/C-04/C-05、断言有效性、契约（P-10）与发布面
- **评审方式**：只读桌面 asar + 全量门禁实跑 + 3 次变异验证（均已字节级还原；最终工作树零产品代码改动、未提交）
- **日期**：2026-12-16

结论：NEEDS_CHANGE

**判定摘要**：P0 = 0；P1 = 3；P2 = 7。核心几何修复（会话内容区解析、contents 盒跳过、null 降级、快照/恢复）在静态层面自洽且在 0.3.0 结构下成立；阻断项集中在**叙述与证据不符**（P1-1/P1-2）、**契约修订史缺一代**（P1-3）与若干精度/断言缺口，均可小改收敛。

---

## 一、问题清单

### P1-1 ② 的根因/症状叙述与宿主静态事实矛盾（证据不成立）

**位置**：`lib/client.js:4116-4118`（旧兜底「会命中文档里第一个 `<nav>`」的注释）；`lib/host-contract.mjs:180`（3.8 note「兜底 selector 查询会命中文档里第一个 `<nav>`——那是侧栏内部的面板列表，量出的右缘比真实侧栏窄、RO 观察错对象」）；`CHANGELOG.md:23-25`；`docs/release/release-checklist-0.7.0.md`（未入 staged，但发布面同述）。

**事实（只读 asar 逐项核对）**：

1. 0.3.0 布局包编译产物 `dsh/node_modules/@deepseek-ai/dsh-client-ui-layout/lib/client.js` 的 CSS Modules 映射为 `"sidebarCol":"mP3x-q_sidebarCol"`；`AppFrame.tsx` 把 `renderSlot('sidebar')` 放在 `<div className={css.sidebarCol}>` 内；侧栏根 `<nav className={css.panelList}>`（`SidebarRoot.tsx:395`）是它的**后代**。
2. 宿主入口 HTML（`dsh-web-frontend/dist/index.html`）的 `<body>` / `#root` 无 `class`，文档序中不存在更早的 `[class*="sidebar"]` 命中。
3. 因此旧兜底 `document.querySelector('aside, nav, [class*="SidebarRoot"], [class*="sidebar"]')` 的**首个命中是 `.sidebarCol`（`mP3x-q_sidebarCol`，含子串 `sidebar`）**，不是 `<nav>`；`querySelector` 按文档序返回，祖先先于后代，判据可静态确定。
4. `findSidebarEl()` 的两处调用：`measure()` 仅在 `findConversationRoot()` 返回 null 或矩形零尺寸时用它算 `left`（`lib/client.js:4619-4639`；有真实 root 时直接 `applyGeom({ mode: 'root', … })` 并 return，根本不走侧栏）；effect 初始化时另**无条件**调用一次，是为把侧栏元素交给 `ResizeObserver`（`:4649-4650`）。两处拿到的都是 `.sidebarCol`。
5. 由 `.sidebarCol` 的 `right` 得到的是**侧栏列右缘**（即预期左缘）；`ResizeObserver` 观察的也是同一列容器。故「右缘比真实侧栏窄一截」与「RO 观察错对象」均不成立；「控制台左缘压进会话」也无法由该 selector 因果推出。

**影响**：CHANGELOG 把「用户可见症状 + 根因 + 修复」写成已证实事实；实际是「旧实现依赖哈希类名子串的**偶然**匹配，改走官方槽位接缝属稳定性硬化」。v0.7.0 发布说明会带错误因果；若真机确有左缘缺陷，当前归因会误导后续定位。

**建议**：

- 保留新实现（`[data-slot="sidebar"]` 首子 + 旧 selector 兜底是正确方向），但把 ② 改写为：「0.3.0 侧栏根类名哈希化，`[class*="SidebarRoot"]` 与 `aside` 已落空；`[class*="sidebar"]` 仍会偶然命中 `.sidebarCol`（列容器）——旧实现并非完全失效，改走官方槽位锚点属稳定性硬化」。
- 症状若未经真机复现，从「症状（用户视角）」段移除，或标注「静态推导、待 COMPAT-033 真机确认」。若确为用户观测，则须另立定位任务（可优先验证「`.sidebarCol` 零宽 → `left` 回落硬编码 280」路径，`lib/client.js:4635`；这是**待验证假设**，不是结论）。
- 同步订正 `lib/host-contract.mjs:180`、`test/smoke.mjs:6212`（② 标题「aside/nav 全落空」）与发布检查清单。

### P1-2 `LAST_ANCHOR_SOURCE` 只写不读，「暴露给诊断 / 日志能直接说」不成立

**位置**：`lib/client.js:1655-1656`（注释「暴露给诊断……日志能直接说是哪一层命中的」+ 声明）；同一状态在 `1670 / 1694 / 1697 / 1699 / 4125 / 4132 / 4133 / 4138` 共 8 处**只写**；`lib/host-contract.mjs:174`（3.2 note「记录命中来源（`LAST_ANCHOR_SOURCE`）」）、`:180`（3.8 note「命中来源入诊断」）；`CHANGELOG.md:26`、`:29`；`test/smoke.mjs:6212-6217`（② 标题「下次宿主改结构可直接定位」）。

**事实**：全文件检索 `LAST_ANCHOR_SOURCE` 仅 1 处声明 + 8 处赋值，**零读取方**；无 `console.*` 出口、无 `window.*` 暴露、无设置页/诊断区消费（`grep __nvDiag|nvDiag|window.__nv|console.(warn|debug|info)` 0 命中）。运行时它只是模块内一个没人读的字符串表。

**影响**：② 的验收点之一「命中来源可诊断」实际不存在；发布说明的「日志能直接说是哪一层命中的」不成立。属 P-01 诚实性问题 + C-02 死状态；且这条状态在宿主结构再变时不会产生任何信号。

**建议**（二选一，推荐 a）：

- a. 接出诊断：在 `open()`/`syncAnchor()` 解析完成后 `console.debug('[nv][anchor]', LAST_ANCHOR_SOURCE)`（或并入现有设置页「诊断」区 / `[nv-compat]` 载荷），并加一条 smoke 断言「存在消费点」（不能只断言赋值存在）。
- b. 改口径：「内部记录（断点调试用），暂无消费方」。
- 无论哪种，`CHANGELOG.md:26/29`、契约 3.2/3.8 note、smoke ② 标题需同步。

### P1-3 契约 `revisions[]` 未追加 COMPAT-031（P-10 明示 MUST）

**位置**：`lib/host-contract.mjs:74`（`revisions` 数组，末项仍为 `COMPAT-024`）；`:46`（自述「契约修订史」）；`lib/host-boundary.js:343-351`（`CONTRACT_TASK = revisions.at(-1).task`，注释明写「P-10 纪律要求宿主耦合变更 MUST 同步契约 `revisions[]`」）、`:361`、`:376`（`revision` / `task` 载荷）。

**事实**：本次改写了 3.2 / 3.8 的 symbol/line/note，并向 `regionLiterals.domSelectors` 新增 3 个字面量，但 `revisions` 无 COMPAT-031 条目；`contractProjection().revision` 仍返回 `COMPAT-024`。

**影响**：诊断载荷把本次契约修订标成旧任务——恰是 REVIEW-COMPAT-004-R1 F4 想消除的「缺面误标旧任务」；契约修订史缺一代，后续审计不可追溯。门禁不拦（F4 只断言「派生自末项」这一关系，不断言「末项是当前任务」）。

**建议**：追加一条，例如 `{ task: 'COMPAT-031', scope: '宿主 0.3.0 客户端布局退化：3.2 会话内容区/页眉锚点解析（contents 盒跳过、root.children[1] 兜底）；3.8 侧栏槽位钩子；domSelectors 入册 [data-conversation-content] / [data-slot="conversation.session"] / [data-slot="sidebar"]' }`。可顺带考虑「最新 revision 任务 ≠ 当前任务」的流程提醒（非必须）。

### P2-1 契约 `line` 三处不精确（建议提交前修正）

- `lib/host-contract.mjs:174`（3.2）：`L2147-L2148 / L2218-L2219 / L1666-L1690 / L1692-L1703`
  - 第 1 段 `2147-2148` ✓ 精确（两条 resolve 调用）。
  - 第 2 段 `2218-2219` ✗：`2218` 是注释 `// 有根即锚…`，实际调用在 `2219-2220` ⇒ 应为 `L2219-L2220`。
  - 第 3 段 `1666-1690` ✓（`resolveConversationViewArea` 含右括号）。
  - 第 4 段 `1692-1703` ✗ 越界 2 行：函数实为 `1692-1701`（`1702` 空行、`1703` 已是下一函数的 JSDoc）⇒ 应为 `L1692-L1701`。
- `lib/host-contract.mjs:180`（3.8）：`L4113-L4141` —— `4113` 是 `function setNvDrawerEl(el)`，`findSidebarEl` 从 `4114` 到 `4142` ⇒ 建议 `L4114-L4141`（保持「到末语句」惯例）或 `L4114-L4142`（含右括号，与 3.1/3.2 helper 的范围风格一致）。
- 影响：提交后双轨身份映射时 3 条 FAIL 应消失；但 3.2 第 4 段终点（L1703）是下一函数的 JSDoc，`verify-contract-anchors:178` 仍会报 `WARN：终点为注释`（不 FAIL）；改到 `L1701` 可消掉这条 WARN。`line` 是契约唯一事实源，应精确指向实现。提交后行号不变，现在改成本最低。

### P2-2 `.body` ≡ 0.2.x `root.children[1]` 的断言无本地证据，且与审计附录矛盾

**位置**：`CHANGELOG.md:19-20`（「就是 0.2.x 时代 `root.children[1]` 那一个元素」）；`lib/client.js:1675` 注释；`docs/release/release-checklist-0.7.0.md` 同述。

**事实**：`docs/research/COMPAT-030-appendix-client-surface-delta.md` §4.1 表（L452-453）把旧 `root.children[1]` 映射为 **`.viewArea`**（L299/445 同述）；同文件 `:526` 明写「0.2.2 是否已有槽位锚点 = UNKNOWN-旧档缺失……**不能断言 0.2.2 正常**」。本机无 0.2.x 宿主，无法取证。间接支持：`applyDrawer` 的 `top = bar.bottom − hostHeaderBottom` 语义要求目标元素的静态顶 = 页眉下缘，`.body` 满足、`.viewArea` 不满足 ⇒ 新目标**很可能**才是原本生效的盒子——但这是推导，不是证据。

**影响**：把「大概率成立」写成事实，违反 P-01；0.2.x 仍是支持代际，若真机不一致会变成静默回归。

**建议**：改为「0.3.0 内容根」；0.2.x 等价性标 UNKNOWN，列入 COMPAT-033 真机验收（0.2.x 与 0.3.0 各跑一次）；同步改发布检查清单。

### P2-3 ① 断言没有锁住「contents 盒一律跳过」（变异 C 实证）

**位置**：`test/smoke.mjs:6183-6190`；守卫实现 `lib/client.js:1667-1672`（`pick`）、`:1694`、`:4124`。

**事实**：① 只断言 `isContentsBox` 函数体内含 `display === 'contents'`，没有断言解析路径**调用**该守卫。变异 C（删除 `lib/client.js:1669` 的 `if (isContentsBox(el)) return null`）后，`node test/smoke.mjs` 仍为 **387/2，① 与 ①b 全绿**。删除守卫后 0.3.0 会把 18 个几何属性写到锚点上——正是本次要防的回归。

**建议**：① 追加 `body.includes("if (isContentsBox(el)) return null")`（`pick` 内）与 header/sidebar 对应守卫的结构断言；或断言解析函数体内 `isContentsBox(` 调用次数 ≥ 3（注意别误数注释）。

### P2-4 `isContentsBox` 判据单点，宿主换 layout-neutral 手法即失明（面向未来）

**位置**：`lib/client.js:1657-1664`；`pick(slot, …)` 在 `:1683` 会接受「锚点本身」（只要其 display 不是 `contents`）。

**事实**：判据只有 `getComputedStyle(el).display === 'contents'`。若宿主改用 `span`/inline、或其他 layout-neutral 手法（官方契约只说「样式接缝/layout-neutral」，未承诺 `display:contents` 永久），解析会静默回到「对非盒写几何」的旧故障；非浏览器环境下 `getComputedStyle` 缺失时返回 false 也会放行。

**建议**：判据叠加宿主接缝属性——`el.hasAttribute('data-slot') || el.hasAttribute('data-slot-factory')` 一律视为锚点跳过（`data-slot-factory` 是 factory 锚点专用属性，见 `scoped-slots.tsx:1083`）；再加零尺寸 rect 兜底（可选）。

### P2-5 契约条目缩进不一致（C-04 纯粹性）

`lib/host-contract.mjs:174`、`:180` 的数组元素由 4 空格改为 2 空格（diff 可见 `-    { face: 3...` → `+  { face: 3...`），而面 3 其余条目与面 4 均为 4 空格。建议恢复 4 空格。

### P2-6 发布检查清单（未 staged）需同步，否则 v0.7.0 发布面自相矛盾

`docs/release/release-checklist-0.7.0.md` 现存三处与实测不符：①「smoke **380 → 389**」应为「**385 → 389**」（HEAD 实测 385 项：当前 387+2=389 减去新增 4）；②「`verify-contract-anchors` **78 段**」应为 **80 段**；③ ②/.body/「可诊断」三处叙述与 P1-1/P1-2/P2-2 同源。该文件未入本次 commit 可以，但**打 v0.7.0 tag 前必须订正**（P-01/P-09）。

### P2-7 数字/措辞精度

- `CHANGELOG.md:15`「对着 `root.children[0]/[1]` 写这 18 个几何属性」：`applyDrawer` 实际写 **13 个**（position/top/height/maxHeight/minHeight/overflow/marginLeft/width/marginRight/zIndex/boxShadow/borderLeft/background），其余 5 个（right/left/bottom/marginTop/marginBottom）属 18 属性**快照/恢复集**。建议「写这 13 个几何/外观属性（18 属性快照集的一部分）」。
- `lib/host-contract.mjs:174` note「`renderSlot` 的槽位锚点」：第二个锚点由 `renderFactorySlot` 渲染（`data-slot-factory`，见宿主 `ConversationMainPanel.tsx`），建议写「`renderSlot` / `renderFactorySlot`」。

---

## 二、已验证项（命令与结果）

### 2.1 变更范围

```
$ git diff --cached --numstat
29  0   CHANGELOG.md
1   1   README.md
91  9   lib/client.js
9   3   lib/host-contract.mjs
53  0   test/smoke.mjs
# 合计 183 insertions(+), 13 deletions(-), 5 files
```

工作树另有未暂存 `.governance/flow-unit-runtime.json`、`.governance/loop-event-log.jsonl`（运行时产物，未入 commit，正确）；未跟踪 `docs/release/release-checklist-0.7.0.md`（发布面，见 P2-6）。未见无关顺带改动（C-04/C-05 通过）。

### 2.2 宿主事实（只读 asar，路径前缀 `dsh/node_modules/`）

| 断言 | 证据 |
|---|---|
| 锚点 `display:contents` | `@deepseek-ai/dsh-client-ui-renderer/src/client/scoped-slots.tsx:1395` `const ANCHOR_STYLE = { display: 'contents' } as const`；`:1442` `<Anchor … style={ANCHOR_STYLE} data-slot={slotKey}>`；`:1083` factory 锚点用 `data-slot-factory`（非 `data-slot`） |
| 会话根只有两个槽位 | `…ui-conversation/src/client/skeleton/ConversationMainPanel.tsx`：根 `<div className={css.root} data-phase>` 仅 `renderSlot('conversation.header')` + `renderFactorySlot('conversation.content')` |
| 真实内容盒 = `.body` | `…/ConversationContent.tsx:219` 根 `<div ref={setBody} className={clsx(css.body,…)} data-conversation-content="" data-content-phase>`；`:10` `renderSlot('conversation.session')` 在 `.scrollBody` 内；`DefaultConversationViews.tsx:37` `.viewArea` 更深一层 |
| 页眉 = 锚点首子 | `…ConversationHeader.tsx:18` `<header … data-window-drag>`（含 `data-conversation-header-leading`） |
| 侧栏钩子与类名 | `AppFrame.tsx`：`renderSlot('sidebar')` 位于 `<div className={css.sidebarCol}>`；布局包编译映射 `"sidebarCol":"mP3x-q_sidebarCol"`；`SidebarRoot.tsx:287-288` 根 `<div ref={column} className={clsx(css.root,…)}>`（哈希 `wtg9ga_root`），`:395` `<nav className={css.panelList}>` |
| 文档序首个 sidebar 命中 | `dsh-web-frontend/dist/index.html` 的 `<body>`/`#root` 无 class ⇒ 首个 `[class*="sidebar"]` = `.sidebarCol`（P1-1 证据） |

### 2.3 门禁实跑

| 命令 | 结果 |
|---|---|
| `node --check lib/client.js` / `lib/host-contract.mjs` / `test/smoke.mjs` | 全部 exit 0 |
| `node test/smoke.mjs` | **387 passed / 2 failed**：`COMPAT-012 N2 F5d`（3.8 按 hunk 映射到 `L4195-L4223` 后无构造证据）+ `COMPAT-014 A-F9`（声明 389 ≡ 实测 388）。4 条 COMPAT-031 断言（①/①b/②/③）全 ok |
| `node scripts/verify-contract-anchors.mjs` | `共 80 段；FAIL = 3；WARN = 21`——FAIL 全为 3.2 两段 + 3.8，均同一「提交前双轨位移」 |
| `node test/preflight-preset-rows.test.mjs` | `PREFLIGHT TEST PASSED (26)`，exit 0 |
| `node test/validate-preset.mjs` | `PRESET VALIDATION PASSED（schema-face: PASS）`，exit 0 |
| `node scripts/verify-visual-geometry.mjs --strict` | exit 0（该工具验证工作台几何，不覆盖 COMPAT-031 的宿主布局面） |

**双位移解释**（无法在评审中提交，故只能静态证明）：`buildLineMap` 实测 hunks 为 `(oldStart 1641, +61)`、`(2085,3→2146,6)`、`(2155,3→2219,4)`、`(4050,0→4116,13)` ⇒ 工作树行 2147→2211、2218→2283、4113→4195、4141→4223。F5d 报「3.8 映射到 L4195-L4223」与该映射逐位吻合，属**提交前**的预期现象；提交后身份映射复位，3 条 FAIL 预期转绿（未实跑：评审禁止提交，ENV-BLOCKED）。

### 2.4 契约对账（P-10）

- `regionLiterals.domSelectors` 与源码 `querySelector(?:All)?('<字面量>')` 提取面**双向 8/8 相等**（含 3 个新钩子；注释内伪调用已被 `codeOnly` 剥离，不产生假条目）。
- smoke ⑪（COMPAT-002 F8 双向 ⊆）绿；③ 绿；变异 B 证明 ③ 与 ⑪ 会同时变红（见 2.5）。
- 缺口：`revisions[]` 未追加 COMPAT-031（P1-3）。

### 2.5 变异验证（3 次，均已字节级还原）

| # | 变异 | 结果 | 还原核验 |
|---|---|---|---|
| A | `open()` 内 `const viewArea = resolveConversationViewArea(root)` → `root.children[1]` | ①b **红**（`legacy=["const viewArea = root.children[1]"]`），其余不变 | `git cat-file blob :lib/client.js` 原字节重写；`hash-object a813da3…`；smoke 387/2 |
| B | 从 `domSelectors` 删 `'[data-slot="sidebar"]'` | ③ **红**（`missing=["[data-slot=\"sidebar\"]"]`）+ ⑪（COMPAT-002 F8）**红** | `hash-object 8cbda4f…`；smoke 387/2 |
| C | 删 `pick` 内 `if (isContentsBox(el)) return null`（`lib/client.js:1669`） | **全绿**（387/2，①/①b ok）⇒ 断言缺口（P2-3） | 同上；smoke 387/2 |

**还原过程的诚实披露**：首轮用 `git checkout --` 还原时，仓库 `core.autocrlf=true` 把 LF 工作树改写成 CRLF——`git hash-object` 因规范化仍等于 index blob（具有欺骗性），但两条依赖 `'\n'` 文本的 WB 断言转红；已改用 index blob 原字节重写，`git ls-files --eol lib/client.js lib/host-contract.mjs` = `w/lf`，`git diff --cached --stat` 不变，smoke 回到 387/2。最终工作树与评审前一致（含 EOL）。

### 2.6 未验证项（ENV-BLOCKED / UNKNOWN，不编造）

- **提交后门禁未实跑**：评审约束下未提交，3 条 FAIL 的「提交后转绿」为静态推导（hunk 映射逐位吻合 + 身份映射语义），非执行结果。
- **真机像素/真机 DOM 未采**：无 CDP/真机几何通道；CHANGELOG 已如实写「尚未在运行中的 0.3.0 实例上做像素级目检」（`:32-34`），这一点符合 ENV-BLOCKED 的诚实要求。
- **0.2.x 代际不在本机**：`.body` 与旧 `root.children[1]` 的等价性 UNKNOWN（P2-2）。
- 未发现 P0：解析优先级、null 降级（`open()`/`syncAnchor()` 早退、`attach()`/`hostHeaderBottom()` 的 null 守卫）、快照/恢复、RO 目标在静态层面自洽；无数据损坏/崩溃风险。

---

## 三、评审结论

- **D1 一致性**：修复方向与 0.3.0 宿主结构吻合，`root.children[0]/[1]` 的直取已全部走解析函数（变异 A 可证），代码层面可提交。
- **阻断点**：② 的根因/症状证据不成立（P1-1）、`LAST_ANCHOR_SOURCE` 只写不读与承诺不符（P1-2）、契约修订史缺 COMPAT-031（P1-3）。三者都是小改可收敛，但涉及发布说明与契约诊断的正确性，必须在提交前处理。
- **建议返工顺序**：P1-3（一行数据）→ P1-2（接出口或改口径 + 断言）→ P1-1（叙述订正）→ P2-1（line 修正）→ 其余 P2。返工后预期：smoke 389/0、`verify-contract-anchors` FAIL=0（3.2 第 4 段预计仍报 1 条「终点为注释」WARN，按 P2-1 改到 L1701 后消除）、P2-3/P2-4 的断言缺口关闭。

unresolved_blockers=提交后门禁未实跑（评审禁止提交，ENV-BLOCKED）；真机像素级几何未验证（ENV-BLOCKED，无 CDP/真机通道）；0.2.x 代际 DOM 等价性 UNKNOWN（本机无 0.2.x 宿主包）
