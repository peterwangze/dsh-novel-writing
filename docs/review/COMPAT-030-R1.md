# COMPAT-030-R1 独立代码评审报告

- 评审对象：`dsh-novel-writing` v0.6.3 → v0.6.4（宿主 DSH `0.2.2-rc.5` → `0.3.0-rc.2`，`hostProtocolVersion` 4 → 5）
- 评审材料：`.scratch-compat030/staged.diff`（226KB，已排除 `.governance/`）+ 工作区实跑
- 评审角色：独立 Code Reviewer（非实现者，未修改任何产品代码/测试）
- 评审时间：2026-12-16
- 环境：Windows，node v24.13.1，本机桌面宿主 `D:\app\dsh\resources\app.asar`（`0.3.0-rc.2` / `hostProtocolVersion=5`）

结论：APPROVED_WITH_NOTES

> 一句话：实现方向正确、且**关键结论我都独立复现过**（`lib/client.js` 零改动、6 代 × 6 面实跑 30 PASS + 6 WARN、`--selftest` 变异必红且与实现者所述「10 条」逐条吻合、`0.3.0` 正式版不误报滞后、fixture 语义与 `expected.json` 均可复现）。**无 P0**。但存在 2 个 P1（新增 fixture 的 `expected.json` 未接入测试循环 = 死断言；`docs/COMPATIBILITY.md` 旧基线数字被本轮直接证伪且未同步）与 12 个 P2（多为「同一事实第二处枚举」与「口径自证」的残留）。

---

## 一、必查清单（逐条 PASS/FAIL + 证据）

### 1. P-10 宿主耦合入契约 — **PASS**（含 2 条 P2 备注）

**1a. `git diff lib/client.js` 为空（实现者称「曾改后完整回退」）— 已验证为真。**

```
$ git diff --stat lib/client.js                → 空
$ git diff --cached --stat lib/client.js       → 空
$ git diff --stat -- lib/                      → 空（工作区对 lib/ 零未暂存改动）
$ git diff --cached --stat -- lib/             → 仅 2 文件：
  lib/host-compat/generation-manifest.mjs | 111 +++++
  lib/host-compat/preset-projection.mjs   |  14 +-
```

⇒ 产品代码（`lib/client.js` / `lib/index.js` / `lib/tools.js`）**零改动**，本轮是纯数据 + 工具 + 测试适配。与 CHANGELOG「0 行插件代码改动」一致。

**1b. 新增宿主耦合事实已登记 `SURFACE_EVIDENCE['decl-0.3.0']` — 已验证，且**被机检**（不是自述）。**

| 面 | 登记内容 | 机检点 | 实测 |
|---|---|---|---|
| 面 1 | 8 看护包 `version` + `keyExports`；`crossSections.settings/sessions` 的 present/absent | `scripts/preflight-preset-rows.mjs:641-657` 逐包对账 `ev.server[pkg].version` / `.exports`，断面按 `ev.client.crossSection[key]` 计数 | PASS（`mainSessionId` absent 断言由 0.3.0 证据的零命中支撑） |
| 面 2 | 3 槽位 × `registrationForms`(object-key/key-field) × `consumptionForms`(renderSlot/slots.inject) × `consumers` 包名 | `:664-694`（含「消费包 0 命中 ⇒ FAIL」） | 证据实测：`shell.overlay` reg=2/render=1/inject=18/name=18；`sidebar.footer.action` 2/1/2/2；`settings.section` 2/1/6/6 |
| 面 3 | `overlayContainer=data-shell-overlay{consumers:[dsh-client-ui-layout]}`、`slotHost=data-slot{consumers:3}` | `:697-719`（`hits` 必须非空数组且含声明包） | 证据实测 overlayContainer hits=1、slotHost hits=16 |
| 面 4/5 | install 锚点 / 预设机制字面量 | `:721-733` 读仓库文件比对字面量 | PASS |
| 面 6 | `detectRoundTrip{0.3.0-rc.2,true⇒decl-0.3.0}` | `:736-749` 真调 `detectGeneration` | PASS |

