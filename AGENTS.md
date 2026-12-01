# SearchEngineJump++ 项目索引

面向后续改动的速查表：先看这里定位文件与子文档，再按需读源码，避免每次从头扫全仓库。
结构变化时同步更新本文件与对应子文档。

## 快速命令

```bash
nub run dev            # 调试（watch 构建自包含产物 + 本地服务，管理器直连拉取）
                       # 安装的用户脚本叫 server:search-engine-jump，改完代码手动刷新
nub run build          # 只重新构建 dist，不动版本号
nub run lint           # ESLint
nub run test           # Vitest（happy-dom，仅测 JS 模块，不编译 .vue）
nub run release "feat: xxx" --push   # 每次提交即发布：升版本 → lint → test → build → commit → tag → push

# 版本号由 .dev/release.mjs 按系统时间生成，不要手改 vite.config.js
```

## 文档地图

| 文档                                                          | 内容                                              |
| ------------------------------------------------------------- | ------------------------------------------------- |
| [运行与界面](docs/architecture/runtime.md)                    | 启动/挂载链路、Shadow DOM、样式注入、UI 状态      |
| [设置与配置](docs/architecture/settings.md)                   | 配置形状、存储、设置面板 composable、跨标签页同步 |
| [跳转与取词](docs/architecture/jump.md)                       | 选区取词、关键词来源、跳转执行、复制/剪切动作     |
| [上下文操作](docs/architecture/context-actions.md)            | 长按/右键的图片搜图与链接操作、命中判定与浮层     |
| [站点适配、链接解析与图标](docs/architecture/integrations.md) | 站点规则、`%s` 自动补全、favicon                  |
| [测试](docs/guides/testing.md)                                | 测试索引与 Vitest 限制                            |
| [约定与坑](docs/guides/pitfalls.md)                           | 浏览器行为、站点兼容性与项目约定里容易踩错的地方  |

## 常见任务 → 先读哪些文件

| 任务                          | 阅读顺序                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 改启动/挂载、多实例、SPA 路由 | `docs/architecture/runtime.md` → `app/start.js` / `app/lifecycle.js`                                                         |
| 改 Shadow DOM、样式、浮层定位 | `docs/architecture/runtime.md` → `core/shadowDom.js` / `core/csp.js` / `core/floatPlacement.js`                              |
| 改跳转条外观/交互             | `JumpBar.vue` → `composables/useBarViewport` / `useScrollDrag` / `useStackSync` → `EngineCategory.vue`                       |
| 改设置面板                    | `docs/architecture/settings.md` → `SettingPanel.vue` → `useSettings*` / `components/styles/*.css`                            |
| 改配置格式/导入导出           | `docs/architecture/settings.md` → `core/configSchema.js` → `configData.js` → `useConfigIO.js` → `configMerge.js`             |
| 改存储/同步                   | `docs/architecture/settings.md` → `core/storage.js` → `storageBackend.js` → `app/settingsSync.js`                            |
| 改跳转/取词/复制              | `docs/architecture/jump.md` → `core/jump.js` → `core/selection.js` / `core/clipboard.js` → `JumpBar.getCurrentKeyword`       |
| 改长按/右键操作               | `docs/architecture/context-actions.md` → `app/contextMenu.js` → `core/contextAction.js` → `imageSearch.js` / `linkAction.js` |
| 加站点适配                    | `docs/architecture/integrations.md` → `data/sites/<站名>.js`（照抄 `bing.js`/`zhihu.js`）→ `core/applyRule.js`               |
| 改引擎链接解析                | `docs/architecture/integrations.md` → `core/engineUrl.js` → `EngineEditDialog.vue` → `test/engineUrl.test.js`                |
| 改图标获取                    | `docs/architecture/integrations.md` → `core/favicon.js` → `useEngineIcons` / `useEngineIconPreview`                          |
| 改弹窗行为                    | `composables/useModalA11y.js` + 对应 `*Dialog.vue`                                                                           |
| 发布                          | `.dev/release.mjs`；构建入口 `vite.config.js`（userscript 元数据在这里）                                                     |

## 必须遵守的约定

- `%s` 是关键词占位符（可多次出现），不要做 URL 编码，否则替换逻辑失效
- 所有配置读写必须经过 `configSchema` / `configData`，避免多处解释不一致
- 内置分类（`common` / `actions` / `image`）不可删除，`isBuiltinCategory` 统一判断
- 调试只有 `nub run dev`；版本号、`dist/` 产物由 `nub run release` 统一生成
- 每次提交都必须发布新版：直接用 `nub run release "..." --push` 产生提交，不要先 `git commit` 再补发布
- 复制页面文字必须用原生复制（划词快照 + `execCommand('copy')`），不要拿 `Selection.toString()` 当剪贴板内容

更多浏览器行为与站点兼容性记录见 [约定与坑](docs/guides/pitfalls.md)。

## 自动记录

- 每轮改动完成后，询问是否把获得的新信息、新状态写入文档。

## 自动提交

- 仅 git 仓库适用；当前目录不是 git 仓库时跳过提交询问。
- 每轮改动完成后弹窗询问是否提交。
- 提交前确认会话外改动；有则先问用户如何处理（仅本轮 / 一起 / 分批）。
- 仓库有发布脚本时走发布脚本，不先单独 `git commit`。
