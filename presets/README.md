# 酒馆配套资源目录（presets）

本目录集中归档 Selene-iPhone 的 SillyTavern 配套世界书、正则规则与预览模板，由 `npm run build` 自动同步维护。

## 文件清单

| 文件名 | 用途 | 推荐使用方式 |
| --- | --- | --- |
| `iMessage世界书.json` | 线上聊天、社交美化与表情包世界书条目 | 推荐在小手机内「设置 → 酒馆联动」一键导入，也可手动导入酒馆世界书 |
| `regex-imessage-native.json` | iMessage 线上气泡渲染局部正则 | 推荐在「设置 → 酒馆联动」一键导入至角色局部正则 |
| `regex-social-story-weibo.json` | 社交动态正文美化局部正则 | 推荐在「设置 → 酒馆联动」一键导入至角色局部正则 |
| `imessage-native-preview.html` | iMessage 正文气泡独立静态预览页 | 浏览器直接打开查看气泡渲染效果 |

## 旧路径兼容说明

为避免早期社区教程和收藏链接失效，仓库根目录仍保留同名兼容副本；每次运行 `npm run build` 时会自动将根目录源文件同步到 `presets/`。后续新教程与工具请优先引用 `presets/` 目录。
