/**
 * host-contract.mjs — 宿主依赖面机读声明式契约（COMPAT-002；DEC-025 ADR 决策①落地地基）。
 *
 * 本文件是纯数据清单：零 import（不依赖任何宿主包）、零运行时逻辑（无函数定义/无求值表达式），
 * 供 CI / smoke / 诊断三方直接 import 消费。提取底稿 = COMPAT-001 宿主兼容性分析 §3 六面全量清点
 * （docs/research/COMPAT-001-host-compat-analysis.md，61 处行号抽核 0 失实）；
 * 六面 53 项 = 面1 服务端 11 + 面2 客户端 14 + 面3 DOM·前端约定 8 + 面4 安装注册 7 + 面5 预设 manifest 7 + 面6 版本环境 6
 * （§3 底稿 47 项 + REVIEW-COMPAT-002-R1 F1 补录 1 项〔3.8 findSidebar 侧栏探测〕+ BUG-007 补录 1 项〔5.6 persona 行 config〕
 *  + BUG-011 补录 3 项〔2.14 客户端会话双表面 / 4.7 宿主代系探测 / 5.7 dsh-agent-preset 声明行〕
 *  + COMPAT-024 补录 1 项〔6.6 宿主平面识别与 hostProtocolVersion 观测〕；补录项以 incident + note 标注出处，非 §3 溯源）。
 *
 * 纪律（REVIEW-COMPAT-002-R1 F8 登记项）：新增任何宿主耦合字面量/符号，MUST 同步本契约（items[] 或 regionLiterals）
 * 并补 smoke 对账断言——漏登记 = 宿主变更时 CI/smoke/诊断三面均零信号（L2400 侧栏类名正则即现成漏项实例）。
 * 契约消费口径（F8）：items[] = 依赖清点（声明式、可诊断）；regionLiterals = 可机检字面量对账面（smoke 双向 ⊆）。
 * 纯数据守卫强度（smoke COMPAT-002 ④ 正则 + COMPAT-003 递归 own-descriptor）——如实披露：
 *   能拦：import 语句 / 箭头语法 / 函数关键字 / 模板串插值 / JSON 往返不等（Date·Map·Set·RegExp·undefined 丢失）/
 *         自有属性非数据属性（取值器·方法简写）/ 值类型越出白名单（string·number·boolean·null·array·plain-object）。
 *   不能拦：class 声明、`export *` 转发、非行首动态 import、导出后的顶层副作用语句——本文件当前为纯数据（逐行确认），
 *         但守卫是回归网，不是「无运行时逻辑」的证明。
 *
 * 条目 schema 样例（一条完整条目，逐字段语义）：
 *   {
 *     face: 2,                                   // 面 1-6：1=服务端 API / 2=客户端 API / 3=宿主 DOM·前端约定 / 4=安装注册机制 / 5=预设与 manifest / 6=版本与环境
 *     item: '2.13',                              // §3 原编号——溯源键，逐项对照分析文档表格行（面内自 1 连续递增）
 *     kind: 'slot',                              // 依赖形态类别（枚举：import / inject / api-call / service-name / remote-namespace / reactive-store / event / slot / module-loader / dom-selector / dom-structure / layout-technique / css-token / dom-interop / dom-observer / storage-key / install-detection / install-link / install-register / install-preset / manifest-field / preset-manifest / preset-packages / preset-yaml-eval / preset-skill-dirs / preset-location / version-policy / version-matrix / ci-mock / env-fact）
 *     symbol: "ctx.slots.inject('settings.section'|'sidebar.footer.action'|'shell.overlay')", // 宿主符号/接口/字面量——人读描述 + grep 语义锚点
 *     file: 'lib/client.js',                     // 仓库相对路径（string 或 string[]；null = 无单一落点〔隐式约定/环境事实〕）
 *     line: 'L7396-7428',                        // 行号或行段（string，以 §3 底稿为准；null 同上）
 *     necessity: 'required',                     // 必要性（九值枚举，见下）
 *     note: '无替代挂载通道',                     // 可选：口径补充/收敛方向/历史勾稽说明
 *     incident: 'TP-2',                          // 可选：事故/风险/待验证关联（BUG-xxx / RISK-xxx / UX-xxx / TP-x）
 *   }
 *
 * necessity 九值口径（§3 判定口径的机读化）：
 *   required        = 必需（功能本质依赖且无替代路径）
 *   consolidatable  = 可收敛（有降级或移除路径，标收敛方向）
 *   adapted         = 已适配（依赖存在但已有单点收口防护）
 *   optional        = 可选（生态约定，非宿主官方）
 *   improvable      = 可改进（口径缺口而非缺陷）
 *   own             = 自有（插件自有点、无宿主耦合；列出为完整性——REVIEW-COMPAT-001-R1 F10 统一口径恰 1 项：3.7）
 *   eliminated      = 已消除（历史依赖退役；保留在册供历史勾稽——恰 1 项：1.4 settingsNamespace）
 *   adapted-drift   = 已适配但存在漂移面（对账时以现文件实状为准）
 *   awareness       = 必需认知（环境事实，无代码落点）
 *
 * 顶层机读字段（COMPAT-003 增补）：
 *   revisions[]     = 契约修订史（任务 + 变更点；本次 COMPAT-003 吸收 REVIEW-COMPAT-002-R1 F1/F2/F9 等）。
 *                     **本数组末项 task 即 `lib/host-boundary.js` `[nv-compat]` 诊断载荷的归因任务名**
 *                     （REVIEW-COMPAT-004-R1 F4：派生值，禁硬编码——宿主耦合变更 MUST 同步本数组，值随任务跟进）
 *   kindEnum[]      = kind 封闭枚举（机检依据：items[].kind MUST ∈ kindEnum，且枚举无空置值）
 *   hostSurface     = 宿主表面 fixtures 离线对账声明（requiredExports/eliminatedExports/versionFacts/ciMock/
 *                     versionExceptions/versionFactOrigins/_schema）——
 *                     供 smoke「契约声明面 ⊆ fixture 实测面」与 ci.yml mock 面钉（F1，COMPAT-011 C6 扩 4/4）消费；
 *                     fixtures 由 test/fixtures/host-surfaces/extract.mjs 从真实包只读提取（禁止手写表面）；
 *                     COMPAT-011 增补：versionExceptions（版本例外表，C5）/ versionFactOrigins（标记来源类别，C4）/
 *                     _schema（fixture 字段语义，含 classAliases，N3）。
 *   boundaryMap     = （本契约**不重复登记**——单一事实源 = lib/host-boundary.js 的 BOUNDARY_MAP）契约面 1 可收口项
 *                     → 边界导出符号名的收口映射，由 smoke 机检「键集 ≡ 面 1 收口项、值全为该模块真实导出且被
 *                     lib/index.js 消费」（COMPAT-004 验收：收口映射表齐备 + 产品代码零直连宿主 API）。
 *   clientProbes[]  = D1 设置页「诊断」区的**客户端侧**探测面声明（COMPAT-005）：只登记**已实现**的探测项
 *                     （面 2 六项 + 面 3 两项），每项 = { item, probe, mode, kind }——probe 键 ≡ lib/client.js
 *                     CLIENT_PROBES 常数键（smoke 双向 ⊆ 机检）；未实现的面/项以 notCovered 数量摘要披露。
 *   presetRowConfig[] = 预设行 config 键声明（BUG-007）：{ row, file, hostPackage, keys, requiredKeys, usedKeys,
 *                     incident, source }——宿主耦合字面量入册（P-10），smoke 与组合文件双向 ⊆ 对账
 *                     （离线文本提取）；权威校验 = test/fixtures/host-surfaces/preset-schema-face.mjs。
 *   ctxGetSemantics.recheck = 复核留痕：记录「本轮为何仍不转 verified」（无新证据则保持诚实状态，P-01）。
 * 判据优先级（COMPAT-004 FIND-3）：`exports`/AST > `methodNames`——methodNames 存在**假阴性**风险
 * （关键字命名或黑名单过筛的真实方法会被误报缺失），消费方做存在性判定时 MUST 以此优先级为准。
 */

