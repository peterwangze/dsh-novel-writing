# COMPAT-030 · DSH 0.3.0-rc.2 兼容性核查与四轴优化增量

> 核查日期：2026-12-15
> 宿主事实源：本机桌面实装 `D:\app\dsh\resources\app.asar` → `@deepseek-ai/dsh@0.3.0-rc.2`，`hostProtocolVersion = 5`
> 上一轮基线：`0.2.2-rc.5` / `hostProtocolVersion 4`（见 `COMPAT-021-four-axis-optimization.md`）
> 关联任务：`COMPAT-030`（本轮）、`COMPAT-026`（证据滞后判据）、`COMPAT-031`（客户端布局退化，未修）
> 附录：`COMPAT-030-appendix-server-surface-delta.md`、`COMPAT-030-appendix-client-surface-delta.md`（逐包逐字面量，带 `路径:行` 与原文引文）

---

## 1. 结论（先给判决）

**服务端零断裂，客户端有三处真实退化，插件自身门禁原本「全绿」但并不安全。**

| 面 | 判决 | 依据 |
|---|---|---|
| 面 1 服务端导出面 | **PASS** | 8 个看护包全在场，插件实际导入的 4 个符号（`Service` / `z` / `resolveDshHome` / `defineTool`）全部存在。全库唯一移除是 `dsh-tools` 的 `ToolActivationError` / `ToolExecutorUnavailableError`，插件 0 命中 |
| 面 2/3 槽位与 DOM 锚点 | **PASS（机制）** | `shell.overlay` / `sidebar.footer.action` / `settings.section` 三槽位**注册 + 渲染 + 注入**四条证据链全部存活 |
| 面 5 预设声明行 | **PASS** | 61 行：53 PASS + 1 `KNOWN_DROP` + 1 `KNOWN_VARIANT` + 6 `NOT_RUN`（平台禁用），**0 FAIL**；与强制覆盖 `decl-0.2.2` 跑出的结果逐行一致 ⇒ 行面零变化 |
| 面 4 安装锚点 / 面 6 版本探测 | **PASS** | `node test/validate-preset.mjs` → PASSED；`detectGeneration('0.3.0-rc.2', true)` → `decl-0.3.0` |
| 客户端布局（新增看护面） | **FAIL ×3** | 见 §4：会话根子元素变 `display:contents` 槽位锚点 / 侧栏根类名哈希化 / 跨插件分栏协议钩子消失 |

**关键判断：这轮「全绿」的原始状态是假绿。** 插件把 `0.3.0` 判成 `unknown`（manifest 上界是 `0.2.x`），`preflight` 走 fail-closed 拒绝逐行检查；而上一版对 `unknown` 的处置又被 `--generation` 覆盖诊断路径掩盖。真正的信号来自**采集口径自身的两个 bug**（§3），它们把「宿主变了」和「口径坏了」压成了同一种产物形态。

---

## 2. 宿主 0.3.0-rc.2 的实测变化（只列有证据的）

### 2.1 包面

| 项 | 0.2.2 | 0.3.0-rc.2 |
|---|---|---|
| sharedPackages | 336 | **389** |
| `cordis` | 4.1.0 | **4.2.0** |
| `schemastery` | 3.19.0 | **3.20.0** |
| `hostProtocolVersion` | 4 | **5** |

### 2.2 服务端导出面（8 看护包）

缺口只有一处：`dsh-tools` 移除 `ToolActivationError` / `ToolExecutorUnavailableError`。
插件 `lib/tools.js` 只 `import { defineTool }`，`lib/host-contract.mjs` 的 `requiredExports` 也只声明 `defineTool` ⇒ **非断裂**，但已登记为面 1 差异。

`SettingsProvider` 在 0.2.2 与 0.3.0 **都不存在**——这是 `BUG-011` 断面的既有结论，不是本轮新增。它只出现在 CI/fixture 的对账声明里，运行期零消费（附录 A §3 逐行核实）。

### 2.3 客户端面（三处真实退化）

