# REVIEW-COMPAT-024-R1 — 平面探测覆盖桌面运行时（P0）

- **审查对象**：COMPAT-024（HEAD `31d7617` + 未提交改动；`git diff` 9 文件 +469/−78，新增 2 文件未跟踪）
- **审查方式**：只读代码审查 + 独立真跑门禁 + 变异验证（临时改文件后按 SHA256 还原）
- **审查者**：Code Reviewer（独立于 Developer；**未修改任何产品代码**）
- **审查时间**：2026-11-19
- **结论**：**NEEDS_CHANGE**（P0 = 0 / P1 = 2 / P2 = 3 / P3 = 7）

---

## 0. 结论摘要

产品代码在**本机真实环境**上达成验收标准 1/3/4/5，显式路径的 fail-closed（标准 2）也正确；但存在两条 P1：

1. **判别力缺口（最关键）**：把「桌面 asar 可用平面」静默过滤掉（= 复现旧缺陷：预检把 npm 全局 0.2.1 当宿主）后，`test/preflight-preset-rows.test.mjs` **仍 21 PASS**、`test/smoke.mjs` **仍 381/0**。新增用例 ① 的断言是**环境条件式**的：桌面平面消失时自动走「无桌面平面环境」分支，只断言「不得伪造 desktop-asar」，因此对核心缺陷零判别力。
2. **隐式路径 fail-open**：`process-ancestor` 源发现桌面应用但 `app.asar` 头损坏时，`sourceProcessAncestor` 丢弃 `built.detail`、静默跳过（probeLog 只记 ppid 不可用），随后落到 profile/npm 全局平面并判 `OK`——与验收标准 2「不得降级成跳过」的字面要求不符。

另有 3 条 P2：纯桌面环境（无 npm 全局）下 43 行 `MODULE_NOT_FOUND` 假 FAIL；契约注释「桌面宿主注入全部 6 个 env」与实测不符（仅 3/6）；P-10 登记不完整（runner 旗标/`profiles` 目录名/shim 名未登记，`ELECTRON_RUN_AS_NODE` 为死常数）。

---

## 1. 独立门禁读数（我自己跑，不采信 Developer 自报）

| 门禁 | 命令 | 实测读数 | Developer 自报 | 一致 |
|---|---|---|---|---|
| smoke | `node test/smoke.mjs` | `SMOKE DONE: 381 passed, 0 failed`，exit 0 | 381/0 | ✅ |
| anchors | `node scripts/verify-contract-anchors.mjs` | `共 78 段；FAIL = 0；WARN = 19`，exit 0 | 78 段 FAIL=0 | ✅ |
| validate-preset | `node test/validate-preset.mjs` | `PRESET VALIDATION PASSED（schema-face: PASS）`，exit 0 | PASSED | ✅ |
| preflight test | `node test/preflight-preset-rows.test.mjs` | `PREFLIGHT TEST PASSED (21)`，exit 0 | 21 用例 | ✅ |
| preflight --json | `node scripts/preflight-preset-rows.mjs --json` | `schemaVersion=2`、`ok=true`、`generation=decl-0.2.2`、`hostVersion=0.2.2-rc.5`、`confidence=desktop`、`plane.channel=desktop-asar`、`plane.hostProtocolVersion=4`、`plane.verdict=PLANE_MISMATCH`、`mixedPlane=true`，exit 0 | 同（验收 1） | ✅ |
| preflight --surfaces | `node scripts/preflight-preset-rows.mjs --surfaces` | `total 30 / pass 24 / warn 6 / skip 0 / fail 0`，exit 0 | 24 PASS/6 WARN/0 FAIL | ✅ |
| preflight --strict | `node scripts/preflight-preset-rows.mjs --strict --json` | exit 1；errors = `STRICT_MIXED_PLANE` + `STRICT_PLANE_MISMATCH` | 未自报 | — |

> 门禁在**变异前基线**与**还原后**各跑一次，读数一致（还原后 SHA256 与基线逐字节相同，见 §7）。

---

## 2. 逐项判定表（A~G 共 20 项）

