# COMPAT-031-R2 二次评审（R1 闭环核对）

- **评审对象**：`e50ec0d`（HEAD）+ staged 未提交变更（`git diff --cached --numstat`：5 文件，236 insertions / 15 deletions；工作树 unstaged 仅 `.governance/*` 两项，`docs/release/release-checklist-0.7.0.md` 仍未跟踪）
- **评审范围**：R1 的 3 条 P1 + 7 条 P2 逐条闭环核对；R2 新增 `reportAnchor` / 接缝属性判据 / ②b 断言；P-10 新耦合扫描；放行判断
- **评审方式**：只读桌面 asar + 门禁实跑（smoke / verifier / preflight / validate / node --check）+ 1 次变异验证（已字节级还原；未修改产品代码、未提交）
- **日期**：2026-12-16

结论：NEEDS_CHANGE

**判定摘要**：P0 = 0；P1 = 2；P2 = 6。R1 的三条 P1 已**实质闭环**（② 改为「稳定性硬化」口径、`reportAnchor` 成为真实消费方、`revisions[]` 追加 COMPAT-031）。但本轮新增 ②b 断言后，README / CHANGELOG / 发布清单的断言计数仍写 389（实际 390）——**提交后 A-F9 必红**；另 `data-slot` / `data-slot-factory` 两个新接缝属性未入 `regionLiterals`，P-10 的机检面对新耦合失明。**R2 不通过，不可提交**；修完 P1-1 / P1-2 并复跑后可放行（P2 建议同批闭环）。

---

## 一、R1 闭环核对

### R1-P1-1（② 叙述与宿主事实矛盾）✓ 已闭环

- `lib/client.js:4140-4145`：已写「稳定性硬化，不是修复已确证的用户症状」，并写明旧兜底「偶然」命中 `.sidebarCol`（`mP3x-q_sidebarCol`，侧栏列容器，文档序先于其内 `<nav>`）。
- `lib/host-contract.mjs:181`（3.8 note）：同一口径，且删掉了「命中 `<nav>` / 右缘偏窄 / RO 观察错对象」的因果表述。
- `CHANGELOG.md:22-25`：② 单列「这是稳定性硬化，不是修复已确证的用户症状」。
- `docs/release/release-checklist-0.7.0.md:51-54`：同口径，且明写「原审计『量错对象/右缘偏窄』的因果不成立」。
- 全仓检索：不再有把「首个命中 = `<nav>` / 右缘偏窄 / RO 错对象」作为**事实**的陈述（仅发布清单 `:53` 以否定式引用旧审计，属正确用法）。
- 残留措辞见 **R2-P2-6**（契约 `domSelectors` 注释仍有「aside/nav 全落空」的歧义句，非事实错误）。

### R1-P1-2（LAST_ANCHOR_SOURCE 只写不读）✓ 实现闭环，表述见 R2-P2-1

- `lib/client.js:1664-1670` 新增 `reportAnchor(slot)`：读 `LAST_ANCHOR_SOURCE[slot]`，`ANCHOR_REPORTED` 按来源去重后 `console.debug('[dsh-novel-writing][anchor] ' + slot + ' = ' + src)`。
- 消费点：`open()` 的 `2172-2173`、`syncAnchor()` 的 `2245-2246`、`findSidebarEl()` 的 `4151 / 4158 / 4159 / 4165`——四条侧栏返回路径 + 两条会话路径全部覆盖。
- 全仓检索 `LAST_ANCHOR_SOURCE`：1 处声明 + 8 处赋值 + **仅 `reportAnchor` 内 1 处读取**；`ANCHOR_REPORTED` 也只在该函数内使用。R1 的「死状态」已消除。
- `test/smoke.mjs:6227-6233`（②b）：锁 `function reportAnchor(slot)`、`console.debug('[dsh-novel-writing][anchor] '`、`ANCHOR_REPORTED[slot] === src`，以及 viewArea/header 各 ≥2 次调用；`6219-6224`（②）另锁 sidebar ≥3 次调用。实测全绿。
- 表述核对：注释 `:1660` 写「devtools 里能直接看出」——`console.debug` 在 Chrome/Edge DevTools 默认归 **Verbose**、默认级别下不显示，需开启 Verbose。**话又说大了一点**，见 R2-P2-1。`CHANGELOG` / 契约 note 只写「console.debug 按来源去重」，未夸大为默认可见，属准确。

### R1-P1-3（revisions 缺 COMPAT-031）✓ 已闭环

