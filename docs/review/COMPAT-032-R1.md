# REVIEW COMPAT-032-R1 — 契约锚点改为内容定位（增量一）

| 项 | 值 |
|---|---|
| 任务 | COMPAT-032 增量一：行号从「声明事实」降级为「测量结果」 |
| 审查对象 | 工作区未提交改动：新增 `lib/host-compat/anchor-resolver.mjs`（217 行）、`test/smoke.mjs`（+57/−9）、`README.md`（计数 383→384）；随同的 `CHANGELOG.md` 增量段（L7-L14） |
| 审查者 | reviewer-compat032（独立 Code Reviewer，未参与实现） |
| 轮次 | R1 |
| 时间 | 2026-12-16 |
| 方法 | 只读审阅 + **自建实验**（内存突变 / 真实文件突变 + 写后还原 + SHA256 校验）；未修改任何产品代码或测试 |

---

## 结论

结论：NEEDS_CHANGE

**一句话**：`unresolved` / `ambiguous` 两条路径本身确实会让 F5d/F5d′ 变红（实测成立），但新判据把「声明区间内的构造被删」这一形态——旧实现 28/28 全红——退化为 **3/28 红、25/28 被 `relocated` 吞成 `info`（绿）**；同时一条**同形态但完全错误**的 `line` 声明（`L1271-L1281 → L500-L510`）实测 `SMOKE DONE: 384 passed, 0 failed`。即：本增量对「构造真的没了」的判别力出现**实测退化**，而 CHANGELOG 宣称的恰是相反结论（"构造真的没了，仍然红"）。此外重定位落点在真实数据上 **17 项无一命中真值**（偏差 −92…+31 行），`relocated` 的 `info` 输出会把人引向错误位置。

---

## 机器可读声明（治理 hook）

unresolved_blockers=3；P0=1；P1=2；P2=5；P3=4

> 口径：`unresolved_blockers = P0 + P1 = 3`（沿用本仓 `docs/review/UX-063-P0A-DR1.md` L8 的「P0/P1 计为 unresolved_blockers」）；P2/P3 为非阻断备注。硬门槛「P0 阻塞 = 0」不通过 ⇒ 结论必为 `NEEDS_CHANGE`（与 `docs/review/COMPAT-005-R1.md` L8 同款判定）。

---

## 一、必查清单逐条结论

| # | 检查项 | 结果 | 关键证据 |
|---|--------|------|----------|
| 1 | 判别力是否真的保住 | **FAIL** | 见 §2.1：`unresolved` 路径成立（E2 红），但「构造被删」25/28 被吞成 info（J 实验）；`line` 同形态错误值实测全绿（E4） |
| 2 | `as-declared` 口径与改前等价 | **PASS** | 见 §2.2：22 范围项 + 6 单行项**逐项 0 差异**；`tokens[0]` bug 已修、无残留；注释所称「11 项」实测恰为 11 |
| 3 | 重定位排序规则合理性 | **FAIL** | 见 §2.3：`distance` 置顶在真实数据上 0/17 正确；`inside`/`count` 是**不可达排序键**（逻辑上永不可能改变输出） |
| 4 | 歧义判据 `rivals = 距离相同` | **FAIL** | 见 §2.4：过松（decoy 近 1 行即静默误定位 C2）与过严（4:1 证据仍判 ambiguous C4）同时存在；文档口径与代码不一致 |
| 5 | 是否仍有绝对行号断言（实测） | **PASS（符合预期，未被本次覆盖）** | 见 §2.5：实测插入 40 行仍有 6 条断言变红；F5d′ 已修好，**但 F5d 仍红 2 项假警报**，且 `COMPAT-013 F3` 是新增红项、不在"已知剩余"清单 |
| 6 | `resolveAll` 死代码风险 | **FAIL** | 见 §2.6：全仓零调用方；`isBlank` 参数同样零调用方（两条分支皆为死代码）；建议删除或接到 `verify-contract-anchors.mjs` |
| 7 | 文档一致性 | **FAIL** | 见 §2.7：4 处表述与代码/事实不符（含一处"同一实现"的**可证伪断言**） |
| 8 | 回归 | **PASS** | 见 §2.8：smoke 384/0、verify 78 段 FAIL=0、validate-preset PASSED、preflight 26 PASSED，四项全部自跑复现 |

---

## 二、逐条详证

### 2.1 【P0】判别力：`unresolved`/`ambiguous` 成立，但「构造消失」被重定位吞掉

**(a) `unresolved` / `ambiguous` 两条路径确实会红 —— PASS（部分验收点成立）**

