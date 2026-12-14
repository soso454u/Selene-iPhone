# Selene 小手机 · 摸鱼游戏厅（手机集成版）

在项目根目录运行 `npm run build`。`dist/index.js` 与 `dist/games/` 一起部署，按需导入游戏和图片。`dist/Selene手机.js`、`dist/外置小手机.js` 可单独粘贴使用，已内嵌资源，点击后才执行对应模块。`apps.cjs` 定义入口，`phone.cjs` 处理导航、隔离和页面生命周期，`build.cjs` 生成分包与大厅卡片。安装了 playwright-core 与 Chrome 的环境可从项目根目录运行 `node mini-games-pack/tests/phone.cjs` 验证两个入口。

游戏存档沿用浏览器原有键名，按酒馆宿主页的来源共享。独立预览若使用 file://、其他域名或端口，浏览器会隔离这些存档。接入不会自动搬移或重置它们。

## 试玩

打开 `preview.html`，从桌面进入摸鱼游戏厅、萌宠农场、Q版形象、奇迹盲盒或小熊食堂。页面使用浏览器本地存档。已有进度请在原来的浏览器和同一地址查看。手机集成不依赖此预览页。

### Q 版形象

- 轻点人物，在常规取景和大头像间切换。矢量为半身，像素为全身。导出 PNG 使用当前取景，分辨率为 512×512。换装时可保持大头像查看五官。存入衣橱时使用常规取景。跑酷根据衣橱配置绘制像素背影。
- 在形象下方点「兑换码」，输入 `SELENE-ALL` 开启全衣橱试穿。点「试穿中 · 退出」恢复原有盲盒解锁范围。试穿状态单独保存在本机，已保存的形象会保留。兑换只控制衣橱选项，不会赠送抽奖次数、金币或关卡进度。
- 发型页提供奶茶月牙等 5 套预设。随机搭配有机会不戴额外配饰。最多保存 12 套，满后需要先手动整理。

### 联动与玩法

- 月光琴阶按章节选曲，通过 Selene 的队列和搜索接口匹配歌曲。点击开始后倒数三秒，自由点按依次点最下方深色键，节奏演奏可点按、长按、滑奏，漏三键后可从曲头重试。进入游戏后才请求 Selene 播放器 2.10.152+ 的 `getBeatMap`。自动拍点可在本局接入。点音符可开关按键音。旧版播放器、音频不可读或识别失败时可手动设置 BPM 或轻点跟拍。无音乐也能练习。
- 本地联调在项目根目录运行 `SELENE_PLAYER_DIR=/播放器解压目录 node mini-games-pack/tests/player.cjs`，需要 Chrome、playwright-core 和 jquery。测试页只加载本地构建和临时合成音频。

- 农场点农夫可单独切换矢量、像素或跟随衣橱。20 种作物的基础成熟时间为 1 至 12 小时，每季收获 5 至 18 份。1 级可种小白菜和玉米。天气、照料、宠物和再生季会影响时间，旧地块保留原倒计时。12 种田间奇遇不会连续重复，错过不扣收成。
- 食堂可从桌面或农场打开。来客根据现有库存和练习菜随机点单，吃完后离开，队伍自动前移。按订单加料，翻炒三次，指针进入绿区时出锅，再点餐盘上菜。20 种作物对应 20 道菜，上菜时才消耗一份库存。查看菜谱不会更换订单。在菜谱里勾选金色食材后，下一单起客人也可能点到金色食材。空仓可做葱花蛋炒饭、奶香布丁或黄油煎蛋。
- 暮光海桥可横拖自由移动、上划跳跃、下划滑铲。局内选角时暂停。沿用 `subway-runner` 记录。
- 地牢步战主线共 60 章、300 层。点章名可直接选择已解锁的章节。每章 5 层，前四层清怪后走上楼梯选强化，最后一层击败首领和全部守卫后解锁下一章。第二章起有绿十字回血和蓝闪电刷新技能，首领有十字、斜角、近身和交替四种震地方式。
- 地牢按章保存，三个难度共享解锁进度。每章满血开始，强化只在本章生效，战败或中途退出后从本章开头重试。旧版已通关的存档从第 6 层继续。每日挑战保留 5 层短局，按日期和难度生成地图，不推进主线。
- 俄罗斯方块可左右拖动，点按或上滑旋转，慢下拖加速，快速下滑或按空格直落。节拍地牢、无尽陷阱塔可滑动或点击画面确定方向，电脑可用方向键或 WASD。
- 毛线、三消、叠叠乐、吃豆人、推箱子各 300 关，拼图为 100 个主题 × 3 种难度。毛线块侧边或底部露出时也可以拆。对局页固定，长列表在各自区域内浏览。