实跑：`node scripts/preflight-preset-rows.mjs --surfaces --json` ⇒ `36 格 = 30 PASS + 6 WARN（全在 unknown 代）/ 0 SKIP / 0 FAIL`（测试原文亦为此）。
**关键**：面 2 的 `renderSlot` 命中数=1，即**唯一的反引号形态命中**——若口径没修，这一格会变 0 命中并 FAIL，说明「口径修复」与「看护」确实闭环，不是只改了注释。

**1c. 备注（P2-2 / P2-3）**：`--from-asar` 新增的**包名前缀扫描口径**（`dsh-client*` / `cordis-client` / `cordis-host` / `dsh-api-`）与 `desktop-runtime.json` 的 `release.version` 属新消费的宿主耦合事实，未进 `lib/host-contract.mjs` 的 `regionLiterals`，也无 smoke 双向 ⊆；另 `lib/host-contract.mjs:327` 注释「本机实测 … `hostProtocolVersion = 4`」已陈旧。详见问题清单。

### 2. 去常量硬化 — **PASS**（2 条 P2 残留）

**2a. `test/smoke.mjs`：零「当前代际」写死常量。** `Select-String -Pattern 'decl-0\.2\.2|0\.2\.2-rc\.5'` ⇒ **0 命中**；计数改为派生：

- `:5073` `const expectedCells23 = GENERATION_IDS.length * 6`
- `:5094` `cacheDetail23.length === gensKnown23.length`（原写死 4）

**2b. `test/preflight-preset-rows.test.mjs`：主体已派生。**

- `:40-42` `GEN_IDS = [...GENERATION_IDS]` / `GEN_KNOWN` / `FACE_COUNT = 6`
- `:296-297` `expectTotal/expectPass = 代际数 × 面数`；`:330-331`、`:356` 同理
- `:450-463` 原 `hostProtocolVersion !== 4` 改为「与归档内 `release.hostProtocolVersion` **独立读数**相等」
- `:433-441` 原 `generation !== 'decl-0.2.2'` 改为 `detectGeneration(report.hostVersion)` 往返一致
- `:46-51` `DESKTOP_ENV_OFF` 修掉了「依赖本机桌面恰好是 0.2.2」的环境耦合（真问题，值得记功）

**2c. 两处残留（P2-7 / P2-8）**：`:462-463` 新写死下界 `4`；`:752/767/770` 钉 `'0.3.1'`/`'decl-0.3.0'`/`'0.3.0-rc.2'`（同代际内重采证据即红）。指向具体 fixture 目录的 `decl-0.2.2`（`:225/:226/:550`）属合法用法，不计问题。

### 3. `slotMatchers` 正则（四形态 × 三引号 + `escapeRe`）— **PASS**（1 条 P2）

`scripts/collect-host-surface-evidence.mjs`：

- `:261` `const Q = '["\'`]'` — 三引号**单一构造点**（`"` / `'` / 反引号）
- `:263-275` `slotMatchers(slot)` 五条正则全部以 `Q + s + Q` 构造：`registrationObjectKey` / `registrationKeyField` / `renderSlot` / `injectDoc` / `entryName`
- `:207` `const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')` — **转义包含 `.`**（`shell.overlay` → `shell\.overlay`），不会退化成通配
- 覆盖性实证：变异「Q 去掉反引号」（正是本轮 bug 的形态）⇒ `--selftest` 报 **5 条未命中**（五形态各 1 条），说明每条正则的两端都用了 Q，不存在某条仍只认双引号的漏网

**反向误命中**：仅 1 条样本 `renderSlot("other.slot", {})`，对五形态中 4 条是平凡不命中（该串里根本没有 `kind:` / `slots.inject` / `name:`）；且 `escapeRe` 的转义语义**没有任何断言**（见 P2-5）。属**覆盖不足**，不是「未排除」——`"settings.section"` 不会命中 `"settings.section.deep"`（引号闭合要求保证），已核。

### 4. `--selftest` 判别力 — **PASS**（实现者所述变异结论经我独立复现；另 1 条 P2 结构性判断）

我不改产品代码，改为把脚本复制到 `%TEMP%`、把 `../lib/...` 重写为绝对 `file:///` URL 后做变异跑测：

