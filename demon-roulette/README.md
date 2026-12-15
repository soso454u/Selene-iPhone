# Selene · 恶魔轮盘联机规则服务

沿用 `core.cjs` 的 2–6 座权威规则，新增真人跨设备 WebSocket 房间。纯真人局不需要 Char、NPC 或模型；Char / NPC 是可选座位，由添加它的 Selene 客户端管理和决策。服务不接收模型密钥、角色卡正文或 RP 聊天记录。

## 模块

- `core.cjs`：原有弹仓、道具、伤害、回合、胜负与按席脱敏规则，本次未修改。
- `service.cjs`：邀请码、座位令牌哈希、房间权限、公开对白、连接状态、订阅与快照恢复。
- `realtime.cjs`：按连接认证多个本机座位，分别推送脱敏视图；行动校验、心跳、断线重连和原座位替换。
- `server.cjs`：HTTP/HTTPS 与 WS/WSS、服务器访问口令、CORS 和分桶限流。
- `store.cjs`：单进程 JSON 房档，串行写入、临时文件原子替换、文件权限 `0600`。
- `mini-games-pack/shared/roulette-online.js`：游戏专用服务器配置和座位凭证，存于 `selene_phone_demon_roulette_online_v1`，不读取 Selene 模型设置。
- `roulette-online-table.js`：把在线脱敏状态接入原有星盘、Char 决策和本地 NPC 策略。

## 官方公共服与自建服

新用户进入联机页默认选官方公共服。已有自建配置继续使用原地址和座位。切换模式会断开当前连接，两套身份、访问凭证和房间分开加密保存，切回后自动恢复原座位。本地对局不读取服务目录，也不需要联网。在线页可见时约每 30 秒查询一次健康状态。

**发布地址**保存在 main 分支的 [official.json](official.json)，只放公开的 HTTPS 根地址。客户端通过 jsDelivr 读取该文件，固定版也跟随这个地址配置。若设置为 `{"url":""}`，插件会显示官方尚未开放。先完成下方部署、跨来源验证、外网健康检查和实体设备验收，再将 url 更新为实际地址，等待 CDN 刷新。切勿填入密钥、用户名、查询参数。目录请求不携带玩家凭证，地址变化时已有座位不会被转发到新地址。

### 公共模式配置

复用下方静态用户、systemd、HTTPS 和 Nginx 配置。**自建服升级也要复制 guests.cjs**，不需要启用访客模式。公共模式在同一份 server.env 中另外设置以下值。

| 环境变量 | 公共服配置 |
| --- | --- |
| `DEMON_ROULETTE_GUESTS` | 设置为 1。省略时保留自建共享口令模式。 |
| `DEMON_ROULETTE_GUEST_KEY` | 在服务器上用 `openssl rand -hex 32` 独立生成 HMAC 签名密钥，仅存于服务端。 |
| `DEMON_ROULETTE_ACCESS_TOKEN` | 再独立生成一个随机值，仅运维读取 /health/details 使用。绝不发给玩家。 |
| `DEMON_ROULETTE_DATA_FILE` | 指向单独的 `/var/lib/selene-roulette/public-rooms.json`。自建旧档继续由自建模式读取，模式不匹配会停止启动。 |
| `DEMON_ROULETTE_ALLOWED_ORIGIN` | 仅自建模式使用。v0.1.86 起公共访客模式忽略此变量，原有列表不再限制公共服。 |
| `DEMON_ROULETTE_MAINTENANCE` | 设为 1 后重启，保留健康检查，暂停签发和游戏请求、拒绝新 WS。取消后重启。 |

公共模式必须配置 TLS，或使用回环监听和可信的 HTTPS 反代。Nginx 必须覆盖 X-Forwarded-For。不要把公网客户端提交的转发头直接作为限流依据。反代应保留 Origin 并将 OPTIONS 转发给 Node，不要额外添加 CORS 响应头。

### 浏览器来源策略

升级时更新服务端并重启。仅 `DEMON_ROULETTE_GUESTS=1` 启用动态策略。单独设置 `DEMON_ROULETTE_PUBLIC=1` 仍按公网自建服校验白名单。

