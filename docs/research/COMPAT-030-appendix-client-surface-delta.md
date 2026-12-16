# COMPAT-030 · 客户端面 delta（0.2.2-rc.5 / protocol 4 → 0.3.0-rc.2 / protocol 5）

- 任务：`dsh-novel-writing` 的**浏览器侧依赖面**在新宿主上是否仍然存在（逐字面量给出判定与证据）。
- 只读性：全程只读 `D:/app/dsh/resources/app.asar`；未修改任何仓库文件；本文件与同目录脚本为唯一产物。
- 证据口径：每条判定都给出「存档内路径:行 + 原文引文」；无法证实的一律 `UNKNOWN` 并写明为什么。
- 基线：`docs/COMPATIBILITY.md` 记录的最后实测宿主为 `0.2.2-rc.5`（hostProtocolVersion 4）；本机**没有**保留 0.2.2 的 `app.asar`，故凡「0.2.2 是否有此字面量」的问题均标 `UNKNOWN-旧档缺失`，只用插件侧契约（`lib/host-contract.mjs`）的既有记载作为参照。

## 0. 基线与方法

### 0.1 宿主身份（实测）

| 事实 | 证据 |
|---|---|
| 桌面运行时版本 `0.3.0-rc.2` | `dsh/package.json`：`"name": "@deepseek-ai/dsh-desktop-runtime"`，`"version": "0.3.0-rc.2"` |
| 协议版本 `5` | `dsh/desktop-runtime.json`：`{"schemaVersion":1,"release":{"schemaVersion":1,"version":"0.3.0-rc.2","hostProtocolVersion":5,"nodeVersion":"24.22.3","pnpmVersion":"11.28.5"},...}` |
| 存档身份 | `lib/host-compat/asar-reader.mjs` `identity()` → `{"path":"D:/app/dsh/resources/app.asar","size":244547552,"contentBase":6059656,"headerPadding":2,"jsonSize":6059638,"entryCount":27416}` |
| Cordis 版本 | 同 `desktop-runtime.json`.`sharedPackages[]`：`{"name":"@deepseek-ai/cordis","version":"4.2.0"}` |

### 0.2 被测字面量清单

来自 `lib/host-contract.mjs` 的面 2 / 面 3 条目（共 22 项，`items.filter(i => i.face === 2 || i.face === 3)`）：

- 面 2：`2.1 module-loader`、`2.2 require('react')`、`2.3 inject=['slots']`、`2.4 connection.api`、`2.5 remote.settings`、`2.6 remote.session`、`2.7 remote.workspace + workspaces`、`2.8 remote.directoryPicker`、`2.9 remote.agentPresets`、`2.10 sessions.list`、`2.11 sessions.open`、`2.12 internal/service`、`2.13 slots.inject/register`、`2.14 uiWorkspace.openSession + retainedBy.mainView`。
- 面 3：`3.1 [data-phase]`、`3.2 root.children[0]/[1]`、`3.3 viewArea 布局技术`、`3.4 --dsw-alias-* / --dsw-shadow-lv2`、`3.5 .ta_splitClose / dsh:split-claim`、`3.6 ResizeObserver/MutationObserver`、`3.7 localStorage 键（自有面）`、`3.8 findSidebarEl 侧栏探测`。

### 0.3 扫描方法

只读解析器 `lib/host-compat/asar-reader.mjs`（`readFile`/`readJson`/`index`）+ 临时脚本 `.scratch-compat030/asar-tool.mjs`：

- `grep <regex> <prefix>` 扫描后缀 `.js|.mjs|.cjs|.json|.css|.html|.ts|.tsx`、单文件 < 8 MB；本次覆盖面 = `dsh/node_modules/@deepseek-ai/` 下 **8,140** 个文件 + `dsh-web-frontend/dist/assets/`（4 个文件）。
- 结论中的「0 命中」均指上述覆盖面的 0 命中，已在附录列出实际命令。

### 0.4 判定词表

| 判定 | 含义 |
|---|---|
| `PRESENT` | 字面量/形状在 0.3.0 存在，且与插件消费方式一致 |
| `PRESENT（语义变化）` | 存在但契约细节变了，插件当前写法仍兼容 |
| `CHANGED` | 位置/结构变了，同一选择器仍命中但对象不同 |
| `BROKEN` | 存在同名接缝，但插件当前写法在新结构上**不再产生原效果** |
| `ABSENT` | 不存在的字面量/字段/选择器目标 |
| `UNKNOWN` | 无法证实（附原因） |

---

## 1. 结论摘要

| 项 | 字面量 | 判定 | 净影响 |
|---|---|---|---|
| 2.1 | `window.__ModuleLoader__.load({id,factory})` | **PRESENT** | 注册形状未变，第三方 id 可直接注册 |
| 2.2 | `require('react')` | **PRESENT** | `react` 仍由 `@deepseek-ai/dsh-client-ui-react` 以 `provides` 暴露，`immediately` 引导 |
| 2.3 | `inject = ['slots']`（+ connection/locale/layout 可选探测） | **PRESENT** | `slots` 服务名为 `slots`；locale/layout 均在 |
| 2.4 | `connection.api` | **ABSENT** | 旧表面回退永久为 undefined ⇒ 自动走 `remote.*`，无崩溃 |
| 2.5 | `remote.settings.describe/update/mutate` | **PRESENT** | 位置参数 `(ns, patch, expectedRevision)` 与插件一致 |
| 2.6 | `remote.session.create/prompt/cancel` | **PRESENT** | `requestId` 仍必填；插件 `mintRequestId()` 正确 |
| 2.7 | `remote.workspace` + `workspaces.list` 快照 | **PRESENT** | `{items,phase,error}` 未变；`WorkspaceView.workspaceId/path` 在 |
| 2.8 | `remote.directoryPicker.pick/createDirectory/list` | **PRESENT** | `pick()` 无参 → `string|null`；与插件包装一致 |
| 2.9 | `remote.agentPresets.select` | **PRESENT** | 两位置参数 `(agent, agentPreset)` 未变 |
| 2.10 | `sessions.list` 快照 | **PRESENT（语义变化）** | `current`/`completed` 仍不在快照；`byId[*].retainedBy.mainView` 在 |
| 2.11 | `sessions.open(id)` | **ABSENT** | 0.2.0 起已改 `uiWorkspace.openSession`；插件已有回退 |
| 2.12 | `ctx.on('internal/service')` | **PRESENT** | cordis 4.2.0 每次服务增删都 `emit(self,'internal/service',name,value)` |
| 2.13 | `slots.inject` + `slots.register({name,id,order,label})` | **PRESENT** | 三槽位仍声明/消费；`order` 仍参与 list 排序 |
| 2.14 | `uiWorkspace.openSession` + `retainedBy.mainView` | **PRESENT** | 当前会话推导链未变 |
| 3.1 | `[data-phase]` 会话根 | **PRESENT** | 根仍有 `data-phase`；但**多了一个** `[data-phase]` 源（草稿编辑器） |
| 3.2 | `root.children[0]=header` / `root.children[1]=viewArea` | **BROKEN** | 两个 child 现在都是 `display:contents` 槽位锚点，不是 header / viewArea 盒 |
| 3.3 | 对 viewArea 写几何（margin/width/height/overflow/position…） | **BROKEN** | 几何写到 `display:contents` 锚点上**无盒模型效果**；令牌覆盖仍生效 |
| 3.4 | `--dsw-alias-*` 17 令牌 + `--dsw-shadow-lv2` | **PRESENT** | 17/17 在主题 CSS 与构建产物内 |
| 3.5 | `.ta_splitClose` / `dsh:split-claim` | **ABSENT** | 插件侧为 optional 互操作 ⇒ 静默 no-op |
| 3.6 | `ResizeObserver` / `MutationObserver` + `data-phase` 观察 | **PRESENT** | 浏览器构造子天然在；`data-phase` 属性仍在 |
| 3.7 | `localStorage: dsh.novel.*` | **PRESENT（自有面）** | 宿主不消费这些键，无漂移风险（本项无宿主耦合） |
| 3.8 | `findSidebarEl`: `aside/nav/[class*=SidebarRoot]/[class*=sidebar]` | **BROKEN** | 侧栏根是 `<div>` + 哈希类名；兜底选择器会命中侧栏内部的 `<nav>`（面板列表），量到错误右缘 |

