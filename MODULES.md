# Selene 小手机维护索引

`src/main.cjs` 连接宿主、读写数据并分发操作。`src/ui.cjs` 创建手机与 Shadow DOM，`navigate()` 切换页面，`render()` 根据状态绘制。拆出的视图通过文件末尾的 `Object.assign(Phone.prototype, …)` 共用同一个手机实例。新增源码模块要登记到 `scripts/build.cjs`。

| 需要调整的地方 | 源文件与职责 |
| --- | --- |
| 入口与桌面 | `src/app-catalog.cjs` 汇总应用，`home-layout.cjs` 定义默认顺序，`home-board.cjs` 计算排布。`home-view.cjs` 渲染和复用桌面，`home-editing.cjs` 处理长按和跨页，`home-widgets.cjs` 管理组件与图标。编辑状态改变时还要检查 `ui.cjs` 的 `reuseHome`。 |
| 悬浮与移动端 | `src/phone-viewport.cjs` 管理拖动、缩放、键盘和 TauriTavern 安全视口。`icons.cjs` 提供月牙与通用图标，`launcher-icons.cjs` 提供彩色应用图标和小手机样式的悬浮图标。`phone.css` 和 `skins.css` 为基础样式，`launcher.css` 管桌面与入口，`app-pages.css` 管内页。消息列表保留基础样式。 |
| 现实联动 | `src/real-link.cjs` 提供城市、天气请求、专注时间、日历文件、台词图片和文件交付等函数，`real-app.cjs` 绘制「同频」，并用 `armFocus` 管到点提醒（开关 `focusNotify`，每个聊天一个一次性定时器，关闭或卸载时清除）。开关为 `realLink`，记录存为 `extra.real`，与扩展应用共用分支校验和正文摘要队列。城市只存本机键 `selene_phone_real_place_v1`，不进设置与备份。 |
| 抽签与日历 | `src/fortune.cjs` 存签文并按日期、角色和聊天抽取，同一池用完一轮才重复。`src/story-calendar.cjs` 汇总约定、订单和纪念日小组件，只读现有记录，不另存数据；订单的可选日期为 `life.orders[id].targetDate`。两者归 `extraApps` 开关。 |
| 联系人扫描 | `contact-scan.cjs` 本地提取当前角色卡、启用的世界书和最近 30 条正文中的候选，`ui.cjs` 预览勾选，`main.cjs` 对当前聊天的 `{scope}:contacts` 去重追加。原有档案自动识别在 `context.cjs`。 |
| 社交互动 | `src/social-views.cjs` 绘制六个平台，`story-social.cjs` 处理正文卡片互动，`social-counts.cjs` 汇总原始计数、名单和用户操作。`main.cjs` 写互动，`event-index.cjs` 按作者或帖子查记录，`story-auto.cjs` 处理本轮公开片段、分开生成评论与本地私密记录，`sync.cjs` 接入正文提示，`main.cjs` 通过 `{scope}:story-auto:{tail}` 防重复请求，`media.cjs` 取每人的最新状态。`phone-preset.cjs` 与 `batch-phone.cjs` 分别负责单次和批量生成。 |
| 生图 | `src/image-settings.cjs` 管设置，`image-v3.cjs` 存默认 XML，`image-v2.cjs` 保留用于升级识别，`image-rules.cjs` 识别旧默认，`image-styles.cjs` 存 A–K。`context.cjs` 组装文字任务，`image-adapter.cjs` 将每张图的 `aspect` 转为接口尺寸，`image-service.cjs` 发送图片请求。`inherit` 表示不叠加额外画风。 |
| 游戏生命周期 | `mini-games-pack/apps.cjs` 注册入口，`phone.cjs` 隔离挂载、暂停与回收，`build.cjs` 将游戏、样式和资源打成分包。`game-center.js` 管大厅，`badges.js` 管铭牌，`drops.js` 管盲盒和宠物。`preview.html` 只用于开发。 |
| 恶魔轮盘 | `demon-roulette/core.cjs` 保持 2–6 座权威规则与脱敏视图，`service.cjs` 管邀请码、令牌哈希、房间订阅与恢复，`realtime.cjs` 管 WS/WSS 按席同步和心跳，`store.cjs` 管原子 JSON 房档，`server.cjs` 管 HTTPS、访问认证和限流，`guests.cjs` 签发和验证访客凭证，`official.json` 只配置公开 HTTPS 地址，`load-test.cjs` 用于本地压测。游戏包内 `roulette-online.js` 管游戏专用连接与原座位凭证，`roulette-online-table.js` 接入在线桌；本地规则桌仍为 `roulette-table.js`。`games/demon-roulette.js`、`roulette-seats.js`、`roulette-scene.js` 和 `styles/demon-roulette.css` 管本地/在线界面与生命周期。角色上下文见 `src/main.cjs` 的 `rouletteChar`，模型密钥不进入联机服务。战绩仍在 `minigames_records_v1`，联机凭证独立存于 `selene_phone_demon_roulette_online_v1`。部署见 `demon-roulette/README.md`。 |
| 琴阶与桌宠 | `mini-games-pack/games/moon-keys.js` 和 `styles/moon-keys.css` 管四轨点奏，`mini-games-pack/shared/moon-songs.js` 收录章节曲目。游戏包内的 `shared/moon-chart.js` 负责拍点编排和媒体时钟，`shared/moon-roll.js` 管分组滚动和音符复用，`shared/moon-stage.js` 负责全屏、旋转和触点映射，`mini-games-pack/phone.cjs` 提供琴阶页面挂载与视口，`shared/moon-touch.js` 负责手势和命中特效，`shared/moon-art.js` 提供缓存的 SVG 琴键。`src/music-island.cjs` 提供播放桥，拍点协议见 `mini-games-pack/PLAYER-BEATS.md`。`mini-games-pack/floating-buddy.js` 管主屏、预览之间的相对定位。 |
| 具体游戏 | `mini-games-pack/games/homestead.js` 管土地与收获，水彩背景见 `assets/farm-watercolor.jpeg` 和 `styles/farm.css`，意外见 `shared/farm-activities.js`。`games/avatar-maker.js` 与 `styles/collection.css` 管造型，`games/subway-runner.js` 仅绘制跑者，`games/merge2048.js` 和 `styles/casual-games.css` 管棋盘及滑动。 |
| 新手引导与更新 | `src/onboarding.cjs` 定义 3 套玩法预设（轻量纯聊 / 社交吃瓜 / 全功能沉浸）与首次启动判定；`src/resources.cjs` 的 `inspectLinkageHealth` 负责「设置 → 正文同步」联动资源健康自检；`src/updater.cjs` 负责固定版本更新检测与新版/引导壳入口代码生成；`src/chunk-loader.cjs` 按需加载使用指南和联动资源，粘贴版内嵌这两项。免安装体验页位于 `docs/index.html`。 |
| 双模型路由与容错 | `src/api-profiles.cjs` 的 `resolveTaskConnection` 支持按任务类型将低负载请求路由至轻量 API 方案；`src/api.cjs` 的 `parseLenientJson` 提供尾逗号/代码块/未转义引号修复与截断抢救；`src/batch-phone.cjs` 的 `parseBatchResilient` 支持按栏目独立解析并在 UI 中单独重试失败栏目。 |
| 存储清理与脱敏迁移 | `src/storage.cjs` 的 `storageStats` / `cleanupStorage` 统计 IndexedDB 媒体与草稿占用并确认后清理已全部保存超过 7 天的生成草稿和无相册引用的图片，保留背景和壁纸；`src/portable.cjs` 的 `exportDesensitizedConfig` / `importDesensitizedConfig` 导出/恢复脱敏全量配置，`visibleBrowserPages` / `pruneRollbackPrefs` 防止酒馆回溯删楼或切换 Swipe 后的剧透残留。 |
| 发布与工程化 | `package.json` 与 `src/about.cjs` 同步版本，`src/user-guide.cjs` 同时供应用和说明书使用。修改源码后运行 `npm run build`（同步生成 `dist/manifest.json`、`dist/loader.js`、`dist/chunks/*.js` 与 `presets/`），不手改 `dist/`。自动化发版流水线见 `.github/workflows/release.yml`。 |

## 排查存档

先核对设备、浏览器或 WebView、协议、域名和端口。不同来源的 localStorage 可能互不可见。原键使用 `selene_phone_` 前缀，农场为 `homestead_v2`，背景为 `homestead_bg_v1`，记录为 `minigames_records_v1`，衣橱为 `saved_avatars_v1`，盲盒为 `drops_state_v1`，宠物为 `equipped_pet_v1`，铭牌为 `user_equipped_badge_v1`。先备份再排查，切勿用新档覆盖旧档。

## 验证

运行 `npm run build`、`npm test`、`git diff --check`。能加载 `playwright-core` 且装有 Chrome 时，运行 `node mini-games-pack/tests/phone.cjs` 检查按需与离线入口，`node mini-games-pack/tests/preview-smoke.cjs` 检查独立开发页。两者都使用临时浏览器环境。前者加 `SHOTS=1` 可保存截图到 `/tmp/selene-*.png`。