- HTTP 请求、OPTIONS 预检和 WebSocket 握手共用校验。Origin 使用酒馆页面的来源，允许规范的 HTTPS 域名或 IP 及非默认端口。HTTP 仅允许 `localhost`、`127.0.0.1`、`[::1]`。公共访客模式额外精确接受 TauriTavern 的 `tauri://localhost`，不包含 `http://tauri.localhost` 或其他自定义来源。连接公共服仍需 HTTPS/WSS。
- 通过时按实际来源返回 `Access-Control-Allow-Origin` 和 `Vary: Origin`，不开放跨站 Cookie。预检不授予游戏权限。拒绝 `Origin: null`（如部分沙盒页面）、多来源及带路径的值，返回 403。缺少 Origin 的原生请求仍可使用协议，认证和限流照常执行。
- 任何 HTTPS 网站都能申请访客，非浏览器客户端也能伪造来源。请监控签发量和连接数，保留 IP、访客及座位限制。需要限定网站时使用自建模式。

### 访客生命周期与限流

- `POST /v1/guests` 发送空 JSON 对象，返回 guestToken、expiresAt（毫秒）和 refreshToken。访问凭证有效 30 分钟，续期凭证有效 7 天。向同一路径发送 `{refreshToken}` 可获得同一随机身份的新凭证。两类凭证不能互换。服务使用无状态签名，旧续期凭证在有效期内仍可使用，不要分享。
- HTTP 通过 X-Selene-Access、WS 通过 hello.accessToken 传递访客访问凭证。连接到期返回 4408，客户端续期并重新同步。恢复座位同时需要匹配的访客身份和该席独立令牌。邀请码只用于找到房间，不能代替两种认证。续期凭证过期或丢失后无法证明原身份；点「退出房间」清除失效座位后可重新建房或加入大厅。
- 每个 IP 每分钟最多申请 12 次新身份、续期 30 次，每 10 分钟最多提交 8 次建房。每访客每分钟最多建房 4 次、加入 12 次、连接认证 10 次，每 10 秒最多 30 次游戏操作。另有下方通用 IP 和座位限流。未完成认证的连接全局最多 32 条，每 IP 最多 4 条。
- 每个访客最多同时参与两个未结束房间、保持两条已认证连接。同一房只占一个真人席，托管席须由本人认证添加。重复连接恢复原座位。共享网络可能触发 IP 限制，免注册无法保证一人一号，不能完全阻止分布式滥用。
- 公共模式默认最多 128 条连接、96 个保留房间。参考 [本机压力记录](VERIFICATION.md)，双人满连接时最多 64 个同时在线的双人房，另外预留离线与结算房位。此为试运行限制，非公网承载保证。可通过下方两个容量变量调整。

### 数据保留、维护与恢复

房档包括公开称呼和类型、房间及权威游戏状态（含隐藏信息）、最近 300 条规则事件、最近 80 条公开对白、随机访客标识、座位令牌哈希及时间。服务不保存原始访客令牌、模型 API Key、角色卡正文、提示词或 RP 聊天记录。主动输入或模型生成的公开台词仍会入档，请勿在台词里放隐私。IP 限流记录位于内存。代理及主机日志另由运营者管理。

公共服每分钟清理一次。按上次游戏或大厅变更计算，大厅闲置 30 分钟、进行中闲置 24 小时、结算后 1 小时清理，即使连接未断也会过期。心跳不延长保留时间。备份不随在线清理删除，建议加密、限制读取并设置独立保留期限。

故障时先查看详细健康指标和磁盘空间。正常停止服务，保留当前房档副本，恢复同模式的最近可用房档及原签名密钥，确认文件为 selene:selene 0600 后启动单进程。签名密钥轮换会同时使全部旧访客凭证失效，原座位将无法认证；仅更改运维口令不影响访客身份。服务端升级需要更新后端文件并重启，更新插件 import 不会替换服务端。

## 本地开发

推荐 Node.js 22 或更新版本。

```sh
npm ci
npm run start:demon-roulette
```

