# 设置与配置

配置的唯一形状、存储后端、设置面板拆分与跨标签页同步。

## 设置数据链路

| 层         | 文件                                                           | 职责                                                                                         |
| ---------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 唯一形状   | `core/configSchema.js`                                         | `createDefaultConfig` / `normalizeConfig` / `serializeConfig` / `readConfig` / `OPTION_KEYS` |
| 字段规范化 | `core/configData.js`                                           | `normalizeEngine`、`normalizeCategories`、动作引擎 `copy*` / `open`、内置分类                |
| 存储       | `core/storage.js`                                              | 读写、变更监听、时间戳、`pullLatest`                                                         |
| 存储后端   | `core/storageBackend.js`                                       | GM API 与 localStorage 探测/读写                                                             |
| 运行时单例 | `stores/settings.js`                                           | `useSettings()`：`settingData`、`getMatchedRule()`、`savePartial()`、`reload()`              |
| 面板       | `components/SettingPanel.vue`                                  | 外壳：草稿、自动保存、拖拽、弹窗、快捷键                                                     |
| 跨标签页   | `app/settingsSync.js` + `composables/useRemoteSettingsSync.js` | 其他页面保存后同步/冲突提示                                                                  |

设置面板拆分的 composable（都在 `src/composables/`）：

- `useSettingsDraft` 草稿树（分类/引擎 + `_id`），保存时 `serializeConfig`
- `useAutoSave` 节流自动保存（文本输入仍显式提交）
- `useConfigIO` 配置文件编辑器：文本预览、文件导入、合并预览、导出
- `useSettingsDialogs` 分类/引擎弹窗的增删改
- `useUndoDelete` 删除后可撤销（最多 20 条，Ctrl+Z）
- `useDragSort` + `composables/drag/*` 拖拽排序（几何/FLIP/幽灵/自动滚动）
- `useRemoteSettingsSync` 跨标签页草稿同步

窄屏（≤560px）面板：列表固定单列，保证引擎名称完整；触屏且完全无法悬停
（`hover: none` 且 `any-hover: none`）时隐藏用不上的编辑/删除按钮、收回它们预留的 82px，
编辑与删除改从条目弹窗进入；选项区折叠成「选项」按钮（`SettingsOptions.vue` 的 `expanded`），
底栏压到「配置文件 + 关闭」一行，高度让给列表。
