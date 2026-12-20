import { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Wind, X } from 'lucide-react';
import { LeaderboardBar } from './components/LeaderboardBar';
import { MultiplayerBrewPanel } from './components/MultiplayerBrewPanel';
import { MultiplayerFloor } from './components/MultiplayerFloor';
import { MultiplayerLobby } from './components/MultiplayerLobby';
import { ResultsPodium } from './components/ResultsPodium';
import { SunlitMotes } from './components/SunlitMotes';
import { BASE_MAP, MIXIN_MAP, SIGNATURE_RECIPES } from './data/ingredients';
import { CupDraft } from './types/game';
import {
  ClientMessage,
  RoomSnapshot,
  RoundDuration,
  ServerMessage,
} from './types/multiplayer';
import { cafeAudio } from './utils/audio';

const CAFE_BACKDROP_URL = `${import.meta.env.BASE_URL}src/assets/images/cafe_sunlit_backdrop_1797758069951.jpg`;

const EMPTY_DRAFT: CupDraft = {
  base: null,
  mixIns: [],
  temperature: 'hot',
  latteArt: 'heart',
};

const NAME_KEY = 'sunlit_mp_name_v1';
const APRON_KEY = 'sunlit_mp_apron_v1';
const SESSION_KEY = 'sunlit_mp_session_v1';

function readStoredSession(): { code: string | null; playerId: string | null } {
  if (typeof window === 'undefined') return { code: null, playerId: null };
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return { code: null, playerId: null };
    const parsed = JSON.parse(raw) as { code?: unknown; playerId?: unknown };
    if (typeof parsed.code === 'string' && typeof parsed.playerId === 'string') {
      return { code: parsed.code, playerId: parsed.playerId };
    }
  } catch {
    // Ignore storage read errors
  }
  return { code: null, playerId: null };
}

function writeStoredSession(code: string | null, playerId: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (code && playerId) {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ code, playerId }));
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage write errors
  }
}

