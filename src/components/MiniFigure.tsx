import { Heart, Coffee, MessageCircle } from 'lucide-react';

interface MiniFigureProps {
  name: string;
  x: number;
  y: number;
  shirtColor: string;
  hairColor: string;
  skinColor: string;
  hairStyle?: 'bob' | 'bun' | 'short' | 'curly';
  isBarista?: boolean;
  apronColor?: string;
  carryingColor?: string | null;
  moodIcon?: 'none' | 'order' | 'waiting' | 'happy' | 'love' | 'meh' | 'bye';
  patiencePct?: number; // 0..100
  highlighted?: boolean;
  clickable?: boolean;
  isMoving?: boolean;
  facing?: 'left' | 'right';
  labelSub?: string;
  onClick?: () => void;
}

export function MiniFigure({
  name,
  x,
  y,
  shirtColor,
  hairColor,
  skinColor,
  hairStyle = 'short',
  isBarista = false,
  apronColor = '#487355',
  carryingColor = null,
  moodIcon = 'none',
  patiencePct,
  highlighted = false,
  clickable = false,
  isMoving = false,
  facing = 'right',
  labelSub,
  onClick,
}: MiniFigureProps) {
  const showPatienceBar =
    !isBarista &&
    patiencePct !== undefined &&
    (moodIcon === 'order' || moodIcon === 'waiting');

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!clickable}
      aria-label={clickable ? `${name} — click to interact` : name}
      className={`group absolute -translate-x-1/2 -translate-y-1/2 select-none transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#C47724] ${
        clickable
          ? 'cursor-pointer hover:scale-110 active:scale-95'
          : 'pointer-events-none cursor-default'
      } ${highlighted ? 'z-30' : 'z-20'}`}
      style={{
        left: `${x}%`,
        top: `${y}%`,
      }}
    >
      {/* Floating Speech / Mood Bubble */}
      {moodIcon !== 'none' && moodIcon !== 'bye' && (
        <div
          className={`pointer-events-none absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold shadow-sm whitespace-nowrap ${
            moodIcon === 'order'
              ? 'animate-bounce border-[#C47724] bg-[#FFF8EB] text-[#8F5012]'
              : moodIcon === 'waiting'
                ? 'border-[#2D1E17]/15 bg-[#FFFDF9] text-[#523A2E]'
                : moodIcon === 'love' || moodIcon === 'happy'
                  ? 'border-[#487355]/40 bg-[#EDF5EF] text-[#355A40]'
                  : 'border-[#8C4D3B]/30 bg-[#FAF0ED] text-[#8C4D3B]'
          }`}
        >
          {moodIcon === 'order' && (
            <>
              <MessageCircle className="h-2.5 w-2.5" aria-hidden="true" />
              <span>Order</span>
            </>
          )}
          {moodIcon === 'waiting' && (
            <>
              <Coffee className="h-2.5 w-2.5" aria-hidden="true" />
              <span>Brewing</span>
            </>
          )}
          {moodIcon === 'love' && (
            <Heart
              className="h-2.5 w-2.5 fill-[#C25A48] text-[#C25A48]"
              aria-hidden="true"
            />
          )}
          {moodIcon === 'happy' && <span>Tasty!</span>}
          {moodIcon === 'meh' && <span>Hmm</span>}
        </div>
      )}

      {/* Selection ring when pinned */}
      {highlighted && (
        <span
          aria-hidden="true"
          className="absolute inset-0 -m-1.5 rounded-full border-2 border-[#C47724] bg-[#C47724]/15"
        />
      )}

      {/* Cute Stylized Mini Figure SVG */}
      <div
        className={`relative h-12 w-10 transition-transform ${
          isMoving ? '-translate-y-0.5' : ''
        }`}
      >
        <svg
          viewBox="0 0 44 52"
          className="h-full w-full drop-shadow-[0_4px_5px_rgba(32,18,10,0.34)]"
        >
          {/* Soft floor shadow */}
          <ellipse cx="22" cy="46" rx="11" ry="4" fill="#2A190F" opacity="0.28" />

          {/* Legs */}
          <rect x="15" y="37" width="5" height="9" rx="2.5" fill="#3C2D24" />
          <rect x="24" y="37" width="5" height="9" rx="2.5" fill="#3C2D24" />

          {/* Torso / Sweater */}
          <rect
            x="11"
            y="21"
            width="22"
            height="19"
            rx="8"
            fill={shirtColor}
            stroke="#2B1B12"
            strokeWidth="1.2"
          />

          {/* Barista Apron */}
          {isBarista && (
            <g>
              <path
                d="M15 24 L29 24 L30 40 L14 40 Z"
                fill={apronColor}
                stroke="#2B1B12"
                strokeWidth="0.9"
              />
              <line x1="17" y1="21" x2="17" y2="25" stroke={apronColor} strokeWidth="2.2" />
              <line x1="27" y1="21" x2="27" y2="25" stroke={apronColor} strokeWidth="2.2" />
            </g>
          )}

          {/* Arms */}
          <circle cx="10.5" cy="29" r="3.4" fill={shirtColor} stroke="#2B1B12" strokeWidth="1" />
          <circle cx="33.5" cy="29" r="3.4" fill={shirtColor} stroke="#2B1B12" strokeWidth="1" />

          {/* Head */}
          <circle
            cx="22"
            cy="14"
            r="9.5"
            fill={skinColor}
            stroke="#2B1B12"
            strokeWidth="1.2"
          />

          {/* Hair styles */}
          {hairStyle === 'bun' && (
            <g>
              <circle cx="22" cy="3.5" r="4" fill={hairColor} />
              <path
                d="M12.5 13 C12.5 6, 31.5 6, 31.5 13 C29 9, 15 9, 12.5 13 Z"
                fill={hairColor}
              />
            </g>
          )}
          {hairStyle === 'bob' && (
            <path
              d="M12 16 C11.5 5.5, 32.5 5.5, 32 16 L30.5 19 C30 13, 28 9.5, 22 9.5 C16 9.5, 14 13, 13.5 19 Z"
              fill={hairColor}
            />
          )}
          {hairStyle === 'curly' && (
            <g fill={hairColor}>
              <circle cx="15" cy="9" r="4" />
              <circle cx="22" cy="6.5" r="4.5" />
              <circle cx="29" cy="9" r="4" />
              <circle cx="13" cy="13" r="3" />
              <circle cx="31" cy="13" r="3" />
            </g>
          )}
          {hairStyle === 'short' && (
            <path
              d="M12.5 13 C12.5 5.5, 31.5 5.5, 31.5 13 C28 9.5, 16 9.5, 12.5 13 Z"
              fill={hairColor}
            />
          )}

          {/* Friendly eyes */}
          <circle cx={facing === 'left' ? 18 : 19} cy="14.5" r="1.3" fill="#231710" />
          <circle cx={facing === 'left' ? 25 : 26} cy="14.5" r="1.3" fill="#231710" />
          {/* Gentle blush */}
          <circle cx="16.2" cy="16.8" r="1.5" fill="#D97E6A" opacity="0.32" />
          <circle cx="27.8" cy="16.8" r="1.5" fill="#D97E6A" opacity="0.32" />
          {/* Small smile */}
          <path
            d="M20 17.5 Q22 19 24 17.5"
            fill="none"
            stroke="#523123"
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Tiny steaming coffee cup when holding or carrying */}
          {carryingColor && (
            <g transform={facing === 'left' ? 'translate(4, 24)' : 'translate(30, 24)'}>
              <rect
                x="0"
                y="3"
                width="9"
                height="9"
                rx="2"
                fill="#F7F2E8"
                stroke="#3A261A"
                strokeWidth="1"
              />
              <rect x="1.5" y="4.2" width="6" height="2.4" rx="0.8" fill={carryingColor} />
            </g>
          )}
        </svg>
      </div>

      {/* Patience Mini Bar */}
      {showPatienceBar && (
        <div
          aria-hidden="true"
          className="mx-auto mt-0.5 h-1.5 w-9 overflow-hidden rounded-full bg-[#2B1B12]/25"
        >
          <div
            className={`h-full transition-all duration-150 ${
              patiencePct! > 45
                ? 'bg-[#487355]'
                : patiencePct! > 22
                  ? 'bg-[#D48A29]'
                  : 'bg-[#C24D3A]'
            }`}
            style={{ width: `${Math.max(0, Math.min(100, patiencePct!))}%` }}
          />
        </div>
      )}

      {/* Name tag */}
      <span
        className={`mt-0.5 block rounded bg-[#23150C]/78 px-1.5 py-px text-[10px] font-medium leading-tight text-[#FFF6E6] whitespace-nowrap ${
          isBarista ? 'bg-[#355A40]/92' : ''
        }`}
      >
        {labelSub ?? name}
      </span>
    </button>
  );
}
