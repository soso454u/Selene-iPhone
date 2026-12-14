# Selene · 恶魔轮盘规则服务

独立、无第三方运行时依赖的 Node.js 规则核心与 HTTP 服务。当前完成**第一阶段**；Selene 手机界面、本地单人 AI、Char 模型决策、WebSocket 和正式在线房间将在后续阶段接入，因此本版本还不会在游戏厅出现新卡片。

## 模块边界

- `core.cjs`：纯 JavaScript 权威规则。支持 2–6 个 `human`、`npc`、`char`、`smart-npc` 座位，管理弹仓、道具、生命、回合和胜负。随机源由宿主注入，浏览器本地权威适配器以后可以复用。
- `service.cjs`：房间、六位邀请码、座位凭证、房主权限、修订号和脱敏视图。凭证使用随机 192 位令牌，校验采用定长比较。
- `server.cjs`：仅使用 Node 内置模块的 HTTP API。默认只监听 `127.0.0.1:8787`，没有模型配置、密钥字段、后台计时器或外部网络请求。
- `index.cjs`：供测试及后续客户端/服务适配器复用的出口。

## 启动

需要支持原生 `fetch` 的现代 Node.js（开发验证使用当前工作区 Node）。

```sh
npm run start:demon-roulette
# 可选：DEMON_ROULETTE_HOST=0.0.0.0 DEMON_ROULETTE_PORT=8787 npm run start:demon-roulette
```

公开部署前应自行配置 TLS、访问控制、限流与持久化。默认内存房间在服务重启后消失；本阶段不承诺服务重启恢复，也不把对局写入 Selene 的 RP 聊天、现有小游戏记录或农场存档。

## 规则约定

- 每次装填 2–8 发，至少一实弹一空弹，顺序仅在服务端保存。所有座位能看到剩余总数、实弹数和空弹数，看不到弹仓数组。
- 向自己开出空弹保留回合；其他开枪情况按座位顺序交给下一名存活玩家。淘汰座位自动跳过，最后存活者获胜。
- `knife`：下一发实弹伤害从 1 变为 2；开枪后无论实空都复原，空弹不造成伤害。
- `handcuffs`：指定另一名存活玩家跳过一次回合，不能重复铐同一目标。
- `cigarettes`：恢复 1 点生命，不超过开局上限；满血时拒绝使用，不消耗道具。
- `glass`：只向使用者返回当前弹种；开枪、退弹或重新装填后失效。其他座位只能看到“使用了放大镜”，不会收到结果事件。
- `drink`：退出当前弹，不额外公开退出弹种，保留当前回合；退空后立即重新装填。
- 每名存活玩家最多持有 8 个道具。首次装填抽 1–4 个，后续装填抽 0–4 个，超出容量部分不发放。

## HTTP API

除创建、加入和健康检查外，请求使用 `Authorization: Bearer <seatToken>`，并在查询参数或 JSON 正文携带 `seatId`。令牌只在创建、加入和重连响应中返回，对局状态永远不会包含其他令牌或完整弹仓。

| 方法与路径 | 作用 |
| --- | --- |
| `GET /health` | 服务健康状态，不公开房间内容 |
| `POST /v1/rooms` | 创建房间与房主座位；正文：`name`、`kind?`、`maxSeats?`、`health?` |
| `POST /v1/rooms/:invite/join` | 加入座位；正文：`name`、`kind?` |
| `POST /v1/rooms/:invite/reconnect` | 用 `seatId`、`seatToken` 恢复原座位和最新脱敏状态 |
| `POST /v1/rooms/:invite/start` | 房主开始对局 |
| `GET /v1/rooms/:invite/state?seatId=...` | 获取该座位的脱敏状态 |
| `GET /v1/rooms/:invite/events?seatId=...&after=0` | 获取该座位有权查看的增量事件 |
| `POST /v1/rooms/:invite/actions` | 提交权威行动 |

行动正文示例：

```json
{
  "seatId": "s-...",
  "expectedRevision": 3,
  "action": { "type": "use-item", "item": "handcuffs", "targetSeatId": "s-..." }
}
```

开枪使用 `{ "type": "shoot", "targetSeatId": "s-..." }`。`expectedRevision` 用于拒绝模型或断线客户端基于旧状态提交的行动；冲突返回 HTTP 409 和新的 `currentRevision`，客户端应重新取状态，不应直接重放。非法目标、非当前回合、无道具、重复锯枪和满血治疗都不会改变规则状态。

所有行动建议，包括未来模型输出，都只转换成上述 JSON 并由 `core.cjs` 再验证。服务没有也不接受 API Key、Base URL、模型名或角色卡隐藏提示词。

## 后续接口边界

- 第二阶段用同一规则核心提供本地权威适配器，并接入现有 Shadow DOM 游戏生命周期。
- 第三阶段由 Selene 客户端读取角色上下文并调用已有 `Transport`；只把该座位可见状态和必要本局记忆发给模型，游戏服务永远不接触密钥。
- 第五阶段在房间服务上增加 WebSocket 广播与心跳，重连继续使用独立座位凭证和修订号，不改为客户端决定结果。
