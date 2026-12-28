# 哈基米表情包 · Antigravity 原生 MCP App 插件

无需修改 `app.asar`、跨 Antigravity 客户端升级不失效的官方规范插件（基于 SEP-1865 MCP Apps `ui://` 协议）。

## 为什么提供 MCP App 版？

Antigravity 桌面端会将聊天气泡里的本地路径 Markdown 图片（`![](<C:/...>)`）折叠为可点击的文件链接芯片，而远程 HTTPS 图片默认也会折叠为 `Click to load image` 卡片。通过 Antigravity 原生 MCP Apps 插件，工具返回值可直接以**无边框透明内联 UI（`prefersBorder: false`）**渲染 2× 高清哈基米表情，无需对客户端 `app.asar` 打补丁。

## 一键安装

在仓库根目录执行（需要 Node.js 18+ 与 npm）：

```sh
node install.mjs --target antigravity-mcp --dry-run
node install.mjs --target antigravity-mcp
node install.mjs --target antigravity-mcp --check
```

卸载：

```sh
node install.mjs --target antigravity-mcp --uninstall
```

## 包含能力

- **`show_sticker`**：在对话中无边框透明内联渲染 320px 2× 高清哈基米表情（点击可缩放）。
- **`open_sticker_picker`**：挂载至 Antigravity 右侧边栏 `+` 菜单与左侧栏的「哈基米表情」48 宫格面板（按 6 分类并发加载 148px 缩略图，支持中英文搜索、复制 320px 高清 PNG、下载与发送到对话）。
- **`rules/AGENTS.md`**：随插件开关自动启停，无需手改全局 `AGENTS.md`。
