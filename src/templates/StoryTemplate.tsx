/**
 * StoryTemplate.tsx — v2 Professional
 *
 * Cinematic storytelling aesthetic.
 * Photographer's design decisions:
 *  • Every scene has a full-bleed background (image OR rich gradient — never raw black)
 *  • Letterbox bars give authentic cinema framing
 *  • Film grain overlay adds texture (animated CSS noise)
 *  • Text sits inside semi-opaque panels — legibility guaranteed
 *  • Ken Burns zoom on images: subtle, 5% scale over scene duration
 *  • Color grading: teal shadows + warm highlights via CSS mix-blend overlay
 *  • Animated light leak for 'cinematic' scenes
 *
 * Variants: cinematic · quote · split · timeline · credits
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

const SANS = `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans SC", "PingFang SC", sans-serif`;
const SERIF = `"Georgia", "Noto Serif SC", serif`;

// ── Cinematic letterbox bars (2.39:1 crop) ────────────────────────
const Letterbox: React.FC = () => {
  const h = Math.round(1080 * 0.105); // ~113px top and bottom
  return (
    <>
      <div style={{position:'absolute',top:0,left:0,right:0,height:h,background:'#000',zIndex:10}} />
      <div style={{position:'absolute',bottom:0,left:0,right:0,height:h,background:'#000',zIndex:10}} />
    </>
  );
};

// ── Film grain animated texture ───────────────────────────────────
const FilmGrain: React.FC<{opacity?: number}> = ({opacity = 0.06}) => {
  const frame = useCurrentFrame();
  // Offset shifts every 2 frames for grain animation
  const ox = (frame * 37) % 200;
  const oy = (frame * 53) % 200;
  return (
    <div style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 9,
      opacity,
      backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
      backgroundSize: '200px 200px',
      backgroundPosition: `${ox}px ${oy}px`,
      mixBlendMode: 'overlay',
    }} />
  );
};

// ── Rich gradient fallback when no imageUrl ───────────────────────
const GradientBG: React.FC<{accent: string; variant?: string}> = ({accent, variant}) => {
  const palettes: Record<string, [string, string, string]> = {
    cinematic: ['#0d0a1a', '#1a0d24', '#0a0d1a'],
    quote:     ['#0a0a14', '#140a1a', '#0a1414'],
    split:     ['#060a10', '#0a0e18', '#060810'],
    timeline:  ['#090912', '#120912', '#091212'],
    credits:   ['#04060a', '#060412', '#040a0a'],
  };
  const [c1, c2, c3] = palettes[variant ?? 'cinematic'] ?? palettes.cinematic;
  return (
    <div style={{
      position: 'absolute', inset: 0,
      background: `radial-gradient(ellipse at 20% 50%, ${accent}22 0%, ${c1} 40%), radial-gradient(ellipse at 80% 20%, ${accent}15 0%, ${c2} 50%), linear-gradient(180deg, ${c1} 0%, ${c3} 100%)`,
    }} />
  );
};

// ── Vignette overlay ──────────────────────────────────────────────
const Vignette: React.FC<{strength?: number}> = ({strength = 0.7}) => (
  <div style={{
    position: 'absolute', inset: 0,
    background: `radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,${strength}) 100%)`,
    pointerEvents: 'none',
  }} />
);

// ── Bottom gradient for text legibility ───────────────────────────
const BottomGrad: React.FC<{height?: number}> = ({height = 65}) => (
  <div style={{
    position: 'absolute', inset: 0,
    background: `linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.72) ${height * 0.4}%, transparent ${height}%)`,
    pointerEvents: 'none',
  }} />
);

// ── Animated line entrance ────────────────────────────────────────
const AnimLine: React.FC<{children: React.ReactNode; delay?: number; dir?: 'up'|'left'}> = (
  {children, delay = 0, dir = 'up'}
) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: frame - delay, fps, config: {damping: 24, stiffness: 110}});
  const offset = interpolate(sp, [0, 1], [dir === 'up' ? 40 : 56, 0]);
  return (
    <div style={{
      opacity: interpolate(frame - delay, [0, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
      transform: dir === 'up' ? `translateY(${offset}px)` : `translateX(${offset}px)`,
    }}>
      {children}
    </div>
  );
};

// ── Animated light leak (horizontal glow streak) ──────────────────
const LightLeak: React.FC<{accent: string}> = ({accent}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const x = interpolate(frame, [0, fps * 3], [-300, 2400], {extrapolateRight: 'clamp'});
  return (
    <div style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 8, overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', top: 0, bottom: 0, width: 300,
        left: x,
        background: `linear-gradient(90deg, transparent, ${accent}18, transparent)`,
        transform: 'skewX(-20deg)',
      }} />
    </div>
  );
};

// ── Progress dots ─────────────────────────────────────────────────
const ProgressDots: React.FC<{chapters: TemplateSceneProps['chapters']; activeId: string; accent: string}> = (
  {chapters, activeId, accent}
) => (
  <div style={{
    position: 'absolute', bottom: 125, left: '50%', transform: 'translateX(-50%)',
    display: 'flex', gap: 10, zIndex: 11,
  }}>
    {chapters.map((ch) => (
      <div key={ch.id} style={{
        width: ch.id === activeId ? 30 : 8, height: 8, borderRadius: 4,
        background: ch.id === activeId ? accent : 'rgba(255,255,255,0.3)',
      }} />
    ))}
  </div>
);

// ── CinematicScene — full-bleed hero with letterbox ───────────────
const CinematicScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle, chapters, activeChapterId}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, imageUrl, summary, bullets, kicker} = chapter;

  // Ken Burns: subtle 5% zoom over scene duration
  const scale = interpolate(frame, [0, 300], [1.05, 1.0], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{color: '#fff', fontFamily: SANS}}>
      {/* Full-bleed background */}
      {imageUrl ? (
        <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
          <Img src={imageUrl} style={{width: '100%', height: '100%', objectFit: 'cover',
            transform: `scale(${scale})`, transformOrigin: 'center center'}} />
        </div>
      ) : (
        <GradientBG accent={accent} variant='cinematic' />
      )}

      <Vignette strength={0.78} />
      <BottomGrad height={70} />
      <FilmGrain opacity={0.05} />
      <LightLeak accent={accent} />
      <Letterbox />

      {/* Main content — above letterbox bars */}
      <div style={{position: 'absolute', bottom: 128, left: 100, right: 100, zIndex: 12}}>
        <AnimLine delay={0}>
          <div style={{fontSize: 16, letterSpacing: 5, color: accent, marginBottom: 18,
            textTransform: 'uppercase', fontWeight: 700, fontFamily: SANS}}>
            {kicker}
          </div>
        </AnimLine>
        <AnimLine delay={6}>
          <div style={{fontSize: 86, fontWeight: 800, lineHeight: 1.04, maxWidth: 1300, marginBottom: 22,
            textShadow: '0 4px 32px rgba(0,0,0,0.7)', fontFamily: SANS}}>
            {chapter.title}
          </div>
        </AnimLine>
        <AnimLine delay={14}>
          <div style={{fontSize: 26, color: 'rgba(255,255,255,0.82)', maxWidth: 900, lineHeight: 1.65, marginBottom: 28,
            fontFamily: SANS}}>
            {summary}
          </div>
        </AnimLine>
        <div style={{display: 'flex', flexDirection: 'column', gap: 10}}>
          {bullets.slice(0, 4).map((b, i) => (
            <AnimLine key={i} delay={20 + i * 6}>
              <div style={{display: 'flex', alignItems: 'center', gap: 14, fontSize: 22}}>
                <div style={{width: 8, height: 8, borderRadius: '50%', background: accent, flexShrink: 0,
                  boxShadow: `0 0 8px ${accent}`}} />
                <span style={{color: 'rgba(255,255,255,0.92)'}}>{b}</span>
              </div>
            </AnimLine>
          ))}
        </div>
      </div>

      <ProgressDots chapters={chapters} activeId={chapter.id} accent={accent} />
    </AbsoluteFill>
  );
};

