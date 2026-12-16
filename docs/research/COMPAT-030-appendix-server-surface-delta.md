# dsh-novel-writing 服务端依赖面 × DSH 0.3.0-rc.2 差分报告

| 项 | 值 |
|---|---|
| 任务 | COMPAT-030 子项：宿主机从 0.2.2-rc.5（hostProtocolVersion 4）升到 **0.3.0-rc.2（hostProtocolVersion 5）** 后，`dsh-novel-writing` 的**服务端**依赖面是否仍然存在、是否仍按原契约行为 |
| 采集时间 | 2026-12-15 17:50–18:20（+08:00） |
| 宿主 | 桌面实装 `D:\app\dsh\resources\app.asar`，`hostVersion 0.3.0-rc.2`，`hostProtocolVersion 5`，`node 24.22.3`，389 个随包依赖 |
| 插件 | `dsh-novel-writing` v0.6.3（工作副本 `D:\AI\agent\deepseek\harness\writing-workflow`） |
| 只读纪律 | `D:/app/dsh` 全程只读（无 install、无写入宿主目录、无改归档）；临时产物只落 `.scratch-compat030/`；未使用任何审批升级 |
| 结论 | **服务端依赖面完整存活；插件所需符号零移除；唯一导出面移除 = dsh-tools 两个插件从未使用的 Error 类；动态实证插件在 0.3.0-rc.2 上 ACTIVE（服务在场、HTTP 路由在场）** |

---

## 0. TL;DR

1. **8 个看护包全部在场**（`dsh/node_modules/@deepseek-ai/*`，版本 0.3.0-rc.2；cordis 4.2.0 / schemastery 3.20.0），入口与导出面静态可解析，无缺失包。
2. **导出面差分（0.2.2-rc.1 → 0.3.0-rc.2）只有 4 处**：dsh-tools 移除 2 个 Error 类、新增 5 个 Error 类；dsh-client-connection 新增 `ConnectionAuthentication`；dsh-home-paths 新增 `dshPath`。cordis / schemastery / dsh-settings / dsh-api-gateway / dsh-client-modules **导出名集合逐字不变**。
3. **插件实际导入的符号全部存在**：`Service`、`z`(default)、`resolveDshHome`、`defineTool`；`SettingsProvider` 自 0.2.0 起就不存在（插件只把它写进 CI/fixture 对账声明，运行期不消费），**非 0.3.0 新增断裂**。
4. **运行期实证**：用真 cordis 4.2.0 + 真插件模块 + 桩 settings 跑通 `ctx.plugin()` → **fiber ACTIVE（state=2）、`novel-writing` 服务注册成功**；本机运行中的 0.3.0 宿主上 `/novel-writing/api/overview` 返回 **401（路由已挂载、宿主 auth 默认 required）**，同前缀不存在路径返回 **404** ⇒ 插件 apply/`registerHttp` 在真实宿主上已执行。
5. **结论：0** 处会阻断插件加载/注册的服务端断裂。剩余差异均为「新增符号」「未使用符号的移除」或「历史遗留声明陈旧」，见 §7。

---

## 1. 方法与证据边界