| 变异 | 期望 | 实测 |
|---|---|---|
| baseline（原样） | PASS | `selftest PASS`，exit 0 |
| **mutA** `Q = '"'`（只认双引号） | 必红 | **exit 1，`selftest FAIL（10）`** ← 与实现者「10 条未命中」**精确吻合** |
| **mutD** `Q = '["\']'`（丢反引号） | 必红 | exit 1，`FAIL（5）`（每形态 1 条） |
| mutB `escapeRe = (s) => s`（转义失效） | ？ | **exit 0 仍 PASS** ← 覆盖缺口，见 P2-5 |

**通过条件是否足够强 — 判断：对「引号风格维度」足够强（真存在必红样本，且与真实 bug 同形）；对「宿主写法维度」是自证式的，不可能足够强。** 样本由作者与正则同时写就，因此它**证明**「我认三种引号」，**不能证明**「宿主现有写法都在样本集内」——若宿主改写成 `renderSlot(SLOT_OVERLAY, {})` 或换 helper 名，自测仍绿而采集为 0 命中。这一类的兜底实际由面 2 的「必须命中」检查承担（`preflight:664-694` + manifest 声明 consumers/consumptionForms），但那份测试**不在 CI**（见 P2 附注）。建议在自测里加一条「从真实证据取样本」的对账，或至少把 `preflight` 测试接入 CI。

### 5. `VERSION_BEYOND_EVIDENCE` — **PASS**（1 条 P2）

比较逻辑 `scripts/preflight-preset-rows.mjs:1009-1035`，`parseCoreVersion`（`generation-manifest.mjs:677-681`）只取 `X.Y.Z`、忽略 `-rc.N`。

**只比核心版本对「正常升级」不误伤 — 我按题面例子实跑验证**（临时 profile 副本 + `DESKTOP_ENV_OFF` 五环境变量清空）：

| 宿主版本 | generation | `evidenceStaleness` | exit |
|---|---|---|---|
| **`0.3.0`（正式版）** | decl-0.3.0 | **none（不报滞后）** | 0 |
| `0.3.0-rc.5` | decl-0.3.0 | none | 0 |
| `0.3.0-rc.1` | decl-0.3.0 | none（证据更新，方向正确不告警） | 0 |
| `0.3.1` | decl-0.3.0 | `VERSION_BEYOND_EVIDENCE/0.3.1` | **0**（非 strict 只披露） |
| `0.3.1` + `--strict` | decl-0.3.0 | 同 + `errors[STRICT_VERSION_BEYOND_EVIDENCE]` | **1** |

⇒ 题面点名的「证据 `0.3.0-rc.2` × 宿主 `0.3.0` 正式版不得误报」**成立**；strict/非 strict 分支亦如设计（非 strict 只加结构化字段 + 人读告警，不影响 `ok`；strict 在 `const ok = !hardFail`（`:1046`）之前置红）。`unknown` 代际被跳过（`generationUnknown` 已 fail-closed），合理。

**P2-1**：`compareCore` 已存在于 `lib/host-compat/generation-manifest.mjs:684`，但 `preflight:1014-1016` 又内联写了一遍三段嵌套三元比较——正是本轮 CHANGELOG 主张消灭的「同一事实第二处枚举」。

### 6. fixture 语义 — **PASS（语义与值正确）**，但 **P1-1（接线）/ P2-9（入库）**

**6a. `unknown/` 上界语义仍成立。** `GENERATIONS['decl-0.3.0'].hostCriteria.versionMaxExclusive = '0.4.0'`，fixture 伪包 `node_modules/@deepseek-ai/{dsh,dsh-agent-preset,…}/package.json` 版本 = **0.4.0** ⇒ 恰落在开区间外。实跑：

```
$ node test/preflight-preset-rows.test.mjs
ok   unknown fixture：exit=1 generation=unknown verdict=fail（行状态表与 expected.json 全等）
```

⇒ 「超出已审阅上界」的 fail-closed 判据仍被真跑覆盖；description 里「0.4.0 ≥ manifest 上界」措辞与「上界为开区间」不冲突。

