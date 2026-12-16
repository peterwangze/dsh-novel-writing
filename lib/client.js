/**
 * dsh-novel-writing 浏览器侧包（`./client`，dual-face 下发）。
 *
 * 界面（UX-007 / DEC-015 修正后 + UX-008 / DEC-017 控制台迭代 + UX-011 两级工作台）：
 * - 两级工作台（UX-011）：**小说管理工作台** = 侧栏抽屉 + 全屏控制台（仅管理工作区的
 *   创建/切换 + 小说的创建（＋磁贴）/删除（🗑 卡片钮→宿主 novel-delete）与卡片化呈现）；
 *   **小说创作工作台** = 既有分栏工作区（管理小说本身的创作与内容/状态/数据，职责不变）。
 * - 侧栏抽屉（sidebar.footer.action id=novel-drawer，order 9）= 管理工作台主入口：
 *   分隔线 + 「📖 小说管理工作台」标题行（**整体可点击** = 开/关控制台，反选语义，
 *   无任何按钮组）+ 书目卡片列表（书名 / 阶段·章数·字数 / 绑定状态点；
 *   UX-014⑦ 点击 = **直接进入创作工作台**（跳过管理控制台）——未绑定走开卡自动建会话
 *   链、已绑定直接打开，与控制台卡片共用 openCtl 单链）；空态 = 虚线框「打开工作台
 *   界面创建第一本小说」；
 * - 管理工作台控制台（shell.overlay id=nv-console，order 25，zIndex 950）：
 *   全屏管理浮层（覆盖「内容区」不遮侧栏；与 novel-split 互斥；打开期间用户
 *   点侧栏其他会话自动关——UX-010④ 会话联动）——顶部栏
 *   （📖 标题 + 当前工作区名 + **紧邻路径**的「切换/新建工作区…」=
 *   WorkspaceDialog + 醒目 ✕/Esc）、网格上方排序控制（默认 / 手动
 *   两态 pill——手动态卡片 HTML5 拖拽换位，顺序持久化 localStorage
 *   `dsh.novel.order.v1`，参照 dsh-worktable sortBtn + 管理模式拖拽）、
 *   小说卡片网格（UX-010③：minmax(320px,1fr) gap 20px 宽容器恰 3 列、
 *   卡片与磁贴统一 min-height 180px；玻璃拟态 + 状态行
 *   `N章·N字·发布✓/✗·变现✓/✗·信号N` + 绑定双圆 ○○/●● + 最近更新 +
 *   **数据卡片**（最近 metrics 摘要）+ 卡操作 🔗 绑定/重绑・🗑 删除
 *   （UX-011：confirm 显式确认 → 宿主 novel-delete → 清绑定键；不依赖
 *   会话服务）22×22 图标钮；**无 ▶ 打开**——卡片主体点击即打开（UX-013
 *   批注②：首次点击未绑定书 = 自动创建会话并关联，后续点击 = 直接进原会话；
 *   ➤ 启动钮已删——启动归创作台下半区工作流控制条）、>8 本折叠为前 8 +
 *   展开全部/折叠行、网格末尾「＋」**虚线磁贴**（UX-012：打开**居中模态**新建
 *   对话框——全屏遮罩（点击/Esc 关，busy 禁关）+ 居中卡片 min(520px,100%)；
 *   表单**仅目录名**（书名由工作流后续确定，确定前卡片名=目录名——宿主
 *   createProject 对缺省 title 默认 title=name）；按钮仅「创建/取消」——
 *   **不再自动启动工作流**（自动建会话/挂预设/绑定/发指令链整体退役），
 *   创建成功即关窗、notice 提示点卡片进创作台）、**底部居中大药丸搜索行**
 *   （999px 圆角 + 🔍 + 大占位字；关键词同滤小说卡片与会话快照 →「找到的
 *   会话」点击打开并关控制台）；
 *   UX-055（工作台视觉 V2，DEC-021 修订版——主题无关自适应 + DEC-022 定向授权）：
 *   ①字阶悬崖（TYPO 单点常量：页标题 20px/书卡 17px/统计 18px/正文 15·1.75/
 *   meta 11px/空态 28px——V7 差距「>16px 元素全无/极差 1.25 vs 5.8」修复；
 *   全数字 tabular-nums）；②书卡构成重构（monogram 40×40 accent 14% 首字色块
 *   + 标题区 1px 分隔 + 数据 chips〔章/字/信号 label-primary 6%/9% 派生〕+
 *   状态 chip 化〔已发布 ok/未发布 danger/已开通变现 ok/未开通变现 muted〕+
 *   底部状态带〔绑定点+更新时间〕）；③空态英雄区（0 本书且已加载：48px book-open
 *   accent 20% + 光晕 + 28px「从第一本书开始」+ 主按钮新建小说，隐藏网格/磁贴；
 *   门控 poll.data !== null（加载中/错误不闪现——R1 P1-2））
 *   + 稀疏居中（≤2 本条件模板 repeat(auto-fit,minmax(320px,420px)) +
 *   justify-content:center 真居中——R1 P1-1；≥3 本恢复标准模板，DEC-022 白名单）+ ＋磁贴
 *   label-primary 15% 虚线/20px muted 图标；④状态文案组件化（.nv-chip
 *   data-tone ok/warn/danger/muted 状态色 tint；门禁卡/发布记录 ✓✗ → chip/6px
 *   圆点；noData 占位文案「尚无数据信号」）；⑤正文阅读排版（15px/1.75、
 *   段距 .75em、章节标题 16px + 1px color-mix 分隔线）；⑥细节统一（抽屉小卡
 *   13.5px、当前阶段行 accent 8% 底+左缘条、排序 pill 600、卡片渐变白 alpha
 *   清零 → color-mix(label-primary) 派生——硬门槛「白 alpha 硬编码清零」）。
 * - 小说创作工作台（shell.overlay id=novel-split）：保留为「打开小说后」的会话
 *   配套形态（UX-006 挤法三栏全部逻辑不变，不再作为主入口载体）；标题栏
 *   「📖 小说创作工作台 ·《书名》」+ 阶段徽标（UX-011）+ **「▶ 开始/继续
 *   工作流」accent 实底钮**（UX-012：创建后所有启动动作归位于此——降级
 *   提示不执行 / 未绑定→提示并弹绑定面板 / 会话失效→提示重绑 / 已绑定→
 *   复用 promptLaunch 发开始·继续指令；busy 防连点）；UX-014：左窗收敛为
 *   当前书目 novel-project 文件树（①无工作区行/书目列表，③目录默认折叠）、
 *   标题栏 ⇄/✕ 28×28 醒目化（⑥）、打开期间点侧栏其他会话自动关闭（⑧）、
 *   挤法不再推下对话窗（⑨首入截断修复）；UX-015：标题栏加高放大（①
 *   30→38px/标题 14px/⇄✕ 32×32）、章节列表行显示章节名（②）；UX-019：
 *   章节行仅章节号+章节名（去字数，③）、章节列直排滚动；UX-020（用户
 *   实机反馈修正 UX-019③）：章节列右缘拖宽条恢复为 UX-015③ 原始样式
 *   （4px 分隔条；120–360px + chapterW 持久化）；UX-021：章节行去装饰
 *   圆点；UX-022（用户术语定案：「分割条」=拖了改布局的三条分隔线→常驻
 *   可见；「拖动条」=拖了滚内容的滚动条→默认隐藏、悬停才显；并修滚动
 *   隔离——章节列/左窗/正文各滚各自）；其打开时经互斥关闭控制台；
 * - 小说↔会话 1:1 绑定：settings ns novel-writing 的 bindings 字段
 *   （宿主 Config z.dict；overview 附带下发）；绑定面板（shell.overlay
 *   id=novel-bind-dialog）按工作区分组列出会话（workspace.list + sessions
 *   镜像），选择后合并语义写入；
 * - 工作区对话框（shell.overlay id=novel-workspace-dialog，UX-005 保留 +
 *   UX-013 批注①简化）：入口收敛为控制台顶部「切换 / 新建工作区…」——仅支持
 *   切换（选中 → settings.update workspaceRoot=path）与新建工作区；
 *   「在此工作区创建小说会话」链与 done 态整体退役（会话创建归卡片首次点击）；
 * - 「设置 → 小说写作」（settings.section）：插件级开关。
 *
 * 已退役（DEC-013①）：conversation.view「小说」标签页、conversation.input.dock
 * 兜底条（LaunchBar）、侧栏 novel-hud 按钮 + novel-hud-panel 浮层、store 的
 * pendingLaunch/launchHint/hudOpen。指令发送全面改用
 * api.sessions.prompt({sessionId, mode:'queue', content:[{type:'text',text}]})。
 *
 * 数据面：直连宿主回环 API /novel-writing/api/*（overview/novel/chapter/request/
 * publish/data）轮询实时渲染；设置走标准 api.settings wire；会话状态经
 * ctx.sessions.list（ObservableSnapshot）订阅叶子字段镜像，零轮询。
 * 视觉：单个 <style id="novel-writing-style">，类名前缀 .nv-，颜色/边框/背景
 * 经 --nv-* 语义层映射宿主真实令牌（:root 单点；兜底取值对齐 dsh-worktable styles.ts）。
 */
/* Icons: Lucide (https://lucide.dev), ISC License © Lucide contributors — inlined from lucide-static@1.37.0 */
window.__ModuleLoader__.load({
  id: 'dsh-novel-writing',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    let react = require('react')

    const el = react.createElement
    const { useState, useEffect, useRef, useMemo, useSyncExternalStore } = react

    // ── UX-053：Lucide 内联图标（ISC 许可声明见文件头；path 数据取自
    // lucide-static@1.37.0 源码（研究文档附录 A 实抓）——其中 circle/ellipse/
    // polyline 元素按 SVG path 等价展开（渲染结果一致，非凭记忆编造）。──
    const NV_ICONS = {
      bookOpen: ['M12 5v16', 'M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z'],
      search: ['m21 21-4.34-4.34', 'M11 3a8 8 0 1 0 0 16a8 8 0 1 0 0-16'],
      link: ['M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71', 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71'],
      trash2: ['M10 11v6', 'M14 11v6', 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6', 'M3 6h18', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
      play: ['M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z'],
      // UX-059：⏹ 停止图标（Lucide square，rect rx=2 的 path 等价——lucide-static@1.37.0 源码同源）
      square: ['M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
      arrowLeftRight: ['M8 3 4 7l4 4', 'M4 7h16', 'm16 21 4-4-4-4', 'M20 17H4'],
      rotateCcw: ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'],
      star: ['M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'],
      x: ['M18 6 6 18', 'm6 6 12 12'],
      chevronDown: ['m6 9 6 6 6-6'],
      chevronRight: ['m9 18 6-6-6-6'],
      // UX-061-B：icon rail 压缩上下文图标（Lucide minimize-2 同源路径）
      minimize2: ['M4 14h6v6', 'M20 10h-6V4', 'm14 10 7-7', 'M3 21l7-7'],
      fileText: ['M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z', 'M14 2v5a1 1 0 0 0 1 1h5', 'M10 9H8', 'M16 13H8', 'M16 17H8'],
      check: ['M20 6 9 17l-5-5'],
      circleCheck: ['M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20', 'm16 9-5.5 5.5L8 12'],
      refreshCw: ['M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8', 'M21 3v5h-5', 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16', 'M8 16H3v5'],
      circle: ['M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20'],
      database: ['M3 5a9 3 0 0 0 18 0a9 3 0 0 0-18 0', 'M3 5V19A9 3 0 0 0 21 19V5', 'M3 12A9 3 0 0 0 21 12'],
      cloudUpload: ['M12 13v8', 'M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242', 'm8 17 4-4 4 4'],
      inbox: ['M22 12L16 12L14 15L10 15L8 12L2 12', 'M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'],
      triangleAlert: ['m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3', 'M12 9v4', 'M12 17h.01'],
      folderOpen: ['m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2'],
      // UX-064：书斋顶栏/书架/空态所需图标（均按 Lucide 0.5 版路径同源展开，非手绘猜测）
      folder: ['M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z'],
      plus: ['M5 12h14', 'M12 5v14'],
      settings: ['M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z', 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8'],
      penLine: ['M12 20h9', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z'],
      arrowRight: ['M5 12h14', 'm12 5 7 7-7 7'],
      arrowLeft: ['M19 12H5', 'm12 19-7-7 7-7'],
      clock: ['M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20', 'M12 6v6l4 2'],
      // UX-064 顶栏设置（Lucide sliders-horizontal）
      slidersHorizontal: ['M4 21v-7', 'M4 10V3', 'M12 21v-9', 'M12 8V3', 'M20 21v-5', 'M20 12V3', 'M2 14h4', 'M10 8h4', 'M18 16h4'],
      // UX-064 S2：写作台顶栏/统一折叠（Lucide 同源路径）
      maximize: ['M8 3H5a2 2 0 0 0-2 2v3', 'M21 8V5a2 2 0 0 0-2-2h-3', 'M3 16v3a2 2 0 0 0 2 2h3', 'M16 21h3a2 2 0 0 0 2-2v-3'],
      chevronsLeft: ['m11 17-5-5 5-5', 'm18 17-5-5 5-5'],
      chevronsRight: ['m6 17 5-5-5-5', 'm13 17 5-5-5-5'],
      ellipsis: ['M12 12h.01', 'M19 12h.01', 'M5 12h.01'],
      panelRight: ['M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M15 3v18'],
      // UX-064 S2：对话入口可读图标（Lucide message-circle —— 明确「会话」语义，不用分栏 glyph）
      messageCircle: ['M7.9 20A9 9 0 1 0 4 16.1L2 22Z'],
    }
    /** Lucide 内联 SVG（24×24 stroke=2；色随 currentColor + 外层 color 令牌——禁止 filter 改色）。 */
    function nvIcon(name, size = 16) {
      const paths = NV_ICONS[name]
      if (paths === undefined || paths === null) return null
      return el('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
        strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', flex: 'none', 'aria-hidden': true,
      }, paths.map((d) => el('path', { d })))
    }

    let localeValue = 'zh'
    function localeSnapshot() { return localeValue }

    /**
     * COMPAT-004 F2（REVIEW-COMPAT-004-R1）：locale 服务 → 模块级快照——apply 期与服务**后到**期
     * **共用同一取值口径**（宿主 `ctx.get` 缺服务返回 undefined，属性访问才抛错；见契约 ctxGetSemantics）。
     * 兜底纪律：ctx.get 抛错 / 服务缺席或形态不合格 / getSnapshot 抛错 → 一律**保持现值**，绝不写入 undefined
     * （本函数会被宿主事件回调调用，必须零抛出——否则会打断宿主的事件派发）。
     * 服务**撤离**时同样保持最后一次快照（不强行回退 zh：避免宿主热重载期间 UI 标签抖动）；本边界如实标注。
     */
    function snapshotLocale(ctx) {
      let svc
      try { svc = typeof ctx.get === 'function' ? ctx.get('locale') : undefined } catch { return }
      if (svc === undefined || svc === null || typeof svc.getSnapshot !== 'function') return
      try {
        const snap = svc.getSnapshot()
        if (snap !== undefined && snap !== null && snap.active !== undefined) localeValue = snap.active
      } catch { /* keep current */ }
    }

    // ── 轻量 i18n ─────────────────────────────────────────────────────────
    const LANG = {
      zh: {
        // UX-011 两级工作台：管理工作台（侧栏入口/控制台）管工作区+书目创建删除；
        // 创作工作台（分栏）管内容/状态/数据——creationLabel/creationTitle 即其标题。
        creationLabel: '小说创作工作台',
        creationTitle: (book) => `📖 小说创作工作台 · 《${book}》`,
        settingsTitle: '小说写作',
        noNovels: '小说工作区为空。',
        noNovelsHint: '打开工作台控制台（点侧栏标题行）→「切换 / 新建工作区…」或点卡片网格末尾的「＋」磁贴。',
        refresh: '刷新', save: '保存', forceSave: '强制保存（人工改稿）',
        read: '阅读', edit: '编辑', saving: '保存中…', saved: '已保存', blocked: '门禁未通过',
        chapters: '章节', requests: '请求', publish: '发布', data: '数据', workflow: '工作流',
        stage: '阶段', gates: '门禁', signals: '数据信号', noData: '尚无数据信号',
        platform: '平台', mode: '模式', exportOnly: '导出', command: '命令', manual: '仅清单',
        words: '字', publishLog: '发布记录', noPublish: '暂无发布记录',
        submitRequest: '提交请求', requestKind: '请求类型', note: '备注', submit: '提交',
        requestDone: '完成', pending: '待处理', done: '已完成',
        loading: '加载中…', apiError: 'API 不可用（宿主未挂载 webServer 或插件未运行）',
        gateOk: '门禁通过', gateFail: '门禁未通过', coverage: '覆盖率', drift: '偏离度',
        lightAudit: '机器审计', metrics: '指标数据', ingest: '入库',
        date: '日期', readRate: '完读率', finishRate: '读完率', retention: '追读', collections: '日增收藏', revenue: '收益',
        chapter: '章节', score: '分', noGate: '未生成看护卡（门禁未启用）',
        add: '添加', remove: '删除', saveOk: '已保存', saveFail: '保存失败',
        auto: '自动', closed: '关闭', notStarted: '未开始',
        // ── 工作区对话框（UX-005，入口 = 控制台顶部「切换/新建工作区…」）──
        entryLabel: '📖 小说管理工作台',
        // ── UX-063 P0-a 第②步：任务流首页（.nv-home；默认入口，"全部书籍" = 原网格二级页）──
        homeHeading: '今天写什么',
        homeAllBooks: '全部书籍',
        homeBackHome: '返回首页',
        homeSwitchBook: '换书',
        // UX-064 R2：阶段名走映射（禁止把英文枚举 quality_review 直接抛给用户）
        homeStageReview: '质量审查中',
        homeStageDraft: '草稿',
        homeStageOutline: '大纲',
        homeStagePublished: '已发布',
        homeStageUnknown: '未知阶段',
        homeWordCount: (n) => `${n} 字`,
        homeChapterCount: (n) => `${n} 章`,
        homeUpdatedPrefix: '最近更新 ',
        homeContinueCta: (n) => `续写第 ${n} 章`,
        homeNewChapter: '新建章',
        homeTodoTitle: '待办',
        homeTodoRequests: '待处理请求',
        homeTodoUnpublished: '未发布章',
        homeTodoGate: '门禁未过',
        homeRecentTitle: '最近章节',
        homeRecentEmpty: '尚无章节 —— 协调者完成细纲后开始正文生成',
        homeNoBooks: '尚无书目 —— 先到「全部书籍」新建一本',
        // 返工（REVIEW-UX-063-S2-DR1 P1-1 / CR1 P2-1）：加载中 ≠ 空态 ≠ 未就绪，三者文案分开
        homeDataLoading: '正在读取书目…',
        homeDataStale: '章节数据未就绪（继续写 / 新建章 暂不可用）',
        // UX-063 第③步（DR2(第②步) P2-5）：失败与加载中**文案二分**——失败态必须直说失败并给出口
        homeDataFailed: '章节数据加载失败，点击重试',
        homeRecentFailed: '加载失败',
        homeRetry: '重试',
        homeRecentLoading: '加载中…',
        wfBusyHint: '操作进行中，请稍候',
        dialogTitle: '选择 / 新建小说创作工作区',
        listErrorPrefix: '加载工作区列表失败：',
        retry: '重试',
        unknownErr: '未知错误',
        noWorkspace: '尚未配置小说创作工作区。',
        newWorkspaceBtn: '新建工作区',
        backToList: '返回列表',
        pickFolder: '选择文件夹',
        pickFail: '选择文件夹失败：',
        pickCancel: '已取消选择文件夹（未做更改）。',
        pickedPrefix: '已选：',
        noParentHint: '未选文件夹时，「新建目录」的父目录为默认家目录。',
        subDirTitle: '在其下新建目录：',
        dirNamePlaceholder: '目录名（非空，不含 / 或 \\）',
        createDirBtn: '新建目录',
        dirNameInvalid: '目录名必须非空，且不能包含 / 或 \\。',
        createDirFail: '新建目录失败：',
        homeParentBroken: '无法确定默认目录：请先用「选择文件夹」选择父目录。',
        adoptBtn: '创建并采用',
        adoptPrefix: '采用失败：',
        sessionCount: (n) => n + ' 个会话',
        // UX-013（批注①）：工作区对话框仅「切换 / 新建」——会话创建不再由此触发。
        // 提示行保留为信息性展示（不再暗示会新建会话）。
        hasSessionsHint: (n) => `该工作区已有 ${n} 个会话。`,
        switchHint: '切换后管理工作台显示该工作区书目。',
        switchFailPrefix: '切换工作区失败：',
        sessionCreatePrefix: '创建会话失败：',
        presetFailPrefix: '会话已创建，但「小说写作工作流」预设挂载失败：',
        presetFailHint: '请打开该会话手动选择预设后，再发送启动指令。',
        promptFailPrefix: '会话已就绪，但启动指令发送失败：',
        promptFailHint: '请打开该会话手动发送启动指令。',
        // ── 抽屉（UX-006）──
        bindBtn: '绑定会话',
        unbound: '未绑定', stale: '会话失效',
        dirtyConfirm: '当前章节有未保存的修改，放弃并切换？',
        dirtyCloseConfirm: '当前章节有未保存的修改，关闭工作台将丢失，确定？',
        nameRequired: '目录名必填',
        dirPlaceholder: '目录名（必填，如 fayi-xiantu）',
        createFailPrefix: '创建失败：',
        bindFailPrefix: '绑定失败：',
        bindLoadFailPrefix: '加载会话列表失败：',
        bindTitle: (book) => `🔗 绑定会话：《${book}》`,
        bindPick: '为本书选择一个会话（1:1 绑定；点击即绑定并打开）：',
        bindNew: '新建会话并绑定',
        bindNone: '暂无会话',
        bindOther: '其他（未入工作区）',
        bindSessionsCount: (n) => `${n} 个会话`,
        bindStaleHint: '该书绑定的会话已不存在，请重新绑定。',
        openFailHint: '未找到当前会话视图，暂未开启分栏；已切换到绑定会话，可稍后重试打开。',
        sessionsMissing: '会话服务不可用：状态点已隐藏，打开/绑定功能暂不可用（重启 DSH 后重试）。',
        launchSentPrefix: '已发送指令：',
        // UX-060：长告警流式可读面的关闭钮（标题栏内 chip 形态不使用——短提示沿用既有替换语义）
        noticeClose: '关闭提示',
        collapseLeft: '折叠左栏', expandLeft: '展开左栏',
        // UX-063：对话抽屉（唤出条 / 标题栏开关的 title+aria-label）+ 窄窗降级提示（§3 真值表）
        chatDrawer: '对话',
        chatDrawerClose: '收起对话',
        // ── UX-064 S2：写作台（墨纸 studios）──
        studioBack: '书斋',
        studioMore: '更多',
        studioSaved: '已保存',
        studioUnsaved: '未保存',
        studioSaving: '保存中…',
        studioSaveFail: '未保存 · 重试',
        studioUnpublished: '本章未发布',
        studioPublished: '本章已发布',
        studioGateOff: '门禁未启用',
        studioGatePass: '门禁通过',
        studioGateFail: '门禁未通过',
        studioWorkflow: '工作流',
        studioData: '数据',
        studioPublish: '发布',
        studioRequests: '请求',
        studioCollapsePanel: '收起案卷',
        studioPanelResize: '调整面板高度',
        studioFocus: '专注模式',
        studioFocusExit: '专注模式 · Esc 退出',
        studioImmersive: '沉浸',
        studioImmersiveExit: '退出沉浸',
        studioCollapseRail: '收起章节目录',
        studioExpandRail: '展开章节目录',
        studioFindChapter: '找章节',
        studioChapterDir: '章节目录',
        studioMaterials: '资料',
        studioMaterialsAll: '全部资料',
        studioNewChapter: '新建章节',
        studioOutline: '大纲',
        studioCharacters: '人物',
        studioSettings: '设定',
        studioDraft: '草稿',
        studioEditing: '编辑中',
        studioNoSave: '尚无保存记录',
        studioNoChapter: '这一章还没有正文。',
        studioStartFirst: '开始写第一句',
        studioPageOf: (cur, total) => `${cur} / ${total}`,
        studioChapterOf: (num, total) => `第 ${num} 章 / ${total}`,
        studioChapterSaved: (day, time) => `本章保存 ${day} ${time}`,
        studioChapterSavedAt: (text) => `本章保存 ${text}`,
        studioLoadingChapter: (num) => `正在读取第 ${num} 章…`,
        studioLoadFail: '读取失败。',
        studioRetry: '重试',
        studioEmptyList: '没有匹配章节',
        studioNoMaterials: '暂无资料',
        // ── 工作台控制台（UX-007 / DEC-015 + UX-008 / DEC-017）──
        drawerEmpty: '打开工作台界面创建第一本小说',
        wsSwitch: '切换 / 新建工作区…',
        wsUnset: '未设置工作区 — 点击选择/新建',
        searchPh: '搜索小说 / 会话…',
        searchClear: '清除搜索',
        foundSessions: (n) => `找到的会话（${n}）`,
        noMatch: '没有匹配的小说或会话',
        newNovelBtn: '＋ 新建小说',
        sortDefault: '默认', sortManual: '手动',
        expandAll: (n) => `展开全部（${n}）`,
        collapse: '折叠',
        plusTitle: '新建小说',
        // UX-013（批注②）：首次点卡片 = 自动创建会话并关联（create→预设→绑定→打开）；
        // 卡片 ➤ 启动钮已退役——启动归创作台下半区工作流控制条「▶ 开始/继续工作流」（UX-059）。
        autoBindDone: (title) => `已为《${title}》创建并关联新会话。`,
        // ── UX-012：新建弹窗（居中模态，仅目录名+创建/取消）+ 创作台工作流控制条 ──
        startWorkflow: '▶ 开始工作流',
        continueWorkflow: '▶ 继续工作流',
        bindFirstHint: '尚未绑定会话——请先绑定，再开始工作流',
        // ── UX-059：创作台下半区工作流控制条（标题栏启动钮迁移 + 停止/继续合并主按钮 + 压缩/绑定）──
        stopWorkflow: '⏹ 停止工作流',
        compactWorkflow: '压缩上下文',
        bindNewSession: '绑定新会话',
        wfRunning: '运行中…',
        railStatusIdle: '空闲',
        railStatusRunning: '运行中',
        railStatusBusy: '处理中',
        railStatusUnbound: '未绑定',
        railStatusStale: '会话失效',
        railStatusDegraded: '服务不可用',
        wfIdle: '空闲',
        compactBusyHint: '请先停止当前工作流，再压缩上下文',
        cancelSentPrefix: '已发送停止指令：',
        compactSent: '已发送压缩上下文请求',
        cancelFailPrefix: '停止工作流失败：',
        compactFailPrefix: '压缩上下文失败：',
        bindNewDone: (id) => `已为本书绑定新会话 ${id}，点「继续工作流」即可续跑`,
        // ── UX-011：卡片删除（管理工作台职责；仅用户显式确认后触发）──
        delBtn: '删除',
        delConfirm: (title, id) => `确定删除《${title}》（目录 ${id}）？将删除整个书稿目录，不可恢复。`,
        delDone: (title) => `已删除《${title}》（书目列表稍后自动刷新）`,
        delFailPrefix: '删除失败：',
        delBindFailPrefix: '绑定清理失败：',
        cancel: '取消',
        createBtn: '创建',
        createDoneHint: (title) => `已创建《${title}》——点击卡片进入小说创作工作台，再点「▶ 开始工作流」启动创作`,
        updatedAt: '最近更新',
        rel: '发布', mon: '变现', sig: '信号',
        // ── UX-055④ 状态 chip 文案（DEC-022 定向授权——仅状态表达类）──
        pubOn: '已发布', pubOff: '未发布',
        monOn: '已开通变现', monOff: '未开通变现',
        // ── UX-055③ 空态英雄区（0 本书主区居中；标题新增、副文案复用 noNovels/按钮复用 newNovelBtn）──
        heroStart: '从第一本书开始',
        // ── UX-064：书斋首页（墨纸/文学编辑体；文案逐条对齐 console.html / console-empty.html）──
        homeSeal: '书',
        homeBrand: '书斋',
        homeBrandSub: '小说管理工作台',
        homeWorkspace: '工作区',
        homeNewBookBtn: '新建书',
        homeSettings: '工作区设置',
        homeClose: '关闭（Esc）',
        homeSearchPh: '搜索书名、章节',
        homeSearchKey: 'Ctrl K',
        homeNoResult: '没有找到',
        homeWritingNow: (n) => `第 ${n} 章`,
        homeChapterUnit: (n) => `${n} 章`,
        homeWanWords: (n) => `${n} 万字`,
        homeContinueNote: '续写会按大纲生成下一章；打开上一章可继续修改正文。',
        homeOpenChapter: (n) => `打开第 ${n} 章`,
        homeWritingPrefix: '正在写',
        homeStartFirstChapter: '写第 1 章',
        homeNoChapters: '还没有章节',
        homeOverviewFailed: '读取书目失败',
        homeDetailFailedNote: '章节数据加载失败',
        homeDetailStaleNote: '章节数据未就绪',
        homeLastWritten: '上次写到',
        homeQuoteLoading: '正在读取上一章结尾…',
        homeQuoteFailed: '上一章结尾读取失败',
        homeQuoteEmpty: '上一章还没有正文',
        homeShelfTitle: (n) => `书架 ${n} 本`,
        homeShelfHeading: '书架',
        homeShelfCount: (n) => `${n} 本`,
        homeBookAria: (t, n, s) => `${t}，${n} 章，${s}`,
        homeQuoteLabel: '上次写到的内容',
        homeShelfRecent: '最近编辑',
        homeShelfAll: '全部书籍',
        homeShelfReading: '在读',
        homeToday: '今天',
        homeYesterday: '昨天',
        homeDaysAgo: (n) => `${n} 天前`,
        homeShelfAdd: '新建书',
        homeShelfAddHint: '从书名开始',
        homeDesk: '书案',
        homeDeskUnpublished: (n) => `${n} 章未发布`,
        homeDeskRequests: (n) => `${n} 个请求`,
        homeDeskSaved: (n, md, hm) => `第 ${n} 章保存　${md} ${hm}`,
        homeNoSave: '尚无保存记录',
        homeSaveUnknown: '保存时间未知',
        homeReadingNow: '正在读取…',
        homeEmptyTitle: '还没有书',
        homeEmptyLead: '从第一本书开始。',
        homeEmptySub: '一个工作区，一条从初稿到发布的路。',
        homeEmptyCta: '新建第一本书',
        homeEmptyNote: '先起一个书名，之后可以慢慢补大纲、人物和章节。',
        homeStepsLabel: '开始写作的三步',
        homeStepsTitle: '开书三步',
        homeStep1: '起一个书名',
        homeStep2: '写下第一章',
        homeStep3: '随时回来接着写',
        homeEmptyShelf: '书架还空着。',
        homeEmptyShelfHintA: '第一本书会立在这里，',
        homeEmptyShelfHintB: '带着它的封面、章数和最近一次保存。',
        homeEmptyTodo: '还没有待办',
        homeEmptyShelfCount: '书架 0 本',
        homeEmptyCover: '书名',
        homeNovelFallback: '小说',
        // ── COMPAT-005 D1：设置页「诊断」区（能力报告 = 契约运行时投影；只读展示，无写入路径）──
        diagTitle: '兼容性诊断（宿主契约投影）',
        diagDesc: '报告项 = 宿主契约声明面的运行时投影：服务端面 1 由 apply 期 detectHostCapabilities 探测，面 2/3 由本面板运行期自检；未实现的面只给数量摘要，不伪造状态。载荷仅布尔/名称/版本。',
        diagRefresh: '刷新',
        diagLoading: '正在读取诊断报告…',
        diagLoadFail: '诊断报告读取失败：',
        diagContractLine: (t1, s1) => `契约声明面：${t1} 项 / ${s1} 面（六面全量清点）`,
        diagCoverLabel: '探测覆盖',
        diagProbesOk: '可用',
        diagProbesMissing: '缺面',
        diagProbesUnprobed: '未探测',
        diagServerSection: '服务端能力报告',
        diagServerSummary: (ok, miss, un) => `可用 ${ok} · 缺面 ${miss} · 未探测 ${un}`,
        diagClientSection: '客户端自检（本面板运行期）',
        diagRbSection: '兼容性信号',
        diagFaceSection: '契约面覆盖状态',
        diagFaceCol: '面 / 范围',
        diagFaceProbed: '本次探测项',
        diagFaceCovered: '已覆盖/实现',
        diagFaceMissing: '缺面',
        diagFaceUnprobed: '未探测',
        diagFaceNotCovered: '未覆盖',
        diagItemCol: '项 / 依赖形态 / 必要性',
        diagStatusCol: '状态',
        diagDetected: '实测',
        diagStNotCovered: '未覆盖',
        // 未探测/未覆盖原因码 → 文案（**枚举码在网关侧、文案在本侧**：R1 返工 F2——载荷只出枚举码，
        // 仓内路径类解释文本不进网关；未知码原样回显，不静默吞掉）
        diagReason: (code) => ({
          retired: '已退役（无运行时表面）',
          'out-of-boundary-scope': '越界（不在宿主边界层收口范围内）',
          'no-runtime-predicate': '无运行时判据',
          'client-api-surface': '客户端 API 面（探测在浏览器侧）',
          'host-dom-surface': '宿主 DOM/前端约定面（需真实 DOM）',
          'install-registration': '安装与注册机制面（安装期，非运行时）',
          'preset-manifest': '预设与 manifest 面（静态检查轨）',
          'version-environment': '版本与环境面（离线/CI 期）',
        }[code] ?? String(code)),
        diagNotCoveredNote: (n) => `未实现面（不伪造状态）：${n} 项未覆盖——面 4 安装注册 / 面 5 预设 manifest / 面 6 版本环境 + 面 2·3 未实现项`,
        diagRbNone: '未检出已知兼容性风险信号（触发条件 = remote.* 命名空间服务族全缺且旧连接载体的 .api 域对象表面在场；本次未同时满足）。',
        diagUnprobedRow: '未探测项（无运行时判据，不静默判绿）',
        diagTokenShell: (vars, rules) => `样式表语法自检：var() 声明 ${vars} 处 · 分栏规则 ${rules} 条`,
        diagNoDom: '（无 DOM 环境——该项不判绿也不判红，如实记 null）',
      },
      en: {
        // UX-011 two-level workbench: management (sidebar/console) vs creation (split).
        creationLabel: 'Novel Creation Workbench',
        creationTitle: (book) => `📖 Novel Creation Workbench · “${book}”`,
        settingsTitle: 'Novel Writing',
        noNovels: 'Workspace is empty.',
        noNovelsHint: 'Open the workbench console (click the sidebar title) → "Switch / create workspace…" or the trailing "＋" tile.',
        refresh: 'Refresh', save: 'Save', forceSave: 'Force save (manual draft)',
        read: 'Read', edit: 'Edit', saving: 'Saving…', saved: 'Saved', blocked: 'Gate failed',
        chapters: 'Chapters', requests: 'Requests', publish: 'Publish', data: 'Data', workflow: 'Workflow',
        stage: 'Stage', gates: 'Gates', signals: 'Signals', noData: 'No signals yet',
        platform: 'Platform', mode: 'Mode', exportOnly: 'Export', command: 'Command', manual: 'Checklist only',
        words: 'w', publishLog: 'Publish log', noPublish: 'No publishes yet',
        submitRequest: 'Submit request', requestKind: 'Kind', note: 'Note', submit: 'Submit',
        requestDone: 'Done', pending: 'Pending', done: 'Done',
        loading: 'Loading…', apiError: 'API unavailable',
        gateOk: 'Gate passed', gateFail: 'Gate failed', coverage: 'Coverage', drift: 'Drift',
        lightAudit: 'Audit', metrics: 'Metrics', ingest: 'Ingest',
        date: 'Date', readRate: 'Read rate', finishRate: 'Finish rate', retention: 'Retention', collections: 'Daily adds', revenue: 'Revenue',
        chapter: 'Chapter', score: 'pts', noGate: 'No context card (gate off)',
        add: 'Add', remove: 'Remove', saveOk: 'Saved', saveFail: 'Save failed',
        auto: 'Auto', closed: 'Close', notStarted: 'not started',
        // ── Workspace dialog (UX-005; entry = console top bar) ──
        entryLabel: '📖 Novel Management Workbench',
        // ── UX-063 P0-a step 2: task-flow home (.nv-home; "All books" = former grid as secondary page) ──
        homeHeading: 'What to write today',
        homeAllBooks: 'All books',
        homeBackHome: 'Back to home',
        homeSwitchBook: 'Switch book',
        // UX-064 R2: stage names via mapping (never leak the raw enum to users)
        homeStageReview: 'Quality review',
        homeStageDraft: 'Draft',
        homeStageOutline: 'Outline',
        homeStagePublished: 'Published',
        homeStageUnknown: 'Unknown stage',
        homeWordCount: (n) => `${n} words`,
        homeChapterCount: (n) => `${n} chapters`,
        homeUpdatedPrefix: 'Updated ',
        homeContinueCta: (n) => `Continue with chapter ${n}`,
        homeNewChapter: 'New chapter',
        homeTodoTitle: 'To do',
        homeTodoRequests: 'Pending requests',
        homeTodoUnpublished: 'Unpublished chapters',
        homeTodoGate: 'Gate failures',
        homeRecentTitle: 'Recent chapters',
        homeRecentEmpty: 'No chapters yet — the coordinator starts prose generation after the outline',
        homeNoBooks: 'No books yet — create one in "All books"',
        // 返工（REVIEW-UX-063-S2-DR1 P1-1 / CR1 P2-1）：loading / empty / stale 三种态文案分开
        homeDataLoading: 'Reading the book list…',
        homeDataStale: 'Chapter data not ready (continue / new chapter unavailable)',
        homeDataFailed: 'Chapter data failed to load — click retry',
        homeRecentFailed: 'Failed to load',
        homeRetry: 'Retry',
        homeRecentLoading: 'Loading…',
        wfBusyHint: 'Another action is in progress, please wait',
        dialogTitle: 'Choose / Create Novel Writing Workspace',
        listErrorPrefix: 'Failed to load workspaces: ',
        retry: 'Retry',
        unknownErr: 'Unknown error',
        noWorkspace: 'No novel writing workspace configured yet.',
        newWorkspaceBtn: 'New workspace',
        backToList: 'Back to list',
        pickFolder: 'Choose folder…',
        pickFail: 'Folder picking failed: ',
        pickCancel: 'Folder picking cancelled (no change).',
        pickedPrefix: 'Picked: ',
        noParentHint: 'When no folder is picked, "Create directory" targets the home folder.',
        subDirTitle: 'Or create a directory under it:',
        dirNamePlaceholder: 'Directory name (non-empty, no / or \\)',
        createDirBtn: 'Create directory',
        dirNameInvalid: 'Directory name must be non-empty and contain no / or \\.',
        createDirFail: 'Create directory failed: ',
        homeParentBroken: 'Cannot determine the default directory: pick a parent folder first.',
        adoptBtn: 'Create & adopt',
        adoptPrefix: 'Adopt failed: ',
        sessionCount: (n) => n + ' sessions',
        // UX-013 (①): workspace dialog only switches/creates — session creation no longer starts here.
        hasSessionsHint: (n) => `This workspace already has ${n} sessions.`,
        switchHint: 'After switching, the management workbench shows this workspace\'s novels.',
        switchFailPrefix: 'Switch workspace failed: ',
        sessionCreatePrefix: 'Create session failed: ',
        presetFailPrefix: 'Session created, but mounting the "Novel Writing Workflow" preset failed: ',
        presetFailHint: 'Mount that preset inside the session, then send the start instruction.',
        promptFailPrefix: 'Session ready, but sending the start instruction failed: ',
        promptFailHint: 'Open the session and send the start instruction manually.',
        // ── Drawer (UX-006) ──
        bindBtn: 'Bind session',
        unbound: 'unbound', stale: 'session gone',
        dirtyConfirm: 'The current chapter has unsaved edits. Discard and switch?',
        dirtyCloseConfirm: 'The current chapter has unsaved edits. Close the workbench and lose them?',
        nameRequired: 'Directory name required',
        dirPlaceholder: 'Directory name (required, e.g. fayi-xiantu)',
        createFailPrefix: 'Create failed: ',
        bindFailPrefix: 'Bind failed: ',
        bindLoadFailPrefix: 'Failed to load sessions: ',
        bindTitle: (book) => `🔗 Bind session: "${book}"`,
        bindPick: 'Pick a session for this book (1:1 binding; click binds and opens):',
        bindNew: 'Create session & bind',
        bindNone: 'No sessions',
        bindOther: 'Others (not in a workspace)',
        bindSessionsCount: (n) => `${n} sessions`,
        bindStaleHint: 'The bound session no longer exists; rebind it.',
        openFailHint: 'Conversation view not found; split layout not opened. The bound session was opened — retry later.',
        sessionsMissing: 'Sessions service unavailable: status dots hidden, open/bind disabled (restart DSH to restore).',
        launchSentPrefix: 'Instruction sent: ',
        noticeClose: 'Dismiss notice',
        collapseLeft: 'Collapse left pane', expandLeft: 'Expand left pane',
        // UX-063：对话抽屉（唤出条 / 标题栏开关的 title+aria-label）+ 窄窗降级提示（§3 真值表）
        chatDrawer: 'Conversation',
        chatDrawerClose: 'Hide conversation',
        // ── UX-064 S2: writing studio (ink-paper) ──
        studioBack: 'Study',
        studioMore: 'More',
        studioSaved: 'Saved',
        studioUnsaved: 'Unsaved',
        studioSaving: 'Saving…',
        studioSaveFail: 'Unsaved · retry',
        studioUnpublished: 'Chapter unpublished',
        studioPublished: 'Chapter published',
        studioGateOff: 'Gate off',
        studioGatePass: 'Gate passed',
        studioGateFail: 'Gate failed',
        studioWorkflow: 'Workflow',
        studioData: 'Data',
        studioPublish: 'Publish',
        studioRequests: 'Requests',
        studioCollapsePanel: 'Hide panel',
        studioPanelResize: 'Resize panel',
        studioFocus: 'Focus mode',
        studioFocusExit: 'Focus mode · Esc to exit',
        studioImmersive: 'Immersive',
        studioImmersiveExit: 'Exit immersive',
        studioCollapseRail: 'Collapse chapter list',
        studioExpandRail: 'Expand chapter list',
        studioFindChapter: 'Find chapter',
        studioChapterDir: 'Chapters',
        studioMaterials: 'Materials',
        studioMaterialsAll: 'All materials',
        studioNewChapter: 'New chapter',
        studioOutline: 'Outline',
        studioCharacters: 'Characters',
        studioSettings: 'Settings',
        studioDraft: 'Draft',
        studioEditing: 'Editing',
        studioNoSave: 'No save recorded',
        studioNoChapter: 'This chapter has no text yet.',
        studioStartFirst: 'Write the first sentence',
        studioPageOf: (cur, total) => `${cur} / ${total}`,
        studioChapterOf: (num, total) => `Chapter ${num} / ${total}`,
        studioChapterSaved: (day, time) => `Chapter saved ${day} ${time}`,
        studioChapterSavedAt: (text) => `Chapter saved ${text}`,
        studioLoadingChapter: (num) => `Reading chapter ${num}…`,
        studioLoadFail: 'Read failed.',
        studioRetry: 'Retry',
        studioEmptyList: 'No matching chapters',
        studioNoMaterials: 'No materials',
        // ── Workbench console (UX-007 / DEC-015 + UX-008 / DEC-017) ──
        drawerEmpty: 'Open the workbench to create your first novel.',
        wsSwitch: 'Switch / create workspace…',
        wsUnset: 'No workspace set — click to select/create',
        searchPh: 'Search novels / sessions…',
        searchClear: 'Clear search',
        foundSessions: (n) => `Found sessions (${n})`,
        noMatch: 'No matching novels or sessions',
        newNovelBtn: '＋ New novel',
        sortDefault: 'Default', sortManual: 'Manual',
        expandAll: (n) => `Expand all (${n})`,
        collapse: 'Collapse',
        plusTitle: 'New novel',
        // UX-013 (②): first card click = auto-create + bind session; card ➤ launch retired
        // (launch moved to the split bottom-half workflow control bar "▶ Start/Continue workflow", UX-059).
        autoBindDone: (title) => `Created and bound a new session for "${title}".`,
        // ── UX-012: create modal (centered, dir-name only + create/cancel) + split-bar launch button ──
        startWorkflow: '▶ Start workflow',
        continueWorkflow: '▶ Continue workflow',
        bindFirstHint: 'No session bound yet — bind one before starting the workflow',
        // ── UX-059: bottom-half workflow control bar (title-bar launch button migrated + merged stop/continue main button + compact/bind) ──
        stopWorkflow: '⏹ Stop workflow',
        compactWorkflow: 'Compact context',
        bindNewSession: 'Bind new session',
        wfRunning: 'Running…',
        railStatusIdle: 'Idle',
        railStatusRunning: 'Running',
        railStatusBusy: 'Working',
        railStatusUnbound: 'Unbound',
        railStatusStale: 'Stale',
        railStatusDegraded: 'Degraded',
        wfIdle: 'Idle',
        compactBusyHint: 'Stop the running workflow before compacting',
        cancelSentPrefix: 'Stop instruction sent: ',
        compactSent: 'Compaction requested',
        cancelFailPrefix: 'Stop workflow failed: ',
        compactFailPrefix: 'Compaction failed: ',
        bindNewDone: (id) => `A new session ${id} is bound to this novel — press "Continue workflow" to resume`,
        // ── UX-011: card delete (management workbench; explicit user confirm only) ──
        delBtn: 'Delete',
        delConfirm: (title, id) => `Delete "${title}" (directory ${id})? The entire manuscript directory will be removed and cannot be undone.`,
        delDone: (title) => `Deleted "${title}" (the list refreshes shortly)`,
        delFailPrefix: 'Delete failed: ',
        delBindFailPrefix: 'Failed to clear binding: ',
        cancel: 'Cancel',
        createBtn: 'Create',
        createDoneHint: (title) => `Created "${title}" — click its card to open the creation workbench, then press "▶ Start workflow"`,
        updatedAt: 'Updated',
        rel: 'Publish', mon: 'Monetize', sig: 'Signals',
        // ── UX-055④ status chips (DEC-022 authorized — status expression only) ──
        pubOn: 'Published', pubOff: 'Not published',
        monOn: 'Monetized', monOff: 'Not monetized',
        // ── UX-055③ empty hero (0 novels; subtitle reuses noNovels / button reuses newNovelBtn) ──
        heroStart: 'Start your first novel',
        // ── UX-064: study home (ink/paper literary-editorial; copy mirrors console.html / console-empty.html) ──
        homeSeal: '书',
        homeBrand: 'Study',
        homeBrandSub: 'Novel workbench',
        homeWorkspace: 'Workspace',
        homeNewBookBtn: 'New book',
        homeSettings: 'Workspace settings',
        homeClose: 'Close (Esc)',
        homeSearchPh: 'Search title, chapter',
        homeSearchKey: 'Ctrl K',
        homeNoResult: 'No results',
        homeWritingNow: (n) => `Chapter ${n}`,
        homeChapterUnit: (n) => `${n} ch`,
        homeWanWords: (n) => `${Math.round(Number(n) * 10)}k words`,
        homeContinueNote: 'Continue drafts the next chapter from the outline; open the previous chapter to keep editing.',
        homeOpenChapter: (n) => `Open Chapter ${n}`,
        homeWritingPrefix: 'Writing',
        homeStartFirstChapter: 'Write chapter 1',
        homeNoChapters: 'No chapters yet',
        homeOverviewFailed: 'Could not load books',
        homeDetailFailedNote: 'Chapter data failed to load',
        homeDetailStaleNote: 'Chapter data not ready',
        homeLastWritten: 'Last written',
        homeQuoteLoading: 'Reading the end of the previous chapter…',
        homeQuoteFailed: 'Could not read the end of the previous chapter',
        homeQuoteEmpty: 'The previous chapter has no body yet',
        homeShelfTitle: (n) => `Shelf · ${n}`,
        homeShelfHeading: 'Shelf',
        homeShelfCount: (n) => `${n} book${n === 1 ? '' : 's'}`,
        homeBookAria: (t, n, s) => `${t}, ${n} chapters, ${s}`,
        homeQuoteLabel: 'Last written passage',
        homeShelfRecent: 'Recently edited',
        homeShelfAll: 'All books',
        homeShelfReading: 'Reading',
        homeToday: 'Today',
        homeYesterday: 'Yesterday',
        homeDaysAgo: (n) => `${n} days ago`,
        homeShelfAdd: 'New book',
        homeShelfAddHint: 'Start with a title',
        homeDesk: 'Desk',
        homeDeskUnpublished: (n) => `${n} unpublished`,
        homeDeskRequests: (n) => `${n} requests`,
        homeDeskSaved: (n, md, hm) => `Chapter ${n} saved　${md} ${hm}`,
        homeNoSave: 'No saves yet',
        homeSaveUnknown: 'Save time unknown',
        homeReadingNow: 'Reading…',
        homeEmptyTitle: 'No books yet',
        homeEmptyLead: 'Start with your first book.',
        homeEmptySub: 'One workspace, one road from draft to publish.',
        homeEmptyCta: 'Create the first book',
        homeEmptyNote: 'Start with a title; outline, characters and chapters can come later.',
        homeStepsLabel: 'Three steps to start writing',
        homeStepsTitle: 'Three steps',
        homeStep1: 'Pick a title',
        homeStep2: 'Write chapter one',
        homeStep3: 'Come back anytime',
        homeEmptyShelf: 'The shelf is empty.',
        homeEmptyShelfHintA: 'Your first book will stand here,',
        homeEmptyShelfHintB: 'with its cover, chapter count and latest save.',
        homeEmptyTodo: 'No to-dos yet',
        homeEmptyShelfCount: 'Shelf · 0',
        homeEmptyCover: 'Title',
        homeNovelFallback: 'Novel',
        // ── COMPAT-005 D1: settings-page "Diagnostics" section (capability report = contract runtime projection; read-only) ──
        diagTitle: 'Compatibility diagnostics (host contract projection)',
        diagDesc: 'Report rows are a runtime projection of the host contract declaration surface: face 1 is probed at apply time by detectHostCapabilities, faces 2/3 are self-checked by this panel at runtime; unimplemented faces are disclosed as counts only — never faked. Payload carries booleans/names/versions only.',
        diagRefresh: 'Refresh',
        diagLoading: 'Loading diagnostics report…',
        diagLoadFail: 'Failed to load diagnostics report: ',
        diagContractLine: (t1, s1) => `Contract declaration surface: ${t1} items / ${s1} faces (six-face full inventory)`,
        diagCoverLabel: 'Probe coverage',
        diagProbesOk: 'available',
        diagProbesMissing: 'missing',
        diagProbesUnprobed: 'unprobed',
        diagServerSection: 'Server capability report',
        diagServerSummary: (ok, miss, un) => `available ${ok} · missing ${miss} · unprobed ${un}`,
        diagClientSection: 'Client self-check (this panel, at runtime)',
        diagRbSection: 'Compatibility signals',
        diagFaceSection: 'Contract face coverage',
        diagFaceCol: 'Face / scope',
        diagFaceProbed: 'Probed here',
        diagFaceCovered: 'Covered/implemented',
        diagFaceMissing: 'Missing',
        diagFaceUnprobed: 'Unprobed',
        diagFaceNotCovered: 'Not covered',
        diagItemCol: 'Item / dependency kind / necessity',
        diagStatusCol: 'Status',
        diagDetected: 'detected',
        diagStNotCovered: 'not covered',
        // Unprobed/uncovered reason codes → text (codes cross the gateway, text stays client-side — R1 F2:
        // in-repo path explanations never enter the payload; unknown codes are echoed, never swallowed)
        diagReason: (code) => ({
          retired: 'retired (no runtime surface)',
          'out-of-boundary-scope': 'out of scope (not in the host boundary layer)',
          'no-runtime-predicate': 'no runtime predicate',
          'client-api-surface': 'client API surface (probed browser-side)',
          'host-dom-surface': 'host DOM/frontend convention surface (needs a real DOM)',
          'install-registration': 'install & registration surface (install-time, not runtime)',
          'preset-manifest': 'preset & manifest surface (static-check track)',
          'version-environment': 'version & environment surface (offline/CI)',
        }[code] ?? String(code)),
        diagNotCoveredNote: (n) => `Unimplemented faces (no faked state): ${n} items uncovered — face 4 install/registration, face 5 preset manifest, face 6 version/environment, plus unimplemented face 2/3 items`,
        diagRbNone: 'No known compatibility risk signal detected (the signal requires all remote.* namespace services absent AND the legacy .api domain-object surface present; not both satisfied here).',
        diagUnprobedRow: 'Unprobed items (no runtime predicate — never silently judged green)',
        diagTokenShell: (vars, rules) => `Stylesheet syntax self-check: ${vars} var() declarations · ${rules} split rules`,
        diagNoDom: '(No DOM environment — recorded as null, neither green nor red)',
      },
    }
    function makeT(locale) {
      const dict = locale === 'en' ? LANG.en : LANG.zh
      return (key, ...args) => {
        const v = dict[key] !== undefined ? dict[key] : LANG.zh[key]
        if (v === undefined) return String(key) // 缺键兜底：绝不返回 undefined（否则 text.length 渲染期抛错 → 整块卸载）
        return typeof v === 'function' ? v(...args) : v
      }
    }

    // ── 共享状态（模块级 store：工作区对话框开关 + 工作台选中小说 + 绑定面板目标 + 章节脏稿 + 控制台开关/聚焦）──
    const store = {
      entryOpen: false,
      theme: 'mozhi',      // UX-065：当前主题 id（默认墨纸；只影响视觉令牌）
      // UX-066：正文/编辑器排版（{font,size}；UI chrome 不消费）
      typography: { font: 'serif', size: 16 },
      selected: null,
      bind: null,          // { novelId, stale } — 绑定面板目标（null = 关闭）
      chapterDirty: false,
      consoleOpen: false,  // UX-007：全屏控制台开关
      consoleFocus: null,  // UX-007：控制台打开时聚焦的书目 id（滚动+高亮）
      listeners: new Set(),
      get: () => ({ entryOpen: store.entryOpen, theme: store.theme, typography: store.typography !== null && typeof store.typography === 'object' ? { ...store.typography } : { font: 'serif', size: 16 }, selected: store.selected, bind: store.bind ? { ...store.bind } : null, chapterDirty: store.chapterDirty, consoleOpen: store.consoleOpen, consoleFocus: store.consoleFocus }),
      set(patch) {
        if (patch.entryOpen !== undefined) store.entryOpen = patch.entryOpen
        if (patch.theme !== undefined) store.theme = normalizeThemeId(patch.theme)
        if (patch.typography !== undefined) store.typography = normalizeTypography(patch.typography)
        if (patch.selected !== undefined) store.selected = patch.selected
        if (patch.bind !== undefined) store.bind = patch.bind
        if (patch.chapterDirty !== undefined) store.chapterDirty = patch.chapterDirty
        if (patch.consoleOpen !== undefined) store.consoleOpen = patch.consoleOpen
        if (patch.consoleFocus !== undefined) store.consoleFocus = patch.consoleFocus
        for (const fn of store.listeners) fn(store.get())
      },
      subscribe(fn) {
        store.listeners.add(fn)
        return () => store.listeners.delete(fn)
      },
    }
    function useStore() {
      const [snap, setSnap] = useState(store.get())
      useEffect(() => store.subscribe(() => setSnap({ ...store.get() })), [])
      return snap
    }

    // UX-063 P0-a 第②步：首页 →「写作视图」的一次性跳转意图（{ workflow: 'continue' | 'new', chapter, novelId }）。
    // 单次消费语义（SplitWorkspace 读后即清）；模块级避免跨组件 props 穿透。
    // ── UX-063 P0-a② 首页意图通道（模块级）─────────────────────────────
    //  返工（REVIEW-UX-063-S2-CR1 P1-2）：原「模块变量 homeIntent + SplitWorkspace effect 依赖
    //  [snap.active, selectedId]」在「分栏已开且同一本书」时不重跑（setBook 同书早退、selected 同值）
    //  ⇒ 首页动作静默失效；残留意图还会在后续切书时对**另一本书**误触发。改为「同步投递 + 同书校验 +
    //  挂载兜底」：· homeIntentSink = SplitWorkspace 挂载期注册的同步消费函数（true = 已消费）；
    //  · pendingHomeIntent = 分栏尚未挂载（刚 open）时的兜底，挂载后**仅同书**消费、不匹配即丢弃。
    let homeIntentSink = null
    let pendingHomeIntent = null
    // WB-10：沉浸态镜像（宿主侧栏是否已被本插件收起）。用模块级标记而非 hook——切书复位 effect
    // 位于各早退之前，不能再引入新 hook；SplitWorkspace 亦为单实例挂载，无跨实例串扰。
    let immersiveOn = false

    // #region home-model —— 首页纯派生（无 React/DOM 依赖；test/smoke.mjs 以区段提取做纯函数用例）
    /** 下一章号：detail 未就绪 → null（未知，禁止猜测）；detail 有章 → max(章号)+1；空章节 → 1。 */
    function deriveHomeNextNum(detail) {
      if (detail === null || detail === undefined) return null
      const chapters = Array.isArray(detail.chapters) ? detail.chapters : []
      let max = 0
      for (const c of chapters) {
        const n = c !== null && c !== undefined && typeof c.num === 'number' && isFinite(c.num) ? c.num : 0
        if (n > max) max = n
      }
      return max + 1
    }
    /** 待办派生：detail 未就绪 → null（UI 显示 —，不得显示 0）；否则计数 + 首个门禁失败章号。 */
    function deriveHomeTodo(detail) {
      if (detail === null || detail === undefined) return null
      const chapters = Array.isArray(detail.chapters) ? detail.chapters : []
      let unpublished = 0
      let gateFails = 0
      let gateFirstNum = null
      for (const c of chapters) {
        if (c === null || c === undefined) continue
        if (c.published !== true) unpublished += 1
        if (c.gate !== null && c.gate !== undefined && c.gate.passed === false) {
          gateFails += 1
          if (gateFirstNum === null && typeof c.num === 'number') gateFirstNum = c.num
        }
      }
      return { unpublished, gateFails, gateFirstNum }
    }
    /** 最近章节（倒序、最多 n 条）：detail 未就绪 → null。 */
    function deriveHomeRecent(detail, n = 5) {
      if (detail === null || detail === undefined) return null
      const chapters = Array.isArray(detail.chapters) ? detail.chapters.slice() : []
      return chapters
        .filter((c) => c !== null && c !== undefined && typeof c.num === 'number')
        .sort((a, b) => b.num - a.num)
        .slice(0, n)
    }
    /** 展示用章数（仅展示口径）：detail 有章 → 真实条数；未就绪 / stale（chapters 空但 overview > 0）→ overview 计数；overview 0 = 真实新书保留 0。 */
    function deriveHomeChapterTotal(detail, novel) {
      const total = novel !== null && novel !== undefined ? novel.totalChapters : null
      const n = typeof total === 'number' && isFinite(total) ? total : 0
      if (detail === null || detail === undefined) return n
      const len = Array.isArray(detail.chapters) ? detail.chapters.length : 0
      return len === 0 && n > 0 ? n : len
    }
    /** 意图可消费判定：必须携带 novelId 且与当前书一致（禁止跨书误触发）。 */
    function homeIntentConsumable(intent, novelId) {
      if (intent === null || intent === undefined) return false
      if (typeof intent.novelId !== 'string' || intent.novelId === '') return false
      return typeof novelId === 'string' && novelId !== '' && intent.novelId === novelId
    }
    // ── UX-064 首页展示派生（纯函数；单位/文案在 i18n，本区只出数值/结构）──
    /** 字数展示口径：≥10000 → { wan }（万，1 位小数，整万不拖 .0）；否则 { chars }。非法/缺省 → null（UI 显示未知）。 */
    function deriveHomeWords(total) {
      const n = typeof total === 'number' && isFinite(total) && total >= 0 ? total : null
      if (n === null) return null
      if (n >= 10000) return { wan: (Math.round(n / 1000) / 10).toFixed(1).replace(/\.0$/, '') }
      return { chars: n }
    }
    /** 最后一章的保存时间源：最大章号那条的 updatedAt（**不读 statistics.last_updated**）。 */
    function deriveHomeSaveAt(detail) {
      if (detail === null || detail === undefined) return null
      const chapters = Array.isArray(detail.chapters) ? detail.chapters : []
      let last = null
      for (const c of chapters) {
        if (c === null || c === undefined || typeof c.num !== 'number' || !isFinite(c.num)) continue
        if (last === null || c.num > last.num) last = c
      }
      if (last === null) return null
      const iso = typeof last.updatedAt === 'number' && isFinite(last.updatedAt) && last.updatedAt > 0 ? new Date(last.updatedAt).toISOString() : typeof last.updatedAt === 'string' && !Number.isNaN(Date.parse(last.updatedAt)) ? last.updatedAt : null
      return { num: last.num, iso }
    }
    /** ISO → 「8月25日 22:26」（本地时区；非法 → null，不编造时间）。 */
    function formatHomeSavedAt(iso) {
      if (typeof iso !== 'string') return null
      const ms = Date.parse(iso)
      if (Number.isNaN(ms)) return null
      const d = new Date(ms)
      const pad = (v) => (v < 10 ? '0' + v : String(v))
      return { day: (d.getMonth() + 1) + '月' + d.getDate() + '日', time: pad(d.getHours()) + ':' + pad(d.getMinutes()) }
    }
    /** 上一章引文：剥 YAML frontmatter + `# 标题`，取最后 2 个非空段落（正文为空 → []）。
     *  超长段落截到末尾约 110 字 + 前导 `…`（截断在数据层，不用 CSS 裁切冒充）。 */
    function quoteParagraphs(content) {
      if (typeof content !== 'string') return []
      let body = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      if (/^---\s*\n/.test(body)) {
        const end = body.indexOf('\n---', 3)
        if (end >= 0) body = body.slice(end + 4)
      }
      const blocks = body.split(/\n[ \t]*\n/)
        .map((b) => b.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !/^#{1,6}\s/.test(l)).join(' '))
        .filter((b) => b !== '' && !/^[-*_]{3,}$/.test(b) && !/^(?:本章)?字数[:：]/.test(b))
      return blocks.slice(-2).map((b) => (b.length > 120 ? '…' + b.slice(b.length - 110) : b))
    }
    /** 作品类型短名：「中篇小说（10-50万字）」→「中篇」；缺省 → null（UI 用兜底文案）。 */
    function shortWorkType(workType) {
      if (typeof workType !== 'string') return null
      const s = workType.split(/[（(]/)[0].trim().replace(/小说$/, '').trim()
      return s === '' ? null : s
    }
    /** 题材短名：「规则怪谈×现代职业错位喜剧（…）」→「规则怪谈」；分隔符 × / · / ｜，括号内素材说明剥掉。 */
    function shortGenre(genre) {
      if (typeof genre !== 'string') return null
      const s = genre.split(/[×·/｜|]/)[0].split(/[（(]/)[0].trim()
      return s === '' ? null : s
    }
    /** 阶段名映射（模块级常量）：英文枚举 → i18n 键 + 色点语气；未知枚举不得原样抛给 UI。 */
    const HOME_STAGE = {
      quality_review: { key: 'homeStageReview', tone: 'warn' },
      draft: { key: 'homeStageDraft', tone: null },
      outline: { key: 'homeStageOutline', tone: null },
      published: { key: 'homeStagePublished', tone: 'ok' },
    }
    function deriveHomeStage(stage) {
      const hit = typeof stage === 'string' ? HOME_STAGE[stage] : undefined
      return hit === undefined ? { key: 'homeStageUnknown', tone: null } : hit
    }
    /** 封面相对时间：今天 / 昨天 / N 天前；超 30 天或非法 → null（UI 显示 —，不编造）。 */
    function deriveHomeRelativeDay(iso, nowMs) {
      if (typeof iso !== 'string') return null
      const ms = Date.parse(iso)
      if (Number.isNaN(ms)) return null
      const now = typeof nowMs === 'number' && isFinite(nowMs) ? nowMs : Date.now()
      const diff = Math.floor((now - ms) / 86400000)
      if (diff <= 0) return { key: 'homeToday' }
      if (diff === 1) return { key: 'homeYesterday' }
      if (diff < 30) return { key: 'homeDaysAgo', n: diff }
      return null
    }
    // #endregion home-model

    // ── API 客户端 ───────────────────────────────────────────────────────
    async function apiJson(path, body) {
      const res = await fetch(path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      })
      if (!res.ok) {
        let msg = 'http ' + res.status
        try { const j = await res.json(); if (j.error !== undefined) msg = j.error } catch { /* keep */ }
        throw new Error(msg)
      }
      return res.json()
    }
    function rpcErr(result) {
      return result !== undefined && result !== null && result.error !== undefined && result.error !== null
        && result.error.message !== undefined ? result.error.message : ''
    }
    function errOf(e) { return e instanceof Error ? e.message : String(e) }

    // ── 路径拼接（浏览器侧，UX-013）──────────────────────────────────────
    /** root + '/' + novelId：与 BindDialog 既有 cwd 构造一致（node/宿主对 '/' 与 '\\' 均接受）；
     *  novelId 来自宿主 listNovels（服务端已 sanitize），无注入面。 */
    function joinNovelRoot(root, id) {
      return String(root).replace(/[\\/]+$/, '') + '/' + id
    }

    // ── CLEAN-007 F6：模态可访问性公共件（三处模态共用同一实现，避免形态分叉）──────
    /** 模态容器公共 props：`role="dialog"` + `aria-modal="true"` + 可访问名（`aria-label`）。
     *  消费点 = 新建弹窗 `.nv-cmodal`（NvConsole 内联模态）、绑定面板 `.nv-modal`（BindDialog）、
     *  工作区对话框 `.nv-modal`（WorkspaceDialog）——三处此前只有子元素级 `aria-label`，
     *  容器本身无模态语义（UX-012-R1 F6：读屏/键盘用户不知「已在弹窗内」）。 */
    function modalDialogProps(label) {
      return { role: 'dialog', 'aria-modal': 'true', 'aria-label': label }
    }
    /** 模态内可聚焦元素（可见者）——焦点陷阱候选集；顺序 = DOM 顺序（= Tab 顺序）。
     *  P-10 口径：**刻意不用 `querySelectorAll` 复合选择器字面量**——契约 `regionLiterals.domSelectors`
     *  对账面把「非 `.nv-` 前缀的 `querySelector(All)` 字面量」一律视为宿主耦合选择器（须入册）；
     *  而本扫描是**通用 HTML 可聚焦判定**（标签名 + 属性，与宿主 DOM 约定无关）。故改用
     *  `getElementsByTagName('*')` + 属性过滤：语义等价（含 `tabindex` 自定义可聚焦元素），
     *  且不新增未登记的对账字面量。 */
    function modalFocusables(node) {
      if (node === null || node === undefined || typeof node.getElementsByTagName !== 'function') return []
      let all = []
      try { all = Array.from(node.getElementsByTagName('*')) } catch { return [] }
      return all.filter((n) => {
        const tag = String(n.tagName ?? '').toUpperCase()
        const focusable = tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA'
          || (tag === 'A' && typeof n.hasAttribute === 'function' && n.hasAttribute('href'))
          || (typeof n.hasAttribute === 'function' && n.hasAttribute('tabindex'))
        if (focusable !== true) return false
        if (n.disabled === true) return false
        if (typeof n.getAttribute === 'function' && n.getAttribute('tabindex') === '-1') return false
        if (typeof n.getAttribute === 'function' && n.getAttribute('aria-hidden') === 'true') return false
        return typeof n.getClientRects !== 'function' || n.getClientRects().length > 0
      })
    }
    /** 最近一次落在**模态之外**的焦点元素（焦点归还目标）。
     *  为什么不能「打开时读 document.activeElement」：React 的 `autoFocus`（新建弹窗输入框在用）
     *  在 commitMount 阶段执行，**先于** useEffect ⇒ 那时读到的已是模态**内部**元素，而该节点随
     *  模态卸载 ⇒ 归还目标恒丢失。故改由 focusin 跟踪器持续维护（注册点见 apply 期）。
     *  **R1 复审 C-12 已知边界（记录性，当前不可达）**：本变量为**模块级单变量**，且 `closest` 仅过滤
     *  模态自身 ⇒ 若两处模态**同时**打开，后开者的归还目标可能落在先开模态内部。当前三处模态互斥
     *  （遮罩 `position:fixed` + 全屏 + `z-index:1000`，见 `.nv-cmodal-backdrop` / `.nv-modal-backdrop`）
     *  ⇒ 不可达。若要面向未来（多层模态），改为栈式记录或归还前校验 `closest` 命中的是**本**模态节点。 */
    let lastOutsideFocus = null
    function noteFocusOutside(e) {
      try {
        const n = e !== null && e !== undefined && e.target !== undefined ? e.target : null
        if (n === null || typeof n.closest !== 'function') return
        if (n === document.body) return
        if (n.closest('.nv-cmodal, .nv-modal') !== null) return // 模态内部不记为归还目标
        lastOutsideFocus = n
      } catch { /* ignore */ }
    }
    /**
     * 模态焦点行为（F6）：打开期间 Tab/Shift+Tab 在模态内循环（焦点陷阱）；关闭后把焦点归还
     * 打开前聚焦的元素（WCAG 2.4.3 焦点顺序 / 2.1.2 无键盘陷阱）。
     *
     * hook 恒定调用契约同仓库既有口径（见 `makeSessionsHookReactive` / 各模态组件注释）：
     * 本 hook MUST 在组件任何早退 `return null` **之前**调用，`open` 由参数传入（不用于判空跳过调用）。
     *
     * @param {boolean} open 模态是否打开（关闭时 hook 空转，仅消费一次调用位）。
     * @param {{current:any}} ref 模态容器（最外层卡片）的 ref。
     */
    function useModalFocus(open, ref) {
      useEffect(() => {
        if (open !== true) return undefined
        if (typeof document === 'undefined' || document === null) return undefined
        const onKey = (e) => {
          if (e.key !== 'Tab') return
          const node = ref !== null && ref !== undefined ? ref.current : null
          const items = modalFocusables(node)
          if (node === null || node === undefined || items.length === 0) return
          const cur = document.activeElement
          const inside = cur !== null && cur !== undefined && typeof node.contains === 'function' && node.contains(cur)
          if (e.shiftKey === true) {
            if (inside !== true || cur === items[0]) { e.preventDefault(); try { items[items.length - 1].focus() } catch { /* ignore */ } }
          } else if (inside !== true || cur === items[items.length - 1]) {
            e.preventDefault(); try { items[0].focus() } catch { /* ignore */ }
          }
        }
        try { if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('keydown', onKey, true) } catch { /* ignore */ }
        const back = lastOutsideFocus
        return () => {
          try { if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('keydown', onKey, true) } catch { /* ignore */ }
          // 焦点归还：目标仍挂在文档内才归还（模态自身节点已随卸载 detach，勿归还给它）
          try {
            if (back !== null && back !== undefined && typeof back.focus === 'function'
              && (typeof document.contains !== 'function' || document.contains(back))) back.focus()
          } catch { /* ignore */ }
        }
      }, [open])
    }

    /** COMPAT-005 D1：宿主连接面形态（apply 期一次性判定；诊断只读标记）——true = 只有旧连接载体的
     *  `.api` 域对象可用。诊断面板的 `legacy-connection-api` 探测**以本标记为准**，不用 api.* 形状
     *  反推：新表面适配层同样会填 api.host / api.settings 等域，形状反推会把「新宿主」误判为
     *  「旧表面」——而本探针的设立目的恰是判定连接载体**代际**（RB-03 代理信号的一半判据）。
     *  声明位置 MUST 在 makeHostApi 之前（该函数体在 apply 期即对本变量赋值——置于其后会落入
     *  TDZ，赋值实际落到全局对象，探针将恒读 false）。 */
    let hostLegacyApiSurface = false

    /** COMPAT-005 D1（**R1 返工 F1**）：apply 期记录的**原始服务解析器**（`ctx.get`）——诊断面板对
     *  `remote.*` / `workspaces` 的在场性**按原始服务名求值**，不经 facade 形状反推。
     *  **根因（R1 实证）**：facade 在 remote.* 缺席时**原样返回旧表面域对象**（见下方 makeHostApi
     *  回退分支），故 `api.settings.describe` 之类的形状判据在真实 ≤0.1.x 旧宿主上**同样为真**
     *  ⇒ 形状反推会把「旧表面」误判为「新表面」（RB-03 恒不触发 + 面板 2.5~2.9 假绿）。
     *  本解析器与 `hostLegacyApiSurface` 在 makeHostApi **同一处**按同一 connection 实况记录
     *  （同源同代际），但存的是**解析器而非快照**：域取值实时求值（服务「后到」自然接上，
     *  与 facade 惰性解析口径一致——快照会把后到的 remote.* 服务永久误判为缺席）。
     *  声明位置 MUST 在 makeHostApi 之前（同 hostLegacyApiSurface 的 TDZ 纪律）。 */
    let hostServiceGet = null

    /** 原始服务取值（诊断探针专用；解析器未记录 / 抛错一律视为缺席——不静默判绿）。 */
    function rawService(name) {
      if (typeof hostServiceGet !== 'function') return undefined
      try { return hostServiceGet(name) } catch { return undefined }
    }

    /** 新表面命名空间在场性（**原始服务**求值；方法面要求与 makeHostApi 各域 getter 同口径）。 */
    function remoteNsPresent(name, method) {
      const ns = rawService(name)
      return ns !== undefined && ns !== null && typeof ns[method] === 'function'
    }

    /** workspaces 快照服务在场性（与 makeHostApi workspace getter 的 hasSnap 同口径）。 */
    function workspacesSnapshotPresent() {
      const ws = rawService('workspaces')
      const listStore = ws !== undefined && ws !== null ? ws.list : undefined
      return listStore !== undefined && listStore !== null
        && typeof listStore.getSnapshot === 'function' && typeof listStore.subscribe === 'function'
    }

    /** facade 域可用性（代际判据之外的**第二重判据**：面板实际消费的装配面自身可用）；
     *  `api` 缺席（无 facade）视为不可用——不报假绿。 */
    function facadeDomainUsable(api, domain, method) {
      if (api === undefined || api === null) return false
      const d = api[domain]
      return d !== undefined && d !== null && typeof d[method] === 'function'
    }

    // ── BUG-004：宿主客户端 API 适配层（dsh 0.1.2-rc.1 双表面，单点收口）─────
    // 新宿主（0.1.2-rc.1+）：connection 服务句柄无 .api（仅 isLoopback/generation/state/
    // rpc/reconnect/registerGenerationSource/start）；API 迁至 cordis 服务 remote.<ns>
    // （settings / session〔单数〕/ workspace / agentPresets / directoryPicker——方法为
    // 位置参数，返回 {ok,value|error} 无 .result 包装），工作区列表改走 workspaces
    // 快照服务（getSnapshot/subscribe，phase 'pending'→'ready'）。
    // 旧宿主：连接服务句柄的 .api 域对象 {settings,sessions,workspace,host,agentPresets}。
    // 本层是全文件唯一的特性检测点（审查口径：`.api` 回退引用全文件仅此一处）：
    // 按域 getter 惰性解析——每次属性访问重取服务，后到服务自然接上（无轮询）；对外
    // 维持插件既有调用约定 {result:{ok,value,error}} 与 {ns,patch} 单对象入参，
    // 44 处调用点零改动；rpcErr 对新旧 error 形状同构兼容。
    /** 客户端铸 prompt 请求 id（SessionRequestId 为 client-minted 字符串；
     *  对齐宿主 sessions 客户端 randomUUID 用法，缺 crypto 时降级时间戳+随机数）。 */
    function mintRequestId() {
      try {
        if (typeof crypto !== 'undefined' && crypto !== null && typeof crypto.randomUUID === 'function') {
          const id = crypto.randomUUID()
          if (typeof id === 'string' && id !== '') return id
        }
      } catch { /* ignore */ }
      return 'nv-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
    }

    /** 等待 workspaces 快照离开 pending（订阅事件驱动，零轮询；超时返回 false）。 */
    function awaitWorkspacesReady(listStore, timeoutMs) {
      return new Promise((resolve) => {
        let settled = false
        let off = null
        const timer = typeof window !== 'undefined' && typeof window.setTimeout === 'function'
          ? window.setTimeout(finish, timeoutMs ?? 15000, false)
          : null
        function finish(ok) {
          if (settled) return
          settled = true
          if (timer !== null) { try { window.clearTimeout(timer) } catch { /* ignore */ } }
          if (off !== null) { try { off() } catch { /* ignore */ } }
          resolve(ok === true)
        }
        const read = () => {
          try {
            const s = listStore.getSnapshot()
            if (s !== undefined && s !== null && s.phase !== 'pending') finish(true)
          } catch { finish(false) }
        }
        read()
        if (!settled) {
          try { off = listStore.subscribe(read) } catch { finish(false) }
        }
      })
    }

    /** 适配层工厂：svcGet = 服务取值函数（ctx.get）；connection = 旧宿主连接服务（可缺）。
     *  返回惰性 facade——域属性（settings/sessions/workspace/host/agentPresets）每次
     *  访问重解析：新表面（remote.* / workspaces）优先，旧表面（连接载体 .api 域对象）
     *  回退，两者皆无 → undefined（apiHas 既有降级路径不变）。 */
    function makeHostApi(svcGet, connection) {
      const legacyApi = connection !== undefined && connection !== null ? connection.api : undefined
      // COMPAT-005 D1：在**同一处**记录连接载体代际（诊断面板 RB-03 代理信号的判据输入）——
      // 与下方 legacyApi 回退分支同源同口径；不用 api.* 形状反推代际（新表面适配层同样会填
      // api.host/settings 等域，形状反推会把「新宿主」误判为「旧表面」）。
      hostLegacyApiSurface = legacyApi !== undefined && legacyApi !== null
      // COMPAT-005 D1（R1 返工 F1）：**同一处**记录原始服务解析器（诊断面板 remote.* 在场性的求值
      // 入口）——代际判定 MUST 走原始服务名，不走 facade 形状（facade 会回退返回旧表面域对象）。
      hostServiceGet = typeof svcGet === 'function' ? svcGet : null
      const svc = (name) => {
        try { return svcGet(name) } catch { return undefined }
      }
      const unavailable = (what) => ({ result: { ok: false, error: { code: 'api-unavailable', message: 'API unavailable: ' + what } } })
      const wrapRemote = async (what, run) => {
        try {
          const r = await run()
          if (r === undefined || r === null) return unavailable(what)
          return { result: r }
        } catch (e) {
          return { result: { ok: false, error: { code: 'local-error', message: errOf(e) } } }
        }
      }
      const api = {
        get settings() {
          const ns = svc('remote.settings')
          if (ns !== undefined && typeof ns.update === 'function') {
            return {
              describe: () => wrapRemote('settings.describe', () => ns.describe()),
              update: (req) => wrapRemote('settings.update', () => ns.update(req !== undefined && req !== null ? req.ns : undefined, req !== undefined && req !== null ? req.patch : undefined, undefined)),
              mutate: (req) => wrapRemote('settings.mutate', () => ns.mutate(req !== undefined && req !== null ? req.ns : undefined, req !== undefined && req !== null ? req.ops : undefined, undefined)),
            }
          }
          return legacyApi !== undefined ? legacyApi.settings : undefined
        },
        get sessions() {
          const ns = svc('remote.session')
          if (ns !== undefined && typeof ns.create === 'function') {
            return {
              create: (req) => wrapRemote('session.create', () => ns.create(req)),
              prompt: (req) => wrapRemote('session.prompt', () => ns.prompt({
                requestId: mintRequestId(),
                sessionId: req !== undefined && req !== null ? req.sessionId : undefined,
                mode: req !== undefined && req !== null ? req.mode : undefined,
                content: req !== undefined && req !== null ? req.content : undefined,
              })),
              cancel: (req) => wrapRemote('session.cancel', () => ns.cancel({ sessionId: req !== undefined && req !== null ? req.sessionId : undefined })),
            }
          }
          return legacyApi !== undefined ? legacyApi.sessions : undefined
        },
        get workspace() {
          const rns = svc('remote.workspace')
          const wsSvc = svc('workspaces')
          const listStore = wsSvc !== undefined && wsSvc !== null ? wsSvc.list : undefined
          const hasSnap = listStore !== undefined && listStore !== null
            && typeof listStore.getSnapshot === 'function' && typeof listStore.subscribe === 'function'
          const hasRemote = rns !== undefined && typeof rns.create === 'function'
          if (!hasSnap && !hasRemote) return legacyApi !== undefined ? legacyApi.workspace : undefined
          return {
            list: () => (async () => {
              if (!hasSnap) return unavailable('workspace.list')
              let snap = listStore.getSnapshot()
              if (snap !== undefined && snap !== null && snap.phase === 'pending') {
                const ok = await awaitWorkspacesReady(listStore)
                if (ok !== true) return unavailable('workspace.list')
                snap = listStore.getSnapshot()
              }
              if (snap === undefined || snap === null) return unavailable('workspace.list')
              if (snap.error !== undefined && snap.error !== null) {
                return { result: { ok: false, error: { code: 'workspace-stream', message: errOf(snap.error) } } }
              }
              return { result: { ok: true, value: { items: Array.isArray(snap.items) ? snap.items : [] } } }
            })(),
            create: (req) => (hasRemote
              ? wrapRemote('workspace.create', () => rns.create(req))
              : unavailable('workspace.create')),
          }
        },
        get host() {
          const ns = svc('remote.directoryPicker')
          if (ns !== undefined && typeof ns.pick === 'function') {
            return {
              pickDirectory: () => wrapRemote('directoryPicker.pick', async () => {
                const r = await ns.pick()
                if (r.ok !== true) return r
                // 旧表面约定 value.path：pick 值为路径 string；取消（null）保 null（调用点 pickCancel 路径）
                return { ok: true, value: r.value === null || r.value === undefined ? null : { path: r.value } }
              }),
              createDirectory: (req) => wrapRemote('directoryPicker.createDirectory', async () => {
                const r = await ns.createDirectory(req !== undefined && req !== null ? req.path : undefined, req !== undefined && req !== null ? req.name : undefined)
                if (r.ok !== true) return r
                return { ok: true, value: { path: r.value } }
              }),
              listDirectory: (req) => wrapRemote('directoryPicker.list', () => ns.list(req !== undefined && req !== null && req.path !== undefined ? req.path : undefined)),
            }
          }
          return legacyApi !== undefined ? legacyApi.host : undefined
        },
        get agentPresets() {
          const ns = svc('remote.agentPresets')
          if (ns !== undefined && typeof ns.select === 'function') {
            return {
              select: (req) => wrapRemote('agentPresets.select', () => ns.select(req !== undefined && req !== null ? req.sessionId : undefined, req !== undefined && req !== null ? req.agentPreset : undefined)),
            }
          }
          return legacyApi !== undefined ? legacyApi.agentPresets : undefined
        },
      }
      return api
    }

    /** BUG-004：sessions.current 联动判定（last-non-null 比较）。
     *  prev = 上一个非空 current（null 过渡不刷新基准）；next = 新快照 current。
     *  null（就位/失联/跨工作区 X→null→Y 过渡）永不触发关闭；新非空 ≠ 上一个非空
     *  → 关闭（覆盖跨工作区与同工作区 X→Y 两形态；首个非空就位 null→X 不关；X→X 不关）。
     *  调用方在收到 true 时仍先查豁免令牌（pluginOpened/pluginOpenTokens 语义不变）。 */
    function shouldCloseOnCurrentChange(prev, next) {
      if (next === null || next === undefined) return false
      if (prev === null || prev === undefined) return false
      return prev !== next
    }

    /** BUG-011 双表面：会话快照 → 当前会话 id。
     *  0.1.x：快照原生 `current` 字段（string）。
     *  0.2.0：`current`/`completed` 移出快照——当前会话 = byId 中 `retainedBy.mainView > 0`
     *  的条目（宿主 dsh-client-ui-workspace 同判据；单主视图 ⇒ 至多一个，多命中取首个；
     *  返回原始 id 字符串 ⇒ useSyncExternalStore 快照恒为原始值，无新建对象身份问题）。 */
    function sessionsCurrentOf(s) {
      if (s === null || typeof s !== 'object') return null
      if (typeof s.current === 'string') return s.current
      const byId = s.byId
      if (byId !== null && typeof byId === 'object') {
        for (const id of Object.keys(byId)) {
          const rb = byId[id] === null || typeof byId[id] !== 'object' ? null : byId[id].retainedBy
          if (rb !== null && typeof rb === 'object' && typeof rb.mainView === 'number' && rb.mainView > 0) return id
        }
      }
      return null
    }

    // ── 轮询钩子 ─────────────────────────────────────────────────────────
    /** 并发保护（in-flight 不叠加）、deps 变化清旧数据、出错清数据并保留 message、enabled=false 时停表。 */
    function usePoll(fn, ms, deps, enabled = true) {
      const [data, setData] = useState(null)
      const [error, setError] = useState(null)
      const inflight = useRef(false)
      const fnRef = useRef(fn)
      fnRef.current = fn
      useEffect(() => {
        if (enabled !== true) return undefined
        let alive = true
        setData(null)
        setError(null)
        const tick = async () => {
          if (inflight.current || !alive) return
          inflight.current = true
          try {
            const d = await fnRef.current()
            if (alive) { setData(d); setError(null) }
          } catch (e) {
            if (alive) { setError(e instanceof Error ? e.message : String(e)); setData(null) }
          } finally {
            inflight.current = false
          }
        }
        tick()
        const timer = window.setInterval(tick, ms)
        return () => { alive = false; window.clearInterval(timer) }
      }, [...(deps ?? []), enabled])
      return { data, error }
    }

    // ── 语义令牌映射（UX-061：单点在 NV_STYLE 的 :root 映射宿主真实令牌；本表只引用 --nv-*）──
    // 兜底值对齐 dsh-worktable styles.ts 的取值；组件结构不动，只换视觉表达。
    const TK = {
      line: 'var(--nv-border,#262b36)',
      line2: 'var(--nv-border-strong,#3a4150)',
      fill: 'var(--nv-surface,rgba(255,255,255,.03))',
      fillHover: 'var(--nv-surface-hover,rgba(255,255,255,.06))',
      text: 'var(--nv-fg,#e6e8eb)',
      text2: 'var(--nv-fg-muted,#9aa4b2)',
      text3: 'var(--nv-fg-muted,#61666b)', // 1b-2 V-3：text3 全部消费点均 <12px ⇒ 用 muted（subtle 亮色 3.71:1 不合规）
      accent: 'var(--nv-accent,#4f8ef7)',
      success: 'var(--nv-ok,#3fb950)',
      danger: 'var(--nv-err,#e5484d)',
      warn: 'var(--nv-warn,#d29922)',
      bg: 'var(--nv-bg,#0b0e14)',
    }
    const card = { border: '1px solid ' + TK.line, borderRadius: '8px', padding: '10px', margin: '8px 0', background: TK.fill }
    const btn = { padding: '4px 10px', borderRadius: '6px', border: '1px solid ' + TK.line, background: 'transparent', color: TK.text, cursor: 'pointer', fontSize: '12px' }
    const input = { padding: '4px 8px', borderRadius: '6px', border: '1px solid ' + TK.line, background: TK.fill, fontSize: '12px', color: TK.text }
    const label = { fontSize: '12px', color: TK.text2, minWidth: '120px', display: 'inline-block' }
    const hint = { fontSize: '12px', color: TK.text2, lineHeight: 1.6 }
    const title = { fontSize: '14px', fontWeight: 600, margin: '0 0 8px', color: TK.text }

    // ── UX-055① 字阶常量（单点定义——全 UI 字阶本体。V7 差距分析最大感知项：
    // 字阶无对比 → 参照 5.8 倍极差。页面标题 20 / 书卡 17 / 统计数字 18 /
    // 正文 15·1.75 / meta 12 / 空态 28；基底 12~13 密度敏感处不动。──
    // theme-agnostic（DEC-021）：只记令牌，不记色——色随令牌，尺度随 --nv-fs-*。
    const TYPO = {
      page: 'var(--nv-fs-display)',        // 页面标题 / 数据面板标题（P1-D3）
      cardTitle: 'var(--nv-fs-display-s)', // 书卡标题
      smallTitle: 'var(--nv-fs-card)',     // 抽屉书目小卡标题
      chapter: 'var(--nv-fs-chapter)',     // 章节标题
      stat: 'var(--nv-fs-stat)',           // 统计数字（tabular-nums 配套）
      body: 'var(--nv-fs-body)',           // 正文阅读区
      bodyLh: 'var(--nv-lh-reading)',      // 正文行高【legacy：阅读/编辑区已硬编码 1.9（DR3 N-1 裁决 a），本令牌保留供存量消费，勿再作单一事实源】
      meta: 'var(--nv-fs-base)',           // meta/次要信息（P0-3：12px）
      empty: 'var(--nv-fs-hero)',          // 空态大字
    }

    // ── UX-064 S2 R2：写作台布局引擎（StudioLayout 单一状态 + DrawerHostAdapter 宿主适配）──
    // 用户 2026-11-08 裁决：「不能存在腐化的架构设计和逻辑」。旧分栏几何（leftW/chatW/chapterW/
    // midH/chatSide + 像素持久化 + 三条拖线）整体删除，只保留两个职责单一的模块：
    //   ① studioLayout = 唯一布局状态，仅四个布尔（railCollapsed / drawerOpen / focus / panelOpen）；
    //   ② DrawerHostAdapter = 唯一接触宿主会话 DOM 的模块（发现会话根/页眉、18 几何属性 + 11 宿主令牌快照/恢复、
    //      按真实 bar/status rect 与 CSS 变量摆放原生会话抽屉）；不参与插件左/中栏几何。
    // `novelSplit` 只保留会话/工作台生命周期（active / novelId / 互操作令牌 / 观察器）。
    // 尺寸单一事实源 = `.nv-split` 上定义的 CSS 变量；JS 不复制 56/40/196/420 等字面量。
    const clampNum = (v, lo, hi) => Math.min(Math.max(v, lo), hi)

    // ── UX-064 S3（用户 2026-11-09 点名恢复下方面板拖拽）────────────────────────────────
    // 唯一新增像素状态 = `StudioLayout.panelHeight`：null = 沿用默认 CSS `clamp(180px,30%,60%)`
    // （窗口缩放自适应）；数值 = 用户拖拽/键盘设定的 px。运行期上限 = min(纸列实测高度 60%, 520px)
    // ——1680×1003 实测纸列 865 ⇒ 60% = 519，故 520 是设计硬顶；下限 180 与旧默认 clamp 同值。
    // 除 panelHeight 外不得再引入像素布局状态（旧 midH/旧 split.v1 不读不写）。
    const PANEL_MIN_H = 180
    const PANEL_MAX_H = 520
    // WB-09：稿纸（正文区）的最小可用高度——面板上限必须给它让位，否则矮窗下稿纸被挤到不可用。
    const PAPER_MIN_H = 220
    // BUG-016：正文可读面的最小高度 = 页面测算的下限门槛。
    //   根因（用户 2026-11-10 截图「空白纸 + 1 / 469」）：宿主把工作台压矮时，.nv-sheet 是
    //   overflow:hidden 的纵向 flex，稿纸头 flex:none 保住了自己的高度，正文 .nv-sheet-scroll
    //   被压到 0～8px；页码仍按 ceil(scrollHeight / clientHeight) 换算 ⇒ 2431 字的章节被算成
    //   469 页，而正文区看起来完全空白。现在：① 测量门槛——正文区不足 PAGE_MIN_H 时不出页码
    //   （无法测就不显示，绝不输出荒谬总数）；② 布局兜底——稿纸最小高度 + 纸列可滚动，
    //   保证正文区永远有可读高度。
    const PAGE_MIN_H = 120
    // 稿纸最小高度：头（约 170）+ 正文（PAGE_MIN_H）+ 页脚（40）+ 页底留白。
    const SHEET_MIN_H = 330
    const PANEL_DEFAULT_RATIO = 0.3
    const PANEL_MAX_RATIO = 0.6
    /** 持久化读入归一：缺失/坏类型/非有限/越界 → null（回落 CSS 默认 clamp）。 */
    function normalizePanelHeight(v) {
      if (typeof v !== 'number' || Number.isFinite(v) !== true) return null
      const n = Math.round(v)
      return n >= PANEL_MIN_H && n <= PANEL_MAX_H ? n : null
    }
    /** 运行期 clamp：下限 180、上限 min(父列高度 60%, 520, 父列高度 − 稿纸最小可用高)。
     *  WB-09：原上限只取 60%，矮窗下 180 的下限会压过上限 ⇒ 面板吃满、稿纸剩 ~0。
     *  现在给稿纸留出 PAPER_MIN_H（220px）后再用满宽；窗口极端矮时按父列一半取值，保证两侧都可用。
     *  返回 null = 无法判定（调用方用默认）。 */
    function clampPanelHeight(v, maxH) {
      if (typeof v !== 'number' || Number.isFinite(v) !== true) return null
      const limit = typeof maxH === 'number' && Number.isFinite(maxH) ? maxH : PANEL_MAX_H
      const roomForPanel = limit - PAPER_MIN_H
      const hi = roomForPanel >= PANEL_MIN_H
        ? Math.round(Math.min(limit * PANEL_MAX_RATIO, PANEL_MAX_H, roomForPanel))
        : Math.max(PANEL_MIN_H, Math.round(limit * 0.5)) // 极端矮窗：两侧各半，谁也不压死
      return Math.round(clampNum(v, Math.min(PANEL_MIN_H, hi), hi))
    }
    /** 默认 clamp 高度的像素等价（仅用于键盘起点/ARIA now；null 时实际高度仍由 CSS clamp 决定）。 */
    function defaultPanelHeight(paperH) {
      const known = typeof paperH === 'number' && Number.isFinite(paperH) && paperH > 0
      const hi = known == true ? clampPanelHeight(PANEL_MAX_H, paperH) : PANEL_MAX_H
      return Math.round(clampNum(known == true ? paperH * PANEL_DEFAULT_RATIO : PANEL_MIN_H, PANEL_MIN_H, hi === null ? PANEL_MAX_H : hi))
    }

    // UX-060：标题栏紧凑告警 chip（.nv-bar-note）的单行容量上限（字符数）。超过即判定「长告警」——
    // 标题栏 chip 是 max-width:46% + nowrap + ellipsis 的单行形态，长错误文本在此必然截断，全文
    // 只能经浏览器原生 title tooltip 展开；≥24 字（约 264px @11px 中文）即升级为流式可读面。
    const NOTICE_INLINE_MAX = 24
    const STUDIO_PERSIST_KEY = 'dsh.novel.studio.v2'
    // UX-064 S2 R3（review P1）：抽屉侧栏/覆盖模式阈值 = **容器内容宽**（不是 viewport）。
    // side-by-side 仅当容器能容纳 rail(196) + sheet min(588) + drawer(420) + gaps 时成立；
    // 1440 真实容器 1158 → overlay，1680 真实容器 1400 → side。CSS 侧对应
    // `@container studio (min-width:1280px)`；smoke 双向断言两侧字面量相等。
    const DRAWER_SIDE_MIN = 1280
    const drawerModeFor = (containerW) => (containerW > 0 && containerW >= DRAWER_SIDE_MIN ? 'side' : 'overlay')
    // 一次性迁移源（只读一次；迁移后旧键永不再读写）
    const LEGACY_SPLIT_KEY = 'dsh.novel.split.v1'
    const LEGACY_DRAWER_KEY = 'dsh.novel.drawer.v1'
    const VIEW_AREA_PROPS = ['position', 'top', 'right', 'left', 'bottom', 'width', 'height',
      'marginLeft', 'marginRight', 'marginTop', 'marginBottom', 'zIndex', 'boxShadow',
      'borderLeft', 'background', 'overflow', 'minHeight', 'maxHeight']
    // UX-067 R7：宿主原生会话抽屉的宿主令牌**只**在真实 viewArea 上内联兜底——这是唯一作用域。
    // 不再有 html 上的 data-nv-drawer 全局 CSS（R6 事故：全局属性 × 每个会话都有的 [data-phase] ⇒ 跨会话泄漏）。
    // 快照/恢复与 18 几何属性同生命周期；清单同时登记在 lib/host-contract.mjs regionLiterals。
    const VIEW_AREA_TOKEN_PROPS = [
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
    ]
    const VIEW_AREA_TOKEN_VALUES = {
      '--dsw-alias-bg-base': 'var(--nv-paper-2)',
      '--dsw-alias-bg-layer-1': 'var(--nv-paper-2)',
      '--dsw-alias-bg-overlay': 'var(--nv-paper-2)',
      '--dsw-alias-label-primary': 'var(--nv-ink)',
      '--dsw-alias-label-secondary': 'var(--nv-ink-2)',
      '--dsw-alias-label-tertiary': 'var(--nv-ink-3)',
      '--dsw-alias-border-l1': 'var(--nv-rule)',
      '--dsw-alias-border-l2': 'var(--nv-rule-strong)',
      '--dsw-alias-brand-primary': 'var(--nv-cinnabar)',
      '--dsw-alias-state-business-primary': 'var(--nv-cinnabar)',
      '--dsw-specific-input-major': 'var(--nv-paper-3)',
    }

    function persistStudioState(state) {
      try {
        localStorage.setItem(STUDIO_PERSIST_KEY, JSON.stringify({
          railCollapsed: state.railCollapsed === true,
          drawerOpen: state.drawerOpen === true,
          panelOpen: state.panelOpen === true,
          // UX-064 S3：可选字段（null = 默认 CSS clamp；数值 = 用户拖动/键盘设定）。
          panelHeight: normalizePanelHeight(state.panelHeight),
        }))
      } catch { /* 隐私模式：本次不持久化 */ }
    }

    /** v1 → v2 一次性迁移：只取 `leftCollapsed`（插件左栏）与旧抽屉开关；旧像素字段
     *  （leftW/chatW/chapterW/midH/chatSide）一律丢弃——v2 模型里没有像素状态。
     *  旧键只读一次，此后永不再读写（删除面 grep gate 白名单 = 本函数）。 */
    function migrateStudioV1() {
      const out = { railCollapsed: false, drawerOpen: false, panelOpen: false }
      out.panelHeight = null // S3：旧 split.v1 无面板高度语义（旧 midH 不迁移、不读取）
      try {
        const raw = localStorage.getItem(LEGACY_SPLIT_KEY)
        const s = raw === null ? null : JSON.parse(raw)
        if (s !== null && typeof s === 'object' && s.leftCollapsed === true) out.railCollapsed = true
      } catch { /* 坏档：默认展开 */ }
      try {
        const raw = localStorage.getItem(LEGACY_DRAWER_KEY)
        const d = raw === null ? null : JSON.parse(raw)
        if (d !== null && typeof d === 'object' && d.open === true) out.drawerOpen = true
      } catch { /* 坏档：默认收起 */ }
      return out
    }

    function loadStudioSaved() {
      try {
        const raw = localStorage.getItem(STUDIO_PERSIST_KEY)
        if (raw !== null) {
          const s = JSON.parse(raw)
          if (s !== null && typeof s === 'object') {
            return {
              railCollapsed: s.railCollapsed === true,
              drawerOpen: s.drawerOpen === true,
              panelOpen: s.panelOpen === true,
              // S3：v2 可选字段；缺失/坏值/非有限/越界一律 null（回落默认 clamp）
              panelHeight: normalizePanelHeight(s.panelHeight),
            }
          }
        }
      } catch { /* 坏档 → 走一次性迁移 */ }
      const migrated = migrateStudioV1()
      persistStudioState(migrated)   // 迁移即落盘：用户折叠态/抽屉态不静默丢失
      return migrated
    }

    // ── 控制台手动排序持久化（UX-008 / DEC-017⑤）dsh.novel.order.v1 = [novelId,…] ──
    // 读写只在事件回调（切手动态 / 拖拽换位）中发生——渲染期零副作用；异常忽略回退默认顺序。
    const ORDER_PERSIST_KEY = 'dsh.novel.order.v1'
    const CONSOLE_COLLAPSE_N = 8
    function loadOrderSaved() {
      try {
        const raw = localStorage.getItem(ORDER_PERSIST_KEY)
        if (raw === null) return null
        const arr = JSON.parse(raw)
        if (!Array.isArray(arr)) return null
        const ids = arr.filter((x) => typeof x === 'string' && x !== '')
        return ids.length > 0 ? ids : null
      } catch { return null }
    }
    function persistOrder(ids) {
      try { localStorage.setItem(ORDER_PERSIST_KEY, JSON.stringify(ids)) } catch { /* 隐私模式等：本次不持久化 */ }
    }

    /** 边距容差相等（UX-014④⑤ 真 Bug 修复核心）：CSSOM 把长度值写回时按 ≤6 位
     *  有效数字序列化——实测 '1066.6875px' 写入后读回 '1066.69px'。让位观察器
     *  原按字符串全等比较，本引擎自身的 applyDrawer（margin+width 双压）在分数几何
     *  （colW 非整数）下写入分数边距，读回归一化值 ≠ 引擎记录的原始串 →
     *  观察器把自伤误判为「外部接管」→ close()。数值容差比较：'' 与 '' 相等；
     *  可解析数字差 < 0.5px 视为同一（外部接管为面板宽度级差异，远超 0.5px）。 */
    function sameMargin(a, b) {
      if (a === b) return true
      const ea = a === '' || a === null || a === undefined
      const eb = b === '' || b === null || b === undefined
      if (ea || eb) return ea && eb
      const pa = parseFloat(a)
      const pb = parseFloat(b)
      if (Number.isNaN(pa) || Number.isNaN(pb)) return false
      return Math.abs(pa - pb) < 0.5
    }

    /** 找到会话根容器：data-phase 元素中排除输入框、取含子元素者；优先 phase=active；无会话返回 null。 */
    function findConversationRoot() {
      if (typeof document === 'undefined' || document === null || typeof document.querySelectorAll !== 'function') return null
      const candidates = Array.from(document.querySelectorAll('[data-phase]'))
      const ok = (node) => node.tagName !== 'TEXTAREA' && node.tagName !== 'INPUT' && node.children.length >= 2
      return candidates.find((node) => ok(node) && node.dataset.phase === 'active')
        ?? candidates.find(ok)
        ?? null
    }

    // ── 会话根几何锚点解析（COMPAT-031，宿主 0.3.0 结构变更）──────────────
    // 宿主 0.3.0 把会话根的直接子元素换成了**槽位锚点**：`renderSlot('conversation.header')` 与
    // `renderFactorySlot('conversation.content')` 都渲染成 `<div style="display:contents">`
    // （宿主 `dsh-client-ui-renderer/src/client/scoped-slots.tsx`：`ANCHOR_STYLE = { display: 'contents' }`）。
    // **display:contents 的元素不生成盒子**——对它写 margin/width/position/height 一个都不生效，
    // 也不会报错。于是「宿主令牌覆盖照常生效（令牌是从祖先继承到真实盒子的）、而让位几何全部落空」
    // 这种半死形态就出现了：抽屉盖住会话，看起来像没开。真实布局盒要往里找一层。
    //
    // 判据优先级（每层都要求**不是**锚点，否则写了也白写）：
    //   ① `[data-conversation-content]` —— 0.3.0 的会话内容根 `.body`（`position:relative; display:flex; flex:1`；
    //      宿主自己的 `closest('[data-conversation-content]')` 也拿它当内容根）。
    //   ② `[data-slot="conversation.session"]` 的首个元素子节点（视图区，宿主 CSS 以它为锚）。
    //   ③ `root.children[1]` —— 旧结构兜底（0.3.0 下它是 contents 锚点，会被跳过）。
    // 关于 0.2.x 的等价性：**UNKNOWN**（本机无 0.2.x 宿主可取证）。间接支持是 `applyDrawer()` 的
    // `top = bar.bottom − hostHeaderBottom` 语义要求目标元素静态顶 = 页眉下缘，`.body` 满足、`.viewArea` 不满足 —
    // 但那是推导，不是证据，已列入 COMPAT-033 真机验收（0.2.x 与 0.3.0 各跑一次）。
    //
    // 命中来源：每次解析写一次 `LAST_ANCHOR_SOURCE`，并由 `reportAnchor()`（**唯一消费方**）按来源去重后
    // `console.debug` 一次——DevTools 打开 Verbose 级别后可见（debug 属 Verbose，默认级别不显示）。
    // 这不是「诊断面板」，事实就是 console 一行。
    const LAST_ANCHOR_SOURCE = { header: '', viewArea: '', sidebar: '' }
    const ANCHOR_REPORTED = { header: '', viewArea: '', sidebar: '' }
    /** 命中来源出口：同一来源只打一次，避免每次几何重算刷屏。返回当前来源串。 */
    function reportAnchor(slot) {
      const src = LAST_ANCHOR_SOURCE[slot]
      if (typeof src !== 'string' || src === '' || ANCHOR_REPORTED[slot] === src) return src
      ANCHOR_REPORTED[slot] = src
      try { console.debug('[dsh-novel-writing][anchor] ' + slot + ' = ' + src) } catch { /* ignore */ }
      return src
    }
    function isContentsBox(el) {
      if (el === null || el === undefined) return true
      // 接缝属性判据（不依赖 CSS 计算值）：宿主槽位锚点一律带 `data-slot` **前缀**的属性
      // （`data-slot` 本身、工厂锚点 `data-slot-factory`、`data-slot-factory-children`、`data-slot-children` 等变体）。
      // 宿主若改用 layout-neutral 手法（inline / span / 未来换实现），`display:contents` 判据会失明，
      // 但锚点属性还在 ⇒ 宁可多跳一层，也不要把几何写到锚点上（写上去是静默无效，比多跳一层危险得多）。
      try {
        if (typeof el.getAttributeNames === 'function') {
          for (const name of el.getAttributeNames()) {
            if (typeof name === 'string' && name.startsWith('data-slot')) return true
          }
        } else if (typeof el.hasAttribute === 'function' && (el.hasAttribute('data-slot') || el.hasAttribute('data-slot-factory'))) return true
      } catch { /* ignore */ }
      try {
        if (typeof getComputedStyle !== 'function') return false
        const cs = getComputedStyle(el)
        return cs !== null && cs !== undefined && cs.display === 'contents'
      } catch { return false }
    }
    /** 会话内容区真实布局盒（见上方注释的判据优先级）。 */
    function resolveConversationViewArea(root) {
      const pick = (el, source) => {
        if (el === null || el === undefined) return null
        if (isContentsBox(el)) return null
        LAST_ANCHOR_SOURCE.viewArea = source
        return el
      }
      // 选择器一律写成字面量调用（不放进数组循环）：P-10 的机检抓的是源码里的
      // `querySelector('<字面量>')`，藏进变量表就从对账面消失了——那正是「宿主改了却零信号」的成因。
      // ① 宿主 0.3.0 的会话内容根（`.body`，`position:relative; display:flex; flex:1`）
      let hit = null
      try { hit = root.querySelector('[data-conversation-content]') } catch { hit = null }
      const direct = pick(hit, 'data-conversation-content')
      if (direct !== null) return direct
      // ② 视图区槽位锚点的首个元素子节点（锚点本身是 contents 盒，不能写）
      let slot = null
      try { slot = root.querySelector('[data-slot="conversation.session"]') } catch { slot = null }
      const directSlot = pick(slot, 'slot:conversation.session')
      if (directSlot !== null) return directSlot
      let innerSlot = null
      try { innerSlot = slot === null ? null : slot.firstElementChild } catch { innerSlot = null }
      const nestedSlot = pick(innerSlot, 'slot:conversation.session:firstElementChild')
      if (nestedSlot !== null) return nestedSlot
      return pick(root.children[1], 'root.children[1]')
    }
    /** 会话页眉真实布局盒：0.3.0 下 `root.children[0]` 是 contents 锚点，真实 header 在其内。 */
    function resolveConversationHeader(root) {
      const raw = root.children[0]
      if (!isContentsBox(raw)) { LAST_ANCHOR_SOURCE.header = 'root.children[0]'; return raw }
      let inner = null
      try { inner = raw === undefined ? null : raw.firstElementChild } catch { inner = null }
      if (inner !== null && inner !== undefined) { LAST_ANCHOR_SOURCE.header = 'root.children[0]:firstElementChild'; return inner }
      // 锚点里暂时没有内容（页眉懒渲染）：回落到锚点本身——它的 rect 参与页眉下缘量算时会被高度=0 过滤掉
      LAST_ANCHOR_SOURCE.header = 'root.children[0](contents)'
      return raw ?? null
    }

    /** 真实 DOM rect（JS 需要 bar/status 高度时读 DOM，不复制 CSS 常量）。 */
    function rectOf(selector) {
      try {
        if (typeof document === 'undefined' || document === null) return null
        const node = document.querySelector(selector)
        if (node === null || node === undefined) return null
        const r = node.getBoundingClientRect()
        if (!(r.width > 0) && !(r.height > 0)) return null
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }
      } catch { return null }
    }

    /** 读 `.nv-split` 上的 CSS 变量数值（尺寸/层级的单一事实源在 CSS）。 */
    function cssVarNum(name) {
      try {
        if (typeof document === 'undefined' || document === null) return null
        const split = document.querySelector('.nv-split')
        if (split === null) return null
        const raw = (typeof getComputedStyle === 'function' ? getComputedStyle(split) : split.style).getPropertyValue(name)
        const px = parseFloat(String(raw).trim())
        return Number.isFinite(px) ? px : null
      } catch { return null }
    }

    // ── DrawerHostAdapter：唯一接触宿主会话 DOM 的模块 ─────────────────────
    // 职责边界（用户「腐化架构」清理）：只做宿主会话窗的 top/height/margin/snapshot/restore
    // 与原生抽屉 token 作用域；**不参与**插件 rail/paper/status 的任何几何计算。
    const DrawerHost = {
      root: null,
      header: null,
      viewArea: null,
      geom: null,
      saved: null,
      savedTokens: null,
      tokenOriginals: null,
      observer: null,
      fallback: null,
      yieldObserver: null,
      lastMarginLeft: '',
      lastMarginRight: '',

      attach(root, header, viewArea) {
        this.root = root
        this.header = header
        this.viewArea = viewArea
        this.saved = null
        this.savedTokens = null
        this.tokenOriginals = new Map()
        this.snapshotViewArea(viewArea)
        this.refreshGeom()
      },

      detach() {
        this.root = null
        this.header = null
        this.viewArea = null
        this.geom = null
        this.saved = null
        this.savedTokens = null
        this.tokenOriginals = null
        this.observer = null
        this.fallback = null
        this.yieldObserver = null
        this.lastMarginLeft = ''
        this.lastMarginRight = ''
      },

      /** UX-064 S2（用户 2026-11-08 反馈）：**不遮挡宿主管理界面**——工作台从宿主会话/管理
       *  页眉的真实下缘开始，不硬编码 36px，也不假设 `root.children[0]` 就是页眉（实测该 child
       *  在部分布局下高 0 ⇒ 原 `hr.bottom` 落到 root.top，插件顶栏压住宿主页眉）。
       *  判据优先级：① `[data-conversation-header-leading]` 的最近 header 祖先；
       *  ② root 顶部前两个有高度的直接子元素；③ 旧 `root.children[0]` 兜底（仅当其高度 > 0）。
       *  页眉不存在/高 0 ⇒ 至少从 root.top 开始（仍不覆盖宿主顶栏/侧栏）。
       *
       *  BUG-016（用户 2026-11-10「对话中包含向用户提问的弹窗时」渲染异常）：原实现③会**扫描
       *  整篇文档的所有 <header>** 取最大 bottom——宿主「向用户提问」弹窗自带标题栏 <header>，
       *  且位置在窗口中部（实测 top 470/bottom 514）⇒ 工作台被顶到弹窗下缘，只剩 ~250px，
       *  稿纸正文区被压成 0 高，页码照旧换算 ⇒ 用户看到「空白纸 + 1 / 469」。
       *  现改为**只采信会话根内的页眉**：文档级扫描仅用于 ① 明确 data 钩子所在的会话头，
       *  且必须落在会话根（root）内；root 之外的 <header>（弹窗/对话框/浮层）一律不采信。 */
      hostHeaderBottom() {
        const root = this.root
        if (root === null) return 0
        const rr = root.getBoundingClientRect()
        let bottom = rr.top
        const consider = (node) => {
          if (node === null || node === undefined || typeof node.getBoundingClientRect !== 'function') return
          try {
            const r = node.getBoundingClientRect()
            if (r.height > 0 && r.height < Math.max(1, rr.height) * 0.4 && r.top >= rr.top - 1) {
              bottom = Math.max(bottom, r.bottom)
            }
          } catch { /* ignore */ }
        }
        // BUG-016：只接受宿主会话页眉所在的子树——弹窗（dialog/popover/role=dialog 等）内的
        // <header> 是弹窗自己的标题栏，不是对话页眉，采信它会把工作台顶到窗口中部。
        const insideOverlay = (node) => {
          try {
            return typeof node.closest === 'function'
              && node.closest('[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[aria-modal=true],dialog') !== null
          } catch { return false }
        }
        // ① 稳定 data 钩子 → 最近的 header 祖先（唯一被采信的文档级判据）
        try {
          const leading = root.querySelector('[data-conversation-header-leading]')
          if (leading !== null && leading !== undefined) {
            let el = leading
            while (el !== null && el !== undefined && el !== root.parentElement) {
              if (typeof el.tagName === 'string' && el.tagName.toLowerCase() === 'header') { consider(el); break }
              el = el.parentElement
            }
          }
        } catch { /* ignore */ }
        // ② root 顶部直接子元素（真实有高度的页眉/工具条）
        try {
          const kids = Array.from(root.children).slice(0, 2)
          for (const child of kids) consider(child)
        } catch { /* ignore */ }
        // ③ 会话根内的 <header>（不再扫全文档；弹窗内的 <header> 一律排除）
        try {
          for (const h of Array.from(root.querySelectorAll('header'))) {
            if (insideOverlay(h)) continue
            consider(h)
          }
        } catch { /* ignore */ }
        // ④ 旧 child[0] 兜底（高度 0 时 consider 自然忽略）
        consider(this.header)
        return bottom
      },

      refreshGeom() {
        const root = this.root
        if (root === null) return
        const rr = root.getBoundingClientRect()
        this.geom = { left: rr.left, top: this.hostHeaderBottom(), right: rr.right, bottom: rr.bottom }
      },

      /** 快照宿主对话窗内联样式（18 几何属性 + 11 宿主令牌；恢复保证的起点）。 */
      snapshotViewArea(viewArea) {
        if (viewArea === null || viewArea === undefined) return
        const saved = {}
        // R7 自愈：若该节点仍带插件标记（上次异常退出/组件崩溃未走 restore），其内联几何很可能
        // 是插件写的 overflow:hidden/height/maxHeight，**不可当作宿主原值**再快照（否则会把
        // 裁剪永久固化到普通会话）。此类节点一律以「空原值」记录，恢复时 removeProperty。
        const stalePluginGeometry = typeof viewArea.hasAttribute === 'function' && viewArea.hasAttribute('data-nv-drawer-host')
        for (const prop of VIEW_AREA_PROPS) saved[prop] = viewArea.style[prop]
        if (stalePluginGeometry) for (const prop of VIEW_AREA_PROPS) saved[prop] = ''
        const savedTokens = {}
        for (const prop of VIEW_AREA_TOKEN_PROPS) {
          const value = viewArea.style.getPropertyValue(prop)
          // 宿主 DOM 重排可能把已应用的纸色 token 再快照进来（自伤）；只把「非本插件值」当原值。
          savedTokens[prop] = value === VIEW_AREA_TOKEN_VALUES[prop] ? '' : value
        }
        this.saved = saved
        this.savedTokens = savedTokens
        this.rememberTokens(viewArea, savedTokens)
      },

      /** 记录每个被施加过令牌的节点原值（宿主重排可能替换 viewArea；关闭时必须全部还原）。 */
      rememberTokens(viewArea, tokens) {
        if (this.tokenOriginals === null) this.tokenOriginals = new Map()
        if (this.tokenOriginals.has(viewArea)) return
        if (tokens !== undefined) { this.tokenOriginals.set(viewArea, tokens); return }
        const savedTokens = {}
        for (const prop of VIEW_AREA_TOKEN_PROPS) {
          const value = viewArea.style.getPropertyValue(prop)
          savedTokens[prop] = value === VIEW_AREA_TOKEN_VALUES[prop] ? '' : value
        }
        this.tokenOriginals.set(viewArea, savedTokens)
      },

      /** 恢复保证单一事实源：关闭抽屉 / 切书 / 关闭工作台 / Esc / 刷新五路径共用。 */
      restoreViewArea() {
        const viewArea = this.viewArea
        if (viewArea === null) return
        if (this.saved === null) {
          // 无快照也必须撤掉插件标记（异常时序下不把作用域留给普通会话）。
          try { viewArea.removeAttribute('data-nv-drawer-host') } catch { /* ignore */ }
          return
        }
        viewArea.style.position = this.saved.position
        viewArea.style.top = this.saved.top
        viewArea.style.right = this.saved.right
        viewArea.style.left = this.saved.left
        viewArea.style.bottom = this.saved.bottom
        viewArea.style.width = this.saved.width
        viewArea.style.height = this.saved.height
        viewArea.style.marginLeft = this.saved.marginLeft
        viewArea.style.marginRight = this.saved.marginRight
        viewArea.style.marginTop = this.saved.marginTop
        viewArea.style.marginBottom = this.saved.marginBottom
        viewArea.style.zIndex = this.saved.zIndex
        viewArea.style.boxShadow = this.saved.boxShadow
        viewArea.style.borderLeft = this.saved.borderLeft
        viewArea.style.background = this.saved.background
        viewArea.style.overflow = this.saved.overflow
        viewArea.style.minHeight = this.saved.minHeight
        viewArea.style.maxHeight = this.saved.maxHeight
        // UX-067：宿主令牌内联覆盖与几何属性同点恢复（空串 = 原本未设置 ⇒ removeProperty；
        // 非空 = 宿主原本的内联值原样写回），不把抽屉纸色泄漏到宿主其它会话面。
        const originals = this.tokenOriginals
        if (originals !== null) {
          for (const [node, savedTokens] of originals) {
            if (node === null || node === undefined) continue
            for (const prop of VIEW_AREA_TOKEN_PROPS) {
              const prev = savedTokens[prop]
              if (prev === undefined || prev === '' || prev === VIEW_AREA_TOKEN_VALUES[prop]) node.style.removeProperty(prop)
              else node.style.setProperty(prop, prev)
            }
            // R7：抽屉标记只存在于 viewArea（含宿主重排替换前的旧节点），关闭时逐节点撤除。
            try { node.removeAttribute('data-nv-drawer-host') } catch { /* ignore */ }
          }
          originals.clear()
        }
        this.savedTokens = null
        try { viewArea.removeAttribute('data-nv-drawer-host') } catch { /* ignore */ }
        // 插件自有布局模式标记随关抽屉/切书/关台/刷新撤除；宿主 html 上不再有任何全局标记。
        try {
          const split = document.querySelector('.nv-split')
          if (split !== null) split.removeAttribute('data-drawer-mode')
        } catch { /* ignore */ }
        this.lastMarginLeft = viewArea.style.marginLeft
        this.lastMarginRight = viewArea.style.marginRight
      },

      /** 抽屉摆放（几何全部来自真实 DOM rect + CSS 变量）：
       *  top = 插件顶栏真实下缘（bar.bottom − g.top）；bottom = 状态栏真实上缘（专注态状态栏
       *  不渲染 ⇒ null ⇒ 到 g.bottom）；width = min(`--nv-drawer-w`, colW)；margin 把宿主会话窗
       *  挤到工作台右缘。顶栏与状态栏保持可见可点（用户「入口去哪儿了」与「不要盖住管理面」）。
       *
       *  UX-064 S2 R3（review P1）：窄容器**不再用 280px 假挤压**——
       *   · side：容器内容宽 ≥ DRAWER_SIDE_MIN（1280）⇒ 原 420 抽屉 + 让位 marginLeft = colW−420；
       *   · overlay：容器更窄 ⇒ viewArea 从工作台左缘起、marginLeft=0、宽=colW，作为**整幅面板**
       *     覆盖 paper 区（top/height 仍止于顶栏下缘/状态栏上缘，宿主 chrome 与插件顶栏/状态栏可见）。
       *  两种模式都由真实容器宽（宿主 RO / 抽屉 RO 驱动）判定，viewArea 仍由同一快照/恢复单点兜底。 */
      applyDrawer() {
        const viewArea = this.viewArea
        const g = this.geom
        if (viewArea === null || g === null) return
        const colW = Math.max(0, g.right - g.left)
        // container-type:inline-size 的判定面 = 内容盒（扣 .nv-split 1px 左右边框）
        const containerW = Math.max(0, Math.round(colW) - 2)
        const mode = drawerModeFor(containerW)
        const bar = rectOf('.nv-split .nv-bar')
        const status = rectOf('.nv-split .nv-status')
        const inset = bar !== null ? Math.max(0, Math.round(bar.bottom - g.top)) : 0
        const bottom = status !== null ? Math.round(status.top) : Math.round(g.bottom)
        const height = Math.max(0, bottom - (g.top + inset))
        const wantW = cssVarNum('--nv-drawer-w')
        const drawerW = clampNum(Math.round(wantW !== null ? wantW : colW), 0, Math.round(colW))
        const contentW = Math.max(0, colW - drawerW)
        const zDrawer = cssVarNum('--nv-drawer-z')
        viewArea.style.position = 'relative'
        viewArea.style.top = inset + 'px'
        viewArea.style.height = height + 'px'
        viewArea.style.maxHeight = height + 'px'
        viewArea.style.minHeight = '0'
        viewArea.style.overflow = 'hidden'
        if (mode === 'overlay') {
          // 全幅覆盖：与 .nv-split 内容盒同左缘、同宽；不消费任何 paper 宽度
          viewArea.style.marginLeft = '0px'
          viewArea.style.width = containerW + 'px'
        } else {
          viewArea.style.marginLeft = contentW + 'px'
          viewArea.style.width = drawerW + 'px'
        }
        viewArea.style.marginRight = ''
        viewArea.style.zIndex = String(zDrawer !== null ? Math.round(zDrawer) : 920)
        // UX-067：纸色侧页外壳——左缘 1px 规则线 + 暖墨软影（不出现黑/白/宿主蓝的大面）。
        viewArea.style.boxShadow = '-8px 0 24px color-mix(in srgb, var(--nv-ink) 20%, transparent)'
        viewArea.style.borderLeft = '1px solid var(--nv-rule-strong)'
        viewArea.style.background = 'var(--nv-paper-2)'
        this.rememberTokens(viewArea)
        for (const prop of VIEW_AREA_TOKEN_PROPS) {
          viewArea.style.setProperty(prop, VIEW_AREA_TOKEN_VALUES[prop])
        }
        this.lastMarginLeft = viewArea.style.marginLeft
        this.lastMarginRight = ''
        try {
          // R7：标记只落在 viewArea 自身（插件自有属性）——绝不写 html 上的 data-nv-drawer，避免
          // 全局属性命中宿主其它会话的会话根/内容面。
          viewArea.setAttribute('data-nv-drawer-host', '1')
          const split = document.querySelector('.nv-split')
          if (split !== null) split.setAttribute('data-drawer-mode', mode)
        } catch { /* ignore */ }
      },
    }

    // ── StudioLayout：唯一布局状态（四个布尔 + S3 唯一新增像素 state = panelHeight）──────
    // 不变量（Reviewer P1-1）：focus=true 时 drawerOpen 恒为 false——两种顺序都可证：
    //   ① 抽屉 → 专注：setFocus(true) 先关抽屉再置 focus；② 专注 → 抽屉：入口在专注态不渲染，
    //   且 setDrawer(true) 在 focus 态显式拒绝（返回 false，状态不变）。
    const studioLayout = {
      railCollapsed: false,
      drawerOpen: false,
      focus: false,
      panelOpen: false,
      panelHeight: null, // S3：唯一像素状态（null = 默认 clamp；不落盘的 focus 仍不在此列）
      listeners: new Set(),

      init() {
        const saved = loadStudioSaved()
        this.railCollapsed = saved.railCollapsed === true
        this.drawerOpen = saved.drawerOpen === true
        this.panelOpen = saved.panelOpen === true
        this.panelHeight = normalizePanelHeight(saved.panelHeight)
        this.focus = false
      },

      snapshot() {
        return {
          railCollapsed: this.railCollapsed === true,
          drawerOpen: this.drawerOpen === true,
          focus: this.focus === true,
          panelOpen: this.panelOpen === true,
          panelHeight: this.panelHeight === null ? null : this.panelHeight,
        }
      },

      subscribe(fn) {
        this.listeners.add(fn)
        return () => this.listeners.delete(fn)
      },
      notify() {
        for (const fn of this.listeners) fn()
      },
      persist() { persistStudioState(this) },

      setRailCollapsed(v) {
        const next = v === true
        if (next === this.railCollapsed) return
        this.railCollapsed = next
        this.persist()
        this.notify()
      },

      /** 专注 = 顶层布局态：进入前先关闭已打开的原生抽屉（P1-1）；退出恢复普通布局，
       *  不自动打开抽屉（用户要求）。 */
      setFocus(v) {
        const next = v === true
        if (next === this.focus) return
        if (next === true) {
          if (this.drawerOpen === true) {
            this.drawerOpen = false
            if (novelSplit.active === true) DrawerHost.restoreViewArea()
          }
          this.focus = true
        } else {
          this.focus = false
        }
        this.persist()
        this.notify()
      },

      /** 抽屉开关单一入口。返回实际状态（供调用方/测试断言不变量）。
       *  专注态显式拒绝打开：focus=true ∧ drawerOpen=true 不可能成立。 */
      setDrawer(open) {
        const next = open === true
        if (next === true && this.focus === true) return false
        if (next === this.drawerOpen) return next
        if (next === true) {
          this.drawerOpen = true
          if (novelSplit.active === true) DrawerHost.applyDrawer()
        } else {
          this.drawerOpen = false
          if (novelSplit.active === true) DrawerHost.restoreViewArea()
        }
        this.persist()
        this.notify()
        return next
      },
      toggleDrawer() { return this.setDrawer(this.drawerOpen !== true) },

      setPanelOpen(v) {
        const next = v === true
        if (next === this.panelOpen) return
        this.panelOpen = next
        this.persist()
        this.notify()
      },
      togglePanel() { this.setPanelOpen(this.panelOpen !== true) },

      /** S3 面板高度（唯一像素状态）：null = 默认 CSS clamp；数值 = 用户拖拽/键盘设定。
       *  persist=false 用于拖动中的连续帧（pointerup 统一落盘），避免每帧写 localStorage。
       *  入参越界/非有限 → null（回落默认），保证坏值不会把纸页压到不可用。 */
      setPanelHeight(v, persist) {
        const next = normalizePanelHeight(v)
        if (next === this.panelHeight) {
          if (persist === true) this.persist()
          return
        }
        this.panelHeight = next
        if (persist === true) this.persist()
        this.notify()
      },
    }
    studioLayout.init()

    // ── novelSplit：会话/工作台生命周期（布局状态不在此，见 studioLayout）────
    const novelSplit = {
      active: false,
      novelId: null,
      geom: null,          // 镜像 DrawerHost.geom（渲染订阅面；唯一来源 = DrawerHost）
      // UX-014⑧：分栏侧独立「本插件自发切换」豁免令牌——与管理台 ⑩ 效应共用
      // pluginOpened 集合会互相吞令牌（两个组件同一 current 变更都要判断，先执行
      // 的效应消费后后执行的失效），实测自动链「开→即关」；各自独立令牌互不干扰。
      pluginOpenTokens: new Set(),
      listeners: new Set(),

      snapshot() {
        return {
          active: this.active,
          novelId: this.novelId,
          geom: this.geom === null ? null : { ...this.geom },
        }
      },

      refreshGeom() {
        DrawerHost.refreshGeom()
        this.geom = DrawerHost.geom === null ? null : { ...DrawerHost.geom }
      },

      /** 打开（novelId 用于反选：同一本再点 = 关闭）。找不到会话根返回 false（不动布局）。
       *  与全屏控制台互斥（DEC-015）：仅在打开成功路径关控制台（见下方 store.set）。 */
      open(novelId) {
        if (this.active) {
          if (this.novelId === novelId) { this.close(); return true }
          this.close()
        }
        // 跨插件互操作：非协议引擎的关闭按钮让位 + 共享占用声明（dsh-worktable 兼容）
        try {
          if (typeof document !== 'undefined') {
            const taClose = document.querySelector('.ta_splitClose')
            if (taClose !== null) taClose.click()
          }
        } catch { /* ignore */ }
        try {
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
            window.dispatchEvent(new CustomEvent('dsh:split-claim', { detail: { id: 'novel-writing' } }))
          }
        } catch { /* ignore */ }
        const root = findConversationRoot()
        if (root === null) return false
        // COMPAT-031：按真实布局盒解析（0.3.0 的直接子元素是 display:contents 槽位锚点）
        const header = resolveConversationHeader(root)
        const viewArea = resolveConversationViewArea(root)
        // header 允许为 null（页眉懒渲染/宿主换结构时 hostHeaderBottom 仍有 root 内 header 与 this.header 两级兜底）；
        // viewArea 为 null 则无法让位，直接不锚定（等价原 undefined 早退）
        if (viewArea === null) return false
        reportAnchor('header')
        reportAnchor('viewArea')
        this.novelId = novelId
        DrawerHost.attach(root, header, viewArea)
        this.refreshGeom()
        // 抽屉开关态经 dsh.novel.studio.v2 复原（迁移自 v1）；打开即按真实几何摆放
        if (studioLayout.drawerOpen === true) DrawerHost.applyDrawer()
        else DrawerHost.restoreViewArea()
        // 根尺寸变化 → 重算几何 + 重新摆放（仅在抽屉开启时触碰宿主）
        try {
          if (typeof ResizeObserver === 'function') {
            const observer = new ResizeObserver(() => {
              const r = DrawerHost.root
              if (!(r !== null && r.isConnected && r.dataset.phase === 'active')) {
                this.syncAnchor()
                return
              }
              this.refreshGeom()
              if (studioLayout.drawerOpen === true) DrawerHost.applyDrawer()
              this.notify()
            })
            DrawerHost.observer = observer
            observer.observe(root)
            // 页眉高度变化（工具条/会话头折叠）也需重算起点——否则会重新压住宿主 chrome
            if (DrawerHost.header !== null && DrawerHost.header !== undefined) observer.observe(DrawerHost.header)
          }
        } catch { /* RO 不可用：几何只在开/锚定时计算 */ }
        // 兜底：会话根被替换/phase 变化时 RO 可能不再回调，body 级 MO 驱动重锚定
        try {
          if (typeof MutationObserver === 'function' && typeof document !== 'undefined' && document.body !== null) {
            const fallback = new MutationObserver(() => {
              const r = DrawerHost.root
              if (r !== null && r.isConnected && r.dataset.phase === 'active') return
              this.syncAnchor()
            })
            DrawerHost.fallback = fallback
            fallback.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase'] })
          }
        } catch { /* ignore */ }
        // 让位观察器：viewArea 的 margin 被外部改写（其他分栏引擎接管）时关闭自身。
        // UX-014④⑤：比较经 sameMargin 数值容差——分数几何下本引擎自己的写回会被
        // CSSOM 归一化（≤6 位有效数字），原字符串全等比较误判自伤（即关）。
        try {
          if (typeof MutationObserver === 'function') {
            const yieldObserver = new MutationObserver(() => {
              if (this.active !== true || DrawerHost.viewArea === null) return
              if (!sameMargin(DrawerHost.viewArea.style.marginLeft, DrawerHost.lastMarginLeft)
                || !sameMargin(DrawerHost.viewArea.style.marginRight, DrawerHost.lastMarginRight)) {
                this.close()
              }
            })
            yieldObserver.observe(viewArea, { attributes: true, attributeFilter: ['style'] })
            DrawerHost.yieldObserver = yieldObserver
          }
        } catch { /* ignore */ }
        // 互斥（DEC-015）：分栏真正打开（会话根就绪）时才关控制台
        store.set({ consoleOpen: false, consoleFocus: null })
        this.active = true
        this.notify()
        return true
      },

      /** 会话根失效（切换会话）时重锚定：内容保持不关闭；无会话才关闭。 */
      syncAnchor() {
        if (this.active !== true) return
        const next = findConversationRoot()
        if (next === null) { this.close(); return }
        // UX-018 探针取证修正：会话切换后目标视图以 phase='hero' 稳定挂载——与 open() 同口径
        // 有根即锚（findConversationRoot 已优先 active），无会话才关闭。
        const header = resolveConversationHeader(next)
        const viewArea = resolveConversationViewArea(next)
        // 同 open()：header 可空（hostHeaderBottom 有兜底），viewArea 为空则无法让位 ⇒ 关闭
        if (viewArea === null) { this.close(); return }
        reportAnchor('header')
        reportAnchor('viewArea')
        if (next === DrawerHost.root && header === DrawerHost.header && viewArea === DrawerHost.viewArea) {
          this.refreshGeom()
          if (studioLayout.drawerOpen === true) DrawerHost.applyDrawer()
          this.notify()
          return
        }
        // 换根（会话切换）：旧 viewArea 经同一 restoreViewArea 还原，新节点重新快照
        if (DrawerHost.viewArea !== null && DrawerHost.viewArea.isConnected && DrawerHost.viewArea !== viewArea) DrawerHost.restoreViewArea()
        DrawerHost.root = next
        DrawerHost.header = header
        DrawerHost.viewArea = viewArea
        DrawerHost.snapshotViewArea(viewArea)
        try { if (DrawerHost.observer !== null) { DrawerHost.observer.disconnect(); DrawerHost.observer.observe(next) } } catch { /* ignore */ }
        // 让位观察器重挂到新 viewArea——否则重锚定后观察器仍看旧节点（已卸挂）
        try {
          if (DrawerHost.yieldObserver !== null) {
            DrawerHost.yieldObserver.disconnect()
            DrawerHost.yieldObserver.observe(viewArea, { attributes: true, attributeFilter: ['style'] })
          }
        } catch { /* ignore */ }
        this.refreshGeom()
        if (studioLayout.drawerOpen === true) DrawerHost.applyDrawer()
        else DrawerHost.restoreViewArea()
        this.notify()
      },

      /** 工作台内切换书目（浏览）：只换标题/反选标识；切书 = 恢复保证五路径之一，先还原宿主。 */
      setBook(novelId) {
        if (this.novelId === novelId) return
        if (studioLayout.drawerOpen === true) studioLayout.setDrawer(false)
        this.novelId = novelId
        this.notify()
      },

      close() {
        // 关闭工作台 = 五路径之一——逐属性还原宿主对话窗
        DrawerHost.restoreViewArea()
        if (studioLayout.drawerOpen === true) {
          studioLayout.drawerOpen = false
          persistStudioState(studioLayout)
        }
        studioLayout.focus = false
        try { if (DrawerHost.observer !== null) DrawerHost.observer.disconnect() } catch { /* ignore */ }
        try { if (DrawerHost.fallback !== null) DrawerHost.fallback.disconnect() } catch { /* ignore */ }
        try { if (DrawerHost.yieldObserver !== null) DrawerHost.yieldObserver.disconnect() } catch { /* ignore */ }
        DrawerHost.detach()
        this.geom = null
        this.novelId = null
        this.active = false
        this.notify()
        studioLayout.notify()
      },

      subscribe(fn) {
        this.listeners.add(fn)
        return () => this.listeners.delete(fn)
      },
      notify() {
        for (const fn of this.listeners) fn()
      },
    }

    function useSplitSnap() {
      const [snap, setSnap] = useState(() => novelSplit.snapshot())
      useEffect(() => novelSplit.subscribe(() => setSnap(novelSplit.snapshot())), [])
      return snap
    }

    function useStudioSnap() {
      const [snap, setSnap] = useState(() => studioLayout.snapshot())
      useEffect(() => studioLayout.subscribe(() => setSnap(studioLayout.snapshot())), [])
      return snap
    }

    /** 关闭工作台（带章节脏稿守卫）：Esc / ✕ / 打开控制台前共用；成功关闭返回 true（用户取消 = false）。 */
    function closeWorkbench(t) {
      if (store.get().chapterDirty === true) {
        try {
          if (typeof window !== 'undefined' && typeof window.confirm === 'function'
            && window.confirm(t !== undefined ? t('dirtyCloseConfirm') : '当前章节有未保存的修改，关闭工作台将丢失，确定？') !== true) return false
        } catch { /* confirm 不可用：继续关闭 */ }
      }
      novelSplit.close()
      return true
    }

    // ── 会话状态镜像（零轮询：sessions.list ObservableSnapshot 订阅叶子字段）──
    /** BUG-005：由 ctx 派生**稳定响应式** selector hook。
     *
     *  取代旧 makeSessionsHook(svc)——旧实现按 apply 时取到的服务快照一次性冻结：0.1.2-rc.1
     *  的 sessions 服务由 dsh-api-session-controller 提供，其 inject 的 remote.* 命名空间经
     *  dsh-api-remotes **异步** apply（await ctx.remote.$mount 循环）挂载，而本插件 apply 只等
     *  同步依赖〔slots/connection/locale〕→ 冻结时点服务恒缺席 → 返回 null → 全部消费端
     *  永久降级（无状态点、无「找到的会话」、无会话联动退出）。
     *
     *  新契约：
     *  - **函数引用恒定**：无论服务是否就位都返回同一个函数——消费端
     *    `props.useSessions !== null ? props.useSessions(sel) : …` 的条件调用形态下每帧 hook
     *    调用次数恒定（「中途翻转不安全」的顾虑由函数身份永不变消解，变的只是内部解析结果）。
     *  - **holder 惰性解析**：每次解析经 ctx.get('sessions') 取当前服务（服务缺席/形状不合格
     *    → hook 返回 undefined，消费端 `?? null` / `?? []` 容错）。
     *  - **服务生命周期重订阅**：apply 的单一 internal/service 监听器在 sessions 增减时调用
     *    hook.refresh()——已挂载实例重解析 + 换订阅 + 重渲染（渲染期重算）；撤离时退订并回 undefined。
     *  - **强制重渲染扳机**：degraded 派生自非 React 面（launcher.sessions），派生值不变时
     *    也必须重渲染一次，否则降级态永不解除。
     *
     *  @param ctx - 客户端 Cordis 上下文（仅取用 .get('sessions')）。
     *  @returns 恒定的 selector hook（附 .refresh() 通知面）。 */
    function makeSessionsHookReactive(ctx) {
      const mounted = new Set() // 已挂载实例的 resync 回调（服务增减时逐个通知）
      /** 服务缺席时的**单例**快照（`getSnapshot` MUST NOT 每渲染新建对象——见下方 F1 说明）。 */
      const ABSENT_SNAP = { absent: true }
      /** 解析当前 sessions.list store；服务缺席或形状不合格返回 null（与原冻结实现同口径）。 */
      const resolveStore = () => {
        let svc
        try { svc = ctx !== null && ctx !== undefined && typeof ctx.get === 'function' ? ctx.get('sessions') : undefined } catch { return null }
        const listStore = svc === null || svc === undefined ? undefined : svc.list
        if (listStore === null || listStore === undefined
          || typeof listStore.getSnapshot !== 'function' || typeof listStore.subscribe !== 'function') return null
        return listStore
      }
      /** BUG-009：selector 求值收口——**渲染期**实时读当前快照；selector 可捕获闭合输入（如 boundId），
       *  故结果 MUST NOT 缓存进 useState（缓存值不会随输入变化重算）。 */
      const selectNow = (selector) => {
        try {
          const st = resolveStore()
          return st === null ? undefined : selector(st.getSnapshot())
        } catch { return undefined }
      }
      // ── F1（BUG-009 R1，RISK-008）：订阅/快照读取走 `useSyncExternalStore` ─────────────────────
      // 背景：BUG-009 把读取点从「缓存 state」改为「渲染期实时读快照」后，渲染期读**可变外部 store**
      // 缺 React 的并发一致性保证 ⇒ 并发渲染被中断/让出期间 store 变更时，同一提交内不同组件可能读到
      // 不同快照（**tearing**）。`useSyncExternalStore` 是 React 为此提供的唯一 API（宿主自身亦在用：
      // `@deepseek-ai/dsh-client-ui-commands/lib/client.js:937`）。
      // 两条实施约束（复审明示）：
      //  ① `getSnapshot` **不得**返回每渲染新建的对象（React 会判「持续变化」而无限重渲染）——
      //     本实现返回的是**服务快照本体**（`svc.list.getSnapshot()`，宿主 createSnapshotStore 的稳定
      //     引用）或工厂级单例 `ABSENT_SNAP`；selector **留在**读取侧（`selectNow`），不进 getSnapshot。
      //  ② 服务切换的订阅需**稳定包装**：`subscribeForCurrent` 在**工厂作用域**创建一次（引用恒定）。
      //     **如实陈述（R2 N-4 订正）**：React `useSyncExternalStore` 的订阅 effect 以 `[subscribe]`
      //     为依赖 ⇒ **本通道只在挂载时**按当时 store 订阅一次；引用恒定 ⇒ **换 store 时本通道不重订**
      //     （挂载时的退订函数保留至卸载）；挂载时服务缺席则本通道保持 noop（该窗口的订阅真空见
      //     CHANGELOG 遗留项）。**换 store 后的订阅由 effect 内 `resync` 通道承担**——两者**不可互相
      //     替代**（下「双通道」）。**回调转发**：React 传入的 `onStoreChange` MUST 原样转交 store
      //     （R1 **F-04** 订正：原实现另订阅 `noop`、丢弃该回调 ⇒ React 的变更通知链永不触发）。
      // 双通道（R1 F-04 后的**真实**分工，如实陈述）：
      //   · 本通道：向 React 报告「快照引用已变」⇒ 由 React 的提交后比对决定是否重渲染（tearing 防护）；
      //   · effect 内 `bump`/`setTick` 通道：承担 BUG-005 契约④「**派生值不变也强制重渲染**」（非 React
      //     面 `launcher.sessions` 变化时 usesync 会因快照引用未变而 bail-out，必须由该扳机兜住）
      //     —— 故两通道**不可互相替代**；通知时同一次 store 通知可能造成至多 2 次渲染（既有语义，非新增）。
      // 读取语义仍单点：`selectNow` 在渲染期实时求值 ⇒ BUG-009 的收敛语义不变。
      // ── F1：`useSyncExternalStore` 的 `getSnapshot`（**稳定引用**：快照本体或工厂级单例）──
      const getSnapshotForRender = () => {
        try { const st = resolveStore(); return st === null ? ABSENT_SNAP : st.getSnapshot() } catch { return ABSENT_SNAP }
      }
      /** F1：`subscribe` 的**稳定包装**（工厂作用域创建一次 ⇒ 引用恒定）：每次订阅**重新解析**当前
       *  store 并把 React 传入的 `onStoreChange` **原样转交**（R1 F-04 订正）；返回 React 要求的
       *  **退订函数**（非函数返回时回退 noop，契约形状与 `resolveStore` 的校验口径一致）。 */
      const subscribeForCurrent = (onStoreChange) => {
        const noop = () => { }
        try {
          const st = resolveStore()
          if (st === null) return noop
          const listener = typeof onStoreChange === 'function' ? onStoreChange : noop
          const off = st.subscribe(listener)
          return typeof off === 'function' ? off : noop
        } catch { return noop }
      }
      function useSessionsSel(selector) {
        // BUG-009：选中值**不缓存在 useState**——只在渲染期从 store 实时求值；订阅只作重渲染扳机。
        // 旧实现把结果冻进 state：镜像先更新（sessions.create 的 added 事件）、selector 的输入
        // （boundId，随 overview 轮询后到）后到位时，该帧仍返回旧值 ⇒ 卡片停「会话失效」，直到下一次
        // **无关**的 store 通知才偶然收敛（CLEAN-004 D-2 实测 ≥2′06″ 未收敛；run1 全程不收敛）。
        const [, setTick] = useState(0)
        useEffect(() => {
          let disposed = false
          let curStore = null
          let unsub = null
          /** 订阅回调/服务增减 → 强制重渲染（值不变也推进——degraded 输入含非 React 面 launcher.sessions）。 */
          const bump = () => { if (!disposed) setTick((n) => n + 1) }
          const detach = () => {
            const off = unsub
            unsub = null
            curStore = null
            if (typeof off === 'function') { try { off() } catch { /* ignore */ } }
          }
          const resync = () => {
            if (disposed) return
            const st = resolveStore()
            if (st !== curStore) {
              detach()
              if (st !== null) {
                curStore = st
                try { unsub = st.subscribe(bump) } catch { unsub = null }
              }
            }
            bump()
          }
          resync()
          mounted.add(resync)
          return () => {
            disposed = true
            mounted.delete(resync)
            detach()
          }
        }, [])
        useSyncExternalStore(subscribeForCurrent, getSnapshotForRender)
        return selectNow(selector)
      }
      /** 服务增减通知：让所有已挂载实例重解析 + 重订阅 + 强制重渲染（无挂载实例时为空操作）。 */
      useSessionsSel.refresh = () => {
        for (const resync of Array.from(mounted)) { try { resync() } catch { /* ignore */ } }
      }
      return useSessionsSel
    }

    /** 会话条目 → 状态点四态（待决 > 完成 > 工作中 > 空闲）；entry 缺席 = stale（会话失效）。 */
    function statusOfEntry(entry) {
      if (entry === null || entry === undefined) return 'stale'
      if (entry.pendingInteraction !== undefined && entry.pendingInteraction !== null) return 'need'
      if (entry.completed === true) return 'done'
      if (entry.running === true) return 'busy'
      return 'idle'
    }

    function BindDot(props) {
      const st = props.st ?? 'none'
      return el('span', { className: 'nv-dot', 'data-st': st, title: props.title ?? '', style: { display: 'inline-block' } })
    }

    // ── 启动指令文案（新书「开始」/旧书「继续」）──────────────────────────
    // CLEAN-007 F9（UX-012-R1）：第 4 形参（强制新建）与其短路分支已删——唯一 4 参调用随自动启动链
    // 在 UX-012 退役，残留分支**不可达**（全仓无 4 参调用点；smoke 以「零残留」为负断言锁定）。
    // 新书判定只由 `completedStages`/`totalChapters` 承担，与创作台 `isNewBook`（SplitWorkspace）
    // **同判据**、行为等价。
    function launchMsgOf(novels, id, title, launchOpts) {
      const n = novels.find((x) => x.id === id)
      const isNew = n !== undefined && (n.completedStages ?? []).length === 0 && (n.totalChapters ?? 0) === 0
      const base = (isNew ? '开始小说创作工作流' : '继续小说创作工作流') + `：《${title}》（目录 ${id}）`
      // UX-063 P0-a 第②步返工（用户 2026-10-25 裁决）：首页按钮 = 真触发工作流，指令必须与按钮文案一致。
      // chapter = 实际下一章号（max(现有章号)+1，由调用方从 detail 派生）；无 opts 时保持历史指令不变。
      const opt = launchOpts !== null && launchOpts !== undefined ? launchOpts : null
      const num = opt !== null && Number.isInteger(opt.chapter) && opt.chapter > 0 ? opt.chapter : null
      if (num === null) return base
      if (opt.mode === 'new') return base + `：请新建并撰写第 ${num} 章`
      if (opt.mode === 'continue') return base + `：继续写第 ${num} 章`
      return base
    }

    // ── 动作控制器（模块级；apply 时注入 api / sessions 服务）──────────────
    const launcher = {
      api: null,
      sessions: null,
      seq: 0,
      pluginOpened: new Set(),
      /** BUG-011：宿主服务名解析器（apply 注入 `(name) => ctx.get(name)`）——供 0.2.0
       *  后到/未 inject 的服务做 try/catch 惰性探测（uiWorkspace 等）；null = 未注入（旧调用形态）。 */
      resolveSvc: null,
      setup(opts) {
        launcher.api = opts.api
        launcher.sessions = opts.sessions
        launcher.resolveSvc = typeof opts.resolveService === 'function' ? opts.resolveService : null
      },
      apiHas(domain, method) {
        return launcher.api !== null && launcher.api !== undefined && launcher.api[domain] !== undefined
          && typeof launcher.api[domain][method] === 'function'
      },
      /** 打开/切换会话（双表面，BUG-011）；两通道皆不可用返回 false。
       *  0.1.x：sessions.open(sessionId)。
       *  0.2.0：sessions.open 消失——回退 ui-workspace 服务 openSession(id)
       *  （宿主 ui-chat 同款消费；ctx.get 经 resolveSvc 惰性探测 + try/catch——该服务不在
       *  本插件 dsh.client.inject 表内，硬访问会抛 BUG-003 形态错误）。
       *  UX-010④：自发切换的目标会话记入 pluginOpened（一次性豁免）——控制台的
       *  current 联动只关「用户点侧栏其他会话」，本插件路径（卡片打开/找到会话/
       *  新建/绑定链）各自显式关控制台或走挤法降级保持打开，不因 current 变化误关。 */
      open(sessionId) {
        const markOpened = () => {
          launcher.pluginOpened.add(sessionId)
          // UX-014⑧：分栏侧独立豁免令牌（见 novelSplit.pluginOpenTokens 注释）
          try { novelSplit.pluginOpenTokens.add(sessionId) } catch { /* ignore */ }
        }
        const s = launcher.sessions
        if (s !== null && s !== undefined && typeof s.open === 'function') {
          try {
            s.open(sessionId)
            markOpened()
            return true
          } catch { return false }
        }
        if (launcher.resolveSvc !== null) {
          try {
            const ws = launcher.resolveSvc('uiWorkspace')
            if (ws !== null && ws !== undefined && typeof ws.openSession === 'function') {
              ws.openSession(sessionId)
              markOpened()
              return true
            }
          } catch { /* 服务缺席（inject 未含）⇒ 通道不可用 */ }
        }
        return false
      },
      /** 绑定写入：先读现值（overview.bindings）再合并——不整表覆盖。
       *  N4：读-合并-写非原子——毫秒级间隙内另一绑定写入会丢对方刚写的键（last-write-wins
       *  整表覆盖）。已知可接受取舍：单用户同时绑多本书的概率极低，且回环单连接顺序化；
       *  后续若需强一致，走宿主原子 patch（settings 增 merge 语义或专用 API），客户端仅发增量。 */
      async bindSession(novelId, sessionId) {
        if (!(launcher.apiHas('settings', 'update'))) return { ok: false, error: 'api' }
        try {
          const fresh = await apiJson('/novel-writing/api/overview')
          const cur = fresh !== null && typeof fresh === 'object' && fresh.bindings !== null && typeof fresh.bindings === 'object' ? fresh.bindings : {}
          const r = await launcher.api.settings.update({ ns: 'novel-writing', patch: { bindings: { ...cur, [novelId]: sessionId } } })
          if (r.result.ok !== true) return { ok: false, error: rpcErr(r.result) }
          return { ok: true }
        } catch (e) {
          return { ok: false, error: errOf(e) }
        }
      },
      /**
       * 创建链**单点收口**（CLEAN-007 F2 / 收口 UX-012-R1 F2 与 CLEAN-004 ⑤ A-1）：把「未绑定书首次
       * 进入」的 a/b/c 三段集中到唯一实现，两个消费点共用，杜绝创建链双事实源（改一处漏另一处无测试可察）。
       *
       *   a) 定位落点：`rootBasis` 非空 → `workspace.list` 命中同 path 的工作区 ⇒ `{workspaceId}`（会话进入
       *      工作区组）；未命中/不可用 → 回退 `{cwd: rootBasis + '/' + novel.id}`（`rootBasis` 空 ⇒ 裸 `novel.id`）
       *   b) `sessions.create` → sessionId（`result.ok !== true` ⇒ `sessionCreatePrefix + rpcErr`；
       *      形状不合格 ⇒ `sessionCreatePrefix + unknownErr`）
       *   c) `agentPresets.select('novel-writing')`（`apiHas` 守卫——旧宿主无该域时**本步骤跳过**，
       *      与合并前 `openCtl.autoCreate` 同口径）；失败 ⇒ `presetFailPrefix + err + presetFailHint`
       *   d) `bindSession`（失败**不阻断**——由调用方决定提示与后续动作，与合并前两处同口径）
       *
       * **本函数不提示、不打开、不切视图、不改 busy**——只做链本身并返回结构化结果；
       * 「提示面/是否打开」由调用方决定（合并前两处唯一差异即此处）：
       *   · `openCtl.autoCreate`（控制台/抽屉卡片 → 打开创作台）：`ctx.notice` 提示 + `open` + `ensureSplit`
       *   · `bindNewSessionCtl`（创作台工作流控制条「绑定新会话」）：`setBarNotice` 提示且**不打开**（仅绑定）
       * 异常不在此吞（`workspace.list` 单点 try/catch 回退），由调用方 catch 出 `sessionCreatePrefix + errOf`，
       * 与合并前两处的 catch 文案一致。
       *
       * @param {{id:string,title:string}} novel 目标书目（`id` 用于 cwd 回退与绑定键）。
       * @param {{t:Function,rootBasis:string,requirePreset?:boolean}} opts `t` = 调用方 i18n 取词函数
       *   （launcher 为模块级对象、无 i18n 上下文，故由调用方注入）；`rootBasis` = 小说根路径（可为 `''`）；
       *   `requirePreset` = true 时把 `agentPresets.select` 缺失视为缺面错误（`sessionsMissing`），
       *   否则退回 skip 口径（`openCtl.autoCreate` 的历史行为）。
       * @returns {Promise<{ok:boolean,sessionId:string|null,bound:boolean,errorText:string|null}>}
       *   注（CLEAN-007 R1 C-9）：原返回值含 `step`（'api'|'create'|'preset'）——两消费点均未消费
       *   （全仓 `.step` 零读取）⇒ 已删，避免「按步分类」的假语义；失败归因由 `errorText` 承载。
       */
      async createSessionFor(novel, opts) {
        const t = opts.t
        const rootBasis = typeof opts.rootBasis === 'string' ? opts.rootBasis : ''
        const needPreset = opts.requirePreset === true
        if (!launcher.apiHas('sessions', 'create') || (needPreset === true && !launcher.apiHas('agentPresets', 'select'))) {
          return { ok: false, sessionId: null, bound: false, errorText: t(needPreset === true ? 'sessionsMissing' : 'apiError') }
        }
        // a) 优先 workspaceId（会话进入工作区组）；workspace.list 不可用/未命中 → root+id 构造 cwd
        let createArg = rootBasis !== '' ? { cwd: joinNovelRoot(rootBasis, novel.id) } : { cwd: novel.id }
        try {
          if (launcher.apiHas('workspace', 'list')) {
            const wr = await launcher.api.workspace.list({})
            if (wr.result.ok === true && Array.isArray(wr.result.value?.items)) {
              const hit = wr.result.value.items.find((w) => w.path === rootBasis)
              if (hit !== undefined && hit !== null) createArg = { workspaceId: hit.workspaceId }
            }
          }
        } catch { /* workspace.list 失败 → 回退 cwd 构造 */ }
        const r1 = await launcher.api.sessions.create(createArg)
        if (r1.result.ok !== true) return { ok: false, sessionId: null, bound: false, errorText: t('sessionCreatePrefix') + rpcErr(r1.result) }
        const sessionId = r1.result.value !== null && r1.result.value !== undefined ? r1.result.value.sessionId : undefined
        if (typeof sessionId !== 'string' || sessionId === '') return { ok: false, sessionId: null, bound: false, errorText: t('sessionCreatePrefix') + t('unknownErr') }
        // b) 预设挂载：失败 → 明确告知（会话已建）并停止——未挂预设不绑定不打开（可手动重试）
        try {
          if (launcher.apiHas('agentPresets', 'select')) {
            const r2 = await launcher.api.agentPresets.select({ sessionId, agentPreset: 'novel-writing' })
            if (r2.result.ok !== true) throw new Error(rpcErr(r2.result))
          }
        } catch (e) {
          return { ok: false, sessionId, bound: false, errorText: t('presetFailPrefix') + errOf(e) + t('presetFailHint') }
        }
        // c) 绑定：失败仅回报（`ok:true` + `bound:false`），是否继续打开由调用方决定（历史口径：不阻断打开）
        const b = await launcher.bindSession(novel.id, sessionId)
        return b.ok === true
          ? { ok: true, sessionId, bound: true, errorText: null }
          : { ok: true, sessionId, bound: false, errorText: t('bindFailPrefix') + (b.error === 'api' ? t('apiError') : b.error) }
      },
      /** 向绑定会话发送开始/继续指令（queue 模式）。launchOpts = { mode:'continue'|'new', chapter:n }
       *  （UX-063 P0-a② 返工：首页 CTA / 新建章复用本通道并带章号语义；缺省 = 历史指令）。 */
      async promptLaunch(sessionId, novel, novels, launchOpts) {
        if (!(launcher.apiHas('sessions', 'prompt'))) return { ok: false, error: 'api', msg: null }
        const msg = launchMsgOf(novels, novel.id, novel.title, launchOpts ?? null)
        try {
          const r = await launcher.api.sessions.prompt({ sessionId: sessionId, mode: 'queue', content: [{ type: 'text', text: msg }] })
          if (r.result.ok !== true) return { ok: false, error: rpcErr(r.result), msg }
          return { ok: true, msg }
        } catch (e) {
          return { ok: false, error: errOf(e), msg }
        }
      },
      /** 打开分栏（挤法）：sessions.open 后会话根未就绪时短重试；失败回调 onFail（不调布局）。 */
      ensureSplit(novelId, onFail) {
        const seq = ++launcher.seq
        const attempt = (n) => {
          if (seq !== launcher.seq) return
          if (novelSplit.active && novelSplit.novelId === novelId) return
          if (novelSplit.open(novelId)) return
          if (n >= 12) {
            if (typeof onFail === 'function') onFail()
            return
          }
          try {
            if (typeof window !== 'undefined' && typeof window.setTimeout === 'function') window.setTimeout(() => attempt(n + 1), 250)
          } catch { /* 无定时器：放弃重试 */ }
        }
        attempt(0)
      },
    }

    // ── 打开创作工作台共享链（UX-014⑦）────────────────────────────────────
    /** 控制台卡片与侧栏抽屉卡片共用的「打开某书到创作工作台」控制器（单一事实源——
     *  与 NvConsole 旧 openBook 同一逻辑，不复制第三份）：已绑定 → 切会话+开分栏；
     *  未绑定 → 开卡自动链（workspace 定位 → 建会话 → 挂预设 → 写绑定 → 打开）；
     *  会话失效 → 引导重绑；降级 → 提示。ctx = { t, bindings, degraded, wsRoot,
     *  notice(msg), setBusy(bool) }——UI 消费点各自提供提示面与忙碌态。 */
    const openCtl = {
      busy: false,
      async open(novel, st, ctx) {
        if (openCtl.busy === true) return
        if (ctx.degraded === true) { ctx.notice(ctx.t('sessionsMissing')); return }
        if (st === 'stale') { store.set({ bind: { novelId: novel.id, stale: true } }); return }
        if (st === 'none') { await openCtl.autoCreate(novel, ctx); return }
        if (confirmSwitchSelect(novel.id, ctx.t) !== true) return
        ctx.notice('')
        // 审查 QA-06：open 返回值不能丢——两通道都缺时 `ensureSplit` 仍会在**当前显示的会话**
        // 上开台（书 B 的工作台套在会话 A 上）。失败即提示并放弃开台。
        if (launcher.open(ctx.bindings[novel.id]) !== true) { ctx.notice(ctx.t('sessionsMissing')); return }
        // 分栏打开时互斥自动关控制台；挤法失败（无会话根）降级 = 保持现状 + 提示
        launcher.ensureSplit(novel.id, () => ctx.notice(ctx.t('openFailHint')))
      },
      /** 未绑定书目首次点击：自动创建会话并关联（UX-013 链；无 prompt——启动归创作台 ▶）。
       *  CLEAN-007 F2：创建链 a/b/c 与创作台「绑定新会话」共用 `launcher.createSessionFor`
       *  （单一事实源）；本函数只保留两消费点的**差异面** = 提示面 + 打开/分栏 + busy 语义。 */
      async autoCreate(novel, ctx) {
        // 缺面早退保持原状（不走 busy 置位/复位——与合并前同口径）；链内另有同判据守卫（供另一消费点复用）
        if (!launcher.apiHas('sessions', 'create')) { ctx.notice(ctx.t('apiError')); return }
        openCtl.busy = true
        if (typeof ctx.setBusy === 'function') ctx.setBusy(true)
        try {
          const r = await launcher.createSessionFor(novel, { t: ctx.t, rootBasis: ctx.wsRoot })
          if (r.ok !== true) { ctx.notice(r.errorText); return }
          // 绑定失败仅提示，不阻断打开（errorText 即 bindFailPrefix 文案）
          if (r.bound !== true) ctx.notice(r.errorText)
          if (confirmSwitchSelect(novel.id, ctx.t) !== true) return
          // d) 打开 + 分栏（挤法失败降级 = 保持现状 + 提示）；QA-06：打开失败不再继续开台。
          if (launcher.open(r.sessionId) !== true) { ctx.notice(ctx.t('sessionsMissing')); return }
          launcher.ensureSplit(novel.id, () => ctx.notice(ctx.t('openFailHint')))
          if (r.bound === true) { bindProjection.note(novel.id, r.sessionId, null); ctx.notice(ctx.t('autoBindDone', novel.title)) }
        } catch (e) {
          ctx.notice(ctx.t('sessionCreatePrefix') + errOf(e))
        } finally {
          openCtl.busy = false
          if (typeof ctx.setBusy === 'function') ctx.setBusy(false)
        }
      },
    }

    /**
     * 绑定投影（BUG-014 / 审查 QA-01~03、QA-07、QA-10）：**绑定会话的唯一读口径**。
     *
     * 问题：overview 轮询（默认 2s）与 sessions 镜像各自滞后于「绑定写入成功」这一事实。若各处
     * 直接读 `overview.bindings[novelId]`，刚绑定成功后的窗口里会出现：状态行「未绑定」/「会话失效」、
     * ▶ 把指令发到**旧会话**、抽屉被拉回旧会话、旁路入口（侧栏书卡）重复建会话。
     *
     * 两个投影，职责分离（P-01：不长期遮蔽服务器事实）：
     *   · `entry` = 值投影：仅当服务器值仍等于**写入前的旧值**时用新值覆盖；服务器追上同值、
     *     出现第三方写入（既非新值也非旧值）、或换书 ⇒ 立即让位。
     *   · `recent` = 过渡态标记：仅用于状态文案（「同步中」而非「会话失效」），10s TTL。
     * 只在**写入成功**后登记（QA-02：失败绝不投影）。
     */
    const BIND_SETTLE_MS = 10000
    const bindProjection = {
      entry: null,   // { novelId, sessionId, prevServer }
      recent: null,  // { novelId, sessionId, at }
      note(novelId, sessionId, prevServer) {
        const prev = prevServer === undefined ? null : prevServer
        bindProjection.entry = { novelId, sessionId, prevServer: prev }
        bindProjection.recent = { novelId, sessionId, at: Date.now() }
      },
      clear() { bindProjection.entry = null; bindProjection.recent = null },
      /** 纯读取：本项目应显示的绑定 id（无投影或已让位 = 服务器值）。 */
      value(novelId, serverValue) {
        const server = serverValue === undefined ? null : serverValue
        const e = bindProjection.entry
        if (e === null || e.novelId !== novelId) return server
        if (server === e.sessionId) return server
        if (server !== null && server !== e.prevServer) return server // 第三方写入 ⇒ 让位
        return e.sessionId
      },
      /** 渲染后让位判定（effect 调用）：已追上 / 已分叉 / 换书 ⇒ 清投影。 */
      sweep(novelId, serverValue) {
        const e = bindProjection.entry
        if (e === null) return
        const server = serverValue === undefined ? null : serverValue
        if (e.novelId !== novelId || server === e.sessionId || (server !== null && server !== e.prevServer)) bindProjection.entry = null
        const r = bindProjection.recent
        if (r !== null && (r.novelId !== novelId || Date.now() - r.at > BIND_SETTLE_MS)) bindProjection.recent = null
      },
      /** 绑定刚写入、会话镜像尚未追上（状态文案用；不参与目标 id 决策）。 */
      settling(novelId) {
        const r = bindProjection.recent
        return r !== null && r.novelId === novelId && Date.now() - r.at <= BIND_SETTLE_MS
      },
    }

    /** 切书守卫（chapterDirty 确认）；返回 true = 可以切换。 */
    function confirmSwitchSelect(novelId, t) {
      if (novelId === store.get().selected) return true
      if (store.get().chapterDirty === true) {
        try {
          if (typeof window !== 'undefined' && typeof window.confirm === 'function'
            && window.confirm(t !== undefined ? t('dirtyConfirm') : '当前章节有未保存的修改，放弃并切换？') !== true) return false
        } catch { /* confirm 不可用：放行 */ }
      }
      store.set({ selected: novelId })
      if (novelSplit.active) novelSplit.setBook(novelId)
      return true
    }

    // ── 简易 Markdown 渲染（章节预览）────────────────────────────────────
    function renderInline(text) {
      const parts = []
      let rest = text
      const boldRe = /\*\*([^*]+)\*\*/
      while (rest.length > 0) {
        const m = rest.match(boldRe)
        if (m === null) { parts.push(rest); break }
        const before = rest.slice(0, m.index)
        if (before !== '') parts.push(before)
        parts.push(el('strong', { key: parts.length }, m[1]))
        rest = rest.slice(m.index + m[0].length)
      }
      return parts
    }

    function renderContent(content) {
      const scenes = content.split(/^\s*---\s*$/m).filter((s) => s.trim() !== '')
      // UX-055⑤：正文排版节奏——15px/1.75 行高、段距 .75em、# 标题 16px/600 +
      // 下方 1px color-mix 分隔线（.nv-content 类样式承载双声明；内联仅余几何 margin）
      return el('div', { className: 'nv-content' }, scenes.map((scene, si) => {
        const paras = scene.trim().split('\n').map((p) => p.trim()).filter((p) => p !== '')
        const blocks = paras.map((p, pi) => {
          if (p.startsWith('# ')) return el('h2', { key: pi }, renderInline(p.slice(2)))
          if (p.startsWith('## ')) return el('h3', { key: pi }, renderInline(p.slice(3)))
          return el('p', { key: pi }, renderInline(p))
        })
        return el('div', { key: si, style: si > 0 ? { marginTop: '16px', paddingTop: '16px', borderTop: '1px dashed ' + TK.line } : {} }, blocks)
      }))
    }

    // ── 章节阅读/编辑 ───────────────────────────────────────────────────
    function ChapterPanel(props) {
      const t = props.t
      const novel = props.novel
      const [mode, setMode] = useState('read')
      // UX-064 S2 R2：选择态**单一事实源** = SplitWorkspace 的 selectedNum（左栏目录与稿纸共用）。
      // 组件不再维护第二份本地选择（旧 localSelected 已删——避免双模型）。
      const selected = typeof props.selectedNum === 'number' ? props.selectedNum : null
      const setSelected = (num) => {
        if (typeof props.onSelectNum === 'function') props.onSelectNum(num)
      }
      const [draft, setDraft] = useState('')
      const [baseDraft, setBaseDraft] = useState('')
      const [notice, setNotice] = useState('')
      const [busy, setBusy] = useState(false)
      // WB-04：保存成功后立即回显字数（不等下一轮轮询），并把提示渲染在**两种模式都可见**的位置。
      const [wordsNow, setWordsNow] = useState(null)
      // UX-064 S2：稿纸真实页码（由正文滚动几何推导，绝不硬编码 2 / 2；空章/加载/文件视图不显示）
      const paperRef = useRef(null)
      const [paperPage, setPaperPage] = useState(null)
      // 切换书目时复位选章与编辑态，避免残留上一本书的章节号/草稿。
      // S2 R2 P1-2：**只在书目真的变化时复位**（含卸载重挂时 ref 重置为当前书目 ⇒ 直接跳过）。
      // 真实探针实证：重开工作台时 detail 短暂为 null ⇒ ChapterPanel 卸载重挂；若挂载即复位，
      // 会把刚由 focusChapter 选中的第 2 章清回第 1 章（parent selectedNum 已被 intent 置 2）。
      const lastNovelRef = useRef(props.novelId)
      useEffect(() => {
        if (lastNovelRef.current === props.novelId) return
        lastNovelRef.current = props.novelId
        setSelected(null)
        setMode('read')
        setDraft('')
        setBaseDraft('')
        setNotice('')
      }, [props.novelId])

      // UX-063 P0-a② / S2 R2 P1-2：首页「打开第 N 章」章节意图——由 SplitWorkspace 传入
      // focusChapter，本组件消费并回调 onFocusHandled（旧 S1 链路恢复；S2 曾漏传导致永远打开第 1 章）。
      useEffect(() => {
        if (typeof props.focusChapter !== 'number') return undefined
        setSelected(props.focusChapter)
        setMode('read')
        setNotice('')
        if (props.fileSel !== null && typeof props.onFileClose === 'function') props.onFileClose()
        if (typeof props.onFocusHandled === 'function') props.onFocusHandled()
        return undefined
      }, [props.focusChapter])

      // WB-01/WB-02（P0）：章节切换的**唯一复位点**。左栏、文件视图、首页意图任一来源改变
      // `selected`，都必须退出编辑态并清空草稿——否则「抬头 = 新章、正文 = 旧章草稿」的保存
      // 会把旧章内容写进新章（数据损坏）；同时退出文件视图，避免抬头换章而正文仍是文件。
      // 脏稿确认在**发起切换处**完成（父级左栏 onClick / 本组件 select()），此处不再二次确认。
      const lastSelRef = useRef(selected)
      useEffect(() => {
        if (lastSelRef.current === selected) return
        lastSelRef.current = selected
        setMode('read')
        setDraft('')
        setBaseDraft('')
        setNotice('')
        setWordsNow(null)
        if (props.fileSel !== null && typeof props.onFileClose === 'function') props.onFileClose()
      }, [selected])

      // selected 入 deps：切章立即重取；响应校验章号防错序串章
      const poll = usePoll(async () => {
        const id = typeof selected === 'number' ? selected : (novel.chapters.length > 0 ? novel.chapters[0].num : null)
        if (id === null) return null
        const q = await apiJson('/novel-writing/api/chapter?novel=' + encodeURIComponent(props.novelId) + '&chapter=' + id)
        return q.num === id ? q : null
      }, Math.max(500, props.pollMs ?? 2000), [props.novelId, props.pollMs, selected])

      const chapter = poll.data !== null ? poll.data : null
      const dirty = mode === 'edit' && draft !== baseDraft

      // 脏稿状态上抛到共享 store：关闭工作台/切书时可拦截确认（须在 early return 之前，hook 顺序恒定）
      useEffect(() => {
        store.set({ chapterDirty: dirty })
        return () => { store.set({ chapterDirty: false }) }
      }, [dirty, props.novelId])

      // UX-064 S2：真实页码测量（滚动容器几何；内容/模式变化即重测，无硬编码）
      const pageKey = poll.data !== null ? String(poll.data.content ?? '') : ''
      const contentTrim = poll.data !== null ? String(poll.data.content ?? '').trim() : ''
      const pageCountable = poll.data !== null && contentTrim !== '' && props.fileSel === null && mode === 'read'
      useEffect(() => {
        const node = paperRef.current
        if (node === null || pageCountable !== true) {
          setPaperPage(null)
          return undefined
        }
        const measure = () => {
          const h = node.clientHeight
          // BUG-016：正文区被压到不可测量（矮窗/被面板挤占）时**不出页码**。
          // 原先只在 h<=0 时早退，h=8 这类「几乎为 0」仍会算出 ceil(3964/8)=496 这种荒谬总数，
          // 用户看到「正文空白 + 1 / 469」——空白与荒谬页码同时出现。
          if (h < PAGE_MIN_H) { setPaperPage(null); return }
          const sh = node.scrollHeight
          // S3（简报 2.2）：页码只在**真实可滚正文**时出现——内容不足一屏（sh ≤ h）时隐藏，
          // 不再对空档正文渲染「1 / 1」；有滚动才有 cur/total。
          if (sh <= h + 1) {
            setPaperPage(null)
            return
          }
          const total = Math.max(2, Math.ceil(sh / h))
          const cur = Math.max(1, Math.min(total, 1 + Math.floor(node.scrollTop / h)))
          setPaperPage((prev) => (prev !== null && prev.cur === cur && prev.total === total ? prev : { cur, total }))
        }
        measure()
        let ro = null
        try { if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(measure); ro.observe(node) } } catch { /* ignore */ }
        try { node.addEventListener('scroll', measure) } catch { /* ignore */ }
        return () => {
          try { if (ro !== null) ro.disconnect() } catch { /* ignore */ }
          try { node.removeEventListener('scroll', measure) } catch { /* ignore */ }
        }
      }, [pageKey, mode, props.fileSel, pageCountable])

      if (novel.chapters.length === 0) {
        return el('div', { className: 'nv-sheet-empty', style: { padding: '32px' } }, t('studioNoChapter'))
      }

      const list = novel.chapters
      const active = chapter !== null ? chapter : null

      const confirmLoseDraft = () => dirty !== true || window.confirm('当前章节有未保存的修改，放弃并切换？')

      const select = (num) => {
        if (!confirmLoseDraft()) return
        setSelected(num)
        setMode('read')
        setNotice('')
        // UX-035：文件视图打开时点章节 → 退出文件视图，跳到该章节显示
        if (props.fileSel !== null && typeof props.onFileClose === 'function') props.onFileClose()
      }

      const startEdit = () => {
        if (active === null) return
        setDraft(active.content ?? '')
        setBaseDraft(active.content ?? '')
        setMode('edit')
        setNotice('')
        // UX-035：文件视图打开时点「编辑」→ 退出文件视图进入该章节编辑
        if (props.fileSel !== null && typeof props.onFileClose === 'function') props.onFileClose()
      }

      const exitEdit = () => {
        if (!confirmLoseDraft()) return
        setMode('read')
      }

      const save = (force) => {
        // WB-03：空正文**不再静默失败**——给出可读原因并留在编辑态（原先直接 return，
        // 用户看到的是「点了没反应 + 永远未保存」，且强制保存同样被同一守卫吞掉）。
        if (active === null) return
        if (draft === '') {
          setNotice('保存失败：正文不能为空（如需清空请保留一行文字）')
          return
        }
        // 并发冲突检测：编辑期间服务器版本已变（协调者新写）→ 确认后才覆盖
        if (typeof active.content === 'string' && active.content !== baseDraft) {
          const overwrite = window.confirm('该章节在编辑期间已被写入新版本（当前服务器版本 ' + active.words + ' 字）。\n确定用你的修改覆盖？\n（取消后可退出编辑重新进入，载入新版本再改）')
          if (overwrite !== true) return
        }
        setBusy(true)
        setNotice('')
        apiJson('/novel-writing/api/chapter', { novel: props.novelId, chapter: active.num, content: draft, force })
          .then((r) => {
            setNotice(force ? `已保存（强制）· ${r.words} 字` : `已保存 · ${r.words} 字`)
            setWordsNow(typeof r.words === 'number' ? r.words : null)
            setBaseDraft(draft)
            setMode('read')
          })
          .catch((e) => setNotice('保存失败：' + e.message))
          .then(() => setBusy(false))
      }

      // ── UX-064 S2：稿纸（paper sheet）——真实章节头/保存时间/页码，阅读↔编辑等价 ──
      const chapterMeta = active !== null && active !== undefined ? list.find((c) => c.num === active.num) ?? null : null
      const savedFmt = chapterMeta !== null && typeof chapterMeta.updatedAt === 'number' && chapterMeta.updatedAt > 0
        ? formatHomeSavedAt(new Date(chapterMeta.updatedAt).toISOString())
        : null
      const saveText = savedFmt !== null ? t('studioChapterSaved', savedFmt.day, savedFmt.time) : t('studioNoSave')
      const draftState = mode === 'edit' ? (dirty ? t('studioUnsaved') : t('studioEditing')) : t('studioDraft')
      const studioHead = el('div', { className: 'nv-sheet-head' },
        el('div', { className: 'nv-sheet-kicker' }, active !== null ? `第 ${active.num} 章` : ''),
        el('h1', { className: 'nv-sheet-title' }, active !== null ? (active.name !== '' ? active.name : `第${active.num}章`) : ''),
        el('div', { className: 'nv-sheet-sub' },
          el('span', { className: 'nv-sheet-state', 'data-dirty': dirty ? 'true' : undefined }, draftState),
          el('span', { className: 'nv-sheet-sep', 'aria-hidden': 'true' }, '·'),
          el('span', { className: 'nv-sheet-saved' }, saveText)),
        el('div', { className: 'nv-sheet-rule', 'aria-hidden': 'true' }),
        // WB-04：保存结果必须在**阅读态也可见**（原先只渲染在编辑态 actions 行，保存成功后
        // 立刻 setMode('read') ⇒ 提示被同帧卸载，用户拿不到「已保存 · N 字 / 强制」的确认）。
        notice !== '' ? el('div', { className: 'nv-sheet-notice', 'data-kind': notice.startsWith('保存失败') ? 'err' : 'ok', role: 'status' }, notice) : null,
      )
      const studioBody = active === null
        ? el('div', { className: 'nv-sheet-empty', 'aria-live': 'polite' },
            poll.error !== null
              ? t('studioLoadFailPrefix') + poll.error
              : t('studioLoadingChapter', typeof selected === 'number' ? selected : 1))
        : (props.fileSel !== null
            ? el('div', { className: 'nv-sheet-scroll nv-scroll' }, el(FilePreview, { novelId: props.novelId, path: props.fileSel, onClose: () => props.onFileClose() }))
            : (mode === 'read'
                ? el('div', { ref: paperRef, className: 'nv-sheet-scroll nv-scroll nv-prose' },
                    contentTrim === ''
                      ? el('div', { className: 'nv-sheet-empty' }, t('studioNoChapter'), el('button', { type: 'button', className: 'nv-sheet-start', onClick: startEdit }, t('studioStartFirst')))
                      : renderContent(contentTrim))
                : el('div', { className: 'nv-sheet-scroll nv-scroll' },
                    el('textarea', {
                      className: 'nv-sheet-edit nv-scroll',
                      value: draft,
                      onChange: (e) => setDraft(e.target.value),
                      onKeyDown: (e) => {
                        if ((e.ctrlKey === true || e.metaKey === true) && e.key === 's') {
                          e.preventDefault()
                          if (busy !== true) save(false)
                        }
                      },
                    }),
                    el('div', { className: 'nv-sheet-actions' },
                      el('button', { type: 'button', className: 'nv-sheet-save', disabled: busy, onClick: () => save(false) }, busy ? t('saving') : t('save') + '（Ctrl+S）'),
                      el('button', { type: 'button', className: 'nv-sheet-btn', disabled: busy, onClick: () => save(true) }, t('forceSave')),
                      el('button', { type: 'button', className: 'nv-sheet-btn', disabled: busy, onClick: exitEdit }, t('closed')),
                      dirty ? el('span', { className: 'nv-sheet-dirty' }, '● 未保存') : null,
                      notice !== '' ? el('span', { className: 'nv-sheet-notice', 'data-kind': notice.startsWith('保存失败') ? 'err' : 'ok' }, notice) : null)))
      )
      // P2-5：稿纸头（章序/字数/保存态/编辑）收进稿纸本体——1680 宽屏下不再横跨整列漂在空沟里，
      // 与 588–680 稿纸同宽；P2-4：页码仅在真实正文可滚时渲染（空章/加载/文件视图不出现 1 / 1）。
      const studioView = el('div', { className: 'nv-paper-area' },
        el('div', { className: 'nv-sheet-wrap' },
          el('article', { className: 'nv-sheet', 'aria-label': active !== null ? `第 ${active.num} 章正文` : undefined },
            el('div', { className: 'nv-paper-top' },
              el('div', { className: 'nv-paper-crumb' }, active !== null ? t('studioChapterOf', active.num, list.length) : ''),
              el('div', { className: 'nv-paper-actions' },
                active !== null && props.fileSel === null
                  ? el('span', { className: 'nv-paper-words' }, `${wordsNow !== null ? wordsNow : active.words} ${t('words')}`)
                  : null,
                el('span', { className: 'nv-paper-save', 'data-dirty': dirty ? 'true' : undefined }, dirty ? t('studioUnsaved') : t('studioSaved')),
                // UX-066：写作排版入口（纸页头 Aa；与设置页「写作排版」同 store 状态）
                active !== null && props.fileSel === null ? el(TypographyPicker, { t }) : null,
                active !== null && props.fileSel === null
                  ? el('button', { type: 'button', className: 'nv-paper-btn', title: mode === 'read' ? t('edit') : t('closed'), onClick: () => (mode === 'read' ? startEdit() : exitEdit()) }, mode === 'read' ? t('edit') : t('closed'))
                  : null)),
            studioHead,
            studioBody,
            paperPage !== null
              ? el('div', { className: 'nv-sheet-foot' }, t('studioPageOf', paperPage.cur, paperPage.total))
              : null)),
        el('div', { className: 'nv-paper-foot' }, props.focus === true ? t('studioFocusExit') : null),
      )
      return studioView
    }

    // ── 工作流右侧面板 ──────────────────────────────────────────────────
      // ── 工作流阶段定义（UX-041：标题栏居中统计横幅与左窗清单共用）──
      const NOVEL_STAGES = [
        ['work_type_selection', '作品类型'], ['platform_research', '平台调研'], ['competitor_analysis', '竞品分析'],
        ['genre_selection', '题材选择'], ['novel_confirmation', '作品确认'], ['creation_planning', '创作规划'],
        ['outline_writing', '大纲生成'], ['outline_review', '大纲三审'], ['chapter_outline', '章节细纲'],
        ['chapter_outline_review', '细纲三审'], ['content_generation', '正文生成'], ['human_ai_collaboration', 'AI 合规'],
        ['quality_review', '质量审查'], ['launch_strategy', '上架发布'], ['monetization_strategy', '变现策略'],
        ['data_monitoring', '数据监控'], ['reader_interaction', '读者互动'],
        ['opening_optimization', '开篇优化（可选）'], ['novel_style_learning', '风格学习（可选）'],
      ]

    function WorkflowPanel(props) {
      const t = props.t
      const novel = props.novel
      const state = novel.state ?? {}
      const info = state.project_info ?? {}
      const guardrails = state.guardrails ?? {}
      const stats = state.statistics ?? {}
      const stages = NOVEL_STAGES
      const currentStage = state.current_stage ?? null
      const known = stages.some(([id]) => id === currentStage)
      const stageName = (stages.find(([id]) => id === currentStage) ?? [])[1] ?? currentStage ?? '—'
      return el('div', null,
        el('div', { style: title }, t('workflow')),
        // UX-041：阶段+统计回到标题栏居中展示——左窗工作流面板不重复（门禁/清单/请求）
        el('div', { style: card },
          el('div', { style: { margin: '2px 0', color: TK.text } }, `${t('gates')}：`),
          // UX-055④：门禁卡 发布 ✓/✗ · 变现 ✓/✗ → 状态 chip（DEC-022 定向授权——状态表达类）
          el('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap', margin: '2px 0' } },
            el('span', { className: 'nv-chip', 'data-tone': guardrails.release_allowed === true ? 'ok' : 'danger' }, guardrails.release_allowed === true ? t('pubOn') : t('pubOff')),
            el('span', { className: 'nv-chip', 'data-tone': guardrails.monetization_allowed === true ? 'ok' : 'muted' }, guardrails.monetization_allowed === true ? t('monOn') : t('monOff')),
          ),
          el('div', { style: hint }, `AI路径 ${guardrails.latest_ai_path ?? '未评估'} · 偏离度 ${guardrails.latest_drift_score ?? '—'}`),
        ),
        el('div', { style: card },
          (currentStage !== null && known !== true
            ? el('div', { key: '_unknown', style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', margin: '2px 0', fontWeight: 600, color: TK.accent } },
                nvIcon('refreshCw', 12), ` ${currentStage}（当前）`)
            : null),
          stages.map(([id, name]) => {
            const done = (state.completed_stages ?? []).includes(id)
            const current = currentStage === id
            // UX-053：状态图标（✅→circle-check 绿 / 🔄→refresh-cw accent / ⬜→circle tertiary）
            const stIcon = done ? 'circleCheck' : current ? 'refreshCw' : 'circle'
            const stColor = done ? 'var(--nv-ok,#3fb950)' : current ? 'var(--nv-accent,#4f8ef7)' : 'var(--nv-fg-subtle,#6e7683)'
            // UX-055⑥：当前阶段行强化——accent 8% 底 + 左缘 2px accent 竖条（字重 600 收敛为行内既有）
            return el('div', { key: id, className: 'nv-wf-row', 'data-cur': current ? 'true' : undefined, style: { display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', margin: '2px 0', color: current ? TK.text : TK.text2, fontWeight: current ? 600 : 400 } },
              el('span', { style: { display: 'inline-flex', color: stColor } }, nvIcon(stIcon, 12)),
              el('span', { style: { flex: '1', minWidth: 0 } }, `${name}${current ? '（当前）' : ''}`))
          }),
        ),
        el('div', { style: card },
          el('div', { style: { margin: '2px 0', color: TK.text } }, `${t('requests')}：`),
          (novel.requests ?? []).length === 0
            ? el('div', { style: hint }, '无待处理')
            : novel.requests.map((r) => el('div', { key: r.id, style: { fontSize: '12px', margin: '2px 0' } },
                `[${r.status}] ${r.kind}${r.chapter !== null && r.chapter !== undefined ? ' 第' + r.chapter + '章' : ''}${r.note !== '' ? '：' + r.note : ''}`)),
        ),
      )
    }

    // ── 数据面板 ────────────────────────────────────────────────────────
    function DataPanel(props) {
      const t = props.t
      const novelId = props.novelId
      const detail = props.detail
      const [notice, setNotice] = useState('')
      const [busy, setBusy] = useState(false)
      // WB-12：草稿由**父级**持有（props.draft / props.onDraft）——切页签会卸载本组件，
      // 原先把 form 放在本地 state 里 ⇒ 六个已填数字连同日期在换页签时全部蒸发。
      // 现在草稿存放在 SplitWorkspace（不受页签卸载影响），返回页签即可原样继续填写。
      const form = props.draft
      const setForm = props.onDraft

      const ingest = () => {
        if (busy) return
        const rec = { date: form.date }
        for (const k of ['完读率', '读完率', '追读', '日增收藏', '收益']) {
          if (form[k] !== '') {
            const v = Number(form[k])
            if (!Number.isFinite(v) || v < 0) { setNotice(`「${k}」必须是非负数字`); return }
            rec[k] = v
          }
        }
        setBusy(true)
        setNotice('')
        apiJson('/novel-writing/api/data', { novel: novelId, records: [rec] })
          .then((r) => setNotice(`已入库 ${r.stored} 条 · 信号 ${r.signals.length} 条`))
          .catch((e) => setNotice('入库失败：' + e.message))
          .then(() => setBusy(false))
      }

      const signals = detail !== null ? detail.signals ?? [] : []
      const metrics = detail !== null ? detail.metrics ?? [] : []
      const recent = metrics.slice(-7).reverse()

      // UX-051（用户「信息太散了，这么点信息占那么多空间高度」）：**只改布局，不改内容**——
      // 文案全部保持原文（页标题/字段全名/提示语/脚注）；布局=表单改单行紧凑+内边距收紧
      // UX-055①：数值单元格 tabular-nums（表格全体数字等宽对齐）
      // UX-061-B：表格/信号/指标样式改类规则（.nv-dtbl / .nv-dsig / .nv-mono）
      // UX-055①：信号行/记录行数字对齐（单个数值用 tabular-nums）

      return el('div', null,
        el('div', { style: { ...title, fontSize: TYPO.page } }, t('data')),
        signals.length > 0
          ? el('div', { className: 'nv-dcard' },
              signals.map((s, i) => el('div', { key: i, className: 'nv-dsig', 'data-sev': s.severity === 'high' ? 'high' : 'mid' },
                el('b', null, `[${s.severity}] ${s.signal}`),
                el('span', null, `（${s.actual} · ${s.threshold}）→ ${s.action}`))))
          : el('div', { style: hint }, '暂无信号（入库后自动检测）'),
        recent.length > 0
          ? el('div', { className: 'nv-dcard' },
              el('div', { className: 'nv-dcard-title' }, '最近记录（新→旧，最多 7 行）'),
              el('div', { style: { overflowX: 'auto' } },
                el('table', { className: 'nv-dtbl' },
                  el('thead', null, el('tr', null,
                    ['日期', '完读率%', '读完率%', '追读%', '日增收藏', '收益'].map((h) => el('th', { key: h }, h)))),
                  el('tbody', null, recent.map((m, i) => el('tr', { key: i },
                    [m.date, m.完读率 ?? '—', m.读完率 ?? '—', m.追读 ?? '—', m.日增收藏 ?? '—', m.收益 ?? '—'].map((v, j) => el('td', { key: j, className: j === 0 ? undefined : 'nv-mono' }, String(v)))))))),
            )
          : null,
        el('div', { className: 'nv-dcard' },
          el('div', { className: 'nv-dcard-title' }, `${t('metrics')}（每日一行）`),
          el('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } },
            el('span', { style: { display: 'flex', alignItems: 'center', gap: '3px' } }, '日期 ', el('input', { style: { ...input, width: '110px' }, type: 'date', 'aria-label': '日期', value: form.date, onChange: (e) => setForm({ ...form, date: e.target.value }) })),
            el('span', { style: { display: 'flex', alignItems: 'center', gap: '3px' } }, '完读率% ', el('input', { style: { ...input, width: '60px' }, type: 'number', inputMode: 'decimal', 'aria-label': '完读率百分比', value: form.完读率, placeholder: '10.5', onChange: (e) => setForm({ ...form, 完读率: e.target.value }) })),
            el('span', { style: { display: 'flex', alignItems: 'center', gap: '3px' } }, '读完率% ', el('input', { style: { ...input, width: '60px' }, type: 'number', inputMode: 'decimal', 'aria-label': '读完率百分比', value: form.读完率, placeholder: '35', onChange: (e) => setForm({ ...form, 读完率: e.target.value }) })),
            el('span', { style: { display: 'flex', alignItems: 'center', gap: '3px' } }, '追读% ', el('input', { style: { ...input, width: '60px' }, type: 'number', inputMode: 'decimal', 'aria-label': '追读百分比', value: form.追读, placeholder: '60', onChange: (e) => setForm({ ...form, 追读: e.target.value }) })),
            el('span', { style: { display: 'flex', alignItems: 'center', gap: '3px' } }, '日增收藏 ', el('input', { style: { ...input, width: '60px' }, type: 'number', inputMode: 'numeric', 'aria-label': '日增收藏数', value: form.日增收藏, placeholder: '12', onChange: (e) => setForm({ ...form, 日增收藏: e.target.value }) })),
            el('span', { style: { display: 'flex', alignItems: 'center', gap: '3px' } }, '收益 ', el('input', { style: { ...input, width: '60px' }, type: 'number', inputMode: 'decimal', 'aria-label': '当日收益', value: form.收益, placeholder: '120', onChange: (e) => setForm({ ...form, 收益: e.target.value }) })),
            el('button', { style: { ...btn, background: TK.accent, color: 'var(--nv-on-accent,#fff)', border: 'none' }, disabled: busy, onClick: ingest }, busy ? '…' : t('ingest')),
            notice !== '' ? el('span', { style: { ...hint, marginLeft: '2px' } }, notice) : null,
          ),
        ),
        el('div', { style: hint }, '多平台自动化数据抓取：在本页签旁的「发布 → ⚙ 平台发布配置」里给平台配置 fetchCommand（stdout 输出 JSON 行 {date, 完读率, 追读…}），对话中说「抓取番茄数据入库」即可由协调者执行 novel_data_ingest(platform=…) 收口。'),
      )
    }

    // ── 发布面板 ────────────────────────────────────────────────────────
    function PublishPanel(props) {
      const t = props.t
      const api = props.api
      const novelId = props.novelId
      const detail = props.detail
      const platformEntries = props.platforms !== undefined && props.platforms.length > 0
        ? props.platforms
        : [{ name: '番茄小说', config: {} }, { name: '起点中文网', config: {} }, { name: '晋江文学城', config: {} }, { name: '七猫小说', config: {} }]
      const platforms = platformEntries.map((p) => p.name)
      const [notice, setNotice] = useState('')
      const [busy, setBusy] = useState(false)
      // WB-12：平台选择与「含已发布」勾选同样由父级持有，切页签不丢。
      const platform = props.draft.platform !== undefined && props.draft.platform !== '' ? props.draft.platform : platforms[0]
      const setPlatform = (v) => props.onDraft({ ...props.draft, platform: v })
      const rescope = props.draft.rescope === true
      const setRescope = (v) => props.onDraft({ ...props.draft, rescope: v })

      const chaptersAll = detail !== null ? detail.chapters ?? [] : []
      const pending = chaptersAll.filter((c) => c.published !== true)
      const chapters = rescope ? chaptersAll : pending

      const run = (mode) => {
        if (chapters.length === 0) { setNotice(rescope ? '没有章节' : '没有未发布章节（可勾选「含已发布」重发）'); return }
        setBusy(true)
        setNotice('')
        apiJson('/novel-writing/api/publish', { novel: novelId, platform, chapters: chapters.map((c) => c.num), mode })
          .then((r) => setNotice(`发布完成：${r.chapters.length} 章 → ${r.dir}${r.commandResult !== undefined && r.commandResult !== null ? `（命令 exit ${r.commandResult.exitCode}）` : ''}`))
          .catch((e) => setNotice('发布失败：' + e.message))
          .then(() => setBusy(false))
      }

      const log = detail !== null ? detail.publishLog ?? [] : []
      return el('div', null,
        el('div', { style: title }, t('publish')),
        el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
          el('select', { style: input, value: platform, onChange: (e) => setPlatform(e.target.value) },
            platforms.map((p) => el('option', { key: p, value: p }, p))),
          el('label', { style: { fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' } },
            el('input', { type: 'checkbox', checked: rescope, onChange: (e) => setRescope(e.target.checked) }),
            `含已发布（${chapters.length} 章）`),
          el('button', { style: { ...btn, background: TK.success, color: 'var(--nv-on-accent,#fff)', border: 'none' }, disabled: busy, onClick: () => run('export') }, busy ? '…' : '导出'),
          el('button', { style: { ...btn, color: TK.success }, disabled: busy, onClick: () => run('command') }, '导出+命令'),
          el('button', { style: btn, disabled: busy, onClick: () => run('manual') }, '仅清单'),
        ),
        notice !== '' ? el('div', { style: { ...hint, color: notice.startsWith('发布失败') ? TK.danger : TK.success, marginTop: '6px' } }, notice) : null,
        el('div', { style: card },
          // UX-055④：发布记录行 ✓/✗ 文本 → 行尾 6px 状态点（success/danger；.nv-status-dot）
          (log.length === 0 ? el('div', { style: hint }, t('noPublish')) : log.slice(0, 6).map((entry, i) => el('div', { key: i, style: { fontSize: '12px', margin: '2px 0', fontVariantNumeric: 'tabular-nums' } },
            `${entry.at.slice(0, 19).replace('T', ' ')} · ${entry.platform} · ${entry.mode} · ${(entry.chapters ?? []).length} 章`,
            el('span', { className: 'nv-status-dot', 'data-ok': entry.ok === true ? 'true' : undefined, 'aria-hidden': true, style: { marginLeft: '4px' } })))),
        ),
        el(PlatformConfigEditor, { api, platformEntries }),
        el('div', { style: hint }, '发布前协调者会校验 release_allowed 门禁；各平台后台无公开 API，导出产物 + 发布清单 + 可配置自动化命令。'),
      )
    }

    /** 业务配置（二）：平台发布配置——就在发布页签使用现场就地编辑。 */
    function PlatformConfigEditor(props) {
      const api = props.api
      const [notice, setNotice] = useState('')
      const savePlatform = (name, cfg, patch) => {
        // BUG-004 防护：api/settings 缺席走可读提示（与 SettingsPage 同类守卫，防未捕获 TypeError）
        if (api === null || api === undefined || api.settings === undefined || typeof api.settings.update !== 'function') {
          setNotice('保存失败：API unavailable')
          return
        }
        api.settings.update({ ns: 'novel-writing', patch: { platforms: { [name]: { ...cfg, ...patch } } } })
          .then((response) => {
            setNotice(response.result.ok === true ? `已保存 ${name} 配置` : '保存失败：' + (response.result.error?.message ?? '未知'))
          })
          .catch((e) => setNotice('保存失败：' + (e instanceof Error ? e.message : String(e))))
      }
      return el('details', { style: { ...card, margin: '8px 0' } },
        el('summary', { style: { cursor: 'pointer', fontSize: '13px', fontWeight: 600, color: TK.text } }, '⚙ 平台发布配置（模式 / 自动化命令 / 数据抓取）'),
        notice !== '' ? el('div', { style: { ...hint, margin: '4px 0', color: TK.success } }, notice) : null,
        props.platformEntries.map(({ name, config: cfg }) => el('div', { key: name, style: { margin: '8px 0 10px', paddingBottom: '8px', borderBottom: '1px dashed ' + TK.line } },
          el('div', { style: { fontWeight: 600, fontSize: '12px', marginBottom: '4px', color: TK.text } }, name),
          el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
            el('select', { style: input, value: cfg.mode ?? 'export', onChange: (e) => savePlatform(name, cfg, { mode: e.target.value }) },
              el('option', { value: 'export' }, '导出'),
              el('option', { value: 'command' }, '导出+命令'),
              el('option', { value: 'manual' }, '仅清单')),
            el('input', { key: name + '-cmd', style: { ...input, flex: 1, minWidth: '200px', fontSize: '11px' }, defaultValue: cfg.command ?? '', placeholder: '发布命令（mode=导出+命令时执行；env: DSH_DIST_DIR/DSH_PLATFORM）', onBlur: (e) => { if (e.target.value !== (cfg.command ?? '')) savePlatform(name, cfg, { command: e.target.value }) } }),
          ),
          el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' } },
            el('span', { style: { fontSize: '11px', color: TK.text2 } }, '数据抓取'),
            el('input', { key: name + '-fetch', style: { ...input, flex: 1, minWidth: '200px', fontSize: '11px' }, defaultValue: cfg.fetchCommand ?? '', placeholder: 'fetchCommand（stdout 输出 JSON 行；对话说「抓取' + name + '数据入库」触发）', onBlur: (e) => { if (e.target.value !== (cfg.fetchCommand ?? '')) savePlatform(name, cfg, { fetchCommand: e.target.value }) } }),
          ),
        )),
        el('div', { style: hint }, '模式：导出（dist 定稿+清单）/ 导出+命令（导出后执行命令，异步+超时保护）/ 仅清单。数据抓取由协调者经 novel_data_ingest(platform=…) 执行入库。'),
      )
    }

    // ── 文件树（workspace → 当前书目 novel-project）─────────────────────
    function buildTree(files) {
      const root = { name: '', dirs: {}, files: [] }
      for (const f of files) {
        const segs = String(f.path).split('/')
        let node = root
        for (let i = 0; i < segs.length - 1; i++) {
          if (node.dirs[segs[i]] === undefined) node.dirs[segs[i]] = { name: segs[i], dirs: {}, files: [] }
          node = node.dirs[segs[i]]
        }
        node.files.push(f)
      }
      return root
    }

    /** 收集目录全部路径（'a' / 'a/b' 形式，与 FileTreeNode 路径构造一致）——
     *  文件树默认折叠集初始化（UX-014③）。 */
    function collectDirPaths(root) {
      const out = []
      const walk = (node, prefix) => {
        for (const d of Object.values(node.dirs)) {
          const p = prefix === '' ? d.name : prefix + '/' + d.name
          out.push(p)
          walk(d, p)
        }
      }
      walk(root, '')
      return out
    }

    function FileTreeNode(props) {
      const node = props.node
      const depth = props.depth ?? 0
      const pathPrefix = props.pathPrefix ?? ''
      const collapsed = props.collapsed
      const onToggle = props.onToggle
      const selected = props.selected
      const onSelect = props.onSelect
      const pad = { paddingLeft: (depth * 12 + 6) + 'px' }
      const dirEntries = Object.values(node.dirs).sort((a, b) => a.name.localeCompare(b.name))
      const fileEntries = node.files.slice().sort((a, b) => a.path.localeCompare(b.path))
      // UX-053：行类化 .nv-ft-row（选中态/焦点态由 CSS 类控制——几何 padding/margin/缩进保持内联原值）；
      // glyph 参数改为图标节点（emoji → Lucide 内联；目录箭头 chevron-right，展开 rotate 90° 过渡）
      const row = (key, glyph, text, onClick, isSel, extra) => el('button', {
        key,
        onClick,
        title: extra ?? '',
        className: 'nv-ft-row',
        'data-sel': isSel === true ? 'true' : undefined,
        style: {
          display: 'block', width: '100%', textAlign: 'left', padding: '2px 6px', margin: 0,
          border: 'none',
          color: TK.text, cursor: 'pointer', fontSize: '12px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          ...pad,
        },
      }, [glyph, text])
      const children = []
      for (const d of dirEntries) {
        const dirPath = pathPrefix === '' ? d.name : pathPrefix + '/' + d.name
        children.push(row('dir-' + dirPath,
          // UX-053：目录箭头 ▸/▾ → chevron-right（展开 rotate 90°；CSS 过渡见 .nv-ft-glyph）
          el('span', { className: 'nv-ft-glyph', style: { transform: collapsed.has(dirPath) ? 'none' : 'rotate(90deg)' } }, nvIcon('chevronRight', 12)),
          d.name + '/', () => onToggle(dirPath), false, dirPath))
        if (!collapsed.has(dirPath)) {
          children.push(el(FileTreeNode, { key: 'sub-' + dirPath, node: d, depth: depth + 1, pathPrefix: dirPath, collapsed, onToggle, selected, onSelect }))
        }
      }
      for (const f of fileEntries) {
        children.push(row('file-' + f.path, nvIcon('fileText', 12), f.path.split('/').pop(), () => onSelect(f.path), selected === f.path, `${f.path} · ${f.size}B`))
      }
      return el('div', null, children)
    }

    function FilePreview(props) {
      const [state, setState] = useState({ loading: true, data: null, error: null })
      useEffect(() => {
        let alive = true
        setState({ loading: true, data: null, error: null })
        apiJson('/novel-writing/api/file?novel=' + encodeURIComponent(props.novelId) + '&path=' + encodeURIComponent(props.path))
          .then((data) => { if (alive) setState({ loading: false, data, error: null }) })
          .catch((e) => { if (alive) setState({ loading: false, data: null, error: e.message }) })
        return () => { alive = false }
      }, [props.novelId, props.path])
      const close = () => props.onClose()
      // UX-034：复用章节显示界面——文件视图渲染于中窗内容列（外层 nv-scroll 滚动，
      // 无 maxHeight 截断/无上边线嵌卡样式；头部 = 文件路径 + 关闭）
      return el('div', null,
        el('div', { style: { display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' } },
          el('span', { style: { fontSize: '13px', fontWeight: 600, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: TK.text, display: 'inline-flex', alignItems: 'center', gap: '4px' } },
            nvIcon('fileText', 12), props.path),
          el('button', { style: { ...btn, fontSize: '11px', padding: '1px 6px' }, onClick: close }, nvIcon('x', 12)),
        ),
        state.loading ? el('div', { style: hint }, '加载中…')
          : state.error !== null ? el('div', { style: { ...hint, color: TK.danger } }, state.error)
          : state.data.tooLarge === true ? el('div', { style: hint }, `文件过大（${state.data.size}B），请用编辑器打开`)
          : /\.md$/.test(props.path)
            ? el('div', { style: { fontSize: '12px', lineHeight: 1.8 } }, renderContent(state.data.content ?? ''))
            : el('pre', { style: { fontSize: '11px', margin: 0, whiteSpace: 'pre-wrap' } }, state.data.content ?? ''),
      )
    }

    /** 左窗文件树（UX-014①③）+UX-034：创作工作台关联具体小说——左窗只保留当前书目的
     *  novel-project 文件树（目录**默认全部折叠**）；折叠态内部自持，文件选中态由
     *  SplitWorkspace 持有（fileSel 受控）——文件内容显示在中窗内容列（复用章节显示
     *  界面），左窗不再渲染 FilePreview 小卡片。 */
    function LeftNav(props) {
      const t = props.t
      const detail = props.detail
      const selectedId = props.selectedId
      const [collapsed, setCollapsed] = useState(() => new Set())
      const fileSel = props.fileSel
      const onFileSel = props.onFileSel
      const collapseInitRef = useRef(false)
      const toggle = (name) => setCollapsed((prev) => {
        const next = new Set(prev)
        if (next.has(name)) next.delete(name)
        else next.add(name)
        return next
      })
      const tree = useMemo(() => buildTree(detail !== null ? detail.files ?? [] : []), [detail])
      // UX-014③：首次拿到书目文件树时把全部目录路径置入折叠集（默认全部收起）；
      // detail 未到或树无目录时等待下轮。之后用户展开优先（不被刷新重置）。
      useEffect(() => {
        if (collapseInitRef.current === true) return undefined
        if (detail === null || detail === undefined) return undefined
        const dirs = collectDirPaths(tree)
        if (dirs.length === 0) return undefined
        collapseInitRef.current = true
        setCollapsed(new Set(dirs))
        return undefined
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [detail])
      // UX-053：字重三档（700→600——Vercel 刻意不用 bold）
      const head = (text) => el('div', { style: { fontSize: '11px', fontWeight: 600, color: TK.text3, margin: '8px 0 4px', letterSpacing: '0.05em' } }, text)
      return el('div', { className: 'nv-scroll', style: { display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'auto' } },
        head('文件'),
        el(FileTreeNode, { node: tree, depth: 0, collapsed, onToggle: toggle, selected: fileSel, onSelect: onFileSel }),
        // UX-034：文件内容不再内嵌左窗——由中窗内容列复用章节显示界面渲染
      )
    }

    // ── 请求面板 ────────────────────────────────────────────────────────
    function RequestPanel(props) {
      const t = props.t
      // WB-12：同上——类型/章节号/备注三件已填内容由父级持有，切页签不丢。
      const kind = props.draft.kind
      const setKind = (v) => props.onDraft({ ...props.draft, kind: v })
      const note = props.draft.note
      const setNote = (v) => props.onDraft({ ...props.draft, note: v })
      const chapter = props.draft.chapter
      const setChapter = (v) => props.onDraft({ ...props.draft, chapter: v })
      const [notice, setNotice] = useState('')
      const [busy, setBusy] = useState(false)
      const submit = () => {
        if (busy) return
        const chapterNum = chapter.trim() === '' ? null : Number(chapter)
        if (chapterNum !== null && (!Number.isInteger(chapterNum) || chapterNum < 1)) {
          setNotice('章节号必须是正整数')
          return
        }
        setBusy(true)
        apiJson('/novel-writing/api/request', {
          novel: props.novelId, kind, chapter: chapterNum, note,
        }).then((r) => { setNotice(`已提交 ${r.id}（协调者会在下一步处理）`); props.onDraft({ ...props.draft, note: '', chapter: '' }) })
          .catch((e) => setNotice('提交失败：' + e.message))
          .then(() => setBusy(false))
      }
      const done = (id) => {
        apiJson('/novel-writing/api/request-done', { novel: props.novelId, id }).catch(() => setNotice('标记失败'))
      }
      return el('div', null,
        el('div', { style: title }, '向协调者提交请求（人工↔AI 高价值互动）'),
        el('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } },
          el('select', { style: input, value: kind, onChange: (e) => setKind(e.target.value) },
            [['optimize', '优化指定章节'], ['review', '审查指定章节'], ['publish', '发布推进'], ['data', '补录数据'], ['manual', '人工指令']].map(([v, l]) => el('option', { key: v, value: v }, l))),
          el('input', { style: { ...input, width: '80px' }, placeholder: '章节号', value: chapter, onChange: (e) => setChapter(e.target.value) }),
          el('input', { style: { ...input, flex: 1, minWidth: '160px' }, placeholder: '备注（希望 AI 关注什么）', value: note, onChange: (e) => setNote(e.target.value) }),
          el('button', { style: { ...btn, background: TK.accent, color: 'var(--nv-on-accent,#fff)', border: 'none' }, disabled: busy, onClick: submit }, busy ? '提交中…' : t('submit')),
        ),
        notice !== '' ? el('div', { style: { ...hint, marginTop: '6px' } }, notice) : null,
        el('div', { style: card },
          props.requests.length === 0
            ? el('div', { style: hint }, '无请求')
            : props.requests.map((r) => el('div', { key: r.id, style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', margin: '4px 0' } },
              el('span', null, `[${r.kind}]${r.chapter !== null && r.chapter !== undefined ? ' 第' + r.chapter + '章' : ''}${r.note !== '' ? '：' + r.note : ''}`),
              r.status === 'pending' ? el('button', { style: { ...btn, fontSize: '11px' }, onClick: () => done(r.id) }, t('requestDone')) : el('span', { style: hint }, '已完成'),
            )),
        ),
        el('div', { style: hint }, '提交后无需切回对话——下一轮或你直接说「处理工作台请求」时，协调者会用 novel_requests 看到并处理。'),
      )
    }

    // ── 设置页（UX-067：宿主设置对话框内的中性设置面，不再铺暖纸大卡）──────────────
    // 结构 = 标题区 / 外观（主题 + 写作排版）/ 运行（4 行）/ 诊断（折叠）/ 业务配置提示。
    // 纯展示组件 SettingsPageView 与数据容器 SettingsPage 分离（C-03）：前者可被 smoke 直接渲染
    // 核对结构（4 字体卡 / 4 字号 / 4 运行行 / details），后者只负责 describe/update 状态。
    function SettingsSwitchRow(props) {
      const on = props.checked === true
      return el('div', { className: 'nv-set-row', 'data-run-row': props.id },
        el('div', { className: 'nv-set-row-text' },
          el('div', { className: 'nv-set-row-title' }, props.label),
          el('div', { className: 'nv-set-row-help' }, props.help)),
        el('button', {
          type: 'button', className: 'nv-set-switch', role: 'switch',
          'data-on': on ? 'true' : 'false', 'aria-checked': on ? 'true' : 'false',
          'aria-label': props.label, onClick: () => props.onChange(on !== true),
        }, el('span', { className: 'nv-set-switch-thumb', 'aria-hidden': 'true' })),
      )
    }

    function SettingsPageView(props) {
      const t = props.t
      const api = props.api
      const value = props.value ?? {}
      const enabled = value.enabled !== false
      const change = props.change
      return el('div', { className: 'nv-settings' },
        el('header', { className: 'nv-set-head' },
          el('div', { className: 'nv-set-eyebrow' }, '插件'),
          el('div', { className: 'nv-set-head-main' },
            el('div', { className: 'nv-set-head-text' },
              el('h1', { className: 'nv-set-title' }, '小说写作'),
              el('p', { className: 'nv-set-sub' }, '工作台外观、运行与诊断')),
            el('span', { className: 'nv-set-pill', 'data-on': enabled ? 'true' : 'false' }, enabled ? '已启用' : '已停用'))),
        el('section', { className: 'nv-set-section', 'data-settings-section': 'appearance' },
          el('h2', { className: 'nv-set-sec-title' }, '外观'),
          el('div', { className: 'nv-set-card', 'data-set-card': 'theme' }, el(ThemeSettings, { t, embedded: true })),
          el('div', { className: 'nv-set-card', 'data-set-card': 'typography' }, el(TypographySettings, { t }))),
        el('section', { className: 'nv-set-section', 'data-settings-section': 'run' },
          el('h2', { className: 'nv-set-sec-title' }, '运行'),
          el('div', { className: 'nv-set-card nv-set-card-run' },
            el(SettingsSwitchRow, {
              id: 'enabled', label: '启用插件', checked: enabled,
              help: '关闭后拒绝全部变更与 API（503）',
              onChange: (next) => change({ enabled: next }),
            }),
            el('div', { className: 'nv-set-row', 'data-run-row': 'poll' },
              el('div', { className: 'nv-set-row-text' },
                el('div', { className: 'nv-set-row-title' }, '工作台轮询'),
                el('div', { className: 'nv-set-row-help' }, '实时生效；下限 500ms')),
              el('div', { className: 'nv-set-control' },
                el('input', {
                  key: 'poll-' + (value.pollMs ?? 2000), className: 'nv-set-input', type: 'number',
                  min: 500, step: 100, 'aria-label': '工作台轮询间隔（毫秒）',
                  defaultValue: value.pollMs ?? 2000,
                  onBlur: (e) => {
                    const n = Number(e.target.value) || 2000
                    if (n !== (value.pollMs ?? 2000)) change({ pollMs: Math.max(500, n) })
                  },
                }),
                el('span', { className: 'nv-set-unit' }, 'ms'))),
            el(SettingsSwitchRow, {
              id: 'presetAutoSync', label: '预设自动同步', checked: value.presetAutoSync !== false,
              help: '升级时自动更新「小说写作工作流」预设；关闭则保留你手改的预设',
              onChange: (next) => change({ presetAutoSync: next }),
            }),
            el('div', null,
              el(SettingsSwitchRow, {
                id: 'apiPublic', label: 'API 允许 LAN 访问', checked: value.apiPublic === true,
                help: '同一局域网内任何设备可无鉴权读取书稿，仅完全可信内网使用',
                onChange: (next) => change({ apiPublic: next }),
              }),
              value.apiPublic === true
                ? el('div', { className: 'nv-set-warn', role: 'note' }, '⚠ 已允许 LAN 访问：请只在完全可信的内网使用，用完立即关闭。')
                : null))),
        (props.notice ?? '') !== '' ? el('div', { className: 'nv-set-notice', role: 'status' }, props.notice) : null,
        el('section', { className: 'nv-set-section', 'data-settings-section': 'diagnostics' },
          el('details', { className: 'nv-set-details', 'data-settings-disclosure': 'diagnostics' },
            el('summary', { className: 'nv-set-summary' },
              el('span', null, t('diagTitle')),
              el('span', { className: 'nv-set-summary-meta' }, '只读')),
            el('div', { className: 'nv-set-details-body' }, el(DiagnosticsPanel, { api, t })))),
        el('section', { className: 'nv-set-section', 'data-settings-section': 'where' },
          el('h2', { className: 'nv-set-sec-title' }, '业务配置位置'),
          el('div', { className: 'nv-set-info' },
            el('div', { className: 'nv-set-info-title' }, '业务配置在工作台完成'),
            el('div', { className: 'nv-set-info-text' },
              '工作区、书籍与会话绑定 → 管理工作台；平台发布与数据抓取 → 工作台「发布」页签。')))
      )
    }

    function SettingsPage(props) {
      const t = props.t
      const api = props.api
      const [view, setView] = useState(null)
      const [loadError, setLoadError] = useState(null)
      const [notice, setNotice] = useState('')
      const refresh = () => {
        setLoadError(null)
        // BUG-004 防护：refresh 前守卫 api/settings 存在性——新宿主 remote.* 未就位或
        // 双表面皆缺时走可读错误态（复用 loadError + 重试钮），不再抛未捕获 TypeError 白屏
        if (api === null || api === undefined || api.settings === undefined || typeof api.settings.describe !== 'function') {
          setLoadError(t('apiError'))
          return
        }
        api.settings.describe({}).then((response) => {
          if (!response.result.ok) {
            setLoadError('读取设置失败：' + (response.result.error?.message ?? '未知'))
            return
          }
          const namespaces = response.result.value?.namespaces ?? []
          const ns = namespaces.find((entry) => entry.ns === 'novel-writing')
          if (ns === undefined) {
            setLoadError('settings 中没有 novel-writing 命名空间（插件宿主行未挂载？重启 DSH 后重试）')
            return
          }
          setView(ns)
        }).catch((e) => setLoadError('读取设置失败：' + (e instanceof Error ? e.message : String(e))))
      }
      useEffect(() => { refresh() }, [])
      const change = (patch) => {
        api.settings.update({ ns: 'novel-writing', patch }).then((response) => {
          setNotice(response.result.ok ? '已保存，重启后完全生效' : ('保存失败：' + (response.result.error?.message ?? '未知')))
          refresh()
        }).catch(() => setNotice('保存失败'))
      }
      if (loadError !== null) {
        return el('div', { className: 'nv-settings nv-settings-state' },
          el('div', { className: 'nv-set-state-card' },
            el('div', { className: 'nv-set-state-title' }, '无法读取设置'),
            el('div', { className: 'nv-set-state-msg' }, loadError),
            el('button', { type: 'button', className: 'nv-set-btn', onClick: refresh }, '重试')),
        )
      }
      if (view === null) {
        return el('div', { className: 'nv-settings nv-settings-state' },
          el('div', { className: 'nv-set-skeleton' },
            el('div', { className: 'nv-set-skeleton-line nv-set-skeleton-line-lg' }),
            el('div', { className: 'nv-set-skeleton-line' }),
            el('div', { className: 'nv-set-skeleton-block' }),
            el('div', { className: 'nv-set-skeleton-block' })))
      }
      return el(SettingsPageView, { t, api, value: view.value ?? {}, notice, change })
    }

    // ── COMPAT-005 D1：设置页「诊断」区（能力报告 = 契约运行时投影；只读）──────────
    /** 客户端侧探测项常数（键 = 唯一 probe id；取值 = 契约 items[].item）。
     * **单一事实源**：本常量 ↔ 契约 `clientProbes[]`（smoke 双向 ⊆ 机检）——面板**不**自列项清单，
     * 契约增删探测项时本处漏改即红（防「自指清单」零信号，沿用 REVIEW-COMPAT-004-R1 F5 强口径思路）。
     * 键被 CLIENT_PROBES 与契约 clientProbes[].probe 共用，作为报告投影的连接键。
     */
    const D_PROBE_ITEM = Object.freeze({
      'legacy-connection-api': '2.4',
      'remote-settings': '2.5',
      'remote-session': '2.6',
      'remote-workspace': '2.7',
      'remote-directory-picker': '2.8',
      'remote-agent-presets': '2.9',
      'dom-phase': '3.1',
      'dom-observers': '3.6',
    })

    /** 面 2/3 中**客户端已实现**的探测项（探针函数；返回 { ok, raw, detail }——`raw` = **原始命名空间肢**读数，
     *  `ok` = raw ∧ facade；仅 remote-* 五项区分两肢，其余项 raw 与 ok 同源或未设）。
     *  **代际判据（R1 返工 F1）**：`remote-*` = **原始服务命名空间在场**（`remoteNsPresent`）∧ facade 域可用
     *  （`facadeDomainUsable`）——禁止用 `api.<域>.<方法>` 形状单独反推代际（facade 在 remote.* 缺席时原样返回
     *  旧表面域对象）。**RB-03 触发源 = raw（R2 N1）**：facade 肢仅作展示，否则「原始服务在场 ∧ 装配面失效」会误报版本过旧。 */
    const CLIENT_PROBES = {
      'legacy-connection-api': () => ({ ok: hostLegacyApiSurface, raw: hostLegacyApiSurface, detail: 'legacy .api domain objects=' + hostLegacyApiSurface }),
      'remote-settings': (api) => { const raw = remoteNsPresent('remote.settings', 'update'); return { ok: raw && facadeDomainUsable(api, 'settings', 'describe'), raw, detail: 'raw remote.settings.update ∧ api.settings.describe' } },
      'remote-session': (api) => { const raw = remoteNsPresent('remote.session', 'create'); return { ok: raw && facadeDomainUsable(api, 'sessions', 'create'), raw, detail: 'raw remote.session.create ∧ api.sessions.create' } },
      'remote-workspace': (api) => { const raw = remoteNsPresent('remote.workspace', 'create') || workspacesSnapshotPresent(); return { ok: raw && facadeDomainUsable(api, 'workspace', 'list'), raw, detail: 'raw remote.workspace.create/workspaces 快照 ∧ api.workspace.list' } },
      'remote-directory-picker': (api) => { const raw = remoteNsPresent('remote.directoryPicker', 'pick'); return { ok: raw && facadeDomainUsable(api, 'host', 'pickDirectory'), raw, detail: 'raw remote.directoryPicker.pick ∧ api.host.pickDirectory' } },
      'remote-agent-presets': (api) => { const raw = remoteNsPresent('remote.agentPresets', 'select'); return { ok: raw && facadeDomainUsable(api, 'agentPresets', 'select'), raw, detail: 'raw remote.agentPresets.select ∧ api.agentPresets.select' } },
      'dom-phase': () => {
        if (typeof document === 'undefined' || document === null || typeof document.querySelectorAll !== 'function') return { ok: null, detail: 'no-dom' }
        // 契约 3.1 的同一 selector 口径（regionLiterals.domSelectors 在册）——命中数即宿主会话根约定实况
        const n = document.querySelectorAll('[data-phase]').length
        return { ok: n > 0, detail: 'phases=' + n }
      },
      'dom-observers': () => {
        const hasRO = typeof ResizeObserver === 'function'
        const hasMO = typeof MutationObserver === 'function'
        return { ok: hasRO && hasMO, detail: 'ResizeObserver=' + hasRO + ', MutationObserver=' + hasMO }
      },
    }

    /** 样式表语法自检（只读字符串解析，零 DOM 依赖）：var() 声明数 + 分栏规则数——
     *  用于如实呈现「令牌/布局引擎」的**语法面**状态；命中 0 说明样式表构造异常（不静默）。 */
    function diagStyleProbe() {
      try {
        const vars = (NV_STYLE.match(/var\(--dsw-[a-z0-9-]+/g) ?? []).length
        const rules = (NV_STYLE.match(/\.nv-(split|left|middiv|chdiv)/g) ?? []).length
        return { ok: vars > 0 && rules > 0, vars, rules }
      } catch {
        return { ok: null, vars: 0, rules: 0 }
      }
    }

    /**
     * RB-03 代理信号（验收③）：宿主 `remote.*` 服务族**全缺**而旧连接载体的 `.api` 域对象仍在
     * ⇒ 宿主仍是 0.1.x 旧 API 表面（remote.* 声明包族自 0.1.2-alpha.2 才有；见契约 versionFacts）——
     * 即**宿主版本低于最低支持**；文案不依赖 TP-4 宿主版本号（报告 host.version 恒 null 未证实），判据全来自客户端实测。
     * **判据来源（R1 返工 F1）**：`remote-*` 五项读数 = **原始服务命名空间**在场性（`ctx.get` 解析器
     * 求值），**不是** facade 域对象形状——facade 在 remote.* 缺席时原样返回旧表面域对象，形状反推
     * 会使本信号在真实旧宿主上恒不触发（`remotePresent` 恒真）。两个标记同在 makeHostApi 同点记录。
     * **触发源 = `raw`（R2 返工 N1）**：只读**原始肢**——facade 肢（`ok`）仅作展示；原读合并读数会让「原始服务在场 ∧ 装配面失效」误报为版本过旧（smoke D1③(g) 已固化为反例）。
     */
    function diagMinSupportSignal(checks) {
      const find = (k, field = 'ok') => { const f = checks.find((c) => c.id === k); return f !== undefined && f[field] === true }
      const remoteIds = ['remote-settings', 'remote-session', 'remote-workspace', 'remote-directory-picker', 'remote-agent-presets']
      const remotePresent = remoteIds.some((k) => find(k, 'raw'))   // 代际判据：原始命名空间肢
      const legacyPresent = find('legacy-connection-api')           // 标记式判定（R1 §6.2 保留）
      if (remotePresent || !legacyPresent) return { triggered: false, text: '' }
      return {
        triggered: true,
        text: '宿主版本低于最低支持（v1.0 起生效）：本插件要求的 remote.* 命名空间服务全部缺席，但检测到旧版连接的 .api 域对象表面——该表面自 0.1.2-rc.1 起已由 remote.* 服务取代。请升级宿主（DSH）到 v1.0 或以上。',
      }
    }

    /**
     * D1 报告投影（**纯函数**，无 DOM 依赖——smoke 直测载荷）：
     * 服务端报告（contract/items/probes/unprobed/notCovered/summary）+ 客户端运行期自检 →
     * 单一诊断报告。纪律：①报告项全部由**入参投影**产生（面板不自带状态清单，硬编码 = 违规）；
     * ②仅布尔/名称/版本（BC-05）——无路径/token/用户数据；③探测抛错如实记 null，不伪造绿。
     */
    function buildDiagReport({ api, server }) {
      const report = server !== null && server !== undefined && server.report !== undefined && server.report !== null ? server.report : null
      const contract = server !== null && server !== undefined && server.contract !== undefined && server.contract !== null ? server.contract : null

      let checks = []
      let checkErr = ''
      try {
        const a = api !== null && api !== undefined ? api : {}
        // F8（R1 返工）：**逐项** try——单点探针抛错只把该项降级为 ok:null（进 unprobed），
        // 不丢弃其余已完成读数（原实现整体 try ⇒ 一个探针抛错使面 2/3 全量退化为「未覆盖」，
        // 影响面与错误可见性不相称）。
        checks = Object.keys(CLIENT_PROBES).map((id) => {
          try {
            const r = CLIENT_PROBES[id](a)
            return { id, item: D_PROBE_ITEM[id], ok: r.ok === true ? true : r.ok === false ? false : null, raw: r.raw === true ? true : r.raw === false ? false : null, detail: r.detail }
          } catch (e) {
            return { id, item: D_PROBE_ITEM[id], ok: null, raw: null, detail: 'probe-error: ' + errOf(e) }
          }
        })
      } catch (e) { checkErr = errOf(e) }

      let style = { ok: null, vars: 0, rules: 0 }
      try { style = diagStyleProbe() } catch { style = { ok: null, vars: 0, rules: 0 } }
      const minSupport = diagMinSupportSignal(checks)

      // 契约项覆盖台账（键 = 契约 items[].item）
      const itemMeta = {}
      for (const it of (contract !== null && Array.isArray(contract.items) ? contract.items : [])) {
        itemMeta[it.item] = { face: it.face, kind: it.kind, necessity: it.necessity }
      }
      const serverProbes = report !== null && Array.isArray(report.probes) ? report.probes : []
      const serverUnprobed = report !== null && Array.isArray(report.unprobed) ? report.unprobed : []
      const notCovered = report !== null && Array.isArray(report.notCovered) ? report.notCovered : []
      const unprobedItems = new Set(serverUnprobed.map((u) => u.item))
      const clientIds = new Set(checks.map((c) => c.item))

      // ① 服务端探测行——**取自 report.probes 原项**（含 ok=null 的未探测项，如实呈现不判绿）
      const rows = serverProbes.map((p) => ({
        scope: 'server', item: p.item, kind: itemMeta[p.item] !== undefined ? itemMeta[p.item].kind : p.kind,
        state: p.ok === true ? 'ok' : p.ok === false ? 'missing' : 'unprobed',
        detail: [p.mode, p.domain, p.service, p.method, p.detail].filter((x) => x !== null && x !== undefined && x !== '').join(' · '),
      }))
      // ② 客户端自检行（面 2/3 已实现项）
      for (const c of checks) {
        rows.push({
          scope: 'client', item: c.item, kind: itemMeta[c.item] !== undefined ? itemMeta[c.item].kind : null,
          state: c.ok === true ? 'ok' : c.ok === false ? 'missing' : 'unprobed',
          detail: c.id + ' · ' + c.detail,
        })
      }

      // ③ 面覆盖摘要：面 1 来自服务端报告；面 2/3 = 客户端已探测数 vs 契约面内项数；
      //    面 4/5/6 = 0 探测（如实计未覆盖，不伪造状态）。
      const probeCount = {}
      for (const p of serverProbes) { const f = itemMeta[p.item] !== undefined ? itemMeta[p.item].face : p.face; probeCount[f] = (probeCount[f] ?? 0) + 1 }
      const okCount = {}
      for (const p of serverProbes) { if (p.ok !== true) continue; const f = itemMeta[p.item] !== undefined ? itemMeta[p.item].face : p.face; okCount[f] = (okCount[f] ?? 0) + 1 }
      const missingCount = {}
      for (const p of serverProbes) { if (p.ok !== false) continue; const f = itemMeta[p.item] !== undefined ? itemMeta[p.item].face : p.face; missingCount[f] = (missingCount[f] ?? 0) + 1 }
      const unprobedCount = {}
      for (const u of serverUnprobed) { const f = itemMeta[u.item] !== undefined ? itemMeta[u.item].face : 1; unprobedCount[f] = (unprobedCount[f] ?? 0) + 1 }
      for (const c of checks) { const f = itemMeta[c.item] !== undefined ? itemMeta[c.item].face : null; probeCount[f] = (probeCount[f] ?? 0) + 1; if (c.ok === true) okCount[f] = (okCount[f] ?? 0) + 1; else if (c.ok === false) missingCount[f] = (missingCount[f] ?? 0) + 1; else unprobedCount[f] = (unprobedCount[f] ?? 0) + 1 }

      const items = Object.keys(itemMeta)
      const itemTotal = items.length

      const faces = (contract !== null && Array.isArray(contract.faces) ? contract.faces : []).map((f) => {
        const inFace = items.filter((k) => itemMeta[k].face === f.id).length
        const probed = probeCount[f.id] ?? 0
        const ok = okCount[f.id] ?? 0
        const miss = missingCount[f.id] ?? 0
        const un = unprobedCount[f.id] ?? 0
        return { id: f.id, name: f.name, items: inFace, probed, ok, missing: miss, unprobed: un, notCovered: inFace - probed }
      })

      return {
        ok: report !== null,
        task: contract !== null && contract.task !== undefined ? contract.task : null,
        revision: contract !== null && contract.revision !== undefined ? contract.revision : null,
        schemaVersion: contract !== null && contract.schemaVersion !== undefined ? contract.schemaVersion : null,
        contract: { items: itemTotal, faces: Array.isArray(contract !== null && contract.faces) ? contract.faces.length : 0 },
        summary: report !== null && report.summary !== undefined && report.summary !== null
          ? report.summary
          : { total: 0, ok: 0, missing: 0, unprobed: 0 },
        hostVersion: report !== null && report.host !== undefined && report.host !== null ? report.host.version : null,
        rows,
        unprobed: serverUnprobed,
        notCovered,
        faces,
        checks,
        style,
        minSupport,
        clientProbeCount: checks.length,
        checkErr,
      }
    }

    /** D1 诊断面板：只读展示（无写入路径、无按钮除刷新）。数据源单一 = buildDiagReport 投影。 */
    function DiagnosticsPanel(props) {
      const t = props.t
      const [state, setState] = useState({ phase: 'loading', report: null, error: '' })
      const load = () => {
        setState({ phase: 'loading', report: null, error: '' })
        apiJson('/novel-writing/api/compat')
          .then((r) => {
            if (r === null || r === undefined || r.ok !== true) {
              setState({ phase: 'error', report: null, error: r !== null && r !== undefined && r.error !== undefined ? String(r.error) : 'unknown' })
              return
            }
            setState({ phase: 'ready', report: buildDiagReport({ api: props.api, server: r }), error: '' })
          })
          .catch((e) => setState({ phase: 'error', report: null, error: errOf(e) }))
      }
      useEffect(() => { load() }, [])

      if (state.phase === 'loading') return el('div', { className: 'nv-diag', style: hint }, t('diagLoading'))
      if (state.phase === 'error') {
        return el('div', { className: 'nv-diag' },
          el('div', { style: { ...hint, color: TK.danger } }, t('diagLoadFail') + state.error),
          el('button', { style: { ...btn, marginTop: '6px' }, onClick: load }, t('diagRefresh')),
        )
      }
      const rep = state.report
      const tone = (s) => (s === 'ok' ? 'ok' : s === 'missing' ? 'missing' : s === 'unprobed' ? 'unprobed' : 'none')
      const chip = (s) => el('span', { className: 'nv-diag-chip', 'data-tone': tone(s) },
        s === 'ok' ? t('diagProbesOk') : s === 'missing' ? t('diagProbesMissing') : s === 'unprobed' ? t('diagProbesUnprobed') : t('diagStNotCovered'))
      const cell = (style, content, key) => el('td', { key, style }, content)

      return el('div', { className: 'nv-diag' },
        el('div', { style: { ...hint, marginBottom: '6px' } }, t('diagDesc')),
        el('div', { style: { fontSize: '11.5px', color: TK.text3, marginBottom: '6px' } },
          t('diagContractLine', rep.contract.items, rep.contract.faces) + ' · ' + t('diagCoverLabel') + '：'
          + t('diagProbesOk') + ' ' + rep.summary.ok + ' / ' + t('diagProbesMissing') + ' ' + rep.summary.missing + ' / ' + t('diagProbesUnprobed') + ' ' + rep.summary.unprobed
          + (rep.hostVersion !== null ? ' · host ' + String(rep.hostVersion) : '')),
        el('button', { style: { ...btn, marginBottom: '6px' }, onClick: load }, t('diagRefresh')),

        // ── RB-03 代理信号（命中即警示；未命中不输出噪声）──
        rep.minSupport.triggered ? el('div', { className: 'nv-diag-warn' }, rep.minSupport.text) : null,

        // ── 服务端面 1 能力报告（面 1 探测行 + 未探测项，逐项如实）──
        el('div', { style: { ...title, marginTop: '8px' } }, t('diagServerSection')),
        el('div', { style: { fontSize: '11.5px', color: TK.text3, marginBottom: '4px' } },
          t('diagServerSummary', rep.summary.ok, rep.summary.missing, rep.summary.unprobed)),
        diagTable(t, rep.rows.filter((r) => r.scope === 'server'), chip, cell),
        rep.unprobed.length > 0 ? el('div', { style: { fontSize: '11px', color: TK.warn, marginTop: '4px' } },
          t('diagUnprobedRow') + '：' + rep.unprobed.map((u) => u.item + '（' + t('diagReason', u.code) + '）').join(' / ')) : null,

        // ── 客户端自检（面 2/3 已实现项 + 样式表语法）──
        el('div', { style: { ...title, marginTop: '10px' } }, t('diagClientSection')),
        diagTable(t, rep.rows.filter((r) => r.scope === 'client'), chip, cell),
        el('div', { style: { fontSize: '11px', color: TK.text3, marginTop: '4px' } },
          t('diagTokenShell', rep.style.vars, rep.style.rules)
          + (rep.style.ok === null ? ' ' + t('diagNoDom') : '')
          + (rep.checkErr !== '' ? ' · err=' + rep.checkErr : '')),

        // ── 契约面覆盖状态（面 1 实测；面 2/3 本次探测；面 4/5/6 如实 0 探测）──
        el('div', { style: { ...title, marginTop: '10px' } }, t('diagFaceSection')),
        el('table', { className: 'nv-diag-tbl' },
          el('thead', null, el('tr', null,
            el('th', null, t('diagFaceCol')), el('th', null, t('diagFaceProbed')),
            el('th', null, t('diagFaceCovered')), el('th', null, t('diagFaceMissing')),
            el('th', null, t('diagFaceUnprobed')), el('th', null, t('diagFaceNotCovered')))),
          el('tbody', null, rep.faces.map((f) => el('tr', { key: 'face-' + f.id },
            el('td', null, '面 ' + f.id + ' · ' + f.name + '（' + f.items + '）'),
            el('td', null, String(f.probed)), el('td', null, String(f.ok)),
            el('td', null, String(f.missing)), el('td', null, String(f.unprobed)),
            el('td', null, f.notCovered > 0 ? chip('notcovered') : '0')))),
        ),
        rep.notCovered.length > 0
          ? el('div', { style: { fontSize: '11px', color: TK.text3, marginTop: '4px' } }, t('diagNotCoveredNote', rep.notCovered.length))
          : null,

        // ── 兼容性信号（RB-03 未命中时的正向陈述；不外推为「宿主版本已证实」）──
        el('div', { style: { ...title, marginTop: '10px' } }, t('diagRbSection')),
        el('div', { style: hint }, rep.minSupport.triggered
          ? rep.minSupport.text
          : t('diagRbNone') + '（host.version = ' + String(rep.hostVersion) + '：TP-4 版本获取路径未证实，不做外推）'),
      )
    }

    /** 诊断明细表（服务端/客户端共用；rows 全部来自报告投影，无硬编码项清单）。 */
    function diagTable(t, rows, chip, cell) {
      if (rows.length === 0) return el('div', { style: hint }, '—')
      return el('table', { className: 'nv-diag-tbl' },
        el('thead', null, el('tr', null,
          el('th', null, t('diagItemCol')), el('th', null, t('diagStatusCol')), el('th', null, t('diagDetected')))),
        el('tbody', null, rows.map((r) => el('tr', { key: r.scope + '-' + r.item },
          cell(null, r.item + (r.kind !== null && r.kind !== undefined ? ' · ' + r.kind : '')),
          cell(null, chip(r.state)),
          cell(null, r.detail)))))
    }

    // ── 绑定面板（shell.overlay novel-bind-dialog）──────────────────────
    /** 按 workspace.list 分组列出会话（sessions 镜像 byId 叶子字段）；点击 = 合并写入绑定并打开。 */
    function BindDialog(props) {
      const t = makeT(localeSnapshot())
      const snap = useStore()
      const api = props.api
      const useSessions = props.useSessions
      const target = snap.bind
      const open = target !== null
      const [wsList, setWsList] = useState({ loading: true, error: null, items: [] })
      const [meta, setMeta] = useState({ loading: true, novel: null, root: '' })
      const [busy, setBusy] = useState(false)
      const [notice, setNotice] = useState({ kind: 'none', text: '' })
      // UX-057③：分组展开例外集（Set<组标题>，空 = 默认全折叠；点击增删，open 重置 effect 一并清空）
      // 语义说明：默认折叠 = 集合空即全折叠，无需预知数据加载后的组标题（对过滤态/回退态统一成立）
      const [expanded, setExpanded] = useState(new Set())

      // hook 恒定调用（open 判空移入渲染）：面板开合不改变 hook 数；selector 对非数组 ids 容错
      const entries = useSessions !== null
        ? (useSessions((s) => (Array.isArray(s.ids) ? s.ids : []).map((id) => s.byId[id])) ?? [])
        : []

      useEffect(() => {
        if (open !== true) return undefined
        let alive = true
        setWsList({ loading: true, error: null, items: [] })
        setMeta({ loading: true, novel: null, root: '' })
        setNotice({ kind: 'none', text: '' })
        setBusy(false)
        setExpanded(new Set()) // UX-057③：每次打开重置为全折叠（空展开集）
        apiJson('/novel-writing/api/overview')
          .then((ov) => {
            if (!alive) return
            const novels = ov !== null && Array.isArray(ov.novels) ? ov.novels : []
            setMeta({ loading: false, novel: novels.find((n) => n.id === target.novelId) ?? null, root: ov !== null && typeof ov.root === 'string' ? ov.root : '' })
          })
          .catch(() => { if (alive) setMeta({ loading: false, novel: null, root: '' }) })
        if (api === null || api === undefined || api.workspace === undefined || typeof api.workspace.list !== 'function') {
          setWsList({ loading: false, error: t('apiError'), items: [] })
          return () => { alive = false }
        }
        api.workspace.list({})
          .then((r) => {
            if (!alive) return
            if (r.result.ok !== true) { setWsList({ loading: false, error: t('bindLoadFailPrefix') + rpcErr(r.result), items: [] }); return }
            setWsList({ loading: false, error: null, items: Array.isArray(r.result.value?.items) ? r.result.value.items : [] })
          })
          .catch((e) => { if (alive) setWsList({ loading: false, error: t('bindLoadFailPrefix') + errOf(e), items: [] }) })
        return () => { alive = false }
      }, [open, target !== null ? target.novelId : null])

      // CLEAN-007 D-1：面板**自挂 Esc**——NvConsole 的 Esc 处理在 `s.bind !== null` 时显式**让位**
      // （「绑定/工作区对话框开在其上时让位」），而此前让位后无人接手 ⇒ 绑定面板打开时按 Esc 无反应
      // （CLEAN-004 探针 `D2-esc-bind-yield` FAIL `{modal:true,console:true}`）。本监听只关面板
      // （`bind:null`）+ 控制台保持打开；`busy`（绑定请求在飞）中不关——与 close() 同一守卫。
      // 双层次序无「一个 Esc 连关两层」路径：控制台先开 ⇒ NvConsole 的 window 监听先注册 ⇒ 先执行并
      // 读 `store.get()` 显式让位；本监听后执行。两处均在回调内实时读 store（不做渲染期捕获）。
      useEffect(() => {
        if (open !== true) return undefined
        const onKey = (e) => { if (e.key === 'Escape' && busy !== true) store.set({ bind: null }) }
        try { if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('keydown', onKey) } catch { /* ignore */ }
        return () => { try { if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('keydown', onKey) } catch { /* ignore */ } }
      }, [open, busy])

      // CLEAN-007 F6：模态语义（role/aria-modal/可访问名）+ 焦点陷阱/焦点归还。
      // hook 恒定调用：MUST 位于本组件早退之前（面板开合不改变 hook 数）。
      const panelRef = useRef(null)
      useModalFocus(open, panelRef)

      if (open !== true) return null

      const close = () => { if (busy !== true) store.set({ bind: null }) }
      const displayTitle = (w) => (w.title !== undefined && w.title !== '' ? w.title : (String(w.path).split(/[\\/]/).pop() || String(w.path)))

      const finishBind = async (sessionId, withLaunch) => {
        if (busy) return
        setBusy(true)
        setNotice({ kind: 'none', text: '' })
        // 审查 QA-04：**先挂预设、后写绑定**（与 `launcher.createSessionFor` 同一不变量）。
        // 原序先写绑定再 select，预设失败时留下「已绑定但会话没有 novel-writing 预设」的半绑状态，
        // 之后 ▶ 会把工作流指令发进没有技能/persona 的会话。
        if (withLaunch === true && launcher.apiHas('agentPresets', 'select')) {
          try {
            const r = await api.agentPresets.select({ sessionId, agentPreset: 'novel-writing' })
            if (r.result.ok !== true) throw new Error(rpcErr(r.result))
          } catch (e) {
            setNotice({ kind: 'error', text: t('presetFailPrefix') + errOf(e) + t('presetFailHint') })
            setBusy(false)
            return
          }
        }
        const prevBound = bindProjection.value(target.novelId, null)
        const b = await launcher.bindSession(target.novelId, sessionId)
        if (b.ok !== true) {
          setNotice({ kind: 'error', text: t('bindFailPrefix') + (b.error === 'api' ? t('apiError') : b.error) })
          setBusy(false)
          return
        }
        // 审查 QA-03：绑定既有会话这条路径同样要写投影——否则 ≤2s 内点「对话」时
        // `splitCurrent(新) !== boundId(旧)` 会把宿主 current 拉回旧会话，BUG-014 原样复发。
        bindProjection.note(target.novelId, sessionId, prevBound)
        if (withLaunch === true) {
          const novel = meta.novel !== null ? meta.novel : { id: target.novelId, title: target.novelId }
          const pl = await launcher.promptLaunch(sessionId, novel, meta.novel !== null ? [meta.novel] : [])
          if (pl.ok !== true) {
            setNotice({ kind: 'error', text: t('promptFailPrefix') + (pl.error === 'api' ? t('apiError') : pl.error) + t('promptFailHint') })
            setBusy(false)
            return
          }
        }
        store.set({ bind: null })
        if (confirmSwitchSelect(target.novelId, t) !== true) { setBusy(false); return }
        // 审查 QA-06：open 失败必须可见（否则「假打开」：工作台套在别的会话上）。
        if (launcher.open(sessionId) !== true) setNotice({ kind: 'error', text: t('sessionsMissing') })
        launcher.ensureSplit(target.novelId, undefined)
        setBusy(false)
      }

      const createAndBind = async () => {
        if (busy) return
        if (meta.loading === true) return
        if (!(launcher.apiHas('sessions', 'create'))) { setNotice({ kind: 'error', text: t('apiError') }); return }
        // 审查 QA-09：工作区根未知（overview 失败）时**禁止建会话**——原回退用相对路径
        // `{cwd: novelId}`，会在宿主默认目录下建出一个无关会话。
        if (meta.root === '') { setNotice({ kind: 'error', text: t('bindLoadFailPrefix') + t('unknownErr') }); return }
        setBusy(true)
        setNotice({ kind: 'none', text: '' })
        try {
          const cwd = joinNovelRoot(meta.root, target.novelId)
          const r1 = await api.sessions.create({ cwd })
          if (r1.result.ok !== true) { setNotice({ kind: 'error', text: t('sessionCreatePrefix') + rpcErr(r1.result) }); return }
          const sessionId = r1.result.value !== null && r1.result.value !== undefined ? r1.result.value.sessionId : undefined
          if (typeof sessionId !== 'string' || sessionId === '') { setNotice({ kind: 'error', text: t('sessionCreatePrefix') + t('unknownErr') }); return }
          await finishBind(sessionId, true)
        } catch (e) {
          setNotice({ kind: 'error', text: t('sessionCreatePrefix') + errOf(e) })
        } finally {
          setBusy(false)
        }
      }

      const pick = (sessionId) => finishBind(sessionId, false)

      // UX-057②：路径归一化（大小写不敏感 + / \ 统一 + 去尾分隔符）——meta.root（overview 返回的
      // 小说工作区根）与 workspace.path 归一化后相等者即当前工作区
      const normPath = (p) => String(p ?? '').replace(/[\\/]+/g, '/').replace(/\/+$/, '').toLowerCase()
      const curRoot = meta.root !== '' ? normPath(meta.root) : ''
      const curWs = curRoot !== '' ? wsList.items.find((w) => normPath(w.path) === curRoot) : undefined
      // UX-057③：分组头点击切换折叠/展开（键 = 分组唯一 key，见 groups 构建处）
      const toggleGroup = (key) => {
        setExpanded((prev) => {
          const next = new Set(prev)
          if (next.has(key)) next.delete(key)
          else next.add(key)
          return next
        })
      }

      const groups = []
      if (wsList.loading !== true && wsList.error === null) {
        if (curWs !== undefined) {
          // UX-057②：只渲染当前工作区的 sessions（其余工作区的会话完全不渲染——用户明示）
          const ids = curWs.sessionIds ?? []
          groups.push({ key: normPath(curWs.path), title: displayTitle(curWs), sessions: entries.filter((e) => ids.includes(e.id)) })
        } else {
          // UX-057② 回退保护：归一化匹配无命中（overview 失败 root=''、或工作区列表形态异常）
          // → 保持既有全分组行为，不能让用户无会话可选
          const inWs = new Set()
          for (const w of wsList.items) {
            const ids = w.sessionIds ?? []
            for (const id of ids) inWs.add(id)
            // UX-057③/R1 P2-2：展开键用归一化路径（唯一）——回退全分组下同名 basename 工作区不连带开合
            groups.push({ key: normPath(w.path), title: displayTitle(w), sessions: entries.filter((e) => ids.includes(e.id)) })
          }
          const others = entries.filter((e) => !inWs.has(e.id))
          // 哨兵键（归一化路径不含 '@' 前缀，无碰撞面）
          if (others.length > 0) groups.push({ key: '@others', title: t('bindOther'), sessions: others })
        }
      }

      const noticeEl = notice.kind !== 'none'
        ? el('div', { style: { ...hint, margin: '8px 0 0', color: notice.kind === 'error' ? TK.danger : TK.warn } }, notice.text)
        : null
      // UX-053：bindTitle 字符串内前缀 🔗 按 entryLabel 拆分渲染模式拆出（link 图标 + 文字；字符串不动）
      const bindTitleText = t('bindTitle', meta.novel !== null ? meta.novel.title : target.novelId)
      const bindTitleParts = /^(\S+)\s+(.*)$/.exec(bindTitleText)

      return el('div', {
        className: 'nv-modal-backdrop',
        onClick: close,
      },
        el('div', { className: 'nv-modal', ref: panelRef, ...modalDialogProps(bindTitleText), onClick: (e) => e.stopPropagation() },
          el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } },
            el('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px' } },
              nvIcon('link', 14), bindTitleParts !== null ? bindTitleParts[2] : bindTitleText),
            el('button', { type: 'button', className: 'nv-mini', onClick: close, 'aria-label': t('closed') }, nvIcon('x', 12)),
          ),
          target.stale === true ? el('div', { style: { ...hint, color: TK.danger, margin: '0 0 6px' } }, t('bindStaleHint')) : null,
          useSessions === null
            ? el('div', { style: { ...hint, color: TK.warn } }, t('sessionsMissing'))
            : el('div', null,
                el('div', { style: hint }, t('bindPick')),
                // UX-057①：「新建会话并绑定」主按钮置顶（bindPick 之后、会话列表之前——视线第一落点；
                // busy/meta.loading 禁用逻辑不变）
                el('div', { style: { display: 'flex', gap: '8px', margin: '8px 0' } },
                  el('button', { type: 'button', style: { ...btn, background: TK.accent, color: 'var(--nv-on-accent,#fff)', border: 'none' }, disabled: busy || meta.loading === true, onClick: createAndBind }, busy ? '…' : t('bindNew')),
                ),
                wsList.loading ? el('div', { style: hint }, t('loading'))
                  : wsList.error !== null ? el('div', { style: { color: TK.danger } }, wsList.error)
                  : entries.length === 0 ? el('div', { className: 'nv-empty', style: { margin: '8px 0' } }, nvIcon('inbox', 24), t('bindNone'))
                  : groups.map((g, gi) => {
                      const gOpen = expanded.has(g.key)
                      return el('div', { key: 'g' + gi, style: { margin: '6px 0' } },
                        // UX-057③/R1 P2-1：分组头改原生 button（键盘 Tab/Enter 可达——对齐 FileTree row
                        // 惯例；UA 默认样式重置见 .nv-bgroup，cursor/hover/aria-expanded 交互不变。
                        // chevron 展开 rotate 90° 过渡——文件树同款交互语言；右侧会话数「N 个会话/N sessions」）
                        el('button', { type: 'button', className: 'nv-group nv-bgroup', 'aria-expanded': gOpen ? 'true' : 'false', onClick: () => toggleGroup(g.key) },
                          el('span', { className: 'nv-bgroup-glyph', style: { transform: gOpen ? 'rotate(90deg)' : 'none' } }, nvIcon('chevronRight', 12)),
                          el('span', null, g.title),
                          el('span', { className: 'nv-bgroup-count' }, t('bindSessionsCount', g.sessions.length)),
                        ),
                        gOpen !== true ? null :
                          g.sessions.length === 0 ? el('div', { style: { ...hint, padding: '2px 8px' } }, '—') :
                            g.sessions.map((e) => el('button', {
                              key: e.id, type: 'button', className: 'nv-srow', disabled: busy, onClick: () => pick(e.id),
                            },
                              el(BindDot, { st: statusOfEntry(e), title: '' }),
                              el('span', { className: 'nv-srow-title' }, e.displayTitle ?? e.id),
                              el('span', { className: 'nv-srow-sub' }, e.agentPreset === 'novel-writing' ? '✓ ' + e.agentPreset : (e.agentPreset ?? '')),
                            )),
                      )
                    }),
              ),
          noticeEl,
        ),
      )
    }

    // ── 工作台控制台（UX-007 / DEC-015）：几何与互斥辅助 ─────────────────
    /** 侧栏容器探测（参照 dsh-worktable findSidebar）：从抽屉挂载点向上找 sidebar（aside/nav 或 className 含 sidebar）。 */
    let nvDrawerEl = null
    function setNvDrawerEl(el) { nvDrawerEl = el }
    function findSidebarEl() {
      if (typeof document === 'undefined' || document === null) return null
      // COMPAT-031（稳定性硬化，不是修复已确证的用户症状）：0.3.0 侧栏根类名已哈希化，
      // `aside` / `[class*="SidebarRoot"]` 已落空；旧兜底之所以还能用，是**偶然**命中布局包的
      // `.sidebarCol`（CSS Modules 映射 `mP3x-q_sidebarCol`，含子串 `sidebar`，是侧栏列容器，
      // 文档序先于其内的 `<nav>` 面板列表）。这类「靠哈希类名子串」的依赖不该继续承载几何事实源。
      // 稳定钩子：`renderSlot('sidebar')` 的槽位锚点（display:contents）是 `.sidebarCol` 的子节点，
      // 真实侧栏盒是它的首个元素子节点（宿主给它写内联 width）。
      try {
        const anchor = document.querySelector('[data-slot="sidebar"]')
        const box = anchor === null ? null : anchor.firstElementChild
        if (box !== null && box !== undefined && !isContentsBox(box)) {
          LAST_ANCHOR_SOURCE.sidebar = 'slot:sidebar:firstElementChild'
          reportAnchor('sidebar')
          return box
        }
      } catch { /* ignore */ }
      let el = nvDrawerEl
      while (el !== null && el !== undefined && el !== document.body) {
        const tag = typeof el.tagName === 'string' ? el.tagName.toLowerCase() : ''
        if (tag === 'aside' || tag === 'nav') { LAST_ANCHOR_SOURCE.sidebar = 'ancestor:' + tag; reportAnchor('sidebar'); return el }
        if (typeof el.className === 'string' && /SidebarRoot|sidebar/i.test(el.className)) { LAST_ANCHOR_SOURCE.sidebar = 'ancestor:class'; reportAnchor('sidebar'); return el }
        el = el.parentElement
      }
      try {
        const hit = document.querySelector('aside, nav, [class*="SidebarRoot"], [class*="sidebar"]') ?? null
        LAST_ANCHOR_SOURCE.sidebar = hit === null ? 'none' : 'legacy-selector'
        reportAnchor('sidebar')
        return hit
      } catch { /* ignore */ }
      return null
    }

    /** 打开控制台（同源互斥：分栏先关——脏稿确认失败则不打开）。 */
    function openConsole(t, focusId) {
      if (novelSplit.active === true && closeWorkbench(t) !== true) return false
      store.set({ consoleOpen: true, consoleFocus: focusId === undefined || focusId === null ? null : focusId })
      return true
    }
    /** 标题行反选语义：开/关控制台。 */
    function toggleConsole(t) {
      if (store.get().consoleOpen === true) { store.set({ consoleOpen: false, consoleFocus: null }); return true }
      return openConsole(t, null)
    }

    // ── 侧栏抽屉（sidebar.footer.action novel-drawer）──────────────────
    /** 抽屉书目卡片（纯主入口）：书名 / 阶段·章数·字数 / 绑定状态点；
     *  UX-014⑦ 点击 = **直接进入创作工作台**（跳过管理控制台）——未绑定走开卡自动建
     *  会话链（openCtl.autoCreate），已绑定直接 open（与控制台卡片同一条链）。 */
    function DrawerBookCard(props) {
      const t = props.t
      const novel = props.novel
      const useSessions = props.useSessions
      const boundId = props.boundId
      const degraded = props.degraded
      // hook 恒定调用（boundId 判空移入 selector）：绑定写入后 boundId 从 null 变值不会改变 hook 数
      const entry = useSessions !== null
        ? useSessions((s) => (boundId !== null && boundId !== undefined ? s.byId[boundId] ?? null : null))
        : null
      const st = boundId === null || boundId === undefined ? 'none' : statusOfEntry(entry)
      const subBits = [`${novel.stage ?? t('notStarted')} · ${novel.totalChapters}章 · ${novel.totalWords}${t('words')}`]
      if (degraded !== true) {
        if (st === 'stale') subBits.push(t('stale'))
        else if (st === 'none') subBits.push(t('unbound'))
      }
      const open = () => props.onOpen(novel.id, st)
      return el('div', {
        className: 'nv-card',
        'data-on': props.active === true ? 'true' : undefined,
        role: 'button',
        tabIndex: 0,
        onClick: open,
        onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } },
      },
        el('div', { className: 'nv-row' },
          degraded === true ? null : el(BindDot, { st, title: st === 'stale' ? t('stale') : st === 'none' ? t('unbound') : '' }),
          el('span', { className: 'nv-card-title' }, novel.title),
        ),
        el('div', { className: 'nv-card-sub' }, subBits.join(' · ')),
      )
    }

    /** 侧栏抽屉（纯主入口，无按钮组）：标题行（整体可点 = 开/关控制台，反选语义）+
     *  书目卡片列表（UX-014⑦：点击 = 直接进入创作工作台，不再打开管理控制台）。 */
    function NovelDrawer(props) {
      const t = makeT(localeSnapshot())
      const wide = props.wide !== false
      const splitSnap = useSplitSnap()
      const appSnap = useStore()
      // UX-014⑦：直达链的提示面（自动建会话/挤法失败/降级等反馈行）
      const [openNotice, setOpenNotice] = useState('')
      // 图标栏模式（wide=false）停表：不渲染书目，不做后台轮询
      const poll = usePoll(() => apiJson('/novel-writing/api/overview'), 2500, [], wide === true)
      const overview = poll.data
      const novels = overview !== null ? overview.novels ?? [] : []
      const bindings = overview !== null && overview.bindings !== null && typeof overview.bindings === 'object' ? overview.bindings : {}
      const degraded = props.useSessions === null || launcher.sessions === null || launcher.sessions === undefined
      // UX-013（批注③）：entryLabel 拆 emoji/文字（📖 16px + 文字 13px 分节点渲染；无空格整体回退）
      const drawerTitle = /^(\S+)\s+(.*)$/.exec(t('entryLabel'))

      // 侧栏折叠为图标栏（wide=false）：仅渲染一个 📖 图标入口（开/关控制台）
      if (wide !== true) {
        return el('button', {
          type: 'button', className: 'nv-mini', ref: setNvDrawerEl, title: t('entryLabel'), 'aria-label': t('entryLabel'),
          onClick: () => toggleConsole(t),
          style: { width: 'auto', height: 'auto', padding: '6px', margin: '2px auto', display: 'flex' },
        }, nvIcon('bookOpen', 14))
      }

      return el('div', { className: 'nv-drawer', ref: setNvDrawerEl },
        el('div', { className: 'nv-sep' }),
        el('button', {
          type: 'button', className: 'nv-drawer-head', title: t('entryLabel'), 'aria-label': t('entryLabel'),
          onClick: () => toggleConsole(t),
        },
          // UX-013（批注③）：标题行字大一档（13px/600），📖 拆出独立 16px 节点（与控制台标题同型）；
          // UX-053：emoji 节点换 Lucide book-open 内联（字符串仍保留原 emoji——i18n 红线零改动）
          el('span', { className: 'nv-drawer-title' },
            drawerTitle !== null ? el('span', { className: 'nv-drawer-title-ico', 'aria-hidden': true }, nvIcon('bookOpen', 16)) : null,
            drawerTitle !== null ? drawerTitle[2] : t('entryLabel')),
          el('span', { className: 'nv-drawer-caret', 'aria-hidden': true }, nvIcon(appSnap.consoleOpen === true ? 'chevronDown' : 'chevronRight', 12)),
        ),
        poll.error !== null
          ? el('div', { style: { ...hint, color: TK.danger } }, t('apiError'))
          : novels.length === 0
            ? el('div', { className: 'nv-empty', style: { margin: '3px 0' } }, nvIcon('folderOpen', 24), t('drawerEmpty'))
            : novels.map((n) => el(DrawerBookCard, {
                key: n.id, t, novel: n,
                active: (splitSnap.active === true && splitSnap.novelId === n.id) || (appSnap.consoleOpen === true && appSnap.consoleFocus === n.id),
                boundId: bindings[n.id] ?? null, useSessions: props.useSessions, degraded,
                // UX-014⑦：点击 = 直接进入创作工作台（通过 openCtl 单链——与控制台卡片同一函数）
                onOpen: (id, st) => {
                  const novel = novels.find((x) => x.id === id)
                  if (novel === undefined) return
                  openCtl.open(novel, st, {
                    t, bindings, degraded,
                    wsRoot: overview !== null && typeof overview.root === 'string' ? overview.root : '',
                    notice: (msg) => setOpenNotice(msg),
                    setBusy: () => {},
                  })
                },
              })),
        openNotice !== '' ? el('div', { className: 'nv-drawer-notice', style: { margin: '3px 0 4px', fontSize: '11px', color: TK.text3, whiteSpace: 'normal', wordBreak: 'break-all' } }, openNotice) : null,
      )
    }

    // ── 工作台控制台（shell.overlay nv-console）──────────────────────────
    /** 绑定状态双圆点：○○ 空心（未绑定）/ ●● 实心（已绑定 idle）／busy=accent 蓝双闪 / need=黄 / done=绿 / stale=红空心。 */
    function BindDualDot(props) {
      const st = props.st ?? 'none'
      return el('span', { className: 'nv-cdot', 'data-bound': st, title: props.title ?? '', 'aria-hidden': true })
    }

    /** 控制台小说卡片：玻璃拟态 + 状态行（章/字/发布/变现/信号）+ 绑定双圆 + 最近更新 + 数据摘要 + 图标操作
     *  （UX-008④：无 ▶ 打开——主体点击即打开；手动态可拖拽换位；UX-013 批注②.4：➤ 启动钮已删——仅剩 🔗/🗑）。 */
    function ConsoleNovelCard(props) {
      const t = props.t
      const novel = props.novel
      const degraded = props.degraded
      const boundId = props.boundId
      const useSessions = props.useSessions
      // hook 恒定调用（boundId 判空移入 selector）：绑定写入后 boundId 从 null 变值不会改变 hook 数
      const entry = useSessions !== null
        ? useSessions((s) => (boundId !== null && boundId !== undefined ? s.byId[boundId] ?? null : null))
        : null
      const st = boundId === null || boundId === undefined ? 'none' : statusOfEntry(entry)
      const glow = st === 'busy' ? 'busy' : st === 'need' ? 'need' : st === 'done' ? 'done' : null

      const metrics = props.detail !== null && props.detail !== undefined && Array.isArray(props.detail.metrics) ? props.detail.metrics : []
      const metric = metrics.length > 0 ? metrics[metrics.length - 1] : null
      const signalsN = props.detail !== null && props.detail !== undefined && Array.isArray(props.detail.signals) ? props.detail.signals.length : 0
      // UX-055④：✓/✗ 文本标记 → 状态 chip（DEC-022 定向授权——状态表达类；原布尔标记变量退役）
      const fmtAt = (iso) => {
        if (typeof iso !== 'string' || iso === '') return '—'
        const d = new Date(iso)
        if (Number.isNaN(d.getTime())) return '—'
        const p = (n) => String(n).padStart(2, '0')
        return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
      }
      // UX-055② monogram 首字：书名首字符（surrogate-safe），空标题回退 '?'
      const titleStr = String(novel.title ?? '')
      // UX-055④：✓/✗ 文本标记 → 状态 chip（DEC-022 定向授权——状态表达类）
      const relChip = el('span', { key: 'rel', className: 'nv-chip', 'data-tone': novel.releaseAllowed === true ? 'ok' : 'danger' }, novel.releaseAllowed === true ? t('pubOn') : t('pubOff'))
      const monChip = el('span', { key: 'mon', className: 'nv-chip', 'data-tone': novel.monetizationAllowed === true ? 'ok' : 'muted' }, novel.monetizationAllowed === true ? t('monOn') : t('monOff'))
      const metricBits = metric === null ? [] : [
        metric.完读率 !== undefined && metric.完读率 !== null ? `${t('readRate')} ${metric.完读率}%` : null,
        metric.读完率 !== undefined && metric.读完率 !== null ? `${t('finishRate')} ${metric.读完率}%` : null,
        metric.追读 !== undefined && metric.追读 !== null ? `${t('retention')} ${metric.追读}%` : null,
        metric.日增收藏 !== undefined && metric.日增收藏 !== null ? `${t('collections')} ${metric.日增收藏}` : null,
        metric.收益 !== undefined && metric.收益 !== null ? `${t('revenue')} ${metric.收益}` : null,
      ].filter((b) => b !== null)
      const dataText = metricBits.length > 0
        ? metricBits.join(' · ') + (typeof metric.date === 'string' ? ' · ' + metric.date : '')
        : t('noData')

      const open = () => props.onOpen(novel, st)
      return el('div', {
        className: 'nv-ccard',
        'data-nv-id': novel.id,
        'data-glow': glow !== null ? glow : undefined,
        'data-focus': props.focused === true ? 'true' : undefined,
        'data-dragging': props.dragging === true ? 'true' : undefined,
        'data-dragover': props.dragOver === true ? 'true' : undefined,
        draggable: props.draggable === true ? true : undefined,
        role: 'button',
        tabIndex: 0,
        title: novel.title,
        onClick: open,
        onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } },
        onDragStart: props.onDragStart !== undefined ? (e) => props.onDragStart(novel.id, e) : undefined,
        onDragOver: props.onDragOver !== undefined ? (e) => props.onDragOver(novel.id, e) : undefined,
        onDrop: props.onDrop !== undefined ? (e) => props.onDrop(novel.id, e) : undefined,
        onDragEnd: props.onDragEnd,
      },
        // UX-055②：Linear 构成——顶栏 monogram 首字色块 + 标题区 + 1px 分隔 + 数据 chips 行
        // + 底部状态行（绑定点 + 更新时间）；标题区与数据区分离（不再纯文本堆叠）
        el('div', { className: 'nv-ccard-head' },
          // UX-061 阶段 2（方向 B）：monogram 色块已撤（改卡片左侧 3px 书脊线，见 .nv-ccard 基类）
          el('span', { className: 'nv-ccard-name' }, novel.title),
          el('span', { className: 'nv-ccard-badge' }, novel.stage ?? t('notStarted')),
        ),
        el('div', { className: 'nv-ccard-sep' }),
        // 数据 chips 行：章/字（.nv-ccard-chip）+ 状态 chips（.nv-chip data-tone）+ 信号数保留文本+数字
        el('div', { className: 'nv-ccard-chips' },
          el('span', { key: 'ch', className: 'nv-ccard-chip' }, `${novel.totalChapters} 章`),
          el('span', { key: 'wd', className: 'nv-ccard-chip' }, `${novel.totalWords} ${t('words')}`),
          relChip,
          monChip,
          el('span', { key: 'sg', className: 'nv-ccard-chip' }, `${t('sig')} ${signalsN}`),
        ),
        el('div', { className: 'nv-ccard-data' }, dataText),
        // 底部状态行：绑定双圆（现有）+ 最近更新（meta 级 11px）
        el('div', { className: 'nv-ccard-status' },
          degraded === true ? null : el(BindDualDot, { st, title: st === 'stale' ? t('stale') : st === 'none' ? t('unbound') : '' }),
          el('span', { className: 'nv-cmeta' }, `${t('updatedAt')} ${fmtAt(novel.lastUpdated)}`),
        ),
        el('div', { className: 'nv-ccard-actions' },
          el('button', { type: 'button', className: 'nv-cico', title: st === 'stale' ? t('bindStaleHint') : t('bindBtn'), 'aria-label': t('bindBtn'), onClick: (e) => { e.stopPropagation(); props.onBind(novel.id, st) } }, nvIcon('link', 14)),
          // UX-011：🗑 删除（与 🔗 平级 22×22；不依赖会话服务——降级态仍可用；P-07 仅显式确认后触发）
          // UX-013（批注②.4）：➤ 启动工作流钮已删——启动动作下放创作台下半区工作流控制条「▶ 开始/继续工作流」
          el('button', { type: 'button', className: 'nv-cico nv-cico-del', title: t('delBtn'), 'aria-label': t('delBtn'), onClick: (e) => { e.stopPropagation(); props.onDelete(novel) } }, nvIcon('trash2', 14)),
        ),
      )
    }

    /**
     * 工作台控制台（UX-007 / DEC-015 + UX-008 / DEC-017 + UX-009 视觉精修 + UX-010 批注 4 点）：全屏管理浮层
     * （覆盖「内容区」不遮侧栏；与 novel-split 互斥）。几何 = findConversationRoot
     * bounding rect（视口绝对边缘）；无会话根/失效降级 = 左侧取侧栏右缘（探测失败
     * 280px 兜底），top=0、右/下=视口边缘（渲染层换算显式宽高，不用 inset 拉伸）；
     * ResizeObserver + body MutationObserver(data-phase) 跟随重定位（无会话保持降级
     * 定位）。内容布局（DEC-017）：头部（标题/路径/紧邻路径的切换工作区钮/✕）→
     * 网格上方排序控制 → 卡片网格（+ 折叠行 + ＋ 磁贴）→ 底部居中大药丸搜索行。
     * UX-010④：打开期间用户点侧栏其他会话（sessions.list current 变化）自动关控制台
     * （见组件内 sessionsCurrent 联动 effect）。
     */
    function NvConsole(props) {
      const t = makeT(localeSnapshot())
      const api = props.api
      const snap = useStore()
      const open = snap.consoleOpen === true
      // UX-063 P0-a 第②步：控制台打开默认落在任务流首页（.nv-home）；'books' = 原书卡网格（「全部书籍」二级页）
      const splitSnap = useSplitSnap()
      // 默认首页；`initialView` 供二级页直入（测试/深链），不改变默认行为
      const [view, setView] = useState(props.initialView === 'books' ? 'books' : 'home')
      const [bookMenu, setBookMenu] = useState(false)
      const [geom, setGeom] = useState(null)
      const [kw, setKw] = useState('')
      const [creating, setCreating] = useState(false)
      const [dirName, setDirName] = useState('')
      const [createBusy, setCreateBusy] = useState(false)
      const [createNotice, setCreateNotice] = useState('')
      const [busy, setBusy] = useState(false)
      const [notice, setNotice] = useState('')
      // UX-008⑤：排序（'default' = overview 顺序 / 'manual' = 拖拽顺序）+ 折叠 + 拖拽视觉
      const [sortMode, setSortMode] = useState('default')
      const [manualOrder, setManualOrder] = useState(null) // novelId[]；null = 未初始化（切手动态时才读持久，渲染期零副作用）
      const [expanded, setExpanded] = useState(false)      // >8 本折叠态（false = 仅渲染前 8）
      const dragIdRef = useRef(null)                       // 拖拽中卡片 id（dragover 连续换位用，不驱动渲染）
      const [dragId, setDragId] = useState(null)           // 拖拽中卡片 id（半透明视觉）
      const [overId, setOverId] = useState(null)           // 拖拽落点卡片 id（accent 虚线框视觉）
      // ── UX-064：书斋首页（顶栏搜索 popover + 上一章引文异步读取；两者都只作用于 home 视图）──
      const [homeKw, setHomeKw] = useState('')
      const [homeSearchOpen, setHomeSearchOpen] = useState(false)
      const [homeSearchSel, setHomeSearchSel] = useState(0)
      const [quote, setQuote] = useState({ status: 'idle' })
      const [quoteNonce, setQuoteNonce] = useState(0)
      const searchInputRef = useRef(null)

      // 会话快照（「找到的会话」搜索 + 卡片状态点）；服务缺席 = 降级（双圆隐藏、打开/绑定禁用）
      const sessionsAll = props.useSessions !== null
        ? (props.useSessions((s) => ({ ids: Array.isArray(s.ids) ? s.ids : [], byId: s.byId ?? {} })) ?? null)
        : null

      // ── UX-010④ 会话联动：控制台打开期间用户点侧栏其他会话（sessions.list current
      // 变化）→ 自动退出工作台界面（参照 dsh-worktable「项目打开期间切会话→自动关项目」）。
      // BUG-004：改 last-non-null 比较——跨工作区切换 current 经历 X→null→Y，null 过渡
      // 不再吞掉真实切换（prev 记最后一个非空值，null 永不触发关闭、也不刷新基准）；
      // 首次快照只记基准不关（防挂载初始 current 误关）；插件自发切换
      // （launcher.pluginOpened 一次性豁免）不走此关闭——那些路径已显式关控制台或
      // 走挤法降级保持打开。useSessions 为 null（服务缺席）= 无此联动（降级）。
      const sessionsCurrent = props.useSessions !== null
        ? (props.useSessions((s) => sessionsCurrentOf(s)) ?? null)
        : null
      const prevCurrentRef = useRef(null)
      const currentSeededRef = useRef(false)
      useEffect(() => {
        if (currentSeededRef.current !== true) {
          currentSeededRef.current = true
          if (sessionsCurrent !== null) prevCurrentRef.current = sessionsCurrent
          return undefined
        }
        if (shouldCloseOnCurrentChange(prevCurrentRef.current, sessionsCurrent) !== true) {
          // 不关：仅当新值为非空且与基准不同才推进基准（null 过渡保留原基准）
          if (sessionsCurrent !== null && sessionsCurrent !== undefined) prevCurrentRef.current = sessionsCurrent
          return undefined
        }
        prevCurrentRef.current = sessionsCurrent
        if (launcher.pluginOpened.has(sessionsCurrent)) {
          launcher.pluginOpened.delete(sessionsCurrent)
          return undefined
        }
        if (store.get().consoleOpen === true) store.set({ consoleOpen: false, consoleFocus: null })
        return undefined
      }, [sessionsCurrent])

      // 数据面：overview + 每本书 detail（信号/metrics）一次拉齐；仅控制台打开时轮询
      // 返工（REVIEW-UX-063-S2-DR1 P1-1）：新增 pollTick——首页「重试」按钮经 setPollTick 递增
      // 触发 usePoll 重跑（usePoll 无 refresh 面，deps 变化即重挂 effect）。
      const [pollTick, setPollTick] = useState(0)
      const poll = usePoll(async () => {
        const ov = await apiJson('/novel-writing/api/overview')
        const novels = ov !== null && Array.isArray(ov.novels) ? ov.novels : []
        const details = {}
        await Promise.all(novels.map(async (n) => {
          try { details[n.id] = await apiJson('/novel-writing/api/novel?id=' + encodeURIComponent(n.id)) } catch { details[n.id] = null }
        }))
        return { overview: ov, details }
      }, 2500, [open, pollTick], open)
      const retryHome = () => { setPollTick((n) => n + 1) }

      const overview = poll.data !== null ? poll.data.overview : null
      const details = poll.data !== null ? poll.data.details : null
      const novels = overview !== null && Array.isArray(overview.novels) ? overview.novels : []
      const bindings = overview !== null && overview.bindings !== null && typeof overview.bindings === 'object' ? overview.bindings : {}
      const degraded = props.useSessions === null || launcher.sessions === null || launcher.sessions === undefined

      // ── UX-008⑤ 顺序化 + 过滤 + 折叠（派生数据，effects 与渲染共用）──
      // 顺序：默认 = overview 顺序；手动 = 持久顺序 + 未见过的书尾插（参照 dsh-worktable effectiveOrder）。
      const knownIds = novels.map((n) => n.id)
      const orderedNovels = sortMode !== 'manual' ? novels : (() => {
        const known = new Set(knownIds)
        const stored = (manualOrder ?? []).filter((id) => known.has(id))
        const seen = new Set(stored)
        const byId = new Map(novels.map((n) => [n.id, n]))
        return [...stored, ...knownIds.filter((id) => !seen.has(id))].map((id) => byId.get(id))
      })()
      const kwL = kw.trim().toLowerCase()
      const visibleNovels = kwL === ''
        ? orderedNovels
        : orderedNovels.filter((n) => String(n.title ?? '').toLowerCase().includes(kwL) || String(n.id).toLowerCase().includes(kwL))
      // 折叠：顺序化+过滤后可见数 > 8 时仅渲染前 8 + 展开/折叠行（磁贴前）
      const overLimit = visibleNovels.length > CONSOLE_COLLAPSE_N
      const shownNovels = overLimit !== true || expanded === true ? visibleNovels : visibleNovels.slice(0, CONSOLE_COLLAPSE_N)
      const hiddenCount = visibleNovels.length - shownNovels.length

      // ── UX-064 书斋首页派生（overview + detail 双源；不新增服务端接口）──
      // 当前书优先级（§9）：store.selected —— **必须仍在本次 overview 里**；否则创作台在开的书（同样须在册）；
      //   否则 overview 首本。失效 selected 不得让首页卡在「有书目但无正文」的空壳分支。
      const homeSelOk = snap.selected !== null && snap.selected !== undefined && knownIds.includes(snap.selected)
      const homeSplitOk = splitSnap.active === true && splitSnap.novelId !== null && splitSnap.novelId !== undefined
        && knownIds.includes(splitSnap.novelId)
      const homeCurrentId = homeSelOk === true
        ? snap.selected
        : (homeSplitOk === true ? splitSnap.novelId : (orderedNovels[0] !== undefined ? orderedNovels[0].id : null))
      const homeNovel = homeCurrentId !== null ? (orderedNovels.find((n) => n.id === homeCurrentId) ?? null) : null
      const homeDetail = homeCurrentId !== null && details !== null ? (details[homeCurrentId] ?? null) : null
      // §9：detail 到手但 chapters 为空、overview 计数 > 0 ⇒ stale（≠ 真空书、≠ 0 章）；必须先于动作面派生，不猜第 1 章。
      const homeDetailStale = homeDetail !== null && Array.isArray(homeDetail.chapters) && homeDetail.chapters.length === 0
        && (homeNovel !== null && typeof homeNovel.totalChapters === 'number' ? homeNovel.totalChapters : 0) > 0
      // 返工（REVIEW-UX-063-S2-DR1 P1-1 / CR1 P1-1）：detail 未就绪 / stale ≠ 无章节——动作面一律用 detail，
      //   next/todo 未知置 null（禁止猜测章号 / 不得显示 0；overview 计数不是最大章号，不能用来推 next），
      //   recent 空。
      const homeNextNum = homeDetailStale === true ? null : deriveHomeNextNum(homeDetail)
      const homeTodo = homeDetailStale === true ? null : deriveHomeTodo(homeDetail)
      const homeRecent = homeDetailStale === true ? [] : deriveHomeRecent(homeDetail, 5)
      // 展示口径（仅章数）：detail 优先；未就绪 / stale 回退 overview.totalChapters——**不用于动作面**。
      const homeChapterTotal = deriveHomeChapterTotal(homeDetail, homeNovel)
      // 三态分离：首轮未回（加载中）/ 已回但 0 本（真空态）/ 有书（首页四区）
      const homeLoading = poll.data === null
      const homeEmpty = poll.data !== null && novels.length === 0
      // 返工（REVIEW-UX-063-S2-DR2 P2-4/P2-5）：overview 已就绪但该书 detail 拉取失败（catch 成 null）
      //   ⇒ **失败态 ≠ 加载中**：文案与重试入口按 failed 语义给，不能一直显示「加载中…」。
      // §9 口径：失败 = detail **映射已回**（details !== null）但当前书那份是 null；映射还在加载 ≠ 失败
      const homeDetailFailed = details !== null && homeNovel !== null && homeDetail === null

      // ── UX-064：书斋首页展示派生（全部来自已有 overview/detail，标量口径见 home-model 区注释）──
      const homeWords = deriveHomeWords(homeNovel !== null ? homeNovel.totalWords : null)
      const homeSaveAt = deriveHomeSaveAt(homeDetail)
      const homeSavedFmt = homeSaveAt !== null && homeSaveAt.iso !== null ? formatHomeSavedAt(homeSaveAt.iso) : null
      const homeKind = shortWorkType(homeNovel !== null ? homeNovel.workType : null)
      const homeGenreName = shortGenre(homeNovel !== null ? homeNovel.genre : null)
      const homeStage = homeNovel !== null ? deriveHomeStage(homeNovel.stage) : { key: 'homeNovelFallback', tone: null }
      // 引文 = 「上次写到」那章（detail 里最大章号那条）——**不**由 next-1 猜测
      const homeQuoteNum = homeSaveAt !== null ? homeSaveAt.num : null
      // 顶栏搜索（仅首页）：书名/章名子串匹配，最多 8 条；空串 = 结果为空（popover 不渲染）。
      // 章节数据未到手的书只出书名行 + 底部「正在读取…」，**不得**把未就绪显示成 0 章 / 没有找到。
      const homeSearchQ = homeKw.trim().toLowerCase()
      const homeSearchBuild = (() => {
        if (homeSearchQ === '') return { items: [], pending: false }
        const out = []
        let pending = false
        for (const n of orderedNovels) {
          const detail = details !== null ? (details[n.id] ?? null) : null
          const chapters = detail !== null && Array.isArray(detail.chapters) ? detail.chapters : []
          const title = String(n.title ?? n.id)
          const bookHit = title.toLowerCase().includes(homeSearchQ) || String(n.id).toLowerCase().includes(homeSearchQ)
          if (bookHit) {
            const count = detail !== null
              ? deriveHomeChapterTotal(detail, n) // 同一展示口径：stale 时回退 overview，不伪造 0 章
              : (typeof n.totalChapters === 'number' && isFinite(n.totalChapters) ? n.totalChapters : null)
            const w = deriveHomeWords(n.totalWords)
            const parts = [count === null ? t('homeReadingNow') : t('homeChapterUnit', count)]
            if (w !== null) parts.push(w.wan !== undefined ? t('homeWanWords', w.wan) : t('homeWordCount', w.chars))
            out.push({ key: 'n:' + n.id, novelId: n.id, chapter: null, title, sub: parts.join(' · ') })
          }
          if (detail === null) { pending = true; continue }
          for (const c of chapters) {
            if (out.length >= 8) break
            if (c === null || c === undefined || typeof c.num !== 'number') continue
            if (!String(c.name ?? '').toLowerCase().includes(homeSearchQ)) continue
            out.push({
              key: 'c:' + n.id + ':' + c.num, novelId: n.id, chapter: c.num,
              title: t('homeOpenChapter', c.num) + ' · ' + String(c.name ?? ''),
              sub: title,
            })
          }
          if (out.length >= 8) break
        }
        return { items: out.slice(0, 8), pending }
      })()
      const homeSearchResults = homeSearchBuild.items
      const homeSearchPending = homeSearchBuild.pending

      // 引文异步读取（GET /novel-writing/api/chapter?novel=&chapter=）：仅首页 + 有上一章时；
      // 校验 q.num === 目标章号（防路由回退错章）；AbortController + alive 双重防止过期响应覆盖新书。
      useEffect(() => {
        if (open !== true || view !== 'home' || homeCurrentId === null || homeQuoteNum === null) {
          setQuote({ status: 'idle' })
          return undefined
        }
        let alive = true
        let ac = null
        try { ac = typeof AbortController === 'function' ? new AbortController() : null } catch { ac = null }
        setQuote({ status: 'loading' })
        const path = '/novel-writing/api/chapter?novel=' + encodeURIComponent(homeCurrentId) + '&chapter=' + homeQuoteNum
        const init = { cache: 'no-store' }
        if (ac !== null) init.signal = ac.signal
        fetch(path, init)
          .then((r) => { if (r.ok !== true) throw new Error('http ' + r.status); return r.json() })
          .then((q) => {
            if (alive !== true) return
            if (q === null || q === undefined || Number(q.num) !== homeQuoteNum) { setQuote({ status: 'fail' }); return }
            const paras = quoteParagraphs(q.content)
            if (paras.length === 0) { setQuote({ status: 'empty', num: homeQuoteNum }); return }
            setQuote({ status: 'ok', num: homeQuoteNum, name: typeof q.name === 'string' ? q.name : '', paragraphs: paras })
          })
          .catch(() => { if (alive === true) setQuote({ status: 'fail' }) })
        return () => { alive = false; if (ac !== null) { try { ac.abort() } catch { /* ignore */ } } }
      }, [open, view, homeCurrentId, homeQuoteNum, quoteNonce])

      // Ctrl/⌘+K：仅首页且有书目时唤出搜索（Esc / ↑↓ / Enter 由输入框自身处理）
      useEffect(() => {
        if (open !== true) return undefined
        const onKey = (e) => {
          if (view !== 'home' || novels.length === 0) return
          if ((e.ctrlKey === true || e.metaKey === true) && String(e.key).toLowerCase() === 'k') {
            e.preventDefault()
            setHomeSearchOpen(true)
            return
          }
          if (e.key === 'Escape' && homeSearchOpen === true) {
            e.preventDefault()
            setHomeSearchOpen(false)
            setHomeKw('')
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [open, view, novels.length, homeSearchOpen])
      // 搜索框打开即聚焦（popover 首键可用；输入引用在渲染回调里挂载）
      useEffect(() => { if (homeSearchOpen === true && searchInputRef.current !== null) searchInputRef.current.focus() }, [homeSearchOpen])

      // 几何：会话根 rect 覆盖内容区（视口绝对边缘）；无会话/失效 → 降级（左侧=侧栏右缘；top=0；右/下=视口边缘）
      useEffect(() => {
        if (open !== true) return undefined
        let ro = null
        let roRoot = null
        let sro = null
        let mo = null
        let lastGeomKey = ''
        const applyGeom = (g) => {
          const key = `${g.mode}|${g.left}|${g.top}|${g.right}|${g.bottom}`
          if (key === lastGeomKey) return
          lastGeomKey = key
          setGeom(g)
        }
        const measure = () => {
          const root = findConversationRoot()
          if (root !== null && typeof root.getBoundingClientRect === 'function') {
            const r = root.getBoundingClientRect()
            if (r.width > 0 && r.height > 0) {
              if (roRoot !== root) {
                roRoot = root
                try { if (ro !== null) ro.disconnect() } catch { /* ignore */ }
                try {
                  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(measure); ro.observe(root) }
                } catch { /* ignore */ }
              }
              applyGeom({ mode: 'root', left: r.left, top: r.top, right: r.right, bottom: r.bottom })
              return
            }
          }
          const sb = findSidebarEl()
          let left = 280
          if (sb !== null) {
            try {
              const r = sb.getBoundingClientRect()
              if (r.width > 0 && r.height > 0) left = r.right
            } catch { /* ignore */ }
          }
          // 降级几何统一用视口绝对边缘（right/bottom=视口右/下缘），渲染层换算显式宽高——渲染期不读 window
          const vw = typeof window === 'undefined' ? 0 : window.innerWidth
          const vh = typeof window === 'undefined' ? 0 : window.innerHeight
          applyGeom({ mode: 'fallback', left, top: 0, right: vw, bottom: vh })
        }
        measure()
        try {
          const sb = findSidebarEl()
          if (sb !== null && typeof ResizeObserver === 'function') { sro = new ResizeObserver(measure); sro.observe(sb) }
        } catch { /* ignore */ }
        try {
          if (typeof MutationObserver === 'function' && typeof document !== 'undefined' && document.body !== null) {
            mo = new MutationObserver(measure)
            mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-phase'] })
          }
        } catch { /* ignore */ }
        try { if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('resize', measure) } catch { /* ignore */ }
        return () => {
          try { if (ro !== null) ro.disconnect() } catch { /* ignore */ }
          try { if (sro !== null) sro.disconnect() } catch { /* ignore */ }
          try { if (mo !== null) mo.disconnect() } catch { /* ignore */ }
          try { if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('resize', measure) } catch { /* ignore */ }
        }
      }, [open])

      // Esc：先关新建弹窗，再关控制台。绑定/工作区对话框开在其上时**让位**（`s.bind !== null` /
      // `s.entryOpen === true`）——让位后由对话框**自身**的 Esc 监听接手（CLEAN-007 D-1：
      // BindDialog 已自挂；此前让位后无人接手 ⇒ 绑定面板打开时 Esc 无反应）。
      // UX-012：新建弹窗 busy 中（创建请求在飞）不关——避免请求完成后无处落 notice。
      useEffect(() => {
        if (open !== true) return undefined
        const onKey = (e) => {
          if (e.key !== 'Escape') return
          const s = store.get()
          if (s.bind !== null || s.entryOpen === true) return
          // 审查 F-04 第二道保险：首页搜索下拉打开时 Esc 归搜索层（关下拉），不再连带关控制台。
          if (homeSearchOpen === true && homeSearchQ !== '') return
          if (creating === true) {
            // 经 closeCreate 关闭（CLEAN-007 F3：dirName 与 createNotice 同点复位）——本回调在渲染
            // 完成后才被触发，`closeCreate`（下方 const）此时已初始化，无 TDZ 风险。
            // **R1 复审 C-11 补注**：本 effect 的 deps = `[open, creating, createBusy]`（与改动前逐字相同）
            // ⇒ `createBusy` 翻转即重注册，闭包内守卫读值为**实时**（无陈旧闭包）。
            closeCreate()
            return
          }
          store.set({ consoleOpen: false, consoleFocus: null })
        }
        try { if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('keydown', onKey) } catch { /* ignore */ }
        return () => { try { if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('keydown', onKey) } catch { /* ignore */ } }
      }, [open, creating, createBusy, homeSearchOpen, homeSearchQ])

      // 聚焦书目：数据到达后滚动到卡片并保持高亮（[data-focus]）；聚焦书落在折叠尾部时先展开再滚。
      // UX-012：novels.length 入 deps——创建成功即置 consoleFocus，但新卡片要等下一轮
      // 轮询（≤2.5s）才进树；列表长度变化时补一次滚动（dataLoaded 布尔不随刷新翻转）。
      const dataLoaded = poll.data !== null
      useEffect(() => {
        if (open !== true || snap.consoleFocus === null || snap.consoleFocus === undefined) return undefined
        if (typeof document === 'undefined' || document === null) return undefined
        const node = document.querySelector('.nv-ccard[data-nv-id="' + snap.consoleFocus + '"]')
        if (node !== null) {
          try { if (typeof node.scrollIntoView === 'function') node.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) } catch { /* ignore */ }
        } else if (expanded !== true && visibleNovels.some((n) => n.id === snap.consoleFocus)) {
          setExpanded(true) // 折叠态隐藏了聚焦书：先展开（deps 含 expanded，下轮再滚动）
        }
        return undefined
      }, [open, snap.consoleFocus, dataLoaded, expanded, kwL, novels.length])

      // CLEAN-007 F6：新建弹窗模态语义（role/aria-modal/可访问名）+ 焦点陷阱/焦点归还。
      // hook 恒定调用：MUST 位于本组件早退之前。
      const cmodalRef = useRef(null)
      useModalFocus(creating, cmodalRef)

      if (open !== true) return null

      const closeConsole = () => { if (busy !== true) store.set({ consoleOpen: false, consoleFocus: null }) }
      // UX-012：新建弹窗关闭（遮罩点击/✕/取消/Esc 共用）；busy（创建请求在飞）禁关。
      // CLEAN-007 F3：一并复位 `dirName`——原仅创建成功路径清（`:3348` 处 setDirName('')），
      // 失败/取消/Esc/遮罩四路残留上次输入，重开时旧目录名仍在框内、易被误读为「已保存」；
      // 语义取「关窗即清」（与 createNotice 同点，二者同属本次编辑会话的临时态，无草稿保留意图）。
      const closeCreate = () => { if (createBusy !== true) { setCreating(false); setCreateNotice(''); setDirName('') } }

      // ── UX-014⑦：打开创作工作台共享单链（openCtl，单一事实源）──
      // 原 UX-013 开卡自动链（workspace.list 命中 root → workspaceId/cwd 回退 →
      // sessions.create → agentPresets.select → bindSession → confirmSwitchSelect →
      // launcher.open + ensureSplit；busy 防连点；自动链无 prompt——启动归创作台 ▶）
      // 与控制台 openBook 分支整体收口到 openCtl——侧栏抽屉卡片直接复用同一函数。
      const openBook = (novel, st) => openCtl.open(novel, st, {
        t, bindings, degraded, wsRoot,
        notice: (msg) => setNotice(msg),
        setBusy,
      })

      // ── UX-063 P0-a 第②步：首页跳转单一出口 ──
      // 语义 = 「关控制台 → 进创作台」；intent 为一次性意图：
      //   { tab: 'requests'|'publish' } = 下半区页签；{ chapter: n } = 聚焦第 n 章（含门禁失败章滚动）；
      //   { workflow: 'continue'|'new', chapter: n } = 真触发工作流（指令含第 N 章；客户端「新建章编辑面」已移除）。
      // 返工（REVIEW-UX-063-S2-CR1 P1-2）：**同步投递**给已挂载的 SplitWorkspace（sink），不再依赖
      //   effect 依赖变化——「分栏已开且同一本书」时也能触发；投递不成功（尚未挂载）才落 pending 兜底，
      //   且意图带 novelId（消费侧校验，禁止跨书误触发）。所有失败/早退路径不残留意图。
      // UX-064：targetId 缺省 = 当前书；书架卡片/搜索结果可显式指定目标书（同一出口，禁止旁路）
      const enterWriting = (intent, targetId = homeCurrentId) => {
        const bookId = targetId !== null && targetId !== undefined ? targetId : homeCurrentId
        const book = bookId !== null ? (orderedNovels.find((n) => n.id === bookId) ?? null) : null
        if (bookId === null || book === null) { setNotice(t('homeNoBooks')); return }
        const full = { ...(intent ?? {}), novelId: bookId }
        store.set({ selected: bookId, consoleOpen: false, consoleFocus: null })
        // 审查 F-03：未绑定书必须走与卡片/侧栏抽屉**同一条创建链**——原来首页直接开台，
        // 工作台显示「未绑定」，且抽屉会显示宿主当前会话（= 别的书），BUG-014 同型症状的残留路径。
        // 意图（章号/页签/工作流）先存 pending，分栏激活后由 [intentKey, snap.active] effect 消费。
        if (bindings[bookId] === undefined && degraded !== true) {
          pendingHomeIntent = full
          openBook(book, 'none')
          return
        }
        if (novelSplit.active === true) {
          novelSplit.setBook(bookId)
          // 同步消费：已挂载则由 SplitWorkspace sink 立即执行（同书二次点击同样生效）
          if (homeIntentSink === null || homeIntentSink(full) !== true) pendingHomeIntent = full
          return
        }
        if (novelSplit.open(bookId) !== true) {
          pendingHomeIntent = null // 打开失败：不留意图（防后续误触发）
          setNotice(t('apiError'))
          return
        }
        // UX-064 S2 R2（P1-2）：SplitWorkspace 常驻（inactive 时只返回 null，不卸载）⇒ 挂载兜底
        // effect 的 deps 不会因 active 翻转自动执行。先尝试已注册 sink 同步消费（同书即生效），
        // 失败（换书 / sink 尚未注册）才落 pending，由 [intentKey, snap.active] effect 消费。
        if (homeIntentSink !== null && homeIntentSink(full) === true) return
        pendingHomeIntent = full
      }

      // UX-013（批注②.4）：卡片 ➤ 启动工作流函数已删（launch/promptLaunch 的卡片消费点退役）；
      // promptLaunch 保留——创作台工作流控制条「▶ 开始/继续工作流」（SplitWorkspace）仍复用。

      // ── UX-011：删除小说（小说管理工作台职责）。P-07：仅用户在 confirm 弹窗显式
      // 确认后触发，无任何自动删除路径；confirm 不可用 = fail-closed 不删除。
      // 不依赖会话服务（degraded 降级态仍可用）；绑定键删除走 settings.mutate unset
      // （UX-013 探针实测：deep-merge 的 settings.update 无法表达键级删除，
      // 读-合并-整表写会使残留键保留——旧宿主无 mutate 时回退，失败仅提示不阻断）；
      // 删除成功后轮询自然刷新书目列表（≤2.5s）。
      const removeBook = async (novel) => {
        let confirmed = false
        try {
          if (typeof window === 'undefined' || typeof window.confirm !== 'function') return
          confirmed = window.confirm(t('delConfirm', novel.title, novel.id)) === true
        } catch { return }
        if (confirmed !== true) return
        try {
          const r = await apiJson('/novel-writing/api/novel-delete', { novel: novel.id })
          if (r.ok !== true) { setNotice(t('delFailPrefix') + (typeof r.error === 'string' ? r.error : 'unknown')); return }
        } catch (e) {
          setNotice(t('delFailPrefix') + errOf(e))
          return
        }
        // UX-013（探针实测修复）：绑定键删除必须走 settings.mutate 的 unset 路径操作——
        // settings.update 是 deep-merge patch（dsh-settings mergeLayers），键级删除无法表达：
        // 读-合并-整表写会把「缺键的整表」再并入旧表，键实际保留（probe 实测 binding 残留）。
        // mutate 不可用时回退旧读-合并-整表写（仅尽力而为，并提示失败）。
        // 审查 F-05：绑定清理失败必须**可见**——原实现在清理后无条件 `setNotice(delDone)`，
        // 把失败提示盖掉，用户只看到「删除成功」，settings 里孤儿绑定仍在。
        // 另：mutate / update 两通道都缺面时原来没有任何分支（静默留孤儿绑定），现在给出提示。
        let bindCleanupErr = ''
        if (launcher.apiHas('settings', 'mutate')) {
          try {
            const m = await launcher.api.settings.mutate({ ns: 'novel-writing', ops: [{ op: 'unset', path: ['bindings', novel.id] }] })
            if (m.result.ok !== true) bindCleanupErr = t('delBindFailPrefix') + rpcErr(m.result)
          } catch (e) { bindCleanupErr = t('delBindFailPrefix') + errOf(e) }
        } else if (launcher.apiHas('settings', 'update')) {
          try {
            const fresh = await apiJson('/novel-writing/api/overview')
            const cur = fresh !== null && typeof fresh === 'object' && fresh.bindings !== null && typeof fresh.bindings === 'object' ? fresh.bindings : {}
            if (cur[novel.id] !== undefined) {
              const next = { ...cur }
              delete next[novel.id]
              const b = await launcher.api.settings.update({ ns: 'novel-writing', patch: { bindings: next } })
              if (b.result.ok !== true) bindCleanupErr = t('delBindFailPrefix') + rpcErr(b.result)
            }
          } catch (e) { bindCleanupErr = t('delBindFailPrefix') + errOf(e) }
        } else {
          // 两通道都缺面：书名已删，绑定键无法清理（如实告知，不伪装成功）
          bindCleanupErr = t('delBindFailPrefix') + t('apiError')
        }
        // 删除的是当前聚焦书时清 consoleFocus（焦点指向已不存在的卡片）
        if (store.get().consoleFocus === novel.id) store.set({ consoleFocus: null })
        // 先清投影再给提示：删除后该书不应再有「刚绑定」的投影
        bindProjection.sweep(novel.id, null)
        setNotice(bindCleanupErr !== '' ? t('delDone', novel.title) + ' · ' + bindCleanupErr : t('delDone', novel.title))
      }

      // ── UX-012：新建 = 仅创建。自动启动链（sessions.create→预设挂载→绑定→
      // 打开分栏→发指令）整体退役——创建之后所有动作点卡片进创作工作台进行
      // （启动归「▶ 开始工作流」钮，绑定归卡片 🔗 / 绑定面板）。表单仅目录名：
      // novel-create 只传 { name }——宿主 createProject 对缺省 title 默认
      // title=name（lib/index.js createProject），卡片名=目录名直到工作流定书名。
      const runCreate = async () => {
        if (createBusy) return
        const name = dirName.trim()
        if (name === '') { setCreateNotice(t('nameRequired')); return }
        setCreateBusy(true)
        setCreateNotice('')
        try {
          const r = await apiJson('/novel-writing/api/novel-create', { name })
          // 成功：关弹窗 + 控制台 notice 指引下一步 + selected/consoleFocus 就位新书
          // （点击卡片即进创作台；卡片本体要等下一轮 overview 轮询 ≤2.5s 后出现）
          setCreating(false)
          setDirName('')
          setCreateNotice('')
          store.set({ selected: r.id, consoleFocus: r.id })
          setNotice(t('createDoneHint', r.title ?? r.id))
        } catch (e) {
          setCreateNotice(t('createFailPrefix') + errOf(e))
        } finally {
          setCreateBusy(false)
        }
      }

      // ── UX-008⑤ 排序控制 + 拖拽换位（参照 dsh-worktable sortBtn 两态 + 管理模式 HTML5 拖拽）──
      // 切手动态：首次进入读持久顺序（事件回调内读 localStorage，渲染期零副作用）；无持久/失效回退 overview 顺序。
      const enterManual = () => {
        setSortMode('manual')
        if (manualOrder === null) {
          const saved = loadOrderSaved()
          setManualOrder(saved !== null ? saved : knownIds.slice())
        }
      }
      // dragover 落点换位（与参考实现同型：splice 移除再插入，实时重排 + 持久化）
      const moveManual = (id, targetId) => {
        if (id === targetId) return
        const list = orderedNovels.map((n) => n.id)
        const from = list.indexOf(id)
        const to = list.indexOf(targetId)
        if (from < 0 || to < 0) return
        list.splice(from, 1)
        list.splice(to, 0, id)
        setManualOrder(list)
        persistOrder(list)
      }
      const onCardDragStart = (id, e) => {
        dragIdRef.current = id
        setDragId(id)
        try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id) } catch { /* ignore */ }
      }
      const onCardDragOver = (id, e) => {
        e.preventDefault()
        if (overId !== id) setOverId(id)
        const d = dragIdRef.current
        if (d !== null && d !== id) moveManual(d, id)
      }
      const onCardDrop = (id, e) => { try { e.preventDefault() } catch { /* ignore */ } }
      const onCardDragEnd = () => { dragIdRef.current = null; setDragId(null); setOverId(null) }

      const foundSessions = kwL !== '' && sessionsAll !== null
        ? sessionsAll.ids.map((id) => sessionsAll.byId[id]).filter((e) => e !== null && e !== undefined
            && (String(e.displayTitle ?? e.id).toLowerCase().includes(kwL) || String(e.id).toLowerCase().includes(kwL)))
        : []
      const wsRoot = overview !== null && typeof overview.root === 'string' ? overview.root : ''
      // UX-009①：entryLabel 拆首 emoji（'📖 小说管理工作台' → 📖 18px + 文字 16px/600 分节点渲染；无空格整体回退）
      const entryTitle = /^(\S+)\s+(.*)$/.exec(t('entryLabel'))

      // ── UX-064 书斋首页（四态：加载 / 概览失败 / 空态 / 有书）──
      // 数据全部来自 overview（homeNovel）+ 该书 detail（homeDetail）+「上次写到」那章的引文（异步单请求）。
      const homeBody = () => {
        // P0-1（R2）：rest 参数 + 展开——`.nv-home` 的五个直接子节点（hero / quote / rule / shelf / deskline）
        // 平铺进 CSS 网格；写成 `(children) => ...` 只会传进第一个子节点，网格整行塌陷。
        const shell = (...children) => el('div', { className: 'nv-home' }, ...children)

        // ① overview 失败（必须先于 loading：usePoll 失败=setData(null)+setError，否则错误态永不可达）
        if (poll.error !== null) {
          return shell(el('div', { className: 'nv-home-state nv-home-state-err', role: 'alert' },
            el('div', { className: 'nv-home-state-title' }, t('homeOverviewFailed')),
            el('p', { className: 'nv-home-state-msg' }, t('apiError')),
            el('button', { type: 'button', className: 'nv-home-cta nv-home-retry', onClick: retryHome }, t('homeRetry'))))
        }
        // ② 首轮未回：只出加载态（不得渲染「无书」假空态 / 假 0 计数 / CTA）；重试后 error 清空自然回此态
        if (homeLoading === true) {
          return shell(el('div', { className: 'nv-home-state', role: 'status' }, t('homeDataLoading')))
        }
        // ③ 已回且确实 0 本：空态（console-empty.html 文案 + 三步卡 + 三本幽灵书）
        if (homeEmpty === true) {
          return shell(
            el('section', { className: 'nv-home-hero nv-hero empty-hero nv-empty-hero' },
              el('div', { className: 'nv-hero-left' },
                el('div', { className: 'nv-eyebrow' },
                  el('span', { className: 'nv-tick', 'aria-hidden': true }),
                  el('span', null, t('homeEmptyTitle'))),
                el('h1', { className: 'nv-hero-title' }, t('homeEmptyLead')),
                el('div', { className: 'nv-hero-meta' }, el('span', { className: 'nv-home-meta-lead' }, t('homeEmptySub'))),
                el('div', { className: 'nv-hero-actions' },
                  el('button', { type: 'button', className: 'nv-home-cta nv-btn-lg', onClick: () => { setCreating(true); setCreateNotice('') } },
                    nvIcon('plus', 15), el('span', { className: 'nv-home-cta-text' }, t('homeEmptyCta')))),
                el('p', { className: 'nv-hero-note' }, t('homeEmptyNote')))),
            el('aside', { className: 'nv-quote nv-quote-card nv-empty-quote', 'aria-label': t('homeStepsLabel') },
              el('span', { className: 'nv-empty-cover', 'aria-hidden': true }, t('homeEmptyCover')),
              el('div', { className: 'nv-empty-steps' },
                el('div', { className: 'nv-empty-steps-title' }, t('homeStepsTitle')),
                el('ol', { className: 'nv-empty-steps-list' },
                  el('li', null, t('homeStep1')),
                  el('li', null, t('homeStep2')),
                  el('li', null, t('homeStep3'))))),
            el('hr', { className: 'nv-home-rule' }),
            el('section', { className: 'nv-home-shelf nv-shelf', 'aria-label': t('homeShelfHeading') },
              el('div', { className: 'nv-shelf-head' },
                el('h2', { className: 'nv-shelf-title' },
                  t('homeShelfHeading'),
                  el('span', { className: 'nv-shelf-count' }, t('homeShelfCount', 0)))),
              el('div', { className: 'nv-empty-shelf' },
                el('div', { className: 'nv-empty-shelf-ghosts', 'aria-hidden': true },
                  el('span', { className: 'nv-ghost' }), el('span', { className: 'nv-ghost' }), el('span', { className: 'nv-ghost' })),
                el('div', { className: 'nv-empty-shelf-text' },
                  el('span', { className: 'nv-empty-shelf-t' }, t('homeEmptyShelf')),
                  el('span', { className: 'nv-empty-shelf-d' }, t('homeEmptyShelfHintA'), el('br', { key: 'eb' }), t('homeEmptyShelfHintB'))))),
            el('footer', { className: 'nv-home-deskline' },
              el('span', { className: 'nv-deskline-label' }, t('homeDesk')),
              el('span', { className: 'nv-deskline-todo' }, t('homeEmptyTodo')),
              el('span', { className: 'nv-deskline-right' }, t('homeWorkspace') + '　' + (wsRoot !== '' ? wsRoot : t('wsUnset')))))
        }
        // ④ overview 已回但当前书解析不到（切书瞬间）：视作未就绪
        if (homeNovel === null) {
          return shell(el('div', { className: 'nv-home-state', role: 'status' }, t('homeDataLoading')))
        }

        const novelTitle = String(homeNovel.title ?? homeNovel.id)
        const lastNum = homeSaveAt !== null ? homeSaveAt.num : null
        const todoUnknown = homeTodo === null
        const wordsText = homeWords === null ? '—' : (homeWords.wan !== undefined ? t('homeWanWords', homeWords.wan) : t('homeWordCount', homeWords.chars))
        // 阶段名走映射（英文枚举不直出给用户）；色点语气同映射
        const stageName = t(homeStage.key)
        // detail 未就绪的两种诚实态（note 文案 + 重试按钮同一出处）
        const detailNote = homeDetailFailed === true
          ? t('homeDetailFailedNote')
          : (homeDetailStale === true ? t('homeDetailStaleNote') : null)
        // 引文四态：detail 未到位 → 加载/失败；detail 就绪但无章 → 还没有正文；否则取异步读取结果
        const quoteState = homeDetail === null
          ? (homeDetailFailed === true ? 'fail' : 'loading')
          : (homeQuoteNum === null ? 'empty' : quote.status)
        const quoteParas = quoteState === 'ok' ? (quote.paragraphs ?? []) : []
        const quoteNum = quoteState === 'ok' && typeof quote.num === 'number' ? quote.num : lastNum
        const quoteName = quoteState === 'ok' && typeof quote.name === 'string' ? quote.name : ''
        // CTA：0 章新书 =「写第 1 章」；有章 =「续写第 N 章」（N = 真实最大章号 + 1）；未就绪 ⇒ 禁用 +「正在读取…」
        const ctaLabel = homeDetail === null
          ? t('homeReadingNow')
          : (homeChapterTotal === 0 && homeNextNum === 1
              ? t('homeStartFirstChapter')
              : (homeNextNum === null ? t('homeReadingNow') : t('homeContinueCta', homeNextNum)))
        const savedText = homeDetail === null
          ? (homeDetailFailed === true ? t('homeSaveUnknown') : t('homeReadingNow'))
          : (homeDetailStale === true // stale ≠「尚无保存记录」：detail 已到但为空按未知给，与 brief §9 一致
              ? t('homeSaveUnknown')
              : (homeSaveAt === null
                  ? t('homeNoSave')
                  : (homeSavedFmt !== null
                      ? t('homeDeskSaved', homeSaveAt.num, homeSavedFmt.day, homeSavedFmt.time)
                      : t('homeSaveUnknown'))))
        const metaParts = []
        if (homeGenreName !== null) metaParts.push(homeGenreName)
        if (homeKind !== null) metaParts.push(homeKind)
        metaParts.push(t('homeChapterUnit', homeChapterTotal))
        metaParts.push(wordsText)
        // 封面 6 色：书名/ID 稳定哈希 → data-tone 0..5（同一本书永远同色，不随渲染顺序跳）
        const coverSeed = (id) => {
          const s = String(id)
          let h = 0
          for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) % 6
          return h
        }
        // 标题内逗号朱砂高亮（只切真实标题，不改数据）
        const titleParts = novelTitle.split(/([，,])/)
        return shell(
          // ① 英雄区：正在写 · 第 N 章 / 书名 / 题材·类型·章数·字数·阶段 / 主 CTA + 打开上一章 / 续写说明
          el('section', { className: 'nv-home-hero nv-hero' },
            el('div', { className: 'nv-hero-left' },
              el('div', { className: 'nv-eyebrow' },
                el('span', { className: 'nv-tick', 'aria-hidden': true }),
                el('span', null, lastNum === null && homeDetailStale !== true && homeDetailFailed !== true && homeChapterTotal === 0 ? t('homeNoChapters') : t('homeWritingPrefix')),
                lastNum !== null ? el('span', { className: 'nv-eyebrow-sep', 'aria-hidden': true }, '·') : null,
                lastNum !== null ? el('span', null, t('homeWritingNow', lastNum)) : null),
              el('h1', { className: 'nv-hero-title', title: novelTitle },
                titleParts.map((p, i) => (/^[，,]$/.test(p)
                  ? el('span', { key: 'tc' + i, className: 'nv-hero-title-comma', 'aria-hidden': true }, p)
                  : p))),
              el('div', { className: 'nv-hero-meta' },
                metaParts.flatMap((p, i) => (i === 0
                  ? [el('span', { key: 'm' + i }, p)]
                  : [el('span', { key: 'ms' + i, className: 'nv-home-meta-sep', 'aria-hidden': true }, '·'),
                     el('span', { key: 'm' + i }, p)])),
                el('span', { className: 'nv-home-meta-sep', 'aria-hidden': true }, '·'),
                el('span', { className: 'nv-stage' },
                  el('span', { className: 'nv-stage-dot', 'data-tone': homeStage.tone ?? 'none', 'aria-hidden': true }),
                  el('span', null, stageName))),
              el('div', { className: 'nv-hero-actions' },
                el('button', {
                  type: 'button', className: 'nv-home-cta nv-btn-lg',
                  // 所见即所得：承诺写第 N 章即真触发工作流写第 N 章；N 未知 / detail 失败 / stale ⇒ 禁用（不猜 1）
                  disabled: homeDetail === null || homeNextNum === null || homeDetailStale === true,
                  title: detailNote !== null ? detailNote : undefined,
                  onClick: () => { if (homeNextNum !== null) enterWriting({ workflow: 'continue', chapter: homeNextNum }) },
                },
                  nvIcon('penLine', 15),
                  el('span', { className: 'nv-home-cta-text' }, ctaLabel)),
                lastNum !== null && homeDetail !== null
                  ? el('button', { type: 'button', className: 'nv-hero-quiet', onClick: () => enterWriting({ chapter: lastNum }) },
                      el('span', null, t('homeOpenChapter', lastNum)), nvIcon('arrowRight', 14))
                  : null),
              detailNote !== null
                ? el('p', { className: 'nv-hero-note nv-home-note-err' },
                    el('span', null, detailNote),
                    el('button', { type: 'button', className: 'nv-home-retry', onClick: retryHome }, t('homeRetry')))
                : el('p', { className: 'nv-hero-note' }, t('homeContinueNote')))),
          // ② 上次写到的内容（异步读取；loading / ok / empty / fail 四态，截断在数据层，不做 CSS 裁切冒充）
          //    渲染 = 一段 dim + `<br>` + 末段（mock 口径），不是两个大间距 <p>
          el('aside', { className: 'nv-quote nv-quote-card', 'aria-label': t('homeQuoteLabel') },
            el('div', { className: 'nv-quote-kicker' },
              el('span', { className: 'nv-quote-kicker-ico', 'aria-hidden': true }, nvIcon('penLine', 12)),
              el('span', null, t('homeLastWritten'))),
            el('div', { className: 'nv-quote-text' },
              quoteState === 'ok'
                ? [
                    quoteParas.length > 1 ? el('span', { key: 'qd', className: 'nv-quote-dim' }, quoteParas[0]) : null,
                    quoteParas.length > 1 ? el('br', { key: 'qb' }) : null,
                    el('span', { key: 'ql' }, quoteParas[quoteParas.length - 1]),
                  ]
                : (quoteState === 'loading'
                    ? el('p', { className: 'nv-quote-state' }, t('homeQuoteLoading'))
                    : (quoteState === 'fail'
                        ? el('p', { className: 'nv-quote-state nv-quote-state-err' },
                            el('span', null, t('homeQuoteFailed')),
                            el('button', { type: 'button', className: 'nv-home-retry', onClick: () => setQuoteNonce((n) => n + 1) }, t('homeRetry')))
                        : el('p', { className: 'nv-quote-state' }, t('homeQuoteEmpty'))))),
            el('div', { className: 'nv-quote-foot' },
              quoteNum !== null
                ? el('span', { className: 'nv-quote-source' }, t('homeWritingNow', quoteNum) + (quoteName !== '' ? ' · ' + quoteName : ''))
                : null)),
          el('hr', { className: 'nv-home-rule' }),
          // ③ 书架：真实书 ≤6 本 + 新建磁贴；封面/章数/字数/相对时间全部来自真实数据
          el('section', { className: 'nv-home-shelf nv-shelf', 'aria-label': t('homeShelfHeading') },
            el('div', { className: 'nv-shelf-head' },
              el('h2', { className: 'nv-shelf-title' },
                t('homeShelfHeading'),
                el('span', { className: 'nv-shelf-count' }, t('homeShelfCount', orderedNovels.length))),
              el('div', { className: 'nv-shelf-tools' },
                el('span', { className: 'nv-shelf-sort' }, t('homeShelfRecent')),
                el('button', { type: 'button', className: 'nv-shelf-all', onClick: () => { setBookMenu(false); setView('books') } }, t('homeShelfAll')))),
            el('div', { className: 'nv-shelf-row' },
              orderedNovels.slice(0, 6).map((n) => {
                const d = details !== null ? (details[n.id] ?? null) : null
                const total = deriveHomeChapterTotal(d, n)
                const last = deriveHomeSaveAt(d)
                const since = last !== null ? last.iso : (typeof n.lastUpdated === 'string' ? n.lastUpdated : null)
                const day = since !== null ? deriveHomeRelativeDay(since) : null
                const title = String(n.title ?? n.id)
                const genre = shortGenre(n.genre)
                const w = deriveHomeWords(n.totalWords)
                const wText = w === null ? '—' : (w.wan !== undefined ? t('homeWanWords', w.wan) : t('homeWordCount', w.chars))
                return el('button', {
                  key: n.id, type: 'button', className: 'nv-shelf-card nv-book-card',
                  'data-on': n.id === homeCurrentId ? 'true' : undefined,
                  'aria-label': t('homeBookAria', title, total, n.id === homeCurrentId ? t('homeShelfReading') : (day === null ? '—' : (day.key === 'homeDaysAgo' ? t(day.key, day.n) : t(day.key)))),
                  // 点书进书：优先落在该书真实最后一章（detail 未就绪 → 不传章号，让分栏落默认）
                  onClick: () => enterWriting(last !== null ? { chapter: last.num } : {}, n.id),
                },
                  el('span', { className: 'nv-cover', 'data-tone': String(coverSeed(n.id)) },
                    el('span', { className: 'nv-cover-frame', 'aria-hidden': true }),
                    el('span', { className: 'nv-cover-genre' }, genre !== null ? genre : t('homeNovelFallback')),
                    el('span', { className: 'nv-cover-title' }, title),
                    el('span', { className: 'nv-cover-seal', 'aria-hidden': true }, title.slice(0, 1)),
                    el('span', { className: 'nv-cover-no' }, t('homeChapterUnit', total)),
                    n.id === homeCurrentId ? el('span', { className: 'nv-bookmark', 'aria-hidden': true }) : null),
                  el('span', { className: 'nv-book-caption' },
                    el('span', { className: 'nv-book-stat' }, wText),
                    el('span', { className: 'nv-book-now', 'data-on': n.id === homeCurrentId ? 'true' : undefined },
                      n.id === homeCurrentId
                        ? el('span', null,
                            el('span', { className: 'nv-book-now-dot', 'aria-hidden': true }),
                            t('homeShelfReading'))
                        : (day === null ? '—' : (day.key === 'homeDaysAgo' ? t(day.key, day.n) : t(day.key))))))
              }),
              el('button', { type: 'button', className: 'nv-shelf-add', onClick: () => { setCreating(true); setCreateNotice('') } },
                nvIcon('plus', 20),
                el('span', { className: 'nv-shelf-add-t' }, t('homeShelfAdd')),
                el('span', { className: 'nv-shelf-add-d' }, t('homeShelfAddHint'))))),
          // ④ 书案线：真实未发布章数 + 真实请求数 + 阶段名 + 最近保存（末章 updatedAt 三态）
          el('footer', { className: 'nv-home-deskline' },
            el('span', { className: 'nv-deskline-label' }, t('homeDesk')),
            el('span', { className: 'nv-deskline-todo' }, todoUnknown ? t('homeDeskUnpublished', '—') : t('homeDeskUnpublished', homeTodo.unpublished)),
            el('span', { className: 'nv-deskline-sep', 'aria-hidden': true }, '·'),
            el('span', { className: 'nv-deskline-todo' }, Number.isFinite(homeNovel.requests) ? t('homeDeskRequests', homeNovel.requests) : '—'),
            el('span', { className: 'nv-deskline-sep', 'aria-hidden': true }, '·'),
            el('span', { className: 'nv-deskline-stage' }, stageName),
            el('span', { className: 'nv-deskline-right' }, savedText)))
      }

      const g = geom !== null ? geom : { mode: 'fallback', left: 280, top: 0, right: 0, bottom: 0 }
      return el('div', {
        className: 'nv-console',
        'data-view': view,
        // g 为视口绝对坐标（right/bottom 是矩形边缘位置，非 inset 偏移）——必须换算显式宽高：
        // CSS right/bottom 从视口右/下缘向内量，直接填绝对坐标会使宽高 ≈ 0（实测 w=1px/h=0 不可见）
        style: {
          left: g.left + 'px',
          top: g.top + 'px',
          width: Math.max(0, g.right - g.left) + 'px',
          height: Math.max(0, g.bottom - g.top) + 'px',
        },
      },
        // ── UX-064 顶栏（墨纸）：**仅首页渲染**（书籍页保留原 .nv-console-head，避免出现双顶栏）──
        // 左 = 书斋印 + 品牌字 + 副题 + 工作区切换；右 = 首页搜索 + 新建书 + 设置 + 关闭
        view === 'home' ? el('div', { className: 'nv-topbar' },
          el('div', { className: 'nv-brand' },
            el('span', { className: 'nv-seal nv-brand-seal', 'aria-hidden': true }, t('homeSeal')),
            el('span', { className: 'nv-brand-word' }, t('homeBrand')),
            el('span', { className: 'nv-brand-sub' }, t('homeBrandSub'))),
          el('button', {
            type: 'button', className: 'nv-wsswitch',
            title: t('wsSwitch'), onClick: () => store.set({ entryOpen: true }),
          },
            nvIcon('folder', 15),
            el('span', { className: 'nv-ws-label' }, t('homeWorkspace')),
            el('span', { className: 'nv-ws-path', title: wsRoot }, wsRoot !== '' ? wsRoot : t('wsUnset')),
            nvIcon('chevronDown', 13)),
          el('div', { className: 'nv-topbar-right' },
            // 搜索：仅「有书的首页」出现（空态 / 加载 / 失败态不渲染，避免对空书架做假搜索）
            poll.data !== null && novels.length > 0
              ? el('div', { className: 'nv-tsearch' },
                  nvIcon('search', 15),
                  el('input', {
                    ref: searchInputRef, className: 'nv-tsearch-input', type: 'text',
                    value: homeKw, placeholder: t('homeSearchPh'), 'aria-label': t('homeSearchPh'),
                    autoComplete: 'off', spellCheck: false,
                    role: 'combobox', 'aria-controls': 'nv-tsearch-list', 'aria-autocomplete': 'list',
                    'aria-expanded': homeSearchOpen === true && homeSearchQ !== '' ? 'true' : 'false',
                    'aria-activedescendant': homeSearchResults.length > 0
                      ? 'nv-tsearch-opt-' + Math.min(homeSearchSel, homeSearchResults.length - 1)
                      : undefined,
                    onChange: (e) => { setHomeKw(e.target.value); setHomeSearchSel(0); setHomeSearchOpen(true) },
                    onFocus: () => setHomeSearchOpen(true),
                    onBlur: () => setHomeSearchOpen(false),
                    onKeyDown: (e) => {
                      // 审查 F-04：搜索层 Esc 只关下拉，不连带关闭控制台。两个 keydown 监听都挂在
                      // window 冒泡相位 ⇒ 原实现（仅 preventDefault）会同时触发控制台的 Esc 关闭。
                      // 正解与 ThemePicker 同源：阻止**同层其它监听**继续执行。
                      if (e.key === 'Escape') {
                        // 只有「下拉真的开着」才拦——否则 Esc 应继续冒泡到控制台关闭层。
                        if (homeSearchOpen === true && homeSearchQ !== '') {
                          e.preventDefault()
                          e.stopPropagation()
                          if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation()
                          setHomeSearchOpen(false)
                          setHomeKw('')
                          return
                        }
                        setHomeSearchOpen(false)
                        setHomeKw('')
                        return
                      }
                      const n = homeSearchResults.length
                      if (e.key === 'ArrowDown' && n > 0) { e.preventDefault(); setHomeSearchSel((i) => (i + 1) % n); return }
                      if (e.key === 'ArrowUp' && n > 0) { e.preventDefault(); setHomeSearchSel((i) => (i - 1 + n) % n); return }
                      if (e.key === 'Enter' && n > 0) {
                        e.preventDefault()
                        const r = homeSearchResults[Math.min(homeSearchSel, n - 1)]
                        setHomeSearchOpen(false); setHomeKw('')
                        enterWriting(r.chapter !== null && r.chapter !== undefined ? { chapter: r.chapter } : {}, r.novelId)
                      }
                    },
                  }),
                  el('kbd', { className: 'nv-kbd' }, t('homeSearchKey')),
                  homeSearchOpen === true && homeSearchQ !== ''
                    ? el('div', { className: 'nv-tsearch-pop', id: 'nv-tsearch-list', role: 'listbox', 'aria-label': t('homeSearchPh') },
                        homeSearchResults.length === 0 && homeSearchPending !== true
                          // 只有「章节数据都已到手且确实无匹配」才说没有找到（未就绪 ≠ 没有）
                          ? el('div', { className: 'nv-tsearch-none', role: 'status' }, t('homeNoResult'))
                          : el('div', { className: 'nv-tsearch-items' },
                              homeSearchResults.map((r, i) => el('button', {
                                key: r.key, id: 'nv-tsearch-opt-' + i, type: 'button', role: 'option',
                                'aria-selected': i === homeSearchSel ? 'true' : undefined,
                                className: 'nv-tsearch-item', 'data-on': i === homeSearchSel ? 'true' : undefined,
                                onMouseEnter: () => setHomeSearchSel(i),
                                // onMouseDown 抢先于 input blur（否则 blur 先关 popover 丢点击）
                                onMouseDown: (e) => {
                                  e.preventDefault()
                                  setHomeSearchOpen(false); setHomeKw('')
                                  enterWriting(r.chapter !== null && r.chapter !== undefined ? { chapter: r.chapter } : {}, r.novelId)
                                },
                              },
                                el('span', { className: 'nv-tsearch-item-title' }, r.title),
                                el('span', { className: 'nv-tsearch-item-sub' }, r.sub))),
                              homeSearchPending === true
                                ? el('div', { className: 'nv-tsearch-pending', role: 'status' }, t('homeReadingNow'))
                                : null))
                    : null)
              : null,
            el('button', {
              type: 'button', className: 'nv-tghost',
              // 「+ 新建书」= 直接开新建对话框（不是切到书籍页）
              onClick: () => { setCreating(true); setCreateNotice('') },
            },
              nvIcon('plus', 14), el('span', null, t('homeNewBookBtn'))),
            el('span', { className: 'nv-topbar-div', 'aria-hidden': true }),
            // UX-065：主题快速切换（设置图标之前；3 套 + 即时保存）
            el(ThemePicker, { t, variant: 'console' }),
            el('button', {
              type: 'button', className: 'nv-iconbtn', title: t('homeSettings'), 'aria-label': t('homeSettings'),
              onClick: () => store.set({ entryOpen: true }),
            }, nvIcon('slidersHorizontal', 16)),
            el('button', {
              type: 'button', className: 'nv-iconbtn nv-iconbtn-close', title: t('homeClose'), 'aria-label': t('homeClose'),
              onClick: closeConsole,
            }, nvIcon('x', 16))),
        ) : null,
        view === 'home' ? null : el('div', { className: 'nv-console-head' },
          el('span', { className: 'nv-console-title', title: t('entryLabel') },
            entryTitle !== null ? el('span', { className: 'nv-console-title-ico', 'aria-hidden': true }, nvIcon('bookOpen', 16)) : null,
            entryTitle !== null ? entryTitle[2] : t('entryLabel'),
          ),
          el('span', { className: 'nv-console-ws', title: wsRoot }, wsRoot !== '' ? wsRoot : t('wsUnset')),
          el('button', { type: 'button', className: 'nv-cbtn nv-cbtn-ws', onClick: () => store.set({ entryOpen: true }) }, t('wsSwitch')),
          el('button', { type: 'button', className: 'nv-cbtn', onClick: () => setView('home') }, t('homeBackHome')),
          el('button', { type: 'button', className: 'nv-mini', onClick: closeConsole, 'aria-label': t('closed') }, nvIcon('x', 16)),
        ),
        view === 'home'
          // 审查 F-02：首页此前没有 notice 宿主——主 CTA / 书架卡的失败提示（homeNoBooks、apiError）
          // 都被渲染到不存在的节点里，点击失败「零反馈」。此处补一个可见、可读的提示行。
          ? el('div', { className: 'nv-cbody nv-cbody-home' },
              notice !== ''
                ? el('div', { className: 'nv-caction-msg nv-home-notice', role: 'status', 'aria-live': 'polite' }, notice)
                : null,
              homeBody())
          : el('div', { className: 'nv-cbody' },
          el('div', { className: 'nv-cinner' },
            foundSessions.length > 0
              ? el('div', { className: 'nv-cfound' },
                  el('div', { className: 'nv-cfound-title' }, t('foundSessions', foundSessions.length)),
                  foundSessions.slice(0, 30).map((e) => el('button', {
                    key: e.id, type: 'button', className: 'nv-srow',
                    onClick: () => { launcher.open(e.id); store.set({ consoleOpen: false, consoleFocus: null }) },
                  },
                    el(BindDot, { st: statusOfEntry(e), title: '' }),
                    el('span', { className: 'nv-srow-title' }, e.displayTitle ?? e.id),
                    el('span', { className: 'nv-srow-sub' }, e.agentPreset === 'novel-writing' ? '✓ ' + e.agentPreset : (e.agentPreset ?? '')),
                  )),
                )
              : null,
            // 工具行：排序控制（UX-008⑤，仅手动态可拖拽）+ 错误/操作提示
            el('div', { className: 'nv-cactions' },
              el('div', { className: 'nv-csort' },
                el('button', { type: 'button', className: 'nv-csortbtn', 'data-on': sortMode === 'default' ? 'true' : undefined, onClick: () => setSortMode('default') }, t('sortDefault')),
                el('button', { type: 'button', className: 'nv-csortbtn', 'data-on': sortMode === 'manual' ? 'true' : undefined, onClick: enterManual }, t('sortManual')),
              ),
              poll.error !== null ? el('span', { className: 'nv-caction-err' }, t('apiError')) : null,
              notice !== '' ? el('span', { className: 'nv-caction-msg' }, notice) : null,
            ),
            // UX-055③ 空态英雄区（0 本书且已加载）：主区居中英雄空态——48px 图标 + 28px 大字 +
            // 副文案（复用 noNovels）+ 主按钮「新建小说」（accent 实底，= 现有创建链）；
            // 此路径隐藏网格与＋磁贴（zeroBooks 分支不渲染 .nv-cgrid）。
            // 有书但搜索无匹配 → 保留现有 .nv-empty（noMatch + search 图标）。
            // P1-2（R1 修复）：门控 = poll.data !== null && novels.length === 0——加载中/轮询
            // 瞬时错误（poll.data=null）不闪现英雄区；此时主体留白（不渲染 hero/空态/网格），
            // 工具行（排序/apiError 小字）与搜索行维持现状。
            poll.data !== null && novels.length === 0
              ? el('div', { className: 'nv-hero' },
                  el('span', { className: 'nv-hero-icon', 'aria-hidden': true }, nvIcon('bookOpen', 48)),
                  el('div', { className: 'nv-hero-title' }, t('heroStart')),
                  el('div', { className: 'nv-hero-sub' }, t('noNovels')),
                  el('button', { type: 'button', className: 'nv-cbtn-accent nv-hero-btn', onClick: () => { setCreating(true); setCreateNotice('') } }, t('newNovelBtn')),
                )
              : null,
            poll.data === null ? null : (novels.length === 0
              ? null
              : visibleNovels.length === 0
                ? el('div', { className: 'nv-empty', style: { margin: '4px 0' } }, nvIcon('search', 24), t('noMatch'))
                : null),
            // UX-055⑥ 稀疏居中（DEC-022 白名单，P1-1 R1 修复真交付）：1–2 本书时网格内容
            // 水平居中——内联覆盖模板为 repeat(auto-fit,minmax(320px,420px))（轨道组不再恒满宽，
            // justify-content:center 真实生效）+ 保留 justify-content:center；≥3 本恢复类模板
            // repeat(auto-fill,minmax(320px,1fr))（模板仅该分支条件化——Reviewer 裁定在白名单语义内）。
            // P0-0（R2 修复）：双门控与 hero 同构——加载中（poll.data=null）不渲染；**已加载且 0 本
            // 不渲染**（hero 独占空态：隐藏网格与＋磁贴——DEC-022 ①，杜绝 CTA 重复）——
            // 两分支互斥：0 本书只出 hero，有书只出网格。
            poll.data === null || novels.length === 0
              ? null
              : el('div', { className: 'nv-cgrid', style: novels.length >= 1 && novels.length <= 2 ? { gridTemplateColumns: 'repeat(auto-fit,minmax(320px,420px))', justifyContent: 'center' } : undefined },
              shownNovels.map((n) => el(ConsoleNovelCard, {
                key: n.id, t, novel: n,
                detail: details !== null ? (details[n.id] ?? null) : null,
                boundId: bindings[n.id] ?? null,
                useSessions: props.useSessions,
                degraded,
                focused: snap.consoleFocus === n.id,
                draggable: sortMode === 'manual',
                dragging: dragId === n.id,
                dragOver: dragId !== null && dragId !== n.id && overId === n.id,
                onDragStart: onCardDragStart,
                onDragOver: onCardDragOver,
                onDrop: onCardDrop,
                onDragEnd: onCardDragEnd,
                onOpen: openBook,
                onDelete: removeBook,
                onBind: (id, st) => {
                  if (degraded) { setNotice(t('sessionsMissing')); return }
                  store.set({ bind: { novelId: id, stale: st === 'stale' } })
                },
              })),
              overLimit === true
                ? el('button', {
                    key: 'nv-cfold', type: 'button', className: 'nv-cfold',
                    onClick: () => setExpanded(expanded ? false : true),
                  }, expanded === true ? t('collapse') : t('expandAll', hiddenCount))
                : null,
              // ＋ 新建虚线磁贴（UX-008③，对照 dsh-wt_presetAdd）：网格末尾、不参与排序/拖动、过滤时始终显示
              el('button', {
                key: 'nv-cplus', type: 'button', className: 'nv-cplus',
                title: t('plusTitle'), 'aria-label': t('plusTitle'),
                onClick: () => { setCreating(true); setCreateNotice('') },
              },
                el('span', { className: 'nv-cplus-icon', 'aria-hidden': true }, '＋')),
            ),
          ),
        ),
        // 底部居中大药丸搜索行（UX-008②：搜索引擎风格；行为不变——同滤小说卡片与「找到的会话」）
        // UX-063 P0-a②：仅「全部书籍」页保留搜索行（首页走换书菜单 + 待办入口）
        view === 'books' ? el('div', { className: 'nv-cfoot' },
          el('div', { className: 'nv-csearch' },
            el('span', { className: 'nv-csearch-icon', 'aria-hidden': true }, nvIcon('search', 16)),
            el('input', { type: 'text', value: kw, placeholder: t('searchPh'), 'aria-label': t('searchPh'), onChange: (e) => setKw(e.target.value) }),
            kw !== ''
              ? el('button', { type: 'button', className: 'nv-csearch-clear', 'aria-label': t('searchClear'), title: t('searchClear'), onClick: () => setKw('') }, nvIcon('x', 12))
              : null,
          ),
        ) : null,
        // 新建小说居中模态（UX-012：全屏遮罩 + 居中卡片，几何复用 WorkspaceDialog 视觉
        // 模式；开合仍由 creating 驱动）。表单仅目录名；按钮仅「创建/取消」——创建
        // 成功即关窗（runCreate 内），不自动启动工作流。
        creating === true
          ? el('div', { className: 'nv-cmodal-backdrop', onClick: closeCreate },
              el('div', {
                className: 'nv-cmodal',
                // CLEAN-007 F6：模态语义（role/aria-modal + 可访问名）+ 焦点陷阱/归还锚点
                ref: cmodalRef, ...modalDialogProps(t('newNovelBtn')),
                // 卡片内点击不冒泡到遮罩（否则点「创建」会随即触发 closeCreate 关窗——探针实测）
                onClick: (e) => e.stopPropagation(),
              },
                el('div', { className: 'nv-cmodal-head' },
                  el('span', { className: 'nv-cmodal-title' }, t('newNovelBtn')),
                  el('button', { type: 'button', className: 'nv-mini', onClick: closeCreate, 'aria-label': t('closed') }, nvIcon('x', 12)),
                ),
                el('input', {
                  className: 'nv-cinput', placeholder: t('dirPlaceholder'), value: dirName, disabled: createBusy,
                  autoFocus: true, 'aria-label': t('dirPlaceholder'),
                  onChange: (e) => setDirName(e.target.value),
                  onKeyDown: (e) => { if (e.key === 'Enter') runCreate() },
                }),
                el('div', { className: 'nv-cbtns' },
                  el('button', { type: 'button', className: 'nv-cbtn-accent', disabled: createBusy, onClick: () => runCreate() }, createBusy ? '…' : t('createBtn')),
                  el('button', { type: 'button', className: 'nv-cbtn', disabled: createBusy, onClick: closeCreate }, t('cancel')),
                ),
                createNotice !== '' ? el('div', { className: 'nv-cform-err' }, createNotice) : null,
              ),
            )
          : null,
      )
    }

    // ── 创作工作台浮层（shell.overlay novel-split）──────────────────────
    // UX-064 S2 R2：旧像素布局的三条拖线（左窗 / 中窗上下 / 对话窗）随旧引擎整体删除——
    // 布局状态 = StudioLayout 四布尔；尺寸 = `.nv-split` 上的 CSS 变量。
    /**
     * 分栏工作区（UX-006）：active 时输出 fixed 容器（zIndex 900，低于对话框层
     * 1000）；几何 = 会话根内容区（左/顶 到 右/底−对话宽）。容器内：标题栏
     * （📖 书名 · 阶段徽标 · 状态点 · ⇄ 换边 · ✕；▶ 开始/继续工作流已迁中窗下半区工作流控制条〔UX-059〕）
     * + 主行 [左窗 | 竖分隔线 | 中窗]。UX-014：左窗仅当前书目 novel-project 文件树
     * （①工作区行/书目列表已移除；③目录默认折叠）；⇄/✕ 28×28 醒目钮（⑥）；
     * 打开期间点侧栏其他会话 → 关闭分栏（⑧）。UX-015：标题栏加高放大（①）、
     * 中窗章节页签章节列名 + 可拖宽（②③）。
     */
    /**
     * UX-064 S2：写作台左栏（章节目录 + 资料 + 从属工作流控制）。
     * 展开 196 / 收起 48；与右侧抽屉共用 `.nv-side-toggle` 视觉/过渡/ARIA 语言。
     * 真实数据：章节列表来自 `detail.chapters[]`（轮询），资料来自 `detail.files[]`；
     * 不伪造章节、不伪造文件入口（分类无匹配时显示空文案）。
     */
    function ChapterRail(props) {
      const t = props.t
      const novel = props.novel
      const collapsed = props.collapsed === true
      const [query, setQuery] = useState('')
      const [matOpen, setMatOpen] = useState(false)
      const [matFilter, setMatFilter] = useState(null)
      const chapters = novel !== null && novel !== undefined && Array.isArray(novel.chapters) ? novel.chapters : []
      const files = novel !== null && novel !== undefined && Array.isArray(novel.files) ? novel.files : []
      const stats = novel !== null && novel !== undefined && novel.state !== undefined && novel.state !== null ? novel.state.statistics : null
      const totalWords = stats !== null && stats !== undefined && Number.isFinite(stats.total_words)
        ? stats.total_words
        : chapters.reduce((n, c) => n + (Number.isFinite(c.words) ? c.words : 0), 0)
      const q = query.trim().toLowerCase()
      const shown = q === '' ? chapters : chapters.filter((c) => String(c.num).includes(q) || (typeof c.name === 'string' && c.name.toLowerCase().includes(q)))
      const matFiles = files.filter((f) => {
        if (f === null || f === undefined || typeof f.path !== 'string') return false
        return matFilter === null || f.path.includes(matFilter)
      })
      const pickMaterial = (label) => { setMatFilter(label); setMatOpen(true); if (collapsed === true) props.onToggleCollapse() }
      const title = props.title !== undefined && typeof props.title === 'string' && props.title !== ''
        ? props.title
        : (novel !== null && novel !== undefined && typeof novel.title === 'string' ? novel.title : '')
      const initial = title !== '' ? title.slice(0, 1) : '书'
      const collapsedBody = el('div', { className: 'nv-rb-collapsed' },
        el('span', { className: 'nv-rb-mini', title, 'aria-hidden': 'true' }, initial),
        el('div', { className: 'nv-rb-collapsed-acts' },
          el('button', { type: 'button', className: 'nv-rb-ico', title: t('studioFindChapter'), 'aria-label': t('studioFindChapter'), onClick: () => props.onToggleCollapse() }, nvIcon('search', 14)),
          el('button', { type: 'button', className: 'nv-rb-ico', title: t('studioNewChapter'), 'aria-label': t('studioNewChapter'), disabled: props.newDisabled === true, onClick: () => props.onNewChapter() }, nvIcon('plus', 14)),
          el('button', { type: 'button', className: 'nv-rb-ico', title: t('studioMaterials'), 'aria-label': t('studioMaterials'), onClick: () => props.onToggleCollapse() }, nvIcon('folderOpen', 14)),
          el('span', { className: 'nv-rb-sep', 'aria-hidden': 'true' }),
          el('button', {
            type: 'button', className: 'nv-rb-ico nv-rb-wf-play', 'data-mode': props.wfRunning === true ? 'stop' : 'go',
            title: props.mainLabel, 'aria-label': props.mainLabel, disabled: props.wfBusy === true || props.degraded === true,
            onClick: () => props.onWfLaunch(),
          }, nvIcon(props.wfRunning === true ? 'square' : 'play', 14)),
        ),
      )
      const expandedBody = el('div', { className: 'nv-rb-body' },
        el('div', { className: 'nv-rb-book' },
          el('span', { className: 'nv-rb-cover', 'aria-hidden': 'true' }, initial),
          el('div', { className: 'nv-rb-meta' },
            el('div', { className: 'nv-rb-title', title }, title !== '' ? title : t('loading')),
            el('div', { className: 'nv-rb-sub' }, `${chapters.length} 章 · ${totalWords} ${t('words')}`))),
        el('label', { className: 'nv-rb-search' },
          nvIcon('search', 12),
          el('input', {
            type: 'search', value: query, placeholder: t('studioFindChapter'), 'aria-label': t('studioFindChapter'),
            onChange: (e) => setQuery(e.target.value),
            onKeyDown: (e) => { if (e.key === 'Escape') { setQuery(''); e.currentTarget.blur() } },
          }),
          el('kbd', null, 'Ctrl F')),
        el('div', { className: 'nv-rb-head' }, el('span', null, t('studioChapterDir')), el('span', { className: 'nv-rb-cnt' }, String(chapters.length))),
        el('div', { className: 'nv-rb-list nv-scroll', role: 'list' },
          shown.length === 0
            ? el('div', { className: 'nv-rb-empty' }, chapters.length === 0 ? t('studioNoChapter') : t('studioEmptyList'))
            : shown.map((c) => {
                const name = typeof c.name === 'string' ? c.name : ''
                const sel = typeof props.selectedNum === 'number' ? props.selectedNum : (chapters.length > 0 ? chapters[0].num : null)
                const marks = []
                if (c.published === true) marks.push(el('span', { key: 'p', className: 'nv-rb-mark', 'data-kind': 'ok', 'aria-hidden': 'true' }, nvIcon('check', 10)))
                if (c.gate !== null && c.gate !== undefined && c.gate.passed === false) marks.push(el('span', { key: 'g', className: 'nv-rb-mark', 'data-kind': 'warn', 'aria-hidden': 'true' }, nvIcon('triangleAlert', 10)))
                return el('button', {
                  key: c.num, type: 'button', className: 'nv-rb-row', role: 'listitem',
                  'data-sel': sel === c.num ? 'true' : undefined,
                  'aria-current': sel === c.num ? 'true' : undefined,
                  onClick: () => props.onSelect(c.num),
                },
                  el('span', { className: 'nv-rb-num' }, String(c.num)),
                  el('span', { className: 'nv-rb-name' }, name !== '' ? name : `第${c.num}章`),
                  ...marks)
              })),
        el('div', { className: 'nv-rb-mat' },
          el('button', {
            type: 'button', className: 'nv-rb-mat-head', 'aria-expanded': matOpen ? 'true' : 'false',
            onClick: () => setMatOpen(!matOpen),
          },
            el('span', { className: 'nv-rb-mat-caret', 'data-open': matOpen ? 'true' : undefined, 'aria-hidden': 'true' }, nvIcon('chevronRight', 12)),
            el('span', null, t('studioMaterials')),
            el('span', { className: 'nv-rb-cnt' }, String(files.length))),
          matOpen
            ? el('div', { className: 'nv-rb-mat-body' },
                el('div', { className: 'nv-rb-mat-links' },
                  [['大纲', t('studioOutline')], ['人物', t('studioCharacters')], ['设定', t('studioSettings')]].map(([pat, label]) => el('button', {
                    key: pat, type: 'button', className: 'nv-rb-link', 'data-on': matFilter === pat ? 'true' : undefined,
                    onClick: () => setMatFilter(matFilter === pat ? null : pat),
                  }, label)),
                  el('button', { type: 'button', className: 'nv-rb-link', 'data-on': matFilter === null ? 'true' : undefined, onClick: () => setMatFilter(null) }, t('studioMaterialsAll'))),
                el('div', { className: 'nv-rb-mat-tree' },
                  matFiles.length === 0
                    ? el('div', { className: 'nv-rb-empty' }, t('studioNoMaterials'))
                    : el(LeftNav, {
                        key: props.selectedId, t,
                        detail: { ...novel, files: matFiles },
                        selectedId: props.selectedId,
                        fileSel: props.fileSel, onFileSel: props.onFileSel,
                      })),
              )
            : null),
        el('div', { className: 'nv-rb-foot' },
          el('button', { type: 'button', className: 'nv-rb-new', disabled: props.newDisabled === true, onClick: () => props.onNewChapter() },
            nvIcon('plus', 13), t('studioNewChapter')),
          el('div', { className: 'nv-rb-links' },
            el('button', { type: 'button', className: 'nv-rb-link', onClick: () => pickMaterial('大纲') }, t('studioOutline')),
            el('span', { className: 'nv-rb-dot', 'aria-hidden': 'true' }, '·'),
            el('button', { type: 'button', className: 'nv-rb-link', onClick: () => pickMaterial('人物') }, t('studioCharacters')),
            el('span', { className: 'nv-rb-dot', 'aria-hidden': 'true' }, '·'),
            el('button', { type: 'button', className: 'nv-rb-link', onClick: () => pickMaterial('设定') }, t('studioSettings'))),
          el('div', { className: 'nv-rb-wf' },
            el('span', { className: 'nv-rb-wf-status', title: props.wfStatusTitle ?? props.wfStatusText, 'aria-label': props.wfStatusText },
              props.degraded === true
                ? nvIcon('triangleAlert', 11)
                : props.wfRunning === true ? nvIcon('refreshCw', 11) : el('span', { className: 'nv-rb-wf-dot', 'data-tone': props.boundId === null ? 'none' : props.stale === true ? 'err' : 'ok', 'aria-hidden': 'true' }),
              el('span', { className: 'nv-rb-wf-text' }, props.wfStatusText)),
            props.stageName !== null && props.stageName !== undefined
              ? el('span', { className: 'nv-rb-stage', title: `${t('stage')}：${props.stageName}` }, props.stageName)
              : null,
            el('div', { className: 'nv-rb-wf-btns' },
              el('button', {
                type: 'button', className: 'nv-rb-ico nv-rb-wf-play', 'data-mode': props.wfRunning === true ? 'stop' : 'go',
                title: props.mainLabel, 'aria-label': props.mainLabel, disabled: props.wfBusy === true || props.degraded === true,
                onClick: () => props.onWfLaunch(),
              }, nvIcon(props.wfRunning === true ? 'square' : 'play', 14)),
              el('button', { type: 'button', className: 'nv-rb-ico', title: t('compactWorkflow'), 'aria-label': t('compactWorkflow'), disabled: props.wfBusy === true || props.degraded === true, onClick: () => props.onCompact() }, nvIcon('minimize2', 14)),
              el('button', { type: 'button', className: 'nv-rb-ico', title: t('bindNewSession'), 'aria-label': t('bindNewSession'), disabled: props.wfBusy === true || props.degraded === true, onClick: () => props.onBindNew() }, nvIcon('link', 14))))),
      )
      // UX-064 S2 R2：左栏内不再有第二个折叠 chevron（唯一入口 = 顶栏 .nv-bar-rail）。
      // 收起态的快捷图标（找章节/新建章/资料）是「展开后执行」的动作，不是第二个折叠控件。
      // S2 R3：窄容器（narrow）下展开态 = 绝对定位覆盖层（data-peek），不挤压稿纸。
      return el('aside', {
        className: 'nv-railbar', 'data-collapsed': collapsed ? 'true' : undefined,
        'data-narrow': props.narrow === true ? 'true' : undefined,
        'data-peek': props.peek === true ? 'true' : undefined,
        'aria-label': t('studioChapterDir'),
      }, collapsed ? collapsedBody : expandedBody)
    }

    function SplitWorkspace(props) {
      const t = makeT(localeSnapshot())
      const snap = useSplitSnap()
      const layout = useStudioSnap()
      const appSnap = useStore()
      const [tab, setTab] = useState('data')
      // ── WB-12：下方面板「未提交输入」提升到本层 ─────────────────────────────
      //  原先每个面板把表单放在自己的 useState 里，切页签 = 卸载组件 ⇒ 已填的数据/请求/发布
      //  选项全部丢失，用户只能重填。草稿放这里（不随页签卸载），各面板通过 props 读写。
      const [panelDraft, setPanelDraft] = useState({
        data: { date: new Date().toISOString().slice(0, 10), 完读率: '', 读完率: '', 追读: '', 日增收藏: '', 收益: '' },
        request: { kind: 'optimize', note: '', chapter: '' },
        publish: { platform: '', rescope: false },
      })
      const draftOf = (key) => panelDraft[key]
      const setDraftOf = (key) => (next) => setPanelDraft((prev) => (prev[key] === next ? prev : { ...prev, [key]: next }))
      // UX-064 S2 R2：布局状态唯一来源 = StudioLayout（railCollapsed / drawerOpen / focus / panelOpen）
      const collapsedLeft = layout.railCollapsed === true
      const focusMode = layout.focus === true
      const panelOpen = layout.panelOpen === true
      const [immersive, setImmersive] = useState(false)
      const [selectedNum, setSelectedNum] = useState(null)
      // UX-064 S2 R3（review P1）：容器宽 = 写作台真实内容宽（宿主 RO 经 novelSplit.geom 推送；
      // 不读 viewport）。≤760 容器 = 窄态：章节 rail 自动收起，顶栏 toggle 展开为覆盖层；
      // drawer 模式同样由该容器宽驱动（>=1280 side / 否则 overlay）。
      const containerW = snap.geom !== null ? Math.max(0, Math.round(snap.geom.right - snap.geom.left) - 2) : 0
      const narrow = containerW > 0 && containerW <= 760
      const drawerMode = drawerModeFor(containerW)
      const [narrowRailOpen, setNarrowRailOpen] = useState(false)
      useEffect(() => {
        // 宽容器恢复用户持久化的 railCollapsed；窄态展开只是临时 peek，不写持久化
        if (narrow !== true) setNarrowRailOpen(false)
      }, [narrow])
      useEffect(() => {
        // 抽屉（尤其 overlay 全幅面板）打开时，窄态 rail peek 无意义且不能压在抽屉上
        if (layout.drawerOpen === true) setNarrowRailOpen(false)
      }, [layout.drawerOpen])
      // UX-064 S3：下方案卷拖拽。唯一像素 state = StudioLayout.panelHeight；
      // 这里只测量父列真实高度（clamp/ARIA 用，不落盘、不参与尺寸决策的第二模型）。
      const paperColRef = useRef(null)
      const panelDragRef = useRef(null)
      const [paperH, setPaperH] = useState(0)
      useEffect(() => {
        const node = paperColRef.current
        if (node === null || node === undefined) return undefined
        const sync = () => {
          const h = Math.round(node.getBoundingClientRect().height)
          setPaperH((prev) => (prev === h ? prev : h))
        }
        sync()
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null
        if (ro !== null) ro.observe(node)
        return () => { if (ro !== null) ro.disconnect() }
      }, [snap.active])
      const poll = usePoll(() => apiJson('/novel-writing/api/overview'), 2000, [], snap.active)
      const overview = poll.data
      const novels = overview !== null ? overview.novels ?? [] : []
      const bindings = overview !== null && overview.bindings !== null && typeof overview.bindings === 'object' ? overview.bindings : {}
      const pollMs = overview !== null && typeof overview.pollMs === 'number' ? Math.max(500, overview.pollMs) : 2000

      useEffect(() => {
        if (novels.length > 0 && (store.selected === null || !novels.some((n) => n.id === store.selected))) {
          store.set({ selected: novels[0].id })
        }
      }, [novels.length])

      const selectedId = appSnap.selected
      const current = novels.find((n) => n.id === selectedId)
      const detailPoll = usePoll(
        selectedId === null || snap.active !== true ? async () => null : () => apiJson('/novel-writing/api/novel?id=' + encodeURIComponent(selectedId)),
        pollMs,
        [selectedId, pollMs],
        snap.active,
      )
      const detail = detailPoll.data

      // ── UX-063 P0-a 第②步：消费首页一次性意图（页签 / 聚焦章节 / 工作流触发）──
      //  返工（用户 2026-10-25 裁决）：客户端「新建章编辑面」已移除；首页「新建章」与主 CTA
      //  均改为 workflow 意图（真触发工作流，指令含第 N 章语义）。
      const [focusChapter, setFocusChapter] = useState(null)
      const [pendingWorkflow, setPendingWorkflow] = useState(null) // { mode:'continue'|'new', chapter:n }
      // 返工（REVIEW-UX-063-S2-CR1 P1-2）：首页意图消费 = **同步 sink + 挂载兜底**。
      //   旧实现依赖 effect deps `[snap.active, selectedId]`——分栏已开且同一本书时 deps 不变 ⇒
      //   effect 不重跑 ⇒ 首页动作静默失效，残留意图还会在切书后对另一本书误触发。
      //   现：消费前校验 novelId（跨书一律丢弃）；同书重复点击每次都触发（不做去重）。
      const applyHomeIntent = (it) => {
        if (homeIntentConsumable(it, current !== undefined && current !== null ? current.id : null) !== true) return false
        if (typeof it.tab === 'string') setTab(it.tab)
        if (typeof it.workflow === 'string') {
          setPendingWorkflow({ mode: it.workflow, chapter: typeof it.chapter === 'number' ? it.chapter : null })
        } else if (typeof it.chapter === 'number') {
          setFocusChapter(it.chapter)
        }
        return true
      }
      const intentKey = current !== undefined && current !== null ? current.id : null
      useEffect(() => {
        homeIntentSink = applyHomeIntent
        if (pendingHomeIntent !== null) {
          const it = pendingHomeIntent
          pendingHomeIntent = null
          applyHomeIntent(it) // 跨书意图在此被丢弃（不误触发别的书）
        }
        return () => {
          // 不清 pending：active→true 重跑 effect 时上一轮 cleanup 先执行，清空会吞掉
          // 「打开工作台 + 章节意图」同帧投递。跨书安全由 applyHomeIntent 的 novelId
          // 校验承担（不匹配即 false，且 pending 已被本 effect 消费为 null）。
          if (homeIntentSink !== null) homeIntentSink = null
        }
      }, [intentKey, snap.active])

      // ── UX-034：左窗文件选中态提升到 SplitWorkspace——文件内容在**中窗内容列**复用
      // 章节显示界面（同一 nv-scroll 阅读区），不再在左窗小卡片挤压；切书复位
      const [fileSel, setFileSel] = useState(null)
      // UX-064 S2 R2：抽屉几何依赖真实 DOM rect（顶栏下缘/状态栏上缘）——挂载后与开关态变化
      // 都要重摆一次（open() 时 .nv-split 尚未挂载，bar rect 读不到 ⇒ 不能只靠 open 内一次调用）。
      useEffect(() => {
        if (snap.active !== true) return undefined
        if (layout.drawerOpen === true) DrawerHost.applyDrawer()
        return undefined
      }, [snap.active, layout.drawerOpen, layout.focus])
      useEffect(() => {
        setFileSel(null)
        setSelectedNum(null)
        setNarrowRailOpen(false)
        studioLayout.setPanelOpen(false)
        studioLayout.setFocus(false)
        setImmersive(false)
        // WB-10：切书时若仍处于沉浸态，必须把**宿主侧栏**还原——否则顶栏按钮回到「沉浸」而侧栏
        // 实际仍被收起（按钮语义与真实状态脱同步，再点一次会以「进入沉浸」的名义执行还原）。
        // 用模块级标记而非 hook：此 effect 位于早退之前，不能再引入新 hook（Rules-of-Hooks）。
        if (immersiveOn === true) {
          immersiveOn = false
          const svc = rawService('layout')
          if (svc !== null && svc !== undefined && typeof svc.toggleSidebar === 'function') {
            try { svc.toggleSidebar() } catch { /* 宿主无该能力：仅复位本地态 */ }
          }
        }
        // WB-11：切书复位顶栏告警——旧书的「会话失效/门禁未通过」不该跟到新书（无自动过期）。
        setBarNotice(null)
      }, [selectedId])

      // ── UX-059：创作台下半区工作流控制条共享忙碌态（主按钮/压缩/绑定防连点；标题栏启动钮已迁移）──
      const [wfBusy, setWfBusy] = useState(false)
      const [barNotice, setBarNotice] = useState(null) // { kind: 'ok'|'err'|'info', text }
      // 绑定会话 id：**唯一读口径 = bindProjection**（服务器 overview 值 + 刚成功写入的短期投影）。
      // 审查 QA-01/02/03/07/10：此前 UI 读 override、动作读 bindings ⇒ 两个事实源，会导致
      // 「显示已绑定却把指令发到旧会话」「绑定失败永久显示已绑定」「会话失效假象」。
      const boundIdServer = current !== undefined ? bindings[current.id] ?? null : null
      const boundId = current !== undefined ? bindProjection.value(current.id, boundIdServer) : null
      const boundSettling = current !== undefined && bindProjection.settling(current.id)
      useEffect(() => {
        bindProjection.sweep(current !== undefined ? current.id : null, boundIdServer)
      }, [boundIdServer, current !== undefined ? current.id : null, overview])
      // hook 恒定调用（服务缺席判空在外层 JS；`boundId` 判空移入 selector——绑定写入使 boundId 从
      // null 变值不改变 hook 数，与 DrawerBookCard 同型）。
      // CLEAN-007 F4（UX-012-R1）：selector 由「整张 `byId` 映射」收窄为**绑定叶**。
      // **R1 复审 C-13 订正（P-01 事实口径）**：**不宣称**「减少重渲染」——`useSessionsSel` 的订阅回调
      // `bump = () => setTick((n) => n + 1)`（见 makeSessionsHookReactive）对**任一条目变化**都强制
      // 重渲染，叶选择**不改变渲染次数**。实际收益 = ① 返回值语义收窄（`boundEntry` 直接取用、消费面
      // 不再二次查表）；② 与同型消费点 `:2874`/`:2980`/`:4240` 的叶选择口径对齐。渲染层去重需 hook 层
      // selector 比较（属另一任务，不在本批范围）。
      const sessionsById = props.useSessions !== null
        ? (props.useSessions((s) => (boundId !== null && s.byId !== null && typeof s.byId === 'object' ? s.byId[boundId] ?? null : null)) ?? null)
        : null

      // ── 交付验证修复（方案 B——纯宽度阈值降级；Coordinator 三连实验实证 A 方案未生效）──
      // ── 交付验证最终修复（A-prime——精确测量；两轮经验合并）──
      // A 方案根因：①barRef 声明未绑定 .nv-bar → 监听/RO/measure 全未注册（上轮已修：绑定保持）
      // ②右检以「控件左缘 > 横幅右缘」过滤会把与横幅重叠的控件排除出判定（launch.left 652 <
      // banner.right 740 → rightStart 恒 Infinity）。B 方案（固定阈值 960）残余缺陷：标题文本宽
      // 度是变量（20px 字阶下更长书名更宽），固定阈值覆盖不了「960≤barW<~1300 + 当前书名」组合。
      // A-prime：leftClear = 标题文本 span 自然宽（rect.left + scrollWidth——scrollWidth 不受
      // flex 裁剪/ellipsis 影响，任意书名长度）+ M(8) ≤ 横幅左缘；rightClear = 横幅右缘 + M ≤
      // 右簇首个可见控件（ctl/note 中 r.left 最小且 r.width>0 者）的 left——最小 left
      // 天然覆盖重叠控件（不再过滤）；任一不满足 → data-hidden（visibility:hidden 元素保留
      // 可测量——降级无循环）；RO 观察 bar/banner/title 三元素 + window resize 兜底；切书名
      // （scrollWidth 变化不触发 RO）→ deps 含 snap.novelId 重测。宽窗零变化。
      const barRef = useRef(null)
      const bannerRef = useRef(null)
      const titleTextRef = useRef(null)
      const [bannerCollides, setBannerCollides] = useState(false)
      // ── UX-060：告警形态（标题栏 chip ↔ 标题栏下方流式可读面）────────────────────────
      // 形态判定（单一事实源，两条判据 + 一条实测兜底）：
      //   ① 文本长度 > NOTICE_INLINE_MAX（长错误报文）→ 流式面（chip 必然 ellipsis 截断，全文不可读）；
      //   ② 实测兜底：chip 在标题栏内的矩形与**标题栏居中横幅占位区**（.nv-bar-banner 的 box——
      //      含 data-hidden 态；该元素保留可测量、无循环）相交 → 同样升级为流式面。
      //      理由：窄栏下横幅 box 横跨标题栏中右段（1078 视口实测 barW=418、banner 359.95→620.05、
      //      而右簇 4 个 ctl 占 533→685），任何 in-bar chip 都落在横幅 box 内——几何上无处可放。
      // 升级为单向闩锁（noticeKey 变化即复位重测）：无振荡；chip 形态保留 = 宽栏短提示零变化。
      const [noticeEscalate, setNoticeEscalate] = useState(false)
      // A-prime 测量闭包注册点（供下方 UX-060 效应复用**同一测量口径**——不新增第二套测量）
      const measureBannerRef = useRef(null)
      const noticeKey = barNotice === null ? '' : (barNotice.kind + '\u0000' + barNotice.text)
      useEffect(() => { setNoticeEscalate(false) }, [noticeKey])
      useEffect(() => {
        if (snap.active !== true || barRef.current === null || bannerRef.current === null || titleTextRef.current === null) return undefined
        const M = 8 // 安全边距（与 .nv-bar gap 8px 对齐）
        const measure = () => {
          const bar = barRef.current
          const banner = bannerRef.current
          const title = titleTextRef.current
          if (bar === null || banner === null || title === null) return
          try {
            const b = banner.getBoundingClientRect()
            const t = title.getBoundingClientRect()
            // leftClear：标题文本自然宽（scrollWidth 不受 flex 裁剪影响——任意书名长度适配）
            const leftClear = (t.left + title.scrollWidth + M) <= b.left
            // rightClear：右簇首个可见控件（ctl/note 中 r.left 最小且 r.width>0 者）——最短 left 天然覆盖与横幅
            // 重叠控件（不先过滤「在横幅右侧」——那是上轮 bug 的形态）
            let rightStart = Number.POSITIVE_INFINITY
            for (const node of bar.querySelectorAll('.nv-bar-ctl, .nv-bar-note')) {
              if (!(node instanceof Element)) continue
              const r = node.getBoundingClientRect()
              if (r.width > 0) rightStart = Math.min(rightStart, r.left)
            }
            const rightClear = rightStart === Number.POSITIVE_INFINITY ? true : (b.right + M <= rightStart)
            setBannerCollides(!(leftClear && rightClear))
            // UX-060 判据②：chip ∩ 横幅占位区（同一测量点解算，避免第二套测量口径）
            const chip = bar.querySelector('.nv-bar-note')
            if (chip !== null) {
              const n = chip.getBoundingClientRect()
              const hit = !(n.right <= b.left || n.left >= b.right || n.bottom <= b.top || n.top >= b.bottom)
              if (hit) setNoticeEscalate(true)
            }
          } catch { /* 测量异常 → 保持现态（宽窗保底：初始不隐藏） */ }
        }
        measure()
        measureBannerRef.current = measure   // UX-060：注册同一测量闭包（下方告警形态效应复用）
        let ro = null
        try {
          if (typeof ResizeObserver === 'function') {
            ro = new ResizeObserver(measure)
            ro.observe(barRef.current)      // 标题栏宽变化（分栏几何/窗口 resize）
            ro.observe(bannerRef.current)   // 横幅内容宽变化（阶段名/统计随轮询更新）
            ro.observe(titleTextRef.current) // 书名 span 自身尺寸变化
          }
        } catch { /* ignore */ }
        try { if (typeof window !== 'undefined') window.addEventListener('resize', measure) } catch { /* ignore */ }
        return () => {
          try { if (ro !== null) ro.disconnect() } catch { /* ignore */ }
          try { if (typeof window !== 'undefined') window.removeEventListener('resize', measure) } catch { /* ignore */ }
        }
      }, [snap.active, snap.novelId])

      // UX-060：告警文本/类型变化 → 复用 A-prime 同一测量闭包重测形态（chip 是否会压住横幅占位区）。
      // 独立效应（不改 A-prime 效应依赖数组——既有 smoke 断言锁其字面量）：升级是单向闩锁，无振荡。
      useEffect(() => {
        const fn = measureBannerRef.current
        if (typeof fn === 'function') fn()
      }, [noticeKey])

      // Esc 全局关闭（仅 active 时挂监听）。
      // CLEAN-007 R1 C-1（P1）：**让位守卫**——绑定面板/工作区对话框开在分栏之上时，Esc 归它们处理，
      // 本监听不关创作台。缺此守卫时三个 window（非捕获）监听按注册顺序派发：分栏先激活先注册 ⇒
      // 一次 Esc 先 `closeWorkbench()` 关掉整个创作台、再关面板 = **一键关两层**（与 B-1 让位层级相悖）。
      // 分层语义（与 NvConsole `s.bind/entryOpen` 让位、面板自挂 Esc 同构）：
      //   面板态 Esc → 只关面板 → 面板关后再 Esc → 关分栏/创作台。
      // 守卫读 `store.get()` 实时值（非渲染期捕获）⇒ 面板开合即刻生效，无需把 bind 加入 deps。
      useEffect(() => {
        if (snap.active !== true) return undefined
        const onKey = (e) => {
          if (e.key === 'Escape') {
            const s = store.get()
            if (s.bind !== null || s.entryOpen === true) return // 让位：面板/对话框自挂 Esc 接手
            // UX-063 返工（REVIEW-UX-063-P0A-DR1 P1-1）：抽屉开启时 Esc **优先只关抽屉**——
            // colW < 1046 档不渲染开启态手柄，这是该档唯一出口；且「一次 Esc 关两层」违背分层语义
            // （与上面 bind/entryOpen 让位同源）。抽屉已收起才走原有「关分栏/创作台」。
            if (studioLayout.drawerOpen === true) { studioLayout.setDrawer(false); return }
            // UX-064 S2：专注是下一层（Esc 只退专注）；更多菜单同样只关自身。
            if (studioLayout.focus === true) { studioLayout.setFocus(false); return }
            // UX-064 S3：下方面板是抽屉/专注之下的独立一层——Esc 只关面板，不连带关台或抽屉；
            // 面板关闭后再次 Esc 才回到工作台关闭路径（不一次关两层）。
            if (studioLayout.panelOpen === true) { studioLayout.setPanelOpen(false); return }
            // S2 R3：窄态 rail 覆盖层也是独立一层——Esc 只收起目录，不关工作台
            if (narrow === true && narrowRailOpen === true) { setNarrowRailOpen(false); return }
            if (immersive === true) { setImmersive(false); return }
                closeWorkbench(t)
            return
          }
          // UX-064 S2：专注 ⌘\（设计 §4.3）；找章节 ⌘F/Ctrl+F（仅写作台内）。
          if ((e.ctrlKey === true || e.metaKey === true) && e.key === '\\') {
            e.preventDefault()
            studioLayout.setFocus(studioLayout.focus !== true)
            return
          }
          if ((e.ctrlKey === true || e.metaKey === true) && (e.key === 'f' || e.key === 'F')) {
            const box = typeof document !== 'undefined' ? document.querySelector('.nv-rb-search input') : null
            if (box !== null && box !== undefined) { e.preventDefault(); box.focus() }
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [snap.active, focusMode, immersive, narrow, narrowRailOpen])

      // ── UX-024：滚动条「滚动中显示、停止后自动隐藏」——滚动容器（.nv-scroll）
      // 发生 scroll 时加 .nv-scl（thumb 显现），1.5s 无滚动自动撤除（用户实测后将初始
      // 600ms 延长；不做悬停常驻显影；拖动拇指期间 scroll 事件连续 → 保持显现；
      // :active 高亮见样式）。捕获监听覆盖滚轮/拖动/程序性滚动；卸载时清全部计时器。
      useEffect(() => {
        const timers = new Map()
        const revive = (el) => {
          if (!(el instanceof Element)) return
          el.classList.add('nv-scl')
          const prev = timers.get(el)
          if (prev !== undefined) clearTimeout(prev)
          timers.set(el, setTimeout(() => { el.classList.remove('nv-scl'); timers.delete(el) }, 1500))
        }
        const onScroll = (e) => {
          const el = e.target
          if (el instanceof Element && el.classList.contains('nv-scroll')) revive(el)
        }
        document.addEventListener('scroll', onScroll, true)
        return () => {
          document.removeEventListener('scroll', onScroll, true)
          for (const t of timers.values()) clearTimeout(t)
          timers.clear()
        }
      }, [])

      // ── UX-014⑧ 会话联动：创作工作台打开期间用户点侧栏其他会话（sessions.list
      // current 变化）→ 关闭分栏（对齐管理台 UX-010④ 行为；经 closeWorkbench 带章节
      // 脏稿守卫）。BUG-004：改 last-non-null 比较（与 NvConsole 同款）——跨工作区切换
      // current 经历 X→null→Y，null 过渡不吞掉真实切换（null 永不触发关闭、不刷新基准）；
      // 首次快照只记基准不关（防挂载误关）；本插件自发切换（novelSplit.pluginOpenTokens
      // 独立豁免令牌——卡片打开/自动建会话链/找到会话/绑定链）不因 current 变化误关；
      // useSessions 为 null 无此联动。
      const splitCurrent = props.useSessions !== null
        ? (props.useSessions((s) => sessionsCurrentOf(s)) ?? null)
        : null
      const splitPrevRef = useRef(null)
      const splitSeededRef = useRef(false)
      useEffect(() => {
        if (splitSeededRef.current !== true) {
          splitSeededRef.current = true
          if (splitCurrent !== null) splitPrevRef.current = splitCurrent
          return undefined
        }
        if (shouldCloseOnCurrentChange(splitPrevRef.current, splitCurrent) !== true) {
          if (splitCurrent !== null && splitCurrent !== undefined) splitPrevRef.current = splitCurrent
          return undefined
        }
        splitPrevRef.current = splitCurrent
        // 本插件自发切换：用分栏侧独立令牌（不与管理台 ⑩ 效应共用消费集——共用
        // 先执行者吞令牌，分栏 ⑧ 效应拿不到豁免会把自动链开出的分栏立即关掉）
        if (novelSplit.pluginOpenTokens.has(splitCurrent)) {
          novelSplit.pluginOpenTokens.delete(splitCurrent)
          return undefined
        }
        if (snap.active === true) closeWorkbench(t)
        return undefined
      }, [splitCurrent, snap.active])

      // ── BUG-012：首页工作流意图消费 effect（UX-063 P0-a② 引入）──────────────────
      // 原实现位于下方 `if (snap.active !== true) return null` 早退之后 ⇒ hooks 恒定调用契约
      // 破坏：挂载渲染（inactive）hook 数少一个，点书卡 snap.active 翻转（inactive→active）时
      // 本渲染 hook 数 > 上一渲染 ⇒ React #310（Rendered more hooks than during the previous
      // render）⇒ 宿主 SlotErrorBoundary 捕获（"slot entry crashed in 'shell.overlay'"）并卸载
      // 整个 novel-split entry =「点小说，工作台不在」真根因（与宿主代际无关——0.1.x~0.2.2 同雷，
      // 证据 docs/evidence/BUG-012/0.2.2-surface-facts.md）。修复 = effect 上移到全部条件早退之前；
      // launchWorkflow 仍定义在下方（依赖 active 态派生值 degraded/boundEntry 等），经 launchWfRef
      // 间接调用（与 usePoll 的 fnRef 同型渲染期刷新）；effect 以 snap.active 门控——inactive 时
      // **保留**意图不清空，active 翻转经 deps 变化消费（与旧「hook 挂载即消费」语义等价，
      // 且不再依赖违规的挂载时序）。
      const launchWfRef = useRef(null)
      useEffect(() => {
        if (snap.active !== true) return // 分栏未开：意图保留，开启后由本 deps 变化消费
        if (pendingWorkflow === null) return
        const wf = pendingWorkflow
        setPendingWorkflow(null)
        if (launchWfRef.current !== null) launchWfRef.current({ mode: wf.mode, chapter: wf.chapter }, false)
      }, [pendingWorkflow, snap.active])

      if (snap.active !== true) return null
      if (poll.error !== null) {
        return el('div', { className: 'nv-split', style: { left: (snap.geom !== null ? snap.geom.left : 0) + 'px', top: (snap.geom !== null ? snap.geom.top : 0) + 'px', width: '420px', height: '160px', padding: '12px', fontSize: '13px', color: TK.danger } }, t('apiError'))
      }

      const g = snap.geom !== null ? snap.geom : { left: 0, top: 0, right: 0, bottom: 0 }
      const colW = g.right - g.left
      // UX-060：告警形态裁决（单一事实源）
      //   stream（流式可读面）= 长文本（> NOTICE_INLINE_MAX）或实测 chip ∩ 横幅占位区（见上方测量效应）；
      //   inline（标题栏紧凑 chip）= 其余短提示。
      const noticeStream = barNotice !== null && (barNotice.text.length > NOTICE_INLINE_MAX || noticeEscalate === true)
      const tabs = [
        // UX-064 S2：状态栏轻入口 → 按需下半案卷；工作流/数据/发布/请求均为真实数据。
        ['workflow', t('studioWorkflow')], ['data', t('studioData')], ['publish', t('studioPublish')], ['requests', t('studioRequests')],
      ]

      // ── UX-059：创作台下半区工作流控制条状态判定（标题栏启动钮迁移至此）────
      // 控制条三态判定（与原标题栏启动钮同口径）：降级（会话服务缺席）/ 未绑定 / 会话失效
      const degraded = props.useSessions === null || launcher.sessions === null || launcher.sessions === undefined
      // CLEAN-007 F4：`sessionsById` 已是**绑定叶** ⇒ 直接取用，不再对整张 byId 二次查表
      const boundEntry = sessionsById
      // 新书（completedStages 空且 0 章）=「开始」；旧书 =「继续」（与 launchMsgOf 同判据）
      const isNewBook = current !== undefined && (current.completedStages ?? []).length === 0 && (current.totalChapters ?? 0) === 0
      // 运行中判定 = 绑定会话 sessions 快照 running→busy；待决（need）视为空闲
      const wfRunning = boundEntry !== null && statusOfEntry(boundEntry) === 'busy'

      // ▶ 开始/继续工作流主按钮（合并形态切换）：降级提示不执行；未绑定→提示并弹绑定面板
      // （同卡片 🔗 路径）；会话失效→提示重绑（stale 标记）；运行中→sessions.cancel 停止当前轮
      // （队列保留）；空闲→复用 promptLaunch。
      const launchWorkflow = async (launchOpts, allowStop) => {
        const opt = launchOpts !== null && launchOpts !== undefined ? launchOpts : null
        // 返工（REVIEW-UX-063-S2-CR1 P3-1）：忙碌时不再静默——给可见提示（首页/rail 共用）
        if (wfBusy) { setBarNotice({ kind: 'info', text: t('wfBusyHint') }); return }
        if (current === undefined) return
        if (degraded) { setBarNotice({ kind: 'err', text: t('sessionsMissing') }); return }
        // 审查 QA-01：动作目标必须与状态显示**同一事实源**（boundId = 投影后的绑定 id）——
        // 原取 `bindings[current.id]` 会在绑定后的轮询窗口里把指令发到旧会话/误报未绑定。
        const sid = boundId
        if (sid === null || sid === undefined) {
          setBarNotice({ kind: 'info', text: t('bindFirstHint') })
          store.set({ bind: { novelId: current.id, stale: false } })
          return
        }
        // 会话镜像尚未追上（刚绑定成功，boundSettling）时不判失效——否则用户会看到「会话失效」。
        if (boundEntry === null && boundSettling !== true) {
          setBarNotice({ kind: 'err', text: t('staleSessionHint') })
          store.set({ bind: { novelId: current.id, stale: true } })
          return
        }
        setWfBusy(true)
        setBarNotice(null)
        // UX-059：运行中 → ⏹ 停止（sessions.cancel 停当前轮、队列保留；先 apiHas 守卫）
        if (statusOfEntry(boundEntry) === 'busy') {
          if (allowStop !== true) {
            setWfBusy(false)
            setBarNotice({ kind: 'info', text: t('wfRunning') })
            return
          }
          if (!launcher.apiHas('sessions', 'cancel')) {
            setWfBusy(false)
            setBarNotice({ kind: 'err', text: t('sessionsMissing') })
            return
          }
          try {
            const r = await launcher.api.sessions.cancel({ sessionId: sid })
            setBarNotice(r.result !== null && r.result !== undefined && r.result.ok === true
              ? { kind: 'ok', text: t('cancelSentPrefix') + t('wfIdle') }
              : { kind: 'err', text: t('cancelFailPrefix') + rpcErr(r.result) })
          } catch (e) {
            setBarNotice({ kind: 'err', text: t('cancelFailPrefix') + errOf(e) })
          }
          setWfBusy(false)
          return
        }
        // 空闲 → 开始/继续（promptLaunch 全路径 catch 不抛；try/finally 防未来演进致 wfBusy 卡死）
        try {
          const r = await launcher.promptLaunch(sid, current, novels, opt)
          setBarNotice(r.ok === true
            ? { kind: 'ok', text: t('launchSentPrefix') + r.msg }
            : { kind: 'err', text: t('promptFailPrefix') + (r.error === 'api' ? t('apiError') : r.error) + t('promptFailHint') })
        } finally {
          setWfBusy(false)
        }
      }

      // UX-063 P0-a② 返工 + BUG-012：launchWorkflow 闭包刷新（渲染期赋 ref，与 usePoll fnRef
      // 同型；active 渲染才走到此处——effect 侧经 launchWfRef 间接调用并门控 snap.active）。
      launchWfRef.current = launchWorkflow

      // UX-059：「压缩上下文」——对绑定会话发 /compact 斜杠命令（需 agent 空闲）
      const compactWf = async () => {
        if (wfBusy) return
        if (current === undefined) return
        if (degraded) { setBarNotice({ kind: 'err', text: t('sessionsMissing') }); return }
        const sid = boundId
        if (sid === undefined || sid === null) {
          setBarNotice({ kind: 'info', text: t('bindFirstHint') })
          store.set({ bind: { novelId: current.id, stale: false } })
          return
        }
        if (boundEntry === null && boundSettling !== true) {
          setBarNotice({ kind: 'err', text: t('staleSessionHint') })
          store.set({ bind: { novelId: current.id, stale: true } })
          return
        }
        if (statusOfEntry(boundEntry) === 'busy') {
          setBarNotice({ kind: 'info', text: t('compactBusyHint') })
          return
        }
        if (!launcher.apiHas('sessions', 'prompt')) { setBarNotice({ kind: 'err', text: t('sessionsMissing') }); return }
        setWfBusy(true)
        setBarNotice(null)
        try {
          const r = await launcher.api.sessions.prompt({ sessionId: sid, mode: 'queue', content: [{ type: 'text', text: '/compact' }] })
          setBarNotice(r.result !== null && r.result !== undefined && r.result.ok === true
            ? { kind: 'ok', text: t('compactSent') }
            : { kind: 'err', text: t('compactFailPrefix') + rpcErr(r.result) })
        } catch (e) {
          setBarNotice({ kind: 'err', text: t('compactFailPrefix') + errOf(e) })
        }
        setWfBusy(false)
      }

      // UX-059：「绑定新会话」——**不自动打开会话、不切换视图**（仅绑定 + notice）。
      // CLEAN-007 F2：创建链与 `openCtl.autoCreate` 共用 `launcher.createSessionFor`（单一事实源）。
      const bindNewSessionCtl = async () => {
        if (wfBusy) return
        if (current === undefined) return
        if (degraded) { setBarNotice({ kind: 'err', text: t('sessionsMissing') }); return }
        if (!launcher.apiHas('sessions', 'create') || !launcher.apiHas('agentPresets', 'select')) {
          setBarNotice({ kind: 'err', text: t('sessionsMissing') })
          return
        }
        setWfBusy(true)
        setBarNotice(null)
        try {
          const r = await launcher.createSessionFor(current, {
            t,
            rootBasis: overview !== null && typeof overview.root === 'string' ? overview.root : '',
            requirePreset: true,
          })
          if (r.ok !== true) { setBarNotice({ kind: 'err', text: r.errorText }); return }
          // 审查 QA-02：**只有确认写入成功（bound===true）才投影**——原实现无论 bound 与否都写，
          // 绑定失败时投影永久卡住（服务器永远不等于它），UI 会把未绑定会话当已绑定。
          if (r.bound === true) bindProjection.note(current.id, r.sessionId, boundIdServer)
          // 审查 QA-11：await 期间用户可能已关闭工作台/切书——此时不再抢改宿主当前会话。
          if (snap.active === true && current !== undefined) {
            // BUG-014：绑定成功后让宿主当前会话跟随新绑定会话（否则抽屉/宿主会话面仍是旧会话）。
            const opened = launcher.open(r.sessionId)
            if (opened !== true) setBarNotice({ kind: 'err', text: t('sessionsMissing') })
          }
          setBarNotice(r.bound === true
            ? { kind: 'ok', text: t('bindNewDone', r.sessionId) }
            : { kind: 'err', text: r.errorText })
        } catch (e) {
          setBarNotice({ kind: 'err', text: t('sessionCreatePrefix') + errOf(e) })
        } finally {
          setWfBusy(false)
        }
      }

      // BUG-014：抽屉是**宿主原生会话面**——显示的永远是宿主当前会话，与本书绑定会话可能不一致
      // （绑定新会话后宿主 current 仍是旧会话 ⇒ 点「对话」看到的是旧会话）。打开前把宿主 current
      // 对齐到本书绑定会话；对齐失败（无 open 通道）仍开抽屉，只提示不阻断。
      // 审查 QA-05：绑定会话已失效（boundEntry===null）时**不尝试对齐**——那只会切到一个死会话，
      // 且原来用 `sessionsMissing`（「会话服务不可用」）报错，与服务其实是好的事实相反。
      const toggleDrawerAligned = () => {
        if (layout.drawerOpen === true) { studioLayout.setDrawer(false); return }
        if (boundId !== null && boundId !== undefined && boundEntry !== null && splitCurrent !== boundId) {
          if (launcher.open(boundId) !== true) setBarNotice({ kind: 'err', text: t('sessionsMissing') })
        }
        studioLayout.setDrawer(true)
      }

      const mainLabel = wfRunning === true
        ? t('stopWorkflow')
        : (isNewBook === true ? t('startWorkflow') : t('continueWorkflow'))
      const statusText = degraded === true
        ? t('sessionsMissing')
        : boundId === null
          ? t('unbound')
          : boundEntry === null
            // QA-07：刚绑定成功、会话镜像还没追上 ⇒ 「正在同步会话…」而不是假的「会话失效」。
            ? (boundSettling === true ? t('wfSettling') : t('stale'))
            : statusOfEntry(boundEntry) === 'need'
              // QA-08：助手在等用户确认时不是「空闲」——否则 ▶/⌘ 会被当成可发新指令。
              ? t('wfNeedInput')
              : wfRunning === true ? t('wfRunning') : t('wfIdle')

      // UX-041：标题栏居中「阶段+统计」横幅数据（阶段本地化名 / 章数·字数整体统计）
      const curStage = current !== undefined ? (current.stage ?? null) : null
      const titleStageName = (NOVEL_STAGES.find(([id]) => id === curStage) ?? [])[1] ?? curStage

      // ── UX-064 S3：下半案卷（按需）高度 = StudioLayout.panelHeight（唯一像素状态）────────
      // null → 默认 CSS `clamp(180px,30%,60%)`（窗口缩放自适应）；数值 → 用户拖拽/键盘设定。
      // 上限用父列实测高度（paperH）计算，而非复制 CSS 百分比；确保正文/稿纸不被压到不可用。
      const panelMax = paperH > 0
        ? Math.max(PANEL_MIN_H, Math.round(Math.min(paperH * PANEL_MAX_RATIO, PANEL_MAX_H)))
        : PANEL_MAX_H
      const panelApplied = layout.panelHeight === null ? null : clampPanelHeight(layout.panelHeight, panelMax)
      const panelNow = panelApplied !== null ? panelApplied : defaultPanelHeight(paperH)
      const panelResize = (v, persist) => { studioLayout.setPanelHeight(v, persist === true) }
      const panelHeightAt = (clientY) => {
        const drag = panelDragRef.current
        if (drag === null) return null
        return clampPanelHeight(drag.startH + (drag.startY - clientY), drag.max)
      }
      const onPanelSepDown = (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        e.preventDefault()
        panelDragRef.current = { startY: e.clientY, startH: panelNow, max: panelMax, moved: false }
        try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* 触控/旧渲染器：仍可拖动 */ }
        try { e.currentTarget.focus() } catch { /* ignore */ }
      }
      const onPanelSepMove = (e) => {
        if (panelDragRef.current === null) return
        const next = panelHeightAt(e.clientY)
        if (next === null) return
        if (next !== panelNow) panelDragRef.current.moved = true
        panelResize(next, false) // 拖动中只更新 state，不每帧写 localStorage
      }
      const onPanelSepUp = (e) => {
        const drag = panelDragRef.current
        if (drag === null) return
        const next = panelHeightAt(e.clientY)
        panelDragRef.current = null
        try { e.currentTarget.releasePointerCapture(e.pointerId) } catch { /* ignore */ }
        if (drag.moved === true && next !== null) panelResize(next, true)
        else studioLayout.persist() // 点击未拖动：pointerup 仍落盘一次（值不变）
      }
      const onPanelSepKey = (e) => {
        if (e.key === 'ArrowUp') {
          e.preventDefault()
          panelResize(clampPanelHeight(panelNow + 16, panelMax), true)
        } else if (e.key === 'ArrowDown') {
          e.preventDefault()
          panelResize(clampPanelHeight(panelNow - 16, panelMax), true)
        } else if (e.key === 'Home') {
          e.preventDefault()
          panelResize(null, true) // 恢复默认 CSS clamp（随窗口自适应）
        } else if (e.key === 'End') {
          e.preventDefault()
          panelResize(panelMax, true)
        }
      }
      const midFooter = [
        el('div', {
          // 4px 可见分隔手柄（hover/focus 1px 朱砂线）；role=separator 窗口分隔条模式
          key: 'panel-sep', className: 'nv-panel-sep', role: 'separator', 'aria-orientation': 'horizontal',
          'aria-label': t('studioPanelResize'), 'aria-controls': 'nv-bottom-panel',
          'aria-valuemin': PANEL_MIN_H, 'aria-valuemax': panelMax, 'aria-valuenow': panelNow,
          tabIndex: 0,
          onPointerDown: onPanelSepDown, onPointerMove: onPanelSepMove,
          onPointerUp: onPanelSepUp, onPointerCancel: onPanelSepUp,
          onKeyDown: onPanelSepKey,
          onDoubleClick: () => panelResize(null, true),
        }),
        el('div', {
          key: 'panel', id: 'nv-bottom-panel', className: 'nv-bottom',
          style: panelApplied !== null ? { flex: '0 0 ' + panelApplied + 'px' } : undefined,
        },
          el('div', { className: 'nv-bottom-head' },
            el('div', { className: 'nv-bottom-tabs', role: 'tablist' },
              tabs.map(([id, name]) => el('button', {
                key: id, type: 'button', className: 'nv-bottom-tab', role: 'tab',
                'aria-selected': tab === id ? 'true' : 'false',
                'data-on': tab === id ? 'true' : undefined, onClick: () => setTab(id),
              }, [
                el('span', { key: 'ico', className: 'nv-bottom-tab-ico', 'aria-hidden': 'true' }, nvIcon(id === 'workflow' ? 'refreshCw' : id === 'data' ? 'database' : id === 'publish' ? 'cloudUpload' : 'inbox', 12)),
                name,
              ]))),
            detail !== null && detail.signals.length > 0
              ? el('span', { className: 'nv-bottom-signal', title: String(detail.signals.length) }, nvIcon('triangleAlert', 12), String(detail.signals.length))
              : null,
            el('button', {
              type: 'button', className: 'nv-bottom-close nv-side-toggle', title: t('studioCollapsePanel'),
              'aria-label': t('studioCollapsePanel'), onClick: () => studioLayout.setPanelOpen(false),
            }, nvIcon('chevronsRight', 12))),
          el('div', { className: 'nv-bottom-body nv-scroll' },
            detail === null
              ? el('div', { className: 'nv-bottom-empty' }, t('loading'))
              : (tab === 'workflow'
                  ? el(WorkflowPanel, { t, novel: detail })
                  : (tab === 'data'
                      ? el(DataPanel, { t, novelId: selectedId, detail, draft: draftOf('data'), onDraft: setDraftOf('data') })
                      : (tab === 'publish'
                          ? el(PublishPanel, { t, api: props.api, novelId: selectedId, detail, platforms: overview !== null ? overview.platforms ?? [] : [], draft: draftOf('publish'), onDraft: setDraftOf('publish') })
                          : el(RequestPanel, { t, novelId: selectedId, requests: detail.requests ?? [], draft: draftOf('request'), onDraft: setDraftOf('request') })))),
          ),
        ),
      ]

      const detailStats = detail !== null && detail !== undefined
        ? `${detail.state?.statistics?.total_chapters ?? 0} 章 · ${detail.state?.statistics?.total_words ?? 0} ${t('words')}`
        : ''

      // ── UX-064 S2 R2：写作台渲染（尺寸全部来自 CSS 变量；JS 只放 g 几何）──
      const novelTitle = current !== undefined && current !== null ? current.title : (snap.novelId ?? '')
      const layoutSvc = rawService('layout')
      const canImmersive = layoutSvc !== null && layoutSvc !== undefined && typeof layoutSvc.toggleSidebar === 'function'
      const toggleImmersive = () => {
        const svc = rawService('layout')
        if (svc === null || svc === undefined || typeof svc.toggleSidebar !== 'function') {
          setBarNotice({ kind: 'err', text: t('sessionsMissing') })
          return
        }
        try { svc.toggleSidebar() } catch (e) { setBarNotice({ kind: 'err', text: t('sessionsMissing') }); return }
        const next = immersive !== true
        setImmersive(next)
        immersiveOn = next
        // WB-10：真实沉浸/退出只切换**宿主侧栏**，不再顺手改写并持久化用户的左栏偏好
        // （原实现进入时强制收起、退出时强制展开，会把用户原本的「左栏收起」偏好覆盖掉）。
        if (next && layout.drawerOpen === true) studioLayout.setDrawer(false)
      }
      const chapters = detail !== null ? detail.chapters ?? [] : []
      const selNum = typeof selectedNum === 'number' ? selectedNum : (chapters.length > 0 ? chapters[0].num : null)
      const selChapter = selNum !== null ? chapters.find((c) => c.num === selNum) ?? null : null
      // 门禁：只有真实带 passed 布尔值才算已启用；空对象/缺省 ⇒「门禁未启用」（不伪造未通过）
      const gate = selChapter !== null && selChapter.gate !== null && selChapter.gate !== undefined && typeof selChapter.gate.passed === 'boolean'
        ? selChapter.gate
        : null
      const gateText = gate === null ? t('studioGateOff') : gate.passed === true ? t('studioGatePass') : t('studioGateFail')
      const unpublishedCount = chapters.filter((c) => c.published !== true).length
      // WB-06：徽标只计**待处理**请求——与总览卡片同口径（原取全量 length，已办请求也算进
      // 工作台状态栏，管理台显示 0 而工作台显示 2，两处数字互相矛盾）。
      const pendingRequests = detail !== null ? (detail.requests ?? []).filter((r) => r !== null && typeof r === 'object' && r.status === 'pending').length : 0
      const chapterPublished = selChapter !== null && selChapter.published === true
      const saveLabel = appSnap.chapterDirty === true ? t('studioUnsaved') : t('studioSaved')
      // UX-061 P2 短状态标签（6 态）——左栏从属状态行使用；完整说明走 title。
      const railStatusText = wfBusy === true
        ? t('railStatusBusy')
        : degraded === true
          ? t('railStatusDegraded')
          : boundId === null
            ? t('railStatusUnbound')
            : boundEntry === null
              ? (boundSettling === true ? t('railStatusSettling') : t('railStatusStale'))
              : statusOfEntry(boundEntry) === 'need' ? t('railStatusNeed') : wfRunning === true ? t('railStatusRunning') : t('railStatusIdle')
      // S2 R3：窄容器（≤760）rail 自动收为 48（不占 168/196 固定列）；顶栏 toggle 展开为覆盖层。
      // 宽容器沿用原规则：用户持久化收起 或 抽屉展开时自动收起（保证稿纸宽度）。ARIA 与视觉同口径。
      const railCollapsed = narrow === true
        ? narrowRailOpen !== true
        : (collapsedLeft === true || layout.drawerOpen === true)
      const toggleRail = () => {
        if (narrow === true) { setNarrowRailOpen(narrowRailOpen !== true); return }
        studioLayout.setRailCollapsed(!(collapsedLeft === true))
      }
      const openPanel = (id) => {
        if (panelOpen === true && tab === id) { studioLayout.setPanelOpen(false); return }
        setTab(id)
        studioLayout.setPanelOpen(true)
      }
      const statusEntries = tabs.map(([id, name]) => {
        const badge = id === 'publish' ? unpublishedCount : id === 'requests' ? pendingRequests : null
        return el('button', {
          key: id, type: 'button', className: 'nv-status-tab', 'data-on': panelOpen === true && tab === id ? 'true' : undefined,
          'aria-pressed': panelOpen === true && tab === id ? 'true' : 'false',
          onClick: () => openPanel(id),
        },
          el('span', { className: 'nv-status-ico', 'aria-hidden': 'true' }, nvIcon(id === 'workflow' ? 'refreshCw' : id === 'data' ? 'database' : id === 'publish' ? 'cloudUpload' : 'inbox', 12)),
          name,
          badge !== null ? el('span', { className: 'nv-status-badge', 'data-hot': id === 'publish' && badge > 0 ? 'true' : undefined }, String(badge)) : null)
      })
      const barButton = (cls, title, aria, onClick, ico, extra) => el('button', {
        type: 'button', className: 'nv-bar-ctl ' + cls, title, 'aria-label': aria,
        ...(extra ?? {}), onClick,
      }, ico)
      return el('div', null,
        el('div', {
          className: 'nv-split',
          'data-focus': focusMode === true ? 'true' : undefined,
          'data-drawer': layout.drawerOpen === true ? 'true' : undefined,
          // S2 R3 抽屉模式标记（容器宽驱动）：side=420 让位 / overlay=全幅覆盖。CSS 主宽度由
          // 同名容器查询判定；此属性供探针与诊断读取，两处阈值由 smoke 对账。
          'data-drawer-mode': layout.drawerOpen === true ? drawerMode : undefined,
          'data-immersive': immersive === true ? 'true' : undefined,
          // UX-063 全屏工作台：左缘 = 宿主会话区左缘、宽 = colW（→ 视口右缘）
          style: { left: g.left + 'px', top: g.top + 'px', width: colW + 'px', height: (g.bottom - g.top) + 'px' },
        },
        el('header', { ref: barRef, className: 'nv-bar' },
            el('div', { className: 'nv-bar-left' },
              el('button', {
                type: 'button', className: 'nv-back', title: t('studioBack'), 'aria-label': t('studioBack'),
                onClick: () => { openConsole(t, null) },
              }, nvIcon('arrowLeft', 15), el('span', null, t('studioBack'))),
              el('span', { className: 'nv-bar-div', 'aria-hidden': 'true' }),
              // UX-064 S2 R2：左栏折叠唯一入口 = 顶栏（左栏内重复 chevron 已删）。抽屉展开时左栏
              // 自动收起（视觉与 ARIA 同口径）⇒ 本按钮在抽屉态禁用，避免「点了没反应」的死控件。
              el('button', {
                type: 'button', className: 'nv-side-toggle nv-bar-rail',
                title: railCollapsed === true ? t('studioExpandRail') : t('studioCollapseRail'),
                'aria-label': railCollapsed === true ? t('studioExpandRail') : t('studioCollapseRail'),
                'aria-expanded': railCollapsed === true ? 'false' : 'true',
                disabled: layout.drawerOpen === true,
                onClick: toggleRail,
              }, nvIcon(railCollapsed === true ? 'chevronsRight' : 'chevronsLeft', 14)),
              el('div', { className: 'nv-bar-book', title: t('creationTitle', novelTitle) },
                el('span', { ref: titleTextRef, className: 'nv-bar-title', title: novelTitle }, novelTitle),
                titleStageName !== null
                  ? el('span', { className: 'nv-bar-chip', title: `${t('stage')}：${titleStageName}` },
                      el('span', { className: 'nv-bar-chip-dot', 'data-tone': 'warn', 'aria-hidden': 'true' }), titleStageName)
                  : null,
                props.useSessions !== null && boundId !== null
                  ? el(TitleDot, { useSessions: props.useSessions, boundId, t })
                  : null,
                el('span', { className: 'nv-bar-save', 'data-dirty': appSnap.chapterDirty === true ? 'true' : undefined, title: saveLabel },
                  el('span', { className: 'nv-bar-save-dot', 'aria-hidden': 'true' }), saveLabel),
              )),
            // UX-041/060 守卫保留：标题栏居中统计横幅（真实数据；实测碰撞 → visibility:hidden）。
            el('div', {
              ref: bannerRef,
              className: 'nv-bar-banner',
              'data-hidden': bannerCollides === true ? 'true' : undefined,
              style: { position: 'absolute', left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' },
            },
              detailStats !== ''
                ? el('span', { className: 'nv-bar-banner-stat' }, detailStats)
                : null),
            // UX-060：短提示保留标题栏紧凑 chip（长文本/实测碰撞 → 下方流式面）
            barNotice !== null && noticeStream !== true
              ? el('span', { className: 'nv-bar-note', 'data-kind': barNotice.kind, title: barNotice.text }, barNotice.text)
              : null,
            el('div', { className: 'nv-bar-right' },
              el(ThemePicker, { t, variant: 'split', avoidRight: layout.drawerOpen === true ? (cssVarNum('--nv-drawer-w') ?? 0) + Math.max(0, (typeof window !== 'undefined' ? window.innerWidth : 0) - g.right) + 8 : 0 }),
              canImmersive === true
                ? barButton('nv-bar-immersive', immersive === true ? t('studioImmersiveExit') : t('studioImmersive'), immersive === true ? t('studioImmersiveExit') : t('studioImmersive'), toggleImmersive, nvIcon('panelRight', 15), { 'data-on': immersive === true ? 'true' : undefined, 'aria-pressed': immersive === true ? 'true' : 'false' })
                : null,
              // UX-064 S2（用户反馈「对话框入口去哪儿了」）：对话入口可发现且唯一——图标 + 可见文字。
              el('button', {
                type: 'button', className: 'nv-bar-ctl nv-bar-drawer',
                title: t('chatDrawer'), 'aria-label': t('chatDrawer'),
                'data-on': layout.drawerOpen === true ? 'true' : undefined,
                'aria-expanded': layout.drawerOpen === true ? 'true' : 'false',
                onClick: toggleDrawerAligned,
              }, nvIcon('messageCircle', 14), el('span', { className: 'nv-bar-ctl-label' }, t('chatDrawer'))),
              barButton('nv-bar-focus', t('studioFocus'), t('studioFocus'), () => studioLayout.setFocus(focusMode !== true), nvIcon('maximize', 15), { 'data-on': focusMode === true ? 'true' : undefined, 'aria-pressed': focusMode === true ? 'true' : 'false' }),
              barButton('nv-bar-close', t('closeSplit'), t('closeSplit'), () => closeWorkbench(t), nvIcon('x', 15)),
            ),
          ),
          // ── UX-060：告警流式可读面（in-flow，标题栏下一行）──────────────────────────────
          noticeStream
            ? el('div', {
                className: 'nv-notice', 'data-kind': barNotice.kind,
                'data-form': barNotice.text.length > NOTICE_INLINE_MAX ? 'block' : 'row',
                role: 'status', 'aria-live': 'polite',
              },
              el('span', { className: 'nv-notice-text' }, barNotice.text),
              el('button', {
                type: 'button', className: 'nv-notice-close', title: t('noticeClose'), 'aria-label': t('noticeClose'),
                onClick: () => setBarNotice(null),
              }, nvIcon('x', 14)),
            )
            : null,
          el('div', { className: 'nv-main' },
            focusMode === true ? null : el(ChapterRail, {
              t, novel: detail, selectedId, title: novelTitle,
              collapsed: railCollapsed,
              narrow,
              peek: narrow === true && narrowRailOpen === true,
              // 窄态：收起态快捷入口（找章节/资料）展开覆盖层（不写持久化）；宽态：恢复持久化展开
              onToggleCollapse: () => {
                if (narrow === true) { setNarrowRailOpen(true); return }
                studioLayout.setRailCollapsed(false)
              },
              selectedNum: selNum,
              onSelect: (num) => {
                // WB-01（P0）：编辑态切章必须先确认——脏稿确认原本只在 ChapterPanel 内部的
                // select()（无调用点的死路径）里，左栏直接改 selected ⇒ 旧章草稿会以新章名义保存。
                // 脏稿状态已在 store（ChapterPanel 同步）；取消则**不改选择**。
                if (store.get().chapterDirty === true) {
                  let ok = false
                  try { ok = typeof window.confirm === 'function' && window.confirm(t('dirtyConfirm')) === true } catch { ok = false }
                  if (ok !== true) return
                }
                setSelectedNum(num)
                // 覆盖层选章后即收起，让稿纸重新可见（窄态导航仍可从顶栏 toggle 再次打开）
                if (narrow === true) setNarrowRailOpen(false)
              },
              fileSel, onFileSel: setFileSel,
              // WB-08：判据写成「章号不可派生即禁用」——原式 `&& chapters.length > 0` 在 detail 为
              // null（chapters 恒空）时让按钮保持可点，disabled 永不生效（死样式）。
              newDisabled: deriveHomeNextNum(detail) === null,
              onNewChapter: () => {
                const nextNum = deriveHomeNextNum(detail)
                if (nextNum === null) { setBarNotice({ kind: 'err', text: t('homeDetailLoading') }); return }
                setPendingWorkflow({ mode: 'new', chapter: nextNum })
              },
              wfRunning, wfBusy, degraded, boundId, stale: boundEntry === null && boundId !== null,
              wfStatusText: railStatusText, wfStatusTitle: statusText, stageName: titleStageName, mainLabel,
              onWfLaunch: () => launchWorkflow(null, true), onCompact: compactWf, onBindNew: bindNewSessionCtl,
            }),
            el('div', { ref: paperColRef, className: 'nv-paper-col' },
              detail !== null
                ? el(ChapterPanel, {
                    t, api: props.api, novel: detail, novelId: selectedId, pollMs,
                    fileSel, onFileClose: () => setFileSel(null),
                    selectedNum: selNum, onSelectNum: (num) => setSelectedNum(num),
                    // P1-2：S1 首页「打开第 N 章」意图必须到达 ChapterPanel（旧 S2 漏传 ⇒ 永远第 1 章）
                    focusChapter, onFocusHandled: () => setFocusChapter(null),
                    studio: true, focus: focusMode,
                  })
                : el('div', { className: 'nv-paper-loading' }, t('loading')),
              panelOpen === true ? midFooter : null,
            ),
          ),
          focusMode === true ? null : el('footer', { className: 'nv-status', role: 'status' },
            el('div', { className: 'nv-status-left' },
              el('span', { className: 'nv-status-dot', 'data-tone': chapterPublished === true ? 'ok' : 'warn', 'aria-hidden': 'true' }),
              el('span', { className: 'nv-status-warn' }, chapterPublished === true ? t('studioPublished') : t('studioUnpublished')),
              el('span', { className: 'nv-status-sep', 'aria-hidden': 'true' }, '·'),
              el('span', { className: 'nv-status-gate', 'data-pass': gate === null ? undefined : gate.passed === true ? 'true' : 'false' }, gateText)),
            el('div', { className: 'nv-status-tabs' }, statusEntries,
              el('button', {
                type: 'button', className: 'nv-status-chev nv-side-toggle', title: t('studioCollapsePanel'), 'aria-label': t('studioCollapsePanel'),
                'aria-expanded': panelOpen === true ? 'true' : 'false', onClick: () => studioLayout.togglePanel(),
              }, nvIcon(panelOpen === true ? 'chevronsRight' : 'chevronsLeft', 12)))),
        ),
        // UX-064 S2（用户 2026-11-08 截图「这两个按键区域有冲突」）：右缘 48px 全高悬浮抽屉把手
        // 与聊天拖线均已删除——抽屉唯一入口 = 顶栏「对话」按钮，关闭 = 同一按钮 / Esc。
      )
    }

    /** 标题栏状态点（绑定会话四态镜像）。 */
    function TitleDot(props) {
      const entry = props.useSessions((s) => (props.boundId !== null ? s.byId[props.boundId] ?? null : null))
      const st = statusOfEntry(entry)
      const label = st === 'need' ? props.t('pending') : st === 'done' ? props.t('done') : st === 'busy' ? '…' : ''
      return el(BindDot, { st, title: label })
    }

    // ── 工作区对话框（UX-005 保留 + UX-013 批注①：仅切换 / 新建——会话创建不再由此触发）──
    function WorkspaceDialog(props) {
      const t = makeT(localeSnapshot())
      const snap = useStore()
      const api = props.api
      const [phase, setPhase] = useState('list')            // list | new | done
      const [list, setList] = useState({ loading: true, error: null, items: [] })
      const [selectedId, setSelectedId] = useState(null)
      const [customParent, setCustomParent] = useState(null) // 「选择文件夹」结果（兼子目录父路径）
      const [newPath, setNewPath] = useState(null)           // 待采用（未 workspace.create 前）的目录
      const [newName, setNewName] = useState('')
      const [notice, setNotice] = useState({ kind: 'none', text: '' })
      const [busy, setBusy] = useState(false)
      const [loadAttempt, setLoadAttempt] = useState(0)

      const open = snap.entryOpen === true
      const apiHas = (domain, method) => api !== null && api !== undefined && api[domain] !== undefined
        && typeof api[domain][method] === 'function'

      // 打开/重载：重置全部对话框状态并拉取工作区列表；列表为空 → 强制进「新建」区。
      useEffect(() => {
        if (open !== true) return undefined
        let alive = true
        setPhase('list')
        setSelectedId(null)
        setCustomParent(null)
        setNewPath(null)
        setNewName('')
        setNotice({ kind: 'none', text: '' })
        setBusy(false)
        if (!apiHas('workspace', 'list')) {
          setList({ loading: false, error: t('apiError'), items: [] })
          return () => { alive = false }
        }
        setList({ loading: true, error: null, items: [] })
        api.workspace.list({})
          .then((r) => {
            if (!alive) return
            if (r.result.ok !== true) {
              setList({ loading: false, error: t('listErrorPrefix') + rpcErr(r.result), items: [] })
              return
            }
            const items = Array.isArray(r.result.value?.items) ? r.result.value.items : []
            setList({ loading: false, error: null, items })
            if (items.length === 0) {
              // 空列表：显示提示并强制进入「新建」区
              setNotice({ kind: 'info', text: t('noWorkspace') })
              setPhase('new')
            } else {
              setSelectedId(items[0].workspaceId)
            }
          })
          .catch((e) => { if (alive) setList({ loading: false, error: t('listErrorPrefix') + errOf(e), items: [] }) })
        return () => { alive = false }
      }, [open, loadAttempt])

      // BUG-010：对话框**自挂 Esc**——NvConsole 与控制台/分栏的让位条件都含 `s.entryOpen === true`
      // （CLEAN-007：对话框开在其上时让位），而 `WorkspaceDialog` 此前**没有**自己的 Esc 监听 ⇒ 让位后
      // **无人接手**、按 Esc 静默无反应（与 CLEAN-007 D-1 同根因；来源 = CLEAN-007 R1 **C-2**）。
      // 镜像 `BindDialog` 的既定模式（CLEAN-007 D-1）：只关本层（`entryOpen:false`）+ 控制台/分栏保持
      // 原状；`busy`（切换/新建请求在飞）中不关——与下方 `close()` 同一判据（`[open, busy]` 入 deps ⇒
      // busy 翻转即重注册，守卫读值实时、无陈旧闭包）。hook 恒定调用：本 effect 位于组件早退之前。
      useEffect(() => {
        if (open !== true) return undefined
        const onKey = (e) => { if (e.key === 'Escape' && busy !== true) store.set({ entryOpen: false }) }
        try { if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('keydown', onKey) } catch { /* ignore */ }
        return () => { try { if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('keydown', onKey) } catch { /* ignore */ } }
      }, [open, busy])

      // CLEAN-007 F6：模态语义（role/aria-modal/可访问名）+ 焦点陷阱/焦点归还。
      const wsdlgRef = useRef(null)
      useModalFocus(open, wsdlgRef)

      // 所有 hook 结束后的早退（hook 顺序恒定）
      if (open !== true) return null

      const close = () => { if (!busy) store.set({ entryOpen: false }) }
      const items = list.items
      const selected = items.find((w) => w.workspaceId === selectedId)
      const displayTitle = (w) => (w.title !== undefined && w.title !== '' ? w.title : (String(w.path).split(/[\\/]/).pop() || String(w.path)))

      const pickFolder = () => {
        if (busy) return
        if (!apiHas('host', 'pickDirectory')) { setNotice({ kind: 'error', text: t('apiError') }); return }
        setBusy(true)
        setNotice({ kind: 'none', text: '' })
        api.host.pickDirectory({})
          .then((r) => {
            if (r.result.ok !== true) { setNotice({ kind: 'error', text: t('pickFail') + rpcErr(r.result) }); return }
            const p = r.result.value !== null && r.result.value !== undefined ? (r.result.value.path ?? null) : null
            if (p === null || p === '') {
              setNotice({ kind: 'info', text: t('pickCancel') })
              return
            }
            // 选中的文件夹既作为待采用路径，也作为「在其下新建目录」的父目录
            setCustomParent(p)
            setNewPath(p)
          })
          .catch((e) => setNotice({ kind: 'error', text: t('pickFail') + errOf(e) }))
          .then(() => setBusy(false))
      }

      const createDir = async () => {
        if (busy) return
        const name = newName.trim()
        if (name === '' || name === '.' || name === '..' || /[/\\]/.test(name)) {
          setNotice({ kind: 'error', text: t('dirNameInvalid') })
          return
        }
        if (!apiHas('host', 'createDirectory') || !apiHas('host', 'listDirectory')) {
          setNotice({ kind: 'error', text: t('apiError') })
          return
        }
        setBusy(true)
        setNotice({ kind: 'none', text: '' })
        try {
          let parent = customParent !== null ? customParent : null
          if (parent === null) {
            // 未选文件夹：父目录 = 默认家目录（host.listDirectory 的 home）
            const lr = await api.host.listDirectory({})
            if (lr.result.ok !== true) { setNotice({ kind: 'error', text: t('homeParentBroken') }); return }
            const home = lr.result.value !== null && lr.result.value !== undefined
              ? (lr.result.value.home ?? lr.result.value.path ?? null) : null
            if (home === null || home === '') { setNotice({ kind: 'error', text: t('homeParentBroken') }); return }
            parent = home
          }
          const r = await api.host.createDirectory({ path: parent, name: name })
          if (r.result.ok !== true) { setNotice({ kind: 'error', text: t('createDirFail') + rpcErr(r.result) }); return }
          const p = r.result.value !== null && r.result.value !== undefined ? (r.result.value.path ?? null) : null
          if (p === null || p === '') { setNotice({ kind: 'error', text: t('createDirFail') + t('unknownErr') }); return }
          setNewPath(p)
          setNewName('')
        } catch (e) {
          setNotice({ kind: 'error', text: t('createDirFail') + errOf(e) })
        } finally {
          setBusy(false)
        }
      }

      // 「创建并采用」：workspace.create（path 必须已存在）→ 入本地列表并选中，回列表视图
      const adopt = async () => {
        if (busy) return
        if (newPath === null || newPath === '') return
        if (!apiHas('workspace', 'create')) { setNotice({ kind: 'error', text: t('apiError') }); return }
        setBusy(true)
        setNotice({ kind: 'none', text: '' })
        try {
          const r = await api.workspace.create({ path: newPath })
          if (r.result.ok !== true) { setNotice({ kind: 'error', text: t('adoptPrefix') + rpcErr(r.result) }); return }
          const ws = r.result.value !== null && r.result.value !== undefined ? r.result.value.workspace : undefined
          if (ws === undefined || ws === null || ws.workspaceId === undefined) {
            setNotice({ kind: 'error', text: t('adoptPrefix') + t('unknownErr') })
            return
          }
          setPhase('list')
          setCustomParent(null)
          setNewPath(null)
          setNewName('')
          setSelectedId(ws.workspaceId)
          // 采用成功：已有列表 + 新条目本地并入（工作区列表无并发写入面，无需重拉）
          setList({ loading: false, error: null, items: [ws].concat(items.filter((w) => w.workspaceId !== ws.workspaceId)) })
        } catch (e) {
          setNotice({ kind: 'error', text: t('adoptPrefix') + errOf(e) })
        } finally {
          setBusy(false)
        }
      }

      // UX-013（批注①）：工作区对话框仅「切换 / 新建」——会话创建不再由此触发。
      // 选中某项 = 切换工作区：settings.update workspaceRoot=path（服务端下次 listNovels/
      // overview 即按新根返回书目，控制台 ≤2.5s 轮询自动刷新）；成功关窗，失败提示不关。
      const pickWorkspace = async (w) => {
        if (busy) return
        if (w === undefined || w === null) return
        setSelectedId(w.workspaceId)
        if (!apiHas('settings', 'update')) { setNotice({ kind: 'error', text: t('apiError') }); return }
        setBusy(true)
        setNotice({ kind: 'none', text: '' })
        try {
          const r = await api.settings.update({ ns: 'novel-writing', patch: { workspaceRoot: w.path } })
          if (r.result.ok !== true) { setNotice({ kind: 'error', text: t('switchFailPrefix') + rpcErr(r.result) }); return }
          store.set({ entryOpen: false })
        } catch (e) {
          setNotice({ kind: 'error', text: t('switchFailPrefix') + errOf(e) })
        } finally {
          setBusy(false)
        }
      }

      const noticeEl = notice.kind !== 'none'
        ? el('div', { style: { ...hint, margin: '8px 0 0', color: notice.kind === 'error' ? TK.danger : notice.kind === 'success' ? TK.success : TK.warn } }, notice.text)
        : null

      const listBody = list.loading
        ? el('div', { style: hint }, t('loading'))
        : list.error !== null
          ? el('div', null,
              el('div', { style: { color: TK.danger, margin: '4px 0' } }, list.error),
              // S1 逃生口：列表加载失败仍可进「新建工作区」（不依赖列表可用）
              el('div', { style: { display: 'flex', gap: '8px', marginTop: '8px' } },
                el('button', { type: 'button', style: btn, disabled: busy, onClick: () => setLoadAttempt((n) => n + 1) }, t('retry')),
                el('button', { type: 'button', style: { ...btn, background: TK.accent, color: 'var(--nv-on-accent,#fff)', border: 'none' }, disabled: busy, onClick: () => { setPhase('new'); setNotice({ kind: 'none', text: '' }) } }, t('newWorkspaceBtn')),
              ),
            )
          : items.length === 0
            ? el('div', null,
                el('div', { style: { ...hint, margin: '4px 0 8px' } }, t('noWorkspace')),
                el('button', { type: 'button', style: { ...btn, background: TK.accent, color: 'var(--nv-on-accent,#fff)', border: 'none' }, onClick: () => setPhase('new') }, t('newWorkspaceBtn')),
              )
            : el('div', null,
                items.map((w) => {
                  const sel = w.workspaceId === selectedId
                  return el('button', {
                    key: w.workspaceId,
                    type: 'button',
                    onClick: () => pickWorkspace(w),
                    style: {
                      display: 'block', width: '100%', textAlign: 'left', margin: '3px 0', padding: '6px 8px',
                      borderRadius: '6px', border: '1px solid ' + (sel ? TK.line2 : TK.line),
                      background: sel ? TK.fillHover : 'transparent', color: TK.text, cursor: 'pointer', fontSize: '12px',
                    },
                  },
                    el('div', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, (sel ? '◉ ' : '○ ') + displayTitle(w)),
                    el('div', { style: { fontSize: '11px', color: TK.text3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, w.path + ' · ' + t('sessionCount', (w.sessionIds ?? []).length)),
                  )
                }),
              )

      return el('div', {
        className: 'nv-modal-backdrop',
        onClick: close,
      },
        el('div', {
          className: 'nv-modal',
          style: { width: '520px' },
          // CLEAN-007 F6：与 BindDialog 同款模态语义（同族 `.nv-modal` 一并补，避免形态分叉）
          ref: wsdlgRef, ...modalDialogProps(t('dialogTitle')),
          onClick: (e) => e.stopPropagation(),
        },
          el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' } },
            el('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: '5px' } }, nvIcon('bookOpen', 14), t('dialogTitle')),
            el('button', { type: 'button', className: 'nv-mini', onClick: close, 'aria-label': t('closed') }, nvIcon('x', 12)),
          ),
          phase === 'new'
            ? el('div', null,
                  el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '8px' } },
                    el('button', { type: 'button', style: btn, disabled: busy, onClick: pickFolder }, t('pickFolder')),
                    customParent !== null
                      ? el('span', { style: { ...hint, flex: 1, minWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, t('pickedPrefix') + customParent)
                      : el('span', { style: hint }, t('noParentHint')),
                  ),
                  el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '8px' } },
                    el('span', { style: { fontSize: '12px', color: TK.text2 } }, t('subDirTitle')),
                    el('input', {
                      style: { ...input, width: '180px' }, placeholder: t('dirNamePlaceholder'),
                      value: newName, disabled: busy,
                      onChange: (e) => setNewName(e.target.value),
                      onKeyDown: (e) => { if (e.key === 'Enter') createDir() },
                    }),
                    el('button', { type: 'button', style: btn, disabled: busy, onClick: createDir }, t('createDirBtn')),
                  ),
                  newPath !== null && newPath !== ''
                    ? el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', padding: '6px 8px', border: '1px solid ' + TK.success, borderRadius: '8px', background: TK.fill, marginBottom: '8px' } },
                        el('span', { style: { flex: 1, minWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: TK.text } }, '📁 ' + newPath),
                        el('button', { type: 'button', style: { ...btn, background: TK.success, color: 'var(--nv-on-accent,#fff)', border: 'none' }, disabled: busy, onClick: adopt }, t('adoptBtn')),
                      )
                    : null,
                  el('div', null,
                    el('button', { type: 'button', style: btn, disabled: busy, onClick: () => { setPhase('list'); setNotice({ kind: 'none', text: '' }) } }, t('backToList')),
                  ),
                )
              : el('div', null,
                  listBody,
                  !list.loading && list.error === null && items.length > 0
                    ? el('div', { style: { marginTop: '10px' } },
                        el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } },
                          el('button', { type: 'button', style: btn, disabled: busy, onClick: () => setPhase('new') }, t('newWorkspaceBtn')),
                        ),
                        // UX-013（批注①）：选中项提示 = 信息性（切换语义 + 已有会话数），仅展示不动作
                        selected !== undefined
                          ? el('div', { style: { ...hint, marginTop: '6px' } }, t('switchHint'))
                          : null,
                        selected !== undefined && (selected.sessionIds ?? []).length > 0
                          ? el('div', { style: { ...hint, marginTop: '2px' } }, t('hasSessionsHint', (selected.sessionIds ?? []).length))
                          : null,
                      )
                    : null,
                ),
          noticeEl,
        ),
      )
    }

    // ── 视觉：单 <style id="novel-writing-style">（.nv-* 类；经 --nv-* 语义层映射宿主真实令牌）──
    const NV_STYLE = [
      ':root{--nv-surface:var(--dsw-alias-bg-layer-1,#fff);--nv-surface-hover:var(--dsw-alias-interactive-bg-hover,#2631480f);--nv-surface-raised:var(--dsw-alias-bg-overlay,#e9ecf2);--nv-fg:var(--dsw-alias-label-primary,#0f1115);--nv-fg-muted:var(--dsw-alias-label-secondary,#61666b);--nv-fg-subtle:var(--dsw-alias-label-tertiary,#81858c);--nv-border:var(--dsw-alias-border-l1,#0000000a);--nv-border-strong:var(--dsw-alias-border-l2,#0000001a);--nv-accent:var(--dsw-alias-brand-primary,#0f1115);--nv-on-accent:var(--dsw-alias-label-primary-foreground,#fff);--nv-ok:var(--dsw-alias-state-success-primary,#22c55e);--nv-warn:var(--dsw-alias-state-warn-primary,#f59e0b);--nv-err:var(--dsw-alias-state-error-primary,#ec1313);--nv-bg:var(--dsw-alias-bg-base,#fff);--nv-shadow:var(--dsw-shadow-lv2,none);--nv-ok-text:color-mix(in srgb,var(--nv-ok) 58%,var(--nv-fg));--nv-warn-text:color-mix(in srgb,var(--nv-warn) 58%,var(--nv-fg));--nv-err-text:color-mix(in srgb,var(--nv-err) 58%,var(--nv-fg));--nv-measure:34em;--nv-fs-caption:11px;--nv-fs-base:12px;--nv-fs-reading:16px;--nv-fs-ui:13px;--nv-fs-card:13.5px;--nv-fs-body:15px;--nv-fs-display-s:17px;--nv-fs-display:20px;--nv-fs-hero:28px;--nv-fs-chapter:16px;--nv-fs-stat:18px;--nv-fs-studio-85:10.5px;--nv-fs-studio-9:10.5px;--nv-fs-studio-95:11px;--nv-fs-studio-10:11.5px;--nv-fs-studio-15:15px;--nv-fs-studio-16:16px;--nv-fs-studio-29:29px;--nv-sp-1:4px;--nv-sp-2:6px;--nv-sp-3:8px;--nv-sp-4:12px;--nv-sp-5:16px;--nv-sp-6:20px;--nv-sp-7:24px;--nv-r-sm:6px;--nv-r-md:8px;--nv-r-lg:10px;--nv-r-xl:14px;--nv-r-pill:999px;--nv-ctl-sm:28px;--nv-ctl-md:32px;--nv-lh-tight:1.45;--nv-lh-normal:1.6;--nv-lh-reading:1.75;--nv-fs-hero-lg:36px;--nv-fs-empty:38px;--nv-fs-sec:21px;--nv-fs-quote:15.5px;--nv-ctl-lg:42px;--nv-paper:light-dark(#F4EEE3,#151310);--nv-paper-2:light-dark(#FBF8F1,#1D1A16);--nv-paper-3:light-dark(#EFE7DA,#12100D);--nv-ink:light-dark(#211D18,#EDE6D8);--nv-ink-2:light-dark(#4A433A,#C9BFAF);--nv-ink-3:light-dark(#6B6155,#A49A8A);--nv-ink-4:light-dark(#8D8375,#7D7467);--nv-rule:light-dark(#DDD3C3,#302B24);--nv-rule-strong:light-dark(#C9BCA7,#463F34);--nv-cinnabar:light-dark(#9E3B2C,#D07864);--nv-cinnabar-soft:color-mix(in srgb,var(--nv-cinnabar) 55%,var(--nv-rule));--nv-seal:light-dark(#A63A2A,#B4483A);--nv-danger:light-dark(#A33A2E,#D97868);--nv-home-ok:light-dark(#4F6B4A,#8FAE86);--nv-home-warn:light-dark(#A5762F,#D0A45C);--nv-serif:\'Noto Serif SC\',\'Source Han Serif SC\',\'Songti SC\',STSong,SimSun,serif;--nv-sans:\'Noto Sans SC\',\'Source Han Sans SC\',\'Microsoft YaHei UI\',\'Microsoft YaHei\',system-ui,sans-serif;--nv-mono:ui-monospace,SFMono-Regular,Consolas,monospace;--nv-kai:\'Kaiti SC\',STKaiti,KaiTi,\'Noto Serif SC\',serif;--nv-system:system-ui,-apple-system,\'Segoe UI\',\'Microsoft YaHei\',sans-serif;--nv-prose-family:var(--nv-serif);--nv-prose-size:16px;--nv-prose-lh:1.95;--nv-r-home-4:4px;--nv-r-home-2:2px;--nv-cover-0:light-dark(#2A323C,#232a33);--nv-cover-1:light-dark(#3D4A3B,#3d4a3b);--nv-cover-2:light-dark(#5A3029,#5a3029);--nv-cover-3:light-dark(#4C4030,#4c4030);--nv-cover-4:light-dark(#33403A,#333F38);--nv-cover-5:light-dark(#463A3D,#453A3C);--nv-fs-home-8:8.5px;--nv-fs-home-9:9px;--nv-fs-home-10:9.5px;--nv-fs-home-11:10px;--nv-fs-home-12:10.5px;--nv-fs-home-13:11px;--nv-fs-home-14:11.5px;--nv-fs-home-15:12px;--nv-fs-home-16:12.5px;--nv-fs-home-17:13.5px;--nv-fs-home-18:14px;--nv-fs-home-19:15px;--nv-fs-home-20:16px;--nv-fs-home-21:18px;--nv-fs-home-22:20px;--nv-fs-home-23:21px;--nv-fs-home-24:34px;--nv-fs-home-25:36px;--nv-fs-home-26:38px}',
      // 侧栏抽屉（纯主入口：标题行可点 = 开/关控制台；UX-013 批注③ 对齐+调宽+字大）
      // 对齐：抽屉是 footerActions flex 子项（slot 包装 display:contents）——flex 项默认为内容宽度
      // （实测 207px vs 工作区列表行 256px），width:100% 使抽屉与侧栏「工作区」列表行同宽同位（左缘均为 12px）。
      '.nv-drawer{margin:2px 0 8px;width:100%;box-sizing:border-box}',
      // 层次：分隔线 l1→l2 加粗；区块底部留白经 .nv-drawer margin-bottom 8px
      '.nv-sep{height:1px;background:var(--nv-border-strong,#3a4150);margin:4px 0}',
      '.nv-drawer-head{display:flex;align-items:center;gap:6px;width:100%;box-sizing:border-box;padding:6px;border:none;border-radius:6px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font:inherit;cursor:pointer;text-align:left;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-drawer-head:hover{color:var(--nv-fg,#e6e8eb);background:var(--nv-surface-hover,rgba(255,255,255,.05))}',
      // UX-053：caret 换 Lucide chevron 内联（span 包装样式保留——font-size 不再影响 svg 尺寸）
      '.nv-drawer-caret{flex:none;display:inline-flex;align-items:center;line-height:1;color:var(--nv-fg-subtle,#6e7683)}',
      // 标题行 11→13px（600，letter-spacing .06em 保持）；📖 拆独立 16px 节点
      '.nv-drawer-title{flex:1;min-width:0;display:inline-flex;align-items:center;gap:5px;font-size:var(--nv-fs-card);font-weight:600;letter-spacing:.06em;color:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-drawer-title-ico{flex:none;display:inline-flex;align-items:center;font-size:16px;line-height:1;font-weight:400}',
      '.nv-mini{flex:none;display:flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:none;border-radius:5px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font-size:var(--nv-fs-base);line-height:1;cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-mini:hover{color:var(--nv-fg,#e6e8eb);background:var(--nv-surface-hover,rgba(255,255,255,.06))}',
      // UX-013（批注③）字大一档后，UX-015（批注④）再小一档以保持与管理台（nv-console
      // 卡片不动）的层级感：title 14→13px/600、sub 12.5→12px、内边距 8/10→6/8px、
      // 卡间 gap 6→4px（margin 4px 0 相邻塌缩）、状态点 9→8px（仅抽屉卡作用域，
      // 标题栏状态点 .nv-dot 基型保持 9px）、空态随动；圆角 10px 保持
      // UX-053：默认底 .02→.03（表面三档 fill 对齐）；交互过渡统一（.15s 标准曲线）
      '.nv-card{display:block;width:100%;box-sizing:border-box;text-align:left;padding:6px 8px;margin:4px 0;border:1px solid var(--nv-border,#262b36);border-radius:10px;background:var(--nv-surface,rgba(255,255,255,.03));color:var(--nv-fg,#e6e8eb);font:inherit;cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-card:hover{border-color:var(--nv-accent,#4f8ef7);background:var(--nv-surface-hover,rgba(255,255,255,.05))}',
      '.nv-card[data-on=true]{border-color:var(--nv-accent,#4f8ef7);background:var(--nv-surface-hover,rgba(255,255,255,.05))}',
      // UX-055⑥：抽屉书目小卡标题 13→13.5px/600（小一档保持层级——管理台卡 17px）
      '.nv-card-title{flex:1;min-width:0;font-size:' + TYPO.smallTitle + ';font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-card-sub{font-size:var(--nv-fs-base);color:var(--nv-fg-muted,#61666b);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-row{display:flex;align-items:center;gap:6px;min-width:0}',
      // UX-053：空态升级——中央 24px 淡图标 + 原文案（图标由渲染层按上下文传入；dashed 边框保留）
      '.nv-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:8px 10px;border:1px dashed var(--nv-border,#262b36);border-radius:8px;color:var(--nv-fg-muted,#61666b);font-size:var(--nv-fs-caption);text-align:center}',
      // 状态点（工作中=accent 蓝发光脉冲 / 待决=黄 / 完成=绿 / 会话失效=红 / 未绑定=空心灰）
      // UX-013（批注③）：单点尺寸 8→9px（随卡片字大 +1px）
      '.nv-dot{flex:none;display:inline-block;width:9px;height:9px;border-radius:50%;box-sizing:border-box;border:1.2px solid var(--nv-fg-subtle,#6e7683);background:transparent}',
      // UX-015（批注④）：状态点 9→8px（仅抽屉卡作用域，标题栏状态点保持 9px 基型；
      // 作用域规则置于基型之后——基型仍可被源码面断言与后续层级规则复用）
      '.nv-card .nv-dot{width:8px;height:8px}',
      // UX-015（批注④）：抽屉空态随卡片小一档（作用域限定，控制台空态不动）
      '.nv-drawer .nv-empty{padding:6px 8px}',
      // UX-053：状态点微光收敛——6px 发光 → 3px 25% 光晕（color-mix 令牌 + rgba 兜底）
      '.nv-dot[data-st=busy]{border-color:var(--nv-accent,#4f8ef7);background:var(--nv-accent,#4f8ef7);box-shadow:0 0 0 3px rgba(79,142,247,.25);box-shadow:0 0 0 3px color-mix(in srgb,var(--nv-accent,#4f8ef7) 25%,transparent)}',
      '.nv-dot[data-st=need]{border-color:var(--nv-warn);background:var(--nv-warn,#d29922);box-shadow:0 0 0 3px rgba(210,153,34,.25);box-shadow:0 0 0 3px color-mix(in srgb,var(--nv-warn,#d29922) 25%,transparent)}',
      '.nv-dot[data-st=done]{border-color:var(--nv-ok);background:var(--nv-ok,#3fb950);box-shadow:0 0 0 3px rgba(63,185,80,.25);box-shadow:0 0 0 3px color-mix(in srgb,var(--nv-ok,#3fb950) 25%,transparent)}',
      '.nv-dot[data-st=stale]{border-color:var(--nv-err);background:transparent}',
      // UX-061 阶段 2（方向 B）：删除循环动画（busy 改静态点 + 文案进度；动效仅 150ms 过渡）
      // 分栏工作区（容器 zIndex 900 < 对话框 1000；对话分隔线 901）
      // UX-026（用户「各个区域的分割线……其他分割线非常不明显都快看不清」）：区域分割线
      // 从 border-l1（#262b36 近不可见）提升到 border-l2（#3a4150 清晰可见）——工作台外框/
      // 标题栏底边/左窗右缘，与三条 1px 细拖线同层级，区域分隔清晰。
      // UX-027（用户放大「这里为何是两根线」）：外框右缘与聊天窗拖线重复（相距仅 ~2px，
      // UX-029（用户放大「这个线的连接处怎么这么奇怪」）：单容器共享边线布局下圆角是病根——
      // 顶部横线在圆角处截断 + 右缘无框线 + 拖线偏 2px = 断头连接；修复：外框 border-radius:0
      // （直角——VS Code 工作区惯例；参考项目的圆角属独立卡片布局，不适用于共享边线单容器）
      // UX-030（用户放大指认连接线；体系化修正——VS Code sash 语义：可拖分区=纯透明命中区，
      // 可见线=面板边框自身）：外框右缘线恢复（全高 1px border-l2——标题栏横线/内容线在右缘
      // T 型相接，无台阶）；聊天拖线改为透明命中区（无可见线——边界唯一线=外框右缘线）
      // UX-064 S2 R2：写作台尺寸**单一事实源**——以下变量只在 .nv-split 定义一次；
      // 组件 CSS 只消费变量，JS 不复制高度/宽度（需要 bar/status 真实矩形时读 DOM rect，
      // 需要抽屉宽/层级时读 computed 变量）。容器查询以 .nv-split 为 container（宿主左栏
      // 折叠/抽屉展开改变容器宽度 ⇒ rail/topbar/status/sheet 跟着变，不再依赖 viewport）。
      '.nv-split{position:fixed;display:flex;flex-direction:column;box-sizing:border-box;border:1px solid var(--nv-border-strong,#3a4150);border-radius:0;background:var(--nv-bg,#0b0e14);overflow:hidden;z-index:900;container-type:inline-size;container-name:studio;--nv-bar-h:56px;--nv-status-h:40px;--nv-rail-w:196px;--nv-rail-collapsed-w:48px;--nv-sheet-min:588px;--nv-sheet-max:680px;--nv-focus-w:680px;--nv-drawer-w:420px;--nv-drawer-z:920;--nv-sheet-gap:22px}',
      // UX-015（批注①）：标题栏加高放大——高 30→38px、内边距 10→14px、标题 12→14px、
      // 徽标 10→13px（line-height 18px）、«折叠钮 20→24px、栏内边距随之增大；
      // UX-055①：创作台书名 14→20px/600 + letter-spacing -.015em（字阶第一级；截断 ellipsis 兜底）
      '.nv-bar{flex:none;position:relative;display:flex;align-items:center;gap:10px;height:var(--nv-bar-h);padding:0 14px 0 12px;box-sizing:border-box;border-bottom:1px solid var(--nv-rule);background:var(--nv-paper)}',
      '.nv-bar-title{flex:0 1 auto;min-width:0;max-width:300px;font-family:var(--nv-serif);font-size:var(--nv-fs-studio-16);font-weight:600;letter-spacing:.02em;color:var(--nv-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-badge{flex:none;font-size:var(--nv-fs-card);line-height:18px;padding:0 6px;border-radius:8px;background:var(--nv-surface,rgba(255,255,255,.06));color:var(--nv-fg-muted,#61666b);max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      // UX-015（批注①）：栏内 « 折叠钮随栏放大（作用域限定，全局 .nv-mini 20px 不动）
      '.nv-bar .nv-mini{width:24px;height:24px;font-size:14px;border-radius:6px}',
      // UX-022：滚动容器（.nv-scroll）滚动条默认隐藏（track/thumb 透明），
      // 容器 hover + thumb hover 才显——「拖动条默认隐藏、拖动/悬停才显示」；
      // overscroll-behavior:contain 防止滚离隔断（章节列/左窗/正文各滚各自的）
      '.nv-scroll{overscroll-behavior:contain}',
      '.nv-scroll::-webkit-scrollbar{width:8px;background:transparent}',
      '.nv-scroll::-webkit-scrollbar-thumb{background:transparent}',
      // UX-024：滚动条「滚动中显示、停止后自动隐藏」——thumb 仅在滚动事件驱动的
      // .nv-scl 显现、空闲 1.5s 撤除（用户实测调长）；拖动拇指（:active）时高亮；
      // UX-031：删除 :hover 悬停即显规则（用户只允许滚动时才显示——悬停显示且高亮会
      // 干扰边界拖区的抓取/视觉，滚动条命中区紧邻边界分割线）
      '.nv-scl::-webkit-scrollbar-thumb{background:var(--nv-border-strong,#3a4150)}',
      '.nv-scl::-webkit-scrollbar-thumb:active{background:var(--nv-accent,#4f8ef7)}',
      // 中窗页签
      '.nv-tabs{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 8px}',
      '.nv-tab{padding:3px 10px;border:1px solid var(--nv-border,#262b36);border-radius:6px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font:inherit;font-size:var(--nv-fs-base);cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-tab:hover{color:var(--nv-fg,#e6e8eb);background:var(--nv-surface-hover,rgba(255,255,255,.05))}',
      '.nv-tab[data-on=true]{border-color:var(--nv-accent,#4f8ef7);color:var(--nv-accent,#4f8ef7);background:var(--nv-surface-hover,rgba(255,255,255,.05))}',
      // 对话框（工作区 UX-005 / 绑定面板）
      '.nv-modal-backdrop{position:fixed;top:0;left:0;right:0;bottom:0;z-index:1000;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;padding:20px}',
      // UX-053：弹窗阴影双层（shadow-lv2 + 1px 深色描边层——Vercel shadow-as-border 暗色变体）
      '.nv-modal{width:480px;max-width:100%;max-height:85vh;overflow:auto;box-sizing:border-box;background:var(--nv-bg,#0b0e14);color:var(--nv-fg,#e6e8eb);border:1px solid var(--nv-border-strong,#3a4150);border-radius:12px;padding:14px;box-shadow:var(--nv-shadow,0 8px 24px rgba(0,0,0,.4)),0 0 0 1px rgba(0,0,0,.25);font-size:var(--nv-fs-card)}',
      '.nv-group{margin:6px 0;padding:4px 8px;border-left:2px solid var(--nv-accent,#4f8ef7);border-radius:4px;background:var(--nv-surface,rgba(255,255,255,.04));font-size:var(--nv-fs-base);font-weight:600;color:var(--nv-fg-muted,#9aa4b2)}',
      // UX-057③：绑定弹窗分组头可点击化（.nv-group 基底 + hover 提亮 + chevron 旋转过渡 + 右侧会话数）
      // R1 P2-1 原生 button 化：仅重置 UA 默认中 .nv-group 未声明的面——border 上/右/下用长手法
      // （保留 .nv-group 的 border-left accent 条）、text-align:left（UA 居中）、font-family:inherit
      // （UA 按钮字体栈；font 简写会反噬 .nv-group 的 12px/600 故不用）、width+box-sizing 对齐 .nv-ft-row 惯例
      '.nv-bgroup{display:flex;align-items:center;gap:4px;width:100%;box-sizing:border-box;text-align:left;font-family:inherit;cursor:pointer;user-select:none;border-top:none;border-right:none;border-bottom:none;transition:background-color .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-bgroup:hover{background:rgba(230,232,235,.04);background:color-mix(in srgb,var(--nv-fg,#e6e8eb) 4%,transparent)}',
      '.nv-bgroup-glyph{display:inline-flex;align-items:center;transition:transform .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-bgroup-count{margin-left:auto;flex:none;font-weight:400;color:var(--nv-fg-muted,#61666b)}',
      '.nv-srow{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;padding:5px 8px;border:1px solid transparent;border-radius:6px;background:transparent;color:var(--nv-fg,#e6e8eb);font:inherit;font-size:var(--nv-fs-base);cursor:pointer;text-align:left;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-srow:hover{background:var(--nv-surface-hover,rgba(255,255,255,.05));border-color:var(--nv-border-strong,#3a4150)}',
      '.nv-srow-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-srow-sub{flex:none;font-size:var(--nv-fs-caption);color:var(--nv-fg-muted,#61666b);max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      // 工作台控制台（nv-console，zIndex 950：低于对话框 1000、高于分栏 900；覆盖内容区不遮侧栏）
      // CLEAN-007 F5（UX-012-R1）：**隐式前提固化**——`.nv-cmodal-backdrop`（全屏模态遮罩）是
      // `.nv-console` 的**直接子节点**（NvConsole 单返回：head/body/foot 与模态为同级子项）。其
      // `position:fixed` 后代的包含块 = 视口、且**不受本行 `overflow:hidden` 裁剪**——前提是
      // `.nv-console` 自身不引入 `transform` / `filter` / `contain` / `will-change`（任一者都会把
      // 包含块变成此盒 ⇒ 遮罩被裁剪并重锚到控制台盒，静默布局破裂，smoke 源码面断言无法察觉）。
      // 另：遮罩 `z-index:1000` 落在本盒 950 栈上下文内 ⇒ 天然让位于 `z-index:1000` 的 `.nv-modal`
      // （绑定面板/工作区对话框）——与 NvConsole 的 Esc 让位层级一致。
      // 改动本行前先读此注释；若确须引入上述属性，需同时把模态提升为 shell.overlay 级独立挂载点。
      // ── UX-064 书斋首页（墨纸/文学编辑体）──────────────────────────────────────────────
      // 结构契约（S1 复审 P0-2）：`.nv-home` = 网格容器，五个直接子节点
      // hero / quote / rule / shelf / deskline 依次落入 1/2/3/4 行；所有首页规则一律 `.nv-home` 前缀作用域，
      // 以压过 books 页面同/近名旧规则（旧 `.nv-hero` 等在源序更后、同特异性，不加前缀必被覆盖）。
      // DOM 类名对齐 mock：`.nv-home-hero.nv-hero` / `.nv-quote.nv-quote-card` / `.nv-home-shelf.nv-shelf` /
      // `.nv-shelf-card.nv-book-card` / `.nv-home-deskline`；内层沿用 mock 命名（nv-hero-title / nv-eyebrow …）。
      // 字号一律走 --nv-fs-home-* 令牌（smoke 的 px 字面白名单约束）。
      // 纸张底色只在 home 视图生效：`.nv-console[data-view="home"]`——书籍页保留原有深色宿主皮。
      '.nv-console[data-view="home"]{background:var(--nv-paper);color:var(--nv-ink)}',
      '.nv-cbody.nv-cbody-home{display:flex;flex-direction:column;min-height:0;padding:0}',
      '.nv-home{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:minmax(0,1fr) 384px;grid-template-rows:auto 1px auto 1fr;column-gap:32px;box-sizing:border-box;padding:30px 40px 22px;background:var(--nv-paper);color:var(--nv-ink)}',
      '.nv-home .nv-home-hero{grid-column:1;grid-row:1;min-width:0;display:flex;flex-direction:column;align-items:flex-start;margin:0 0 22px;padding:0;text-align:left;gap:0}',
      '.nv-home .nv-hero-left{display:flex;flex-direction:column;align-items:flex-start;min-width:0;max-width:620px}',
      '.nv-home .nv-quote-card{grid-column:2;grid-row:1;align-self:start}',
      '.nv-home .nv-home-rule{grid-column:1/-1;grid-row:2;height:0;margin:0;border:none;border-top:1px solid var(--nv-rule)}',
      '.nv-home .nv-home-shelf{grid-column:1/-1;grid-row:3;min-width:0;padding-top:18px}',
      '.nv-home .nv-home-deskline{grid-column:1/-1;grid-row:4;align-self:end;margin-top:auto}',
      // 加载 / 错误：整块居中（10.5/12px），不冒充空态、不闪骨架
      '.nv-home .nv-home-state{grid-column:1/-1;grid-row:1/-1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px 0;text-align:center;font-size:var(--nv-fs-home-15);line-height:1.8;color:var(--nv-ink-3)}',
      '.nv-home .nv-home-state-title{font-family:var(--nv-serif);font-size:var(--nv-fs-home-23);font-weight:600;letter-spacing:.01em;color:var(--nv-ink)}',
      '.nv-home .nv-home-state-msg{margin:0;font-size:var(--nv-fs-home-15);color:var(--nv-ink-3)}',
      // ── 英雄区：eyebrow / 书名 / 题材·类型·章数·字数·阶段 / 主次 CTA / 说明 ──
      '.nv-home .nv-eyebrow{display:flex;align-items:center;gap:9px;font-size:var(--nv-fs-home-12);letter-spacing:.16em;color:var(--nv-ink-3)}',
      '.nv-home .nv-tick{display:inline-block;width:2px;height:12px;background:var(--nv-cinnabar);flex:none}',
      '.nv-home .nv-eyebrow-sep{color:var(--nv-ink-4)}',
      '.nv-home .nv-hero-title{margin:14px 0 0;max-width:620px;font-family:var(--nv-serif);font-size:var(--nv-fs-home-25);line-height:1.24;font-weight:600;letter-spacing:.01em;color:var(--nv-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-home .nv-hero-title-comma{color:var(--nv-cinnabar)}',
      '.nv-home .nv-hero-meta{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px;margin-top:10px;font-size:var(--nv-fs-home-15);line-height:1.6;color:var(--nv-ink-3)}',
      '.nv-home .nv-home-meta-sep{color:var(--nv-ink-4)}',
      '.nv-home .nv-home-meta-lead{color:var(--nv-ink-3)}',
      '.nv-home .nv-hero-actions{display:flex;align-items:center;gap:18px;margin-top:24px;flex-wrap:wrap}',
      '.nv-home .nv-hero-note{margin:12px 0 0;font-size:var(--nv-fs-home-12);line-height:1.7;color:var(--nv-ink-4)}',
      '.nv-home .nv-home-note-err{display:flex;align-items:center;gap:8px;flex-wrap:wrap;color:var(--nv-cinnabar)}',
      // 唯一主 CTA = 墨底纸字（不是朱砂、更不是旧蓝 #4f8ef7）；次按钮 = 无水透明 + 箭头
      '.nv-home .nv-home-cta{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:var(--nv-ctl-lg,42px);padding:0 22px;box-sizing:border-box;border:1px solid var(--nv-ink);border-radius:var(--nv-r-home-4);background:var(--nv-ink);color:var(--nv-paper-2);font-family:var(--nv-sans);font-size:var(--nv-fs-home-17);font-weight:600;letter-spacing:.02em;cursor:pointer;transition:background-color .15s cubic-bezier(.4,0,.2,1),border-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-home .nv-home-cta:hover{background:var(--nv-ink-2);border-color:var(--nv-ink-2)}',
      '.nv-home .nv-home-cta[disabled]{opacity:.45;cursor:default}',
      '.nv-home .nv-home-cta-text{font-size:var(--nv-fs-home-17);font-weight:600}',
      '.nv-home .nv-hero-quiet{display:inline-flex;align-items:center;gap:8px;height:var(--nv-ctl-lg,42px);padding:0 2px;border:none;background:transparent;color:var(--nv-ink-2);font-family:var(--nv-sans);font-size:var(--nv-fs-home-16);cursor:pointer;transition:color .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-home .nv-hero-quiet:hover{color:var(--nv-cinnabar)}',
      '.nv-home .nv-home-retry{height:24px;padding:0 10px;border:1px solid var(--nv-rule-strong);border-radius:var(--nv-r-home-4);background:transparent;color:var(--nv-ink-2);font-family:var(--nv-sans);font-size:var(--nv-fs-home-15);cursor:pointer}',
      '.nv-home .nv-home-retry:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      // ── 引文卡（384×208，r2，左 2px 朱砂竖线，无阴影）：kicker / 一段 dim + <br> + 末段 / 虚线出处 ──
      '.nv-home .nv-quote-card{position:relative;display:flex;flex-direction:column;width:384px;min-height:208px;box-sizing:border-box;padding:24px 26px 18px;border:1px solid var(--nv-rule);border-radius:var(--nv-r-home-2);background:var(--nv-paper-2);color:var(--nv-ink)}',
      '.nv-home .nv-quote-card::before{content:"";position:absolute;left:0;top:24px;bottom:24px;width:2px;background:var(--nv-cinnabar);opacity:.55}',
      '.nv-home .nv-quote-kicker{display:flex;align-items:center;gap:7px;font-size:var(--nv-fs-home-10);letter-spacing:.18em;color:var(--nv-ink-4)}',
      '.nv-home .nv-quote-kicker-ico{flex:none;display:inline-flex;align-items:center;line-height:1;color:var(--nv-cinnabar)}',
      '.nv-home .nv-quote-text{flex:1;margin-top:12px;font-family:var(--nv-serif);font-size:var(--nv-fs-home-20);line-height:1.95;letter-spacing:.01em;color:var(--nv-ink)}',
      '.nv-home .nv-quote-dim{color:var(--nv-ink-3)}',
      '.nv-home .nv-quote-state{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0;font-family:var(--nv-sans);font-size:var(--nv-fs-home-15);line-height:1.8;color:var(--nv-ink-4)}',
      '.nv-home .nv-quote-state-err{color:var(--nv-cinnabar)}',
      '.nv-home .nv-quote-foot{margin-top:auto;padding-top:12px;border-top:1px dashed var(--nv-rule)}',
      '.nv-home .nv-quote-source{font-size:var(--nv-fs-home-11);letter-spacing:.06em;color:var(--nv-ink-3)}',
      // ── 书架：标题 21px + 计数 11px + 最近编辑/全部书籍（10.5px）+ 卡片行（真实书 ≤6 本 + 新建磁贴）──
      '.nv-home .nv-shelf-head{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}',
      '.nv-home .nv-shelf-title{margin:0;font-family:var(--nv-serif);font-size:var(--nv-fs-home-23);font-weight:600;letter-spacing:.06em;color:var(--nv-ink)}',
      '.nv-home .nv-shelf-count{margin-left:10px;font-family:var(--nv-sans);font-size:var(--nv-fs-home-13);font-weight:400;letter-spacing:.04em;color:var(--nv-ink-4)}',
      '.nv-home .nv-shelf-tools{display:flex;align-items:center;gap:16px;font-size:var(--nv-fs-home-12);color:var(--nv-ink-4)}',
      '.nv-home .nv-shelf-sort{letter-spacing:.06em}',
      '.nv-home .nv-shelf-all{padding:0;border:none;background:transparent;color:var(--nv-ink-4);font-family:var(--nv-sans);font-size:var(--nv-fs-home-12);letter-spacing:.06em;cursor:pointer}',
      '.nv-home .nv-shelf-all:hover{color:var(--nv-cinnabar)}',
      '.nv-home .nv-shelf-row{display:grid;grid-template-columns:repeat(auto-fill,190px);gap:24px;align-content:start;margin-top:16px}',
      '.nv-home .nv-shelf-card{display:flex;flex-direction:column;align-items:flex-start;gap:10px;width:190px;padding:0;border:none;background:transparent;color:var(--nv-ink);text-align:left;cursor:pointer;transition:transform .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-home .nv-shelf-card:hover{transform:translateY(-3px)}',
      '.nv-home .nv-shelf-card:hover .nv-cover{box-shadow:0 10px 24px rgba(33,29,24,.12)}',
      // 封面 190×274：内框 8 / 题材 8.5px / 竖排书名 20px / 首字印章 24 / 章数 9px / 在读书签
      '.nv-home .nv-cover{position:relative;display:block;width:190px;height:274px;box-sizing:border-box;overflow:hidden;border-radius:var(--nv-r-home-2);background:var(--cover-bg,var(--nv-paper-3));box-shadow:0 1px 2px rgba(33,29,24,.10),0 18px 30px -22px rgba(33,29,24,.38);transition:box-shadow .15s cubic-bezier(.4,0,.2,1)}.nv-home .nv-cover::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(155deg,rgba(246,238,225,.07),rgba(246,238,225,0) 38%,rgba(0,0,0,.14))}',
      '.nv-home .nv-cover-frame{position:absolute;inset:8px;border:1px solid rgba(242,235,221,.2);border-radius:1px;pointer-events:none}',
      '.nv-home .nv-cover-genre{position:absolute;top:21px;left:18px;right:auto;font-size:var(--nv-fs-home-8);letter-spacing:.2em;color:rgba(242,235,221,.64);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-home .nv-cover-title{position:absolute;top:21px;right:18px;left:auto;transform:none;height:214px;width:2.1em;max-width:2.1em;writing-mode:vertical-rl;text-orientation:upright;font-family:var(--nv-serif);font-size:var(--nv-fs-home-22);line-height:1.5;letter-spacing:.1em;font-weight:600;color:#f6eee1}',
      '.nv-home .nv-cover-seal{position:absolute;right:15px;bottom:15px;display:flex;align-items:center;justify-content:center;width:24px;height:24px;box-sizing:border-box;border-radius:var(--nv-r-home-2);background:#f6eee1;color:#8e2f22;font-family:var(--nv-serif);font-size:var(--nv-fs-home-17);font-weight:600;line-height:1;transform:rotate(-2deg)}',
      '.nv-home .nv-cover-no{position:absolute;left:18px;bottom:18px;font-size:var(--nv-fs-home-9);letter-spacing:.14em;color:rgba(242,235,221,.55)}',
      '.nv-home .nv-bookmark{position:absolute;top:0;left:64%;right:auto;width:8px;height:32px;background:var(--nv-cinnabar);clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)}',
      '.nv-home .nv-cover[data-tone="0"]{--cover-bg:var(--nv-cover-0)}',
      '.nv-home .nv-cover[data-tone="1"]{--cover-bg:var(--nv-cover-1)}',
      '.nv-home .nv-cover[data-tone="2"]{--cover-bg:var(--nv-cover-2)}',
      '.nv-home .nv-cover[data-tone="3"]{--cover-bg:var(--nv-cover-3)}',
      '.nv-home .nv-cover[data-tone="4"]{--cover-bg:var(--nv-cover-4)}',
      '.nv-home .nv-cover[data-tone="5"]{--cover-bg:var(--nv-cover-5)}',
      '.nv-home .nv-book-caption{display:flex;align-items:center;justify-content:space-between;gap:8px;width:190px;font-size:var(--nv-fs-home-11);letter-spacing:.04em;color:var(--nv-ink-3)}',
      '.nv-home .nv-book-stat{font-variant-numeric:tabular-nums}',
      '.nv-home .nv-book-now{flex:none;letter-spacing:.06em}.nv-home .nv-book-now[data-on="true"]{color:var(--nv-cinnabar);display:inline-flex;align-items:center;gap:4px}',
      '.nv-home .nv-book-now-dot{display:inline-block;width:4px;height:4px;margin-right:5px;border-radius:50%;background:var(--nv-cinnabar);vertical-align:middle}',
      '.nv-home .nv-shelf-add{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:190px;height:274px;box-sizing:border-box;border:1px dashed var(--nv-rule-strong);border-radius:var(--nv-r-home-2);background:transparent;color:var(--nv-ink-3);font-family:var(--nv-sans);cursor:pointer;transition:border-color .18s cubic-bezier(.4,0,.2,1),background-color .18s cubic-bezier(.4,0,.2,1),color .18s cubic-bezier(.4,0,.2,1)}',
      '.nv-home .nv-shelf-add:hover{border-color:var(--nv-cinnabar);background:var(--nv-paper-2);color:var(--nv-cinnabar)}',
      '.nv-home .nv-shelf-add-t{font-size:var(--nv-fs-home-15);letter-spacing:.04em}',
      '.nv-home .nv-shelf-add-d{font-size:var(--nv-fs-home-10);letter-spacing:.02em;color:var(--nv-ink-4)}',
      // ── 书案线：贴底、细上规、真实待办/请求/阶段 + 右侧保存时间 ──
      '.nv-home .nv-home-deskline{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:auto;padding-top:15px;border-top:1px solid var(--nv-rule);font-size:var(--nv-fs-home-12);letter-spacing:.04em;color:var(--nv-ink-3)}',
      '.nv-home .nv-deskline-label{font-size:var(--nv-fs-home-10);letter-spacing:.16em;color:var(--nv-ink-4)}',
      '.nv-home .nv-deskline-sep{color:var(--nv-ink-4);opacity:.6}',
      '.nv-home .nv-deskline-stage{color:var(--nv-ink-3)}',
      '.nv-home .nv-deskline-right{margin-left:auto;font-variant-numeric:tabular-nums;color:var(--nv-ink-4)}',
      '.nv-home .nv-stage{display:inline-flex;align-items:center;gap:6px;color:var(--nv-ink-3)}',
      '.nv-home .nv-stage-dot{display:inline-block;flex:none;width:6px;height:6px;border-radius:50%;background:var(--nv-ink-4)}',
      '.nv-home .nv-stage-dot[data-tone="warn"]{background:var(--nv-home-warn)}',
      '.nv-home .nv-stage-dot[data-tone="ok"]{background:var(--nv-home-ok)}',
      // ── 空态：从第一本书开始。（38px）/ 三步卡 / 三本幽灵书 + 空提示 ──
      '.nv-home .nv-empty-hero .nv-hero-title{font-size:var(--nv-fs-home-26);line-height:1.2;white-space:normal;max-width:620px}',
      '.nv-home .nv-empty-hero .nv-hero-meta{margin-top:12px}',
      '.nv-home .nv-empty-hero .nv-hero-note{max-width:520px}',
      '.nv-home .nv-empty-quote{grid-column:2;grid-row:1;align-self:start;width:384px;flex:none;min-height:208px;padding:22px 24px;box-sizing:border-box;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:22px;overflow:hidden}.nv-home .nv-empty-quote::before{display:none}',
      '.nv-home .nv-empty-cover{flex:none;display:flex;align-items:center;justify-content:center;width:92px;height:132px;box-sizing:border-box;border:1px dashed var(--nv-rule-strong);border-radius:var(--nv-r-home-2);background:color-mix(in srgb,var(--nv-paper-3) 55%,transparent);color:var(--nv-ink-4);font-family:var(--nv-serif);font-size:var(--nv-fs-home-18);line-height:1.5;letter-spacing:.26em;text-indent:.26em;writing-mode:vertical-rl;text-orientation:upright}',
      '.nv-home .nv-empty-steps{min-width:0}.nv-home .nv-empty-steps-title{font-family:var(--nv-serif);font-size:var(--nv-fs-home-18);font-weight:600;letter-spacing:.02em;color:var(--nv-ink)}',
      '.nv-home .nv-empty-steps-list{list-style:none;counter-reset:nvstep;margin:12px 0 0;padding:0;display:flex;flex-direction:column;gap:7px}.nv-home .nv-empty-steps-list li{counter-increment:nvstep;display:flex;align-items:center;gap:8px;font-family:var(--nv-sans);font-size:var(--nv-fs-home-12);line-height:1.7;color:var(--nv-ink-3)}.nv-home .nv-empty-steps-list li::before{content:counter(nvstep);flex:none;display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;box-sizing:border-box;border:1px solid var(--nv-rule-strong);border-radius:50%;font-size:var(--nv-fs-home-8);color:var(--nv-ink-3)}',
      '.nv-home .nv-empty-shelf{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;gap:56px;min-height:340px;box-sizing:border-box;margin-top:10px;padding:0 0 16px;border:0;background:transparent}',
      '.nv-home .nv-empty-shelf-ghosts{position:relative;display:flex;align-items:flex-end;justify-content:center;flex-wrap:wrap;gap:14px}.nv-home .nv-empty-shelf-ghosts::after{content:"";position:absolute;left:-18px;right:-18px;bottom:-1px;height:1px;background:var(--nv-rule-strong);opacity:.5}',
      '.nv-home .nv-ghost{position:relative;display:flex;align-items:center;justify-content:flex-start;width:86px;height:124px;box-sizing:border-box;padding-left:15px;border:1px solid var(--nv-rule);border-radius:var(--nv-r-home-2);background:var(--nv-paper-2);opacity:.72}.nv-home .nv-ghost::before{content:"";display:block;width:1px;height:42px;background:var(--nv-rule-strong);opacity:.75}',
      '.nv-home .nv-empty-shelf-text{display:flex;flex-direction:column;align-items:flex-start;max-width:300px;text-align:left}',
      '.nv-home .nv-empty-shelf-t{font-family:var(--nv-serif);font-size:var(--nv-fs-home-20);font-weight:600;letter-spacing:.02em;color:var(--nv-ink)}',
      '.nv-home .nv-empty-shelf-d{margin-top:8px;font-size:var(--nv-fs-home-13);line-height:1.9;color:var(--nv-ink-3)}',
      // ── 顶栏（64px，仅首页）：书斋印 + 品牌字 + 副题 + 工作区切换 ｜ 搜索 + 新建书 + 设置 + 关闭 ──
      '.nv-topbar{flex:none;display:flex;align-items:center;gap:24px;height:64px;padding:0 32px;box-sizing:border-box;border-bottom:1px solid var(--nv-rule);background:var(--nv-paper);color:var(--nv-ink)}',
      '.nv-brand{display:flex;align-items:center;gap:10px;min-width:0}',
      '.nv-seal{display:inline-flex;align-items:center;justify-content:center;border-radius:var(--nv-r-home-2);background:var(--nv-seal);color:var(--nv-paper-3);font-family:var(--nv-serif);font-weight:600;line-height:1}',
      '.nv-brand-seal{width:28px;height:28px;font-size:var(--nv-fs-home-19);transform:rotate(-1.5deg)}',
      '.nv-brand-word{font-family:var(--nv-serif);font-size:var(--nv-fs-home-23);font-weight:600;letter-spacing:.16em;color:var(--nv-ink);white-space:nowrap}',
      '.nv-brand-sub{font-size:var(--nv-fs-home-11);letter-spacing:.1em;color:var(--nv-ink-4);padding-left:12px;margin-left:2px;border-left:1px solid var(--nv-rule);white-space:nowrap}',
      '.nv-wsswitch{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 9px;box-sizing:border-box;max-width:170px;min-width:0;border:1px solid transparent;border-radius:var(--nv-r-home-4);background:transparent;color:var(--nv-ink-2);font-family:var(--nv-sans);font-size:var(--nv-fs-home-14);cursor:pointer}',
      '.nv-wsswitch:hover{border-color:var(--nv-rule);background:var(--nv-paper-2)}',
      '.nv-ws-label{flex:none;color:var(--nv-ink-3);font-size:var(--nv-fs-home-14)}',
      '.nv-ws-path{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--nv-mono);font-size:var(--nv-fs-home-12);color:var(--nv-ink-4)}',
      '.nv-topbar-right{margin-left:auto;display:flex;align-items:center;gap:8px;min-width:0}',
      '.nv-tsearch{position:relative;display:inline-flex;align-items:center;gap:7px;width:236px;height:32px;padding:0 9px;box-sizing:border-box;border:1px solid var(--nv-rule);border-radius:var(--nv-r-home-4);background:var(--nv-paper-2);color:var(--nv-ink-4)}',
      '.nv-tsearch:focus-within{border-color:var(--nv-cinnabar)}',
      '.nv-tsearch-input{flex:1;min-width:0;border:none;outline:none;background:transparent;color:var(--nv-ink);font:inherit;font-size:var(--nv-fs-home-15);line-height:30px}',
      '.nv-tsearch-input::placeholder{color:var(--nv-ink-4)}',
      '.nv-kbd{flex:none;font-size:var(--nv-fs-home-10);letter-spacing:.04em;color:var(--nv-ink-4)}',
      '.nv-tsearch-pop{position:absolute;top:calc(100% + 6px);right:0;left:0;z-index:6;display:flex;flex-direction:column;gap:2px;min-width:260px;padding:4px;box-sizing:border-box;border:1px solid var(--nv-rule);border-radius:var(--nv-r-home-4);background:var(--nv-paper-2);box-shadow:0 10px 28px rgba(33,29,24,.14)}',
      '.nv-tsearch-items{display:flex;flex-direction:column;gap:2px}',
      '.nv-tsearch-item{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:6px 8px;border:none;border-radius:var(--nv-r-home-4);background:transparent;color:var(--nv-ink);font-family:var(--nv-sans);text-align:left;cursor:pointer}',
      '.nv-tsearch-item[data-on="true"]{background:var(--nv-paper-3)}',
      '.nv-tsearch-item-title{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--nv-fs-home-15)}',
      '.nv-tsearch-item-sub{font-size:var(--nv-fs-home-11);color:var(--nv-ink-4)}',
      '.nv-tsearch-none,.nv-tsearch-pending{padding:10px 8px;font-size:var(--nv-fs-home-15);color:var(--nv-ink-4)}',
      '.nv-tghost{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;box-sizing:border-box;border:1px solid var(--nv-rule);border-radius:var(--nv-r-home-4);background:transparent;color:var(--nv-ink);font-family:var(--nv-sans);font-size:var(--nv-fs-home-16);cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-tghost:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      '.nv-topbar-div{flex:none;width:1px;height:20px;background:var(--nv-rule)}',
      '.nv-iconbtn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:none;border-radius:var(--nv-r-home-4);background:transparent;color:var(--nv-ink-3);cursor:pointer;transition:background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-iconbtn:hover{background:var(--nv-paper-2);color:var(--nv-ink)}',
      // 统一焦点环：纸面上朱砂 2px 外偏 2px（覆盖按钮/输入/卡片）——一处定义，全局一致
      '.nv-home :focus-visible,.nv-topbar :focus-visible{outline:2px solid var(--nv-cinnabar);outline-offset:2px}',
      // ── 响应式：<1100 引文卡落到英雄区下方；<900 顶栏收窄；<760 隐藏次要信息（不出现 880px 死宽）──
      '@media (max-width:1100px){.nv-home{grid-template-columns:minmax(0,1fr);grid-template-rows:auto auto 1px auto 1fr}.nv-home .nv-quote-card{grid-column:1;grid-row:2;width:100%;max-width:none;margin-top:18px}.nv-home .nv-home-rule{grid-row:3}.nv-home .nv-home-shelf{grid-row:4}.nv-home .nv-home-deskline{grid-row:5}}',
      '@media (max-width:900px){.nv-topbar{padding:0 20px;gap:16px}.nv-home{padding:24px 24px 18px}.nv-tsearch{width:180px}}',
      '@media (max-width:760px){.nv-brand-sub,.nv-ws-path,.nv-kbd{display:none}.nv-tsearch{display:none}}',
      '@media (prefers-reduced-motion:reduce){.nv-home-cta,.nv-hero-quiet,.nv-tghost,.nv-iconbtn,.nv-shelf-card,.nv-shelf-add,.nv-cover{transition:none}.nv-home .nv-shelf-card:hover{transform:none}}',
      '.nv-console{position:fixed;display:flex;flex-direction:column;box-sizing:border-box;background:var(--nv-bg,#0b0e14);border-left:1px solid var(--nv-border,#262b36);z-index:950;overflow:hidden}',
      '.nv-console-head{flex:none;display:flex;align-items:center;gap:8px;padding:10px 16px;box-sizing:border-box;border-bottom:1px solid var(--nv-border,#262b36);background:var(--nv-surface,rgba(255,255,255,.03))}',
      // UX-009①：标题 = 📖 18px + 文字 16px/600；路径 13px；「切换/新建工作区…」accent 边框次填充紧邻路径右侧
      // （头部 gap 8px）；去掉弹性留白 headflex——✕ 经 margin-left:auto 保持最右（标题+路径+按钮左对齐组）
      // UX-055①：页面标题 16→20px/600 + letter-spacing -.015em（字阶第一级——V7 差距「全 UI 无 >16px」修复）
      '.nv-console-title{flex:none;display:inline-flex;align-items:center;gap:6px;font-size:' + TYPO.page + ';font-weight:600;letter-spacing:-.015em;color:var(--nv-fg,#e6e8eb);white-space:nowrap}',
      '.nv-console-title-ico{flex:none;display:inline-flex;align-items:center;font-size:18px;line-height:1;font-weight:400}',
      '.nv-console-ws{flex:0 1 auto;min-width:0;max-width:46%;font-size:var(--nv-fs-card);color:var(--nv-fg-muted,#9aa4b2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      // UX-010①：头部 ✕ = 菜单级醒目钮（28×28 有边框变体，覆盖裸 .nv-mini 20px 无边框基型；
      // 特异性 (0,2,0) 晚于基型生效，hover 变体 (0,3,0) 再压过基型 hover）；margin-left:auto 保持最右
      '.nv-console-head .nv-mini{margin-left:auto;box-sizing:border-box;width:28px;height:28px;padding:0;border:1px solid var(--nv-border-strong,#3a4150);border-radius:8px;background:var(--nv-surface,rgba(255,255,255,.05));color:var(--nv-fg-muted,#9aa4b2);font-size:16px;font-weight:600;line-height:1;cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-console-head .nv-mini:hover{border-color:var(--nv-accent,#4f8ef7);color:var(--nv-accent,#4f8ef7);background:var(--nv-surface-hover,rgba(255,255,255,.1))}',
      // 注意：变体必须用双类选择器（.nv-cbtn.nv-cbtn-ws）——单类与 .nv-cbtn 同特异性且源码序在前，
      // 其 font:inherit/border/background 简写会把 weight/accent 边/次填充整体覆盖回去
      // UX-053：硬编码 alpha 令牌化（先 rgba 兜底、后 color-mix——Chromium<111 回退）
      '.nv-cbtn.nv-cbtn-ws{border-color:var(--nv-accent,#4f8ef7);color:var(--nv-accent,#4f8ef7);font-weight:600;background:rgba(79,142,247,.12);background:color-mix(in srgb,var(--nv-accent,#4f8ef7) 12%,transparent);transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-cbtn.nv-cbtn-ws:hover{color:var(--nv-fg,#e6e8eb);background:rgba(79,142,247,.2);background:color-mix(in srgb,var(--nv-accent,#4f8ef7) 20%,transparent)}',
      '.nv-cbody{flex:1;min-height:0;overflow:auto;padding:16px}',
      '.nv-cinner{max-width:1200px;margin:0 auto;display:flex;flex-direction:column;gap:12px}',
      // 底部居中大药丸搜索行（UX-009③ 现代搜索引擎式：48px 高 + 999px 圆角 + bg-base 底 + 投影提容器感 +
      // focus accent 边 + 3px 光环 + 🔍 16px + 输入/占位 15px + width min(640px,100%) 居中）
      '.nv-cfoot{flex:none;display:flex;justify-content:center;padding:14px 24px 18px;box-sizing:border-box;border-top:1px solid var(--nv-border,#262b36);background:var(--nv-surface,rgba(255,255,255,.02))}',
      '.nv-csearch{display:flex;align-items:center;gap:10px;width:min(640px,100%);margin:0 auto;height:48px;box-sizing:border-box;padding:0 20px;border:1.5px solid var(--nv-border-strong,#3a4150);border-radius:999px;background:var(--nv-bg,#0b0e14);box-shadow:0 2px 10px rgba(0,0,0,.12);transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      // UX-053：搜索框焦点 = 统一双环软焦点变体（45%——低于卡片 60%；先 rgba 兜底后 color-mix）
      '.nv-csearch:focus-within{border-color:var(--nv-accent,#4f8ef7);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px rgba(79,142,247,.45);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px color-mix(in srgb,var(--nv-accent,#4f8ef7) 45%,transparent)}',
      '.nv-csearch-icon{flex:none;display:inline-flex;align-items:center;font-size:16px;line-height:1;color:var(--nv-fg-muted,#9aa4b2)}',
      '.nv-csearch input{flex:1;min-width:0;background:transparent;border:none;outline:none;color:var(--nv-fg,#e6e8eb);font:inherit;font-size:var(--nv-fs-body);line-height:22px}',
      '.nv-csearch input::placeholder{color:var(--nv-fg-muted,#61666b);font-size:var(--nv-fs-body)}',
      '.nv-csearch-clear{flex:none;display:flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:none;border-radius:50%;background:transparent;color:var(--nv-fg-subtle,#6e7683);font-size:var(--nv-fs-base);cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-csearch-clear:hover{color:var(--nv-fg,#e6e8eb);background:var(--nv-surface-hover,rgba(255,255,255,.06))}',
      '.nv-cfound{display:flex;flex-direction:column;gap:4px}',
      '.nv-cfound-title{font-size:var(--nv-fs-caption);font-weight:600;letter-spacing:.05em;color:var(--nv-fg-muted,#61666b);padding:0 2px}',
      // 工具行 = 排序控制（UX-008⑤，对照 dsh-wt_sortBtn：等分 pill，选中 accent 边+accent 字）+ 错误/操作提示
      // UX-009④：pill 11→12px；UX-010②：12→13px + padding 7px 14px + 两钮 gap 6→8px（选中态样式不变）
      '.nv-cactions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:-2px}',
      '.nv-csort{display:inline-flex;gap:8px}',
      '.nv-csortbtn{min-height:var(--nv-ctl-sm);display:flex;align-items:center;justify-content:center;padding:7px 14px;border:1px solid var(--nv-border,#262b36);border-radius:999px;background:var(--nv-surface,rgba(255,255,255,.02));color:var(--nv-fg-muted,#9aa4b2);font:inherit;font-size:var(--nv-fs-card);line-height:16px;cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-csortbtn:hover{color:var(--nv-fg,#e6e8eb);border-color:var(--nv-border-strong,#3a4150)}',
      // UX-053：选中态补 accent 8% 底（先 rgba 兜底后 color-mix）；UX-055⑥：选中态强化 font-weight 600
      '.nv-csortbtn[data-on=true]{border-color:var(--nv-accent,#4f8ef7);color:var(--nv-accent,#4f8ef7);font-weight:600;background:rgba(79,142,247,.08);background:color-mix(in srgb,var(--nv-accent,#4f8ef7) 8%,transparent)}',
      '.nv-caction-err{font-size:var(--nv-fs-caption);color:var(--nv-err-text)}',
      '.nv-caction-msg{font-size:var(--nv-fs-caption);color:var(--nv-fg-muted,#9aa4b2)}',
      // 小说卡片网格（UX-009②：minmax(320px,1fr)；UX-010③：gap 16→20px——1120px 控制台宽 − 2×20 gap 后 3 列仍 ≥320px；玻璃拟态 + hover 提亮 + 状态光效）
      '.nv-cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:20px;align-content:start}',
      // UX-010③：卡片 min-height 200→180px（与＋磁贴统一）、padding 16px、圆角 14px（玻璃拟态渐变保留）
      // UX-053（方向 B+A 点缀）：玻璃渐变收敛（峰值 .07→.05、阴影层 .05→.03、55% stop）、
      // 阴影 0 1px 6px .08 → 0 1px 3px .15（更"收"）、过渡统一标准曲线
      // UX-055③（DEC-021 修订版——白 alpha 硬编码清零）：卡片背景渐变白 alpha 写死 →
      // color-mix(label-primary 4%/7%, transparent) 渐变（前景令牌做 tint——暗主题自动浅、
      // 亮主题自动深、自定义主题自动跟随）；第一声明纯 fill（Chromium<111 回退），
      // 第二声明 color-mix 渐变（主路径）。阴影保持 rgba(0,0,0)（阴影语义，非表面 tint）。
      '.nv-ccard{position:relative;display:flex;flex-direction:column;gap:var(--nv-sp-2);box-sizing:border-box;padding:16px;border:1px solid var(--nv-border-strong);border-left:3px solid var(--nv-border-strong);border-radius:var(--nv-r-xl);background:var(--nv-surface);box-shadow:none;cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1);overflow:hidden}',
      // UX-061 阶段 2（方向 B）：hover 只提边框（去位移/光晕/底色变化——可感知性 = 边框或前景变化）
      '.nv-ccard:hover{border-color:var(--nv-accent);border-left-color:var(--nv-accent)}',
      // UX-053：卡片焦点 = 统一双环（2px bg 缓冲 + 4px accent@60%——先 rgba 兜底后 color-mix）
      '.nv-ccard[data-focus=true]{border-color:var(--nv-accent,#4f8ef7);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px rgba(79,142,247,.6);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px color-mix(in srgb,var(--nv-accent,#4f8ef7) 60%,transparent)}',
      // UX-053（光效收敛——整卡彩色边框+22px 辉光 → 中性边框 + 顶部 2px 状态条 + 既有状态点）：
      // 顶部条 = inset 0 2px，状态色 70%（先 rgba 兜底后 color-mix）；扫光动画已删除
      '.nv-ccard[data-glow=need]{border-color:var(--nv-border-strong,#3a4150);box-shadow:inset 0 2px 0 0 rgba(210,153,34,.7);box-shadow:inset 0 2px 0 0 color-mix(in srgb,var(--nv-warn,#d29922) 70%,transparent)}',
      '.nv-ccard[data-glow=done]{border-color:var(--nv-border-strong,#3a4150);box-shadow:inset 0 2px 0 0 rgba(63,185,80,.7);box-shadow:inset 0 2px 0 0 color-mix(in srgb,var(--nv-ok,#3fb950) 70%,transparent)}',
      '.nv-ccard[data-glow=busy]{border-color:var(--nv-border-strong,#3a4150);box-shadow:inset 0 2px 0 0 rgba(79,142,247,.7);box-shadow:inset 0 2px 0 0 color-mix(in srgb,var(--nv-accent,#4f8ef7) 70%,transparent)}',
      // 拖拽视觉（UX-008⑤）：拖动中卡片半透明 / 落点 accent 虚线框
      '.nv-ccard[data-dragging=true]{opacity:.45}',
      '.nv-ccard[data-dragover=true]{outline:1.5px dashed var(--nv-accent,#4f8ef7);outline-offset:3px}',
      '.nv-ccard-head{display:flex;align-items:center;gap:8px;min-width:0}',
      // UX-055②：monogram 首字色块——40×40 圆角方块（radius 10），accent 令牌 14% 派生底
      // （先 rgba 兜底后 color-mix；主题无关——前景 accent 做 tint），内 18px/600 accent 字
      // UX-061 阶段 2（方向 B）：monogram 色块样式已删——书卡改用左侧 3px 书脊线（彩色块清零）
      // UX-055②：标题区与数据区 1px 分隔线（label-primary 8% 派生——先 rgba 兜底后 color-mix）
      '.nv-ccard-sep{flex:none;height:1px;margin:10px 0;background:rgba(230,232,235,.08);background:color-mix(in srgb,var(--nv-fg,#e6e8eb) 8%,transparent)}',
      // UX-055①：书卡标题 16→17px/600（字阶第二级）
      '.nv-ccard-name{flex:1;min-width:0;font-size:' + TYPO.cardTitle + ';font-weight:600;color:var(--nv-fg,#e6e8eb);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      // UX-053：徽标 pill 化（radius 8→999 + 字重 500 + letter-spacing .02em——徽章感）
      '.nv-ccard-badge{flex:none;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--nv-fs-base);line-height:16px;padding:0 7px;border-radius:999px;background:var(--nv-surface,rgba(255,255,255,.06));color:var(--nv-fg-muted,#61666b);font-weight:500;letter-spacing:.02em}',
      // UX-055②：数据 chips 行——章/字/信号独立 chip（label-primary 6%/9% 派生；tabular-nums）
      '.nv-ccard-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}',
      '.nv-ccard-chip{flex:none;display:inline-flex;align-items:center;padding:2px 8px;border-radius:6px;box-sizing:border-box;background:rgba(230,232,235,.06);background:color-mix(in srgb,var(--nv-fg,#e6e8eb) 6%,transparent);border:1px solid rgba(230,232,235,.09);border:1px solid color-mix(in srgb,var(--nv-fg,#e6e8eb) 9%,transparent);font-size:var(--nv-fs-base);font-weight:500;line-height:16px;color:var(--nv-fg-muted,#9aa4b2);white-space:nowrap;font-variant-numeric:tabular-nums}',
      // UX-055①：状态行 = 底部状态带（meta 级 11px；绑定点 + 更新时间 muted）
      '.nv-ccard-status{display:flex;align-items:center;gap:6px;min-width:0;font-size:' + TYPO.meta + ';color:var(--nv-fg-muted,#61666b);letter-spacing:.02em}',
      '.nv-ccard-data{font-size:var(--nv-fs-card);line-height:1.6;color:var(--nv-fg-muted,#61666b);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}',
      // UX-055①：meta/次要信息 12→11px（muted tertiary + letter-spacing .02em + tabular-nums 日期）
      '.nv-cmeta{flex:1;min-width:0;font-size:' + TYPO.meta + ';line-height:1.6;color:var(--nv-fg-muted,#61666b);letter-spacing:.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-variant-numeric:tabular-nums}',
      // UX-008④：卡操作收敛为右下角 22×22 图标钮（hover title 提示；stopPropagation）；
      // UX-011：第二个 🗑 删除钮（danger hover 变体，与 🔗 平级）；
      // UX-013（批注②.4）：➤ 启动钮已删，操作行仅 🔗/🗑
      '.nv-ccard-actions{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:auto;padding-top:4px}',
      '.nv-cico{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:1px solid var(--nv-border,#262b36);border-radius:6px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font:inherit;font-size:13px;line-height:1;cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-cico:hover{color:var(--nv-fg,#e6e8eb);border-color:var(--nv-border-strong,#3a4150);background:var(--nv-surface-hover,rgba(255,255,255,.06))}',
      '.nv-cico-del:hover{color:var(--nv-err-text);border-color:var(--nv-err)}',
      // 展开全部/折叠行（UX-008⑤：磁贴前一行，11px tertiary 链接式，跨全部列居中）
      '.nv-cfold{min-height:var(--nv-ctl-sm);grid-column:1 / -1;justify-self:center;padding:2px 10px;border:none;background:transparent;color:var(--nv-fg-muted,#61666b);font:inherit;font-size:var(--nv-fs-caption);line-height:18px;cursor:pointer;text-decoration:underline;text-underline-offset:3px;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-cfold:hover{color:var(--nv-fg-muted,#9aa4b2)}',
      // ＋ 新建虚线磁贴（UX-008③ 起；UX-010③ 与卡片统一尺寸）
      // UX-055③ 精修（DEC-021——白 alpha 清零）：accent 虚线 → label-primary 15% 派生虚线
      // （先 rgba 兜底后 color-mix），图标 26→20px muted，hover = label-primary 4% 底；
      // 原 accent 底/brightness 撤除（图标已 muted，提亮无对象）；轻缩放保留
      '.nv-cplus{display:flex;align-items:center;justify-content:center;min-height:180px;box-sizing:border-box;border:1.5px dashed rgba(230,232,235,.15);border:1.5px dashed color-mix(in srgb,var(--nv-fg,#e6e8eb) 15%,transparent);border-radius:14px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font:inherit;cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1),transform .15s cubic-bezier(.4,0,.2,1)}',
      // UX-055③：hover = label-primary 4% 底（先 rgba 兜底后 color-mix）+ 边提亮 border-l2 + 轻缩放
      '.nv-cplus:hover{background:rgba(230,232,235,.04);background:color-mix(in srgb,var(--nv-fg,#e6e8eb) 4%,transparent);border-color:var(--nv-border-strong,#3a4150);transform:scale(1.02)}',
      '.nv-cplus-icon{font-size:20px;line-height:1;font-weight:600;color:var(--nv-fg-muted,#9aa4b2)}',
      // 绑定双圆（对照 dsh-worktable 对话绑定钮：○○ 空心未绑定 / ●● 实心已绑定；busy=accent 蓝双闪 / need=黄 / done=绿 / stale=红空心）
      '.nv-cdot{position:relative;display:inline-flex;flex:none;width:17px;height:7px}',
      '.nv-cdot::before,.nv-cdot::after{content:"";position:absolute;top:50%;margin-top:-3px;width:6px;height:6px;border-radius:50%;box-sizing:border-box;border:1.2px solid var(--nv-fg-subtle,#6e7683);background:transparent}',
      '.nv-cdot::before{left:0}',
      '.nv-cdot::after{left:10px}',
      '.nv-cdot[data-bound=idle]{color:var(--nv-fg,#e6e8eb)}',
      '.nv-cdot[data-bound=idle]::before,.nv-cdot[data-bound=idle]::after{background:currentColor;border-color:currentColor}',
      '.nv-cdot[data-bound=busy]{color:var(--nv-accent,#4f8ef7)}',
      '.nv-cdot[data-bound=busy]::before{background:currentColor;border-color:currentColor}',
      '.nv-cdot[data-bound=busy]::after{background:currentColor;border-color:currentColor}',
      '.nv-cdot[data-bound=need]{color:var(--nv-warn)}',
      '.nv-cdot[data-bound=need]::before,.nv-cdot[data-bound=need]::after{background:currentColor;border-color:currentColor;filter:drop-shadow(0 0 3px currentColor)}',
      '.nv-cdot[data-bound=done]{color:var(--nv-ok)}',
      '.nv-cdot[data-bound=done]::before,.nv-cdot[data-bound=done]::after{background:currentColor;border-color:currentColor;filter:drop-shadow(0 0 3px currentColor)}',
      '.nv-cdot[data-bound=stale]{color:var(--nv-err)}',
      '.nv-cdot[data-bound=stale]::before,.nv-cdot[data-bound=stale]::after{border-color:currentColor}',
      // UX-061 阶段 2（方向 B）：循环 keyframes 已删（busy 用静态点 + 文案进度；见 §2.2 动效条款）
      // 新建小说居中模态（UX-012：全屏遮罩 rgba(0,0,0,.45) 点击关（busy 禁关）+
      // 居中卡片 min(520px,100%)/maxHeight 85vh/radius 14px——几何复用 WorkspaceDialog 视觉模式）
      '.nv-cmodal-backdrop{position:fixed;top:0;left:0;right:0;bottom:0;z-index:1000;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;padding:20px}',
      '.nv-cmodal{width:min(520px,100%);max-height:85vh;overflow:auto;box-sizing:border-box;display:flex;flex-direction:column;gap:10px;padding:18px 20px;border:1px solid var(--nv-border-strong,#3a4150);border-radius:14px;background:var(--nv-surface-raised,var(--nv-bg,#0b0e14));color:var(--nv-fg,#e6e8eb);box-shadow:var(--nv-shadow,0 8px 24px rgba(0,0,0,.4)),0 0 0 1px rgba(0,0,0,.25);font-size:var(--nv-fs-card)}',
      '.nv-cmodal-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
      '.nv-cmodal-title{font-size:var(--nv-fs-body);font-weight:600;color:var(--nv-fg,#e6e8eb)}',
      '.nv-cmodal .nv-cinput{padding:5px 10px;font-size:var(--nv-fs-card)}',
      '.nv-cinput{box-sizing:border-box;min-height:var(--nv-ctl-md);padding:5px 8px;border:1px solid var(--nv-border,#262b36);border-radius:6px;background:var(--nv-surface,rgba(255,255,255,.03));color:var(--nv-fg,#e6e8eb);font:inherit;font-size:var(--nv-fs-base);outline:none;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      // UX-053：输入焦点 = 统一双环（2px bg 缓冲 + 4px accent@60%——先 rgba 兜底后 color-mix）
      '.nv-cinput:focus{border-color:var(--nv-accent,#4f8ef7);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px rgba(79,142,247,.6);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px color-mix(in srgb,var(--nv-accent,#4f8ef7) 60%,transparent)}',
      '.nv-cbtns{display:flex;gap:6px;flex-wrap:wrap}',
      '.nv-cbtn-accent{min-height:var(--nv-ctl-sm);padding:5px 10px;border:none;border-radius:6px;background:var(--nv-accent,#4f8ef7);color:var(--nv-on-accent,#fff);font:inherit;font-size:var(--nv-fs-base);cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      // UX-053：hover 提亮由 filter brightness 改为 color-mix 88% black 底色——先 rgba 兜底后 color-mix
      // 双声明（Chromium<111 回退为 90% accent 近似，不丢失 hover 反馈）
      '.nv-cbtn-accent:hover{background:rgba(79,142,247,.9);background:color-mix(in srgb,var(--nv-accent,#4f8ef7) 88%,black)}',
      '.nv-cbtn{min-height:var(--nv-ctl-sm);padding:5px 10px;border:1px solid var(--nv-border,#262b36);border-radius:6px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font:inherit;font-size:var(--nv-fs-base);cursor:pointer;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-cbtn:hover{color:var(--nv-fg,#e6e8eb);border-color:var(--nv-border-strong,#3a4150)}',
      '.nv-cbtn:disabled,.nv-cbtn-accent:disabled{opacity:.55;cursor:default}',
      '.nv-cform-err{font-size:var(--nv-fs-caption);color:var(--nv-err-text);word-break:break-all}',
      // ── UX-059：创作台下半区左侧工作流控制面板（数据/发布/请求工作台右移收窄）──
      // 主按钮（.nv-wfctl-btn + data-mode 形态切换）：运行中=⏹ 停止（danger 实底）/ 空闲=▶ 开始·继续（accent 实底）
      '.nv-wfctl-btn{min-height:var(--nv-ctl-sm);flex:none;width:100%;justify-content:center;box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;padding:5px 14px;border:none;border-radius:6px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font:inherit;font-size:var(--nv-fs-base);font-weight:600;line-height:18px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-wfctl-btn[data-mode=go]{background:var(--nv-accent,#4f8ef7);color:var(--nv-on-accent,#fff)}',
      // UX-053：hover 提亮 color-mix 88% black——先 rgba 兜底后 color-mix 双声明（Chromium<111 回退 90% accent）
      '.nv-wfctl-btn[data-mode=go]:hover{background:rgba(79,142,247,.9);background:color-mix(in srgb,var(--nv-accent,#4f8ef7) 88%,black)}',
      '.nv-wfctl-btn[data-mode=stop]{background:var(--nv-err,#e5484d);color:var(--nv-on-accent,#fff)}',
      '.nv-wfctl-btn[data-mode=stop]:hover{background:rgba(229,72,77,.9);background:color-mix(in srgb,var(--nv-err,#e5484d) 88%,black)}',
      '.nv-wfctl-btn:disabled{opacity:.55;cursor:default}',
      // UX-061 1b：工作流状态行四态 chip（内联样式 → 类规则；尺度令牌 --nv-*）
      '.nv-wfchip{display:inline-flex;align-items:center;gap:var(--nv-sp-1);font-size:var(--nv-fs-base);line-height:var(--nv-lh-tight)}',
      '.nv-wfchip[data-tone=muted]{color:var(--nv-fg-muted)}',
      '.nv-wfchip[data-tone=running]{color:var(--nv-accent)}',
      '.nv-wfchip[data-tone=err]{color:var(--nv-err-text)}',
      // UX-061 1b P2-5：data-tone=ok 无消费者，死规则已移除（行数不变，避免契约锚点漂移）
      // 次按钮（「压缩上下文」/「绑定新会话」）：描边常量视觉（border l1 / 透明底 / text2，hover accent 边+字）
      '.nv-wfctl-btn2{min-height:var(--nv-ctl-sm);flex:none;width:100%;justify-content:center;box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border:1px solid var(--nv-border,#262b36);border-radius:6px;background:transparent;color:var(--nv-fg-muted,#9aa4b2);font:inherit;font-size:var(--nv-fs-base);font-weight:500;line-height:18px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-wfctl-btn2:hover{border-color:var(--nv-accent,#4f8ef7);color:var(--nv-accent,#4f8ef7)}',
      '.nv-wfctl-btn2:disabled{opacity:.55;cursor:default}',
      // UX-014⑥：标题栏 ⇄/✕ 醒目化——28×28 带边框变体（尺寸/边框/圆角/hover 与管理台
      // 头部 ✕ .nv-console-head .nv-mini 同型，font 16px/600；UX-015（批注①）：28×28→32×32、16→18px
      '.nv-bar-ctl{flex:none;display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:32px;height:32px;padding:0;border:1px solid transparent;border-radius:4px;background:transparent;color:var(--nv-ink-2);line-height:1;cursor:pointer;transition:border-color .18s cubic-bezier(.4,0,.2,1),background-color .18s cubic-bezier(.4,0,.2,1),color .18s cubic-bezier(.4,0,.2,1),box-shadow .18s cubic-bezier(.4,0,.2,1)}',
      '.nv-bar-ctl:hover{border-color:var(--nv-rule);color:var(--nv-ink);background:var(--nv-paper-3)}',
      '.nv-bar-note{flex:0 1 auto;min-width:0;max-width:46%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-bar-banner{display:flex;align-items:center;gap:8px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3);white-space:nowrap}',
      '.nv-bar-banner-stat{font-variant-numeric:tabular-nums}',
      '.nv-bar-note[data-kind=ok]{color:var(--nv-ok-text)}',
      '.nv-bar-note[data-kind=err]{color:var(--nv-err-text)}',
      // ── UX-060：长告警流式可读面（标题栏下一行；in-flow，非浮层）────────────────
      // 与 .nv-bar-note（标题栏单行 chip）的区别：不做 max-width/nowrap/ellipsis 截断——
      // 文本 pre-wrap + overflow-wrap:anywhere 完整换行；行内高度自适应（短文本仍是紧凑单行，
      // 长错误报文才长出多行）；关闭钮固定 20×20 参与 flex 行，不覆盖文本。
      '.nv-notice{flex:none;display:flex;align-items:center;gap:8px;box-sizing:border-box;padding:4px 14px;border-bottom:1px solid var(--nv-border-strong,#3a4150);background:var(--nv-surface,rgba(255,255,255,.05));font-size:var(--nv-fs-caption);line-height:16px;color:var(--nv-fg-muted,#9aa4b2)}',
      '.nv-notice[data-form=block]{align-items:flex-start}',
      '.nv-notice-text{flex:1;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere}',
      '.nv-notice[data-kind=ok] .nv-notice-text{color:var(--nv-ok-text)}',
      '.nv-notice[data-kind=err] .nv-notice-text{color:var(--nv-err-text)}',
      '.nv-notice-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:none;border-radius:6px;background:transparent;color:inherit;cursor:pointer;transition:background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-notice-close:hover{background:var(--nv-surface-hover,rgba(255,255,255,.1));color:var(--nv-fg,#e6e8eb)}',
      // UX-053：文件树行/章节行选中态体系（只加类+视觉——行高/padding/margin/缩进几何保持内联原值）：
      // 基类 background:transparent（默认态接管——行内不再声明，避免内联特异性压过 [data-sel] 选中态）；
      // 选中 = accent 底（树 12%/章节 10%，先 rgba 兜底后 color-mix）+ 行 focus-visible 统一双环
      '.nv-ft-row{background:transparent;transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-ft-row:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px rgba(79,142,247,.6);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px color-mix(in srgb,var(--nv-accent,#4f8ef7) 60%,transparent)}',
      '.nv-ft-row[data-sel=true]{background:rgba(79,142,247,.12);background:color-mix(in srgb,var(--nv-accent,#4f8ef7) 12%,transparent)}',
      // UX-061-P2 返工（CR1 P2-4）：旧 .nv-chrow 基础规则已并入上方唯一规则（去重）
      '.nv-chrow:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px rgba(79,142,247,.6);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px color-mix(in srgb,var(--nv-accent,#4f8ef7) 60%,transparent)}',
      // UX-061-P2 返工（CR1 P2-4）：旧选中态（accent 10% 底色）已删除，唯一规则 = 左 2px 竖线 + 主色文字
      // 文件树目录箭头（chevron-right + 展开 rotate 90° 过渡）
      '.nv-ft-glyph{display:inline-flex;align-items:center;margin-right:3px;transition:transform .15s cubic-bezier(.4,0,.2,1)}',
      // ── UX-055（DEC-021 修订版——主题无关自适应；表面 tint 一律 color-mix(令牌) 派生，禁白/黑 alpha 假设背景明度）──
      // ④ 状态 chip 组件（.nv-chip + data-tone：ok/warn/danger/muted）——状态色 tint（状态表达类；
      // 先 rgba 兜底后 color-mix 双声明——Chromium<111 回退固定色近似）
      '.nv-chip{flex:none;display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;box-sizing:border-box;font-size:' + TYPO.meta + ';line-height:16px;font-weight:500;letter-spacing:.02em;white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.nv-chip[data-tone=ok]{background:rgba(63,185,80,.12);background:color-mix(in srgb,var(--nv-ok,#3fb950) 12%,transparent);border:1px solid rgba(63,185,80,.25);border:1px solid color-mix(in srgb,var(--nv-ok,#3fb950) 25%,transparent);color:var(--nv-ok-text)}',
      '.nv-chip[data-tone=warn]{background:rgba(210,153,34,.12);background:color-mix(in srgb,var(--nv-warn,#d29922) 12%,transparent);border:1px solid rgba(210,153,34,.25);border:1px solid color-mix(in srgb,var(--nv-warn,#d29922) 25%,transparent);color:var(--nv-warn-text)}',
      '.nv-chip[data-tone=danger]{background:rgba(229,72,77,.12);background:color-mix(in srgb,var(--nv-err,#e5484d) 12%,transparent);border:1px solid rgba(229,72,77,.25);border:1px solid color-mix(in srgb,var(--nv-err,#e5484d) 25%,transparent);color:var(--nv-err-text)}',
      '.nv-chip[data-tone=muted]{background:rgba(230,232,235,.06);background:color-mix(in srgb,var(--nv-fg,#e6e8eb) 6%,transparent);border:1px solid rgba(230,232,235,.09);border:1px solid color-mix(in srgb,var(--nv-fg,#e6e8eb) 9%,transparent);color:var(--nv-fg-muted,#9aa4b2)}',
      // ④ 发布记录行状态点（success/danger 6px 圆点——替代 ✓/✗ 文本）
      '.nv-status-dot{display:inline-block;width:6px;height:6px;border-radius:50%;box-sizing:border-box;background:var(--nv-err,#e5484d);vertical-align:middle}',
      '.nv-status-dot[data-ok=true]{background:var(--nv-ok,#3fb950)}',
      // ⑥ 工作流清单当前阶段行（accent 8% 底 + 左缘 2px accent 竖条；字重 600 保持行内）
      '.nv-wf-row[data-cur=true]{background:rgba(79,142,247,.08);background:color-mix(in srgb,var(--nv-accent,#4f8ef7) 8%,transparent);box-shadow:inset 2px 0 0 0 var(--nv-accent,#4f8ef7);border-radius:4px}',
      // ⑤ 正文阅读排版：15px/1.75、段距 .75em、# 标题 16px/600 + 1px color-mix 分隔线
      // （双声明；标题 tabular-nums 数字对齐）
      // UX-063 P0-a 第③步（规格 §1C）：正文 16px / 行高 1.9（`--nv-fs-reading`），中文排版 = 首行缩进 2em +
      // 段距 0.8em（= 12.8px @16）。**写成字符串字面量**（不用 TYPO 拼接）：geometry 直接 `rule()` 抽取真实
      // 规则注入量算，避免「镜像硬编码 + 自证」（第①步 DR1 P1-2 教训）。标题不缩进（缩进只加在 p 上）。
      '.nv-content{font-size:var(--nv-fs-reading,16px);line-height:1.9;color:var(--nv-fg,#e6e8eb)}',
      '.nv-content p{text-indent:2em;margin:0 0 .8em;font-size:inherit;line-height:inherit}',
      // 标题层级（DR1 P1-1 裁决 A）：正文 16 ⇒ h2 用存量 --nv-fs-display(20)、h3 用 --nv-fs-display-s(17)，
      // 保证 h2 > h3 > 正文的序关系；**不新增字号档、不改任何令牌值**（D-3 约束的是全局迁移与冻结值，不是允许层级倒置）。
      '.nv-content h2{font-size:var(--nv-fs-display);font-weight:600;line-height:1.6;margin:12px 0 10px;padding-bottom:6px;border-bottom:1px solid rgba(230,232,235,.08);border-bottom:1px solid color-mix(in srgb,var(--nv-fg,#e6e8eb) 8%,transparent);font-variant-numeric:tabular-nums}',
      '.nv-content h3{font-size:var(--nv-fs-display-s);font-weight:600;line-height:1.6;margin:10px 0 6px}',
      // 阅读区章节标题下分隔线（同款 color-mix 派生）
      '.nv-chapter-sep{flex:none;height:1px;margin:0 0 12px;background:rgba(230,232,235,.08);background:color-mix(in srgb,var(--nv-fg,#e6e8eb) 8%,transparent)}',
      // ③ 空态英雄区（0 本书主区居中）：48px 图标 accent 20% 色 + 光晕 + 28px/600 大字 + muted 副文案 + 主按钮
      '.nv-hero{display:flex;flex-direction:column;align-items:center;gap:10px;margin:auto;padding:32px 16px;text-align:center}',
      '.nv-hero-icon{display:inline-flex;align-items:center;color:rgba(79,142,247,.2);color:color-mix(in srgb,var(--nv-accent,#4f8ef7) 20%,transparent);filter:drop-shadow(0 0 24px rgba(79,142,247,.15));filter:drop-shadow(0 0 24px color-mix(in srgb,var(--nv-accent,#4f8ef7) 15%,transparent))}',
      '.nv-hero-title{font-size:' + TYPO.empty + ';font-weight:600;line-height:1.4;color:var(--nv-fg,#e6e8eb);letter-spacing:-.02em}',
      '.nv-hero-sub{font-size:var(--nv-fs-card);line-height:1.6;color:var(--nv-fg-muted,#9aa4b2)}',
      '.nv-hero-btn{padding:8px 18px;font-size:var(--nv-fs-body);font-weight:600}',
      // ── COMPAT-005 D1：设置页「诊断」区样式（令牌派生 + color-mix 兜底双声明，DEC-021 主题无关；
      //    表格/徽标为只读展示态，无交互态样式）──
      '.nv-diag{margin:10px 0}',
      '.nv-diag-tbl{width:100%;border-collapse:collapse;font-size:var(--nv-fs-caption);font-variant-numeric:tabular-nums}',
      '.nv-diag-tbl th{text-align:left;font-weight:600;color:var(--nv-fg-muted,#9aa4b2);padding:2px 6px;border-bottom:1px solid var(--nv-border,#262b36)}',
      '.nv-diag-tbl td{padding:2px 6px;border-bottom:1px solid rgba(38,43,54,.5);border-bottom:1px solid color-mix(in srgb,var(--nv-border,#262b36) 50%,transparent);color:var(--nv-fg,#e6e8eb);vertical-align:top;word-break:break-word}',
      '.nv-diag-chip{display:inline-block;padding:1px 6px;border-radius:999px;font-size:var(--nv-fs-caption);font-weight:500;white-space:nowrap}',
      '.nv-diag-chip[data-tone=ok]{color:var(--nv-ok-text);background:rgba(63,185,80,.12);background:color-mix(in srgb,var(--nv-ok,#3fb950) 12%,transparent)}',
      '.nv-diag-chip[data-tone=missing]{color:var(--nv-err-text);background:rgba(229,72,77,.12);background:color-mix(in srgb,var(--nv-err,#e5484d) 12%,transparent)}',
      '.nv-diag-chip[data-tone=unprobed]{color:var(--nv-warn-text);background:rgba(210,153,34,.12);background:color-mix(in srgb,var(--nv-warn,#d29922) 12%,transparent)}',
      '.nv-diag-chip[data-tone=none]{color:var(--nv-fg-muted,#61666b);background:rgba(230,232,235,.06);background:color-mix(in srgb,var(--nv-fg,#e6e8eb) 6%,transparent)}',
      '.nv-diag-warn{margin:6px 0;padding:6px 8px;border-radius:6px;font-size:var(--nv-fs-base);line-height:1.6;color:var(--nv-warn-text);border:1px solid rgba(210,153,34,.3);border:1px solid color-mix(in srgb,var(--nv-warn,#d29922) 30%,transparent);background:rgba(210,153,34,.08);background:color-mix(in srgb,var(--nv-warn,#d29922) 8%,transparent)}',
      // 交付验证修复：标题栏居中横幅碰撞降级——data-hidden=true 时 visibility:hidden（保留
      // rect 供持续测量——visibility 不触发布局/ResizeObserver，隐藏态恢复无循环；宽窗零变化）
      '.nv-bar-banner[data-hidden=true]{visibility:hidden}',
      // ── UX-061 阶段 2（方向 B：专业化写作工具风；DEC-155 布局节奏授权）────────────
      // 阅读宽度：--nv-measure 34em = **544px@16px**（第③步：正文 16px 生效后 34em 由 510 → 544）；
      // 居中，窄视口自动收窄（不产生水平滚动）
      '.nv-content{max-width:var(--nv-measure,34em);margin:0 auto}',
      '.nv-content h2{margin:var(--nv-sp-7,24px) 0 var(--nv-sp-3,8px)}',
      // UX-063 第③步：编辑区与阅读区同字号同行的距（DR3 N-1 裁决 (a)：阅读↔编辑切换无跳变）；
      // DR1 P2-1：宽 +26px = 2×(textarea 内边距 12 + 边框 1)，使**文本内容宽 ≡ measure 544**（原 padding 版仅 ~518，切换跳行）
      '.nv-edwrap{max-width:calc(var(--nv-measure,34em) + 26px);margin:0 auto;font-size:var(--nv-fs-reading,16px);line-height:1.9}',
      '.nv-edwrap textarea{width:100%;box-sizing:border-box}',
      // 44px 竖向 icon rail（DEC-155 显式替换 UX-059「控制条与章节列等宽」形态；功能语义不变）
      '.nv-rail{flex:none;width:44px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:var(--nv-sp-3,8px);padding:var(--nv-sp-4,12px) 0;border-right:1px solid var(--nv-border-strong);background:var(--nv-surface);overflow-y:auto;min-height:0}',
      '.nv-rail .nv-wfctl-btn,.nv-rail .nv-wfctl-btn2{width:32px;min-width:32px;height:32px;min-height:32px;box-sizing:border-box;padding:0;justify-content:center;border-radius:var(--nv-r-sm,6px);background:transparent;border:1px solid transparent}',
      '.nv-rail .nv-wfctl-btn[data-mode=go]{background:var(--nv-accent);color:var(--nv-on-accent)}',
      '.nv-rail .nv-wfctl-btn[data-mode=go]:hover{background:var(--nv-accent);opacity:.9}',
      '.nv-rail .nv-wfctl-btn[data-mode=stop]{background:var(--nv-err);color:var(--nv-on-accent)}',
      '.nv-rail .nv-wfctl-btn[data-mode=stop]:hover{background:var(--nv-err);opacity:.9}',
      '.nv-rail .nv-wfctl-btn2:hover{border-color:var(--nv-accent);color:var(--nv-accent)}',
      '.nv-rail .nv-wfchip{width:100%;justify-content:center;gap:0;padding:var(--nv-sp-1,4px) 0}',
      '.nv-rail-stage{writing-mode:vertical-rl;text-orientation:mixed;font-size:var(--nv-fs-caption);line-height:var(--nv-lh-tight);color:var(--nv-fg-muted);letter-spacing:.08em;padding:var(--nv-sp-1,4px) 0}',
      // UX-061-P2（DR2 P1）：rail 竖排状态标签——高度封顶 + 裁切（任何未预期长文案不得把 3 个操作按钮挤出 rail）；
      // 档位说明（DR3）：状态标签用 base 12px（11px 中文可读性下限，与 A 迭代一致）；caption 例外仅限阶段徽标（.nv-rail-stage）。
      '.nv-rail-status{writing-mode:vertical-rl;text-orientation:mixed;font-size:var(--nv-fs-base);line-height:var(--nv-lh-tight);color:var(--nv-fg-muted);letter-spacing:.04em;text-align:center;max-height:120px;overflow:hidden}',
      '.nv-rail-status[data-tone=running]{color:var(--nv-accent)}',
      '.nv-rail-status[data-tone=err]{color:var(--nv-err-text)}',
      '.nv-rail .nv-wfctl-btn:focus-visible,.nv-rail .nv-wfctl-btn2:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px rgba(79,142,247,.6);box-shadow:0 0 0 2px var(--nv-bg,#0b0e14),0 0 0 4px color-mix(in srgb,var(--nv-accent,#4f8ef7) 60%,transparent)}',
      // 章节列：28px 行高；选中只留左 2px 竖线 + 文字主色（去底色块）
      '.nv-chrow{box-sizing:border-box;height:28px;margin:0;padding:0 var(--nv-sp-3,8px);border:none;border-radius:0;background:transparent;color:var(--nv-fg-muted);font:inherit;font-size:var(--nv-fs-base);transition:border-color .15s cubic-bezier(.4,0,.2,1),background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),box-shadow .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-chrow:hover{color:var(--nv-fg);background:var(--nv-surface-hover)}',
      '.nv-chrow[data-sel=true]{background:transparent;color:var(--nv-fg);box-shadow:inset 2px 0 0 0 var(--nv-accent)}',
      // 书卡：左侧 3px 书脊线替代 monogram 色块；高度随内容（去 min-height）；hover 只提边框（见基类规则）
      '.nv-ccard-head .nv-ccard-badge{background:transparent;border:1px solid var(--nv-border-strong);border-radius:var(--nv-r-pill,999px);font-weight:500}',
      // 数据面板：表格 13px/26px 仅横线；信号列表左 2px severity 竖条；指标 mono 数字
      '.nv-dcard{margin:0 0 var(--nv-sp-7,24px);padding:var(--nv-sp-4,12px) var(--nv-sp-5,16px);border:1px solid var(--nv-border);border-radius:var(--nv-r-lg,10px)}',
      '.nv-dcard-title{margin:0 0 var(--nv-sp-3,8px);font-size:var(--nv-fs-card);font-weight:600;color:var(--nv-fg)}',
      '.nv-dtbl{width:100%;border-collapse:collapse;font-size:var(--nv-fs-card);line-height:26px;font-variant-numeric:tabular-nums}',
      '.nv-dtbl th{text-align:left;font-weight:600;color:var(--nv-fg-muted);padding:0 var(--nv-sp-3,8px);border-bottom:1px solid var(--nv-border-strong)}',
      '.nv-dtbl td{padding:0 var(--nv-sp-3,8px);border-bottom:1px solid var(--nv-border);text-align:right;color:var(--nv-fg)}',
      '.nv-dtbl td:first-child,.nv-dtbl th:first-child{text-align:left}',
      '.nv-dsig{display:flex;align-items:flex-start;gap:var(--nv-sp-3,8px);margin:0 0 var(--nv-sp-2,6px);padding:0 0 0 var(--nv-sp-3,8px);border-left:2px solid var(--nv-warn);font-size:var(--nv-fs-base);line-height:var(--nv-lh-normal,1.6);color:var(--nv-fg-muted)}',
      '.nv-dsig[data-sev=high]{border-left-color:var(--nv-err)}',
      '.nv-dsig[data-sev=mid]{border-left-color:var(--nv-warn)}',
      '.nv-dsig b{font-weight:600;color:var(--nv-fg-muted)}',
      '.nv-mono{font-family:ui-monospace,SFMono-Regular,Consolas,Menlo,monospace;font-variant-numeric:tabular-nums}',
      '.nv-bar-banner .nv-stage-pill{padding:0 var(--nv-sp-3,8px);border:1px solid var(--nv-border-strong);border-radius:var(--nv-r-pill,999px);font-size:var(--nv-fs-card);font-weight:500;color:var(--nv-fg-muted);line-height:var(--nv-lh-tight)}',
      // ── UX-065：主题顶栏菜单 + 设置页主题卡（只消费 --nv-* 令牌；不新增 --dsw-* 依赖）──
      '.nv-theme-wrap{display:inline-flex;position:relative}',
      '.nv-theme-btn{position:relative}',
      '.nv-theme-menu{position:fixed;z-index:990;width:264px;box-sizing:border-box;padding:10px;border:1px solid var(--nv-border-strong);border-radius:var(--nv-r-lg,10px);background:var(--nv-paper-2);color:var(--nv-ink);box-shadow:var(--nv-shadow,0 8px 24px color-mix(in srgb,var(--nv-ink) 18%,transparent)),0 0 0 1px var(--nv-rule);font-size:var(--nv-fs-base)}',
      '.nv-theme-menu-head{padding:0 2px 6px}',
      '.nv-theme-menu-title{font-size:var(--nv-fs-ui);font-weight:600;color:var(--nv-ink)}',
      '.nv-theme-menu-sub{margin-top:2px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-theme-opt{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;padding:7px 8px;border:1px solid transparent;border-radius:var(--nv-r-md,8px);background:transparent;color:var(--nv-ink);font:inherit;font-size:var(--nv-fs-base);text-align:left;cursor:pointer;transition:border-color .12s cubic-bezier(.4,0,.2,1),background-color .12s cubic-bezier(.4,0,.2,1),color .12s cubic-bezier(.4,0,.2,1)}',
      '.nv-theme-opt:hover{background:var(--nv-surface-hover)}',
      '.nv-theme-opt[data-on=true]{border-color:var(--nv-cinnabar);background:color-mix(in srgb,var(--nv-cinnabar) 7%,transparent)}',
      '.nv-theme-sw{display:inline-flex;gap:3px;flex:none}',
      '.nv-theme-sw-dot{display:inline-block;width:10px;height:10px;box-sizing:border-box;border:1px solid var(--nv-rule-strong);border-radius:50%}',
      '.nv-theme-opt-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}',
      '.nv-theme-opt-name{font-size:var(--nv-fs-ui);font-weight:600;color:var(--nv-ink)}',
      '.nv-theme-opt-mood{font-size:var(--nv-fs-caption);color:var(--nv-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-theme-check{flex:none;display:inline-flex;align-items:center;color:var(--nv-cinnabar)}',
      '.nv-theme-menu-foot{margin-top:6px;padding-top:6px;border-top:1px solid var(--nv-rule);font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-theme-btn:focus-visible,.nv-theme-opt:focus-visible,.nv-theme-card:focus-visible,.nv-theme-reset:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-bg),0 0 0 4px color-mix(in srgb,var(--nv-accent) 60%,transparent)}',
      '.nv-theme-settings{margin:0 0 14px;padding:12px 14px;border:1px solid var(--nv-rule);border-radius:var(--nv-r-lg,10px);background:var(--nv-paper-2);color:var(--nv-ink)}',
      '.nv-theme-settings-title{font-size:var(--nv-fs-ui);font-weight:600;color:var(--nv-ink)}',
      '.nv-theme-settings-hint{margin:4px 0 10px;font-size:var(--nv-fs-caption);line-height:var(--nv-lh-normal,1.6);color:var(--nv-ink-3)}',
      '.nv-theme-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
      '@media (max-width:760px){.nv-theme-grid{grid-template-columns:1fr}}',
      '.nv-theme-card{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--nv-rule);border-radius:var(--nv-r-md,8px);background:var(--nv-paper);color:var(--nv-ink);font:inherit;text-align:left;cursor:pointer;transition:border-color .12s cubic-bezier(.4,0,.2,1),box-shadow .12s cubic-bezier(.4,0,.2,1)}',
      '.nv-theme-card:hover{border-color:var(--nv-rule-strong)}',
      '.nv-theme-card[data-on=true]{border-color:var(--nv-cinnabar);box-shadow:inset 0 0 0 1px var(--nv-cinnabar)}',
      '.nv-theme-preview{display:flex;align-items:center;gap:6px;height:56px;padding:8px;box-sizing:border-box;border:1px solid;border-radius:var(--nv-r-sm,6px)}',
      '.nv-theme-preview-line{flex:1;height:18px;box-sizing:border-box;border:1px solid;border-radius:2px}',
      '.nv-theme-preview-ink{flex:none;width:18px;height:18px;border-radius:50%}',
      '.nv-theme-preview-seal{flex:none;width:14px;height:14px;border-radius:2px}',
      '.nv-theme-card-name{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:var(--nv-fs-base);font-weight:600;color:var(--nv-ink)}',
      '.nv-theme-card-check{display:inline-flex;align-items:center;color:var(--nv-cinnabar)}',
      '.nv-theme-card-mood{font-size:var(--nv-fs-caption);color:var(--nv-ink-3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.nv-theme-settings-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-theme-reset{padding:4px 10px;border:1px solid var(--nv-rule-strong);border-radius:var(--nv-r-sm,6px);background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-theme-reset:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      // ── UX-064 S2 R2：写作台（墨纸 studio）——尺寸单一事实源 = .nv-split 上的 CSS 变量 ──
      // 顶栏 56 / 状态栏 40 / 左栏 196↔48 / 稿纸 588–680 弹性 / 专注 680 / 抽屉 420（CSS 变量）。
      // 响应式主判据 = **容器查询**（@container studio），不再以 viewport media 为主：宿主左栏
      // 折叠、抽屉展开都会改变 .nv-split 容器宽度，媒体查询无法跟随（用户指出的状态不一致）。
      // 仅保留一处真正 viewport 级规则（设置页主题网格，位于插件设置区而非写作台），见下方 @media。
      // 视觉字典 = docs/design/UX-064-mockups/assets/mock.css STUDIO 段；只消费 --nv-* 主题令牌。
      '.nv-split{background:var(--nv-paper);color:var(--nv-ink);font-family:var(--nv-sans)}',
      '.nv-bar-left{flex:1;min-width:0;display:flex;align-items:center;gap:10px;overflow:hidden}',
      '.nv-back{flex:none;display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 7px 0 4px;border:1px solid transparent;border-radius:4px;background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-ui);cursor:pointer;transition:color .18s cubic-bezier(.4,0,.2,1),background-color .18s cubic-bezier(.4,0,.2,1)}',
      '.nv-back:hover{color:var(--nv-cinnabar);background:var(--nv-paper-3)}',
      '.nv-bar-div{flex:none;width:1px;height:18px;background:var(--nv-rule)}',
      '.nv-bar-book{flex:1;min-width:0;display:flex;align-items:center;gap:10px;overflow:hidden}',
      '.nv-bar-chip{flex:none;display:inline-flex;align-items:center;gap:5px;height:19px;padding:0 7px;box-sizing:border-box;border:1px solid var(--nv-rule);border-radius:3px;font-size:var(--nv-fs-caption);color:var(--nv-ink-2);white-space:nowrap}',
      '.nv-bar-chip-dot{width:5px;height:5px;border-radius:50%;background:var(--nv-warn)}',
      '.nv-bar-save{flex:none;display:inline-flex;align-items:center;gap:6px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.nv-bar-save-dot{width:5px;height:5px;border-radius:50%;background:var(--nv-ok)}',
      '.nv-bar-save[data-dirty=true]{color:var(--nv-warn)}',
      '.nv-bar-save[data-dirty=true] .nv-bar-save-dot{background:var(--nv-warn)}',
      '.nv-bar-right{flex:none;display:flex;align-items:center;gap:6px}',
      '.nv-bar-ctl[data-on=true]{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar);background:color-mix(in srgb,var(--nv-cinnabar) 7%,transparent)}',
      // 对话 = 唯一抽屉入口，图标 + 可见文字（可发现性；32px 高、紧凑横向内边距）
      '.nv-bar-drawer{width:auto;min-width:32px;padding:0 9px;gap:6px}',
      '.nv-bar-ctl-label{font-size:var(--nv-fs-caption);font-weight:400;letter-spacing:.02em;white-space:nowrap}',
      '.nv-side-toggle{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;padding:0;box-sizing:border-box;border:1px solid transparent;border-radius:4px;background:transparent;color:var(--nv-ink-3);cursor:pointer;transition:color .18s cubic-bezier(.4,0,.2,1),background-color .18s cubic-bezier(.4,0,.2,1),border-color .18s cubic-bezier(.4,0,.2,1)}',
      '.nv-side-toggle:hover{color:var(--nv-ink);background:var(--nv-paper-3);border-color:var(--nv-rule)}',
      '.nv-side-toggle:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-paper),0 0 0 4px var(--nv-cinnabar)}',
      '.nv-side-toggle:disabled{opacity:.4;cursor:default}',
      '.nv-side-toggle:disabled:hover{background:transparent;color:var(--nv-ink-3);border-color:transparent}',
      '.nv-bar-rail{width:28px;height:28px}',
      '.nv-main{flex:1;min-width:0;min-height:0;display:flex;flex-direction:row;width:100%;box-sizing:border-box;background:var(--nv-paper);overflow:hidden}',
      // S2 R3：side 模式仅在容器内容宽 ≥1280 时成立（见 @container 覆盖 + JS DRAWER_SIDE_MIN）；
      // 窄容器覆盖模式由容器查询把 .nv-main 恢复为 100%，不再有 280px 下限假挤压。
      '.nv-split[data-drawer=true] .nv-main{width:calc(100% - var(--nv-drawer-w))}',
      '.nv-railbar{flex:none;width:var(--nv-rail-w);min-height:0;display:flex;flex-direction:column;box-sizing:border-box;padding:14px 10px 12px;background:var(--nv-paper-3);border-right:1px solid var(--nv-rule);overflow:hidden;transition:width .18s cubic-bezier(.4,0,.2,1),padding .18s cubic-bezier(.4,0,.2,1)}',
      '.nv-railbar[data-collapsed=true]{width:var(--nv-rail-collapsed-w);padding:14px 7px 12px}',
      '.nv-rb-body{flex:1;min-height:0;display:flex;flex-direction:column}',
      '.nv-rb-collapsed{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:10px}',
      '.nv-rb-mini{flex:none;display:inline-flex;align-items:center;justify-content:center;width:30px;height:42px;border-radius:1px;background:var(--nv-ink);color:var(--nv-paper-2);font-family:var(--nv-serif);font-size:var(--nv-fs-studio-15);font-weight:600}',
      '.nv-rb-collapsed-acts{display:flex;flex-direction:column;align-items:center;gap:4px}',
      '.nv-rb-ico{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;padding:0;border:1px solid transparent;border-radius:4px;background:transparent;color:var(--nv-ink-2);cursor:pointer;transition:background-color .15s cubic-bezier(.4,0,.2,1),color .15s cubic-bezier(.4,0,.2,1),border-color .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-rb-ico:hover{background:var(--nv-paper-2);color:var(--nv-ink);border-color:var(--nv-rule)}',
      '.nv-rb-ico:disabled{opacity:.45;cursor:default}',
      '.nv-rb-ico:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-paper-3),0 0 0 4px var(--nv-cinnabar)}',
      '.nv-rb-sep{width:18px;height:1px;background:var(--nv-rule);margin:4px 0}',
      '.nv-rb-book{flex:none;display:flex;align-items:center;gap:9px;padding:0 4px;min-width:0}',
      '.nv-rb-cover{flex:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:46px;border-radius:1px;background:var(--nv-ink);color:var(--nv-paper-2);font-family:var(--nv-serif);font-size:var(--nv-fs-studio-15);font-weight:600;box-shadow:0 1px 3px color-mix(in srgb,#000 24%,transparent)}',
      '.nv-rb-meta{min-width:0}',
      '.nv-rb-title{font-size:var(--nv-fs-ui);font-weight:500;color:var(--nv-ink);line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:132px}',
      // 统计去重（用户 S2 复审 #2）：宽容器（≥1121）由顶栏中央横幅承载章数·字数，左栏 meta 隐藏；
      // 窄容器（≤1120，横幅按容器查询隐藏）左栏 meta 显示——同一宽度永不出现两处相同数字。
      '.nv-rb-sub{margin-top:3px;font-size:var(--nv-fs-studio-95);color:var(--nv-ink-3);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-rb-search{flex:none;display:flex;align-items:center;gap:6px;height:29px;margin-top:13px;padding:0 7px;box-sizing:border-box;border:1px solid var(--nv-rule);border-radius:3px;background:var(--nv-paper);color:var(--nv-ink-3)}',
      '.nv-rb-search:focus-within{border-color:var(--nv-cinnabar)}',
      '.nv-rb-search input{flex:1;min-width:0;border:none;background:transparent;color:var(--nv-ink);font:inherit;font-size:var(--nv-fs-caption);outline:none}',
      '.nv-rb-search input::placeholder{color:var(--nv-ink-3)}',
      '.nv-rb-search kbd{flex:none;font:inherit;font-size:var(--nv-fs-studio-9);color:var(--nv-ink-3);border:1px solid var(--nv-rule);border-radius:2px;padding:0 3px}',
      '.nv-rb-head{flex:none;display:flex;align-items:center;justify-content:space-between;margin-top:16px;padding:0 4px;font-size:var(--nv-fs-studio-95);letter-spacing:.14em;color:var(--nv-ink-3)}',
      '.nv-rb-cnt{letter-spacing:0;font-size:var(--nv-fs-caption);color:var(--nv-ink-3);font-variant-numeric:tabular-nums}',
      '.nv-rb-list{flex:1;min-height:80px;margin-top:6px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:1px}',
      '.nv-rb-row{flex:none;display:flex;align-items:center;gap:7px;height:32px;padding:0 7px;box-sizing:border-box;border:1px solid transparent;border-radius:3px;background:transparent;color:var(--nv-ink-2);font:inherit;text-align:left;cursor:pointer;position:relative}',
      '.nv-rb-row:hover{background:color-mix(in srgb,var(--nv-paper) 70%,transparent);color:var(--nv-ink)}',
      '.nv-rb-row[data-sel=true]{background:var(--nv-paper);color:var(--nv-ink);box-shadow:0 1px 2px color-mix(in srgb,#000 8%,transparent)}',
      '.nv-rb-row[data-sel=true]::before{content:"";position:absolute;left:0;top:8px;bottom:8px;width:2px;border-radius:1px;background:var(--nv-cinnabar)}',
      '.nv-rb-row:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-paper-3),0 0 0 4px var(--nv-cinnabar)}',
      '.nv-rb-num{flex:none;width:18px;text-align:right;font-size:var(--nv-fs-studio-95);color:var(--nv-ink-3);font-variant-numeric:tabular-nums}',
      '.nv-rb-row[data-sel=true] .nv-rb-num{color:var(--nv-cinnabar)}',
      '.nv-rb-name{flex:1;min-width:0;font-size:var(--nv-fs-caption);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-rb-row[data-sel=true] .nv-rb-name{font-weight:500}',
      '.nv-rb-mark{flex:none;display:inline-flex;color:var(--nv-ink-3)}',
      '.nv-rb-mark[data-kind=ok]{color:var(--nv-ok)}',
      '.nv-rb-mark[data-kind=warn]{color:var(--nv-warn)}',
      '.nv-rb-empty{padding:10px 6px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3);line-height:1.6}',
      '.nv-rb-mat{flex:none;margin-top:8px;border-top:1px solid var(--nv-rule);padding-top:6px}',
      '.nv-rb-mat-head{display:flex;align-items:center;gap:5px;width:100%;padding:4px;box-sizing:border-box;border:none;border-radius:3px;background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-rb-mat-head:hover{color:var(--nv-ink)}',
      '.nv-rb-mat-caret{display:inline-flex;transition:transform .15s cubic-bezier(.4,0,.2,1)}',
      '.nv-rb-mat-caret[data-open=true]{transform:rotate(90deg)}',
      '.nv-rb-mat-body{max-height:182px;display:flex;flex-direction:column;min-height:0}',
      '.nv-rb-mat-links{flex:none;display:flex;flex-wrap:wrap;gap:3px;padding:3px 2px 5px}',
      '.nv-rb-link{border:none;background:transparent;color:var(--nv-ink-3);font:inherit;font-size:var(--nv-fs-studio-95);padding:2px 3px;border-radius:2px;cursor:pointer}',
      '.nv-rb-link:hover,.nv-rb-link[data-on=true]{color:var(--nv-cinnabar)}',
      '.nv-rb-mat-list{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:1px;padding:0 2px}',
      '.nv-rb-mat-tree{flex:1;min-height:90px;display:flex;flex-direction:column}',
      '.nv-rb-file{display:flex;align-items:center;gap:5px;width:100%;padding:3px 4px;box-sizing:border-box;border:none;border-radius:2px;background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-studio-95);text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden}',
      '.nv-rb-file:hover,.nv-rb-file[data-sel=true]{background:var(--nv-paper-2);color:var(--nv-ink)}',
      '.nv-rb-file span{overflow:hidden;text-overflow:ellipsis}',
      '.nv-rb-foot{flex:none;margin-top:auto;padding-top:10px}',
      '.nv-rb-new{display:flex;align-items:center;justify-content:center;gap:5px;width:100%;height:30px;box-sizing:border-box;border:1px solid var(--nv-rule-strong);border-radius:3px;background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-rb-new:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      '.nv-rb-new:disabled{opacity:.45;cursor:default}',
      '.nv-rb-links{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:8px}',
      '.nv-rb-dot{color:var(--nv-ink-3);opacity:.6;font-size:var(--nv-fs-studio-95)}',
      '.nv-rb-wf{margin-top:9px;padding-top:8px;border-top:1px solid var(--nv-rule);display:flex;flex-direction:column;gap:4px}',
      '.nv-rb-wf-status{display:flex;align-items:center;gap:5px;min-width:0;font-size:var(--nv-fs-studio-95);color:var(--nv-ink-3)}',
      '.nv-rb-wf-text{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-rb-wf-dot{width:5px;height:5px;border-radius:50%;background:var(--nv-ink-3)}',
      '.nv-rb-wf-dot[data-tone=ok]{background:var(--nv-ok)}',
      '.nv-rb-wf-dot[data-tone=err]{background:var(--nv-danger)}',
      '.nv-rb-stage{font-size:var(--nv-fs-studio-95);color:var(--nv-ink-3);letter-spacing:.08em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-rb-wf-btns{display:flex;align-items:center;gap:4px}',
      '.nv-rb-wf-play[data-mode=go]{color:var(--nv-ok)}',
      '.nv-rb-wf-play[data-mode=stop]{color:var(--nv-danger)}',
      '.nv-paper-col{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;background:var(--nv-paper);overflow:hidden}',
      '.nv-paper-area{flex:1;min-height:0;display:flex;flex-direction:column;position:relative}',
      // 稿纸头收进稿纸本体（P2-5：1680 稿纸 680 时 metadata 不再横跨整列漂在空沟）
      '.nv-paper-top{flex:none;height:34px;display:flex;align-items:center;justify-content:space-between;padding:0;box-sizing:border-box;font-size:var(--nv-fs-studio-10);color:var(--nv-ink-3);letter-spacing:.05em}',
      '.nv-paper-crumb{font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-paper-actions{flex:none;display:flex;align-items:center;gap:10px}',
      '.nv-paper-words{font-variant-numeric:tabular-nums;color:var(--nv-ink-3)}',
      // 阅读态保存态可发现（用户 S2 复审 #4）：状态与「编辑」动作同处稿纸头右侧
      '.nv-paper-save{display:inline-flex;align-items:center;font-size:var(--nv-fs-caption);color:var(--nv-ink-3);white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.nv-paper-save[data-dirty=true]{color:var(--nv-warn)}',
      '.nv-paper-btn{display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 7px;box-sizing:border-box;border:1px solid var(--nv-rule);border-radius:3px;background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-paper-btn:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      '.nv-sheet-wrap{flex:1;min-height:0;display:flex;justify-content:center;padding:0 var(--nv-sheet-gap) 16px;box-sizing:border-box}',
      // 弹性稿纸（S2 R3，review P1/P2-1）：下限真正消费 `--nv-sheet-min`（588 正常宽，窄容器
      // 由容器查询降到 420）；`max-width:100%` 保证物理放不下的极窄容器也不横向溢出。
      // 100% 起、上限 680（focus 恰 680）、min-width:0——多余空间是纸页自然页边距，不是预留空列。
      '.nv-sheet{width:max(var(--nv-sheet-min),min(100%,var(--nv-sheet-max)));min-width:0;max-width:100%;height:100%;min-height:0;display:flex;flex-direction:column;box-sizing:border-box;padding:0 38px;border:1px solid var(--nv-rule);border-radius:2px;background:var(--nv-paper-2);box-shadow:0 1px 3px color-mix(in srgb,#2e2418 10%,transparent);overflow:hidden}',
      '.nv-split[data-focus=true] .nv-sheet{width:var(--nv-focus-w);max-width:100%}',
      '.nv-sheet-head{flex:none;margin-top:8px}',
      '.nv-sheet-kicker{font-size:var(--nv-fs-studio-95);letter-spacing:.2em;color:var(--nv-cinnabar);line-height:1;font-variant-numeric:tabular-nums}',
      '.nv-sheet-title{margin:11px 0 0;font-family:var(--nv-serif);font-size:var(--nv-fs-studio-29);font-weight:600;line-height:1.3;letter-spacing:.03em;color:var(--nv-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-sheet-sub{margin-top:11px;display:flex;align-items:center;gap:7px;font-size:var(--nv-fs-studio-95);color:var(--nv-ink-3);letter-spacing:.02em;font-variant-numeric:tabular-nums}',
      '.nv-sheet-sep{color:var(--nv-ink-3);opacity:.7}',
      '.nv-sheet-state[data-dirty=true]{color:var(--nv-warn)}',
      '.nv-sheet-rule{position:relative;margin-top:19px;height:1px;background:var(--nv-rule)}',
      '.nv-sheet-rule::after{content:"";position:absolute;left:0;top:-1px;width:38px;height:2px;background:var(--nv-cinnabar)}',
      // 无横向滚动（用户 §1.0）：纵向 rollerbar 不得挤出横向溢出
      '.nv-sheet-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}',
      '.nv-prose{margin-top:24px}',
      '.nv-prose .nv-content{width:100%;max-width:min(34em,100%);min-width:0;margin:0 auto;font-family:var(--nv-prose-family);font-size:var(--nv-prose-size);line-height:var(--nv-prose-lh);letter-spacing:.012em;color:var(--nv-ink);text-align:justify;text-justify:inter-ideograph;overflow-wrap:break-word}',
      '.nv-prose .nv-content p{text-indent:2em;margin:0}',
      '.nv-prose .nv-content p+p{margin-top:.62em}',
      '.nv-prose .nv-content h2,.nv-prose .nv-content h3{font-family:var(--nv-prose-family);color:var(--nv-ink)}',
      '.nv-sheet-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:200px;font-size:var(--nv-fs-ui);color:var(--nv-ink-3)}',
      '.nv-sheet-start{height:32px;padding:0 14px;border:1px solid var(--nv-ink);border-radius:3px;background:var(--nv-ink);color:var(--nv-paper-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-sheet-edit{display:block;width:100%;min-width:0;max-width:100%;min-height:100%;box-sizing:border-box;padding:22px 0 8px;border:none;background:transparent;color:var(--nv-ink);font-family:var(--nv-prose-family);font-size:var(--nv-prose-size);line-height:var(--nv-prose-lh);resize:none;outline:none;overflow-x:hidden}',
      '.nv-sheet-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 0 12px}',
      '.nv-sheet-save{height:32px;padding:0 12px;border:1px solid var(--nv-ink);border-radius:3px;background:var(--nv-ink);color:var(--nv-paper-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-sheet-btn{height:32px;padding:0 10px;border:1px solid var(--nv-rule-strong);border-radius:3px;background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-sheet-btn:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      '.nv-sheet-save:disabled,.nv-sheet-btn:disabled{opacity:.5;cursor:default}',
      '.nv-sheet-dirty{font-size:var(--nv-fs-caption);color:var(--nv-warn)}',
      '.nv-sheet-notice{font-size:var(--nv-fs-caption);color:var(--nv-ok)}',
      '.nv-sheet-notice[data-kind=err]{color:var(--nv-danger)}',
      '.nv-sheet-foot{flex:none;display:flex;justify-content:flex-end;padding:10px 0 14px;font-size:var(--nv-fs-studio-95);color:var(--nv-ink-3);letter-spacing:.04em;font-variant-numeric:tabular-nums}',
      '.nv-paper-foot{display:none;flex:none;height:28px;align-items:center;justify-content:flex-end;padding:0 var(--nv-sheet-gap);box-sizing:border-box;font-size:var(--nv-fs-studio-95);color:var(--nv-ink-3)}',
      '.nv-split[data-focus=true] .nv-paper-foot{display:flex}',
      '.nv-split[data-focus=true] .nv-paper-top .nv-paper-words,.nv-split[data-focus=true] .nv-paper-crumb,.nv-split[data-focus=true] .nv-paper-save{visibility:hidden}',
      '.nv-split[data-focus=true] .nv-notice{display:none}',
      // 专注态抽屉入口隐藏（不变量：focus=true ∧ drawerOpen=true 不可能）；抽屉按钮还有 JS 层拒绝
      '.nv-split[data-focus=true] .nv-bar-drawer{display:none}',
      '.nv-split[data-focus=true] .nv-bottom{display:none}',
      '.nv-split[data-focus=true] .nv-panel-sep{display:none}',
      '.nv-status{flex:none;height:var(--nv-status-h);display:flex;align-items:center;gap:10px;padding:0 12px 0 14px;box-sizing:border-box;border-top:1px solid var(--nv-rule);background:var(--nv-paper)}',
      '.nv-status-left{display:flex;align-items:center;gap:7px;min-width:0;font-size:var(--nv-fs-studio-10);color:var(--nv-ink-3);letter-spacing:.02em}',
      '.nv-status-dot{flex:none;width:5px;height:5px;border-radius:50%;background:var(--nv-warn)}',
      '.nv-status-dot[data-tone=ok]{background:var(--nv-ok)}',
      '.nv-status-warn{color:var(--nv-ink-2);white-space:nowrap}',
      '.nv-status-sep{color:var(--nv-ink-3);opacity:.6}',
      '.nv-status-gate{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-status-gate[data-pass=true]{color:var(--nv-ok)}',
      '.nv-status-gate[data-pass=false]{color:var(--nv-warn)}',
      '.nv-status-tabs{margin-left:auto;display:flex;align-items:center;gap:2px}',
      '.nv-status-tab{height:26px;display:inline-flex;align-items:center;gap:5px;padding:0 8px;box-sizing:border-box;border:none;border-radius:3px;background:transparent;color:var(--nv-ink-3);font:inherit;font-size:var(--nv-fs-studio-10);cursor:pointer}',
      '.nv-status-tab:hover{background:var(--nv-paper-3);color:var(--nv-ink)}',
      '.nv-status-tab[data-on=true]{background:var(--nv-paper-3);color:var(--nv-cinnabar)}',
      '.nv-status-ico{display:inline-flex;color:var(--nv-ink-3)}',
      '.nv-status-badge{min-width:16px;height:16px;padding:0 3px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;border-radius:2px;background:var(--nv-paper-3);font-size:var(--nv-fs-studio-85);color:var(--nv-ink-3);font-variant-numeric:tabular-nums}',
      '.nv-status-badge[data-hot=true]{color:var(--nv-cinnabar);background:color-mix(in srgb,var(--nv-cinnabar) 10%,transparent)}',
      '.nv-status-chev{width:26px;height:26px;margin-left:4px;border-left:1px solid var(--nv-rule);border-radius:0}',
      // UX-064 S3：下方面板 = 可拖拽分隔条（4px 可见，hover/focus 1px 朱砂线）+ 面板本体。
      // 默认高度仍 = 纸列高度 clamp（单一 CSS 事实源）；用户设定时由 React 内联 flex-basis 覆盖。
      '.nv-panel-sep{flex:none;height:4px;box-sizing:border-box;position:relative;background:var(--nv-paper-3);cursor:row-resize;touch-action:none;user-select:none;outline:none}',
      '.nv-panel-sep::before{content:"";position:absolute;left:0;right:0;top:0;height:1px;background:var(--nv-rule)}',
      '.nv-panel-sep:hover::before,.nv-panel-sep:focus-visible::before{height:2px;background:var(--nv-cinnabar)}',
      '.nv-panel-sep:focus-visible{outline:2px solid var(--nv-cinnabar);outline-offset:-2px}',
      '.nv-bottom{flex:0 0 clamp(180px,30%,60%);min-height:0;display:flex;flex-direction:column;box-sizing:border-box;background:var(--nv-paper-3)}',
      '.nv-bottom-head{flex:none;height:38px;display:flex;align-items:center;gap:8px;padding:0 10px 0 12px;box-sizing:border-box;border-bottom:1px solid var(--nv-rule)}',
      '.nv-bottom-tabs{display:flex;align-items:center;gap:2px;min-width:0;overflow:hidden}',
      '.nv-bottom-tab{height:26px;display:inline-flex;align-items:center;gap:5px;padding:0 8px;box-sizing:border-box;border:none;border-radius:3px;background:transparent;color:var(--nv-ink-3);font:inherit;font-size:var(--nv-fs-studio-10);cursor:pointer;white-space:nowrap}',
      '.nv-bottom-tab:hover{background:var(--nv-paper-2);color:var(--nv-ink)}',
      '.nv-bottom-tab[data-on=true]{background:var(--nv-paper-2);color:var(--nv-cinnabar)}',
      '.nv-bottom-tab-ico{display:inline-flex;color:var(--nv-ink-3)}',
      '.nv-bottom-signal{margin-left:auto;display:inline-flex;align-items:center;gap:3px;font-size:var(--nv-fs-studio-10);color:var(--nv-warn)}',
      '.nv-bottom-close{margin-left:auto;width:24px;height:24px;border-radius:3px}',
      '.nv-bottom-body{flex:1;min-height:0;overflow:auto;padding:10px 12px 12px;box-sizing:border-box;color:var(--nv-ink)}',
      '.nv-bottom-empty{padding:8px 0;font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-paper-loading{display:flex;align-items:center;justify-content:center;flex:1;font-size:var(--nv-fs-ui);color:var(--nv-ink-3)}',
      '@media (prefers-reduced-motion:reduce){.nv-railbar,.nv-side-toggle,.nv-back,.nv-bar-ctl,.nv-rb-row,.nv-rb-ico,.nv-rb-mat-caret{transition:none}}',
      // ── 容器查询（主断点）：宿主左栏折叠/抽屉展开改变 .nv-split 宽度时同步生效 ──
      // ≥1121：顶栏中央统计横幅承载章数·字数；≤1120：横幅隐藏、左栏 meta 显示（互斥，无重复）
      '@container studio (min-width:1121px){.nv-rb-sub{display:none}}',
      // ≤1120：横幅隐藏；同时收窄纸页左右页边距（review P2-1：1086 真实容器 804 → 稿纸 588）
      '@container studio (max-width:1120px){.nv-bar-banner{display:none}.nv-rb-sub{display:block}.nv-main{--nv-sheet-gap:10px}}',
      // ≤1040：书名收窄 + 阶段 chip 让位
      '@container studio (max-width:1040px){.nv-bar-title{max-width:190px}.nv-bar-chip{display:none}}',
      // S2 R3 抽屉模式：容器内容宽 <1280 ⇒ 全幅覆盖（.nv-main 恢复 100%，不挤压稿纸）；
      // ≥1280 ⇒ 420 侧栏让位。CSS 阈值与 JS DRAWER_SIDE_MIN 由 smoke 对账。
      '@container studio (max-width:1279px){.nv-split[data-drawer=true] .nv-main{width:100%}}',
      '@container studio (min-width:1280px){.nv-split[data-drawer=true] .nv-main{width:calc(100% - var(--nv-drawer-w))}}',
      // ≤760：左栏自动收为 48（不再占 168/196 固定列）；顶栏 toggle 展开为**覆盖层**（data-peek），
      // 稿纸保持全宽（不因展开目录再次被挤压）；状态栏精简；纸页页边距/min 降档。
      '@container studio (max-width:760px){.nv-main{position:relative}.nv-railbar{width:var(--nv-rail-collapsed-w)}.nv-railbar[data-peek=true]{position:absolute;left:0;top:0;bottom:0;z-index:2;width:var(--nv-rail-w);box-shadow:8px 0 24px color-mix(in srgb,#000 18%,transparent);border-right:1px solid var(--nv-rule-strong)}.nv-bar-title{max-width:140px}.nv-status-gate{display:none}.nv-status-tab{padding:0 6px}.nv-paper-words{display:none}.nv-sheet-wrap{padding:0 10px 10px}.nv-sheet{--nv-sheet-min:420px;padding:0 22px}}',
      // ── UX-067 R7：宿主原生会话抽屉纸色**不再有任何全局 CSS 作用域**。R5 的
      // html 全局 data-nv-drawer 下的 [data-phase]/[data-conversation-*]/[data-composer-seat]/header:has(...)
      // 规则已全部删除——data-nv-drawer 在 <html> 上是全局的，而 [data-phase] 等钩子存在于每个会话，
      // 抽屉打开时会把其它会话一起染色。唯一作用域 = 真实宿主 viewArea 的 11 个内联宿主令牌 +
      // background/borderLeft/boxShadow（JS 单点，见 VIEW_AREA_TOKEN_PROPS）；标记也只落在 viewArea 的
      // data-nv-drawer-host 上，不写 <html>、不选 [data-phase]。
      // ── UX-066：写作排版（正文/编辑器字体与字号；UI chrome 不消费 --nv-prose-*）──────────
      // 根属性 = 插件自有 data-nv-font / data-nv-fs（仅由本段自有 :root[...] 选择器消费；非宿主 region）。
      ':root[data-nv-font="serif"]{--nv-prose-family:var(--nv-serif)}',
      ':root[data-nv-font="sans"]{--nv-prose-family:var(--nv-sans)}',
      ':root[data-nv-font="kai"]{--nv-prose-family:var(--nv-kai)}',
      ':root[data-nv-font="system"]{--nv-prose-family:var(--nv-system)}',
      ':root[data-nv-fs="15"]{--nv-prose-size:15px}',
      ':root[data-nv-fs="17"]{--nv-prose-size:17px}',
      ':root[data-nv-fs="18"]{--nv-prose-size:18px}',
      '.nv-typo-wrap{display:inline-flex;position:relative}',
      '.nv-paper-aa{font-family:var(--nv-serif);font-weight:600;letter-spacing:.02em;padding:0 8px}',
      '.nv-typo-menu{position:fixed;z-index:990;width:240px;box-sizing:border-box;padding:10px;border:1px solid var(--nv-rule-strong);border-radius:var(--nv-r-lg,10px);background:var(--nv-paper-2);color:var(--nv-ink);box-shadow:0 8px 24px color-mix(in srgb,var(--nv-ink) 18%,transparent),0 0 0 1px var(--nv-rule);font-size:var(--nv-fs-base)}',
      '.nv-typo-menu-head{padding:0 2px 6px}',
      '.nv-typo-menu-title{font-size:var(--nv-fs-ui);font-weight:600;color:var(--nv-ink)}',
      '.nv-typo-menu-sub{margin-top:2px;font-size:var(--nv-fs-caption);line-height:var(--nv-lh-normal,1.6);color:var(--nv-ink-3)}',
      '.nv-typo-sec{margin-top:8px}',
      '.nv-typo-sec-label{margin-bottom:4px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-typo-fonts{display:flex;flex-direction:column;gap:2px}',
      '.nv-typo-font{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid transparent;border-radius:var(--nv-r-md,8px);background:transparent;color:var(--nv-ink);font-size:var(--nv-fs-ui);text-align:left;cursor:pointer}',
      '.nv-typo-font:hover{background:var(--nv-surface-hover)}',
      '.nv-typo-font[data-on=true]{border-color:var(--nv-cinnabar);background:color-mix(in srgb,var(--nv-cinnabar) 7%,transparent)}',
      '.nv-typo-check{flex:none;display:inline-flex;align-items:center;color:var(--nv-cinnabar)}',
      '.nv-typo-sizes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}',
      '.nv-typo-size{display:inline-flex;align-items:center;justify-content:center;height:26px;box-sizing:border-box;border:1px solid var(--nv-rule);border-radius:var(--nv-r-sm,6px);background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-caption);font-variant-numeric:tabular-nums;cursor:pointer}',
      '.nv-typo-size:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      '.nv-typo-size[data-on=true]{border-color:var(--nv-cinnabar);background:color-mix(in srgb,var(--nv-cinnabar) 7%,transparent);color:var(--nv-cinnabar)}',
      '.nv-typo-preview{margin-top:9px;padding:8px;border:1px dashed var(--nv-rule);border-radius:var(--nv-r-sm,6px);background:var(--nv-paper);overflow:hidden}',
      '.nv-typo-preview-text{display:block;color:var(--nv-ink);line-height:1.95;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-typo-menu-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding-top:7px;border-top:1px solid var(--nv-rule);font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-typo-reset{flex:none;padding:3px 8px;border:1px solid var(--nv-rule-strong);border-radius:var(--nv-r-sm,6px);background:transparent;color:var(--nv-ink-2);font:inherit;font-size:var(--nv-fs-caption);cursor:pointer}',
      '.nv-typo-reset:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      '.nv-typo-font:focus-visible,.nv-typo-size:focus-visible,.nv-typo-reset:focus-visible,.nv-paper-aa:focus-visible{outline:none;box-shadow:0 0 0 2px var(--nv-paper),0 0 0 4px color-mix(in srgb,var(--nv-cinnabar) 60%,transparent)}',
      '.nv-typo-settings{margin:0 0 14px;padding:12px 14px;border:1px solid var(--nv-rule);border-radius:var(--nv-r-lg,10px);background:var(--nv-paper-2);color:var(--nv-ink)}',
      '.nv-typo-settings-title{font-size:var(--nv-fs-ui);font-weight:600;color:var(--nv-ink)}',
      '.nv-typo-settings-hint{margin:4px 0 10px;font-size:var(--nv-fs-caption);line-height:var(--nv-lh-normal,1.6);color:var(--nv-ink-3)}',
      '.nv-typo-settings-label{margin:8px 0 4px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-typo-settings-fonts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}',
      '.nv-typo-settings-sizes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}',
      '.nv-typo-settings-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;font-size:var(--nv-fs-caption);color:var(--nv-ink-3)}',
      '.nv-typo-settings-cur{font-variant-numeric:tabular-nums}',
      '@media (max-width:760px){.nv-typo-settings-fonts{grid-template-columns:1fr}}',
      // ── UX-067 R4：设置页改为与稿件一致的墨纸暖面（页面 paper-2 / 卡片 paper / 次卡纸-3 /
      //    墨色文本 / rule 边框 / 朱砂强调）；宿主对话框外壳与滚动不动，白底仅作页面外「桌面」。
      '.nv-settings{--nvs-bg:var(--nv-paper-2);--nvs-card:var(--nv-paper);--nvs-card-2:var(--nv-paper-3);--nvs-hover:color-mix(in srgb,var(--nv-ink) 5%,transparent);--nvs-fg:var(--nv-ink);--nvs-fg-2:var(--nv-ink-2);--nvs-fg-3:var(--nv-ink-3);--nvs-border:var(--nv-rule);--nvs-border-2:var(--nv-rule-strong);--nvs-accent:var(--nv-cinnabar);--nvs-on-accent:var(--nv-paper-2);--nvs-ok:var(--nv-home-ok);--nvs-warn:var(--nv-home-warn);--nvs-err:var(--nv-danger);box-sizing:border-box;max-width:760px;margin:0 auto;padding:24px 28px 28px;background:var(--nv-paper-2);border:1px solid var(--nv-rule);border-radius:12px;box-shadow:0 1px 2px color-mix(in srgb,#000 6%,transparent),0 12px 32px color-mix(in srgb,#000 12%,transparent);color:var(--nvs-fg);font-size:var(--nv-fs-ui)}',
      '.nv-settings *,.nv-settings *::before,.nv-settings *::after{box-sizing:border-box}',
      '.nv-set-head{margin:0 0 22px}',
      '.nv-set-eyebrow{font-size:var(--nv-fs-caption);font-weight:600;letter-spacing:.14em;color:var(--nvs-fg-3);margin:0 0 5px}',
      '.nv-set-head-main{display:flex;align-items:flex-start;justify-content:space-between;gap:16px}',
      '.nv-set-head-text{min-width:0}',
      '.nv-set-title{margin:0;font-family:var(--nv-serif);font-size:var(--nv-fs-display);line-height:1.3;font-weight:600;letter-spacing:-.01em;color:var(--nvs-fg)}',
      '.nv-set-sub{margin:4px 0 0;font-size:var(--nv-fs-base);line-height:1.6;color:var(--nvs-fg-2)}',
      '.nv-set-pill{flex:none;display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 9px;border:1px solid var(--nvs-border);border-radius:var(--nv-r-pill,999px);background:var(--nvs-card);color:var(--nvs-fg-2);font-size:var(--nv-fs-caption);font-weight:500;white-space:nowrap}',
      '.nv-set-pill::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--nvs-fg-3)}',
      '.nv-set-pill[data-on=true]::before{background:var(--nvs-ok)}',
      '.nv-set-pill[data-on=true]{color:var(--nvs-fg)}',
      '.nv-set-section{margin:0 0 22px}',
      '.nv-set-section:last-child{margin-bottom:0}',
      '.nv-set-sec-title{margin:0 0 9px;font-size:var(--nv-fs-ui);font-weight:600;letter-spacing:.01em;color:var(--nvs-fg)}',
      '.nv-set-card{padding:15px 17px;border:1px solid var(--nvs-border);border-radius:var(--nv-r-lg,10px);background:var(--nvs-card);color:var(--nvs-fg);margin:0 0 12px}',
      '.nv-set-card:last-child{margin-bottom:0}',
      '.nv-set-embedded{margin:0;padding:0;border:0;background:transparent;color:var(--nvs-fg)}',
      '.nv-settings .nv-theme-settings{margin:0;padding:0;border:0;border-radius:0;background:transparent;color:var(--nvs-fg)}',
      '.nv-settings .nv-theme-settings-title,.nv-settings .nv-typo-settings-title{font-size:var(--nv-fs-ui);font-weight:600;color:var(--nvs-fg)}',
      '.nv-settings .nv-theme-settings-hint,.nv-settings .nv-typo-settings-hint{margin:3px 0 11px;font-size:var(--nv-fs-base);line-height:1.6;color:var(--nvs-fg-2)}',
      '.nv-settings .nv-theme-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
      '.nv-settings .nv-theme-card{min-width:0;gap:7px;padding:8px;border:1px solid var(--nvs-border);border-radius:var(--nv-r-md,8px);background:var(--nvs-card-2);color:var(--nvs-fg)}',
      '.nv-settings .nv-theme-card:hover{border-color:var(--nvs-border-2);background:var(--nvs-hover)}',
      '.nv-settings .nv-theme-card[data-on=true]{border-color:var(--nv-cinnabar);box-shadow:inset 0 0 0 1px var(--nv-cinnabar);background:var(--nvs-card-2)}',
      '.nv-settings .nv-theme-card-name{font-size:var(--nv-fs-base);font-weight:600;color:var(--nvs-fg)}',
      '.nv-settings .nv-theme-card-mood{font-size:var(--nv-fs-caption);color:var(--nvs-fg-2)}',
      '.nv-settings .nv-theme-card-check,.nv-settings .nv-typo-check{color:var(--nv-cinnabar)}',
      '.nv-settings .nv-theme-settings-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;padding-top:10px;border-top:1px solid var(--nvs-border);font-size:var(--nv-fs-base);color:var(--nvs-fg-2)}',
      '.nv-settings .nv-theme-reset,.nv-settings .nv-typo-reset{height:32px;padding:0 11px;border:1px solid var(--nvs-border-2);border-radius:var(--nv-r-sm,6px);background:var(--nvs-card);color:var(--nvs-fg);font:inherit;font-size:var(--nv-fs-base);cursor:pointer}',
      '.nv-settings .nv-theme-reset:hover,.nv-settings .nv-typo-reset:hover{border-color:var(--nv-cinnabar);color:var(--nv-cinnabar)}',
      '.nv-settings .nv-typo-settings{margin:0;padding:0;border:0;border-radius:0;background:transparent;color:var(--nvs-fg)}',
      '.nv-settings .nv-typo-settings-label{margin:10px 0 6px;font-size:var(--nv-fs-base);font-weight:500;color:var(--nvs-fg-2)}',
      '.nv-settings .nv-typo-settings-fonts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.nv-settings .nv-typo-font.nv-set-font{display:grid;grid-template-columns:32px minmax(0,1fr) 16px;grid-template-rows:auto auto;align-items:center;justify-items:start;column-gap:10px;row-gap:1px;min-height:58px;padding:8px 10px;border:1px solid var(--nvs-border);border-radius:var(--nv-r-md,8px);background:var(--nvs-card-2);color:var(--nvs-fg);font-size:var(--nv-fs-ui);text-align:left}',
      '.nv-settings .nv-typo-font.nv-set-font:hover{border-color:var(--nvs-border-2);background:var(--nvs-hover)}',
      '.nv-settings .nv-typo-font.nv-set-font[data-on=true]{border-color:var(--nv-cinnabar);box-shadow:inset 0 0 0 1px var(--nv-cinnabar);background:var(--nvs-card-2)}',
      '.nv-set-font-sample{grid-row:1 / span 2;justify-self:center;font-size:var(--nv-fs-display);line-height:1;font-weight:500;color:var(--nvs-fg)}',
      '.nv-settings .nv-typo-font-name{grid-column:2;min-width:0;font-size:var(--nv-fs-base);font-weight:600;color:var(--nvs-fg);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-settings .nv-typo-font.nv-set-font .nv-typo-check{grid-column:3;grid-row:1 / span 2;justify-self:end}',
      '.nv-set-font-check-space{grid-column:3;grid-row:1 / span 2;width:13px;height:13px}',
      '.nv-settings .nv-typo-settings-sizes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;border:1px solid var(--nvs-border);border-radius:var(--nv-r-md,8px);background:var(--nvs-card-2);overflow:hidden}',
      '.nv-settings .nv-typo-size{height:32px;border:0;border-right:1px solid var(--nvs-border);border-radius:0;background:transparent;color:var(--nvs-fg-2);font:inherit;font-size:var(--nv-fs-base);font-variant-numeric:tabular-nums;cursor:pointer}',
      '.nv-settings .nv-typo-size:last-child{border-right:0}',
      '.nv-settings .nv-typo-size:hover{background:var(--nvs-hover);color:var(--nvs-fg)}',
      '.nv-settings .nv-typo-size[data-on=true]{background:var(--nv-cinnabar);color:var(--nv-paper-2);box-shadow:inset 0 0 0 1px var(--nv-cinnabar);font-weight:600}',
      '.nv-settings .nv-typo-settings-preview{margin-top:10px;padding:9px 11px;border:1px dashed var(--nvs-border);border-radius:var(--nv-r-md,8px);background:var(--nv-paper-2);overflow:hidden}',
      '.nv-settings .nv-typo-settings-preview-text{display:block;color:var(--nv-ink);line-height:1.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.nv-settings .nv-typo-settings-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding-top:9px;border-top:1px solid var(--nvs-border);font-size:var(--nv-fs-base);color:var(--nvs-fg-2)}',
      '.nv-set-card-run{padding:0;overflow:hidden}',
      '.nv-set-row{display:flex;align-items:center;justify-content:space-between;gap:18px;padding:13px 16px;border-bottom:1px solid var(--nvs-border)}',
      '.nv-set-card-run > .nv-set-row:last-child,.nv-set-card-run > div:last-child .nv-set-row:last-child{border-bottom:0}',
      '.nv-set-row-text{min-width:0}',
      '.nv-set-row-title{font-size:var(--nv-fs-ui);font-weight:500;color:var(--nvs-fg)}',
      '.nv-set-row-help{margin-top:2px;max-width:480px;font-size:var(--nv-fs-base);line-height:1.55;color:var(--nvs-fg-2)}',
      '.nv-set-switch{flex:none;position:relative;display:inline-flex;align-items:center;width:40px;height:24px;padding:2px;border:1px solid var(--nvs-border-2);border-radius:var(--nv-r-pill,999px);background:var(--nvs-card-2);cursor:pointer;transition:background-color .15s ease,border-color .15s ease}',
      '.nv-set-switch-thumb{display:block;width:18px;height:18px;border-radius:50%;background:var(--nvs-fg-3);transition:transform .15s ease,background-color .15s ease}',
      '.nv-set-switch[data-on=true]{border-color:var(--nvs-accent);background:var(--nvs-accent)}',
      '.nv-set-switch[data-on=true] .nv-set-switch-thumb{transform:translateX(16px);background:var(--nvs-on-accent)}',
      '.nv-set-control{flex:none;display:flex;align-items:center;gap:7px}',
      '.nv-set-input{width:104px;height:32px;padding:0 9px;border:1px solid var(--nvs-border);border-radius:var(--nv-r-sm,6px);background:var(--nvs-card-2);color:var(--nvs-fg);font:inherit;font-size:var(--nv-fs-base);font-variant-numeric:tabular-nums}',
      '.nv-set-input:focus{outline:none;border-color:var(--nvs-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--nvs-accent) 22%,transparent)}',
      '.nv-set-unit{font-size:var(--nv-fs-base);color:var(--nvs-fg-2)}',
      '.nv-set-warn{margin:0 16px 13px;padding:8px 10px;border:1px solid color-mix(in srgb,var(--nvs-warn) 38%,transparent);border-radius:var(--nv-r-sm,6px);background:color-mix(in srgb,var(--nvs-warn) 10%,transparent);color:var(--nvs-fg);font-size:var(--nv-fs-base);line-height:1.6}',
      '.nv-set-notice{margin:0 0 14px;padding:8px 11px;border:1px solid color-mix(in srgb,var(--nvs-ok) 36%,transparent);border-radius:var(--nv-r-sm,6px);background:color-mix(in srgb,var(--nvs-ok) 9%,transparent);color:var(--nvs-fg);font-size:var(--nv-fs-base);line-height:1.5}',
      '.nv-set-details{border:1px solid var(--nvs-border);border-radius:var(--nv-r-lg,10px);background:var(--nvs-card);overflow:hidden}',
      '.nv-set-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;list-style:none;cursor:pointer;font-size:var(--nv-fs-ui);font-weight:600;color:var(--nvs-fg)}',
      '.nv-set-summary::-webkit-details-marker{display:none}',
      '.nv-set-summary::before{content:"+";flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;margin-right:-4px;border:1px solid var(--nvs-border);border-radius:4px;color:var(--nvs-fg-2);font-weight:400;font-size:var(--nv-fs-ui)}',
      '.nv-set-details[open] .nv-set-summary::before{content:"−"}',
      '.nv-set-summary > span:first-of-type{margin-right:auto}',
      '.nv-set-summary-meta{font-size:var(--nv-fs-caption);font-weight:400;color:var(--nvs-fg-2)}',
      '.nv-set-details-body{padding:0 16px 14px;border-top:1px solid var(--nvs-border)}',
      '.nv-set-info{display:flex;flex-direction:column;gap:3px;padding:12px 16px;border:1px solid var(--nvs-border);border-radius:var(--nv-r-lg,10px);background:var(--nvs-card)}',
      '.nv-set-info-title{font-size:var(--nv-fs-ui);font-weight:500;color:var(--nvs-fg)}',
      '.nv-set-info-text{font-size:var(--nv-fs-base);line-height:1.65;color:var(--nvs-fg-2)}',
      '.nv-settings-state{display:flex;align-items:center;justify-content:center;min-height:240px}',
      '.nv-set-state-card{width:100%;padding:18px;border:1px solid var(--nvs-border);border-radius:var(--nv-r-lg,10px);background:var(--nvs-card)}',
      '.nv-set-state-title{font-size:var(--nv-fs-ui);font-weight:600;color:var(--nvs-fg)}',
      '.nv-set-state-msg{margin:5px 0 12px;font-size:var(--nv-fs-base);line-height:1.65;color:var(--nvs-fg-2)}',
      '.nv-set-btn{height:32px;padding:0 12px;border:1px solid var(--nvs-border-2);border-radius:var(--nv-r-sm,6px);background:var(--nvs-accent);color:var(--nvs-on-accent);font:inherit;font-size:var(--nv-fs-base);cursor:pointer}',
      '.nv-set-skeleton{width:100%;display:flex;flex-direction:column;gap:10px}',
      '.nv-set-skeleton-line,.nv-set-skeleton-block{border:1px solid var(--nvs-border);border-radius:var(--nv-r-md,8px);background:var(--nvs-card)}',
      '.nv-set-skeleton-line{height:16px;width:46%}',
      '.nv-set-skeleton-line-lg{height:26px;width:34%}',
      '.nv-set-skeleton-block{height:150px}',
      '.nv-settings :focus-visible{outline:2px solid var(--nvs-accent);outline-offset:2px}',
      '@media (max-width:640px){.nv-settings{padding:18px 14px 24px}.nv-settings .nv-theme-grid{grid-template-columns:1fr}.nv-settings .nv-typo-settings-fonts{grid-template-columns:1fr}.nv-set-head-main{align-items:flex-start}.nv-set-row{gap:12px;padding:12px 13px}.nv-set-input{width:86px}.nv-set-row-help{max-width:none}}',
    ].join('')

    /** 注入单个 <style id="novel-writing-style">；返回清理函数（幂等：已存在时不重复注入、不误删）。 */
    function ensureStyle() {
      try {
        if (typeof document === 'undefined' || document === null || document.head === null) return () => {}
        let tag = document.getElementById('novel-writing-style')
        if (tag !== null) {
          // UX-061 1b P2-5：HMR 残留旧标签时新 :root 语义层缺失 ⇒ 全部落暗色兜底。命中即对齐内容。
          // UX-065：主题块（:root[data-nv-theme=...] + .nv-theme-*）为自持追加段，随基础样式同源注入。
          if (tag.textContent !== NV_STYLE + NV_THEME_STYLE) tag.textContent = NV_STYLE + NV_THEME_STYLE
          return () => {}
        }
        tag = document.createElement('style')
        tag.id = 'novel-writing-style'
        tag.textContent = NV_STYLE + NV_THEME_STYLE
        document.head.appendChild(tag)
        return () => { try { tag.remove() } catch { /* ignore */ } }
      } catch {
        return () => {}
      }
    }

    // ── 插件入口 ────────────────────────────────────────────────────────
    // COMPAT-004 A3（DEC-026 / COMPAT-001 轴① A3）：inject 收敛为 slots 硬依赖——connection/locale
    // 降为**可选探测**（旧三服务硬声明使插件在无这两服务的宿主上根本不挂载）。探测语义 = apply 期
    // ctx.get 惰性判定：宿主 cordis 的 `get(name, strict)` 对未提供/未注入的服务返回 undefined 而非抛错
    // （宿主只读闭包 cordis/lib/index.js L762-771；抛 `cannot get property ... without inject` 的是
    // **属性访问** ctx.xxx，本文件从不使用该形态）；缺席时 legacyApi 回退面自然落入 undefined、
    // locale 保持默认 zh，消费端走既有 apiHas / degraded 降级提示路径（「API 不可用」文案）而非崩溃。
    // 硬依赖仅 slots（UI 挂载通道，无替代路径）；makeHostApi 的 legacyApi 回退分支**零改动**（BUG-004 F1 只读）。
    const inject = ['slots']

    function apply(ctx) {
      const connection = ctx.get('connection')
      // UX-064 S2：宿主布局服务（**可选**）——顶栏「沉浸」只在 ctx.get('layout') 且
      // toggleSidebar 可用时渲染；缺席/形状不符即隐藏入口，绝不伪造宿主侧栏状态。
      // P-10：服务名与可选方法已登记 host-contract.regionLiterals（ctxGet + optionalHostMethods）。
      // 形状不符（存在但无 toggleSidebar）按缺席处理：组件侧用 rawService 再判方法，不渲染假按钮。
      const layoutService = ctx.get('layout')
      void layoutService
      hostLegacyApiSurface = false // 代际标记由 makeHostApi 在下方按 connection 实况重置
      hostServiceGet = null // 原始服务解析器同点重置（同上；两者 MUST 同源同代际）
      // COMPAT-004 F2：locale 快照（与 internal/service「后到」期共用同一口径——见 snapshotLocale）。
      snapshotLocale(ctx)
      // REVIEW-COMPAT-004-R1 F2：宿主槽位标签改**渲染期惰性**取快照（与组件内 makeT(localeSnapshot()) 同口径），
      // apply 期不再固化字典——locale 服务后到时重快照 + 全局重渲染即可刷新宿主标签（无需重建 slot 注册）。
      const t = (key, ...args) => makeT(localeSnapshot())(key, ...args)
      // BUG-004：宿主 API 经适配层收口（新旧双表面惰性检测——见 makeHostApi；
      // base.api 为常驻 facade，域可用性随服务就位/撤离实时反映，后到服务自然接上）
      const base = { api: makeHostApi((name) => ctx.get(name), connection) }

      // 视觉令牌（单 style 标签；清理时移除）
      const removeStyle = ensureStyle()

      // BUG-005：会话状态镜像 hook = **稳定响应式**（函数引用恒定 + ctx.get 惰性解析 +
      // 服务增减重订阅）——不再吃 apply 时的服务快照（旧绑定在服务后到的宿主上恒为 null
      // = 永久降级；服务缺席时 hook 返回 undefined，消费端 ?? null / ?? [] 容错）
      const useSessionsH = makeSessionsHookReactive(ctx)

      // BUG-004/005：sessions 服务后到/撤离时刷新两个消费面（**单一监听器同时服务**，避免
      // 重复注册）——launcher 面 = 非 React 引用；hook 面 = 通知已挂载实例重解析重订阅，
      // 缺席↔到位往返自愈；cordis 4.x 以 internal/service 事件通知服务增减，零轮询）
      // REVIEW-COMPAT-004-R1 F2：locale 同为**非 inject 服务**，后到必须自愈（否则宿主有 locale 却永久停留
      // zh——与 BUG-005「服务后到 ⇒ 永久降级」同类）→ 同一监听器内重快照 + 通知已挂载组件重渲染。
      // rerender = 空 patch 仅触达 store 订阅者（全部顶层组件经 useStore() 订阅），零状态变更、零新机制。
      const rerender = () => store.set({})
      const offServiceEvent = typeof ctx.on === 'function'
        ? ctx.on('internal/service', (name) => {
            if (name === 'locale') { snapshotLocale(ctx); rerender(); return }
            // UX-064 S2：宿主布局服务（可选）后到/撤离 ⇒ 顶栏「沉浸」入口重算在场性。
            if (name === 'layout') { rerender(); return }
            if (name !== 'sessions') return
            launcher.setup({ api: base.api, sessions: ctx.get('sessions'), resolveService: (n) => ctx.get(n) })
            useSessionsH.refresh()
          })
        : null

      // 共享互斥：其他接入 dsh:split-claim 协议的引擎声明占用时让位（与 dsh-worktable 共存）
      // 控制台与分栏互斥（DEC-015）：他引擎分栏接管时同时关控制台。
      let claimHandler = null
      try {
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          claimHandler = (e) => {
            const id = e !== null && e !== undefined && e.detail !== null && e.detail !== undefined ? e.detail.id : null
            if (id === null || id === 'novel-writing') return
            // WB-13：被外部引擎接管时同样要过脏稿守卫——原实现直接 close()，静默丢弃未保存草稿。
            // confirm 不可用（无 window）时按 fail-closed 处理：保留分栏，不静默丢弃。
            if (novelSplit.active) {
              if (store.get().chapterDirty === true) {
                let ok = false
                try { ok = typeof window.confirm === 'function' && window.confirm('当前章节有未保存的修改，放弃并切换？') === true } catch { ok = false }
                if (ok !== true) return
              }
              novelSplit.close()
            }
            if (store.get().consoleOpen === true) store.set({ consoleOpen: false, consoleFocus: null })
          }
          window.addEventListener('dsh:split-claim', claimHandler)
        }
      } catch { /* ignore */ }

      // CLEAN-007 F6：模态焦点归还跟踪器（喂入模块级 `lastOutsideFocus`；见 useModalFocus 注释——
      // 不能在模态打开时才注册：触发元素的聚焦早于模态打开）。捕获相位监听，零状态依赖、零渲染开销。
      let focusTracker = null
      try {
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          focusTracker = (e) => noteFocusOutside(e)
          window.addEventListener('focusin', focusTracker, true)
        }
      } catch { /* ignore */ }

      launcher.setup({ api: base.api, sessions: ctx.get('sessions'), resolveService: (n) => ctx.get(n) })

      // 设置页
      ctx.slots.inject('settings.section', () => ctx.slots.register(
        { name: 'settings.section', id: 'novel-writing', order: 20, label: () => t('settingsTitle') },
        (props) => el(SettingsPage, { ...base, t }),
      ))

      // 侧栏抽屉（纯主入口 UX-007）：标题行（开/关控制台）+ 书目卡片列表（点击 = 聚焦打开控制台）
      ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register(
        { name: 'sidebar.footer.action', id: 'novel-drawer', order: 9, label: () => t('entryLabel') },
        (props) => el(NovelDrawer, {
          api: base.api,
          useSessions: useSessionsH,
          wide: props !== undefined && props !== null ? props.wide : true,
        }),
      ))

      // 浮层：工作台控制台（UX-007，order 25，zIndex 950）+ 工作区对话框（UX-005 保留；入口 = 控制台顶部）
      //       + 分栏工作区 + 绑定面板
      ctx.slots.inject('shell.overlay', () => ctx.slots.register(
        { name: 'shell.overlay', id: 'nv-console', order: 25, label: () => t('entryLabel') },
        (props) => el(NvConsole, { api: base.api, useSessions: useSessionsH, initialView: props !== undefined && props !== null ? props.initialView : undefined }),
      ))
      ctx.slots.inject('shell.overlay', () => ctx.slots.register(
        { name: 'shell.overlay', id: 'novel-workspace-dialog', order: 20, label: () => t('entryLabel') },
        () => el(WorkspaceDialog, { ...base }),
      ))
      ctx.slots.inject('shell.overlay', () => ctx.slots.register(
        { name: 'shell.overlay', id: 'novel-split', order: 25, label: () => t('creationLabel') },
        (props) => el(SplitWorkspace, { api: base.api, useSessions: useSessionsH }),
      ))
      ctx.slots.inject('shell.overlay', () => ctx.slots.register(
        { name: 'shell.overlay', id: 'novel-bind-dialog', order: 40, label: () => t('bindBtn') },
        (props) => el(BindDialog, { api: base.api, useSessions: useSessionsH }),
      ))

      // UX-065：主题初始化——读本地存储（try/catch；缺失/非法 → 墨纸）→ 写 <html data-nv-theme>
      // → 订阅 store（任一入口选择即时同步属性）；卸载时退订并移除属性（回到 :root 墨纸默认）。
      const initialTheme = readTheme()
      store.set({ theme: initialTheme })
      syncThemeAttr(initialTheme)
      const offTheme = store.subscribe((snap) => syncThemeAttr(snap.theme))

      // UX-066：写作排版初始化——读本地存储（缺失/坏档 → 宋体/16）→ 写 <html data-nv-font/data-nv-fs>
      // → 订阅 store（Aa popover 与设置页共用同一状态）；卸载时退订并移除两个根属性。
      const initialTypography = readTypography()
      store.set({ typography: initialTypography })
      syncTypographyAttrs(initialTypography)
      const offTypography = store.subscribe((snap) => syncTypographyAttrs(snap.typography))

      // 可逆性：清理 = 控制台状态复位 + 引擎关闭 + claim 监听移除 + focusin 跟踪器移除 + service 事件移除 + 主题/排版退订与属性移除 + style 标签移除
      return () => {
        try { store.set({ consoleOpen: false, consoleFocus: null }) } catch { /* ignore */ }
        try { novelSplit.close() } catch { /* ignore */ }
        try {
          if (claimHandler !== null && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('dsh:split-claim', claimHandler)
          }
        } catch { /* ignore */ }
        try {
          if (focusTracker !== null && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('focusin', focusTracker, true)
          }
        } catch { /* ignore */ }
        if (offServiceEvent !== null) {
          try { offServiceEvent() } catch { /* ignore */ }
        }
        try { offTheme() } catch { /* ignore */ }
        clearThemeAttr()
        try { offTypography() } catch { /* ignore */ }
        clearTypographyAttrs()
        removeStyle()
      }
    }

    // ── UX-065：工作台主题系统（3 套注册项；默认墨纸）────────────────────────────
    // 边界：主题只换视觉令牌（纸/墨/线/朱砂/强调/状态），不改布局、文案、交互、API、数据与既有
    // localStorage 键；令牌来源 = docs/design/UX-065-theme/theme-spec.md §4（浅/暗成对，由宿主
    // light-dark() 解析，不写 color-scheme、不覆盖 --dsw-*、不伪造 data-theme）。
    const THEME_PERSIST_KEY = 'dsh.novel.theme.v1'
    const DEFAULT_THEME = 'mozhi'
    const NV_THEMES = [
      {
        id: 'mozhi',
        labelKey: 'themeMozhi',
        moodKey: 'themeMozhiMood',
        swatches: ['#F4EEE3', '#211D18', '#9E3B2C'],
        light: { paper: '#F4EEE3', 'paper-2': '#FBF8F1', 'paper-3': '#EFE7DA', ink: '#211D18', 'ink-2': '#4A433A', 'ink-3': '#6B6155', 'ink-4': '#8D8375', rule: '#DDD3C3', 'rule-strong': '#C9BCA7', cinnabar: '#9E3B2C', seal: '#A63A2A', accent: '#211D18', 'on-accent': '#FBF8F1', ok: '#4F6B4A', warn: '#A5762F', danger: '#A33A2E' },
        dark: { paper: '#151310', 'paper-2': '#1D1A16', 'paper-3': '#12100D', ink: '#EDE6D8', 'ink-2': '#C9BFAF', 'ink-3': '#A49A8A', 'ink-4': '#7D7467', rule: '#302B24', 'rule-strong': '#463F34', cinnabar: '#D07864', seal: '#B4483A', accent: '#EDE6D8', 'on-accent': '#151310', ok: '#8FAE86', warn: '#D0A45C', danger: '#D97868' },
      },
      {
        id: 'qingjian',
        labelKey: 'themeQingjian',
        moodKey: 'themeQingjianMood',
        swatches: ['#E9EFE3', '#1C2A20', '#8F432D'],
        light: { paper: '#E9EFE3', 'paper-2': '#F4F8EE', 'paper-3': '#E0E8D8', ink: '#1C2A20', 'ink-2': '#3A4B3F', 'ink-3': '#5C6F60', 'ink-4': '#849483', rule: '#C8D4C0', 'rule-strong': '#B0C1A8', cinnabar: '#8F432D', seal: '#8B4632', accent: '#2F4A38', 'on-accent': '#F4F8EE', ok: '#4F6B4A', warn: '#967231', danger: '#A33A2E' },
        dark: { paper: '#111713', 'paper-2': '#19211B', 'paper-3': '#0D120F', ink: '#E4EBDD', 'ink-2': '#C1CCB9', 'ink-3': '#97A693', 'ink-4': '#71806F', rule: '#29332B', 'rule-strong': '#3E4C41', cinnabar: '#D0876F', seal: '#C06A50', accent: '#9DB8A1', 'on-accent': '#111713', ok: '#8FAE86', warn: '#D0A45C', danger: '#D97868' },
      },
      {
        id: 'yehang',
        labelKey: 'themeYehang',
        moodKey: 'themeYehangMood',
        swatches: ['#E9EEF5', '#18232F', '#A04739'],
        light: { paper: '#E9EEF5', 'paper-2': '#F5F8FC', 'paper-3': '#DFE7F0', ink: '#18232F', 'ink-2': '#354657', 'ink-3': '#5D6E80', 'ink-4': '#8795A5', rule: '#C7D2DF', 'rule-strong': '#ADBDCE', cinnabar: '#A04739', seal: '#9A463A', accent: '#2C4A6E', 'on-accent': '#F5F8FC', ok: '#4B6B5A', warn: '#9D7532', danger: '#A33A3E' },
        dark: { paper: '#0F141B', 'paper-2': '#161D26', 'paper-3': '#0A0F15', ink: '#E6EBF2', 'ink-2': '#BFC9D6', 'ink-3': '#95A2B2', 'ink-4': '#6E7B8B', rule: '#27313D', 'rule-strong': '#3A4757', cinnabar: '#D48370', seal: '#C06B5A', accent: '#8FB0D6', 'on-accent': '#0F141B', ok: '#8FAE9C', warn: '#D0A45C', danger: '#D97868' },
      },
    ]
    const NV_THEME_TOKEN_KEYS = ['paper', 'paper-2', 'paper-3', 'ink', 'ink-2', 'ink-3', 'ink-4', 'rule', 'rule-strong', 'cinnabar', 'seal', 'accent', 'on-accent', 'ok', 'warn', 'danger']
    // 派生语义映射：单点写入每套主题块（含默认墨纸）——组件只消费 --nv-*，不散落颜色。
    const NV_THEME_DERIVED = '--nv-bg:var(--nv-paper-2);--nv-surface:var(--nv-paper-2);--nv-surface-hover:color-mix(in srgb,var(--nv-ink) 6%,transparent);--nv-surface-raised:var(--nv-paper);--nv-fg:var(--nv-ink);--nv-fg-muted:var(--nv-ink-2);--nv-fg-subtle:var(--nv-ink-3);--nv-border:var(--nv-rule);--nv-border-strong:var(--nv-rule-strong);--nv-err:var(--nv-danger);'
    /** 单主题 CSS 块（浅/暗成对 light-dark()；默认墨纸块同样生成——写作台/宿主抽屉统一到纸色）。 */
    function nvThemeCss(theme) {
      const decls = NV_THEME_TOKEN_KEYS
        .map((key) => '--nv-' + key + ':light-dark(' + theme.light[key] + ',' + theme.dark[key] + ');')
        .join('')
      return ':root[data-nv-theme="' + theme.id + '"]{' + decls + NV_THEME_DERIVED + '}'
    }
    const NV_THEME_STYLE = NV_THEMES.map(nvThemeCss).join('')
    /** 只接受注册过的主题 id；null/空/旧值/注入串一律回默认墨纸。 */
    function normalizeThemeId(id) {
      for (const theme of NV_THEMES) {
        if (theme.id === id) return theme.id
      }
      return DEFAULT_THEME
    }
    /** 读取持久主题：缺失/坏档/隐私模式异常 → 默认墨纸（不抛）。 */
    function readTheme() {
      try {
        if (typeof localStorage === 'undefined' || localStorage === null) return DEFAULT_THEME
        const raw = localStorage.getItem(THEME_PERSIST_KEY)
        if (raw === null || raw === undefined) return DEFAULT_THEME
        const parsed = JSON.parse(raw)
        return normalizeThemeId(parsed !== null && typeof parsed === 'object' ? parsed.id : null)
      } catch {
        return DEFAULT_THEME
      }
    }
    /** 写入持久主题：仅存 {id}；失败（配额/隐私模式/无 DOM）不抛、不阻塞 UI。 */
    function writeTheme(id) {
      try {
        if (typeof localStorage === 'undefined' || localStorage === null) return false
        localStorage.setItem(THEME_PERSIST_KEY, JSON.stringify({ id: normalizeThemeId(id) }))
        return true
      } catch {
        return false
      }
    }
    function syncThemeAttr(id) {
      try {
        if (typeof document === 'undefined' || document === null || document.documentElement === undefined || document.documentElement === null) return
        document.documentElement.setAttribute('data-nv-theme', normalizeThemeId(id))
      } catch { /* no DOM */ }
    }
    function clearThemeAttr() {
      try {
        if (typeof document === 'undefined' || document === null || document.documentElement === undefined || document.documentElement === null) return
        document.documentElement.removeAttribute('data-nv-theme')
      } catch { /* no DOM */ }
    }
    /** 应用主题：非法 id 不写入（theme-spec §7）；合法 = store + 持久化 + html 属性三面同步。 */
    function setTheme(id) {
      const valid = NV_THEMES.some((theme) => theme.id === id)
      if (valid !== true) return false
      store.set({ theme: id })
      writeTheme(id)
      syncThemeAttr(id)
      return true
    }
    // UX-065 i18n（zh/en 成对；追加在 LANG 既有字典之后，避免扰动已批准文案/行锚）
    Object.assign(LANG.zh, {
      themeTitle: '主题',
      themeFollow: '跟随宿主明暗',
      themeGroupTitle: '外观 · 主题',
      themeGroupHint: '主题只改变视觉，不改变布局、内容与数据；每套主题都跟随宿主明暗。',
      themeMozhi: '墨纸',
      themeMozhiMood: '暖纸 · 墨色 · 朱砂',
      themeQingjian: '青简',
      themeQingjianMood: '青绿纸 · 松墨 · 苔痕',
      themeYehang: '夜航',
      themeYehangMood: '月白 · 靛青 · 灯影',
      themeCurrent: '当前：',
      themeReset: '恢复默认',
      themeMenuFoot: '选择即保存 · Esc 关闭',
    })
    Object.assign(LANG.en, {
      themeTitle: 'Theme',
      themeFollow: 'Follows the host light / dark scheme',
      themeGroupTitle: 'Appearance · Theme',
      themeGroupHint: 'Themes only change visuals, never layout, content or data; every theme follows the host light / dark scheme.',
      themeMozhi: 'Ink Paper',
      themeMozhiMood: 'Warm paper · ink · cinnabar',
      themeQingjian: 'Green Slip',
      themeQingjianMood: 'Green paper · pine ink · moss trace',
      themeYehang: 'Night Voyage',
      themeYehangMood: 'Moon white · indigo · lamp shadow',
      themeCurrent: 'Current: ',
      themeReset: 'Reset to default',
      themeMenuFoot: 'Select to save · Esc to close',
    })
    // UX-066 i18n（正文排版；zh/en 成对，避免未本地化文案）
    Object.assign(LANG.zh, {
      typeTitle: '写作排版',
      typeAa: '写作排版',
      typeFont: '字体',
      typeSize: '字号',
      typeSerif: '宋体',
      typeSans: '黑体',
      typeKai: '楷体',
      typeSystem: '系统',
      typePreview: '正文预览',
      typeCurrent: '当前：',
      typeReset: '恢复默认',
      typeHint: '只影响正文与编辑器，不影响界面字号',
      typeMenuFoot: '选择即保存 · Esc 关闭',
    })
    Object.assign(LANG.en, {
      typeTitle: 'Typography',
      typeAa: 'Typography',
      typeFont: 'Font',
      typeSize: 'Size',
      typeSerif: 'Serif (Song)',
      typeSans: 'Sans (Hei)',
      typeKai: 'Kai',
      typeSystem: 'System',
      typePreview: 'Body preview',
      typeCurrent: 'Current: ',
      typeReset: 'Reset to default',
      typeHint: 'Affects body text and the editor only; the UI font size is unchanged.',
      typeMenuFoot: 'Select to save · Esc to close',
    })
    // 审查 F-01/F-08 补录（缺失键修复）：写作台 ✕ 与「新建章数据未就绪」两处调用点了
    // 从未定义的键 ⇒ `t()` 返回 undefined ⇒ `barNotice.text.length` 渲染期抛错（整块工作台被
    // SlotErrorBoundary 卸载，与 BUG-012 同型）/ ✕ 无可访问名。成对补齐 + 下方 makeT 兜底 +
    // smoke「t('字面量') 键完整性」机检，三层防止再退化。
    Object.assign(LANG.zh, {
      closeSplit: '关闭工作台',
      homeDetailLoading: '正在读取章节信息…',
      wfSettling: '正在同步会话…',
      wfNeedInput: '等待确认',
      staleSessionHint: '该书绑定的会话已失效，请重新绑定',
      studioLoadFailPrefix: '章节加载失败：',
      railStatusSettling: '同步中',
      railStatusNeed: '待确认',
    })
    Object.assign(LANG.en, {
      closeSplit: 'Close workbench',
      homeDetailLoading: 'Loading chapter information…',
      wfSettling: 'Syncing session…',
      wfNeedInput: 'Awaiting confirmation',
      staleSessionHint: 'The session bound to this book no longer exists — please rebind',
      studioLoadFailPrefix: 'Failed to load chapter: ',
      railStatusSettling: 'Syncing',
      railStatusNeed: 'Needs you',
    })
    // 主题图标（Lucide palette 同源 path；追加而非改 NV_ICONS 字面量，锚点零漂移）
    NV_ICONS.palette = ['M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z', 'M13.5 6.5h.01', 'M17.5 10.5h.01', 'M8.5 7.5h.01', 'M6.5 12.5h.01']
    /** 顶栏主题快速切换：palette 按钮 + role=dialog 菜单（3 行、色板、当前 ✓、aria-pressed）。 */
    function ThemePicker(props) {
      const t = props.t
      const snap = useStore()
      const current = normalizeThemeId(snap.theme)
      const [open, setOpen] = useState(false)
      const [pos, setPos] = useState(null)
      const btnRef = useRef(null)
      const menuRef = useRef(null)
      const closeMenu = (refocus) => {
        setOpen(false)
        if (refocus === true && btnRef.current !== null && typeof btnRef.current.focus === 'function') btnRef.current.focus()
      }
      const placeMenu = () => {
        try {
          const btn = btnRef.current
          if (btn === null || typeof btn.getBoundingClientRect !== 'function') return
          const rect = btn.getBoundingClientRect()
          const vw = typeof window !== 'undefined' ? window.innerWidth : 0
          const vh = typeof window !== 'undefined' ? window.innerHeight : 0
          const menu = menuRef.current
          const mw = menu !== null && typeof menu.getBoundingClientRect === 'function' ? menu.getBoundingClientRect().width : 264
          const mh = menu !== null && typeof menu.getBoundingClientRect === 'function' ? menu.getBoundingClientRect().height : 210
          const avoidRight = typeof props.avoidRight === 'number' && isFinite(props.avoidRight) ? props.avoidRight : 0
          const rightLimit = vw - avoidRight - 8
          let left = Math.round(rect.right - mw)
          const maxLeft = Math.max(8, rightLimit - mw)
          if (left > maxLeft) left = maxLeft
          if (left < 8) left = 8
          let top = Math.round(rect.bottom + 6)
          if (top + mh > vh - 8) top = Math.max(8, Math.round(rect.top - mh - 6))
          setPos({ left: left, top: top })
        } catch { /* no DOM */ }
      }
      useEffect(() => {
        if (open !== true) return undefined
        if (typeof window === 'undefined' || typeof document === 'undefined') return undefined
        placeMenu()
        const menu = menuRef.current
        const focusTarget = menu !== null && typeof menu.querySelector === 'function'
          ? (menu.querySelector('.nv-theme-opt[data-on="true"]') ?? menu.querySelector('.nv-theme-opt'))
          : null
        // S3 D：菜单首帧是 visibility:hidden（pos=null）——直接 focus() 会被浏览器忽略；
        // 等 placeMenu 的 setPos 渲染完成后再聚焦（rAF 在提交后、绘制前运行）。
        let focusRaf = 0
        const focusMenu = () => {
          if (focusTarget !== null && typeof focusTarget.focus === 'function') {
            try { focusTarget.focus() } catch { /* ignore */ }
          }
        }
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          focusRaf = window.requestAnimationFrame(focusMenu)
        } else focusMenu()
        const onKey = (e) => {
          if (e.key !== 'Escape') return
          // 菜单是顶层浮层：Escape 只关菜单并归还按钮焦点，不得继续关闭分栏/控制台/抽屉
          // （window 上的其他 keydown 监听与本监听同目标，普通 stopPropagation 不足以阻断）。
          e.stopImmediatePropagation()
          closeMenu(true)
        }
        const onDown = (e) => {
          const target = e.target
          if (menuRef.current !== null && typeof menuRef.current.contains === 'function' && menuRef.current.contains(target)) return
          if (btnRef.current !== null && typeof btnRef.current.contains === 'function' && btnRef.current.contains(target)) return
          closeMenu(false)
        }
        const onResize = () => placeMenu()
        window.addEventListener('keydown', onKey, true)
        document.addEventListener('pointerdown', onDown, true)
        window.addEventListener('resize', onResize)
        return () => {
          if (focusRaf !== 0 && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(focusRaf)
          window.removeEventListener('keydown', onKey, true)
          document.removeEventListener('pointerdown', onDown, true)
          window.removeEventListener('resize', onResize)
        }
      }, [open])
      // S3 D：pos 落定后菜单才可见（visibility:hidden → 定位）；此效应在可见提交后聚焦当前项。
      // 已聚焦在菜单内则跳过（resize 重定位不抢焦点）。
      useEffect(() => {
        if (open !== true || pos === null) return undefined
        const menu = menuRef.current
        if (menu === null) return undefined
        const active = typeof document !== 'undefined' ? document.activeElement : null
        if (active !== null && typeof menu.contains === 'function' && menu.contains(active)) return undefined
        const target = menu.querySelector('.nv-theme-opt[data-on="true"]') ?? menu.querySelector('.nv-theme-opt')
        if (target !== null && typeof target.focus === 'function') {
          try { target.focus() } catch { /* ignore */ }
        }
        return undefined
      }, [open, pos])
      const toggle = () => {
        if (open === true) closeMenu(false)
        else { setPos(null); setOpen(true) }
      }
      return el('span', { className: 'nv-theme-wrap' },
        el('button', {
          ref: btnRef, type: 'button',
          className: props.variant === 'split' ? 'nv-bar-ctl nv-theme-btn' : 'nv-iconbtn nv-theme-btn',
          title: t('themeTitle'), 'aria-label': t('themeTitle'),
          'aria-haspopup': 'dialog', 'aria-expanded': open === true ? 'true' : 'false',
          onClick: toggle,
        }, nvIcon('palette', 16)),
        open === true ? el('div', {
          ref: menuRef, className: 'nv-theme-menu', role: 'dialog', 'aria-label': t('themeTitle'),
          style: pos === null ? { visibility: 'hidden' } : { left: pos.left + 'px', top: pos.top + 'px' },
        },
          el('div', { className: 'nv-theme-menu-head' },
            el('div', { className: 'nv-theme-menu-title' }, t('themeTitle')),
            el('div', { className: 'nv-theme-menu-sub' }, t('themeFollow'))),
          NV_THEMES.map((theme) => el('button', {
            key: theme.id, type: 'button', className: 'nv-theme-opt',
            'data-on': theme.id === current ? 'true' : 'false',
            'aria-pressed': theme.id === current ? 'true' : 'false',
            onClick: () => { setTheme(theme.id); closeMenu(true) },
          },
            el('span', { className: 'nv-theme-sw', 'aria-hidden': true },
              theme.swatches.map((color, index) => el('span', { key: String(index), className: 'nv-theme-sw-dot', style: { background: color } }))),
            el('span', { className: 'nv-theme-opt-text' },
              el('span', { className: 'nv-theme-opt-name' }, t(theme.labelKey)),
              el('span', { className: 'nv-theme-opt-mood' }, t(theme.moodKey))),
            theme.id === current ? el('span', { className: 'nv-theme-check' }, nvIcon('check', 14)) : null,
          )),
          el('div', { className: 'nv-theme-menu-foot' }, t('themeMenuFoot')),
        ) : null,
      )
    }
    /** 设置页「外观 · 主题」：3 卡（预览纸面 + 名称/气质 + 当前标记）+ 当前项 + 恢复默认。 */
    function ThemeSettings(props) {
      const t = props.t
      const snap = useStore()
      const current = normalizeThemeId(snap.theme)
      const currentTheme = NV_THEMES.find((theme) => theme.id === current) ?? NV_THEMES[0]
      const embedded = props.embedded === true
      return el('div', { className: embedded ? 'nv-theme-settings nv-set-embedded' : 'nv-theme-settings' },
        el('div', { className: 'nv-theme-settings-title' }, embedded ? t('themeTitle') : t('themeGroupTitle')),
        el('div', { className: 'nv-theme-settings-hint' }, embedded ? '预览只用于主题识别；选择即保存，工作台即时生效。' : t('themeGroupHint')),
        el('div', { className: 'nv-theme-grid' }, NV_THEMES.map((theme) => {
          const on = theme.id === current
          return el('button', {
            key: theme.id, type: 'button', className: 'nv-theme-card',
            'data-on': on ? 'true' : 'false', 'aria-pressed': on ? 'true' : 'false',
            onClick: () => setTheme(theme.id),
          },
            el('span', {
              className: 'nv-theme-preview',
              style: {
                background: 'light-dark(' + theme.light.paper + ',' + theme.dark.paper + ')',
                color: 'light-dark(' + theme.light.ink + ',' + theme.dark.ink + ')',
                borderColor: 'light-dark(' + theme.light['rule-strong'] + ',' + theme.dark['rule-strong'] + ')',
              },
            },
              el('span', {
                className: 'nv-theme-preview-line',
                style: {
                  background: 'light-dark(' + theme.light['paper-2'] + ',' + theme.dark['paper-2'] + ')',
                  borderColor: 'light-dark(' + theme.light.rule + ',' + theme.dark.rule + ')',
                },
              }),
              el('span', { className: 'nv-theme-preview-ink', style: { background: 'light-dark(' + theme.light.ink + ',' + theme.dark.ink + ')' } }),
              el('span', { className: 'nv-theme-preview-seal', style: { background: 'light-dark(' + theme.light.cinnabar + ',' + theme.dark.cinnabar + ')' } })),
            el('span', { className: 'nv-theme-card-name' },
              t(theme.labelKey),
              on ? el('span', { className: 'nv-theme-card-check' }, nvIcon('check', 13)) : null),
            el('span', { className: 'nv-theme-card-mood' }, t(theme.moodKey)),
          )
        })),
        el('div', { className: 'nv-theme-settings-foot' },
          el('span', { className: 'nv-theme-settings-cur' }, t('themeCurrent') + t(currentTheme.labelKey)),
          el('button', { type: 'button', className: 'nv-theme-reset', onClick: () => setTheme(DEFAULT_THEME) }, t('themeReset'))),
      )
    }

    // ── UX-066：写作排版（正文字体/字号；仅正文与编辑器消费，UI chrome 零改动）──────────
    // 边界：新键 `dsh.novel.typography.v1` = `{font,size}`；字体 ∈ serif/sans/kai/system、
    // 字号 ∈ 15/16/17/18；缺失/坏档/隐私模式 → 默认 {font:'serif',size:16}；不写宿主 settings/API。
    const TYPOGRAPHY_PERSIST_KEY = 'dsh.novel.typography.v1'
    const TYPOGRAPHY_FONTS = [
      { id: 'serif', labelKey: 'typeSerif', stack: 'var(--nv-serif)' },
      { id: 'sans', labelKey: 'typeSans', stack: 'var(--nv-sans)' },
      { id: 'kai', labelKey: 'typeKai', stack: 'var(--nv-kai)' },
      { id: 'system', labelKey: 'typeSystem', stack: 'var(--nv-system)' },
    ]
    const TYPOGRAPHY_SIZES = [15, 16, 17, 18]
    const TYPOGRAPHY_FONT_IDS = TYPOGRAPHY_FONTS.map((font) => font.id)
    const TYPOGRAPHY_FONT_SET = new Set(TYPOGRAPHY_FONT_IDS)
    const TYPOGRAPHY_SIZE_SET = new Set(TYPOGRAPHY_SIZES)
    const DEFAULT_TYPOGRAPHY = Object.freeze({ font: 'serif', size: 16 })
    /** 机读注册表（single source）：4 字体（id/labelKey/stack）+ 4 字号 + 默认值。 */
    const NV_TYPOGRAPHY = Object.freeze({
      fonts: TYPOGRAPHY_FONTS,
      sizes: TYPOGRAPHY_SIZES,
      default: DEFAULT_TYPOGRAPHY,
    })
    /** 严格接受 4 字体 × 4 字号；null/缺字段/非法/未知/注入串一律回落默认（不抛）。 */
    function normalizeTypography(value) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return { ...DEFAULT_TYPOGRAPHY }
      const font = value.font
      const size = value.size
      if (typeof font !== 'string' || TYPOGRAPHY_FONT_SET.has(font) !== true) return { ...DEFAULT_TYPOGRAPHY }
      if (typeof size !== 'number' || TYPOGRAPHY_SIZE_SET.has(size) !== true) return { ...DEFAULT_TYPOGRAPHY }
      return { font, size }
    }
    /** patch 合并：以当前 store 状态为基，只接受 4×4 合法字段；非法字段保留原值。 */
    function normalizeTypographyPatch(patch) {
      const base = normalizeTypography(store.typography)
      if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return base
      const next = { font: base.font, size: base.size }
      if (typeof patch.font === 'string' && TYPOGRAPHY_FONT_SET.has(patch.font)) next.font = patch.font
      if (typeof patch.size === 'number' && TYPOGRAPHY_SIZE_SET.has(patch.size)) next.size = patch.size
      return next
    }
    /** 读取持久排版：缺失/坏档/隐私模式异常 → 宋体/16（不抛）。 */
    function readTypography() {
      try {
        if (typeof localStorage === 'undefined' || localStorage === null) return { ...DEFAULT_TYPOGRAPHY }
        const raw = localStorage.getItem(TYPOGRAPHY_PERSIST_KEY)
        if (raw === null || raw === undefined) return { ...DEFAULT_TYPOGRAPHY }
        return normalizeTypography(JSON.parse(raw))
      } catch {
        return { ...DEFAULT_TYPOGRAPHY }
      }
    }
    /** 写入持久排版：只存 {font,size}；失败（配额/隐私模式/无 DOM）不抛、不阻塞 UI。 */
    function writeTypography(value) {
      try {
        if (typeof localStorage === 'undefined' || localStorage === null) return false
        const next = normalizeTypography(value)
        localStorage.setItem(TYPOGRAPHY_PERSIST_KEY, JSON.stringify({ font: next.font, size: next.size }))
        return true
      } catch {
        return false
      }
    }
    /** 写 <html data-nv-font data-nv-fs>（插件自有根属性；仅由自有 :root[...] CSS 消费）。 */
    function syncTypographyAttrs(value) {
      try {
        if (typeof document === 'undefined' || document === null || document.documentElement === undefined || document.documentElement === null) return
        const next = normalizeTypography(value)
        document.documentElement.setAttribute('data-nv-font', next.font)
        document.documentElement.setAttribute('data-nv-fs', String(next.size))
      } catch { /* no DOM */ }
    }
    function clearTypographyAttrs() {
      try {
        if (typeof document === 'undefined' || document === null || document.documentElement === undefined || document.documentElement === null) return
        document.documentElement.removeAttribute('data-nv-font')
        document.documentElement.removeAttribute('data-nv-fs')
      } catch { /* no DOM */ }
    }
    /** patch 合法性：必须是对象，且显式给出的字段全部合法（非法 ⇒ setTypography 返回 false 且零写入）。 */
    function typographyPatchIsValid(patch) {
      if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return false
      const hasFont = patch.font !== undefined
      const hasSize = patch.size !== undefined
      if (hasFont !== true && hasSize !== true) return false
      if (hasFont === true && (typeof patch.font !== 'string' || TYPOGRAPHY_FONT_SET.has(patch.font) !== true)) return false
      if (hasSize === true && (typeof patch.size !== 'number' || TYPOGRAPHY_SIZE_SET.has(patch.size) !== true)) return false
      return true
    }
    /** 应用排版 patch：合法 = store + 持久化 + html 属性三面同步；非法 = 返回 false 且零写入。 */
    function setTypography(patch) {
      if (typographyPatchIsValid(patch) !== true) return false
      const next = normalizeTypographyPatch(patch)
      store.set({ typography: next })
      writeTypography(next)
      syncTypographyAttrs(next)
      return true
    }

    /** 纸页头 Aa popover：4 字体行（各自字体栈）+ 4 字号 chip + 当前标记 + 预览；选择即时应用并保持打开。 */
    function TypographyPicker(props) {
      const t = props.t
      const snap = useStore()
      const current = normalizeTypography(snap.typography)
      const currentFont = TYPOGRAPHY_FONTS.find((font) => font.id === current.font) ?? TYPOGRAPHY_FONTS[0]
      const [open, setOpen] = useState(false)
      const [pos, setPos] = useState(null)
      const btnRef = useRef(null)
      const menuRef = useRef(null)
      const closeMenu = (refocus) => {
        setOpen(false)
        if (refocus === true && btnRef.current !== null && typeof btnRef.current.focus === 'function') btnRef.current.focus()
      }
      const placeMenu = () => {
        try {
          const btn = btnRef.current
          if (btn === null || typeof btn.getBoundingClientRect !== 'function') return
          const rect = btn.getBoundingClientRect()
          const vw = typeof window !== 'undefined' ? window.innerWidth : 0
          const vh = typeof window !== 'undefined' ? window.innerHeight : 0
          const menu = menuRef.current
          const mw = menu !== null && typeof menu.getBoundingClientRect === 'function' ? menu.getBoundingClientRect().width : 240
          const mh = menu !== null && typeof menu.getBoundingClientRect === 'function' ? menu.getBoundingClientRect().height : 360
          let left = Math.round(rect.right - mw)
          const maxLeft = Math.max(8, vw - 8 - mw)
          if (left > maxLeft) left = maxLeft
          if (left < 8) left = 8
          let top = Math.round(rect.bottom + 6)
          if (top + mh > vh - 8) top = Math.max(8, Math.round(rect.top - mh - 6))
          setPos({ left: left, top: top })
        } catch { /* no DOM */ }
      }
      useEffect(() => {
        if (open !== true) return undefined
        if (typeof window === 'undefined' || typeof document === 'undefined') return undefined
        placeMenu()
        const menu = menuRef.current
        const focusTarget = menu !== null && typeof menu.querySelector === 'function'
          ? (menu.querySelector('.nv-typo-font[data-on="true"]') ?? menu.querySelector('.nv-typo-font'))
          : null
        // S3 D：同 ThemePicker——首帧 visibility:hidden 时 focus() 无效，等 setPos 提交后再聚焦。
        let focusRaf = 0
        const focusMenu = () => {
          if (focusTarget !== null && typeof focusTarget.focus === 'function') {
            try { focusTarget.focus() } catch { /* ignore */ }
          }
        }
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          focusRaf = window.requestAnimationFrame(focusMenu)
        } else focusMenu()
        const onKey = (e) => {
          if (e.key !== 'Escape') return
          // 浮层是顶层控件：Escape 只关 popover 并归还 Aa 焦点，不得继续关闭分栏/控制台/抽屉。
          e.stopImmediatePropagation()
          closeMenu(true)
        }
        const onDown = (e) => {
          const target = e.target
          if (menuRef.current !== null && typeof menuRef.current.contains === 'function' && menuRef.current.contains(target)) return
          if (btnRef.current !== null && typeof btnRef.current.contains === 'function' && btnRef.current.contains(target)) return
          closeMenu(false)
        }
        const onResize = () => placeMenu()
        window.addEventListener('keydown', onKey, true)
        document.addEventListener('pointerdown', onDown, true)
        window.addEventListener('resize', onResize)
        return () => {
          if (focusRaf !== 0 && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(focusRaf)
          window.removeEventListener('keydown', onKey, true)
          document.removeEventListener('pointerdown', onDown, true)
          window.removeEventListener('resize', onResize)
        }
      }, [open])
      // S3 D：同 ThemePicker——pos 落定（菜单可见）后再聚焦当前字体项；重定位不抢焦点。
      useEffect(() => {
        if (open !== true || pos === null) return undefined
        const menu = menuRef.current
        if (menu === null) return undefined
        const active = typeof document !== 'undefined' ? document.activeElement : null
        if (active !== null && typeof menu.contains === 'function' && menu.contains(active)) return undefined
        const target = menu.querySelector('.nv-typo-font[data-on="true"]') ?? menu.querySelector('.nv-typo-font')
        if (target !== null && typeof target.focus === 'function') {
          try { target.focus() } catch { /* ignore */ }
        }
        return undefined
      }, [open, pos])
      const toggle = () => {
        if (open === true) closeMenu(false)
        else { setPos(null); setOpen(true) }
      }
      return el('span', { className: 'nv-typo-wrap' },
        el('button', {
          ref: btnRef, type: 'button',
          className: 'nv-paper-btn nv-paper-aa',
          title: t('typeAa'), 'aria-label': t('typeAa'),
          'aria-haspopup': 'dialog', 'aria-expanded': open === true ? 'true' : 'false',
          onClick: toggle,
        }, 'Aa'),
        open === true ? el('div', {
          ref: menuRef, className: 'nv-typo-menu', role: 'dialog', 'aria-label': t('typeTitle'),
          style: pos === null ? { visibility: 'hidden' } : { left: pos.left + 'px', top: pos.top + 'px' },
        },
          el('div', { className: 'nv-typo-menu-head' },
            el('div', { className: 'nv-typo-menu-title' }, t('typeTitle')),
            el('div', { className: 'nv-typo-menu-sub' }, t('typeHint'))),
          el('div', { className: 'nv-typo-sec' },
            el('div', { className: 'nv-typo-sec-label' }, t('typeFont')),
            el('div', { className: 'nv-typo-fonts' }, TYPOGRAPHY_FONTS.map((font) => {
              const on = font.id === current.font
              return el('button', {
                key: font.id, type: 'button', className: 'nv-typo-font',
                'data-font': font.id, 'data-on': on ? 'true' : 'false',
                'aria-pressed': on ? 'true' : 'false',
                style: { fontFamily: font.stack },
                onClick: () => setTypography({ font: font.id }),
              },
                el('span', { className: 'nv-typo-font-name' }, t(font.labelKey)),
                on ? el('span', { className: 'nv-typo-check' }, nvIcon('check', 13)) : null)
            }))),
          el('div', { className: 'nv-typo-sec' },
            el('div', { className: 'nv-typo-sec-label' }, t('typeSize')),
            el('div', { className: 'nv-typo-sizes' }, TYPOGRAPHY_SIZES.map((size) => {
              const on = size === current.size
              return el('button', {
                key: String(size), type: 'button', className: 'nv-typo-size',
                'data-size': String(size), 'data-on': on ? 'true' : 'false',
                'aria-pressed': on ? 'true' : 'false',
                onClick: () => setTypography({ size }),
              }, String(size))
            }))),
          el('div', { className: 'nv-typo-preview' },
            el('span', {
              className: 'nv-typo-preview-text',
              style: { fontFamily: currentFont.stack, fontSize: current.size + 'px' },
            }, t('typePreview'))),
          el('div', { className: 'nv-typo-menu-foot' },
            el('span', null, t('typeMenuFoot')),
            el('button', { type: 'button', className: 'nv-typo-reset nv-typo-menu-reset', onClick: () => setTypography(DEFAULT_TYPOGRAPHY) }, t('typeReset'))),
        ) : null,
      )
    }

    /** 设置页「写作排版」：同 4 字体 + 4 字号 + 当前标记 + 恢复默认；只影响正文/编辑器。 */
    function TypographySettings(props) {
      const t = props.t
      const snap = useStore()
      const current = normalizeTypography(snap.typography)
      const currentFont = TYPOGRAPHY_FONTS.find((font) => font.id === current.font) ?? TYPOGRAPHY_FONTS[0]
      return el('div', { className: 'nv-typo-settings' },
        el('div', { className: 'nv-typo-settings-title' }, t('typeTitle')),
        el('div', { className: 'nv-typo-settings-hint' }, t('typeHint')),
        el('div', { className: 'nv-typo-settings-label' }, t('typeFont')),
        el('div', { className: 'nv-typo-settings-fonts' }, TYPOGRAPHY_FONTS.map((font) => {
          const on = font.id === current.font
          return el('button', {
            key: font.id, type: 'button', className: 'nv-typo-font nv-set-font',
            'data-font': font.id, 'data-on': on ? 'true' : 'false',
            'aria-pressed': on ? 'true' : 'false',
            style: { fontFamily: font.stack },
            onClick: () => setTypography({ font: font.id }),
          },
            el('span', { className: 'nv-set-font-sample', style: { fontFamily: font.stack }, 'aria-hidden': 'true' }, '文'),
            el('span', { className: 'nv-typo-font-name' }, t(font.labelKey)),
            on ? el('span', { className: 'nv-typo-check' }, nvIcon('check', 13)) : el('span', { className: 'nv-set-font-check-space', 'aria-hidden': 'true' }))
        })),
        el('div', { className: 'nv-typo-settings-label' }, t('typeSize')),
        el('div', { className: 'nv-typo-settings-sizes' }, TYPOGRAPHY_SIZES.map((size) => {
          const on = size === current.size
          return el('button', {
            key: String(size), type: 'button', className: 'nv-typo-size',
            'data-size': String(size), 'data-on': on ? 'true' : 'false',
            'aria-pressed': on ? 'true' : 'false',
            onClick: () => setTypography({ size }),
          }, String(size))
        })),
        el('div', { className: 'nv-typo-settings-preview', 'aria-hidden': 'true' },
          el('span', {
            className: 'nv-typo-settings-preview-text',
            style: { fontFamily: currentFont.stack, fontSize: current.size + 'px' },
          }, '文以载道，字里行间。')),
        el('div', { className: 'nv-typo-settings-foot' },
          el('span', { className: 'nv-typo-settings-cur' }, t('typeCurrent') + t(currentFont.labelKey) + ' · ' + current.size + 'px'),
          el('button', { type: 'button', className: 'nv-typo-reset nv-typo-settings-reset', onClick: () => setTypography(DEFAULT_TYPOGRAPHY) }, t('typeReset'))),
      )
    }

    exports.apply = apply
    exports.inject = inject
    // BUG-004：适配层与联动判定导出（纯函数面，供测试直测；宿主消费 apply/inject 不受影响）
    exports.makeHostApi = makeHostApi
    exports.shouldCloseOnCurrentChange = shouldCloseOnCurrentChange
    // BUG-005：稳定响应式会话 hook 工厂导出（同上——测试经注入的 react mock 直测生命周期）
    exports.makeSessionsHookReactive = makeSessionsHookReactive
    // COMPAT-005 D1：诊断报告投影 + 客户端探测面常数导出（纯函数面，供测试直测载荷安全边界与
    // RB-03 代理信号构造——宿主消费 apply/inject 不受影响）
    exports.buildDiagReport = buildDiagReport
    exports.D_PROBE_ITEM = D_PROBE_ITEM
    exports.CLIENT_PROBES = CLIENT_PROBES
    exports.diagMinSupportSignal = diagMinSupportSignal
    exports.diagStyleProbe = diagStyleProbe
    // UX-065：主题纯函数/注册项/组件导出（仅测试直测；宿主消费 apply/inject 不受影响）
    exports.NV_THEMES = NV_THEMES
    exports.NV_THEME_STYLE = NV_THEME_STYLE
    exports.normalizeThemeId = normalizeThemeId
    exports.readTheme = readTheme
    exports.writeTheme = writeTheme
    exports.setTheme = setTheme
    exports.ThemePicker = ThemePicker
    exports.ThemeSettings = ThemeSettings
    // UX-066：写作排版纯函数/注册表/组件导出（仅测试直测；宿主消费 apply/inject 不受影响）
    exports.NV_TYPOGRAPHY = NV_TYPOGRAPHY
    exports.TYPOGRAPHY_FONTS = TYPOGRAPHY_FONTS
    exports.TYPOGRAPHY_SIZES = TYPOGRAPHY_SIZES
    exports.DEFAULT_TYPOGRAPHY = DEFAULT_TYPOGRAPHY
    exports.normalizeTypography = normalizeTypography
    exports.normalizeTypographyPatch = normalizeTypographyPatch
    exports.readTypography = readTypography
    exports.writeTypography = writeTypography
    exports.syncTypographyAttrs = syncTypographyAttrs
    exports.clearTypographyAttrs = clearTypographyAttrs
    exports.setTypography = setTypography
    exports.TypographyPicker = TypographyPicker
    exports.TypographySettings = TypographySettings
    // UX-067：设置页纯展示面 + 宿主抽屉令牌对账面（仅测试直测；宿主消费 apply/inject 不受影响）
    exports.SettingsPageView = SettingsPageView
    exports.VIEW_AREA_TOKEN_PROPS = VIEW_AREA_TOKEN_PROPS
    exports.VIEW_AREA_TOKEN_VALUES = VIEW_AREA_TOKEN_VALUES
    exports.store = store
    return module.exports
  },
})
