# v0.1.82 验证记录

2026-12-14，本地 Node.js 24.15.0，Chrome 临时上下文，未接触真实存档或 VPS。

- `npm run build`、`git diff --check` 通过。按需、离线入口与分包由构建脚本生成。
- `npm test` 通过 266 项，覆盖原有规则、HTTP、两个 WebSocket 客户端、权限、Origin、过期 revision、心跳、限流、临时证书 HTTPS/WSS、令牌哈希及文件权限。CLI 测试实际启动两个先后运行的 Node 进程，验证 SIGTERM 后通过原凭证读回一致的未结束对局。
- `node mini-games-pack/tests/phone.cjs` 的按需版与离线版均通过，检查同机交接、六席、道具、结算、角色上下文、模型异常与暂停回收。
- `node mini-games-pack/tests/roulette-online.cjs` 在两个独立移动视口 Chrome 上下文中验证建房、邀请码、准备、双向行动、窥镜隔离、只读 HTTP 回退、刷新、替换服务并从磁盘恢复、继续对局到双方显示相同胜者。纯真人局未调用模型。另一局验证移除托管席、双方各自的模拟 Char 和本地 NPC 共同参与。
- 未在公网、两台实体设备、iPhone Safari 或 Ubuntu 24.04 / Node 26 的实际部署环境验收。模型测试使用模拟响应。单进程 JSON 方案未做并发负载测试。
