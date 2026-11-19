# 插件兼容性设计：四轴系统性分析与优化（COMPAT-021 增量）

- **状态**：分析完成，待独立评审。**本轮零产品代码改动**（用户 2026-11-19 经 AskUserQuestion 确认交付边界 = 核查 + 设计 + 任务入账）。
- **日期**：2026-11-19（Asia/Shanghai）
- **触发**：DSH 桌面运行时 `0.2.2-rc.1` → **`0.2.2-rc.5`** 升级（用户报「dsh 又升级了」）。
- **关联**：`COMPAT-021`（本增量并入）、`COMPAT-023`（全依赖面看护）、`CLEAN-011`（看护面补强）、`CLEAN-015`（probe-host 实跑面收尾）、`DEC-025`（看护三层）、`DEC-026`（版本矩阵）、`DEC-154`（双表面范式）、`DEC-161`（关闭运行时 provider）。
- **本文性质**：核查报告 + 差距分析 + 优化设计 + 任务拆分。**不是**验收报告——`COMPAT-021` 的验收仍以 `docs/COMPATIBILITY.md` §12 为准。

---

## 0. 结论摘要

### 0.1 兼容性核查结论

**`0.2.2-rc.1` → `0.2.2-rc.5` 无断裂，零必改适配。**

| 面 | 结论 | 关键证据 |
|---|---|---|
| 服务端 | ✅ 正常 | 插件已加载；`GET /novel-writing/api/overview` 200 返回真实书目（38 章 / 89232 字） |
| 预设 | ✅ 正常 | `validate-preset` PASSED；`dsh-agent-preset` / `dsh-persona` 的 Config schema 逐字段未变 |
| 客户端 | ✅ 正常 | 真机探针 W1~W6 全绿（抽屉 → 控制台 → 建书 → 分栏 → 自动绑定 → console 零 `#310`） |
| 表面 | ✅ 在场 | 12 个关键客户端表面字面量在 rc.5 bundle 全部命中；预设行引用的 25 个宿主包仅 2 个缺失，且都是已知代际差异 |
| 门禁 | ✅ 全绿 | smoke 380/0；anchors 78 段 FAIL=0；preflight `--surfaces` 24 PASS/6 WARN/0 FAIL；preflight test 16 PASS |

### 0.2 但核查暴露了 6 类「看护/记录」缺陷（非产品断裂）

| # | 缺陷 | 严重度 | 归属 |
|---|---|---|---|
| D1 | **平面盲区**：看护判定的宿主平面 = npm 全局 `0.2.1-rc.2`，真实宿主 = 桌面 `0.2.2-rc.5` | **P0** | ✅ **已修复（COMPAT-024，2026-11-19）** |
| D2 | **契约 hostSurface fixtures 停在 `0.1.5-rc.2`**（落后 3 个代际） | **P0** | `CLEAN-015` ②③ |
| D3 | **CI 未跑核心兼容门禁**（anchors / preflight / contrast 全离线可跑却未接线） | **P0** | `CLEAN-011` |
| D4 | **证据陈旧**：30 格消费方证据全部采自 `2026-11-07` 的 `0.2.2-rc.1` | P1 | 新任务 |
| D5 | **断言类型失衡**：380 条断言中 208 条（54.7%）直接含 `.includes(` 源码字符串比对；独立插桩复核给出「含源码文本」区间 204~276 条（53.7%~72.6%），纯行为断言仅 78~127 条（20.5%~33.4%） | P1 | 新任务 |
| D6 | **记录漂移**：README 版本 0.6.1（实际 0.6.3）；兼容矩阵最高 `0.2.2-rc.1`；探针自述版本串陈旧；`%TEMP%` 残留 27 个探针目录 | P2 | 本轮顺带修 |

### 0.3 四轴一句话结论

| 轴 | 现状 | 核心差距 |
|---|---|---|
| **① 减少宿主依赖** | 契约 52 项，`required` 43 项（82.7%）；`regionLiterals` 10 顶层键 / 70 条目 | 「可收敛」桶几乎未用（`consolidatable` 仅 1 项）⇒ 依赖面从未被真正削减，只被登记 |
| **② 解耦与单源** | 契约 132KB 单文件 + 代际清单 + 投影器 + 服务端边界 + 客户端 `makeHostApi` | 客户端适配层埋在 8459 行的 `client.js` 内；宿主包清单有 5 份互不相同的副本；行号当契约（30 条 revision 里 23 条涉重基） |
| **③ 校验与看护** | 380 断言 / 78 锚点段 / 30 证据格 / 5 代清单 | **看护对象是插件源码，不是宿主实装**；证据链是「快照自证」闭环；关键门禁不进 CI |
| **④ 可调测性** | `[nv-compat]` 告警 / `/api/compat` 路由 / 设置页诊断面板 / 6 个探针 | 没有任何观测面同时给出「宿主版本 + 代际 + 平面 + 插件版本」；槽位缺失 = 零错误零日志；诊断面板依赖被诊断面 |

### 0.4 交付物

- 本文（分析 + 优化设计 + 任务拆分）
- 任务入账：`COMPAT-024`（平面探测）/ `COMPAT-025`（契约结构与适配层）/ `COMPAT-026`（断言与证据代际化）/ `COMPAT-027`（compat doctor）
- 记录订正：README 版本与兼容矩阵、`docs/COMPATIBILITY.md` 事实基线与风险表
- 证据：`docs/evidence/COMPAT-021/probe-0.2.2-rc.5/`（真机探针 3 图 + report.json）、门禁实跑读数

---

## 1. 宿主事实基线

### 1.1 双宿主并存（本次核查的关键前提）

本机同时存在两个 DSH 宿主，**它们不是同一个东西**：

| 宿主 | 路径 | 版本 | 是否用户实际运行 |
|---|---|---|---|
| **桌面应用** | `D:\app\dsh`（Electron，运行时在 `resources/app.asar`） | **`0.2.2-rc.5`** | ✅ **是**（PID 67408 持有 `127.0.0.1:58134`） |
| npm 全局 CLI | `C:\Users\peter\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh` | `0.2.1-rc.2` | ❌ 否（仅作 CLI 备用） |

桌面运行时的权威事实源（本次实测）：