- 真实文件实验 E2（把契约 2.5 的 `symbol` 改成不存在的构造）：实测 `FAIL COMPAT-012 N2 F5d … bad=["2.5:全文件零命中（构造可能已不存在）"]`，`SMOKE DONE: 382 passed, 2 failed`。⇒ `lib/host-compat/anchor-resolver.mjs:140-142` 的 fail-closed 有效，F5d 确实因此变红。
- `ambiguous` 无真实契约用例可触发，但解析器自测（`test/smoke.mjs:3762-3764`）与我构造的合成样本（C3/C4）均判 `ambiguous` 且会导致红。⇒ 分支可达。

**(b) 但「构造被删」不再是「红」——判别力由 28/28 退化为 3/28 —— FAIL（阻塞）**

实验 J（内存突变，真实契约、真实文件内容；把每条目的**声明区间内容**整段抹空＝构造消失，然后分别喂旧判据与新解析器）：

| 判据 | 变红条目数 |
|---|---|
| 改前（`cands.some(c => span.some(l => l.includes(c.tok)))`） | **28 / 28** |
| 改后（`resolveAnchor` → `unresolved`/`ambiguous`） | **3 / 28**（仅 5.1、6.1、6.2） |
| 改后判 `relocated`（info，**绿**） | **25 / 28** |

典型样例（完整表见 §3 表 J）：

| 条目 | 声明 | 构造本体删除后新判据 | 落点 | 为何不红（幸存候选） |
|---|---|---|---|---|
| 2.5 | `L1271-L1281` | `relocated`（绿） | `L1179` | `位置参数×1, remote.settings×2, remote×38 …` |
| 2.6 | `L1282-L1297` | `relocated`（绿） | `L1265` | `remote.session×2, session×191 …` |
| 2.13 | `L7704-L7736` | `relocated`（绿） | `L78` | `settings.section×1, shell.overlay×9 …` |
| 3.1 | `L1633-L1640` | `relocated`（绿） | `L1516` | `[data-phase]×5, active×91 …` |

根因（`lib/host-compat/anchor-resolver.mjs:109-142`）：`unresolved` 的唯一条件是**该条 symbol 解析出的全部候选 token 在整份文件里一次都不出现**。而 `test/smoke.mjs:3606-3625` 的 `symbolCandidates` 对 tier-3 裸词只排除 49 个通用词，实际候选集里充斥着 `remote`×39、`session`×191、`update`×26、`order`×312、`list`×103 这类高频词（§3 表 L）。只要这些词在文件里还留着**任何一处**，该条目就**永远不可能** `unresolved`。这与 `lib/host-compat/anchor-resolver.mjs:28` 的自我描述「保留的是『构造必须存在且可定位』」和 `CHANGELOG.md:10` 的「构造真的没了，仍然红」不符。

**(c) 一条同形态但完全错误的 `line` 声明现在 100% 全绿 —— FAIL**

实验 E4（真实文件 + 真实 smoke 进程）：把契约 2.5 的 `line` 由 `'L1271-L1281'` 改为 `'L500-L510'`（形态相同、位置完全错误，区间内无任何 2.5 构造）：

```
info COMPAT-032 范围型锚点重定位（行号漂移，非断裂）1 项: 2.5 L500-L510→L1179(exact)
SMOKE DONE: 384 passed, 0 failed
```

对照实验 E1（改成 `'L500'`，形态改变）：只有 `COMPAT-012 F5d/F5d′` 的 **golden 计数**（22/6 → 21/7）和 `COMPAT-014 A-F9` 变红，`bad=[]`——即**没有任何锚点级判据发现声明是错的**。

⇒ 契约 `line` 字段在 F5d/F5d′ 面上**已不再被验证**（仅剩 `COMPAT-003 F5b` 的「首个行号 ≤ 文件总行数」兜底，见实验 A：`'L99990-L99999'` 只触发 F5b）。这与增量目标一致（"行号降级为测量结果"），但**必须**在断言标题/文档中如实降级描述——当前 `test/smoke.mjs:3716` 的断言标题仍写「范围有效 ∧ **锚点在范围内命中**」，属**事实性失实**（该子句已恒真）。

**(d) 守护判据的判据本身覆盖不足（P2 级，见 P2-4）**

`test/smoke.mjs:3761` 的「构造被删」样本是 `tokens: ['noSuchConstructAnywhere(']`——它测的是「token 从未存在」，而不是「构造被删、其描述性词语仍散落文件各处」。三种样本全部只传**单个 token**，因此 `lib/host-compat/anchor-resolver.mjs:145-157` 的多候选路径（`inside`/`count`/`primary` 选择）**完全没有被测到**——而真实数据的误定位恰恰全部发生在多候选路径上。

---