- `lib/host-contract.mjs:107`：`revisions[]` 末项已追加 `task: 'COMPAT-031'`（插在 COMPAT-024 之后）。
- 运行时实测（`node` import `lib/host-boundary.js`）：`contractProjection().revision = COMPAT-031`。
- 口径澄清：`contractProjection().task` 仍是 `COMPAT-002`——这是 `task: hostContract.task`（契约自身来源任务）的既有设计，`revision` 才是 `revisions.at(-1)` 派生；`warnCompatReport()` 的 `task` 同样派生为 COMPAT-031。smoke 的 F4/⑤ fixture（`:4452`）也按「task=COMPAT-002、revision=末项」建模。**不是缺陷**；但「revision/task 都返回 COMPAT-031」的说法不成立，报告以 `revision` 为准。

### R1-P2-1（三处 line 不精确）◐ 3.2 已精确，3.8 终点仍差 2 行

- 3.2 四段逐段实读：`L2167-L2168`（open 的两条解析调用）、`L2241-L2242`（syncAnchor 的两条）、`L1686-L1710`（`resolveConversationViewArea` 完整函数，止于 `}`）、`L1712-L1721`（`resolveConversationHeader` 完整函数，止于 `}`）——**全部精确**，未把下一函数 JSDoc 包进来（1685 / 1711 的 JSDoc 均在区间外）。
- 3.8 `L4138-L4166`：起点 4138 = `function findSidebarEl() {` ✓；终点 4166 = `return hit`，而函数实际到 4169（`} catch` 在 4167、末语句 `return null` 在 4168、闭括号 4169）。旧值 `L4049-L4059` 的终点 4059 正是 `return null`（末语句），按同一惯例应写 **L4138-L4168**（或 4169）。见 R2-P2-2。

### R1-P2-2（`.body` ≡ 0.2.x `root.children[1]` 无证据）◐ 代码/CHANGELOG 已 UNKNOWN，发布清单仍自相矛盾

- `lib/client.js:1655-1657`：明确写 **UNKNOWN** + 「间接支持是推导，不是证据」。
- `CHANGELOG.md:35-38`：边界段 UNKNOWN + 推导/证据分离 ✓。
- `docs/release/release-checklist-0.7.0.md:55`：UNKNOWN ✓；但同文件 `:14` 仍写「`.body`，即 0.2.x 时代 `root.children[1]` 那一个元素」——**直接断言等价**，与 `:55` 冲突。见 R2-P2-3。

### R1-P2-3（① 未锁守卫）✓ 已闭环（含变异实证）

- `test/smoke.mjs:6186-6197`：断言 `pick` 的 `if (isContentsBox(el)) return null`、header 的 `if (!isContentsBox(raw))`、`guardCalls >= 3`、`isContentsBox` 体内 `display === 'contents'`。
- **实测变异**：删 `lib/client.js:1689` 的 pick 守卫 → smoke ① **FAIL**（`guardCalls=2 pickGuard=false headerGuard=true`），同轮 387 passed / 3 failed（① + F5d + A-F9 自指）。
- **字节级还原**：`git cat-file blob :lib/client.js` 重写后 `git hash-object` = `74fc5e7d…` 与 index 一致；`git ls-files --eol` = `w/lf`；`git diff --quiet -- lib/client.js` exit 0；`git status` 仅 `M `；`node --check` 0；smoke 回 **389 passed / 1 failed**。

### R1-P2-4（isContentsBox 判据单点）✓ 当前无误判；未来面见 R2-P2-4

- 新判据 `lib/client.js:1676-1678`：`data-slot` / `data-slot-factory` 任一命中即视为锚点；`display:contents` 退为第二道。
- 0.3.0 宿主侧 `data-slot*` 属性共 13 条命中（`scoped-slots.tsx`：12 个代码锚点 + 1 条注释；精确 `data-slot` 的生产者 `1425 / 1442 / 1668` 均为 `display:contents` 槽位锚点，其余为 `data-slot-*` 变体/错误占位），**没有真实内容盒带 `data-slot`**。
- 解析目标逐一核对：`.body`（`ConversationContent.tsx:219` 只有 `data-conversation-content=""`）、`.viewArea`（`DefaultConversationViews.tsx:37` 只有 className）、`<header>`（`ConversationHeader.tsx:18` 只有 `data-window-drag`）、`SidebarRoot` 根（`SidebarRoot.tsx:287-300` 只有 `data-sidebar-*`）——**均无 `data-slot`**，新判据不会误跳真实盒。
- 残留：`data-slot-children` / `data-slot-factory-children` / `data-slot-error` / `data-slot-item` 这类锚点不在精确匹配面内；今天靠 `display:contents` 兜住，宿主若改 layout-neutral 手法会失明。见 R2-P2-4（前缀判据）。

