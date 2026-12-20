import { useEffect, useState } from 'react';
import { Copy, Check, Users, Play, LogOut } from 'lucide-react';
import { RoomSnapshot, RoundDuration } from '../types/multiplayer';
import { cafeAudio } from '../utils/audio';

const APRON_CHOICES = [
  { hex: '#487355', label: 'Sage' },
  { hex: '#C47724', label: 'Amber' },
  { hex: '#566F82', label: 'Slate' },
  { hex: '#A15E52', label: 'Clay' },
  { hex: '#8A6A7C', label: 'Plum' },
  { hex: '#6E5546', label: 'Cedar' },
];

const DURATIONS: { value: RoundDuration; label: string }[] = [
  { value: 60, label: '60s Blitz' },
  { value: 90, label: '90s Rush' },
  { value: 120, label: '120s Shift' },
];

interface OpenRoomSummary {
  code: string;
  playerCount: number;
  roundDuration: RoundDuration;
}

interface MultiplayerLobbyProps {
  snapshot: RoomSnapshot | null;
  playerId: string | null;
  playerName: string;
  apronColor: string;
  roundDuration: RoundDuration;
  showRecipeGuides: boolean;
  connected: boolean;
  errorText: string | null;
  onChangeName: (name: string) => void;
  onChangeApron: (hex: string) => void;
  onChangeDuration: (dur: RoundDuration) => void;
  onChangeGuides: (show: boolean) => void;
  onCreateRoom: () => void;
  onJoinRoom: (code: string) => void;
  onConfigRoom: (dur: RoundDuration, showGuides: boolean) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
}