| # | 项 | 判定 | 一句证据 |
|---|---|---|---|
| A1 | asar `content_base` = `8+payload_size` | **PASS** | `asar-reader.mjs:90` `contentBase = 8 + payloadSize`；`:315` 读取用 `contentBase + offset`；独立实测 padding=3，按 `16+json_size` 读会早 3 字节（`\n}\n{`） |
| A2 | `resolve_entry` link 跳转 + 环检测 | **PASS** | `asar-reader.mjs:180-194`：`:187` 跳数上限、`:189` `chain.includes` 环检测；独立实测 `a→b→c` 解析、`loop1↔loop2` 抛 `ASAR_UNREADABLE`、9 跳拒绝/8 跳通过 |
| A3 | `count_entries` 有界 | **PASS** | `asar-reader.mjs:54` cap=200000、`:215-219` 计数、`:197-212` `seen >= cap` 即 return；独立实测 cap=3 → 3，真档 entryCount=25561 |
| A4 | 代际判定 + asar 内 `hasAgentPreset` | **PASS** | `plane-resolver.mjs:408` 用 `reader.has('dsh/node_modules/@deepseek-ai/dsh-agent-preset/package.json')`（归档内不能 require）；真档该包 0.2.2-rc.5 在场 ⇒ `detectGeneration` → `decl-0.2.2` |
| B5 | `ASAR_UNREADABLE` 真阻断 | **FAIL（部分）** | 显式路径正确：`:358-361`→`:464`→`:698`→`preflight:846-870` exit 3；但**隐式 process-ancestor 路径静默跳过**（`:531-535` 丢弃 detail，`:537-541` reason 只写 ppid 不可用）→ P1-2 |
| B6 | `PLANE_UNUSABLE` 不落后续源 | **PASS** | `plane-resolver.mjs:698` `if (plane.usable !== true) return [plane]`；`preflight:322-328` 就地返回；测试 ③ 断言 `planes.length === 1` 且无 profile-resolve |
| B7 | 隐式 vs 显式语义 | **PASS** | 显式 = `--profile`/`$DSH_PROFILE_DIR`/`$DSH_INSTALL_DIR`/`$DSH_DESKTOP_APP_DIR`/`$DSH_HARNESS_NODE_MODULES`/`--desktop-root`；隐式 = process-ancestor/home-profile 扫描/path；自动探测 profile 以 `preferredProfile` 传入（`preflight:309`、`plane-resolver:566-574`）不可用即跳过 |
| B8 | 静默回退旧行为 | **FAIL** | 隐式 process-ancestor + 损坏 asar ⇒ 落到 npm 全局 0.2.1 且 `verdict=OK`（独立复现，见 §4）；显式路径无此问题 |
| C9 | 变异验证是否变红 | **FAIL** | M1（删 `profiles/desktop`）**全绿**；M2（桌面可用平面静默过滤 = 旧缺陷）**全绿**；M3（字面短路 asar 通道）PT 红/SM 绿 |
| C10 | 5 个新用例独立判别力 | **FAIL（部分）** | ②③④⑤ 有独立判别力（M3 下 ②④⑤ 红）；① 为条件式断言（`test:339-354`），桌面平面消失即走「不得伪造」弱分支 → 对核心缺陷零判别力 |
| D11 | 新模块零 spawn / 零写 | **PASS** | `asar-reader.mjs:43` 仅 `closeSync/fstatSync/openSync/readSync`；`plane-resolver.mjs:36-38` 仅 `existsSync/readFileSync/readdirSync/statSync` + `createRequire` + path；全仓 grep 无 `child_process`/写 API |
| D12 | 无写 `D:\app\dsh` / `~/.dsh` | **PASS** | 同上；新模块无任何写调用，预检脚本本身也不写宿主目录 |
| D13 | process-ancestor 如实标注 | **PASS（带注）** | `plane-resolver.mjs:517` `ppidChain: 'unavailable'` + reason，无伪造；但 `:514` `available` 恒 true，且 `:537-541` 解析成功时报告不披露 ppid 限制 → P3-3 |
| E14 | 新宿主耦合字面量全部入契约 | **FAIL（部分）** | env 6 项 + 5 个 asar 字面量 + item 6.6 已登记（`host-contract:222,312-324`）；`ELECTRON_RUN_AS_NODE`（`:74`，死常数）、`--input-type=module`（`:75`）、`PROFILES_DIR_NAME`（`:90`）、`AGENT_PRESET_REL`（`:86`）、`SHIM_NAMES`（`:615`）未入 `hostPlane` → P2-3 |
| E15 | smoke 双向 ⊆ 真双向 | **PASS（env 项）/ 部分** | `smoke:3297-3315` env 项真双向（`declEnv.length===srcEnv.length` + 两向 `every`）；M4（源码多 `DSH_FAKE_PROBE`）→ 379/2 红、M5（契约多一条）→ 379/2 红；其余 5 个字面量仅「契约→源码」单向 |
| E16 | items 53 / revisions 31 / anchors 78 | **PASS** | 实测 `items=53, revisions=31, last=COMPAT-024`；smoke golden 同步（`smoke:3224,3855,4511`）；anchors 78 FAIL=0 |
| F17 | schemaVersion 1→2 必要性 | **PASS（带注）** | 语义确变（`plane.channel` 由解析平面改为身份平面），`docs:298-344` §7.3 已同步；仓内无消费方钉 1；但 `--surfaces`（`:799`）与 `--explain`（`:1235`）共用常量被连带升 2 → P3-1 |
| F18 | `--desktop-root` 提到身份平面首位 | **PASS（带注）** | `preflight:317-320` 仅调整报告序，`resolvePlanes` 仍按契约 precedence（`:690`）；`desktopRootOverride`（`:989`）+ source `cli:--desktop-root`/via `cli-desktop-root-override`（`:490-493`）双披露；实测 `--desktop-root D:\app\dsh` 与清空 `DSH_INSTALL_DIR` 两态均正确 |
| F19 | `preset-schema-face.mjs` 改动必要性 | **PASS（带注）** | 该文件**在** Developer 自报清单内（任务描述「不在清单」不成立）；改动必要（`:181-182` 改用 `autoDetectProfileDir`，否则 schema-face 仍解析 `profiles/web` 错闭包）；但 `:182` 单候选使「试下一个」兜底失效 → P3-5 |
| F20 | 超范围改动 | **PASS** | `git diff --numstat` 与自报面一致；`git diff -w` 仅差 1 行（在 detectPlane 重写块内，非整文件格式化）；无行尾整文件改写；`.governance/evidence-log.md` +2 为治理机写记录，非产品代码 |

---

## 3. 详细证据

### A. 正确性

#### A1. `content_base` 算法（严格 `8 + payload_size`）

- `lib/host-compat/asar-reader.mjs:88-96`：
  ```js
  const payloadSize = bytes.readUInt32LE(4)
  const jsonSize = bytes.readUInt32LE(12)
  const contentBase = 8 + payloadSize          // :90
  if (16 + jsonSize > contentBase) throw ...   // :93-95 自洽性
  ```