### 1.1 三个真断裂（需要改插件代码）

1. **3.2 / 3.3：`root.children[1]` 不再是宿主会话窗盒。** 抽屉「挤压宿主会话窗」的整条几何链（`marginLeft/width/height/overflow/position/zIndex/...`）现在写在 `display:contents` 锚点上，浏览器不生成盒 ⇒ 不产生布局效果。抽屉自身仍能正确定位（几何来自 `.nv-split` 与真实 header 下缘），但宿主会话内容不会让位 ⇒ 视觉上「抽屉盖住内容」。
2. **3.8：侧栏探测选择器全部落空或落错。** 0.3.0 的侧栏根是 `<div className={clsx(css.root,...)}>`（`SidebarRoot.tsx:287`），构建后的类名形如 `wtg9ga_root` / `wtg9ga_panelList`（见 `dsh-client-ui-sidebar/lib/client.js` 类名表），既不含 `SidebarRoot` 也不含 `sidebar`；`aside` 标签在 `ui-sidebar`/`ui-layout` 中**根本不存在**；兜底 `document.querySelector('aside, nav, ...')` 会命中文档中第一个 `<nav>`——0.3.0 即侧栏内部的 `<nav className={css.panelList}>`（`SidebarRoot.tsx:395`，构建名 `wtg9ga_panelList`），用它量 `r.right` 会把控制台左缘算到侧栏内部。
3. **3.5：跨插件分栏互操作字面量消失。** `.ta_splitClose`、`dsh:split-claim` 在 8,140 个文件 + web 前端 bundle 中 0 命中；对 `dsh-worktable` 的让位/占用声明成为 no-op（插件仅 dispatch，不监听宿主，故无异常）。

### 1.2 安全消失（不需要改）

- `connection.api`（2.4）：插件把它当**唯一**旧表面回退，`makeHostApi` 在它为 `undefined` 时走 `remote.*`；`hostLegacyApiSurface=false` 只是诊断面板的「代际」信号（`lib/client.js:1235`），无功能后果。
- `sessions.open(id)`（2.11）：`launcher.open()` 先试 `sessions.open`，失败后 `resolveSvc('uiWorkspace').openSession(id)`（`lib/client.js:2440-2456`）；0.3.0 上 `openSession` 在（2.14）。
- 快照 `current`/`completed`（2.10 子面）：插件已按 `retainedBy.mainView>0` 推导（`lib/client.js:1359-1366`）。

---

## 2. 面 2：客户端 API / 服务 / 模块

### 2.1 module-loader — PRESENT

宿主 index 注入仍以「队列 + 注册表」两段式引导：

> `dsh/node_modules/@deepseek-ai/dsh-client-modules/lib/index.js:826-847`
> `window.__ModuleLoader__={mode:"queue",pendingQueue,load(registration){pendingQueue.push(registration)},create(options){...}}`

引导完成后把 `load` 直连注册表（`lib/client.js`，压缩单行）：

> `target.load=registration=>{this.register(registration)}`

`register(registration)` 只读 `registration.id / chunk / factory / provides / deps`，**不要求**该 id 已存在于 boot graph（`const row=this.graphRows.get(ownerId); if(row!==void 0) this.packageRealms.registered(ownerId)`）。插件 `lib/client.js:92-94` 的 `{id:'dsh-novel-writing', factory}` 形状因此仍然合法。

### 2.2 `require('react')` — PRESENT

> `dsh/node_modules/@deepseek-ai/dsh-client-ui-react/lib/client.js`
> `provides:{"react":require=>require("./client.react.js"),"react/jsx-runtime":...,"react-dom":...,"react-dom/client":...,"@tanstack/react-virtual":...}`

`require` 的解析顺序（`dsh-client-modules/lib/client.js` `makeRequire`）：

> `const id=this.resolveModuleId(spec);const record=this.loadCache.get(id);if(record!==void 0)return record.exports;if(this.factories.has(id)||this.provided.has(id))return this.materialize(id).exports;throw new Error(\`client-modules: require("${spec}") missed the module table…\`)`

且 `assertMayProvide` 只允许 `immediately` 行 provide（`lib/client.js`）：

> `if(registration.chunk!==void 0||this.manifest.plugins.find(row=>row.id===ownerId)?.immediately!==true){throw new Error(\`client-modules: ${subject} cannot provide module ids…\`)}`

`dsh-client-ui-react` 的 `dsh.client` 声明 `immediately: true`：

> `dsh/node_modules/@deepseek-ai/dsh-client-ui-react/package.json` `"dsh":{"client":{"platform":"web","immediately":true}}`

故 `react` 在引导阶段即注册。`package.json` 侧（`lib/client.react.js` 内嵌 `@license React react.production.js`）为 React 19 生产构建，与插件 `require('react')` 用法一致。

### 2.3 `inject = ['slots']`（+ connection/locale/layout 可选探测）— PRESENT

插件侧：`lib/client.js:7620` `const inject = ['slots']`；`lib/client.js:8416` `exports.inject = inject`。

宿主 `slots` 仍是 Cordis 服务：

> `dsh/node_modules/@deepseek-ai/dsh-client-ui-renderer/src/client/registry.ts:178-181`
> `constructor(ctx: Context){ super(ctx, 'slots'); this._core.onMutate((key) => { ctx.emit('slots/changed', key) }) }`

