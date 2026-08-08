/**
 * templates/index.tsx
 *
 * Central dispatcher that picks the right template renderer based on the
 * `template` field in the narration-script.json.
 *
 * Adding a new template:
 *   1. Create src/templates/MyTemplate.tsx
 *   2. Add its name to VideoTemplate union in Video.tsx
 *   3. Add a case here
 */
import React from 'react';
import type {Chapter, VideoTemplate} from '../Video';

import {PixelTemplate}      from './PixelTemplate';
import {StoryTemplate}      from './StoryTemplate';
import {ShapesTemplate}     from './ShapesTemplate';
import {MinimalTemplate}    from './MinimalTemplate';
import {DataTemplate}       from './DataTemplate';
import {BiographyTemplate}  from './BiographyTemplate';
import {HistoryTemplate}    from './HistoryTemplate';
import {AnimeTemplate}      from './AnimeTemplate';
import {DefaultTemplate}    from './DefaultTemplate';
import {SafetyTemplate}     from './SafetyTemplate';
import {CodeRiskTemplate}   from './CodeRiskTemplate';
import {BoundaryTemplate}   from './BoundaryTemplate';
import {OwaspTemplate}      from './OwaspTemplate';
import {DramaTemplate}      from './DramaTemplate';
import {UniversalTemplate}  from './UniversalTemplate';
import {BriefingTemplate}   from './BriefingTemplate';
import {TaoTemplate}        from './TaoTemplate';

export type TemplateSceneProps = {
  template:        VideoTemplate;
  chapter:         Chapter;
  title:           string;
  subtitle:        string;
  chapters:        Chapter[];
  activeChapterId: string;
  captionSync: {
    chapterProgress: number;
    chapterCaptionCount: number;
    activeCaptionIndex: number;
    activeCaptionProgress: number;
    focusProgress: number;
    currentCaptionText: string | null;
    /** Optional keyword hint from segment for precise matching */
    matchHint?: string;
    /** Explicit item key from segment for deterministic highlight routing */
    highlightKey?: string;
    /** Segment index for stable monotonic highlight progression */
    segmentIndex?: number;
    /** Chapter-local segment index generated from narration timeline */
    chapterSegmentIndex?: number;
    /** Total item count expected in chapter generated from template capacity */
    chapterSegmentCount?: number;
  };
};

export function renderTemplate(props: TemplateSceneProps): React.ReactNode {
  switch (props.template) {
    case 'story':     return <StoryTemplate     {...props} />;
    case 'shapes':    return <ShapesTemplate    {...props} />;
    case 'minimal':   return <MinimalTemplate   {...props} />;
    case 'data':      return <DataTemplate      {...props} />;
    case 'biography': return <BiographyTemplate {...props} />;
    case 'history':   return <HistoryTemplate   {...props} />;
    case 'anime':     return <AnimeTemplate     {...props} />;
    case 'drama':     return <DramaTemplate     {...props} />;
    case 'safety':    return <SafetyTemplate    {...props} />;
    case 'coderisk':  return <CodeRiskTemplate  {...props} />;
    case 'boundary':  return <BoundaryTemplate  {...props} />;
    case 'owasp':     return <OwaspTemplate     {...props} />;
    case 'briefing':  return <BriefingTemplate  {...props} />;
    case 'universal': return <UniversalTemplate {...props} />;
    case 'tao':       return <TaoTemplate       {...props} />;
    case 'pixel':          return <PixelTemplate     {...props} />;
    case 'default':
    default:          return <DefaultTemplate   {...props} />;
  }
}
