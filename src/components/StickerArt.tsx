interface StickerArtProps {
  stickerId: string;
  size?: number;
}

/**
 * Crisp die-cut vinyl sticker SVG illustrations with thick white borders and playful storybook shapes.
 */
export function StickerArt({ stickerId, size = 68 }: StickerArtProps) {
  const commonProps = {
    width: size,
    height: size,
    viewBox: '0 0 80 80',
    className: 'drop-shadow-[0_4px_6px_rgba(15,23,42,0.22)] select-none pointer-events-none',
    'aria-hidden': true as const,
  };

  switch (stickerId) {
    case 'golden-four':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#FBBF24" stroke="#D97706" strokeWidth="3" />
          <circle cx="40" cy="40" r="24" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 3" />
          <text
            x="40"
            y="50"
            textAnchor="middle"
            fill="#92400E"
            fontSize="32"
            fontWeight="800"
            fontFamily="Outfit, sans-serif"
          >
            4
          </text>
        </svg>
      );

    case 'happy-star':
      return (
        <svg {...commonProps}>
          <path
            d="M40 6 L49 27 L72 29 L55 44 L60 67 L40 55 L20 67 L25 44 L8 29 L31 27 Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="8"
            strokeLinejoin="round"
          />
          <path
            d="M40 10 L48 28 L68 30 L53 43 L57 63 L40 53 L23 63 L27 43 L12 30 L32 28 Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="34" cy="38" r="2.5" fill="#713F12" />
          <circle cx="46" cy="38" r="2.5" fill="#713F12" />
          <path d="M35 45 Q40 50 45 45" fill="none" stroke="#713F12" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'calm-cloud':
      return (
        <svg {...commonProps}>
          <path
            d="M22 58 H58 C66 58 71 52 71 45 C71 39 67 34 61 33 C59 23 50 17 40 17 C31 17 24 22 21 30 C14 31 9 37 9 44 C9 52 15 58 22 58 Z"
            fill="#FFFFFF"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinejoin="round"
          />
          <path
            d="M23 55 H57 C63 55 68 50 68 44 C68 39 64 35 58 34 C56 26 49 20 40 20 C32 20 26 25 23 32 C17 33 12 38 12 44 C12 50 17 55 23 55 Z"
            fill="#99F6E4"
            stroke="#0D9488"
            strokeWidth="2.5"
          />
          <path d="M31 39 Q34 36 37 39" fill="none" stroke="#115E59" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M43 39 Q46 36 49 39" fill="none" stroke="#115E59" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M36 45 Q40 49 44 45" fill="none" stroke="#115E59" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'number-rocket':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#EFF6FF" stroke="#2563EB" strokeWidth="2.5" />
          <path d="M40 14 C50 22 53 36 51 50 H29 C27 36 30 22 40 14 Z" fill="#2563EB" />
          <circle cx="40" cy="34" r="6" fill="#DBEAFE" stroke="#1D4ED8" strokeWidth="2" />
          <path d="M29 44 L21 53 L29 52 Z" fill="#F43F5E" />
          <path d="M51 44 L59 53 L51 52 Z" fill="#F43F5E" />
          <path d="M34 52 L40 65 L46 52 Z" fill="#F59E0B" />
        </svg>
      );

    case 'balance-owl':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#ECFDF5" stroke="#059669" strokeWidth="2.5" />
          <ellipse cx="40" cy="44" rx="18" ry="20" fill="#059669" />
          <ellipse cx="40" cy="49" rx="11" ry="12" fill="#D1FAE5" />
          <circle cx="33" cy="34" r="7" fill="#FFFFFF" stroke="#065F46" strokeWidth="2" />
          <circle cx="47" cy="34" r="7" fill="#FFFFFF" stroke="#065F46" strokeWidth="2" />
          <circle cx="33" cy="34" r="3" fill="#0F172A" />
          <circle cx="47" cy="34" r="3" fill="#0F172A" />
          <polygon points="40,38 36,43 44,43" fill="#F59E0B" />
        </svg>
      );

    case 'pond-frog':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#F0FDF4" stroke="#16A34A" strokeWidth="2.5" />
          <circle cx="29" cy="28" r="8" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <circle cx="51" cy="28" r="8" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <ellipse cx="40" cy="44" rx="22" ry="16" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <circle cx="29" cy="27" r="4" fill="#FFFFFF" />
          <circle cx="51" cy="27" r="4" fill="#FFFFFF" />
          <circle cx="29" cy="27" r="2" fill="#0F172A" />
          <circle cx="51" cy="27" r="2" fill="#0F172A" />
          <path d="M30 45 Q40 53 50 45" fill="none" stroke="#14532D" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );

    case 'magic-pencil':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#FFFBEB" stroke="#D97706" strokeWidth="2.5" />
          <g transform="rotate(-35 40 40)">
            <rect x="33" y="16" width="14" height="36" rx="2" fill="#FBBF24" stroke="#B45309" strokeWidth="2" />
            <rect x="33" y="14" width="14" height="8" rx="3" fill="#FB7185" stroke="#BE123C" strokeWidth="2" />
            <polygon points="33,52 47,52 40,65" fill="#FDE68A" stroke="#B45309" strokeWidth="2" />
            <polygon points="38,60 42,60 40,65" fill="#1E293B" />
          </g>
        </svg>
      );

    case 'story-bookworm':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#F5F3FF" stroke="#7C3AED" strokeWidth="2.5" />
          <path d="M18 30 Q29 24 40 31 Q51 24 62 30 V54 Q51 48 40 55 Q29 48 18 54 Z" fill="#FFFFFF" stroke="#6D28D9" strokeWidth="2.5" />
          <line x1="40" y1="31" x2="40" y2="55" stroke="#6D28D9" strokeWidth="2" />
          <circle cx="40" cy="24" r="6" fill="#A78BFA" stroke="#5B21B6" strokeWidth="2" />
          <circle cx="38" cy="23" r="1.3" fill="#1E1B4B" />
          <circle cx="42" cy="23" r="1.3" fill="#1E1B4B" />
        </svg>
      );

    case 'sunny-heart':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#FFF1F2" stroke="#E11D48" strokeWidth="2.5" />
          <path
            d="M40 58 C40 58 20 45 20 32 C20 24 26 20 32 20 C36 20 39 22 40 25 C41 22 44 20 48 20 C54 20 60 24 60 32 C60 45 40 58 40 58 Z"
            fill="#F43F5E"
            stroke="#BE123C"
            strokeWidth="2.5"
          />
          <circle cx="34" cy="34" r="2" fill="#FFFFFF" />
          <circle cx="46" cy="34" r="2" fill="#FFFFFF" />
          <path d="M36 41 Q40 45 44 41" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'streak-flame':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#FFF7ED" stroke="#EA580C" strokeWidth="2.5" />
          <path
            d="M40 14 C50 24 57 34 55 46 C53 56 46 62 40 62 C31 62 24 55 24 45 C24 37 29 31 33 27 C33 32 35 34 37 34 C35 26 36 20 40 14 Z"
            fill="#F97316"
            stroke="#C2410C"
            strokeWidth="2.2"
          />
          <path
            d="M40 34 C45 40 47 46 46 52 C45 56 42 58 40 58 C36 58 33 54 33 49 C33 43 36 38 40 34 Z"
            fill="#FDE047"
          />
        </svg>
      );

    case 'rainbow-crown':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#F0F9FF" stroke="#0284C7" strokeWidth="2.5" />
          <path
            d="M18 52 L22 26 L33 38 L40 22 L47 38 L58 26 L62 52 Z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="42" r="4" fill="#0EA5E9" />
          <circle cx="28" cy="44" r="3" fill="#F43F5E" />
          <circle cx="52" cy="44" r="3" fill="#10B981" />
        </svg>
      );

    case 'music-bird':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#F0F9FF" stroke="#0284C7" strokeWidth="2.5" />
          <ellipse cx="42" cy="45" rx="17" ry="13" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.2" />
          <circle cx="30" cy="34" r="10" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.2" />
          <polygon points="18,35 23,31 23,38" fill="#F59E0B" />
          <circle cx="28" cy="32" r="2.2" fill="#0F172A" />
          <path d="M38 42 Q47 36 53 45 Q45 50 38 42 Z" fill="#0284C7" />
          <path d="M55 24 L59 22 V31" fill="none" stroke="#F43F5E" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="57" cy="32" r="2.5" fill="#F43F5E" />
        </svg>
      );

    case 'cozy-tent':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#FFF7ED" stroke="#EA580C" strokeWidth="2.5" />
          <polygon points="40,18 16,58 64,58" fill="#FB923C" stroke="#C2410C" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="40,34 30,58 50,58" fill="#FEF3C7" stroke="#C2410C" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="54" cy="26" r="4" fill="#FACC15" />
        </svg>
      );

    case 'happy-unicorn':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#FAF5FF" stroke="#9333EA" strokeWidth="2.5" />
          <polygon points="40,11 35,26 45,26" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="40" cy="43" rx="17" ry="16" fill="#FFFFFF" stroke="#9333EA" strokeWidth="2.2" />
          <path d="M24 38 C20 30 26 24 34 26" fill="none" stroke="#F472B6" strokeWidth="5" strokeLinecap="round" />
          <path d="M46 26 C54 24 60 30 56 38" fill="none" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
          <circle cx="34" cy="40" r="2.3" fill="#1E1B4B" />
          <circle cx="46" cy="40" r="2.3" fill="#1E1B4B" />
          <ellipse cx="40" cy="49" rx="7" ry="4.5" fill="#FBCFE8" />
        </svg>
      );

    case 'friendly-dino':
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#F0FDF4" stroke="#16A34A" strokeWidth="2.5" />
          <path d="M24 58 V42 C24 27 33 20 44 20 C54 20 59 27 57 35 C56 40 50 42 46 42 V58 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.3" strokeLinejoin="round" />
          <polygon points="24,29 19,33 24,36" fill="#FACC15" />
          <polygon points="24,38 19,42 24,45" fill="#FACC15" />
          <circle cx="46" cy="29" r="2.5" fill="#0F172A" />
          <path d="M44 36 Q50 39 54 35" fill="none" stroke="#14532D" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'seashell-gem':
    default:
      return (
        <svg {...commonProps}>
          <circle cx="40" cy="40" r="35" fill="#FFFFFF" />
          <circle cx="40" cy="40" r="30" fill="#F0FDFA" stroke="#0D9488" strokeWidth="2.5" />
          <path
            d="M20 46 C18 30 28 20 40 20 C52 20 62 30 60 46 L48 56 H32 Z"
            fill="#FDBA74"
            stroke="#C2410C"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <line x1="40" y1="21" x2="40" y2="55" stroke="#C2410C" strokeWidth="2" />
          <line x1="30" y1="24" x2="35" y2="55" stroke="#C2410C" strokeWidth="1.8" />
          <line x1="50" y1="24" x2="45" y2="55" stroke="#C2410C" strokeWidth="1.8" />
        </svg>
      );
  }
}