可选服务：

- `locale` — `dsh-client-locale/src/client/index.ts:588` `ctx.provide('locale', locale)`；快照 `getSnapshot().active`（`:591` `bridge.onChange(locale.getSnapshot().active)`）。
- `layout` — `dsh-client-ui-layout/src/client/index.ts:204` `ctx.reflect.provide('layout', layout)`；`toggleSidebar(): void`（`src/client/service.ts:43`）。
- `connection` — 见 2.4（服务在，但 `.api` 不在）。

### 2.4 `connection.api` — ABSENT（安全降级）

0.3.0 的 `connection` 服务是一个**方法对象**，没有 `api` 域：

> `dsh/node_modules/@deepseek-ai/dsh-client-connection/lib/client.browser.js`
> `const handle={interactions,openWebSocket:...,isLoopback:...,generation:{getSnapshot,subscribe},state:{...},rpc,reconnect(){...},registerGenerationSource(source){...},start(sinks,config){...}};ctx.provide('connection',handle)`

同文件内 `api:` / `.api=` / `get api` 三种写法均 **0 命中**。

插件侧把它当旧表面回退：

> `lib/client.js:1230-1235`
> `function makeHostApi(svcGet, connection) { const legacyApi = connection !== undefined && connection !== null ? connection.api : undefined … hostLegacyApiSurface = legacyApi !== undefined && legacyApi !== null`

⇒ 在 0.3.0 上 `legacyApi` 恒为 `undefined`，`api.settings/sessions/...` 全部走 `remote.*` 分支；仅诊断面板的「旧表面」信号变 false。

### 2.5 `remote.settings` — PRESENT

命名空间由 typert 生成客户端描述符，方法键为 `settings/describe|update|mutate`：

> `dsh/node_modules/@deepseek-ai/dsh-api-settings-controller/lib/typert.remote-client.js`
> `'settings/update': { … parameters: [ { name: 'ns', … }, { name: 'patch', … }, { name: 'expectedRevision', description: 'revision the caller read; \`undefined\` writes unconditionally.', source: 'json', acceptsUndefined: true, …} ] …}`
> `'settings/mutate': { … parameters: [ { name: 'ns' … }, { name: 'ops', … jsonSchema: {…oneOf set/unset…} }, { name: 'expectedRevision', … } ] …}`

宿主自身消费（证明位置参数形状）：

> `dsh-client-ui-agent-preset/src/client/settings-store.ts:35`
> `const response = await ctx.remote.settings.update(AGENT_PRESET_SETTINGS_NS, { selectedDefault: id }, expectedRevision)`
> `dsh-client-ui-settings-models/src/client/operations.ts:87`
> `const response = await ctx.remote.settings.mutate(ns, ops, expectedRevision)`

插件 `lib/client.js:1254-1260`：`ns.update(req.ns, req.patch, undefined)` / `ns.mutate(req.ns, req.ops, undefined)` —— 与 `acceptsUndefined: true` 一致。

### 2.6 `remote.session` — PRESENT

方法键（同一生成文件）：`session/attachment, cancel, control, create, events, follow, fork, list, observeEvent, observeProjections, observeState, page, projections, prompt, rename, search, selectModel, state, updateQueue, wait`。

关键形状：

> `dsh-api-session-controller/lib/typert.remote-client.js`
> `'session/prompt': { … jsonSchema: {"properties":{"requestId":{"type":"string",…},"sessionId":{"type":"string"},"mode":{"type":"string","enum":["queue","steer"]},"content":{…}},"required":["requestId","sessionId","mode","content"]} …}`
> `'session/create': { … result: { … } }`（`session/create` 结果含 `sessionId`、`agentPreset`，见同文件 `session_create_result… z.object({ 'sessionId': z.string().readonly()…, 'agentPreset': … })`）
> `'session/cancel': { … jsonSchema: {"properties":{"sessionId":{"type":"string"}},"required":["sessionId"]} …}`

插件 `lib/client.js:1269-1275` 的 `prompt` 封装显式 `requestId: mintRequestId()` + 四字段，与上述 `required` 完全一致；`create` 结果按 `r.result.value.sessionId` 读取（`lib/client.js:2523`），字段仍在。

### 2.7 `remote.workspace` + `workspaces` 快照 — PRESENT

命名空间方法键：`workspace/create, delete, rename, archiveSession, archiveAllSessions, insertBefore, insertSessionBefore, pinSession, unpinSession, unarchiveSession, initializeDefault, follow`（同 generated 文件）。

快照服务 `workspaces`：

> `dsh-api-workspace-controller/src/client/service.ts:134-137`
> `constructor(ctx: Context, private readonly model: ClientWorkspaceModel) { super(ctx, 'workspaces'); this.list = model }`
> `src/client/model.ts:30-43`
> `export type WorkspaceListPhase = 'pending' | 'ready'`；`export interface WorkspaceSnapshot { readonly items: readonly WorkspaceView[]; … readonly phase: WorkspaceListPhase; readonly error: RemoteFailure | null }`
> `src/types.ts:18-30` `interface WorkspaceView { readonly workspaceId: WorkspaceId; readonly path: string; readonly title: string; … }`

插件 `lib/client.js:1289-1302` 读 `phase==='pending'` / `items` / `error`，并用 `w.path` 命中（`:2516`）——全部字段在。

### 2.8 `remote.directoryPicker` — PRESENT

> `dsh-api-workspace-controller/lib/typert.remote-client.js`
> `'directoryPicker/pick': { … parameters: [ ], … result: … {"oneOf":[{"type":"null","const":null},{"type":"string"}]} }`
> `'directoryPicker/createDirectory': { … parameters: [ { name: 'path', … }, { name: 'name', … } ] }`
> `'directoryPicker/list': { … parameters: [ { name: 'path', … acceptsUndefined: true } ] }`

插件 `lib/client.js:1312-1324`：`ns.pick()`、`ns.createDirectory(req.path, req.name)`、`ns.list(req.path)` —— 一一对应。

### 2.9 `remote.agentPresets.select` — PRESENT

> `dsh-agent-preset-registry/lib/typert.remote-client.js`
> `'agentPresets/select': { … scope: { context: 'agent', wire: 'agentId' }, parameters: [ { name: 'agent', wire: 'agentId', source: 'lookup', lookup: 'agent', … }, { name: 'agentPreset', … } ] …}`

插件 `lib/client.js:1332`：`ns.select(req.sessionId, req.agentPreset)`（sessionId 作为 agent lookup 键）——形状一致。

### 2.10 `sessions.list` 快照 — PRESENT（语义变化）

