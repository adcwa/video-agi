import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {Chapter, SceneElement} from '../Video';
import type {TemplateSceneProps} from './index';

const SERIF = `"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", serif`;
const SANS = `"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif`;

const INK = '#3E2B1F';
const INK_SOFT = 'rgba(62,43,31,0.72)';
const PAPER = '#F7E7C8';
const PAPER_DARK = '#E7C995';
const CINNABAR = '#B84A2C';
const GOLD = '#C78B3B';
const BAMBOO = '#6E7D47';

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

const currentElement = (chapter: Chapter, type: SceneElement['type']) =>
  chapter.elements?.find((element) => element.type === type);

const chapterNumber = (chapter: Chapter) => Number.parseInt(chapter.index, 10);

const bodyFontSize = (text = '') => {
  if (text.length > 520) return 24;
  if (text.length > 360) return 27;
  if (text.length > 220) return 31;
  if (text.length > 120) return 36;
  return 42;
};

const sectionLabel = (chapter: Chapter) => {
  if (chapter.id === 'original') return '原文';
  if (chapter.id === 'translation') return '译文';
  if (chapter.id === 'pronunciation') return '读音提示';
  if (chapter.id === 'explanation') return '讲解';
  return chapter.kicker || '正文';
};

const mainBodyText = (chapter: Chapter, headline?: SceneElement, quote?: SceneElement) =>
  headline?.text ?? quote?.text ?? chapter.panels?.[0]?.body ?? chapter.summary;

const pairedText = (chapter: Chapter) => {
  const first = chapter.panels?.[0];
  const second = chapter.panels?.[1];
  return first && second ? {first, second} : null;
};

const PairedTextScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const intro = useSceneIntro();
  const pair = pairedText(chapter);
  const firstTitle = pair?.first.title ?? '正文';
  const secondTitle = pair?.second.title ?? '译文';
  const firstBody = pair?.first.body ?? '';
  const secondBody = pair?.second.body ?? '';
  const firstSize = firstTitle === '简介' ? 34 : 39;
  const secondSize = Math.min(secondTitle === '导读' ? 32 : 30, bodyFontSize(secondBody));

  return (
    <AbsoluteFill>
      <Background accent={chapter.accent} />
      <Heading chapter={chapter} title={title} subtitle={subtitle} />
      <div
        style={{
          position: 'absolute',
          left: 116,
          top: 174,
          right: 116,
          bottom: 116,
          opacity: intro,
        }}
      >
        <ScrollPanel style={{height: '100%', padding: '42px 54px 58px'}}>
          <div
            style={{
              display: 'grid',
              gridTemplateRows: '0.42fr 0.58fr',
              gap: 30,
              height: '100%',
            }}
          >
            <section style={{minHeight: 0}}>
              <div style={{fontFamily: SANS, color: CINNABAR, fontSize: 24, fontWeight: 900, letterSpacing: 5}}>
                {firstTitle}
              </div>
              <div
                style={{
                  marginTop: 16,
                  fontFamily: SERIF,
                  color: INK,
                  fontSize: firstSize,
                  lineHeight: 1.5,
                  fontWeight: 820,
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                  overflowWrap: 'anywhere',
                }}
              >
                {firstBody}
              </div>
            </section>

            <section style={{minHeight: 0}}>
              <div style={{height: 1, background: 'rgba(184,74,44,0.22)', marginBottom: 24}} />
              <div style={{fontFamily: SANS, color: GOLD, fontSize: 24, fontWeight: 900, letterSpacing: 5}}>
                {secondTitle}
              </div>
              <div
                style={{
                  marginTop: 14,
                  fontFamily: SERIF,
                  color: INK,
                  fontSize: secondSize,
                  lineHeight: 1.48,
                  fontWeight: 720,
                  whiteSpace: 'normal',
                  wordBreak: 'break-word',
                  overflowWrap: 'anywhere',
                }}
              >
                {secondBody}
              </div>
            </section>
          </div>
          <div
            style={{
              position: 'absolute',
              left: 54,
              right: 54,
              bottom: 32,
              height: 5,
              background: 'rgba(91,53,25,0.12)',
              borderRadius: 99,
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.max(4, captionSync.chapterProgress * 100)}%`,
                borderRadius: 99,
                background: `linear-gradient(90deg, ${CINNABAR}, ${GOLD})`,
              }}
            />
          </div>
        </ScrollPanel>
      </div>
    </AbsoluteFill>
  );
};

const useSceneIntro = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame, fps, config: {damping: 24, stiffness: 70}});
};

const Background: React.FC<{accent: string}> = ({accent}) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 24;
  return (
    <AbsoluteFill
      style={{
        overflow: 'hidden',
        background:
          `radial-gradient(circle at 18% 18%, ${accent}26, transparent 34%), ` +
          `radial-gradient(circle at 78% 8%, rgba(255,218,153,0.52), transparent 30%), ` +
          `linear-gradient(135deg, #7A3E24 0%, ${PAPER_DARK} 26%, ${PAPER} 52%, #F2D7A7 100%)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: 0.25,
          backgroundImage:
            'repeating-linear-gradient(90deg, rgba(70,42,21,0.10) 0px, rgba(70,42,21,0.10) 1px, transparent 1px, transparent 38px), repeating-linear-gradient(0deg, rgba(70,42,21,0.07) 0px, rgba(70,42,21,0.07) 1px, transparent 1px, transparent 34px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -120 + drift,
          top: -80,
          width: 520,
          height: 1280,
          opacity: 0.18,
          transform: 'rotate(-10deg)',
          background:
            `linear-gradient(90deg, transparent 0 38%, ${BAMBOO} 38% 42%, transparent 42% 58%, ${BAMBOO} 58% 62%, transparent 62%), ` +
            'repeating-linear-gradient(0deg, transparent 0 124px, rgba(110,125,71,0.9) 124px 130px, transparent 130px 240px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          right: -220,
          bottom: -160,
          width: 920,
          height: 520,
          borderRadius: '50%',
          border: '2px solid rgba(91,53,25,0.17)',
          boxShadow: 'inset 0 0 80px rgba(91,53,25,0.10)',
        }}
      />
      <svg width="1920" height="1080" style={{position: 'absolute', inset: 0, opacity: 0.22}}>
        {Array.from({length: 9}, (_, index) => {
          const y = 210 + index * 78 + Math.sin(frame / 70 + index) * 12;
          return (
            <path
              key={index}
              d={`M ${-80 + index * 12} ${y} C 380 ${y - 90}, 720 ${y + 90}, 1100 ${y} S 1680 ${y - 40}, 2020 ${y + 42}`}
              fill="none"
              stroke={index % 2 ? 'rgba(184,74,44,0.22)' : 'rgba(62,43,31,0.16)'}
              strokeWidth={2}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Seal: React.FC<{text: string; small?: boolean}> = ({text, small}) => (
  <div
    style={{
      width: small ? 88 : 124,
      height: small ? 88 : 124,
      border: `4px solid ${CINNABAR}`,
      color: CINNABAR,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: SERIF,
      fontWeight: 900,
      fontSize: small ? 22 : 30,
      lineHeight: 1.08,
      textAlign: 'center',
      letterSpacing: 2,
      background: 'rgba(255,244,220,0.36)',
      boxShadow: '0 14px 34px rgba(89,37,20,0.18)',
    }}
  >
    {text}
  </div>
);

const ScrollPanel: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({children, style}) => (
  <div
    style={{
      position: 'relative',
      border: '1px solid rgba(91,53,25,0.25)',
      background:
        'linear-gradient(180deg, rgba(255,248,229,0.92), rgba(247,231,200,0.86))',
      boxShadow: '0 24px 70px rgba(72,39,19,0.21)',
      borderRadius: 28,
      padding: 34,
      overflow: 'hidden',
      ...style,
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: 12,
        border: '1px solid rgba(184,74,44,0.18)',
        borderRadius: 20,
        pointerEvents: 'none',
      }}
    />
    {children}
  </div>
);

const Heading: React.FC<{chapter: Chapter; title: string; subtitle: string}> = ({
  chapter,
  title,
  subtitle,
}) => {
  const intro = useSceneIntro();
  return (
    <div
      style={{
        position: 'absolute',
        top: 58,
        left: 86,
        right: 86,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        opacity: intro,
        transform: `translateY(${interpolate(intro, [0, 1], [-18, 0])}px)`,
      }}
    >
      <div>
        <div
          style={{
            fontFamily: SANS,
            color: CINNABAR,
            fontSize: 26,
            fontWeight: 700,
            letterSpacing: 5,
          }}
        >
          {chapter.kicker || title}
        </div>
        <div
          style={{
            fontFamily: SERIF,
            color: INK,
            fontSize: 46,
            fontWeight: 900,
            marginTop: 8,
            letterSpacing: 4,
          }}
        >
          {chapter.title}
        </div>
      </div>
      <div
        style={{
          fontFamily: SANS,
          color: INK_SOFT,
          fontSize: 21,
          textAlign: 'right',
          maxWidth: 720,
          lineHeight: 1.45,
        }}
      >
        <div>{title}</div>
        <div>{subtitle}</div>
      </div>
    </div>
  );
};

const HeroScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const frame = useCurrentFrame();
  const intro = useSceneIntro();
  const active = captionSync.focusProgress;
  return (
    <AbsoluteFill>
      <Background accent={chapter.accent} />
      <Heading chapter={chapter} title={title} subtitle={subtitle} />
      <div
        style={{
          position: 'absolute',
          left: 150,
          top: 210,
          right: 150,
          bottom: 150,
          display: 'grid',
          gridTemplateColumns: '1fr 420px',
          gap: 42,
          opacity: intro,
          transform: `scale(${interpolate(intro, [0, 1], [0.96, 1])})`,
        }}
      >
        <ScrollPanel style={{padding: 64}}>
          <div style={{fontFamily: SANS, color: GOLD, fontSize: 28, fontWeight: 800, letterSpacing: 6}}>
            {chapter.elements?.[0]?.text ?? '道德经'}
          </div>
          <div style={{fontFamily: SERIF, color: INK, fontSize: 82, lineHeight: 1.12, fontWeight: 900, marginTop: 24}}>
            {chapter.title}
          </div>
          <div style={{fontFamily: SERIF, color: INK_SOFT, fontSize: 42, lineHeight: 1.48, marginTop: 28, maxWidth: 1000}}>
            {chapter.summary}
          </div>
          <div
            style={{
              marginTop: 48,
              height: 8,
              width: `${20 + active * 78}%`,
              background: `linear-gradient(90deg, ${CINNABAR}, ${GOLD})`,
              borderRadius: 999,
            }}
          />
        </ScrollPanel>
        <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
          <Seal text="道德经" />
          {(chapter.cards ?? []).map((card, index) => (
            <ScrollPanel
              key={card.title}
              style={{
                padding: '24px 28px',
                transform: `translateX(${interpolate(
                  spring({frame: frame - 8 * index, fps: 30, config: {damping: 22}}),
                  [0, 1],
                  [28, 0],
                )}px)`,
              }}
            >
              <div style={{fontFamily: SANS, color: CINNABAR, fontSize: 20, fontWeight: 800}}>{card.title}</div>
              <div style={{fontFamily: SERIF, color: INK, fontSize: 36, fontWeight: 900, marginTop: 8}}>{card.value}</div>
              <div style={{fontFamily: SANS, color: INK_SOFT, fontSize: 19, marginTop: 6}}>{card.detail}</div>
            </ScrollPanel>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ChapterScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, captionSync}) => {
  const frame = useCurrentFrame();
  const intro = useSceneIntro();
  const quote = currentElement(chapter, 'quote');
  const headline = currentElement(chapter, 'headline');
  const callout = currentElement(chapter, 'callout');
  const bodyText = mainBodyText(chapter, headline, quote);
  const label = sectionLabel(chapter);
  const noteText = callout?.text || (chapter.id === 'explanation' ? '' : chapter.summary);
  const activeIndex = Math.min(
    Math.floor(clamp01(captionSync.focusProgress) * Math.max(1, chapter.bullets.length)),
    Math.max(0, chapter.bullets.length - 1),
  );
  const numericIndex = chapterNumber(chapter);

  return (
    <AbsoluteFill>
      <Background accent={chapter.accent} />
      <Heading chapter={chapter} title={title} subtitle={subtitle} />
      <div
        style={{
          position: 'absolute',
          left: 96,
          top: 178,
          right: 96,
          bottom: 124,
          display: 'grid',
          gridTemplateColumns: '1.42fr 0.58fr',
          gridTemplateRows: '1fr',
          gap: 28,
          opacity: intro,
        }}
      >
        <ScrollPanel style={{padding: '46px 54px 60px'}}>
          <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24}}>
            <div style={{fontFamily: SANS, color: CINNABAR, fontSize: 24, fontWeight: 900, letterSpacing: 5}}>
              {label}
            </div>
            <Seal text={`${numericIndex ? `第${numericIndex}章` : chapter.index}`} small />
          </div>
          <div
            style={{
              marginTop: 24,
              fontFamily: SERIF,
              color: INK,
              fontSize: bodyFontSize(bodyText),
              lineHeight: 1.54,
              fontWeight: 760,
              whiteSpace: 'normal',
              wordBreak: 'break-word',
              overflowWrap: 'anywhere',
              maxHeight: 650,
              overflow: 'hidden',
              paddingRight: 8,
            }}
          >
            {bodyText}
          </div>
          <div
            style={{
              position: 'absolute',
              left: 58,
              right: 58,
              bottom: 46,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              fontFamily: SANS,
              color: INK_SOFT,
              fontSize: 20,
            }}
          >
            <span>朗读进度</span>
            <div style={{height: 6, flex: 1, background: 'rgba(91,53,25,0.14)', borderRadius: 99}}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.max(4, captionSync.chapterProgress * 100)}%`,
                  borderRadius: 99,
                  background: `linear-gradient(90deg, ${CINNABAR}, ${GOLD})`,
                }}
              />
            </div>
          </div>
        </ScrollPanel>

        <div style={{display: 'flex', flexDirection: 'column', gap: 24, minWidth: 0}}>
          <ScrollPanel style={{padding: '28px 30px'}}>
            <div style={{fontFamily: SANS, color: GOLD, fontSize: 22, fontWeight: 900, letterSpacing: 4}}>
              备注
            </div>
            <div
              style={{
                fontFamily: SERIF,
                color: INK_SOFT,
                fontSize: 26,
                lineHeight: 1.5,
                marginTop: 14,
                whiteSpace: 'normal',
                wordBreak: 'break-word',
                overflowWrap: 'anywhere',
              }}
            >
              {noteText || '此页为正文内容，无额外备注。'}
            </div>
          </ScrollPanel>
          {chapter.bullets.length > 0 ? (
            <ScrollPanel style={{padding: '26px 28px', flex: 1}}>
              <div style={{fontFamily: SANS, color: CINNABAR, fontSize: 20, fontWeight: 900, letterSpacing: 3}}>
                要点
              </div>
              <div style={{display: 'flex', flexDirection: 'column', gap: 14, marginTop: 18}}>
                {chapter.bullets.map((bullet, index) => {
                  const state = index < activeIndex ? 'past' : index === activeIndex ? 'active' : 'future';
                  const pulse = state === 'active' ? 0.7 + Math.sin(frame / 10) * 0.18 : 0;
                  return (
                    <div
                      key={bullet}
                      style={{
                        borderRadius: 18,
                        padding: '15px 18px',
                        background:
                          state === 'active'
                            ? `linear-gradient(135deg, rgba(184,74,44,${0.2 + pulse * 0.1}), rgba(255,244,220,0.76))`
                            : 'rgba(255,248,229,0.58)',
                        border: `1px solid ${state === 'active' ? 'rgba(184,74,44,0.52)' : 'rgba(91,53,25,0.14)'}`,
                      }}
                    >
                      <div style={{fontFamily: SERIF, color: INK, fontSize: 27, fontWeight: 900}}>
                        {bullet}
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollPanel>
          ) : null}
          <div style={{fontFamily: SANS, color: 'rgba(62,43,31,0.55)', fontSize: 18, lineHeight: 1.45, padding: '0 10px'}}>
            正文只放当前章节文本；说明、读音和制作提示统一放入备注栏。
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ClosingScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const intro = useSceneIntro();
  return (
    <AbsoluteFill>
      <Background accent={chapter.accent} />
      <Heading chapter={chapter} title={title} subtitle={subtitle} />
      <div
        style={{
          position: 'absolute',
          inset: '210px 210px 150px',
          opacity: intro,
          display: 'grid',
          gridTemplateColumns: '1fr 300px',
          gap: 50,
        }}
      >
        <ScrollPanel style={{padding: 76}}>
          <div style={{fontFamily: SERIF, color: INK, fontSize: 82, fontWeight: 900}}>
            {chapter.title}
          </div>
          <div style={{fontFamily: SERIF, color: INK_SOFT, fontSize: 40, lineHeight: 1.52, marginTop: 32}}>
            {chapter.summary}
          </div>
          <div style={{display: 'flex', gap: 18, marginTop: 54}}>
            {chapter.bullets.map((bullet) => (
              <div
                key={bullet}
                style={{
                  fontFamily: SANS,
                  color: CINNABAR,
                  fontWeight: 900,
                  fontSize: 24,
                  padding: '14px 22px',
                  borderRadius: 999,
                  background: 'rgba(184,74,44,0.12)',
                  border: '1px solid rgba(184,74,44,0.24)',
                }}
              >
                {bullet}
              </div>
            ))}
          </div>
        </ScrollPanel>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <Seal text="道德经" />
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const TaoTemplate: React.FC<TemplateSceneProps> = (props) => {
  if (props.chapter.variant === 'paired') {
    return <PairedTextScene {...props} />;
  }
  if (props.chapter.id === 'intro') {
    return <HeroScene {...props} />;
  }
  if (props.chapter.id === 'outro' || props.chapter.variant === 'closing') {
    return <ClosingScene {...props} />;
  }
  return <ChapterScene {...props} />;
};
