import { Coffee } from 'lucide-react';
import { DOOR_POS, QUEUE_SLOTS, TABLE_SLOTS } from '../data/cafeSim';
import {
  MpCustomer,
  MpFloatingEvent,
  MpPlayer,
  MpTicket,
} from '../types/multiplayer';
import { MiniFigure } from './MiniFigure';

interface MultiplayerFloorProps {
  players: MpPlayer[];
  myId: string | null;
  customers: MpCustomer[];
  tickets: MpTicket[];
  events: MpFloatingEvent[];
  selectedTicketId: string | null;
  isRushSurge: boolean;
  countdownSec: number;
  onClaimCustomer: (customerId: string) => void;
  onSelectTicket: (ticketId: string) => void;
  onServeTicket: (ticketId: string) => void;
}

export function MultiplayerFloor({
  players,
  myId,
  customers,
  tickets,
  events,
  selectedTicketId,
  isRushSurge,
  countdownSec,
  onClaimCustomer,
  onSelectTicket,
  onServeTicket,
}: MultiplayerFloorProps) {
  const me = players.find((p) => p.id === myId) ?? null;
  const hasWaitingGuest = customers.some((c) => c.state === 'WAITING_ORDER');
  const myBrewProgress =
    me && me.status === 'BREWING' && me.brewDuration > 0
      ? Math.min(1, me.brewElapsed / me.brewDuration)
      : null;

  return (
    <div
      aria-label="Live multiplayer café floor"
      className={`relative aspect-[16/10] w-full overflow-hidden rounded-2xl border-2 bg-[#C89D72] shadow-[0_20px_48px_rgba(20,10,5,0.44)] select-none transition-colors duration-300 ${
        isRushSurge ? 'border-[#FFD078]' : 'border-[#F2DCB8]/35'
      }`}
    >
      {/* Sunlit wood planks */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #C79A6D 0px, #C79A6D 31px, #B4865B 31px, #B4865B 33px)',
        }}
      />

      {/* Sunbeams (warmer amber glow during 2x Rush Surge!) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isRushSurge
            ? 'linear-gradient(125deg, rgba(255,212,120,0.42) 0%, rgba(255,190,85,0.16) 40%, transparent 66%)'
            : 'linear-gradient(125deg, rgba(255,244,210,0.34) 0%, rgba(255,244,210,0.12) 32%, transparent 54%), linear-gradient(125deg, transparent 58%, rgba(255,237,191,0.22) 72%, transparent 88%)',
        }}
      />

      {/* Back wall with golden window panes */}
      <div className="absolute inset-x-0 top-0 h-[13%] border-b-4 border-[#5C3A23] bg-[#462B1A]">
        <div className="mx-auto flex h-full max-w-[82%] items-center justify-around gap-6 px-4">
          {[0, 1, 2].map((w) => (
            <div
              key={w}
              className="relative h-[78%] flex-1 overflow-hidden rounded-t-sm border-2 border-[#7A5134] bg-gradient-to-b from-[#FFF3D1] via-[#FFE2A6] to-[#F4C97E]"
            >
              <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#7A5134]/75" />
              <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#7A5134]/75" />
            </div>
          ))}
        </div>
      </div>

      {/* Behind-the-bar tiled zone */}
      <div
        aria-hidden="true"
        className="absolute inset-x-[6%] top-[13%] h-[15%] border-x border-[#8C613E]/30 bg-[#8E6C4D]/45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(60,36,20,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(60,36,20,0.12) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Wooden Counter Bar */}
      <div className="absolute inset-x-[7%] top-[27.5%] z-20 h-[8%] rounded-md border-2 border-[#4A2E1B] bg-gradient-to-b from-[#6F482D] to-[#52331E] shadow-[0_6px_14px_rgba(32,18,10,0.34)]">
        <div
          className="absolute top-1 bottom-1 flex w-[16%] -translate-x-1/2 items-center justify-center rounded border border-[#E6CEAC]/40 bg-[#487355]/85 text-[10px] font-semibold text-[#F5F9F5]"
          style={{ left: '10.5%' }}
        >
          Pickup
        </div>

        {/* Espresso Machine */}
        <div
          className="absolute -top-3 flex h-[115%] w-[13%] -translate-x-1/2 flex-col items-center justify-center rounded-md border-2 border-[#3C2B20] bg-gradient-to-b from-[#D7C6AC] to-[#A48B6B] shadow-md"
          style={{ left: '26.7%' }}
        >
          <Coffee className="h-3.5 w-3.5 text-[#3B261A]" aria-hidden="true" />
          <span className="text-[8px] font-bold text-[#3B261A]">Espresso</span>
          {myBrewProgress !== null && (
            <div className="mt-0.5 h-1.5 w-[80%] overflow-hidden rounded-full bg-[#2B1B12]/35">
              <div
                className="h-full bg-[#C47724] transition-all duration-75"
                style={{ width: `${Math.round(myBrewProgress * 100)}%` }}
              />
            </div>
          )}
        </div>

        {/* Syrup Rack */}
        <div
          className="absolute -top-1 flex h-[86%] w-[13%] -translate-x-1/2 items-center justify-center gap-1 rounded border border-[#4A2E1B]/60 bg-[#E6D6BE] shadow-xs"
          style={{ left: '45.3%' }}
        >
          <span className="h-3 w-2 rounded-sm bg-[#6C8C57]" />
          <span className="h-3.5 w-2 rounded-sm bg-[#D4922A]" />
          <span className="h-3 w-2 rounded-sm bg-[#FFFDF9]" />
          <span className="h-3 w-2 rounded-sm bg-[#A55A31]" />
        </div>

        {/* Shared Brass Register */}
        <button
          type="button"
          onClick={() => {
            const w = customers.find((c) => c.state === 'WAITING_ORDER');
            if (w) onClaimCustomer(w.id);
          }}
          disabled={!hasWaitingGuest}
          aria-label="Claim next waiting customer"
          className={`absolute -top-2 flex h-[106%] w-[14%] -translate-x-1/2 flex-col items-center justify-center rounded-md border-2 border-[#3C2B20] shadow-md transition-transform ${
            hasWaitingGuest
              ? 'cursor-pointer bg-gradient-to-b from-[#E5A952] to-[#C47724] hover:scale-105 active:scale-95'
              : 'cursor-default bg-gradient-to-b from-[#B3936B] to-[#8C6E49]'
          }`}
          style={{ left: '66.3%' }}
        >
          <span className="text-[9px] font-bold text-[#2D1E17]">
            {hasWaitingGuest ? 'Claim Guest' : 'Register'}
          </span>
        </button>
      </div>

      {/* Queue floor markers */}
      {QUEUE_SLOTS.map((slot, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FFF4DE]/45 bg-[#5C3A23]/18"
          style={{ left: `${slot.x}%`, top: `${slot.y + 3}%` }}
        />
      ))}

      {/* All 6 Wooden Tables */}
      {TABLE_SLOTS.map((table) => {
        const seated = customers.find(
          (c) =>
            c.tableId === table.id &&
            (c.state === 'WAITING_DRINK' || c.state === 'DRINKING')
        );
        const ticket = seated?.ticketId
          ? tickets.find((t) => t.id === seated.ticketId)
          : null;
        const isMine = ticket?.claimedByPlayerId === myId;

        return (
          <div
            key={table.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${table.x}%`, top: `${table.y}%` }}
          >
            <div className="mx-auto mb-0.5 h-3 w-7 rounded-t-md border border-[#3C2415] bg-[#5C3A23]/80" />
            <button
              type="button"
              disabled={!isMine || !ticket}
              onClick={() => ticket && isMine && onSelectTicket(ticket.id)}
              aria-label={table.label}
              className={`relative flex h-11 w-16 items-center justify-center rounded-xl border-2 shadow-[0_6px_12px_rgba(32,18,10,0.3)] transition-transform ${
                ticket && ticket.id === selectedTicketId
                  ? 'cursor-pointer border-[#FFD078] bg-[#8D5A36] scale-105'
                  : isMine
                    ? 'cursor-pointer border-[#4A2E1B] bg-[#7A4E2F] hover:scale-105'
                    : 'cursor-default border-[#4A2E1B] bg-[#7A4E2F]'
              }`}
            >
              {seated?.holdingDrinkColor ? (
                <span
                  className="h-3.5 w-3.5 rounded-full border-2 border-[#FFF8EC]"
                  style={{ backgroundColor: seated.holdingDrinkColor }}
                />
              ) : ticket?.claimedByColor ? (
                <span
                  className="h-2.5 w-2.5 rounded-full border border-white/70"
                  style={{ backgroundColor: ticket.claimedByColor }}
                  title={`Claimed by ${ticket.claimedByName}`}
                />
              ) : (
                <span className="h-2.5 w-2.5 rounded-full bg-[#E8D5B7]/60" />
              )}
            </button>
          </div>
        );
      })}

      {/* Corner greenery */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[38%] left-[4%] flex h-9 w-9 items-center justify-center rounded-full border border-[#2C4735] bg-[#487355] shadow-md"
      >
        <span className="h-4 w-4 rounded-full bg-[#6F9C73]" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[5%] left-[4%] flex h-10 w-10 items-center justify-center rounded-full border border-[#2C4735] bg-[#487355] shadow-md"
      >
        <span className="h-5 w-5 rounded-full bg-[#7CA67F]" />
      </div>

      {/* Entrance */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 flex flex-col items-center"
        style={{ left: `${DOOR_POS.x}%`, bottom: '0%' }}
      >
        <div className="mb-1 rounded border border-[#6E472D]/50 bg-[#5C3A23]/80 px-2.5 py-0.5 text-[9px] font-semibold text-[#F7E8CF]">
          Entrance
        </div>
        <div className="h-2.5 w-16 rounded-t-sm border-x-2 border-t-2 border-[#3C2415] bg-[#D9A760]" />
      </div>

      {/* ALL Real Player Barista Mini Figures */}
      {players.map((p) => {
        const isMe = p.id === myId;
        const moving = Math.hypot(p.target.x - p.pos.x, p.target.y - p.pos.y) > 1;
        return (
          <MiniFigure
            key={p.id}
            name={p.name}
            labelSub={isMe ? `${p.name} (You)` : p.name}
            x={p.pos.x}
            y={p.pos.y}
            shirtColor={isMe ? '#FFF6E6' : '#E7E0D4'}
            hairColor={p.hairColor}
            skinColor={p.skinColor}
            hairStyle={isMe ? 'bun' : 'short'}
            isBarista
            apronColor={p.apronColor}
            carryingColor={p.carryingColor}
            isMoving={moving}
            facing={p.facing}
            highlighted={isMe}
          />
        );
      })}

      {/* Shared Queue & Seated Customers */}
      {customers.map((c) => {
        const moving = Math.hypot(c.target.x - c.pos.x, c.target.y - c.pos.y) > 1;
        const canClaim = c.state === 'WAITING_ORDER';
        const ticket = c.ticketId ? tickets.find((t) => t.id === c.ticketId) : null;
        const isMyTicket = ticket?.claimedByPlayerId === myId;

        const isReadyForMe = Boolean(isMyTicket && ticket?.status === 'READY');

        return (
          <MiniFigure
            key={c.id}
            name={c.appearance.name}
            labelSub={
              isReadyForMe
                ? `Serve ${c.appearance.name}!`
                : ticket?.claimedByName
                  ? `${c.appearance.name} · ${ticket.claimedByName.slice(0, 6)}`
                  : c.appearance.name
            }
            x={c.pos.x}
            y={c.pos.y}
            shirtColor={c.appearance.shirtColor}
            hairColor={c.appearance.hairColor}
            skinColor={c.appearance.skinColor}
            hairStyle={c.appearance.hairStyle}
            carryingColor={c.holdingDrinkColor}
            moodIcon={c.moodIcon}
            patiencePct={(c.patience / c.maxPatience) * 100}
            highlighted={ticket?.id === selectedTicketId || isReadyForMe}
            clickable={canClaim || Boolean(isMyTicket && ticket)}
            isMoving={moving}
            facing={c.facing}
            onClick={() => {
              if (canClaim) onClaimCustomer(c.id);
              else if (isReadyForMe && ticket) onServeTicket(ticket.id);
              else if (isMyTicket && ticket) onSelectTicket(ticket.id);
            }}
          />
        );
      })}

      {/* Floating Score / Surge Popups */}
      {events.map((ev) => {
        const ageSec =
          typeof ev.ageMs === 'number'
            ? ev.ageMs / 1000
            : Math.max(0, (Date.now() - ev.createdAt) / 1000);
        return (
          <span
            key={ev.id}
            aria-hidden="true"
            className={`pointer-events-none absolute z-40 -translate-x-1/2 font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] tabular-nums ${
              ev.tone === 'rush'
                ? 'text-sm text-[#FFE066]'
                : ev.tone === 'gold'
                  ? 'text-xs text-[#FFE596]'
                  : ev.tone === 'sage'
                    ? 'text-xs text-[#C6F0CF]'
                    : 'text-[11px] text-[#F7DDD8]'
            }`}
            style={{
              left: `${ev.x}%`,
              top: `${ev.y - ageSec * 12}%`,
              opacity: Math.max(0, 1 - ageSec / 1.4),
            }}
          >
            {ev.text}
          </span>
        );
      })}

      {/* 3-2-1 Countdown Overlay */}
      {countdownSec > 0 && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#1F120A]/45 backdrop-blur-[1px]">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#FFE099]">
            Get Ready
          </p>
          <p className="font-display mt-1 text-7xl font-bold text-[#FFF8EC] drop-shadow-lg tabular-nums">
            {Math.ceil(countdownSec)}
          </p>
        </div>
      )}
    </div>
  );
}
