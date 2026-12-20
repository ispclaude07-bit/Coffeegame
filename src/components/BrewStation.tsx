import {
  BellRing,
  Coffee,
  Eye,
  EyeOff,
  Flame,
  RotateCcw,
  Snowflake,
  CheckCircle2,
} from 'lucide-react';
import {
  BASES,
  BASE_MAP,
  MIX_INS,
  MIXIN_MAP,
  evaluateCup,
} from '../data/ingredients';
import { BaseId, CupDraft, MixInId } from '../types/game';
import { ActiveBrewJob, OrderTicket } from '../types/sim';
import { CeramicCup } from './CeramicCup';
import { cafeAudio } from '../utils/audio';

interface BrewStationProps {
  tickets: OrderTicket[];
  selectedTicketId: string | null;
  draft: CupDraft;
  brewJob: ActiveBrewJob | null;
  waitingOrderCount: number;
  showRecipeGuides: boolean;
  onTakeNextOrder: () => void;
  onSelectTicket: (ticketId: string) => void;
  onChangeDraft: (next: CupDraft) => void;
  onToggleRecipeGuides: () => void;
  onStartBrew: () => void;
  onServeReadyTicket: (ticketId: string) => void;
}

export function BrewStation({
  tickets,
  selectedTicketId,
  draft,
  brewJob,
  waitingOrderCount,
  showRecipeGuides,
  onTakeNextOrder,
  onSelectTicket,
  onChangeDraft,
  onToggleRecipeGuides,
  onStartBrew,
  onServeReadyTicket,
}: BrewStationProps) {
  const openTickets = tickets.filter((t) => t.status !== 'SERVED');
  const activeTicket =
    openTickets.find((t) => t.id === selectedTicketId) ??
    openTickets[0] ??
    null;

  const evaluated = draft.base ? evaluateCup(draft) : null;
  const isBrewingThis = brewJob !== null;

  const selectBase = (base: BaseId) => {
    if (isBrewingThis) return;
    cafeAudio.playWoodTap();
    onChangeDraft({ ...draft, base });
  };

  const toggleMixIn = (mix: MixInId) => {
    if (isBrewingThis) return;
    cafeAudio.playWoodTap();
    if (draft.mixIns.includes(mix)) {
      onChangeDraft({
        ...draft,
        mixIns: draft.mixIns.filter((m) => m !== mix),
      });
      return;
    }
    if (draft.mixIns.length >= 2) {
      onChangeDraft({
        ...draft,
        mixIns: [draft.mixIns[1], mix],
      });
      return;
    }
    onChangeDraft({
      ...draft,
      mixIns: [...draft.mixIns, mix],
    });
  };

  const canBrew =
    activeTicket !== null &&
    activeTicket.status === 'PENDING' &&
    draft.base !== null &&
    !isBrewingThis;

  return (
    <section
      aria-label="Orders and brew station"
      className="flex h-full flex-col justify-between gap-4 rounded-2xl bg-[#F7F2E8]/96 p-4 text-[#2D1E17] shadow-[0_18px_40px_rgba(20,10,5,0.34)] backdrop-blur-sm sm:p-5"
    >
      <div className="space-y-3.5">
        {/* Top Register Action + Queue Status */}
        <div className="flex items-center justify-between gap-3 border-b border-[#2D1E17]/12 pb-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#2D1E17]">
              Order Queue
            </h2>
            <p className="text-xs text-[#6E5546] tabular-nums">
              {openTickets.length} active
              <span className="mx-1.5" aria-hidden="true">
                ·
              </span>
              {waitingOrderCount} at register
            </p>
          </div>

          <button
            type="button"
            onClick={onTakeNextOrder}
            disabled={waitingOrderCount === 0}
            className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
              waitingOrderCount > 0
                ? 'bg-[#C47724] text-[#FFFBF4] shadow-sm hover:bg-[#A9631A] active:scale-[0.97]'
                : 'bg-[#EDE4D3] text-[#8C7263] cursor-not-allowed'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
            Take Order {waitingOrderCount > 0 ? `(${waitingOrderCount})` : ''}
          </button>
        </div>

        {/* Active Ticket Strip */}
        {openTickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#2D1E17]/18 bg-[#FFFDF9]/75 px-4 py-4 text-center text-xs text-[#6E5546]">
            {waitingOrderCount > 0
              ? 'A guest is waiting at the register—click them or press Take Order.'
              : 'No active tickets yet. Guests will walk in through the entrance shortly.'}
          </div>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {openTickets.map((t) => {
              const selected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    cafeAudio.playWoodTap();
                    onSelectTicket(t.id);
                  }}
                  className={`flex min-w-[138px] shrink-0 cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-left transition-all ${
                    t.status === 'READY'
                      ? 'border-[#487355] bg-[#E6EFE8] text-[#264730]'
                      : selected
                        ? 'border-[#C47724] bg-[#FFF4E2] text-[#2D1E17]'
                        : 'border-[#2D1E17]/12 bg-[#FFFDF9] text-[#2D1E17] hover:bg-[#F3E9D8]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold">
                      {t.customerName}
                    </span>
                    <span className="text-[11px] font-semibold text-[#6E5546] tabular-nums">
                      ${t.price.toFixed(2)}
                    </span>
                  </div>
                  <span className="mt-0.5 truncate text-[11px] text-[#523A2E]">
                    {t.temperature === 'iced' ? 'Iced' : 'Hot'} {t.recipeName.replace(/^Iced /, '')}
                  </span>
                  <span className="mt-0.5 text-[10px] font-semibold text-[#487355]">
                    {t.status === 'READY'
                      ? 'Ready to serve'
                      : t.status === 'BREWING'
                        ? t.assignedToHelper
                          ? 'Sam brewing…'
                          : 'Brewing…'
                        : 'Needs brewing'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Selected Ticket Recipe Guide & Live Cup */}
        <div className="flex items-center gap-3 rounded-xl border border-[#2D1E17]/10 bg-[#FFFDF9]/90 px-3 py-2.5">
          <CeramicCup
            draft={draft}
            size="sm"
            serving={brewJob !== null}
          />
          <div className="min-w-0 flex-1">
            {activeTicket ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display truncate text-sm font-semibold text-[#2D1E17]">
                    {activeTicket.customerName}: {activeTicket.recipeName}
                  </p>
                  <button
                    type="button"
                    onClick={onToggleRecipeGuides}
                    title={showRecipeGuides ? 'Hide recipe hint' : 'Show recipe hint'}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#6E5546] hover:text-[#2D1E17] whitespace-nowrap shrink-0"
                  >
                    {showRecipeGuides ? (
                      <EyeOff className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3 w-3" aria-hidden="true" />
                    )}
                    Guide
                  </button>
                </div>

                {showRecipeGuides ? (
                  <p className="mt-1 text-xs font-medium text-[#487355]">
                    {activeTicket.temperature === 'iced' ? 'Iced' : 'Hot'}
                    {' · '}
                    {BASE_MAP[activeTicket.base].name}
                    {' + '}
                    {activeTicket.mixIns
                      .map((id) => MIXIN_MAP[id].name)
                      .join(' + ')}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#6E5546]">
                    Guide hidden — check Menu if you need a refresher.
                  </p>
                )}

                <p className="mt-1 text-[11px] text-[#7A6051]">
                  In cup:{' '}
                  <span className="font-medium text-[#2D1E17]">
                    {evaluated ? evaluated.name : 'Empty'}
                  </span>
                </p>
              </>
            ) : (
              <div>
                <p className="font-display text-sm font-semibold text-[#2D1E17]">
                  Barista Station Ready
                </p>
                <p className="mt-0.5 text-xs text-[#6E5546]">
                  Take a customer’s order to start brewing.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bases */}
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#6E5546]">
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
          <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#6E5546]">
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
                  {m.name.replace('Whole ', 'Milk')}
                </button>
              );
            })}
          </div>
        </div>

        {/* Temperature */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#EDE4D3] p-1">
            <button
              type="button"
              onClick={() => {
                cafeAudio.playWoodTap();
                onChangeDraft({ ...draft, temperature: 'hot' });
              }}
              className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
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
              onClick={() => {
                cafeAudio.playWoodTap();
                onChangeDraft({ ...draft, temperature: 'iced' });
              }}
              className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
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
              cafeAudio.playWoodTap();
              onChangeDraft({
                base: null,
                mixIns: [],
                temperature: 'hot',
                latteArt: 'heart',
              });
            }}
            disabled={!draft.base && draft.mixIns.length === 0}
            className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#6E5546] hover:bg-[#EDE4D3] hover:text-[#2D1E17] disabled:opacity-40 whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      {/* Primary Action Button: Brew or Serve */}
      <div className="border-t border-[#2D1E17]/12 pt-3">
        {activeTicket?.status === 'READY' ? (
          <button
            type="button"
            onClick={() => onServeReadyTicket(activeTicket.id)}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#487355] px-5 py-2.5 text-sm font-semibold text-[#F7FBF8] shadow-sm transition-all hover:bg-[#3A5F46] active:scale-[0.98]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Serve to {activeTicket.customerName}
          </button>
        ) : brewJob ? (
          <div className="relative flex min-h-[46px] w-full items-center justify-center overflow-hidden rounded-xl bg-[#EDE4D3] text-sm font-semibold text-[#2D1E17]">
            <div
              className="absolute inset-y-0 left-0 bg-[#C47724]/35 transition-all duration-75"
              style={{
                width: `${Math.min(100, Math.round((brewJob.elapsed / brewJob.duration) * 100))}%`,
              }}
            />
            <span className="relative z-10 inline-flex items-center gap-2">
              <Coffee className="h-4 w-4" aria-hidden="true" />
              Brewing {brewJob.drinkName}…
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={onStartBrew}
            disabled={!canBrew}
            className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C47724] px-5 py-2.5 text-sm font-semibold text-[#FFFBF4] shadow-sm transition-all hover:bg-[#A9631A] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Coffee className="h-4 w-4" aria-hidden="true" />
            {activeTicket
              ? `Brew for ${activeTicket.customerName}`
              : 'Select an Order First'}
          </button>
        )}
      </div>
    </section>
  );
}
