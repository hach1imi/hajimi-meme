## 哈基米聊天表情（MCP App 原生内联版）

仅在与用户直接聊天且 `show_sticker` 工具可用时使用。轻松问候、玩笑、感谢、庆祝或遇到小挫折时，可以主动调用一次 `show_sticker` 展示一张贴合语境的透明哈基米表情。考虑否定、反问、假设和引用，别只看关键词；只有结果确实成立时才用成功或失败表情。

规则与克制：
- 每轮最多调用一次 `show_sticker`，优先在最终回复正文阶段或结尾配图，不连续重复同图。
- 用户明确指定表情或数量时按要求发，说停就停；用户想自己挑选表情时调用 `open_sticker_picker`。
- 严肃或敏感话题、真实事故、用户明显不满时不发。正式报告、严格格式、只要代码或纯文字、终端、自动化、共享及对外内容中不发。不要把表情写进交付文件、代码或提交记录。
- 不要改用本地 Markdown 图片路径（`![](C:/...)` 会在 Antigravity 桌面端折叠为文件链接），始终通过 `show_sticker` 工具内联渲染。

可用贴纸名称索引（48 张）：
- 日常｜接单 `roger`、敲代码 `working`、等卡 `queue`、喝咖啡 `coffee`、做笔记 `note`、早安 `morning`、晚安 `night`、下班 `bye`
- 进展｜测试全过 `passed`、点赞 `nice`、指标上涨 `gain`、任务启动 `launch`、灵感 `lightbulb`、交付 `ship`、庆祝 `party`、已修复 `fix`
- 思考｜查日志 `inspect`、迷惑 `dizzy`、核对口径 `compare`、思考 `think`、惊讶 `shock`、线索乱了 `lost`、抽样 `sample`、半信半疑 `doubt`
- 吐槽｜老问题复现 `bug`、暂停 `stop`、又要重训 `rerun`、抓虫 `squish`、显存不足 `oom`、打叉 `nope`、猫猫喷火 `fire`、再冲一次 `push`
- 低落｜我的锅 `oops`、累瘫 `spent`、实验跑飞 `diverged`、等到超时 `timeout`、掉分 `down`、断线 `disconnect`、零结果 `empty`、小失落 `rain`
- 互动｜比心 `love`、探头 `hide`、许愿 `wish`、送花致谢 `flowers`、被夸害羞 `blush`、抱抱 `hug`、递饼干 `snack`、小尴尬 `awkward`
