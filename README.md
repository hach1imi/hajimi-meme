# 哈基米表情包 · Hajimi Meme

**小白龙有的，哈基米也得有。**

| 收到啦 | 我就改了一行 | 怎么又是你 | 这次真修好了 | 下班！ |
| :---: | :---: | :---: | :---: | :---: |
| ![收到](stickers/roger.png) | ![敲键盘](stickers/working.png) | ![老问题](stickers/bug.png) | ![修好啦](stickers/fix.png) | ![下班](stickers/bye.png) |

48 张无字透明贴纸，蓝紫猫耳、粉金异瞳和一枚四角星。从早安到晚安，从排队等卡到显存爆了。

[下载整套 ZIP](https://github.com/Oberitx/hajimi-meme/archive/refs/heads/main.zip) · [看全图](preview.png) · [拿单张 PNG](hd/) · [AI 一键配置](AI-SETUP.md) · [跳到鸣谢](#credits)

## 直接用

下载并解压，双击 `index.html`。可以按分类挑图，搜「害羞」「显存」或 `working`，也能用左右方向键换图。浏览器限制剪贴板时，右键或长按大图复制，或者直接下载 PNG。选图页离线可用，不需要装依赖。若想把所有图片和选图页打包成一个文件，可在项目根目录用 Node.js 18+ 运行 `node gallery.mjs`，生成可单独携带的 `hajimi-meme.html`。

| 目录 | 内容 |
| --- | --- |
| [stickers](stickers/) | 148 × 148 透明 PNG，适合聊天内嵌 |
| [hd](hd/) | 320 × 320 透明 PNG，适合收藏、导入和放大看 |
| [packs/hajimi-meme](packs/hajimi-meme/) | 320 × 320 无损 WebP、中英文检索词和场景索引，供 agy-meme 使用 |

## 让助手自己挑一张

支持自动安装脚本与 AI 引导协议（详见 [AI-SETUP.md](AI-SETUP.md)）。在解压后的目录运行零依赖脚本即可安全备份并写入标记区，不覆盖你原有的规则或其他表情包（需要 Node.js 18+）：

```sh
node install.mjs --target antigravity --dry-run
node install.mjs --target antigravity
node install.mjs --target antigravity --check
```

`--target` 支持 `antigravity-mcp`（**推荐用于 Antigravity 2.0 桌面端**：原生 MCP App 插件，无需修改 `app.asar` 即可在对话内无边框直出透明贴纸并挂载侧边栏 48 宫格选图面板）、`antigravity`（自动探测是否已装 `agy-meme`，未装则走原生规则）、`codex` 与 `custom --rules-file <路径>`；卸载只需把最后一步换成 `--uninstall`。

### Antigravity 2.0 原生 MCP App 模式（推荐，零改包）

Antigravity 桌面端默认会把本地 Markdown 图片路径折叠为可点击的文件链接。使用内置的原生 MCP App 插件（见 [plugins/antigravity-mcp-app](plugins/antigravity-mcp-app/)）可通过官方 `ui://` 协议无边框内联渲染 2× 高清贴纸，且官方升级不失效：

```sh
node install.mjs --target antigravity-mcp --dry-run
node install.mjs --target antigravity-mcp
node install.mjs --target antigravity-mcp --check
```

如果不方便跑脚本，也可以直接在能显示本地 Markdown 图片的桌面聊天里打开解压后的项目目录，把下面这段发给助手。图片名称与小白龙版的 48 个场景一一对应，建议保留各自的独立目录。

> 把当前项目的 `stickers` 目录作为哈基米表情库，记下它的绝对路径。用 `packs/hajimi-meme/memes.json` 里的场景选图，把 `file_name` 的后缀换成 `.png`，直接从 `stickers` 取图。轻松聊天时可以在回复末尾单独一行用 Markdown 展示一张贴切的表情（方括号留空写作 `![](<绝对路径>)`，避免表情下方显示小字），别连续发同一张。比如正在敲代码用 `working.png`，确认修好才用 `fix.png`。严肃话题、纯代码、正式交付和对外内容里跳过。不要改动其他设置。

### 已经装了 agy-meme？

1. 把 [packs/hajimi-meme](packs/hajimi-meme/) 整个文件夹复制到 `~/.gemini/meme-packs/`。Windows 默认目录是 `%USERPROFILE%\.gemini\meme-packs\`。如果你自定义了 `packsDirs`，请放进其中一个目录。
2. 在 `~/.gemini/meme-config.json` 的 `activePacks` 数组中追加 `"hajimi-meme"`，保留原有配置。文件不存在时，可以用下面的最小配置同时启用两套猫猫。
3. 重新打开选图器（Windows 按 `Ctrl + Shift + M`，macOS 按 `Cmd + Shift + M`），搜「哈基米」。如果没有刷新，重启 Antigravity Desktop。

```json
{
  "activePacks": ["gemini-neko", "hajimi-meme"]
}
```

本仓库只提供表情包和选图页。插件安装及客户端适配见 [agy-meme 中文说明](https://github.com/jiangnanquan/agy-meme/blob/main/README.zh-CN.md)。

![哈基米的 48 张聊天表情总览](preview.png)

<a id="credits"></a>

## 鸣谢，点进去还有鸣谢

最早只是觉得，既然 Codex 有小白龙，Antigravity 也该有只哈基米。等 48 张全画完了，顺着小白龙的 README 点进去一看……

**哈基米早就有了。现在有两只了。**

- 感谢 [nops1ed / codex-meme](https://github.com/nops1ed/codex-meme) 的小白龙。那张面无表情敲键盘的小白龙给了我们灵感。这里沿用了它的场景与文件名，画风也参考了小白龙贴纸。
- 顺着小白龙的[致谢线索](https://github.com/nops1ed/codex-meme#自己改)，感谢 [jiangnanquan / agy-meme](https://github.com/jiangnanquan/agy-meme) 的 Gemini 猫娘贴纸和表情包格式。想认识另一只哈基米，可以从这里开始。
- 顺着 [agy-meme 的鸣谢](https://github.com/jiangnanquan/agy-meme#credits--license) 再往前，向画师 **ZipZipPipe** 的 Gemini 猫娘设定致敬。[角色资料索引](https://github.com/shuaizenge/ai-girls)

## 制作与许可

本套使用 OpenAI ImageGen 参考 Q 版角色图和小白龙表情生成，经选图、重绘、切分与整理。发布内容不含参考原图、其他项目的贴纸或插件代码。非官方同人项目，与 Google、OpenAI 及上述项目无隶属关系。

本项目的代码、文档和本套贴纸中作者有权许可的部分以 [MIT](LICENSE) 发布。第三方角色设定、商标及参考作品的权利仍归各自权利人。如需补充署名或反馈问题，欢迎[提 Issue](https://github.com/Oberitx/hajimi-meme/issues)。