| 手段 | 说明 | 局限 |
|---|---|---|
| 静态解包 | `lib/host-compat/asar-reader.mjs` 的 `AsarReader('D:/app/dsh/resources/app.asar')`：27,416 条目，`dsh/node_modules/<pkg>/` 下有 `package.json`、`lib/*.js`、`src/*.ts`（`.d.ts` 不在归档内） | 仅证明「源码/产物文本层面存在」，不证明运行期行为 |
| 两套独立导出提取器 | ① `mask-extract.mjs`：掩蔽字符串/注释/正则后按 ESM 语法扫 `export` 记号，再解析语句头；② `crosscheck.mjs`：独立地逐条解析字面 `export { … }` 语句（花括号配对）与行首 `export default/const/function/class`。两者对 11 个包 **11/11 完全一致**（输出 `ALL AGREE`） | 静态提取对「动态 `export *` 转发」不敏感；本批 11 包入口均无外部 `export *`（脚本对每包打印 `externalStars=[]`） |
| 历史基线对照 | 仓库内已有：`test/fixtures/host-surfaces/0.1.5-rc.2.json`（0.1.5 全量导出面）、`lib/host-compat/generation-manifest.mjs` 的 `SURFACE_EVIDENCE['decl-0.2.2']`（0.2.2-rc.1 keyExports）与 `test/fixtures/host-generations/decl-0.2.2/surfaces/surfaces.json`（0.2.2-rc.1 **全量**服务端导出面，24 包 dissent 见 §3） | 0.2.2 的**运行期源码**不在本机（归档里只有 0.3.0 的源码），故「行为差异」只能靠 0.3.0 源码 + 契约面 + 实机探针，不能逐行 diff 0.2.2 |
| 动态沙箱 | `.scratch-compat030/rt/`：真 `@deepseek-ai/cordis@4.2.0` + 真 `@deepseek-ai/schemastery@3.20.0` + 真 `@deepseek-ai/dsh-home-paths@0.3.0-rc.2` + **真插件 `lib/index.js` 副本**；`DSH_HOME` 指向 scratch 目录隔离写入 | 无完整宿主组装：settings 为桩服务（只提供 `register/get/update/describe` 形状）；不覆盖 agentPresets/webServer 的真实组合 |
| 实机探针 | `http://127.0.0.1:54389`（本 GUI）上对插件 HTTP 面做只读 GET，不携带凭据 | 只能证明路由已注册（401/404 区分），不能证明鉴权后业务正确 |

> 归档内 `dsh/package.json` = `@deepseek-ai/dsh-desktop-runtime` 0.3.0-rc.2，其 `dependencies` 含全部 8 个看护包 + webserver/agent-preset/settings/tools/home-paths/api-gateway；`dsh/desktop-runtime.json` 列同一批 `0.3.0-rc.2` 版本。

---

## 2. 宿主身份与包解析（0.3.0-rc.2 实装）

| 短名 | 归档路径（入口） | 版本 | 入口文件 | 导出数 |
|---|---|---|---|---|
| cordis | `dsh/node_modules/@deepseek-ai/cordis` | **4.2.0** | `lib/index.js` | 26 |
| schemastery | `dsh/node_modules/@deepseek-ai/schemastery` | **3.20.0** | `lib/index.mjs`（`exports.import`）/ `lib/index.cjs`（`main`，fixture 采集器记 `lib/index.cjs`） | 1 |
| dsh-settings | `…/dsh-settings` | **0.3.0-rc.2** | `lib/index.js` | 4 |
| dsh-api-gateway | `…/dsh-api-gateway` | 0.3.0-rc.2 | `lib/index.js` | 3 |
| dsh-client-modules | `…/dsh-client-modules` | 0.3.0-rc.2 | `lib/index.js` | 5 |
| dsh-client-connection | `…/dsh-client-connection` | 0.3.0-rc.2 | `lib/index.js` | 17 |
| dsh-home-paths | `…/dsh-home-paths` | 0.3.0-rc.2 | `lib/index.js` | 17 |
| dsh-tools | `…/dsh-tools` | 0.3.0-rc.2 | `lib/index.js` | 27 |
| dsh-host-webserver | `…/dsh-host-webserver` | 0.3.0-rc.2 | `lib/index.js` | 7 |
| dsh-agent-preset | `…/dsh-agent-preset` | 0.3.0-rc.2 | `lib/index.js`（898 B） | 1（`default`=AgentPreset 类） |
| dsh-tool-subagent-control | `…/dsh-tool-subagent-control` | 0.3.0-rc.2 | `lib/index.js` | 4（`Config, apply, inject, name`） |

**与仓库既有 0.3.0 证据的一致性**：`test/fixtures/host-generations/decl-0.3.0/surfaces/surfaces.json`（`collectedAt: 2026-12-15`，`source: desktop-asar-scan`，`errors: []`）记录的 8 包导出**数量**与本次独立提取逐包相等（26/1/4/3/5/17/17/27）；`generation-manifest.mjs` L587 的 0.3.0 面注记与本报告互相印证（该文件为仓库既有产出，本报告未做修改）。

---

## 3. 导出面全量差分（0.2.2-rc.1 → 0.3.0-rc.2）