// ── QuoteScene — full-screen dramatic quote with attribution ───────
const QuoteScene: React.FC<TemplateSceneProps> = ({chapter, chapters}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, summary, kicker, imageUrl, bullets} = chapter;
  const quoteText = bullets[0] ?? summary;
  const attribution = bullets[1] ?? kicker;
  const reveal = spring({frame, fps, config: {damping: 28, stiffness: 80}});

  return (
    <AbsoluteFill style={{color: '#fff', fontFamily: SERIF}}>
      {imageUrl ? (
        <Img src={imageUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.22}} />
      ) : (
        <GradientBG accent={accent} variant='quote' />
      )}
      <Vignette strength={0.82} />
      <FilmGrain opacity={0.04} />

      {/* Ornamental quotation marks */}
      <div style={{position:'absolute',top:60,left:80,fontSize:320,lineHeight:1,color:accent,opacity:0.08,fontFamily:'Georgia, serif',userSelect:'none'}}>
        "
      </div>
      <div style={{position:'absolute',bottom:80,right:80,fontSize:320,lineHeight:1,color:accent,opacity:0.06,fontFamily:'Georgia, serif',userSelect:'none',transform:'rotate(180deg)'}}>
        "
      </div>

      {/* Quote content panel */}
      <div style={{
        position:'absolute',inset:0,
        display:'flex',flexDirection:'column',justifyContent:'center',
        padding:'160px 160px',
        opacity:interpolate(frame,[0,18],[0,1],{extrapolateRight:'clamp'}),
        transform:`scale(${interpolate(reveal,[0,1],[0.97,1])})`,
      }}>
        {/* Accent line */}
        <div style={{width:80,height:4,background:accent,borderRadius:2,marginBottom:48,
          opacity:interpolate(frame,[0,20],[0,1],{extrapolateRight:'clamp'})}} />

        <div style={{fontSize:58,fontWeight:700,lineHeight:1.38,maxWidth:1280,fontStyle:'italic',
          textShadow:'0 2px 24px rgba(0,0,0,0.6)',marginBottom:48}}>
          "{quoteText}"
        </div>

        <div style={{display:'flex',alignItems:'center',gap:24}}>
          <div style={{width:48,height:2,background:accent}} />
          <div style={{fontSize:22,color:accent,letterSpacing:3,textTransform:'uppercase',fontWeight:600,fontFamily:SANS}}>
            {attribution}
          </div>
        </div>
      </div>

      <ProgressDots chapters={chapters} activeId={chapter.id} accent={accent} />
    </AbsoluteFill>
  );
};

