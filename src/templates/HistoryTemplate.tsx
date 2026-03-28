/**
 * HistoryTemplate.tsx — Historical Narrative Style
 *
 * Inspired by museum exhibition design, archival documentary,
 * and editorial history books.
 *
 * Design principles:
 *  • Aged-parchment & sepia tones with ink-blue accents
 *  • Manuscript texture via CSS (diagonal hatching + noise)
 *  • Newspaper-column layouts with justified typesetting
 *  • Date-stamps, archival labels, document-style panels
 *  • Map-pin markers on geographic context scenes
 *  • Parallax scroll effect on image panels
 *  • Thick-rule section headings (The Times style)
 *
 * Variants: epoch · document · archive · map · chronicle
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

const SERIF    = `"Georgia", "Noto Serif SC", "Source Han Serif CN", serif`;
const SANS     = `-apple-system, BlinkMacSystemFont, "Helvetica Neue", "PingFang SC", sans-serif`;
const MONO     = `"SF Mono", "Menlo", "Courier New", Courier, monospace`;

// ── Archival palette ──────────────────────────────────────────────
const PARCHMENT = '#f2ead8';
const INK       = '#1c1208';
const SEPIA_MID = '#8b6840';
const INK_BLUE  = '#1b3052';
const RUST      = '#8c3a1e';
const RULE_CLR  = 'rgba(28,18,8,0.14)';

// ── Parchment texture ─────────────────────────────────────────────
const ParchmentBG: React.FC<{accent: string}> = ({accent}) => (
  <AbsoluteFill style={{background: `#f0e6cc`}}>
    {/* Aged texture: fine noise */}
    <div style={{
      position:'absolute',inset:0,
      backgroundImage:'repeating-linear-gradient(0deg,rgba(0,0,0,0.02) 0px,rgba(0,0,0,0.02) 1px,transparent 1px,transparent 6px),repeating-linear-gradient(90deg,rgba(0,0,0,0.012) 0px,rgba(0,0,0,0.012) 1px,transparent 1px,transparent 6px)',
    }} />
    {/* Vignette */}
    <div style={{
      position:'absolute',inset:0,
      background:'radial-gradient(ellipse at 50% 50%,transparent 40%,rgba(28,18,8,0.28) 100%)',
    }} />
    {/* Top ruled border */}
    <div style={{position:'absolute',top:0,left:0,right:0,height:6,background:accent}} />
    <div style={{position:'absolute',top:10,left:0,right:0,height:2,background:`${accent}55`}} />
    {/* Bottom ruled border */}
    <div style={{position:'absolute',bottom:0,left:0,right:0,height:4,background:`${accent}77`}} />
  </AbsoluteFill>
);

// ── Dark archival background ──────────────────────────────────────
const ArchiveBG: React.FC<{accent: string}> = ({accent}) => (
  <AbsoluteFill style={{
    background:`radial-gradient(ellipse at 30% 30%,${accent}18 0%,${INK_BLUE} 55%,${INK} 100%)`,
  }}>
    <div style={{position:'absolute',inset:0,
      backgroundImage:'repeating-linear-gradient(45deg,rgba(255,255,255,0.01) 0px,rgba(255,255,255,0.01) 1px,transparent 1px,transparent 12px)',
    }} />
    <div style={{position:'absolute',top:0,left:0,right:0,height:6,background:accent}} />
  </AbsoluteFill>
);

// ── Archival label stamp ──────────────────────────────────────────
const ArchiveLabel: React.FC<{text: string; accent: string; light?: boolean}> = ({text, accent, light}) => (
  <div style={{
    display:'inline-flex',alignItems:'center',gap:8,
    border:`1.5px solid ${light ? 'rgba(255,255,255,0.35)' : RULE_CLR}`,
    padding:'4px 14px',marginBottom:14,
    fontFamily:MONO,fontSize:11,letterSpacing:3,textTransform:'uppercase',
    color: light ? 'rgba(255,255,255,0.6)' : SEPIA_MID,
  }}>
    <span style={{color:accent,fontSize:8}}>■</span> {text}
  </div>
);

// ── Horizontal thick rule (newspaper style) ───────────────────────
const ThickRule: React.FC<{accent?: string; light?: boolean}> = ({accent, light}) => (
  <div>
    <div style={{height:4,background:accent ?? (light ? 'rgba(255,255,255,0.9)' : INK),marginBottom:2}} />
    <div style={{height:1.5,background:accent ? `${accent}66` : (light ? 'rgba(255,255,255,0.35)' : `${INK}44`)}} />
  </div>
);