export function MultiplayerLobby({
  snapshot,
  playerId,
  playerName,
  apronColor,
  roundDuration,
  showRecipeGuides,
  connected,
  errorText,
  onChangeName,
  onChangeApron,
  onChangeDuration,
  onChangeGuides,
  onCreateRoom,
  onJoinRoom,
  onConfigRoom,
  onStartMatch,
  onLeaveRoom,
}: MultiplayerLobbyProps) {
  const [joinCode, setJoinCode] = useState(() => {
    if (typeof window === 'undefined') return '';
    return (new URLSearchParams(window.location.search).get('room') ?? '')
      .toUpperCase()
      .slice(0, 4);
  });
  const [copied, setCopied] = useState(false);
  const [openRooms, setOpenRooms] = useState<OpenRoomSummary[]>([]);

  useEffect(() => {
    if (snapshot) return;
    let active = true;
    const loadRooms = async () => {
      try {
        const res = await fetch(`${import.meta.env.VITE_SERVER_URL ?? ''}/api/rooms`);
        if (!res.ok) return;
        const data = (await res.json()) as { rooms?: OpenRoomSummary[] };
        if (active && Array.isArray(data.rooms)) {
          setOpenRooms(data.rooms);
        }
      } catch {
        // Ignore transient poll errors
      }
    };
    loadRooms();
    const timer = window.setInterval(loadRooms, 4000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [snapshot]);

  const handleCopyInvite = () => {
    if (!snapshot || typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?room=${snapshot.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    cafeAudio.playWoodTap();
    window.setTimeout(() => setCopied(false), 1800);
  };

  // Waiting Room View (once created/joined)
  if (snapshot && snapshot.phase === 'LOBBY') {
    const isHost = snapshot.hostId === playerId;
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 items-center px-5 py-8">
        <section className="animate-fade-up w-full rounded-2xl bg-[#F7F2E8]/96 p-6 text-[#2D1E17] shadow-[0_24px_60px_rgba(20,10,5,0.45)] backdrop-blur-sm sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#2D1E17]/12 pb-5">
            <div>
              <p className="text-xs font-medium text-[#6E5546]">
                Waiting Room · {snapshot.players.filter((p) => p.connected).length} / 6 baristas
              </p>
              <div className="mt-1 flex items-center gap-3">
                <h1 className="font-display text-3xl font-semibold tracking-wider text-[#2D1E17]">
                  Room {snapshot.code}
                </h1>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#2D1E17]/15 bg-[#FFFDF9] px-3 py-1 text-xs font-semibold text-[#2D1E17] transition-colors hover:bg-[#EDE4D3] whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#487355]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Link Copied' : 'Copy Invite'}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onLeaveRoom}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-[#6E5546] hover:bg-[#EDE4D3] hover:text-[#2D1E17] whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Leave
            </button>
          </div>

          {/* Connected Players */}
          <div className="mt-5">
            <h2 className="text-xs font-semibold text-[#6E5546]">
              Connected Players
            </h2>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {snapshot.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-[#2D1E17]/10 bg-[#FFFDF9] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-4 w-4 rounded-full border border-[#2D1E17]/20"
                      style={{ backgroundColor: p.apronColor }}
                    />
                    <span className="text-sm font-semibold text-[#2D1E17]">
                      {p.name}
                      {p.id === playerId && (
                        <span className="ml-1.5 text-xs font-normal text-[#6E5546]">
                          (You)
                        </span>
                      )}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-[#6E5546]">
                    {p.isHost ? 'Host' : p.connected ? 'Ready' : 'Reconnecting'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Round Settings */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#2D1E17]/12 pt-5">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#6E5546]">
                Match Length
              </span>
              <div className="flex items-center gap-1 rounded-xl bg-[#EDE4D3] p-1">
                {DURATIONS.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onConfigRoom(d.value, snapshot.showRecipeGuides)}
                    className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      snapshot.roundDuration === d.value
                        ? 'bg-[#FFFDF9] text-[#2D1E17] shadow-xs'
                        : 'text-[#6E5546] hover:text-[#2D1E17]'
                    } ${isHost ? 'cursor-pointer' : 'cursor-default opacity-80'}`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4A3121]">
              <input
                type="checkbox"
                checked={snapshot.showRecipeGuides}
                disabled={!isHost}
                onChange={(e) =>
                  onConfigRoom(snapshot.roundDuration, e.target.checked)
                }
                className="h-4 w-4 accent-[#C47724]"
              />
              Show recipe hints on tickets
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#6E5546]">
              {isHost
                ? 'Start anytime with 1–6 players. Final 15 seconds pay 2x points!'
                : 'Waiting for the host to start the café rush…'}
            </p>
            {isHost && (
              <button
                type="button"
                onClick={onStartMatch}
                className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl bg-[#C47724] px-7 py-2.5 text-sm font-semibold text-[#FFFBF4] shadow-md transition-all hover:bg-[#A9631A] active:scale-[0.98] whitespace-nowrap"
              >
                <Play className="h-4 w-4 fill-current" />
                Start Match
              </button>
            )}
          </div>
        </section>
      </div>
    );
  }

  // Entry Hub: Create or Join
  return (
    <div className="mx-auto grid w-full max-w-[1160px] flex-1 items-center gap-8 px-6 py-10 lg:grid-cols-[1.05fr_0.95fr] lg:px-10">
      <div className="animate-fade-up max-w-xl">
        <p className="text-sm text-[#F3D7A6] tabular-nums">
          Live Multiplayer
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          Timed Rush
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          Up to 6 Baristas
        </p>

        <h1
          className="font-display mt-3 text-5xl font-semibold leading-[1.05] tracking-tight text-[#FFF8EC] sm:text-6xl"
          style={{ textWrap: 'balance' }}
        >
          Head-to-Head Café Rush
        </h1>

        <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[#F2E5D2]/92">
          Share a room code with friends or race the clock solo. Claim arriving
          guests before rivals grab them, brew exact recipes for combo streaks,
          and dominate the 2x Golden Rush finale.
        </p>
      </div>

      <section className="animate-gentle-slide w-full rounded-2xl bg-[#F7F2E8]/96 p-6 text-[#2D1E17] shadow-[0_24px_60px_rgba(20,10,5,0.45)] backdrop-blur-sm sm:p-7">
        <div className="space-y-4">
          {/* Player Name & Apron */}
          <div>
            <label
              htmlFor="barista-name"
              className="block text-xs font-semibold text-[#6E5546]"
            >
              Your Barista Name
            </label>
            <input
              id="barista-name"
              type="text"
              maxLength={16}
              value={playerName}
              onChange={(e) => onChangeName(e.target.value)}
              placeholder="e.g. Alex"
              className="mt-1.5 w-full rounded-xl border border-[#2D1E17]/15 bg-[#FFFDF9] px-3.5 py-2.5 text-sm font-medium text-[#2D1E17] outline-none focus:border-[#C47724]"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#6E5546]">
              Apron Color
            </span>
            <div className="mt-1.5 flex items-center gap-2">
              {APRON_CHOICES.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={c.label}
                  onClick={() => {
                    cafeAudio.playWoodTap();
                    onChangeApron(c.hex);
                  }}
                  className={`h-8 w-8 cursor-pointer rounded-full border-2 transition-transform ${
                    apronColor === c.hex
                      ? 'scale-110 border-[#2D1E17] ring-2 ring-[#C47724]'
                      : 'border-white/70 hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Create Room Section */}
          <div className="border-t border-[#2D1E17]/12 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#6E5546]">
                Round Length
              </span>
              <div className="flex items-center gap-1 rounded-xl bg-[#EDE4D3] p-0.5">
                {DURATIONS.map((d) => (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => {
                      cafeAudio.playWoodTap();
                      onChangeDuration(d.value);
                    }}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      roundDuration === d.value
                        ? 'bg-[#FFFDF9] text-[#2D1E17] shadow-xs'
                        : 'text-[#6E5546] hover:text-[#2D1E17]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs font-medium text-[#4A3121]">
              <input
                type="checkbox"
                checked={showRecipeGuides}
                onChange={(e) => onChangeGuides(e.target.checked)}
                className="h-4 w-4 accent-[#C47724]"
              />
              Show recipe guides on order tickets
            </label>

            <button
              type="button"
              onClick={onCreateRoom}
              disabled={!connected}
              className="mt-4 flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-xl bg-[#C47724] px-5 py-2.5 text-sm font-semibold text-[#FFFBF4] shadow-sm transition-all hover:bg-[#A9631A] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {connected ? 'Create Room & Host Match' : 'Connecting to Server…'}
            </button>
          </div>

          {/* Join by Code */}
          <div className="border-t border-[#2D1E17]/12 pt-4">
            <label
              htmlFor="join-code"
              className="block text-xs font-semibold text-[#6E5546]"
            >
              Join with Room Code
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="join-code"
                type="text"
                maxLength={4}
                value={joinCode}
                onChange={(e) =>
                  setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && connected && joinCode.length === 4) {
                    onJoinRoom(joinCode);
                  }
                }}
                placeholder="ABCD"
                className="w-28 rounded-xl border border-[#2D1E17]/15 bg-[#FFFDF9] px-3 py-2 text-center font-mono text-sm font-bold tracking-widest text-[#2D1E17] uppercase outline-none focus:border-[#C47724]"
              />
              <button
                type="button"
                disabled={!connected || joinCode.length !== 4}
                onClick={() => onJoinRoom(joinCode)}
                className="min-h-[42px] flex-1 cursor-pointer rounded-xl border border-[#2D1E17]/18 bg-[#FFFDF9] px-4 py-2 text-sm font-semibold text-[#2D1E17] transition-colors hover:bg-[#EDE4D3] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Join Room
              </button>
            </div>
          </div>

          {/* Open Rooms Quick Join */}
          {openRooms.length > 0 && (
            <div className="border-t border-[#2D1E17]/12 pt-3">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#6E5546]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                Open Waiting Rooms
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {openRooms.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => onJoinRoom(r.code)}
                    className="cursor-pointer rounded-lg border border-[#C47724]/40 bg-[#FFF8EB] px-3 py-1.5 text-xs font-semibold text-[#6E3E0B] hover:bg-[#F3E1BF] tabular-nums"
                  >
                    {r.code} · {r.playerCount}/6 · {r.roundDuration}s
                  </button>
                ))}
              </div>
            </div>
          )}

          {errorText && (
            <p className="rounded-lg bg-[#FAF0ED] px-3 py-2 text-xs font-medium text-[#8C3D2B]">
              {errorText}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