- 读取路径 `:315-319`：`const start = this.header.contentBase + entry.offset`，并做 `start + entry.size > fileSize` 越界检查。
- **独立实测**（`D:\app\dsh\resources\app.asar`，209,083,008 字节）：

  | 字段 | 值 |
  |---|---|
  | `[4:8]` payload_size | 5,671,400 |
  | `[12:16]` json_size | 5,671,389 |
  | `content_base = 8+payload` | **5,671,408** |
  | `16+json_size` | 5,671,405 |
  | padding | **3** |

  按 `content_base` 读 `/dsh/package.json` 头部 = `{\n  "name": "@deepseek-ai/dsh-desktop-runtime"...`（合法 JSON）；
  按 `16+json_size` 读 = `\n}\n{\n  "name": ...`（**早 3 字节**，正是注释所述对齐坑）。
- 结论：算法与读取路径均正确，注释与实测一致。

#### A2. `resolve_entry` link 跳转与环检测

- `asar-reader.mjs:180-194`：`while (typeof node.link === 'string')` → `hops += 1`（`:186`）→ `hops > maxLinkHops` 抛（`:187`）→ `current = node.link` → `chain.includes(current)` 抛环（`:189`）→ `chain.push` → `walkIndex`。
- **独立实测**（纯函数，构造索引）：
  - `a{link:b} → b{link:c} → c{offset:10,size:5}` ⇒ `linkChain=["a","b","c"]`，entry 正确；
  - `loop1↔loop2` ⇒ `ASAR_UNREADABLE: "loop1": link 环于 "loop1"`；
  - 9 跳链 ⇒ `ASAR_UNREADABLE: "n0": link 跳数超过 8`；8 跳链 ⇒ 通过（chain 长 9）。
- 与参考实现 `dsh_asar.py:248-271` 语义一致（`MAX_LINK_HOPS=8`，跳数而非链长）。
- 注：**无自动化用例覆盖** link/环/跳数（P3-6），仅本次手工验证。

#### A3. `count_entries` 有界

- `asar-reader.mjs:54` `ASAR_ENTRY_COUNT_CAP = 200000`；`:215-219` `countEntries(index, cap)`；`:197-212` `iterateEntries` 中 `if (seen >= cap) return`。
- **独立实测**：10 条索引 `countEntries(big, 3)` = 3；默认 = 10；真档 `entryCount()` = 25,561（含目录节点，与参考 `count_entries` 同口径）。

#### A4. 代际判定与 asar 内 `hasAgentPreset`

- `plane-resolver.mjs:230` `detectGeneration({ hostVersion, hasAgentPreset })`；`:408` `hasAgentPreset = reader.has(`${internalNm}/${AGENT_PRESET_REL}`)`，其中 `internalNm = dsh/node_modules`、`AGENT_PRESET_REL = @deepseek-ai/dsh-agent-preset/package.json`。
- **独立实测**：归档内 `dsh/node_modules/@deepseek-ai/dsh/package.json` = `@deepseek-ai/dsh 0.2.2-rc.5`；`dsh/node_modules/@deepseek-ai/dsh-agent-preset/package.json` = `0.2.2-rc.5`；`findEntries(anchor)` 恰 1 命中。
- 真跑：`generation=decl-0.2.2`、`hostVersion=0.2.2-rc.5`、`confidence=desktop`（验收 1 达成）。

### B. fail-closed 语义（最重要）

#### B5. `ASAR_UNREADABLE` 是否真阻断

**显式路径：是。** 调用链：

```
sourceEnvInstallDir (plane-resolver.mjs:462-465)
  → asarPlane (:355) → new AsarReader (:358) 抛 AsarError
  → return { plane:null, detail:'归档不可读（ASAR_UNREADABLE）：…' } (:360)
  → unusable('desktop-asar', …, built.detail) (:464)
  → resolvePlanes:698  if (plane.usable !== true) return [plane]
  → planeVerdict:726-729  PLANE_UNUSABLE
  → preflight:846-870  NOT_RUN + ENV_UNDECIDABLE + process.exit(EXIT.ENV=3)
```

- 测试 ②（`test/preflight-preset-rows.test.mjs:362-400`）实测：magic≠4 / <16 字节 ⇒ exit 3 + `PLANE_UNUSABLE` + reason 含 `ASAR_UNREADABLE`；`parseHeader` 单测两负例均抛 `ASAR_UNREADABLE`。
- **退出码 = 3**（环境不可判定），不是 0/1。

**隐式路径：否（P1-2）。** `sourceProcessAncestor`（`plane-resolver.mjs:523-543`）：

```js
const built = asarPlane({ asarPath, source:'process-ancestor', ... })   // :531
if (built.plane !== null) { seen.add(asarPath); planes.push(built.plane) } // :532-535
// built.plane === null 时：什么都不记，直接跳过
probeLog.push({ source:'process-ancestor', status: planes.length>0 ? 'resolved' : 'unavailable',
                reason: planes.length>0 ? `execPath=…` : probe.reason })   // :537-541
```

`probe.reason` 是「Node 无父进程镜像路径 API…」的固定文案（`:518-519`），**不携带 `built.detail` 的 ASAR_UNREADABLE**。独立复现（伪造 app 根 + 损坏 asar + 清空 PATH）：

```
implicit corrupt-asar planes: [profile-resolve@0.2.1-rc.2 usable=true ×3]
probeLog: [{source:'process-ancestor', status:'unavailable', reason:'Node 无父进程镜像路径 API…'},
           {source:'path', status:'skipped', reason:'PATH 内无 dsh 垫片'}]
verdict: {"verdict":"OK","reason":""}
```

即：桌面应用就在 `execPath` 旁、asar 已损坏，但报告判 `OK`、身份平面退回 npm 全局 0.2.1——**旧缺陷原样复现且不披露损坏**。参考实现 `dsh_plane.py:492` 同样跳过（隐式源语义），但本任务验收标准 2 的字面要求更严（「不得降级成跳过/默认 PASS」）。

#### B6. `PLANE_UNUSABLE` 是否不落后续源