数据源：`test/fixtures/host-generations/decl-0.2.2|decl-0.3.0/surfaces/surfaces.json` 的 `server.<pkg>.exports`（两份均为真实包/实装归档提取）；本次另外用 §1 的两套静态提取器对 0.3.0 侧复算并逐名核对，**完全一致**。

| 包 | 0.2.2-rc.1 | 0.3.0-rc.2 | 移除 | 新增 |
|---|---|---|---|---|
| cordis | 4.1.0 / 26 | 4.2.0 / 26 | — | — |
| schemastery | 3.19.0 / 1（`default`） | 3.20.0 / 1（`default`） | — | — |
| dsh-settings | 0.2.2-rc.1 / 4 | 0.3.0-rc.2 / 4 | — | — |
| dsh-api-gateway | 0.2.2-rc.1 / 3 | 0.3.0-rc.2 / 3 | — | — |
| dsh-client-modules | 0.2.2-rc.1 / 5 | 0.3.0-rc.2 / 5 | — | — |
| dsh-client-connection | 0.2.2-rc.1 / 16 | 0.3.0-rc.2 / 17 | — | **ConnectionAuthentication** |
| dsh-home-paths | 0.2.2-rc.1 / 16 | 0.3.0-rc.2 / 17 | — | **dshPath** |
| dsh-tools | 0.2.2-rc.1 / 24 | 0.3.0-rc.2 / 27 | **ToolActivationError**、**ToolExecutorUnavailableError** | HostUnavailableError、HostUnsupportedError、ToolCompositionError、ToolContextUnavailableError、ToolRegistryUnavailableError |

要点：

- **唯二的移除**是 `dsh-tools` 的两个 Error 类。插件侧对这两个名字 **0 命中**（`lib/*.js`、`lib/*.mjs`、`lib/host-compat/*.mjs`、`test/*.mjs` 全量 grep 无结果），且插件在 `lib/host-contract.mjs` 的 `requiredExports` 里只声明 `defineTool`。⇒ **非断裂**。
- dsh-settings 的 4 个导出名 **集合不变**（`SettingsConflictError / SettingsForms / default(=SettingsForms) / redactSecrets`，`lib/index.js:546` 字面语句）：`export { SettingsConflictError, SettingsForms, SettingsForms as default, redactSecrets };`。`SettingsProvider` 在 0.2.2 与 0.3.0 都**不存在**（`generation-manifest.mjs` L599：`settings: { present: ['SettingsForms'], absent: ['SettingsProvider'], source: 'BUG-011 断面（0.3.0 实测与 0.2.2 一致）' }`；L521 同口径 0.2.2）。
- 与 0.1.5 基线的差异（供参考，非 0.2.2→0.3.0 差）：dsh-tools 相对 0.1.5 还少了 7 个 dev/test/codegen 辅助（`CodeRunFailedError、TOOL_RUNTIME_SCHEDULER、defineContentToolFixture、jsonSchemaToPy、jsonSchemaToTs、renderToolsSdk、renderToolsSdkPy`）——**本次无法判定其消失发生在 0.2.x 还是更早（0.2.2 全量面已不含它们，见 fixture），也不影响插件**（插件只 import `defineTool`）。

---

## 4. `requiredExports` / `eliminatedExports` 对账

声明源：`lib/host-contract.mjs` L428-435（注意：这是 **CI/smoke 的 fixture 对账声明**，运行期 `detectHostCapabilities` 并不消费它——面 1.1 的判据是 `typeof Service === 'function'`，见 `lib/host-boundary.js` L245）。

| 包 | 声明 | 0.3.0-rc.2 实况 | 判定 |
|---|---|---|---|
| `@deepseek-ai/cordis` | `Service` | 在（26 导出之一） | ✅ |
| `@deepseek-ai/schemastery` | `default` | 在（唯一导出，`Schema as default`） | ✅ |
| `@deepseek-ai/dsh-settings` | `SettingsConflictError`, **`SettingsProvider`**, `default`, `redactSecrets` | 3/4 在；`SettingsProvider` 不在（**0.2.2 同样不在**） | ⚠️ 声明陈旧（自 0.2.0 BUG-011 起），非 0.3.0 断裂；运行期零依赖 |
| `@deepseek-ai/dsh-home-paths` | `resolveDshHome` | 在（17 导出之一） | ✅ |
| `@deepseek-ai/dsh-tools` | `defineTool` | 在（27 导出之一） | ✅ |
| 消除面 | `dsh-settings.settingsNamespace` | 仍不存在（0 命中） | ✅ 无 COMPAT-020 类回归 |

