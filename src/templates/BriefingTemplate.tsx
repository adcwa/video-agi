import React from 'react';
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {TemplateSceneProps} from './index';

const TEAL = '#17665F';
const TEAL_LIGHT = '#2A9D8F';
const TEAL_DARK = '#0E3E3A';
const AMBER = '#D4A843';
const BG = '#071417';
const SURFACE = 'rgba(11, 32, 36, 0.86)';
const BORDER = 'rgba(77, 176, 167, 0.22)';
const TEXT = '#EDF7F4';
const MUTED = 'rgba(237, 247, 244, 0.68)';
const SANS = `"Noto Sans SC", "PingFang SC", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
const MONO = `"SF Mono", "Fira Code", "Courier New", monospace`;

const normalizeText = (text?: string | null) =>
  (text ?? '').toLowerCase().replace(/[\s"'`~!@#$%^&*()_\-+=[\]{}|\\;:,.<>/?，。：；、！""''（）【】《》]/g, '');

const scoreTextAgainstCaption = (phrase: string, captionText: string): number => {
  const p = normalizeText(phrase);
  const c = normalizeText(captionText);
  if (!p || !c) return 0;
  if (c.includes(p)) return p.length * 8;
  let score = 0;
  for (let i = 0; i < p.length - 1; i++) {
    if (c.includes(p.slice(i, i + 2))) score += 2;
  }
  return score;
};

const resolveActiveIndexFromCaption = (
  texts: string[],
  captionText: string,
  matchHint?: string,
): number => {
  const normalizedCaption = normalizeText(captionText);
  if (!normalizedCaption) return -1;
  if (matchHint) {
    const hint = normalizeText(matchHint);
    const hintIndex = texts.findIndex((text) => {
      const normalizedText = normalizeText(text);
      return normalizedText.includes(hint) || hint.includes(normalizedText);
    });
    if (hintIndex >= 0) return hintIndex;
  }
  const scores = texts.map((text) => scoreTextAgainstCaption(text, captionText));
  const maxScore = Math.max(...scores);
  if (maxScore < 8) return -1;
  const similarMatches = scores.filter((score) => score >= maxScore * 0.8 && score > 0);
  if (similarMatches.length >= 2) return -1;
  return scores.indexOf(maxScore);
};

const useSpotlight = (
  count: number,
  captionSync: TemplateSceneProps['captionSync'],
  texts: string[],
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (count <= 0) return {activeIndex: -1, items: [] as Array<{entry: number; active: number; past: boolean}>};

  const matchedIndex = captionSync.currentCaptionText
    ? resolveActiveIndexFromCaption(texts, captionSync.currentCaptionText, captionSync.matchHint)
    : -1;
  const progressIndex = Math.min(Math.floor(captionSync.focusProgress * count), count - 1);
  const activeIndex = matchedIndex >= 0 ? matchedIndex : progressIndex;

  return {
    activeIndex,
    items: Array.from({length: count}, (_, index) => {
      const entry = spring({
        frame: frame - index * 5,
        fps,
        config: {damping: 22, stiffness: 120},
      });
      const active = index === activeIndex
        ? spring({frame: frame - 6, fps, config: {damping: 18, stiffness: 100}})
        : 0;
      return {entry, active, past: index < activeIndex};
    }),
  };
};

const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 40) * 24;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 15% 20%, rgba(42,157,143,0.22), transparent 32%),
          radial-gradient(circle at 85% 18%, rgba(212,168,67,0.18), transparent 28%),
          linear-gradient(160deg, ${BG} 0%, #0B1F23 48%, #071114 100%)`,
        fontFamily: SANS,
        color: TEXT,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: -120,
          backgroundImage: `linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)`,
          backgroundSize: '80px 80px',
          transform: `translate3d(${drift}px, 0, 0) rotate(-2deg)`,
          opacity: 0.14,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.12) 70%, rgba(0,0,0,0.26) 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};

const FrameChrome: React.FC<{chapter: TemplateSceneProps['chapter']}> = ({chapter}) => (
  <>
    <div
      style={{
        position: 'absolute',
        top: 56,
        left: 72,
        right: 72,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        color: MUTED,
        fontSize: 18,
        letterSpacing: 1.2,
      }}
    >
      <div style={{display: 'flex', gap: 12, alignItems: 'center'}}>
        <div
          style={{
            padding: '8px 14px',
            borderRadius: 999,
            border: `1px solid ${BORDER}`,
            background: 'rgba(255,255,255,0.03)',
            color: AMBER,
            fontSize: 16,
            fontFamily: MONO,
          }}
        >
          BRIEFING {chapter.index}
        </div>
        <div>{chapter.kicker || '资料解读'}</div>
      </div>
      <div style={{fontFamily: MONO, fontSize: 16}}>UPLOAD-DRIVEN STORYBOARD</div>
    </div>
    <div
      style={{
        position: 'absolute',
        inset: 36,
        border: `1px solid rgba(255,255,255,0.08)`,
        borderRadius: 32,
        boxShadow: '0 30px 80px rgba(0,0,0,0.24)',
      }}
    />
  </>
);