### 2.2 【PASS】`as-declared` 口径与改前等价

实验 A（在真实契约上，对 22 范围项 + 6 单行项逐项跑**两套实现**并比对）：

- 旧：`cands.some(c => span.some(l => l.includes(c.tok)))` / `cands.some(c => srcLine.toLowerCase().includes(c.tok.toLowerCase()))`
- 新：`resolveAnchor(...).status === 'as-declared'`
- 结果：`rangeItems=22 singleItems=6 diffCount=0` ⇒ **完全等价，零差异**。
- 「初版只查 `tokens[0]`」的 bug 已修：代码 `lib/host-compat/anchor-resolver.mjs:122` 用 `toks.reduce(...)` 求和**全部**候选；注释 `:120` 所称「22 项范围条目里 11 项被误报 relocated」经实测**恰为 11 项**（2.5/2.6/2.7/2.9/2.10/2.14/4.6/5.2/5.4/6.2/6.4，其 `tokens[0]` 均为 `位置参数`/`必填铸造`/`快照服务`/… 这类**中文散文串**，只查首个必然落空）⇒ **注释所述教训属实，无残留**。

**但等价性的代价必须披露**（非本增量引入，但被本增量固化）：`as-declared` 只要「**任一**候选在区间内出现一次」即成立，而候选含 `remote`/`update` 这类高频词 ⇒ 漂移后仍有 15/22 项判 `as-declared`，`info` 面上**看不到任何漂移提示**（§3 表 F 中 11 项 `as-declared(!)`）。改前同一份数据也是绿，故不算回归，但「重定位 info 能告诉你哪条漂了」这一预期只对 7/22 成立。

**一处口径收缩（P3-4）**：改前的 F5d 有 `end <= lines.length` 越界守卫（见 `git diff test/smoke.mjs` 中被删除的 `if (!(start >= 1 && end >= start && end <= lines.length))` 分支），新代码删除后仅剩 F5b 校验**首个**行号；`end` 越过 EOF 的声明（如 `'L1250-L99999'`）现在无人检查。

---

### 2.3 【P1】重定位排序：`distance` 置顶在真实数据上 0/17 正确，且两个次级键是不可达逻辑

**(a) 真实数据精度实测（模拟「头部插 40 行」，真值 = 原位置 + 40）**

实验 F（内存位移，真实契约 + 真实文件；只位移 `lib/client.js` 内容，不落盘）：

| 结果 | 条目数 |
|---|---|
| `relocated` 且落点**恰为真值** | **0** |
| `relocated` 但落点错（偏差 −69 … +38 行） | **17** |
| `as-declared`（漂移未被识别） | 11 |
| `ambiguous`（红） | 0 |
| `unresolved`（红） | 0 |

具体样例：`2.5` 真值 `L1311-1321` → 报 `L1219`（偏 −92）；`2.13` 真值 `L7744-7776` → 报 `L7744-7745`（终点被截断 31 行）；`5.4` 真值 `L117-121` → 报 `L48`（偏 −69）。

根因不在 `distance` 本身，而在 `lib/host-compat/anchor-resolver.mjs:144-145` 把 **`candidates[0]`（tokens 顺序首个）**当作「最强候选」，而 `test/smoke.mjs:3606-3621` 的候选**分级顺序是：引号/中文散文串（tier1）→ 点号标识符（tier2）→ 裸词（tier3）**。于是 22 个范围条目里 **11 项**的「最强候选」是中文散文，例如：

| 条目 | `candidates[0]` | 它在文件中的实际位置 | 性质 |
|---|---|---|---|
| 2.5 | `位置参数` | 仅 L1179 —— `// 位置参数，返回 {ok,value|error} 无 .result 包装）…` | **注释散文** |
| 2.7 | `快照服务` | L1159、L1180（均为注释） | 注释散文 |
| 2.11 | `切换会话` | L2148、L2425 | 注释散文 |
| 2.6/2.9/2.10/4.6/5.2/5.4/6.2/6.4 | `必填铸造`/`两参位置`/`形状校验`/`专有字段`/`宿主包行`/`相对解析`/`运行时下限`/`宿主替身表面` | 文件中 0 次出现（自动跳过，落到下一个） | 无效散文 |

⇒ `lib/host-compat/anchor-resolver.mjs:98`（`tokens`「越靠前越强」）与 `:144`（「用**最强**且确实出现的候选」）的强度假设，在 smoke 的实际候选口径下**不成立**；注释给出的反例（`ctx.slots.inject` 强、`novel-writing` 弱）恰好与 tier 排序相反。

**(b) 你点名的场景确实会误定位（合成复现）**