// ── SplitScene — 55/45 left image / right dark text panel ─────────
const SplitScene: React.FC<TemplateSceneProps> = ({chapter, chapters}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, imageUrl, kicker, summary, bullets} = chapter;
  const slideIn = spring({frame, fps, config: {damping: 22, stiffness: 100}});

  return (
    <AbsoluteFill style={{color: '#fff', fontFamily: SANS, display: 'flex', flexDirection: 'row'}}>
      {/* Left: full-height image or gradient */}
      <div style={{
        flex: '0 0 55%', position: 'relative', overflow: 'hidden',
        transform: `translateX(${interpolate(slideIn, [0, 1], [-80, 0])}px)`,
        opacity: interpolate(frame, [0, 18], [0, 1], {extrapolateRight: 'clamp'}),
      }}>
        {imageUrl ? (
          <Img src={imageUrl} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
        ) : (
          <GradientBG accent={accent} variant='split' />
        )}
        <div style={{position:'absolute',top:0,right:0,bottom:0,width:200,
          background:'linear-gradient(to right,transparent,#0a0e18)'}} />
        <FilmGrain opacity={0.05} />
      </div>

      {/* Right: dark text panel */}
      <div style={{
        flex: 1, background: '#0a0e18',
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        padding: '80px 72px 80px 56px',
        transform: `translateX(${interpolate(slideIn, [0, 1], [80, 0])}px)`,
        opacity: interpolate(frame, [0, 18], [0, 1], {extrapolateRight: 'clamp'}),
      }}>
        <div style={{width:56,height:4,background:accent,borderRadius:2,marginBottom:22}} />
        <div style={{fontSize:15,letterSpacing:5,color:accent,marginBottom:18,textTransform:'uppercase',fontWeight:700}}>{kicker}</div>
        <div style={{fontSize:54,fontWeight:800,lineHeight:1.1,marginBottom:22,textShadow:'0 2px 16px rgba(0,0,0,0.5)'}}>{chapter.title}</div>
        <div style={{fontSize:21,color:'rgba(255,255,255,0.75)',lineHeight:1.7,marginBottom:34,maxWidth:680}}>{summary}</div>
        <div style={{display:'flex',flexDirection:'column',gap:16}}>
          {bullets.slice(0, 5).map((b, i) => (
            <div key={i} style={{
              display:'flex',alignItems:'flex-start',gap:16,fontSize:19,
              opacity:interpolate(frame,[12+i*8,30+i*8],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),
              transform:`translateX(${interpolate(frame,[12+i*8,30+i*8],[20,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})}px)`,
            }}>
              <div style={{width:28,height:28,borderRadius:'50%',background:accent,color:'#000',
                display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,flexShrink:0,marginTop:2}}>
                {i+1}
              </div>
              <span style={{color:'rgba(255,255,255,0.9)',lineHeight:1.55}}>{b}</span>
            </div>
          ))}
        </div>
      </div>
      <ProgressDots chapters={chapters} activeId={chapter.id} accent={accent} />
    </AbsoluteFill>
  );
};