- `plane-resolver.mjs:698` 命中不可用平面即 `return [plane]`，后续 handler 不再执行。
- `preflight:322-328` 在注入全局平面**之前**就返回（注释明确「连注入的全局平面也不得把它救回来」）。
- 测试 ③（`:402-420`）实测：`DSH_INSTALL_DIR` 指向不存在 asar ⇒ exit 3 + `PLANE_UNUSABLE` + `planes.length === 1` + 无 profile-resolve 平面 + reason 含「不落到后续源」。

#### B7. 隐式 vs 显式

| 点 | 类型 | 代码位置 | 不可用时行为 |
|---|---|---|---|
| `--profile` | 显式 | `preflight:308` → `plane-resolver:556` | `PLANE_UNUSABLE` 就地停 |
| `$DSH_PROFILE_DIR` | 显式 | `plane-resolver:556` | 同上 |
| `$DSH_INSTALL_DIR` | 显式 | `:459` | 同上 |
| `$DSH_DESKTOP_APP_DIR` | 显式 | `:483` | 同上 |
| `$DSH_HARNESS_NODE_MODULES` | 显式 | `:547` | 同上 |
| `--desktop-root` | 显式（诊断注入） | `:482-485` | 同上 + `desktopRootOverride` 披露 |
| process-ancestor | 隐式 | `:523` | 跳过 + probeLog |
| home-profile 扫描 | 隐式 | `:575-604` | 跳过 + probeLog |
| path | 隐式 | `:630` | 跳过 + probeLog |
| 自动探测 profile | 隐式偏好 | `preflight:309` → `plane-resolver:566-574` | 跳过并继续扫描 |

未发现「把隐式当显式」或反相的路径。

#### B8. 是否有静默回退旧行为

**有（P1-2）**：隐式 process-ancestor + 损坏 asar ⇒ 落到 npm 全局并判 `OK`（见 B5 复现）。显式路径无此问题。

> 另注：变异 M2 证明「若桌面可用平面未被识别」，报告会静默变成 `decl-0.2.1`/`OK`（旧行为），且当前测试全绿——这是**测试**的判别力缺口（P1-1），不是当前产品代码的路径。

### C. 判别力

#### C9. 变异验证（真做，详见 §4）

- **M1**：删 `PROFILE_CANDIDATE_ORDER` 的 `'profiles/desktop'` ⇒ preflight test **21 PASS**、smoke **381/0**（**未变红**）。
- **M2**：`resolvePlanes` 过滤掉 `channel==='desktop-asar' && usable===true` 的平面（= 复现「预检把 npm 全局当宿主」旧缺陷）⇒ preflight test **21 PASS**、smoke **381/0**（**未变红**）；真实运行读数变为 `exit=0 generation=decl-0.2.1 confidence=profile channel=profile-resolve verdict=OK hostVersion=0.2.1-rc.2 planes=3`。
- **M3**：`asarPlane` 字面短路（恒返回 `{plane:null}`）⇒ preflight test **FAILED (16)**（②④⑤ + 混合平面 + 注入审计 5 项红）、smoke **381/0**（smoke 未覆盖）。

#### C10. 5 个新用例的独立判别力

| 用例 | 位置 | 判别力 | 说明 |
|---|---|---|---|
| ① 本机真跑 | `test:331-360` | **弱（条件式）** | 桌面平面存在时断言 generation/hostVersion/channel/hostProtocolVersion（强）；不存在时走 `:350-354` 弱分支，只断言「不得伪造 desktop-asar」，M2 下通过 |
| ② asar 头损坏 | `:362-400` | **强** | M3 下红；覆盖 exit 3 + PLANE_UNUSABLE + ASAR_UNREADABLE + parseHeader 单测 |
| ③ 显式 env 不可用 | `:402-420` | **强** | 断言 `planes.length===1` + 无 profile-resolve + reason 含「不落到后续源」；若 `resolvePlanes` 继续扫描即红 |
| ④ PLANE_MISMATCH | `:422-453` | **强** | 断言 verdict/≥2 代际/secondary 代际/`--strict` 升红；M3 下红 |
| ⑤ 桌面根缺失 | `:455-475` | **强** | 断言 exit 3 + PLANE_UNUSABLE + `desktopRootOverride` + reason 含 `resources/app.asar` + 无异常栈；M3 下红 |

**结论**：① 是「环境条件式恒真」的典型——在本机（桌面平面可用）它强，但一旦回归导致桌面平面消失，它自动切换到弱分支并通过。应改为：**先判定环境是否具备桌面平面**（如 `process.env.DSH_INSTALL_DIR` 含 `.asar` 且文件存在，或 `DSH_NODE_EXECUTABLE` 旁存在 `resources/app.asar`），具备则**强制**要求 `channel==='desktop-asar'`，不具备才允许降级分支。

### D. 只读与副作用

#### D11. 零 spawn / 零写

- `asar-reader.mjs:43`：`import { closeSync, fstatSync, openSync, readSync } from 'node:fs'`。
- `plane-resolver.mjs:36-38`：`existsSync, readFileSync, readdirSync, statSync` + `createRequire` + `dirname, join`。
- 全文件 grep `spawn|execFile|execSync|child_process|writeFile|appendFile|mkdir|rmSync|unlink|copyFile|rename|createWriteStream`：**仅注释命中**（`:32`、`:28`、`:499`、`:504`、`:519`、`:658`）。
- `openSync` 仅以 `'r'` 打开（`asar-reader.mjs:244`、`:324`）。

#### D12. 无写 `D:\app\dsh` / `~/.dsh`

- 新模块无任何写 API；预检脚本本身也不写宿主目录。`test/preflight-preset-rows.test.mjs` 只写 `os.tmpdir()` 下的临时 fixture（非产品代码，且 `finally` 清理）。

#### D13. process-ancestor 如实标注