实验 C1/C2（同 token 两簇，真身被移远、decoy 更近）：

| 样本 | 声明 | 真身 | decoy | 实得 |
|---|---|---|---|---|
| C1 | `L100-L102` | `L200-L202`（3 行） | `L95`（1 行） | `relocated L95-L95` ← **误定位，且绿** |
| C2 | `L100` | `L111-L113` | `L90`（近 1 行） | `relocated L90-L90` ← **误定位，且绿** |

⇒ 回答你的问题：**会**。只要「另一个同名 token 恰好离旧行号更近」，`distance` 置顶就会把锚点钉在 decoy 上，且因为 `rivals` 只比较**精确相等的距离**（见 §2.4），这种 1 行偏差不会触发 fail-closed。

**(c) `inside` / `count` 是**不可达**排序键（逻辑死代码）**

`lib/host-compat/anchor-resolver.mjs:156-167` 先按 `(distance, inside, count)` 排序取 `best`，再判 `rivals = 距离与 best 相同者` → `ambiguous`。可证：

- `distance` 有唯一最小值 ⇒ `best` 由 `distance` 单独决定，`inside`/`count` 无从改变 `best`，且 `rivals` 为空；
- `distance` 有多者并列最小 ⇒ 无论 `inside`/`count` 如何排序，`rivals` 非空 ⇒ 直接返回 `ambiguous`，`best` 的次级键被丢弃。

⇒ **`inside`/`count` 永远不可能改变任何返回值**（`lib/host-compat/anchor-resolver.mjs:148`、`:156` 的算力纯属浪费，且给读者「三级择优」的错觉）。实验 D1 佐证：声明 `L100`、近簇 count=1、远簇 count=6 → 仍取近簇（`relocated L60`），`count` 完全无效。

---

### 2.4 【P1】歧义判据 `rivals = 距离相同`：同时过松与过严，且文档口径与代码不符

**(a) 过松（漏判，会静默误定位）**：只有「距离**精确相等**」才算歧义。C2 中 decoy 距 10、真身距 11 ⇒ 不判歧义，静默取 decoy。真实文件里两簇距离恰相等的概率极低，因此 `ambiguous` 在真实数据上几乎是**不可达状态**（实验 F：40 行漂移下 22 项中 ambiguous = 0）。

**(b) 过严（误判，会制造新的假警报）**：`rivals` **完全不看证据强度**。C3/C4：

| 样本 | 声明 | 两簇 | 实得 |
|---|---|---|---|
| C3 | `L100` | `L95`×1 与 `L105`×1 | `ambiguous`（红） |
| C4 | `L100` | `L95`×**4 行连续** 与 `L105`×1 | `ambiguous`（红） ← 证据 4:1 仍判歧义 |

⇒ 具体误判输入：声明 `L100`，主 token 在 `L95-L98` 连续出现 4 次（明显是真构造）、在 `L105` 出现 1 次（明显的顺带提及）——解析器**拒绝作出显然正确的判断**并返回红。注意这与本增量的立项目标（消除假警报）方向相反：它把「可判的」判成「不可判」。

**(c) 文档与代码不一致（见 §2.7）**：`lib/host-compat/anchor-resolver.mjs:34` 写「若两簇**距离相等且强度相同** ⇒ ambiguous」，`:158` 写「存在与 best **同证据数、同计数、同距离**的另一个簇」，而代码 `:160` 只比较 `distance`。`:158` 与 `:159` 两行注释还互相矛盾（前者三条件、后者只承认距离）。

---

### 2.5 【PASS（符合预期）】仍按绝对行号的断言：未被本次覆盖，且实测仍会红

**实测（实验 D，真实文件插入 40 行＝头部 28 + 中部 12，跑真实 smoke，随后按 SHA256 还原）：**

```
FAIL COMPAT-012 N2 F5d 范围型 … bad=["2.8:边界落在注释/空行","2.12:边界落在注释/空行"]
FAIL COMPAT-013 F1 判据⑤ … bad=["2.13:⑤a 声明基数未全覆盖(ctx.slots.inject 范围内 0 ≠ 声明 6)", …register 范围内 0 ≠ 声明 6"]
FAIL COMPAT-013 F3 非严格面 … commentStart=["3.8@L4049"]
FAIL UX-065 契约 3.7 … actual=L7821
FAIL UX-066 契约 3.7 … actual=L8174
FAIL COMPAT-014 A-F9 … declared=384 actual=379
```