// ── TimelineScene — vertical timeline with connecting spine ────────
const TimelineScene: React.FC<TemplateSceneProps> = ({chapter, chapters}) => {
  const frame = useCurrentFrame();
  const {accent, summary, steps, imageUrl, kicker} = chapter;
  const resolvedSteps = steps ?? chapter.bullets.map((b, i) => ({title: `步骤 ${i + 1}`, detail: b}));

  return (
    <AbsoluteFill style={{color: '#fff', fontFamily: SANS}}>
      {imageUrl ? (
        <Img src={imageUrl} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.12}} />
      ) : (
        <GradientBG accent={accent} variant='timeline' />
      )}
      <Vignette strength={0.7} />
      <FilmGrain opacity={0.04} />

      <div style={{position: 'absolute', inset: 0, padding: '90px 120px', display: 'flex', flexDirection: 'column'}}>
        {/* Header */}
        <div style={{marginBottom: 32}}>
          <div style={{fontSize: 14, letterSpacing: 5, color: accent, textTransform: 'uppercase', fontWeight: 700, marginBottom: 14}}>
            {kicker}
          </div>
          <div style={{fontSize: 54, fontWeight: 800, marginBottom: 12}}>{chapter.title}</div>
          <div style={{fontSize: 21, color: 'rgba(255,255,255,0.65)', maxWidth: 900, lineHeight: 1.6}}>{summary}</div>
        </div>

        {/* Vertical timeline */}
        <div style={{display: 'flex', flexDirection: 'column', flex: 1, gap: 0}}>
          {resolvedSteps.slice(0, 5).map((step, i) => (
            <div key={i} style={{
              display: 'flex', gap: 32, alignItems: 'stretch',
              opacity: interpolate(frame, [i * 10, 24 + i * 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}),
              transform: `translateX(${interpolate(frame, [i * 10, 24 + i * 10], [-30, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}px)`,
            }}>
              {/* Timeline spine */}
              <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', width: 48}}>
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: accent, color: '#000',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 800, fontSize: 18, flexShrink: 0,
                  boxShadow: `0 0 16px ${accent}66`,
                }}>
                  {i + 1}
                </div>
                {i < resolvedSteps.length - 1 && (
                  <div style={{flex: 1, width: 2, background: `${accent}40`, minHeight: 20}} />
                )}
              </div>
              {/* Step content */}
              <div style={{flex: 1, paddingBottom: 28, paddingTop: 4}}>
                <div style={{fontSize: 28, fontWeight: 700, color: accent, marginBottom: 8}}>{step.title}</div>
                <div style={{fontSize: 20, color: 'rgba(255,255,255,0.78)', lineHeight: 1.65}}>{step.detail}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <ProgressDots chapters={chapters} activeId={chapter.id} accent={accent} />
    </AbsoluteFill>
  );
};

// ── CreditsScene — scrolling cinematic end credits ─────────────────
const CreditsScene: React.FC<TemplateSceneProps> = ({chapter, title, subtitle}) => {
  const frame = useCurrentFrame();
  const {durationInFrames} = useVideoConfig();
  const {accent, closingLines, imageUrl} = chapter;
  const lines = closingLines ?? [chapter.title, chapter.summary];

  const scrollY = interpolate(frame, [0, durationInFrames], [120, -lines.length * 90], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{color: '#fff', fontFamily: SANS, overflow: 'hidden'}}>
      {imageUrl ? (
        <Img src={imageUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.18}} />
      ) : (
        <GradientBG accent={accent} variant='credits' />
      )}
      <Vignette strength={0.7} />
      <FilmGrain opacity={0.04} />

      {/* Scrolling credits block */}
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', textAlign: 'center',
        transform: `translateY(${scrollY}px)`,
        padding: '0 200px',
      }}>
        <div style={{fontSize: 72, fontWeight: 800, color: accent, marginBottom: 28,
          textShadow: `0 0 48px ${accent}88, 0 0 8px ${accent}`}}>
          {title}
        </div>
        <div style={{width: 80, height: 3, background: accent, borderRadius: 2, marginBottom: 36}} />
        <div style={{fontSize: 28, color: 'rgba(255,255,255,0.72)', marginBottom: 64, lineHeight: 1.7}}>{subtitle}</div>
        {lines.map((line, i) => (
          <div key={i} style={{fontSize: 30, lineHeight: 2.2, color: 'rgba(255,255,255,0.88)'}}>{line}</div>
        ))}
      </div>

      {/* Top / bottom fade masks */}
      <div style={{position:'absolute',top:0,left:0,right:0,height:220,
        background:'linear-gradient(to bottom,#020408 0%,transparent 100%)',zIndex:5}} />
      <div style={{position:'absolute',bottom:0,left:0,right:0,height:220,
        background:'linear-gradient(to top,#020408 0%,transparent 100%)',zIndex:5}} />
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const StoryTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'quote':    return <QuoteScene    {...props} />;
    case 'split':    return <SplitScene    {...props} />;
    case 'timeline': return <TimelineScene {...props} />;
    case 'credits':  return <CreditsScene  {...props} />;
    case 'cinematic':
    default:         return <CinematicScene {...props} />;
  }
};
