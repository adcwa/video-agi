# 视频脚本 JSON DSL 说明

本文档用于指导 AI 生成 `narration-script.json`。脚本会被 `scripts/build-assets.mjs` 用来生成配音、字幕和时间轴，再由 `src/Video.tsx` 与 `src/templates/*` 渲染成视频。

生成结果必须是一个合法 JSON 对象，不要输出 Markdown 代码块、注释或解释文字。

## 顶层结构

```json
{
  "title": "视频标题",
  "subtitle": "视频副标题",
  "template": "universal",
  "captionSignature": "> AI_之一",
  "voiceProvider": "doubao",
  "tts": {
    "voiceType": "BV002_streaming",
    "encoding": "mp3",
    "rate": 24000,
    "speedRatio": 1.08,
    "volumeRatio": 1,
    "pitchRatio": 1,
    "silenceDuration": 0,
    "language": "cn",
    "emotion": "通用",
    "gapMs": 200,
    "endPadMs": 900
  },
  "segments": [],
  "chapters": []
}
```

字段说明：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 视频主标题，建议 12-28 个中文字符。 |
| `subtitle` | 是 | 副标题，建议 18-50 个中文字符。 |
| `template` | 否 | 视觉模板，默认由工作区或代码兜底；建议显式填写。 |
| `captionSignature` | 否 | 右上角署名，不填时默认 `> AI_之一`。 |
| `voiceProvider` | 是 | `doubao` 或其他本地兜底 provider；当前主路径使用 `doubao`。 |
| `tts` | 是 | 豆包 TTS 配置。除 `voiceType` 可按需要调整外，其余建议保持默认。 |
| `segments` | 是 | 逐字稿数组，决定配音、字幕和章节时长。 |
| `chapters` | 是 | 画面章节数组，决定视觉结构。 |

## TTS 配置

默认使用：

```json
{
  "encoding": "mp3",
  "rate": 24000,
  "speedRatio": 1.3,
  "volumeRatio": 1,
  "pitchRatio": 1,
  "silenceDuration": 0,
  "language": "cn",
  "emotion": "通用",
  "gapMs": 200,
  "endPadMs": 900
}
```

约束：

- `gapMs` 是片段之间的静音间隔，由拼接流程统一插入。
- `endPadMs` 是视频结尾留白。
- 不要把 `silenceDuration` 改大，避免 TTS 自带静音与拼接静音叠加。
- `emotion` 是构建脚本实际读取字段；不要写成 `storytelling`。

## Segments DSL

`segments` 是逐字稿数组，每条会生成一段音频和一条字幕。

```json
{
  "chapterId": "intro",
  "text": "这是一段口语化旁白，用来介绍当前章节的第一个内容点。",
  "matchHint": "第一个内容点"
}
```

字段说明：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `chapterId` | 是 | 必须匹配某个 `chapter.id`。 |
| `text` | 是 | TTS 朗读文本，也是字幕文本。建议 40-90 字。 |
| `matchHint` | 否 | 用于字幕驱动画面高亮，填写对应内容项的 `title`、`label` 或关键词。 |

生成规则：

- 每条 `text` 应口语化、可朗读，避免长从句、括号解释、符号堆砌。
- 当前字幕最多显示两行，因此单条 segment 不宜过长；建议 40-90 字。
- 每个可视化内容项至少应有一条 segment 对应介绍。
- `matchHint` 优先用于精确匹配，适合内容项标题相近或字幕无法直接覆盖关键词的场景。

## Chapter 基础 DSL

每个 `chapter` 至少包含：

```json
{
  "id": "intro",
  "index": "00",
  "title": "章节标题",
  "kicker": "章节标签",
  "summary": "本章画面摘要，用于模板主说明区域。",
  "bullets": ["要点一", "要点二", "要点三"],
  "accent": "#2EC4B6",
  "variant": "hero"
}
```

