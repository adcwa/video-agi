/**
 * BiographyTemplate.tsx — Professional Biography Style
 *
 * Inspired by documentary photography and editorial design.
 * Design principles:
 *  • Warm sepia-tinted tones (charcoal + cream + gold)
 *  • Serif typography for gravitas and authority
 *  • Ruled lines and editorial numbering — newspaper/magazine DNA
 *  • Portrait-style left column + body-copy right column
 *  • Pull quotes in large italic serif for emotional impact
 *  • Timeline variant with photographic "contact sheet" feel
 *  • Awards/legacy variant with trophy-case gold accents
 *
 * Variants: portrait · chapter · pullquote · timeline · legacy
 */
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

const SERIF = `"Georgia", "Noto Serif SC", "Source Han Serif CN", serif`;
const SANS  = `-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif`;

// ── Palette (warm documentary) ────────────────────────────────────
const CREAM   = '#f5f0e8';
const CHARCOAL= '#1a1614';
const GOLD    = '#c9973a';
const SEPIA   = '#8b6f47';
const RULE    = 'rgba(26,22,20,0.18)';

// ── Warm paper background ─────────────────────────────────────────
const PaperBG: React.FC<{accent: string}> = ({accent}) => (
  <AbsoluteFill style={{
    background: `radial-gradient(ellipse at 30% 40%, ${accent}12 0%, #f0ebe0 40%, #e8e0d0 100%)`,
  }}>
    {/* Subtle paper texture via diagonal noise */}
    <div style={{
      position: 'absolute', inset: 0,
      backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,0.012) 0px, rgba(0,0,0,0.012) 1px, transparent 1px, transparent 8px)',
    }} />
    {/* Top rule */}
    <div style={{position:'absolute',top:0,left:0,right:0,height:8,background:accent}} />
    {/* Bottom rule */}
    <div style={{position:'absolute',bottom:0,left:0,right:0,height:4,background:`${accent}66`}} />
  </AbsoluteFill>
);

// ── Dark atmospheric background ───────────────────────────────────
const DarkBG: React.FC<{accent: string}> = ({accent}) => (
  <AbsoluteFill style={{
    background: `radial-gradient(ellipse at 20% 30%, ${accent}1a 0%, ${CHARCOAL} 60%)`,
  }}>
    <div style={{position:'absolute',top:0,left:0,right:0,height:8,background:accent}} />
  </AbsoluteFill>
);

// ── Rule divider ──────────────────────────────────────────────────
const Rule: React.FC<{dark?: boolean; my?: number; accent?: string}> = ({dark, my = 20, accent}) => (
  <div style={{
    height: 1, width: '100%', margin: `${my}px 0`,
    background: dark ? 'rgba(255,255,255,0.2)' : RULE,
    ...(accent ? {background: accent, height: 2} : {}),
  }} />
);

// ── Editorial chapter number ──────────────────────────────────────
const ChapterNum: React.FC<{n: string; accent: string; light?: boolean}> = ({n, accent, light}) => (
  <div style={{
    fontFamily: SANS, fontSize: 11, letterSpacing: 5, fontWeight: 700,
    color: light ? 'rgba(255,255,255,0.5)' : SEPIA,
    textTransform: 'uppercase', marginBottom: 10,
  }}>
    CH. {n} &nbsp;·&nbsp; <span style={{color: accent}}>▪</span>
  </div>
);