| 项 | 值 | 读取方式 |
|---|---|---|
| 运行时版本 | `0.2.2-rc.5` | `app.asar` 内 `/dsh/package.json`；`dsh.cmd --version` 同值 |
| **`hostProtocolVersion`** | **`4`** | `app.asar` 内 `/dsh/desktop-runtime.json` → `release.hostProtocolVersion` |
| `sharedPackages` | **336** 项（含精确版本） | 同上 → `sharedPackages[]` |
| cordis | `4.1.0`（上次核查 `4.0.5`） | `sharedPackages` |
| schemastery | `3.19.0`（上次核查 `3.18.5`） | `sharedPackages` |
| node / pnpm | `24.21.0` / `11.28.5` | `resources/runtime/versions.json` |

> **`hostProtocolVersion` 是本次发现的新信号**：宿主自己声明了一个协议版本号（当前 `4`）。这比 semver 版本串更适合做兼容门——协议号变 = 语义变，补丁号变 ≠ 语义变。**当前插件完全没有消费这个字段**。

### 1.2 代际判定

`lib/host-compat/generation-manifest.mjs` 的代际带：`decl-0.2.2` = `0.2.2 ≤ v < 0.3.0` 且 `@deepseek-ai/dsh-agent-preset` 在场。`0.2.2-rc.5` 落在该带内 ⇒ **代际判定正确**（`decl-0.2.2`）。

但见 §3.3：**判定代际所用的「平面」本身是错的**（取的是 npm 全局 `0.2.1-rc.2`），所以实际输出是 `decl-0.2.1`。两个结论恰好对预设行处置相同，掩盖了差异。

### 1.3 宿主包面变化（`0.2.1-rc.2` → `0.2.2-rc.5`）

新增的宿主包（节选，与插件相关者）：

| 包 | 意义 | 插件是否感知 |
|---|---|---|
| `dsh-agent-preset-registry` | 预设注册器独立成包（`agentPresets.register` 迁入，L486 仍在） | 间接（经 `dsh-agent-preset`） |
| `dsh-agent-team` / `dsh-tool-agent-team` | 多 agent 团队 | 否 |
| `dsh-action-cards` / `dsh-client-ui-action-cards` | 动作卡片 | 否 |
| `dsh-api-job-controller` / `dsh-api-remote-access` / `dsh-api-terminal-controller` | 新 API 域 | 否 |
| `dsh-session-format-v3-to-v4` | **会话格式升到 v4** | 否（插件不直读会话文件） |
| `dsh-tool-executor-native` / `dsh-tool-executor-ptc` | 工具执行器重构 | 否 |
| `dsh-desktop-host` | 桌面宿主包 | 否 |

消失的包：`dsh-agent-presets`（旧，目录机制）→ 被 `dsh-agent-preset` + `dsh-agent-preset-registry` 取代。

**插件引用的 25 个宿主包中，仅 2 个不在 rc.5**：`@deepseek-ai/dsh-tool-subagent-control/list-agents`（已知 `GENERATION_DROPPED`）与 `@deepseek-ai/dsh-workflow-worker-thread`（已知 `GENERATION_VARIANT` legacy 侧）——**两者都只出现在 0.1.x 源**，0.2.x 源零缺失。

---

## 2. 兼容性核查

### 2.1 门禁实跑（全部真跑，非引用历史读数）

| 门禁 | 命令 | 结果 |
|---|---|---|
| smoke | `node test/smoke.mjs` | **380 passed / 0 failed** |
| 预设校验 | `node test/validate-preset.mjs` | **PASSED**（schema-face PASS；启用行 47 / 与 schema 比对 37 / 未校验 22 项逐行披露） |
| 契约锚点 | `node scripts/verify-contract-anchors.mjs` | **78 段 / FAIL = 0 / WARN = 19** |
| 行级预检（面级） | `node scripts/preflight-preset-rows.mjs --surfaces` | **30 格 = 24 PASS + 6 WARN(unknown) + 0 FAIL** |
| 行级预检（测试） | `node test/preflight-preset-rows.test.mjs` | **PASSED (16)** |
| 真机探针 | `node scripts/probe-nv-workbench-mount.mjs --port 3085` | **W1~W6 全绿** |

> **沙箱提示（重要，非产品问题）**：`validate-preset` 在受限沙箱下会**假 FAIL**——其「安装锚点」回退通道需 `spawn npm root -g`，沙箱阻断命名管道 ⇒ 通道返回 null ⇒ legacy 行判 `MODULE_NOT_FOUND`。完整权限下同一命令 PASSED。这本身是 D6 类「看护信号可信度」问题（见 §3.3 差距 G3-7）。

### 2.2 表面核验（静态）

对 `app.asar` 内 491 个客户端 bundle（21.8MB）做字面量扫描：

| 表面 | 命中文件数 | 结论 |
|---|---|---|
| `shell.overlay` | 17 | ✅ 槽协议未变 |
| `sidebar.footer.action` | 3 | ✅ |
| `settings.section` | 6 | ✅ |
| `conversation.input.dock` | 4 | ✅ |
| `uiWorkspace` | 13 | ✅ |
| `openSession` | 11 | ✅ |
| `agentPresets` | 13 | ✅ |
| `directoryPicker` | 8 | ✅ |
| `remote.settings` / `remote.session` / `remote.workspace` | 6 / 14 / 7 | ✅ |
| `retainedBy` | 14 | ✅ |

关键宿主包 API 面逐项核验：

| 包 | 核验项 | 结果 |
|---|---|---|
| `dsh-agent-preset` | `Config = { id*, name, description, order, plugins* }`；`ctx.agentPresets.register(config)` | ✅ 与插件声明一致 |
| `dsh-persona` | `Config = { prefix*, suffix, complete, includeRuntimeContext }` | ✅ 与 BUG-007 修复后一致 |
| `dsh-tool-subagent-control` | `exports` = `.` / `./src/*` / `./package.json` / `./locale/*.json`（**无 `./list-agents`**） | ✅ 与 manifest 声明一致 |
| `dsh-agent-preset-registry` | `register(definition)` 仍在（L486） | ✅ |
| `dsh-settings` | peerDeps 钉 `cordis ~4.1.0` / `schemastery ~3.19.0` | ✅ 插件 peers 全 `*`，未被 semver 门拦截 |