- `plane-resolver.mjs:506-521`：`ppidChain: 'unavailable'`（`:517`）+ 明确 reason（`:518-519`），**无伪造**。
- 但 `:514` `available: executables.length > 0` 恒 true（`process.execPath` 永远存在），字段语义失真；且 `:537-541` 解析成功时 `sourceStatus.reason` 只列 `execPath=…`，不披露 ppid 链未实现（P3-3）。

### E. 契约纪律（P-10）

#### E14. 新宿主耦合字面量登记情况

| 字面量 | 位置 | 是否入 `regionLiterals.hostPlane` |
|---|---|---|
| `DSH_INSTALL_DIR` / `DSH_DESKTOP_APP_DIR` / `DSH_HARNESS_NODE_MODULES` / `DSH_PROFILE_DIR` / `DSH_HOME` / `DSH_NODE_EXECUTABLE` | `plane-resolver.mjs:60-69` | ✅ `host-contract:315` |
| `resources/app.asar` | `:77-78` | ✅ `:317` |
| `resources/runtime/versions.json` | `:76` | ✅ `:318` |
| `desktop-runtime.json` | `:88` | ✅ `:320` |
| `release.hostProtocolVersion` | `:422` | ✅ `:321` |
| `@deepseek-ai/dsh/package.json` | `:84` | ✅ `:323` |
| `ELECTRON_RUN_AS_NODE` | `:74`（**死常数**，无消费方） | ❌ |
| `--input-type=module` | `:75`（用于 `runner.moduleFlag`） | ❌ |
| `profiles`（目录名） | `:90` | ❌ |
| `@deepseek-ai/dsh-agent-preset/package.json` | `:86` | ❌（item 5.7 有登记，但 `hostPlane` 无） |
| `dsh.exe/dsh.CMD/...`（shim 名） | `:615` | ❌ |
| `ASAR_ENTRY_COUNT_CAP=200000` / `MAX_LINK_HOPS=8` | `asar-reader.mjs:54,57` | ❌（smoke 只扫 `plane-resolver.mjs`） |

#### E15. smoke 双向 ⊆ 是否真双向

- `test/smoke.mjs:3297-3315`：
  ```js
  const srcEnv = [...new Set([...planeSrc.matchAll(/'(DSH_[A-Z_]+)'/g)].map(m => m[1]))].sort()
  const declEnv = [...(hp?.envVars ?? [])].sort()
  ... declEnv.length === srcEnv.length && declEnv.every(v => srcEnv.includes(v)) && srcEnv.every(v => declEnv.includes(v))
  ```
  env 项**真双向**（长度相等 + 两向包含）。
- 其余 5 个 asar 字面量只做 `planeSrc.includes(needle)`（契约→源码单向），源码新增未登记字面量不会红。
- **实测**：M4（源码加 `'DSH_FAKE_PROBE'`）⇒ smoke `379 passed, 2 failed`（红）；M5（契约加 `'DSH_FAKE_PROBE'`）⇒ smoke `379 passed, 2 failed`（红）。env 项双向成立。

#### E16. items/revisions/anchors 同步

- 实测 `hostContract.items.length === 53`、`revisions.length === 31`、`revisions.at(-1).task === 'COMPAT-024'`、`faces.length === 6`。
- smoke golden 同步：`smoke:3224`（53 项/面分布 11/14/8/7/7/6）、`smoke:3855`（`awareness: 2`）、`smoke:4511`（`rp5.contract.items.length === 53`）。
- anchors：`共 78 段；FAIL = 0；WARN = 19`（item 6.6 `line:null` 不产生行锚，段数不变）。

### F. 兼容性与范围

#### F17. `schemaVersion` 1→2

- `preflight:76-84` 升版理由：`plane.channel/via/hostVersion/dshPackage` 语义由「解析平面」改为「身份平面」，旧值保留在 `plane.resolver`；新增 `generation/hostProtocolVersion/asarPath/planes[]/verdict/reason/sourceStatus` 与 `confidence:'desktop'`。**语义确变，升版合理**。
- `docs/COMPATIBILITY.md:298-344` §7.3 已同步（示例与说明）。
- 仓内消费方：`test/preflight-preset-rows.test.mjs` 不检查 `schemaVersion`；`scripts/collect-host-surface-evidence.mjs` 不消费预检输出；CI 未调用预检。**无仓内断裂**。
- 注：`SCHEMA_VERSION` 同时被 `--surfaces`（`:799`）与 `--explain`（`:1235`）复用，二者 schema 未变却被连带升 2（实测 `--surfaces --json` 输出 `"schemaVersion": 2`）→ P3-1。

#### F18. `--desktop-root` 提到身份平面首位

- `preflight:317-320`：仅在 `desktopRoot !== null` 时把 `source==='cli:--desktop-root'` 的平面移到首位；`resolvePlanes` 本身仍严格按契约 precedence（`:690`）。
- 披露：`plane.desktopRootOverride=true`（`:989`）+ 平面 `source='cli:--desktop-root'` / `via='cli-desktop-root-override'`（`:490-493`）+ 人类可读头行（`:1022`）。
- 实测两态：
  - `--desktop-root D:\app\dsh`（`DSH_INSTALL_DIR` 在场）⇒ 同 asar 去重，身份平面 source 仍 `env:DSH_INSTALL_DIR`，`desktopRootOverride=true` 披露；
  - 清空 `DSH_INSTALL_DIR` + `--desktop-root D:\app\dsh` ⇒ `channel=desktop-asar via=cli-desktop-root-override hostVersion=0.2.2-rc.5 generation=decl-0.2.2 override=True`，process-ancestor 合并进 `alsoVia`。