默认监听 `127.0.0.1:8787`，WebSocket 路径为 `/v1/ws`，房档为 `demon-roulette-data/rooms.json`。开发默认允许空访问口令；公网监听不允许沿用这一默认值。

健康检查：`GET /health`。返回版本、房档与认证是否启用，不返回房间内容或弹药。

## Ubuntu 24.04 单机部署

以下模板默认使用自建共享口令。官方公共服同时应用上面的公共模式配置。使用系统安装的 Node.js 26、npm、Nginx 和已有的静态用户、组 `selene`。以单进程运行。先核对 `id selene`、`getent group selene`、`node -v`、`command -v node`。下方假定 Node 在 `/usr/bin/node`，实际路径不同就同步修改 ExecStart。不要使用用户家目录中的 Node。

### 文件交接与权限

从同一发布版本复制以下文件，保持相对路径。更新前先停止旧服务，备份已有配置和房档，不要覆盖它们。**如果数据路径是指向 /var/lib/private 的符号链接**，先停服并由管理员将旧房档备份、迁移到静态用户的真实目录，确认内容和属主后再启用新单元。

| 位置 | 文件或用途 | 属主与权限 |
| --- | --- | --- |
| `/opt/selene-roulette/` | `package.json`、`package-lock.json`，两者都是 npm ci 的输入 | root:selene，目录 0750，文件 0640 |
| `/opt/selene-roulette/demon-roulette/` | `server.cjs`、`service.cjs`、`core.cjs`、`realtime.cjs`、`store.cjs`、`guests.cjs` | 同上，只读 |
| `/opt/selene-roulette/node_modules/` | 在目标机生成，不复制开发机依赖 | root:selene，目录 0750，文件 0640 |
| `/etc/selene-roulette/` | `server.env`，由系统级 systemd 读取并注入 | root:root，目录 0700，文件 0600 |
| `/var/lib/selene-roulette/` | `rooms.json` 和同目录临时文件 | selene:selene，目录 0700，文件 0600 |

在已解包的发布目录执行。仅安装后端文件，安装过程不需要模型配置。已有服务更新时先用 `sudo systemctl stop selene-roulette` 等待正常停机。

```sh
app=/opt/selene-roulette
sudo install -d -o root -g selene -m 0750 "$app" "$app/demon-roulette"
sudo install -o root -g selene -m 0640 package.json package-lock.json "$app/"
sudo install -o root -g selene -m 0640 demon-roulette/{server,service,core,realtime,store,guests}.cjs "$app/demon-roulette/"
cd "$app"
sudo npm ci --omit=dev --ignore-scripts --no-audit --no-fund
sudo chown -R root:selene node_modules
sudo find node_modules -type d -exec chmod 0750 {} +
sudo find node_modules -type f -exec chmod 0640 {} +
sudo -u selene /usr/bin/node -e "require('./demon-roulette/server.cjs')"
sudo install -d -o root -g root -m 0700 /etc/selene-roulette
```

安装命令使用 Bash。首次用 `sudoedit /etc/selene-roulette/server.env` 按下方模板创建配置，确认属主 root:root 并执行 `sudo chmod 0600 /etc/selene-roulette/server.env`。用 `openssl rand -hex 32` 生成独立的共享访问口令，替换占位值。来源填写**打开酒馆页面的来源**，含协议和非默认端口，多个来源用英文逗号分隔，不含路径。仅在本机反向代理覆盖转发头时启用 TRUST_PROXY。

```ini
DEMON_ROULETTE_HOST=127.0.0.1
DEMON_ROULETTE_PORT=8787
DEMON_ROULETTE_PUBLIC=1
DEMON_ROULETTE_TRUST_PROXY=1
DEMON_ROULETTE_ALLOWED_ORIGIN=https://tavern.example.org
DEMON_ROULETTE_ACCESS_TOKEN=替换为随机口令
DEMON_ROULETTE_DATA_FILE=/var/lib/selene-roulette/rooms.json
```

