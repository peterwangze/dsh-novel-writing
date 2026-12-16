# 会话快照（2026-12-15/16：DSH 0.3.0-rc.2 核查 + COMPAT-030 落地 + COMPAT-032 增量一）

## 增量（2026-12-16，本会话第二轮）

| 项 | 产物 | 结论 |
|---|---|---|
| **COMPAT-032 增量一** | **新增** `lib/host-compat/anchor-resolver.mjs`；`test/smoke.mjs` F5d/F5d′ 统一判据 + `inferShift` 整群共识 + 两组判别力断言 | **错误声明已必红**（契约 2.2 `line`→`L500` 实测 FAIL）；**插入 40 行仍 7 项红 ⇒ 插入容忍未达成** |
| 评审 | `docs/review/COMPAT-030-R1.md`（R1 回执 + R2 绑定回执）、`REVIEW-COMPAT-032-R1` | COMPAT-030 = APPROVED_WITH_NOTES（P0=0/P1=0，2 个 P1 当场闭环） |
| 提交 | `e9c55af`（COMPAT-030，已 push） | 工作树干净 |
| 未做 | COMPAT-032 增量二（⑤a/UX-065/UX-066/F8 + `line` 回写工具）→ 之后才能做 COMPAT-031 | 见 CHANGELOG 已知 |

**增量一的关键判据（下会话必读）**：`resolveAnchor` 三态——区间内任一候选命中 ⇒ `as-declared`；否则按内容重定位 ⇒ `relocated`（info，非 FAIL）；零命中 ⇒ `unresolved`、两簇等距 ⇒ `ambiguous`（均红）。clean tree 上 relocation 数 = **0**，证明 as-declared 口径与改前等价。自身四个 bug 已修并固化：只查 `tokens[0]`（22 项里 11 项误报）、排序把命中数排在距离前（偏 518 行）、relocated 直接判绿（构造消失检出 28/28→14/28）、**F5d′ 未接共识闸（25/28）**。下沉结论：单条锚点无法区分「插入」与「删除」，只能靠整群位移共识；当前候选质量下 22 项仅 1 项可定位 ⇒ 增量二必须先提升候选质量。

## 本会话交付

| 项 | 产物 | 结论 |
|---|---|---|
| 兼容性核查 | 门禁实跑 + 双 subagent 逐包/逐字面量扫描 + 运行期铁证 | **服务端零断裂；客户端三处真实退化（布局面，已知未修）** |
| 四轴增量 | `docs/research/COMPAT-030-host-0.3.0-compat-audit.md`（+ 两份附录） | 四轴各给差距与增量；新增任务 `COMPAT-031/032/033/034` |
| **COMPAT-030（P0）** | `generation-manifest.mjs`（decl-0.3.0 + family）、`preset-projection.mjs`（族谓词派生化）、`collect-host-surface-evidence.mjs`（三引号 + 全客户端面 + `--selftest`）、`preflight-preset-rows.mjs`（`VERSION_BEYOND_EVIDENCE`） | ✅ **已完成**：门禁全绿 + 变异验证 |
| 记录订正 | `README.md`（矩阵加 0.3.0-rc.2、smoke 382、`evidenceStaleness` 口径）、`CHANGELOG.md`（Unreleased 段 + 已知问题）、`package.json` 0.6.3→**0.6.4** | — |
| 任务入账 | `COMPAT-030`(✅) / `COMPAT-031`(P0 open) / `COMPAT-032`(P1) / `COMPAT-033`(P2) / `COMPAT-034`(P2) | 四项 open |
| 证据 | `EVD-172`（核查+增量）、`EVD-173`（031/032 登记与耦合成本实测） | — |
| 风险 | `RISK-016`（客户端布局盲区，high/open）、`RISK-017`（看护工具假阴性，high/mitigated） | — |

## 关键事实（下会话必读）

