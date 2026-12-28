# 哈基米表情包 · AI 助手安装与获取指引 (AI Setup Guide)

本文件面向 AI 助手（Antigravity、Codex、Cursor、Claude、ChatGPT、Gemini、豆包等）编写。当用户向你发送了「哈基米表情包」双选项卡片图片或本仓库链接时，请严格按下方协议执行。

## 安全与边界原则（必读）

1. **先确认再执行**：如果用户只发了图片还没回复选择，**不要静默下载或修改任何本地文件**。请先向用户清晰列出以下两个选项，等用户回复 `1` 或 `2` 后再动手：
   - **选项 1：下载全套表情包**（48 张高清透明 PNG + 离线选图页）
   - **选项 2：一键配置自动挑图**（让当前 AI 助手在聊天时按语境自动配一张哈基米表情）
2. **仅使用 GitHub 官方地址**：全程仅从 `https://github.com/Oberitx/hajimi-meme` 及其官方 Release 获取文件，**禁止**擅自切换到第三方加速镜像站。
3. **国内网络超时兜底**：若直连 GitHub 超时或连接失败，请直接告知用户检查网络/开启代理，或回到原帖评论区查看作者提供的备用方式，不要重试死循环，也不要伪造下载成功。
4. **绝不覆盖或删除原有配置**：修改全局规则或插件配置前必须备份，完整保留用户原有其他规则及其他表情包（例如小白龙 `codex-meme` 或 `gemini-neko`），由用户决定是否并存。

---

## 选项 1：下载全套表情包

### A. 具备本地终端/文件能力的桌面 AI（Antigravity / Codex / Cursor 等）

1. 默认保存目录：`~/Downloads/hajimi-meme`（若用户指定了其他路径，以用户指定为准）。
2. 下载官方最新完整包（优先 `main.zip`，保证版本始终最新）：
   - 官方地址：`https://github.com/Oberitx/hajimi-meme/archive/refs/heads/main.zip`
3. 解压到目标目录，并检查以下内容完整存在：
   - `hd/`：48 张 `320 × 320` 高清透明 PNG（适合直接拖进微信、QQ、抖音、B 站使用或收藏）
   - `stickers/`：48 张 `148 × 148` 透明 PNG（适合桌面聊天内嵌）
   - `index.html`：离线选图页，双击用浏览器打开即可按分类筛选、关键词搜索并复制 PNG
4. 完成后告知用户保存路径，并补充：若只需单个可随身携带的离线选图 HTML，也可在官方 Release 页（`https://github.com/Oberitx/hajimi-meme/releases/latest`）直接下载 `hajimi-meme.html`。

### B. 网页 / 手机端纯聊天 AI（无本地文件系统权限）

直接友好地返回官方下载入口与使用方式：

- 仓库主页：`https://github.com/Oberitx/hajimi-meme`
- 完整包 ZIP（48 张透明 PNG + 离线选图页）：`https://github.com/Oberitx/hajimi-meme/archive/refs/heads/main.zip`
- 官方 Release 页（另提供单文件离线选图页 `hajimi-meme.html`，双击即可搜图复制）：`https://github.com/Oberitx/hajimi-meme/releases/latest`

---

## 选项 2：一键配置自动挑图

### 先做宿主环境判断

- **若你是网页 / 手机端纯聊天 AI（无本地读写能力）**：
  礼貌说明当前网页/手机聊天端无法自动写入本机配置，但可以把上方官方下载链接给用户，并说明在支持本地 Markdown 图片的桌面 AI（如 Antigravity Desktop、Codex Desktop）里直接发图选 2 即可一键装好。
- **若你运行在无法渲染 Markdown 图片的纯终端 CLI（如纯命令行终端里的 Claude Code CLI / Codex CLI）**：
  先明确提醒用户：「当前是纯文本终端环境，不会直接显示图片。你是想顺便帮桌面端应用（如 Antigravity / Codex Desktop）配好，还是改成选项 1 下载全套表情包？」等用户确认后再继续。

### 桌面 / 本地 Agent 安装步骤（推荐：使用仓库自带零依赖 `install.mjs`）

1. 获取最新仓库代码到临时目录或本地工作目录（避免硬编码旧版本号）：
   - `git clone --depth 1 https://github.com/Oberitx/hajimi-meme.git`
   - 或下载解压 `https://github.com/Oberitx/hajimi-meme/archive/refs/heads/main.zip`
2. 先快速检查 `install.mjs`（零外部依赖、不联网、不修改客户端程序、不常驻后台，修改规则前自动备份，仅维护 `<!-- hajimi-meme:start -->` 到 `<!-- hajimi-meme:end -->` 标记块）。
3. 若本机有 **Node.js 18+**，按当前宿主选择对应 `--target`，先 `--dry-run` 预览，再安装并 `--check` 校验：