- 结论：合理（诊断覆盖必须能压过 precedence 才有用），且披露充分；`confidence` 仍为 `desktop` 未标 override，但 `source/via/desktopRootOverride` 已可审计（P3 级注）。

#### F19. `preset-schema-face.mjs` 改动

- 该文件**在** Developer 自报改动面内（`test/fixtures/host-surfaces/preset-schema-face.mjs | +10/−1`），任务描述「不在清单」不成立。
- 改动必要：`:181-182` 改用 `autoDetectProfileDir`，否则 schema-face 仍硬编码 `profiles/web`，与预检/validate-preset 的桌面 profile 不一致，schema 校验会落在错误闭包。
- 注：`:182` `candidates = detected === null ? [] : [detected]` 使 `:190` 的「试下一个」兜底失效——若探测到的 profile 不能解析 `@deepseek-ai/cordis`，直接返回 `source:'none'`，不再回退 `web/profiles/home`（P3-5）。

#### F20. 超范围改动

- `git diff --numstat`：`.governance/evidence-log.md 2/0`、`README 2/2`、`docs 25/4`、`host-contract 29/2`、`preflight 206/59`、`preset-schema-face 10/1`、`preflight test 159/3`、`smoke 30/5`、`validate-preset 6/2` —— 与自报面一致。
- `git diff -w` 仅比 `git diff` 少 1 插入/1 删除（在 `detectPlane` 重写块内），**非整文件格式化/行尾改写**。
- `.governance/evidence-log.md` +2 为 change-triage 机写记录（治理产物，非产品代码）；`.governance/change-triage/COMPAT-024.json` 未跟踪，属治理侧。
- 未发现顺手重构/无关格式化。

---

## 4. 变异验证记录（第 9 项，最关键）

**方法**：备份目标文件到 `%TEMP%\nv-review-c024\`，字符串替换注入变异，跑门禁，`finally` 还原，最后核 SHA256 与 `git status`。

### M1 — 删 `profiles/desktop` 候选

```diff
-  'profiles/desktop',
   'profiles/web',