### 2.3 真机探针（客户端行为面）

`scripts/probe-nv-workbench-mount.mjs` 对**桌面运行时 CLI（`0.2.2-rc.5`）** 的隔离实例实跑：

| 断言 | 结果 | 说明 |
|---|---|---|
| W1 抽屉渲染 | ✅ | `.nv-drawer` 在场，书卡基线 0 |
| W2 控制台挂载 | ✅ | 点抽屉头 ⇒ `.nv-console=1 ∧ .nv-home=1`（`shell.overlay` 槽消费实证） |
| W3 建书 API | ✅ | `POST novel-create` 200 + 书卡出现 |
| W4 分栏挂载 | ✅ | 点书卡 ⇒ `.nv-split ≥ 1`（BUG-012 修复前同路径 = 0） |
| W5 自动绑定 | ✅ | 提示行「已为《…》创建并关联新会话。」 |
| W6 console 卫生 | ✅ | 0 × React `#310` ∧ 0 × `slot entry crashed` ∧ 0 pageerror |

截图证据：`docs/evidence/COMPAT-021/probe-0.2.2-rc.5/workbench-0{1,2,3}-*.png`；报告：`workbench-mount-report.json`（`ok: true`）。

> **探针自身缺陷（D6）**：收尾 `rmSync` 未入 `finally` ⇒ 本次以 `exit 1` 结束（`EPERM`）；`%TEMP%` 已累积 **27** 个 `nvwb-probe-*` 残留；探针自述版本串仍写「桌面运行时 CLI（默认；0.2.2-rc.1）」。三者都属 `CLEAN-006`/`CLEAN-008` F-1 家族。

### 2.4 核查结论

**无兼容性断裂。** 用户可继续使用当前版本，无需热修、无需重装。

**但「没有断裂」是运气，不是被验证的结论**——见 §3.3：本次之所以没漏，是因为 `0.2.2-rc.5` 恰好是 `0.2.2-rc.1` 的**超集**（8 个看护包无一删除导出；`data-slot` 消费方 1→7；新增导出 cordis +12 / dsh-home-paths +12 / dsh-tools +12）。如果 rc.5 删了任何一个导出，**现有门禁一条都不会红**。

---

## 3. 四轴差距分析

### 3.1 轴 ①：尽可能减少对 DSH 宿主的依赖

#### 现状量化

| 维度 | 数值 | 来源 |
|---|---|---|
| 契约条目 | **52**（面分布 11/14/8/7/7/5） | `lib/host-contract.mjs` `items[]` |
| `necessity` 分布 | `required` **43（82.7%）**；`consolidatable` 1 / `adapted` 1 / `adapted-drift` 1 / `optional` 1（合计 **4，7.7%**）；`own` 1 / `eliminated` 1 / `improvable` 2 / `awareness` 1（合计 **5，9.6%**） | 同上 |
| `kind` 枚举 | **31** 值全被使用，无空置 | `kindEnum` |
| `regionLiterals` | 10 顶层键 / **70** 条目（口径：顶层数组取 `length`、对象取键数求和——`file` 1、`slotNames` 3、`serviceNames` 4、`cssTokens` 17、`domSelectors` 5、`headerScope` 4、`overlayScopes` 6、`viewAreaProps` 18、`viewAreaCustomProps` 11、`optionalHostMethods` 1；若把 `serviceNames` 内嵌的 `inject`/`ctxGet`/`svcDomains` 展开则为 73+） | 同上 |
| 服务端 import | 6 项（`cordis` / `dsh-home-paths` / `dsh-tools` / `schemastery` + 2） | `lib/index.js`、`lib/tools.js` |
| 客户端服务域 | `inject: ['slots']`；`ctxGet: [connection, locale, sessions, layout]`；`svcDomains: 6`（`remote.settings` / `remote.session` / `remote.workspace` / `workspaces` / `remote.directoryPicker` / `remote.agentPresets`） | `regionLiterals.serviceNames` |
| 预设行宿主包 | **25** | `cordis.patch.yml` + `agent.cordis.yml` |
| 宿主包清单副本 | **5 份互不相同**：`peerDependencies` 5 / `dsh.client.inject` 3（与前零交集）/ `hostSurface.requiredExports` 5 / `SURFACE_EVIDENCE` 面 1 每代 8 / `HOST_PACKAGES` 2 | 见 §3.2 |

#### 差距

**G1-1（结构性）「可收敛」轴形同虚设。** `necessity` 九值里 `consolidatable` 只有 1 项、`improvable` 2 项——**82.7% 的依赖被标成「必需」后就不再被审视**。本次独立清点给出 10 条可收敛候选，其中 **6 条来自 `required` 桶**（契约并未标注它们可收敛）。这说明 `required` 的含义是「当前实现必需」而非「原理上必需」，两者混淆导致依赖面从未真正削减。

**G1-2（可执行）Top 收敛候选**（按收益/风险排序，详见 `.scratch-ops/compat-inventory.md` §3）：

| # | 依赖点 | 收敛方式 | 风险 |
|---|---|---|---|
| 1 | `ctx.get('layout').toggleSidebar`（`lib/client.js:7628`） | **删除**——用已有自有折叠 `railCollapsed` | 失去与宿主侧栏联动 |
| 2 | `connection.api` 旧表面回退（`lib/client.js:1231` + 5 处） | **删除** + 收紧最低版本（`remote.*` 自 `0.1.2-rc.1` 即在） | `0.1.1` 及更早宿主 5 个 API 域全落空 |
| 3 | `remote.directoryPicker`（`lib/client.js:1309-1324`） | **走本插件 HTTP API**（服务端已有 fs 能力） | 原生选择器 UX 无法复刻；路径穿越安全面需重审 |
| 4 | `remote.workspace` + `workspaces` 快照（`lib/client.js:1281-1306`） | **走本插件 HTTP API** | 失去宿主工作区切换语义 |
| 5 | `--dsw-*` 17 令牌（`lib/client.js:1519-1542`、`L6676`） | **能力检测降级**（兜底提升为默认主题） | 暗/亮色下兜底色不匹配 |
| 6 | `[data-phase]` / `header` / `aside,nav,[class*=SidebarRoot]`（`L1635`/`L1762`/`L4058`） | **能力检测降级**（已有 `null` 降级路径） | 工作台与宿主对话窗可能重叠 |