**6b. `decl-0.3.0/expected.json` 与实跑一致。** 我按题面直接跑 fixture：

```
$ node scripts/preflight-preset-rows.mjs --fixture test/fixtures/host-generations/decl-0.3.0 --json
exit=0  ok=true  generation=decl-0.3.0  total=6  pass=4  knownDrop=1  knownVariant=1  fail=0
patch  tool-subagent-control  PASS
patch  workflow-ptc           PASS
legacy tool-subagent-control  PASS
legacy tool-subagent-list-agents KNOWN_DROP
legacy workflow-worker-thread    KNOWN_VARIANT
dual   dual                   PASS
```

与 `expected.json` 的 5 条行断言**逐条相等**。仓库内真跑（`node scripts/preflight-preset-rows.mjs --json`）亦为 `generation=decl-0.3.0 / hostVersion=0.3.0-rc.2 / plane.channel=desktop-asar / hostProtocolVersion=5`，`61 行 = 53 PASS + 1 KNOWN_DROP + 1 KNOWN_VARIANT + 6 NOT_RUN，0 FAIL`——与 CHANGELOG/COMPATIBILITY 的「61 行 53 PASS…」一致。

**但 P1-1**：这份 `expected.json` **从未被任何测试读取**（见问题清单）。

### 7. 族谓词派生化等价性 — **PASS**（1 条 P2）

`preset-projection.mjs:33/38` 改为 `GENERATIONS[generation]?.family === 'declaration' / === 'legacy'`；`generation-manifest.mjs:115/135/155/175/195` 补 `family`。我按旧实现逐代比对新旧谓词（`file:///` 绝对导入，同一 node 进程）：

```
legacy-0.1   family=legacy       declOld=false declNew=false legacyOld=true  legacyNew=true  EQUIV
decl-0.2.0   family=declaration  declOld=true  declNew=true  legacyOld=false legacyNew=false EQUIV
decl-0.2.1   family=declaration  declOld=true  declNew=true  legacyOld=false legacyNew=false EQUIV
decl-0.2.2   family=declaration  declOld=true  declNew=true  legacyOld=false legacyNew=false EQUIV
decl-0.3.0   family=declaration  declOld=false declNew=true  legacyOld=false legacyNew=false DIFF ← 本轮要修的那一处
unknown      family=undefined    declOld=false declNew=false legacyOld=false legacyNew=false EQUIV
bogus        —                   false/false（与旧实现同）
```

⇒ `decl-0.2.0/0.2.1/0.2.2` 行为**完全等价**，唯一差异是新增代际（意图内）。**P2-11**：`family` 缺完备性断言（漏填即静默落 legacy 侧）。

### 8. 文档一致性 — 计数 **PASS**，`COMPATIBILITY` **P1**，措辞 **P2**

**8a. README smoke 计数 = 真数。** `README.md:207` 声明 `# 382 项断言`；实跑 `node test/smoke.mjs` ⇒ `SMOKE DONE: 382 passed, 0 failed`，且 smoke 自身的 `COMPAT-014 A-F9` 断言（声明 ≡ 实测，陈旧即红）通过。

**8b. `docs/COMPATIBILITY.md` 与代码不符（P1-2，4 处；本轮新增 §17 但旧段未同步）：**

| 位置 | 现文 | 实际 |
|---|---|---|
| `:107` | 代际列表 `legacy-0.1、decl-0.2.0、decl-0.2.1、decl-0.2.2、unknown` | `GENERATION_IDS` 已含 `decl-0.3.0` |
| `:361-367` | fixture 树无 `decl-0.3.0/` | 该目录已落地（4 个跟踪文件） |
| `:393` | 「pristine = **30 格 / 24 PASS + 6 WARN**」 | 实跑 **36 格 / 30 PASS + 6 WARN**（`--surfaces`）；运维按旧基线会把这视为回归 |
| `:532`、`:592` | 「**4 代际** fixture 全通过」 | 已知代 5 个（+unknown） |