---

## 5. 逐个契约（引用 + 判词）

### 5.1 `Service` 基类 + 服务名注册 —— 不变

`…/cordis/src/service.ts`：

```
 6: /**
 7:  * Base class for services that expose a named API on `ctx`.
 8:  *
 9:  * Subclasses call `super(ctx, name)` from their constructor. The service is
10:  * registered immediately and is automatically removed with the owning fiber.
11:  */
12: export abstract class Service<out T = never> {
   …
35:   /**
36:    * Register this instance as `name` in the current context.
37:    *
38:    * Calls `ctx.reflect.provide(name, this, this[Service.check])`, so the
39:    * service is unregistered automatically when the owning fiber unloads.
40:    * Services with a `[Service.invoke]` body return a callable instance.
41:    *
42:    * @param ctx — the context to register in (stored as `this.ctx`).
43:    * @param name — the service name; defaults to the static `provide` field.
44:    */
45:   constructor(protected ctx: Context, name: string) {
```

插件侧：`lib/index.js:103` `class NovelWritingService extends Service`、`:105` `super(ctx, SERVICE_NAME)`（`SERVICE_NAME = 'novel-writing'`）。⇒ 注册名与服务生命周期语义不变。

### 5.2 `ctx.effect(fn, label)` —— 不变

`…/cordis/src/fiber.ts`：

```
431:    * Register a cleanup-aware effect on this fiber.
…
443:    effect(execute: () => SyncEffect, label?: string): Disposable<Promise<void>>
445:    effect(execute: () => Effect, label?: string): AsyncDisposable<Promise<void>>
446:    effect(execute: () => Effect, label = 'anonymous'): any {
```

`…/cordis/src/reflect.ts:267` `this.mixin('fiber', ['runtime', 'effect'])` ⇒ `ctx.effect` 仍经 fiber 混入暴露。插件 `lib/index.js` 在 `onLifecycle(...)` 回退路径使用 `ctx.effect`（`lib/host-boundary.js` L163+ / `onLifecycle` 定义）。

### 5.3 `ctx.inject(deps, cb)` —— 不变

`…/cordis/src/registry.ts:176`：

```
  inject(deps: Inject, callback: Plugin.Function<void>): Fiber & PromiseLike<Fiber>
```

插件 `lib/index.js:1624` 的 `injectWhenReady(ctx, ['webServer'], …)` 走的正是这一面（0.2.0 起 webServer 可能晚于本插件挂载）。

### 5.4 插件 `Config` 经宿主 loader 消费（Standard Schema）—— 不变

`…/cordis/src/registry.ts:326`：

```
  runtime = { name, callback, fibers: new DisposableList(), Config: plugin.Config }
```

`…/cordis/src/fiber.ts:80-92`：

```
80: export function resolveConfig(runtime: Plugin.Runtime, config: any) {
81:   if (!runtime.Config) return config
83:   const result = runtime.Config['~standard'].validate(config)
84:   if ('then' in result) {
85:     throw new TypeError('Async config validation is not supported')
86:   }
87:   if (result.issues) {
88:     throw new ValidationError(result.issues)
```

schemastery 3.20.0 仍实现 `~standard`：`…/schemastery/src/index.ts:290` `Object.defineProperty(Schema.prototype, '~standard', { … })`；`src/index.ts:154` 的接口 `'~standard': StandardSchemaV1.Props`。插件 `lib/index.js:57` `export const Config = markVolatile(z.object({…}))`，`markVolatile` 走 `schema.volatile()`（`lib/host-boundary.js:95`），schemastery 3.20.0 仍提供：`src/index.ts:480` `Schema.prototype.volatile = function volatile() {`（`src/index.ts:165` 类型声明）。⇒ 根级 volatile 活引用语义保留。