| # | 退化 | 证据 | 影响 |
|---|---|---|---|
| P1 | 会话根前两个子元素变成 **`display:contents` 槽位锚点**（`[data-slot="conversation.header"]` / `[data-slot-factory="conversation.content"]`），真实 header / viewArea 在这一层**里面** | `ConversationMainPanel.tsx:38` 根仍只有 2 个 child；`scoped-slots.tsx:1395` 每个出口包 `<Anchor style={{display:'contents'}}>`，:1417 注释明示「anchor 是样式接缝、layout-neutral」 | 插件 `lib/client.js:2085-2087 / 2155-2157` 对 `root.children[1]` 写 18 个几何属性——`display:contents` 元素**不生成盒子**，全部无布局效果。但自定义属性仍继承 ⇒ 11 个令牌覆盖照旧生效，故障表现为「只有让位失效、抽屉盖住会话」的**半死形态**，比整体失效更难发现 |
| P2 | 侧栏根类名**哈希化**（`wtg9ga_root`），`ui-sidebar`/`ui-layout` 内已无 `<aside>` | `SidebarRoot.tsx:287` 根是 `<div className={clsx(css.root,…)}>` | `findSidebarEl()` 的 `[class*=SidebarRoot]` / `[class*=sidebar]` 全部落空；兜底 `querySelector('aside, nav, …')` 命中文档里第一个 `<nav>`——那是侧栏**内部**的面板列表（`SidebarRoot.tsx:395`）⇒ 控制台左缘按内部元素量、`ResizeObserver` 观察错对象 |
| P3 | 跨插件分栏协议 `.ta_splitClose` / `dsh:split-claim` 在 8,140 个宿主文件 + web bundle **0 命中** | 附录 B | 与 `dsh-worktable` 的分栏让位/占用声明成为 no-op（无异常，静默） |

### 2.4 非断裂的字段级变化

- `mainSessionId` 在 **96 个客户端包内零命中**（0.2.2 同一 5 包面内 10 命中）。插件不消费该字段——它用 `retainedBy.mainView`（`lib/client.js:1363-1364`，带 `typeof === 'number'` 守卫），`retainedBy` 仍在 10 个包内。⇒ 非断裂，已登记进 `crossSections.sessions.absent`。
- `SessionSummary` 不再带 `agentPreset` ⇒ 插件「绑定行徽标」恒空（纯装饰性退化，登记 `COMPAT-031`）。
- `connection.api` / `sessions.open` 不存在，但插件早已有 `remote.*` 与 `uiWorkspace.openSession` 回退路径 ⇒ legacy 分支恒 `undefined`，不崩溃。

### 2.5 运行期铁证：插件**已经**跑在 0.3.0-rc.2 上

这一条比任何静态推断都强（附录 A §4）：

- 真 `cordis 4.2.0` + 真插件模块（`DSH_HOME` 隔离）加载 → `ctx.plugin()` 后 `fiber.state = 2 (ACTIVE)`、`inner error = none`、`ctx.get('novel-writing')` 在场。
- 运行中的 0.3.0 宿主（`127.0.0.1:54389`）：`/novel-writing/api/overview` → **401**（路由已注册，被宿主 auth 拒绝）、`/novel-writing/api/does-not-exist` → **404** ⇒ 插件 `apply` + `registerHttp` 已在真实 0.3.0 上执行完毕。
- 该 profile 以 `link:D:/AI/agent/deepseek/harness/writing-workflow` 链接本工作副本、`bundles` 含 `dsh-novel-writing` ⇒ 反映的就是仓库当前代码。
- `cordis.patch.yml` 27 个 `name:` 对账：**23/23 真实宿主包 OK**（全 `0.3.0-rc.2`，asar 内在）；4 个 MISS 均为预期非包名（自身 link 安装、`/tools` 子路径、预设显示名、`cordis:group` 伪名）。

**推论**：服务端「零断裂」不是纸面结论，是有运行期观测支撑的事实；同时它也说明 §2.3 的三处客户端退化**正在活会话里发生**，只是不抛错、不进日志。

导出面全量差分（非只看 `keyExports`）：

