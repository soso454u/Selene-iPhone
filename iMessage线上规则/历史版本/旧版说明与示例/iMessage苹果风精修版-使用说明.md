# iMessage 苹果风精修版

完整正则：regex-imessage-apple-refined.json（20 条）
线上规则：线上规则-iMessage苹果风精修版.txt
预览：imessage-apple-refined-preview.html
测试消息：iMessage苹果风精修版-测试消息.txt

用完整包替换上一版，不要同时启用多套。旧文件全部保留，已有规则 ID 沿用；新增连续消息与日期分隔规则各一条。

## 本次修改

- 表情：使用固定 138×138 容器和 background-image，不再使用 img + content:url 或 1×1 透明占位图。33 个名称和原 URL 不变，保留 GIF。
- 新表情格式：<sticker>想我了宝宝？</sticker>。仍兼容原 src/name 名称属性写法及真实 http/https 图片URL。
- 引用：保留原消息＋弧线＋当前回复，原消息与普通消息同字号，不再缩小。from=user 原消息蓝色右侧，from=char/npc 灰色左侧；未知可省略from。
- 气泡：减弱强高光，灰色与明亮蓝色，短小弧尾。尾巴与主体共用一层背景，缩短尾巴遮罩以修复短气泡的顶部凸起。
- 时间：从名字旁移至消息区中间。date 标签展示剧情已知的日期／星期／时间，不会从 HH:MM 推测日期。
- 连续消息：仅在同一次正则渲染中，严格相邻、同 sender、同 name、同 HH:MM 的消息合并展示一次时间；普通文字／语音仅末条显示尾巴。头像也仅在末条显示。
- 系统提示、新增视频消息／文件／链接卡片，以及语音／视频通话保留。

## 边界

引用是当前消息内的展示，不会在历史聊天中定位原消息、画跨消息连线、计算回复数量或展开回复列表。
quote 内的原文确实占用输出 token，可以只精确摘录必要短句。生成的 CSS/HTML 由 markdownOnly 正则在显示时加入。
连续消息不会跨 SillyTavern 的独立消息渲染单元合并；跨分钟、跨发送者或中间插入剧情、sys、date 时会分开。
图片和 GIF 仍依赖外部图床是否能访问。未知表情名称不会被擅自映射为其他表情。
本地浏览器预览不等于用户 SillyTavern 主题下的实机结果。

## 当前顺序

01｜iMessage｜连续消息 · 同人同分钟
02｜iMessage｜文字预处理
03｜iMessage｜引用回复 · 弧线
04｜iMessage｜语音消息
05｜iMessage｜图片消息
06｜iMessage｜视频消息
07｜iMessage｜文件卡片
08｜iMessage｜链接预览
09｜iMessage｜表情贴纸 · 名称库
10｜iMessage｜表情贴纸 · 图片网址
11｜iMessage｜位置分享
12｜iMessage｜红包
13｜iMessage｜转账
14｜iMessage｜语音／视频通话
15｜iMessage｜文字气泡 · 圆润短尾
16｜iMessage｜系统提示 · 通用底色
17｜iMessage｜日期分隔 · 居中
18｜iMessage｜角色消息 · 左侧
19｜iMessage｜NPC 消息 · 左侧
20｜iMessage｜用户消息 · 右侧