**8c. §17 其余表述可核**：`cordis 4.1.0→4.2.0`、`schemastery 3.19.0→3.20.0` 与两份证据文件的 `closurePins` 完全一致；`decl-0.3.0` 六面/来源/`family`/判据/自检描述与代码一致；§17.4 的 `COMPAT-030/031/032/033/034/026` 在 `.governance/plan-tracker.md:180-186` 均真实存在（无编造 ID）。「sharedPackages 389（上轮 336）」与「真路由 401 / 假路由 404 / `fiber.state=ACTIVE`」由 `docs/research/COMPAT-030-host-0.3.0-compat-audit.md:33,63-64` 记录，我**未独立复跑**（需起宿主/联网）⇒ 标记**待验证**，不作为 FAIL。

**P2-10**：`:661`「零网络、**不解包**、不执行」与实现不符（`collect:400 writeFileSync(abs, text)` 把文本面**物化到暂存**）；`:663`「槽位**四形态**」与五条正则不符。

---

## 二、问题清单

### P0
无。

### P1-1 / `test/preflight-preset-rows.test.mjs:75` — 新 fixture 的 `expected.json` 是死数据

- **现象**：fixture 循环的清单是字面数组 `['legacy-0.1','decl-0.2.0','decl-0.2.1','decl-0.2.2','unknown','negative-missing-export']`，**没有 `decl-0.3.0`**；全仓 `expected.json` 仅在该循环 `:76` 被读取（grep 已核）。因此本轮新增的 `test/fixtures/host-generations/decl-0.3.0/expected.json`（patch/legacy 5 条行断言）**从未被执行**——若 `presetRowPolicy` 把 `workflow-ptc` 判成 `KNOWN_VARIANT` 或把 `list-agents` 判成 `PASS`/`FAIL`，没有任何信号。
- **与本轮目标的关系**：本轮把「被测常量」改成「派生计数」（新增代际零改动），却漏掉了「新增代际零覆盖」。当前「推荐基线」代际的行策略恰恰没有回归网。
- **修法**：`:75` 数组追加 `'decl-0.3.0'`。已验证今日必过（`exit=0 / generation=decl-0.3.0 / verdict=pass`，见 §6b），无副作用；加完后 fixture 数 6→7，`ok()` 报文自动跟随（无写死数字）。

### P1-2 / `docs/COMPATIBILITY.md:107 / :361-367 / :393 / :532 / :592` — 旧基线被本轮直接证伪且未同步

- **现象**：见 §8b 表。`:393` 的「30 格 / 24 PASS」是**可机检的假陈述**（真数 36/30），运维据此判读 `--surfaces` 会把正常输出当回归。
- **修法**：① `:107` 列表补 `decl-0.3.0`；② `:361-367` 树补 `decl-0.3.0/`；③ `:393` 改为「pristine = `代际数 × 6` 格 = 已知代×6 PASS + 6 WARN（unknown 代）」并给当前值 36/30；④ `:532/:592`「4 代际」→「已知代际全部」或「5 代际」。同类表述建议再审 `README.md`（已同步，无问题）。

### P2（12 条，均给 `文件:行` + 修法）