// ── Slide in ─────────────────────────────────────────────────────
const Reveal: React.FC<{children:React.ReactNode;delay?:number;dir?:'up'|'left'|'right'}> = ({children,delay=0,dir='up'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = spring({frame:frame-delay,fps,config:{damping:26,stiffness:90}});
  const ty = dir==='up' ? interpolate(sp,[0,1],[28,0]) : 0;
  const tx = dir==='left' ? interpolate(sp,[0,1],[-32,0]) : dir==='right' ? interpolate(sp,[0,1],[32,0]) : 0;
  return (
    <div style={{
      opacity:interpolate(frame-delay,[0,18],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}),
      transform:`translate(${tx}px,${ty}px)`,
    }}>
      {children}
    </div>
  );
};

// ──────────────────────────────────────────────────────────────────
// EpochScene — dramatic era opening with full-bleed image + headline
// ──────────────────────────────────────────────────────────────────
const EpochScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent,imageUrl,kicker,summary,bullets,cards} = chapter;
  const scale = interpolate(frame,[0,300],[1.05,1.0],{extrapolateRight:'clamp'});
  const sp = spring({frame,fps,config:{damping:22}});

  return (
    <AbsoluteFill style={{fontFamily:SANS,color:'#fff'}}>
      <ArchiveBG accent={accent} />
      {imageUrl && (
        <Img src={imageUrl} style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',opacity:0.22,filter:'sepia(0.6) contrast(1.1)',transform:`scale(${scale})`}} />
      )}
      {/* Left letterbox strip */}
      <div style={{position:'absolute',top:0,left:0,bottom:0,width:12,background:accent}} />

      <div style={{
        position:'absolute',inset:0,padding:'90px 110px 90px 100px',
        display:'flex',flexDirection:'column',justifyContent:'flex-end',
      }}>
        <Reveal>
          <ArchiveLabel text={kicker} accent={accent} light />
        </Reveal>
        <div style={{
          fontFamily:SERIF,fontSize:90,fontWeight:400,lineHeight:1.0,
          letterSpacing:-2,maxWidth:1400,marginBottom:30,
          textShadow:'0 4px 32px rgba(0,0,0,0.6)',
          opacity:interpolate(frame,[4,22],[0,1],{extrapolateRight:'clamp'}),
          transform:`translateY(${interpolate(sp,[0,1],[40,0])}px)`,
        }}>
          {chapter.title}
        </div>
        <ThickRule accent={accent} light />
        <div style={{
          fontFamily:SANS,fontSize:22,color:'rgba(255,255,255,0.8)',lineHeight:1.8,
          maxWidth:1000,marginTop:22,
          opacity:interpolate(frame,[14,30],[0,1],{extrapolateRight:'clamp'}),
        }}>
          {summary}
        </div>

        {/* Date/stat chips */}
        {cards && (
          <div style={{display:'flex',gap:40,marginTop:32}}>
            {cards.slice(0,4).map((c,i)=>(
              <Reveal key={i} delay={20+i*7}>
                <div style={{borderLeft:`3px solid ${accent}`,paddingLeft:16}}>
                  <div style={{fontFamily:SERIF,fontSize:38,fontWeight:700,color:accent}}>{c.value}</div>
                  <div style={{fontFamily:SANS,fontSize:13,color:'rgba(255,255,255,0.55)',letterSpacing:2,textTransform:'uppercase'}}>{c.title}</div>
                </div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// DocumentScene — two-column newspaper-style layout
// ──────────────────────────────────────────────────────────────────
const DocumentScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent,summary,bullets,kicker,cards,imageUrl} = chapter;

  return (
    <AbsoluteFill style={{fontFamily:SANS}}>
      <ParchmentBG accent={accent} />

      {/* Newspaper masthead — decorative strip inside safe zone */}
      <div style={{
        position:'absolute',top:100,left:0,right:0,
        padding:'8px 80px',borderBottom:`2px solid ${INK}`,
        display:'flex',justifyContent:'space-between',alignItems:'baseline',
        opacity:interpolate(frame,[0,16],[0,1],{extrapolateRight:'clamp'}),
      }}>
        <div style={{fontFamily:SERIF,fontSize:13,color:SEPIA_MID,letterSpacing:3,textTransform:'uppercase'}}>
          Historical Record
        </div>
        <div style={{fontFamily:MONO,fontSize:11,color:SEPIA_MID,letterSpacing:2}}>{kicker}</div>
        <div style={{fontFamily:MONO,fontSize:11,color:SEPIA_MID}}>VOL. {chapter.index}</div>
      </div>

      <div style={{position:'absolute',top:110,left:80,right:80,bottom:140,display:'flex',gap:0}}>
        {/* Left column */}
        <div style={{flex:'0 0 55%',paddingRight:40,borderRight:`1.5px solid ${RULE_CLR}`}}>
          <Reveal>
            <ThickRule accent={accent} />
          </Reveal>
          <Reveal delay={6}>
            <div style={{fontFamily:SERIF,fontSize:62,lineHeight:1.07,color:INK,marginTop:16,marginBottom:20,fontWeight:400}}>
              {chapter.title}
            </div>
          </Reveal>
          <Reveal delay={10}>
            <div style={{fontFamily:SANS,fontSize:18,color:SEPIA_MID,lineHeight:1.85,marginBottom:24,textAlign:'justify'}}>
              {summary}
            </div>
          </Reveal>
          {/* Body paragraphs from bullets */}
          {bullets.slice(0,4).map((b,i)=>(
            <Reveal key={i} delay={14+i*8}>
              <div style={{
                fontFamily:SANS,fontSize:17,color:INK,lineHeight:1.85,
                textAlign:'justify',marginBottom:16,
                paddingBottom:16,borderBottom:i<bullets.length-1?`1px solid ${RULE_CLR}`:'none',
              }}>
                {b}
              </div>
            </Reveal>
          ))}
        </div>

        {/* Right column */}
        <div style={{flex:1,paddingLeft:40,display:'flex',flexDirection:'column',gap:20}}>
          {/* Image / archival photo */}
          {imageUrl && (
            <Reveal delay={8} dir='right'>
              <div style={{width:'100%',aspectRatio:'4/3',overflow:'hidden',position:'relative',
                border:`1px solid ${RULE_CLR}`,marginBottom:4}}>
                <Img src={imageUrl} style={{width:'100%',height:'100%',objectFit:'cover',filter:'sepia(0.4) contrast(1.05)'}} />
                <div style={{position:'absolute',bottom:0,left:0,right:0,background:'rgba(28,18,8,0.75)',
                  padding:'6px 12px',fontFamily:MONO,fontSize:11,color:'rgba(255,255,255,0.7)',letterSpacing:1}}>
                  ▲ Archival — {kicker}
                </div>
              </div>
            </Reveal>
          )}

          {/* Stats/facts */}
          {cards && cards.slice(0,3).map((c,i)=>(
            <Reveal key={i} delay={16+i*8} dir='right'>
              <div style={{
                padding:'16px 20px',borderLeft:`4px solid ${accent}`,
                background:'rgba(28,18,8,0.04)',
              }}>
                <div style={{fontFamily:SERIF,fontSize:38,color:accent,lineHeight:1}}>{c.value}</div>
                <div style={{fontFamily:MONO,fontSize:12,color:SEPIA_MID,letterSpacing:2,textTransform:'uppercase',marginTop:4}}>{c.title}</div>
                {c.detail && <div style={{fontFamily:SANS,fontSize:15,color:INK,marginTop:6,lineHeight:1.5}}>{c.detail}</div>}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// ArchiveScene — declassified document aesthetic, dark background
// ──────────────────────────────────────────────────────────────────
const ArchiveScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent,summary,bullets,kicker,steps} = chapter;
  const items = steps ?? bullets.map((b,i)=>({title:`[${String(i+1).padStart(3,'0')}]`,detail:b}));

  return (
    <AbsoluteFill style={{fontFamily:MONO,color:'rgba(255,255,255,0.85)'}}>
      <ArchiveBG accent={accent} />

      {/* CLASSIFIED stamp */}
      <div style={{
        position:'absolute',top:48,right:80,
        border:`3px solid ${RUST}`,padding:'6px 20px',
        fontFamily:MONO,fontSize:18,letterSpacing:6,color:RUST,
        transform:'rotate(-4deg)',opacity:0.8,
      }}>
        ARCHIVED
      </div>

      <div style={{position:'absolute',inset:0,padding:'110px 100px 140px'}}>
        <Reveal>
          <div style={{fontFamily:MONO,fontSize:11,letterSpacing:4,color:`${accent}`,textTransform:'uppercase',marginBottom:8}}>
            DOCUMENT REF: {kicker.toUpperCase()}
          </div>
          <ThickRule accent={accent} light />
          <div style={{fontFamily:SERIF,fontSize:60,color:'#fff',lineHeight:1.1,marginTop:20,marginBottom:12}}>
            {chapter.title}
          </div>
          <div style={{fontFamily:MONO,fontSize:16,color:'rgba(255,255,255,0.55)',marginBottom:30}}>{summary}</div>
        </Reveal>

        {/* Declassified document entries */}
        <div style={{display:'flex',flexDirection:'column',gap:0}}>
          {items.slice(0,5).map((item,i)=>(
            <Reveal key={i} delay={14+i*9}>
              <div style={{
                display:'flex',gap:24,padding:'18px 0',
                borderBottom:`1px solid rgba(255,255,255,0.1)`,
                alignItems:'flex-start',
              }}>
                <div style={{
                  fontFamily:MONO,fontSize:14,color:accent,flexShrink:0,
                  minWidth:80,letterSpacing:2,paddingTop:2,
                }}>
                  {item.title}
                </div>
                <div style={{width:2,alignSelf:'stretch',background:`${accent}44`,flexShrink:0}} />
                <div style={{fontFamily:SANS,fontSize:18,color:'rgba(255,255,255,0.82)',lineHeight:1.65}}>
                  {item.detail}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// MapScene — geographic context with pins and radial legend
// ──────────────────────────────────────────────────────────────────
const MapScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {accent,summary,bullets,kicker,imageUrl,cards} = chapter;

  return (
    <AbsoluteFill style={{fontFamily:SANS}}>
      <ParchmentBG accent={accent} />

      <div style={{position:'absolute',inset:0,display:'flex'}}>
        {/* Map panel */}
        <div style={{flex:'0 0 56%',position:'relative',overflow:'hidden',
          opacity:interpolate(frame,[0,20],[0,1],{extrapolateRight:'clamp'})}}>
          {imageUrl ? (
            <Img src={imageUrl} style={{width:'100%',height:'100%',objectFit:'cover',filter:'sepia(0.5) saturate(0.8)'}} />
          ) : (
            <div style={{width:'100%',height:'100%',
              background:`radial-gradient(ellipse at 45% 55%,${accent}22 0%,#d9c9a0 100%)`,
              display:'flex',alignItems:'center',justifyContent:'center'}}>
              {/* Stylized map grid */}
              <svg width="100%" height="100%" style={{position:'absolute',inset:0}}>
                {Array.from({length:12}).map((_,r)=>(
                  <line key={`h${r}`} x1="0" y1={`${r*100}`} x2="100%" y2={`${r*100}`} stroke={RULE_CLR} strokeWidth="1" />
                ))}
                {Array.from({length:20}).map((_,c)=>(
                  <line key={`v${c}`} x1={`${c*120}`} y1="0" x2={`${c*120}`} y2="100%" stroke={RULE_CLR} strokeWidth="1" />
                ))}
                {/* Compass rose */}
                <g transform="translate(120,120)">
                  <circle cx="0" cy="0" r="40" fill="none" stroke={SEPIA_MID} strokeWidth="1.5" />
                  <text x="0" y="-48" textAnchor="middle" fontFamily={SERIF} fontSize="14" fill={INK}>N</text>
                  <polygon points="0,-30 6,0 0,8 -6,0" fill={RUST} />
                  <polygon points="0,30 6,0 0,-8 -6,0" fill={INK} opacity="0.4" />
                </g>
              </svg>
              <div style={{fontFamily:SERIF,fontSize:14,color:SEPIA_MID,letterSpacing:3,zIndex:1}}>GEOGRAPHIC REFERENCE</div>
            </div>
          )}
          {/* Right bleed */}
          <div style={{position:'absolute',top:0,right:0,bottom:0,width:100,
            background:'linear-gradient(to right,transparent,#f0e6cc)'}} />
        </div>

        {/* Info panel */}
        <div style={{flex:1,padding:'110px 60px 140px 48px',display:'flex',flexDirection:'column',justifyContent:'center'}}>
          <Reveal>
            <ArchiveLabel text={kicker} accent={accent} />
          </Reveal>
          <Reveal delay={6}>
            <div style={{fontFamily:SERIF,fontSize:52,color:INK,lineHeight:1.12,marginBottom:18}}>{chapter.title}</div>
          </Reveal>
          <Reveal delay={10}>
            <ThickRule accent={accent} />
          </Reveal>
          <Reveal delay={12}>
            <div style={{fontFamily:SANS,fontSize:18,color:SEPIA_MID,lineHeight:1.8,margin:'20px 0'}}>{summary}</div>
          </Reveal>

          {/* Location/fact bullets */}
          {bullets.slice(0,4).map((b,i)=>(
            <Reveal key={i} delay={16+i*8} dir='right'>
              <div style={{display:'flex',gap:16,padding:'12px 0',borderBottom:`1px solid ${RULE_CLR}`,alignItems:'flex-start'}}>
                <div style={{
                  width:24,height:24,borderRadius:'50%',
                  background:accent,border:`3px solid ${PARCHMENT}`,
                  display:'flex',alignItems:'center',justifyContent:'center',
                  flexShrink:0,marginTop:2,
                }}>
                  <div style={{width:6,height:6,borderRadius:'50%',background:'#fff'}} />
                </div>
                <div style={{fontFamily:SANS,fontSize:17,color:INK,lineHeight:1.65}}>{b}</div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ──────────────────────────────────────────────────────────────────
// ChronicleScene — closing summary with aged scroll effect
// ──────────────────────────────────────────────────────────────────
const ChronicleScene: React.FC<TemplateSceneProps> = ({chapter, title}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent,summary,closingLines,bullets,kicker} = chapter;
  const lines = closingLines ?? bullets;
  const scrollY = interpolate(frame,[0,fps*3],[80,-lines.length*70],{extrapolateRight:'clamp'});

  return (
    <AbsoluteFill style={{fontFamily:SANS}}>
      <ParchmentBG accent={accent} />
      {/* Top + bottom fade masks for scroll */}
      <div style={{position:'absolute',top:110,left:0,right:0,height:80,
        background:'linear-gradient(to bottom,#f0e6cc,transparent)',zIndex:5}} />
      <div style={{position:'absolute',bottom:140,left:0,right:0,height:80,
        background:'linear-gradient(to top,#f0e6cc,transparent)',zIndex:5}} />

      {/* Masthead — placed inside ChapterChrome safe zone at top */}
      <div style={{position:'absolute',top:0,left:0,right:0,height:108,zIndex:2,
        borderBottom:`3px solid ${INK}`,display:'flex',alignItems:'flex-end',
        padding:'0 80px 8px',justifyContent:'space-between',
        opacity:interpolate(frame,[0,16],[0,1],{extrapolateRight:'clamp'})}}>
        <div style={{fontFamily:SERIF,fontSize:24,fontWeight:700,color:INK,letterSpacing:2}}>
          THE CHRONICLE
        </div>
        <div style={{fontFamily:MONO,fontSize:12,color:SEPIA_MID}}>
          {kicker.toUpperCase()}
        </div>
      </div>

      {/* Scrolling content */}
      <div style={{
        position:'absolute',top:110,left:100,right:100,
        transform:`translateY(${scrollY}px)`,
      }}>
        <div style={{fontFamily:SERIF,fontSize:56,color:INK,lineHeight:1.12,marginBottom:24,marginTop:32}}>
          {chapter.title}
        </div>
        <ThickRule accent={accent} />
        <div style={{fontFamily:SANS,fontSize:20,color:SEPIA_MID,lineHeight:1.85,margin:'24px 0'}}>{summary}</div>

        {lines.map((line,i)=>(
          <div key={i} style={{
            fontFamily:i===0?SERIF:SANS,
            fontSize:i===0?26:20,
            color:INK,lineHeight:1.85,
            fontStyle:i===0?'italic':'normal',
            padding:'16px 0',borderBottom:`1px solid ${RULE_CLR}`,
          }}>
            {i===0 && <span style={{fontFamily:SERIF,fontSize:60,color:accent,float:'left',lineHeight:0.7,marginRight:10,marginTop:10}}>{line.charAt(0)}</span>}
            {i===0?line.slice(1):line}
          </div>
        ))}

        {/* Footer */}
        <div style={{marginTop:40,textAlign:'center',fontFamily:MONO,fontSize:12,color:SEPIA_MID,letterSpacing:3}}>
          — {title.toUpperCase()} —
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Main export ───────────────────────────────────────────────────
export const HistoryTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'document':   return <DocumentScene  {...props} />;
    case 'archive':    return <ArchiveScene   {...props} />;
    case 'map':        return <MapScene       {...props} />;
    case 'chronicle':  return <ChronicleScene {...props} />;
    case 'epoch':
    default:           return <EpochScene     {...props} />;
  }
};