> `dsh-api-session-controller/src/client/contract/sessions.ts:67-69`
> `export interface ISessions { readonly list: ObservableSnapshot<SessionListState>; … }`
> `src/client/sessions/service.ts:62-71`
> `export interface SessionListState { ids: SessionId[]; byId: Record<SessionId, SessionSummary>; phase: SessionListPhase; projectionsBySession: … }`
> `src/client/sessions/manager.ts:42` `export type SessionListPhase = 'pending' | 'ready'`
> `src/client/sessions/service.ts:28-59` `SessionSummary { id; title?; displayTitle: string; cwd?; parentId?; origin?; formatStatus?; running: boolean; readonly retainedBy: SessionRetainInfo['retainedBy']; blank: boolean; updatedAt: number; projectionValues? }`

结论：`current` / `completed` 子面 **ABSENT**（快照结构里没有）；插件 `lib/client.js:1359-1366` 的第二判据 `byId[id].retainedBy.mainView > 0` 仍在：

> `contract/sessions.ts:53-56` `export interface SessionRetainInfo { readonly referenceCount: number; readonly retainedBy: Readonly<Partial<Record<SessionReferenceSource, number>>> }`
> `dsh-client-ui-workspace/src/client/navigation.ts:574` `this.sessions.retain(target, { source: 'mainView', facets: { conversation: true } })`

**新增缺失（契约外发现）**：`SessionSummary` 不再有 `agentPreset`。`byId` 行是显式字段投影，不拷贝未知字段：

> `src/client/sessions/service.ts:663-680`
> `for (const entry of items) { … byId[entry.sessionId] = { id: entry.sessionId, displayTitle: …, running: entry.running, retainedBy: …, blank: entry.blank, updatedAt: entry.updatedAt, formatStatus: …, …(entry.title !== undefined ? { title: entry.title } : {}), … } }`

插件 `lib/client.js:4035` / `:5199` 用 `e.agentPreset === 'novel-writing' ? '✓ ' + e.agentPreset : (e.agentPreset ?? '')` 渲染绑定行的小徽标 ⇒ 在 0.3.0 上恒为空串（**纯装饰降级**，无异常）。

### 2.11 `sessions.open(id)` — ABSENT

0.3.0 `ISessions` 的方法面为 `list / retain / using / retainInfo / searchResultLimit / create / …`，`sessions.ts` 全文对 `open(` 的命中只有一处注释（`:29` "shared initial `Session.open()` attempt"），**没有** `open()` 方法。

插件已有回退链：`lib/client.js:2440-2456`（`s` 无 `open` → `resolveSvc('uiWorkspace').openSession(sessionId)`）。

### 2.12 `ctx.on('internal/service')` — PRESENT

> `dsh/node_modules/@deepseek-ai/cordis/src/reflect.ts:382-386`
> `for (const name of names) { const self: Context = Object.create(this.ctx) … this.ctx.events.emit(self, 'internal/service', name, this._getImpl(name, false)?.value) }`

`notify()` 由 provide/unprovide 触发（服务增删都通知，值以 `undefined` 表示撤离），与插件监听器的用法（`lib/client.js:7656-7664`，按 `name` 分派 locale/layout/sessions）一致。

### 2.13 `slots.inject` + `slots.register({name,id,order,label})` — PRESENT

`inject` 语义（0.3.0 注释原文）：

> `dsh-client-ui-renderer/src/client/registry.ts:213-228`
> `Install an effect for each declaration lifetime of a slot. The callback runs synchronously when the declaration already exists; otherwise it runs inside the declaring \`register()\` call after the declaration is committed. Collapse disposes the effect and a later declaration runs it again.`

`register` 选项与排序（含 `order`）：

> `dsh-client-ui-slots/lib/client.js`
> `const entry={component,options:{…options.order!==void 0?{order:options.order}:{},…options.label!==void 0?{label:options.label}:{},…options.priority!==void 0?{priority:options.priority}:{}},…}`
> `const next=[...rec.entries,entry];next.sort(spec.kind===\`list\`||spec.kind===\`hoc\`?(a,b)=>(a.options.priority??0)-(b.options.priority??0)||(a.options.order??0)-(b.options.order??0):(a,b)=>(a.options.priority??0)-(b.options.priority??0))`

并且 `register` 要求父条目已声明该槽（否则抛错）：

> `dsh-client-ui-slots/lib/client.js` `register(options,component){const rec=this.records.get(options.name);if(!rec?.spec)throw new Error(\`slot "${options.name}" is not declared (a parent entry's children table must declare it)\`)…}`

三个槽位的声明/消费证据：

| 槽位 | 声明 | 消费 |
|---|---|---|
| `settings.section` | `dsh-client-ui-settings/src/client/contract/slots.ts:80` `'settings.section': { kind: 'list'; scope: 'root'; owner: SettingsSectionOwnerProps }`（由 `settings.section.view` factory 的 children 表声明，`:23-27`） | `dsh-client-ui-settings-general/src/client/SettingsSectionView.tsx:13` `return renderSlot('settings.section', { close }, { only: id })`；入口由 `SettingsRoot.tsx:113` `renderFactorySlot('settings.section.view', { id: active, close: onClose })` 触发 |
| `sidebar.footer.action` | `dsh-client-ui-sidebar/src/client/contract/slots.ts:89`；`src/client/index.ts:107` `'sidebar.footer.action': { kind: 'list', scope: 'root' }` | `src/client/SidebarRoot.tsx:443` `{renderSlot('sidebar.footer.action', { wide })}` |
| `shell.overlay` | `dsh-client-ui-layout/src/client/index.ts:109` `'shell.overlay': { kind: 'list'; scope: 'root' }`；`:213` 同级 children 表 | `src/client/AppFrame.tsx:304` `const overlays = useMemo(() => renderSlot('shell.overlay', {}), [renderSlot])` |

插件 6 处注册（`lib/client.js:7704-7736`）均为 `{name, id, order, label}`，无 `priority` ⇒ list 排序按 `order` 生效，行为与 0.2.2 相同。

### 2.14 `uiWorkspace.openSession` + `retainedBy.mainView` — PRESENT

> `dsh-client-ui-workspace/src/client/navigation.ts:42-47`
> `export interface UiWorkspace { openSession(target: SessionTarget): void … }`（`SessionTarget = SessionId | SubagentAddress`，字符串 id 仍合法）
> `:175` `class UiWorkspaceService extends Service implements UiWorkspace`；`:208` `super(ctx,'uiWorkspace')`

插件 `lib/client.js:2449-2451` `const ws = launcher.resolveSvc('uiWorkspace'); … ws.openSession(sessionId)` —— 一致。

`retainedBy.mainView` 的宿主侧生产者：`navigation.ts:574`（见 2.10 引文）。插件 `lib/client.js:1354-1366` 注释与实现仍成立。

---

## 3. 面 3：DOM / CSS / 结构

### 3.1 `[data-phase]` 会话根 — PRESENT（候选源变多）