| # | 位置 | 问题 | 修法 |
|---|---|---|---|
| P2-1 | `scripts/preflight-preset-rows.mjs:1014-1016` | 内联三段嵌套三元重复 `lib/host-compat/generation-manifest.mjs:684` 的 `compareCore`（同一事实第二处枚举） | `export function compareCore`，此处改 `compareCore(hostCore, evidenceCore) > 0` |
| P2-2 | `scripts/collect-host-surface-evidence.mjs:418-419` | 新增宿主耦合口径「客户端包名前缀」`dsh-client*`/`cordis-client`/`cordis-host`/`dsh-api-`，未登记 `lib/host-contract.mjs` `regionLiterals`，亦无 smoke 双向 ⊆（违反 P-10 登记纪律） | 增 `regionLiterals.hostClientPackagePrefixes`（4 值），补 smoke「源码字面量 ≡ 契约清单」对账 |
| P2-3 | `lib/host-contract.mjs:327` | 注释「本机实测 … `release.hostProtocolVersion = 4`」已陈旧（现 5）；契约是事实源，注释数字同样须同步 | 改为「0.3.0-rc.2 实测 = 5（COMPAT-024 时 = 4）」 |
| P2-4 | `scripts/collect-host-surface-evidence.mjs:264`、`:527` | ①JSDoc「槽位**四形态** × **五条**匹配正则」自相矛盾；②自测成功报文 `${SLOT_NAMES.length} 个槽位 …全命中`，实际只测了 `'demo.slot'` **一个**样本（P-01：输出陈述与事实不符） | 报文改「1 个样本槽位 × 5 形态 × 3 引号风格」，或循环 `SLOT_NAMES` 真跑三个真实槽位名（更优） |
| P2-5 | `scripts/collect-host-surface-evidence.mjs:207`、`:520-524` | `escapeRe` 的 `.` 转义**无任何断言**：实测「`escapeRe` → 恒等」后 `--selftest` 仍 PASS ⇒ 转义回归零信号（后果是把 `shell.overlay` 变成通配，误命中 `shellXoverlay`） | 反向样本补两条：`renderSlot("shellXoverlay", {})` 不得命中、`renderSlot("shell.overlay.deep", {})` 不得命中（用真实槽位名构造） |
| P2-6 | `scripts/collect-host-surface-evidence.mjs:417` | `reader.index.files.dsh.files.node_modules.files['@deepseek-ai']` 无空值保护（同文件 `:380` 的 `asarExtractPackage` 是可选链 + 返回 error）；布局不同的 asar 会抛 TypeError 栈而非 fail-closed `exit 1` | 改 `?.`，为空时 `console.error` + `failed += 1; continue` |
| P2-7 | `test/preflight-preset-rows.test.mjs:752 / :767 / :770` | 钉 `'0.3.1'` / `'decl-0.3.0'` / `'0.3.0-rc.2'`。本轮设计承诺「同代际重采证据零改动」，但按新通道把证据重采到 0.3.1 后，该用例必红（行为正确、断言过期） | `const rep = SURFACE_EVIDENCE['decl-0.3.0'].representativeVersion`，宿主版本 = rep 的 patch+1；期望代际用 `detectGeneration()` 派生 |
| P2-8 | `test/preflight-preset-rows.test.mjs:462-463` | 新引入字面量 `4`，报文称「低于**插件声明支持的最低协议**」，但全仓无该声明（`git grep -n "minHostProtocol"` ⇒ **0 命中**）⇒ 影子契约 | 在 `lib/host-contract.mjs` 声明 `host.minProtocolVersion` 并由此派生；或改措辞为「低于首个实测代际（0.2.2-rc.5）的协议号」 |
| P2-9 | `.gitignore:7` + `test/fixtures/host-generations/*/node_modules/` | fixture 伪包**全部未入库**（`git ls-files test/fixtures/host-generations` = 26 个文件，node_modules **0 个**；`git log -S"x-nv-fixture-note"` 无记录）。后果：①`unknown/` 的 `0.3.0→0.4.0` 实质改动**不在暂存 diff 里**（只改了 `description`），语义变更不可审计；②任何干净检出跑 `--fixture` 必 `ENOENT`（新块 `:748` 无条件 `cpSync` 该目录） | `git add -f` 伪 `package.json`，或 `.gitignore` 加 `!test/fixtures/**/node_modules/`（内容仅为元数据，无真实模块）；属既有结构性问题，本轮新增了同类依赖点 |
| P2-10 | `docs/COMPATIBILITY.md:661`、`:663` | ①「零网络、**不解包**、不执行」与实现不符（`collect:400` 把文本面物化落盘）；②「槽位**四形态**」与五条正则不符 | 对齐脚本自身 `sourceNote`（`collect:674-676`）：「零网络、不 install / 不 exec、不写宿主目录（文本面物化到暂存）」 |
| P2-11 | `lib/host-compat/generation-manifest.mjs:115/135/155/175/195` + `preset-projection.mjs:33/38` | `family` 成为单一事实源后**无完备性断言**：新代际漏填 `family` ⇒ `isDeclarationFamily` 静默 false ⇒ 行处置反转（更严策略被降级），正是本轮要消灭的静默降级形态 | smoke 增断言：`GENERATION_IDS.filter(g=>g!=='unknown')` 每代 `family ∈ {legacy,declaration}`，且 `family` 与 `presetRowPolicy.use` 的源通道语义一致 |
| P2-12 | `test/fixtures/host-generations/decl-0.2.{0,1,2}/surfaces/surfaces.json` | 新增的 `client.scanFace` 只在 decl-0.3.0 存在（0.2.x 三个证据实测 `undefined`），且无任何消费方读取 ⇒ CHANGELOG「让下游能区分『没证据』与『面没扫到』」对旧代际不成立 | 要么用 npm 通道重采回填 4 份证据，要么把该字段降级为「新通道产物，旧代际视为 core-client-stack（默认）」并在 manifest 注明 |