### 5.5 `defineTool` —— 签名不变；`output` 必填（既有约束）

`…/dsh-tools/src/schema.ts:559`：

```
export function defineTool<const S extends ParameterSchemaSpec, const O extends ValueSchemaSpec>(
```

`…/dsh-tools/lib/index.js:314` `const userRender = options.output.render;` ⇒ 运行期缺 `output` 会 TypeError（非新差异：插件 `lib/tools.js` 11 个 `defineTool({` 全部带 `output: {`，如 L50/L98/L150）。`ToolsService` 类仍在 `src/index.ts:113`，`register(tool)` 在 `src/index.ts:168`，`lib/index.js:866` 导出语句含 `ToolsService as ToolRuntime`、`ToolsService as default`、`ToolRuntime`。`type:'json'` 仍受支持（`src/schema.ts:76-77` 的 `JsonValueSchemaSpec`）。

### 5.6 `resolveDshHome` —— 签名与优先级不变

`…/dsh-home-paths/src/index.ts`：

```
124: /**
125:  * Resolve the single-root DeepSeek Harness home.
126:  *
127:  * Precedence, highest first: an explicit configured path, `$DSH_HOME`, then
128:  * `~/.dsh`. …
135: export function resolveDshHome(configured?: string, env: Record<string, string | undefined> = process.env): string {
136:   return resolveRoot(configured, env, DSH_HOME_ENV, defaultDshHome)
```

插件 `lib/host-boundary.js:19` 具名导入、`:131-132` `join(resolveDshHome(), 'settings.yaml.imported')`、`:210-211` `join(resolveDshHome(), '.agent-presets')`。⇒ 路径解析契约不变（迁移面风险见 §8-②）。

### 5.7 `SettingsForms`（`describe` / `update`）—— 存在且方法对不变；`register/get` 仍缺席

`…/dsh-settings/src/index.ts`：

```
223: export class SettingsForms extends Service {
230:   constructor(private readonly ownerContext: Context) {
231:     super(ownerContext, 'settings')
304:   describe(options?: SettingsDescribeOptions): SettingsDescriptor[] {
350:   async update(ns: string, patch: object, expectedRevision?: number): Promise<void> {
```

导出面：`lib/index.js:546`（见 §3）。插件边界 `lib/host-boundary.js:111-118` 明确「`settings.register` 不在 ⇒ 返回 false 不注册」，`:150-161` 的 `settingsFormsUpdate` 要求 `typeof s.update === 'function'` 并 `await` + `catch`（与 0.3.0 `async update` 一致）。旧 `settings.yaml` 一次性迁移面仍在：`src/index.ts:241-246`：

```
241:   private async importLegacyDocument(): Promise<void> {
242:     const profile = this.ownerContext.profileContext
243:     const path = join(profile.home, 'settings.yaml')
244:     if (!existsSync(path)) return
245:     const imported = `${path}.imported`
246:     await rename(path, imported)
247:     const sections = parse(await readFile(imported, 'utf8')) as Record<string, object> | null
```

⇒ 宿主仍把旧文档 rename 为 `.imported`（插件只读该存档，不依赖宿主内部状态）。

### 5.8 `webServer` 路由契约 —— 结构不变，`auth` 默认 required

`…/dsh-host-webserver/src/index.ts`：

```
113: /** Route match kind: 'exact' matches the pathname verbatim; 'prefix' p matches p and p/<anything>. */
114: export type WebRouteKind = 'exact' | 'prefix'
116: /** One named route registration. */
117: export interface WebRoute {
118:   kind: WebRouteKind
120:   path: string
123:   /** Defaults to required. Anonymous handlers may receive no Peer. */
124:   auth?: WebAuthenticationRule
125: }
…
520:   register(route: WebRoute | WebResourceRoute): () => void {
521:     const table = route.kind === 'exact' ? this.exact : this.prefixes
522:     if (table.has(route.path)) {
523:       throw new Error(`webserver: duplicate ${route.kind} route "${route.path}"`)
524:     }
525:     table.set(route.path, route)
526:     return () => { table.delete(route.path) }
527:   }
…
781:     return typeof auth === 'function' ? auth(request) : auth ?? 'required'
```

