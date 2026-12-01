# 上下文操作（长按 / 右键）

图片搜图、链接操作的命中判定、动作来源与浮层呈现。

- 入口：`app/contextMenu.js` 在 `document` 捕获阶段识别长按手势（`LONG_PRESS_MS` 内无位移），
  只注册一次；懒启动时先 `openContextAction()` 再 `requestBoot`，保证挂载时能读到命中状态
- 右键：同样弹出跳转条，但**不拦截原生菜单**（不 `preventDefault`），两者并存；
  跳转条自身的右键直接放行，避免浮层里再弹一次
- 命中优先级：图片作为主模式（链接里常包着图片），同时解析外层链接；
  图片有可用引擎时，同一「操作」分类内再补上链接的复制/打开。
  链接只接受 http(s)、mailto、tel，页内锚点与 `javascript:` 不接管
- 判定：`core/contextAction.js` 汇总模式配置与长按判定（`isLongPressMove` 位移超阈值取消）；
  图片解析在 `core/imageSearch.js`（`<img>` 的 `currentSrc` → `src` → 懒加载 `data-*`；
  按下目标不是 img 时按坐标向上找被链接/标题浮层盖住的图片，再向上 4 层找 `background-image`），
  链接解析在 `core/linkAction.js`（返回 `{ url, text, element }`；标题优先取链接内的
  `h1~h6` 与 `[role="heading"]`——移动版 Google 搜索结果的标题是后者，不认它会把标题和地址拼在一起）；
  内联缩略图（`src` 本身就是 `data:image`，Google 图片常见）也算图片命中，按自然尺寸排除
  1x1 占位图；识图引擎靠 URL 取图，抓不到这种地址（Lens 的 `uploadbyurl` 回 “No image at the URL”，
  从第三方站点把字节直传 google.com 又被 403 挡回），因此命中内联图片时不显示「搜图」分类；
  「打开图片」直接把命中的图片地址交给浏览器（内联图片即 `data:image` 原样打开）
- 引擎来源：`getContextEngines(settingData, mode)` 过滤隐藏项与空项；
  图片模式取「搜图」分类（`IMAGE_CATEGORY_KEY = 'image'`），链接模式取「操作」分类
  （复制 / 打开）；链接动作同样取「操作」分类配置，追加在同一分类内并标明作用目标；
  没有可用引擎时该模式不接管
- 呈现：复用跳转条，`stores/contextAction.js` 提供 `{ active, mode, keyword, url, link, element }`；
  开启「跟随选区」时与划词条共用简洁/极简形态（极简下收起为图标），关闭时整条展开；
  点击外部/Escape 关闭，滚动时继续跟随命中的元素，跳转或「一键打开」后自动收起
- 动作目标：`contextActionTarget(mode, action, hit)` 统一决定复制内容与打开地址——
  图片模式「复制图片」复制图片本身（取不到时回退地址）、「打开图片」新标签打开图片；
  链接模式拆成「复制链接标题」「复制链接地址」两项，分别复制链接文字与 URL，「打开链接」新标签打开链接；
  「选中链接标题」把标题变成页面上的浏览器选区，浮层顺势从上下文操作条转为划词菜单
  （`linkAction.selectLinkTitle` → `selection.selectElementText`，优先选链接内的标题节点，
  与复制标题认定的文字一致；`JumpBar.enterSelectionMode` 清掉命中状态并按新选区重设关键词与锚点）；
  动作是否出现先由 `isActionAvailableInMode`（场景是否适用）、再由触发条件 `isActionTriggered` 共同决定；
  纯图片链接没有标题时不再单列「复制链接标题」「选中链接标题」；
  图片包在链接里时，「操作」分类内按设置里拖出的顺序排列，同一动作对图片与外层链接各出一条时图片在前
  （`contextActionEngines`）；链接动作带 `contextTarget: 'link'`，
  链接模式的目标直接用命中状态，图片模式的外层链接目标改由 `contextLinkHit` 提供，
  外层链接地址与图片地址相同时该函数返回 null（链接动作与图片动作重复，不再列出）。
  条目本身的名称、顺序、显隐全部取自「操作」分类的设置（`contextActionEngines` 不再按场景覆盖名称，
  改名后浮层立即同步；只有「复制图片」在浮层里用命中的图片当图标），
  悬停提示用 `actionTargetHint` 只显示这次实际作用的目标内容
- 悬停提示：`actionTargetHint(mode, action, hit)` 给出这次实际作用的目标内容，
  长按链接/图片、划词条、内嵌条搜索框共用同一套模板（超长目标截断到 `HINT_TARGET_MAX`）；
  内嵌条的搜索框关键词靠 `input`/`change` 事件同步进 `searchInputKeyword`
- 提示呈现：`composables/useHoverTip.js` 维护单实例状态，`components/HoverTip.vue`
  在条目右侧渲染与下拉面板同材质的提示卡（右侧放不下翻到左侧）；
  悬停 100ms 出现、相邻条目间直接接管不闪烁，滚动/按下指针时收起；
  触屏（`isMobileDevice`）无法悬停，动作条目的目标内容以子菜单样式小卡直接跟在文字右侧
- 动作说明与触发条件：`core/contextAction.js` 的 `ACTION_ENGINE_EFFECTS` 给出「操作」文案（做什么）；
  支持哪些触发条件、默认勾选哪些由 `configData.js` 的 `ACTION_TRIGGERS` 决定，
  勾选结果存进引擎的 `triggers`（`normalizeEngineTriggers` 白名单校验，空数组表示整个操作关闭）。
  设置弹窗标题为「编辑操作」：「触发条件」是可展开的勾选下拉（摘要用斜杠连接），
  「操作」是只读字段；悬停提示由 `actionEngineTip(engine, t)` 用勾选项合成
- 触发条件 id 与运行时的对应：普通条走 `modeTriggerId`（划词 `selection` / 搜索框 `input`，
  打开链接用 `keyword`），上下文条走 `contextTriggerId`（图片/链接 × 长按 `long` / 右键 `menu`）；
  手势来源由 `app/contextMenu.js` 写入 `contextAction.source`；`getContextEngines` 也按触发条件过滤，
  全部关闭时该模式不再接管长按/右键
- 可见性：`isBarCategoryVisible(key, enabled, mode)` 决定分类是否上跳转条——
  图片模式显示「搜图」分类（没有可用识图引擎、或命中的是内联图片时整个分类不出现），
  并允许「操作」分类按显示开关出现；链接模式只显示「操作」；
  普通模式按显示开关决定且永不显示「搜图」分类；非上下文模式下「打开」只在当前
  关键词（选区或搜索框）含链接时出现
- 模式切换：长按可能发生在跳转条已挂载之后，`JumpBar` 监听命中模式的变化，
  切换时刷新关键词、锚点与显隐，无需重建 Vue 应用
