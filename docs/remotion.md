# Remotion 从 0 到 1 实战笔记

这份文档不是 Remotion 官网教程的搬运，而是结合本项目现状整理出的可执行规范。目标只有两个：

1. 让模板可以稳定渲染。
2. 让 AI 知道它到底能产出什么结构。

## 1. Remotion 在本项目里的工作方式

本项目的渲染链路是：

1. `workspaces/<slug>/narration-script.json`
2. `scripts/build-assets.mjs`
3. 生成音频、字幕、`video-meta.json`
4. `src/Root.tsx` 通过 `calculateMetadata` 动态注册 composition
5. `src/Video.tsx` 按章节拆成 `<Sequence>`
6. `src/templates/*` 根据 `template` 渲染每一章

结论：
- 脚本 JSON 才是事实来源
- 模板只负责“怎么画”
- 章节时长、字幕、配音都由构建脚本提前算好

脚本生成的完整字段说明见：[json-dsl-guide.md](./json-dsl-guide.md)。

## 2. Remotion 语法要点

### 2.1 所有动画都必须由帧驱动

正确做法：
- `useCurrentFrame()`
- `useVideoConfig()`
- `spring()`
- `interpolate()`

不要依赖：
- CSS transition
- CSS animation
- Tailwind animation class

原因很简单：Remotion 是逐帧渲染，不是浏览器实时动画。

### 2.2 Sequence 是时间轴，不是普通容器

本项目在 [src/Video.tsx](/Users/wangfeng7/codews/video-agi/src/Video.tsx) 里为每个 chapter 建一个 `<Sequence>`。

这意味着：
- chapter 内部的 `useCurrentFrame()` 是局部帧
- 模板可以只关心“当前章节如何动”
- 章节切换由外层时间轴负责

### 2.3 Composition 的时长不要写死

在 [src/Root.tsx](/Users/wangfeng7/codews/video-agi/src/Root.tsx) 里，composition 通过 `calculateMetadata` 读取：

- `narration-script.json`
- `generated/video-meta.json`
- `generated/captions.json`

这样 Studio 和实际 render 用的是同一份元数据。

### 2.4 模板设计应当“数据驱动”

不要把每个章节写死成一个 React 组件。

正确方向是：
- chapter 提供结构化数据
- template 解释这些数据
- AI 只负责产出数据，不负责写 JSX

这就是本次新增 `universal` 模板的核心设计。

## 3. Universal 模板设计原则

`universal` 的目标不是替代所有模板的审美，而是提供一个 AI 最容易稳定生成的“万能积木系统”。

核心原则：

1. 章节先选布局，再放元素。
2. 元素类型有限且可枚举。
3. 渲染层兼容旧字段回退。
4. AI 在生成前必须先看到元素白名单。

## 4. Universal 章节 DSL

每个章节除了基础字段外，优先支持：

```json
{
  "layout": "hero",
  "backgroundStyle": "mesh",
  "elements": []
}
```

### 4.1 layout

可选值：
- `hero`
- `split`
- `dashboard`
- `focus`
- `compare`
- `timeline`
- `stack`
- `closing`

### 4.2 backgroundStyle

可选值：
- `mesh`
- `grid`
- `spotlight`
- `aurora`
- `wave`

### 4.3 elements

每个元素都有统一结构：

```json
{
  "type": "headline",
  "region": "hero",
  "align": "left",
  "tone": "accent",
  "title": "标题",
  "text": "说明",
  "value": "可选短值",
  "footer": "可选脚注",
  "items": []
}
```

其中：
- `region`: `hero | left | right | bottom | floating`
- `align`: `left | center | right`
- `tone`: `accent | neutral | success | warning | danger`

支持的元素类型：
- `badge`
- `headline`
- `paragraph`
- `bullet-list`
- `chips`
- `stat-grid`
- `cards`
- `steps`
- `checklist`
- `comparison`
- `timeline`
- `quote`
- `callout`
- `code-window`
- `progress-bars`

完整目录见 [scene-elements.json](/Users/wangfeng7/codews/video-agi/docs/scene-elements.json)。

## 5. AI 生成链路如何接入元素目录

服务端在 [scripts/studio-server.mjs](/Users/wangfeng7/codews/video-agi/scripts/studio-server.mjs) 中会为 AI 生成脚本注入三层上下文：

1. [script-prompt.md](/Users/wangfeng7/codews/video-agi/docs/script-prompt.md)
2. [template-prompts.json](/Users/wangfeng7/codews/video-agi/docs/template-prompts.json) 中选中模板的说明
3. [scene-elements.json](/Users/wangfeng7/codews/video-agi/docs/scene-elements.json) 中对应模板的元素白名单

这一步很关键。

如果不给 AI 看白名单，AI 只能猜字段；
如果先给白名单，AI 才会稳定输出受控结构。

## 6. 渲染层落点

新增模板文件：

- [src/templates/UniversalTemplate.tsx](/Users/wangfeng7/codews/video-agi/src/templates/UniversalTemplate.tsx)

它做了三件事：

1. 优先解析 `layout + backgroundStyle + elements`
2. 如果缺失，就从 `bullets / cards / stats / steps / panels / closingLines` 自动回退
3. 按 `hero / left / right / bottom / floating` 区域进行排布

所以：
- AI 生成新脚本时优先走新 DSL
- 老脚本仍然可渲染

## 7. 写模板时的工程规则

### 7.1 先抽象数据形状，再写 UI

错误顺序：
- 先写很多视觉块
- 再让 AI 想办法凑字段

正确顺序：
- 先定义元素类型
- 再让模板解释这些元素

### 7.2 不要让一个章节同时塞太多结构型元素

同一章里这些通常选 1-2 个就够：
- `bullet-list`
- `steps`
- `comparison`
- `timeline`

否则画面会过载，AI 也更容易输出失控。

### 7.3 headline 一般一章只保留一个

因为它承担的是主信息锚点。
多个 headline 会破坏层级。

### 7.4 旧字段继续保留，但不再是首选

保留字段：
- `bullets`
- `cards`
- `stats`
- `steps`
- `panels`
- `closingLines`
- `imageUrl`

原因：
- 兼容旧模板
- 兼容旧工作区
- 兼容手工编辑

但在 AI 生成里，优先用 `elements`。

## 8. Studio 端变化

AI 生成面板里新增：
- `universal — 万能元素模板`

默认新建工作区脚本也改为 `template: "universal"`，并附带一份最小示例 `elements`。

## 9. 推荐的章节组织方式

### 开场
- `layout: hero`
- `elements: badge + headline + bullet-list + cards`

### 解释
- `layout: split`
- `elements: headline + paragraph + bullet-list + cards`

### 数据
- `layout: dashboard`
- `elements: headline + stat-grid + progress-bars`

### 对比
- `layout: compare`
- `elements: headline + comparison + callout`

### 流程
- `layout: timeline`
- `elements: headline + steps/timeline + checklist`

### 收尾
- `layout: closing`
- `elements: headline + quote/callout + chips`

## 10. 最终结论

Remotion 在这个项目里不是“写一堆酷炫动画”这么简单，而是三层协作：

1. JSON DSL 负责表达内容结构
2. Remotion 模板负责把 DSL 解释成逐帧画面
3. AI 生成前先读白名单，保证输出可控

这套方式比单纯堆模板更稳，也更适合持续扩展。  
以后如果要继续加能力，优先扩展 `scene-elements.json` 和 `UniversalTemplate.tsx`，而不是继续发散出更多无约束字段。