插件 `lib/index.js:1367-1391` 用 `kind:'exact'` + 14 条 `api('<name>', handler)` 注册、**不传 `auth`**（⇒ 默认 required）。实机探针见 §6.2。

### 5.9 `agent-presets` 预设声明行 —— 契约逐键吻合

`…/dsh-agent-preset/lib/index.js` 全文仅 29 行，关键行：

```
 7: var AgentPreset = class {
 8:   ctx;
 9:   config;
10:   static inject = ["agentPresets"];
11:   /** Preserve child expressions until their own plugins activate. */
12:   static [EntryGroup.key] = true;
13:   static Config = z.object({
14:     id: z.string().required(),
15:     name: z.string(),
16:     description: z.string(),
17:     order: z.number(),
18:     plugins: z.array(z.any()).required()
19:   });
20:   constructor(ctx, config) {
21:     this.ctx = ctx;
22:     this.config = config;
23:   }
24:   async *[Service.init]() {
25:     yield await this.ctx.agentPresets.register(this.config);
26:   }
27: };
28: //#endregion
29: export { AgentPreset as default };
```

注册表服务名与注册方法不变：`…/dsh-agent-preset-registry/lib/index.js:498` `super(ctx, "agentPresets")`、`:549` `register(definition)`。插件 `cordis.patch.yml` L28-35 的预设行 `config` 键 = `id / name / description / order / plugins`，与上表逐键一致（插件自带 smoke 断言，本报告只做静态比对）。

### 5.10 `dsh-tool-subagent-control`（`list_agents`）—— 主包仍在、子路径仍无、插件已按此收敛

- 包在（0.3.0-rc.2），导出 `Config, apply, inject, name`（4 个）。
- `package.json` 的 `exports` 无 `./list-agents`（键仅 `.` / `./src/*` / `./package.json` / `./locale/*.json`）——与 0.2.2 起的形态一致；`lib/index.js:30` `function registerListAgents`、`:32` `name: "list_agents"` 由主包注册。
- 插件侧 `cordis.patch.yml` 0 行 legacy 子路径声明（COMPAT-020 已修，见 `lib/host-contract.mjs` L95/L196/L209 与 `cordis.patch.yml:164-165` 注释）。⇒ 无 `ERR_PACKAGE_PATH_NOT_EXPORTED` 风险。

### 5.11 schemastery 默认导出（唯一导出）—— 不变

`…/schemastery/lib/index.mjs` 末部 `export { Schema as default };`；`src/index.ts:24/254` 的 `Schema` 为函数（可调用/可 `new`）。插件 `import z from '@deepseek-ai/schemastery'`（`lib/host-boundary.js:17`）语义不变。

---

## 6. 运行期实证

### 6.1 动态沙箱：真 cordis 4.2.0 + 真插件模块

- 组装：`.scratch-compat030/rt/node_modules/@deepseek-ai/{cordis@4.2.0, cosmokit@1.10.0, schemastery@3.20.0, dsh-home-paths@0.3.0-rc.2}`（文本从 `app.asar` 只读提取）+ `rt/app/lib/{index.js, host-boundary.js, host-contract.mjs}`（真插件副本，仅 index.js 末尾加了一行诊断 `console.log`，无逻辑改动）+ settings 桩服务 + `DSH_HOME=<scratch>/rt/dsh-home`。
- 结果：

```
module keys: Config,NovelWritingService,apply,inject,name | has default: false
plugin apply return: object [object Object] NovelWritingService
rejected: no
fiber.state: 2 | inner error: none
novel-writing service present: true
```

- 解释：插件 `apply` 是**普通函数**（有 `prototype`），cordis 的 `isConstructor(func)`（4.2.0 `lib/index.js` 内 `function isConstructor`）判真 ⇒ 宿主以 **class 插件**路径 `new runtime.callback(ctx, config)` 调用（`fiber.ts:278-287`），`new` 语义会返回函数体里 `return service` 的对象，随后 `effect = instance?.[Service.init]?.()` 为 `undefined` ⇒ 合法 effect、fiber ACTIVE。同形代码在 cordis 4.0.2（`packs/cordis-4.0.2/package/lib/index.js:57,1066`）与 4.1.0（`:58,361`）都存在 ⇒ 这条加载路径**跨 0.2.2→0.3.0 未变**，不是 0.3.0 新行为。
- 局限：settings 是桩服务（只验证 inject 面在场）；未组装 webServer / agentPresets 的真实实现（webServer 由 §6.2 实机覆盖）。

