# 会话快照（2026-11-19：DSH 0.2.2-rc.5 兼容性核查 + 四轴系统性分析）

## 本会话交付（零产品代码改动）

| 项 | 产物 | 结论 |
|---|---|---|
| 兼容性核查 | 门禁实跑 + 真机探针 + 表面扫描 | **`0.2.2-rc.1` → `0.2.2-rc.5` 无断裂、零必改适配** |
| 四轴分析 | `docs/research/COMPAT-021-four-axis-optimization.md` | 52 项依赖面清点 + 6 类缺陷 D1~D6 + 6 条优化增量 + 任务拆分 |
| 记录订正 | `README.md`（版本 0.6.1→0.6.3、兼容矩阵加 `0.2.2-rc.5`）、`docs/COMPATIBILITY.md`（§16 增量 + RISK-C9~C12 + §12.2 两勾选） | — |
| 任务入账 | `COMPAT-024`(P0) / `COMPAT-025`(P1) / `COMPAT-026`(P1) / `COMPAT-027`(P1) / `CLEAN-016`(P2) | 均 open，待 Release Gate 定发布号 |
| 证据 | `EVD-170`；`docs/evidence/COMPAT-021/probe-0.2.2-rc.5/`（3 图 + report.json） | — |
| 风险 | `RISK-015`（平面盲区） | open，观察窗 = COMPAT-024 落地后复跑 |

## 关键事实（下会话必读）

1. **双宿主并存**：用户实际运行的是**桌面应用** `D:\app\dsh`（运行时在 `resources/app.asar`）= **`0.2.2-rc.5`**；npm 全局 `@deepseek-ai/dsh` = `0.2.1-rc.2`（仅 CLI 备用）。**两者不是同一个宿主。**
2. **桌面运行时的权威事实源**：`app.asar` 内 `/dsh/desktop-runtime.json` → `release.version` / `release.hostProtocolVersion`（= **4**）/ `sharedPackages[]`（336 项精确版本）。比只读 `package.json` 信息量大得多。
3. **平面盲区（RISK-015，P0）**：`scripts/preflight-preset-rows.mjs:220` 的候选写死 `[profiles/web, profiles, home]`，从不探测 `profiles/desktop`；全仓对 `app.asar` 只有 4 处注释、零代码读取。实测 `preflight --json` 报 `decl-0.2.1` / `0.2.1-rc.2`，真实为 `decl-0.2.2` / `0.2.2-rc.5`。**后果是更严策略被静默降级**（`listAgents` 判 `unavailable` 应为 `main-package`；`failurePolicy` 判 `degrade` 应为 `fail`）。
4. **本次「没漏」是运气**：`0.2.2-rc.5` 恰好是 `0.2.2-rc.1` 的超集（8 个看护包无一删除导出）。若删了任一导出，现有门禁**一条都不会红**。
5. **沙箱坑**：`validate-preset` 在受限沙箱下会**假 FAIL**——安装锚点回退通道需 `spawn npm root -g`，沙箱阻断命名管道 ⇒ 通道 null ⇒ legacy 行判 `MODULE_NOT_FOUND`。完整权限下 PASSED。同类：`probe-host --run` 卡在宿主闭包解析不到 `playwright`。

## 门禁读数（本会话实跑，全绿）

- smoke **380/0**
- validate-preset **PASSED**（schema-face PASS；启用行 47 / 比对 37 / 未校验 22 逐行披露）
- verify-contract-anchors **78 段 / FAIL=0 / WARN=19**
- preflight `--surfaces` **30 格 = 24 PASS + 6 WARN(unknown) + 0 FAIL**
- preflight test **PASSED (16)**
- probe-nv-workbench-mount（桌面 CLI 0.2.2-rc.5）**W1~W6 全绿**

## 待办（优先级序）

1. **COMPAT-024（P0）** 平面探测覆盖桌面运行时——所有后续的前置。
2. **CLEAN-015（P0，既有）** `hostSurface` fixtures 0.2.x 化 + ci.yml mock 面 4 处对齐 + probe-host L1 row-2 真空判定修复。
3. **CLEAN-011（P0，既有）** anchors / preflight 接入 CI。
4. **COMPAT-025 / 026 / 027（P1）** 契约结构拆分 + 断言与证据代际化 + compat doctor。
5. **CLEAN-016（P2）** 探针卫生（cleanup 入 finally、`%TEMP%` 残留 27 个、自述版本串）。
6. 旧治理债：UX-061/062/063 收口、CLEAN-010/012/013、SYSGAP-001 家族。

## 环境事实

- 桌面 `D:\app\dsh` = `0.2.2-rc.5`；桌面 CLI = `D:\app\dsh\resources\runtime\cli\bin\dsh.cmd`（`--version` = 0.2.2-rc.5）。
- npm 全局 `C:\Users\peter\AppData\Roaming\npm\node_modules\@deepseek-ai\dsh` = `0.2.1-rc.2`。
- profile：`C:\Users\peter\.dsh\profiles\{desktop,web,chatgpt,headless}`；`profiles/node_modules/@deepseek-ai/*` 是**指向 npm 全局闭包的 junction 农场**（已陈旧：`dsh-workflow-worker-thread` 悬空、缺 `dsh-workflow-ptc` / `dsh-agent-preset`）。
- 浏览器：Edge `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`。
- 桌面进程组勿杀；探针端口 3080-3085 用后确认释放。
- `%TEMP%` 有 27 个 `nvwb-probe-*` 残留（CLEAN-016 处置，勿手工删——可能被 Edge 占用）。