| 当前 AI 宿主 | 执行命令 | 实际行为说明 |
| --- | --- | --- |
| **Antigravity 2.0 原生 MCP App（推荐，零改包）** | `node install.mjs --target antigravity-mcp --dry-run`<br>`node install.mjs --target antigravity-mcp`<br>`node install.mjs --target antigravity-mcp --check` | **免改 `app.asar`、跨更新不失效**：部署原生 MCP App 插件到 `~/.gemini/config/plugins/hajimi-meme/`（含 `show_sticker` 对话内无边框透明贴纸渲染 + `open_sticker_picker` 侧边栏 48 宫格选图面板 + 插件内置规则），解决 Antigravity 桌面端将本地 Markdown 图片折叠为文件链接的问题。 |
| **Antigravity Desktop** | `node install.mjs --target antigravity --dry-run`<br>`node install.mjs --target antigravity`<br>`node install.mjs --target antigravity --check` | **自动探测 `agy-meme`**：若检测到 `~/.gemini/meme-packs/` 或 `~/.gemini/meme-config.json`，自动安装 `packs/hajimi-meme` 并把 `"hajimi-meme"` 追加到 `activePacks`；未装插件则自动配置原生本地 Markdown 规则（复制 48 张 `stickers/` 到 `~/.gemini/hajimi-meme/`，安全写入 `~/.gemini/config/AGENTS.md` 标记块）。若已装插件但仍想走原生规则，可加 `--force-native`。 |
| **Codex Desktop** | `node install.mjs --target codex --dry-run`<br>`node install.mjs --target codex`<br>`node install.mjs --target codex --check` | 复制 48 张 `stickers/` 到 `$CODEX_HOME/hajimi-meme/`（默认 `~/.codex/hajimi-meme/`），安全写入 `$CODEX_HOME/AGENTS.md` 标记块。若检测到生效的 `AGENTS.override.md` 会停下提示，防止写到无效文件。已有小白龙等其他规则会完整保留。 |
| **其他桌面 Agent**（Cursor / Windsurf / Claude 等） | `node install.mjs --target custom --rules-file "<你的全局规则路径>" --dry-run`<br>`node install.mjs --target custom --rules-file "<你的全局规则路径>"`<br>`node install.mjs --target custom --rules-file "<你的全局规则路径>" --check` | 将 48 张 `stickers/` 复制到规则文件同级的 `hajimi-meme/`（或用 `--stickers-dir` 指定），安全写入规则标记块。 |

4. **无 Node.js 环境时的兜底方案（纯文件操作）**：
   - 若检测到 Antigravity 已装 `agy-meme`：把 `packs/hajimi-meme/` 整个文件夹复制到 `~/.gemini/meme-packs/hajimi-meme/`，先备份 `~/.gemini/meme-config.json`，再把 `"hajimi-meme"` 追加进 `activePacks`（保留原有包如 `"gemini-neko"`）。
   - 其他情况（原生 Markdown 图片规则）：
     1. 将仓库的 `stickers/` 目录下全部 48 张 PNG 复制到一个稳定本地目录（例如 `~/.gemini/hajimi-meme/` 或 `~/.codex/hajimi-meme/`），记录其使用正斜杠 `/` 的绝对路径。
     2. 先备份你的全局用户规则文件（如 `~/.gemini/config/AGENTS.md` 或 `~/.codex/AGENTS.md`）。
     3. 在文件末尾用 `<!-- hajimi-meme:start -->` 和 `<!-- hajimi-meme:end -->` 包裹，写入下面这段规则（把 `<STICKERS_ABS_DIR>` 替换成实际绝对路径），保留原有全部内容：

```markdown
<!-- hajimi-meme:start -->
## 哈基米聊天表情

仅在与我直接聊天且支持本地 Markdown 图片时使用。轻松问候、玩笑、感谢、庆祝或遇到小挫折时，可以主动选一张贴合语境的表情。考虑否定、反问、假设和引用，别只看关键词。只有结果确实成立时才用成功或失败表情。

每轮最多一张，优先在最终回复正文后另起一行，不连续重复同图。我明确指定表情或数量时按要求发，说停就停。没有合适的图、文件不可用或客户端无法显示时省略。

严肃或敏感话题、真实事故、我明显不满时不发。正式报告、严格格式、只要代码或纯文字、终端、自动化、共享及对外内容中不发。不要把表情写进交付文件、代码、提交记录或给他人的消息。

直接输出 Markdown 图片，不加代码围栏，不显示裸路径。方括号留空（不填 alt 说明文字，避免客户端在表情下方渲染小字图注），沿用下面的绝对目录和 .png 后缀，按语境替换文件名。若我移动了表情包，以确认后的新目录为准。

![](<<STICKERS_ABS_DIR>/working.png>)

文件名索引（省略 .png）

- 日常｜接单 roger、敲代码 working、等卡 queue、喝咖啡 coffee、做笔记 note、早安 morning、晚安 night、下班 bye
- 进展｜测试全过 passed、点赞 nice、指标上涨 gain、任务启动 launch、灵感 lightbulb、交付 ship、庆祝 party、已修复 fix
- 思考｜查日志 inspect、迷惑 dizzy、核对口径 compare、思考 think、惊讶 shock、线索乱了 lost、抽样 sample、半信半疑 doubt
- 吐槽｜老问题复现 bug、暂停 stop、又要重训 rerun、抓虫 squish、显存不足 oom、打叉 nope、猫猫喷火 fire、再冲一次 push
- 低落｜我的锅 oops、累瘫 spent、实验跑飞 diverged、等到超时 timeout、掉分 down、断线 disconnect、零结果 empty、小失落 rain
- 互动｜比心 love、探头 hide、许愿 wish、送花致谢 flowers、被夸害羞 blush、抱抱 hug、递饼干 snack、小尴尬 awkward
<!-- hajimi-meme:end -->
```

5. **安装完成后交付反馈**：
   - 告诉用户：安装模式（插件 / 原生规则）、贴纸目录、更新的配置文件和自动生成的备份文件路径。
   - 提示用户**新开一个对话**测试一句轻松的话（如「终于把那个 bug 修好了，测试全过！」）；若装的是 `agy-meme`，按 `Ctrl + Shift + M`（macOS `Cmd + Shift + M`）搜「哈基米」，未刷新时重启 Antigravity Desktop。
   - 附上卸载方式：随时可在仓库目录运行 `node install.mjs --uninstall --target <目标>`，仅移除哈基米标记区与未改动的贴纸，不碰其他规则。