### R1-P2-5（缩进）✓

- `lib/host-contract.mjs:175`（3.2）与 `:181`（3.8）均恢复 4 空格缩进，与全文件一致。

### R1-P2-6（发布清单数字）◐ 80/385 已订正，389 未随 ②b 更新

- `:29` 已写「**80 段**」（78 → 80 ✓）；`:26` 已写「385 → 389」（385 基线 ✓，但 389 见 R2-P1-1）；「78 段」残留已清。
- 但本轮新增 ②b 使总断言 385 + 5 = **390**，三处 389 全部需改（R2-P1-1）。

### R1-P2-7（数字/措辞）◐ CHANGELOG 已订正，发布清单仍 18

- `CHANGELOG.md:13`：「13 个几何/外观属性（18 属性快照集的一部分）」✓。
- `lib/host-contract.mjs:175`：3.2 note 已写 `renderSlot` / `renderFactorySlot` ✓。
- 发布清单 `:14` 仍写「插件写的 18 个几何属性全部静默无效」——未订正。见 R2-P2-3。

---

## 二、R2 新发现与最小修法

### R2-P1-1（阻断）新增 ②b 后断言计数未同步：389 应为 390，提交后 A-F9 必红

**证据**：

- 实测 smoke 总计 = **389 passed + 1 failed = 390**（唯一失败 F5d），即 HEAD 385 + R1 4 + R2 1（②b）= 390。
- `test/smoke.mjs:6243-6244`（A-F9）判据是 `readmeSmokeDeclared === passed + 1`；当前 F5d 失败，A-F9 执行时 `passed + 1 = 389`，恰好等于声明的 389 ⇒ **现在这条绿是自指抵消的假绿**。
- 提交后 F5d 按设计转绿（预提交双位移消失），A-F9 执行时 `passed + 1 = 390 ≠ 389` ⇒ **A-F9 红**，提交落地即 389 passed / 1 failed。
- 三处声明：`README.md:207`（`# 389 项断言`）、`CHANGELOG.md:29`（`385 → 389 项` + 「新增 5 条」，385+5=390 自相矛盾）、`docs/release/release-checklist-0.7.0.md:26`（`385 → 389 项断言`）。

**最小修法**：三处 389 → **390**（CHANGELOG 写「385 → **390 项**」，仍「新增 5 条」）。修后预期：**pre-commit smoke = 388 passed / 2 failed**（F5d + A-F9 自指，与 R1 的 387/2 同形态，不是新回归）；**post-commit = 390/0**。不要用「改 A-F9 公式」的方式消音——该断言的自指口径是全仓约定。**与 R2-P1-2 的联动**：若 P1-2 的对账**并入**现有 ③（推荐，不新增 `check`），总数维持 390；若**独立新增**一条 check，总数变 391，三处计数须同步 391，否则 A-F9 再次失配。

### R2-P1-2（阻断，低成本）P-10：新接缝属性 `data-slot` / `data-slot-factory` 未入 regionLiterals、smoke 无对账

**证据**：

- 新耦合在 `lib/client.js:1676-1678`：`el.hasAttribute('data-slot') || el.hasAttribute('data-slot-factory')`——这是本轮**新引入的宿主 DOM 属性字面量**（R1 时不存在）。
- 契约 `lib/host-contract.mjs:175`（3.2 note）**文字**提到了这两个属性，但 `regionLiterals` 无对应条目（`Object.keys` 实测：file / slotNames / serviceNames / cssTokens / domSelectors / headerScope / overlayScopes / viewAreaProps / viewAreaCustomProps / optionalHostMethods / hostPlane；无 attributes/seamAttributes）。
- smoke ⑪（`test/smoke.mjs:3289`）的提取口径只有 `querySelector(?:All)?\('([^']+)'\)` ⇒ `hasAttribute('data-slot')` 对双向 ⊆ **完全不可见**；①（`:6186-6197`）只断言 `guardCalls >= 3`，②b 只断言 consumer/调用次数，均不核这两个属性值。
- 结论：宿主若把 `data-slot` 改名（而 `display:contents` 保留），插件守卫会静默失效，CI/smoke/契约三面零信号——正是 P-10 要防的形态。三个新 selector 已入册（`domSelectors:275` + smoke ③），**这两个属性是唯一的漏项**；`console.debug` 前缀与 source 标签是插件自有字面量，不构成宿主耦合。