> `dsh-client-ui-conversation/src/client/skeleton/ConversationMainPanel.tsx:35-48`
> `const phase = settling ? 'settling' : hero ? 'hero' : 'active'`
> `<div className={css.root} data-phase={phase}>{renderSlot('conversation.header', {})}{renderFactorySlot('conversation.content', {…})}</div>`

另有第二个 `[data-phase]` 源：

> `src/client/input/editor/DraftEditor.tsx:50` `data-phase={phase}`

插件 `findConversationRoot()`（`lib/client.js:1633-1640`）按 `document.querySelectorAll('[data-phase]')` → 过滤 `TEXTAREA/INPUT` + `children.length>=2` → 优先 `phase==='active'`。0.3.0 根仍满足 `children.length===2` 且 `phase==='active'`；文档序祖先在前 ⇒ 仍优先命中会话根。**风险**：若会话根本身是 `hero` 而草稿编辑器的 `phase` 恰为 `active`，会命中编辑器（旧宿主同样的判据，非 0.3.0 新增）。

### 3.2 `root.children[0]=header` / `root.children[1]=viewArea` — BROKEN

0.3.0 的根仍只有两个 child，但两者都是**槽位锚点**，不是 header / viewArea 盒：

> `dsh-client-ui-renderer/src/client/scoped-slots.tsx:1389-1395`
> `Anchor style shared by every outlet wrapper: \`display:contents\` keeps the wrapper out of layout … so the anchor is purely addressable surface.`
> `const ANCHOR_STYLE = { display: 'contents' } as const`
> `:1440-1443` `const Anchor = spec.inline === true ? 'span' : 'div'`；`<Anchor data-plugin={rootModule} data-slot={slotKey} style={ANCHOR_STYLE}>{content}</Anchor>`
> `:1081-1083`（factory 出口）`<Anchor data-plugin={definition.module ?? ''} data-slot-factory={name} style={ANCHOR_STYLE}>…`

实际 DOM 链（由上述源码 + 内置 CSS 选择器 `[data-slot=conversation\.session]>.an3WzG_viewArea` 佐证）：

```text
div.root[data-phase]                                            ← findConversationRoot 命中（2 children）
├─ div[data-slot="conversation.header"][style="display:contents"]      ← 插件当作 header
│   └─ header.header[data-window-drag] … [data-conversation-header-leading]
└─ div[data-slot-factory="conversation.content"][style="display:contents"]  ← 插件当作 viewArea
    └─ div.body[data-conversation-content][data-content-phase]
        └─ … [data-slot="conversation.hero.frame"] …
            └─ div.scrollBody[data-conversation-scroll]
                └─ [data-slot="conversation.session"][style="display:contents"]
                    └─ div.viewArea                                  ← 真正的盒
```

佐证（真实盒在更深层）：

> `dsh-client-ui-conversation/src/client/skeleton/ConversationContent.tsx:215-224` `<div ref={setBody} className={clsx(css.body,…)} data-conversation-content="" … data-content-phase={phase}>`
> `src/client/skeleton/DefaultConversationViews.tsx:37` `<div className={css.viewArea}>`
> `src/client/skeleton/ConversationRoot.module.css:653` `.root[data-phase='active'] :where(:scope, *) .viewArea,`

插件侧（两处结构假设）：

> `lib/client.js:2085-2087` `const header = root.children[0]; const viewArea = root.children[1]; if (header === undefined || viewArea === undefined) return false`
> `lib/client.js:2155-2157` `const header = next.children[0]; const viewArea = next.children[1]`

影响：

- `header` 分支**仍能用**：`hostHeaderBottom()` 的路径① `root.querySelector('[data-conversation-header-leading]')` → 最近 `header` 祖先（`lib/client.js:1744-1754`）；路径② 对零高锚点自然跳过（`r.height > 0` 判据，`:1727-1735`）。因此抽屉顶缘仍正确。
- `viewArea` 分支**失效**：见 3.3。

### 3.3 对 viewArea 写几何 — BROKEN（盒模型属性写在 `display:contents` 上）

插件把 18 个几何属性 + 11 个宿主令牌写到 `viewArea`（`lib/client.js:1877-1927` 的 `applyDrawer`；`1780-1865` 的快照/恢复）：

> `viewArea.style.position='relative'` … `viewArea.style.height=height+'px'` … `viewArea.style.marginLeft = contentW+'px'` … `viewArea.style.width = drawerW+'px'` … `viewArea.style.overflow='hidden'`

而 0.3.0 的 `viewArea` 解析结果是 `[data-slot-factory="conversation.content"]` 的 `div`，其内联样式为 `display: contents`：

> `scoped-slots.tsx:1395` `const ANCHOR_STYLE = { display: 'contents' } as const`
> `scoped-slots.tsx:1417-1422` 注释：`Anchor contract: every slot render site exposes a stable \`[data-slot="<key>"]\` wrapper — the addressable seam dynamic styles target — and \`display:contents\` keeps it layout-neutral.`

`display: contents` 元素**不生成盒**（CSS Display 规范），因此 `position/top/height/margin/width/overflow/zIndex/box-shadow/border` 等盒模型属性对其无布局效果；**自定义属性仍会继承给后代**，所以 11 个 `--dsw-*` 令牌覆盖仍按原意作用于会话内容。

连带结论：

- 快照/恢复（`snapshotViewArea`/`restoreViewArea`）读写的是锚点的 style 字符串，不会异常，也不会污染宿主（关闭时写回原值/空串）；`data-nv-drawer-host` 只落在锚点、关闭即移除。
- `yieldObserver` 监听锚点 style（`lib/client.js:2129-2137`）；自身写回被 `sameMargin(lastMarginLeft)` 容差比较排除，不会误关。
- 抽屉自身的定位不受影响：`refreshGeom()` 用 `root.getBoundingClientRect()` + `hostHeaderBottom()`（`:1772-1777`），均来自真实盒。
- 净效果：**宿主会话窗不再让位**，抽屉覆盖在会话内容之上（内容仍可滚动/可点，可能造成遮挡与焦点穿透）。

### 3.4 `--dsw-alias-*` + `--dsw-shadow-lv2` — PRESENT（17/17）

主题包内逐令牌定义（`dsh-client-ui-theme/src/styles/design-platform.css`）：

> `:177` `--dsw-alias-bg-base: var(--dsw-static-neutral-bluish-00);`
> `:182` `--dsw-alias-bg-layer-1: …`；`:194` `--dsw-alias-bg-overlay: …`；`:198` `--dsw-alias-border-l1: rgba(0, 0, 0, 0.04);`；`:200` `--dsw-alias-border-l2: rgba(0, 0, 0, 0.1);`
> `:206` `--dsw-alias-brand-primary: …`；`:245` `--dsw-alias-interactive-bg-hover: rgba(38, 49, 72, 0.06);`
> `:260-265` `--dsw-alias-label-primary-foreground / -primary / -secondary / -tertiary`
> `:280` `--dsw-alias-state-business-primary: var(--dsw-static-deepseek-500);`
> `:291` `--dsw-alias-state-error-primary`；`:294` `--dsw-alias-state-success-primary`；`:298` `--dsw-alias-state-warn-primary`
> `:317` `--dsw-specific-input-major: var(--dsw-static-neutral-bluish-00);`