1. **宿主已升到 `0.3.0-rc.2` / `hostProtocolVersion 5`**（上一轮基线 `0.2.2-rc.5` / 4）。包面 sharedPackages 336 → **389**；`cordis 4.1.0→4.2.0`、`schemastery 3.19.0→3.20.0`。
2. **插件已经真跑在 0.3.0 上**：`/novel-writing/api/overview` → 401（路由已注册，被宿主 auth 拒绝）、假路由 → 404；真 `cordis 4.2.0` + 真插件模块（`DSH_HOME` 隔离）加载后 `fiber.state=2(ACTIVE)`、`ctx.get('novel-writing')` 在场。**服务端零断裂是有运行期观测支撑的事实**。
3. **行面零变化**：`preflight --json` → `generation=decl-0.3.0` `total=61 pass=53 knownDrop=1 knownVariant=1 fail=0 notRun=6`，与强制 `--generation decl-0.2.2` 覆盖跑出的结果**逐行一致**。
4. **三槽位存活**：96 客户端包实测，`shell.overlay`（ui-layout）/ `sidebar.footer.action`（ui-sidebar）/ `settings.section`（ui-settings-general）四形态齐备。**注意注册包搬家了**——白名单式扫描会假阴性。
5. **本轮最重要教训（RISK-017）**：看护口径坏了与宿主变了，**产物形状一模一样**。0.3.0 起宿主把槽位实参改成**反引号模板字面量**（实测 backtick 150 / dq 0 / sq 3），旧正则只认 `"`/`'` ⇒ `renderSlot` 全漏采。任何采集器都必须有 `--selftest`，否则「假绿」与「真绿」不可区分。
6. **客户端三处退化（COMPAT-031，未修）**：会话根前两子元素变 `display:contents` 槽位锚点（几何属性全失效但令牌仍继承 ⇒ 半死形态）；侧栏根类名哈希化（选择器全落空，兜底命中侧栏内部 `<nav>`）；`.ta_splitClose`/`dsh:split-claim` 0 命中（静默 no-op）。
7. **落地前置（COMPAT-032）**：`lib/host-contract.mjs` 用 `file:line` 锚 53 项——本轮仅在 `client.js` 插入 40 行就**打穿 7 条断言**。实验已完整回退（`git diff --stat lib/client.js` 为空）。**改布局前先把锚点改内容指纹**。
8. **双宿主并存仍在**：桌面 = `0.3.0-rc.2`，npm 全局 `@deepseek-ai/dsh` 仍 `0.2.1-rc.2` ⇒ `PLANE_MISMATCH` 是常态，非 strict 只披露。
9. **asar 读取口径**：`content_base = 8 + payload_size`（本机 padding=2~3，误算早 3 字节）；客户端包路径是 `dsh/node_modules/@deepseek-ai/<pkg>/lib/client.js`（**不是** web index/vendor bundle——只 grep bundle 会给假阴性）。
10. **判别力铁律**：任何兼容性修复都要「改 → 跑 → 必红 → 还原 → SHA256」。本轮 `Q` 退回 `["']` ⇒ selftest 10 条未命中必红；`isDeclarationFamily` 回退硬编码 ⇒ `knownVariant` 2≠1。

## 门禁读数（本会话末次实跑，全绿）

- smoke **385/0**（+1：COMPAT-030 采集口径自测；+1：COMPAT-032 锚点解析器判别力）
- validate-preset **PASSED**
- verify-contract-anchors **78 段 / FAIL=0 / WARN=19**
- preflight test **PASSED (25)**（24 → 25，新增证据滞后用例）
- preflight `--surfaces` **30 PASS + 6 WARN + 0 FAIL**（36 格 = 6 代 × 6 面；`--strict` 按设计判 `STRICT_SURFACE_UNKNOWN`）
- preflight `--json`（本机真跑）**ok=true / 0 FAIL / generation=decl-0.3.0**
- collect `--selftest` **PASS**

## 待办（优先级序）

1. **COMPAT-032（P1）** 契约锚点行号 → 内容指纹。**它是 031 的前置**：不改就先动布局，每次插入都打穿 7 条断言。
2. **COMPAT-031（P0，用户可见）** 客户端布局三处退化（修法与验收列见 audit §5.1）。
3. **COMPAT-033（P2）** 布局几何信号（探针加 `display !== 'contents'` + 抽屉开启后 `viewArea` 宽度确实减小）。
4. **COMPAT-034（P2）** 客户端 DOM 钩子静态面入册 + 清理 `hostSurface.requiredExports` 里陈旧的 `SettingsProvider`。
5. **CLEAN-011（P0，既有）** anchors / preflight 接入 CI——判别力全靠 `preflight test`，而它**不在 CI**。
6. **CLEAN-015（P0，既有）** `hostSurface` fixtures 0.2.x 化 + ci.yml mock 面对齐。
7. **COMPAT-026 剩余 ②③** / **COMPAT-027** compat doctor / **COMPAT-025** 契约拆分 / **CLEAN-016** 探针卫生。