**最小修法**：`regionLiterals` 增 `domAttributes: ['data-slot', 'data-slot-factory']`（或 `seamAttributes`），并加一条双向对账：源码侧用 `hasAttribute\('([^']+)'\)` 提取（`codeOnly` 上跑），契约侧同表，双向 ⊆；**并入现有 ③ 或 ① 的 `check`**（不新增计数，总数保持 390；独立新增则总数 391，见 R2-P1-1 联动）。若按 R2-P2-4 改成 `data-slot*` 前缀判据，则登记前缀 `data-slot` 并同步提取口径。

### R2-P2-1 `console.debug` 可见性表述过大（一处）

- `lib/client.js:1660`：「`console.debug` 一次——devtools 里能**直接**看出走的是哪一层」。Chrome/Edge DevTools 默认级别不显示 Verbose（`console.debug` 属 Verbose），需手动勾选；「直接看出」不成立。
- 最小修法：改为「DevTools 打开 Verbose 级别后可见」，或改用 `console.info`（默认可见，但会进常规日志）。`CHANGELOG` / 契约 note 未夸大到默认可见，无需改。

### R2-P2-2 3.8 终点仍差 2 行

- `lib/host-contract.mjs:181` 的 `line: 'L4138-L4166'`：4166 是 `return hit`（try 内），函数还有 4167 `} catch`、4168 `return null`、4169 `}`。旧值 `L4049-L4059` 的终点 4059 是 `return null`（末语句）。
- 最小修法：改 `L4138-L4168`（末语句；与旧惯例一致）或 `L4138-L4169`（闭括号）。门禁对 4166 不会红（F5d 的 ③ 只覆盖严格面 2；④ 仅在终点行以点号调用起行时生效），属精度问题，但 `line` 是唯一事实源，建议顺手改对。

### R2-P2-3 发布清单（未 staged）三处仍未闭环，且与自身 UNKNOWN 段冲突

- `:14`：「插件写的 **18 个**几何属性全部静默无效」→ 应「**13 个**几何/外观属性（18 属性快照集的一部分）」（与 `CHANGELOG:13` 对齐）。
- `:14`：「`.body`，即 **0.2.x 时代 `root.children[1]` 那一个元素**」→ 与 `:55` 的 UNKNOWN 直接冲突；应改「候选等价（0.2.x 等价性 UNKNOWN，见下）」。
- `:26`：「385 → **389** 项断言」→ 390（同 R2-P1-1）。
- `:49`：「『抽屉让位恢复』『控制台左缘恢复』的结论」——② 未观测到症状，`控制台左缘恢复` 措辞不成立；应改「控制台左缘探测（② 为稳定性硬化）」。
- `:3`：「客户端布局**两处退化修复**」→ ①修复 + ②硬化。
- 该文件未跟踪、不在本次 5 文件 commit 内，但属发布面，打 tag 前必须改。

### R2-P2-4 接缝属性只匹配精确名，未覆盖 `data-slot-*` 变体

- 宿主还有 `data-slot-children`（`:1304`、`:1454`，`ANCHOR_STYLE`）、`data-slot-factory-children`（`:918`，contents）、`data-slot-item`（`:1560`，contents）、`data-slot-error`（`:487`、`:1487`、`:1564`，错误占位，**无** `ANCHOR_STYLE`）等；精确匹配面只认 `data-slot`/`data-slot-factory`，前几类今天靠第二道 `display:contents` 兜住；`data-slot-error` 两道都不匹配——若槽位崩溃、占位成为 `firstElementChild`，`pick` 会接受它（写上去静默无效，但不会误伤真实盒）。
- 最小修法：判据改为 `el.getAttributeNames().some((n) => n.startsWith('data-slot'))`（并把前缀 `data-slot` 登记进 P-10 对账面）；或把上述 4 个属性逐一加入精确匹配。前者更面向未来，但需同步 R2-P1-2 的提取口径。

### R2-P2-5 CHANGELOG「已知问题」仍把 ② 写成「修复」

- `CHANGELOG.md:125`：「同族 ①② 两处已在 COMPAT-031 **修复**」——② 是硬化，不是已确证修复；应「①已修复、②已硬化」。属文案一致性，建议同批改。

### R2-P2-6 契约 domSelectors 注释的「aside/nav 全落空」有歧义

- `lib/host-contract.mjs:273`（domSelectors 上方注释）：「0.3.0 侧栏根类名已哈希化，`aside/nav` 全落空」。作为**标签探测**这句成立（全局 selector 首个命中是 `.sidebarCol`，不是 `aside`/`nav`），但紧接「类名已哈希化」易被读成「整个旧 selector 都落空」，与 3.8 note 的「偶然命中 `.sidebarCol`」相抵。
- 最小修法：改为「`aside`/`nav` 标签与 `SidebarRoot` 类名均落空；仅 `[class*="sidebar"]` 偶然命中 `.sidebarCol`（列容器）——见 3.8 note」。属 P2 措辞。