const TagRow: React.FC<{items: string[]}> = ({items}) => (
  <div style={{display: 'flex', gap: 12, flexWrap: 'wrap'}}>
    {items.slice(0, 4).map((item, index) => (
      <div
        key={`${item}-${index}`}
        style={{
          padding: '10px 18px',
          borderRadius: 999,
          border: `1px solid ${BORDER}`,
          background: 'rgba(255,255,255,0.04)',
          color: MUTED,
          fontSize: 20,
          lineHeight: 1.2,
        }}
      >
        {item}
      </div>
    ))}
  </div>
);

const getImageProfile = (imageWidth?: number, imageHeight?: number) => {
  const width = imageWidth && imageWidth > 0 ? imageWidth : 16;
  const height = imageHeight && imageHeight > 0 ? imageHeight : 9;
  const aspectRatio = width / height;
  const isPortrait = aspectRatio < 0.95;
  const isUltraPortrait = aspectRatio < 0.72;
  const isUltraWide = aspectRatio > 1.85;
  const frameInset = isUltraPortrait
    ? '20px 72px 20px 72px'
    : isPortrait
      ? '18px 48px 18px 48px'
      : isUltraWide
        ? '52px 20px 52px 20px'
        : '18px';
  const sceneColumns = {
    hero: isPortrait ? '1.02fr 1.02fr' : isUltraWide ? '1.28fr 0.82fr' : '1.2fr 0.9fr',
    list: isPortrait ? '0.94fr 1.06fr' : isUltraWide ? '1.08fr 0.92fr' : '1fr 0.92fr',
    twoUp: isPortrait ? '0.88fr 1.12fr' : isUltraWide ? '1.02fr 0.98fr' : '0.96fr 1.04fr',
  };

  return {
    width,
    height,
    aspectRatio,
    isPortrait,
    isUltraPortrait,
    isUltraWide,
    frameInset,
    sceneColumns,
    label: `${width}×${height}`,
  };
};

