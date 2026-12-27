import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { CloudMoon, Sparkles, Sun, Sunrise, Sunset } from 'lucide-react';
import { TimeOfDay } from '../../types/planner';
import { getTimeOfDayPeriod } from '../../lib/dates';
import { AnimatedNumber } from './AnimatedNumber';

interface MountainHeroProps {
  greeting: string;
  name: string;
  dateLabel: string;
  tagline: string;
  completionPct: number;
  points: number;
  totalXp: number;
  level: number;
  levelTitle: string;
  children?: React.ReactNode;
}

interface PaletteSpec {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  sunCore: string;
  sunGlow: string;
  sunOpacity: number;
  isNight: boolean;
  mtn1: string;
  mtn2: string;
  mtn3: string;
  mtn4: string;
  mtn5: string;
  pineDark: string;
  pineLight: string;
  cloudFill: string;
  scrim: string;
  inkColor: string;
  subInkColor: string;
  pillBg: string;
  particleColor: string;
  particleKind: 'petal' | 'snow' | 'firefly';
}

const TIME_PALETTES: Record<TimeOfDay, PaletteSpec> = {
  morning: {
    skyTop: '#ffd9e3',
    skyMid: '#ffe6dc',
    skyLow: '#fff3d4',
    sunCore: '#fff9df',
    sunGlow: '#ffc9a6',
    sunOpacity: 0.96,
    isNight: false,
    mtn1: '#c8d6f0',
    mtn2: '#cdb9e4',
    mtn3: '#e7b1c4',
    mtn4: '#a7d2c2',
    mtn5: '#7eb2a2',
    pineDark: '#4f7f73',
    pineLight: '#609688',
    cloudFill: '#fff7f8',
    scrim: 'linear-gradient(96deg, rgba(255,250,252,0.68) 0%, rgba(255,248,250,0.28) 42%, rgba(255,248,250,0.0) 70%)',
    inkColor: '#382c3e',
    subInkColor: '#5e4f66',
    pillBg: 'rgba(255,255,255,0.72)',
    particleColor: 'rgba(255, 206, 224, 0.9)',
    particleKind: 'petal',
  },
  afternoon: {
    skyTop: '#b7dcf7',
    skyMid: '#d4ecfc',
    skyLow: '#f2f7ec',
    sunCore: '#fffbe6',
    sunGlow: '#ffeeb8',
    sunOpacity: 0.94,
    isNight: false,
    mtn1: '#b2cfec',
    mtn2: '#a8c2e3',
    mtn3: '#b9cadb',
    mtn4: '#95cdb9',
    mtn5: '#73b09c',
    pineDark: '#447669',
    pineLight: '#568d7f',
    cloudFill: '#ffffff',
    scrim: 'linear-gradient(96deg, rgba(246,251,255,0.66) 0%, rgba(246,251,255,0.24) 42%, rgba(246,251,255,0.0) 70%)',
    inkColor: '#2c3645',
    subInkColor: '#4e5f72',
    pillBg: 'rgba(255,255,255,0.74)',
    particleColor: 'rgba(255, 255, 255, 0.88)',
    particleKind: 'snow',
  },
  evening: {
    skyTop: '#9f8ccf',
    skyMid: '#dca6c7',
    skyLow: '#ffcca3',
    sunCore: '#fff0cc',
    sunGlow: '#ff9d6e',
    sunOpacity: 0.98,
    isNight: false,
    mtn1: '#9b8cc4',
    mtn2: '#ae88b8',
    mtn3: '#c88ea8',
    mtn4: '#7d9898',
    mtn5: '#5d7c7e',
    pineDark: '#365459',
    pineLight: '#466a6f',
    cloudFill: '#ffe7dc',
    scrim: 'linear-gradient(96deg, rgba(255,244,248,0.74) 0%, rgba(255,235,242,0.34) 42%, rgba(255,235,242,0.0) 70%)',
    inkColor: '#31233a',
    subInkColor: '#564161',
    pillBg: 'rgba(255,255,255,0.74)',
    particleColor: 'rgba(255, 224, 186, 0.88)',
    particleKind: 'petal',
  },
  night: {
    skyTop: '#3e3562',
    skyMid: '#5a4d84',
    skyLow: '#8372a8',
    sunCore: '#fff8dc',
    sunGlow: '#cfc3f8',
    sunOpacity: 0.95,
    isNight: true,
    mtn1: '#554d80',
    mtn2: '#63568c',
    mtn3: '#745e92',
    mtn4: '#48606d',
    mtn5: '#354957',
    pineDark: '#233440',
    pineLight: '#2f4554',
    cloudFill: '#c9bde6',
    scrim: 'linear-gradient(96deg, rgba(35,29,56,0.58) 0%, rgba(35,29,56,0.22) 45%, rgba(35,29,56,0.0) 72%)',
    inkColor: '#fbf7ff',
    subInkColor: '#e2d8f5',
    pillBg: 'rgba(255,255,255,0.18)',
    particleColor: 'rgba(255, 246, 188, 0.88)',
    particleKind: 'firefly',
  },
};