---

## 三、门禁与变异实跑

| 命令 / 动作 | 实测结果 |
|---|---|
| `node --check lib/client.js` / `lib/host-contract.mjs` / `test/smoke.mjs` | 0 / 0 / 0（PASS） |
| `node test/smoke.mjs` | **389 passed / 1 failed**（总计 **390**；唯一失败 `COMPAT-012 N2 F5d`，预提交映射双位移；A-F9 自指抵消，见 R2-P1-1） |
| `node scripts/verify-contract-anchors.mjs` | **80 段；FAIL = 3；WARN = 21**。FAIL：3.2 段 `L2167-2168→L2256-2257`（零关键词）、3.2 段 `L2241-2242→L2330-2331`（零关键词）、3.8 段 `L4138-4166→L4247-4275`（起点±2 未命中 `findSidebarEl`）——均为**预提交双位移**（HEAD→工作树的 hunk 映射被叠加两次），提交后身份映射预期 FAIL=0（**未实跑，ENV-BLOCKED**） |
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (26)** |
| `node test/validate-preset.mjs` | **PRESET VALIDATION PASSED（schema-face: PASS）** |
| 变异：删 `lib/client.js:1689` pick 守卫 | smoke ① **FAIL**（`guardCalls=2 pickGuard=false headerGuard=true`）；总 387/3（① + F5d + A-F9 自指） |
| 还原 | `git cat-file blob :lib/client.js` 重写；`git hash-object` = `74fc5e7d0049bbabe9b5d2f7a24ec71a78959a7b` ≡ index；`git ls-files --eol` = `i/lf w/lf`；`git diff --quiet` exit 0；`git status` 仅 `M `；`node --check` 0；smoke 回 389/1 |
| `contractProjection()` 运行时 | `revision = COMPAT-031`；`task = COMPAT-002`（契约来源任务，按设计） |

**P-10 扫描结论**：本轮新增宿主耦合 = 3 个 selector（`[data-conversation-content]` / `[data-slot="conversation.session"]` / `[data-slot="sidebar"]`，已入 `domSelectors` + smoke ③/⑪）+ **2 个接缝属性（`data-slot` / `data-slot-factory`，未入册、无对账 → R2-P1-2）**。其余新增字面量（`console.debug` 前缀、`'slot:sidebar:firstElementChild'` 等 source 标签）为插件自持，不构成 P-10 宿主耦合。

---

## 四、放行判断

- **R2 不通过，不可提交**。阻断项只有两条，且都是低成本：
  1. **R2-P1-1**：`README.md:207`、`CHANGELOG.md:29`、`release-checklist:26` 的 389 → **390**。否则提交后 A-F9 必红（当前 1 failed 是假绿）。
  2. **R2-P1-2**：`regionLiterals.domAttributes = ['data-slot', 'data-slot-factory']` + 一条 `hasAttribute` 双向对账断言。否则 P-10 对新耦合失明。
- 修完两条后的预期读数：**pre-commit smoke = 388 passed / 2 failed**（F5d + A-F9 自指，属正常已知形态，R1 亦为 387/2）；**post-commit 预期 390/0**；verifier pre-commit FAIL=3、post-commit 预期 FAIL=0（未实跑）。两条落地并复跑通过后，R2 才可转为放行（届时再出具明确放行结论）。
- 建议同批闭环 6 条 P2：发布清单三项（R2-P2-3，打 tag 前必须）、3.8 终点 4168（R2-P2-2）、`console.debug` Verbose 措辞（R2-P2-1）、`data-slot*` 前缀（R2-P2-4）、CHANGELOG「修复」措辞（R2-P2-5）、契约注释歧义（R2-P2-6）。这些不改变行为，但都是发布说明/契约事实源的一部分，留到 tag 前再改会二次返工。
- D1 一致性：解析优先级、null 降级、快照/恢复、open/syncAnchor/侧栏三组路径的 reportAnchor 覆盖在静态层面自洽；变异 A（R1）与 C（本轮）均可证伪对应断言。未发现新的 P0（无数据损坏/崩溃/静默写锚点风险）。

unresolved_blockers=提交后门禁未实跑（评审禁止提交，ENV-BLOCKED）；真机像素级几何未验证（ENV-BLOCKED，无 CDP/真机通道）；0.2.x 代际 DOM 等价性 UNKNOWN（本机无 0.2.x 宿主包）