- 确认：`COMPAT-013 F1 ⑤a`、`UX-065`、`UX-066` **未被本次改动覆盖**，仍会因插入而红（与你的背景一致，属已知剩余工作）。
- **`F5d′` 已被修好**：3 项单行型（2.2/2.3/2.4）全部 `relocated` 且绿，无假警报。
- **`F5d` 未达成目标**：仍红 2 项（`2.8`/`2.12`「边界落在注释/空行」）。原因：这两项在漂移后仍命中弱 token（`remote` 等）⇒ 判 `as-declared` ⇒ ③ 边界检查在**已知错误**的声明区间上执行，读到移位后的无关行。**这与增量要消灭的假警报是同一物种**，且比改前更隐蔽（改前至少「锚点不在范围内」是诚实的红）。
- **新增红项**：`COMPAT-013 F3` 不在 `CHANGELOG.md:14` 的「本增量未覆盖」清单里，也未在你给的清单里——建议一并登记。
- `COMPAT-014 A-F9` 属**级联**（其判据为 `passed + 1`，`test/smoke.mjs:6065`），不是独立缺陷；我的 S 实验已确认 384 条断言**全部执行**（378 ok + 6 FAIL），**没有覆盖丢失**。
- 另：`COMPAT-013 F1 ⑤a` 的红源自 `relocated` 分支 `continue` 跳过了⑤（`test/smoke.mjs:3700-3705`）——这是**设计使然**（派生边界不能当声明边界用），但结果是 2.13 在漂移时 ⑤a 从"通过"变"失败"，属**假警报**而非真断裂。

**额外实测（顺带发现，非本次引入，P2-5）**：`COMPAT-013 F3` 之外，`4.7`/`5.5`/`3.2`/`3.3`/`3.4`/`3.6`/`3.7` 等 22 条目的 `line` 是**多段/散文形态**（`'L160-219 / L84-146'`、`'L2408（调用点 L2431、L2449）'`），**压根不进入 F5d**。实验 E3：把 `install.ps1` 的 `L160-219`（契约 4.7 的全部声明内容）整段抹成注释后 ⇒ `SMOKE DONE: 384 passed, 0 failed`。⇒ 这 22 项**当前没有任何锚点机检**（改前改后都如此），属存量缺口，但意味着「53 项锚点已内容化」的实际覆盖面是 28/50。

---

### 2.6 【P2】`resolveAll` 死代码 + `isBlank` 死分支（C-04 / C-02）

- `lib/host-compat/anchor-resolver.mjs:196-217` 的 `resolveAll`：**全仓零调用方**（`grep -r "resolveAll"` 仅命中其定义行 196）。
- `isBlank` 参数（`:99-100`、`:125-129`、`:171-177`，共约 12 行边界收缩逻辑）：**同样零调用方**——`test/smoke.mjs:3696/3735/3757/3760/3761/3764` 六处调用全部未传 `isBlank`，`resolveAll` 也未接任何真实调用方 ⇒ 该分支在本仓为**不可达代码**，且是唯一「会改变 `start`/`end`」的分支，等于未经测试地改变返回值。
- `test/smoke.mjs:3693-3694`：`const rm = RANGE_LINE.exec(it.line)` / `declaredStart` / `declaredEnd` **只赋值不读取**（全文件唯一命中即 L3694），本次改动遗留在 hunk 内的死变量。

判断（按 C-04「不做冗余修改」/ C-02「防架构腐化」）：**不建议保留作纯 API**。要么删除 `resolveAll` + `isBlank`，要么把 `scripts/verify-contract-anchors.mjs` 真正接过来（那同时也修掉 §2.7 的"同一实现"虚假陈述，并顺带让 22 条多段 `line` 有解析归属）。当前形态是「未来 API 的壳 + 一段无人执行的行为分支」，在守卫层里最容易腐化。

**建议评级依据**：本仓有 `C-01 面向未来设计`，但 C-01 的边界是「接口预留演进空间」，不是「预留无调用方的实现」；且 `resolveAll` 的签名（`readLines`/`extract` 注入）与 `verify-contract-anchors.mjs` 现有实现完全不同构，接起来仍需改写。

---

### 2.7 【P1/P2】文档一致性：4 处失实