**G1-3（新机会）`hostProtocolVersion` 未被消费。** 宿主在 `desktop-runtime.json` 里自报协议版本 `4`。用它做「协议兼容门」比用 semver 版本串更稳——但当前零消费。

### 3.2 轴 ②：必需依赖解耦、单独维护

#### 现状

| 层 | 载体 | 规模 | 职责 |
|---|---|---|---|
| 契约 | `lib/host-contract.mjs` | **132,754 B / 427 行**（52 items + 30 revisions + 70 字面量 + 8 probes + hostSurface 12 键） | 「插件碰了宿主什么」 |
| 代际清单 | `lib/host-compat/generation-manifest.mjs` | 36,506 B / 608 行 | 「哪代用哪行」+ 30 格消费方证据 |
| 投影器 | `lib/host-compat/preset-projection.mjs` | 16,467 B | 行投影 + 双源对账 |
| 服务端边界 | `lib/host-boundary.js` | 25,744 B / 395 行 | 服务端宿主调用收口 |
| 客户端适配 | `makeHostApi`（**在 `lib/client.js` 内部**） | `client.js` 614,624 B / **8,459 行** | 客户端宿主调用收口 |
| 预设双源 | `cordis.patch.yml`（227 行）/ `agent.cordis.yml`（226 行） | 各 17 行插件行 | 0.2.x / 0.1.x |

#### 差距

**G2-1 契约是「数据 + 叙事 + 自述」三合一的单文件。** 132KB 里，`items[]` 是数据、`revisions[]` 是 30 条长文本叙事、头注释是 schema 自述。三者变更频率完全不同（数据随产品代码动、叙事随每次变更追加、自述几乎不动），却共享一个文件 ⇒ 任何改动都要读 427 行才能确认没破坏别的东西。

**G2-2 客户端适配层不可独立测试。** `makeHostApi` 埋在 8,459 行的 `client.js` 里。它承担了 14 项客户端契约条目的收口，却**没有任何单元测试入口**——只能靠 smoke 的源码字符串断言（见 §3.3）。

**G2-3 宿主包清单有 5 份互不相同的副本。**

| 副本 | 内容 | 与其它副本的关系 |
|---|---|---|
| `package.json` `peerDependencies` | 5 包（cordis / dsh-home-paths / dsh-settings / dsh-tools / schemastery） | 全 `*`（DEC-026 定案） |
| `package.json` `dsh.client.inject` | 3 包（`dsh-client-ui-settings` / `dsh-client-locale` / `dsh-api-remotes`） | **与 peerDependencies 零交集**，且**无任何 exports 证据面** |
| `hostSurface.requiredExports` | 5 包（0.1.x 形态） | 与 `SURFACE_EVIDENCE` 面 1 的 8 包不一致 |
| `SURFACE_EVIDENCE` 面 1 | 每代 8 包 | 与 `HOST_PACKAGES` 不一致 |
| `HOST_PACKAGES` | 2 包（`dsh` + `dsh-agent-preset`） | 最小集 |

**G2-4 行号当契约，成本随产品代码线性增长。** 52 项里 **47 项写 `line`**；30 条 `revisions` 中 **23 条（77%）涉「重基/行号/行数账」**，累计约 **128 次条目重基 / 132 段改写**（最大单批：UX-063 第③步 21 项、UX-065 20 项/24 段、CLEAN-007 18 项/29 处）。`client.js` 从 5,018 行涨到 8,459 行（**+68.6%**），每次插入点以下全要重算 Δ，跨改写区还得逐段算。校验器自述「启发式，不是 AST」，**静默跳过 2 项**（1.3 / 1.6 的 line 带括号注记），且**不在 CI**。

**G2-5 `regionLiterals` 提取口径有结构性盲区。** 口径限定 `ctx.get('名')` 单引号字面目标；而 `uiWorkspace` 经 `resolveSvc('uiWorkspace')`（`client.js:2449`）、`remote.*` 经动态 `ctx.get(name)` 传入 ⇒ **不落入提取面**，只能靠 `items[].symbol` 文本人工登记。「双向 ⊆」机检对它们天然失效——同族历史实例：`REVIEW-COMPAT-002-R1 F1`（侧栏类名正则长期未登记）。

### 3.3 轴 ③：对依赖代码做严格校验和看护

#### 现状（覆盖矩阵）

| face | items | smoke 专属 | anchors | preflight 行级 | surfaces 面级 | **无专属守卫** |
|---|---|---|---|---|---|---|
| 1 服务端 API | 11 | 1 | 8 | 0 | 6/6 | **3** |
| 2 客户端 API | 14 | 6 | 14 | 0 | 6/6 | 0 |
| 3 DOM/前端 | 8 | 2 | 8 | 0 | 6/6 | 0 |
| 4 安装注册 | 7 | **0** | 7 | 0 | 6/6 | 0 |
| 5 预设/manifest | 7 | 2 | 7 | 5 | 6/6 | 0 |
| 6 版本环境 | 5 | 0 | 3 | 0 | 6/6 | **2** |
| **合计** | **52** | **11** | **47** | **5** | **30 格** | **5** |

- 严格无守卫：**1.3、1.4、1.6、6.3、6.5**（其中 6.3 / 6.5 `file:null, line:null` ⇒ **零守卫**）
- 无运行时探测：**33 / 52**（运行时探测仅覆盖 19 项 = `clientProbes` 8 + `FACE1_PROBES` 11）
- **`anchors` 与 `preflight` 都不在 `ci.yml`**（CI 只有 `node --check` / `validate-preset` / `probe-face` / `ci-mock-face` / `smoke` / `host-latest-probe` / `visual-geometry` / `install-ps-parse`）

#### 差距

**G3-1（P0）平面盲区——看护判定的不是用户实际运行的宿主。**

| 证据 | 内容 |
|---|---|
| `scripts/preflight-preset-rows.mjs:220` | `const candidates = [join(home,'profiles','web'), join(home,'profiles'), home]` —— **从不探测 `profiles/desktop`** |
| `test/validate-preset.mjs:21` | 同款硬编码 |
| 全仓 `app.asar` 引用 | **仅 4 处注释，零代码读取** |
| 实测输出 | `generation=decl-0.2.1`、`hostVersion=0.2.1-rc.2`、`plane.profile=…\profiles\web`、`plane.dshPackage=…\npm\…\dsh\package.json`、`confidence=profile` |

