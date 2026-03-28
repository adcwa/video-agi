/**
 * DramaTemplate.tsx — 情景剧情场景模板
 *
 * 纯 React + SVG 角色系统，与 Remotion 帧渲染完全同步。
 *
 * 设计理念：
 *  • 多角色编排 — 支持最多 4 个角色同场，每角色独立动作时间轴
 *  • 动作系统 — idle / talk / gesture / shocked / happy / sad / angry / bow / wave / think
 *  • 对白气泡 — 普通对话泡、思考泡、叫喊泡，带打字机动效
 *  • 舞台场景 — 客厅/办公室/户外/古风/科技感 5 种背景
 *  • 情绪粒子 — 心形/汗珠/星星/问号等情绪特效
 *  • 剧情推进 — 每个 Chapter 是一幕，支持镜头切换动效
 *
 * Variants（章节变体）:
 *   dialogue   — 双人对话（左右站位）
 *   monologue  — 单人独白（居中，旁白框）
 *   ensemble   — 多人群戏（3-4人）
 *   reaction   — 反应镜头（大特写情绪）
 *   transition — 场景转换过场（淡入淡出+场景说明卡）
 *   ending     — 剧终幕布落下
 *
 * Chapter 数据约定（在 narration-script.json 里填写）：
 * {
 *   variant: "dialogue",
 *   kicker: "第一幕 · 相遇",
 *   title: "这就是命运吗",
 *   summary: "两人第一次相遇的场景说明",
 *   accent: "#E63946",
 *   bullets: ["对白一内容", "对白二内容", "旁白说明"],
 *   cards: [
 *     { title: "left",   value: "角色A", detail: "talk:对白台词" },
 *     { title: "right",  value: "角色B", detail: "gesture:好的好的" },
 *     { title: "scene",  value: "office", detail: "" }
 *   ]
 * }
 *
 * cards 约定：
 *  - title: 舞台位置 — left / right / center / far-left / far-right
 *  - value: 角色名
 *  - detail: "动作:台词" — 动作可选 idle/talk/gesture/shocked/happy/sad/angry/bow/wave/think
 *
 * cards 中 title="scene" 的 value 指定背景：
 *   living-room / office / outdoor / ancient / tech / street / classroom / cafe
 */

import React from 'react';
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type {TemplateSceneProps} from './index';

// ── 字体 ──────────────────────────────────────────────────────────
const SANS = `-apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif`;
const SERIF = `"Georgia", "Noto Serif SC", "Source Han Serif SC", serif`;

// ── 调色板 ────────────────────────────────────────────────────────
const SKIN   = '#FFDBB4';
const SKIN_D = '#F0B88A';
const HAIR_B = '#2C1810';   // 黑发
const HAIR_G = '#C8A96E';   // 金发
const HAIR_R = '#8B2635';   // 红发
const SHIRT_B = '#2563EB';
const SHIRT_R = '#DC2626';
const SHIRT_G = '#16A34A';
const SHIRT_P = '#7C3AED';
const SHIRT_W = '#F8FAFC';
const PANTS_D = '#1E293B';
const PANTS_G = '#6B7280';

// 角色颜色预设（按角色名hash选）
const CHAR_PALETTES = [
  {hair: HAIR_B, shirt: SHIRT_B, pants: PANTS_D, skirt: false},
  {hair: HAIR_R, shirt: SHIRT_R, pants: PANTS_G, skirt: true},
  {hair: HAIR_G, shirt: SHIRT_G, pants: PANTS_D, skirt: false},
  {hair: HAIR_B, shirt: SHIRT_P, pants: PANTS_G, skirt: true},
];

function charHash(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) & 0xff;
  return h % CHAR_PALETTES.length;
}