| 包 | 0.2.2 | 0.3.0 | 变化 |
|---|---|---|---|
| `cordis` | 4.1.0 / 26 | 4.2.0 / 26 | ∅ |
| `schemastery` | 3.19.0 / 1 | 3.20.0 / 1 | ∅ |
| `dsh-settings` | 4 | 4 | ∅（`SettingsProvider` 两代都不在） |
| `dsh-api-gateway` | 3 | 3 | ∅ |
| `dsh-client-modules` | 5 | 5 | ∅ |
| `dsh-client-connection` | 16 | 17 | **+`ConnectionAuthentication`** |
| `dsh-home-paths` | 16 | 17 | **+`dshPath`** |
| `dsh-tools` | 24 | 27 | **−`ToolActivationError` −`ToolExecutorUnavailableError`**；+5 个 `*Unavailable`/`ToolCompositionError`/`JsonSchemaError` 族 |

另用两套独立静态提取器对 0.3.0 复算，11 包 **11/11 一致**（"ALL AGREE"）⇒ 采集口径本身被交叉验证过。

**遗留口径陈旧（非断裂，待清理）**：`hostSurface.requiredExports` 里 `dsh-settings` 仍声明 `SettingsProvider`——自 `0.2.0`（BUG-011）起就不存在，运行期 `detectHostCapabilities` 也不消费 `requiredExports`（面 1.1 判据是 `typeof Service === 'function'`），所以不影响加载。但若把 `hostSurface` 现行 fixture 换成 0.3.0 面，该断言会红 ⇒ 已并入 `COMPAT-034` 的清理范围。

---

## 3. 本轮最有价值的发现：**看护工具自身的判别力缺陷**

> 这一节比「宿主改了什么」更重要。宿主变化是可预期的；**看护失灵会让下一次变化无人知晓**。

### 3.1 缺陷 A：槽位匹配被引号风格锁死（假阴性，已修）

0.3.0 起宿主把 `renderSlot` 的槽位实参统一改成**反引号模板字面量**：

```js
renderSlot(`shell.overlay`, {})            // 0.3.0
renderSlot("shell.overlay", {})            // 0.2.2
```

全客户端包集实测：`renderSlot(` 实参 **backtick = 150 / double = 0 / single = 3**。

而 `scripts/collect-host-surface-evidence.mjs` 的 `scanSlots` 用的是 `["']` ——只认 `"` 与 `'`。
后果：`renderSlot` 形态**全部漏采**，产物写着「壳层槽位没有消费者」。

**为什么这个 bug 特别危险**：如果宿主**真的**删掉了槽位消费，旧口径的产物**长得一模一样**。假信号与真信号不可区分 ⇒ 看护逻辑等于失效，而报告仍然是绿的。