**后果不是「报错」，而是「更严的策略被静默降级」**：`decl-0.2.1` 的 `listAgents='unavailable'` / `failurePolicy='degrade'`，而真实 `decl-0.2.2` 应为 `listAgents='main-package'` / `failurePolicy='fail'`。即：**本该 fail-closed 的代际，被判成了可降级**。

**G3-2（P0）证据链是「快照自证」闭环。**

| 事实 | 证据 |
|---|---|
| 4 份 `surfaces.json` 全部 `collectedAt = 2026-11-07` | `test/fixtures/host-generations/*/surfaces/surfaces.json` |
| `decl-0.2.2` 的代表版本 = `0.2.2-rc.1` | 同上 |
| 采集器与清单**双处写死 rc.1** | `scripts/collect-host-surface-evidence.mjs:66`、`generation-manifest.mjs:477` |
| `--surfaces` 只比对 manifest × 缓存 JSON × 仓库文件 | `preflight:482-720`——**不碰活宿主** |

⇒ 「24 PASS」证明的是「声明与自己的快照一致」，**不是「宿主还长这样」**。本次 rc.5 恰好是 rc.1 的超集，所以结论侥幸成立。

**G3-3（P0）核心门禁不进 CI。** `verify-contract-anchors` / `preflight-preset-rows` / `preflight-preset-rows.test` / `verify-contrast` 全部离线可跑，`ci.yml` 全文无 `preflight`。⇒ 行号漂移、平面错判都不进 PR 门禁，只能靠人记得手工跑。

**G3-4（P1）断言类型失衡。**

| 类型 | 条数 | 占比 |
|---|---|---|
| 含源码文本直查（`clientSrc.includes(...)` 等） | **204~276** | **53.7%~72.6%** |
| 纯行为（真调函数/真挂载） | 78~127 | 20.5%~33.4% |
| 结构对账 | 25~41 | — |

`clientSrc.includes(` 单模式 **779 次**；直接含 `.includes(` 的 `check()` 块 **208 / 380（54.7%）**。⇒ 宿主改 API 语义但插件源码未改时，这 204~276 条断言**全绿**。

**G3-5（P1）`hostSurface` fixtures 停在 `0.1.5-rc.2`。**

| 字段 | 值 |
|---|---|
| `hostSurface.current` | **`0.1.5-rc.2`** |
| `hostSurface.packages` | 仅 `0.1.1-rc.2` / `0.1.2-rc.1` / `0.1.5-rc.2` |
| `versionFacts` | 3 条，全 0.1.x |
| `ciMock` | 4 包，钉 0.1.x 形态（含 `SettingsProvider`） |

⇒ **0.2.x 线在 `hostSurface` 里完全没有 `requiredExports` / `versionFacts`**；CI 的 mock 面也钉在 0.1.x。CI 绿 ≠ 0.2.x 验证。（= `CLEAN-015` ②③，已立案未做）

**G3-6（P1）face 4（安装注册）零 smoke 专属断言。** 7 项全靠 anchors 的泛化词（`profiles` / `insert`）匹配，宿主改 profile 布局或注册机制时无行为级信号。

**G3-7（P2）看护工具本身的环境鲁棒性。** `validate-preset` 的安装锚点回退通道依赖 `spawn npm root -g`，受限环境静默返回 null ⇒ **假 FAIL**（本次实测）。同类：`probe-host --run` 卡在宿主闭包解析不到 `playwright`（两次跑均 `browser-probe-unavailable`）；`probe-host --run` 的 L1 row-2 是已知真空通过。

### 3.4 轴 ④：依赖边界可调测性

#### 现状观测面

| 观测面 | 触发 | 覆盖 | 线上排障可用 |
|---|---|---|---|
| `[nv-compat]` apply 告警 | 插件 apply | 面 1 缺面域名/服务/方法；`host.version` 恒 null | ❌ 桌面无日志落盘 |
| `GET /novel-writing/api/compat` | 手动 GET | 面 1 的 11 项 + 契约投影 + notCovered 计数 | ⚠️ 开发者可；桌面令牌只在 Electron 内存 |
| 其余 13 条业务 API | 客户端轮询 | 业务数据；失败只回 `{error}` | ⚠️ 只能判通/不通 |
| 设置页诊断面板 | 用户展开 | 面 1 逐项 + 客户端 8 项 + 样式语法 + 面覆盖 + RB-03 | ⚠️ **settings 面断即不可达** |
| 客户端降级提示 | 用户操作 | `apiError` / `sessionsMissing` / 设置错误卡 | ✅ 可见但不可归因 |
| `preflight` 行级 | 手动/CI | 预设行 × 代际 | ✅ 离线；⚠️ 平面可能取错 |
| `preflight --surfaces` | 手动/CI | 5 代 × 6 面 × 缓存证据 | ✅ 离线；⚠️ 证据非用户宿主 |
| `probe-host --self-check` | CI | 契约 × 0.1.x fixtures | ❌ 仓侧面 |
| `probe-host --run` | 手动 | 隔离实例 + compat 路由 | ❌ 需 CLI/端口；L1 真空 |
| UI 探针 ×5 | 手动 | 真实 UI 路径 / DOM 几何 / console 卫生 | ❌ 需 CLI + 浏览器 + 端口 + 首跑门 |
| `verify-*` ×3 | 手动/CI | 契约行区间 / 对比度 / 几何 | ❌ 仓侧面 |

#### 差距

**G4-1 没有任何观测面同时给出「宿主版本 + 代际 + 平面 + 插件版本」。** 四项信息分散在四个工具里，且最接近的 `preflight` 给的是**错误平面**。

**G4-2 槽位缺失 = 零错误、零日志。** 宿主 `slots.inject` 语义是「槽存在才执行回调」⇒ 槽不存在时插件代码**根本不运行**，没有异常、没有日志。CSS 令牌缺失走硬编码 fallback（15 个 `--dsw-*` 全部带 fallback，实测 no-fallback = 0）⇒ 视觉错位但无信号。**用户与开发者同时「什么都看不到」，无法区分「宿主变了」与「插件 bug」**——这正是 BUG-012 从引入到发现花了 **≈13 天**的原因。