export const hostContract = {
  schemaVersion: 1,
  task: 'COMPAT-002',
  source: 'docs/research/COMPAT-001-host-compat-analysis.md#3（宿主依赖面六面全量清点）',
  revisions: [
    { task: 'COMPAT-003', scope: 'F1 补录 item 3.8（47→48）+ 面 3 分布 7→8；F2 cssTokens 族放宽（--dsw-alias-* 12 → +--dsw-shadow-lv2 1 = 13）；F6 necessity 九值 golden 机检；F7 kindEnum/faces 结构机检；F9 三处 line 精度修正 + 4.5·5.5 合并来源注记；F5 file/line 活性由 smoke 校验；hostSurface 离线 fixtures 对账声明 + F1 面钉（ci.yml mock 导出面）' },
    { task: 'COMPAT-011', scope: '承接 REVIEW-COMPAT-003-R1：hostSurface.ciMock 单对象 → 数组（4/4 mock 面钉，C6）；新增 versionExceptions（版本例外表，C5）与 versionFactOrigins（标记来源类别，C4）；新增 _schema（fixture 字段语义，含 classAliases 主名/别名口径，N3）；fixtures 三份重建（methodsOf 关键字零残留 C1 / classCount 去重 C2 / origin 按 layout 分流 N1）——items[] 48 项与 faces/kindEnum 未变' },
    { task: 'COMPAT-004', scope: '宿主边界层落地（DEC-025 轴② B2 + 轴④ D2 + 轴① A3）：面 1 十项 file/line 由 lib/index.js 改指 lib/host-boundary.js（服务端宿主调用收口——产品代码零直连宿主 API）；item 2.3 inject 三服务硬声明 → slots 硬依赖 + connection/locale 可选探测（A3，DEC-026）；regionLiterals.serviceNames.inject 同步为 [\'slots\']；hostSurface._schema 增 classes[].methodNamesExcludedByKeyword（FIND-3 黑名单过筛项如实登记）+ 判据优先级 exports/AST > methodNames；头注释括号清单订正（REVIEW-COMPAT-011-R1 FIND-2）。items[] 48 项计数与 faces/kindEnum/necessity 分布未变（行为等价重构——纯搬运+命名）。**R1 返工（REVIEW-COMPAT-004-R1 F1~F7）**：F1 package.json files 收敛为 lib/（打包面缺 host-boundary/host-contract 致插件无法加载）；F2 A3 后 locale 服务「后到」自愈（复用 internal/service 监听 + 标签渲染期惰性取快照）；F3 新增 ctxGetSemantics（宿主取服务语义入册 + 复核状态 unverified）；F4 [nv-compat] 载荷 task 改由本 revisions 末项派生（去硬编码）；F5 收口判据升级为强口径（零 ctx.<id> 属性访问）；F6 lib/index.js inject 脱离与边界共享的数组引用；F7 收口口径跨文档统一以 lib/index.js 为限（tools 行 1.11 显式排除）' },
    { task: 'COMPAT-005', scope: 'D1 设置页「诊断」区落地（契约运行时投影）：**新增顶层 `clientProbes[]`（8 项客户端探测面声明）+ `clientProbesNote`**——面板不自带状态清单，探测项 ↔ CLIENT_PROBES 常数 ↔ 源码面三向同集机检（COMPAT-014 B-N5 补录，照 COMPAT-011 先例：顶层字段新增入修订史）；item 1.8 路由数 12→13（+`compat` 只读诊断路由）；报告原因字段枚举化（`probes[].code` / `unprobed[].code` / `notCovered[].code` 取代自由文本 reason）+ 新增边界导出 `contractProjection()`（产品代码不再直连契约模块，P-10 依赖方向）；面 2/3 行号重基（面板 +约 350 行，逐项实读复核）。**R1 返工（REVIEW-COMPAT-005-R1 F1~F9）**：F1 探针代际判据下移至原始服务命名空间（`ctx.get` 解析器）+ facade 域第二重肢；F2 载荷 BC-05 整包扫描 + 原因字段枚举码；F5 note 行号解耦；F6/F7/F9 死码与归因订正。**COMPAT-014 同步（B-N4/B-N3）**：clientProbes[].mode 记双判据语义（`runtime-service+raw-ns`）；`report.host` 自由文本 `versionNote` → 枚举码 `versionCode`' },
    { task: 'COMPAT-015', scope: '终批收口（REVIEW-COMPAT-014-R1 F1~F11 + COMPAT-008 + COMPAT-009）：**COMPAT-009 安装面知识规范化**——install.ps1 / install.sh 头部新增「宿主布局契约」单点清单块（固定标记行 `host-contract:v1`，RB-02）并由 probe-face ⑧ 与契约 face 4/5 逐项正则对账；face 4/5 行号 **+13 重基**（两脚本头部插入 13 行纯注释；非注释行逐字节等价 ⇒ 脚本行为零变化，强等价证据见 CHANGELOG）+ item 4.1/4.2/4.3/4.4/5.5 补「单点清单」note（含 4.3 note 内序列化器行段随重基订正）；**COMPAT-008**——新增 `scripts/probe-host.mjs`（隔离实例宿主能力探针固化；离线 `--self-check` 进 CI sanity，实机 `--run` 标注「需运行中宿主环境、本机未验证」）；**REVIEW-COMPAT-014-R1**——probe-face 增四键/接线段绑定/判据①③⑤负例/白名单自指面/timeout/失败态归因，smoke 增「行号引用 ↔ 契约 line 字段」对账与 B-N2 词法正向对照，smoke 注释与 CHANGELOG 的陈旧行号副本按本契约各条 `line` 字段订正（本批 F3）。items[] 48 项计数与 faces / kindEnum / necessity 分布未变（face 4/5 仅行号与 note 变化，kind 未变）' },
    { task: 'BUG-007', scope: '预设 persona 行断裂（config.text → config.prefix）修复的契约面：新增 face 5 item 5.6（kind `preset-row-config`，kindEnum 30→31 值）登记 persona 行的 config 键契约（keys/requiredKeys + 已装 schema 来源与行号 + BUG-007 两条消费路径）；items[] 48→49、面 5 分布 5→6、necessity required 39→40（smoke 三处 golden 同步）。新增看护 `test/fixtures/host-surfaces/preset-schema-face.mjs`（预设组合行 × 已装宿主 Config schema 逐行核对，三态 PASS/FAIL/NOT_RUN，零 schema 复制）接入 validate-preset 第 4 段并随 CI 执行；smoke 增「组合 persona 行键集 ≡ 契约 5.6 keys」双向对账与看护接线自断言' },
    { task: 'CLEAN-007', scope: '**面 2/3 行号重基（UX-012 R1 备注批次 + R1 复审返工；两次机械重基）**：lib/client.js **5018 → 5198 → 5220 行**（首轮 +180：F6 模态可访问性公共件 / F2 `createSessionFor` 收口 / D-1 Esc / F3·F4·F5·F9；返工轮 +22：C-1 分栏态 Esc 让位守卫 / C-9 删死输出 `step` / C-11·C-12·C-13 注释订正）。**18 项 / 29 处** `items[].line` 重基（2.3×1、2.4×6、2.5~2.13×9、3.1×1、3.2×2、3.3×3、3.4×3、3.5×1、3.6×2、3.8×1 = **29**；**2.1/2.2 位于首个插入点之前不变**）。Δ 分段：**首轮** +84（早期段）/ +88（2.11）/ +148（3.8）/ +157（3.4-L4711）/ +165（2.3、2.12、3.4-L4854）/ +168（3.6-L3875）/ +175（2.13）；**返工轮** +4（早期段及 2.5~2.11、3.1~3.6 主段）/ +6（3.8）/ +11（3.6-L3886）/ +22（2.3、2.12、2.13、3.4-L4733/L4876）。**取证口径（逐项，非估计值；两次重基各做满一遍）**：① 范围**内容逐行等价**——旧 [a,b] ≡ 新 [a+Δ,b+Δ] 逐行比对且长度守恒（**29/29 全等价，0 处不等价**）；② 范围首/末**非空行原文**在**最终文件**中**唯一精确命中**（展开窗口 1~3 行，逐项记录新行号）。**未变**：items[] 计数与 face 分布、kind/necessity/symbol/`golden` 面计数、`regionLiterals`、`presetRowConfig[]` 与 item 5.3/5.4/5.6（BUG-007 交付面）**零改动**。伴随订正：`test/smoke.mjs` 注释内 `<item> L<n>` 陈旧副本随两次重基同步为新区间（否则 COMPAT-015 F3 行号引用对账转红）。**口径订正（R1 C-4）**：首轮自述「31 处」有误，实为 **29 处**（本次已按 29 重述）。' },
    { task: 'BUG-010', scope: '**面 2/3 行号重基（WorkspaceDialog 自挂 Esc——CLEAN-007 R1 C-2 的同族收口）**：lib/client.js **5220 → 5233 行**（+13：`WorkspaceDialog` 内新增 `keydown` Esc effect——只关本层 `entryOpen:false`、`busy` 守卫与 `close()` 同判据、卸载移除监听；镜像 CLEAN-007 D-1 的 `BindDialog` 既定模式）。**4 项 / 5 处** `items[].line` 重基（2.3×1、2.12×1、2.13×1、3.4×2〔L4733/L4876〕；**Δ 单段 +13**——插入点唯一、位于面 2/3 全部受影响范围之前；2.1/2.2 及 2.4~2.11、3.1~3.3、3.5~3.8 均位于插入点之前**不变**）。**取证口径（逐项，非估计值）**：① 范围**内容逐行等价**——旧 [a,b] ≡ 新 [a+13,b+13] 逐行比对且长度守恒（**5/5 全等价，0 处不等价**）；② 范围首/末**非空行原文**在**最终文件**中唯一精确命中（2.3/2.12/3.4-L4746 取末行唯一，2.13 取首行唯一，3.4-L4889 取末行唯一）。**未变**：items[] 计数 49 与 face 分布、kind/necessity/symbol/`golden` 面计数、`regionLiterals`、`presetRowConfig[]` 与 item 5.3/5.4/5.6（BUG-007 交付面）**零改动**。伴随订正：`test/smoke.mjs` 注释内 `<item> L<n>` 陈旧副本（`2.3 L5082-L5084`）随本次重基同步为 `L5095-L5097`（否则 COMPAT-015 F3 行号引用对账转红）。' },
    { task: 'CLEAN-006', scope: '**面 2/3 行号重基（F1：会话镜像 hook 改走 `useSyncExternalStore`——BUG-009 R1 / RISK-008）**。`lib/client.js` **5233 → 5268 行**（净 +35）。**受影响引用点 11 处（其中 `lib/client.js` 面 9 处；另 2 处属 `lib/index.js`）**。**插入点（坐标基准：`new L<n>` = 插入行在新文件中的行号；`old L<n> 前` = 该插入发生在旧文件第 n 行之前）**：① **替换** `new L100`（`const { useState, useEffect, useRef, useMemo } = react` → 追加 `useSyncExternalStore`，Δ0——同址替换，**不属「重基项」**）；② 插入 `new L1451-L1452`（`old L1467` 前，**+2**：工厂级 `ABSENT_SNAP` 单例——`getSnapshot` MUST NOT 每渲染新建对象）；③ 插入 `new L1469-L1500`（`old L1506` 前，**+32**：`getSnapshotForRender` + `subscribeForCurrent` 稳定包装 + 注释块）；④ 插入 `new L1540`（`old L1540` 前，**+1**：`useSyncExternalStore(...)` 调用点）。**Δ 分段（old 坐标 → Δ，作用于「同一文件内」的引用）**：`L1-1450: 0 ｜ L1451-1466: +2 ｜ L1467-1505: +34 ｜ L1506-end: +35`。\n**重基口径（R1 **F-01** 订正）**：`line` 字段的每个数值 MUST **按其所属 `file` 分组**计算 Δ——**跨文件引用不得套用本文件的 Δ**（1.6/1.9 的调用点段指向 `lib/index.js`，该文件本批零改动 ⇒ 其真值不变；R1 发现的误加 +2 已回滚）。\n**变更条目：10 项 / 受影响引用点 11 处**（`2.2` 的 `line` 值 `L97` 未变、不属重基项）：`2.10`（`L1449-1513`→`L1449-1548`）、`2.11`（`L1541-1568`→`L1576-1603`）、`2.12`（`L5125-5132`→`L5160-5167`）、`2.13`（`L5162-5194`→`L5197-5229`）、`2.3`（`L5095-5097`→`L5130-5132`）、`3.4`（`L925-938 / L4746 / L4889`→`L925-938 / L4781 / L4924`）、`3.6`（`L1164-1188 / L3886`→`L1164-1188 / L3921`）、`3.8`（`L2983-2993`→`L3018-3028`）、`1.6`/`1.9`（**跨文件误重基后回滚**，见下）。**1.6/1.9 本批净效果 = `line` 值不变**（`L55（调用点 L1457、L95）` / `L76 / L1463`）。\n**双取证（逐项非估计值）**：① **逐行等价**——`lib/client.js` 面 9 处 32 段全部满足 `old[L−Δ(L)] ≡ new[L]`（首行 + 范围末行逐字节比对，**32/32 等价、0 处不等价**）；**跨文件引用另按其目标文件行号核验**（`lib/index.js:1457` = `registerSettings(ctx, NS, Config)`、`:1463` = `onLifecycle(ctx, …)`、`:95` = `const c = readSettings(ctx, NS)`，逐行实读）；② **插入点独立重算**——LCS 差分（`difflib.SequenceMatcher`，`git diff --no-index` 交叉印证）求得**恰好 4 个 opcode**（1 替换 + 3 插入），逐点 Δ 与上式一致、总 Δ `+35` ≡ 文件行数差。\n**未变**：items[] 计数 49 与 face 分布、kind/necessity/symbol/`golden` 面计数、`regionLiterals`、`presetRowConfig[]` 与 item 5.3/5.4/5.6（BUG-007 交付面）**零改动**。伴随订正：`test/smoke.mjs`/`README.md` 内 `<item> L<n>` 陈旧副本随重基同步（否则 COMPAT-015 F3 行号引用对账转红）。' },
    { task: 'CLEAN-006（R1 返工）', scope: '**F1 通道回调转发（R1 **F-04**）+ 面 2/3 增量重基**：`subscribeForCurrent(onStoreChange)` 改为**原样转交 React 回调**（原实现另订阅 `noop`、丢弃回调 ⇒ React 变更通知链永不触发；注释与 CHANGELOG 的机制陈述同步订正为真实分工）。`lib/client.js` **5268 → 5273 行**（净 +5，3 个替换段：`new L1480-1489` / `L1495-1497` / `L1502-1503`，**全部落在 `old L1480-1498` ⇒ 对 old 坐标 `≤1498: 0 ｜ ≥1499: +5`**）。**重基 8 项 / 9 处（全部 `lib/client.js`）**：`2.10`（`L1449-1548`→`L1449-1553`）、`2.11`（`L1576-1603`→`L1581-1608`）、`2.12`（`L5160-5167`→`L5165-5172`）、`2.13`（`L5197-5229`→`L5202-5234`）、`2.3`（`L5130-5132`→`L5135-5137`）、`3.4`（`L925-938 / L4781 / L4924`→`L925-938 / L4786 / L4929`）、`3.6`（`L1164-1188 / L3921`→`L1164-1188 / L3926`）、`3.8`（`L3018-3028`→`L3023-3033`）。**取证口径（按 file 分组 + 双取证）**：① 逐行等价 `old[L−5] ≡ new[L]`（8 项 / 9 处 32 段逐字节，**全等价 0 处不等价**）；② Δ 分段由 LCS 差分独立重算（3 opcode、净 +5 ≡ 行数差）。**未变**：items[] 49 与 face 分布、非 `line` 字段零变更、`regionLiterals`/`presetRowConfig[]`/`kindEnum`/`faces` 逐字节相同、item 5.3/5.4/5.6 未动。' },
    { task: 'CLEAN-006（R2 返工）', scope: '**F-04 陈述订正引发的面 2/3 增量重基（局部 +2）**：`subscribeForCurrent` 的机制注释按 R2 **N-4** 改写（7 行 → 11 行 ⇒ 净 +4）并经 R2 N-1 重构后再调整（本批净 **+2**）。`lib/client.js` **5273 → 5275 行**。**Δ 分段（old = `2bf58d2` 坐标）**：`≤1478: 0 ｜ 1479-1482: **改写区**（4 行 → 6 行；该区为注释块，无锚点条目落于其中 ⇒ 区间内不谈 Δ）｜ ≥1483: **+2**。**重基 8 项 / 11 段（全部 `lib/client.js`；按目标 file 分组）**：`2.10`（`L1449-L1553`→`L1449-L1555`——**跨改写区，起止 Δ 不同**：起点 1449 < 1479 ⇒ Δ0，终点 1553 > 1482 ⇒ Δ+2；此类条目 MUST 逐段各自算 Δ，不得整串套用）、`2.11`（`L1581-L1608`→`L1583-L1610`）、`2.12`（`L5165-L5172`→`L5167-L5174`）、`2.13`（`L5202-L5234`→`L5204-L5236`）、`2.3`（`L5135-5137`→`L5137-L5139`）、`3.4`（`L925-938 / L4786 / L4929`→`L925-938 / L4788 / L4931`；首段在改写区前 ⇒ Δ0）、`3.6`（`L1164-1188 / L3926`→`L1164-1188 / L3928`）、`3.8`（`L3023-L3033`→`L3025-L3035`）。**格式一并归一**：`2.10` 原 `L1449-L1553` 属本仓唯一「双 L」写法（R1 重基时引入），本次改为与其余条目同形的 `L1449-1555`（R2 **N-6** 精度要求；`COMPAT-012 N2 F5d` 的范围正则接受两种写法，但同形可读性更佳）。**取证口径（双取证）**：① **改写区外逐行等价** `old[L] ≡ new[L+Δ(L)]`（5269 行比对、**neq=0**）；② **改写区独立重算**（最长公共前缀 1478 行 + 最长公共后缀 3791 行 ⇒ 单区间 4 行 → 6 行，逐点 Δ 与 Δ 分段一致、局部 +2 ≡ 本批新增行数差）。**未变**：items[] 计数 49 与 face 分布、`kind`/`necessity`/`symbol`/`golden` 面计数、`regionLiterals`、`presetRowConfig[]`、`kindEnum`/`faces`、item 5.3/5.4/5.6 零改动；`revisions[]` 10 → 11。伴随订正：`test/smoke.mjs` 注释内 `<item> L<n>` 陈旧副本随本次重基同步（否则 COMPAT-015 F3 行号引用对账转红），并修正 `2.10` 终点在本批前即已偏移 2 行的历史残差（终点由函数内 `refresh` 收尾 `}` 校正为**函数收尾 `    }`**）。' },
    { task: 'BUG-011', scope: 'dsh 0.2.0-rc.2 升级适配的契约面（REVIEW-BUG-011-R1 P0-1 + P1-3 返工）：**补录 3 项**——面 2 `2.14` 客户端会话双表面（`uiWorkspace.openSession` + `retainedBy.mainView`，`sessions.open` 与快照 `current/completed` 在 0.2.0 消失）／面 4 `4.7` 宿主代系探测（解析实际 dsh 安装根后判 `@deepseek-ai/dsh-agent-preset` 是否在闭包；**三态 decl/legacy/unknown + unknown fail-safe 不插 insert**）／面 5 `5.7` `preset-novel-writing` 声明行（`@deepseek-ai/dsh-agent-preset`，替代 `.agent-presets` 目录机制）。items[] 49→52、面分布 11/13/8/6/6/5→11/14/8/7/7/5、necessity required 40→43（smoke golden 同步）。**改写**：1.2（Config schema 由宿主 loader `runtime.Config` 消费）／1.6（0.2.0 SettingsForms `describe/update` + `settings.yaml.imported` 迁移面 + P0-2 await/catch 语义）／1.8（路由数 13→14，新增 `settings-migrate`）／5.2（0.2.0 声明行对应行 = `dsh-workflow-ptc`，0.1.x 通道仍 `workflow-worker-thread`）。**重基**：1.3/1.5/1.6/1.7/1.8/1.9 行号按当前源码复核；4.1~4.7/5.5 行段按 install 脚本改动后实测重基（P1-5 探测块 + 三态分流）。**未变**：kindEnum、faces、regionLiterals、presetRowConfig、hostSurface（唯一例外：本批新增 [4.7] 已由 probe-face ⑧ 对账）。revisions 11→12。' },
    { task: 'UX-061', scope: '**UI 美术重设计阶段 1a（DEC-155 方向 A 前置）：令牌桥修复**——`lib/client.js` **5316 → 5317 行**（本批唯一净增行 = `NV_STYLE` 首条 `:root` 语义层，语义层 `--nv-*` 单点映射宿主真实令牌；**行数账口径披露**：revisions 上一次记账为 CLEAN-006 R2 的 5275，此后 BUG-011（+41）等批次未逐条记账 ⇒ 历史行数账已与事实脱节，本条按实测 HEAD 5316 记账；是否继续由 revisions 承担行数账由 1b 决定）。**契约面**：cssTokens **13 → 15**（移除宿主 0.2.1-rc.2 声明集内不存在的 6 个幽灵令牌〔fill-l1 / state-accent-primary / state-success / state-warning / state-danger / bg-elevated，原 138 调用点静默回落暗色兜底〕，改为 15 个宿主真实令牌）；面 3.4 重写（语义层口径 + 宿主声明集核验来源 + `--dsw-font-family` 未引用边界披露）；面 2 `2.3` / `2.12` / `2.13` 行号 +1 重基（REVIEW-UX-061-R1 P1-1/P1-2 补录）。**行为零变更**（改动全部为属性值/令牌替换，未动事件、轮询、数据流、渲染分支）。' },
    { task: 'UX-061', scope: '**UI 美术重设计阶段 1b（DEC-155 方向 A 视觉交付 / DR2+CR2 返工）**——`lib/client.js` 净 **+10 行**。视觉：书卡去渐变/去重阴影、工作流状态 chip 类化（3 档）、数据面板标题定向 20px（`{...title, fontSize: TYPO.page}`）。令牌：`--nv-ok-text/-warn-text/-err-text`（单一 `color-mix(state 58%, fg)`，不支持时继承父色——降级语义如实披露），18 组对比度 ≥4.5:1（`scripts/verify-contrast.mjs`）；尺度单源 `TYPO → --nv-fs-*`；**P0：13 处 `+ px` 拼接清零**（`var(...)px` 会致 computed-value 失效），smoke 增负/正断言 + 构造证明。契约复基：`2.3`→`L5189-5191` / `2.12`→`L5219-5226` / `2.13`→`L5256-5288`（anchor FAIL=0）。行为零变更。' },
    { task: 'UX-061', scope: '**UI 美术重设计阶段 2（DEC-155 方向 B：专业化写作工具风）**——布局节奏授权替换 UX-059「控制条与章节列等宽」：控制条改 **44px 竖向 icon rail**（开始/停止 · 压缩上下文 · 绑定新会话 · 阶段徽标；title/aria-label 提供可读名称），正文/编辑区外套 `max-width:var(--nv-measure,34em)`（≈510px@15px）居中，章节列 28px 行高 + 选中只留左 2px 竖线 + 主色文字（去底色块），书卡去 monogram 色块改左侧 3px 书脊线、去 min-height:180、书名 17px、hover 只提边框，数据面板表格 13.5px（`--nv-fs-card`）/26px 仅横线 + 信号左 2px severity 竖条 + mono 数字，标题栏 38→36px，删除全部循环动画（rail 状态常驻可见文字含 busy「处理中」），10 个未启用尺度令牌全部落地（sp-3..7 / r-sm,md,lg,pill / lh-normal）+ smoke「未消费尺度令牌 = 0」断言；`lib/client.js` 本批 **+155/−75（净 +80，终态实测）**。契约面：20 条 lib/client.js 行引用按实测重基（CR1 P2-5 订正：原记 24 条）（anchor FAIL=0）；cssTokens / items / faces / regionLiterals 未变。行为零变更（仅视觉/布局层）。' },
    { task: 'UX-063', scope: '**P0-a 第①步：全屏工作台 + 对话抽屉（规格 docs/design/UX-063-redesign-spec.md §1A）**——`lib/client.js` **5407 → 5631 行（净 +224）**：抽屉常量与开关持久化（DRAWER_W 420 / 48 唤出条 / z 920 / 正文列 544·44·24 / drawerTextW / localStorage dsh.novel.drawer.v1）；快照-恢复单点（snapshotViewArea / restoreViewArea 15 属性）+ applyDrawer / openDrawer / closeDrawer / toggleDrawer；open·syncAnchor·RO·setBook·close·resetSplit 接线（五路径还原）；i18n 3 键 zh/en；ChapterPanel 让位（navCollapsed/textMax）；SplitWorkspace 全屏（left=g.left, width=colW）+ 右缘 48px 唤出条 + 降级提示 + 标题栏抽屉开关；样式 8 条规则（.nv-drawer-edge 族含开启态手柄 / .nv-drawer-hint / .nv-bar-ctl[data-on]）。契约面：item **3.3** 由「margin/width 双压」扩为宿主对话窗**全量操纵面**（position/zIndex/boxShadow/borderLeft/background + 15 属性快照/恢复 + 48px 唤出条 DOM）；item **3.7** 追加 `dsh.novel.drawer.v1`；`regionLiterals.viewAreaProps` 新增 15 属性对账面（smoke 双向 ⊆）。面 2/3 行号机械重基 18 项（2.3~2.14 共 12 / 3.1~3.8 共 6；3.3、3.7 按实现锚点重组；2.1/2.2 未变；anchor 79 段 FAIL=0）。items 52 项 / faces / kindEnum / necessity 分布未变。' },
    { task: 'UX-063（返工）', scope: '**P0-a 第①步 返工轮（REVIEW-UX-063-P0A-DR1 P1-1/P1-2 + REVIEW-UX-063-P0A-CR1 P0-1/P0-2 + P2/P3）**——`lib/client.js` **5631 → 5664 行（净 +33）**：①开启态手柄渲染下限 `DRAWER_HANDLE_MIN_COLW = 1046`（真实左偏移 11 + 正文 544 + 间距 24 + 抽屉 420 + 手柄 48；窄带不渲染，改由「抽屉态 Esc 先关抽屉」+ 提示行告知）；②抽屉态 Esc 分层（先 closeDrawer，不连关工作台）；③窄窗提示阈值 956 → 1046 且文案含 Esc 出口（zh/en 成对改写）；④`contentTop` 单点（手柄/拖线 top 与 bodyH 同扣 noticeBoxH + 新增 `DRAWER_HINT_H = 23`）；⑤`resetSplit` 抽屉态强制右缘（P2-1）；⑥删 `setChatSide` 死分支（P2-5）；⑦`chatdiv` 命中区外移到抽屉矩形之外（z 922——避免落在宿主抽屉 920 之下不可点、且不与手柄 2px 重叠）。**契约面**：item **3.7** 四锚点按实测修正为 `L1017 / L1019 / L1069 / L1127`（上一轮 3/4 错、整体 −2 的回归，本轮订正）；item **3.3** 第 4 段覆盖 `applyDrawer` 全函数（含 position/zIndex/boxShadow/borderLeft/background 五写，不再止于早退行）；item 2.3/2.10/2.11/2.12/2.13/3.1/3.2/3.3/3.4/3.5/3.6/3.8 按实测重基（3.5 由「快照对象」误锚修正为 `.ta_splitClose` 点击 + `dsh:split-claim` 互操作块）。**守卫**：`verify-contract-anchors.mjs` 79 段 FAIL=0；smoke **324/0**；geometry 六档 colW（1400/1086/1046/1000/956/800）+ 正交判据（drawer∩text=∅ / 手柄渲染档 handle∩text=∅ / 非渲染档手柄不存在）+ 公式预留与实测余量分离输出；变异判别力 **10/10 必红**（S1~S7 + G1 smoke、G2/G3 geometry）。items 52 项 / faces / kindEnum / necessity 分布未变。' },
    { task: 'UX-063（第②步复审返工）', scope: '**P0-a 第②步复审返工轮（REVIEW-UX-063-S2-DR1 P1-1 + REVIEW-UX-063-S2-CR1 P1-1/P1-2 + P2/P3）**——`lib/client.js` **5921 → 6067 行（净 +146）**：①detail 未就绪与无章节分离（CTA/新建章 `disabled: homeNextNum === null`，文案「数据加载中」，待办 `—`，最近章节加载态；`homeLoading`/`homeEmpty`/有书三态分离，加载中不再渲染「无书目」假空态）；②章号派生提纯 `deriveHomeNextNum`（未就绪 null / 空章节 1 / max+1；否决 overview.totalChapters+1 推断）；③首页意图通道重构（模块级 `homeIntentSink` 同步投递 + `pendingHomeIntent` 兜底 + `novelId` 绑定校验 + 失败清空；退役旧 `[snap.active, selectedId]` effect）；④`wfBusy` 忙碌提示（`wfBusyHint`）；`homeStageChip` 接入 chip；⑤**契约面 2/3 行号重基 12 项 / 23 段**（2.3 `L5929`、2.4 `L910`、2.5 `L932-L942`、2.6 `L943-L958`、2.7 `L959-L986`、2.8 `L987-L1006`、2.9 `L1007-L1015`、2.10 `L1779-L1885`、2.11 `L1946-L1971`、2.12 `L5959-L5966`、2.13 `L5996-L6028`、2.14 `L1036-L1047`、3.1 `L1273-L1281`、3.2 `L1362-L1364 / L1451-L1469`、3.3 五段、3.4 四段、3.5 `L1348-L1358`、3.6 两段、3.7 四键、3.8 `L3411-L3425`——逐段按构造内容定位）；`verify-contract-anchors` 79 段 FAIL=0；smoke 331/0；变异 4/4 必红' },
    { task: 'UX-063（第②步 + 返工轮）', scope: '**P0-a 第②步：任务流首页（`.nv-home`）+ 用户 2026-10-25 裁决返工**——`lib/client.js` **5664 → 5948（核心 +284）→ 5921（返工净 −27）**：核心 = 首页四区（当前书卡 / 今天写什么 / 待办三项 / 最近章节）+ 唯一主 CTA `.nv-home-cta`（高 36）+ 全部书籍二级页 + 紧凑换书下拉 + `--nv-fs-reading` / `--nv-fs-ui` 令牌消费；返工 = ①「新建章」改为**触发 AI 工作流生章**（复用 `launchWorkflow` / `promptLaunch` / `launchMsgOf`，指令含「请新建并撰写第 N 章」），**客户端新建章编辑面整体移除**（newOpen/newDraft/newNotice/saveNewChapter/closeNewChapter + `.nv-newch*` 样式 + 4 i18n 键）；②CTA 所见即所得（workflow=continue + chapter=homeNextNum，N = max(章节号)+1，指令「继续写第 N 章」）；③`launchWorkflow(launchOpts, allowStop)` 参数化（首页发起不抢停运行中轮次；rail 主按钮 `launchWorkflow(null,true)` 仍可停止）；④WYSIWYG 口径统一 `homeChapterTotal`（detail 优先、未就绪回退 overview）。**契约面**：本轮按实测重基 12 项 / 22 段——2.3 `L5783`（原三行范围收敛单行）、2.4 `L837`、2.9 `L934-L941`、2.10 `L1706-L1812`、2.13 `L5850-L5882`、2.14 `L963-L974`、3.1 `L1200-L1208`、3.2 `L1289-L1291 / L1378-L1396`、3.3 五段 `L1442-L1455 / L1457-L1474 / L1479-L1496 / L1500-L1515 / L1521-L1542`、3.4 `L1018-L1030 / L5298 / L5409-L5410 / L5486`、3.7 `L1057 / L1059 / L1167 / L1109`、3.8 `L3335-L3349`；items 52 项 / 各面分布 / kindEnum / necessity 分布未变。**守卫**：`verify-contract-anchors.mjs` 79 段 FAIL=0（WARN 27 = 启发式提示）；smoke **331/0**（golden 显式调整：rangeItems 23→22、rangeStrict 12→11；commentStart 保持 2）；geometry OK（home 880 / CTA 36 / u63 六档不回退）；变异判别力 4/4 必红（M1 指令丢章号 / M2 新建章不触发 / M3 重建空章节通道 / M4 章号 off-by-one，哈希还原 restore=true）。' },
  { task: 'UX-063（第③步）', scope: '**P0-a 第③步：正文可读性（规格 §1C）+ 首批审查备注**——`lib/client.js` **6068 → 6090 行（净 +22）**：①正文/编辑区统一 `--nv-fs-reading`（16px）+ 行高 1.9（`.nv-content` / `.nv-edwrap` / textarea 内联三处同源，DR3 N-1 裁决 (a)）；②中文排版 `.nv-content p{text-indent:2em;margin:0 0 .8em}`（0.8em@16 = 12.8px）；③正文规则改**字符串字面量**（不再 TYPO 拼接）——geometry 用 `rule()` 直接抽取真实规则注入量算，杜绝镜像自证；④首页失败态与加载中文案二分 + 分支级重试（REVIEW-UX-063-S2-DR2 P2-4/P2-5）；⑤`drawerTinyHint` 补 Esc 出口（DR2(第①步) P2-1）；⑥聊天拖线由 `contentW−4` 移到抽屉左缘 `contentW`（消除与开启态手柄 4px 重叠，DR2(第②步) P3-7）；⑦geometry 正文左偏移改为从源码抽取（`.nv-split` border 1 + 上部 padding 10 = 11，DR2 P3-1），提示行高度常量与 CSS 实测绑定（`DRAWER_HINT_H=23`，DR2 P3-2）。**面 2 全量重基 21 项**（内容锚定：旧行原文在现文件唯一命中；3.6 第二段的 SplitWorkspace RO/MO 观测块改指 L3827-L3843）；`revisions` 行数账 6068→6090。' },
    { task: 'COMPAT-020', scope: '**dsh 0.2.2-rc.1 预设兼容热修 + 代际差异看护（P0）**——故障：桌面端「小说写作工作流」预设红字「加载失败」。根因（只读实测 0.2.2-rc.1 闭包）：`@deepseek-ai/dsh-tool-subagent-control` 的 package.json exports 移除了 `./list-agents` 子路径，`list_agents` 并入主包（lib/index.js 的 registerListAgents）；而 `cordis.patch.yml` 的 0.2.x 声明行 plugins[] 仍含 `- id: tool-subagent-list-agents` / `name: @deepseek-ai/dsh-tool-subagent-control/list-agents` ⇒ 宿主 `agentPresets.register` 激活期抛 ERR_PACKAGE_PATH_NOT_EXPORTED ⇒ 整棵预设挂载否决（非 workspaceRoot/bindings 问题）。**修复**：0.2.x 源 `cordis.patch.yml` 删除该 2 行（新增 3 行代际说明注释；225→226 行）；0.1.x 真源 `agent.cordis.yml` 保留该行（0.1.x 靠它获得 list_agents）+ 4 行代际说明注释（222→226 行）⇒ 本项 5.2 行段重基 L16-216→L16-226（补 dsh-tool-web 行，REVIEW-COMPAT-020-R1 F3）。**看护（新抽象层）**：`GENERATION_DROPPED`（与 GENERATION_VARIANT 同层、语义不同：变体=同行换包名，删除=整行代际消失）登记为披露类（入 UNVERIFIED_KINDS，不产生发现项、不计 variants），`preset-schema-face` 在 legacy-on-current 容差下对命中行不解析模块、单独计 dropped（不计 checked）；双源方向性硬不变量（agent.cordis.yml 恰 1 行且 config 空 / cordis.patch.yml 恰 0 行 / patch 主包 replacementName 行在场）为发现项 DUAL_SOURCE_DRIFT，两源任一违例即红。`test/validate-preset.mjs` 在声明代平面在场（0.2.x）时显式披露并跳过 legacy-only 行的模块解析（非静默；**有 profile** 时声明面为 null〔0.1.x〕的平面不跳过，走原解析路径；**无 profile** 的降级面属预存在的解析期 fail-closed——loader schema 不可得 ⇒ YAML `!!js` 标签解析即失败，走不到行级模块解析，本工具不对其宣称 MODULE_NOT_FOUND 保证，REVIEW-COMPAT-020-R1 F4 订正），另加源侧静态 fail-fast（patch 含该字面量即 red / yml 恰 1 行且 config 空）。smoke B2 双源等价比较从 yml 侧剔除该 1 行（patch 0 行单独断言）并新增第 4 个负向对照（patch 残留 legacy-only 行 ⇒ 必红）+ 接线自断言（含 P-10 契约登记双向：5.2/5.7 已登记主包 `list_agents` 正向面与该 legacy-only 子路径负向面）。**代际限制（如实披露）**：0.2.0/0.2.1 的 bundle patch 为静态声明、无法按宿主版本分流 ⇒ 该两代预设可加载但独立 list_agents 工具不可用（两代主包未注册；0.2.2+ 提供），根治见 COMPAT-021。**未变**：items[] 52 项与面分布 11/14/8/7/7/5、kindEnum、faces、regionLiterals、presetRowConfig、hostSurface（0.1.5 三版本 fixture）均零改动（本批不新增条目，仅 5.2/5.7 symbol/note/line 与 revisions 追加）；necessity golden required 43 不变。revisions 20→21。' },
    { task: 'COMPAT-021', scope: '**插件兼容性设计系统优化（行级预检基础设施；不改变静态 patch 行为）**——设计基线 docs/COMPATIBILITY.md（§5/§6/§7）。**新增**：`lib/host-compat/generation-manifest.mjs`（代际清单**单一事实源**：五代 id/宿主判据（version 区间 × dsh-agent-preset 在场）/预设行策略/listAgents 供给面/失败策略 + GENERATION_VARIANT/GENERATION_DROPPED/HOST_PACKAGES/SOURCE_CHANNEL_DIFFERENCES + 纯函数 detectGeneration；纯数据零环境 IO）；`lib/host-compat/preset-projection.mjs`（projectRows 行投影（unknown fail-closed 返回 error 对象）+ reconcileDualSources 双源对账单源化）；`scripts/preflight-preset-rows.mjs`（行级预检 CLI：形状→代际处置→包存在性→**exports 映射解析**（不靠 require.resolve 碰巧成功）→config schema（NO_SCHEMA/NOT_RUN 不伪造 PASS）→dual 对账；退出码 0/1/2/3；`[nv-compat]` 前缀 + compatRunId + 修复建议；**C3 修复**：平面判定绑定 profile 宿主平面（精确路径→锚点上溯），npm 全局闭包仅 fallback 且标注通道，两平面代际不一致 ⇒ mixedPlane WARN + legacy-only 行 fail-closed（MIXED_PLANE_FAIL_CLOSED）；--explain/--strict/--no-color/NV_COMPAT_FAKE_GENERATION/NV_COMPAT_PLANE 故障注入标 injected；R1 返工增 `--global-root` 诊断注入〔覆盖 npm root -g 全局闭包，报告 plane.globalRoot 披露实际根〕与端到端混合平面守卫〔伪 profile×伪全局闭包 ⇒ legacy-only 行必 FAIL MIXED_PLANE_FAIL_CLOSED 非 KNOWN_DROP；变异自测短路 conflict 接线必红〕，并清理死码两处〔同值三元/no-op 展开〕、WARN 保留枚举口径注释）；`test/fixtures/host-generations/`（六只读 fixture：legacy-0.1/decl-0.2.0/decl-0.2.1/decl-0.2.2/unknown/negative-missing-export，伪 node_modules 平面 + 最小行集 + expected.json；negative 复刻 COMPAT-020 原故障 ⇒ ERR_PACKAGE_PATH_NOT_EXPORTED 必红）；`test/preflight-preset-rows.test.mjs`（独立测试 11 组：六 fixture 期望全对账 + 本机平面真跑〔可移植结构不变量断言〕+ exit 3 NOT_RUN 口径 + 混合平面端到端；不接线 smoke）。**修改**：`preset-schema-face.mjs` 的 GENERATION_VARIANT/GENERATION_DROPPED 改为从 manifest 导入并 re-export（值/导出面/smoke 字面量断言零变化）；smoke COMPAT-004 F1 打包面孤儿守卫增 lib 工具面子目录登记（LIB_TOOLING_DIRS=〔host-compat〕——清单/投影被 scripts/test 消费而非入口闭包，白名单外的 lib 顶层条目仍须入口闭包消费，判据不放宽；断言数 334 不变）+ ⑩b CHANGELOG 锚点集补 `- **COMPAT-021`（行号引用对账扫描面纪律）。**P-10 口径**：preflight 读取的宿主 exports 面/包名以 manifest 登记（职责三分：契约=插件碰了宿主什么/清单=哪代用哪行/预检=组合是否自洽，不互相复制事实），**items[] 52 项与面分布 11/14/8/7/7/5 不变**（不加 item——golden 保持；宿主字面量（dsh/dsh-agent-preset/subagent-control 主+子路径/ptc/worker-thread）均已在 4.7/5.2/5.7 在册）。anchors 79 段不变（无 items[].line 变更）。revisions 21→22。' },
    { task: 'BUG-012', scope: '**面 2/3 行号重基 + 误诊订正入册（「点小说工作台不出现」= 自身 Rules-of-Hooks 违规）**：`lib/client.js` **6092 → 6109 行（净 +17；行数 = 换行符计数口径，R1-F2 订正）**，两处改动——SplitWorkspace 内 pendingWorkflow 消费 effect **上移到全部条件早退之前**（+20，插入区终址 L4676-L4695）+ 原位置（旧 L4795-L4802）换成 `launchWfRef` 渲染期闭包刷新（净 −5）；另 R1-F1 追加 ChapterPanel `listRef` 上提（+2，见 R1 返工段）。真根因：UX-063 P0-a②（commit 370a100）把消费 effect 放在 `if (snap.active !== true) return null` 早退之后 ⇒ 点书卡 snap.active 翻转（inactive→active）时本渲染 hook 数 > 上一渲染 ⇒ React #310 ⇒ 宿主 SlotErrorBoundary 捕获（slot entry crashed in shell.overlay）并卸载整个 novel-split entry =「点小说，工作台不在」；**与宿主代际无关**（0.1.x~0.2.2 同雷——同一违规代码在四代宿主上都炸），初判「shell.overlay 宿主不再消费」系登录遮罩拦截点击干扰下的**误诊**：0.2.0~0.2.2 槽协议经 npm tarball + 桌面 asar 只读解包逐版比对未变，订正与证据链见 docs/evidence/BUG-012/0.2.2-surface-facts.md。**重基 7 项 / 9 段（两跳：修复 +15 → R1-F1 ChapterPanel 上提 +2；按 HEAD 旧值→终态一次性表述）**：2.3（旧值 `L5954`→`L5971`）、2.12（`L5984-L5991`→`L6001-L6008`）、2.13（`L6021-L6053`→`L6038-L6070`）、3.3 第 5 段（`L5140-L5152`→`L5157-L5169`）、3.4 三段（`L5456-L5468`→`L5473-L5485` / `L5462-L5463`→`L5479-L5480` / `L5502-L5506`→`L5519-L5523`）、3.8（`L3418-L3429`→`L3420-L3431`）、3.6 第 2 段（`L3827-L3843`→`L3829-L3845`——此两段位于首轮插入点之前故首轮为 Δ0 对照，R1 的 ChapterPanel 上提点落在其上 ⇒ 本轮 +2 一并重基）；Δ 分段（HEAD 旧坐标）：≤2226 为 0 ｜ 2227-4673 为 +2 ｜ 4674-4791 为 +22（无锚点条目落于其中）｜ ≥4803 为 +17。**取证（双）**：① 各段旧范围原文（HEAD 版）在最终文件**整段唯一精确匹配**（9/9；上方对照段 2.10/3.6① 同址复验 Δ0）；② 首轮以最长公共前缀 4673 + 公共后缀 1291 印证 +15 ≡ 行数差，R1 轮 9/9 唯一命中复验。其中 2.12/2.13/3.3-⑤/3.4-④ 四段在 verify 启发式下因关键词密度碰巧仍绿（首轮 FAIL 3 只暴露 2.3 与 3.4 两段）——按内容定位一并重基，不止步于转绿。**未变**：items[] 52 项与面分布 / kindEnum / necessity / regionLiterals / presetRowConfig 零改动（修自身 hooks 违规非宿主适配，无新增耦合面——`launchWfRef`/`useRef` 非宿主符号不入册）。看护：smoke 新增 Rules-of-Hooks 静态守卫（含 hook 调用的函数全扫「条件早退早于顶层 hook 调用」= 0 + 负例判别力对照）。**R1 返工（BUG-012-R1 F1/F2）**：F1 守卫块状早退盲区修复——块头分类改「末行判据」（head 末非空行匹配控制关键字即 block；跨行条件括号回扫）+「块内直层裸 return」内容兜底（回调/方法/函数头不翻判）三路，负例三件套补块状版；**新守卫随即揪出 ChapterPanel 同类真违规**（空章早退 `if (novel.chapters.length === 0) { return el(…) }` 在 `useRef` 之前——chapters 0→N 翻转即 #310；阶段 A 无块形态审计与旧扫描器双漏检，审 R1 变异实证 0/3 的块状盲区即此类）：`listRef` 上提至早退之前（净 +2，本轮 9 段二次重基即因它）。F2 行数账订正为换行符计数口径（文件均以 LF 结尾）：HEAD 实测 6092 / 本批终态 6109；**历史口径注记**：UX-063③ 所记 6068→6090 与该 commit（81a2e11，此后无 commit 触碰 client.js）实测 6067→6092 存在 ±1~2 残差，属当时人工记账误差——历史条目不重写，自本条起 revisions 行数账一律以换行符计数为准。revisions 22→23。' },
    { task: 'UX-064（S1 书斋首页重写）', scope: '**面 2/3 行号重基**：`lib/client.js` **6109 → 6539 行（净 +430 = 内容 +356 + CSS +74；换行符计数口径，R1-F2 订正口径同 BUG-012）**，29 个 hunk：i18n/图标区 ≤692 累计 +163、`#region home-model` 新增派生块至 +284、NvConsole 状态与派生块 +291~+375、`homeBody` 重写 + 顶栏 +355~+374、CSS 块尾 +430。**重基 20 个 `items[].line` 字段（23 段坐标）**：2.3（`L5971`→`L6401`）、2.4（→`L1078`）、2.5~2.9（→`L1100-L1183` 五段）、2.10（→`L1947-L2053`）、2.11（→`L2114-L2139`）、2.12（→`L6431-L6438`）、2.13（→`L6468-L6500`）、2.14（→`L1204-L1215`）、3.1（→`L1441-L1449`）、3.2（`L1367-L1369 / L1456-L1474`→`L1530-L1532 / L1619-L1637`）、3.3 五段（`L1679-L1693`/`L1744-L1753`/`L1697-L1714`/`L1720-L1736`/`L5512-L5524`）、3.4 四段（`L5828-L5840`/`L1259-L1263`/`L5834-L5835`/`L5874-L5878`）、3.5（→`L1516-L1526`）、3.6 两段（`L1572-L1596`/`L4078-L4094`）、3.7 四处（`L1298`/`L1300`/`L1408`/`L1350`）、3.8（`L3420-L3431`→`L3583-L3594`）；2.1/2.2（`L92-L94`/`L97`）位于首个插入点之前 Δ0 不动。**多段字段（`a / b` 形态）逐段独立映射**——首轮正则只覆盖单段形态，verify 报 FAIL 12（3.2/3.3/3.4/3.6/3.7 共 12 段区间零命中，提示语「证据全在区间外」即坐标漂移），补多段映射后 **FAIL 0 / WARN 24（= HEAD 基线 24，零回归）**。仅行号机械偏移：items[] 52 项 / kindEnum / necessity / regionLiterals / clientProbes[] / presetRowConfig 零改动（UX-064 无新增宿主耦合字面量——新 `--nv-*` 语义令牌与 `.nv-*` 类自持，不入册）。取证：① 各段旧范围原文（HEAD 版）在终态文件唯一精确匹配（verify 全绿）；② 旧锚点与 HEAD 版基线一致 ⇒ 漂移纯机械；smoke COMPAT-012 F5d/F5d′ / COMPAT-013 F1/F3 由红转绿。**偏差披露**：`.governance/change-triage/UX-064.json` 的 files 含本文件，而 S1 brief 只读清单未列——重基属机械偏移（同 UX-060/BUG-012 先例），只改 `line` 数字，不弱化任何断言；reviewer 可 `node scripts/verify-contract-anchors.mjs` 复核。' },
    { task: 'UX-065（工作台主题系统）', scope: '**面 2/3 行号机械重基 + item 3.7 新存储键入册**：`lib/client.js` **6746 → 7084 行（净 +338）**——主题注册项/纯函数/ThemePicker/ThemeSettings/主题 CSS 全部采用**底部自持插入**（新增代码集中在 `apply` 之后、exports 之前，主题样式经 `ensureStyle()` 以 `NV_STYLE + NV_THEME_STYLE` 注入，不编辑大 `:root` 行）；仅 3 处中段小插入（store `theme` 字段、设置页主题区、「启用插件」之前、两顶栏 palette 按钮）与 CSS 尾部追加导致行号漂移。**重基机制**：以改动前 HEAD 副本为基线做行级 LCS 差分，逐段映射 `items[].line`（20 项 / 24 段）；2.13 起点/终点按构造实读校正（起点 = 首个 `ctx.slots.inject` 代码行、终点 = 末个 `))` 闭合行）。**item 3.7**：symbol/note 追加 `dsh.novel.theme.v1`（只存 {id}；缺失/坏档/隐私模式 → 默认墨纸；不写宿主 settings/API），`line` 增第 5 个键声明锚。**未变**：items[] 52 项与面分布 11/14/8/7/7/5、kindEnum、necessity 分布、regionLiterals（主题变量/类名均为插件自有 `--nv-*` / `.nv-*`，无新增宿主耦合字面量）、presetRowConfig、hostSurface；`verify-contract-anchors` 80 段 FAIL=0 / WARN=24（= 基线零回归）。' },
    { task: 'UX-064（S2 写作台重构）', scope: '**面 2/3 行号重基 + P-10 可选宿主服务/原生抽屉钩子入册**：`lib/client.js` 7084 → 7760（S2 视觉/结构重构：56 顶栏 / 196↔48 左栏 / 588·680 稿纸 / 420 原生会话抽屉 / 40 状态栏 / 专注 / 统一折叠）。**新增契约面**：regionLiterals.serviceNames.ctxGet + `layout`（可选布局服务；仅 `toggleSidebar` 存在时渲染「沉浸」入口，缺席不渲染假按钮）+ 新顶层 `regionLiterals.optionalHostMethods`（layout: toggleSidebar）+ `regionLiterals.conversationHooks`（原生抽屉 chrome 稳定 data-* 钩子：data-conversation-content/region/header-leading、data-composer-seat；经 `html[data-nv-drawer="1"][data-nv-theme]` 作用域映射 --nv-* 令牌，不覆盖 --dsw-*、无哈希类名/DOM 克隆）。item 2.3 / 3.3 symbol+note 同步。**行号重基**：以改动前 HEAD 副本为基线做行级 LCS 差分，逐段映射 items[].line；`items[]` 52 项与面分布 11/14/8/7/7/5 不变（不新增 item，P-10 以 regionLiterals 对账面 + smoke 双向 ⊆ 看护）。`verify-contract-anchors` 80 段 FAIL=0 / WARN=24（基线零回归）。' },
    { task: 'UX-064（S2 R3 窄容器修复）', scope: '**P1 闭环 + 面 2/3 机械行号重基（LCS old→new）+ item 3.3 note 18 属性口径订正**：`lib/client.js` 7305 → 7384（净 +79）。行为面：抽屉 side/overlay 双模式（`DRAWER_SIDE_MIN=1280`；side = 420 让位，overlay = marginLeft:0 + width=容器内容宽全幅覆盖；1440 真实容器 1158 → overlay、1680 容器 1400 → side）；≤760 容器 rail 自动收 48 + 顶栏 toggle 覆盖层（data-peek）；稿纸真正消费 `--nv-sheet-min`（588 正常 / 420 窄档）+ ≤1120 页边距 10；旧 `max(280px…)` 假挤压删除。**契约面**：item 3.3 symbol/note 同步 side/overlay 与 18 属性（补 minHeight/maxHeight，与 regionLiterals.viewAreaProps 18 项一致），并记录 80→77 anchors 的 3.3（5→3 段）/3.4（4→3 段）合并口径；`items[]` 52 项 / 面分布 / regionLiterals 不变。**重基**：以 R2 工作树副本为基线做行级 LCS 差分，逐段映射 `file: lib/client.js` 的 13 个 line 字段；`verify-contract-anchors` 77 段 FAIL=0 / WARN=23（与 R2 同基线），smoke 350/0、geometry OK。' },
    { task: 'UX-067', scope: '**设置页重构（宿主原生分区）+ 原生会话抽屉纸色作用域**。`lib/client.js`：SettingsPage 拆为纯展示 SettingsPageView + 数据容器（外观/运行/诊断/业务配置四段；4 字体卡 × 4 字号；4 运行行；details 折叠诊断）；新增 `.nv-settings` 宿主令牌样式（只消费 --dsw-alias-*，主题/字体预览样本才用 --nv-*）；DrawerHost 去掉 `[data-nv-theme]` 作用域依赖并新增 viewArea **11 个宿主令牌内联覆盖**（快照/恢复与 18 几何属性同生命周期）。**P-10 契约**：regionLiterals 新增 `viewAreaCustomProps` 11 项（smoke 双向 ⊆）；item 3.3 symbol/note 同步“不依赖 data-nv-theme + 内联 token 兜底”；items[] 52 项 / 面分布 / kindEnum / necessity 分布不变。**行号重基**：面 2/3 受影响 items[].line 按 HEAD 实测重基（见报告）；`verify-contract-anchors` FAIL=0。设置页 `max-width:760px`（宿主设置右栏实际 559/@1680·1152、511/@800）+ 底 padding 28；无固定高度、host 对话框自然滚动。' },
    { task: 'UX-067 R7', scope: '**跨会话 CSS 泄漏止血（P0）**：R6 未提交的 `html[data-nv-drawer="1"] [data-phase] div` 曾把其它宿主会话一起染色（`data-nv-drawer` 在 `<html>` 上全局，`[data-phase]` 每个会话都有），R6 已回滚；R7 进一步删除 R5 已提交的同类**较小全局选择器**——`html[data-nv-drawer="1"]` 下的 `[data-phase]` / `[data-conversation-content]` / `[data-conversation-region="chat"]` / `[data-composer-seat]` / `[data-conversation-header-leading]` / `header:has([data-conversation-header-leading])` / composer 发送钮共 8 条 CSS 规则全部移除。唯一作用域 = 真实宿主 viewArea 的 11 个内联宿主令牌 + `background`/`borderLeft`/`boxShadow`（`VIEW_AREA_TOKEN_PROPS`，快照/恢复单点）；抽屉标记改为只落 viewArea 的 `data-nv-drawer-host`（apply 设置、restore 逐节点撤除），不再写 `html[data-nv-drawer]`。P-10：`regionLiterals.conversationHooks` 已无 CSS 消费方，整项删除（仍被 JS 消费的 `[data-conversation-header-leading]` 保留在 `domSelectors`）；`items[]` 3.3 symbol/note/line 同步，items 仍 52 项。smoke/geometry 新增「零全局抽屉宿主选择器 + applyDrawer 不触 documentElement + viewArea 标记撤除」守卫；真实 probe 增加「viewArea 之外的 [data-phase] computed 背景开抽屉前后一致」回归。**R7 自愈**：若快照时节点仍带遗留 `data-nv-drawer-host`（异常退出/组件崩溃未走 restore），其内联几何按「空原值」记录并在 restore removeProperty，避免把 overflow:hidden/height 裁剪固化到普通会话；restore 无快照时也撤标记。**普通会话审计**：关闭工作台后 probe 实测 html 无 data-nv-drawer、data-nv-drawer-host 0、全页内联 --dsw-* 0；隔离环境未暴露「子智能体/智能体列表」按钮，浮层截断无法复现，按宿主行为留待真机复核（已排除插件全局定位/z-index/overflow：NV_STYLE 全部规则 .nv-* 前缀，position:fixed 仅 .nv-split/.nv-console/.nv-modal-backdrop/.nv-theme-menu/.nv-typo-menu 自有节点）。' },

    { task: 'BUG-014', scope: '**抽屉会话对齐（面 2/3 行号机械重基两段位移 +12/+26）**：`lib/client.js` 8084 → 8210 行（净 +26）。行为面 = 抽屉是宿主原生会话面（显示宿主 current），绑定新会话后宿主 current 仍是旧会话 ⇒ 点「对话」看到旧会话。修复：①`boundIdServer` + 本地覆盖 `boundOverride`（绑定成功即刻生效，overview 轮询追上同值即让位，切书清零）；②「绑定新会话」成功后 `launcher.open(sessionId)` 让宿主 current 跟随；③抽屉入口改 `toggleDrawerAligned`——打开前若 `splitCurrent !== boundId` 则先 `launcher.open(boundId)`，对齐失败只提示不阻断。契约面：仅 20 个 `items[].line` 行号按行级差分重基（含 `L7414-7422`→`L7440-L7448`、`L7453-7485`→`L7479-L7511` 两段），items[] 52 项 / faces / kindEnum / regionLiterals 零改动；`verify-contract-anchors` 78 段 FAIL=0。' },
    { task: 'COMPAT-024', scope: '**平面探测覆盖桌面运行时（P0）**：本机同时存在桌面应用（`D:\\app\\dsh`，Electron，运行时在 `resources/app.asar`，**0.2.2-rc.5，用户实际运行**）与 npm 全局 CLI（`0.2.1-rc.2`，未运行）。旧预检只探 profile / npm 安装锚点 ⇒ 把 0.2.1 当宿主，`generation=decl-0.2.1`、`hostVersion=0.2.1-rc.2`；真实应为 `decl-0.2.2` / `0.2.2-rc.5`。**后果不是报错而是更严策略被静默降级**（decl-0.2.1 的 `listAgents=unavailable`/`failurePolicy=degrade` 顶替了 decl-0.2.2 的 `main-package`/`fail`）。**新增（P-08 移植，非自造）**：`lib/host-compat/asar-reader.mjs`（零解包 asar 只读解析器，移植治理插件 `dsh_asar.py`：parseHeader/parseIndex/resolveEntry/countEntries/findEntries/AsarReader；错误码封闭两值 ASAR_UNREADABLE / ASAR_ENTRY_MISSING；**对齐坑**：content_base = `8+payload_size`，误算成 `16+json_size` 会早 3 字节（header 尾部对齐填充）——本机实测 padding=3，代码注释与 readJson 兜底均记录）；`lib/host-compat/plane-resolver.mjs`（平面识别，移植 `dsh_plane.py`：按契约 `host.planes.precedence` 六源逐项解析 + `planeVerdict` 降级语义 + 显式点不可用即停 + `PLANE_MISMATCH` 交叉校验 + profile 候选序单一事实源 `PROFILE_CANDIDATE_ORDER`〔`$DSH_PROFILE_DIR` → `profiles/desktop` → `profiles/web` → `profiles` → `home`〕）。**修改**：`scripts/preflight-preset-rows.mjs`（平面识别改走 plane-resolver；新增 desktop-asar 通道与 `--desktop-root` 诊断注入；`plane` 对象新增 `hostVersion`/`generation`/`hostProtocolVersion`/`asarPath`/`planes[]`/`verdict`/`reason`/`resolver`/`sourceStatus`，既有字段零删除；`confidence` 增 `desktop`；`--strict` 新增 `STRICT_PLANE_MISMATCH`；退出码语义不变 0/1/2/3）；`test/validate-preset.mjs` + `test/fixtures/host-surfaces/preset-schema-face.mjs`（profile 候选序改由 plane-resolver 提供，桌面 profile 优先）；`test/preflight-preset-rows.test.mjs`（新增 COMPAT-024 ①~⑤：本机真跑 pin 0.2.2-rc.5/decl-0.2.2/desktop-asar、asar 头损坏 ⇒ ASAR_UNREADABLE fail-closed、显式 env 不可用不落到后续源、PLANE_MISMATCH 负例 + strict 升红、桌面根缺失优雅降级）；`test/smoke.mjs`（新增 hostPlane 字面量双向 ⊆ 对账断言 + items 53 项/面分布 11/14/8/7/7/6/necessity awareness 2 的 golden 同步）。**契约面**：新增 item 6.6（face 6，kind `version-policy`，necessity `awareness`——`hostProtocolVersion` 本轮只作观测字段，不据此 fail，RISK-C12）+ `regionLiterals.hostPlane`（宿主注入 env 6 项 + asar 布局/运行时清单/锚点字面量，smoke 双向 ⊆）。items[] 52→53、面 6 分布 5→6、necessity awareness 1→2、kindEnum 不变（复用 `version-policy`）。**只读纪律**：不解包、不写 `D:\\app\\dsh` / `~/.dsh`、不 spawn 宿主进程。revisions 30→31。' },
    { task: 'COMPAT-031', scope: '宿主 0.3.0 客户端布局退化（P0）：item 3.2 会话内容区/页眉改为**真实布局盒**解析（[data-conversation-content] → 视图区槽位首子 → root.children[1] 兜底；槽位锚点守卫两道 = 接缝属性 + computed display:contents；命中来源经 reportAnchor 输出）；item 3.8 侧栏改走 [data-slot="sidebar"] 槽位首子（旧 selector 仅兜底）；regionLiterals.domSelectors 新增 [data-conversation-content] / [data-slot="conversation.session"] / [data-slot="sidebar"]；P-10 漏登记即宿主变更时零信号' },
  ],
  faces: [
    { id: 1, name: '服务端 API 面', scope: 'lib/host-boundary.js（收口层）+ lib/index.js 宿主调用 100% 收口（消费方）+ lib/tools.js（1.11：不在边界层，按轴①独立评估）' },
    { id: 2, name: '客户端 API 面', scope: 'lib/client.js（makeHostApi 覆盖的全部调用点）' },
    { id: 3, name: '宿主 DOM/前端约定面', scope: 'lib/client.js 布局引擎 + 样式' },
    { id: 4, name: '安装与注册机制面', scope: 'install.ps1 / install.sh / cordis.patch.yml / package.json dsh 字段' },
    { id: 5, name: '预设与 manifest 面', scope: 'agent-presets/novel-writing/' },
    { id: 6, name: '版本与环境面', scope: 'package.json / .github/workflows/ci.yml / 宿主分发通道事实' },
  ],
  // kind 封闭枚举（30 值）——机检依据（COMPAT-003 F7）：items[].kind MUST ∈ 本枚举，且枚举无空置值。
  // 新增 kind 必须先入册本数组（否则 smoke F7 红），保证枚举与条目同步演化。
  kindEnum: [
    'import', 'inject', 'api-call', 'service-name', 'remote-namespace', 'reactive-store', 'event', 'slot',
    'module-loader', 'dom-selector', 'dom-structure', 'layout-technique', 'css-token', 'dom-interop',
    'dom-observer', 'storage-key', 'install-detection', 'install-link', 'install-register', 'install-preset',
    'manifest-field', 'preset-manifest', 'preset-packages', 'preset-yaml-eval', 'preset-skill-dirs',
    'preset-location', 'version-policy', 'version-matrix', 'ci-mock', 'env-fact', 'preset-row-config',
  ],
  items: [
    // ── 面 1 — 服务端 API 面（11 项）──
    { face: 1, item: '1.1', kind: 'import', symbol: "@deepseek-ai/cordis 具名导出 Service（服务基类，cordis 插件模型本体）", file: 'lib/host-boundary.js', line: 'L18', necessity: 'required', note: 'COMPAT-004 收口（原 lib/index.js L17）：index.js 经边界 import 消费（extends 基类）；CI mock（ci.yml `host-logic` 步骤的 cordis heredoc）+ BUG-003 后逐项核验（EVD-076）。**note 口径（COMPAT-014 B-N2）**：不内嵌 ci.yml 行号——ci.yml 步骤增删会整体位移其行号（本批 A-F1/A-F2 即实例），故 CI 侧引用一律以**步骤 / job 名**为锚点' },
    { face: 1, item: '1.2', kind: 'import', symbol: '@deepseek-ai/schemastery 默认导出 z（Config schema：0.2.0 由**宿主 loader 消费插件导出 `Config`**〔`runtime.Config = plugin.Config` + `resolveConfig` 校验 + 根级 volatile 包装〕；0.1.x 由 settings.register 消费）', file: 'lib/host-boundary.js', line: 'L17', necessity: 'required', note: 'COMPAT-004 收口（原 lib/index.js L16 为收口前历史值）：index.js 经边界 import 后用于 Config 定义（`Config = z.object({…})`，按符号定位）；CI 用真包（ci.yml `host-logic` 步骤经 registry 安装——RISK-001：mock 无法覆盖链式 API）。**BUG-011 双表面补充（REVIEW-BUG-011-R1 P1-3）**：0.2.0 的消费方从 settings.register 变为宿主 loader（`@deepseek-ai/cordis` L1619-1631 `runtime = { Config: plugin.Config }` + L956-962 `resolveConfig`），且根级标记 volatile（`markVolatile`，见 1.6 note）——宿主据此把整节配置包成活引用注入 `apply(ctx, config)`；0.1.x 的 schemastery 3.18.2 无 volatile 语义（`.extra` meta 惰性无害），注册/读取路径零变化' },
    { face: 1, item: '1.3', kind: 'import', symbol: '@deepseek-ai/dsh-home-paths 具名导出 resolveDshHome（预设同步目标根路径解析，边界 presetRoot/presetDir 包装 + settings.yaml.imported 迁移存档路径）', file: 'lib/host-boundary.js', line: 'L19（调用点 L132、L211）', necessity: 'required', note: 'COMPAT-004 收口（原 lib/index.js L18、调用点 L163/L1360 为收口前历史值 → 边界 presetRoot()/presetDir()）；**index.js 侧调用点行号以本项 `line` 字段为唯一事实源**（原 note 内嵌「现调用点 L…」副本已按 COMPAT-014 B-N2 删除——该形态逃过旧守卫；守卫词法/扫描面同批扩宽，见 smoke D1⑩）；与宿主 DSH_HOME 解析逻辑必须一致；CI mock（ci.yml `host-logic` 步骤的 dsh-home-paths heredoc）。**BUG-011 重基（REVIEW-BUG-011-R1 P1-3）**：L132 = `legacySettingsImportPath`（`<DSH_HOME>/settings.yaml.imported`）、L211 = `presetRoot`；原值 L98/L103 已随本批新增迁移面失真' },
    { face: 1, item: '1.4', kind: 'import', symbol: 'settingsNamespace 具名导入（已退役：BUG-003 修复改为字符串常量，行号见本项 `line` 字段）', file: 'lib/index.js', line: '原 L19 → 现 L45 字符串常量', necessity: 'eliminated', incident: 'BUG-003', note: '已消除但保留在册供历史勾稽（F10 口径）；CI mock 漂移见 6.4；COMPAT-004 后 NS 常量仍在 index.js（非宿主 API，普通字符串）。**COMPAT-014 B-N2**：symbol 内原内嵌「字符串常量 L39」为**陈旧副本**（`line` 字段真值为 L40），已删除并把行号唯一事实源收敛到 `line` 字段' },
    { face: 1, item: '1.5', kind: 'inject', symbol: "inject = ['settings']（settings 硬依赖声明，cordis inject 机制；声明值来自边界 hostInject）", file: ['lib/index.js', 'lib/host-boundary.js'], line: 'L40 / L53', necessity: 'required', note: 'COMPAT-004 收口：字面量上移至边界 hostInject，index.js 仅 re-export（`export const inject`，行号见本项 `line` 字段）——声明值单一事实源（COMPAT-014 B-N2：删除 note 内嵌行号副本）。**BUG-011 重基（P1-3）**：边界 hostInject 真值 L53（原记 L51 已失真）；0.2.0 的 settings 服务（SettingsForms）仍在，inject 合法且必要' },
    { face: 1, item: '1.6', kind: 'api-call', symbol: 'ctx.settings.register(NS, Config) / ctx.settings.get(NS)（0.1.x，边界 registerSettings / readSettings）｜0.2.0 SettingsForms `describe/update`（边界 settingsFormsUpdate，async 写路径）+ `settings.yaml.imported` 迁移存档（边界 legacySettingsImportPath）', file: 'lib/host-boundary.js', line: 'L111（调用点 L1600、L119）', necessity: 'required', incident: 'BUG-003', note: 'COMPAT-004 收口（原 lib/index.js L1423 / L88 为收口前历史值）：NS 形态 symbol→string 事故点；调用点行号见本项 `line` 字段（apply 期 registerSettings 调用 / cfg 内 readSettings 调用）——**调用点位于 `lib/index.js`（≠ 本项主 file）**，其行号只随 **index.js 自身**的 Δ 变化（CLEAN-006 R1 **F-01** 订正：原按 client.js 的 Δ 误加 +2 已回滚为真值）；smoke 全量行为测试。**BUG-011 双表面（REVIEW-BUG-011-R1 P1-3 + P0-2）**：0.2.0 宿主把 SettingsProvider 重做为 SettingsForms（`register/get` 消失，持久层 = profile cordis.patch.yml），写路径 `update(ns,patch)` 是 **async 且可 reject**（双层同 id / 被 home patch 覆盖 → `dsh-config-editor` 抛错；非法值 → `resolveConfig` ValidationError）；边界 `settingsFormsUpdate` **MUST await + catch** 并返回结构化结果（`{ok:false,error}`），否则 rejection 在宿主 fail-loud 处理器下进程退出（RISK-011③ 形态）。`settings.yaml.imported` = 宿主一次性 `importLegacyDocument` 后的旧文档存档，插件自读该存档并写回（迁移面）。**重基（P1-3）**：本项 `line` 主段 = 边界 `registerSettings` 定义（L111）；同文件 `readSettings` 定义在其后的 L121；调用点 index.js L1600（apply 期 registerSettings）/ L119（cfg 内 readLiveConfig→readSettings，0.1.x 分支）' },
    { face: 1, item: '1.7', kind: 'service-name', symbol: "super(ctx, SERVICE_NAME)（服务注册名 novel-writing，边界常量）", file: ['lib/index.js', 'lib/host-boundary.js'], line: 'L105 / L45', necessity: 'required', note: 'COMPAT-004 收口（原 lib/index.js L82 字面量）：字面量上移至边界 SERVICE_NAME，index.js 以常量传 super（行号见本项 `line` 字段——COMPAT-014 B-N2 删除内嵌副本）。**BUG-011 重基（P1-3）**：index.js super 调用真值 L105（原 L104 失真）；0.2.0 下同名 = profile patch 本插件行 id（SettingsForms 的 ns = 行 id）' },
    { face: 1, item: '1.8', kind: 'api-call', symbol: "ctx.get('webServer')（可选，边界 getWebServer）+ ctx.inject(['webServer'])（0.2.0 代序延迟挂载，边界 injectWhenReady）+ webServer.register({kind:'exact', path, handler}) ×14 路由（/novel-writing/api/*，边界 registerRoute）", file: 'lib/host-boundary.js', line: 'L165 / L183', necessity: 'required', note: 'COMPAT-004 收口（原 lib/index.js L1427-1431 / L1229-1289 → 边界 L66/L71，index.js 路由注册段（含 COMPAT-005 D1 的 compat 只读诊断路由））。**路由数复核**：§3 底稿称 13；COMPAT-012 实测为 **12**（overview/novel/chapter/gate/request/novel-create/novel-delete/file/request-done/publish/data/preset-sync）——**COMPAT-005 D1 新增 1 条只读诊断路由 `compat` → 13**；**BUG-011 新增 1 条 `settings-migrate`（legacy 迁移手动触发，index.js 注册段）→ 现为 14**（与底稿计数无涉；路由数机检随契约本字段——REVIEW-BUG-011-R1 P1-3 实测 `api(` 注册点恰 14）。客户端轮询数据面；webServer 缺席已有降级警告（宿主无 webServer 时的 logWarn 分支）+ [nv-compat] 告警项 1.8。**note 口径（REVIEW-COMPAT-005-R1 F5）**：不内嵌「现 L…」行号（行号以 `line` 字段为唯一事实源——本条原内嵌 index.js 行号与 D1 段行段在重基后已失真，故整段改为符号引用）。**BUG-011 重基（P1-3）**：边界 getWebServer L165 / registerRoute L183（原记 L150/L168 已随本批新增迁移面失真）' },
    { face: 1, item: '1.9', kind: 'api-call', symbol: 'ctx.effect(fn, label)（生命周期清理，cordis 核心；边界 onLifecycle）', file: ['lib/host-boundary.js', 'lib/index.js'], line: 'L188 / L1631', necessity: 'required', note: 'COMPAT-004 收口（原 lib/index.js L1429 为收口前历史值 → 边界 onLifecycle；index.js 调用点行号见本项 `line` 字段 = apply 内 onLifecycle 调用）——**第二段位于 `lib/index.js`**，其行号只随 **index.js 自身**的 Δ 变化（CLEAN-006 R1 **F-01** 订正：原按 client.js 的 Δ 误加 +2 已回滚为真值）。**BUG-011 重基（P1-3）**：边界 L188 / index.js L1621（apply 内 onLifecycle 注册 HTTP 路由的 dispose 闭包）；原值 L76/L1566 已失真' },
    { face: 1, item: '1.10', kind: 'api-call', symbol: "ctx.emit('novel-writing/changed')（边界 emitChanged/EVENT_CHANGED）+ ctx.logger（边界 loggerOf/logWarn）", file: ['lib/host-boundary.js', 'lib/index.js'], line: 'L194 / L199 / L204', necessity: 'required', note: 'COMPAT-004 收口（原 lib/index.js L148 / L114 为收口前历史值）：事件名常量 EVENT_CHANGED 与 logger 取值均在边界，index.js 三个调用点（emit / logger / logWarn 在 apply 内缺 webServer 分支）——**行号以本项 `line` 字段为唯一事实源**（原 note 内嵌的 emit/logger 行号副本已按 COMPAT-014 B-N2 删除：该形态**无「现」字**，逃过旧守卫 `/现\\s*L\\d/`，属 B-N2 放宽词法的直接动因）' },
    { face: 1, item: '1.11', kind: 'import', symbol: '@deepseek-ai/dsh-tools 具名导出 defineTool + inject=[\'tools\'] + ctx.tools.register(defineTool(...)) ×11 工具', file: 'lib/tools.js', line: 'L17 / L22 / L46', necessity: 'required', note: '工具行本质依赖；defineTool 为薄包装、可特性检测降级直传（轴①，收益小）。**范围口径（REVIEW-COMPAT-004-R1 F7）**：`lib/index.js` 宿主调用 100% 收口；`lib/tools.js`（即本项）按轴①独立评估，**不在边界层**——任何「100% 收口」表述均以 lib/index.js 为限' },

    // ── 面 2 — 客户端 API 面（14 项；含 BUG-011 补录 2.14）──
    // 行号重基（COMPAT-005 D1）：本文件新增诊断面板（约 +350 行，均落在面 2 段之前）⇒ 面 2/3 全部
    // file/line 由**机械偏移**重基并逐项实读复核（起点/终点 MUST 为真实代码行，面 2 为严格面）。
    // 行号重基（UX-060）：lib/client.js 新增「创作台告警流式可读面」（i18n 键 / NOTICE_INLINE_MAX 常量 /
    // SplitWorkspace 形态裁决与实测升级 / 告警条渲染 / .nv-notice 样式——共 5 段插入）⇒ 面 2 七条范围
    // 锚点由**机械偏移**重基并逐项实读复核：本段之前的插入点净 **+9 行**（2.10 / 2.11），中后段插入点
    // 净 **+82 行**（2.3 / 2.12 / 2.13 ⇒ 与前者合计 +91）。重基判据 = 旧范围首/末**非空行精确文本**在新
    // 文件中定位、首末 Δ 自洽（两侧独立取值一致）后取同一偏移；无 item 增删、无 kind/necessity/symbol
    // 变更、无 face 计数变化、未触碰 item 5.3/5.4/5.6（CLEAN-005 既定范围）。**范围外披露**：面 3 其余
    // 条目（3.2/3.3/3.4/3.6/3.7/3.8）的行段同受上述偏移影响，但不在本次授权范围内 ⇒ 未在本次入册，
    // 留 CLEAN-005 承接全量复核（现状即「未入册的陈旧副本」，不因本次重基而新增失真）。
    { face: 2, item: '2.1', kind: 'module-loader', symbol: "window.__ModuleLoader__.load({id:'dsh-novel-writing', factory})（客户端模块注册约定）", file: 'lib/client.js', line: 'L92-L94', necessity: 'required', note: 'dsh-client-modules 强制单 id 注册' },
    { face: 2, item: '2.2', kind: 'import', symbol: "require('react')（factory 内，宿主提供的 react）", file: 'lib/client.js', line: 'L97', necessity: 'required', note: '受宿主「单 factory」约束——react 只能在 factory 内 require（本项无独立范围形态；面 2 范围条目数由 smoke ⑫b golden 锁定为 11——**COMPAT-014 C-F-2 订正**：非单段范围形态者实为 **2.2（本项，`L97` 单行号）与 2.4（多段）**，原记「2.3/2.4」有误：2.3 `L4804-L4806` 命中 `^L\\d+-L?\\d+$` 属**单段范围**条目）' },
    { face: 2, item: '2.3', kind: 'inject', symbol: "inject = ['slots']（硬依赖仅 UI 挂载通道）+ connection/locale 转**可选探测**（apply 期 ctx.get 惰性判定，缺席降级不崩溃）+ layout（UX-064 S2 可选布局服务，仅 toggleSidebar 存在时渲染「沉浸」入口）", file: 'lib/client.js', line: 'L7735', necessity: 'consolidatable', incident: 'BUG-004', note: '行号重基（COMPAT-005）。**note 口径（REVIEW-COMPAT-005-R1 F5）**：本 note 不内嵌「现 L…」行号——行号以本项 `line` 字段为唯一事实源（内嵌副本在后续重基后必然残留旧值，3.1/3.6/1.8 即实例）；起点取**声明行本体**（A3 说明注释块为前导，面 2 严格面要求边界为代码行）。COMPAT-004 A3 已执行（DEC-026）：原三服务硬声明使插件在无 connection/locale 的宿主上不挂载——现收敛为 slots 硬依赖 + ctx.get 惰性探测（宿主 cordis get() 对未提供服务返回 undefined，非抛错）；legacyApi 回退分支零改动（见 2.4）；残余收敛方向 = 轴① A1 版本矩阵（COMPAT-006）。**行号重基（UX-060）**：告警流式面新增段落在本项之前 ⇒ 机械偏移 +91，起止逐行实读复核（起点仍为声明行本体）' },
    { face: 2, item: '2.4', kind: 'api-call', symbol: 'connection.api（旧宿主 ≤0.1.x API 回退，全文件唯一特性检测点）', file: 'lib/client.js', line: 'L1231', necessity: 'adapted', incident: 'BUG-004', note: 'makeHostApi 单点收口；代码级引用恰 1 处（EVD-077 审查复核 + smoke 断言）。行号重基（COMPAT-005；**note 不内嵌行号**——以本项 `line` 字段为唯一事实源；六处 legacyApi 回退返回逐点实读）' },
    { face: 2, item: '2.5', kind: 'remote-namespace', symbol: 'remote.settings（describe/update/mutate；位置参数 + expectedRevision acceptsUndefined 形状）', file: 'lib/client.js', line: 'L1271-L1281', necessity: 'required', incident: 'BUG-004', note: '12 组形状映射之一（makeHostApi）。行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本；终点取闭合 `},` 保持面内无缝隙）' },
    { face: 2, item: '2.6', kind: 'remote-namespace', symbol: 'remote.session（create/prompt/cancel；requestId 必填铸造 mintRequestId）', file: 'lib/client.js', line: 'L1282-L1297', necessity: 'required', incident: 'BUG-004', note: '行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本；起点由 BUG-004 注释块内行修正为 getter 行本体）' },
    { face: 2, item: '2.7', kind: 'remote-namespace', symbol: 'remote.workspace + workspaces 快照服务（list=getSnapshot/subscribe、phase pending→ready、awaitWorkspacesReady 订阅等待）', file: 'lib/client.js', line: 'L1298-L1325', necessity: 'required', incident: 'BUG-004', note: '行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本；终点取 workspace getter 闭合行，不侵入 2.8 的 getter）' },
    { face: 2, item: '2.8', kind: 'remote-namespace', symbol: 'remote.directoryPicker（pick string→{path} 包装 / createDirectory / list）', file: 'lib/client.js', line: 'L1308-L1326', necessity: 'required', incident: 'BUG-004', note: '行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本）' },
    { face: 2, item: '2.9', kind: 'remote-namespace', symbol: 'remote.agentPresets（select 两参位置）', file: 'lib/client.js', line: 'L1328-L1336', necessity: 'required', incident: 'BUG-004', note: '行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本；起点由前项注释尾行修正为 getter 行本体）' },
    { face: 2, item: '2.10', kind: 'reactive-store', symbol: 'sessions.list ObservableSnapshot（getSnapshot/subscribe 形状校验，makeSessionsHookReactive 内前段）', file: 'lib/client.js', line: 'L2361-L2420', necessity: 'required', incident: 'BUG-005', note: '会话状态镜像（零轮询）。行号重基（COMPAT-005；整函数跨度不变——行号以本项 `line` 字段为唯一事实源，note 不内嵌副本）。**行号重基（UX-060）**：告警流式面 i18n/常量新增段落在本项之前 ⇒ 机械偏移 +9，整函数跨度不变（逐行实读复核）' },
    { face: 2, item: '2.11', kind: 'api-call', symbol: 'launcher.sessions（sessions.open(sessionId) 打开/切换会话）', file: 'lib/client.js', line: 'L2503-L2552', necessity: 'required', note: '行号重基（COMPAT-005；起点回到控制器对象声明行 `const launcher = {`（原值起点落在无关行，⑫b 判据①③自 004-R1 起即报偏移）——终点取 open() 闭合行，⑤b 构造闭合落在范围内；行号以本项 `line` 字段为唯一事实源）。**行号重基（UX-060）**：告警流式面新增段落在本项之前 ⇒ 机械偏移 +9，起点仍为控制器对象声明行、终点仍为 open() 闭合行（逐行实读复核）' },
    { face: 2, item: '2.12', kind: 'event', symbol: "ctx.on('internal/service')（单一监听器三消费：locale 重快照 + launcher 重 setup + hook.refresh）", file: 'lib/client.js', line: 'L7771-L7779', necessity: 'required', incident: 'BUG-004+BUG-005', note: 'cordis 4.x 事件（EVD-077 实证）；服务缺席↔到位自愈。**描述订正（COMPAT-013 F-4，只读 client.js 逐行实读）**：原记「单一监听器**双消费**（launcher 重 setup + hook.refresh）」已 stale——REVIEW-COMPAT-004-R1 F2 为 locale「后到」自愈在同一监听器内加了 `locale` 分支（`snapshotLocale(ctx)` + `rerender()`），实为 **3 消费者**（locale 分支 / launcher 重 setup / hook.refresh）。**行号重基（COMPAT-005）**：行号以本项 `line` 字段为唯一事实源（note 不内嵌行号副本）；起点取声明行 `const offServiceEvent = …` 本体（旧值起点落在无关 UX-026 注释行上，⑫b 判据①③自 004-R1 起即报偏移）。**行号重基（UX-060）**：告警流式面新增段落在本项之前 ⇒ 机械偏移 +91，起点仍为 `const offServiceEvent = …` 声明行本体（逐行实读复核）' },
    { face: 2, item: '2.13', kind: 'slot', symbol: "ctx.slots.inject('settings.section'|'sidebar.footer.action'|'shell.overlay') + ctx.slots.register({name,id,order,label}) ×6 注册", file: 'lib/client.js', line: 'L7819-L7851', necessity: 'required', note: 'UI 挂载槽位名约定，无替代挂载通道；槽位名稳定性 TP-2 待验证。**行号重基（COMPAT-005）**：行号以本项 `line` 字段为唯一事实源（note 不内嵌行号副本）；6 处 `ctx.slots.inject(...)` 与 6 处 `ctx.slots.register(...)` 全部落在范围内（judge ⑤a 计数 6 ≡ 6），终点取末次 register 的 `))` 闭合行。**N3 行为边界（REVIEW-COMPAT-004-R2，COMPAT-005 登记）**：宿主侧槽位**标签**（本项 label()）的刷新依赖「宿主在 locale 变化后重渲染自身 shell」——本侧已保证**必要条件**（label 为渲染期惰性取值，smoke ④b 实测 zh⇒en），但「宿主会重渲染」这一前提**在本仓无证据（前提未证实）**：若宿主不重渲染 shell，宿主侧标签滞后到下一次自然重渲染（自有 React 组件经 store 空通知已即时刷新）。**N4 已知边界（同轮，COMPAT-005 登记）**：locale 服务**撤离**时保持最后一次快照（不强行回退 zh——避免宿主热重载期间标签抖动），撤离同样触发一次空重渲染（无害）。**行号重基（UX-060）**：告警流式面新增段落在本项之前 ⇒ 机械偏移 +91；6 处 `ctx.slots.inject(...)` / `ctx.slots.register(...)` 仍全部落在范围内（⑤a 计数 6 ≡ 6），终点仍为末次 register 的 `))` 闭合行（逐行实读复核）' },

    // BUG-011 补录（REVIEW-BUG-011-R1 P1-3）：0.2.0 客户端会话面双表面——`sessions.open()` 与快照
    // `current`/`completed` 消失后的替代路径（宿主 dsh-client-ui-workspace 同判据）。宿主耦合字面量
    // （`uiWorkspace` 服务名 / `openSession` 方法 / `retainedBy.mainView` 字段）入册 + smoke 契约结构对账。
    { face: 2, item: '2.14', kind: 'api-call', symbol: "ctx.get('uiWorkspace').openSession(sessionId)（0.2.0 替代 sessions.open）+ 会话快照 byId[*].retainedBy.mainView > 0 推导当前会话（替代快照 current/completed）", file: 'lib/client.js', line: 'L1375-L1386', necessity: 'required', incident: 'BUG-011', note: 'BUG-011 双表面适配；判据：0.1.x `sessions.open` 在场优先（`launcher.sessions.open`），0.2.x 回退 `resolveSvc("uiWorkspace").openSession(id)`（`launcher.open` 内，try/catch 兜底，服务缺席即通道不可用，不扩 dsh.client.inject 以免旧宿主硬依赖崩溃）；`sessionsCurrentOf` 以 `retainedBy.mainView > 0` 取当前会话（宿主 dsh-client-ui-workspace `mainSessionId` 同判据同顺序）。行号 = `sessionsCurrentOf` 函数范围（行号以本项 `line` 字段为准——不内嵌副本）；`openSession` 回退点在 `launcher.open` 内（同文件，按符号定位）。**口径如实披露**：本条 `line` 只取单段范围（当前会话推导面），`openSession` 回退段不在同一范围内——smoke 范围守卫只覆盖 range 形态条目，双位置条目以本 note 交叉引用（P-01：不以单段范围冒充全量）。**行号口径（BUG-011）**：本批未改 lib/client.js（视觉重设计属 UX-061），行号取自当前源码实读' },

    // ── 面 3 — 宿主 DOM/前端约定面（8 项）──
    // 行号重基（COMPAT-005 D1，同面 2）：均 +350（面板插入点位于本段之前）。
    // 行号重基（UX-060，同面 2）：3.1 / 3.5 按 +9 重基（插入点位于本段之前）；面 3 其余条目未在本次
    // 授权范围内 ⇒ 保持原值（见上方面 2 重基注记的「范围外披露」）。
    { face: 3, item: '3.1', kind: 'dom-selector', symbol: "document.querySelectorAll('[data-phase]')（findConversationRoot：phase=active 优先 + children≥2 + 排除 TEXTAREA/INPUT）", file: 'lib/client.js', line: 'L1633-L1640', necessity: 'required', incident: 'RISK-003', note: '宿主无官方布局 API；dsh-worktable 同款约定；null → 不做布局降级（实读同函数内 null 分支）。行号重基（COMPAT-005）。**note 口径（REVIEW-COMPAT-005-R1 F5）**：不内嵌「现 L…」行号（行号以 `line` 字段为唯一事实源）；起于 JSDoc `/**` ——非严格面合法注释起段，由 smoke ⑫d golden 锁定。**行号重基（UX-060）**：告警流式面新增段落在本项之前 ⇒ 机械偏移 +9，起点仍为 JSDoc `/**` 注释行（非严格面合法注释起段计数 2 不变）（逐行实读复核）' },
    { face: 3, item: '3.2', kind: 'dom-structure', symbol: '会话根几何锚点解析：resolveConversationHeader(root) / resolveConversationViewArea(root)（[data-conversation-content] 优先 → [data-slot="conversation.session"] 首子 → root.children[1] 兜底；槽位锚点一律跳过）', file: 'lib/client.js', line: 'L2173-L2174 / L2247-L2248 / L1692-L1716 / L1718-L1727', necessity: 'required', incident: 'RISK-003 + COMPAT-031', note: '**COMPAT-031（宿主 0.3.0 布局退化，P0）**：0.3.0 起会话根的直接子元素变成槽位锚点（`renderSlot` / `renderFactorySlot`），宿主 `scoped-slots.tsx` 给锚点写 `ANCHOR_STYLE = { display: "contents" }` ⇒ **锚点不生成盒子**，对其写 margin/width/position/height 全部静默无效（表现 = 令牌覆盖仍生效、让位几何全部落空、抽屉盖住会话）。原实现直接取 `root.children[0]/[1]`，在 0.3.0 上正是这两个锚点。现改为按真实布局盒解析；守卫两道（`data-slot`/`data-slot-factory` 接缝属性 + computed `display:contents`），命中来源经 `reportAnchor()`（唯一消费方，console.debug 按来源去重）输出。0.2.x 等价性 **UNKNOWN**（本机无 0.2.x 宿主），已列 COMPAT-033 真机验收。null 降级：viewArea 为空即早退（open 返回 false / syncAnchor 关闭），不做布局。行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本）' },
    { face: 3, item: '3.3', kind: 'layout-technique', symbol: '宿主对话窗操纵面（S2 R2 DrawerHostAdapter 单点；S2 R3 side/overlay 双模式）：side = marginLeft+width 双压把宿主会话窗挤到工作台右缘 / overlay = marginLeft:0 + width:容器内容宽（全幅覆盖主区，仍止于顶栏下缘/状态栏上缘） + position:relative / top（顶栏真实下缘）/ height（到状态栏上缘）/ zIndex（CSS --nv-drawer-z 920）/ boxShadow / borderLeft / background / overflow 裁剪 + 18 属性快照/恢复 + 11 个宿主令牌内联兜底（viewArea 快照/恢复 · VIEW_AREA_TOKEN_PROPS/VALUES）+ 原生抽屉 chrome（R7：唯一作用域 = viewArea 11 宿主令牌内联覆盖；标记只落 viewArea 的 data-nv-drawer-host；零全局 html[data-nv-drawer] 选择器、不选 [data-phase]/[data-conversation-*]/[data-composer-seat]/header:has；无哈希类名、无 DOM 克隆）+ 顶栏带「对话」可见文字的唯一入口（无悬浮右缘手柄、无聊天拖线）', file: 'lib/client.js', line: 'L1964-L2014 / L1867-L1952 / L1531-L1543', necessity: 'required', incident: 'RISK-003 + UX-018 + UX-063 + UX-064', note: 'dsh-worktable 同款；saved* 原值恢复机制完备 + 让位观察器（同文件后段）。**UX-063**：操纵面由「margin/width 双压」扩为宿主对话窗全量操纵——快照/恢复单点 = snapshotViewArea/restoreViewArea（18 个 CSS 属性：position/top/right/left/bottom/width/height/margin×4/zIndex/boxShadow/borderLeft/background/overflow/minHeight/maxHeight（UX-064 S2 抽屉底边裁剪；S2 R2 补 minHeight/maxHeight 后与 regionLiterals.viewAreaProps 18 项一致）；五路径共用：关抽屉 / 切书 / 关工作台 / Esc / 刷新），抽屉 chrome = applyDrawer（z 920 介于 .nv-split 900 与 .nv-console 950 三值共存）；**UX-064 S2 修订**：原右缘 48px 唤出条（固定条渲染 + 内联宽 = DRAWER_EDGE_W）与稿纸右缘控件争夺命中区，已按用户 2026-11-08 截图删除；抽屉唯一入口 = 顶栏抽屉按钮，Esc 分层保留。机检对账面 = regionLiterals.viewAreaProps（smoke 双向 ⊆）。**UX-064 S2 / S2 R2**：宿主会话 DOM 的全部操纵面收口在 `DrawerHostAdapter`（快照/恢复 18 属性单点；top/height 由 `.nv-split .nv-bar` / `.nv-status` 真实 rect 决定，抽屉宽由 CSS `--nv-drawer-w` 决定，z 由 `--nv-drawer-z` 决定——JS 不复制布局尺寸）。抽屉 chrome 由宿主原生组件承载，R7 后插件**只**在真实 viewArea 上做内联 token 覆盖（11 项宿主令牌 + background/borderLeft/boxShadow），不写宿主全局 CSS、不选 [data-phase]/[data-conversation-*]/[data-composer-seat]/header:has；机检对账面 = regionLiterals.viewAreaCustomProps（smoke 双向 ⊆）。**UX-067**：移除对 `data-nv-theme` 的依赖（属性缺失时 :root 默认仍是暖纸），并新增 **viewArea 内联宿主令牌兜底**——`VIEW_AREA_TOKEN_PROPS` 11 项（bg-base/bg-layer-1/bg-overlay/label-primary/secondary/tertiary/border-l1/l2/brand-primary/state-business-primary/specific-input-major）随 18 几何属性同点快照/恢复（逐节点记录 originals；空值 removeProperty、宿主原内联值原样写回，不泄漏）；机检对账面 = regionLiterals.viewAreaCustomProps（smoke 双向 ⊆）。**UX-064 S2 R3（review P1）**：抽屉模式由真实容器内容宽判定（`DRAWER_SIDE_MIN=1280`；CSS `@container (min-width:1280px)` side / `(max-width:1279px)` overlay），1440 真实容器 1158 走 overlay、1680 容器 1400 保留 side；overlay 下 viewArea marginLeft=0、width=容器内容宽，全幅覆盖 paper 区且顶栏/状态栏仍可见（不再是 280px 下限假挤压）。行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本）。**段数口径（review P2-5）**：R2 合并后 item 3.3 为 3 段（applyDrawer / snapshot·restoreViewArea / 容器查询+抽屉 chrome），item 3.4 为 3 段（:root 语义层 / 字体令牌 / studio 色阶）；anchors 80→77 的下降即此两处合并，非守卫丢失。' },
    { face: 3, item: '3.4', kind: 'css-token', symbol: '宿主设计令牌：--dsw-alias-* 族（经 --nv-* 语义层单点映射：surface/surface-hover/surface-raised/fg/fg-muted/fg-subtle/border/border-strong/accent/on-accent/ok/warn/err/bg + --dsw-shadow-lv2）+ 全量使用点引用 var(--nv-*, 兜底)', file: 'lib/client.js', line: 'L6791 / L6850 / L7049', necessity: 'required', note: '**UX-061 P0 令牌桥重修**：原 TK 直连 13 个宿主令牌，其中 6 个在宿主 0.2.1-rc.2 主题包声明集（实测 107 项）中不存在——fill-l1 / state-accent-primary / state-success / state-warning / state-danger / bg-elevated，合计 138 调用点全部静默回落暗色兜底（亮色下表面与悬停不可见、状态色恒暗，DEC-021 跟随主题实际失效）。现改为：语义层在 NV_STYLE 首条 :root 内一次性映射到宿主真实令牌（bg-layer-1 / interactive-bg-hover / bg-overlay / label-primary / label-primary-foreground / label-secondary / label-tertiary / border-l1 / border-l2 / brand-primary / state-success-primary / state-warn-primary / state-error-primary / bg-base / shadow-lv2），源码其余位置只引用 --nv-*；去重宿主令牌名恰 15 个（alias 14 + shadow 1）。宿主令牌存在性核验 = 只读比对 dsh-client-ui-theme/lib/client.js 声明集（2026-10-20，0.2.1-rc.2）。已知边界：--dsw-font-family 暂未引用（regionLiterals.cssTokens 提取面只覆盖 alias/shadow 两族；扩展提取正则 + 登记同步留 UX-062）。' },
    { face: 3, item: '3.5', kind: 'dom-interop', symbol: ".ta_splitClose 类名点击 + 'dsh:split-claim' CustomEvent（与 dsh-worktable 跨插件分栏互操作）", file: 'lib/client.js', line: 'L2161-L2170', necessity: 'optional', note: '生态约定非宿主官方；try/catch 包裹 + claim 监听让位（让位段 = `apply` 内 `claimHandler` 段，与 2.12 的 `offServiceEvent` 同区）。**行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本）**；起于互操作说明前的空行段——非严格面合法起段，由 smoke ⑫d golden 锁定（恰 2 处之一，另一处 = 3.1 的 JSDoc）。**行号重基（UX-060）**：告警流式面新增段落在本项之前 ⇒ 机械偏移 +9，起点仍为空行段、终点仍为 `.ta_splitClose` 点击行（逐行实读复核）' },
    { face: 3, item: '3.6', kind: 'dom-observer', symbol: "ResizeObserver + MutationObserver(attributeFilter:['data-phase'])（DOM/尺寸变化跟随重锚定）", file: 'lib/client.js', line: 'L2189-L2204 / L2208-L2216', necessity: 'required', incident: 'RISK-003', note: '探测的是变化后的自救，不是宿主约定的变更探测。行号重基（COMPAT-005）。**note 口径（REVIEW-COMPAT-005-R1 F5）**：不内嵌「现 L…」行号（行号以 `line` 字段为唯一事实源——原内嵌副本为字段旧值，残留即成 stale）' },
    { face: 3, item: '3.7', kind: 'storage-key', symbol: "localStorage 键：dsh.novel.studio.v2（唯一布局键：{railCollapsed, drawerOpen, panelOpen, panelHeight?}；S3 可选面板高度）/ dsh.novel.order.v1 / dsh.novel.theme.v1（UX-065 主题选择，只存 {id}）/ dsh.novel.typography.v1（UX-066 正文排版，只存 {font,size}）/ 一次性迁移源 dsh.novel.split.v1 + dsh.novel.drawer.v1（只读一次，迁移后不再读写）", file: 'lib/client.js', line: 'L1502 / L1510 / L1511 / L1599 / L7896 / L8249', necessity: 'own', note: '自有口径统一=1 项（REVIEW-COMPAT-001-R1 F10）：插件自有点、无宿主耦合，列出为完整性。**UX-063**：新增 `dsh.novel.drawer.v1`（{open:boolean}，抽屉开关态持久化——刷新后复原同一开关；隐私模式/坏档降级为收起）。**UX-065**：新增 `dsh.novel.theme.v1`（{id} 取 mozhi/qingjian/yehang 三值之一，主题选择即时持久化；缺失/坏档/隐私模式降级为默认墨纸；不写宿主 settings/API）。**S2 R2（UX-064）**：旧 `dsh.novel.split.v1`（像素 leftW/chatW/chapterW/midH/chatSide）与 `dsh.novel.drawer.v1` 不再读写——唯一布局键 = `dsh.novel.studio.v2`（四布尔模型 + S3 唯一像素字段 `panelHeight`〔可选〕：持久化 railCollapsed/drawerOpen/panelOpen/panelHeight〔number|null，缺失/坏值/非有限/越界→null 回落默认 clamp；不读旧 split.v1/midH〕；focus 不落盘）；首次运行经 `migrateStudioV1()` 一次性迁移 `split.v1.leftCollapsed` 与 `drawer.v1.open` 并立即落盘 v2（不静默丢失用户折叠/抽屉态），旧键此后只读面为零。**UX-066**：新增 `dsh.novel.typography.v1`（只存 `{font,size}`——font ∈ serif/sans/kai/system、size ∈ 15/16/17/18；缺失/坏档/隐私模式降级为默认 `{font:"serif",size:16}`；不写宿主 settings/API，不改 UI chrome）。**P-10 口径（REVIEW-UX-065-R1 P3-2）**：`data-nv-theme` 为插件自有 HTML 根属性、仅由本插件自有 `:root[data-nv-theme]` CSS 消费，非宿主 API/region 字面量、不入 `regionLiterals` 对账面，故不登记不构成 P-10 违例；**UX-066 同口径**：`data-nv-font` / `data-nv-fs` 同为插件自有根属性、仅由本插件自有 `:root[data-nv-font]` / `:root[data-nv-fs]` CSS 消费（字体栈 `--nv-kai` / `--nv-system` 为插件自持令牌，非 `--dsw-*` 覆盖、非宿主 DOM 选择器），故不登记 `regionLiterals` 不构成 P-10 违例。行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本；本项非范围形态，不入 ⑫b 范围条目计数）' },
    { face: 3, item: '3.8', kind: 'dom-selector', symbol: "findSidebarEl() 侧栏探测：document.querySelector('[data-slot=\"sidebar\"]') 槽位锚点的首个元素子节点优先（0.3.0 稳定钩子）→ 抽屉挂载点向上找 aside/nav + 类名正则 → document.querySelector('aside, nav, [class*=\"SidebarRoot\"], [class*=\"sidebar\"]') 兜底；命中来源经 reportAnchor('sidebar') 输出", file: 'lib/client.js', line: 'L4144-L4175', necessity: 'required', incident: 'RISK-003 + COMPAT-031', note: 'REVIEW-COMPAT-002-R1 F1 补录（§3 底稿未列、面 3 分布 7→8）：宿主侧栏类名/结构变更时契约面原为零信号；dsh-worktable 同款 findSidebar 约定；返回 null → 几何回退 left=280 默认值且不监听侧栏尺寸（降级无白屏）。**COMPAT-031（宿主 0.3.0，稳定性硬化而非修复已确证症状）**：侧栏根类名已哈希化（实测 `wtg9ga_root`），`aside` 与 `[class*=SidebarRoot]` 已落空；旧兜底之所以仍可用，是**偶然**命中布局包的 `.sidebarCol`（CSS Modules 映射 `mP3x-q_sidebarCol`，含子串 `sidebar`），它是侧栏列容器、文档序先于其内 `<nav>` 面板列表。改走宿主槽位锚点后不再依赖哈希类名子串，且命中来源可观测。行号重基（COMPAT-005；行号以本项 `line` 字段为唯一事实源，note 不内嵌副本）' },

    // ── 面 4 — 安装与注册机制面（7 项；含 BUG-011 补录 4.7）──
    { face: 4, item: '4.1', kind: 'install-detection', symbol: 'profiles/<Profile>/package.json 存在 = dsh ≥0.1.5 新布局（安装通道分流特征检测）', file: ['install.ps1', 'install.sh'], line: 'L156-158 / L72-81', necessity: 'required', incident: 'BUG-006', note: 'BUG-006 修复引入；隔离演练双布局+变体+降级（EVD-081）。**COMPAT-009 单点清单**：两脚本头部的「宿主布局契约」块（固定标记行 `host-contract:v1`）逐条登记本特征名等约定，由 probe-face ⑧ 在 sanity 内与契约对账（防「脚本知识 vs 契约声明」静默漂移）；行号以本项 `line` 字段为唯一事实源。**行号重基（COMPAT-015）**：两脚本头部各插入 13 行注释（纯注释、无可执行语句）⇒ face 4/5 两处行段 +13' },
    { face: 4, item: '4.2', kind: 'install-link', symbol: 'junction/symlink 接入（新=profile 私有 node_modules；旧=全局；失败回退拷贝）', file: ['install.ps1', 'install.sh'], line: 'L221-272 / L147-164', necessity: 'required', incident: 'BUG-006', note: '幂等二跑字节级零漂移（EVD-081）。**COMPAT-009**：接入通道名（junction/symlink）登记于两脚本头部契约块 [4.2] 并与本项 symbol 对账（probe-face ⑧）；行号重基 +13（COMPAT-015）' },
    { face: 4, item: '4.3', kind: 'install-register', symbol: 'profile package.json dependencies.dsh-novel-writing=file:<src> + dsh.profile.bundles 追加（幂等三分支）', file: ['install.ps1', 'install.sh'], line: 'L273-333 / L165-276', necessity: 'required', incident: 'BUG-006', note: 'PS 5.1 自研 JSON 序列化器（L69-121：ConvertTo-JsonText / ConvertTo-JsonIndented / Add-PropertyBefore）；sh 端 node -e→python3→降级三档；三套注册实现维护成本 P2-4。**COMPAT-009**：注册通道名（dependencies.dsh-novel-writing + dsh.profile.bundles）登记于两脚本头部契约块 [4.3] 并逐段对账本项 symbol（probe-face ⑧）；行号重基 +13（COMPAT-015，含 note 内序列化器行段）' },
    { face: 4, item: '4.4', kind: 'install-register', symbol: 'cordis.patch.yml insert 行兜底（[] 空根/已有 insert 块/无 insert 三形态）+ 仓库自带 cordis.patch.yml dual-face 行声明', file: ['install.ps1', 'install.sh', 'cordis.patch.yml'], line: 'L334-478 / L277-360 / L24-225', necessity: 'required', incident: 'BUG-006', note: '注册兜底双保险（EVD-080 实证 B 路径独立有效）。**COMPAT-009**：兜底注册通道名（cordis.patch.yml）登记于两脚本头部契约块 [4.4] 并与本项 symbol 对账（probe-face ⑧）；行号重基 +13（COMPAT-015）' },
    { face: 4, item: '4.5', kind: 'install-preset', symbol: '$DSH_HOME/.agent-presets/novel-writing/ 预设同步 + settings.yaml 默认节写入 + 服务端 ensurePreset（.dsh-bundle-version 标记 + staging 原子换入）', file: ['install.ps1', 'install.sh', 'lib/index.js'], line: 'L479-545 / L361-418 / L195-226', necessity: 'required', incident: 'BUG-006（间接）', note: 'BUG-006 间接触发（EVD-080：宿主 router 掉线致 settings.yaml agent-presets.default 失效——环境侧连锁）；F9 行段合并来源：§3 原分段 install.ps1 L319-329 + L331-352 → 本行 L319-352、install.sh L220-229 + L231-245 → L220-245（中间行属同段功能，非新增落点）、第三段 = lib/index.js ensurePreset（COMPAT-004 后 L163-189，原 L157-184；其中预设根路径构造已移至 lib/host-boundary.js presetRoot/presetDir L98/L103）。行号重基 +13（COMPAT-015：两脚本头部插入 13 行纯注释）' },
    { face: 4, item: '4.6', kind: 'manifest-field', symbol: 'package.json dsh 专有字段（dsh.bundle.patch=./cordis.patch.yml、dsh.client.platform=web、dsh.client.inject=[dsh-client-ui-settings, dsh-client-locale, dsh-api-remotes]）', file: ['package.json'], line: 'L17-29', necessity: 'required', incident: 'BUG-004', note: 'BUG-004 修正过：移除不存在的 dsh-client-runtime；CI 结构检查（ci.yml `sanity` 的包结构检查步骤——不内嵌行号，见 1.1 的 B-N2 口径）。**范围口径**：本项为 JSON 根级构造（`"dsh": {` 起、L29 闭合），首行即构造键行 ⇒ 由 COMPAT-014 C-F-4 判据⑥（范围首行构造闭合行 ≤ 止）持续约束。**⑤b 对本项的覆盖为偶然且不完整（COMPAT-014 实测订正 REVIEW-COMPAT-013-R1 F-4 的静态推演）**：F-4 称「键名 `dsh` 落在 COMMON_WORDS 内被剔除 ⇒ 无候选 ⇒ ⑤b 无 opener」，实测 ⑤b 经裸词候选 `client` 命中内层 `"client": {`（L21）——故止改 L21 时 ⑤b 亦红；但**止改 L28**（外层 `"dsh": {` 缺自身闭合行、内层仍闭合）时 ⑤b **green** 而判据⑥ 红（三例实测表见 CHANGELOG COMPAT-014）' },
    // BUG-011 补录（REVIEW-BUG-011-R1 P0-1 + P1-3）：0.2.0 声明代探测 = 解析**实际 dsh 安装根**
    // （dsh 可执行文件位置 → npm 全局根）后判其闭包是否含 @deepseek-ai/dsh-agent-preset。
    // 与两脚本头部 `[4.7]` 约定项 + probe-face ⑧ golden 对账（原两脚本已写 [4.7] 而契约缺项 ⇒ CI 确定红）。
    { face: 4, item: '4.7', kind: 'install-detection', symbol: '0.2.0 声明代探测 = @deepseek-ai/dsh-agent-preset（安装根闭包含该包 ⇒ decl；缺失 ⇒ legacy；定位不到安装根 ⇒ unknown 按 fail-safe 不插 insert）', file: ['install.ps1', 'install.sh'], line: 'L160-219 / L84-146', necessity: 'required', incident: 'BUG-011', note: '**REVIEW-BUG-011-R1 P0-1/P1-5 返工**：①补契约条目——两脚本头部已写 `[4.7]`、probe-face golden 已含 4.7，而契约缺项 ⇒ CI sanity 的 probe-face ⑧ 确定红（本项即红→绿的对账面）；②**回退方向修正**：原「探测失败 ⇒ 保守走 0.1.x」在 0.2.x 宿主上会重新写 insert + settings.yaml ⇒ 制造 RISK-011③ 的双层同 id fatal。现为**三态 + fail-safe**：decl / legacy / unknown；unknown 时**不插行、不写 settings、不同步预设目录、也不撤除**（撤除在 0.1.x 上会摘掉宿主行），并提示用 `-HostGeneration` / `--host-generation` 显式指定代系。探测源扩为「dsh 可执行文件位置 → npm 全局根」多候选（覆盖 npm/pnpm/yarn 全局、非 npm 前缀、源码 checkout），声明代优先于先见的旧根。行段 = 两脚本的代系探测块（含安装根解析函数与三态分流）' },

    // ── 面 5 — 预设与 manifest 面（7 项；含 BUG-007 补录 5.6、BUG-011 补录 5.7）──
    { face: 5, item: '5.1', kind: 'preset-manifest', symbol: 'preset.yml name=小说写作工作流 / description（宿主预设选择器消费的清单格式）', file: 'agent-presets/novel-writing/preset.yml', line: 'L1-2', necessity: 'required', note: 'validate-preset 29 项（ci.yml `sanity` 的 validate-preset 步骤）' },
    { face: 5, item: '5.2', kind: 'preset-packages', symbol: 'agent.cordis.yml 16+ 宿主包行（dsh-persona / dsh-agent-instructions / dsh-tool-bash·pwsh·fs·fs-search·jobs / dsh-skill-filesystem / dsh-tool-skill / dsh-tool-goal / dsh-plan-mode / dsh-compaction×3 / dsh-tool-subagent ×4 / dsh-tool-subagent-control ×2（主包行 + 0.1.x legacy-only 子路径行 @deepseek-ai/dsh-tool-subagent-control/list-agents——0.2.2 起该子路径从 exports 移除，0.2.x 源 MUST 0 行，GENERATION_DROPPED 看护）/ dsh-workflow-worker-thread〔0.1.x 通道；0.2.0 对应行 = dsh-workflow-ptc，见 5.7〕/ dsh-tool-workflow / dsh-tool-ralph / dsh-tool-ask-user / dsh-tool-todo / dsh-tool-web）', file: 'agent-presets/novel-writing/agent.cordis.yml', line: 'L16-226', necessity: 'required', note: 'AGENT-PLANE 组合（预设=宿主包组合，本质依赖）；可选依赖设计良好（L88-89 tool-novel 未装静默）；包行名稳定性 TP-2 同类待验证。**BUG-011 代系对照（REVIEW-BUG-011-R1 P1-3）**：0.2.0 声明代的对应行 = `@deepseek-ai/dsh-workflow-ptc`（`cordis.patch.yml` 声明行内，登记于 5.7）；本文件仍写 `workflow-worker-thread` = 0.1.x 通道的**正确**行为（两代行集经 smoke B2 双源断言等价、白名单差异恰为 worker-thread↔ptc）——故本项 symbol 保留 worker-thread 并加代际注记，不替换为 ptc（替换会使 0.1.x 通道陈述失真）。**COMPAT-020（0.2.2-rc.1 预设加载热修）**：0.2.2 的 `@deepseek-ai/dsh-tool-subagent-control` package.json exports 移除了 `./list-agents` 子路径，`list_agents` 改由主包 lib/index.js（registerListAgents）注册 ⇒ 0.2.x 源仍声明该 legacy 子路径行时，宿主预设 register 期抛 ERR_PACKAGE_PATH_NOT_EXPORTED、整棵「小说写作工作流」预设加载失败（桌面端红字「加载失败」）。热修：0.2.x 源 `cordis.patch.yml` 删除该行（仅保留主包行）；本文件（0.1.x 真源）保留该行——0.1.x 须靠它获得 list_agents。两源方向差异由 GENERATION_DROPPED 披露 + 双源硬不变量机检（本文件恰 1 行且 config 空 / patch 恰 0 行 / patch 主包行在场；preset-schema-face dual 与 smoke B2 双保险）。**代际限制（如实披露）**：0.2.0/0.2.1 的 bundle patch 为静态声明，无法按宿主版本分流 ⇒ 该两代预设可加载但独立 list_agents 工具不可用（其主包尚未注册 `list_agents`），0.2.2+ 由主包提供；根治（代际分流）见 COMPAT-021' },
    { face: 5, item: '5.3', kind: 'preset-yaml-eval', symbol: "!!js 表达式（process.platform / process.getBuiltinModule('node:url')——cordis YAML 求值约定，平台分流/skill 目录解析）", file: 'agent-presets/novel-writing/agent.cordis.yml', line: 'L58 / L62 / L87', necessity: 'required' },
    { face: 5, item: '5.4', kind: 'preset-skill-dirs', symbol: 'skill-filesystem customSkillDirs + baseUrl 相对解析（26+ SKILL 目录加载约定）', file: 'agent-presets/novel-writing/agent.cordis.yml', line: 'L77-81', necessity: 'required', note: 'validate-preset + CI skills≥25 检查（ci.yml `sanity` 的包结构检查步骤）' },
    { face: 5, item: '5.5', kind: 'preset-location', symbol: '$DSH_HOME/.agent-presets/<preset-id>/ 预设目录约定（install 同步 + index.js ensurePreset 双端落地）', file: ['install.ps1', 'install.sh', 'lib/index.js'], line: 'L479-497 / L361-380 / L195-226', necessity: 'required', incident: 'BUG-006（环境连锁，见 4.5）', note: '版本标记幂等；F9 来源注记：本行段为 §3 原始分段（仅预设目录同步子面），4.5 因含 settings.yaml 默认节写入而合并为 L319-352 / L220-245——两者并列非重复计数；COMPAT-004 后 lib/index.js 段 = ensurePreset L163-189（原 L157-184），目录路径构造在 lib/host-boundary.js presetRoot/presetDir L98/L103。**COMPAT-009**：预设目录约定（.agent-presets/<preset-id>/）登记于两脚本头部契约块 [5.5] 并与本项 symbol 对账（probe-face ⑧）；行号重基 +13（COMPAT-015）' },
    // BUG-007（2026-09-13）：宿主 @deepseek-ai/dsh-persona 0.1.5-rc.2 把 Config 收紧为 `prefix` 必填，
    // 本仓 persona 行仍写 `text` ⇒ 该行 config 校验失败 ⇒ **整棵预设挂载被否决**（用户两条消费路径同时失败：
    // 工作台「继续工作流／绑定新会话」（agentPresets.select / resume）与宿主预设切换器（读同一份
    // $DSH_HOME/.agent-presets/novel-writing/agent.cordis.yml 后 apply loader entry））。本项把「本行使用的
    // config 键集」登记为宿主耦合字面量（P-10：新增/变更宿主耦合字面量 MUST 入册 + smoke 对账）。
    { face: 5, item: '5.6', kind: 'preset-row-config', symbol: '@deepseek-ai/dsh-persona 行 config 键契约：keys = prefix / suffix / complete / includeRuntimeContext；requiredKeys = prefix（人设正文，渲染为 deployment:persona-prefix 段）；本仓只写 prefix（complete 缺省 = false，人设作为一段参与组装）', file: 'agent-presets/novel-writing/agent.cordis.yml', line: 'L16', necessity: 'required', incident: 'BUG-007', note: '权威判定 = test/fixtures/host-surfaces/preset-schema-face.mjs（用**已装** dsh 插件自身 Config + 解析出的 cordis resolveConfig 逐行核对，零 schema 复制；Check 28v 同源思路），接入 test/validate-preset.mjs 第 4 段（三态 PASS/FAIL/NOT_RUN）与 CI（validate-preset 步骤）。**键集权威来源（只读实测 2026-09-13）**：@deepseek-ai/dsh-persona@0.1.5-rc.2 lib/index.js L23-28（Config = z.object({ prefix: required, suffix: default "", complete: default false, includeRuntimeContext: default true })）+ lib/types/index.d.ts L24-40（prefix = 渲染 deployment:persona-prefix 段；complete = 令 prefix 成为完整 system prompt）。`complete` 取值依据 = schema 默认 false + 同族先例（治理插件 agent-presets/governance/agent.cordis.yml.template L45-48 只写 prefix）。契约本项只登记**本行使用的键集**（不是 schema 副本）——smoke 以「组合文件提取的键集 ⊆/≡ 本项 keys」双向对账（离线可跑，宿主平面缺席的 CI 亦有效）；宿主若再改键名，preset-schema-face 的 CONFIG_INVALID 与 smoke 键集对账分别在本机/CI 报红' },

    // BUG-011 补录（REVIEW-BUG-011-R1 P1-3）：0.2.0 官方预设注册机制 = bundle patch 内
    // `@deepseek-ai/dsh-agent-preset` 声明行（替代 0.1.x 的 `.agent-presets/<id>/` 目录机制）。
    { face: 5, item: '5.7', kind: 'preset-manifest', symbol: "cordis.patch.yml 的 preset-novel-writing 声明行（name: '@deepseek-ai/dsh-agent-preset'；config = id / name / description / order / plugins[]；0.2.0 官方预设注册机制，替代 .agent-presets 目录机制）+ 声明行内 0.2.0 代际行（@deepseek-ai/dsh-workflow-ptc）", file: 'cordis.patch.yml', line: 'L28-35', necessity: 'required', incident: 'BUG-011', note: '宿主机制实读（REVIEW-BUG-011-R1 §3②）：dsh-agent-preset@0.2.0-rc.2 与 0.2.1-rc.2 的 lib/index.js 逐字节相同，Config = id/name/description/order/plugins（`plugins: z.array(z.any()).required()`）；registry `mountPreset()` 以 `record.context.baseUrl` 为子行解析基（= profile 目录，故 plugins 内 skills 相对路径 `node_modules/dsh-novel-writing/agent-presets/novel-writing/skills/` 与 junction/pnpm 两种安装通道一致）。行段 = 声明行头部（`- id: preset-novel-writing` / name / config 键 / plugins 起始），plugins[] 行集本体与 5.2 双源等价性由 smoke B2 断言承担。**宿主侧前提（P2-11 观察项，如实登记不告警）**：声明行依赖宿主 `agentPresets` 服务（0.2.x web profile 由 `@deepseek-ai/dsh-web-app/cordis.patch.yml` 提供 registry 行）；若宿主移除该行，本声明行会 pending（预设选择器无此项）而插件无告警——仅宿主自身 waiting-for-services 审计可见。**COMPAT-020**：声明行 plugins[] 亦遵循 GENERATION_DROPPED——0.2.x 源 MUST 0 行 legacy-only list-agents（保留主包 `@deepseek-ai/dsh-tool-subagent-control` 行，0.2.2+ 由它注册 `list_agents`；残留子路径行 = ERR_PACKAGE_PATH_NOT_EXPORTED 整棵加载失败）；0.1.x 源 agent.cordis.yml 恰 1 行（见 5.2）；双源方向差异由 smoke B2 硬不变量机检' },

    // ── 面 6 — 版本与环境面（5 项）──
    { face: 6, item: '6.1', kind: 'version-policy', symbol: 'peerDependencies 全 *（cordis / schemastery / dsh-settings / dsh-home-paths / dsh-tools）', file: 'package.json', line: 'L41-47', necessity: 'improvable', note: '**BUG-011 重基**：js-yaml 运行时依赖（legacy settings 迁移面）入 dependencies 块 ⇒ peerDependencies 构造整体下移 2 行，真值 L41-47（L41 构造键行起、L47 闭合；L48 根闭合）。* = 不设限=不设防（无下限=隐式信任任意未来版本）；junction 共享 profile node_modules 保证闭包内一致；CI 依赖架构守卫（ci.yml `sanity` 的依赖架构守卫步骤——不内嵌行号，见 1.1 的 B-N2 口径）；四次事故都在 * 口径下发生。**范围修正（COMPAT-013 F-1，只读 package.json 逐行实读）**：原 `L38-44` 起点为**无关兄弟键** `"dependencies": {},`(L38)、终点漏构造闭合行 `}`(L45) ⇒ 真值 **L39-45**（L39 `"peerDependencies": {` 起、L45 `}` 闭合；L46 `}` 为根对象）。该形态原为 F5d ①②③④ 四项判据共同盲区（②只看范围内是否有候选命中、③不覆盖面 6、④终点非点号调用起行 ⇒ 真空），现由判据⑤b（对象构造块闭合行 ≤ 止）与判据⑥（首行构造闭合，C-F-4）双重持续约束' },
    { face: 6, item: '6.2', kind: 'version-policy', symbol: 'engines.node>=20（运行时下限）', file: 'package.json', line: 'L8-10', necessity: 'required', note: '无 enforcement（npm warn 级）' },
    { face: 6, item: '6.3', kind: 'version-matrix', symbol: '隐式支持版本矩阵：0.1.x 旧表面（connection.api 回退）+ 0.1.2-rc.1（remote.*）+ 0.1.5-rc.1（profile 布局）——双表面×双布局', file: null, line: null, necessity: 'improvable', incident: 'BUG-003/004/005/006', note: '矩阵未显式声明（README 未列）；旧表面支持是隐式承诺——DEC-025 轴③ 落地后由本契约承载显式化' },
    { face: 6, item: '6.4', kind: 'ci-mock', symbol: 'CI 宿主替身表面（cordis Service mock / dsh-settings mock / dsh-home-paths mock / dsh-tools mock + schemastery 真包）', file: '.github/workflows/ci.yml', line: 'L105-146', necessity: 'adapted-drift', incident: 'BUG-003（温床）', note: '§3 记录时 dsh-settings mock 仍导出已删除的 settingsNamespace（≠ 真实 0.1.5-rc.2 导出面）——该漂移已由 COMPAT-010 修正（CHANGELOG [Unreleased]）；对账以 ci.yml 实状为准；COMPAT-003 起 sanity 新增 mock 面钉步骤（ci.yml `sanity` 的 mock 面钉步骤，静态面）与 smoke 动态 import 双法互证（见 hostSurface.ciMock）。**行段重基（COMPAT-014）**：`L77-113` → **`L96-137`**（本批 A-F1/A-F2 在 sanity 头与步骤面插入约 19 行 ⇒ host-logic 段整体位移；新行段 = mock 注释块起至 dsh-tools 包壳 printf 止，覆盖 4/4 mock 定义 + schemastery 真包安装）；**再重基（COMPAT-015）**：sanity 步骤面新增 probe-host 语法检查与离线自检步骤 ⇒ `L96-137` → **`L105-146`**（+9）' },
    { face: 6, item: '6.5', kind: 'env-fact', symbol: '宿主升级通道：npx @deepseek-ai/dsh → npm latest（rc 版直接打 latest tag；0.1.2-rc.1→0.1.5-rc.1 跳变实证 EVD-080；npx 缓存 per-闭包）', file: null, line: null, necessity: 'awareness', incident: 'BUG-006（触发路径）', note: '插件无法控制宿主何时升级——升级不可预测' },
    // COMPAT-024 补录（P-10）：宿主**平面识别**面——桌面运行时把宿主包放在 `resources/app.asar` 内，
    // 磁盘上没有对应 node_modules；只探 profile/安装锚点会把「用户实际在跑的桌面宿主」判成未运行的
    // npm 全局 CLI（本机实测：桌面 0.2.2-rc.5 vs npm 全局 0.2.1-rc.2 ⇒ 代际 decl-0.2.2 被降级成
    // decl-0.2.1，`listAgents='main-package'`/`failurePolicy='fail'` 静默退化为 `unavailable`/`degrade`）。
    // 环境事实与归档字面量的**机检对账面** = regionLiterals.hostPlane（smoke 双向 ⊆），本项只做依赖清点。
    { face: 6, item: '6.6', kind: 'version-policy', symbol: '宿主平面识别与 hostProtocolVersion 观测：DSH_INSTALL_DIR / DSH_DESKTOP_APP_DIR / DSH_HARNESS_NODE_MODULES / DSH_PROFILE_DIR / DSH_HOME / DSH_NODE_EXECUTABLE 环境事实 + resources/app.asar 只读解析（content_base = 8+payload_size）+ desktop-runtime.json 的 release.hostProtocolVersion', file: 'lib/host-compat/plane-resolver.mjs', line: null, necessity: 'awareness', incident: 'COMPAT-024', note: '**P-08 移植**（非自造）：算法与契约事实移植自治理插件 v0.99.0 的 `infra/dsh_asar.py` + `infra/dsh_plane.py`（FEAT-113 S1 §3.2/§3.3/§3.4），契约事实源 = 其 `adapters/dsh/host-contract.json` → `host.planes`（precedence / asar.header / content_base / runtime_rel / entry_count_cap / process_probe.max_ancestors）。**为什么是 awareness 而非 required**（RISK-C12）：`hostProtocolVersion` 本轮只作**观测字段**（报告披露），不据此做 fail 判定——宿主协议版本语义尚未经实测校准，先登记认知、不设门禁；待证据齐备再评估升级为 required。**平面语义**：一个 plane = 一种可执行宿主安装形态（desktop-asar / profile-resolve / install-anchor / path-shim / fixture）；显式点不可用 ⇒ PLANE_UNUSABLE 且不落到后续源；隐式源无可识别 ⇒ 跳过并如实标 unavailable（process-ancestor 的 `process.ppid` 链在 Node 侧无镜像路径 API，只采信 `process.execPath`/`DSH_NODE_EXECUTABLE`，不伪造）。**交叉校验**：同机多平面代际不同 ⇒ PLANE_MISMATCH 显式报告（本机实况：desktop decl-0.2.2 × npm 全局 decl-0.2.1），非 strict 只披露、strict 升红（STRICT_PLANE_MISMATCH）。**只读纪律**：不解包、不写宿主目录、不 spawn 宿主进程。' },
  ],

  // regionLiterals —— 可机检字面量对账面（smoke 双向 ⊆：源码提取面 ≡ 本清单，任一侧增删必红）。
  // 提取口径（REVIEW-COMPAT-002-R1 F8 登记项——口径本身即契约自述，避免「提取面比宣称窄」的静默盲区）：
  //   ① 仅**单引号**字面量入册（双引号/模板串/变量拼接的选择器不在提取面内——新增时 MUST 手动入册并补对账断言）；
  //   ② DOM selector 仅取 querySelector(All) 的**首个单引号实参**（closest / getElementById / matches 均不在面内）；
  //   ③ 自有前缀 `.nv-` 一律排除（插件自有 DOM，非宿主耦合）；
  //   ④ CSS 令牌族 = `--dsw-alias-*` + `--dsw-shadow-*` + `--dsw-specific-*`（其余宿主令牌族未入册；F2 修订 alias+shadow=13 项；S2 R2 追加 specific-input-major 与 state-business-primary = 17 项）；
  //   ⑤ 提取前先剥注释（codeOnly）——注释中的字面量不算代码级依赖。
  regionLiterals: {
    file: 'lib/client.js',
    slotNames: ['settings.section', 'sidebar.footer.action', 'shell.overlay'],
    serviceNames: {
      // COMPAT-004 A3：inject 只列**硬依赖**（slots）；connection/locale 已降为可选探测 → 提取面落入 ctxGet
      //（提取口径 = 源码 `ctx.get('名')` 字面目标，probeService 包装内同口径；见 2.3 与 smoke ⑥⑦ 双向对账）。
      inject: ['slots'],
      // UX-064 S2：+layout（可选宿主布局服务；仅 toggleSidebar 存在时渲染「沉浸」入口）
      ctxGet: ['connection', 'locale', 'sessions', 'layout'],
      svcDomains: ['remote.settings', 'remote.session', 'remote.workspace', 'workspaces', 'remote.directoryPicker', 'remote.agentPresets'],
      events: ['internal/service'],
    },
    // UX-061 P0 令牌桥：宿主 0.2.1-rc.2 主题包声明集实测 107 项；本仓经 --nv-* 语义层
    // 单点映射以下 15 个**真实存在**的令牌（原 6 个幽灵令牌已移除：fill-l1 / state-accent-primary /
    // state-success / state-warning / state-danger / bg-elevated —— 宿主无此声明，138 调用点曾静默回落）。
    cssTokens: [
      '--dsw-alias-bg-base',
      '--dsw-alias-bg-layer-1',
      '--dsw-alias-bg-overlay',
      '--dsw-alias-border-l1',
      '--dsw-alias-border-l2',
      '--dsw-alias-brand-primary',
      '--dsw-alias-interactive-bg-hover',
      '--dsw-alias-label-primary',
      '--dsw-alias-label-primary-foreground',
      '--dsw-alias-label-secondary',
      '--dsw-alias-label-tertiary',
      '--dsw-alias-state-error-primary',
      '--dsw-alias-state-success-primary',
      '--dsw-alias-state-warn-primary',
      // S2 R2：抽屉子树作用域重映射——宿主原生 hero 卡背景（specific-input-major）与发送钮/徽章
      // 的宿主蓝强调（state-business-primary）
      '--dsw-specific-input-major',
      '--dsw-alias-state-business-primary',
      '--dsw-shadow-lv2',
    ],
    // COMPAT-031（宿主 0.3.0 结构变更）：新增三个稳定槽位钩子——`[data-conversation-content]`
    // （会话内容根：真实布局盒 `.body`，`position:relative;display:flex;flex:1`；0.3.0 起
    // `root.children[1]` 是 `display:contents` 的工厂锚点，对锚点写几何属性零效果）、
    // `[data-slot="conversation.session"]`（视图区槽位锚点，其首子为其真实盒）、
    // `[data-slot="sidebar"]`（侧栏槽位锚点：0.3.0 侧栏根类名已哈希化，`aside/nav` 全落空）。
    // 三个都属于「宿主改了插件静默失效」类型，必须入册才有信号。
    domSelectors: ['[data-phase]', '.ta_splitClose', '[data-conversation-header-leading]', '[data-conversation-content]', '[data-slot="conversation.session"]', '[data-slot="sidebar"]', 'header', 'aside, nav, [class*="SidebarRoot"], [class*="sidebar"]'],
    // COMPAT-031（P-10，R2 P1-2）：**接缝属性前缀**——宿主槽位锚点一律带 `data-slot` 前缀的属性
    // （`data-slot` / `data-slot-factory` / `data-slot-factory-children` / `data-slot-children` 等）。
    // 这是 `isContentsBox()` 的**第一道判据**（不依赖 CSS 计算值，layout-neutral 手法换成 inline/span 也仍然有效）。
    // 提取口径：源码 `startsWith('data-slot')` 与 `hasAttribute('<data-* 非自有前缀>')` 字面量去重集合，
    // 双向 ⊆（smoke ③）。宿主改属性名 ⇒ 守卫静默失效，故必须入册。
    domAttributes: ['data-slot'],
    // BUG-016（P-10）：`header` 的消费范围已收敛——**只扫会话根内**（`root.querySelectorAll('header')`），
    // 且弹窗/浮层内的 header 经 overlayGuard 排除。原先对 `document.querySelectorAll('header')` 的
    // 全文档扫描已删除：宿主「向用户提问」弹窗自带的标题栏 <header>（真机实测 top 470/bottom 514）
    // 会被采信为对话页眉 ⇒ 工作台顶边被推到窗口中部，稿纸正文区压成 0 高、页码算出 1 / 469。
    // 该字面量仍在 domSelectors 内（消费方仍在），但作用域不再是全文档——提取口径以本条为准。
    headerScope: { consumer: 'hostHeaderBottom', scanRoot: 'conversationRoot', overlayExcluded: true, documentWideScan: false },
    // 弹窗/浮层容器选择器族（BUG-016 新增）：其内的 <header> 是弹窗标题栏，不得当作对话页眉。
    overlayScopes: ['[role=dialog]', '[role=alertdialog]', '[role=menu]', '[role=listbox]', '[aria-modal=true]', 'dialog'],
    // UX-063 P0-a（P-10）：宿主对话窗**操纵面**机检对账面——viewArea.style 写入的 15 个 CSS 属性
    // （规格 §1A 12 项，margin 拆四边 = 15）。提取口径：源码 `viewArea.style.<prop> =`（含
    // `this.viewArea.style.`）去重集合，**双向 ⊆** 对账（smoke ⑫；任一侧增删必红）。
    // 语义：快照/恢复（snapshotViewArea/restoreViewArea）与抽屉 chrome（applyDrawer）共同写面；
    // 宿主若改变这些属性的默认内联值（或被其它插件同时写），恢复保证的事实源仍以快照为准。
    viewAreaProps: ['position', 'top', 'right', 'left', 'bottom', 'width', 'height', 'marginLeft', 'marginRight', 'marginTop', 'marginBottom', 'zIndex', 'boxShadow', 'borderLeft', 'background', 'overflow', 'minHeight', 'maxHeight'],
    // UX-067（P-10）：viewArea 内联设置的宿主令牌（宿主原生会话子树继承；与 18 几何属性同生命周期）。
    // 提取口径：源码 `VIEW_AREA_TOKEN_PROPS` 常数显式数组（smoke 双向 ⊆）；不是 --dsw-* 的全局覆盖，
    // 只作用于抽屉 viewArea 子树，关闭/切书/关台/Esc/刷新五路径 removeProperty（或写回宿主原内联值）。
    viewAreaCustomProps: [
      '--dsw-alias-bg-base',
      '--dsw-alias-bg-layer-1',
      '--dsw-alias-bg-overlay',
      '--dsw-alias-label-primary',
      '--dsw-alias-label-secondary',
      '--dsw-alias-label-tertiary',
      '--dsw-alias-border-l1',
      '--dsw-alias-border-l2',
      '--dsw-alias-brand-primary',
      '--dsw-alias-state-business-primary',
      '--dsw-specific-input-major',
    ],
    // UX-064 S2（P-10）：**可选**宿主布局服务方法——只有 ctx.get('layout') 返回带该方法的对象时，
    // 顶栏「沉浸」入口才渲染；缺席/形状不符 ⇒ 不渲染（绝不伪造宿主侧栏折叠）。smoke 双向 ⊆ 对账。
    optionalHostMethods: { layout: ['toggleSidebar'] },
    // UX-067 R7：原 conversationHooks（data-conversation-content/region/header-leading + data-composer-seat
    // 的 CSS 消费面）已随全局抽屉选择器一并删除。目前仍被产品代码消费的宿主钩子只有
    // [data-conversation-header-leading]（JS 量算宿主页眉下缘），已登记在 domSelectors；不再保留
    // 无消费方的 CSS 钩子清单（P-10 只登记真实存在的耦合面）。
    //
    // COMPAT-024（P-10）：**宿主平面识别的环境事实与归档字面量**对账面（与上面 client.js 的
    // DOM/令牌提取面互不重叠：不同文件、不同判据、不同 smoke 断言）。
    // 提取口径：源码 `PLANE_ENV` / `ASAR_FACTS` / `INSTALL_ANCHOR_REL` 常数与 `DSH_*` 单引号字面量
    // （smoke 双向 ⊆：源码出现的 DSH_* 必须全在本清单，清单内的必须全在源码出现）。
    // 语义：这些是**宿主注入/宿主布局**事实，不是插件自有约定——宿主改名即插件平面识别失效。
    hostPlane: {
      file: 'lib/host-compat/plane-resolver.mjs',
      // 环境变量：**哪些由桌面宿主注入 / 哪些需外部显式设置**（COMPAT-024 R1 P2-2 按实测订正）。
      //   本机实测桌面宿主向子进程注入 **3 个**：`DSH_INSTALL_DIR` / `DSH_PROFILE_DIR` / `DSH_NODE_EXECUTABLE`
      //     （宿主另设 `DSH_HOME` / `DSH_PROFILE` / `DSH_SESSION_ID` / `DSH_SHELL` / `DSH_WEB_URL`，非本模块消费面）；
      //   契约事实但**本机未观测到注入**的 2 个：`DSH_DESKTOP_APP_DIR`（`host.planes.env.desktop_app_dir`）/
      //     `DSH_HARNESS_NODE_MODULES`（`host.install.env_overrides.node_modules`）——需外部显式设置才生效，
      //     本模块按「设了但不可用 ⇒ PLANE_UNUSABLE」处理，未设置则静默跳过（隐式源语义）；
      //   `DSH_HOME` 是宿主 home 变量（契约 `host.env.home_var`），空串 = 未设（trimmed-empty-means-unset）。
      //   取证口径：全 asar（209MB）字符串扫描 `DSH_DESKTOP_APP_DIR` 0 次 / `DSH_HARNESS_NODE_MODULES` 0 次，
      //     而 `DSH_INSTALL_DIR` 25 次 / `DSH_NODE_EXECUTABLE` 20 次 / `DSH_PROFILE_DIR` 19 次。
      envVars: ['DSH_INSTALL_DIR', 'DSH_DESKTOP_APP_DIR', 'DSH_HARNESS_NODE_MODULES', 'DSH_PROFILE_DIR', 'DSH_HOME', 'DSH_NODE_EXECUTABLE'],
      // 桌面安装布局（契约 host.planes.asar.runtime_rel 的首段 = resources 目录名）
      asarRel: 'resources/app.asar',
      runtimeRel: 'resources/runtime/versions.json',
    // 归档内的运行时事实清单（本机实测 /dsh/desktop-runtime.json：release.hostProtocolVersion）。
    // 注意：此处**不记录协议号取值**——它会随宿主升级而变（0.2.2-rc.5 = 4，0.3.0-rc.2 = 5），
    // 写进契约就会变成「文档说 4、实跑 5」的静默不一致。契约只声明**字段路径**与**下界判据**，
    // 实际值由探测与证据文件承担（COMPAT-030 R1 P2-3）。
      desktopRuntimeEntry: 'desktop-runtime.json',
      hostProtocolVersionField: 'release.hostProtocolVersion',
      // 安装锚点（契约 host.install.anchor_rel）
      anchorRel: '@deepseek-ai/dsh/package.json',
      // asar runner 事实（契约 host.planes.asar.runner）：本仓**只披露、不执行**（不解包、不 spawn），
      // 用于解释「为什么不能直接 require 归档内模块」——报告 plane.planes[].runner 携带。
      runnerFlag: 'ELECTRON_RUN_AS_NODE',
      runnerModuleFlag: '--input-type=module',
      // profile 目录名（契约 host.install.profiles_dir_name）
      profilesDirName: 'profiles',
      // 声明代标记包（detectGeneration 第二轴；须在**同一平面**内）
      agentPresetRel: '@deepseek-ai/dsh-agent-preset/package.json',
      // PATH 垫片候选名（宿主 CLI 安装形态；path-shim 平面用，informational）
      shimNames: ['dsh.exe', 'dsh.CMD', 'dsh.cmd', 'dsh.bat', 'dsh.com', 'dsh'],
      // asar 读取器上限：entryCountCap = 契约事实（host.planes.asar.entry_count_cap）；
      // maxLinkHops = **移植常数**（dsh_asar.MAX_LINK_HOPS），非宿主事实，登记为可机检对账面。
      entryCountCap: 200000,
      maxLinkHops: 8,
    },
  },

  // presetRowConfig —— 预设行的 config 键（**宿主耦合字面量入册**，P-10；BUG-007 引入）。
  // 语义：每行 = 一个组合文件行的 config 键声明——
  //   keys         = 宿主插件 Config schema 声明的键全集（只读实测来源见该项 source）
  //   requiredKeys = schema 声明的必填键
  //   usedKeys     = 本仓组合文件**实际写入**的键（P-10 登记面）
  // 消费方：test/smoke.mjs「组合文件提取键集 ≡ usedKeys」双向 ⊆ 对账（离线文本提取 ⇒ 宿主平面/
  // npm 依赖缺席的 CI sanity 亦有效，正是 BUG-007 的 CI 侧回归信号）；权威校验 = 「预设行 × 已装
  // 宿主 Config schema」机检 test/fixtures/host-surfaces/preset-schema-face.mjs（零 schema 复制，
  // 接入 test/validate-preset.mjs 第 4 段，三态 PASS/FAIL/NOT_RUN）。
  // 纪律：**keys 不是 schema 副本**——它只声明本行依赖的键面；宿主若增删键，preset-schema-face
  // 在已装平面下报 CONFIG_INVALID，本表由人工随实测更新（漏更新 = smoke 键集对账仍绿但本机机检红，
  // 两线互不替代）。
  presetRowConfig: [
    {
      row: 'persona',
      file: 'agent-presets/novel-writing/agent.cordis.yml',
      hostPackage: '@deepseek-ai/dsh-persona',
      keys: ['prefix', 'suffix', 'complete', 'includeRuntimeContext'],
      requiredKeys: ['prefix'],
      usedKeys: ['prefix'],
      incident: 'BUG-007',
      source: '@deepseek-ai/dsh-persona@0.1.5-rc.2 lib/index.js L23-28（Config = z.object({ prefix: z.string().required(), suffix/complete/includeRuntimeContext 带默认值 })）+ lib/types/index.d.ts L24-40（prefix = 渲染为 deployment:persona-prefix 段的人设正文；complete = 令 prefix 成为完整 system prompt）；`complete` 不写 = schema 默认 false，另有同族先例（治理插件 agent-presets/governance/agent.cordis.yml.template L45-48 只写 prefix）',
    },
  ],

  // ctxGetSemantics —— 本插件依赖的宿主「取服务」语义（REVIEW-COMPAT-004-R1 F3：语义入**可对账面**，
  // 不让 lib/client.js 的注释成为唯一事实源）。复核状态如实标注：本环境无宿主 cordis 源码可及
  // （审查 A 部分：宿主目录递归 glob 与仓库 node_modules 均无 cordis/lib/index.js）⇒ status=unverified，
  // 仅间接证据；不给虚假安全感（BC-01）。消费方：smoke COMPAT-004 F3 断言 + 宿主升级适配速查。
  ctxGetSemantics: {
    api: 'ctx.get(name[, strict])',
    missingService: 'undefined（不抛错）——A3 inject 收敛（connection/locale 降为可选探测）与本语义绑定：若宿主改为抛错，缺服务的降级路径将变为 apply 抛错',
    propertyAccess: 'ctx.<service> 属性访问在未 inject 时抛「cannot get property/required service ... without inject」（与 ctx.get 形态不同；BUG-003 的实机崩溃形态即此）',
    dependent: ['lib/client.js apply 期 connection/locale/sessions 惰性取值', 'lib/host-boundary.js FACE1_PROBES 1.6 属性访问形态 / 1.8 safeGet 探测'],
    fallback: 'lib/host-boundary.js safeGet（探测期 try/catch）+ lib/client.js snapshotLocale 与 makeSessionsHookReactive（产品期 try/catch）——两种形态下均不崩',
    evidence: 'indirect-only：仓内先例（sessions 自 BUG-005 起即以 ctx.get 取非 inject 服务并在生产运行）+ 边界与客户端双侧 try/catch 兜底',
    status: 'unverified',
    risk: 'lib/index.js apply 期的 getWebServer / registerSettings 为**透传**（不吞错）——宿主若改抛错语义则 apply 抛错、无降级；本项如实记录该依赖，不假装已证实（P-01）',
    verifiedBy: 'test/smoke.mjs「COMPAT-004 F3」构造断言（safeGet 抛错兜底 + 产品路径透传不吞错两向）',
    recheck: 'COMPAT-005 复核（D1 面板落地）：本任务**未取得**宿主 cordis 源码可及性或真机观测这两类新证据——探测数据源仍是既有间接兜底路径（safeGet try/catch 两向构造断言），故 status **保持 unverified**（不因面板落地而虚假转 verified；P-01/BC-01）。转 verified 的判据：取得宿主 cordis `get()` 源码摘录（含 `without inject` 抛错分支与缺服务返回 undefined 分支）或真机观测记录，二者之一入证。',
  },

  // clientProbes —— D1 设置页「诊断」区的**客户端侧**探测面声明（COMPAT-005）。
  // 服务端 `detectHostCapabilities` 只覆盖面 1（apply 期服务端可见面）；面 2/3 属浏览器侧事实，
  // 由面板自己运行期求值。本清单登记「**面板实际探测哪些契约项**」——只登记**已实现**的探测项，
  // 未实现的面 4/5/6 与面 2/3 的其余项以 `notCovered` 数量摘要披露（**不伪造未实现面的状态**）。
  // 每个探测项 = { item（真实契约项）, probe（= lib/client.js CLIENT_PROBES 常数键）, mode, kind, note }；
  // smoke 机检：本表 item 集 ≡ CLIENT_PROBES 键集 ≡ client.js 源码提取面（**双向 ⊆**，任一侧增删必红），
  // 防「面板自列形态」自指（同 REVIEW-COMPAT-004-R1 F5 的强口径思路）。
  // **mode 口径（COMPAT-014 B-N4，收口 REVIEW-COMPAT-005-R2 N4）**：`remote-*` 五项的 mode 为
  // `runtime-service+raw-ns`——实现（COMPAT-005 R1 F1 返工）把代际判据下移到**原始服务命名空间**（`ctx.get`
  // 解析器）∧ facade 域可用（第二重肢，防「装配面失效却报可用」）；原单一值 `runtime-service` 未体现
  // 「原始 ns」肢，与本契约作为登记面事实源的职责不符（纯描述落差，非行为差异）。
  clientProbes: [
    { item: '2.4', probe: 'legacy-connection-api', mode: 'runtime-feature-detect', kind: 'api-call', note: '连接载体 .api 域对象在场性（旧宿主表面）——RB-03 代理信号的一半判据' },
    { item: '2.5', probe: 'remote-settings', mode: 'runtime-service+raw-ns', kind: 'remote-namespace', note: '判据 = 原始服务名 `remote.settings`（`update`）在场 ∧ facade 域 `api.settings`（`describe`）可用——代际判定走**原始命名空间**，facade 肢仅作「装配面可用」第二重展示' },
    { item: '2.6', probe: 'remote-session', mode: 'runtime-service+raw-ns', kind: 'remote-namespace', note: '判据 = 原始服务名 `remote.session`（`create`）在场 ∧ facade 域 `api.sessions`（`create`）可用——同上，代际判定不走 facade 形状' },
    { item: '2.7', probe: 'remote-workspace', mode: 'runtime-service+raw-ns', kind: 'remote-namespace', note: '判据 = 原始服务名 `remote.workspace`（`create`）或 `workspaces` 快照在场 ∧ facade 域 `api.workspace`（`list`）可用' },
    { item: '2.8', probe: 'remote-directory-picker', mode: 'runtime-service+raw-ns', kind: 'remote-namespace', note: '判据 = 原始服务名 `remote.directoryPicker`（`pick`）在场 ∧ facade 域 `api.host`（`pickDirectory`）可用' },
    { item: '2.9', probe: 'remote-agent-presets', mode: 'runtime-service+raw-ns', kind: 'remote-namespace', note: '判据 = 原始服务名 `remote.agentPresets`（`select`）在场 ∧ facade 域 `api.agentPresets`（`select`）可用' },
    { item: '3.1', probe: 'dom-phase', mode: 'runtime-dom', kind: 'dom-selector', note: "document.querySelectorAll('[data-phase]') 命中数——宿主会话根约定；无 DOM 时 ok=null（不判绿也不判红）" },
    { item: '3.6', probe: 'dom-observers', mode: 'runtime-dom', kind: 'dom-observer', note: 'ResizeObserver/MutationObserver 构造子在 browser 环境在场性（DOM 变更自救能力的基础设施）' },
  ],
  clientProbesNote: '本清单 = D1 面板**已实现**的客户端探测项（面 2 六项 + 面 3 两项）。契约 52 项中，服务端面 1 探测 11 项（含未探测项如实披露）、客户端探测 8 项，其余 33 项以 notCovered 数量摘要披露（面 4 七项 / 面 5 七项 / 面 6 五项 / 面 2 余八项 / 面 3 余六项）——不伪造未实现面的状态。服务端报告经既有 webServer 路由 `/novel-writing/api/compat` 单一出口送达面板（lib/index.js，只读、载荷无 file/line/paths）；报告内原因字段（`probes[].code` / `unprobed[].code` / `notCovered[].code`）与 `host` 段（`version: null` + `versionCode` 枚举码）**均已枚举化**——人类可读文案只在客户端 i18n，不出网关（COMPAT-014 B-N3）。',

  // hostSurface —— 宿主表面 fixtures 离线对账声明（COMPAT-003；DEC-025 轴③「固定三版本表面快照入仓」落地）。
  // fixtures 位于 test/fixtures/host-surfaces/*.json，由同目录 extract.mjs 从真实包只读提取
  // （npm pack tarball 解包 / 已安装宿主闭包），每份头部 source 如实标注来源（真实包提取 vs 证据构造）；
  // 本次三份均为真实包提取（registry 可达：npm view 只读元数据成功），未 install、未执行宿主代码、未写宿主目录。
  // 版本命名按实际：CLI dsh 0.1.5-rc.1 的闭包内 @deepseek-ai/dsh-* 子包实测为 0.1.5-rc.2。
  // smoke 断言：requiredExports ⊆ 各 fixture 对应包导出面 + versionFacts 三版本 golden + ciMock 面钉（F1）。
  hostSurface: {
    fixturesDir: 'test/fixtures/host-surfaces',
    current: '0.1.5-rc.2',
    packages: {
      '0.1.1-rc.2': ['dsh-settings', 'dsh-api-gateway', 'dsh-client-modules', 'dsh-client-connection', 'dsh-home-paths', 'dsh-tools'],
      '0.1.2-rc.1': ['dsh-settings', 'dsh-api-gateway', 'dsh-client-modules', 'dsh-client-connection', 'dsh-home-paths', 'dsh-tools'],
      '0.1.5-rc.2': ['cordis', 'schemastery', 'dsh-settings', 'dsh-api-gateway', 'dsh-client-modules', 'dsh-client-connection', 'dsh-home-paths', 'dsh-tools'],
    },
    requiredExports: {
      '@deepseek-ai/cordis': ['Service'],
      '@deepseek-ai/schemastery': ['default'],
      '@deepseek-ai/dsh-settings': ['SettingsConflictError', 'SettingsProvider', 'default', 'redactSecrets'],
      '@deepseek-ai/dsh-home-paths': ['resolveDshHome'],
      '@deepseek-ai/dsh-tools': ['defineTool'],
    },
    eliminatedExports: { '@deepseek-ai/dsh-settings': ['settingsNamespace'] },
    // CI mock 面钉声明（COMPAT-011 C6 扩为 4/4）：每个 mock 的「期望导出面」= requiredExports[package]，
    // 机检不变量（ci-mock-face.mjs CLI 与 smoke ⑦⑧ 循环校验）：
    //   mock 源码静态导出面 ≡ 动态 import 键集 ≡ requiredExports[package]  ⊊  fixture[现行].packages[*].exports
    // 即「mock 既不缺我方所需面，也不导出宿主真实面之外的东西」——后者正是 BUG-003 假绿温床的结构性防线。
    ciMock: [
      { package: '@deepseek-ai/cordis', heredocTarget: 'node_modules/@deepseek-ai/cordis/index.js' },
      { package: '@deepseek-ai/dsh-settings', heredocTarget: 'node_modules/@deepseek-ai/dsh-settings/index.js' },
      { package: '@deepseek-ai/dsh-home-paths', heredocTarget: 'node_modules/@deepseek-ai/dsh-home-paths/index.js' },
      { package: '@deepseek-ai/dsh-tools', heredocTarget: 'node_modules/@deepseek-ai/dsh-tools/index.js' },
    ],
    ciMockNote: 'ci.yml 内宿主替身（mock）的运行时导出键集 MUST 恰等于 requiredExports[本包]（REVIEW-COMPAT-002-R1 F1 面钉；COMPAT-011 C6 由 dsh-settings 单面扩至 4/4）——mock 多导出宿主已删除/不存在的表面 = BUG-003 真绿假绿温床（COMPAT-010 已修正 dsh-settings 实例）。schemastery 无 mock（CI 装真包）。',
    // C5：docs/fixtures 版本一致性断言的显式例外表——这些包属独立版本族，其 version 合法地 ≠ fixture.hostVersion。
    // smoke 双向校验：①非例外包的 version MUST === hostVersion；②例外表中的包在现行 fixture 里 MUST 确实不等（防例外表腐化）。
    versionExceptions: ['cordis', 'schemastery'],
    versionFacts: [
      { version: '0.1.1-rc.2', settingsNamespaceExported: true, connectionApiDomainField: true, remoteNamespaceServicePackages: false },
      { version: '0.1.2-rc.1', settingsNamespaceExported: false, connectionApiDomainField: false, remoteNamespaceServicePackages: true },
      { version: '0.1.5-rc.2', settingsNamespaceExported: false, connectionApiDomainField: false, remoteNamespaceServicePackages: true },
    ],
    versionFactNote: '0.1.x 线（旧表面）→ 0.1.2-rc.1 的两个断点均为实机事故根因：settingsNamespace 从 dsh-settings 导出面消失 = BUG-003（ESM 具名导入 SyntaxError 致宿主启动崩溃）；dsh-client-connection 连接载体的 .api 域对象消失 = BUG-004（44 处 api.<domain> 调用面落空，迁至 remote.<ns> 服务）。remote.<ns> 服务声明包族（dsh-api-*-controller）首版为 0.1.2-alpha.2 ⇒ 0.1.x 线不存在可消费的 remote.* 表面。三标记的判定方法见各 fixture 的 markers[*].probe（静态提取 vs 注册表元数据）。',
    // C4：每个标记的「判定来源类别」——static-extract 表示由 fixture 静态提取实测（具体 origin 取值再由
    // fixture.extraction.layout 决定：packed → 'tarball-static-extract'，checkout → 'checkout-static-extract'）；
    // registry-metadata 表示由命令行注入的注册表事实。smoke ④⑤⑥ 同时校验 value 与 origin，防「注入值伪装成实测」。
    versionFactOrigins: {
      settingsNamespaceExported: 'static-extract',
      connectionApiDomainField: 'static-extract',
      remoteNamespaceServicePackages: 'registry-metadata',
    },
    // N3：fixture 字段语义（消费方口径，避免读错 classes/classAliases —— COMPAT-011 C1/C2 后语义明确化）。
    _schema: {
      'packages[p].exports': '该包入口模块的导出名集合（排序）——真实宿主导出面，非我方需求面',
      'packages[p].classes': '类名 → {extends, extendsFrom, methodNames, methodCount, methodNamesExcludedByKeyword}；methodNames 仅含类体顶层声明（COMPAT-011 C1：排除方法体内语句关键字），故 methodCount 即该类顶层成员数',
      'packages[p].classes[c].methodNamesExcludedByKeyword': "被关键字黑名单过筛的**真实**类体顶层成员（COMPAT-004 FIND-3）：[{name, line, reason:'keyword-blocklist'}]，line = 宿主原始文件行号（与 §3/审查报告口径一致）；恒存在（空数组 = 无过筛）⇒ 消费方可区分「确实不存在」与「被过筛」。**判据优先级：exports/AST > methodNames**——methodNames 有假阴性风险（被过筛的真实方法会被误报缺失）",
      'packages[p].classCount': 'classes 键数 = **导出面上**的类数（≠ 入口文件内 class 声明总数——未导出的内部类不计；同一实现经多导出名出现不重复计数，COMPAT-011 C2）',
      'packages[p].classAliases': '别名导出名 → classes 主名（如 {"default":"SettingsProvider"}）。语义：classes 的主名优先取真实类名；某类若仅以 `default` 导出则主名为 `default`（此时消费方需读 classAliases 反向还原）',
      'packages[p].methodNamesTruncated': '仅当顶层成员数 > extraction.methodCapPerClass 时出现（显式披露截断，不静默丢失）',
      'extraction.layout': "'packed'（npm pack tarball 解包布局）| 'checkout'（已安装闭包只读目录）——决定 markers[*].origin 取值（COMPAT-011 N1）",
      'markers[f].origin': "'tarball-static-extract' | 'checkout-static-extract' | 'registry-metadata'——标记值的判定来源，与 versionFactOrigins 交叉机检（COMPAT-011 C4/N1）",
    },
  },
}