| # | 位置 | 声称 | 实测 | 级别 |
|---|---|---|---|---|
| D1 | `test/smoke.mjs:3392-3393` | 「与 `scripts/verify-contract-anchors.mjs` **同一实现**（否则两处口径必然漂移——本项目已吃过这种亏）」 | **假**。`scripts/verify-contract-anchors.mjs` 本次**零改动**、`grep` 无任何 `anchor-resolver` 引用（该脚本 L23-25 只导入 node 内置模块、L27-28 自建 `ROOT`/`CONTRACT`，L9-19 自述自建 F1/F2/F3 启发式判据）。同一插入 40 行下：smoke 报 `relocated` 的 7 项**全绿**，该脚本报 **`共 78 段；FAIL = 16`**（洁净态 `FAIL = 0`）⇒ 它警告的口径漂移**已经发生** | **P1** |
| D2 | `lib/host-compat/anchor-resolver.mjs:34` | 「若两簇距离相等**且强度相同** ⇒ ambiguous」 | 假：`:160` 只比较 `distance`，强度（`inside`/`count`）未参与（§2.4） | P2 |
| D3 | `lib/host-compat/anchor-resolver.mjs:158` vs `:159` | 前者「同证据数、同计数、同距离」，后者「与 best **距离相同**」 | 两行自相矛盾，且以代码为准二者都不完全对 | P2 |
| D4 | `lib/host-compat/anchor-resolver.mjs:98`、`:144`「tokens 越靠前越强」/「用最强候选」 | 真实候选序是 引号/中文散文 > 点号 > 裸词 ⇒ 11/22 项的"最强"是中文注释散文（§2.3a） | 见 §2.3 | P1（与 P1-1 同根，合并计） |

**附：`CHANGELOG.md:11` 的示例本身是错落点的证据**——`2.5 L1271-L1281→L1179(exact)` 正是实验 E1/E4 复现出的「锚到注释 L1179」的产物；而 2.5 的真构造在 `L1254+`（`remote.settings` 命中 L1254、L3558）。即：作者把**误定位输出**当成了功能示例写进 CHANGELOG。同理 `confidence: 'exact'`（`:179`）的语义是「主候选只有 1 个簇」，**不是**「位置精确」；`L1179` 距声明起点 92 行却标 `exact`，标签具有误导性。

另：`lib/host-compat/anchor-resolver.mjs:120` 的「11 项」教训经实测**属实**；`:8-11` 的「28 + 12 = 40 行」与 `CHANGELOG.md:9` 一致 ⇒ 这两处无需修改。

---

### 2.8 【PASS】回归实测（四项全部自跑）

| 命令 | 期望 | 实测 |
|---|---|---|
| `node test/smoke.mjs` | 384/0 | **`SMOKE DONE: 384 passed, 0 failed`** ✅ |
| `node scripts/verify-contract-anchors.mjs` | 78 段 FAIL=0 | **`共 78 段；FAIL = 0；WARN = 19`** ✅ |
| `node test/validate-preset.mjs` | PASSED | **`PRESET VALIDATION PASSED（schema-face: PASS）`**（skills 29/29）✅ |
| `node test/preflight-preset-rows.test.mjs` | 26 PASSED | **`PREFLIGHT TEST PASSED (26)`** ✅ |
| `README.md:207` | 384 | ✅ 与实际一致（`COMPAT-014 A-F9` 自身也会兜这一步） |

**洁净态 `relocated` = 0 项**（无 `info COMPAT-032` 输出）⇒ 当前契约的 28 条锚点全部 `as-declared`，与改前实测一致。

---

## 三、问题清单（P 分级）

### P0（1 项）

**P0-1 `lib/host-compat/anchor-resolver.mjs:109-142` — 「构造被删」判别力实测退化（28/28 → 3/28）**
- 证据：实验 J（§3 表 J）；实验 E4（`line` 同形态错误值 ⇒ `384 passed, 0 failed`）。
- 根因：`unresolved` 只在「整份文件零命中**任何**候选 token」时触发，而候选集含 `remote`/`session`/`update`/`order` 等高频词。
- 修复方向（供 Developer 参考，非强制）：① 只允许 tier-1/tier-2 候选承担 `unresolved` 判定，tier-3 裸词仅作 `relocated` 的辅证；② 或对 `relocated` 增加「主候选必须属该条 symbol 的象限内证据」约束；③ 或把 `relocated` 从 info 升为 **WARN 级红**（在契约 `line` 未重基期间），确保「声明与实测不一致」不被静默。
- 附带：`test/smoke.mjs:3716` 的断言标题「锚点在范围内命中」已恒真，须同步改写（否则断言自述与判据不符）；`CHANGELOG.md:10` 的「构造真的没了，仍然红」须改为实测口径。

### P1（2 项）

**P1-1 `lib/host-compat/anchor-resolver.mjs:144-156` — 重定位落点不可用（真实数据 0/17 正确；偏 −92 … +31 行）**
- 证据：实验 F 表；`candidates[0]` 为中文散文的 11 项清单（§2.3a）；`CHANGELOG.md:11` 引用的 `2.5 …→L1179(exact)` 即错落点。
- 影响：`relocated` 的唯一用途是「供人工按需重基」（`CHANGELOG.md:11`）——落点错则重基会**改错契约**，比不报更危险。
- 修复方向：① `primary` 必须取 tier-1/tier-2（点号标识符/引号字面量），排除中文散文；② 排除处于**注释行**的命中（现有 `cluster` 不做注释过滤，`:78-90`）；③ `confidence: 'exact'` 重命名为 `single-cluster` 或按「落点与声明距离 ≤ N」判定。