字段说明：

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `id` | 是 | 英文小写或短横线命名，唯一。 |
| `index` | 是 | 两位字符串，如 `00`、`01`。 |
| `title` | 是 | 章节标题，建议 6-14 个中文字符。 |
| `kicker` | 是 | 小标签，建议 4-12 个中文字符。 |
| `summary` | 是 | 视觉摘要，建议 40-100 字。 |
| `bullets` | 是 | 通用要点，建议 3-5 条，每条 6-20 字。 |
| `accent` | 是 | 十六进制颜色，用于强调色。 |
| `variant` | 是 | 当前模板内的场景变体。 |

可选富数据字段：

```json
{
  "cards": [{"title": "模块", "value": "短值", "detail": "说明"}],
  "stats": [{"label": "指标", "value": "92", "detail": "说明"}],
  "steps": [{"title": "步骤", "detail": "说明"}],
  "panels": [{"title": "对比项", "body": "正文", "footer": "脚注"}],
  "closingLines": ["收尾句一", "收尾句二"],
  "imageUrl": "https://example.com/image.jpg",
  "imageWidth": 1920,
  "imageHeight": 1080
}
```

## 模板与 Variant

`template` 决定整条视频的视觉系统，`chapter.variant` 决定该章节使用的场景结构。

| template | 适用场景 | variant |
| --- | --- | --- |
| `universal` | 通用元素 DSL，推荐默认选择 | `hero`、`split`、`dashboard`、`focus`、`compare`、`timeline`、`stack`、`closing`，也兼容旧 variant 推断 |
| `default` | 深色渐变、通用卡片风 | `hero`、`list`、`spotlight`、`twoUp`、`flow`、`pipeline`、`matrix`、`insight`、`closing`、`outro` |
| `safety` | 质量、安全、合规培训 | `hero`、`list`、`spotlight`、`twoUp`、`flow`、`pipeline`、`matrix`、`insight`、`closing`、`outro` |
| `briefing` | 资料/截图/文档解读 | `hero`、`list`、`twoUp`、`flow`、`pipeline`、`matrix`、`spotlight`、`insight`、`closing`、`outro` |
| `pixel` | 技术暗色、终端/像素风 | `hero`、`insight`、`flow`、`matrix`、`pipeline`、`closing` |
| `story` | 电影叙事、全屏图片 | `cinematic`、`quote`、`split`、`timeline`、`credits` |
| `shapes` | 几何动效、抽象概念 | `explode`、`orbit`、`build`、`compare`、`wave` |
| `minimal` | 浅色极简排版 | `title`、`list`、`spotlight`、`twoUp`、`outro` |
| `data` | 数据可视化仪表盘 | `bar`、`donut`、`line`、`table`、`dashboard` |
| `biography` | 人物传记、纪录片编辑风 | `portrait`、`chapter`、`pullquote`、`timeline`、`legacy` |
| `history` | 历史叙事、档案/报纸风 | `epoch`、`document`、`archive`、`map`、`chronicle` |
| `anime` | 二次元漫画风 | `action`、`dialogue`、`montage`、`reveal`、`ending` |
| `drama` | 情景剧情、角色对话 | `dialogue`、`monologue`、`ensemble`、`reaction`、`transition`、`ending` |

## 通用富数据选择

| 内容类型 | 推荐字段 | 适合 variant |
| --- | --- | --- |
| 开场钩子、核心结论 | `cards` 或 `bullets` | `hero`、`title`、`cinematic`、`action` |
| 要点列表 | `bullets` | `list`、`document`、`map` |
| 数据指标 | `stats` | `spotlight`、`insight`、`bar`、`donut`、`line`、`dashboard` |
| 模块卡片 | `cards` | `hero`、`twoUp`、`table`、`portrait`、`montage` |
| 流程步骤 | `steps` | `flow`、`pipeline`、`timeline`、`build`、`archive` |
| 对比分析 | `panels` | `matrix`、`compare`、`twoUp`、`table` |
| 结尾口号 | `closingLines` | `closing`、`outro`、`credits`、`ending`、`legacy` |
| 图片证据/背景 | `imageUrl` | `story`、`briefing`、`biography`、`history`、`anime`、`universal` |

