/**
 * AnimeTemplate.tsx — 二次元动漫 Anime Style
 *
 * Design principles inspired by professional manga/anime production:
 *  • High-contrast flat colors + sharp ink outlines
 *  • Speed lines (SVG radial burst from center) — manga kinetic energy
 *  • Screen-tone halftone dot pattern (CSS radial-gradient at 8px pitch)
 *  • Manga panel borders — thick black gutters
 *  • Onomatopoeia / dramatic text bursts
 *  • Action lines on scene transitions
 *  • Vibrant accent fills: electric blue, hot pink, lemon yellow
 *  • Character dialogue bubble variant
 *  • Solid-color fills for background panels (cel-shading aesthetic)
 *
 * Variants: action · dialogue · montage · reveal · ending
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

const SANS     = `-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif`;
const ROUNDED  = `"Rounded Mplus 1c", "PingFang SC", "Noto Sans SC", sans-serif`;
const INK      = '#0d0d0d';
const WHITE    = '#ffffff';
const OUTLINE  = 4;

// ── Halftone dot background ───────────────────────────────────────
const HalftoneBG: React.FC<{accent: string; base?: string}> = ({accent, base = '#f5f5f5'}) => (
  <AbsoluteFill style={{background: base}}>
    <div style={{
      position:'absolute',inset:0,
      backgroundImage:`radial-gradient(circle, ${accent}28 2px, transparent 2px)`,
      backgroundSize:'14px 14px',
    }} />
  </AbsoluteFill>
);

// ── Speed lines SVG — radial burst from center ────────────────────
const SpeedLines: React.FC<{accent?: string; opacity?: number; clockwise?: boolean}> = ({accent = '#000', opacity = 0.12, clockwise = true}) => {
  const N = 64;
  const CX = 960, CY = 540;
  return (
    <svg style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'}} viewBox="0 0 1920 1080">
      {Array.from({length: N}).map((_, i) => {
        const angle = (i / N) * Math.PI * 2;
        const ex = CX + Math.cos(angle) * 1200;
        const ey = CY + Math.sin(angle) * 1200;
        const w = i % 4 === 0 ? 2.5 : i % 2 === 0 ? 1.5 : 1;
        return (
          <line key={i} x1={CX} y1={CY} x2={ex} y2={ey}
            stroke={accent} strokeWidth={w} opacity={opacity} />
        );
      })}
      <circle cx={CX} cy={CY} r={80} fill={accent} opacity={opacity * 0.6} />
    </svg>
  );
};

// ── Manga panel border ────────────────────────────────────────────
const PanelBorder: React.FC<{color?: string; thickness?: number}> = ({color = INK, thickness = 6}) => (
  <div style={{
    position:'absolute',inset:0,
    border:`${thickness}px solid ${color}`,
    pointerEvents:'none',zIndex:20,
    boxShadow:`inset 0 0 0 ${thickness+4}px ${color}22`,
  }} />
);

// ── Comic onomatopoeia text ───────────────────────────────────────
const Onomato: React.FC<{text: string; accent: string; top?: number; left?: number; size?: number; angle?: number}> = (
  {text, accent, top = 40, left = 100, size = 96, angle = -12}
) => (
  <div style={{
    position:'absolute',top,left,
    fontFamily:ROUNDED,fontWeight:900,fontSize:size,
    color:WHITE,
    WebkitTextStroke:`${OUTLINE}px ${INK}`,
    textShadow:`6px 6px 0 ${accent}, 8px 8px 0 ${INK}`,
    transform:`rotate(${angle}deg)`,
    zIndex:15,lineHeight:1,letterSpacing:-2,
    userSelect:'none',pointerEvents:'none',
  }}>
    {text}
  </div>
);

// ── Pop-in wrapper ────────────────────────────────────────────────
const PopIn: React.FC<{children: React.ReactNode; delay?: number; burst?: boolean}> = ({children, delay = 0, burst}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame: frame - delay, fps, config: {damping: 12, stiffness: 300, mass: 0.6}});
  return (
    <div style={{
      opacity: interpolate(frame - delay, [0, 6], [0, 1], {extrapolateLeft:'clamp',extrapolateRight:'clamp'}),
      transform: `scale(${burst ? interpolate(sp,[0,0.6,1],[0,1.25,1]) : interpolate(sp,[0,1],[0.5,1])})`,
    }}>
      {children}
    </div>
  );
};

// ── Slide-in wrapper ─────────────────────────────────────────────
const SlideIn: React.FC<{children: React.ReactNode; delay?: number; dir?: 'up'|'left'|'right'|'down'}> = ({children,delay=0,dir='up'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame:frame-delay,fps,config:{damping:24,stiffness:140}});
  const tx = dir==='left' ? interpolate(sp,[0,1],[-50,0]) : dir==='right' ? interpolate(sp,[0,1],[50,0]) : 0;
  const ty = dir==='up'   ? interpolate(sp,[0,1],[40,0])  : dir==='down'  ? interpolate(sp,[0,1],[-40,0]) : 0;
  return (
    <div style={{
      opacity:interpolate(frame-delay,[0,14],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),
      transform:`translate(${tx}px,${ty}px)`,
    }}>
      {children}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────
// ActionScene — kinetic speed lines + large title + stats burst
// ──────────────────────────────────────────────────────────────────
const ActionScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, kicker, summary, bullets, cards} = chapter;
  const sp = spring({frame, fps, config:{damping:18, stiffness:220}});
  const titleScale = interpolate(sp,[0,1],[0.4,1]);

  return (
    <AbsoluteFill style={{fontFamily:SANS,background:INK}}>
      {/* Halftone base */}
      <div style={{position:'absolute',inset:0,
        backgroundImage:`radial-gradient(circle, rgba(255,255,255,0.1) 2px, transparent 2px)`,
        backgroundSize:'16px 16px',opacity:0.5}} />
      {/* Speed lines */}
      <SpeedLines accent={accent} opacity={0.25} />
      {/* Center glow */}
      <div style={{position:'absolute',top:'50%',left:'50%',
        width:600,height:600,borderRadius:'50%',
        background:`radial-gradient(circle,${accent}44 0%,transparent 70%)`,
        transform:'translate(-50%,-50%)',pointerEvents:'none'}} />

      {/* Onomato */}
      <Onomato text="×ACTION×" accent={accent} top={60} left={80} size={72} angle={-8} />

      {/* Main title panel */}
      <div style={{
        position:'absolute',top:'50%',left:'50%',
        transform:`translate(-50%,-50%) scale(${titleScale})`,
        textAlign:'center',
      }}>
        <div style={{
          fontFamily:ROUNDED,fontWeight:900,fontSize:100,lineHeight:1.0,
          color:WHITE,
          WebkitTextStroke:`${OUTLINE+2}px ${INK}`,
          textShadow:`4px 4px 0 ${accent}, 8px 8px 0 ${INK}`,
          letterSpacing:-3,
        }}>
          {chapter.title}
        </div>
        <div style={{
          fontFamily:ROUNDED,fontSize:28,fontWeight:700,
          color:accent,
          WebkitTextStroke:`2px ${INK}`,
          letterSpacing:4,marginTop:8,
          opacity:interpolate(frame,[12,26],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),
        }}>
          {kicker.toUpperCase()}
        </div>
      </div>

      {/* Bottom stat panels */}
      {(cards ?? bullets.slice(0,3).map((b,i)=>({title:`POINT ${i+1}`,value:b,detail:undefined as string|undefined}))).slice(0,3).map((c,i)=>(
        <SlideIn key={i} delay={18+i*8} dir='up'>
          <div style={{
            position:'absolute',bottom:140,
            left:`${160+i*500}px`,
            background:i===0?accent:WHITE,
            border:`${OUTLINE}px solid ${INK}`,
            padding:'20px 28px',minWidth:260,
            boxShadow:`6px 6px 0 ${INK}`,
          }}>
            <div style={{fontFamily:ROUNDED,fontWeight:900,fontSize:42,color:i===0?INK:accent,
              WebkitTextStroke:`1px ${INK}`,lineHeight:1}}>{c.value}</div>
            <div style={{fontFamily:ROUNDED,fontSize:16,fontWeight:700,color:i===0?INK:'rgba(0,0,0,0.6)',
              letterSpacing:2,textTransform:'uppercase',marginTop:6}}>{c.title}</div>
          </div>
        </SlideIn>
      ))}

      <PanelBorder />
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// DialogueScene — speech bubble panel layout
// ──────────────────────────────────────────────────────────────────
const DialogueScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, summary, bullets, kicker, imageUrl} = chapter;

  // Speech bubble shape via CSS clip-path (bottom-left tail)
  const bubbleStyle = (mirror: boolean, color: string): React.CSSProperties => ({
    background: color,
    border: `${OUTLINE}px solid ${INK}`,
    borderRadius: mirror ? '28px 28px 4px 28px' : '28px 28px 28px 4px',
    padding: '20px 32px',
    boxShadow: `${mirror?'-':''}6px 6px 0 ${INK}`,
    maxWidth: 760,
    marginLeft: mirror ? 'auto' : 0,
    marginRight: mirror ? 0 : 'auto',
  });

  return (
    <AbsoluteFill style={{fontFamily:SANS}}>
      <HalftoneBG accent={accent} base={WHITE} />

      <div style={{position:'absolute',inset:0,padding:'110px 80px 140px',display:'flex',gap:48}}>
        {/* Character image panel */}
        <div style={{flex:'0 0 40%',position:'relative',overflow:'hidden',border:`${OUTLINE}px solid ${INK}`,
          opacity:interpolate(frame,[0,18],[0,1],{extrapolateRight:'clamp'})}}>
          {imageUrl ? (
            <Img src={imageUrl} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:'top'}} />
          ) : (
            <div style={{width:'100%',height:'100%',
              background:`linear-gradient(160deg,${accent} 0%,${INK} 100%)`,
              display:'flex',alignItems:'center',justifyContent:'center'}}>
              <div style={{fontFamily:ROUNDED,fontSize:140,color:'rgba(255,255,255,0.2)',fontWeight:900}}>人</div>
            </div>
          )}
          {/* Name tag */}
          <div style={{position:'absolute',bottom:0,left:0,right:0,
            background:accent,border:`${OUTLINE}px solid ${INK}`,borderTop:'none',
            padding:'10px 20px',fontFamily:ROUNDED,fontWeight:900,fontSize:22,color:INK,
            textAlign:'center',letterSpacing:2}}>
            {kicker.toUpperCase()}
          </div>
        </div>

        {/* Dialogue bubbles */}
        <div style={{flex:1,display:'flex',flexDirection:'column',gap:24,justifyContent:'center'}}>
          {/* Main speech bubble */}
          <SlideIn dir='right'>
            <div style={bubbleStyle(false, WHITE)}>
              <div style={{fontFamily:ROUNDED,fontWeight:700,fontSize:26,color:INK,lineHeight:1.65}}>
                {summary}
              </div>
            </div>
          </SlideIn>

          {/* Bullets as reply bubbles */}
          {bullets.slice(0,3).map((b,i)=>(
            <SlideIn key={i} delay={14+i*10} dir={i%2===0?'right':'left'}>
              <div style={bubbleStyle(i%2===1, i%2===1?accent:WHITE)}>
                <div style={{fontFamily:SANS,fontSize:20,color:INK,lineHeight:1.6}}>{b}</div>
              </div>
            </SlideIn>
          ))}
        </div>
      </div>

      {/* Section title badge */}
      <div style={{
        position:'absolute',top:48,right:80,
        background:accent,border:`${OUTLINE}px solid ${INK}`,
        padding:'8px 24px',boxShadow:`4px 4px 0 ${INK}`,
        fontFamily:ROUNDED,fontWeight:900,fontSize:22,color:INK,
        opacity:interpolate(frame,[0,16],[0,1],{extrapolateRight:'clamp'}),
      }}>
        {chapter.title}
      </div>

      <PanelBorder />
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// MontageScene — 4-panel manga grid
// ──────────────────────────────────────────────────────────────────
const MontageScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent, bullets, cards, summary, imageUrl} = chapter;
  const items = cards ?? bullets.slice(0,4).map((b,i)=>({title:`PT.${i+1}`,value:b.slice(0,24),detail:b}));

  const bgColors = [accent, WHITE, INK, accent];
  const fgColors = [INK, INK, WHITE, WHITE];

  return (
    <AbsoluteFill style={{fontFamily:SANS,background:INK}}>
      {/* 4-panel grid with thick gutter */}
      <div style={{position:'absolute',inset:0,display:'grid',
        gridTemplateColumns:'1fr 1fr',gridTemplateRows:'1fr 1fr',gap:8,padding:8}}>
        {items.slice(0,4).map((item,i)=>(
          <div key={i} style={{
            position:'relative',background:bgColors[i],overflow:'hidden',
            border:`${OUTLINE}px solid ${INK}`,
            opacity:interpolate(frame,[i*6,i*6+20],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),
            transform:`scale(${interpolate(frame,[i*6,i*6+20],[0.92,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'})})`,
          }}>
            {/* Panel background image for first panel */}
            {i===0 && imageUrl && (
              <Img src={imageUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.4}} />
            )}
            {/* Halftone for white panels */}
            {i===1 && (
              <div style={{position:'absolute',inset:0,
                backgroundImage:`radial-gradient(circle,${accent}3a 2px,transparent 2px)`,backgroundSize:'12px 12px'}} />
            )}
            {/* Speed lines for accent panels */}
            {(i===0||i===3) && (
              <div style={{position:'absolute',inset:0,overflow:'hidden',opacity:0.3}}>
                <SpeedLines accent={i===0?WHITE:INK} opacity={0.2} />
              </div>
            )}

            {/* Content */}
            <div style={{
              position:'absolute',inset:0,padding:'32px 36px',
              display:'flex',flexDirection:'column',justifyContent:'flex-end',
            }}>
              <div style={{
                fontFamily:ROUNDED,fontWeight:900,fontSize:52,color:fgColors[i],
                WebkitTextStroke:i===0||i===3?`2px rgba(0,0,0,0.4)`:`2px rgba(0,0,0,0.15)`,
                lineHeight:1.0,marginBottom:10,
              }}>
                {item.value}
              </div>
              <div style={{
                fontFamily:SANS,fontSize:18,color:i===2||i===3?'rgba(255,255,255,0.75)':'rgba(0,0,0,0.65)',
                lineHeight:1.55,maxWidth:400,
              }}>
                {item.detail ?? item.value}
              </div>
              {/* Panel number badge */}
              <div style={{
                position:'absolute',top:16,left:20,
                background:i===2?WHITE:INK,color:i===2?INK:WHITE,
                fontFamily:ROUNDED,fontWeight:900,fontSize:18,
                padding:'4px 12px',letterSpacing:1,
              }}>
                {item.title}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Title overlay — manga chapter banner */}
      <PopIn delay={24} burst>
        <div style={{
          position:'absolute',top:0,left:'50%',transform:'translateX(-50%)',
          background:accent,border:`${OUTLINE}px solid ${INK}`,borderTop:'none',
          padding:'10px 60px',textAlign:'center',
          fontFamily:ROUNDED,fontWeight:900,fontSize:28,color:INK,
          boxShadow:`0 6px 0 ${INK}`,letterSpacing:2,
          WebkitTextStroke:`1px ${INK}`,
        }}>
          {chapter.title}
        </div>
      </PopIn>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// RevealScene — dramatic zoom-in reveal (split panel)
// ──────────────────────────────────────────────────────────────────
const RevealScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, summary, bullets, kicker, imageUrl} = chapter;
  const sp = spring({frame, fps, config:{damping:20, stiffness:160}});
  const revealWidthPct = interpolate(sp, [0,1], [0, 55]); // percentage 0→55

  return (
    <AbsoluteFill style={{fontFamily:SANS,background:INK}}>
      <SpeedLines accent={accent} opacity={0.15} />

      {/* Left panel — dark with info */}
      <div style={{position:'absolute',top:0,right:0,bottom:0,left:0,padding:'110px 60px 140px',display:'flex',flexDirection:'column',justifyContent:'center'}}>
        <SlideIn dir='left'>
          <div style={{
            fontFamily:ROUNDED,fontWeight:900,fontSize:14,letterSpacing:5,
            color:accent,textTransform:'uppercase',marginBottom:14,
          }}>
            [{kicker.toUpperCase()}]
          </div>
        </SlideIn>
        <SlideIn delay={6} dir='left'>
          <div style={{
            fontFamily:ROUNDED,fontWeight:900,fontSize:82,lineHeight:1.0,
            color:WHITE,
            WebkitTextStroke:`${OUTLINE}px ${INK}`,
            textShadow:`4px 4px 0 ${accent}`,
            marginBottom:28,maxWidth:800,
          }}>
            {chapter.title}
          </div>
        </SlideIn>
        <SlideIn delay={12} dir='left'>
          <div style={{fontFamily:SANS,fontSize:22,color:'rgba(255,255,255,0.75)',lineHeight:1.75,maxWidth:700,marginBottom:32}}>
            {summary}
          </div>
        </SlideIn>
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          {bullets.slice(0,3).map((b,i)=>(
            <SlideIn key={i} delay={18+i*8} dir='up'>
              <div style={{display:'flex',gap:16,alignItems:'center'}}>
                <div style={{
                  width:40,height:40,background:accent,border:`3px solid ${INK}`,
                  display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,
                  fontFamily:ROUNDED,fontWeight:900,fontSize:20,color:INK,
                }}>
                  {i+1}
                </div>
                <div style={{fontFamily:SANS,fontSize:20,color:'rgba(255,255,255,0.85)',lineHeight:1.55}}>
                  {b}
                </div>
              </div>
            </SlideIn>
          ))}
        </div>
      </div>

      {/* Right panel — sweeping reveal with image */}
      <div style={{
        position:'absolute',top:0,right:0,bottom:0,
        width:`${revealWidthPct}%`,overflow:'hidden',
        borderLeft:`${OUTLINE}px solid ${INK}`,
      }}>
        {imageUrl ? (
          <Img src={imageUrl} style={{position:'absolute',inset:0,width:'200%',height:'100%',objectFit:'cover',objectPosition:'left center'}} />
        ) : (
          <div style={{position:'absolute',inset:0,
            background:`linear-gradient(135deg,${accent} 0%,${INK} 100%)`,
            display:'flex',alignItems:'center',justifyContent:'center'}}>
            <div style={{fontFamily:ROUNDED,fontWeight:900,fontSize:180,color:'rgba(255,255,255,0.12)',transform:'rotate(-20deg)',userSelect:'none'}}>!!!</div>
          </div>
        )}
        {/* Scan lines */}
        <div style={{position:'absolute',inset:0,
          backgroundImage:'repeating-linear-gradient(0deg,rgba(0,0,0,0.12) 0px,rgba(0,0,0,0.12) 2px,transparent 2px,transparent 4px)'}} />
      </div>

      <PanelBorder />
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// EndingScene — emotional closing credits, anime finale style
// ──────────────────────────────────────────────────────────────────
const EndingScene: React.FC<TemplateSceneProps> = ({chapter, title}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, summary, closingLines, bullets, kicker, imageUrl} = chapter;
  const lines = closingLines ?? bullets;
  const scrollY = interpolate(frame, [0, fps * 4], [100, -lines.length * 80 - 200], {extrapolateRight: 'clamp'});
  const bgFade = interpolate(frame, [0, fps * 0.6], [0, 1], {extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{fontFamily:SANS, background:INK, opacity:bgFade}}>
      {/* Background image with tint */}
      {imageUrl && (
        <Img src={imageUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.18}} />
      )}
      <SpeedLines accent={accent} opacity={0.06} />

      {/* Fade masks */}
      <div style={{position:'absolute',top:0,left:0,right:0,height:200,
        background:`linear-gradient(to bottom,${INK},transparent)`,zIndex:5}} />
      <div style={{position:'absolute',bottom:0,left:0,right:0,height:200,
        background:`linear-gradient(to top,${INK},transparent)`,zIndex:5}} />

      {/* Scrolling credits */}
      <div style={{
        position:'absolute',left:0,right:0,top:0,
        transform:`translateY(${scrollY}px)`,
        display:'flex',flexDirection:'column',alignItems:'center',
        padding:'0 160px',gap:0,
        zIndex:3,
      }}>
        {/* Main title */}
        <div style={{
          fontFamily:ROUNDED,fontWeight:900,fontSize:90,
          color:WHITE,
          WebkitTextStroke:`${OUTLINE}px ${INK}`,
          textShadow:`4px 4px 0 ${accent}, 8px 8px 0 ${INK}`,
          textAlign:'center',marginBottom:16,lineHeight:1.0,
        }}>
          {chapter.title}
        </div>
        {/* Sub */}
        <div style={{fontFamily:ROUNDED,fontSize:26,color:accent,letterSpacing:4,
          WebkitTextStroke:`1px ${INK}`,marginBottom:48,textAlign:'center'}}>
          — {kicker.toUpperCase()} —
        </div>

        {/* Divider */}
        <div style={{display:'flex',alignItems:'center',gap:24,width:'100%',marginBottom:48}}>
          <div style={{flex:1,height:3,background:`linear-gradient(to right,transparent,${accent})`}} />
          <div style={{fontFamily:ROUNDED,fontWeight:900,fontSize:20,color:accent,letterSpacing:2}}>◆◆◆</div>
          <div style={{flex:1,height:3,background:`linear-gradient(to left,transparent,${accent})`}} />
        </div>

        {/* Credit lines */}
        {lines.map((line,i)=>(
          <div key={i} style={{
            textAlign:'center',marginBottom:28,
            fontFamily:i===0?ROUNDED:SANS,
            fontWeight:i===0?700:400,
            fontSize:i===0?32:22,
            color:i===0?WHITE:'rgba(255,255,255,0.65)',
            lineHeight:1.65,
          }}>
            {line}
          </div>
        ))}

        {/* Final END badge */}
        <div style={{marginTop:48}}>
          <PopIn delay={fps * 3.5}>
            <div style={{
              background:accent,border:`${OUTLINE}px solid ${INK}`,
              padding:'16px 80px',
              fontFamily:ROUNDED,fontWeight:900,fontSize:48,color:INK,
              letterSpacing:10,
              boxShadow:`8px 8px 0 ${INK}`,
              WebkitTextStroke:`1px ${INK}`,
            }}>
              END
            </div>
          </PopIn>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const AnimeTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'dialogue':  return <DialogueScene  {...props} />;
    case 'montage':   return <MontageScene   {...props} />;
    case 'reveal':    return <RevealScene    {...props} />;
    case 'ending':    return <EndingScene    {...props} />;
    case 'action':
    default:          return <ActionScene    {...props} />;
  }
};