写入 `/etc/systemd/system/selene-roulette.service`。使用 root:root 0644。StateDirectory 让 systemd 创建可写数据目录，ProtectSystem=strict 下仍可写入。若已有 rooms.json，先核对其属主和模式。Node 收到 SIGTERM 后关闭连接并等待写入队列完成；不要用强制终止代替正常停机。

```ini
[Unit]
Description=Selene Roulette
After=network.target

[Service]
User=selene
Group=selene
WorkingDirectory=/opt/selene-roulette
EnvironmentFile=/etc/selene-roulette/server.env
ExecStart=/usr/bin/node /opt/selene-roulette/demon-roulette/server.cjs
StateDirectory=selene-roulette
StateDirectoryMode=0700
UMask=0077
KillSignal=SIGTERM
Restart=on-failure
RestartSec=5
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes

[Install]
WantedBy=multi-user.target
```

按 [Nginx WebSocket 反代说明](https://nginx.org/en/docs/http/websocket.html)，将 map 放在 http 块内，location 放在游戏专用域名已配置有效证书的 HTTPS server 块内。仅对外开放 HTTPS，避免记录请求头、正文和带查询参数的请求行。

```nginx
map $http_upgrade $selene_connection {
    default upgrade;
    '' close;
}

location / {
    access_log off;
    proxy_pass http://127.0.0.1:8787;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $selene_connection;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_read_timeout 90s;
    proxy_buffering off;
}
```

```sh
sudo systemd-analyze verify /etc/systemd/system/selene-roulette.service
sudo systemctl daemon-reload
sudo systemctl enable --now selene-roulette
curl -fsS http://127.0.0.1:8787/health
sudo nginx -t && sudo systemctl reload nginx
```

首次建房后，执行 `sudo stat -c "%U:%G %a %n" /var/lib/selene-roulette{,/rooms.json}` 核对权限。用测试房执行 `sudo systemctl restart selene-roulette`，核对原座位、回合及 revision。目录权限和服务沙箱见 [systemd.exec](https://www.freedesktop.org/software/systemd/man/255/systemd.exec.html)。

再从外网检查游戏域名的 `/health`，在小手机填写游戏域名的 HTTPS 地址。浏览器使用同域 WSS 路径。若绕过代理直接启用 TLS，可同时设置 `DEMON_ROULETTE_TLS_KEY` 和 `DEMON_ROULETTE_TLS_CERT` 的文件路径。远程手机只接受 HTTPS/WSS。

## HTTP 与 WebSocket 协议

- `POST /v1/rooms` 使用 `{name,requireReady:true}` 建房，`POST /v1/rooms/{code}/join` 用 `{name,kind}` 加入。返回邀请码、本席 ID、一次分配的座位令牌和本席视图。添加托管席需额外提供 ownerSeatId 和所属真人的 Bearer 令牌。
- 保留同一路径下 `POST start/actions/reconnect`、`GET state/events`。状态与事件使用 seatId 和可选 after 游标，座位令牌放 Authorization Bearer，请勿拼进 URL。reconnect 兼容原版 JSON 认证。旧 HTTP 房间未启用 requireReady 时仍可独立开局。
- `/v1/ws` 首帧 `hello` 携带 accessToken、inviteCode、seatId、seatToken 和可选 seats 数组（托管席各自的 seatId、seatToken）。认证即订阅，`ready` 表示连接通过认证。后续可发 `attach-seat`、`prepare`（ready 布尔值）、`leave`（本人，等待时也可指定自己的托管席 targetSeatId）、`start`、`action`。
- `action` 携带 requestId、seatId、expectedRevision、action 和可选公开 speech。服务端按 revision 串行裁决，过期或重复行动返回 REVISION_CONFLICT。响应为 action-result、seat-ready 或 error。每次变更及重连推送 sync，states 按已认证的座位 ID 分开，每席由 core.projectState 生成。
- 断线时只读 HTTP 同步主位，自动退避重连。最近 300 条规则事件按权限过滤，另有最近 80 条公开对白，本机按各自 ID 去重。未确认行动不重发，托管席遇到未确认的同一修订号时需手动继续。游戏中断开保留原座位，不代打。
- 本机凭证和托管设置用 AES-GCM 加密，密钥以不可导出的 CryptoKey 存于当前来源 IndexedDB。不能防范同源恶意脚本。禁用存储或缺少 Web Crypto 时仅本次有效。换设备、清除站点数据或跨来源恢复备份可能无法解锁。

### 公共大厅与同房再开

- v0.1.89 客户端仅在官方服的 `/health` 返回 `publicLobby: true` 时展示大厅、快配和建房可见性。旧服务仍可使用邀请码。昵称只在首次使用官方联机时随机生成，编辑后在本浏览器加密保存。
- 建房默认仅邀请码。只有访客显式提交 `public: true` 才公开。携带访客凭证访问 `GET /v1/rooms/public?page=1`，每页最多 10 桌，每访客每分钟最多 20 次。返回可加入的公开等待桌，排除房主离线、已满和自己已入席的房间。列表仅含房主称呼、人数、容量、等待状态及邀请码，关闭大厅即停刷新。
- `POST /v1/rooms/match` 提交 `{name}`，使用加入房间限额。服务端按建房时间优先分配，单次匹配失败返回 `409 NO_MATCH`，不会建房。大厅点名加入仍走原邀请码接口。
- 终局后通过原 WS 提交 `{type:"rematch",matchId,requestId}`，matchId 取本席视图的 id。只计算已认证的本人投票。至少两位真人留席，所有真人同意且所有席位上线时自动开新局。换局保留 roomId、邀请码、座位和归属，新 id、新规则状态及对白，revision 和事件编号递增。旧档默认私密、未投票。
- 刷新或断开保留席位与投票。「退出房间」发送 `leave`，撤销本人及托管席凭证。进行中按退赛处理，必要时顺延回合或结算。终局保留原结算供他人查看，余下真人重新确认。退出遇断线会尝试一次重连，无法确认离席时仅清除本机房间凭证。最后一位真人离开时删除房间，否则沿用原 TTL。

## 容量与运行诊断

下表为自建默认值。现有自建 server.env 可以继续使用。以下两个环境变量均可省略，设置时填写正整数。它们限制的是资源数量，不限制 Node 堆大小。

| 可选变量 | 默认值 | 达到上限后的行为 |
| --- | ---: | --- |
| `DEMON_ROULETTE_MAX_CONNECTIONS` | 1024 | 包含等待认证和关闭中的 WebSocket。新升级请求返回 HTTP 503，原连接保持。一个设备托管多个席位仍计一个连接。 |
| `DEMON_ROULETTE_MAX_ROOMS` | 512 | 包含离线和已结束的保留房间。建房前若已满，先清理过期房间，仍满则拒绝新建。调低上限不裁剪旧档，原有房间仍可加入和重连。 |

保留原有公开 `GET /health`。需要详细指标时调用 `GET /health/details`，与房间接口一样使用 `X-Selene-Access` 请求头。公共模式仅允许运维口令读取详情，玩家可从 /health 读取 onlinePlayers 和 maintenance。自建模式所有持有口令的玩家都可读汇总数据。接口不返回邀请码、席位、身份、房档路径、游戏内容或密钥。未启用访问口令的开发服务应限本机访问。

- `onlinePlayers` 为去重的在线访客数，自建服按已认证设备连接数统计。`connections` 为 WebSocket 总数，`onlineConnections` 为已认证且打开的连接数，`activeRooms` 为至少有一个此类连接的房间数（含大厅和结算），`rooms` 为内存中全部保留房间数。上限见 `maxConnections` 与 `maxRooms`。
- `rss` 和 `heapUsed` 为当前进程常驻内存和已用 JS 堆，`snapshotBytes` 为最近加载或成功写入的房档大小，均以字节计。尚未创建房档时为 0，未启用持久化时为 null。
- `writePending` 表示有待写入或正在写入的快照。`writeFailed` 表示上次落盘失败，后台间隔 5 秒重试，成功后清除。若持续失败，检查磁盘空间和数据目录权限。停机写入失败会以非零状态退出。

## 认证、限流和房档

**以下共享口令说明仅适用于自建模式。** 它允许持有人访问这台服务的受保护接口，包括建房和凭邀请码加入不同房间。所有受邀设备在「服务器访问口令」栏使用同一个值。只私下交给可信玩家，不放进分享链接、截图、仓库或日志。不要填写模型 API Key、酒馆登录密码或 SSH 密码。模型密钥只在各自手机的模型设置中配置。口令泄露时更换 server.env 中的值并重启服务，所有玩家更新口令后再恢复原座位。

- 服务器访问口令：HTTP 使用 `X-Selene-Access`，WebSocket 在首条 `hello` 中提交。它与邀请码、座位令牌是三种不同凭证。
- 真人座位：建房及输入邀请码加入都会建立独立真人席。每席另有 192 位随机令牌，服务端只保存 SHA-256 哈希。
- 默认限流：每 IP 每分钟 240 个 HTTP 请求、30 次建房/加入、30 次 WebSocket 建连；每座位每 10 秒最多 60 次行动。`createRateLimiter()` 可为部署环境覆盖。
- 心跳：认证等待 10 秒，服务端每 30 秒 ping，超时连接终止。发送前若积压已超过 512 KiB，断开慢连接，客户端重新同步。客户端只在页面可见时重连；收起手机会暂停网络重连和 AI 定时任务。
- 房档：包含权威弹仓和回合，必须限制服务器文件与备份权限。座位令牌不以明文落盘。自建模式的结束或断线房间按最后一次变更起算，七天后按小时清理。首次变更后等待 100 毫秒再导出全量 JSON，期间合并后续变更，不推迟游戏广播。写盘期间只保留一次待导出请求。正常停机跳过等待并排空队列。强制断电可能丢失合并窗口和写盘期间尚未落盘的变更。全量序列化仍占用主线程，耗时随房档增长。
- 当前 JSON 房档只支持**单个 Node 进程**。多实例共享房档需要另行实现数据库与分布式锁，不能把多个进程同时指向同一 JSON 文件。

公网自建模式强制配置访问口令和明确的 Origin 列表，HTTP 和 WebSocket 均执行检查。无 Origin 的原生客户端仍需认证。本地开发默认允许跨源，仅在可信环境启动。

## 房间连接步骤

1. 所有设备打开「摸鱼游戏厅 → 恶魔轮盘 → 在线联机」。
2. 所有设备选同一服务。官方服只需填写称呼。自建服填写同一个 HTTPS 服务器地址和游戏访问口令，再填写称呼。
3. 房主点「创建房间」，把六位邀请码交给其他玩家。
4. 其他设备输入邀请码并点「输入邀请码加入」。只玩真人时不需要添加其他席位。
5. 可选：任一设备点「添加 Char / NPC」，该席只由此设备的 Selene 调用现有模型连接；其他设备不会取得其模型配置。
6. 访客点准备，全员在线后房主开始。大厅可退出或移除自己添加的席位，房主离开后顺位转交。行动、道具、公开对白、回合和结算通过 WebSocket 同步；断线后以本机保存的原座位令牌自动恢复。

本地模式保留「同机真人」、主位真人、Char、本地 NPC、模型 NPC、原有战绩和其他全部存档。联机房间不写入原始 RP 聊天。

## 验证

```sh
npm test
npm run build
node mini-games-pack/tests/phone.cjs
node mini-games-pack/tests/roulette-online.cjs
node mini-games-pack/tests/roulette-online.cjs --public
node demon-roulette/load-test.cjs 64 2
```

浏览器脚本需要 `playwright-core` 和本机 Chrome，公共模式测试另需 openssl 创建临时证书，使用临时上下文。`roulette-online.cjs` 会启动真实 WebSocket 服务并检查两个隔离浏览器上下文，但这**不等同于两台实体设备验收**。

真实双设备验收还应在正式域名下完成：两台设备分别加入，双向开枪与道具同步、各自查验隔离、关闭其中一端后另一端看到离线、重新打开后恢复原座位与修订号，并重启 Node 后再次恢复。没有执行这些步骤时不得宣称公网双设备验收通过。