**修复**：单一构造点 `slotMatchers(slot)`，引号字符类为 `["'`]` 三形态；两个扫描通道（npm tarball / 桌面 asar）共用。并新增 `--selftest`：`3 引号风格 × 5 形态全命中 ∧ 非目标槽位零误命中`。
**变异验证**：把 `Q` 退回只认双引号 → selftest 报 10 条未命中（必红）；还原后 PASS。

### 3.2 缺陷 B：扫描面是固定 5 包白名单（假阴性，已修）

`CLIENT_STACK` 写死 5 个包。但 0.3.0 把槽位**注册包搬了家**：

| 槽位 | 0.2.2 注册者 | 0.3.0 注册者 |
|---|---|---|
| `settings.section` | `dsh-cordis-client-runner` | **`dsh-client-ui-settings-general`** |
| `sidebar.footer.action` | `dsh-cordis-client-runner` | **`dsh-client-ui-sidebar`** |
| `shell.overlay` | `dsh-client-ui-layout` | `dsh-client-ui-layout`（未变） |

前两个都不在白名单内 ⇒ 白名单把「宿主重组包」误判成「槽位消失」。这是 `BUG-012` 同族错误的第二次发作（第一次是只扫 web bundle 不扫 client 包）。

**修复**：扫描面从「白名单包」改为「按字面量扫全客户端包集」（asar 通道，零成本、不物化，实测 96 包 / 434 文件）；白名单只保留「必须命中」语义，不再承担「穷尽扫描」。证据产物新增 `client.scanFace = { mode, packages, scannedFiles, coreStack }`，让下游能区分「没证据」与「面没扫到」。

### 3.3 缺陷 C：同一事实的第二处枚举（已修）

`lib/host-compat/preset-projection.mjs` 的 `isDeclarationFamily()` 硬编码：

```js
return generation === 'decl-0.2.0' || generation === 'decl-0.2.1' || generation === 'decl-0.2.2'
```

新增 `decl-0.3.0` 后清单表已支持、谓词没跟上 ⇒ `workflow-ptc` 行在 0.3.0 平面上被判成「对侧代际变体」（`KNOWN_VARIANT`，逐行**不解析**）。症状是行集读数从 1 个变体变 2 个、且 0.3.0 平面静默退回「不验证」——**看上去只是统计数字变了**。

**修复**：`GENERATIONS[id].family ∈ {'legacy','declaration'}` 成为单一事实源，两个族谓词改为读清单数据。

### 3.4 缺陷 D：证据滞后于宿主版本（已加判据）

代际区间是 `[0.3.0, 0.4.0)`。宿主升到 `0.3.1` / `0.3.5` 时：`detectGeneration` 仍判 `decl-0.3.0`、六面证据仍 `verified`、门禁仍全绿——**但证据是 `0.3.0-rc.2` 采的样，新版本的任何破坏都没人采过样**。「区间内 ⇒ 全绿」把「同代际」误当成「同证据」，这是升级后最危险的假绿形态。

**新增判据 `VERSION_BEYOND_EVIDENCE`**：宿主核心版本 > 该代证据代表版本 ⇒ 非 strict 记 `evidenceStaleness` 字段 + 人类可读告警；`--strict` 升红 `STRICT_VERSION_BEYOND_EVIDENCE`。
**判别力验证**：`test/preflight-preset-rows.test.mjs` 用宿主 `0.3.1` 的伪平面端到端验证（`generation` 仍 `decl-0.3.0` ∧ 告警在场 ∧ `--strict` exit 1）。

---

## 4. 四轴优化：差距与增量

### 轴 1 · 尽可能减少对 DSH 宿主的依赖

**现状盘点**（实测，非估算）：

| 层 | 宿主导入 | 结论 |
|---|---|---|
| `lib/index.js` | **0 处** `@deepseek-ai/*` 导入 | 完全经边界层 |
| `lib/host-boundary.js` | **4 处**：`schemastery`(z) / `cordis`(Service) / `dsh-home-paths`(resolveDshHome) / `dsh-tools`(defineTool 在 tools.js) | 收口成立 |
| `lib/tools.js` | 1 处：`dsh-tools` 的 `defineTool` | 单一符号 |
| `lib/client.js` | 运行时零 `import`，全部 DOM 钩子 + `remote.*` + `slots` | 通过运行时探测，无静态耦合 |

**本轮增量**：无新增依赖；`decl-0.3.0` 是**纯数据适配**（0 行插件代码改动），直接印证了「服务端口径已经解耦到位」。

**剩余差距（G1）**：
- `CLIENT_STACK` 白名单曾把「包搬家」当断裂（§3.2）——已改为按字面量扫描。
- 客户端面**完全没有静态依赖声明**：`[data-conversation-content]`、`[data-slot=…]` 等钩子散落在 `client.js` 里，只能靠 P-10 人工入册。§5 给出改法。

### 轴 2 · 必需依赖解耦、单独维护

**本轮增量**：
- `decl-0.3.0` 代际入册（`GENERATIONS` / `GENERATION_IDS` / `SURFACE_EVIDENCE` 三处纯数据）。
- 代际**族**从「第二处枚举」收敛到 `GENERATIONS[id].family`（§3.3）——新增代际从「改 4 处」降到「改 2 处纯数据」。
- 证据来源新增 `desktop-asar-scan` 档位（本地实装即事实源，零网络）。

**剩余差距（G2）**：
- `lib/host-contract.mjs` 的 **`file:line` 行号锚点**极度脆弱：本轮尝试修 P1/P2 时，仅在 `client.js` 头部插入 28 行 + 中部插入 12 行，就导致 **7 条断言连锁失效**（`COMPAT-012 F5d` 范围型 6 项、`F5d′` 单行型 1 项、`COMPAT-013 F1 ⑤a`、`UX-065`/`UX-066` 行锚、`COMPAT-002 F8` DOM selector 面）。这是**真实的耦合成本**，也是 §5 的第一优先改造项。

### 轴 3 · 严格依赖校验与看护

**本轮增量（全部带变异验证）**：

| 看护项 | 形态 | 判别力证据 |
|---|---|---|
| `--selftest` 采集口径自测 | 新增 smoke 断言 ③b | 退回双引号 ⇒ 10 条未命中必红 |
| `decl-0.3.0` 六面证据 | `SURFACE_EVIDENCE` 36 格（6 代 × 6 面） | `--surfaces` 30 PASS + 6 WARN（unknown 代 fail-closed） |
| `VERSION_BEYOND_EVIDENCE` | 新判据 + 端到端用例 | 宿主 0.3.1 ⇒ 告警在场、`--strict` 必红 |
| `unknown` fixture 上界 | 代表版本 0.3.0 → **0.4.0** | fixture 语义是「超出已审阅上界」，上界移动后字面量必须跟着移动，否则 fail-closed 判据被静默测成 PASS |
| 测试去常量硬化 | `GEN_IDS` / `GEN_KNOWN` / `FACE_COUNT` 从清单派生 | 新增代际时 `preflight-preset-rows.test.mjs` **零改动**（旧写法有 6 处写死的数字与代际 id） |

### 轴 4 · 可调测性设计

**本轮增量**：
- 采集器新增 `--selftest`（零 IO、零网络）：把「口径是否正确」从人工比对变成可执行断言。
- `slotMatchers()` 导出为单一构造点，扫描与自测共用——口径只有一处，改一处即全通道生效。
- `preflight` 新增结构化 `evidenceStaleness` 字段（机读）+ 人类可读 `[nv-compat]` 行（人读），两者同源。

**剩余差距（G4）**：
- 客户端布局退化（P1/P2/P3）目前**只能靠 subagent 逐文件读宿主源码**发现，没有任何自动信号。这是本轮的**最大看护空白**：服务端有 8 包导出面对账、预设行有 61 行格子、槽位有四形态证据链，而**布局几何一个信号都没有**。

---

## 5. 建议的下一步（按性价比排序）

### 5.1 `COMPAT-031` 客户端布局锚点（P1/P2/P3）— 用户可见缺陷，最高优先

改法（附录 B §6 已给验收列）：

1. **viewArea 解析**：`root.querySelector('[data-conversation-content]')` 优先 → 回退 `[data-slot="conversation.session"]?.firstElementChild` → 最后回退 `root.children[1]`。删除 `children[0]/[1]` 依赖（header 下缘继续走 `[data-conversation-header-leading]`）。
2. **侧栏解析**：`[data-slot="sidebar"]` 锚点的 `firstElementChild`（或 `data-sidebar-toggle` 附近真盒）；旧选择器仅兜底**并记录命中来源**（否则下次还是只能靠人查）。
3. **徽标**：要么从会话状态面补 `agentPreset`，要么删徽标。
4. `.ta_splitClose` / `dsh:split-claim` 保持 no-op 或改用 `layout`/`appCast` 协商。

> ⚠️ **落地前置**：必须先做 §5.2，否则每次插入代码都会打穿契约行号。

### 5.2 `COMPAT-032` 契约锚点从「行号」改为「内容指纹」

现状：`lib/host-contract.mjs` 用 `file` + `line` / `lines: [start, end]` 定位 53 个耦合项，插入代码即失效（本轮实证 7 条连锁红）。

改法：每项改为 `anchor: { file, pattern: <正则/字面量>, occurrence: n }`，校验时按内容定位并回写实测行号（行号降级为「本次扫描结果」，不再是声明事实）。收益：代码增删不再打穿契约；同时保留「锚点必须真实存在」的判别力。

### 5.3 `COMPAT-033` 布局几何信号（补轴 4 空白）

把「分栏让位是否真的生效」变成可判定的：探针里断言 `getComputedStyle(viewArea).display !== 'contents'` + 抽屉开启后 `viewArea.getBoundingClientRect().width` 确实减小。当前 `W1~W6` 探针只验「挂载成功/无 React #310」，不验几何。

### 5.4 `COMPAT-034` 客户端钩子静态面入册

`[data-conversation-content]`、`[data-slot=…]`、`[data-conversation-header-leading]`、`[data-phase]` 等钩子目前靠 P-10 人工入册，散在 `client.js` 300+ 处。建议：单一 `CLIENT_DOM_HOOKS` 常量表 + smoke 双向 ⊆ 对账（与服务端 `requiredExports` 同构），并让采集器在 asar 内核对每个钩子**在宿主源码里真实存在**。

---

## 6. 门禁实跑记录（本轮）

| 门禁 | 结果 |
|---|---|
| `node test/smoke.mjs` | **382 passed / 0 failed**（新增 COMPAT-030 采集口径自测） |
| `node scripts/preflight-preset-rows.mjs --json` | `generation=decl-0.3.0` `ok=true` `total=61 pass=53 knownDrop=1 knownVariant=1 warn=0 fail=0 notRun=6` |
| `node scripts/preflight-preset-rows.mjs --surfaces --strict --json` | 36 格：30 PASS + 6 WARN（unknown 代 fail-closed）→ `--strict` 按设计判 `STRICT_SURFACE_UNKNOWN`（exit 1） |
| `node test/preflight-preset-rows.test.mjs` | **25 / 25 PASSED**（新增 COMPAT-026 ① 证据滞后用例） |
| `node scripts/verify-contract-anchors.mjs` | 78 段，FAIL = 0，WARN = 19 |
| `node test/validate-preset.mjs` | PASSED（schema-face: PASS） |
| `node scripts/collect-host-surface-evidence.mjs --selftest` | PASS（3 槽位 × 5 形态 × 3 引号风格） |
| `node scripts/collect-host-surface-evidence.mjs --from-asar … --gen-id decl-0.3.0` | 13 包全采；三槽位 `reg:2 call:1 inject:18/2/6 name:18/2/6` |

**变异验证记录**（COMPAT-024 R1 P1-1 铁律）：

| 变异 | 期望 | 实测 |
|---|---|---|
| `Q` 退回 `["']`（只认 `"` 和 `'`） | selftest 必红 | **10 条未命中**，exit 1 ✔ |
| 还原 | 必绿 | PASS，exit 0 ✔ |
| `isDeclarationFamily` 回退硬编码（未与本轮修复同场验证，见 §3.3 症状） | `knownVariant` 2 ≠ 1 | 修复前实测 2，修复后 1 ✔ |

---

## 7. 事实与推断的边界（不编造）

| 陈述 | 状态 |
|---|---|
| 三槽位在 0.3.0-rc.2 注册 + 渲染 + 注入均存活 | **已证实**（96 包实测 + 三条 `renderSlot` 调用点） |
| 服务端 0 处加载/注册断裂 | **已证实**（8 包导出面 + 插件实际导入符号全在） |
| P1/P2 在 0.2.2 上是否也失效 | **UNKNOWN**（本机无 0.2.2 旧档，`identity: size 244547552 / entryCount 27416` 只有当前归档）⇒ 只能断言「0.3.0 上无效」，不能断言「0.3.0 引入的回归」 |
| P1 `display:contents` 导致几何失效 | **规范推导 + 源码证据**，**未做真机目检**（无运行中会话探针取证） |
| `--surfaces` 覆盖活宿主 | **否**：证据根是 `test/fixtures/host-generations`，不校验活宿主——这是 `G3-2` 既有缺陷，本轮用 asar 通道补了「采集」但没补「运行期复核」 |
| `phaseRoot`（`[data-phase]`）在 client 包内 0 命中 | **已证实**，但与 0.2.2 同（既有盲区，非本轮新增） |