`--dsw-shadow-lv2` 在另一个主题样式文件：

> `dsh-client-ui-theme/src/styles/gradient-shadow-text.css:7` `--dsw-shadow-lv2: 0 4px 12px 0 rgba(0, 0, 0, 0.02), 0 2px 8px 0 rgba(0, 0, 0, 0.04);`

构建产物（`dsh-client-ui-theme/lib/client.js`，内联 CSS 字符串）同样包含全部令牌：

> `…--dsw-alias-state-business-primary:var(--dsw-static-deepseek-500);…--dsw-specific-input-major:var(--dsw-static-neutral-bluish-00);…--dsw-shadow-lv1:0 2px 4px 0 #0000000d;--dsw-shadow-lv1-blur:…;--dsw-shadow-lv2:0 4px 12px 0 #00000005, 0 2px 8px 0 #0000000a;--dsw-shadow-lv3:…`

（17 令牌逐一核对：`bg-base / bg-layer-1 / bg-overlay / border-l1 / border-l2 / brand-primary / interactive-bg-hover / label-primary / label-primary-foreground / label-secondary / label-tertiary / state-error-primary / state-success-primary / state-warn-primary / specific-input-major / state-business-primary / shadow-lv2` —— 全部 PRESENT。）

### 3.5 `.ta_splitClose` / `dsh:split-claim` — ABSENT

扫描命令（附录 A）在 8,140 个 `@deepseek-ai` 文件 + web 前端 bundle 中对 `splitClose|ta_split`、`dsh:split-claim` 均 **0 命中**。

插件侧为 optional 互操作（`lib/client.js:2071-2082` 点击 `.ta_splitClose` + `window.dispatchEvent(new CustomEvent('dsh:split-claim',…))`；`:7656-7664` 反向监听），故：

- 点击分支：`document.querySelector('.ta_splitClose')` 恒 `null` ⇒ no-op。
- 声明分支：dispatch 无人监听 ⇒ no-op。
- 监听分支：永不触发 ⇒ 不误关。

### 3.6 `ResizeObserver` / `MutationObserver` + `data-phase` — PRESENT

两者是浏览器构造子，插件在 `typeof … === 'function'` 守卫下使用（`lib/client.js:2095-2124`）；`MutationObserver` 的 `attributeFilter: ['data-phase']` 依赖的 `data-phase` 属性仍在（3.1）。0.3.0 仍在会话根上维护该属性（`ConversationMainPanel.tsx:38`），宿主自身也用 `[data-phase='active']` 做 CSS（`ConversationRoot.module.css:444/653`）。

### 3.7 localStorage 键 — PRESENT（自有面，无宿主耦合）

`dsh.novel.studio.v2 / dsh.novel.order.v1 / dsh.novel.theme.v1 / dsh.novel.typography.v1`（+ 一次性迁移源 `dsh.novel.split.v1` / `dsh.novel.drawer.v1`）均为插件自有键；宿主不读写（8,140 文件 `dsh.novel.` 0 命中）。本项不属于宿主依赖面，**无漂移风险**。

### 3.8 `findSidebarEl` 侧栏探测 — BROKEN

插件选择器族：

> `lib/client.js:4049-4059`
> `if (tag === 'aside' || tag === 'nav') return el`
> `if (typeof el.className === 'string' && /SidebarRoot|sidebar/i.test(el.className)) return el`
> `try { return document.querySelector('aside, nav, [class*="SidebarRoot"], [class*="sidebar"]') ?? null } catch { /* ignore */ }`

0.3.0 侧栏根是 `<div>`，类名来自 CSS Modules（哈希前缀 + 本地名）：

> `dsh-client-ui-sidebar/src/client/SidebarRoot.tsx:287-300`
> `<div ref={column} … className={clsx(css.root, !wide && css.collapsed, …)} … data-sidebar-animating={animating || undefined} …>`

类名实际形态（侧栏包自身构建产物）：

> `dsh-client-ui-sidebar/lib/client.js`
> `"root":\`wtg9ga_root\``，`"footArea":\`wtg9ga_footArea\``，`"panelList":\`wtg9ga_panelList\``，`"panelRow":\`wtg9ga_panelRow\`` …

即 `[class*="SidebarRoot"]` **永不命中**；`[class*="sidebar"]` 也永不命中（本地名 `root/footArea/panelList/…` 都不含该子串；`[class*=…]` 是大小写敏感的子串匹配）。

`aside` 标签在 `ui-sidebar` / `ui-layout` 中不存在（两文件全文无 `<aside`）；侧栏内部有 `<nav>`：

> `SidebarRoot.tsx:395` `<nav className={css.panelList} aria-label={t('panels.label')}>`

⇒ 兜底 `document.querySelector('aside, nav, …')` 命中这个内部面板列表，`getBoundingClientRect().right` 是**侧栏内部**的右缘；`ResizeObserver` 也观察它（`lib/client.js:4567`），侧栏展开/收起时可能完全观察不到变化。

0.3.0 的稳定定位面（可替代）：

> `dsh-client-ui-layout/src/client/AppFrame.tsx:295-300` `const sidebar = useMemo(() => renderSlot('sidebar', {…}), …)`（标准槽出口 ⇒ `[data-slot="sidebar"]` 锚点，`display:contents`）
> `SidebarRoot.tsx:266` `data-sidebar-toggle`；`:300` `data-sidebar-animating`

即：`document.querySelector('[data-slot="sidebar"]')?.firstElementChild` 才是 `<div class=…root>` 真盒。

---

## 4. 消失 / 改名清单（含证据）