### 6.2 实机（运行中的 0.3.0-rc.2 桌面宿主，`127.0.0.1:54389`）

只读 GET，无凭据：

| 路径 | 结果 | 含义 |
|---|---|---|
| `/novel-writing/api/overview` | **401 Unauthorized** | 路由**已注册**（命中 exact route），被宿主 auth 默认 `required` 拒绝 |
| `/novel-writing/api/does-not-exist` | 404 | 插件只注册 exact 路由，不存在路径不命中 ⇒ 404 |
| `/definitely-not-a-route` | 404 | 宿主基线 |

⇒ 插件在**真实 0.3.0-rc.2 宿主**上已完成 `apply` → `injectWhenReady(['webServer'])` → `registerHttp(ws)`（`lib/index.js:1624-1627`, `1367-1391`）。这是「服务端面仍存在且被执行」最强的一条运行期证据。

### 6.3 预设行包存在性（`cordis.patch.yml` 的 `name:` 全量对账）

脚本遍历 `cordis.patch.yml` 全部 27 个 `name:` 值，对 `dsh/desktop-runtime.json` 与 asar 目录双向核对：

- **24/24 真实宿主包 OK**（全部 `0.3.0-rc.2`，asar 内在）：`dsh-agent-preset, dsh-persona, dsh-agent-instructions, dsh-tool-bash, dsh-tool-pwsh, dsh-tool-fs, dsh-tool-fs-search, dsh-tool-jobs, dsh-skill-filesystem, dsh-tool-skill, dsh-tool-goal, dsh-plan-mode, dsh-compaction-basic, dsh-command-compact, dsh-compaction-tool-result-pruner, dsh-tool-subagent-control, dsh-tool-subagent, dsh-workflow-ptc, dsh-tool-workflow, dsh-tool-ralph, dsh-tool-ask-user, dsh-tool-todo, dsh-tool-web`。
- 3 个 MISS 均为**预期非包名**：`dsh-novel-writing`（插件自身，profile 侧安装）、`dsh-novel-writing/tools`（子路径行，包内 `exports` 解析）、`小说写作工作流`（预设显示名，非包名）、`cordis:group`（宿主内建伪名）。

---

## 7. 断裂清单 / 非断裂差异

### 7.1 断裂（会阻断加载/注册/调用）—— **0 项**

逐条排除依据：

- 导入面：`Service`（§5.1）、`z`（§5.11）、`resolveDshHome`（§5.6）、`defineTool`（§5.5）全部在场且签名兼容。
- 服务面：`settings`（§5.7）、`webServer`（§5.8）、`agentPresets`（§5.9）服务名/方法对不变；实机 401 证明 webServer 面通。
- 配置面：`~standard` + volatile 根（§5.4）。
- 预设面：Config 逐键吻合 + 24/24 宿主包在场（§6.3）。
- 工具面：`ToolsService.register(ToolDefinition)` 不变；11 个工具 `output` 齐备（§5.5）。

### 7.2 非断裂差异（按影响排序）

