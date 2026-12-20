import { evaluateCup } from '../data/ingredients';
import { CupDraft } from '../types/game';

interface CeramicCupProps {
  draft: CupDraft;
  size?: 'sm' | 'md' | 'lg';
  serving?: boolean;
}

export function CeramicCup({
  draft,
  size = 'md',
  serving = false,
}: CeramicCupProps) {
  const hasBase = draft.base !== null;
  const evaluated = hasBase ? evaluateCup(draft) : null;
  const isIced = draft.temperature === 'iced';
  const showSteam = hasBase && !isIced;
  const showArt = hasBase && !isIced && evaluated?.isMilky;

  const dimensions =
    size === 'sm'
      ? 'w-20 h-20'
      : size === 'lg'
        ? 'w-44 h-44'
        : 'w-32 h-32';

  return (
    <div
      className={`relative flex items-center justify-center select-none ${dimensions} ${
        serving ? 'animate-cup-serve' : ''
      }`}
    >
      <svg
        viewBox="0 0 160 160"
        className="h-full w-full drop-shadow-[0_10px_18px_rgba(43,27,18,0.28)]"
        role="img"
        aria-label={
          evaluated
            ? `${evaluated.name} in a ${isIced ? 'chilled glass' : 'ceramic mug'}`
            : 'Empty ceramic mug'
        }
      >
        {/* Warm wooden coaster */}
        <ellipse cx="78" cy="136" rx="50" ry="11" fill="#5A3925" opacity="0.55" />
        <ellipse cx="78" cy="133" rx="46" ry="9" fill="#8C5E3C" />
        <ellipse cx="78" cy="132" rx="42" ry="7.2" fill="#A6754F" />

        {/* Rising steam wisps for hot drinks */}
        {showSteam && (
          <g fill="none" stroke="#FFF6E5" strokeLinecap="round" strokeWidth="3">
            <path
              d="M60 44 C56 34, 65 26, 61 15"
              className="animate-steam"
              style={{ animationDelay: '0s' }}
              opacity="0.55"
            />
            <path
              d="M78 40 C73 29, 83 22, 79 11"
              className="animate-steam"
              style={{ animationDelay: '0.8s' }}
              opacity="0.65"
            />
            <path
              d="M96 44 C92 34, 100 26, 97 16"
              className="animate-steam"
              style={{ animationDelay: '1.6s' }}
              opacity="0.5"
            />
          </g>
        )}

        {isIced ? (
          /* Iced tumbler glass */
          <g>
            {/* Straw */}
            <path
              d="M94 64 L109 22"
              stroke="#C47724"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M94 64 L109 22"
              stroke="#E6B274"
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.65"
            />

            {/* Glass body outline */}
            <path
              d="M44 50 L51 126 C51 131, 64 134, 78 134 C92 134, 105 131, 105 126 L112 50 Z"
              fill="#F3EFE8"
              fillOpacity="0.65"
              stroke="#D8CDBB"
              strokeWidth="2.5"
            />

            {/* Beverage fill */}
            {evaluated && (
              <g>
                <path
                  d="M47 64 L52.5 124 C53 128.5, 64 131.5, 78 131.5 C92 131.5, 103 128.5, 103.5 124 L109 64 Z"
                  fill={evaluated.cupColor}
                />
                {/* Soft milk swirl band */}
                {evaluated.isMilky && (
                  <path
                    d="M49.5 89 Q78 96 106.5 86 L104.5 112 Q78 119 51.5 111 Z"
                    fill="#F7F1E5"
                    opacity="0.34"
                  />
                )}
                {/* Surface ellipse */}
                <ellipse
                  cx="78"
                  cy="64"
                  rx="31"
                  ry="6.5"
                  fill={evaluated.topColor}
                />
              </g>
            )}

            {/* Ice cubes */}
            {hasBase && (
              <g fill="#FFFDF8" fillOpacity="0.62" stroke="#FFFFFF" strokeWidth="1">
                <rect x="58" y="61" width="15" height="14" rx="3" transform="rotate(-12 65 68)" />
                <rect x="78" y="59" width="16" height="14" rx="3" transform="rotate(11 86 66)" />
                <rect x="68" y="75" width="14" height="13" rx="3" transform="rotate(4 75 81)" />
              </g>
            )}

            {/* Glass rim & reflection */}
            <ellipse
              cx="78"
              cy="50"
              rx="34"
              ry="7.5"
              fill="none"
              stroke="#FFFBF3"
              strokeWidth="2.5"
            />
            <path
              d="M52 58 L57 120"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.38"
            />
          </g>
        ) : (
          /* Warm ceramic stoneware mug */
          <g>
            {/* Mug handle */}
            <path
              d="M111 69 C132 69, 134 106, 108 109"
              fill="none"
              stroke="#E7DCCB"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M111 69 C129 69, 131 103, 108 106"
              fill="none"
              stroke="#C9BA9F"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.65"
            />

            {/* Ceramic body */}
            <path
              d="M40 58 L44 108 C45 123, 59 133, 78 133 C97 133, 111 123, 112 108 L116 58 Z"
              fill="#F3EBDD"
              stroke="#CEBFA8"
              strokeWidth="2"
            />
            {/* Warm speckled glaze band */}
            <path
              d="M42.2 88 L44 108 C45 123, 59 133, 78 133 C97 133, 111 123, 112 108 L113.8 88 Q78 96 42.2 88 Z"
              fill="#D9B996"
              opacity="0.45"
            />
            {/* Glaze highlight */}
            <path
              d="M50 68 L52 108"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              opacity="0.52"
            />

            {/* Mug interior rim */}
            <ellipse
              cx="78"
              cy="58"
              rx="38"
              ry="12"
              fill="#DDD1BE"
              stroke="#CEBFA8"
              strokeWidth="2"
            />

            {/* Liquid fill */}
            {evaluated ? (
              <ellipse
                cx="78"
                cy="60"
                rx="33.5"
                ry="9.5"
                fill={evaluated.cupColor}
              />
            ) : (
              <ellipse cx="78" cy="60" rx="33.5" ry="9.5" fill="#C2B39E" />
            )}

            {/* Subtle top sheen or latte art */}
            {evaluated && (
              <ellipse
                cx="78"
                cy="59.5"
                rx="28"
                ry="7"
                fill={evaluated.topColor}
                opacity={showArt ? 0.25 : 0.35}
              />
            )}

            {showArt && draft.latteArt === 'heart' && (
              <path
                d="M78 65.5 C78 65.5, 65 60.5, 68.5 55.8 C71 53, 76 54.8, 78 57.5 C80 54.8, 85 53, 87.5 55.8 C91 60.5, 78 65.5, 78 65.5 Z"
                fill="#FFF8EC"
                opacity="0.92"
              />
            )}

            {showArt && draft.latteArt === 'leaf' && (
              <g fill="#FFF8EC" opacity="0.9">
                <ellipse cx="78" cy="63" rx="9" ry="2" />
                <ellipse cx="78" cy="59.8" rx="7" ry="1.8" />
                <ellipse cx="78" cy="56.8" rx="5" ry="1.6" />
                <ellipse cx="78" cy="54.2" rx="3" ry="1.3" />
                <line
                  x1="78"
                  y1="52.5"
                  x2="78"
                  y2="66"
                  stroke="#FFF8EC"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </g>
            )}

            {showArt && draft.latteArt === 'swirl' && (
              <path
                d="M78 59.5 C74 58, 74 62, 78 62.5 C83 63, 85 58, 78 55.5 C70 53, 66 60, 74 64 C81 67, 92 63, 91 57"
                fill="none"
                stroke="#FFF8EC"
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.92"
              />
            )}
          </g>
        )}
      </svg>
    </div>
  );
}