## Universal 元素 DSL

当 `template = "universal"` 时，优先使用 `layout`、`backgroundStyle`、`elements`。

```json
{
  "id": "architecture",
  "index": "02",
  "title": "架构如何运转",
  "kicker": "四层模型",
  "summary": "用四个层次解释系统如何从输入到执行再到验收。",
  "bullets": ["输入收集", "任务编排", "工具执行", "结果验收"],
  "accent": "#2EC4B6",
  "variant": "timeline",
  "layout": "timeline",
  "backgroundStyle": "grid",
  "elements": []
}
```

### layout

| layout | 用途 |
| --- | --- |
| `hero` | 开场、大标题、主题钩子。 |
| `split` | 左右双栏说明。 |
| `dashboard` | 数据、指标、状态盘。 |
| `focus` | 核心观点、金句、单点强调。 |
| `compare` | 正反、前后、AB 对比。 |
| `timeline` | 流程、阶段、时间线。 |
| `stack` | 纵向讲述、层层递进。 |
| `closing` | 总结、行动号召。 |

### backgroundStyle

可选值：`mesh`、`grid`、`spotlight`、`aurora`、`wave`。

选择建议：

- 技术、产品、系统：`grid`
- 抽象、品牌、愿景：`aurora`
- 核心观点、金句：`spotlight`
- 流程、趋势、时间线：`wave`
- 通用场景：`mesh`

### element 通用结构

```json
{
  "id": "optional-id",
  "type": "headline",
  "region": "hero",
  "align": "left",
  "tone": "accent",
  "title": "标题",
  "text": "正文",
  "value": "短值",
  "footer": "脚注",
  "items": []
}
```

枚举：

- `region`: `hero`、`left`、`right`、`bottom`、`floating`
- `align`: `left`、`center`、`right`
- `tone`: `accent`、`neutral`、`success`、`warning`、`danger`

### element type

| type | 用途 | 关键字段 |
| --- | --- | --- |
| `badge` | 小标签、阶段名 | `text` |
| `headline` | 主标题与摘要 | `title`、`text` |
| `paragraph` | 连续解释 | `title`、`text` |
| `bullet-list` | 重点列表 | `items[].label/detail` |
| `chips` | 关键词标签 | `items[].label` |
| `stat-grid` | 指标卡片 | `items[].label/value/detail` |
| `cards` | 模块卡、概念卡 | `items[].title/value/text/detail` |
| `steps` | 编号步骤 | `items[].title/detail` |
| `checklist` | 检查清单 | `items[].label/detail/state` |
| `comparison` | 对比卡片 | `items[].title/text/footer` |
| `timeline` | 阶段时间线 | `items[].title/detail` |
| `quote` | 金句 | `text`、`footer` |
| `callout` | 高亮总结 | `title`、`text` |
| `code-window` | 代码、命令、DSL | `title`、`text` |
| `progress-bars` | 完成度、成熟度 | `items[].label/value/detail` |

Universal 生成规则：

- 每章建议 3-6 个 `elements`。
- 每章最多 1 个 `headline`，通常放在 `hero` 区。
- 结构型元素不要堆叠过多；`bullet-list`、`steps`、`comparison`、`timeline` 选 1-2 个即可。
- `bottom` 区适合 `chips`、`timeline`、`progress-bars`、`callout`。
- `floating` 区只放少量补充标签，避免遮挡主内容。

## 模板专项规则

### default / safety / briefing

这三类模板共享较多结构：

- `hero`: 用 `cards` 或 `bullets` 展示开场指标/卖点。
- `list`: 使用 `bullets`，适合 3-6 条要点。
- `spotlight`: 使用 `stats`，适合关键数字。
- `twoUp`: 使用 `cards`，适合左右对照或模块拆分。
- `flow` / `pipeline`: 使用 `steps`，适合 3-6 步流程。
- `matrix`: 使用 `panels`，适合 2-6 个对比项。
- `insight`: 使用 `stats` + `bullets`，适合数据结论。
- `closing` / `outro`: 使用 `closingLines`。

