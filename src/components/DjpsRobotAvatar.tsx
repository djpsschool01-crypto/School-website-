import React, { useState, useId } from 'react';

interface DjpsRobotAvatarProps {
  size?: 'fab' | 'header' | 'showcase';
  interactive?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<DjpsRobotAvatarProps['size']>, string> = {
  fab: 'h-[78px] w-[72px] sm:h-[88px] sm:w-[80px]',
  header: 'h-12 w-11',
  showcase: 'h-36 w-32',
};

/**
 * Animated 3D-shaded companion droid figure inspired by modern stage robotics
 * (sculpted porcelain dome, curved dark visor, blinking LED eyes, waving hand,
 * brass-gold articulated joints, soft orbital halo & pointer 3D parallax).
 */
export const DjpsRobotAvatar: React.FC<DjpsRobotAvatarProps> = ({
  size = 'fab',
  interactive = false,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hover: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Math.max(-14, Math.min(14, -py * 24)),
      ry: Math.max(-16, Math.min(16, px * 28)),
      hover: true,
    });
  };

  const handleLeave = () => {
    if (!interactive) return;
    setTilt({ rx: 0, ry: 0, hover: false });
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative inline-flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
      style={
        interactive
          ? {
              perspective: '600px',
            }
          : undefined
      }
      aria-hidden="true"
    >
      <div
        className="h-full w-full transition-transform duration-200 ease-out will-change-transform"
        style={
          interactive
            ? {
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.hover ? 1.08 : 1})`,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
      >
        <svg viewBox="0 0 120 132" className="h-full w-full overflow-visible drop-shadow-[0_12px_18px_rgba(15,39,77,0.35)]">
          <defs>
            {/* Sculpted ceramic white/ivory 3D shell */}
            <radialGradient id={`${uid}-shell`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="52%" stopColor="#EDF1F7" />
              <stop offset="85%" stopColor="#C8D3E4" />
              <stop offset="100%" stopColor="#94A7C4" />
            </radialGradient>

            {/* Torso ceramic navy-tinted underside */}
            <linearGradient id={`${uid}-torso`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="48%" stopColor="#E4EAF3" />
              <stop offset="100%" stopColor="#B1C0D6" />
            </linearGradient>

            {/* Deep glossy DJPS navy armor trim */}
            <linearGradient id={`${uid}-navy`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#264C87" />
              <stop offset="55%" stopColor="#0F274D" />
              <stop offset="100%" stopColor="#08152B" />
            </linearGradient>

            {/* Curved obsidian glass visor */}
            <linearGradient id={`${uid}-visor`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#1B2E4E" />
              <stop offset="42%" stopColor="#0A1324" />
              <stop offset="100%" stopColor="#040812" />
            </linearGradient>

            {/* Warm brass-gold metallic joints */}
            <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FCE69E" />
              <stop offset="45%" stopColor="#D4A63B" />
              <stop offset="100%" stopColor="#8E6714" />
            </linearGradient>

            {/* Expressive LED eye glow */}
            <radialGradient id={`${uid}-eye`} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#FFF7D6" />
              <stop offset="55%" stopColor="#FFD25A" />
              <stop offset="100%" stopColor="#35D0FF" />
            </radialGradient>

            {/* Orbital halo rim */}
            <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#35D0FF" stopOpacity="0" />
              <stop offset="35%" stopColor="#35D0FF" stopOpacity="0.65" />
              <stop offset="65%" stopColor="#FFD25A" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FFD25A" stopOpacity="0" />
            </linearGradient>

            {/* Visor glass reflection */}
            <linearGradient id={`${uid}-gloss`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Soft LED outer bloom */}
            <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.1" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Ground hovering shadow */}
          <ellipse
            cx="60"
            cy="122"
            rx="27"
            ry="5.5"
            fill="#0F274D"
            className="robot-shadow"
          />

          {/* Subtle tilted 3D orbital energy halo behind body */}
          {size !== 'header' && (
            <g className="robot-orbit" opacity="0.62">
              <ellipse
                cx="60"
                cy="76"
                rx="48"
                ry="13"
                fill="none"
                stroke={`url(#${uid}-ring)`}
                strokeWidth="1.6"
                strokeDasharray="65 18 12 22"
              />
            </g>
          )}

          {/* Main floating buddy figure */}
          <g className="robot-float">
            {/* Stubby balanced feet / hover thrusters */}
            <g>
              <ellipse cx="48" cy="112" rx="8.5" ry="5" fill={`url(#${uid}-navy)`} />
              <ellipse cx="48" cy="110.5" rx="6" ry="2.6" fill="#2A4E86" opacity="0.5" />
              <ellipse cx="48" cy="116" rx="4.2" ry="1.6" fill="#59D5FF" opacity="0.7" className="robot-core-pulse" />

              <ellipse cx="72" cy="112" rx="8.5" ry="5" fill={`url(#${uid}-navy)`} />
              <ellipse cx="72" cy="110.5" rx="6" ry="2.6" fill="#2A4E86" opacity="0.5" />
              <ellipse cx="72" cy="116" rx="4.2" ry="1.6" fill="#59D5FF" opacity="0.7" className="robot-core-pulse" />
            </g>

            {/* Left articulated resting arm */}
            <g>
              <circle cx="31" cy="79" r="5.5" fill={`url(#${uid}-gold)`} />
              <path
                d="M29 79 C21 84, 19 95, 24 101 C27 104, 33 102, 34 97 C34 92, 35 86, 36 82 Z"
                fill={`url(#${uid}-shell)`}
                stroke="#B5C3D8"
                strokeWidth="0.9"
              />
              <circle cx="28" cy="98" r="3.4" fill={`url(#${uid}-navy)`} />
            </g>

            {/* Right articulated waving arm */}
            <g className="robot-wave">
              <circle cx="89" cy="79" r="5.5" fill={`url(#${uid}-gold)`} />
              <path
                d="M88 77 C97 72, 104 61, 101 53 C99 48, 92 50, 91 55 C90 61, 86 69, 84 74 Z"
                fill={`url(#${uid}-shell)`}
                stroke="#B5C3D8"
                strokeWidth="0.9"
              />
              {/* Cute gold-rimmed hand palm */}
              <circle cx="96" cy="53" r="4.6" fill={`url(#${uid}-navy)`} stroke={`url(#${uid}-gold)`} strokeWidth="1.2" />
            </g>

            {/* Rounded ceramic torso */}
            <path
              d="M35 76 C35 67, 46 64, 60 64 C74 64, 85 67, 85 76 C85 95, 79 109, 60 109 C41 109, 35 95, 35 76 Z"
              fill={`url(#${uid}-torso)`}
              stroke="#B4C3D9"
              strokeWidth="1"
            />

            {/* Navy shoulder bib & brass collar */}
            <path
              d="M39 74 C44 68, 76 68, 81 74 C76 80, 44 80, 39 74 Z"
              fill={`url(#${uid}-navy)`}
            />
            <ellipse cx="60" cy="69" rx="14" ry="3.2" fill={`url(#${uid}-gold)`} />

            {/* Chest DJPS luminous emblem core */}
            <circle cx="60" cy="90" r="8.2" fill={`url(#${uid}-navy)`} stroke={`url(#${uid}-gold)`} strokeWidth="1.4" />
            <circle
              cx="60"
              cy="90"
              r="4.2"
              fill="#58D6FF"
              filter={`url(#${uid}-glow)`}
              className="robot-core-pulse"
            />
            <circle cx="58.7" cy="88.6" r="1.4" fill="#FFFFFF" opacity="0.9" />

            {/* Subtle belly contour shadow */}
            <path
              d="M44 102 C50 106, 70 106, 76 102"
              fill="none"
              stroke="#8DA0BC"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.55"
            />

            {/* Articulated head group (gentle expressive head tilt) */}
            <g className="robot-head-tilt">
              {/* Cute angled ear-antenna pods (BDX / NVIDIA stage droid vibe) */}
              <g>
                <line x1="34" y1="24" x2="26" y2="11" stroke={`url(#${uid}-navy)`} strokeWidth="3.2" strokeLinecap="round" />
                <circle cx="25" cy="10" r="4.2" fill={`url(#${uid}-gold)`} className="robot-antenna-pulse" />
                <circle cx="24" cy="9" r="1.3" fill="#FFF9DC" />

                <line x1="86" y1="24" x2="94" y2="11" stroke={`url(#${uid}-navy)`} strokeWidth="3.2" strokeLinecap="round" />
                <circle cx="95" cy="10" r="3.4" fill="#58D6FF" className="robot-antenna-pulse" />
                <circle cx="94.2" cy="9.2" r="1.1" fill="#FFFFFF" />
              </g>

              {/* Side ear-cup audio disks */}
              <rect x="19" y="34" width="8" height="20" rx="4" fill={`url(#${uid}-navy)`} stroke={`url(#${uid}-gold)`} strokeWidth="1.2" />
              <rect x="93" y="34" width="8" height="20" rx="4" fill={`url(#${uid}-navy)`} stroke={`url(#${uid}-gold)`} strokeWidth="1.2" />

              {/* Main sculpted dome head */}
              <rect
                x="24"
                y="18"
                width="72"
                height="50"
                rx="23"
                fill={`url(#${uid}-shell)`}
                stroke="#B5C3D8"
                strokeWidth="1.1"
              />

              {/* Top specular ceramic sheen */}
              <ellipse cx="48" cy="24" rx="18" ry="3.8" fill="#FFFFFF" opacity="0.88" />

              {/* Brass top crown crest accent */}
              <path
                d="M52 18 C55 15, 65 15, 68 18"
                fill={`url(#${uid}-gold)`}
              />

              {/* Deep curved obsidian glass visor */}
              <rect
                x="30"
                y="26"
                width="60"
                height="34"
                rx="15"
                fill={`url(#${uid}-visor)`}
                stroke="#2E4C7E"
                strokeWidth="1.2"
              />

              {/* Visor curved glass reflection */}
              <path
                d="M36 32 C42 28, 68 27, 81 31 C68 37, 46 39, 34 45 C32 40, 33 35, 36 32 Z"
                fill={`url(#${uid}-gloss)`}
              />

              {/* Expressive animated eyes (smile arcs on hover, blinking warm-LED ovals otherwise) */}
              <g filter={`url(#${uid}-glow)`}>
                {tilt.hover ? (
                  <>
                    <path
                      d="M41 43 Q47 35 53 43"
                      fill="none"
                      stroke="#FFE27A"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M67 43 Q73 35 79 43"
                      fill="none"
                      stroke="#FFE27A"
                      strokeWidth="3.6"
                      strokeLinecap="round"
                    />
                  </>
                ) : (
                  <g className="robot-blink">
                    <rect x="41" y="34" width="12" height="14" rx="6" fill={`url(#${uid}-eye)`} />
                    <circle cx="44.8" cy="38.2" r="2.1" fill="#FFFFFF" />
                    <rect x="67" y="34" width="12" height="14" rx="6" fill={`url(#${uid}-eye)`} />
                    <circle cx="70.8" cy="38.2" r="2.1" fill="#FFFFFF" />
                  </g>
                )}

                {/* Warm friendly mouth smile */}
                <path
                  d="M54 51.5 Q60 55.8 66 51.5"
                  fill="none"
                  stroke="#6EE7FF"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </g>

              {/* Soft rosy cheek glow dots inside visor */}
              <ellipse cx="38" cy="48.5" rx="3.2" ry="1.6" fill="#FF8A65" opacity="0.45" />
              <ellipse cx="82" cy="48.5" rx="3.2" ry="1.6" fill="#FF8A65" opacity="0.45" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
};
