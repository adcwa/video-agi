#!/usr/bin/env node
/**
 * 验证 narration-script.json 中每个章节的字幕数量是否足够覆盖内容项
 *
 * 问题：字幕数量 < 内容项数量时，最后几个内容项没有字幕覆盖，
 *       导致内容还未介绍完就被迫切到下一章节。
 *
 * 解决：验证并警告用户补充字幕，确保每个内容项都有对应的语音介绍。
 */
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const severityColors = {
  error: '\x1b[31m',   // red
  warn: '\x1b[33m',    // yellow
  info: '\x1b[36m',    // cyan
  reset: '\x1b[0m',
};

const log = (severity, message) => {
  const color = severityColors[severity] || '';
  console.log(`${color}[${severity.toUpperCase()}]${severityColors.reset} ${message}`);
};

/**
 * 计算章节的内容项数量（与 SafetyTemplate 场景使用的字段一致）
 */
const countContentItems = (chapter) => {
  const variant = chapter.variant || 'list';

  // 不同 variant 使用不同的字段
  switch (variant) {
    case 'hero':
      return Math.max(
        chapter.cards?.length || 0,
        chapter.bullets?.length || 0,
      );

    case 'list':
      return chapter.bullets?.length || 0;

    case 'spotlight':
      return chapter.stats?.length || chapter.bullets?.length || 0;

    case 'twoUp':
    case 'matrix':
      return Math.max(
        chapter.panels?.length || 0,
        chapter.bullets?.length || 0,
      );

    case 'flow':
    case 'pipeline':
      return chapter.steps?.length || chapter.bullets?.length || 0;

    case 'insight':
      return (chapter.stats?.length || 0) + (chapter.bullets?.length || 0);

    default:
      // 默认取最多的项
      return Math.max(
        chapter.cards?.length || 0,
        chapter.stats?.length || 0,
        chapter.steps?.length || 0,
        chapter.panels?.length || 0,
        chapter.bullets?.length || 0,
      );
  }
};

const validateWorkspace = async (slug) => {
  const scriptPath = path.join('workspaces', slug, 'narration-script.json');
  let script;

  try {
    const raw = await readFile(scriptPath, 'utf8');
    script = JSON.parse(raw);
  } catch (error) {
    log('error', `无法读取 ${scriptPath}: ${error.message}`);
    return {valid: false, errors: 1};
  }

  const results = [];
  let hasErrors = false;

  // 统计每个章节的字幕数量
  const captionCounts = {};
  script.segments?.forEach((seg) => {
    captionCounts[seg.chapterId] = (captionCounts[seg.chapterId] || 0) + 1;
  });

  // 验证每个章节
  script.chapters?.forEach((chapter) => {
    const contentItems = countContentItems(chapter);
    const captions = captionCounts[chapter.id] || 0;
    const diff = contentItems - captions;

    if (diff > 0) {
      hasErrors = true;
      results.push({
        chapterId: chapter.id,
        index: chapter.index,
        title: chapter.title,
        variant: chapter.variant,
        contentItems,
        captions,
        diff,
        severity: 'error',
      });
    } else if (diff === 0 && contentItems > 0) {
      results.push({
        chapterId: chapter.id,
        index: chapter.index,
        title: chapter.title,
        variant: chapter.variant,
        contentItems,
        captions,
        diff: 0,
        severity: 'ok',
      });
    } else if (diff < 0) {
      // 字幕比内容多，可能有冗余
      results.push({
        chapterId: chapter.id,
        index: chapter.index,
        title: chapter.title,
        variant: chapter.variant,
        contentItems,
        captions,
        diff,
        severity: 'warn',
      });
    }
  });

  // 输出结果
  console.log(`\n${'='.repeat(70)}`);
  console.log(`工作区: ${slug}`);
  console.log(`标题: ${script.title}`);
  console.log(`${'='.repeat(70)}\n`);

  const errors = results.filter(r => r.severity === 'error');
  const warns = results.filter(r => r.severity === 'warn');
  const oks = results.filter(r => r.severity === 'ok');

  if (errors.length > 0) {
    log('error', `发现 ${errors.length} 个章节字幕不足：\n`);
    errors.forEach((r) => {
      console.log(`  ${r.index} ${r.title} [${r.variant}]`);
      console.log(`    内容项: ${r.contentItems}  字幕: ${r.captions}  缺少: ${r.diff}`);
      console.log(`    → 需要补充 ${r.diff} 条字幕\n`);
    });
  }

  if (warns.length > 0) {
    log('warn', `${warns.length} 个章节字幕比内容多（可能冗余）：\n`);
    warns.forEach((r) => {
      console.log(`  ${r.index} ${r.title}: 内容=${r.contentItems} 字幕=${r.captions} 多出=${-r.diff}`);
    });
    console.log();
  }

  if (oks.length > 0) {
    log('info', `${oks.length} 个章节字幕数量匹配 ✓\n`);
  }

  // 生成建议
  if (errors.length > 0) {
    console.log(`\n${'─'.repeat(70)}`);
    log('error', '需要为以下章节补充字幕：\n');

    errors.forEach((r) => {
      console.log(`\n## 章节: ${r.index} ${r.title}`);
      console.log(`当前字幕数: ${r.captions}`);
      console.log(`内容项数: ${r.contentItems}`);
      console.log(`缺少: ${r.diff} 条字幕\n`);

      // 提取内容项文本作为建议
      const chapter = script.chapters.find(c => c.id === r.chapterId);
      if (chapter) {
        const items = [];
        if (chapter.cards) items.push(...chapter.cards.map(c => `卡片: ${c.title} - ${c.value}`));
        if (chapter.stats) items.push(...chapter.stats.map(s => `指标: ${s.label} - ${s.value}`));
        if (chapter.steps) items.push(...chapter.steps.map(s => `步骤: ${s.title} - ${s.detail}`));
        if (chapter.panels) items.push(...chapter.panels.map(p => `面板: ${p.title} - ${p.body}`));
        if (chapter.bullets) items.push(...chapter.bullets.map(b => `要点: ${b}`));

        console.log('内容项列表:');
        items.slice(0, r.contentItems).forEach((item, i) => {
          const marker = i < r.captions ? '✓' : '✗';
          console.log(`  ${marker} ${i + 1}. ${item}`);
        });

        if (items.length > r.captions) {
          console.log(`\n建议为标记 ✗ 的内容项补充字幕。`);
        }
      }
    });

    console.log(`\n${'─'.repeat(70)}\n`);
    log('error', '请在 narration-script.json 的 segments 数组中补充对应字幕。');
    log('info', '每条字幕应清晰介绍一个内容项，确保观众能跟上节奏。\n');
  }

  return {
    valid: !hasErrors,
    errors: errors.length,
    warns: warns.length,
  };
};

const main = async () => {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    log('error', '用法: node scripts/validate-captions.mjs <workspace-slug>');
    log('info', '示例: node scripts/validate-captions.mjs qa-l2');
    process.exit(1);
  }

  const slug = args[0];
  const result = await validateWorkspace(slug);

  if (!result.valid) {
    process.exit(1);
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