`safety` 适合安全、质量、合规内容，建议 accent 使用 `#17665F`、`#D4A843`、`#C94F4F` 等稳重警示色。

`briefing` 可额外使用 `imageUrl`、`imageWidth`、`imageHeight` 来展示上传资料、截图或证据图。

### pixel

- `hero`: `cards` 最多展示 3 个。
- `insight`: `stats` 最多展示 4 个，右侧配合 `bullets`。
- `flow` / `pipeline`: `steps` 最多展示 5 个。
- `matrix`: `panels` 最多展示 6 个。
- `closing`: `closingLines` 建议 2-4 行，每行 8-18 字。

### story

- 每章强烈建议填写 `imageUrl`。
- `cinematic`: 大标题叙事开场。
- `quote`: 使用 `bullets[0]` 作为引言正文。
- `split`: 使用 `bullets` 做分栏叙事。
- `timeline`: 使用 `steps`。
- `credits`: 使用 `closingLines` 或 `summary` 做片尾。

### shapes

- `explode`: 使用 `bullets` 作为爆发标签。
- `orbit`: 使用 `bullets` 作为轨道节点。
- `build`: 使用 `steps`。
- `compare`: 使用 `panels`。
- `wave`: 使用 `stats` 或 `bullets`。
- 文案要短，几何模板不适合大段文字。

### minimal

- `title`: 开场标题。
- `list`: 使用 `bullets`。
- `spotlight`: 使用 `stats`。
- `twoUp`: 使用 `cards`。
- `outro`: 使用 `closingLines`。
- 保持留白感，标题和 bullets 都应更短。

### data

- `bar`、`donut`、`line`、`dashboard` 优先使用 `stats`。
- `table` 使用 `cards`，也可由 `stats` 转换。
- `stats.value` 必须是可解析数字或百分比数字字符串，不要写 `约三成` 这类自然语言。
- `line` 中 `stats` 顺序就是折线顺序。

### biography

- `portrait`: 使用 `imageUrl`、`bullets`、`cards`。
- `chapter`: 使用 `summary`、`bullets`、`cards`。
- `pullquote`: `bullets[0]` 是引言，`bullets[1]` 是署名或来源。
- `timeline`: 使用 `steps`，`title` 通常写年份。
- `legacy`: 使用 `cards` 和 `closingLines`。

### history

- `epoch`: 使用 `imageUrl` 和 `cards` 展示时代数据。
- `document`: 使用 `imageUrl`、`summary`、`bullets`、`cards`。
- `archive`: 使用 `steps`，`title` 可写档案编号。
- `map`: 使用 `imageUrl` 和 `bullets`。
- `chronicle`: 使用 `bullets` 和 `closingLines`。
- 时间、人物、地点必须准确，不要编造史实。

### anime

- `action`: 使用 `cards` 三连卡，`value` 要短。
- `dialogue`: 使用 `imageUrl`、`summary`、`bullets`，适合对话气泡。
- `montage`: 使用 `cards` 四格漫画。
- `reveal`: 使用 `imageUrl`、`kicker`、`title`、`summary`、`bullets`。
- `ending`: 使用 `closingLines`、`bullets`、`imageUrl`。
- 语言可以更口语、更有节奏，但不要牺牲信息准确性。

### drama

`drama` 使用 `cards` 定义角色、站位、动作和台词。

```json
{
  "variant": "dialogue",
  "kicker": "第一幕",
  "title": "问题出现",
  "summary": "两位角色讨论当前问题。",
  "accent": "#E63946",
  "bullets": ["旁白说明", "关键冲突", "解决方向"],
  "cards": [
    {"title": "left", "value": "角色A", "detail": "talk:这件事为什么会发生？"},
    {"title": "right", "value": "角色B", "detail": "gesture:先看流程，再看责任边界。"},
    {"title": "scene", "value": "office", "detail": ""}
  ]
}
```