```
（`lib/host-compat/plane-resolver.mjs:112`）

| 门禁 | 结果 |
|---|---|
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (21)**，exit 0 |
| `node test/smoke.mjs` | **SMOKE DONE: 381 passed, 0 failed**，exit 0 |

**未变红。** 原因：身份平面来自 `env:DSH_INSTALL_DIR` 的 desktop-asar，不依赖 profile 候选序；测试未断言 `plane.profile` 的具体值。

### M2 — 桌面可用平面静默过滤（复现旧缺陷）

```diff
-    const produced = handler()
+    const produced = handler().filter((plane) => !(plane.channel === 'desktop-asar' && plane.usable === true))
```
（`plane-resolver.mjs:696`）

| 门禁 | 结果 |
|---|---|
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST PASSED (21)**，exit 0 |
| `node test/smoke.mjs` | **SMOKE DONE: 381 passed, 0 failed**，exit 0 |
| `node scripts/preflight-preset-rows.mjs --json` | `exit=0 generation=decl-0.2.1 confidence=profile channel=profile-resolve verdict=OK hostVersion=0.2.1-rc.2 planes=3` |

**未变红，且真实读数正是旧缺陷**（`decl-0.2.1` / `0.2.1-rc.2` / `profile-resolve`）。这是本次审查最重要的发现：**测试对核心缺陷零判别力**。

### M3 — 字面短路 desktop-asar 通道

```diff
 function asarPlane({ ... }) {
+  return { plane: null, detail: 'mutated: asar channel short-circuited' }
   let reader
```
（`plane-resolver.mjs:355`）

| 门禁 | 结果 |
|---|---|
| `node test/preflight-preset-rows.test.mjs` | **PREFLIGHT TEST FAILED (16)**，exit 1；红项 = ② asar 头损坏、④ PLANE_MISMATCH、⑤ 桌面根不存在、端到端混合平面、注入可审计性 |
| `node test/smoke.mjs` | **SMOKE DONE: 381 passed, 0 failed**，exit 0 |

**PT 红 / SM 绿。** 说明负例用例有判别力，但 smoke 不覆盖桌面平面识别。

### M4 — 源码多一个 `DSH_*` 字面量

```diff
   home: 'DSH_HOME',
+  fakeProbe: 'DSH_FAKE_PROBE',
```
（`plane-resolver.mjs:65`）

`node test/smoke.mjs` ⇒ **379 passed, 2 failed**，exit 1（红）。源码→契约方向成立。

### M5 — 契约多一条 `envVars`

```diff
- envVars: [..., 'DSH_NODE_EXECUTABLE'],
+ envVars: [..., 'DSH_NODE_EXECUTABLE', 'DSH_FAKE_PROBE'],
```
（`lib/host-contract.mjs:315`）

`node test/smoke.mjs` ⇒ **379 passed, 2 failed**，exit 1（红）。契约→源码方向成立。

### 还原核验

| 文件 | 基线 SHA256 | 还原后 SHA256 | 一致 |
|---|---|---|---|
| `lib/host-compat/plane-resolver.mjs` | `143CF0E6D36C5E303AFD1398F57810467355675E509F584C73C50AA1CD78F4B0` | 同左 | ✅ |
| `lib/host-contract.mjs` | `AFC9958054A008A88DBB5E1A3AE4818E6683A12C7FBEA01580130BC27D1CE549` | 同左 | ✅ |
| `lib/host-compat/asar-reader.mjs`（未变异） | `FD99CBB6A2649BCEA1EB73DD38486495536DA7113A3BA68860C9581C2ABA6FC4` | 同左 | ✅ |
| `scripts/preflight-preset-rows.mjs`（未变异） | `C703FE7004984940C78435AAC8C3D52A5DFA80A12B921C783E86505ECC593984` | 同左 | ✅ |

还原后 `git status --porcelain` 与基线完全一致（9 个 ` M` + 2 个 `??`），`git diff --stat` = `9 files changed, 469 insertions(+), 78 deletions(-)`。**无残留。**

---

## 5. 阻断项（P1）

### P1-1 测试对核心缺陷零判别力（变异 M2 全绿）

- **问题**：把桌面 asar 可用平面静默过滤（= 旧缺陷「预检把 npm 全局当宿主」）后，`test/preflight-preset-rows.test.mjs` 仍 21 PASS、`smoke` 仍 381/0。
- **证据**：
  - `test/preflight-preset-rows.test.mjs:339` `desktopPlane = report?.plane?.planes?.find(p => p.channel==='desktop-asar' && p.usable===true)`；
  - `:342-349` 仅在 `desktopPlane !== undefined` 时断言 generation/hostVersion/channel；
  - `:350-354` 否则只断言「不得伪造 desktop-asar」+「verdict 存在」——M2 下 `verdict='OK'`，通过；
  - 顶层「真实仓内真跑」（`:83-122`）的 `knownDecl` 含 `decl-0.2.1`，M2 下 `generation=decl-0.2.1` 也通过。
- **修法**：把 ① 改为**环境感知的强断言**：
  ```js
  const hasDesktopApp = /\.asar/i.test(process.env.DSH_INSTALL_DIR ?? '')
    || existsSync(join(dirname(process.env.DSH_NODE_EXECUTABLE ?? ''), 'resources', 'app.asar'))
  if (hasDesktopApp) {
    if (report.plane?.channel !== 'desktop-asar') bad.push('本机具备桌面 asar 但身份平面不是 desktop-asar（旧缺陷回归）')
    if (report.generation !== 'decl-0.2.2') bad.push(...)
  }
  ```
  并在 smoke 增加一条「本机具备桌面 asar ⇒ preflight 身份平面 = desktop-asar」的端到端断言（或让 preflight test 的 ① 在 CI 无桌面环境下显式 SKIP 而非 PASS）。

### P1-2 隐式 process-ancestor 路径把损坏 asar 降级为跳过（fail-open）

- **问题**：桌面应用在 `execPath` 旁、`app.asar` 头损坏时，`sourceProcessAncestor` 丢弃 `built.detail`、静默跳过，随后落到 npm 全局平面并判 `OK`——与验收标准 2「不得降级成跳过/默认 PASS」不符。
- **证据**：
  - `plane-resolver.mjs:531-535` `if (built.plane !== null) { … }`，`null` 时无任何记录；
  - `:537-541` `reason: planes.length>0 ? 'execPath=…' : probe.reason`，`probe.reason` 是 ppid 固定文案（`:518-519`），不含 `ASAR_UNREADABLE`；
  - 独立复现（伪造 app 根 + 损坏 asar）：`planes=[profile-resolve@0.2.1 ×3]`、`verdict=OK`、probeLog 无 ASAR_UNREADABLE。
- **修法**：`sourceProcessAncestor` 在 `built.plane === null` 时把 `built.detail` 写入 probeLog（`status:'unavailable', reason: built.detail`），并考虑：当 `execPath`/`DSH_NODE_EXECUTABLE` 明确指向一个**存在但不可读**的 `resources/app.asar` 时，产出一个 `usable:false` 的 `PLANE_UNUSABLE` 平面（显式信号），使 `planeVerdict` 判 `PLANE_UNUSABLE` 而非 `OK`。至少必须让报告出现 `ASAR_UNREADABLE` 字样。

---

## 6. 非阻断项（P2 / P3）

### P2-1 纯桌面环境（无 npm 全局）⇒ 43 行 `MODULE_NOT_FOUND` 假 FAIL

- **证据**：模拟 `DSH_HOME=<空>`、`DSH_PROFILE_DIR=''`、`PATH=<空>`、`DSH_INSTALL_DIR=<桌面 asar>` 运行 `--json`：`summary = {total:61, pass:10, knownDrop:1, knownVariant:1, warn:0, fail:43, notRun:6}`，errors 全为 `MODULE_NOT_FOUND`，exit 1；`plane.resolver` 缺失、`ctx.plane = primary`（`preflight:901`），行检查在 asar 内部路径上 `createRequire` 失败（`preflight:462-469`），回退 `globalRoot=null` 后判包缺失。
- **影响**：只有桌面应用、没装 npm 全局 CLI 的用户（本任务的目标用户形态）会看到 43 行 FAIL，误以为预设损坏；修复前该环境是 exit 3 `NOT_RUN`（推断，基于旧 `detectPlane` 逻辑，未回滚实跑）。
- **修法**：当 `resolver === null` 且身份平面为 desktop-asar 时，行检查应报专用码（如 `PLANE_CLOSURE_UNRESOLVED`）并整体 `NOT_RUN`，或从 asar 索引读 `package.json` 做存在性检查（`AsarReader.readJson` 已具备该能力），而不是把「闭包不可达」渲染成「包缺失」。

### P2-2 契约 item 6.6 注释「桌面宿主注入全部 6 个 env」与实测不符

- **证据**：本会话 `process.env` 仅有 `DSH_INSTALL_DIR`、`DSH_PROFILE_DIR`、`DSH_NODE_EXECUTABLE`（+`DSH_HOME`/`DSH_PROFILE`/`DSH_SESSION_ID`/`DSH_SHELL`/`DSH_WEB_URL`），**无** `DSH_DESKTOP_APP_DIR`、`DSH_HARNESS_NODE_MODULES`；全 asar（209MB）字符串扫描：`DSH_DESKTOP_APP_DIR` **0 次**、`DSH_HARNESS_NODE_MODULES` **0 次**，而 `DSH_INSTALL_DIR` 25 次、`DSH_NODE_EXECUTABLE` 20 次、`DSH_PROFILE_DIR` 19 次。
- **位置**：`lib/host-contract.mjs:314` 注释「本机实测：桌面宿主向子进程注入全部 6 个」。
- **修法**：改为「本机实测注入 3 个（`DSH_INSTALL_DIR`/`DSH_PROFILE_DIR`/`DSH_NODE_EXECUTABLE`）；`DSH_DESKTOP_APP_DIR`/`DSH_HARNESS_NODE_MODULES` 为契约事实（`host.install.env_overrides` / `host.planes.env`），本机未观测到注入」。

### P2-3 P-10 登记不完整

- **证据**：见 §3 E14 表——`ELECTRON_RUN_AS_NODE`（死常数）、`--input-type=module`、`profiles` 目录名、`dsh-agent-preset` 包名、shim 名、asar-reader 的 cap/hops 均未入 `regionLiterals.hostPlane`，smoke 也不扫 `asar-reader.mjs`。
- **修法**：把 `runnerFlag`/`runnerModuleFlag`/`profilesDirName`/`agentPresetRel`/`shimNames` 补进 `hostPlane`，并让 smoke 的源码面同时扫 `asar-reader.mjs`；删除未消费的 `runnerFlag` 或将其用于报告。

### P3 清单

| # | 项 | 证据 | 建议 |
|---|---|---|---|
| P3-1 | `--surfaces`/`--explain` 被连带升 `schemaVersion=2` | `preflight:799`、`:1235` 共用 `SCHEMA_VERSION`；实测 `--surfaces --json` 输出 2 | 拆常量（row 报告 2，surfaces/explain 保持 1）或在文档声明 |
| P3-2 | 文档风险表 RISK-C11 仍写「preflight 取后者」 | `docs/COMPATIBILITY.md:501`（未在本次 diff 内） | 改为「修复前取后者；COMPAT-024 后取桌面（身份平面）」 |
| P3-3 | process-ancestor 披露不完整 | `plane-resolver.mjs:514` `available` 恒 true；`:537-541` 解析成功时不披露 ppid 链未实现 | 报告 `sourceStatus` 增 `ppidChain:'unavailable'` 字段 |
| P3-4 | 移植偏差未测试 | `parseIndex` 搜首个 `{`（参考只裁末 `}`）；`readJson` 兜底裁剪；无前缀时锚点不要求「恰 1 命中」（参考 `dsh_plane.py:264-266` 要求 exactly one）；`_sibling_executable` 未移植 | 补单测或在注释标注偏差理由 |
| P3-5 | `preset-schema-face.resolvePlane` 单候选丢失兜底 | `preset-schema-face.mjs:182` `candidates = detected === null ? [] : [detected]`，`:190` 注释「试下一个」已失效 | 保留 `PROFILE_CANDIDATE_ORDER` 全序尝试，或改注释 |
| P3-6 | link/环/跳数无自动化用例 | 仅本次手工验证（§3 A2） | 在 `test/preflight-preset-rows.test.mjs` 或新单测中补纯函数用例 |
| P3-7 | 身份平面对象混入解析平面字段 | `preflight:359-364` `primary.dshDir = resolverPlane?.dshDir`、`primary.profile = resolverPlane?.profile` | 在文档/字段名上区分，或把 `profile` 移到 `resolver`（当前 docs 示例把它放在身份平面下，属有意设计，需明示） |

---

## 7. 还原核验（纪律）

- 变异仅触及 `lib/host-compat/plane-resolver.mjs` 与 `lib/host-contract.mjs`（M4/M5），全部在 `finally` 中从 `%TEMP%` 备份还原。
- 还原后 SHA256 与基线逐字节一致（见 §4 表）。
- 还原后 `git status --porcelain`：
  ```
   M .governance/evidence-log.md
   M README.md
   M docs/COMPATIBILITY.md
   M lib/host-contract.mjs
   M scripts/preflight-preset-rows.mjs
   M test/fixtures/host-surfaces/preset-schema-face.mjs
   M test/preflight-preset-rows.test.mjs
   M test/smoke.mjs
   M test/validate-preset.mjs
  ?? .governance/change-triage/COMPAT-024.json
  ?? lib/host-compat/asar-reader.mjs
  ?? lib/host-compat/plane-resolver.mjs
  ```
- `git diff --stat` = `9 files changed, 469 insertions(+), 78 deletions(-)`（与基线一致）。
- 未 commit、未写 `.governance/`、未修改任何产品代码（仅本报告文件为新增交付物）。

---

## 8. 附：独立核验命令

```sh
# 门禁
node test/smoke.mjs
node scripts/verify-contract-anchors.mjs
node test/validate-preset.mjs
node test/preflight-preset-rows.test.mjs
node scripts/preflight-preset-rows.mjs --json
node scripts/preflight-preset-rows.mjs --surfaces
node scripts/preflight-preset-rows.mjs --strict --json

# asar 事实（独立脚本，%TEMP% 下）
#   payload_size=5671400 / json_size=5671389 / content_base=5671408 / padding=3
#   content_base 读 /dsh/package.json → 合法 JSON；16+json_size 读 → "\n}\n{" 早 3 字节
#   anchor=@deepseek-ai/dsh 0.2.2-rc.5；agent-preset 0.2.2-rc.5；entryCount=25561
#   desktop-runtime.json release={version:0.2.2-rc.5, hostProtocolVersion:4, nodeVersion:24.21.0}
```

---

**最终判定：NEEDS_CHANGE**（P0=0 / P1=2 / P2=3 / P3=7）。产品代码在真实环境达成验收 1/3/4/5，显式路径 fail-closed 正确；阻断项为「测试对核心缺陷零判别力」与「隐式 process-ancestor 损坏 asar 静默跳过」。