| 字面量/字段 | 0.3.0 状态 | 证据 | 插件侧后果 |
|---|---|---|---|
| `connection.api` | ABSENT（`handle` 无 `api`；文件内 `api:`/`.api=` 0 命中） | `dsh-client-connection/lib/client.browser.js` `const handle={interactions,openWebSocket…,generation,state,rpc,reconnect,registerGenerationSource,start}` | 旧表面回退失效，自动走 `remote.*` |
| `sessions.open(id)` | ABSENT（`ISessions` 无 `open`） | `dsh-api-session-controller/src/client/contract/sessions.ts:67-112` | 已由 `uiWorkspace.openSession` 兜住 |
| `sessions.list.current` / `.completed` | ABSENT | `SessionListState`（`service.ts:62-71`）无该字段 | 已由 `retainedBy.mainView` 兜住 |
| `SessionSummary.agentPreset` | ABSENT（显式字段投影丢弃） | `service.ts:663-680` | 绑定行小徽标恒空（装饰降级） |
| `.ta_splitClose` | ABSENT（0 命中） | 附录 A | 互操作 no-op |
| `dsh:split-claim` | ABSENT（0 命中） | 附录 A | 互操作 no-op |
| `root.children[1] === viewArea 盒` | CHANGED→BROKEN | `ConversationMainPanel.tsx:37-48` + `scoped-slots.tsx:1395/1083/1442` | 抽屉挤压失效（3.3） |
| `aside` / `[class*="SidebarRoot"]` 命中侧栏 | ABSENT | `SidebarRoot.tsx:287`（div + 哈希类名）；`ui-sidebar`/`ui-layout` 无 `<aside` | 侧栏探测落错（3.8） |

### 4.1 改名/搬家（同一对象的新位置）

| 旧位置（插件假设） | 新位置（0.3.0） |
|---|---|
| `root.children[0]` = `<header>` | `[data-slot="conversation.header"] > header`（锚点为 `display:contents`） |
| `root.children[1]` = `.viewArea` | `[data-slot-factory="conversation.content"] > [data-conversation-content] > … > [data-slot="conversation.session"] > .viewArea` |
| 会话「当前」= 快照 `current` | `byId[*].retainedBy.mainView > 0` |
| 打开会话 = `sessions.open` | `ctx.get('uiWorkspace').openSession` |
| `remote.*` 旧连接域对象 | `connection` 方法对象 + `remote.<ns>` 服务 |

---

## 5. 0.3.0 现存、插件未用的接缝

> 说明：本机无 0.2.2 存档，**无法证实**下列各项是否 0.2.2 已存在；本节只陈述「0.3.0 里存在且对本插件有用」，不宣称「0.3.0 新增」。

### 5.1 槽位锚点契约（官方明示的样式接缝）

> `scoped-slots.tsx:1417-1422` `Anchor contract: every slot render site exposes a stable \`[data-slot="<key>"]\` wrapper — the addressable seam dynamic styles target — and \`display:contents\` keeps it layout-neutral.`
> `:1442` `<Anchor data-plugin={rootModule} data-slot={slotKey} style={ANCHOR_STYLE}>`
> `:1083` `<Anchor data-plugin={definition.module ?? ''} data-slot-factory={name} …>`

注册者模块名来自 Loader entry（`registry.ts:118-130` `entryName()` 返回 `fiber.entry.options.name`），本插件条目因此带 `data-plugin="dsh-novel-writing"`——可作为 `[data-slot="sidebar.footer.action"][data-plugin="dsh-novel-writing"]` 级别的样式钩子（插件当前用自有 `.nv-*` 类，未用此面）。

### 5.2 槽位目录（143 个已声明键，摘录与本插件相关的）

`settings.section`、`settings.section.icon`、`settings.action`、`settings.close`、`settings.onboarding`、`settings.header`、`settings.launcher`、`settings.notice`、`settings.trigger`、`sidebar.footer.action`、`sidebar.settings`、`sidebar.session.action`、`sidebar.session.row.leading/trailing/hover`、`sidebar.brand.mark/name`、`sidebar.toggle.badge`、`sidebar.workspaces`、`shell.overlay`、`shell.leading`、`shell.bottom`、`shell.quota-notice`、`conversation.header`、`conversation.header.leading`、`conversation.session`、`conversation.session.header`、`conversation.session.header.views.actions`、`conversation.view`、`conversation.composer`、`conversation.composer.dock/bar`、`conversation.input.dock`、`conversation.hero.frame`、`main`、`main.conversation`、`rightbar`、`workspace.toast` 等。

（全量反查命令见 §8；插件 `conversation.view` 的旧「小说」页签虽已退役，槽位本身仍在。）

### 5.3 客户端服务

`Service` 子类（`super(ctx, '<name>')`，src 面 88 条命中、去重 **81** 名）中与本插件相关的新/可用面：

- `layout`（`toggleSidebar`，插件已用作可选面）、`slots`、`sessions`、`uiWorkspace`、`workspaces`、`remote`、`typertGateway`。
- 插件未用的 UI 面：`uiConversation`、`uiSession`、`uiResponsive`、`conversation`、`commandUi`、`inputTriggers`、`shortcuts`、`appCast`、`permissionPresets`、`goals`、`workspaceFiles`、`worktrees`、`fileReferences`、`sessionFeedback`、`messageFeedback`、`actionCards`。

`reflect.provide` 面另有 `uiRenderer`、`theme`、`fileDrag`、`documentPreviews`、`sidebarRight`、`pluginChanges`、`pluginNavigation`、`resources`、`accountSignIn` 等（src 面去重 **48** 名）。

### 5.4 运行期 CSS 变量与 data 钩子（宿主自己发布，可读）

> `dsh-client-ui-conversation`（构建产物）`ConversationWidthControls`：`container.style.setProperty(\`--dsh-conversation-column-width\`,\`${column}px\`)`
> `dsh-client-ui-chat/src/client/chat/ChatView.module.css:27` `--dsh-conversation-viewport-height: initial;`
> `ChatView.module.css` / `TurnNavigator.module.css:30` `var(--dsh-conversation-viewport-height, 100dvh) - var(--dsh-composer-height, 152px)`
> `dsh-client-ui-layout/src/client/AppFrame.module.css:204` `--dsh-frame-leading-clearance: 160px;`（`:213/:301/:307/:366/:374` 按断点变体；`index.ts:118` 注释说明其语义 = 席位让出的内联缩进）

`data-*`：`data-conversation-content`、`data-conversation-variant`、`data-conversation-session`、`data-conversation-region`、`data-conversation-scroll`、`data-composer-seat`、`data-content-phase`（`ConversationContent.tsx:210-223`）、`data-conversation-header-leading`（`ConversationHeader.tsx:19`）、`data-window-drag`、`data-sidebar-toggle`、`data-sidebar-animating`。

### 5.5 事件

- `slots/changed`：`registry.ts:180` `this._core.onMutate((key) => { ctx.emit('slots/changed', key) })`（插件未监听）。
- `locale/change`：`dsh-client-locale/src/client/index.ts:590` `ctx.on('locale/change', (snapshot) => { bridge.onChange(snapshot.active) })`。
- `internal/service`：见 2.12。

### 5.6 主题令牌族（比插件映射的更宽）

`--dsw-alias-*`（语义色）、`--dsw-static-*`（原始色阶）、`--dsw-specific-*`、`--dsw-elevation-*`（`soft/panel/prominent/stroke-color`）、`--dsw-shadow-lv1..3`、`--dsw-scrollbar-*`、`--dsw-text-*`、`--dsw-linear-*` 等。插件的 `--nv-*` 映射层若需扩展阴影层级，`--dsw-elevation-*` 是 0.3.0 的现行族（`--dsw-shadow-lv3` 仍被宿主自身使用：`dsh-client-ui-primitives/src/client/HoverCard.module.css:17`）。

