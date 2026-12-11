import React, { useEffect, useState } from 'react';
import {
  applyColorIntensity,
  shadeHexColor,
  type AiCompanionConfig,
  type AiHairLength,
  type AiHairStyle,
  type AiProfession,
} from '../lib/aiCompanion';

export type CompanionPoseAnim =
  | 'idle'
  | 'hair'
  | 'adjust-clothes'
  | 'magnifier'
  | 'profession-prop'
  | 'lightbulb'
  | 'bubble'
  | 'hand-face'
  | 'wave'
  | 'body-wiggle'
  | 'tail-play';

const HUMAN_ACTIVE_ANIMS: CompanionPoseAnim[] = [
  'hair',
  'adjust-clothes',
  'magnifier',
  'profession-prop',
  'lightbulb',
  'bubble',
  'hand-face',
  'wave',
];

const ANIMAL_ACTIVE_ANIMS: CompanionPoseAnim[] = [
  'body-wiggle',
  'tail-play',
  'magnifier',
  'profession-prop',
  'lightbulb',
  'bubble',
];

interface AiCompanionAvatarProps {
  config: AiCompanionConfig;
  paused: boolean;
  size?: number;
  reactTick?: number;
  disableAutonomousLoop?: boolean;
}

export const AiCompanionAvatar: React.FC<AiCompanionAvatarProps> = ({
  config,
  paused,
  size = 64,
  reactTick = 0,
  disableAutonomousLoop = false,
}) => {
  const [blinking, setBlinking] = useState(false);
  const [anim, setAnim] = useState<CompanionPoseAnim>('idle');

  const isHuman = config.species === 'girl' || config.species === 'boy';
  const isAnimal =
    config.species === 'dog' ||
    config.species === 'cockatiel' ||
    config.species === 'cat' ||
    config.species === 'owl' ||
    config.species === 'hamster';

  // Eye blink strictly every 5 seconds (when awake)
  useEffect(() => {
    if (paused) return;
    const blinkId = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 160);
    }, 5000);
    return () => window.clearInterval(blinkId);
  }, [paused]);

  // Alternate randomly between rich species-aware animations
  useEffect(() => {
    if (paused || disableAutonomousLoop) {
      setAnim('idle');
      return;
    }
    const pool = isAnimal ? ANIMAL_ACTIVE_ANIMS : HUMAN_ACTIVE_ANIMS;
    const loopId = window.setInterval(() => {
      const next = pool[Math.floor(Math.random() * pool.length)];
      setAnim(next);
      window.setTimeout(() => setAnim('idle'), 2700);
    }, 4300);
    return () => window.clearInterval(loopId);
  }, [paused, disableAutonomousLoop, isAnimal]);

  // Visual click reaction
  useEffect(() => {
    if (!reactTick || paused) return;
    setAnim(isAnimal ? 'tail-play' : 'wave');
    const t = window.setTimeout(() => setAnim('idle'), 1900);
    return () => window.clearTimeout(t);
  }, [reactTick, paused, isAnimal]);

  const stroke = '#1e293b';
  const skin = applyColorIntensity(config.skinTone || '#fde2d2', config.skinIntensity ?? 85);
  const skinShadow = shadeHexColor(skin, -0.09);
  const hair = applyColorIntensity(config.hairColor || '#c84b22', config.hairIntensity ?? 85);
  const hairHighlight = shadeHexColor(hair, 0.16);
  const hairShadow = shadeHexColor(hair, -0.11);
  const profession: AiProfession = config.profession || 'none';
  const customAnimal = config.animalColor && config.animalColor !== 'natural' ? config.animalColor : '';

  const renderEyes = (
    lx: number,
    rx: number,
    ey: number,
    radius = 4.2,
    eyeColor = '#1e293b',
    withLashes = false
  ) => {
    if (paused) {
      return (
        <g>
          <path
            d={`M ${lx - radius} ${ey} Q ${lx} ${ey + radius * 0.85} ${lx + radius} ${ey}`}
            fill="none"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <path
            d={`M ${rx - radius} ${ey} Q ${rx} ${ey + radius * 0.85} ${rx + radius} ${ey}`}
            fill="none"
            stroke={stroke}
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </g>
      );
    }
    if (blinking) {
      return (
        <g>
          <line x1={lx - radius} y1={ey} x2={lx + radius} y2={ey} stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
          <line x1={rx - radius} y1={ey} x2={rx + radius} y2={ey} stroke={stroke} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    }
    return (
      <g>
        {/* Soft upper lid shadow */}
        <ellipse cx={lx} cy={ey} rx={radius} ry={radius * 1.15} fill="#ffffff" stroke={stroke} strokeWidth="1.65" />
        <circle cx={lx + 0.3} cy={ey + 0.3} r={radius * 0.62} fill={eyeColor} />
        <circle cx={lx + 0.3} cy={ey + 0.4} r={radius * 0.3} fill="#0f172a" />
        <circle cx={lx - 1.0} cy={ey - 1.2} r={radius * 0.25} fill="#ffffff" />
        <circle cx={lx + 1.1} cy={ey + 1.0} r={radius * 0.12} fill="#ffffff" fillOpacity="0.85" />
        {withLashes && (
          <path
            d={`M ${lx - radius - 1.2} ${ey - 2} Q ${lx - radius} ${ey - 3.6} ${lx - radius + 1.6} ${ey - 3.8}`}
            fill="none"
            stroke={stroke}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        )}

        <ellipse cx={rx} cy={ey} rx={radius} ry={radius * 1.15} fill="#ffffff" stroke={stroke} strokeWidth="1.65" />
        <circle cx={rx - 0.3} cy={ey + 0.3} r={radius * 0.62} fill={eyeColor} />
        <circle cx={rx - 0.3} cy={ey + 0.4} r={radius * 0.3} fill="#0f172a" />
        <circle cx={rx - 1.1} cy={ey - 1.2} r={radius * 0.25} fill="#ffffff" />
        <circle cx={rx + 0.9} cy={ey + 1.0} r={radius * 0.12} fill="#ffffff" fillOpacity="0.85" />
        {withLashes && (
          <path
            d={`M ${rx + radius + 1.2} ${ey - 2} Q ${rx + radius} ${ey - 3.6} ${rx + radius - 1.6} ${ey - 3.8}`}
            fill="none"
            stroke={stroke}
            strokeWidth="1.35"
            strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  // --- ACCESSORIES: GLASSES ---
  const renderGlassesOverlay = (lx: number, rx: number, ey: number, radius = 6.2) => {
    if (config.glasses === 'none' || !config.glasses) return null;
    if (config.glasses === 'prescription') {
      return (
        <g pointerEvents="none">
          <circle cx={lx} cy={ey} r={radius} fill="#e0f2fe" fillOpacity="0.18" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx={rx} cy={ey} r={radius} fill="#e0f2fe" fillOpacity="0.18" stroke="#0f172a" strokeWidth="1.8" />
          <line x1={lx + radius} y1={ey} x2={rx - radius} y2={ey} stroke="#0f172a" strokeWidth="1.8" />
          <line x1={lx - radius - 4} y1={ey - 1} x2={lx - radius} y2={ey} stroke="#0f172a" strokeWidth="1.5" />
          <line x1={rx + radius} y1={ey} x2={rx + radius + 4} y2={ey - 1} stroke="#0f172a" strokeWidth="1.5" />
        </g>
      );
    }
    // sunglasses
    return (
      <g pointerEvents="none">
        <rect x={lx - radius - 1} y={ey - radius * 0.78} width={radius * 2 + 2} height={radius * 1.48} rx="3.2" fill="#0f172a" fillOpacity="0.88" stroke="#1e293b" strokeWidth="1.7" />
        <rect x={rx - radius - 1} y={ey - radius * 0.78} width={radius * 2 + 2} height={radius * 1.48} rx="3.2" fill="#0f172a" fillOpacity="0.88" stroke="#1e293b" strokeWidth="1.7" />
        <line x1={lx + radius + 1} y1={ey - 1} x2={rx - radius - 1} y2={ey - 1} stroke="#1e293b" strokeWidth="2" />
        <line x1={lx - radius + 1.5} y1={ey - radius * 0.35} x2={lx + 1} y2={ey - radius * 0.35} stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
        <line x1={rx - radius + 1.5} y1={ey - radius * 0.35} x2={rx + 1} y2={ey - radius * 0.35} stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1.3" strokeLinecap="round" />
      </g>
    );
  };

  // --- ACCESSORIES: HEADWEAR (Graduation Cap / Police Cap / Agronomist Straw Hat / Astronaut Helmet Rim) ---
  const renderHeadwearOverlay = (topY: number) => {
    const showGrad = config.hat === 'graduation';
    return (
      <g pointerEvents="none">
        {profession === 'police' && !showGrad && (
          <g transform={`translate(0, ${topY - 22})`}>
            <path d="M 33 24 C 35 12 65 12 67 24 Z" fill="#1e3a8a" stroke={stroke} strokeWidth="1.6" />
            <rect x="31" y="21" width="38" height="4.5" rx="2" fill="#0f172a" stroke={stroke} strokeWidth="1.3" />
            <circle cx="50" cy="17.5" r="2.6" fill="#facc15" stroke="#854d0e" strokeWidth="1" />
          </g>
        )}
        {profession === 'agronomist' && !showGrad && (
          <g transform={`translate(0, ${topY - 21})`}>
            <ellipse cx="50" cy="24" rx="26" ry="5" fill="#eab308" stroke="#854d0e" strokeWidth="1.6" />
            <path d="M 37 22 C 39 11 61 11 63 22 Z" fill="#facc15" stroke="#854d0e" strokeWidth="1.5" />
            <rect x="37" y="19" width="26" height="3" fill="#15803d" />
          </g>
        )}
        {profession === 'astronaut' && !showGrad && (
          <g>
            <circle cx="50" cy="44" r="26.5" fill="#bae6fd" fillOpacity="0.16" stroke="#38bdf8" strokeWidth="2" />
            <path d="M 31 28 A 22 22 0 0 1 42 21" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeOpacity="0.7" />
          </g>
        )}
        {showGrad && (
          <g transform={`translate(0, ${topY - 23})`}>
            {/* Cap base */}
            <path d="M 36 24 C 38 17 62 17 64 24 Z" fill="#1e293b" stroke="#0f172a" strokeWidth="1.5" />
            {/* Mortarboard diamond */}
            <polygon points="50,7 74,16 50,24 26,16" fill="#0f172a" stroke="#334155" strokeWidth="1.4" strokeLinejoin="round" />
            {/* Gold button & tassel */}
            <circle cx="50" cy="15.5" r="2" fill="#facc15" />
            <path d="M 50 15.5 L 68 18 L 69 29" fill="none" stroke="#facc15" strokeWidth="2" strokeLinecap="round" />
            <circle cx="69" cy="30" r="2.2" fill="#f59e0b" />
          </g>
        )}
      </g>
    );
  };

  // --- PROFESSION OUTFIT OVERLAYS (Works on humans AND animals!) ---
  const renderAnimalProfessionGarb = () => {
    if (profession === 'none') return null;
    if (profession === 'doctor') {
      return (
        <g pointerEvents="none">
          <path d="M 30 94 C 31 74 37 67 50 67 C 63 67 69 74 70 94 Z" fill="#ffffff" fillOpacity="0.92" stroke={stroke} strokeWidth="1.6" />
          <polygon points="44,68 56,68 50,80" fill="#0ea5e9" />
          {/* Stethoscope */}
          <path d="M 39 67 Q 38 80 50 83 Q 62 80 61 67" fill="none" stroke="#334155" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="50" cy="84" r="3" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
        </g>
      );
    }
    if (profession === 'astronaut') {
      return (
        <g pointerEvents="none">
          <path d="M 28 94 C 29 73 36 66 50 66 C 64 66 71 73 72 94 Z" fill="#f8fafc" stroke="#334155" strokeWidth="1.8" />
          <rect x="41" y="72" width="18" height="10" rx="2.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
          <circle cx="46" cy="77" r="2" fill="#ef4444" />
          <circle cx="54" cy="77" r="2" fill="#2563eb" />
          <rect x="33" y="64" width="34" height="5" rx="2.5" fill="#fb923c" stroke="#9a3412" strokeWidth="1.1" />
        </g>
      );
    }
    if (profession === 'biologist') {
      return (
        <g pointerEvents="none">
          <path d="M 29 94 C 30 74 37 67 50 67 C 63 67 70 74 71 94 Z" fill="#d1fae5" stroke="#065f46" strokeWidth="1.6" />
          <path d="M 44 68 L 50 80 L 56 68" fill="#10b981" fillOpacity="0.3" />
          <path d="M 59 77 Q 65 71 66 78 Q 62 82 59 77 Z" fill="#16a34a" stroke="#14532d" strokeWidth="1" />
        </g>
      );
    }
    if (profession === 'agronomist') {
      return (
        <g pointerEvents="none">
          <path d="M 29 94 C 30 74 37 67 50 67 C 63 67 70 74 71 94 Z" fill="#fef08a" stroke="#854d0e" strokeWidth="1.6" />
          <path d="M 33 78 H 67 M 50 68 V 92" stroke="#ca8a04" strokeWidth="1" strokeOpacity="0.55" />
          <path d="M 57 82 Q 62 74 66 79 Q 61 84 57 82 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
        </g>
      );
    }
    if (profession === 'police') {
      return (
        <g pointerEvents="none">
          <path d="M 29 94 C 30 74 37 67 50 67 C 63 67 70 74 71 94 Z" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1.6" />
          <polygon points="46,68 54,68 50,79" fill="#0f172a" />
          <polygon points="59,75 61,79 65,79 62,82 63,86 59,84 55,86 56,82 53,79 57,79" fill="#facc15" stroke="#854d0e" strokeWidth="0.8" />
        </g>
      );
    }
    if (profession === 'teacher') {
      return (
        <g pointerEvents="none">
          <path d="M 29 94 C 30 74 37 67 50 67 C 63 67 70 74 71 94 Z" fill="#7c2d12" stroke={stroke} strokeWidth="1.6" />
          <polygon points="44,68 56,68 50,82" fill="#f8fafc" />
          <polygon points="47,70 53,70 50,74" fill="#dc2626" />
        </g>
      );
    }
    return null;
  };

  const renderSleepBubble = () =>
    paused ? (
      <g>
        <circle cx="80" cy="24" r="3.5" fill="#e0f2fe" stroke="#64748b" strokeWidth="1.3" />
        <circle cx="87" cy="17" r="5" fill="#e0f2fe" stroke="#64748b" strokeWidth="1.3" />
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0,0; 0,-3; 0,0"
            dur="2.4s"
            repeatCount="indefinite"
          />
          <rect x="77" y="2" width="21" height="14" rx="7" fill="#eff6ff" stroke="#3b82f6" strokeWidth="1.4" />
          <text x="87.5" y="12" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#1d4ed8">
            Zzz
          </text>
        </g>
      </g>
    ) : null;

  const renderMagnifierWidget = (animated: boolean) => (
    <g>
      {animated && (
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="-8 72 64; 8 72 64; -6 72 64"
          dur="1.3s"
          repeatCount="indefinite"
        />
      )}
      <line x1="76" y1="68" x2="89" y2="83" stroke="#78350f" strokeWidth="4.2" strokeLinecap="round" />
      <circle cx="69" cy="59" r="10" fill="#bae6fd" fillOpacity="0.45" stroke="#1e293b" strokeWidth="2.3" />
      <path d="M 64 54 A 5.5 5.5 0 0 1 72 53" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );

  const renderProfessionProp = () => {
    if (profession === 'doctor') {
      return (
        <g transform="translate(71, 53)">
          <animateTransform attributeName="transform" type="translate" values="71,55; 71,51; 71,55" dur="1.4s" repeatCount="indefinite" />
          <rect x="0" y="0" width="16" height="20" rx="2.5" fill="#e2e8f0" stroke={stroke} strokeWidth="1.5" />
          <rect x="5" y="-2" width="6" height="4" rx="1" fill="#64748b" />
          <line x1="4" y1="7" x2="12" y2="7" stroke="#dc2626" strokeWidth="2" />
          <line x1="8" y1="3.5" x2="8" y2="10.5" stroke="#dc2626" strokeWidth="2" />
        </g>
      );
    }
    if (profession === 'astronaut') {
      return (
        <g transform="translate(74, 46)">
          <animateTransform attributeName="transform" type="translate" values="74,48; 74,43; 74,48" dur="1.5s" repeatCount="indefinite" />
          <line x1="2" y1="0" x2="2" y2="26" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />
          <rect x="3" y="1" width="14" height="9" rx="1.5" fill="#2563eb" stroke={stroke} strokeWidth="1.2" />
          <polygon points="10,3 11,5.5 13.5,5.5 11.5,7 12.3,9 10,7.7 7.7,9 8.5,7 6.5,5.5 9,5.5" fill="#fde047" />
        </g>
      );
    }
    if (profession === 'biologist') {
      return (
        <g transform="translate(71, 54)">
          <animateTransform attributeName="transform" type="rotate" values="-5 8 10; 6 8 10; -5 8 10" dur="1.5s" repeatCount="indefinite" />
          <path d="M 6 0 H 12 V 6 L 16 17 A 2 2 0 0 1 14 19 H 4 A 2 2 0 0 1 2 17 L 6 6 Z" fill="#a7f3d0" stroke="#065f46" strokeWidth="1.5" />
          <circle cx="9" cy="13" r="2" fill="#059669" />
        </g>
      );
    }
    if (profession === 'agronomist') {
      return (
        <g transform="translate(72, 52)">
          <animateTransform attributeName="transform" type="rotate" values="-6 8 16; 6 8 16; -6 8 16" dur="1.6s" repeatCount="indefinite" />
          <line x1="8" y1="22" x2="8" y2="8" stroke="#15803d" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 8 12 Q 0 6 2 14 Q 6 16 8 12 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
          <path d="M 8 9 Q 17 3 15 11 Q 11 13 8 9 Z" fill="#4ade80" stroke="#14532d" strokeWidth="1.2" />
        </g>
      );
    }
    if (profession === 'police') {
      return (
        <g transform="translate(71, 52)">
          <animateTransform attributeName="transform" type="translate" values="71,54; 71,50; 71,54" dur="1.3s" repeatCount="indefinite" />
          <path d="M 9 0 L 17 4 V 11 C 17 16 9 20 9 20 C 9 20 1 16 1 11 V 4 Z" fill="#facc15" stroke="#854d0e" strokeWidth="1.5" />
          <circle cx="9" cy="9" r="3" fill="#1e3a8a" />
        </g>
      );
    }
    if (profession === 'teacher') {
      return (
        <g transform="translate(70, 54)">
          <animateTransform attributeName="transform" type="translate" values="70,56; 70,52; 70,56" dur="1.5s" repeatCount="indefinite" />
          <rect x="0" y="2" width="18" height="15" rx="2" fill="#2563eb" stroke={stroke} strokeWidth="1.5" />
          <rect x="3" y="4" width="12" height="11" rx="1" fill="#ffffff" />
          <line x1="5" y1="8" x2="13" y2="8" stroke="#64748b" strokeWidth="1.2" />
          <line x1="5" y1="11.5" x2="11" y2="11.5" stroke="#64748b" strokeWidth="1.2" />
        </g>
      );
    }
    return renderMagnifierWidget(true);
  };

  const renderPoseProps = () => {
    if (paused) return null;
    if (anim === 'lightbulb') {
      return (
        <g>
          <animateTransform attributeName="transform" type="translate" values="0,3; 0,-2; 0,0" dur="0.6s" repeatCount="1" />
          <line x1="82" y1="6" x2="82" y2="2" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
          <line x1="72" y1="10" x2="68" y2="7" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
          <line x1="92" y1="10" x2="96" y2="7" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
          <circle cx="82" cy="17" r="7" fill="#fde047" stroke="#b45309" strokeWidth="1.6" />
          <rect x="79" y="23" width="6" height="4" rx="1.5" fill="#94a3b8" stroke={stroke} strokeWidth="1" />
        </g>
      );
    }
    if (anim === 'bubble') {
      return (
        <g>
          <path d="M 72 8 H 95 A 5 5 0 0 1 95 23 H 80 L 73 29 V 23 A 5 5 0 0 1 72 8 Z" fill="#ffffff" stroke="#2563eb" strokeWidth="1.8" />
          <text x="83.5" y="19" textAnchor="middle" fontSize="11" fontWeight="800" fill="#2563eb">
            !
          </text>
        </g>
      );
    }
    if (anim === 'magnifier') {
      return renderMagnifierWidget(true);
    }
    if (anim === 'profession-prop') {
      return renderProfessionProp();
    }
    if (config.hasMagnifier) {
      return renderMagnifierWidget(false);
    }
    return null;
  };

  // --- SPECIES RENDERERS ---

  const renderHumanCoat = () => {
    const coatColors: Record<AiProfession, { main: string; inner: string; accent: string }> = {
      none: { main: '#ffffff', inner: '#2563eb', accent: '#dc2626' },
      doctor: { main: '#ffffff', inner: '#0ea5e9', accent: '#dc2626' },
      astronaut: { main: '#f8fafc', inner: '#ea580c', accent: '#2563eb' },
      biologist: { main: '#ecfdf5', inner: '#059669', accent: '#16a34a' },
      agronomist: { main: '#fef08a', inner: '#15803d', accent: '#854d0e' },
      police: { main: '#1e3a8a', inner: '#0f172a', accent: '#facc15' },
      teacher: { main: '#7c2d12', inner: '#f8fafc', accent: '#dc2626' },
    };
    const palette = coatColors[profession];
    const isAdjustClothes = !paused && anim === 'adjust-clothes';

    return (
      <g>
        {isAdjustClothes && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0,0; -1,1; 1,-0.5; 0,0"
            dur="0.7s"
            repeatCount="indefinite"
          />
        )}
        {paused ? (
          <rect x="27" y="64" width="46" height="25" rx="11" fill={palette.main} stroke={stroke} strokeWidth="2" />
        ) : (
          <path
            d="M 26 94 C 26 73 34 66 50 66 C 66 66 74 73 74 94 Z"
            fill={palette.main}
            stroke={stroke}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        <polygon points="43,67 57,67 50,82" fill={palette.inner} />
        <polyline points="42,67 49,83 50,94" fill="none" stroke={stroke} strokeWidth="1.6" />
        <polyline points="58,67 51,83" fill="none" stroke={stroke} strokeWidth="1.6" />

        {/* Profession-specific chest details */}
        {profession === 'doctor' ? (
          <g>
            <path d="M 38 67 Q 37 81 50 84 Q 63 81 62 67" fill="none" stroke="#334155" strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="50" cy="85" r="3" fill="#94a3b8" stroke="#0f172a" strokeWidth="1.2" />
          </g>
        ) : profession === 'astronaut' ? (
          <g>
            <rect x="33" y="64" width="34" height="5" rx="2.5" fill="#fb923c" stroke="#9a3412" strokeWidth="1.1" />
            <rect x="41" y="75" width="18" height="11" rx="2.5" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
            <circle cx="46" cy="80.5" r="2" fill="#ef4444" />
            <circle cx="54" cy="80.5" r="2" fill="#2563eb" />
          </g>
        ) : profession === 'police' ? (
          <g>
            <polygon points="60,74 62,78 66,78 63,81 64,85 60,83 56,85 57,81 54,78 58,78" fill="#facc15" stroke="#854d0e" strokeWidth="0.9" />
            <rect x="31" y="76" width="9" height="4" rx="1" fill="#93c5fd" stroke="#0f172a" strokeWidth="0.9" />
          </g>
        ) : profession === 'agronomist' ? (
          <g>
            <line x1="30" y1="78" x2="70" y2="78" stroke="#ca8a04" strokeWidth="1" strokeOpacity="0.45" />
            <path d="M 59 79 Q 64 73 68 77 Q 63 82 59 79 Z" fill="#22c55e" stroke="#14532d" strokeWidth="1" />
          </g>
        ) : profession === 'biologist' ? (
          <g>
            <rect x="57" y="78" width="10" height="9" rx="1.5" fill="#ffffff" stroke="#065f46" strokeWidth="1.2" />
            <path d="M 60 75 Q 64 70 67 74 Q 63 77 60 75 Z" fill="#16a34a" stroke="#14532d" strokeWidth="0.9" />
          </g>
        ) : profession === 'teacher' ? (
          <g>
            <polygon points="46,68 54,68 50,74" fill="#dc2626" />
            <rect x="57" y="79" width="10" height="8" rx="1.5" fill="#fef3c7" stroke={stroke} strokeWidth="1.2" />
          </g>
        ) : (
          <g>
            <rect x="57" y="79" width="10" height="8" rx="1.5" fill="#f8fafc" stroke={stroke} strokeWidth="1.2" />
            <line x1="60" y1="75" x2="60" y2="80" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" />
            <circle cx="50" cy="87" r="1.4" fill="#64748b" />
          </g>
        )}
      </g>
    );
  };

  const renderGirlOrBoy = (isGirl: boolean) => {
    const bodyYOffset = paused ? 9 : 0;
    const isHairAnim = !paused && anim === 'hair';
    const isHandFace = !paused && anim === 'hand-face';
    const isWave = !paused && anim === 'wave';
    const isAdjustClothes = !paused && anim === 'adjust-clothes';
    const style: AiHairStyle = config.hairStyle || (isGirl ? 'wavy' : 'short');
    const length: AiHairLength = config.hairLength || (isGirl ? 'medium' : 'short');
    const bottomY = length === 'short' ? 58 : length === 'medium' ? 74 : 88;
    const flareX = length === 'short' ? 1 : length === 'medium' ? 4 : 6;
    const sleeveColor =
      profession === 'police'
        ? '#1e3a8a'
        : profession === 'teacher'
          ? '#7c2d12'
          : profession === 'agronomist'
            ? '#fef08a'
            : profession === 'biologist'
              ? '#ecfdf5'
              : '#ffffff';

    const renderBackHair = () => {
      if (style === 'short' || style === 'classic') {
        if (length === 'short') return null;
        const napeBottom = length === 'medium' ? 62 : 76;
        return (
          <path
            d={`M 29 40 C 26 50 26 ${napeBottom - 4} 31 ${napeBottom} H 69 C 74 ${napeBottom - 4} 74 50 71 40 Z`}
            fill={hairShadow}
            stroke={stroke}
            strokeWidth="1.7"
          />
        );
      }

      if (style === 'wavy') {
        const yEnd = bottomY;
        return (
          <g>
            <path
              d={`M 25 42 C ${18 - flareX * 0.4} 48 ${16 - flareX * 0.5} ${yEnd - 10} ${18 - flareX * 0.3} ${yEnd - 3} C ${22 - flareX * 0.2} ${yEnd + 3} 32 ${yEnd + 2} 37 ${yEnd - 2} H 63 C 68 ${yEnd + 2} ${78 + flareX * 0.2} ${yEnd + 3} ${82 + flareX * 0.3} ${yEnd - 3} C ${84 + flareX * 0.5} ${yEnd - 10} ${82 + flareX * 0.4} 48 75 42 C 74 24 63 17 50 18 C 37 17 26 24 25 42 Z`}
              fill={hairShadow}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d={`M ${20 - flareX * 0.2} 53 C ${13 - flareX * 0.4} 56 13 48 18 45 M ${21 - flareX * 0.2} ${yEnd - 7} C ${14 - flareX * 0.3} ${yEnd - 3} 17 ${yEnd + 3} 24 ${yEnd}`}
              fill="none"
              stroke={stroke}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d={`M ${80 + flareX * 0.2} 53 C ${87 + flareX * 0.4} 56 87 48 82 45 M ${79 + flareX * 0.2} ${yEnd - 7} C ${86 + flareX * 0.3} ${yEnd - 3} 83 ${yEnd + 3} 76 ${yEnd}`}
              fill="none"
              stroke={stroke}
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d={`M 23 50 Q 27 ${yEnd * 0.65} 24 ${yEnd - 4} M 77 50 Q 73 ${yEnd * 0.65} 76 ${yEnd - 4}`}
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        );
      }

      if (style === 'curly') {
        const rows = length === 'short' ? [47, 56] : length === 'medium' ? [47, 57, 68] : [47, 57, 68, 79];
        return (
          <g fill={hair} stroke={stroke} strokeWidth="1.7">
            {rows.map((cy, idx) => (
              <React.Fragment key={cy}>
                <circle cx={27 - (idx % 2) * 2} cy={cy} r={8.5} />
                <circle cx={73 + (idx % 2) * 2} cy={cy} r={8.5} />
              </React.Fragment>
            ))}
            {length !== 'short' && (
              <>
                <path d={`M 23 ${rows[1]} Q 27 ${rows[1] - 4} 31 ${rows[1] + 2}`} fill="none" stroke={hairHighlight} strokeWidth="1.8" strokeLinecap="round" />
                <path d={`M 69 ${rows[1]} Q 73 ${rows[1] - 4} 77 ${rows[1] + 2}`} fill="none" stroke={hairHighlight} strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
          </g>
        );
      }

      if (style === 'coiled') {
        const rows = length === 'short' ? [42, 50] : length === 'medium' ? [42, 51, 61, 70] : [42, 51, 61, 71, 81];
        return (
          <g fill={hairShadow} stroke={stroke} strokeWidth="1.45">
            {rows.map((cy, idx) => (
              <React.Fragment key={cy}>
                <circle cx={28 - (idx % 2) * 1.5} cy={cy} r={5.4} />
                <circle cx={72 + (idx % 2) * 1.5} cy={cy} r={5.4} />
              </React.Fragment>
            ))}
          </g>
        );
      }

      if (style === 'ringlets') {
        const yEnd = bottomY;
        return (
          <g>
            {[-1, 1].map((side) => {
              const cx = side < 0 ? 25 : 75;
              const innerX = side < 0 ? 31 : 69;
              return (
                <g key={side}>
                  <path
                    d={`M ${cx} 42 C ${cx + side * 6} 50 ${cx - side * 4} 58 ${cx + side * 5} ${Math.min(yEnd, 66)} C ${cx - side * 3} ${Math.min(yEnd, 76)} ${cx + side * 4} ${yEnd} ${innerX} ${yEnd}`}
                    fill="none"
                    stroke={hair}
                    strokeWidth="7.5"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${cx} 42 C ${cx + side * 6} 50 ${cx - side * 4} 58 ${cx + side * 5} ${Math.min(yEnd, 66)} C ${cx - side * 3} ${Math.min(yEnd, 76)} ${cx + side * 4} ${yEnd} ${innerX} ${yEnd}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${cx + side * 1.2} 45 C ${cx + side * 5} 51 ${cx - side * 2} 57 ${cx + side * 3} ${yEnd - 5}`}
                    fill="none"
                    stroke={hairHighlight}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
          </g>
        );
      }

      if (style === 'straight') {
        const yEnd = bottomY;
        const wOff = length === 'short' ? 2 : length === 'medium' ? 4 : 5;
        return (
          <g>
            <path
              d={`M 27 36 C ${25 - wOff * 0.4} 52 ${24 - wOff * 0.5} ${yEnd - 6} ${26 - wOff * 0.3} ${yEnd} H ${74 + wOff * 0.3} C ${76 + wOff * 0.5} ${yEnd - 6} ${75 + wOff * 0.4} 52 73 36 Z`}
              fill={hairShadow}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="28" y1="45" x2={27 - wOff * 0.2} y2={yEnd - 4} stroke={hairHighlight} strokeWidth="1.5" strokeLinecap="round" />
            <line x1="72" y1="45" x2={73 + wOff * 0.2} y2={yEnd - 4} stroke={hairHighlight} strokeWidth="1.5" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'pigtails') {
        const tailLen = length === 'short' ? 14 : length === 'medium' ? 26 : 38;
        const tailSpread = length === 'short' ? 7 : length === 'medium' ? 11 : 13;
        return (
          <g>
            {/* Left & Right side tails */}
            <path
              d={`M 27 36 C ${16 - tailSpread * 0.3} 38 ${12 - tailSpread * 0.4} ${38 + tailLen * 0.5} ${17 - tailSpread * 0.2} ${38 + tailLen} C ${23} ${38 + tailLen + 3} 28 ${38 + tailLen - 4} 28 ${38 + tailLen * 0.55} Z`}
              fill={hair}
              stroke={stroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d={`M 73 36 C ${84 + tailSpread * 0.3} 38 ${88 + tailSpread * 0.4} ${38 + tailLen * 0.5} ${83 + tailSpread * 0.2} ${38 + tailLen} C ${77} ${38 + tailLen + 3} 72 ${38 + tailLen - 4} 72 ${38 + tailLen * 0.55} Z`}
              fill={hair}
              stroke={stroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Hair ties */}
            <circle cx="27" cy="36" r="3.2" fill="#f43f5e" stroke={stroke} strokeWidth="1.3" />
            <circle cx="73" cy="36" r="3.2" fill="#f43f5e" stroke={stroke} strokeWidth="1.3" />
          </g>
        );
      }

      if (style === 'blackpower') {
        const scale = length === 'short' ? 0.88 : length === 'medium' ? 1.04 : 1.22;
        return (
          <g transform={`translate(50 38) scale(${scale}) translate(-50 -38)`} fill={hair} stroke={stroke} strokeWidth="1.7">
            <circle cx="28" cy="40" r="12" />
            <circle cx="34" cy="24" r="13" />
            <circle cx="50" cy="19" r="14.5" />
            <circle cx="66" cy="24" r="13" />
            <circle cx="72" cy="40" r="12" />
            <circle cx="26" cy="54" r="9.5" />
            <circle cx="74" cy="54" r="9.5" />
          </g>
        );
      }

      if (style === 'braided') {
        const braidEnd = length === 'short' ? 60 : length === 'medium' ? 74 : 88;
        const segments = length === 'short' ? 3 : length === 'medium' ? 5 : 7;
        return (
          <g>
            {[24, 30, 70, 76].map((bx, bIdx) => (
              <g key={bx}>
                {Array.from({ length: segments }).map((_, sIdx) => {
                  const cy = 42 + sIdx * ((braidEnd - 44) / segments);
                  return (
                    <ellipse
                      key={sIdx}
                      cx={bx + (bIdx < 2 ? -1 : 1) * (sIdx % 2 === 0 ? 0.6 : -0.6)}
                      cy={cy}
                      rx="3.3"
                      ry="3.6"
                      fill={sIdx % 2 === 0 ? hair : hairShadow}
                      stroke={stroke}
                      strokeWidth="1.25"
                    />
                  );
                })}
                <circle
                  cx={bx}
                  cy={braidEnd - 3}
                  r="2.1"
                  fill={bIdx % 2 === 0 ? '#f59e0b' : '#38bdf8'}
                  stroke={stroke}
                  strokeWidth="0.9"
                />
              </g>
            ))}
          </g>
        );
      }

      if (style === 'dreadlocks') {
        const locEnd = length === 'short' ? 59 : length === 'medium' ? 74 : 89;
        return (
          <g>
            {[21, 25.5, 30, 70, 74.5, 79].map((lx, i) => (
              <g key={lx}>
                <path
                  d={`M ${lx} 36 Q ${lx + (i < 3 ? -2 : 2)} ${(36 + locEnd) / 2} ${lx + (i < 3 ? -3 : 3)} ${locEnd}`}
                  fill="none"
                  stroke={i % 2 === 0 ? hair : hairShadow}
                  strokeWidth="4.4"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${lx} 36 Q ${lx + (i < 3 ? -2 : 2)} ${(36 + locEnd) / 2} ${lx + (i < 3 ? -3 : 3)} ${locEnd}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeDasharray="4 2.5"
                />
              </g>
            ))}
          </g>
        );
      }

      if (style === 'angel-curls') {
        const yEnd = length === 'short' ? 54 : length === 'medium' ? 68 : 82;
        return (
          <g fill={hair} stroke={stroke} strokeWidth="1.6">
            <circle cx="29" cy="48" r="7" />
            <circle cx="71" cy="48" r="7" />
            {length !== 'short' && (
              <>
                <circle cx="26" cy="59" r="7.5" />
                <circle cx="74" cy="59" r="7.5" />
              </>
            )}
            {length === 'long' && (
              <>
                <circle cx="28" cy={yEnd - 10} r="7.5" />
                <circle cx="72" cy={yEnd - 10} r="7.5" />
              </>
            )}
          </g>
        );
      }

      if (style === 'mohawk' && length === 'long') {
        return (
          <path
            d="M 42 48 L 38 82 L 50 78 L 62 82 L 58 48 Z"
            fill={hairShadow}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        );
      }

      if ((style === 'messy' || style === 'tousled') && length !== 'short') {
        const yEnd = length === 'medium' ? 64 : 78;
        return (
          <path
            d={`M 27 42 L 21 56 L 26 58 L 22 ${yEnd} L 34 ${yEnd - 6} H 66 L 78 ${yEnd} L 74 58 L 79 56 L 73 42 Z`}
            fill={hairShadow}
            stroke={stroke}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        );
      }

      return null;
    };

    const renderFrontHair = () => {
      if (style === 'wavy') {
        return (
          <g>
            <path
              d="M 26 42 C 25 22 40 16 54 18 C 66 19 74 27 74 42 C 69 31 61 27 56 26 C 53 31 46 36 41 34 C 36 33 31 35 26 42 Z"
              fill={hair}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path
              d="M 55 24 C 46 25 40 31 43 37 C 46 40 50 38 49 34"
              fill={hair}
              stroke={stroke}
              strokeWidth="1.55"
              strokeLinecap="round"
            />
            <path d="M 33 27 Q 42 21 52 22" fill="none" stroke={hairHighlight} strokeWidth="2" strokeLinecap="round" />
            <path d="M 58 22 Q 66 25 70 33" fill="none" stroke={hairHighlight} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'curly') {
        return (
          <g fill={hair} stroke={stroke} strokeWidth="1.75">
            <circle cx="33" cy="31" r="8" />
            <circle cx="43" cy="24.5" r="9" />
            <circle cx="56" cy="24" r="9.5" />
            <circle cx="66" cy="30" r="8" />
            <path d="M 41 23 Q 50 18.5 60 23.5" fill="none" stroke={hairHighlight} strokeWidth="2.1" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'coiled') {
        return (
          <g fill={hair} stroke={stroke} strokeWidth="1.5">
            <circle cx="32" cy="33" r="4.8" />
            <circle cx="38.5" cy="27.5" r="5.2" />
            <circle cx="46" cy="25" r="5.4" />
            <circle cx="54" cy="25" r="5.4" />
            <circle cx="61.5" cy="27.5" r="5.2" />
            <circle cx="68" cy="33" r="4.8" />
            <circle cx="43" cy="31.5" r="4.1" />
            <circle cx="51" cy="31" r="4.3" />
            <circle cx="58.5" cy="31.5" r="4.1" />
            <path d="M 40 27 A 2.2 2.2 0 1 1 38 29" fill="none" stroke={hairHighlight} strokeWidth="1.3" strokeLinecap="round" />
            <path d="M 52 25.5 A 2.2 2.2 0 1 1 50 27.5" fill="none" stroke={hairHighlight} strokeWidth="1.3" strokeLinecap="round" />
            <path d="M 62 28.5 A 2.2 2.2 0 1 1 60 30.5" fill="none" stroke={hairHighlight} strokeWidth="1.3" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'ringlets') {
        return (
          <g>
            <path
              d="M 28 40 C 29 22 42 18 50 18 C 58 18 71 22 72 40 C 66 32 58 30 50 27 C 42 30 34 32 28 40 Z"
              fill={hair}
              stroke={stroke}
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
            <path d="M 35 28 C 33 34 38 38 40 33" fill="none" stroke={hairHighlight} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M 65 28 C 67 34 62 38 60 33" fill="none" stroke={hairHighlight} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'messy') {
        const spikeH = length === 'short' ? 14 : length === 'medium' ? 11 : 9;
        return (
          <g>
            <path
              d={`M 28 42 C 26 25 36 18 45 20 L 49 ${spikeH} L 54 20 L 59 ${spikeH + 2} L 62 22 C 69 22 74 30 72 42 C 66 31 59 30 53 35 L 48 29 L 42 35 C 37 30 32 34 28 42 Z`}
              fill={hair}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M 38 24 L 44 21 M 55 24 L 62 23" fill="none" stroke={hairHighlight} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'straight' || style === 'pigtails') {
        return (
          <g>
            <path
              d="M 28 41 C 28 22 42 18 50 18 C 58 18 72 22 72 41 C 64 31 55 28 50 26 C 45 28 36 31 28 41 Z"
              fill={hair}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <line x1="50" y1="19" x2="50" y2="27" stroke={hairShadow} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M 35 25 Q 42 22 47 23 M 53 23 Q 58 22 65 25" fill="none" stroke={hairHighlight} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'short') {
        const topY = length === 'short' ? 21 : length === 'medium' ? 19 : 17;
        return (
          <g>
            <path
              d={`M 29 40 C 29 ${topY + 4} 40 ${topY} 50 ${topY} C 60 ${topY} 71 ${topY + 4} 71 40 C 65 32 58 30 50 30 C 42 30 35 32 29 40 Z`}
              fill={hair}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M 37 26 Q 50 23 63 26" fill="none" stroke={hairHighlight} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'classic') {
        return (
          <g>
            <path
              d="M 29 40 C 29 22 41 18 53 18 C 65 18 72 25 71 40 C 66 31 57 29 46 31 C 38 32 33 34 29 40 Z"
              fill={hair}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M 36 27 Q 45 21 61 24" fill="none" stroke={hairHighlight} strokeWidth="1.9" strokeLinecap="round" />
            <line x1="39" y1="22" x2="36" y2="30" stroke={hairShadow} strokeWidth="1.3" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'tousled') {
        return (
          <g>
            <path
              d="M 28 42 C 26 24 37 18 50 18 C 63 18 74 24 72 42 C 66 33 61 32 56 36 C 51 31 46 32 41 37 C 37 32 32 34 28 42 Z"
              fill={hair}
              stroke={stroke}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M 45 18 Q 50 12 56 17" fill="none" stroke={hair} strokeWidth="2.4" strokeLinecap="round" />
            <path d="M 35 26 Q 48 21 62 26" fill="none" stroke={hairHighlight} strokeWidth="1.7" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'blackpower') {
        return (
          <g fill={hair} stroke={stroke} strokeWidth="1.65">
            <path d="M 27 38 C 25 21 37 14 50 14 C 63 14 75 21 73 38 C 66 30 58 28 50 29 C 42 28 34 30 27 38 Z" />
            <path d="M 38 22 A 3 3 0 1 1 35 24" fill="none" stroke={hairHighlight} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M 51 19 A 3 3 0 1 1 48 21" fill="none" stroke={hairHighlight} strokeWidth="1.4" strokeLinecap="round" />
            <path d="M 63 23 A 3 3 0 1 1 60 25" fill="none" stroke={hairHighlight} strokeWidth="1.4" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'braided') {
        return (
          <g>
            <path
              d="M 28 39 C 29 22 41 18 50 18 C 59 18 71 22 72 39 C 65 32 58 29 50 28 C 42 29 35 32 28 39 Z"
              fill={hair}
              stroke={stroke}
              strokeWidth="1.75"
            />
            {/* Crisp cornrow lines */}
            <path d="M 40 20 Q 37 27 33 34" fill="none" stroke={hairShadow} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 50 18.5 V 28" fill="none" stroke={hairShadow} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M 60 20 Q 63 27 67 34" fill="none" stroke={hairShadow} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      }

      if (style === 'dreadlocks') {
        return (
          <g fill={hair} stroke={stroke} strokeWidth="1.6">
            <rect x="33" y="21" width="6.5" height="14" rx="3.2" transform="rotate(14 36 28)" />
            <rect x="41" y="18" width="6.5" height="14" rx="3.2" transform="rotate(5 44 25)" />
            <rect x="52" y="18" width="6.5" height="14" rx="3.2" transform="rotate(-5 55 25)" />
            <rect x="60" y="21" width="6.5" height="14" rx="3.2" transform="rotate(-14 63 28)" />
          </g>
        );
      }

      if (style === 'angel-curls') {
        return (
          <g fill={hair} stroke={stroke} strokeWidth="1.65">
            <circle cx="33" cy="30" r="6.8" />
            <circle cx="42" cy="24" r="7.5" />
            <circle cx="51" cy="22.5" r="7.8" />
            <circle cx="60" cy="24" r="7.5" />
            <circle cx="67" cy="30" r="6.8" />
            {/* Forehead angel swirl */}
            <path d="M 53 27 C 47 28 45 34 49 36 C 52 37 54 34 51 32" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M 41 22 Q 50 18 60 22" fill="none" stroke={hairHighlight} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      }

      // mohawk
      const crestTop = length === 'short' ? 11 : length === 'medium' ? 6 : 3;
      return (
        <g>
          <path d="M 30 39 Q 32 30 39 27 L 39 33 Q 33 35 30 39 Z" fill={hair} fillOpacity="0.45" />
          <path d="M 70 39 Q 68 30 61 27 L 61 33 Q 67 35 70 39 Z" fill={hair} fillOpacity="0.45" />
          <path
            d={`M 42 30 L 41 ${crestTop + 7} L 46 ${crestTop + 13} L 50 ${crestTop} L 54 ${crestTop + 13} L 59 ${crestTop + 6} L 58 30 Q 50 28 42 30 Z`}
            fill={hair}
            stroke={stroke}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d={`M 49 ${crestTop + 9} L 50 ${crestTop + 3} L 52 ${crestTop + 9}`} fill="none" stroke={hairHighlight} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    };

    return (
      <g transform={`translate(0, ${bodyYOffset})`}>
        {renderBackHair()}
        {renderHumanCoat()}

        {/* Neck with chin shadow */}
        <rect x="45" y="59" width="10" height="9" rx="3" fill={skin} stroke={stroke} strokeWidth="1.5" />
        <path d="M 45.5 62 Q 50 64.5 54.5 62" fill="none" stroke={skinShadow} strokeWidth="2.4" strokeLinecap="round" />

        {/* Detailed Ears */}
        <ellipse cx="29.5" cy="46" rx="3.4" ry="4.8" fill={skin} stroke={stroke} strokeWidth="1.6" />
        <path d="M 29.2 44.2 Q 28 46 29.6 47.8" fill="none" stroke={skinShadow} strokeWidth="1.3" strokeLinecap="round" />
        <ellipse cx="70.5" cy="46" rx="3.4" ry="4.8" fill={skin} stroke={stroke} strokeWidth="1.6" />
        <path d="M 70.8 44.2 Q 72 46 70.4 47.8" fill="none" stroke={skinShadow} strokeWidth="1.3" strokeLinecap="round" />

        {/* Defined Face Shape + Subtle Cheek/Jaw Shading */}
        <ellipse cx="50" cy="45" rx="20.2" ry="19.8" fill={skin} stroke={stroke} strokeWidth="2" />
        <path d="M 35 55 Q 50 63 65 55" fill="none" stroke={skinShadow} strokeWidth="1.4" strokeOpacity="0.45" strokeLinecap="round" />

        {/* Rosy Cheeks */}
        <ellipse cx="36.5" cy="50.5" rx="3.8" ry="2.1" fill="#f43f5e" fillOpacity="0.26" />
        <ellipse cx="63.5" cy="50.5" rx="3.8" ry="2.1" fill="#f43f5e" fillOpacity="0.26" />

        {/* Eyes & Refined Eyebrows */}
        {renderEyes(42, 58, 44, isGirl ? 4.4 : 4.2, isGirl ? '#3b261d' : '#1e293b', isGirl)}
        <path d="M 36.8 37.2 Q 42 34.8 46.2 37.4" fill="none" stroke={hairShadow} strokeWidth="1.95" strokeLinecap="round" />
        <path d="M 53.8 37.4 Q 58 34.8 63.2 37.2" fill="none" stroke={hairShadow} strokeWidth="1.95" strokeLinecap="round" />

        {/* Glasses */}
        {renderGlassesOverlay(42, 58, 44, 6.2)}

        {/* Defined Cartoon Nose & Expressive Lips */}
        <path d="M 49.5 46.5 Q 51.8 49.3 49.2 50.6" fill="none" stroke={skinShadow} strokeWidth="1.7" strokeLinecap="round" />
        {paused ? (
          <circle cx="50" cy="55.5" r="2.2" fill="#be123c" fillOpacity="0.55" />
        ) : (
          <g>
            <path d="M 44 54.5 Q 50 59.5 56 54.5" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" />
            {isGirl && (
              <path d="M 46.8 56.2 Q 50 58 53.2 56.2" fill="none" stroke="#fb7185" strokeWidth="1.4" strokeLinecap="round" />
            )}
          </g>
        )}

        {/* Front Hair Top */}
        {renderFrontHair()}

        {/* Headwear */}
        {renderHeadwearOverlay(23)}

        {/* Animated Arms / Hands */}
        {isHairAnim && (
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-6 72 62; 8 72 62; -6 72 62" dur="0.85s" repeatCount="indefinite" />
            <path d="M 70 72 Q 80 56 71 38" fill="none" stroke={sleeveColor} strokeWidth="6.5" strokeLinecap="round" />
            <path d="M 70 72 Q 80 56 71 38" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="71" cy="36" r="4.2" fill={skin} stroke={stroke} strokeWidth="1.6" />
          </g>
        )}

        {isAdjustClothes && (
          <g>
            <animateTransform attributeName="transform" type="translate" values="0,0; 2,-2; 0,0" dur="0.7s" repeatCount="indefinite" />
            <path d="M 30 76 Q 38 69 44 72" fill="none" stroke={sleeveColor} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M 30 76 Q 38 69 44 72" fill="none" stroke={stroke} strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="44" cy="72" r="3.8" fill={skin} stroke={stroke} strokeWidth="1.4" />
          </g>
        )}

        {isHandFace && (
          <g>
            <path d="M 30 74 Q 28 60 40 57" fill="none" stroke={sleeveColor} strokeWidth="6" strokeLinecap="round" />
            <path d="M 30 74 Q 28 60 40 57" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="41" cy="56" r="4" fill={skin} stroke={stroke} strokeWidth="1.6" />
          </g>
        )}

        {isWave && (
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-12 72 74; 14 72 74; -12 72 74" dur="0.55s" repeatCount="indefinite" />
            <path d="M 71 74 L 83 56" fill="none" stroke={sleeveColor} strokeWidth="6.5" strokeLinecap="round" />
            <path d="M 71 74 L 83 56" fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="84" cy="54" r="4.5" fill={skin} stroke={stroke} strokeWidth="1.6" />
          </g>
        )}
      </g>
    );
  };

  const renderAnimatedAnimalTail = (
    cx: number,
    cy: number,
    d: string,
    fill: string,
    extraStroke?: string
  ) => {
    const isTailPlay = !paused && anim === 'tail-play';
    return (
      <g>
        {!paused && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            values={isTailPlay ? `-22 ${cx} ${cy}; 24 ${cx} ${cy}; -22 ${cx} ${cy}` : `-6 ${cx} ${cy}; 8 ${cx} ${cy}; -6 ${cx} ${cy}`}
            dur={isTailPlay ? '0.38s' : '2.2s'}
            repeatCount="indefinite"
          />
        )}
        <path d={d} fill={fill} stroke={extraStroke || stroke} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  };

  const renderBeagle = () => {
    const bodyY = paused ? 8 : 0;
    const bodyColor = customAnimal || '#ffffff';
    const headColor = customAnimal || '#d97706';
    const earColor = customAnimal ? stroke : '#92400e';

    return (
      <g transform={`translate(0, ${bodyY})`}>
        {/* Wagging Tail */}
        {renderAnimatedAnimalTail(68, 82, 'M 67 84 Q 84 74 82 62 Q 75 68 68 78 Z', headColor)}

        {/* Beagle body */}
        <path d="M 28 94 C 28 73 36 66 50 66 C 64 66 72 73 72 94 Z" fill={bodyColor} stroke={stroke} strokeWidth="2" />
        <path d="M 31 85 C 33 73 39 68 44 68 L 41 92 Z" fill="#1e293b" fillOpacity="0.85" />
        {renderAnimalProfessionGarb()}

        {/* Red Collar */}
        <rect x="37" y="65" width="26" height="6" rx="3" fill="#dc2626" stroke={stroke} strokeWidth="1.5" />
        <circle cx="50" cy="72" r="3.2" fill="#facc15" stroke={stroke} strokeWidth="1.2" />

        {/* Floppy Beagle Ears */}
        <ellipse cx="26" cy="51" rx="7.5" ry="15" transform="rotate(14 26 51)" fill={earColor} stroke={stroke} strokeWidth="2" />
        <ellipse cx="74" cy="51" rx="7.5" ry="15" transform="rotate(-14 74 51)" fill={earColor} stroke={stroke} strokeWidth="2" />

        {/* Head */}
        <ellipse cx="50" cy="45" rx="20" ry="19" fill={headColor} stroke={stroke} strokeWidth="2" />
        <path d="M 47 27 L 53 27 L 52 43 L 48 43 Z" fill="#ffffff" />
        <ellipse cx="50" cy="53" rx="13" ry="9.5" fill="#ffffff" stroke={stroke} strokeWidth="1.4" />
        {renderEyes(41, 59, 42, 4.3, '#3b261d')}
        {renderGlassesOverlay(41, 59, 42, 6.2)}
        <ellipse cx="50" cy="50.5" rx="4.5" ry="3.2" fill="#1e293b" />
        {!paused && <path d="M 46 57 Q 50 63 54 57" fill="#fb7185" stroke={stroke} strokeWidth="1.5" />}
        {renderHeadwearOverlay(24)}
      </g>
    );
  };

  const renderCockatiel = () => {
    const bodyY = paused ? 8 : 0;
    const bodyTone = customAnimal || '#64748b';
    const headTone = customAnimal ? '#f8fafc' : '#ffffff';

    return (
      <g transform={`translate(0, ${bodyY})`}>
        {/* Animated Tail Feathers */}
        {renderAnimatedAnimalTail(30, 86, 'M 32 86 L 17 95 L 25 80 Z', bodyTone)}

        {/* Soft Pale-Yellow Tinted Cockatiel Crest (Topete levemente amarelo!) */}
        <path
          d="M 48 25 C 43 12 33 11 26 16 C 34 17 41 21 44 26 Z"
          fill="#fef08a"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M 52 24 C 50 11 40 7 31 10 C 40 13 46 18 48 25 Z"
          fill="#fde047"
          stroke={stroke}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        {/* Body */}
        <path d="M 29 94 C 28 65 36 56 50 56 C 64 56 72 65 71 94 Z" fill={bodyTone} stroke={stroke} strokeWidth="2" />
        <path d="M 32 72 C 31 80 33 88 38 91 C 38 82 37 74 32 72 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.2" />
        <path d="M 68 72 C 69 80 67 88 62 91 C 62 82 63 74 68 72 Z" fill="#f8fafc" stroke={stroke} strokeWidth="1.2" />
        {renderAnimalProfessionGarb()}

        {/* Whiteface Head */}
        <ellipse cx="50" cy="43" rx="18" ry="17.5" fill={headTone} stroke={stroke} strokeWidth="2" />
        {renderEyes(41, 59, 41, 5.4, '#0f172a')}
        {renderGlassesOverlay(41, 59, 41, 6.8)}
        <path d="M 46 47 Q 50 45 54 47 L 50 55 Z" fill="#cbd5e1" stroke={stroke} strokeWidth="1.8" strokeLinejoin="round" />
        {renderHeadwearOverlay(23)}
      </g>
    );
  };

  const renderMaineCoon = () => {
    const bodyY = paused ? 8 : 0;
    // Extra fluffy, cute chubby proportions + soft creamy-yellow default fur (#fde68a / #fcd34d)!
    const mainFur = customAnimal || '#fde68a';
    const richFur = customAnimal || '#fcd34d';
    const earInner = customAnimal ? '#e9d5ff' : '#fef3c7';
    const stripeColor = customAnimal ? stroke : '#d97706';

    return (
      <g transform={`translate(0, ${bodyY})`}>
        {/* Big Fluffy Animated Tail */}
        {renderAnimatedAnimalTail(
          70,
          84,
          'M 69 88 C 84 89 92 75 86 64 C 82 59 75 63 77 70 C 79 75 73 80 68 81 Z',
          richFur
        )}

        {/* Plump Fluffy Body */}
        <path
          d="M 22 94 C 20 71 32 62 50 62 C 68 62 80 71 78 94 Z"
          fill={mainFur}
          stroke={stroke}
          strokeWidth="2"
        />
        {/* Fluffy Cream-White Chest Ruff */}
        <path
          d="M 33 65 Q 37 78 42 84 Q 46 77 50 85 Q 54 77 58 84 Q 63 78 67 65 Z"
          fill="#fffbeb"
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        {/* Cute Chubby Front Paws */}
        <ellipse cx="38" cy="91" rx="6" ry="3.5" fill="#fffbeb" stroke={stroke} strokeWidth="1.4" />
        <ellipse cx="62" cy="91" rx="6" ry="3.5" fill="#fffbeb" stroke={stroke} strokeWidth="1.4" />

        {renderAnimalProfessionGarb()}

        {/* Fluffy Ears */}
        <polygon points="29,37 24,13 43,27" fill={richFur} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="71,37 76,13 57,27" fill={richFur} stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        <polygon points="31,33 27,19 39,27" fill={earInner} />
        <polygon points="69,33 73,19 61,27" fill={earInner} />
        <polyline points="23,13 21,8" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
        <polyline points="77,13 79,8" stroke={stroke} strokeWidth="2" strokeLinecap="round" />

        {/* Extra Fluffy Cheek Tufts + Chubby Round Head */}
        <ellipse cx="31" cy="48" rx="6" ry="5" fill={mainFur} stroke={stroke} strokeWidth="1.6" />
        <ellipse cx="69" cy="48" rx="6" ry="5" fill={mainFur} stroke={stroke} strokeWidth="1.6" />
        <ellipse cx="50" cy="45" rx="21.5" ry="19" fill={mainFur} stroke={stroke} strokeWidth="2" />

        {/* Forehead M Stripes */}
        <path d="M 43 31 L 47 35 L 50 30 L 53 35 L 57 31" fill="none" stroke={stripeColor} strokeWidth="2" strokeLinecap="round" />
        {/* Rosy Fluffy Muzzle */}
        <ellipse cx="45" cy="53" rx="6.5" ry="5.2" fill="#fffbeb" />
        <ellipse cx="55" cy="53" rx="6.5" ry="5.2" fill="#fffbeb" />
        {renderEyes(41, 59, 43, 4.7, '#15803d')}
        {renderGlassesOverlay(41, 59, 43, 6.4)}
        <polygon points="47.5,49 52.5,49 50,52" fill="#fb7185" stroke={stroke} strokeWidth="1.2" />
        <line x1="23" y1="49" x2="37" y2="51" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
        <line x1="23" y1="54" x2="37" y2="53.5" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
        <line x1="77" y1="49" x2="63" y2="51" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
        <line x1="77" y1="54" x2="63" y2="53.5" stroke={stroke} strokeWidth="1.3" strokeLinecap="round" />
        {renderHeadwearOverlay(23)}
      </g>
    );
  };

  const renderBurrowingOwl = () => {
    const bodyY = paused ? 8 : 0;
    const bodyTone = customAnimal || '#926239';
    const headTone = customAnimal || '#855832';
    return (
      <g transform={`translate(0, ${bodyY})`}>
        <ellipse cx="50" cy="74" rx="21" ry="19" fill={bodyTone} stroke={stroke} strokeWidth="2" />
        <ellipse cx="50" cy="77" rx="14" ry="13" fill="#e7d3b8" />
        <circle cx="44" cy="74" r="2" fill="#7c4f2b" />
        <circle cx="56" cy="74" r="2" fill="#7c4f2b" />
        <circle cx="50" cy="82" r="2" fill="#7c4f2b" />
        {renderAnimalProfessionGarb()}

        <ellipse cx="50" cy="44" rx="20" ry="17" fill={headTone} stroke={stroke} strokeWidth="2" />
        <path d="M 32 37 Q 41 30 49 38" fill="none" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
        <path d="M 51 38 Q 59 30 68 37" fill="none" stroke="#ffffff" strokeWidth="4.2" strokeLinecap="round" />
        {renderEyes(41, 59, 44, 5.2, '#d97706')}
        {renderGlassesOverlay(41, 59, 44, 6.7)}
        <polygon points="47,48 53,48 50,55" fill="#facc15" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" />
        {renderHeadwearOverlay(24)}
      </g>
    );
  };

  const renderHamster = () => {
    const bodyY = paused ? 8 : 0;
    const furTone = customAnimal || '#eab364';
    const creamTone = customAnimal ? '#faf5ff' : '#fffbeb';
    const earInner = '#fda4af';

    return (
      <g transform={`translate(0, ${bodyY})`}>
        {/* Plump Cute Hamster Body */}
        <path
          d="M 24 94 C 22 70 33 60 50 60 C 67 60 78 70 76 94 Z"
          fill={furTone}
          stroke={stroke}
          strokeWidth="2"
        />
        {/* Soft Cream Belly */}
        <ellipse cx="50" cy="80" rx="15" ry="13" fill={creamTone} />
        {/* Tiny Cute Front Paws */}
        <ellipse cx="38" cy="77" rx="5" ry="3.5" fill={creamTone} stroke={stroke} strokeWidth="1.4" />
        <ellipse cx="62" cy="77" rx="5" ry="3.5" fill={creamTone} stroke={stroke} strokeWidth="1.4" />
        {renderAnimalProfessionGarb()}

        {/* Round Hamster Ears */}
        <circle cx="31" cy="27" r="7.5" fill={furTone} stroke={stroke} strokeWidth="1.9" />
        <circle cx="69" cy="27" r="7.5" fill={furTone} stroke={stroke} strokeWidth="1.9" />
        <circle cx="31.5" cy="27.5" r="4" fill={earInner} />
        <circle cx="68.5" cy="27.5" r="4" fill={earInner} />

        {/* Chubby Round Head with Puffed Cheeks */}
        <ellipse cx="50" cy="45" rx="22.5" ry="18.5" fill={furTone} stroke={stroke} strokeWidth="2" />
        {/* Cream Forehead Stripe & Muzzle */}
        <path d="M 47 27 Q 50 35 50 43" fill="none" stroke={creamTone} strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="36" cy="51" rx="8.5" ry="6.5" fill={creamTone} />
        <ellipse cx="64" cy="51" rx="8.5" ry="6.5" fill={creamTone} />
        <ellipse cx="50" cy="52" rx="9" ry="7" fill={creamTone} />

        {/* Rosy Puffed Cheeks */}
        <ellipse cx="33" cy="51" rx="4.2" ry="2.6" fill="#fb7185" fillOpacity="0.4" />
        <ellipse cx="67" cy="51" rx="4.2" ry="2.6" fill="#fb7185" fillOpacity="0.4" />

        {/* Shiny Expressive Eyes */}
        {renderEyes(41, 59, 42, 4.4, '#1e293b')}
        {renderGlassesOverlay(41, 59, 42, 6.2)}

        {/* Cute Pink Button Nose, Smile & Whiskers */}
        <ellipse cx="50" cy="48.5" rx="3" ry="2.2" fill="#fb7185" stroke={stroke} strokeWidth="1.2" />
        <path d="M 46.5 53 Q 48.5 55.5 50 53 Q 51.5 55.5 53.5 53" fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" />
        <line x1="22" y1="48" x2="34" y2="50" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="22" y1="53" x2="34" y2="53" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="78" y1="48" x2="66" y2="50" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="78" y1="53" x2="66" y2="53" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        {renderHeadwearOverlay(23)}
      </g>
    );
  };

  const renderPaperclip = () => {
    const bodyY = paused ? 6 : 0;
    return (
      <g transform={`translate(0, ${bodyY})`}>
        {renderAnimalProfessionGarb()}
        <path
          d="M 36 86 V 34 A 15 15 0 0 1 66 34 V 78 A 10 10 0 0 1 46 78 V 42 A 5.5 5.5 0 0 1 57 42 V 72"
          fill="none"
          stroke="#475569"
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <path
          d="M 36 86 V 34 A 15 15 0 0 1 66 34 V 78 A 10 10 0 0 1 46 78 V 42 A 5.5 5.5 0 0 1 57 42 V 72"
          fill="none"
          stroke="#cbd5e1"
          strokeWidth="4.5"
          strokeLinecap="round"
        />
        <path d="M 36 25 Q 42 20 47 24" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M 54 24 Q 59 20 65 25" fill="none" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
        {renderEyes(42, 59, 34, 5.4, '#1d4ed8')}
        {renderGlassesOverlay(42, 59, 34, 6.8)}
        {renderHeadwearOverlay(19)}
      </g>
    );
  };

  const isWiggling = !paused && anim === 'body-wiggle';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className="overflow-visible select-none"
      aria-label={`Mascote I.A. ${config.name}`}
    >
      <g>
        {!paused && !isWiggling && (
          <animateTransform
            attributeName="transform"
            type="translate"
            values="0,0; 0,-2.5; 0,0"
            dur="3.2s"
            repeatCount="indefinite"
          />
        )}
        {isWiggling && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            values="-5 50 75; 5 50 75; -5 50 75"
            dur="0.5s"
            repeatCount="indefinite"
          />
        )}
        {config.species === 'girl' && renderGirlOrBoy(true)}
        {config.species === 'boy' && renderGirlOrBoy(false)}
        {config.species === 'dog' && renderBeagle()}
        {config.species === 'cockatiel' && renderCockatiel()}
        {config.species === 'cat' && renderMaineCoon()}
        {config.species === 'owl' && renderBurrowingOwl()}
        {config.species === 'hamster' && renderHamster()}
        {config.species === 'paperclip' && renderPaperclip()}
      </g>
      {renderPoseProps()}
      {renderSleepBubble()}
    </svg>
  );
};