**G4-3 诊断面板依赖被诊断面。** 设置页诊断面板挂在 `settings.section` 槽上、读 `api.settings.describe`。当 settings 面整体断裂（BUG-011 形态）时，**诊断面板与被诊断对象一起消失**。

**G4-4 降级可观测性只有一半。** 有提示的：`sessionsMissing` / `apiError` / 设置错误卡。**静默失效**的：槽位未物化、CSS 令牌改名、`agentPresets.select` 静默跳过、`1.8 webServer` 的 `deferred-inject` 判绿（路由 404 时仍绿）、面 4/5/6 零探测。

**G4-5 探针卫生。** cleanup 不在 `finally`（本次 `exit 1`）；`%TEMP%` 残留 27 个 `nvwb-probe-*`；自述版本串陈旧（写 rc.1，实跑 rc.5）；`probe-host --run` 因宿主闭包缺 `playwright` 不可用。

#### 三次事故的归因链对比（为什么「第一时间发现」没做到）

| 维度 | BUG-011（settings 面移除） | COMPAT-020（exports 移除子路径） | BUG-012（工作台静默不挂载） |
|---|---|---|---|
| 引入 → 发现 | 宿主升级当天 | 宿主升级当天 | **≈13 天** |
| 发现方式 | 用户报障 | 用户报障（红字） | 用户报障 |
| 报障 → 根因 | 同日 | ≤ 数小时 | 同日，但**首轮误诊**（+30 min 订正） |
| 当时缺的信号 | 启动自检 / 代际判定 / 预升级检查 | 行级归因 / exports 探测 | 槽位物化断言 / console 上浮 / 点击送达断言 |

⇒ 人工归因能力不弱（报障→根因都在同日）；缺口在**「引入 → 发现」全部由用户先用出**，以及**探针会产出假证据**（BUG-012 首轮：登录遮罩未处置 ⇒ 错误结论被写进证据文档）。

---

## 4. 优化方案

### 4.1 设计原则（本轮新增三条）

1. **看护对象必须是「宿主实装」，不是「插件源码」。** 任何只在仓库文件上做字符串比对的守卫，对宿主升级天然零信号，只能算「登记面守卫」，不能算「兼容性守卫」。
2. **证据必须带「代表版本 + 采集时间 + 采集通道」，且版本漂移要显式报红。** 「代际带内任意版本都算证据」是本次侥幸的根源。
3. **平面必须多通道交叉，且不一致即 fail-closed。** 单通道探测在双宿主并存环境下必然取错。

### 4.2 目标架构增量

```
┌─────────────────────────────────────────────────────────────┐
│  compat-doctor（单一诊断入口，离线默认可跑）                  │
│   输入：DSH_HOME / --profile / --desktop-root / --running    │
│   输出：planes[] + generation + faces[6].verdict + drift[]    │
└───────────────┬─────────────────────────────────────────────┘
                │ 复用
    ┌───────────┴────────────┬──────────────────┬─────────────┐
    │ 平面探测（多通道）       │ 证据代际化        │ 契约结构      │
    │ · profile-exact         │ · representative  │ · data.mjs   │
    │ · profile-walkup        │   Version 必填    │ · revisions  │
    │ · install-anchor        │ · collectedAt     │ · schema     │
    │ · desktop-asar ★新增    │ · channel         │ · 符号锚点    │
    └─────────────────────────┴──────────────────┴─────────────┘
```

**增量 1：桌面 asar 平面通道（`desktop-asar`）**

> **P-08 复用前置（重要）**：治理插件 `@peterwangze/software-project-governance-plugin` v0.99.0 **已经有一套生产级实现**，本增量 MUST 复用其契约与算法，不得自造：
>
> | 资产 | 位置 | 内容 |
> |---|---|---|
> | 平面解析契约 | `adapters/dsh/host-contract.json` → `host.planes` | `precedence = [env:DSH_INSTALL_DIR, env:DSH_DESKTOP_APP_DIR, process-ancestor, env:DSH_HARNESS_NODE_MODULES, home-profile, path]`；`asar.header` / `content_base=8+payload_size` / `entry_count_cap=200000` / `runtime_rel=resources/runtime/versions.json`；`env.desktop_app_dir=DSH_DESKTOP_APP_DIR` / `env.profile_dir=DSH_PROFILE_DIR`；`process_probe.max_ancestors=4` |
> | asar 只读解析器 | `skills/software-project-governance/infra/dsh_asar.py`（16KB，纯 stdlib） | `parse_header` / `parse_index` / `resolve_entry` / `AsarReader` / `FsPort`·`RealFs`；**不解包、不写、不 spawn** |
> | 平面解析器 | 同上 `dsh_plane.py`（27KB） | `resolve(env) → List[Plane]` / `plane_verdict(planes) → (verdict, reason)`；`_asar_plane` / `_profile_plane` / `_disk_plane` / `_which_dsh`；显式 env 不可用 ⇒ `PLANE_UNUSABLE` 且**不静默落到后续源** |
> | 单一诊断入口 | 同上 `dsh_doctor.py`（92KB） | S0~S7 分阶段诊断（输入 → 自升级），每阶段独立 `try/except`，报告「观测到什么 / 没观测到什么 / 下一步做什么」 |
> | 预设 schema 对账 | 同上 `dsh_compat.py`（142KB） | 用**已装 dsh 的 loader 自身代码**回放组合行校验（BUG-007 同源事故的产物） |
>
> 语言不同（治理插件 Python / 本插件 Node ESM），故**移植算法与契约事实并注明出处**，不引入 Python 运行时依赖。移植口径：契约事实（precedence / header / cap）逐字照搬；算法结构照搬；错误码沿用 `PLANE_UNUSABLE` / `plane_verdict` 三态语义。

具体落地：