---

## 6. 风险与修复建议

| 级别 | 问题 | 建议改法 | 验收 |
|---|---|---|---|
| **P1** | 3.2/3.3：`root.children[1]` 是 `display:contents` 锚点，宿主会话窗不再让位 | `viewArea` 解析改成「真实盒」：优先 `root.querySelector('[data-conversation-content]')`（`ConversationContent` 的 `.body`，稳定 data 属性），回退 `root.querySelector('[data-slot="conversation.session"]')?.firstElementChild`；`header` 仍用 `[data-conversation-header-leading]` 路径，删掉 `children[0]` 依赖 | 真机：开抽屉后宿主会话内容右移/缩宽（`marginLeft` 生效）；关抽屉后 `restoreViewArea` 零残留；`data-phase` 切换/换会话五路径仍可恢复 |
| **P2** | 3.8：侧栏探测命中内部 `<nav>`，控制台左缘/RO 观察错误 | 用 `[data-slot="sidebar"]` 锚点的 `firstElementChild` 作侧栏真盒；保留旧选择器仅作兜底（记录命中来源） | 侧栏展开/收起/抽屉三种宽度下控制台左缘 = 侧栏真实右缘；RO 在宽度变化时触发 |
| **P3** | `SessionSummary.agentPreset` 消失，绑定行徽标恒空 | 要么从会话状态面（`remote.session.state` 的 `agentPreset`）补齐，要么删徽标只保留绑定点 | 列表行不再出现空 `<span>` |
| **P3** | `.ta_splitClose` / `dsh:split-claim` 双 no-op | 保持现状（optional）；若未来与 `dsh-worktable` 共存需求回归，改用宿主 `layout`/`appCast` 服务协商 | 无回归即可 |
| P3 | 第二个 `[data-phase]` 源（草稿编辑器）可能抢占 `findConversationRoot` | 现有「祖先优先 + phase=active 优先」已避让；可在候选过滤加 `root.children.length===2` 之外的语义判据（如含 `[data-conversation-content]`） | 伪造 `hero`+编辑器 `active` 场景仍选中会话根 |

补充：`hostHeaderBottom()` 在 0.3.0 走路径①（`data-conversation-header-leading`）仍准确，**无需改动**；路径②对零高锚点自然跳过，属安全冗余。

---

## 7. UNKNOWN 与边界

| 事项 | 状态 | 原因 |
|---|---|---|
| 0.2.2 是否已有槽位锚点（`display:contents`） | `UNKNOWN-旧档缺失` | 本机仅存 0.3.0 的 `app.asar`；`D:/app/dsh/resources` 无旧版本备份。因此「3.2/3.3 是 0.3.0 引入的回归」只能说「在 0.3.0 上失效」，**不能**断言「0.2.2 正常」 |
| `display:contents` 上写几何的真实视觉效果 | 规范推导 + 源码证据；**未做真机目检** | 本任务为只读静态面调查；浏览器行为依 CSS Display 规范（`display:contents` 元素不生成盒），插件侧写/读 style 无异常 |
| 3.7 localStorage 键 | 无宿主面 | 插件自有键；宿主不消费，属「自有」而非「宿主依赖」 |
| `webServer` | 宿主面服务（非客户端面） | `dsh-host-webserver/src/index.ts:432` `export class WebServer extends Service`；客户端 `ctx.get('webServer')` 不可得；插件仅在错误文案里提到该词（`lib/client.js:198`），无代码依赖 |
| 「新增接缝」是否 0.2.2 已有 | `UNKNOWN` | 同「旧档缺失」；§5 仅陈述 0.3.0 现状 |

---

## 8. 附录 A：扫描命令与命中

```text
# 身份
node .scratch-compat030/asar-tool.mjs identity
# → {"path":"D:/app/dsh/resources/app.asar","size":244547552,"contentBase":6059656,"headerPadding":2,"jsonSize":6059638,"entryCount":27416}

# 互操作字面量（0 命中）
node .scratch-compat030/asar-tool.mjs grep 'splitClose|ta_split'  dsh/node_modules/@deepseek-ai/
node .scratch-compat030/asar-tool.mjs grep 'dsh:split-claim'     dsh/node_modules/@deepseek-ai/
# → # 0 hits scanned 8140/8140

# 连接面
node .scratch-compat030/asar-tool.mjs grep 'ctx\.provide\(.connection.' dsh/node_modules/@deepseek-ai/dsh-client-connection/
# → lib/client.browser.js:  const handle={interactions,openWebSocket…};ctx.provide(`connection`,handle)

# 服务名枚举（面 2）
node .scratch-compat030/asar-tool.mjs grep "super\(ctx, .[a-zA-Z]+.\)" dsh/node_modules/@deepseek-ai/   # 88 条，src 去重 81 名
node .scratch-compat030/asar-tool.mjs grep 'reflect\.provide\('        dsh/node_modules/@deepseek-ai/   # 另 48 名

# 槽位枚举（面 3）
node .scratch-compat030/asar-tool.mjs grep "kind: .(single|list|keyed|chain|hoc)." dsh/node_modules/@deepseek-ai/  # 143 个槽键

# 令牌
node .scratch-compat030/asar-tool.mjs grep '\-\-dsw-shadow'      dsh/node_modules/@deepseek-ai/
node .scratch-compat030/asar-tool.mjs grep '\-\-dsh-conversation|\-\-dsw-elevation' dsh/node_modules/@deepseek-ai/
```

## 附录 B：插件侧被引用的行号（复核用）

| 用途 | 位置 |
|---|---|
| 模块注册 | `lib/client.js:92-94` |
| `require('react')` | `lib/client.js:97` |
| `inject` 导出 | `lib/client.js:7620`、`:8416` |
| 旧表面探测 | `lib/client.js:1231-1235` |
| `remote.*` facade | `lib/client.js:1252-1337` |
| 当前会话推导 | `lib/client.js:1359-1366` |
| `findConversationRoot` | `lib/client.js:1633-1640` |
| `hostHeaderBottom` | `lib/client.js:1722-1770` |
| `applyDrawer` / 快照恢复 | `lib/client.js:1877-1927` / `:1780-1865` |
| `root.children[0/1]` | `lib/client.js:2085-2087`、`:2155-2157` |
| 会话打开回退 | `lib/client.js:2440-2456` |
| `findSidebarEl` | `lib/client.js:4049-4059` |
| `internal/service` 监听 | `lib/client.js:7656-7664` |
| 六个槽位注册 | `lib/client.js:7704-7736` |