// ── Slide-in wrapper ──────────────────────────────────────────────
const SlideIn: React.FC<{children: React.ReactNode; delay?: number; dir?: 'up'|'left'|'right'}> = (
  {children, delay = 0, dir = 'up'}
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: frame - delay, fps, config: {damping: 28, stiffness: 100}});
  const tx = dir === 'left' ? interpolate(sp, [0, 1], [-40, 0]) : dir === 'right' ? interpolate(sp, [0, 1], [40, 0]) : 0;
  const ty = dir === 'up'   ? interpolate(sp, [0, 1], [30, 0]) : 0;
  return (
    <div style={{
      opacity: interpolate(frame - delay, [0, 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      transform: `translate(${tx}px, ${ty}px)`,
    }}>
      {children}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────
// PortraitScene — hero with large portrait photo + editorial info
// ──────────────────────────────────────────────────────────────────
const PortraitScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, chapters, activeChapterId}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, imageUrl, kicker, summary, bullets, cards} = chapter;
  const scale = interpolate(frame, [0, 300], [1.04, 1.0], {extrapolateRight: 'clamp'});
  const rev = spring({frame, fps, config: {damping: 22}});

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <PaperBG accent={accent} />

      <div style={{position: 'absolute', inset: 0, display: 'flex'}}>
        {/* Left: portrait image */}
        <div style={{
          flex: '0 0 48%', position: 'relative', overflow: 'hidden',
          opacity: interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'}),
        }}>
          {imageUrl ? (
            <Img src={imageUrl} style={{
              width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center',
              transform: `scale(${scale})`, filter: 'sepia(0.15) contrast(1.05)',
            }} />
          ) : (
            <div style={{
              width: '100%', height: '100%',
              background: `linear-gradient(160deg, ${accent}22 0%, ${SEPIA}33 50%, ${CHARCOAL}22 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <div style={{fontFamily: SERIF, fontSize: 120, color: `${accent}33`}}>人</div>
            </div>
          )}
          {/* Right-edge paper bleed */}
          <div style={{position:'absolute',top:0,right:0,bottom:0,width:120,
            background:'linear-gradient(to right,transparent,#f0ebe0)'}} />
          {/* Photo credit strip */}
          <div style={{position:'absolute',bottom:40,left:0,right:0,padding:'8px 20px',
            background:'rgba(26,22,20,0.55)',color:'rgba(255,255,255,0.7)',
            fontFamily:SANS,fontSize:11,letterSpacing:2}}>
            {kicker.toUpperCase()}
          </div>
        </div>

        {/* Right: editorial text */}
        <div style={{
          flex: 1, padding: '110px 72px 140px 56px',
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          transform: `translateX(${interpolate(rev, [0, 1], [40, 0])}px)`,
          opacity: interpolate(frame, [8, 26], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
        }}>
          <ChapterNum n={chapter.index} accent={accent} />
          <div style={{fontFamily: SERIF, fontSize: 68, fontWeight: 400, lineHeight: 1.08,
            color: CHARCOAL, marginBottom: 20, letterSpacing: -1}}>
            {chapter.title}
          </div>
          <Rule accent={accent} />
          <div style={{fontFamily: SANS, fontSize: 22, color: SEPIA, lineHeight: 1.75,
            marginBottom: 28, maxWidth: 680}}>
            {summary}
          </div>

          {/* Key facts */}
          <div style={{display: 'flex', flexDirection: 'column', gap: 12}}>
            {bullets.slice(0, 4).map((b, i) => (
              <SlideIn key={i} delay={16 + i * 8} dir='right'>
                <div style={{display: 'flex', alignItems: 'flex-start', gap: 14}}>
                  <div style={{width: 7, height: 7, borderRadius: '50%', background: accent,
                    flexShrink: 0, marginTop: 10}} />
                  <div style={{fontFamily: SANS, fontSize: 22, color: CHARCOAL, lineHeight: 1.55}}>
                    {b}
                  </div>
                </div>
              </SlideIn>
            ))}
          </div>

          {/* Stats row */}
          {cards && cards.length > 0 && (
            <div style={{display: 'flex', gap: 32, marginTop: 28, paddingTop: 20, borderTop: `1px solid ${RULE}`}}>
              {cards.slice(0, 3).map((c, i) => (
                <SlideIn key={i} delay={28 + i * 6} dir='up'>
                  <div style={{textAlign: 'center'}}>
                    <div style={{fontFamily: SERIF, fontSize: 40, fontWeight: 700, color: accent}}>{c.value}</div>
                    <div style={{fontFamily: SANS, fontSize: 13, color: SEPIA, letterSpacing: 2, textTransform: 'uppercase'}}>{c.title}</div>
                  </div>
                </SlideIn>
              ))}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// ChapterScene — body copy with drop cap + pull quote
// ──────────────────────────────────────────────────────────────────
const ChapterScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, summary, bullets, kicker, cards} = chapter;

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <PaperBG accent={accent} />

      <div style={{position: 'absolute', inset: '110px 80px 140px 80px', display: 'flex', gap: 60}}>
        {/* Left column: chapter info */}
        <div style={{
          flex: '0 0 280px', display: 'flex', flexDirection: 'column', paddingTop: 32,
          opacity: interpolate(frame, [0, 20], [0, 1], {extrapolateRight: 'clamp'}),
        }}>
          <ChapterNum n={chapter.index} accent={accent} />
          <div style={{fontFamily: SERIF, fontSize: 48, lineHeight: 1.12, color: CHARCOAL, marginBottom: 20}}>
            {chapter.title}
          </div>
          <Rule accent={accent} my={16} />
          <div style={{fontFamily: SANS, fontSize: 17, color: SEPIA, lineHeight: 1.8, marginBottom: 24}}>
            {kicker}
          </div>
          {/* Stat cards */}
          {cards && cards.slice(0, 3).map((c, i) => (
            <SlideIn key={i} delay={10 + i * 6} dir='up'>
              <div style={{marginBottom: 20, padding: '14px 0', borderBottom: `1px solid ${RULE}`}}>
                <div style={{fontFamily: SERIF, fontSize: 40, color: accent, lineHeight: 1}}>{c.value}</div>
                <div style={{fontFamily: SANS, fontSize: 14, color: SEPIA, letterSpacing: 2, textTransform: 'uppercase', marginTop: 4}}>{c.title}</div>
                {c.detail && <div style={{fontFamily: SANS, fontSize: 15, color: CHARCOAL, marginTop: 4, lineHeight: 1.5}}>{c.detail}</div>}
              </div>
            </SlideIn>
          ))}
        </div>

        {/* Vertical rule */}
        <div style={{width: 1, background: RULE, flexShrink: 0}} />

        {/* Right column: body copy */}
        <div style={{flex: 1, paddingTop: 32, display: 'flex', flexDirection: 'column', gap: 0}}>
          {/* Drop cap paragraph */}
          <div style={{
            fontFamily: SANS, fontSize: 22, color: CHARCOAL, lineHeight: 1.85,
            marginBottom: 24,
            opacity: interpolate(frame, [6, 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
          }}>
            <span style={{
              fontFamily: SERIF, fontSize: 88, fontWeight: 700, color: accent,
              float: 'left', lineHeight: 0.75, marginRight: 10, marginTop: 8,
            }}>
              {summary.charAt(0)}
            </span>
            {summary.slice(1)}
          </div>

          <Rule />

          {/* Bullet lines as editorial body copy */}
          <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>
            {bullets.map((b, i) => (
              <SlideIn key={i} delay={14 + i * 7} dir='up'>
                <div style={{
                  display: 'flex', gap: 20, alignItems: 'flex-start',
                  padding: '12px 0', borderBottom: `1px solid ${RULE}`,
                }}>
                  <div style={{
                    fontFamily: SERIF, fontSize: 22, color: accent, fontWeight: 700,
                    flexShrink: 0, width: 36, textAlign: 'center',
                  }}>
                    {String(i + 1).padStart(2, '0')}
                  </div>
                  <div style={{fontFamily: SANS, fontSize: 22, color: CHARCOAL, lineHeight: 1.65}}>
                    {b}
                  </div>
                </div>
              </SlideIn>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// PullQuoteScene — single large italic quote, full-bleed dark
// ──────────────────────────────────────────────────────────────────
const PullQuoteScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, summary, kicker, imageUrl, bullets} = chapter;
  const quoteText = bullets[0] ?? summary;
  const attribution = bullets[1] ?? chapter.title;
  const rev = spring({frame, fps, config: {damping: 30, stiffness: 70}});

  return (
    <AbsoluteFill style={{fontFamily: SERIF, color: '#fff'}}>
      <DarkBG accent={accent} />
      {imageUrl && (
        <Img src={imageUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.15,filter:'sepia(0.4)'}} />
      )}

      {/* Large decorative quotation mark */}
      <div style={{
        position: 'absolute', top: 40, left: 80,
        fontSize: 400, lineHeight: 1, color: accent, opacity: 0.07,
        fontFamily: 'Georgia, serif', userSelect: 'none',
      }}>
        "
      </div>

      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: '140px 160px',
        opacity: interpolate(frame, [0, 16], [0, 1], {extrapolateRight: 'clamp'}),
        transform: `scale(${interpolate(rev, [0, 1], [0.97, 1])})`,
      }}>
        {/* Accent rule */}
        <div style={{width: 80, height: 4, background: accent, marginBottom: 48}} />

        <div style={{
          fontFamily: SERIF, fontSize: 60, fontWeight: 400, lineHeight: 1.42,
          fontStyle: 'italic', maxWidth: 1280,
          textShadow: '0 2px 20px rgba(0,0,0,0.5)',
          marginBottom: 52,
        }}>
          "{quoteText}"
        </div>

        {/* Attribution */}
        <div style={{display: 'flex', alignItems: 'center', gap: 28}}>
          <div style={{width: 60, height: 2, background: `${accent}88`}} />
          <div>
            <div style={{fontFamily: SANS, fontSize: 22, fontWeight: 700, color: accent, letterSpacing: 1}}>
              {attribution}
            </div>
            <div style={{fontFamily: SANS, fontSize: 15, color: 'rgba(255,255,255,0.55)', letterSpacing: 2, textTransform: 'uppercase', marginTop: 4}}>
              {kicker}
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// TimelineScene — horizontal chronological timeline
// ──────────────────────────────────────────────────────────────────
const TimelineScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, summary, steps, bullets, kicker} = chapter;
  const events = steps ?? bullets.map((b, i) => ({title: `${1950 + i * 10}`, detail: b}));

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <PaperBG accent={accent} />

      <div style={{position:'absolute',inset:'110px 80px 140px 80px',display:'flex',flexDirection:'column'}}>
        {/* Header */}
        <div style={{marginBottom: 48, opacity: interpolate(frame, [0, 18], [0, 1], {extrapolateRight: 'clamp'})}}>
          <ChapterNum n={chapter.index} accent={accent} />
          <div style={{fontFamily: SERIF, fontSize: 56, color: CHARCOAL, marginBottom: 10}}>
            {chapter.title}
          </div>
          <div style={{fontFamily: SANS, fontSize: 19, color: SEPIA, lineHeight: 1.6, maxWidth: 900}}>{summary}</div>
        </div>

        {/* Horizontal timeline rail */}
        <div style={{position: 'relative', flex: 1, display: 'flex', alignItems: 'center'}}>
          {/* Main rail line */}
          <div style={{
            position: 'absolute', left: 0, right: 0, top: '50%',
            height: 2, background: `${accent}44`,
            transform: 'translateY(-50%)',
          }} />

          {/* Events */}
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            width: '100%', position: 'relative',
          }}>
            {events.slice(0, 5).map((ev, i) => {
              const above = i % 2 === 0;
              return (
                <div key={i} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1,
                  opacity: interpolate(frame, [10 + i * 8, 26 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
                  transform: `translateY(${interpolate(frame, [10 + i * 8, 26 + i * 8], [above ? -24 : 24, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
                }}>
                  {above && (
                    <div style={{textAlign: 'center', paddingBottom: 16, maxWidth: 200}}>
                      <div style={{fontFamily: SERIF, fontSize: 22, fontWeight: 700, color: CHARCOAL, marginBottom: 6}}>{ev.title}</div>
                      <div style={{fontFamily: SANS, fontSize: 15, color: SEPIA, lineHeight: 1.55}}>{ev.detail}</div>
                    </div>
                  )}
                  {/* Node */}
                  <div style={{
                    width: 20, height: 20, borderRadius: '50%',
                    background: accent, border: `4px solid ${CREAM}`,
                    boxShadow: `0 0 0 2px ${accent}, 0 2px 8px rgba(0,0,0,0.2)`,
                    zIndex: 1,
                  }} />
                  {!above && (
                    <div style={{textAlign: 'center', paddingTop: 16, maxWidth: 200}}>
                      <div style={{fontFamily: SERIF, fontSize: 22, fontWeight: 700, color: CHARCOAL, marginBottom: 6}}>{ev.title}</div>
                      <div style={{fontFamily: SANS, fontSize: 15, color: SEPIA, lineHeight: 1.55}}>{ev.detail}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// LegacyScene — awards / achievements with gold accents
// ──────────────────────────────────────────────────────────────────
const LegacyScene: React.FC<TemplateSceneProps> = ({chapter, title}) => {
  const frame = useCurrentFrame();
  const {accent, summary, cards, bullets, closingLines} = chapter;
  const items = cards ?? bullets.map(b => ({title: '成就', value: b, detail: undefined as string|undefined}));
  const lines = closingLines ?? [summary];

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <DarkBG accent={accent} />

      <div style={{position:'absolute',inset:0,padding:'80px 100px 140px',display:'flex',flexDirection:'column'}}>
        {/* Header */}
        <div style={{marginBottom: 40, opacity: interpolate(frame, [0, 18], [0, 1], {extrapolateRight: 'clamp'})}}>
          <div style={{fontFamily: SANS, fontSize: 12, letterSpacing: 5, color: GOLD, textTransform: 'uppercase', marginBottom: 12}}>
            LEGACY & ACHIEVEMENT
          </div>
          <div style={{fontFamily: SERIF, fontSize: 62, color: '#fff', lineHeight: 1.1}}>{chapter.title}</div>
          <div style={{width: 80, height: 3, background: GOLD, marginTop: 20}} />
        </div>

        {/* Awards grid */}
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20, marginBottom: 32}}>
          {items.slice(0, 3).map((item, i) => (
            <div key={i} style={{
              background: 'rgba(255,255,255,0.06)',
              border: `1px solid rgba(201,151,58,0.35)`,
              borderTop: `3px solid ${GOLD}`,
              padding: '24px 26px',
              opacity: interpolate(frame, [i * 8, 22 + i * 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateY(${interpolate(frame, [i * 8, 22 + i * 8], [28, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              <div style={{fontFamily: SERIF, fontSize: 46, color: GOLD, marginBottom: 10}}>{item.value}</div>
              <div style={{fontFamily: SANS, fontSize: 14, color: 'rgba(255,255,255,0.5)', letterSpacing: 2, textTransform: 'uppercase', marginBottom: 8}}>
                {item.title}
              </div>
              {item.detail && <div style={{fontFamily: SANS, fontSize: 16, color: 'rgba(255,255,255,0.7)', lineHeight: 1.5}}>{item.detail}</div>}
            </div>
          ))}
        </div>

        {/* Legacy closing lines */}
        <div style={{flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end'}}>
          <div style={{width: '100%', height: 1, background: 'rgba(201,151,58,0.25)', marginBottom: 28}} />
          {lines.map((line, i) => (
            <div key={i} style={{
              fontFamily: SERIF, fontSize: 30, color: 'rgba(255,255,255,0.85)', lineHeight: 1.7,
              fontStyle: 'italic',
              opacity: interpolate(frame, [24 + i * 10, 40 + i * 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
            }}>
              {line}
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const BiographyTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'chapter':   return <ChapterScene   {...props} />;
    case 'pullquote': return <PullQuoteScene {...props} />;
    case 'timeline':  return <TimelineScene  {...props} />;
    case 'legacy':    return <LegacyScene    {...props} />;
    case 'portrait':
    default:          return <PortraitScene  {...props} />;
  }
};