- 只读解析 `app.asar` 头（`[0:4]==4` / `[4:8]=payload_size` / `[12:16]=json_size` / JSON 起于 byte 16 并裁到最后一个 `}`；`content_base = 8 + payload_size`），按 `{offset,size}` 取文件，**不解包、不执行**。
- 读 `/dsh/desktop-runtime.json` → `release.version` / `release.hostProtocolVersion` / `sharedPackages[]`（336 项精确版本）。
- 读 `/dsh/package.json` 与 `/dsh/node_modules/<pkg>/package.json` → 判「子路径是否仍导出」（COMPAT-020 类故障）。
- 平面源按治理插件 precedence 顺序，**新增 `process-ancestor`**（向上最多 4 层找宿主进程）——这是解决「桌面应用内运行时 vs npm 全局」歧义的正确手段。
- 交叉校验：`runtime.json.release.version` ≡ asar `/dsh/package.json.version` ≡ `dsh.cmd --version`；不一致 ⇒ `PLANE_MISMATCH`。
- 头损坏 ⇒ fail-closed 为 `asar-unreadable`，**不降级成「跳过」**；显式 env 不可用 ⇒ `PLANE_UNUSABLE`，**不静默落到后续源**。

**增量 2：证据代际化 + 版本漂移检测**

- `SURFACE_EVIDENCE[gen]` 增 `representativeVersion` / `collectedAt` / `channel` 三字段（现已隐含，需显式化）。
- 新增判据 `VERSION_BEYOND_EVIDENCE`：宿主实际版本 ≠ 证据代表版本 ⇒ **WARN（`--strict` 升红）**。当前无任何工具报这一点。
- 采集器支持 `--desktop-asar` 目标（零网络），使证据可随宿主升级低成本再生。

**增量 3：契约结构拆分 + 符号锚点**

- `lib/host-contract.mjs` → `lib/host-compat/contract/{data,revisions,schema}.mjs`（数据 / 叙事 / 自述分离）。
- `items[].line` **降级为可选提示**，主锚点改为 `symbol` + 上下文指纹（前后各 1 行归一化哈希）。行号漂移不再触发重基，只有符号消失才红。
- `regionLiterals` 提取口径扩到 `resolveSvc('名')` 与动态 `ctx.get(name)` 的调用点，消除 G2-5 盲区。

**增量 4：客户端适配层独立**

- `makeHostApi` 从 `client.js` 抽出为 `lib/client-host-adapter.js`（独立模块，可单测、可 mock）。
- 宿主选择器/令牌统一经 `hostDom` 访问器取，`regionLiterals` 从访问器**自动派生**（而非人工登记）。

**增量 5：降级可见性**

- 6 个 `slots.inject` 回调挂「是否已执行」标记，挂载后 2s 检查未执行 ⇒ 一次性提示（当前完全缺失）。
- 诊断面板**去依赖**：能力报告落盘 `<DSH_HOME>/.novel-writing/compat-last.json`（脱敏单行），面板读文件而非读被诊断面。
- 设置页增「运行自检」「复制诊断」两按钮。

**增量 6：CI 接线**

| 门禁 | 现状 | 目标 |
|---|---|---|
| `verify-contract-anchors` | ❌ 不在 CI | ✅ PR 门禁（FAIL 即红） |
| `preflight-preset-rows --fixture` | ❌ | ✅ PR 门禁 |
| `preflight-preset-rows --surfaces` | ❌ | ✅ PR 门禁（`--strict`） |
| `preflight-preset-rows.test` | ❌ | ✅ PR 门禁 |
| `verify-contrast` | ❌ | ✅ PR 门禁 |
| `host-latest-probe`（每日） | 只比版本 | 扩到「最新版本 `exports` vs 声明子路径」（`npm view <pkg>@<ver> exports --json`，零 install） |
| compat-doctor 自检 | — | ✅ 用小 asar fixture 做回归 |

### 4.3 明确不做

- **不重写宿主 loader / preset registry**（`COMPAT-022` 已由 `DEC-161` 关闭，重评触发条件不变）。
- **不在运行时按版本拼装预设行**（`DEC-161` 结论保持）。
- **不把 `app.asar` 内部布局当契约**——只读 `desktop-runtime.json` 与各包 `package.json` 这两个**宿主自述**面；内部实现细节不入契约。
- **本轮不改产品代码**（用户 2026-11-19 定案）。

### 4.4 复用面（P-08 自查）

本方案的两块核心（平面解析、单一诊断入口）**在同机另一插件里已有生产级实现**，必须复用而非自造：

| 本方案增量 | 已有实现 | 复用方式 | 不自造的代价 |
|---|---|---|---|
| 增量 1 平面探测 | 治理插件 `dsh_asar.py` + `dsh_plane.py` + `adapters/dsh/host-contract.json#host.planes` | 移植算法与契约事实（Python → Node ESM），注明出处；契约事实逐字照搬 | 重新踩 asar 头偏移、`unpacked` 不可服务、显式 env 静默落源等坑 |
| 增量 6 诊断入口 | 治理插件 `dsh_doctor.py`（S0~S7 分阶段 + 每阶段独立 `try/except` + 「观测到/未观测到/下一步」三段报告） | 沿用阶段划分与报告结构 | 重新设计一套诊断语义，且与治理侧口径不一致 |
| 预设行 schema 对账 | 治理插件 `dsh_compat.py`（用已装 dsh 的 loader 自身代码回放） | 若 `validate-preset` 的 schema-face 需要加强，先评估复用 | 两套 schema 对账逻辑漂移 |

> 治理插件侧 `dsh_compat.py` 的成因与本仓 `BUG-007` 完全同源（`dsh-persona` 的 `text` → `prefix`）——两边独立踩了同一个坑，正好说明「复用」不是可选项。

---

## 5. 任务拆分

