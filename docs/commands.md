# Quick Chinese Translate commands · 命令参考

Obsidian registers the following command IDs when the plugin loads. Command availability depends on the installed version and platform.

| Command ID | Action | Availability |
| --- | --- | --- |
| `quick-zh:translate-zh` | Translate the active note with the saved provider | Desktop and mobile |
| `quick-zh:compare-paragraph` | Compare a translated paragraph with its source | Desktop and mobile |
| `quick-zh:open-translation` | Open the most recent translation recorded on this device | Desktop and mobile |
| `quick-zh:translation-controls` | Manage active translations | Desktop and mobile |
| `quick-zh:codex-once` | Check local Codex login and offer translation of one note | macOS desktop |
| `quick-zh:clear-checkpoints` | Confirm removal of local checkpoints associated with this vault | macOS desktop |

## Setup assistants

Listing commands does not run the CLI. If a user asks about translation options and the installed command list includes `quick-zh:codex-once`, an assistant can mention the one-note option and let the user choose. Running it checks local ChatGPT login and asks for confirmation before sending the current note’s translatable content to OpenAI. The command does not change the saved provider or authorize future translations. A successful login check does not verify plan eligibility or remaining usage.

## 配置助手

用户询问翻译方式时，助手可以通过已安装的命令列表判断是否有 `quick-zh:codex-once`，并提醒用户可以只对当前笔记使用本机 Codex。由用户自行选择。查看命令列表不会启动 CLI。运行该命令会先检查登录，确认后才将当前笔记的待译内容发送给 OpenAI。单次选择不会修改默认引擎或授权后续翻译。检查登录无法确认套餐权限或剩余额度。
