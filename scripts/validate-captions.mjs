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

const buildFallbackItem = (prefix, index, title, text, ref, prop = 'highlightKey') => ({
  key: ref?.[prop] || `${prefix}-${index}`,
  text,
  ref,
  prop,
  index,
  title,
});

const collectRenderableItems = (chapter) => {
  const variant = chapter.variant || 'list';

  const cardsFromBullets = (chapter.bullets || []).map((value, i) => ({title: `要点 ${i + 1}`, value}));
  const stepsFromBullets = (chapter.bullets || []).map((detail, i) => ({title: `步骤 ${i + 1}`, detail}));
  const panelsFromBullets = (chapter.bullets || []).map((body, i) => ({title: `模块 ${i + 1}`, body}));
  const statsFromBullets = (chapter.bullets || []).map((value, i) => ({label: `指标 ${i + 1}`, value}));

  switch (variant) {
    case 'hero': {
      const items = (chapter.cards || cardsFromBullets).slice(0, 3);
      return items.map((item, i) => buildFallbackItem('hero', i, item.title, `${item.title} ${item.value}`, item));
    }
    case 'list': {
      return (chapter.bullets || []).map((text, i) => ({
        key: `bullet-${i}`,
        text,
        index: i,
        title: `要点 ${i + 1}`,
      }));
    }
    case 'spotlight': {
      const stats = (chapter.stats || statsFromBullets).slice(1, 4);
      return stats.map((item, i) => buildFallbackItem('stat', i + 1, item.label, `${item.label} ${item.value}`, item));
    }
    case 'twoUp': {
      const items = (chapter.cards || cardsFromBullets).slice(0, 4);
      return items.map((item, i) => buildFallbackItem('card', i, item.title, `${item.title} ${item.value}`, item));
    }
    case 'flow':
    case 'pipeline': {
      const items = (chapter.steps || stepsFromBullets).slice(0, 6);
      return items.map((item, i) => buildFallbackItem('step', i, item.title, `${item.title} ${item.detail}`, item));
    }
    case 'matrix': {
      const items = (chapter.panels || panelsFromBullets).slice(0, 6);
      return items.map((item, i) => buildFallbackItem('panel', i, item.title, `${item.title} ${item.body}`, item));
    }
    case 'insight': {
      const stats = (chapter.stats || []).slice(0, 4).map((item, i) => buildFallbackItem('stat', i, item.label, `${item.label} ${item.value}`, item));
      const bullets = (chapter.bullets || []).slice(0, 5).map((text, i) => ({
        key: `bullet-${i}`,
        text,
        index: i,
        title: `要点 ${i + 1}`,
      }));
      return [...stats, ...bullets];
    }
    default: {
      return (chapter.bullets || []).map((text, i) => ({
        key: `bullet-${i}`,
        text,
        index: i,
        title: `要点 ${i + 1}`,
      }));
    }
  }
};

const countContentItems = (chapter) => collectRenderableItems(chapter).length;

const applyHighlightKeyFix = (script) => {
  let fixedChapters = 0;
  let fixedSegments = 0;

  const segmentMap = new Map();
  script.segments?.forEach((seg, idx) => {
    const list = segmentMap.get(seg.chapterId) || [];
    list.push({seg, idx});
    segmentMap.set(seg.chapterId, list);
  });

  for (const chapter of script.chapters || []) {
    const items = collectRenderableItems(chapter);
    const segEntries = segmentMap.get(chapter.id) || [];
    if (items.length === 0 || segEntries.length === 0) continue;
    if (items.length !== segEntries.length) continue;

    let chapterChanged = false;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const desiredKey = item.key;
      const seg = segEntries[i].seg;

      if (seg.highlightKey !== desiredKey) {
        seg.highlightKey = desiredKey;
        fixedSegments += 1;
      }

      if (item.ref && item.ref[item.prop || 'highlightKey'] !== desiredKey) {
        item.ref[item.prop || 'highlightKey'] = desiredKey;
        chapterChanged = true;
      }
    }

    if (chapterChanged) fixedChapters += 1;
  }

  return {fixedChapters, fixedSegments};
};