**P1-2 `test/smoke.mjs:3392-3393` — 「与 verify-contract-anchors 同一实现」为可证伪的虚假陈述，且它警告的口径漂移已发生**
- 证据：`scripts/verify-contract-anchors.mjs` 零改动、零引用；同一 40 行插入下 `FAIL = 16` vs smoke 全绿（§2.7 D1）。
- 影响：这是守卫层的"自述可信度"问题（P-01 事实驱动）；后续维护者会据此认为两处已对齐而不再核对。
- 修复方向：删除该从句，或真正让 `scripts/verify-contract-anchors.mjs` 消费 `resolveAnchor`（推荐，顺带解决 22 条多段 `line` 的归属）。

### P2（5 项）

**P2-1 `lib/host-compat/anchor-resolver.mjs:156-167` — `inside`/`count` 为不可达排序键**（逻辑死代码，§2.3c；附 `:148` 计算浪费）。
**P2-2 `lib/host-compat/anchor-resolver.mjs:160` — `rivals` 仅比精确距离**：过松（C2 静默误定位）与过严（C4 证据 4:1 仍判歧义）并存；且与 `:34`/`:158` 注释不符。
**P2-3 `test/smoke.mjs:3700-3705` + `GOLDEN` 面 — F5d 目标部分未达成**：40 行插入下仍红 2 项假警报（2.8/2.12），且 `relocated` 分支跳过 ③④ 使边界判据在漂移时语义不确定；`COMPAT-013 F3` 未被登记为"已知剩余"。
**P2-4 `lib/host-compat/anchor-resolver.mjs:196-217`（+ `:99`/`:125-129`/`:171-177`）— `resolveAll` 与 `isBlank` 零调用方**（C-04：删除或接线；现为未测试分支）。
**P2-5 `lib/host-compat/anchor-resolver.mjs:39-47` — `parseLineSpec` 无法解析 22/50 条契约 `line` 形态**（多段 `'L160-219 / L84-146'`、散文 `'L2408（调用点 L2431、L2449）'`）：返回 `null` ⇒ 落 `distance = 0` 的无 spec 分支 ⇒ 只要有 ≥2 簇即判 `ambiguous`（实测 3.4 → `ambiguous`）。若将来接入 `verify-contract-anchors`/CI，会**批量误红**。

### P3（3 项）

**P3-1 `lib/host-compat/anchor-resolver.mjs:130` vs `:180`** — `hits` 语义两分支不一致（`as-declared` = 区间内**全部** token 命中总数；`relocated` = 主簇的 `count`）。
**P3-2 `lib/host-compat/anchor-resolver.mjs:51`** — `formatLineSpec` 恒输出 `Lx-Ly`，而契约存在 8 条 `Lx-y`（无第二个 `L`）形态 ⇒ `info` 输出不能直接回填。
**P3-3 `test/smoke.mjs:3761`** — 解析器自测的「构造被删」样本用虚构 token，只覆盖「token 从未存在」分支；三种样本均单 token ⇒ 多候选路径零覆盖（§2.1d）。
**P3-4 `test/smoke.mjs:3689-3715`** — 改前 F5d 的 `end <= lines.length` 越界守卫随重写一并删除，现仅 F5b 校验首个行号 ⇒ `end` 越过 EOF 的声明（`'L1250-L99999'` 这类）无人检查（§2.2）。

---

## 四、实验原始数据（关键表）

### 表 F：模拟插入 40 行后的重定位落点（真值 = 声明 + 40）

