# 会话快照（2026-11-19：DSH 0.2.2-rc.5 兼容性核查 + 四轴分析 + COMPAT-024 落地）

## 本会话交付

| 项 | 产物 | 结论 |
|---|---|---|
| 兼容性核查 | 门禁实跑 + 真机探针 + 表面扫描 | **`0.2.2-rc.1` → `0.2.2-rc.5` 无断裂、零必改适配** |
| 四轴分析 | `docs/research/COMPAT-021-four-axis-optimization.md` | 52 项依赖面清点 + 6 类缺陷 D1~D6 + 6 条优化增量 + 任务拆分 |
| **COMPAT-024（P0）** | `lib/host-compat/asar-reader.mjs` + `plane-resolver.mjs` + preflight 接入 | ✅ **已完成**：R1 NEEDS_CHANGE → R2 **APPROVED_WITH_NOTES / P0=0 / P1=0**；commit `bf2e9f5` |
| 记录订正 | `README.md`（版本 0.6.1→0.6.3、矩阵加 `0.2.2-rc.5`）、`docs/COMPATIBILITY.md`（§16 增量 + RISK-C9~C12 + §7.3 schema v2 + P-08 复用前置）、`CHANGELOG.md`（Unreleased 段） | — |
| 任务入账 | `COMPAT-024`(✅ 完成) / `COMPAT-025`(P1) / `COMPAT-026`(P1) / `COMPAT-027`(P1) / `CLEAN-016`(P2) | 后四项 open |
| 证据 | `EVD-170`（核查+分析）、`EVD-171`（COMPAT-024）；`docs/evidence/COMPAT-021/probe-0.2.2-rc.5/` | — |
| 风险 | `RISK-015`（平面盲区） | **观察窗已到**：COMPAT-024 落地后复跑 `preflight --json` 已报 `decl-0.2.2` / `0.2.2-rc.5` ⇒ 可评估关闭 |

## 关键事实（下会话必读）

1. **双宿主并存**：用户实际运行的是**桌面应用** `D:\app\dsh`（运行时在 `resources/app.asar`）= **`0.2.2-rc.5`**；npm 全局 `@deepseek-ai/dsh` = `0.2.1-rc.2`（仅 CLI 备用）。
2. **平面探测已修复（COMPAT-024）**：`preflight --json` 现在输出 `schemaVersion=2 / generation=decl-0.2.2 / hostVersion=0.2.2-rc.5 / confidence=desktop / channel=desktop-asar / hostProtocolVersion=4 / verdict=PLANE_MISMATCH`。`PLANE_MISMATCH` 是**常态**（桌面 0.2.2 与 npm 全局 0.2.1 并存），非 strict 只披露、`--strict` 判红。
3. **桌面运行时的权威事实源**：`app.asar` 内 `/dsh/desktop-runtime.json` → `release.version` / `release.hostProtocolVersion`（= 4）/ `sharedPackages[]`（336 项）。asar 读取必须用 `content_base = 8 + payload_size`（本机 padding=3，误算会早 3 字节）。
4. **判别力教训（R1 P1-1）**：修复本身「看起来对」不等于测试能守住它——把修复短路后测试全绿。**任何兼容性修复都必须做变异验证**（改 → 跑 → 必红 → 还原 → SHA256）。
5. **沙箱坑**：`validate-preset` 在受限沙箱下会**假 FAIL**（安装锚点通道需 `spawn npm root -g`）。完整权限下 PASSED。
6. **P-08 复用面**：治理插件 v0.99.0 已有 `infra/dsh_asar.py` / `dsh_plane.py` / `dsh_doctor.py` / `dsh_compat.py` + `adapters/dsh/host-contract.json#host.planes`——COMPAT-024 已移植前两者，**COMPAT-027 应复用 `dsh_doctor.py` 的阶段划分**。

## 门禁读数（本会话末次实跑，全绿）

- smoke **381/0**（+1：hostPlane 双向 ⊆ 对账）
- validate-preset **PASSED**
- verify-contract-anchors **78 段 / FAIL=0 / WARN=19**
- preflight test **PASSED (24)**（16 → 24）
- preflight `--surfaces` **24 PASS + 6 WARN + 0 FAIL**
- 纯桌面模拟：`PREFLIGHT TEST PASSED (22)` + `PREFLIGHT SKIPPED (2)`（SKIP ≠ PASS）

## 待办（优先级序）

1. **CLEAN-011（P0，既有）** anchors / preflight 接入 CI——COMPAT-024 的判别力全靠 `preflight test`，而**它不在 CI** ⇒ 这条现在更紧急。
2. **CLEAN-015（P0，既有）** `hostSurface` fixtures 0.2.x 化 + ci.yml mock 面 4 处对齐 + probe-host L1 row-2 真空判定修复。
3. **COMPAT-026（P1）** 断言与证据代际化（`VERSION_BEYOND_EVIDENCE` + 采集器 `--desktop-asar`）。
4. **COMPAT-027（P1）** compat doctor（复用治理插件 `dsh_doctor.py` 阶段划分）。
5. **COMPAT-025（P1）** 契约结构拆分 + 客户端适配层独立。
6. **CLEAN-016（P2）** 探针卫生。
7. 旧治理债：UX-061/062/063 收口、CLEAN-010/012/013、SYSGAP-001 家族。

## 环境事实

- 桌面 `D:\app\dsh` = `0.2.2-rc.5`；桌面 CLI = `D:\app\dsh\resources\runtime\cli\bin\dsh.cmd`（`--version` = 0.2.2-rc.5）。
- npm 全局 `C:\Users\peter\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh` = `0.2.1-rc.2`。
- profile：`C:\Users\peter\.dsh\profiles\{desktop,web,chatgpt,headless}`；`profiles/node_modules/@deepseek-ai/*` 是**指向 npm 全局闭包的 junction 农场**（已陈旧：`dsh-workflow-worker-thread` 悬空、缺 `dsh-workflow-ptc` / `dsh-agent-preset`）。
- 浏览器：Edge `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`。
- 桌面进程组勿杀；探针端口 3080-3085 用后确认释放。
- `%TEMP%` 有 27 个 `nvwb-probe-*` 残留（CLEAN-016 处置，勿手工删——可能被 Edge 占用）。