## 模块

- `game-center.js` 负责大厅与游戏切换。`games.css` 提供基础样式，`styles/` 存放各页面样式。
- `avatar-app.js`、`games/avatar-maker.js` 负责衣橱。`shared/vector-doll.js` 处理半身 SVG，`shared/wardrobe-roll.js` 负责搭配。`shared/doll-parts.js`、`shared/doll-hair.js` 和 `shared/pixel-doll.js` 用 80×80 像素格合成部件，生成 SVG 和跑者 Canvas 帧。
- `shared/runner-art.js`、`shared/pixel-kit.js`、`shared/scenery.js` 分别绘制海桥、公共像素素材和拼图场景。`shared/swipe.js` 和 `shared/ui-icons.js` 提供手势及 SVG 图标。
- `farm-app.js`、`games/homestead.js`、`shared/farm-activities.js` 负责农场与食材结算。`kitchen-app.js`、`shared/bistro-orders.js`、`shared/bistro-art.js` 和 `shared/bistro-dishes.js` 负责食堂流程与插画。
- `blindbox-app.js`、`drops.js`、`badges.js`、`floating-buddy.js`、`anticheat.js` 负责盲盒、铭牌、桌宠与游戏记录联动。

## 游戏厅（17 款）

| 分类 | 游戏 | 文件 |
| --- | --- | --- |
| 益智创作 | 恶魔轮盘（同机真人、Char/NPC，或 2–6 台设备纯真人/混合在线房间） | `games/demon-roulette.js`、`shared/roulette-*.js`、`styles/demon-roulette.css` |
| 动作街机 | 月光琴阶（选曲闯关、当前曲目或无音乐练习） | `shared/moon-songs.js`、`games/moon-keys.js`、`styles/moon-keys.css` |
| 动作街机 | 暮光海桥 | `games/subway-runner.js` |
| 动作街机 | 水晶俄罗斯方块 | `games/tetris.js` |
| 动作街机 | 迷宫吃豆人 | `games/pacman.js` |
| 像素冒险 | 地牢步战 | `games/dungeon-tactics.js`、`shared/dungeon-campaign.js` |
| 像素冒险 | 弹幕幸存者 | `games/bullet-survivor.js` |
| 像素冒险 | 节拍地牢 | `games/rhythm-dungeon.js` |
| 像素冒险 | 无尽陷阱塔 | `games/trap-tower.js` |
| 像素冒险 | 宿舍防线 | `games/dorm-defense.js` |
| 休闲消除 | 像素毛线团 | `games/pixel-cars.js` |
| 休闲消除 | 甜点消消乐 | `games/match3.js` |
| 休闲消除 | 软萌叠叠乐 | `games/tile-match.js` |
| 休闲消除 | 合成大西瓜 | `games/suika.js` |
| 休闲消除 | 奶油 2048 挑战 | `games/merge2048.js` |
| 益智创作 | 华容道拼图 | `games/jigsaw.js` |
| 益智创作 | 暖木推箱子 | `games/sokoban.js` |

## 回归检查

在本目录运行 `node tests/levels.cjs` 检查关卡数据、可达性、部件和菜品输出。浏览器测试需要本机 Chrome 和可供 Node 加载的 `playwright-core`，使用独立临时浏览器上下文。

```sh
node tests/wardrobe.cjs --preview
node tests/preview-smoke.cjs --preview
node tests/hair.cjs
node tests/looks.cjs
node tests/layers.cjs
node tests/controls.cjs
node tests/mobile.cjs
node tests/dungeon.cjs --preview
node tests/screenshots.cjs
```

`wardrobe.cjs` 检查两种取景、试穿和 PNG，带 `--preview` 时输出 `tests/expressions.png`。`preview-smoke.cjs` 检查 16 款游戏和各 App 跳转，`mobile.cjs` 测试 320×568 的布局与运动，`screenshots.cjs` 输出 `tests/preview.png`。

`tests/fox.html` 可放大观察狐尾和投影，支持暂停、慢放和逐帧查看，不读写存档。`layers.cjs` 检查动作投影，`controls.cjs` 检查触控、键盘和点击。

`levels.cjs` 检查地牢三个难度的地图连通性、布局和首领分布。`dungeon.cjs` 在独立浏览器中模拟清怪，验证旧档续玩、选章、强化、每日挑战、最终层结算和小屏布局。带 `--preview` 时输出 `tests/dungeon.png`。