// ── 场景背景 ──────────────────────────────────────────────────────
const SCENES: Record<string, {bg: string; floor: string; wall: string; deco: React.ReactNode}> = {
  'living-room': {
    bg: 'linear-gradient(180deg, #FFF8EE 0%, #FFE8CC 100%)',
    floor: '#D4A373',
    wall: '#FFF8EE',
    deco: (
      <>
        {/* 沙发 */}
        <rect x="200" y="680" width="400" height="120" rx="30" fill="#C9A87C" />
        <rect x="200" y="680" width="400" height="40" rx="20" fill="#B8926A" />
        <rect x="190" y="700" width="50" height="100" rx="20" fill="#B8926A" />
        <rect x="560" y="700" width="50" height="100" rx="20" fill="#B8926A" />
        {/* 窗户 */}
        <rect x="1400" y="80" width="300" height="400" rx="10" fill="#AEE6F8" stroke="#8B6914" strokeWidth="8" />
        <line x1="1550" y1="80" x2="1550" y2="480" stroke="#8B6914" strokeWidth="4" />
        <line x1="1400" y1="280" x2="1700" y2="280" stroke="#8B6914" strokeWidth="4" />
        {/* 植物 */}
        <ellipse cx="1750" cy="720" rx="60" ry="80" fill="#22C55E" />
        <ellipse cx="1720" cy="680" rx="40" ry="60" fill="#16A34A" />
        <rect x="1730" y="780" width="40" height="60" fill="#92400E" />
      </>
    ),
  },
  'office': {
    bg: 'linear-gradient(180deg, #EFF6FF 0%, #DBEAFE 100%)',
    floor: '#94A3B8',
    wall: '#EFF6FF',
    deco: (
      <>
        {/* 办公桌 */}
        <rect x="600" y="720" width="700" height="20" rx="5" fill="#475569" />
        <rect x="630" y="740" width="20" height="120" fill="#334155" />
        <rect x="1250" y="740" width="20" height="120" fill="#334155" />
        {/* 电脑 */}
        <rect x="800" y="620" width="280" height="100" rx="8" fill="#1E293B" />
        <rect x="810" y="630" width="260" height="80" fill="#334155" />
        <rect x="920" y="720" width="60" height="10" fill="#475569" />
        {/* 窗户-百叶窗 */}
        {Array.from({length: 8}).map((_, i) => (
          <rect key={i} x="100" y={80 + i * 50} width="250" height="8" rx="3" fill="#CBD5E1" opacity="0.7" />
        ))}
        {/* 书架 */}
        <rect x="1550" y="100" width="280" height="600" fill="#92400E" opacity="0.8" />
        {[0,1,2,3,4].map(row => [0,1,2,3].map(col => (
          <rect key={`${row}-${col}`}
            x={1570 + col * 60} y={130 + row * 110}
            width={45} height={90} rx="4"
            fill={['#EF4444','#3B82F6','#22C55E','#F59E0B','#8B5CF6'][Math.abs(row*4+col) % 5]}
          />
        )))}
      </>
    ),
  },
  'outdoor': {
    bg: 'linear-gradient(180deg, #BAE6FD 0%, #7DD3FC 40%, #86EFAC 40%, #A3E635 100%)',
    floor: '#65A30D',
    wall: '#BAE6FD',
    deco: (
      <>
        {/* 云 */}
        <ellipse cx="400" cy="150" rx="120" ry="60" fill="white" opacity="0.9" />
        <ellipse cx="460" cy="120" rx="100" ry="55" fill="white" opacity="0.9" />
        <ellipse cx="1300" cy="200" rx="150" ry="70" fill="white" opacity="0.85" />
        <ellipse cx="1380" cy="160" rx="120" ry="60" fill="white" opacity="0.85" />
        {/* 太阳 */}
        <circle cx="1700" cy="130" r="80" fill="#FCD34D" />
        {/* 树 */}
        <rect x="120" y="500" width="30" height="280" fill="#92400E" />
        <ellipse cx="135" cy="450" rx="90" ry="100" fill="#16A34A" />
        <ellipse cx="160" cy="410" rx="70" ry="80" fill="#22C55E" />
        {/* 花 */}
        {[300,500,700,900,1100,1300,1500,1700].map((x, i) => (
          <g key={i}>
            <circle cx={x} cy={840} r={10} fill={['#EC4899','#F59E0B','#8B5CF6','#EF4444'][i%4]} />
            <rect x={x-2} y={840} width={4} height={30} fill="#16A34A" />
          </g>
        ))}
      </>
    ),
  },
  'ancient': {
    bg: 'linear-gradient(180deg, #FEF3C7 0%, #FDE68A 100%)',
    floor: '#92400E',
    wall: '#FEF3C7',
    deco: (
      <>
        {/* 柱子 */}
        <rect x="100" y="80" width="60" height="800" fill="#C2410C" rx="5" />
        <rect x="1760" y="80" width="60" height="800" fill="#C2410C" rx="5" />
        {/* 横梁 */}
        <rect x="60" y="60" width="1800" height="40" fill="#C2410C" rx="5" />
        {/* 花纹 */}
        {Array.from({length: 10}).map((_, i) => (
          <circle key={i} cx={200 + i * 160} cy={80} r={20} fill="#F59E0B" />
        ))}
        {/* 灯笼 */}
        {[400, 960, 1520].map((x, i) => (
          <g key={i}>
            <ellipse cx={x} cy={200} rx={40} ry={60} fill="#EF4444" />
            <rect x={x-3} y={140} width={6} height={20} fill="#92400E" />
            <line x1={x} y1={260} x2={x} y2={300} stroke="#92400E" strokeWidth={3} />
          </g>
        ))}
        {/* 屏风 */}
        <rect x="1400" y="100" width="300" height="600" fill="#D97706" rx="5" />
        <rect x="1410" y="110" width="280" height="580" fill="#F59E0B" rx="3" />
        {/* 梅花图案 */}
        <circle cx="1550" cy="300" r="40" fill="#EF4444" opacity="0.6" />
        <circle cx="1510" cy="340" r="30" fill="#EF4444" opacity="0.5" />
        <circle cx="1590" cy="340" r="30" fill="#EF4444" opacity="0.5" />
      </>
    ),
  },
  'tech': {
    bg: 'linear-gradient(180deg, #020617 0%, #0F172A 100%)',
    floor: '#1E293B',
    wall: '#020617',
    deco: (
      <>
        {/* 网格线 */}
        {Array.from({length: 20}).map((_, i) => (
          <line key={`h${i}`} x1="0" y1={i * 60} x2="1920" y2={i * 60} stroke="#1E40AF" strokeWidth="1" opacity="0.3" />
        ))}
        {Array.from({length: 33}).map((_, i) => (
          <line key={`v${i}`} x1={i * 60} y1="0" x2={i * 60} y2="1080" stroke="#1E40AF" strokeWidth="1" opacity="0.3" />
        ))}
        {/* 数据流 */}
        {['01001', '10110', '00101', '11010', '01110'].map((txt, i) => (
          <text key={i} x={100 + i * 350} y={200 + i * 80} fontSize="20"
            fill="#22D3EE" opacity="0.3" fontFamily="monospace">{txt}</text>
        ))}
        {/* 圆形UI元素 */}
        <circle cx="200" cy="300" r="100" fill="none" stroke="#3B82F6" strokeWidth="2" opacity="0.6" />
        <circle cx="200" cy="300" r="70" fill="none" stroke="#06B6D4" strokeWidth="1" opacity="0.4" />
        <circle cx="1700" cy="600" r="150" fill="none" stroke="#8B5CF6" strokeWidth="2" opacity="0.5" />
        {/* 全息屏幕 */}
        <rect x="1300" y="100" width="500" height="350" rx="10" fill="#0F172A" stroke="#3B82F6" strokeWidth="2" opacity="0.8" />
        {[0,1,2,3,4].map(i => (
          <rect key={i} x="1320" y={130 + i * 55} width={200 + Math.sin(i) * 100} height="25" rx="4" fill="#1E40AF" opacity="0.6" />
        ))}
      </>
    ),
  },
  'street': {
    bg: 'linear-gradient(180deg, #93C5FD 0%, #BFDBFE 60%, #CBD5E1 60%, #94A3B8 100%)',
    floor: '#64748B',
    wall: '#93C5FD',
    deco: (
      <>
        {/* 建筑 */}
        <rect x="0" y="100" width="200" height="700" fill="#94A3B8" />
        <rect x="1720" y="150" width="200" height="650" fill="#94A3B8" />
        {/* 窗户 */}
        {[0,1,2,3].map(row => [0,1].map(col => (
          <rect key={`${row}-${col}`} x={20 + col * 90} y={150 + row * 120}
            width="70" height="80" rx="5" fill="#FEF9C3" opacity="0.8" />
        )))}
        {/* 路灯 */}
        <rect x="500" y="400" width="15" height="400" fill="#374151" />
        <ellipse cx="508" cy="390" rx="60" ry="25" fill="#374151" />
        <circle cx="508" cy="400" r="20" fill="#FCD34D" opacity="0.9" />
        <rect x="1400" y="400" width="15" height="400" fill="#374151" />
        <circle cx="1408" cy="400" r="20" fill="#FCD34D" opacity="0.9" />
        {/* 斑马线 */}
        {Array.from({length: 8}).map((_, i) => (
          <rect key={i} x={700 + i * 65} y={860} width="50" height="80" fill="white" opacity="0.7" />
        ))}
      </>
    ),
  },
  'classroom': {
    bg: 'linear-gradient(180deg, #FEF9C3 0%, #FEF08A 100%)',
    floor: '#D97706',
    wall: '#FEF9C3',
    deco: (
      <>
        {/* 黑板 */}
        <rect x="300" y="80" width="1320" height="450" rx="10" fill="#166534" />
        <rect x="320" y="100" width="1280" height="410" rx="5" fill="#15803D" />
        {/* 黑板内容 */}
        <text x="600" y="260" fontSize="64" fill="white" fontFamily="serif" opacity="0.7">知识改变命运</text>
        <line x1="400" y1="350" x2="1500" y2="350" stroke="white" strokeWidth="2" opacity="0.4" />
        {/* 讲台 */}
        <rect x="750" y="540" width="420" height="30" fill="#92400E" />
        <rect x="750" y="570" width="420" height="150" fill="#A16207" />
        {/* 课桌 */}
        {[0,1,2].map(col => (
          <g key={col}>
            <rect x={100 + col * 650} y={750} width="300" height="20" fill="#78716C" />
            <rect x={120 + col * 650} y={770} width="20" height="100" fill="#57534E" />
            <rect x={360 + col * 650} y={770} width="20" height="100" fill="#57534E" />
          </g>
        ))}
      </>
    ),
  },
  'cafe': {
    bg: 'linear-gradient(180deg, #FEF3C7 0%, #FDE68A 100%)',
    floor: '#92400E',
    wall: '#FEF3C7',
    deco: (
      <>
        {/* 吧台 */}
        <rect x="1200" y="550" width="620" height="30" rx="5" fill="#7C3AED" />
        <rect x="1200" y="580" width="620" height="300" fill="#6D28D9" />
        {/* 咖啡机 */}
        <rect x="1520" y="430" width="120" height="120" rx="10" fill="#1F2937" />
        <circle cx="1580" cy="470" r="25" fill="#374151" />
        <rect x="1550" y="510" width="60" height="15" fill="#374151" />
        {/* 菜单板 */}
        <rect x="1230" y="250" width="200" height="280" rx="8" fill="#1F2937" />
        <text x="1250" y="295" fontSize="20" fill="white" fontFamily="sans-serif">Today's Menu</text>
        {['拿铁 ¥28','美式 ¥22','卡布 ¥30','抹茶 ¥32'].map((item, i) => (
          <text key={i} x="1245" y={330 + i * 45} fontSize="18" fill="#D1D5DB" fontFamily="sans-serif">{item}</text>
        ))}
        {/* 桌子 */}
        {[300, 700].map((x, i) => (
          <g key={i}>
            <ellipse cx={x + 100} cy={720} rx={120} ry={30} fill="#92400E" />
            <rect x={x + 90} y={720} width={20} height={150} fill="#78350F" />
          </g>
        ))}
        {/* 植物装饰 */}
        <ellipse cx="150" cy="600" rx="60" ry="80" fill="#22C55E" />
        <rect x="125" y="660" width="50" height="60" fill="#78350F" />
      </>
    ),
  },
};

