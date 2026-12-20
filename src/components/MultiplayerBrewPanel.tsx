import {
  BellRing,
  CheckCircle2,
  Coffee,
  Flame,
  RotateCcw,
  Snowflake,
} from 'lucide-react';
import {
  BASES,
  BASE_MAP,
  MIX_INS,
  MIXIN_MAP,
  evaluateCup,
} from '../data/ingredients';
import { BaseId, CupDraft, MixInId } from '../types/game';
import { MpPlayer, MpTicket } from '../types/multiplayer';
import { CeramicCup } from './CeramicCup';
import { cafeAudio } from '../utils/audio';

interface MultiplayerBrewPanelProps {
  me: MpPlayer | null;
  tickets: MpTicket[];
  selectedTicketId: string | null;
  draft: CupDraft;
  waitingGuestCount: number;
  showRecipeGuides: boolean;
  onClaimNext: () => void;
  onSelectTicket: (ticketId: string) => void;
  onChangeDraft: (next: CupDraft) => void;
  onStartBrew: (ticketId: string) => void;
  onServeTicket: (ticketId: string) => void;
}

export function MultiplayerBrewPanel({
  me,
  tickets,
  selectedTicketId,
  draft,
  waitingGuestCount,
  showRecipeGuides,
  onClaimNext,
  onSelectTicket,
  onChangeDraft,
  onStartBrew,
  onServeTicket,
}: MultiplayerBrewPanelProps) {
  const myTickets = tickets.filter((t) => t.claimedByPlayerId === me?.id);
  const rivalTickets = tickets.filter((t) => t.claimedByPlayerId !== me?.id);
  const activeTicket =
    myTickets.find((t) => t.id === selectedTicketId) ??
    myTickets[0] ??
    null;

  const isBrewing = me?.status === 'BREWING';
  const readyTicket = myTickets.find((t) => t.status === 'READY') ?? null;
  const isReady = activeTicket?.status === 'READY';
  const canClaimMore = myTickets.length < 2 && waitingGuestCount > 0;
  const evaluated = draft.base ? evaluateCup(draft) : null;

  const brewPct =
    me && me.status === 'BREWING' && me.brewDuration > 0
      ? Math.min(100, Math.round((me.brewElapsed / me.brewDuration) * 100))
      : 0;

  const selectBase = (base: BaseId) => {
    if (isBrewing) return;
    cafeAudio.playWoodTap();
    onChangeDraft({ ...draft, base });
  };

  const toggleMixIn = (mix: MixInId) => {
    if (isBrewing) return;
    cafeAudio.playWoodTap();
    if (draft.mixIns.includes(mix)) {
      onChangeDraft({
        ...draft,
        mixIns: draft.mixIns.filter((m) => m !== mix),
      });
      return;
    }
    if (draft.mixIns.length >= 2) {
      onChangeDraft({ ...draft, mixIns: [draft.mixIns[1], mix] });
      return;
    }
    onChangeDraft({ ...draft, mixIns: [...draft.mixIns, mix] });
  };

  return (
    <section
      aria-label="Competitive brew station"
      className="flex h-full flex-col justify-between gap-3.5 rounded-2xl bg-[#F7F2E8]/96 p-4 text-[#2D1E17] shadow-[0_18px_40px_rgba(20,10,5,0.34)] backdrop-blur-sm sm:p-5"
    >
      <div className="space-y-3">
        {/* Claim Guest Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#2D1E17]/12 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#2D1E17]">
              Your Tickets
            </h2>
            <p className="text-xs text-[#6E5546] tabular-nums">
              {myTickets.length}/2 claimed
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              {waitingGuestCount} waiting
              {rivalTickets.length > 0 ? ` · ${rivalTickets.length} with rivals` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onClaimNext}
            disabled={!canClaimMore}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              canClaimMore
                ? 'bg-[#C47724] text-[#FFFBF4] shadow-sm hover:bg-[#A9631A] active:scale-[0.97]'
                : 'bg-[#EDE4D3] text-[#8C7263] cursor-not-allowed'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
            Claim Order {waitingGuestCount > 0 ? `(${waitingGuestCount})` : ''}
          </button>
        </div>

        {/* Claimed Tickets */}
        {myTickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#2D1E17]/18 bg-[#FFFDF9]/80 px-4 py-3.5 text-center text-xs text-[#6E5546]">
            {waitingGuestCount > 0
              ? 'Grab the waiting guest before your rivals do!'
              : 'Waiting for the next guest to reach the register…'}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {myTickets.map((t) => {
              const selected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    cafeAudio.playWoodTap();
                    onSelectTicket(t.id);
                  }}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-left transition-all ${
                    t.status === 'READY'
                      ? 'border-[#487355] bg-[#E6EFE8] text-[#264730]'
                      : selected
                        ? 'border-[#C47724] bg-[#FFF4E2] text-[#2D1E17]'
                        : 'border-[#2D1E17]/12 bg-[#FFFDF9] text-[#2D1E17] hover:bg-[#F3E9D8]'
                  }`}
                >
                  <span className="w-full truncate text-xs font-semibold">
                    {t.customerName}: {t.recipeName}
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold text-[#487355]">
                    {t.status === 'READY'
                      ? 'Ready — click Serve!'
                      : t.status === 'BREWING'
                        ? 'Brewing…'
                        : `${t.temperature === 'iced' ? 'Iced' : 'Hot'} order`}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Ticket Guide & Live Cup */}
        <div className="flex items-center gap-3 rounded-xl border border-[#2D1E17]/10 bg-[#FFFDF9]/90 px-3 py-2.5">
          <CeramicCup draft={draft} size="sm" serving={isBrewing} />
          <div className="min-w-0 flex-1">
            {activeTicket ? (
              <>
                <p className="font-display truncate text-sm font-semibold text-[#2D1E17]">
                  {activeTicket.recipeName}
                </p>
                {showRecipeGuides ? (
                  <p className="mt-1 text-xs font-medium text-[#487355]">
                    {activeTicket.temperature === 'iced' ? 'Iced' : 'Hot'} ·{' '}
                    {BASE_MAP[activeTicket.base].name} +{' '}
                    {activeTicket.mixIns
                      .map((id) => MIXIN_MAP[id].name)
                      .join(' + ')}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#6E5546]">
                    Guides off — use the Menu button if stuck.
                  </p>
                )}
                <p className="mt-1 text-[11px] text-[#7A6051]">
                  Cup:{' '}
                  <span className="font-medium text-[#2D1E17]">
                    {evaluated ? evaluated.name : 'Empty'}
                  </span>
                </p>
              </>
            ) : (
              <div>
                <p className="font-display text-sm font-semibold text-[#2D1E17]">
                  Build Ready
                </p>
                <p className="mt-0.5 text-xs text-[#6E5546]">
                  Claim an order to start scoring points.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bases */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-[#6E5546]">
            <span className="font-semibold">Base</span>
            <span className="tabular-nums">{draft.base ? '1/1' : '0/1'}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {BASES.map((b) => {
              const active = draft.base === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => selectBase(b.id)}
                  className={`min-h-[36px] cursor-pointer rounded-lg border px-2 py-1 text-center text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#C47724] bg-[#C47724] text-[#FFFBF4]'
                      : 'border-[#2D1E17]/12 bg-[#FFFDF9] text-[#2D1E17] hover:bg-[#F3E9D8]'
                  }`}
                >
                  {b.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mix-ins */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-[#6E5546]">
            <span className="font-semibold">Mix-ins</span>
            <span className="tabular-nums">{draft.mixIns.length}/2</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {MIX_INS.map((m) => {
              const active = draft.mixIns.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleMixIn(m.id)}
                  className={`min-h-[34px] cursor-pointer rounded-lg border px-1.5 py-1 text-center text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#487355] bg-[#487355] text-[#F7FBF8]'
                      : 'border-[#2D1E17]/12 bg-[#FFFDF9] text-[#2D1E17] hover:bg-[#EDF3EE]'
                  }`}
                >
                  {m.name === 'Whole Milk' ? 'Milk' : m.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Temp + Clear */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#EDE4D3] p-1">
            <button
              type="button"
              disabled={isBrewing}
              onClick={() => {
                if (isBrewing) return;
                cafeAudio.playWoodTap();
                onChangeDraft({ ...draft, temperature: 'hot' });
              }}
              className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-55 ${
                draft.temperature === 'hot'
                  ? 'bg-[#FFFDF9] text-[#2D1E17] shadow-xs'
                  : 'text-[#6E5546] hover:text-[#2D1E17]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Hot
            </button>
            <button
              type="button"
              disabled={isBrewing}
              onClick={() => {
                if (isBrewing) return;
                cafeAudio.playWoodTap();
                onChangeDraft({ ...draft, temperature: 'iced' });
              }}
              className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-55 ${
                draft.temperature === 'iced'
                  ? 'bg-[#FFFDF9] text-[#2D1E17] shadow-xs'
                  : 'text-[#6E5546] hover:text-[#2D1E17]'
              }`}
            >
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
              Iced
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (isBrewing) return;
              cafeAudio.playWoodTap();
              onChangeDraft({
                base: null,
                mixIns: [],
                temperature: 'hot',
                latteArt: 'heart',
              });
            }}
            disabled={isBrewing || (!draft.base && draft.mixIns.length === 0)}
            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#6E5546] hover:bg-[#EDE4D3] hover:text-[#2D1E17] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      {/* Primary Action: Brew / Progress / Serve */}
      <div className="border-t border-[#2D1E17]/12 pt-3">
        {isReady && activeTicket ? (
          <button
            type="button"
            onClick={() => onServeTicket(activeTicket.id)}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#487355] px-5 py-2.5 text-sm font-semibold text-[#F7FBF8] shadow-sm transition-all hover:bg-[#3A5F46] active:scale-[0.98]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Serve to {activeTicket.customerName}
          </button>
        ) : readyTicket ? (
          <button
            type="button"
            onClick={() => onServeTicket(readyTicket.id)}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#487355] px-5 py-2.5 text-sm font-semibold text-[#F7FBF8] shadow-sm transition-all hover:bg-[#3A5F46] active:scale-[0.98]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Serve {readyTicket.customerName} First
          </button>
        ) : isBrewing ? (
          <div className="relative flex min-h-[46px] w-full items-center justify-center overflow-hidden rounded-xl bg-[#EDE4D3] text-sm font-semibold text-[#2D1E17]">
            <div
              className="absolute inset-y-0 left-0 bg-[#C47724]/35 transition-all duration-75"
              style={{ width: `${brewPct}%` }}
            />
            <span className="relative z-10 inline-flex items-center gap-2 tabular-nums">
              <Coffee className="h-4 w-4" aria-hidden="true" />
              Brewing… {brewPct}%
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => activeTicket && onStartBrew(activeTicket.id)}
            disabled={
              !activeTicket ||
              activeTicket.status !== 'CLAIMED' ||
              !draft.base
            }
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C47724] px-5 py-2.5 text-sm font-semibold text-[#FFFBF4] shadow-sm transition-all hover:bg-[#A9631A] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Coffee className="h-4 w-4" aria-hidden="true" />
            {activeTicket
              ? `Brew for ${activeTicket.customerName}`
              : 'Claim an Order First'}
          </button>
        )}
      </div>
    </section>
  );
}
