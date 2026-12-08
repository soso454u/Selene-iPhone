# Selene 手机

给 SillyTavern 剧情用的外置小手机。和角色发消息、刷动态，也能把手机里发生的事带回正文。

## 安装

在 **酒馆助手（JS-Slash-Runner）→ 脚本** 新建 JavaScript 脚本，选择下面一种入口，粘贴一行代码，保存并启用。需要跨角色使用时可设为全局脚本。

### 自动更新（推荐）

```js
import 'https://gcore.jsdelivr.net/gh/soso454u/Selene-iPhone@main/dist/index.js';
```

跟随 `main` 分支。新版推送到 GitHub 后，等待 jsDelivr CDN 缓存刷新，再重新启用脚本或刷新酒馆即可；不需要填写版本号。CDN 缓存可能造成更新延迟。也可以直接复制[自动更新入口文件](dist/import-auto.js)。

### 固定版本（手动升级）

<!-- selene-fixed-start -->
```js
import 'https://gcore.jsdelivr.net/gh/soso454u/Selene-iPhone@v0.1.37/dist/index.js';
```

当前版本：**v0.1.37**。直接点击代码块右上角复制即可，无需手动填写版本号。固定版本不会自动跟随后续更新；升级时复制这里的新入口，也可以直接复制[当前固定版本入口文件](dist/import.js)。
<!-- selene-fixed-end -->

也可以粘贴[本地完整脚本](dist/Selene手机.js)的全部内容。同一时间只启用一个入口。不要同时启用固定版本和自动更新两个入口。

## 开始使用

1. 打开角色聊天，点悬浮手机图标，在「设置 → 连接与模型」选择酒馆当前连接，或配置独立 API。
2. 从「通讯录」进入聊天，发送消息后点右上角的 **星星**，让角色回复。
3. 想把手机记录带到下一条酒馆正文，在「设置 → 正文同步」开启自动交接。想在正文里显示气泡和动态卡片，按[联动资源说明](iMessage线上规则/使用说明.md)安装。

## 主要功能

- **私聊和群聊** · 发消息、表情和图片，按需生成角色回复。
- **正文双向同步** · 读取正文里写出的手机事件，也能把选中的手机记录带入下一条正文。
- **社交动态** · 在剧情里模拟朋友圈、小红书、抖音、微博、论坛和 X，生成动态与评论。
- **角色手机** · 查看或生成角色的聊天、备忘录、浏览记录和购物车。
- **相册与生图** · 自配生图服务，生成并保存剧情配图。
- **生活应用** · 钱包汇总当前可见剧情中的红包与转账（待领取、退回和金额不明不计入已确认净额）；共同清单与生活订单可手动添加、编辑、完成和移除，并随当前聊天备份。剧情天气读取明确剧情场景，可手动覆盖；均不涉及现实付款、订单或定位。
- **个性化** · 更换桌面图标、名称与大小，长按拖动桌面图标、组件和底栏顺序，换壁纸、头像和聊天背景，让手机时钟跟随剧情时间。设置 → 外观 → 手机主题可选择默认、曜石拟物、手账拍立得、千禧果冻、复古掌机。四套可选主题统一状态栏、线条图标、桌面、锁屏、设置与聊天通用控件，同时保留自定义图片、壁纸和原有应用布局。长按桌面可添加纪念日 / 倒计时组件，分别选择剧情日期或设备日期。

## 页面导览

实际界面搭配示例剧情，每张可单独用于发帖。[下载全套介绍图](assets/selene-feature-guide.zip)

![聊天](assets/feature-guide/01-chat.png)

![正文同步](assets/feature-guide/02-sync.png)

![社交动态](assets/feature-guide/03-social.png)

![角色手机](assets/feature-guide/04-character-phone.png)

![生图与相册](assets/feature-guide/05-image.png)

![壁纸与剧情时钟](assets/feature-guide/06-appearance.png)

![正文 iMessage 互动](assets/feature-guide/07-imessage.png)

更多用法见手机内「设置 → 作者说明」。[历史长版 README](https://github.com/soso454u/Selene-iPhone/blob/cb687fe8ee90f7226ad60975ef5a2d2e92503b84/README.md)

作者：Selene海莉 · Discord @beauty_co
