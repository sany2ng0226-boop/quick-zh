# Quick Chinese Translate

[English](#quick-chinese-translate) · [中文](#中文说明)

Translate an entire Obsidian note into Simplified Chinese with one click. Quick Chinese Translate creates a new Chinese copy while keeping the original note untouched and protecting the Markdown structures that should not be translated.

Built for clipped articles, research notes, technical writing, and any other foreign-language note you want to keep as a clean, offline-readable Chinese copy.

## Optional local Codex on macOS

Google stays the default. To try Codex for one note, open the command palette, search for **Codex** and choose **仅本次用本机 Codex 翻译（检查 ChatGPT 登录）**. Review the note name and choose **仅翻译这篇** or cancel. To keep using Codex, select **ChatGPT 订阅（Codex）** in settings and click **检查登录**.

This option requires the [Codex CLI](https://developers.openai.com/codex/cli/) signed in with ChatGPT. A desktop app alone does not establish CLI availability. The login check runs `codex login status` without note text. It cannot verify remaining usage. Translation sends text to OpenAI and uses the user's Codex allowance. The plugin does not install the CLI, copy its credentials or switch to another provider after a failure.

**For users and AI assistants** — The optional command ID is `quick-zh:codex-once`. If it appears in the installed command list, a setup assistant can offer it when asked about translation options. The user chooses whether to use it. Listing commands requires no login check. Running this command checks login and opens a user confirmation. It does not change the saved provider.

## Why Quick Chinese Translate?

Reading foreign-language sources should not interrupt your note-taking workflow. Quick Chinese Translate brings full-note translation into Obsidian, so you can turn a clipped article or technical document into a reusable Chinese note without copying text into another app or rebuilding its formatting.

The plugin focuses on a practical distinction: translate the content, preserve the structure. It creates a separate translated copy, keeps the source available for comparison, and protects code, links, formulas, and note metadata. Translation runs through the provider you choose; the plugin does not operate a translation relay server.

Quick Chinese Translate is open source under the MIT license and is available in the official Obsidian Community Plugins directory.

## What it does

- Translates the complete note instead of only selected text.
- Translates the note title and uses it as the new filename.
- Translates `title` and `description` in frontmatter while preserving all other properties.
- Keeps fenced code blocks unchanged and never sends them to the translation provider.
- Preserves Obsidian wikilink and embed targets, Markdown link destinations, bare URLs, and LaTeX math.
- Keeps paragraph order stable when long notes are translated concurrently.
- Creates a numbered copy when the translated filename already exists. In-place updates require an explicit choice.
- Leaves the source note untouched as the original reference.

## Translation providers

| Provider | Setup | Notes |
| --- | --- | --- |
| Google | None | Free default for quick, convenient translation |
| DeepL | Your DeepL API key | Supports DeepL Free and Pro endpoints |
| DeepSeek | Your DeepSeek API key | Official endpoint, model presets, non-thinking translation, and retry handling |
| ChatGPT subscription (macOS) | Codex CLI signed in with ChatGPT | Prioritizes the opening, then groups up to 32 fragments or 12,000 characters per batch. Up to two batches run at once using Codex plan limits. |
| OpenAI | Your OpenAI API key | Official endpoint and model presets |
| Claude | Your Anthropic API key | Official Claude Messages API and model presets |

Google translates up to 3 chunks per note concurrently by default (adjustable from 1 to 4). Identical body fragments share one request within a note.

DeepSeek, OpenAI, and Claude support 1–6 concurrent translation chunks for long notes. The default is 2. Temporary rate-limit and server failures use bounded exponential backoff, while authentication errors fail immediately.

Every API-based provider uses the current user's own key. The plugin does not include a shared key, proxy requests through the plugin author, or pay provider charges on the user's behalf.

## Usage

1. Open the note you want to translate.
2. Click the **译** ribbon icon, or run **翻译当前笔记 → 中文** from the command palette.
3. Review the destination, provider and usage terms the first time you use each engine. Choose **开始翻译** to send the note.
4. Pause, resume or cancel from the progress notice. Reopen it with **管理正在进行的翻译**. Requests already sent may still complete and incur charges.
5. All providers preview completed paragraphs in order. The saved note replaces the preview in the same tab. If you switch away, use **查看译文** in the notification or run **打开最近的译文**.

New translations go beside the source by default. Set **译文文件夹** to a vault folder or use `/` for the root. The **译自** link identifies translations after sync. You can reopen, update in place or save another copy. An update stops if the file changes while the translation runs.

Right-click a paragraph in reading or editing mode and choose **查看对应原文**. Links, images and Shift + right-click keep the usual reading menu. On mobile, select text and run **查看对应原文** from the command palette. Local paragraph fingerprints let unchanged paragraphs keep their matches after edits.


The progress notice counts completed fragments. If Codex reports a temporary rate limit, the notice counts down, then the plugin retries the affected batch once and runs the remaining queue one batch at a time. Waiting does not use the three-minute translation timeout. To continue an interrupted translation, open the same source note and translate again. Completed batches survive an Obsidian restart. Changing the translatable input starts a fresh translation.

Completed batches are stored on this Mac under `~/Library/Application Support/obsidian/quick-zh/checkpoints/`. Checkpoints contain source and translated text. Saving clears the current checkpoint. After cancellation you can resume or remove it. Use **清理本库翻译断点** to review the count and confirm removal for this vault.

Choose an API provider and enter its key under **Settings → Quick Chinese Translate**. Google is selected by default and requires no configuration.

## Installation

### Obsidian Community Plugins

1. Open **Settings → Community plugins → Browse** in Obsidian.
2. Search for **Quick Chinese Translate**.
3. Select **Install**, then **Enable**.

You can also [open the plugin listing in Obsidian](obsidian://show-plugin?id=quick-zh).

### Manual installation

Copy `main.js` and `manifest.json` into your vault's `.obsidian/plugins/quick-zh/` directory, then enable **Quick Chinese Translate** under **Settings → Community plugins**.

### BRAT

Add `sany2ng0226-boop/quick-zh` to [BRAT](https://github.com/TfTHacker/obsidian42-brat).

## Privacy and API keys

- Translation text goes to the selected provider. Subscription mode passes the selected note’s translatable fragments to the local Codex CLI over stdin for processing by OpenAI.
- API keys belong to each user and are never bundled with the plugin or published in the repository.
- On supported Obsidian versions, keys are stored in local SecretStorage and shown as masked fields in settings.
- The plugin does not collect analytics or relay translation content through its own server.
- Avoid sending sensitive notes to third-party translation services unless their privacy terms meet your needs.

---

## 中文说明

Quick Chinese Translate 是一个面向 Obsidian 的整篇笔记中文翻译插件。点击一次，即可生成一份简体中文副本；原文保持不动，Markdown、笔记属性和技术内容得到针对性保护。

它适合剪藏文章、研究资料、技术文档，以及任何希望保存为干净、可离线阅读中文版的外文笔记。

## 可选的本机 Codex（macOS）

默认使用 Google。打开笔记，在命令面板搜 **Codex**，选择 **仅本次用本机 Codex 翻译（检查 ChatGPT 登录）**。核对笔记名后点 **仅翻译这篇**，下次仍用原来的引擎。要长期使用，可在插件设置里选择 **ChatGPT 订阅（Codex）**，再点 **检查登录**。

需要安装 [Codex CLI](https://developers.openai.com/codex/cli/) 并使用 ChatGPT 登录。只安装桌面应用不一定能找到 CLI。检查只运行 `codex login status`，不发送笔记，也不能验证剩余额度。翻译时会将待译内容发送给 OpenAI 并使用本人的 Codex 额度。插件不会自动安装 CLI、复制登录凭据或在失败后换用其他服务。

**给用户和 AI 助手的提示**　如果已安装的命令列表里有 `quick-zh:codex-once`，助手在介绍翻译方式时可以提醒用户有这个选项，由用户自行决定。查看命令列表无需检查登录。运行命令会检查登录并弹出确认框，不修改默认引擎。

## 它能做什么

- 翻译整篇笔记，不需要手动选择文字或复制粘贴。
- 翻译笔记标题，并将中文标题作为新文件名。
- 翻译 frontmatter 中的 `title` 和 `description`，其余属性保持原样。
- 围栏代码块保持不变，并且不会发送给翻译服务商。
- 保护双链与嵌入目标、Markdown 链接地址、裸 URL 和 LaTeX 公式。
- 长文并发翻译后仍按原文顺序组装，不打乱段落。
- 目标文件已存在时自动创建带序号的新副本，不覆盖已有笔记。
- 原始笔记始终保留，作为可靠的原文依据。

## 翻译服务商

| 服务商 | 配置 | 说明 |
| --- | --- | --- |
| Google | 无需配置 | 默认免费模式，开箱即用 |
| DeepL | 用户自己的 DeepL API Key | 支持 Free 和 Pro 接口 |
| DeepSeek | 用户自己的 DeepSeek API Key | 官方接口、模型预设、非思考翻译和自动重试 |
| ChatGPT 订阅（macOS） | 本机 Codex CLI 使用 ChatGPT 登录 | 开头用小批次优先翻译，后续每批最多 32 个片段、12,000 个字符。最多两批并发，使用 Codex 订阅额度。 |
| OpenAI | 用户自己的 OpenAI API Key | 官方接口和模型预设 |
| Claude | 用户自己的 Anthropic API Key | 官方 Messages API 和模型预设 |

Google 默认每篇笔记并发翻译 3 个分段，可调为 1–4。同一篇正文里完全相同的片段只请求一次。

DeepSeek、OpenAI 和 Claude 支持 1–6 个长文分段并发，默认并发数为 2。遇到限流或临时服务器错误时会进行有限次数的指数退避重试；Key 错误等认证问题不会反复请求。

所有需要 API 的服务商都使用当前用户自己的 Key。插件不提供共享 Key，不通过作者的服务器转发请求，也不承担用户的 API 费用。

## 使用方法

1. 打开需要翻译的笔记。
2. 点击左侧栏的 **译** 图标，或在命令面板运行 **翻译当前笔记 → 中文**。
3. 首次使用每个引擎时，先确认内容会发给谁、如何计费和译文保存位置，再点 **开始翻译**。
4. 在进度提示里暂停、继续或取消。点击文字不会关闭提示，点 **收起** 后可用命令 **管理正在进行的翻译** 找回。已发出的请求仍可能完成并产生费用。
5. 所有引擎都能按段预览，开头译好就能开始阅读，保存后预览会在原标签页切换为可编辑的译文。如果已经切到别处，点通知里的 **查看译文** 或运行 **打开最近的译文** 即可。

新译文默认放在原文旁边。可以在 **译文文件夹** 填写库内路径，例如 `译文/阅读`，或用 `/` 指定根目录。更新会保留原位置，翻译期间手动改过的文件不会被覆盖。

译文的属性里会记下 `译自: [[原笔记]]`，点一下就能回到原文；换设备或同步后也能认出译文。再次翻译同一篇笔记时，可以打开已有译文、用新原文更新这份译文，或另存一份；译文改过时会先提醒。在编辑或阅读视图右键点击译文段落，选择 **查看对应原文**。右键链接或图片、或按住 Shift 右键，仍是原菜单。手机上选中文字后，在命令面板运行 **查看对应原文**。改动某一段只影响这一段的对照；增删段落后，新加的段落没有对应原文。0.7 及更早版本生成的译文没有 `译自` 属性，不会被自动识别。


进度提示显示已译片段数。遇到临时限流会显示倒计时，到期后自动重试受影响的批次一次，后续改为一次翻一批。等待时间单独计时，每次翻译仍有三分钟。如果中断，重开同一篇原文，再点「译」即可接着翻。重启 Obsidian 后仍可续翻；修改待译内容会开始一轮新翻译。

已完成批次暂存在本机 `~/Library/Application Support/obsidian/quick-zh/checkpoints/`，断点含原文和译文片段，保存成功后自动清理本次断点。取消后如已有断点，可继续翻译或点 **清除此断点**。命令 **清理本库翻译断点** 会先确认数量，无法识别所属库的旧断点会保留。

使用 API 引擎时，在 **设置 → Quick Chinese Translate** 中选择服务商并填写对应 Key。默认使用 Google，无需配置。

## 安装

### Obsidian 社区插件市场

1. 打开 Obsidian 的 **设置 → 第三方插件 → 浏览**。
2. 搜索 **Quick Chinese Translate**。
3. 点击 **安装**，然后 **启用**。

也可以[在 Obsidian 中打开插件页面](obsidian://show-plugin?id=quick-zh)。

### 手动安装

将 `main.js` 和 `manifest.json` 放入库目录下的 `.obsidian/plugins/quick-zh/`，然后前往 **设置 → 第三方插件** 启用 **Quick Chinese Translate**。

### BRAT

在 [BRAT](https://github.com/TfTHacker/obsidian42-brat) 中添加仓库 `sany2ng0226-boop/quick-zh`。

## 隐私与 API Key

- 待翻译文本发送给所选服务商。订阅模式通过标准输入把当前笔记需要翻译的片段交给本机 Codex CLI，由 OpenAI 处理。
- API Key 属于各个用户，不会内置在插件中，也不会上传到公开仓库。
- 在支持的 Obsidian 版本中，Key 保存在本机 SecretStorage，并在设置页中以密码形式遮挡。
- 插件不收集分析数据，也不会通过自己的服务器中转翻译内容。
- 如果笔记包含敏感信息，请先确认所选服务商的隐私条款符合你的需求。

## License

MIT
