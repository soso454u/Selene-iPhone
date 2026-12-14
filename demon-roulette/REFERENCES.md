# 参考与许可核对

本项目只进行规则与架构研究，没有复制参考项目的整套源码、界面、素材或文案。

- [Agnes4m/nonebot_plugin_BR](https://github.com/Agnes4m/nonebot_plugin_BR)：检查提交 `31b943a4ac87ca00050d2398864686759a4fd8a6`。仓库包含 MIT License（Copyright (c) 2024 Agnes Digital）。主要参考双人回合、自射空弹续回合、刀/手铐/香烟/放大镜/饮料及随机发道具的行为；针对多人目标、上限、私有信息和非法行动原子性重新设计。
- [StreetTT/BuckshotRoulette](https://github.com/StreetTT/BuckshotRoulette)：检查提交 `24558cc126fafe8079e623d91a082af0b13299ff`。下载源码中未找到 LICENSE/COPYING 文件，因此不复制其代码或素材。仅参考“服务端持有对局、WebSocket 保留客户端身份、重连后重新发送状态”的抽象架构；其旧接口会发送完整弹仓，本项目没有沿用该做法。

规则服务及后续 Selene 接入代码均为本仓库独立实现。

## 渲染依赖

[Three.js 0.160.1](https://www.npmjs.com/package/three/v/0.160.1) 的 `build/three.min.js` 原样保存在 [vendor](../mini-games-pack/vendor/three-0.160.1.min.js)。[MIT 许可](../mini-games-pack/vendor/three.LICENSE) 随恶魔轮盘分包和离线脚本一并分发。星盘几何、纹理、着色器和界面均由本项目代码生成。