1. **dsh-tools 移除 `ToolActivationError` / `ToolExecutorUnavailableError`**：0.2.2 有（24 导出）、0.3.0 无（27 导出）。插件未引用 ⇒ 零影响；若未来要 catch 这两个类，需改用新 Error 族（`HostUnavailableError`/`HostUnsupportedError`/`ToolCompositionError` 等）。
2. **`SettingsProvider` 在 `requiredExports` 中陈旧**（自 0.2.0 起就不存在）：只影响 CI/smoke 的 fixture 对账声明，不影响运行期；若将来把 `hostSurface` 的现行 fixture 换成 0.3.0 面，该断言会红——**建议**（本次只读，不改仓库）在后续任务中把 `requiredExports['@deepseek-ai/dsh-settings']` 的 `SettingsProvider` 换成 `SettingsForms`，或在注释中标注代际。
3. **dsh-client-connection +`ConnectionAuthentication`**、**dsh-home-paths +`dshPath`**：纯新增，插件不用。
4. **schemastery 3.19→3.20、cordis 4.1→4.2 的导出名不变**（内部实现可能有变，但本报告未做逐行行为 diff；已用 §6.1 的加载实验覆盖插件实际用到的路径：Config 校验、Service 构造、effect 收集）。
5. **`webServer` 的 `auth` 默认 `required`**：插件 14 条路由不传 `auth` ⇒ 未带会话凭据的请求 401（实机验证）。这是宿主既有语义（0.2.x 亦为 required 的可能性高，但 0.2.2 源码不在本机，**未逐字核对**）；插件自带的 loopback/CSRF 校验在 handler 内，位于 host auth 之后。

---

## 8. UNKNOWN（及原因）

| # | 未决项 | 原因 | 风险 |
|---|---|---|---|
| ① | 0.3.0 与 0.2.2 在 `ctx.effect` / `ctx.inject` / `Service` 的**运行期行为**是否逐字节一致 | 本机只有 0.3.0 源码；0.2.2 未安装、未下载（未做网络 install） | 低：导出名与签名一致，且 §6.1 用真 cordis 4.2.0 跑通插件加载；行为级回归由宿主自身测试与实机 401 兜底 |
| ② | `dsh-settings` 迁移面 `profile.home` 在 0.3.0 是否等于 `resolveDshHome()` | `profileContext` 服务的定义未在已扫描的 389 包入口文本中定位（`dsh-cordis-host-runner` 仅检索到工具描述里的同名串）；实机 `~/.dsh/settings.yaml.imported` 存在（2026-10-16，由 0.2.x 写入），只能证明 0.2.x 的路径相等 | 低：插件只读 `<DSH_HOME>/settings.yaml.imported`，文件不存在则跳过迁移，不阻断加载 |
| ③ | `lib/tools.js` 子路径行在真实宿主上的**运行期**注册结果（11 个工具是否全部 register 成功） | 实机探针只能触达 HTTP 面，无法读取 agent 工具清单；沙箱未组装 dsh-tools 全依赖链 | 低：静态面（`defineTool` 签名、`output` 齐备、`ToolsService.register` 不变）已覆盖 |
| ④ | `ToolActivationError`/`ToolExecutorUnavailableError` 移除的**确切版本点**（0.2.x 内哪一版） | 只有 0.2.2-rc.1 全量 fixture，无中间版本 | 无（插件不消费） |

---

## 9. 复现

```powershell
# 1) 导出面（两套独立方法互证；输出 ALL AGREE）
node .scratch-compat030/crosscheck.mjs

# 2) 0.2.2 → 0.3.0 全量导出差分（读两份 surfaces.json）
node .scratch-compat030/delta.mjs

# 3) 预设行包存在性对账
node .scratch-compat030/patch-packages.mjs

# 4) 动态加载实验（真 cordis 4.2.0 + 真插件模块；先 make-rt2 物化）
node .scratch-compat030/make-rt2.mjs
$env:DSH_HOME = (Resolve-Path .scratch-compat030/rt).Path + '\dsh-home'
node .scratch-compat030/rt/test-real-plugin2.mjs

# 5) 实机路由探针（无凭据，只读）
foreach ($p in '/novel-writing/api/overview','/novel-writing/api/does-not-exist') {
  try { Invoke-WebRequest ("http://127.0.0.1:54389" + $p) -UseBasicParsing -TimeoutSec 10 | % StatusCode }
  catch { $_.Exception.Response.StatusCode.value__ }
}
```

> 产物位置：`.scratch-compat030/asar-dump/`（9 个包 164 个文件、~1.05 MB 原文快照）、`.scratch-compat030/delta.json`（差分机读结果）、`.scratch-compat030/packs/`（cordis 4.0.2 / 4.1.0 对照包，来自 npm pack；仅用于判断 `isConstructor` 路径是否跨版本存在，不涉及宿主安装）。