const MediaPanel: React.FC<{
  imageUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  title?: string;
  subtitle?: string;
}> = ({imageUrl, imageWidth, imageHeight, title, subtitle}) => {
  const frame = useCurrentFrame();
  const profile = getImageProfile(imageWidth, imageHeight);
  const bgScale = interpolate(Math.sin(frame / 50), [-1, 1], [1.04, 1.1]);
  const imageScale = interpolate(Math.sin(frame / 55), [-1, 1], [1, profile.isPortrait ? 1.015 : 1.025]);
  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        minHeight: 0,
        borderRadius: 28,
        overflow: 'hidden',
        border: `1px solid ${BORDER}`,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.08), rgba(0,0,0,0.12))',
      }}
    >
      {imageUrl ? (
        <>
          <Img
            src={imageUrl}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${bgScale})`,
              filter: 'blur(28px) saturate(0.9) brightness(0.72)',
              opacity: 0.8,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: profile.frameInset,
              borderRadius: 24,
              overflow: 'hidden',
              border: `1px solid rgba(255,255,255,0.12)`,
              background: 'rgba(3,12,14,0.72)',
              boxShadow: '0 18px 50px rgba(0,0,0,0.28)',
            }}
          >
            <Img
              src={imageUrl}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
                transform: `scale(${imageScale})`,
                filter: 'saturate(0.98) contrast(1.02)',
              }}
            />
          </div>
          <div
            style={{
              position: 'absolute',
              top: 18,
              right: 18,
              padding: '7px 12px',
              borderRadius: 999,
              background: 'rgba(6,20,23,0.68)',
              border: `1px solid ${BORDER}`,
              color: AMBER,
              fontSize: 14,
              fontFamily: MONO,
              letterSpacing: 0.8,
            }}
          >
            {profile.label}
          </div>
        </>
      ) : (
        <AbsoluteFill
          style={{
            background: 'linear-gradient(145deg, rgba(23,102,95,0.48), rgba(8,20,23,0.92))',
            padding: 28,
            justifyContent: 'space-between',
          }}
        >
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: 24,
              border: `1px solid ${BORDER}`,
              background: 'rgba(255,255,255,0.05)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 26,
              fontFamily: MONO,
              color: AMBER,
            }}
          >
            FILE
          </div>
          <div>
            <div style={{fontSize: 26, fontWeight: 700, color: TEXT}}>{title || '等待资料图像'}</div>
            <div style={{fontSize: 18, color: MUTED, lineHeight: 1.6, marginTop: 10}}>
              {subtitle || '上传图片、截图或目录后，模板会自动把可用素材注入章节图像位。'}
            </div>
          </div>
        </AbsoluteFill>
      )}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(0,0,0,0) 12%, rgba(0,0,0,0.12) 58%, rgba(0,0,0,0.44) 100%)',
        }}
      />
    </div>
  );
};

const SpotlightList: React.FC<{
  items: Array<{title: string; detail?: string}>;
  captionSync: TemplateSceneProps['captionSync'];
}> = ({items, captionSync}) => {
  const spotlight = useSpotlight(
    items.length,
    captionSync,
    items.map((item) => `${item.title}${item.detail ?? ''}`),
  );

  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 14}}>
      {items.map((item, index) => {
        const state = spotlight.items[index];
        const activeGlow = state?.active ?? 0;
        const translateY = interpolate(state?.entry ?? 0, [0, 1], [18, 0]);
        return (
          <div
            key={`${item.title}-${index}`}
            style={{
              borderRadius: 22,
              border: `1px solid ${state?.past ? `${AMBER}88` : activeGlow > 0 ? `${TEAL_LIGHT}cc` : BORDER}`,
              background: state?.past
                ? 'rgba(212,168,67,0.10)'
                : activeGlow > 0
                  ? 'rgba(42,157,143,0.18)'
                  : SURFACE,
              boxShadow: activeGlow > 0 ? `0 0 0 1px rgba(42,157,143,0.24), 0 14px 36px rgba(42,157,143,0.18)` : 'none',
              padding: '18px 22px',
              transform: `translateY(${translateY}px)`,
            }}
          >
            <div style={{display: 'flex', alignItems: 'flex-start', gap: 14}}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 12,
                  background: state?.past ? AMBER : activeGlow > 0 ? TEAL_LIGHT : 'rgba(255,255,255,0.08)',
                  color: state?.past || activeGlow > 0 ? '#071417' : MUTED,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  fontWeight: 700,
                  flexShrink: 0,
                }}
              >
                {state?.past ? '✓' : index + 1}
              </div>
              <div style={{flex: 1}}>
                <div style={{fontSize: 28, fontWeight: 700, lineHeight: 1.3}}>{item.title}</div>
                {item.detail ? (
                  <div style={{fontSize: 18, color: MUTED, marginTop: 8, lineHeight: 1.6}}>
                    {item.detail}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const StatGrid: React.FC<{items: Array<{title: string; value: string; detail?: string}>}> = ({items}) => (
  <div
    style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      gap: 16,
    }}
  >
    {items.slice(0, 4).map((item, index) => (
      <div
        key={`${item.title}-${index}`}
        style={{
          borderRadius: 22,
          border: `1px solid ${BORDER}`,
          background: SURFACE,
          padding: '20px 22px',
          minHeight: 136,
        }}
      >
        <div style={{fontSize: 16, color: AMBER, letterSpacing: 1, textTransform: 'uppercase'}}>{item.title}</div>
        <div style={{fontSize: 42, lineHeight: 1.1, fontWeight: 800, marginTop: 12}}>{item.value}</div>
        {item.detail ? (
          <div style={{fontSize: 16, color: MUTED, marginTop: 10, lineHeight: 1.5}}>{item.detail}</div>
        ) : null}
      </div>
    ))}
  </div>
);

const HeroScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const profile = getImageProfile(chapter.imageWidth, chapter.imageHeight);
  return (
    <AbsoluteFill style={{padding: '132px 92px 78px'}}>
      <FrameChrome chapter={chapter} />
      <div style={{display: 'grid', gridTemplateColumns: profile.sceneColumns.hero, gap: 28, flex: 1}}>
      <div
        style={{
          borderRadius: 32,
          border: `1px solid ${BORDER}`,
          background: SURFACE,
          padding: '40px 42px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        <div>
          <div style={{color: AMBER, fontFamily: MONO, fontSize: 18, letterSpacing: 1.4}}>{chapter.kicker || '资料解读'}</div>
          <div style={{fontSize: 64, lineHeight: 1.08, fontWeight: 800, marginTop: 18}}>{chapter.title}</div>
          <div style={{fontSize: 24, lineHeight: 1.7, color: MUTED, marginTop: 18}}>{chapter.summary}</div>
        </div>
        <TagRow items={chapter.bullets || []} />
      </div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
        <MediaPanel
          imageUrl={chapter.imageUrl}
          imageWidth={chapter.imageWidth}
          imageHeight={chapter.imageHeight}
          title={chapter.title}
          subtitle={chapter.summary}
        />
        {chapter.cards?.length ? (
          <StatGrid items={chapter.cards.map((card) => ({title: card.title, value: card.value, detail: card.detail}))} />
        ) : null}
      </div>
    </div>
    </AbsoluteFill>
  );
};

const ListScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const profile = getImageProfile(chapter.imageWidth, chapter.imageHeight);
  const items = (chapter.bullets || []).map((bullet) => ({title: bullet, detail: chapter.summary}));
  return (
    <AbsoluteFill style={{padding: '132px 92px 78px'}}>
      <FrameChrome chapter={chapter} />
      <div style={{display: 'grid', gridTemplateColumns: profile.sceneColumns.list, gap: 28, flex: 1}}>
        <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
          <div style={{padding: '8px 0 6px'}}>
            <div style={{fontSize: 54, fontWeight: 800, lineHeight: 1.12}}>{chapter.title}</div>
            <div style={{fontSize: 22, color: MUTED, marginTop: 16, lineHeight: 1.7}}>{chapter.summary}</div>
          </div>
          <SpotlightList items={items} captionSync={captionSync} />
        </div>
        <div style={{display: 'flex', flexDirection: 'column', gap: 18}}>
          <MediaPanel
            imageUrl={chapter.imageUrl}
            imageWidth={chapter.imageWidth}
            imageHeight={chapter.imageHeight}
            title="资料配图"
            subtitle="上传的截图或图片会优先放在这一栏，形成讲解中的证据位。"
          />
          {chapter.cards?.length ? (
            <StatGrid items={chapter.cards.map((card) => ({title: card.title, value: card.value, detail: card.detail}))} />
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const TwoUpScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const profile = getImageProfile(chapter.imageWidth, chapter.imageHeight);
  const leftItems = chapter.cards?.length
    ? chapter.cards.map((card) => ({title: card.title, detail: `${card.value}${card.detail ? ` · ${card.detail}` : ''}`}))
    : (chapter.bullets || []).map((bullet) => ({title: bullet, detail: chapter.summary}));
  return (
    <AbsoluteFill style={{padding: '132px 92px 78px'}}>
      <FrameChrome chapter={chapter} />
      <div style={{display: 'grid', gridTemplateColumns: profile.sceneColumns.twoUp, gap: 28, flex: 1}}>
        <div
          style={{
            borderRadius: 30,
            border: `1px solid ${BORDER}`,
            background: SURFACE,
            padding: '34px 34px 30px',
            display: 'flex',
            flexDirection: 'column',
            gap: 22,
          }}
        >
          <div>
            <div style={{fontSize: 18, color: AMBER, fontFamily: MONO}}>{chapter.kicker || 'SOURCE PANEL'}</div>
            <div style={{fontSize: 48, fontWeight: 800, lineHeight: 1.12, marginTop: 12}}>{chapter.title}</div>
            <div style={{fontSize: 21, color: MUTED, lineHeight: 1.7, marginTop: 12}}>{chapter.summary}</div>
          </div>
          <SpotlightList items={leftItems} captionSync={captionSync} />
        </div>
        <MediaPanel
          imageUrl={chapter.imageUrl}
          imageWidth={chapter.imageWidth}
          imageHeight={chapter.imageHeight}
          title="图像资料"
          subtitle="适合放上传的文档截图、现场照片、流程界面图。"
        />
      </div>
    </AbsoluteFill>
  );
};

const FlowScene: React.FC<TemplateSceneProps> = ({chapter, captionSync}) => {
  const items = (chapter.steps || []).map((step) => ({title: step.title, detail: step.detail}));
  return (
    <AbsoluteFill style={{padding: '132px 92px 78px'}}>
      <FrameChrome chapter={chapter} />
      <div style={{display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 28, flex: 1}}>
        <div
          style={{
            borderRadius: 30,
            border: `1px solid ${BORDER}`,
            background: SURFACE,
            padding: '34px 36px',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div style={{fontSize: 54, fontWeight: 800, lineHeight: 1.12}}>{chapter.title}</div>
          <div style={{fontSize: 22, color: MUTED, lineHeight: 1.7}}>{chapter.summary}</div>
          <TagRow items={chapter.bullets || []} />
        </div>
        <SpotlightList items={items} captionSync={captionSync} />
      </div>
    </AbsoluteFill>
  );
};

const MatrixScene: React.FC<TemplateSceneProps> = ({chapter}) => (
  <AbsoluteFill style={{padding: '132px 92px 78px'}}>
    <FrameChrome chapter={chapter} />
    <div style={{display: 'flex', flexDirection: 'column', gap: 24, flex: 1}}>
      <div>
        <div style={{fontSize: 56, fontWeight: 800, lineHeight: 1.12}}>{chapter.title}</div>
        <div style={{fontSize: 22, color: MUTED, lineHeight: 1.7, marginTop: 14}}>{chapter.summary}</div>
      </div>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 22}}>
        {(chapter.panels || []).slice(0, 4).map((panel, index) => (
          <div
            key={`${panel.title}-${index}`}
            style={{
              borderRadius: 28,
              border: `1px solid ${BORDER}`,
              background: SURFACE,
              padding: '28px 30px',
              minHeight: 220,
            }}
          >
            <div style={{fontSize: 18, color: AMBER, fontFamily: MONO}}>{panel.footer || `PANEL ${index + 1}`}</div>
            <div style={{fontSize: 34, lineHeight: 1.24, fontWeight: 800, marginTop: 16}}>{panel.title}</div>
            <div style={{fontSize: 20, color: MUTED, lineHeight: 1.7, marginTop: 14}}>{panel.body}</div>
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

const InsightScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const statItems = chapter.stats?.length
    ? chapter.stats.map((stat) => ({title: stat.label, value: stat.value, detail: stat.detail}))
    : chapter.cards?.map((card) => ({title: card.title, value: card.value, detail: card.detail})) || [];
  return (
    <AbsoluteFill style={{padding: '132px 92px 78px'}}>
      <FrameChrome chapter={chapter} />
      {chapter.imageUrl ? (
        <Img
          src={chapter.imageUrl}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.14,
          }}
        />
      ) : null}
      <div style={{position: 'relative', display: 'flex', flexDirection: 'column', gap: 24, flex: 1}}>
        <div style={{maxWidth: 980}}>
          <div style={{fontSize: 18, color: AMBER, fontFamily: MONO}}>{chapter.kicker || 'KEY INSIGHT'}</div>
          <div style={{fontSize: 60, fontWeight: 800, lineHeight: 1.08, marginTop: 12}}>{chapter.title}</div>
          <div style={{fontSize: 22, color: MUTED, lineHeight: 1.7, marginTop: 14}}>{chapter.summary}</div>
        </div>
        <StatGrid items={statItems} />
        <TagRow items={chapter.bullets || []} />
      </div>
    </AbsoluteFill>
  );
};

const ClosingScene: React.FC<TemplateSceneProps> = ({chapter}) => (
  <AbsoluteFill style={{padding: '132px 120px 92px', justifyContent: 'center', alignItems: 'center'}}>
    <FrameChrome chapter={chapter} />
    <div
      style={{
        maxWidth: 1120,
        borderRadius: 34,
        border: `1px solid ${BORDER}`,
        background: 'rgba(6, 20, 23, 0.82)',
        padding: '54px 64px',
        textAlign: 'center',
      }}
    >
      <div style={{fontSize: 20, color: AMBER, fontFamily: MONO, letterSpacing: 1.6}}>{chapter.kicker || 'WRAP-UP'}</div>
      <div style={{fontSize: 64, fontWeight: 800, lineHeight: 1.08, marginTop: 16}}>{chapter.title}</div>
      <div style={{fontSize: 24, color: MUTED, lineHeight: 1.8, marginTop: 22}}>{chapter.summary}</div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 14, marginTop: 30}}>
        {(chapter.closingLines || chapter.bullets || []).slice(0, 4).map((line, index) => (
          <div key={`${line}-${index}`} style={{fontSize: 28, color: TEXT, fontWeight: 700}}>
            {line}
          </div>
        ))}
      </div>
    </div>
  </AbsoluteFill>
);

export const BriefingTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  let scene: React.ReactNode;
  switch (variant) {
    case 'hero':
      scene = <HeroScene {...props} />;
      break;
    case 'twoUp':
      scene = <TwoUpScene {...props} />;
      break;
    case 'flow':
    case 'pipeline':
      scene = <FlowScene {...props} />;
      break;
    case 'matrix':
      scene = <MatrixScene {...props} />;
      break;
    case 'spotlight':
    case 'insight':
      scene = <InsightScene {...props} />;
      break;
    case 'closing':
    case 'outro':
      scene = <ClosingScene {...props} />;
      break;
    case 'list':
    default:
      scene = <ListScene {...props} />;
      break;
  }

  return (
    <AbsoluteFill>
      <Backdrop />
      {scene}
    </AbsoluteFill>
  );
};
