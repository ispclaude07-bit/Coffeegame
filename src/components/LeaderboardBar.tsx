import { Flame } from 'lucide-react';
import { MpPlayer } from '../types/multiplayer';

interface LeaderboardBarProps {
  players: MpPlayer[];
  myId: string | null;
  timeRemainingSec: number;
  isRushSurge: boolean;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function LeaderboardBar({
  players,
  myId,
  timeRemainingSec,
  isRushSurge,
}: LeaderboardBarProps) {
  const ranked = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.cupsServed - a.cupsServed;
  });

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 backdrop-blur-md transition-colors ${
        isRushSurge
          ? 'border border-[#FFD078]/70 bg-[#5C3116]/85'
          : 'border border-[#F3DFC1]/20 bg-[#23150C]/72'
      }`}
    >
      {/* Authoritative Match Clock */}
      <div className="flex items-center gap-3">
        <span
          className={`font-display text-2xl font-semibold tabular-nums ${
            isRushSurge ? 'text-[#FFD878]' : 'text-[#FFF8EC]'
          }`}
        >
          {formatTimer(timeRemainingSec)}
        </span>
        {isRushSurge && (
          <span className="inline-flex items-center gap-1 rounded-md bg-[#C47724] px-2 py-0.5 text-[11px] font-bold text-[#FFFBF4] whitespace-nowrap">
            <Flame className="h-3 w-3" aria-hidden="true" />
            2x Rush
          </span>
        )}
      </div>

      {/* Live Player Standings */}
      <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
        {ranked.map((p, idx) => {
          const isMe = p.id === myId;
          return (
            <div
              key={p.id}
              className={`flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs transition-all tabular-nums ${
                isMe
                  ? 'bg-[#F7F2E8] text-[#2D1E17] shadow-sm'
                  : 'bg-[#FFFDF9]/12 text-[#F7ECE0]'
              }`}
            >
              <span className="font-bold opacity-75">#{idx + 1}</span>
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/20"
                style={{ backgroundColor: p.apronColor }}
              />
              <span className="max-w-[92px] truncate font-semibold">
                {p.name}
              </span>
              <span
                className={`font-bold ${
                  isMe ? 'text-[#487355]' : 'text-[#FFE099]'
                }`}
              >
                {p.score}
              </span>
              {p.streak >= 2 && (
                <span className="font-semibold text-[#C47724]">
                  x{Math.min(2, 1 + (p.streak - 1) * 0.25).toFixed(2).replace(/\.?0+$/, '')}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
