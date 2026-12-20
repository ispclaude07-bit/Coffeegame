import { Trophy, RotateCcw, LogOut } from 'lucide-react';
import { MpPlayer } from '../types/multiplayer';

interface ResultsPodiumProps {
  players: MpPlayer[];
  myId: string | null;
  roomCode: string;
  onRematch: () => void;
  onLeave: () => void;
}

export function ResultsPodium({
  players,
  myId,
  roomCode,
  onRematch,
  onLeave,
}: ResultsPodiumProps) {
  const ranked = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return b.perfectCups - a.perfectCups;
  });
  const winner = ranked[0];

  return (
    <section
      aria-label="Match results"
      className="animate-fade-up mx-auto w-full max-w-2xl rounded-2xl bg-[#F7F2E8]/96 p-7 text-[#2D1E17] shadow-[0_24px_60px_rgba(20,10,5,0.45)] backdrop-blur-sm sm:p-9"
    >
      <div className="flex items-center gap-2 text-xs text-[#6E5546] tabular-nums">
        <Trophy className="h-4 w-4 text-[#C47724]" aria-hidden="true" />
        <span>Match Complete · Room {roomCode}</span>
      </div>

      <h2 className="font-display mt-2 text-3xl font-semibold text-[#2D1E17] sm:text-4xl">
        {winner
          ? winner.id === myId
            ? 'You Won the Rush!'
            : `${winner.name} Takes First!`
          : 'Final Scoreboard'}
      </h2>

      <div className="mt-6 divide-y divide-[#2D1E17]/12 border-y border-[#2D1E17]/12">
        {ranked.map((p, idx) => (
          <div
            key={p.id}
            className={`flex flex-wrap items-center justify-between gap-3 py-3.5 ${
              p.id === myId ? 'bg-[#FFF5E2]/65 -mx-3 rounded-lg px-3' : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="font-display w-7 text-xl font-semibold text-[#8C6E58] tabular-nums">
                #{idx + 1}
              </span>
              <span
                className="h-4 w-4 rounded-full border border-[#2D1E17]/20"
                style={{ backgroundColor: p.apronColor }}
              />
              <div>
                <p className="text-sm font-semibold text-[#2D1E17]">
                  {p.name}
                  {p.id === myId && (
                    <span className="ml-1.5 text-xs font-normal text-[#6E5546]">
                      (You)
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#6E5546] tabular-nums">
                  {p.cupsServed} served · {p.perfectCups} exact · Best streak {p.bestStreak}
                </p>
              </div>
            </div>
            <span className="font-display text-2xl font-semibold text-[#487355] tabular-nums">
              {p.score} pts
            </span>
          </div>
        ))}
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onRematch}
          className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#C47724] px-6 py-2.5 text-sm font-semibold text-[#FFFBF4] shadow-sm transition-colors hover:bg-[#A9631A] whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Rematch
        </button>

        <button
          type="button"
          onClick={onLeave}
          className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border border-[#2D1E17]/18 bg-[#FFFDF9] px-5 py-2.5 text-sm font-medium text-[#2D1E17] transition-colors hover:bg-[#EDE4D3] whitespace-nowrap"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Leave Room
        </button>
      </div>
    </section>
  );
}