// ── 角色 SVG 系统 ─────────────────────────────────────────────────
type Action = 'idle' | 'talk' | 'gesture' | 'shocked' | 'happy' | 'sad' | 'angry' | 'bow' | 'wave' | 'think';
type CharPalette = {hair: string; shirt: string; pants: string; skirt: boolean};

interface CharacterProps {
  name: string;
  action: Action;
  flip?: boolean;        // 镜像（朝向另一侧）
  scale?: number;        // 角色大小倍数 (default 1)
  palette: CharPalette;
  frame: number;
  fps: number;
  delay?: number;
}

// 身体各部分动画参数
function getActionParams(action: Action, frame: number, fps: number, delay: number = 0) {
  const f = Math.max(0, frame - delay);
  const t = f / fps;    // 秒数，用于周期性动画
  const boom = spring({frame: f, fps, config: {damping: 12, stiffness: 200}});

  const idle = {
    bodyY: Math.sin(t * 1.2) * 4,
    headTilt: Math.sin(t * 0.8) * 2,
    armLAngle: -15 + Math.sin(t * 1.5) * 3,
    armRAngle:  15 + Math.sin(t * 1.5 + 1) * 3,
    legLAngle: 0, legRAngle: 0,
    mouthOpen: 0,
    eyeScale: 1,
    blinkVal: Math.floor(t * 4) % 12 === 0 ? 0.15 : 1,  // 眨眼
    emoticonScale: 0,
    bodyScale: 1,
    jumpY: 0,
  };

  switch (action) {
    case 'talk':
      return {...idle,
        headTilt: Math.sin(t * 3) * 3,
        mouthOpen: Math.abs(Math.sin(t * 8)) * 0.6 + 0.2,
        armLAngle: -20 + Math.sin(t * 2) * 8,
      };
    case 'gesture':
      return {...idle,
        armRAngle: -60 + Math.sin(t * 2) * 20,
        headTilt: Math.sin(t * 1.5) * 5,
        mouthOpen: 0.3,
      };
    case 'shocked':
      return {...idle,
        headTilt: 0,
        eyeScale: 1.5,
        mouthOpen: 0.8,
        bodyY: -interpolate(boom, [0, 1], [0, 8]),
        armLAngle: -90,
        armRAngle: 90,
      };
    case 'happy':
      return {...idle,
        jumpY: -Math.abs(Math.sin(t * 4)) * 20,
        headTilt: Math.sin(t * 4) * 8,
        mouthOpen: 0.7,
        eyeScale: 0.8,
        armLAngle: -120,
        armRAngle: 120,
      };
    case 'sad':
      return {...idle,
        headTilt: 15,
        bodyY: 10,
        mouthOpen: 0,
        eyeScale: 0.9,
        armLAngle: 30,
        armRAngle: -30,
      };
    case 'angry':
      return {...idle,
        headTilt: Math.sin(t * 10) * 4,
        mouthOpen: 0.5,
        eyeScale: 0.7,
        armLAngle: -30,
        armRAngle: 30,
        bodyY: Math.sin(t * 8) * 3,
      };
    case 'bow':
      return {...idle,
        bodyY: 20,
        headTilt: 45,
        armLAngle: 60,
        armRAngle: -60,
        mouthOpen: 0.2,
      };
    case 'wave':
      return {...idle,
        armRAngle: -80 + Math.sin(t * 6) * 25,
        headTilt: Math.sin(t * 2) * 3,
        mouthOpen: 0.5,
      };
    case 'think':
      return {...idle,
        headTilt: -8,
        armRAngle: -40,
        mouthOpen: 0.1,
        eyeScale: 1.1,
        bodyY: Math.sin(t * 0.5) * 2,
      };
    default:
      return idle;
  }
}