| 任务 | 轴 | 优先级 | 范围 | 依赖 | 验收 |
|---|---|---|---|---|---|
| **COMPAT-024** 平面探测覆盖桌面运行时 | ③④ | **P0** | `preflight` / `validate-preset` 的 profile 候选加 `profiles/desktop`；新增 `desktop-asar` 通道（只读解析 asar 头 + `desktop-runtime.json` + 包 `package.json`）；`PLANE_MISMATCH` 交叉校验；`hostProtocolVersion` 登记入契约（P-10） | — | ✅ **已完成（2026-11-19）**：R1 NEEDS_CHANGE（P1×2）→ R2 APPROVED_WITH_NOTES / P0=0 / P1=0；实测 `generation=decl-0.2.2` / `hostVersion=0.2.2-rc.5` / `channel=desktop-asar` / `hostProtocolVersion=4`；判别力经独立变异验证（过滤桌面平面 ⇒ `preflight test` FAILED (22)）；smoke 381/0、anchors 78/FAIL=0、validate PASSED、preflight test 24 |
| **COMPAT-025** 契约结构拆分 + 客户端适配层独立 | ② | P1 | `host-contract.mjs` 拆 `contract/{data,revisions,schema}.mjs`；`line` 降级为提示 + 符号锚点；`makeHostApi` 抽 `lib/client-host-adapter.js`；`regionLiterals` 提取口径扩面 | COMPAT-024（契约要登记新通道） | 契约 52 项与面分布 golden 不变；anchors 判别力不降（注入符号缺失必红）；适配层有独立单测 |
| **COMPAT-026** 断言与证据代际化 | ③ | P1 | `SURFACE_EVIDENCE` 增 `representativeVersion`/`collectedAt`/`channel` + `VERSION_BEYOND_EVIDENCE` 判据；采集器 `--desktop-asar`；smoke 源码字符串断言分层（登记面守卫 vs 兼容性守卫，标注类型）；face 4 补行为级断言 | COMPAT-024 | rc.5 证据再生后 `--surfaces` 全绿且代表版本 = rc.5；版本漂移负例必红 |
| **COMPAT-027** compat doctor 单一诊断入口 | ④ | P1 | `scripts/compat-doctor.mjs`：`planes[]` + `generation` + `faces[6].verdict` + `drift[]` + 退出码 0/1/2/3；`not-covered`/`unprobed` 绝不渲染成 `ok`；启动自检落盘 `compat-last.json`；设置页「运行自检/复制诊断」 | COMPAT-024 | 一条命令回答「本机宿主是否兼容」；对 rc.5 输出全绿且含 `hostProtocolVersion`；对伪造旧宿主输出精确红点 |
| **CLEAN-015**（既有） | ③ | P0 | `hostSurface` fixtures 0.2.x 化 + `ci.yml` mock 面 4 处对齐 + `probe-host` L1 row-2 真空判定修复 | — | 已立案，本轮确认仍在案 |
| **CLEAN-011**（既有） | ③ | P0 | anchors / preflight 接入 CI + 看护面补强 | — | 已立案，本轮确认仍在案 |
| **CLEAN-016**（新，P2） | ④ | P2 | 探针卫生：cleanup 入 `finally`、`%TEMP%` 残留自检、自述版本串去硬编码（读实际 CLI 版本） | — | 探针正常退出码 0；残留 0；自述版本 = 实跑版本 |

**排序理由**：`COMPAT-024` 是所有后续的前置（平面不对，其余判据都建在错基线上）；`CLEAN-015`/`CLEAN-011` 已立案且是 P0，与本批并行不冲突（改的是不同文件）；`COMPAT-025`/`026`/`027` 依赖 024 的契约登记面。

---

## 6. 验收标准（本增量）

| 轴 | 可运行信号 | 通过标准 |
|---|---|---|
| ① 减少依赖 | 契约 `necessity` 分布 + 收敛清单 | Top 10 收敛候选逐条裁定（做/不做 + 理由入 `decision-log`）；`required` 占比下降或每条 `required` 有「原理上必需」论证 |
| ② 解耦单源 | 契约文件结构 + 适配层单测 | 契约拆为 3 文件且 52 项 golden 不变；`client-host-adapter.js` 有独立单测；宿主包清单副本从 5 收敛到 ≤2 |
| ③ 严格校验 | `preflight --json` 平面字段 + CI 门禁清单 | 平面 = 桌面 `0.2.2-rc.5`；`VERSION_BEYOND_EVIDENCE` 判据在位；anchors/preflight/contrast 全进 CI |
| ④ 可调测 | `compat-doctor` 输出 | 一条命令给出「宿主版本 + 代际 + 平面 + 插件版本 + 逐面 verdict」；槽位未物化有可见信号 |

---

## 7. 风险与未决项

| ID | 风险 | 影响 | 缓解 |
|---|---|---|---|
| RISK-C9 | 桌面 asar 布局随宿主改版 | 平面探测失效 | 只读 `desktop-runtime.json` + 包 `package.json` 两个自述面；头损坏 fail-closed；不把内部路径当契约 |
| RISK-C10 | 符号锚点替代行号后判别力下降 | 契约漂移漏检 | 符号 + 上下文指纹双判据；注入符号缺失必红负例；anchors 进 CI 后持续观察 |
| RISK-C11 | 双宿主并存环境（桌面 + npm 全局）长期存在 | 平面判定歧义 | 多通道 + `PLANE_MISMATCH` fail-closed；报告显式列出全部平面 |
| RISK-C12 | `hostProtocolVersion` 语义未文档化 | 误用为版本门 | 先登记为「观测字段」，不据此做 fail 判定，待宿主文档或实证 |

**未决项（需后续决策）**：

1. 最低支持版本是否随 G1-2 候选 2（删 `connection.api` 回退）上收到 `0.1.2-rc.1`——**范围变更，需用户确认**。
2. `hostProtocolVersion` 是否作为正式兼容门（而非仅观测）——需宿主侧语义证据。
3. 契约拆分是否值得（`COMPAT-025` 是重构，收益是维护成本，风险是 52 项 golden 漂移）——建议先做 `COMPAT-024`，观察一轮再定。

---

## 8. 附：本次核查的可复算命令

```bash
# 门禁（需完整权限：validate-preset 的安装锚点通道要 spawn npm root -g）
node test/smoke.mjs
node test/validate-preset.mjs
node scripts/verify-contract-anchors.mjs
node scripts/preflight-preset-rows.mjs --surfaces
node test/preflight-preset-rows.test.mjs

# 平面与代际（当前输出 decl-0.2.1 / 0.2.1-rc.2 —— 即 D1 缺陷的实证）
node scripts/preflight-preset-rows.mjs --json

# 真机探针（桌面运行时 CLI）
node scripts/probe-nv-workbench-mount.mjs --port 3085

# 桌面运行时版本（权威）
"D:\app\dsh\resources\runtime\cli\bin\dsh.cmd" --version   # => 0.2.2-rc.5

# 契约计数
node -e "import('./lib/host-contract.mjs').then(m=>{const c=m.hostContract;console.log(c.items.length, c.revisions.length, c.clientProbes.length)})"
```