const scaffoldMissingSegments = (script) => {
  const byChapter = new Map();
  const unknown = [];

  for (const seg of script.segments || []) {
    if (!seg?.chapterId) {
      unknown.push(seg);
      continue;
    }
    const list = byChapter.get(seg.chapterId) || [];
    list.push(seg);
    byChapter.set(seg.chapterId, list);
  }

  let created = 0;
  const rebuilt = [];

  for (const chapter of script.chapters || []) {
    const existing = byChapter.get(chapter.id) || [];
    const items = collectRenderableItems(chapter);

    rebuilt.push(...existing);

    if (items.length <= existing.length) continue;

    for (let i = existing.length; i < items.length; i++) {
      const item = items[i];
      const title = item.title || `要点 ${i + 1}`;
      const detail = item.text || title;
      rebuilt.push({
        chapterId: chapter.id,
        text: `${title}：${detail}`,
        matchHint: title,
        highlightKey: item.key,
      });
      created += 1;
    }
  }

  // Keep unexpected segments at the end to avoid silent data loss.
  rebuilt.push(...unknown);
  script.segments = rebuilt;
  return {created};
};

const validateWorkspace = async (slug, {strict = false, fixKeys = false, scaffoldSegments = false} = {}) => {
  const scriptPath = path.join('workspaces', slug, 'narration-script.json');
  let script;

  try {
    const raw = await readFile(scriptPath, 'utf8');
    script = JSON.parse(raw);
  } catch (error) {
    log('error', `无法读取 ${scriptPath}: ${error.message}`);
    return {valid: false, errors: 1};
  }

  if (fixKeys) {
    const {fixedChapters, fixedSegments} = applyHighlightKeyFix(script);
    if (fixedChapters > 0 || fixedSegments > 0) {
      await writeFile(scriptPath, JSON.stringify(script, null, 2));
      log('info', `已自动修复 highlightKey：章节 ${fixedChapters} 个，字幕 ${fixedSegments} 条`);
    } else {
      log('info', '无需自动修复 highlightKey（或章节字幕数与内容项数不一致，跳过）');
    }
  }

  if (scaffoldSegments) {
    const {created} = scaffoldMissingSegments(script);
    if (created > 0) {
      await writeFile(scriptPath, JSON.stringify(script, null, 2));
      log('info', `已自动补齐缺失字幕骨架 ${created} 条（建议后续人工润色文案）`);
      // Ensure key alignment after scaffold.
      if (fixKeys) {
        const {fixedChapters, fixedSegments} = applyHighlightKeyFix(script);
        if (fixedChapters > 0 || fixedSegments > 0) {
          await writeFile(scriptPath, JSON.stringify(script, null, 2));
          log('info', `骨架补齐后重新对齐 highlightKey：章节 ${fixedChapters} 个，字幕 ${fixedSegments} 条`);
        }
      }
    } else {
      log('info', '无需补齐字幕骨架（当前章节字幕数已覆盖内容项）');
    }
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

    const chapterItems = collectRenderableItems(chapter);
    const segsInChapter = (script.segments || []).filter((s) => s.chapterId === chapter.id);
    const keyPairsMismatch = strict
      ? segsInChapter.some((seg, i) => {
          const expected = chapterItems[i]?.key;
          return expected && seg.highlightKey !== expected;
        })
      : false;

    if (strict && (diff !== 0 || keyPairsMismatch)) {
      hasErrors = true;
      results.push({
        chapterId: chapter.id,
        index: chapter.index,
        title: chapter.title,
        variant: chapter.variant,
        contentItems,
        captions,
        diff,
        strictMismatch: true,
        severity: 'error',
      });
    } else if (diff > 0) {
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
      if (r.strictMismatch) {
        console.log('    严格模式失败: 章节必须做到一项一字幕且顺序键值匹配');
      }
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
    if (strict) {
      log('info', '严格模式可搭配 --fix-keys 自动补齐并对齐 highlightKey。');
    }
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
    log('error', '用法: node scripts/validate-captions.mjs <workspace-slug> [--strict] [--fix-keys] [--scaffold-segments]');
    log('info', '示例: node scripts/validate-captions.mjs qa-l2 --strict --fix-keys --scaffold-segments');
    process.exit(1);
  }

  const slug = args[0];
  const strict = args.includes('--strict');
  const fixKeys = args.includes('--fix-keys');
  const scaffoldSegments = args.includes('--scaffold-segments');
  const result = await validateWorkspace(slug, {strict, fixKeys, scaffoldSegments});

  if (!result.valid) {
    process.exit(1);
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