const Character: React.FC<CharacterProps> = ({name, action, flip = false, scale = 1, palette, frame, fps, delay = 0}) => {
  const p = getActionParams(action, frame, fps, delay);
  const {hair, shirt, pants, skirt} = palette;

  const W = 200 * scale;
  const H = 500 * scale;

  return (
    <svg
      width={W} height={H}
      viewBox="0 0 200 500"
      style={{
        transform: `${flip ? 'scaleX(-1)' : ''} translateY(${p.bodyY + p.jumpY}px)`,
        transformOrigin: 'center bottom',
        overflow: 'visible',
      }}
    >
      {/* 阴影 */}
      <ellipse cx="100" cy="495" rx={50 * scale} ry={8 * scale} fill="rgba(0,0,0,0.15)" />

      {/* ── 腿 ── */}
      <g transform={`rotate(${p.legLAngle}, 80, 340)`}>
        <rect x="65" y="340" width="30" height="120" rx="12" fill={pants} />
        {/* 鞋 */}
        <ellipse cx="80" cy="465" rx="22" ry="10" fill="#1E293B" />
      </g>
      <g transform={`rotate(${p.legRAngle}, 120, 340)`}>
        <rect x="105" y="340" width="30" height="120" rx="12" fill={pants} />
        <ellipse cx="120" cy="465" rx="22" ry="10" fill="#1E293B" />
      </g>

      {/* ── 裙子 / 腰部 ── */}
      {skirt ? (
        <path d="M 55 280 Q 50 360 40 400 L 160 400 Q 150 360 145 280 Z" fill={shirt} opacity="0.85" />
      ) : null}

      {/* ── 身体 ── */}
      <rect x="55" y="200" width="90" height="150"
        rx="20" fill={shirt}
        style={{filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'}}
      />
      {/* 衣领 */}
      <path d="M 85 200 L 100 230 L 115 200" fill={SKIN} opacity="0.7" />

      {/* ── 左臂 ── */}
      <g transform={`rotate(${p.armLAngle}, 55, 215)`}>
        <rect x="25" y="215" width="30" height="90" rx="14" fill={shirt} />
        {/* 手 */}
        <circle cx="40" cy="312" r="16" fill={SKIN} />
      </g>

      {/* ── 右臂 ── */}
      <g transform={`rotate(${p.armRAngle}, 145, 215)`}>
        <rect x="145" y="215" width="30" height="90" rx="14" fill={shirt} />
        <circle cx="160" cy="312" r="16" fill={SKIN} />
      </g>

      {/* ── 颈部 ── */}
      <rect x="88" y="168" width="24" height="38" rx="10" fill={SKIN} />

      {/* ── 头部 ── */}
      <g transform={`rotate(${p.headTilt}, 100, 140)`}>
        {/* 头 */}
        <ellipse cx="100" cy="120" rx="58" ry="65" fill={SKIN}
          style={{filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.15))'}}
        />
        {/* 腮红 */}
        <ellipse cx="60" cy="135" rx="14" ry="9" fill="#FFAAAA" opacity="0.4" />
        <ellipse cx="140" cy="135" rx="14" ry="9" fill="#FFAAAA" opacity="0.4" />
        {/* 眼睛 */}
        <g transform={`scale(1, ${p.blinkVal}) translate(0, ${(1 - p.blinkVal) * 110})`}>
          <ellipse cx="78" cy="110" rx={12 * p.eyeScale} ry={14 * p.eyeScale} fill="white" />
          <ellipse cx="122" cy="110" rx={12 * p.eyeScale} ry={14 * p.eyeScale} fill="white" />
          <ellipse cx="80" cy="112" rx={8 * p.eyeScale} ry={10 * p.eyeScale} fill="#1E293B" />
          <ellipse cx="124" cy="112" rx={8 * p.eyeScale} ry={10 * p.eyeScale} fill="#1E293B" />
          {/* 高光 */}
          <circle cx="84" cy="108" r={3} fill="white" />
          <circle cx="128" cy="108" r={3} fill="white" />
        </g>
        {/* 嘴 */}
        <path
          d={p.mouthOpen > 0.3
            ? `M ${88} ${145} Q ${100} ${145 + p.mouthOpen * 30} ${112} ${145}`
            : `M ${88} ${143} Q ${100} ${147} ${112} ${143}`}
          stroke="#C2410C" strokeWidth="2.5" fill={p.mouthOpen > 0.5 ? '#991B1B' : 'none'}
          strokeLinecap="round"
        />
        {/* 鼻子 */}
        <ellipse cx="100" cy="130" rx="6" ry="4" fill={SKIN_D} />
        {/* 眉毛 — 根据情绪变化 */}
        {action === 'angry' ? (
          <>
            <line x1="66" y1="95" x2="90" y2="100" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
            <line x1="110" y1="100" x2="134" y2="95" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          </>
        ) : action === 'sad' ? (
          <>
            <line x1="66" y1="100" x2="90" y2="95" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
            <line x1="110" y1="95" x2="134" y2="100" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            <line x1="66" y1="97" x2="90" y2="97" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
            <line x1="110" y1="97" x2="134" y2="97" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
        {/* 头发 */}
        <ellipse cx="100" cy="70" rx="62" ry="38" fill={hair} />
        <ellipse cx="100" cy="62" rx="54" ry="30" fill={hair} />
        {/* 刘海 */}
        <path d={`M 44 80 Q 50 50 70 62 Q 80 48 100 55 Q 120 48 130 62 Q 150 50 156 80`}
          fill={hair} />
        {/* 名字标签 */}
        <text x="100" y="175" textAnchor="middle" fontSize="14"
          fontFamily={SANS} fill="#1E293B" fontWeight="600">{name}</text>
      </g>
    </svg>
  );
};

// ── 情绪粒子 ─────────────────────────────────────────────────────
type EmoticonType = '❤' | '💦' | '⭐' | '❓' | '‼' | '💢' | '✨' | '💤';

const EmoticonBurst: React.FC<{type: EmoticonType; frame: number; fps: number}> = ({type, frame, fps}) => {
  const sp = spring({frame, fps, config: {damping: 10, stiffness: 300}});
  const scale = interpolate(sp, [0, 1], [0, 1.4], {extrapolateRight: 'clamp'});
  const opacity = interpolate(frame, [0, 10, 40, 60], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const dy = interpolate(frame, [0, 60], [0, -40], {extrapolateRight: 'clamp'});

  return (
    <div style={{
      position: 'absolute', fontSize: 48,
      transform: `scale(${scale}) translateY(${dy}px)`,
      opacity,
      filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.3))',
      userSelect: 'none',
    }}>
      {type}
    </div>
  );
};

// ── 对话气泡 ─────────────────────────────────────────────────────
type BubbleStyle = 'normal' | 'think' | 'shout' | 'narrate';

interface DialogueBubbleProps {
  text: string;
  style: BubbleStyle;
  facing: 'left' | 'right';   // 气泡指向方向
  frame: number;
  fps: number;
  delay?: number;
  accent: string;
}

const DialogueBubble: React.FC<DialogueBubbleProps> = ({text, style, facing, frame, fps, delay = 0, accent}) => {
  const f = Math.max(0, frame - delay);
  const sp = spring({frame: f, fps, config: {damping: 20, stiffness: 200}});
  const scale = interpolate(sp, [0, 1], [0.7, 1], {extrapolateRight: 'clamp'});
  const opacity = interpolate(f, [0, 8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  // 打字机效果 — 按帧显示字符数
  const charCount = Math.floor(interpolate(f, [0, Math.max(1, text.length * 2)], [0, text.length], {extrapolateRight: 'clamp'}));
  const displayText = text.slice(0, charCount);

  const bgColor = style === 'narrate' ? '#1E293B'
                : style === 'shout'   ? accent
                : '#FFFFFF';
  const textColor = style === 'narrate' || style === 'shout' ? '#FFFFFF' : '#1E293B';
  const border = style === 'think' ? `3px dashed ${accent}` : `3px solid ${accent}`;
  const maxW = style === 'narrate' ? 800 : 400;

  return (
    <div style={{
      background: bgColor,
      border,
      borderRadius: style === 'shout' ? '8px' : '20px',
      padding: style === 'narrate' ? '16px 28px' : '14px 22px',
      maxWidth: maxW,
      fontSize: style === 'narrate' ? 26 : 28,
      fontFamily: SANS,
      fontWeight: style === 'narrate' ? 400 : 600,
      color: textColor,
      lineHeight: 1.55,
      transform: `scale(${scale})`,
      transformOrigin: facing === 'left' ? 'bottom left' : 'bottom right',
      opacity,
      position: 'relative',
      boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
      fontStyle: style === 'narrate' ? 'italic' : 'normal',
    }}>
      {displayText}
      {/* 气泡尾巴 */}
      {style !== 'narrate' && (
        <div style={{
          position: 'absolute',
          bottom: -16,
          ...(facing === 'left' ? {left: 28} : {right: 28}),
          width: 0, height: 0,
          borderLeft: '14px solid transparent',
          borderRight: '14px solid transparent',
          borderTop: `16px solid ${style === 'shout' ? accent : bgColor}`,
        }} />
      )}
      {/* 思考泡额外的小圆 */}
      {style === 'think' && (
        <>
          <div style={{position:'absolute', bottom:-20, left: facing==='left'?20:undefined, right: facing==='right'?20:undefined,
            width:10, height:10, borderRadius:'50%', background: bgColor, border:`2px solid ${accent}`}} />
          <div style={{position:'absolute', bottom:-32, left: facing==='left'?30:undefined, right: facing==='right'?30:undefined,
            width:6, height:6, borderRadius:'50%', background: bgColor, border:`2px solid ${accent}`}} />
        </>
      )}
    </div>
  );
};

// ── 舞台场景组件 ──────────────────────────────────────────────────
const Stage: React.FC<{sceneName: string; accent: string}> = ({sceneName, accent}) => {
  const scene = SCENES[sceneName] ?? SCENES['office'];
  return (
    <AbsoluteFill>
      {/* 背景渐变 */}
      <div style={{position:'absolute', inset:0, background: scene.bg}} />
      {/* SVG 装饰元素 */}
      <svg style={{position:'absolute', inset:0, width:'100%', height:'100%'}} viewBox="0 0 1920 1080">
        {scene.deco}
      </svg>
      {/* 地板 */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 180,
        background: scene.floor,
        boxShadow: '0 -8px 40px rgba(0,0,0,0.2)',
      }} />
      {/* 地板光泽 */}
      <div style={{
        position: 'absolute', bottom: 140, left: 0, right: 0, height: 40,
        background: 'linear-gradient(to bottom, rgba(255,255,255,0.08), transparent)',
      }} />
    </AbsoluteFill>
  );
};

// ── 场景切换过渡 ──────────────────────────────────────────────────
const SceneTransitionOverlay: React.FC<{frame: number; fps: number; accent: string; label: string}> = ({frame, fps, accent, label}) => {
  const IN_DUR = 8;
  const HOLD = 20;
  const OUT_DUR = 8;
  const totalFrames = IN_DUR + HOLD + OUT_DUR;

  const opacity = frame < IN_DUR
    ? interpolate(frame, [0, IN_DUR], [0, 1])
    : frame < IN_DUR + HOLD
      ? 1
      : interpolate(frame, [IN_DUR + HOLD, totalFrames], [1, 0]);

  if (frame > totalFrames) return null;

  return (
    <div style={{
      position:'absolute', inset:0,
      background: `linear-gradient(135deg, ${accent}ee, #000000cc)`,
      opacity,
      display:'flex', alignItems:'center', justifyContent:'center',
      zIndex: 50,
    }}>
      <div style={{
        fontFamily: SERIF, fontSize: 56, color: 'white',
        textAlign: 'center', letterSpacing: 4,
        textShadow: `0 2px 20px ${accent}`,
      }}>
        {label}
      </div>
    </div>
  );
};

// ── 角色位置映射 ─────────────────────────────────────────────────
const POSITION_X: Record<string, number> = {
  'far-left':  180,
  'left':      420,
  'center':    820,
  'right':    1300,
  'far-right': 1620,
};

// 解析 detail 字段 "action:台词文字"
function parseDetail(detail: string = ''): {action: Action; dialogue: string} {
  const colonIdx = detail.indexOf(':');
  if (colonIdx === -1) return {action: 'idle', dialogue: detail};
  const rawAction = detail.slice(0, colonIdx).trim().toLowerCase() as Action;
  const validActions: Action[] = ['idle','talk','gesture','shocked','happy','sad','angry','bow','wave','think'];
  const action = validActions.includes(rawAction) ? rawAction : 'idle';
  const dialogue = detail.slice(colonIdx + 1).trim();
  return {action, dialogue};
}

// ── 对白气泡布局辅助 ─────────────────────────────────────────────
function getBubbleFacing(posKey: string): 'left' | 'right' {
  if (['far-right', 'right'].includes(posKey)) return 'right';
  return 'left';
}

function getBubbleStyle(action: Action): BubbleStyle {
  if (action === 'think') return 'think';
  if (action === 'shocked' || action === 'angry') return 'shout';
  return 'normal';
}

// ─────────────────────────────────────────────────────────────────
// 各变体场景
// ─────────────────────────────────────────────────────────────────

// ── 对话场景 ────────────────────────────────────────────────────
const DialogueScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, kicker, title, cards = [], bullets} = chapter;

  // 找场景设置
  const sceneCard = cards.find(c => c.title === 'scene');
  const sceneName = sceneCard?.value ?? 'office';

  // 角色卡
  const charCards = cards.filter(c => c.title !== 'scene');
  const introIn = spring({frame, fps, config:{damping:22, stiffness:80}});

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <Stage sceneName={sceneName} accent={accent} />

      {/* 场幕标题 */}
      <div style={{
        position:'absolute', top: 120, left:'50%', transform:'translateX(-50%)',
        background: `${accent}dd`, color:'white', padding:'8px 32px',
        borderRadius: 40, fontSize: 22, fontWeight: 700, letterSpacing: 2,
        opacity: interpolate(frame, [0, 15], [0, 1], {extrapolateRight:'clamp'}),
        whiteSpace: 'nowrap',
      }}>
        {kicker}
      </div>

      {/* 标题 */}
      <div style={{
        position:'absolute', top: 162, left:'50%',
        transform:`translateX(-50%) translateY(${interpolate(introIn,[0,1],[20,0])}px)`,
        fontSize: 40, fontWeight: 800, color:'#1E293B',
        textShadow:'0 2px 8px rgba(255,255,255,0.8)',
        opacity: interpolate(frame, [5, 20], [0, 1], {extrapolateRight:'clamp'}),
        whiteSpace:'nowrap',
      }}>
        {title}
      </div>

      {/* 角色渲染 */}
      {charCards.map((card, i) => {
        const pos = card.title;
        const name = card.value;
        const {action, dialogue} = parseDetail(card.detail);
        const x = POSITION_X[pos] ?? (300 + i * 500);
        const palette = CHAR_PALETTES[charHash(name)];
        const facing = getBubbleFacing(pos);
        const flipChar = facing === 'right';
        const charDelay = i * 8;
        const bubbleDelay = charDelay + 12;

        return (
          <div key={i} style={{
            position:'absolute',
            bottom: 180,
            left: x - 100,
            display:'flex', flexDirection:'column', alignItems:'center',
            opacity: interpolate(frame, [charDelay, charDelay + 15], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
            transform: `translateX(${interpolate(spring({frame: Math.max(0, frame - charDelay), fps}), [0,1], [flipChar ? 60 : -60, 0])}px)`,
          }}>
            {/* 对话气泡 */}
            {dialogue && (
              <div style={{
                position:'absolute',
                bottom: 490,
                ...(facing === 'left' ? {left: 80} : {right: 80}),
                zIndex: 10,
              }}>
                <DialogueBubble
                  text={dialogue}
                  style={getBubbleStyle(action)}
                  facing={facing}
                  frame={frame}
                  fps={fps}
                  delay={bubbleDelay}
                  accent={accent}
                />
              </div>
            )}

            {/* 情绪粒子 */}
            {(action === 'shocked' || action === 'happy') && (
              <div style={{position:'absolute', bottom: 500, left: facing==='left'? 180 : -40, zIndex: 15}}>
                <EmoticonBurst
                  type={action === 'shocked' ? '‼' : '⭐'}
                  frame={frame}
                  fps={fps}
                />
              </div>
            )}

            {/* 角色本体 */}
            <Character
              name={name}
              action={action}
              flip={flipChar}
              scale={1}
              palette={palette}
              frame={frame}
              fps={fps}
              delay={charDelay}
            />
          </div>
        );
      })}

      {/* 旁白字幕条 */}
      {bullets[0] && (
        <div style={{
          position:'absolute', bottom: 148, left:'5%', right:'5%',
          background:'rgba(0,0,0,0.65)', backdropFilter:'blur(8px)',
          borderLeft:`5px solid ${accent}`, borderRadius: 8,
          padding:'12px 24px', color:'white', fontSize: 26, lineHeight: 1.6,
          opacity: interpolate(frame, [20, 35], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
        }}>
          {bullets[0]}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── 独白场景 ────────────────────────────────────────────────────
const MonologueScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, kicker, title, summary, cards = [], bullets} = chapter;

  const sceneCard = cards.find(c => c.title === 'scene');
  const charCard  = cards.find(c => c.title !== 'scene');
  const sceneName = sceneCard?.value ?? 'cafe';
  const name = charCard?.value ?? '角色';
  const {action, dialogue} = parseDetail(charCard?.detail);
  const palette = CHAR_PALETTES[charHash(name)];

  const introSp = spring({frame, fps, config:{damping:24, stiffness:70}});

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <Stage sceneName={sceneName} accent={accent} />

      {/* 顶部信息 */}
      <div style={{
        position:'absolute', top: 120, left: 80, right: 80,
        display:'flex', justifyContent:'space-between', alignItems:'center',
        opacity: interpolate(frame, [0, 15], [0, 1], {extrapolateRight:'clamp'}),
      }}>
        <div style={{
          background:`${accent}cc`, color:'white', padding:'6px 24px',
          borderRadius: 30, fontSize: 20, fontWeight: 700, letterSpacing: 2,
        }}>{kicker}</div>
        <div style={{
          fontFamily: SERIF, fontSize: 36, fontWeight: 800, color:'#1E293B',
          textShadow:'0 2px 8px rgba(255,255,255,0.9)',
        }}>{title}</div>
      </div>

      {/* 居中角色 */}
      <div style={{
        position:'absolute', bottom: 180, left:'50%',
        transform:`translateX(-50%) translateY(${interpolate(introSp,[0,1],[40,0])}px)`,
        opacity: interpolate(frame, [0, 18], [0, 1], {extrapolateRight:'clamp'}),
        display:'flex', flexDirection:'column', alignItems:'center',
      }}>
        {/* 独白气泡（旁白风格，居上） */}
        {dialogue && (
          <div style={{marginBottom: 20, zIndex:10}}>
            <DialogueBubble
              text={dialogue}
              style={getBubbleStyle(action)}
              facing="left"
              frame={frame}
              fps={fps}
              delay={12}
              accent={accent}
            />
          </div>
        )}

        {/* 思考/激动特效 */}
        {action === 'think' && (
          <div style={{position:'absolute', top:-60, right:-20}}>
            <EmoticonBurst type="❓" frame={frame} fps={fps} />
          </div>
        )}

        <Character
          name={name} action={action} scale={1.15}
          palette={palette} frame={frame} fps={fps}
        />
      </div>

      {/* 旁白框 */}
      <div style={{
        position:'absolute', bottom: 148, left:'8%', right:'8%',
        opacity: interpolate(frame, [25, 40], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
      }}>
        <DialogueBubble
          text={summary}
          style="narrate"
          facing="left"
          frame={frame}
          fps={fps}
          delay={25}
          accent={accent}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── 群戏场景 ────────────────────────────────────────────────────
const EnsembleScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, kicker, title, cards = [], bullets} = chapter;

  const sceneCard = cards.find(c => c.title === 'scene');
  const charCards = cards.filter(c => c.title !== 'scene');
  const sceneName = sceneCard?.value ?? 'outdoor';

  // 自动分配位置（最多4人）
  const positions = ['far-left', 'left', 'right', 'far-right'];

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <Stage sceneName={sceneName} accent={accent} />

      {/* 标题条 */}
      <div style={{
        position:'absolute', top: 120, left:'50%', transform:'translateX(-50%)',
        background:'rgba(0,0,0,0.6)', backdropFilter:'blur(12px)',
        color:'white', padding:'10px 40px', borderRadius: 40,
        display:'flex', gap: 20, alignItems:'center',
        opacity: interpolate(frame, [0, 12], [0, 1], {extrapolateRight:'clamp'}),
      }}>
        <span style={{fontSize:20, color: accent, fontWeight:700}}>{kicker}</span>
        <span style={{width:1, height:24, background:'rgba(255,255,255,0.3)'}} />
        <span style={{fontSize:28, fontWeight:800}}>{title}</span>
      </div>

      {/* 群角色 */}
      {charCards.slice(0, 4).map((card, i) => {
        const posKey = card.title in POSITION_X ? card.title : positions[i];
        const x = POSITION_X[posKey] ?? (200 + i * 450);
        const name = card.value;
        const {action, dialogue} = parseDetail(card.detail);
        const palette = CHAR_PALETTES[charHash(name)];
        const facing = getBubbleFacing(posKey);
        const flipChar = facing === 'right';
        const delay = i * 10;

        return (
          <div key={i} style={{
            position:'absolute', bottom: 180, left: x - 100,
            display:'flex', flexDirection:'column', alignItems:'center',
            opacity: interpolate(frame, [delay, delay + 18], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
          }}>
            {dialogue && (
              <div style={{
                position:'absolute', bottom: 490,
                ...(facing==='left' ? {left:60} : {right:60}),
                zIndex: 10,
              }}>
                <DialogueBubble
                  text={dialogue} style={getBubbleStyle(action)}
                  facing={facing} frame={frame} fps={fps}
                  delay={delay + 15} accent={accent}
                />
              </div>
            )}
            <Character
              name={name} action={action} flip={flipChar}
              scale={0.85} palette={palette}
              frame={frame} fps={fps} delay={delay}
            />
          </div>
        );
      })}

      {/* 底部说明 */}
      {bullets[0] && (
        <div style={{
          position:'absolute', bottom: 148, left:'5%', right:'5%',
          background:`${accent}dd`, color:'white',
          borderRadius: 12, padding:'12px 28px', fontSize: 24, fontWeight: 600,
          textAlign:'center',
          opacity: interpolate(frame, [30, 45], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
        }}>
          {bullets[0]}
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── 反应镜头 ─────────────────────────────────────────────────────
const ReactionScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, kicker, title, cards = [], bullets, summary} = chapter;

  const charCard = cards.find(c => c.title !== 'scene');
  const name = charCard?.value ?? '角色';
  const {action, dialogue} = parseDetail(charCard?.detail);
  const palette = CHAR_PALETTES[charHash(name)];

  const zoomSp = spring({frame, fps, config:{damping:18, stiffness:60}});
  const scale = interpolate(zoomSp, [0, 1], [0.5, 1.4]);

  const emoticonMap: Record<Action, EmoticonType> = {
    shocked: '‼', happy: '⭐', sad: '💤', angry: '💢',
    think: '❓', gesture: '✨', talk: '❤',
    idle: '✨', bow: '✨', wave: '✨',
  };

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      {/* 大特写背景 — 极坐标光束 */}
      <div style={{
        position:'absolute', inset:0,
        background: `radial-gradient(ellipse at 50% 50%, ${accent}33 0%, #0a0a1a 100%)`,
      }} />
      {/* 射线条纹 */}
      <svg style={{position:'absolute',inset:0,width:'100%',height:'100%'}} viewBox="0 0 1920 1080">
        {Array.from({length: 24}).map((_,i) => {
          const angle = (i / 24) * Math.PI * 2;
          return <line key={i} x1={960} y1={540}
            x2={960 + Math.cos(angle) * 1200} y2={540 + Math.sin(angle) * 1200}
            stroke={accent} strokeWidth={i % 3 === 0 ? 3 : 1} opacity={0.15} />;
        })}
      </svg>

      {/* 大字反应词 */}
      <div style={{
        position:'absolute', top: 120, left:'50%', transform:'translateX(-50%)',
        fontSize: 72, fontWeight: 900, color: accent,
        textShadow:`0 0 40px ${accent}`,
        opacity: interpolate(frame, [0, 10], [0, 1], {extrapolateRight:'clamp'}),
        whiteSpace:'nowrap',
      }}>{title}</div>

      {/* 场次 */}
      <div style={{
        position:'absolute', top:118, right: 80,
        fontSize: 18, color:'rgba(255,255,255,0.5)', letterSpacing:3,
      }}>{kicker}</div>

      {/* 角色放大特写 */}
      <div style={{
        position:'absolute', bottom: 160, left:'50%',
        transform: `translateX(-50%) scale(${scale})`,
        transformOrigin: 'bottom center',
        zIndex: 5,
      }}>
        {/* 情绪粒子 */}
        <div style={{position:'absolute', top:-80, right:-40, zIndex:20}}>
          <EmoticonBurst type={emoticonMap[action] ?? '✨'} frame={frame} fps={fps} />
        </div>
        {action === 'shocked' && (
          <div style={{position:'absolute', top:-80, left:-40, zIndex:20}}>
            <EmoticonBurst type="💦" frame={frame} fps={fps} />
          </div>
        )}

        <Character
          name={name} action={action} scale={1.3}
          palette={palette} frame={frame} fps={fps}
        />
      </div>

      {/* 对白 */}
      {dialogue && (
        <div style={{
          position:'absolute', bottom: 148, left:'50%', transform:'translateX(-50%)',
          zIndex: 10,
        }}>
          <DialogueBubble
            text={dialogue} style={getBubbleStyle(action)}
            facing="left" frame={frame} fps={fps}
            delay={12} accent={accent}
          />
        </div>
      )}

      {/* 旁白说明 */}
      {summary && (
        <div style={{
          position:'absolute', bottom: 148, left:'5%', right:'5%',
          color:'rgba(255,255,255,0.7)', fontSize: 24, textAlign:'center',
          fontStyle:'italic', lineHeight: 1.7,
          opacity: interpolate(frame, [20, 35], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
        }}>{summary}</div>
      )}
    </AbsoluteFill>
  );
};

// ── 场景转换 ─────────────────────────────────────────────────────
const TransitionScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, kicker, title, summary} = chapter;

  const sp = spring({frame, fps, config:{damping:20, stiffness:80}});
  const lineW = interpolate(sp, [0, 1], [0, 600]);
  const textOp = interpolate(frame, [10, 30], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'});

  return (
    <AbsoluteFill>
      <div style={{
        position:'absolute', inset:0,
        background: `linear-gradient(135deg, #0a0a1a 0%, ${accent}22 50%, #0a0a1a 100%)`,
      }} />

      {/* 幕布效果 */}
      <div style={{position:'absolute', inset:0, display:'flex', flexDirection:'column'}}>
        <div style={{flex:1, background:'#0a0a1a', opacity:0.85}} />
        <div style={{height:4, background: accent}} />
        <div style={{flex:1, background:'#0a0a1a', opacity:0.85}} />
      </div>

      <div style={{
        position:'absolute', inset:0,
        display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
        gap: 24,
      }}>
        {/* 装饰线 */}
        <div style={{
          width: lineW, height: 2, background: accent,
          boxShadow: `0 0 20px ${accent}`,
        }} />

        <div style={{textAlign:'center', opacity: textOp}}>
          <div style={{
            fontFamily: SANS, fontSize: 18, color: accent,
            letterSpacing: 6, textTransform:'uppercase', marginBottom: 12,
          }}>{kicker}</div>
          <div style={{
            fontFamily: SERIF, fontSize: 64, fontWeight: 800, color:'white',
            textShadow:`0 0 40px ${accent}`,
            lineHeight: 1.2, marginBottom: 20,
          }}>{title}</div>
          {summary && (
            <div style={{
              fontFamily: SANS, fontSize: 26, color:'rgba(255,255,255,0.6)',
              maxWidth: 800, lineHeight: 1.7, fontStyle:'italic',
            }}>{summary}</div>
          )}
        </div>

        <div style={{
          width: lineW, height: 2, background: accent,
          boxShadow: `0 0 20px ${accent}`,
        }} />
      </div>
    </AbsoluteFill>
  );
};

// ── 剧终幕 ───────────────────────────────────────────────────────
const EndingScene: React.FC<TemplateSceneProps> = ({chapter}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const {accent, title, summary, bullets, cards = []} = chapter;

  // 幕布下落
  const curtainH = interpolate(
    spring({frame, fps, config:{damping:30, stiffness:50}}),
    [0, 1], [0, 540],
  );

  const charCards = cards.filter(c => c.title !== 'scene');
  const sceneCard = cards.find(c => c.title === 'scene');
  const sceneName = sceneCard?.value ?? 'living-room';

  const allBowDelay = 30;

  return (
    <AbsoluteFill style={{fontFamily: SANS}}>
      <Stage sceneName={sceneName} accent={accent} />

      {/* 谢幕站位 — 所有角色鞠躬 */}
      {charCards.slice(0, 4).map((card, i) => {
        const n = charCards.length;
        const spacing = 1600 / (n + 1);
        const x = 160 + spacing * (i + 1);
        const palette = CHAR_PALETTES[charHash(card.value)];

        return (
          <div key={i} style={{
            position:'absolute', bottom: 180, left: x - 100,
            opacity: interpolate(frame, [allBowDelay + i*8, allBowDelay + i*8 + 18], [0,1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
          }}>
            <Character
              name={card.value} action={frame > allBowDelay + i*8 + 10 ? 'bow' : 'idle'}
              scale={0.9} palette={palette} frame={frame} fps={fps} delay={allBowDelay + i * 8}
            />
          </div>
        );
      })}

      {/* 幕布 — 从上下两侧落下 */}
      <div style={{
        position:'absolute', top:0, left:0, right:0, height: curtainH,
        background: `linear-gradient(180deg, #0a0a1a, #1a0a24)`,
        borderBottom:`4px solid ${accent}`,
        zIndex: 20,
      }} />
      <div style={{
        position:'absolute', bottom:0, left:0, right:0, height: curtainH,
        background: `linear-gradient(0deg, #0a0a1a, #1a0a24)`,
        borderTop:`4px solid ${accent}`,
        zIndex: 20,
      }} />

      {/* 剧终文字 */}
      {curtainH > 200 && (
        <div style={{
          position:'absolute', inset:0, zIndex:30,
          display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
          gap:16,
        }}>
          <div style={{
            fontFamily: SERIF, fontSize: 80, fontWeight: 900,
            color: 'white', textShadow:`0 0 40px ${accent}`,
            opacity: interpolate(frame, [40, 55], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
          }}>
            {title || '剧 终'}
          </div>
          {summary && (
            <div style={{
              fontFamily: SANS, fontSize: 28, color:'rgba(255,255,255,0.65)',
              fontStyle:'italic', textAlign:'center', maxWidth: 700,
              opacity: interpolate(frame, [55, 70], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
            }}>{summary}</div>
          )}
          {/* 演职人员滚动 */}
          <div style={{
            marginTop: 24, fontSize: 20, color: accent, lineHeight: 2.2, textAlign:'center',
            opacity: interpolate(frame, [65, 80], [0, 1], {extrapolateLeft:'clamp', extrapolateRight:'clamp'}),
          }}>
            {bullets.map((b, i) => <div key={i}>{b}</div>)}
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ── 主导出 ────────────────────────────────────────────────────────
export const DramaTemplate: React.FC<TemplateSceneProps> = (props) => {
  const {variant} = props.chapter;
  switch (variant) {
    case 'monologue':   return <MonologueScene  {...props} />;
    case 'ensemble':    return <EnsembleScene   {...props} />;
    case 'reaction':    return <ReactionScene   {...props} />;
    case 'transition':  return <TransitionScene {...props} />;
    case 'ending':      return <EndingScene     {...props} />;
    case 'dialogue':
    default:            return <DialogueScene   {...props} />;
  }
};