### 附注（非缺陷，供决策）

- `test/preflight-preset-rows.test.mjs` **不在 CI 门禁内**（`.github/workflows/ci.yml` 只有 `smoke` / `validate-preset` / probe 等步骤）。因此 P2-5/P2-7 与 COMPAT-026 ① 的判别力**只在人工执行时生效**；`smoke` 里的 `--selftest` 门禁（`smoke.mjs` ③b）是进 CI 的，这点做对了。建议把 preflight 测试接入 CI（前置：修 P2-9 的 fixture 入库）。
- `scanSlotsFromAsar` 的扫描面包含 `dsh-api-*`（服务端包）与 `cordis-host*`，对「槽位消费」语义略宽；因面 2 只用「声明包必须命中」判定，宽面不产生假绿，仅登记面偏大（配合 P2-12 的 `scanFace` 披露已可接受）。

---

## 三、我实跑过的验证（可复现）

```
git diff --stat lib/client.js ; git diff --cached --stat -- lib/          → 空 / 仅 2 个 host-compat 文件
node scripts/preflight-preset-rows.mjs --json                            → exit 0, decl-0.3.0, 61=53+1+1+6, fail=0
node scripts/preflight-preset-rows.mjs --fixture …/decl-0.3.0 --json     → exit 0, 与 expected.json 全等
node test/preflight-preset-rows.test.mjs                                 → PREFLIGHT TEST PASSED (25)
node test/smoke.mjs                                                      → SMOKE DONE: 382 passed, 0 failed
node --selftest（变异矩阵 4 例，见 §4）                                   → baseline PASS / mutA 10 红 / mutD 5 红 / mutB 仍 PASS（缺口）
临时 profile × 版本矩阵（0.3.0 / 0.3.0-rc.5 / 0.3.0-rc.1 / 0.3.1）        → 仅 0.3.1 报 staleness，0.3.0 正式版不误报
族谓词新旧逐代比对                                                         → 仅 decl-0.3.0 变化，其余全 EQUIV
证据文件对账（closurePins / domAnchors / slots / scanFace）                → cordis 4.1→4.2、schemastery 3.19→3.20 属实
```

评审过程中**未修改任何产品代码或测试**；所有变异跑测都在 `%TEMP%` 的副本上进行并已清理。

## 四、待验证（不做结论，避免猜测）

1. `docs/COMPATIBILITY.md:650`「sharedPackages 389（上轮 336）」——仅见于 audit 文档表格，我未独立统计 asar 内包数。
2. `:653`「真路由 401 / 假路由 404」与「`fiber.state=ACTIVE`」——audit 文档给了路径与结论，但我未起宿主进程复跑（需运行中的桌面宿主）。
3. manifest 面 1 note「`mainSessionId` 在 0.3.0 的 96 个 client 包内零命中（0.2.2 同一 5 包面内 10 命中）」——未复算（需按 96 包面全扫 asar）；该断言已由 `crossSections.absent` 机检覆盖（面 1 PASS），风险可控。

---

## 五、R1 后闭环补记（由 Coordinator 追加，2026-12-16）

> 本节由 lead 追加，**不是评审人原文**；用于记录 R1 提出项的实际处置，供后续轮次核验。

### P1 闭环（2/2）

