# iMessage 引用与表情版

完整包：regex-imessage-reply-stickers.json（18 条，顺序已排好）
配套线上规则：线上规则-iMessage引用表情版.txt
表情映射备份：iMessage-表情名称映射.json（33 个名称及原始地址）

用本完整包替换旧包，不要同时启用新旧两套规则。旧文件保留备份，原有规则 ID 保留。

## 引用

<im sender="user" name="明玉" time="21:40"><reply quote="你不是说不来了吗" from="char">我什么时候说不来了</reply></im>

外层 sender 是当前回复者，from 是被引用原消息的发送者。from=user 的原消息在右侧，from=char/npc 在左侧。
旧的 quote-only 标签兼容；缺少 from 时显示左侧中性原消息，不标注或推断原发送者。
当前一组引用显示原消息小气泡、弧形连线和独立回复气泡，长文字会换行，连线随回复高度伸展。
这是当前消息内的引用展示，不会定位或修改历史气泡，也没有跨历史回复计数、回复列表展开和跳转功能。

## 表情

<im sender="char" name="陆雾" time="21:41"><sticker src="亲亲"></sticker></im>
<im sender="user" name="明玉" time="21:42"><sticker name="鼓掌"></sticker></im>

名称库优先执行，接着是图片网址规则，两者都排在文字气泡和发送者外层之前。
33 个名称/地址均照用户提供内容保留，包括 .md.png 地址和 GIF。
支持已提供的 http/https 完整图片URL；未知名称不会被当作相对网址发起请求。
名称图片仍使用用户提供的 CSS content:url 映射和透明占位图，不依赖 JavaScript。
图片显示依赖图床能否访问；正则不会恢复失效的外链。