export default function App() {
  const [playerName, setPlayerName] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return window.localStorage.getItem(NAME_KEY) ?? '';
  });
  const [apronColor, setApronColor] = useState<string>(() => {
    if (typeof window === 'undefined') return '#487355';
    return window.localStorage.getItem(APRON_KEY) ?? '#487355';
  });
  const [roundDuration, setRoundDuration] = useState<RoundDuration>(90);
  const [showRecipeGuides, setShowRecipeGuides] = useState(true);
  const [soundMuted, setSoundMuted] = useState(false);
  const [ambienceOn, setAmbienceOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bgError, setBgError] = useState(false);

  const [connected, setConnected] = useState(false);
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const [draft, setDraft] = useState<CupDraft>(EMPTY_DRAFT);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const sessionRef = useRef<{ code: string | null; playerId: string | null }>(
    readStoredSession()
  );
  const lastPhaseRef = useRef<RoomSnapshot['phase'] | null>(null);
  const profileRef = useRef({ name: playerName, apronColor });

  useEffect(() => {
    profileRef.current = { name: playerName, apronColor };
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(NAME_KEY, playerName);
      window.localStorage.setItem(APRON_KEY, apronColor);
    }
  }, [apronColor, playerName]);

  useEffect(() => {
    cafeAudio.setMuted(soundMuted);
  }, [soundMuted]);

  const showToast = useCallback((msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 2600);
  }, []);

  const sendMsg = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  // Connect WebSocket with clean auto-reconnect & room re-sync
  useEffect(() => {
    let closedByUnmount = false;

    const connect = () => {
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
      // VITE_SERVER_URL is set when the page is hosted apart from the game server (GitHub Pages).
      const server = import.meta.env.VITE_SERVER_URL;
      const wsPath = import.meta.env.PROD ? '/api/ws' : '/ws';
      const url = server
        ? `${server.replace(/^http/, 'ws')}/ws`
        : `${proto}://${window.location.host}${wsPath}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (closedByUnmount) return;
        setConnected(true);
        setErrorText(null);
        // Rejoin active room seamlessly after reconnect
        if (sessionRef.current.code && sessionRef.current.playerId) {
          ws.send(
            JSON.stringify({
              type: 'room:join',
              code: sessionRef.current.code,
              name: profileRef.current.name || 'Barista',
              apronColor: profileRef.current.apronColor,
              playerId: sessionRef.current.playerId,
            } satisfies ClientMessage)
          );
        }
      };

      ws.onmessage = (ev) => {
        let msg: ServerMessage;
        try {
          msg = JSON.parse(ev.data as string) as ServerMessage;
        } catch {
          return;
        }

        if (msg.type === 'room:joined') {
          sessionRef.current = { code: msg.code, playerId: msg.playerId };
          writeStoredSession(msg.code, msg.playerId);
          lastPhaseRef.current = msg.snapshot.phase;
          setPlayerId(msg.playerId);
          setSnapshot(msg.snapshot);
          setErrorText(null);
          const nextUrl = `${window.location.pathname}?room=${msg.code}`;
          window.history.replaceState(null, '', nextUrl);
        } else if (msg.type === 'room:state') {
          if (
            lastPhaseRef.current !== 'COUNTDOWN' &&
            msg.snapshot.phase === 'COUNTDOWN'
          ) {
            setDraft(EMPTY_DRAFT);
            setSelectedTicketId(null);
          }
          lastPhaseRef.current = msg.snapshot.phase;
          setSnapshot(msg.snapshot);
          // Auto-select first open ticket belonging to this player
          const myId = sessionRef.current.playerId;
          if (myId) {
            const mine = msg.snapshot.tickets.filter(
              (t) => t.claimedByPlayerId === myId
            );
            setSelectedTicketId((prev) => {
              if (prev && mine.some((t) => t.id === prev)) return prev;
              return mine[0]?.id ?? null;
            });
          }
        } else if (msg.type === 'room:error') {
          if (msg.message.toLowerCase().includes('not found')) {
            sessionRef.current = { code: null, playerId: null };
            writeStoredSession(null, null);
          }
          setErrorText(msg.message);
          showToast(msg.message);
        } else if (msg.type === 'toast') {
          showToast(msg.message);
        } else if (msg.type === 'sfx') {
          switch (msg.cue) {
            case 'door':
              cafeAudio.playDoorBell();
              break;
            case 'claim':
              cafeAudio.playOrderTake();
              break;
            case 'brew':
              cafeAudio.playBrewStart();
              break;
            case 'serve_exact':
              cafeAudio.playCashDing();
              cafeAudio.playChime(true);
              break;
            case 'serve_close':
              cafeAudio.playCashDing();
              break;
            case 'serve_miss':
              cafeAudio.playWoodTap();
              break;
            case 'rush':
              cafeAudio.playChime(true);
              break;
            case 'finish':
              cafeAudio.playChime(true);
              break;
            case 'tick':
              cafeAudio.playPageTurn();
              break;
          }
        }
      };

      ws.onclose = () => {
        if (closedByUnmount) return;
        setConnected(false);
        reconnectTimerRef.current = window.setTimeout(connect, 1800);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();
    return () => {
      closedByUnmount = true;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      wsRef.current?.close();
    };
  }, [showToast]);

  const handleCreateRoom = useCallback(() => {
    cafeAudio.playWoodTap();
    setErrorText(null);
    sendMsg({
      type: 'room:create',
      name: playerName.trim() || 'Barista',
      apronColor,
      roundDuration,
      showRecipeGuides,
    });
  }, [apronColor, playerName, roundDuration, sendMsg, showRecipeGuides]);

  const handleJoinRoom = useCallback(
    (code: string) => {
      cafeAudio.playWoodTap();
      setErrorText(null);
      sendMsg({
        type: 'room:join',
        code,
        name: playerName.trim() || 'Barista',
        apronColor,
      });
    },
    [apronColor, playerName, sendMsg]
  );

  const handleLeaveRoom = useCallback(() => {
    cafeAudio.playWoodTap();
    sendMsg({ type: 'room:leave' });
    sessionRef.current = { code: null, playerId: null };
    writeStoredSession(null, null);
    lastPhaseRef.current = null;
    setSnapshot(null);
    setPlayerId(null);
    setDraft(EMPTY_DRAFT);
    setSelectedTicketId(null);
    window.history.replaceState(null, '', window.location.pathname);
  }, [sendMsg]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const handleStartBrew = useCallback(
    (ticketId: string) => {
      if (!draft.base) return;
      sendMsg({
        type: 'brew:start',
        ticketId,
        base: draft.base,
        mixIns: draft.mixIns,
        temperature: draft.temperature,
      });
    },
    [draft, sendMsg]
  );

  const handleServeTicket = useCallback(
    (ticketId: string) => {
      sendMsg({ type: 'order:serve', ticketId });
      setDraft(EMPTY_DRAFT);
    },
    [sendMsg]
  );

  const toggleSound = () => {
    const nextMuted = !soundMuted;
    setSoundMuted(nextMuted);
    cafeAudio.setMuted(nextMuted);
    if (!nextMuted && ambienceOn) cafeAudio.setAmbience(true);
  };

  const toggleAmbience = () => {
    const next = !ambienceOn;
    setAmbienceOn(next);
    cafeAudio.setAmbience(next);
    if (next && soundMuted) {
      setSoundMuted(false);
      cafeAudio.setMuted(false);
    }
  };

  const me = snapshot?.players.find((p) => p.id === playerId) ?? null;
  const waitingGuestCount =
    snapshot?.customers.filter((c) => c.state === 'WAITING_ORDER').length ?? 0;

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#2B1B12] text-[#F7F2E8]">
      {/* Warm Sunlit Café Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
        {!bgError ? (
          <img
            src={CAFE_BACKDROP_URL}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBgError(true)}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_68%_22%,#C98A42_0%,#5C3A23_48%,#2B1B12_100%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#23150C]/78 via-[#2A1A10]/58 to-[#21120A]/86" />
        <SunlitMotes />
      </div>

      {/* Live Toast */}
      {toastText && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#2D1E17]/95 px-5 py-2 text-xs font-semibold text-[#FFF6E6] shadow-xl backdrop-blur-sm whitespace-nowrap"
        >
          {toastText}
        </div>
      )}

      {/* Three-Zone Top Bar */}
      <header className="relative z-20 flex items-center justify-between gap-8 border-b border-[#F3DFC1]/18 bg-[#23150C]/62 px-5 py-3 backdrop-blur-md lg:px-8">
        <button
          type="button"
          onClick={() => {
            if (snapshot) handleLeaveRoom();
          }}
          className="font-display cursor-pointer text-xl font-semibold tracking-tight text-[#FFF6E6] hover:opacity-85 whitespace-nowrap shrink-0"
        >
          Sunlit Counter
        </button>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#F0DFC6]/90 md:flex">
          <button
            type="button"
            onClick={() => {
              cafeAudio.playWoodTap();
              setMenuOpen(true);
            }}
            className="cursor-pointer transition-colors hover:text-[#FFF8EC] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Menu
          </button>
          <button
            type="button"
            onClick={toggleAmbience}
            className={`inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#FFF8EC] whitespace-nowrap shrink-0 ${
              ambienceOn ? 'text-[#FFD58A]' : ''
            }`}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            {ambienceOn ? 'Ambience On' : 'Ambience'}
          </button>
          <button
            type="button"
            onClick={toggleSound}
            className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-[#FFF8EC] whitespace-nowrap shrink-0"
          >
            {soundMuted ? (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {soundMuted ? 'Muted' : 'Sound'}
          </button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {snapshot ? (
            <button
              type="button"
              onClick={handleLeaveRoom}
              className="min-h-[36px] cursor-pointer rounded-xl border border-[#F3DFC1]/25 bg-[#23150C]/55 px-3.5 py-1.5 text-xs font-semibold text-[#FFF6E6] hover:bg-[#3A2416] whitespace-nowrap shrink-0"
            >
              Room {snapshot.code} · Leave
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                cafeAudio.playWoodTap();
                setMenuOpen(true);
              }}
              className="min-h-[36px] cursor-pointer rounded-xl bg-[#C47724] px-4 py-1.5 text-xs font-semibold text-[#FFFBF4] hover:bg-[#A9631A] whitespace-nowrap shrink-0"
            >
              Menu Guide
            </button>
          )}
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex flex-1 flex-col">
        {!snapshot || snapshot.phase === 'LOBBY' ? (
          <MultiplayerLobby
            snapshot={snapshot}
            playerId={playerId}
            playerName={playerName}
            apronColor={apronColor}
            roundDuration={roundDuration}
            showRecipeGuides={showRecipeGuides}
            connected={connected}
            errorText={errorText}
            onChangeName={setPlayerName}
            onChangeApron={setApronColor}
            onChangeDuration={setRoundDuration}
            onChangeGuides={setShowRecipeGuides}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onConfigRoom={(dur, guides) =>
              sendMsg({
                type: 'room:config',
                roundDuration: dur,
                showRecipeGuides: guides,
              })
            }
            onStartMatch={() => sendMsg({ type: 'room:start' })}
            onLeaveRoom={handleLeaveRoom}
          />
        ) : snapshot.phase === 'RESULTS' ? (
          <div className="mx-auto flex w-full max-w-[1200px] flex-1 items-center justify-center px-5 py-10">
            <ResultsPodium
              players={snapshot.players}
              myId={playerId}
              roomCode={snapshot.code}
              onRematch={() => sendMsg({ type: 'room:rematch' })}
              onLeave={handleLeaveRoom}
            />
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-[1380px] flex-1 flex-col gap-3 px-4 pt-3 pb-5 sm:px-6 lg:px-8">
            <LeaderboardBar
              players={snapshot.players}
              myId={playerId}
              timeRemainingSec={snapshot.timeRemainingSec}
              isRushSurge={snapshot.isRushSurge}
            />

            <div className="grid flex-1 items-start gap-4 lg:grid-cols-[1.28fr_0.92fr] xl:grid-cols-[1.35fr_0.85fr]">
              <div className="space-y-2">
                <MultiplayerFloor
                  players={snapshot.players}
                  myId={playerId}
                  customers={snapshot.customers}
                  tickets={snapshot.tickets}
                  events={snapshot.events}
                  selectedTicketId={selectedTicketId}
                  isRushSurge={snapshot.isRushSurge}
                  countdownSec={snapshot.countdownSec}
                  onClaimCustomer={(cid) =>
                    sendMsg({ type: 'order:claim', customerId: cid })
                  }
                  onSelectTicket={(tid) => setSelectedTicketId(tid)}
                  onServeTicket={handleServeTicket}
                />
                <div className="flex items-center justify-center gap-3 text-center text-xs text-[#F2E0C4]/80">
                  <span>
                    Race rivals to claim queuing guests · Exact serves build combo streaks · Final 15s pay 2x points.
                  </span>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(true)}
                    className="cursor-pointer underline underline-offset-2 hover:text-white md:hidden whitespace-nowrap"
                  >
                    Menu
                  </button>
                </div>
              </div>

              <MultiplayerBrewPanel
                me={me}
                tickets={snapshot.tickets}
                selectedTicketId={selectedTicketId}
                draft={draft}
                waitingGuestCount={waitingGuestCount}
                showRecipeGuides={snapshot.showRecipeGuides}
                onClaimNext={() => sendMsg({ type: 'order:claim' })}
                onSelectTicket={(tid) => setSelectedTicketId(tid)}
                onChangeDraft={setDraft}
                onStartBrew={handleStartBrew}
                onServeTicket={handleServeTicket}
              />
            </div>
          </div>
        )}
      </main>

      {/* Slide-Over Recipe Menu Reference */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1D110A]/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Café Drink Menu"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="animate-gentle-slide flex h-full w-full max-w-md flex-col bg-[#F7F2E8] text-[#2D1E17] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#2D1E17]/12 px-6 py-4">
              <h2 className="font-display text-2xl font-semibold text-[#2D1E17]">
                Menu Guide
              </h2>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#6E5546] hover:bg-[#EDE4D3] hover:text-[#2D1E17]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <div className="divide-y divide-[#2D1E17]/10">
                {SIGNATURE_RECIPES.map((r) => (
                  <div key={r.id} className="py-3">
                    <p className="font-display text-base font-semibold text-[#2D1E17]">
                      {r.name}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#487355]">
                      {r.temperature === 'iced' ? 'Iced' : 'Hot'} ·{' '}
                      {BASE_MAP[r.base].name} +{' '}
                      {r.mixIns.map((m) => MIXIN_MAP[m].name).join(' + ')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