`cards` 约定：

- `title`: 角色站位，支持 `left`、`right`、`center`、`far-left`、`far-right`；特殊值 `scene` 表示背景。
- `value`: 角色名；当 `title = "scene"` 时表示背景名。
- `detail`: `动作:台词`，动作支持 `idle`、`talk`、`gesture`、`shocked`、`happy`、`sad`、`angry`、`bow`、`wave`、`think`。
- 背景支持 `living-room`、`office`、`outdoor`、`ancient`、`tech`、`street`、`classroom`、`cafe`。

## Segments 与画面同步

生成时先数清每章的可视化内容项，再写 segments。

| variant / 字段 | 内容项计数 |
| --- | --- |
| `cards` 主导 | `cards.length` |
| `stats` 主导 | `stats.length` |
| `steps` 主导 | `steps.length` |
| `panels` 主导 | `panels.length` |
| `bullets` 主导 | `bullets.length` |
| `insight` | `stats.length + bullets.length` |
| `elements` 主导 | 结构元素的 `items` 总数，或主要元素数量 |

要求：

- 每章 `segments` 数量应大于或等于主要内容项数量。
- 每条 segment 最好介绍一个内容项。
- `matchHint` 填内容项标题，可以帮助模板把高亮同步到对应 item。
- 章节开场和总结 segment 可以额外增加，但不要导致字幕过密。

## 推荐生成流程

1. 选定 `template`。
2. 设计 5-8 个章节，每章确定 `id`、`variant` 和核心内容项。
3. 补齐 `cards` / `stats` / `steps` / `panels` / `elements` 等视觉数据。
4. 按内容项逐条生成 `segments`，必要时添加 `matchHint`。
5. 检查所有 `segment.chapterId` 都能匹配 `chapters[].id`。
6. 检查 JSON 可以直接解析，没有注释、尾逗号、Markdown 包裹。

## 最小示例

```json
{
  "title": "AI 团队如何协作",
  "subtitle": "从单点工具到多代理组织的工作方式升级",
  "template": "universal",
  "captionSignature": "> AI_之一",
  "voiceProvider": "doubao",
  "tts": {
    "encoding": "mp3",
    "rate": 24000,
    "speedRatio": 1.08,
    "volumeRatio": 1,
    "pitchRatio": 1,
    "silenceDuration": 0,
    "language": "cn",
    "emotion": "通用",
    "gapMs": 200,
    "endPadMs": 900
  },
  "segments": [
    {
      "chapterId": "intro",
      "text": "过去我们把 AI 当成一个工具，但真正的变化，是把多个代理组织成一支可以协作的团队。",
      "matchHint": "AI 团队"
    },
    {
      "chapterId": "intro",
      "text": "这支团队需要角色分工、任务编排、过程记录和人工审批，而不只是更强的模型。",
      "matchHint": "治理"
    }
  ],
  "chapters": [
    {
      "id": "intro",
      "index": "00",
      "title": "AI 团队登场",
      "kicker": "组织化协作",
      "summary": "用团队视角解释多代理系统的核心价值：不是单个模型变强，而是角色、流程和治理一起工作。",
      "bullets": ["角色分工", "任务编排", "人工审批"],
      "accent": "#2EC4B6",
      "variant": "hero",
      "layout": "hero",
      "backgroundStyle": "grid",
      "elements": [
        {
          "type": "headline",
          "region": "hero",
          "title": "AI 团队如何协作",
          "text": "多代理系统的关键，是把能力组织起来。"
        },
        {
          "type": "cards",
          "region": "right",
          "items": [
            {"title": "角色", "value": "分工", "detail": "不同代理负责不同任务"},
            {"title": "流程", "value": "编排", "detail": "任务按阶段推进"},
            {"title": "治理", "value": "审批", "detail": "高风险动作保留人工判断"}
          ]
        }
      ]
    }
  ]
}
```