| 项 | 处置 | 验证 |
|---|---|---|
| **P1-1** `test/preflight-preset-rows.test.mjs:75` fixture 清单缺 `decl-0.3.0`（新 fixture 成为死数据，当前推荐代际零回归网） | 已把 `'decl-0.3.0'` 加进循环，并在原地写明「新增代际 MUST 在此登记」的教训注释 | 实跑新增一行 `ok decl-0.3.0 fixture：exit=0 generation=decl-0.3.0 verdict=pass（行状态表与 expected.json 全等）`；`PREFLIGHT TEST PASSED (25)` → **(26)** |
| **P1-2** `docs/COMPATIBILITY.md:107/361-367/393/532/592` 代际列表、fixture 树、`pristine=30 格/24 PASS`、「4 代际」等已被实跑证伪 | ①:107 补 `decl-0.3.0` 并声明「清单单一事实源 `GENERATION_IDS`，文档与测试都必须从它派生」；②:361 补 `decl-0.3.0/` 并写明死数据教训；③:393 改为**派生量**（格数 = `GENERATION_IDS.length × 6`，当前 36 格 = 30 PASS + 6 WARN）并显式标注「本文档不承担计数事实源」；④:532/:592 的「4 代际」改为「数量 = `GENERATION_IDS` 长度」 | 逐处回读确认；`--surfaces --json` 实跑 `total=36 pass=30 warn=6 fail=0` 与文档一致 |

### P2 处置（部分闭环，余项保留）

- **P2-3 已修**：`lib/host-contract.mjs:327` 注释里的「protocol = 4」删掉，改为只声明字段路径与下界判据——协议号会随宿主升级而变（0.2.2-rc.5=4、0.3.0-rc.2=5），写进契约就是「文档说 4、实跑 5」的静默不一致。
- **P2-5 已修并补判别力**：`--selftest` 原先只用假名 `demo.slot` 测一条样本，却对外宣称「3 个槽位 × 5 形态」。现改为**遍历全部真实槽位名**（真实名里带 `.`，正是 `escapeRe` 唯一会出错的字符）并新增转义断言。变异验证：`escapeRe` 退化成恒等 ⇒ `FAIL(3)`，逐条报 `shell.overlay 误命中 shellXoverlay` 等；还原后 PASS。正向断言数 45 条（3 槽位 × 5 形态 × 3 引号风格）。
- **P2-7 已修**：`test/smoke.mjs` 新增 ①b「代际族完备性」——每个非 `unknown` 代际必须声明 `family ∈ {legacy,declaration}`、legacy 恰 1、其余为 declaration、`unknown` 必须为 null。变异形态：新增代际忘写 `family` ⇒ 这里先红，而不是等某代静默不验证。
- **P2-10 已修（口径订正）**：`docs/COMPATIBILITY.md` 的「不解包」改为「零网络、不 install、不执行；少量包会解到临时目录读 `package.json`/入口文本」——原表述与 `asarExtractPackage()` 的实际行为不符。
- **P2-11 已修**：见上条 ①b。
- **余项（P2-1 区间比较重复 `compareCore`、P2-2 新包名前缀未入 `regionLiterals`、P2-4 两条自述措辞、P2-6 `collect:417` 缺 optional chaining、P2-8 测试钉 `0.3.1`/`0.3.0-rc.2`、P2-9 `test:462` 影子契约「最低协议 4」、P2-12 `scanFace` 仅 0.3.0 有且无消费方）保留为已知项，随 COMPAT-032（契约锚点改造）/COMPAT-034（客户端钩子入册）一并处理。**

### 门禁复跑（P1 闭环后）

```
node test/smoke.mjs                     → 383 passed / 0 failed
node test/preflight-preset-rows.test.mjs → PREFLIGHT TEST PASSED (26)
node scripts/verify-contract-anchors.mjs → 78 段 / FAIL=0 / WARN=19
node test/validate-preset.mjs            → PRESET VALIDATION PASSED
node scripts/preflight-preset-rows.mjs --json → gen=decl-0.3.0 ok=true 61 行 0 FAIL
node scripts/collect-host-surface-evidence.mjs --selftest → PASS（45 条正向）
```

unresolved_blockers=0；P0=0；P1=0；P2=12；P3=0