const PARTICLES = [
  { left: '7%', delay: '0s', duration: '10s', size: 7 },
  { left: '19%', delay: '2.4s', duration: '11.5s', size: 5.5 },
  { left: '33%', delay: '1.1s', duration: '9.8s', size: 6.5 },
  { left: '47%', delay: '4.1s', duration: '12.5s', size: 5 },
  { left: '61%', delay: '0.6s', duration: '10.6s', size: 6.5 },
  { left: '74%', delay: '3.2s', duration: '11.2s', size: 5.5 },
  { left: '86%', delay: '1.9s', duration: '10.1s', size: 7 },
  { left: '94%', delay: '3.8s', duration: '12s', size: 5 },
];

const STARS = [
  { cx: 95, cy: 38, r: 1.8, delay: '0s' },
  { cx: 185, cy: 62, r: 2.2, delay: '1.2s' },
  { cx: 295, cy: 34, r: 1.6, delay: '0.5s' },
  { cx: 410, cy: 52, r: 2.4, delay: '2.1s' },
  { cx: 525, cy: 28, r: 1.9, delay: '1.4s' },
  { cx: 650, cy: 48, r: 2.1, delay: '0.8s' },
  { cx: 775, cy: 26, r: 1.7, delay: '2.5s' },
  { cx: 880, cy: 66, r: 2.2, delay: '1.1s' },
  { cx: 1020, cy: 36, r: 2.0, delay: '0.3s' },
  { cx: 1125, cy: 58, r: 1.8, delay: '1.8s' },
  { cx: 720, cy: 84, r: 1.5, delay: '0.9s' },
  { cx: 360, cy: 90, r: 1.6, delay: '2.3s' },
];

const SWITCH_OPTIONS: { id: 'auto' | TimeOfDay; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'auto', label: 'Live', icon: Sparkles },
  { id: 'morning', label: 'Morning', icon: Sunrise },
  { id: 'afternoon', label: 'Day', icon: Sun },
  { id: 'evening', label: 'Sunset', icon: Sunset },
  { id: 'night', label: 'Night', icon: CloudMoon },
];

