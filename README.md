# Video AGI 使用手册

这是一个基于 Remotion 的 AI 视频生成项目，用 JSON 脚本描述视频内容，再生成配音、字幕、时间轴和 MP4。项目支持两种主要生产方式：

- 使用本地 Studio 页面生成和管理视频工作区。
- 使用 Claude Code / Codex 等 Agent 生成脚本，再回到项目中构建与预览。

## 1. 环境准备

安装依赖：

```bash
npm install
```

复制环境变量模板：

```bash
cp .env.example .env
```

然后按下面的配置说明补齐 `.env`。`.env` 包含密钥，不要提交到 Git。

## 2. 豆包配置


项目里有两类豆包配置，分别用于不同阶段：

| 用途 | 变量 | 说明 |
| --- | --- | --- |
| 文本生成 | `doubao_api_key` | 火山方舟 Ark API Key，用于 Studio 的 AI 生成脚本和主题研究 |
| 文本生成 | `doubao_modle_id` | 火山方舟模型 ID，代码当前读取这个字段名，注意是 `modle`... |
| 语音合成 | `doubao_api_id` | 豆包语音应用 App ID |
| 语音合成 | `doubao_access_token` | 豆包语音 Access Token |
| 语音合成 | `doubao_secret_key` | 豆包语音 Secret Key |
| 语音合成 | `doubao_voice_type` | 默认音色，例如 `BV700_V2_streaming` |
| 语音合成 | `doubao_cluster_id` | 语音集群，通常为 `volcano_tts` |

### 2.1 获取文本生成配置

1. 登录火山引擎控制台，进入「火山方舟 Ark」。https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey?apikey=%7B%7D
2. 开通并选择一个可用的模型。
3. 创建或复制 API Key，填入 `.env` 的 `doubao_api_key`。
4. 复制模型 ID，填入 `.env` 的 `doubao_modle_id`。

可参考 [docs/AI接入.md](docs/AI接入.md) 中的 Ark 调用示例。项目的 Studio 服务会读取这两个变量，请求 `https://ark.cn-beijing.volces.com/api/v3/chat/completions`。

### 2.2 获取语音合成配置
https://console.volcengine.com/speech/app
1. 登录火山引擎控制台，进入豆包/火山语音相关服务。
2. 创建语音合成应用，获取 App ID、Access Token、Secret Key。
3. 将它们分别写入 `.env` 的 `doubao_api_id`、`doubao_access_token`、`doubao_secret_key`。
4. 选择默认音色并写入 `doubao_voice_type`。
5. `doubao_cluster_id` 默认  `volcano_tts`。
   
![alt text](docs/image.png)

项目构建音频时会调用 `https://openspeech.bytedance.com/api/v1/tts`，并生成分段语音、字幕和最终 `narration.m4a`。

## 3. 使用 Studio 生成视频

启动 Studio：

```bash
npm run studio
```

打开：

```text
http://localhost:4000
```

常用流程：

1. 在 Studio 中创建或选择一个 workspace。
2. 选择模板、音色、标题、主题和资料。
3. 使用 AI 生成功能生成 `narration-script.json`。
4. 检查 JSON 内容，确认后保存到工作区。
5. 点击构建，生成音频、字幕和时间轴。
6. 打开 Remotion Preview 检查画面和字幕。
7. 需要成片时再渲染 MP4。

同时启动 Studio 服务和 Remotion Preview：

```bash
npm run dev
```

其中：

- Studio API 默认端口是 `4000`，可通过 `STUDIO_PORT` 覆盖。
- Remotion Preview 会由 `npm run preview` 或 Studio 页面启动。
- Studio 的 AI 生成会读取 [docs/script-prompt.md](docs/script-prompt.md)、[docs/template-prompts.json](docs/template-prompts.json) 和 [docs/scene-elements.json](docs/scene-elements.json)。

## 4. 使用 Claude Code / Codex Agent 生成

当你希望让 Claude Code、Codex 或其他 Agent 直接生成视频脚本时，推荐把 [docs/lesson-asset/prompt-template.md](docs/lesson-asset/prompt-template.md) 作为提示词模板参考。

推荐流程：

1. 准备主题资料，例如 `docs/lesson-asset/*.md`。
2. 把 `docs/lesson-asset/prompt-template.md` 的约束交给 Agent。
3. 要求 Agent 输出可渲染的 `narration-script.json`。
4. 将脚本保存到目标工作区，例如 `workspaces/<slug>/narration-script.json`。
5. 运行构建命令生成配音和字幕。
6. 在 Remotion Preview 中检查画面、字幕同步和章节高亮。

示例 Agent 请求：

```text
参考 docs/lesson-asset/prompt-template.md，根据主题资料生成一个可预览的视频工作区脚本。
要求输出合法 narration-script.json，使用 doubao 语音，字幕和章节内容一一对应，不要主动渲染 mp4。
主题资料：@file:docs/lesson-asset/xxx.md
```

脚本结构规范可参考 [docs/json-dsl-guide.md](docs/json-dsl-guide.md) 和 [docs/script-prompt.md](docs/script-prompt.md)。

## 5. 命令行工作流

创建工作区：

```bash
npm run new:ws -- my-topic "视频标题" "视频副标题"
```

编辑脚本：

```text
workspaces/my-topic/narration-script.json
```

构建配音、字幕和时间轴：

```bash
npm run build:ws -- my-topic
```

预览：

```bash
npm run preview
```

渲染 MP4：

```bash
npm run render:ws -- my-topic
```

输出文件：

```text
out/my-topic.mp4
```

## 6. 脚本生成注意事项

- `segments[].chapterId` 必须能匹配 `chapters[].id`。
- 每个可视化内容项都应有对应的口播段落。
- 建议为字幕段落添加 `matchHint`，用于稳定驱动画面高亮。
- 流程类章节要提供明确的 `steps`，不要使用“步骤1/步骤2”这类占位标题。
- 默认语音提供方使用 `doubao`。
- 不需要主动生成 MP4 时，只构建和预览即可。

## 7. 常见问题

### Studio 提示缺少 `doubao_api_key` 或 `doubao_modle_id`

检查 `.env` 是否已配置文本生成变量。注意项目当前读取的是 `doubao_modle_id`，不是 `doubao_model_id`。

### 构建语音失败

检查 `.env` 中的 `doubao_api_id`、`doubao_access_token`、`doubao_secret_key`、`doubao_voice_type` 和 `doubao_cluster_id` 是否正确。

### 缺少 ffmpeg 或 ffprobe

项目依赖 `ffmpeg-static` 和 `ffprobe-static`，通常 `npm install` 后即可使用。若本地环境仍提示缺失，可安装：

```bash
brew install ffmpeg
```

也可以通过环境变量指定路径：

```bash
FFMPEG_PATH=/path/to/ffmpeg FFPROBE_PATH=/path/to/ffprobe npm run build:ws -- my-topic
```