| item | 声明 | 结果 | 落点 | 真值 | 判定 |
|---|---|---|---|---|---|
| 1.1 | L18 | relocated | L45 | 58 | WRONG −13 |
| 1.2 | L17 | relocated | L95 | 57 | WRONG +38 |
| 2.1 | L92-L94 | as-declared | L92-94 | 132-134 | 未识别漂移 |
| 2.2 | L97 | relocated | L137-140 | 137 | 起点对、终点+3 |
| 2.3 | L7620 | relocated | L7653-7660 | 7660 | WRONG −7 |
| 2.4 | L1231 | relocated | L1221 | 1271 | WRONG −50 |
| 2.9 | L1328-L1336 | relocated | L1369 | 1368-1376 | WRONG +1 |
| 2.13 | L7704-L7736 | relocated | L7744-7745 | 7744-7776 | 终点截断 −31 |
| 3.1 | L1633-L1640 | relocated | L1675 | 1673-1680 | WRONG +2 |
| 3.5 | L2074-L2083 | relocated | L2120 | 2114-2123 | WRONG +6 |
| 3.8 | L4049-L4059 | relocated | L4095-4098 | 4089-4099 | WRONG +6 |
| 4.6 | L17-29 | relocated | L59 | 57-69 | WRONG +2 |
| 5.1 | L1-2 | relocated | L41 | 41-42 | 起点对 |
| 5.4 | L77-81 | relocated | L48 | 117-121 | WRONG −69 |
| 5.6 | L16 | relocated | L58 | 56 | WRONG +2 |
| 5.7 | L28-35 | relocated | L50 | 68-75 | WRONG −18 |
| 6.1 | L41-47 | relocated | L81 | 81-87 | 起点对 |
| 6.2 | L8-10 | relocated | L48 | 48-50 | 起点对 |
| 2.5/2.6/2.7/2.8/2.10/2.11/2.12/2.14/5.2/6.4 | — | as-declared | — | +40 | 未识别漂移（11 项合计） |

合计：恰为真值 **0** / 偏差 **17** / as-declared 11 / ambiguous 0 / unresolved 0。

### 表 J：声明区间构造被删后的判别力

`旧实现 RED = 28/28`；`新实现 RED = 3/28`（5.1、6.1、6.2）；`新实现 GREEN（relocated）= 25/28`。

### 表 L：候选集中的高频 tier-3 词（导致 `unresolved` 实际不可达）

`2.5: remote×39, describe×6, update×26, mutate×8`；`2.6: session×191, create×86`；`2.7: workspace×72, list×103, phase×30`；`2.13: order×312, label×120, inject×20`；`2.14: current×148, sessions×113`；`3.1: active×91`……

---

## 五、工作区还原声明（自查）

所有突变实验均在 `try/finally` 中恢复原文件，并逐次做 SHA256 比对：

| 被突变文件 | 基线 SHA256 | 还原后 | 结果 |
|---|---|---|---|
| `lib/client.js` | `1F0B7962…8247569C` | 同值 | RESTORED-OK（3 次：40 行插入 / L7620 删除 / L1271-1281 删除） |
| `lib/host-contract.mjs` | `8A8A7EDD…F180FC80` | 同值 | RESTORED-OK（4 次：line=L99990 / line=L500 / line=L500-L510 / symbol=不存在构造） |
| `install.ps1` | — | 同值 | RESTORED-OK（1 次） |
| `cordis.patch.yml` | — | 同值 | RESTORED-OK（1 次） |

**最终 `git status --porcelain` 中不含 `lib/client.js` / `lib/host-contract.mjs` / `install.ps1` / `cordis.patch.yml`** ⇒ 本次审查**未修改任何产品代码或测试**。工作区内的 `CHANGELOG.md`、`.governance/*` 变更非本审查产生（会话期间由其他角色写入），本报告只读引用。

---

## 六、复审（R2）必查项

1. 「构造被删」形态的判别力：须复跑表 J 口径（28 项逐项抹空声明区间），确认变红数从 3/28 回到 28/28 或给出等价的 fail-closed 机制；不得只以 `symbol=虚构 token` 的单样本主张成立。
2. `line` 字段的地位须**明写**：若确认降级为「测量结果、不参与断言」，则 `test/smoke.mjs:3716` 标题「锚点在范围内命中」与 `CHANGELOG.md:10` 的「仍然红」必须同步改写；若要保留验证，须新增独立判据（同形态错误值 MUST 红）。
3. `relocated` 落点正确率：须给出 ≥1 条真实漂移下「落点 == 真值」的用例；`candidates[0]` 的中文散文问题（11 项）须有结论。
4. `test/smoke.mjs:3392-3393` 的"同一实现"陈述：删除或落实（`verify-contract-anchors.mjs` 接入 `resolveAnchor`）。
5. `resolveAll` / `isBlank` / `declaredStart` / `declaredEnd`：删除或有调用方，二者之一须在 diff 中可见。
6. `rivals` 口径：若维持"仅精确等距"，则 `:34`/`:158` 的"强度相同"表述 MUST 改；若采纳强度，须补 C2/C4 两类样本的判别力断言。
7. `parseLineSpec` 对多段 `line` 的处置须显式（返回 `null` 的语义、以及 ≥2 簇即 `ambiguous` 的风险）。

---

*本报告为 COMPAT-032 **第 1 轮** Code Review 结论；未经 Coordinator 复核不得视为最终处置。报告中的全部数字均可由 §四 的样本与 §二 的命令复跑。*