export const MountainHero: React.FC<MountainHeroProps> = ({
  greeting,
  name,
  dateLabel,
  tagline,
  completionPct,
  points,
  totalXp,
  level,
  levelTitle,
  children,
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [mode, setMode] = useState<'auto' | TimeOfDay>('auto');

  const activeTimeOfDay: TimeOfDay = useMemo(
    () => (mode === 'auto' ? getTimeOfDayPeriod() : mode),
    [mode]
  );

  const pal = TIME_PALETTES[activeTimeOfDay];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 14, y: ny * 8 });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ x: 0, y: 0 })}
      className="relative overflow-hidden rounded-[32px] border border-white/80 shadow-[0_22px_54px_-22px_rgba(95,68,118,0.3)]"
      style={{ minHeight: 274 }}
    >
      {/* Dynamic Time-of-Day Animated Mountain SVG Artwork */}
      <svg
        viewBox="0 0 1200 340"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full transition-colors duration-700"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="todSky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={pal.skyTop} />
            <stop offset="52%" stopColor={pal.skyMid} />
            <stop offset="100%" stopColor={pal.skyLow} />
          </linearGradient>

          <radialGradient id="todSunGlow" cx="76%" cy="34%" r="44%">
            <stop offset="0%" stopColor={pal.sunCore} stopOpacity={pal.sunOpacity} />
            <stop offset="30%" stopColor={pal.sunGlow} stopOpacity={pal.isNight ? '0.35' : '0.68'} />
            <stop offset="100%" stopColor={pal.sunGlow} stopOpacity="0" />
          </radialGradient>

          <linearGradient id="todMist" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="52%" stopColor={pal.isNight ? '#cbbff0' : '#ffffff'} stopOpacity={pal.isNight ? '0.16' : '0.36'} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>

          <radialGradient id="cabinWindowGlow" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#ffe58f" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#ffb866" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#ff9e5e" stopOpacity="0" />
          </radialGradient>

          <filter id="heroPaper" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" result="noise" />
            <feColorMatrix type="saturate" values="0" />
            <feComponentTransfer>
              <feFuncA type="table" tableValues="0 0.028" />
            </feComponentTransfer>
          </filter>
        </defs>

        {/* Sky */}
        <rect width="1200" height="340" fill="url(#todSky)" />
        <rect width="1200" height="340" fill="url(#todSunGlow)" />

        {/* Subtle daylight sun rays */}
        {!pal.isNight && (
          <g opacity="0.2" fill="#fffaf0">
            <polygon points="915,115 700,0 775,0" />
            <polygon points="915,115 880,0 960,0" />
            <polygon points="915,115 1065,0 1140,0" />
          </g>
        )}

        {/* Stars (always subtle in dusk, vivid at night) */}
        {(pal.isNight || activeTimeOfDay === 'evening' || activeTimeOfDay === 'morning') &&
          STARS.slice(0, pal.isNight ? 12 : 6).map((s, idx) => (
            <circle
              key={idx}
              cx={s.cx}
              cy={s.cy}
              r={s.r}
              fill="#fffdf5"
              opacity={pal.isNight ? 0.92 : 0.45}
              className="animate-twinkle"
              style={{ animationDelay: s.delay }}
            />
          ))}

        {/* Sun OR Crescent Moon */}
        <g
          style={{
            transform: `translate(${parallax.x * 0.18}px, ${parallax.y * 0.18}px)`,
            transition: 'transform 300ms ease-out',
          }}
        >
          {pal.isNight ? (
            <g transform="translate(835, 92)">
              <circle cx="0" cy="0" r="44" fill={pal.sunGlow} opacity="0.2" />
              <circle cx="0" cy="0" r="24" fill={pal.sunCore} />
              <circle cx="9" cy="-7" r="20" fill="#504476" />
            </g>
          ) : (
            <g transform={activeTimeOfDay === 'evening' ? 'translate(835, 138)' : 'translate(835, 102)'}>
              <circle cx="0" cy="0" r="54" fill={pal.sunCore} opacity="0.34" />
              <circle cx="0" cy="0" r="34" fill={pal.sunCore} opacity="0.94" />
            </g>
          )}
        </g>

        {/* Drifting Soft Clouds */}
        <g className="animate-drift-cloud" opacity={pal.isNight ? 0.25 : 0.72} fill={pal.cloudFill}>
          <path d="M90 88c0-15 15-26 33-26 8 0 16 2 22 6 8-12 24-20 42-20 26 0 47 16 49 36 16 1 28 11 28 22H78c-12 0-21-7-21-15 0-9 12-15 24-15 3 0 6 0 9 1z" />
          <path d="M510 72c0-12 13-21 29-21 7 0 14 2 19 5 7-9 20-15 34-15 21 0 38 13 40 29 12 1 22 8 22 17H498c-10 0-17-6-17-12 0-7 10-12 20-12 3 0 6 0 9 1z" opacity="0.8" />
        </g>
        <g className="animate-drift-cloud-reverse" opacity={pal.isNight ? 0.2 : 0.62} fill={pal.cloudFill}>
          <path d="M975 94c0-14 14-24 31-24 8 0 15 2 20 6 8-11 22-18 39-18 24 0 43 14 45 32 14 1 25 10 25 20H962c-11 0-19-6-19-13 0-8 11-14 22-14 4 0 7 0 10 1z" />
        </g>

        {/* Range 1: Distant Misty Peaks */}
        <g
          style={{
            transform: `translate(${parallax.x * -0.32}px, ${parallax.y * -0.18}px)`,
            transition: 'transform 300ms ease-out',
          }}
        >
          <path
            d="M-40 340 L-40 198 Q125 135 275 168 Q395 190 515 122 Q615 68 710 142 Q825 220 960 118 Q1070 58 1240 160 L1240 340 Z"
            fill={pal.mtn1}
          />
          <path d="M515 122 Q540 106 566 118 Q546 138 515 122 Z" fill="#ffffff" opacity={pal.isNight ? 0.18 : 0.45} />
          <path d="M960 118 Q1000 90 1036 106 Q996 130 960 118 Z" fill="#ffffff" opacity={pal.isNight ? 0.16 : 0.42} />
        </g>

        <rect x="0" y="138" width="1200" height="72" fill="url(#todMist)" />

        {/* Range 2: Lavender Ridge */}
        <g
          style={{
            transform: `translate(${parallax.x * -0.5}px, ${parallax.y * -0.28}px)`,
            transition: 'transform 300ms ease-out',
          }}
        >
          <path
            d="M-40 340 L-40 226 Q98 168 235 202 Q368 234 495 166 Q640 94 776 180 Q898 254 1048 148 Q1140 116 1240 182 L1240 340 Z"
            fill={pal.mtn2}
          />
        </g>

        {/* Range 3: Rose / Dusk Foothills */}
        <g
          style={{
            transform: `translate(${parallax.x * -0.75}px, ${parallax.y * -0.4}px)`,
            transition: 'transform 300ms ease-out',
          }}
        >
          <path
            d="M-40 340 L-40 248 Q135 192 316 234 Q478 272 626 206 Q792 138 952 222 Q1080 274 1240 198 L1240 340 Z"
            fill={pal.mtn3}
          />
        </g>

        <rect x="0" y="198" width="1200" height="65" fill="url(#todMist)" opacity="0.7" />

        {/* Range 4: Rolling Meadow Hills with Winding Path + Cozy Cabin + Tiny Climber */}
        <g
          style={{
            transform: `translate(${parallax.x * -1.0}px, ${parallax.y * -0.55}px)`,
            transition: 'transform 300ms ease-out',
          }}
        >
          <path
            d="M-40 340 L-40 274 Q175 214 395 266 Q590 308 788 238 Q988 182 1240 250 L1240 340 Z"
            fill={pal.mtn4}
          />

          {/* Soft Winding Mountain Path leading up to the cozy cabin */}
          <path
            d="M520 335 C565 306, 608 286, 646 272 C682 258, 710 244, 738 232"
            fill="none"
            stroke="#fff7ea"
            strokeWidth="6"
            strokeLinecap="round"
            opacity={pal.isNight ? 0.3 : 0.65}
          />
          <path
            d="M520 335 C565 306, 608 286, 646 272 C682 258, 710 244, 738 232"
            fill="none"
            stroke="#d9c6b0"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="5 8"
            opacity={pal.isNight ? 0.28 : 0.48}
          />

          {/* Cozy Mountain Cabin with Glowing Warm Windows & Chimney Smoke */}
          <g transform="translate(722, 198)">
            {/* Ambient warm light halo behind windows */}
            <circle cx="28" cy="24" r="34" fill="url(#cabinWindowGlow)" opacity={pal.isNight ? 0.85 : activeTimeOfDay === 'evening' ? 0.65 : 0.35} />
            {/* Chimney */}
            <rect x="42" y="-6" width="8" height="18" rx="1.5" fill="#7c5c5d" />
            {/* Curling Chimney Smoke */}
            <circle cx="46" cy="-12" r="4" fill="#fffaf5" className="animate-smoke-rise" />
            <circle cx="49" cy="-16" r="5" fill="#fffaf5" className="animate-smoke-rise" style={{ animationDelay: '1.6s' }} />
            <circle cx="45" cy="-14" r="3.5" fill="#fffaf5" className="animate-smoke-rise" style={{ animationDelay: '3.2s' }} />
            {/* Cabin Body */}
            <rect x="6" y="14" width="46" height="28" rx="2" fill="#8b655c" />
            {/* Subtle wood grain lines */}
            <line x1="6" y1="22" x2="52" y2="22" stroke="#75524a" strokeWidth="1" opacity="0.55" />
            <line x1="6" y1="31" x2="52" y2="31" stroke="#75524a" strokeWidth="1" opacity="0.55" />
            {/* Sloped A-Frame Roof */}
            <polygon points="-2,16 29,-8 60,16" fill="#5e4652" />
            <polygon points="-2,16 29,-8 31,-5 2,17" fill="#fff8f2" opacity={pal.isNight ? 0.32 : 0.5} />
            {/* Door */}
            <rect x="24" y="25" width="9" height="17" rx="1.5" fill="#5d423e" />
            {/* Warm Glowing Windows */}
            <g className="animate-window-glow">
              <rect x="11" y="20" width="9" height="9" rx="1.5" fill="#ffe28a" />
              <line x1="15.5" y1="20" x2="15.5" y2="29" stroke="#d99a4a" strokeWidth="1" />
              <line x1="11" y1="24.5" x2="20" y2="24.5" stroke="#d99a4a" strokeWidth="1" />

              <rect x="37" y="20" width="9" height="9" rx="1.5" fill="#ffe28a" />
              <line x1="41.5" y1="20" x2="41.5" y2="29" stroke="#d99a4a" strokeWidth="1" />
              <line x1="37" y1="24.5" x2="46" y2="24.5" stroke="#d99a4a" strokeWidth="1" />
            </g>
          </g>

          {/* Tiny Illustrated Climber Character on the Path */}
          <g transform="translate(648, 240)">
            <g className="animate-hiker-bob">
              {/* Soft ground shadow */}
              <ellipse cx="7" cy="24" rx="7" ry="2.2" fill="rgba(40,30,50,0.22)" />
              {/* Legs */}
              <line x1="5" y1="16" x2="2" y2="23" stroke="#3f334a" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="8" y1="16" x2="11" y2="23" stroke="#3f334a" strokeWidth="2.4" strokeLinecap="round" />
              {/* Walking stick */}
              <line x1="13" y1="11" x2="17" y2="23" stroke="#6d5044" strokeWidth="1.5" strokeLinecap="round" />
              {/* Pastel Backpack */}
              <rect x="-1" y="7" width="6" height="9" rx="2" fill="#f7d06b" />
              {/* Coat / Torso */}
              <rect x="3.5" y="6" width="7" height="11" rx="3" fill="#eb88a8" />
              {/* Head + tiny scarf */}
              <circle cx="7" cy="2" r="3.6" fill="#ffdfd0" />
              <path d="M4 -0.5 Q7 -3.8 10.5 -0.2" fill="#4f3d58" />
              <line x1="4.5" y1="6.5" x2="0" y2="9" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>
        </g>

        {/* Range 5: Foreground Hills + Gently Swaying Pine Trees */}
        <g
          style={{
            transform: `translate(${parallax.x * -1.28}px, ${parallax.y * -0.7}px)`,
            transition: 'transform 300ms ease-out',
          }}
        >
          <path
            d="M-40 340 L-40 302 Q215 248 465 292 Q705 330 935 268 Q1100 228 1240 282 L1240 340 Z"
            fill={pal.mtn5}
          />
          {[
            { x: 1002, y: 256, s: 1.0, d: '0s' },
            { x: 1028, y: 248, s: 1.28, d: '1.1s' },
            { x: 1058, y: 258, s: 0.92, d: '2.2s' },
            { x: 1122, y: 262, s: 1.12, d: '0.6s' },
            { x: 1152, y: 256, s: 1.32, d: '1.8s' },
            { x: 862, y: 274, s: 0.85, d: '0.9s' },
            { x: 882, y: 268, s: 1.05, d: '2.5s' },
            { x: 660, y: 300, s: 0.72, d: '1.5s' },
            { x: 120, y: 288, s: 0.9, d: '0.4s' },
            { x: 145, y: 283, s: 1.15, d: '2.1s' },
          ].map((t, i) => (
            <g
              key={i}
              transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}
              opacity={pal.isNight ? 0.85 : 0.78}
            >
              <g className="animate-tree-sway" style={{ animationDelay: t.d }}>
                <polygon points="0,-24 -8,0 8,0" fill={pal.pineDark} />
                <polygon points="0,-16 -10,8 10,8" fill={pal.pineLight} />
              </g>
            </g>
          ))}
        </g>

        {/* Subtle foreground wildflowers */}
        <g opacity={pal.isNight ? 0.45 : 0.86}>
          <circle cx="96" cy="296" r="2.2" fill="#fde5ef" />
          <circle cx="176" cy="284" r="2.0" fill="#fff4d1" />
          <circle cx="240" cy="278" r="2.4" fill="#ffffff" />
          <circle cx="330" cy="284" r="2.0" fill="#f7dce8" />
          <circle cx="968" cy="276" r="2.3" fill="#fff3c7" />
          <circle cx="1095" cy="268" r="2.2" fill="#fde1eb" />
        </g>

        {/* Paper grain texture */}
        <rect width="1200" height="340" filter="url(#heroPaper)" />
      </svg>

      {/* Atmospheric scrim keeping left greeting crisp */}
      <div className="pointer-events-none absolute inset-0" style={{ background: pal.scrim }} />

      {/* Time-of-day floating particles (petals / snowfall / night fireflies) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className={
              pal.particleKind === 'firefly'
                ? 'animate-twinkle absolute rounded-full'
                : pal.particleKind === 'snow'
                ? 'animate-snow absolute -top-3 rounded-full'
                : 'animate-petal absolute -top-4 rounded-full'
            }
            style={{
              left: p.left,
              top: pal.particleKind === 'firefly' ? `${25 + (idx * 9) % 58}%` : undefined,
              width: p.size,
              height: pal.particleKind === 'petal' ? p.size * 0.65 : p.size,
              background: pal.particleColor,
              animationDelay: p.delay,
              animationDuration: pal.particleKind === 'firefly' ? `${2.6 + (idx % 3) * 0.8}s` : p.duration,
              boxShadow: pal.particleKind === 'firefly' ? '0 0 10px 2px rgba(255,244,180,0.75)' : undefined,
            }}
          />
        ))}
      </div>

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col justify-between gap-5 p-6 md:p-8 lg:p-9">
        {/* Top Row: Date badge + subtle time-of-day preview selector */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex items-center gap-2 rounded-full border border-white/75 px-3.5 py-1 text-xs font-medium backdrop-blur-md"
            style={{ background: pal.pillBg, color: pal.subInkColor }}
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{dateLabel}</span>
          </div>

          <div
            className="inline-flex items-center gap-0.5 rounded-full border border-white/60 p-0.5 backdrop-blur-md"
            style={{ background: pal.isNight ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.58)' }}
          >
            {SWITCH_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  title={`Sky: ${opt.label}`}
                  className={`press-feedback inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
                    selected
                      ? 'bg-white text-[#382c3e] shadow-xs'
                      : pal.isNight
                      ? 'text-white/80 hover:text-white'
                      : 'text-[#5b4d63] hover:text-[#382c3e]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Row: Greeting + Floating Stats Card */}
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h1
              className="font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]"
              style={{ color: pal.inkColor }}
            >
              {greeting},{' '}
              <span
                className="italic"
                style={{ color: pal.isNight ? '#f8c3d8' : 'var(--accent-strong)' }}
              >
                {name}
              </span>
            </h1>
            <p
              className="mt-2 max-w-md text-sm font-medium sm:text-[15px]"
              style={{ color: pal.subInkColor }}
            >
              {tagline}
            </p>
            {children && <div className="mt-5 flex flex-wrap items-center gap-2.5">{children}</div>}
          </div>

          {/* Floating Frosted Daily Snapshot Pill */}
          <div className="glass-strong animate-float-slow flex items-center gap-5 self-start rounded-[24px] px-5 py-4 md:self-end">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Today&apos;s Bloom
              </p>
              <p className="font-num mt-0.5 text-3xl font-bold leading-none text-[var(--ink)]">
                <AnimatedNumber value={completionPct} suffix="%" />
              </p>
            </div>
            <div className="h-10 w-px bg-[var(--glass-border-inner)]" />
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Lv {level} · {levelTitle}
              </p>
              <p className="font-num mt-0.5 text-xl font-bold leading-none text-[var(--accent-strong)]">
                <AnimatedNumber value={totalXp} />{' '}
                <span className="font-sans text-[11px] font-medium text-[var(--ink-muted)]">
                  XP (+{points} today)
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};
