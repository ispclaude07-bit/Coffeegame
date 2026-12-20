import { useState } from 'react';
import { X, Check } from 'lucide-react';
import { BASE_MAP, MIXIN_MAP, SIGNATURE_RECIPES } from '../data/ingredients';
import { UPGRADE_CATALOG, getRecipePrice } from '../data/cafeSim';
import { DrawerTab, SimSaveState, UpgradeLevels } from '../types/sim';
import { cafeAudio } from '../utils/audio';

interface UpgradesDrawerProps {
  drawer: DrawerTab;
  save: SimSaveState;
  onClose: () => void;
  onSwitchTab: (tab: DrawerTab) => void;
  onBuyUpgrade: (id: keyof UpgradeLevels) => void;
  onResetSave: () => void;
}

export function UpgradesDrawer({
  drawer,
  save,
  onClose,
  onSwitchTab,
  onBuyUpgrade,
  onResetSave,
}: UpgradesDrawerProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (drawer === 'none') return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1D110A]/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={drawer === 'upgrades' ? 'Café Upgrades' : 'Café Menu'}
      onClick={onClose}
    >
      <div
        className="animate-gentle-slide flex h-full w-full max-w-lg flex-col bg-[#F7F2E8] text-[#2D1E17] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2D1E17]/12 px-6 py-4">
          <div className="flex items-center gap-1 rounded-xl bg-[#EDE4D3] p-1">
            <button
              type="button"
              onClick={() => {
                cafeAudio.playWoodTap();
                onSwitchTab('upgrades');
              }}
              className={`min-h-[36px] cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                drawer === 'upgrades'
                  ? 'bg-[#FFFDF9] text-[#2D1E17] shadow-xs'
                  : 'text-[#6E5546] hover:text-[#2D1E17]'
              }`}
            >
              Upgrades
            </button>
            <button
              type="button"
              onClick={() => {
                cafeAudio.playWoodTap();
                onSwitchTab('menu');
              }}
              className={`min-h-[36px] cursor-pointer rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                drawer === 'menu'
                  ? 'bg-[#FFFDF9] text-[#2D1E17] shadow-xs'
                  : 'text-[#6E5546] hover:text-[#2D1E17]'
              }`}
            >
              Menu
            </button>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-sm font-semibold text-[#487355] tabular-nums">
              ${save.cash.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#6E5546] hover:bg-[#EDE4D3] hover:text-[#2D1E17]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {drawer === 'upgrades' ? (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#2D1E17]">
                  Shop Upgrades
                </h2>
                <p className="mt-1 text-xs text-[#6E5546]">
                  Reinvest earnings into faster machines, extra tables, quality beans, and a helper barista.
                </p>
              </div>

              <div className="divide-y divide-[#2D1E17]/12 border-y border-[#2D1E17]/12">
                {UPGRADE_CATALOG.map((u) => {
                  const level = save.upgrades[u.id];
                  const isMax = level >= u.costs.length;
                  const nextCost = isMax ? null : u.costs[level];
                  const canAfford = nextCost !== null && save.cash >= nextCost;

                  return (
                    <div
                      key={u.id}
                      className="flex items-start justify-between gap-4 py-4"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-base font-semibold text-[#2D1E17]">
                            {u.name}
                          </h3>
                        </div>
                        <p className="mt-0.5 text-xs text-[#487355] tabular-nums">
                          {u.effectLabel(level)}
                          <span className="mx-1.5 text-[#8C7263]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#6E5546]">
                            Level {level}/{u.costs.length}
                          </span>
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[#5A4235]">
                          {u.description}
                        </p>
                      </div>

                      {isMax ? (
                        <span className="inline-flex shrink-0 items-center gap-1 pt-1 text-xs font-semibold text-[#487355] whitespace-nowrap">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Owned
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyUpgrade(u.id)}
                          className={`min-h-[38px] shrink-0 cursor-pointer rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                            canAfford
                              ? 'bg-[#C47724] text-[#FFFBF4] hover:bg-[#A9631A]'
                              : 'bg-[#EDE4D3] text-[#8C7263] cursor-not-allowed'
                          }`}
                        >
                          Buy ${nextCost}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-2">
                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="cursor-pointer text-xs font-medium text-[#8C4D3B] underline-offset-4 hover:underline"
                  >
                    Reset café progress
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-xs text-[#5A4235]">
                      Start over from Day 1 with $20?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetSave();
                      }}
                      className="cursor-pointer rounded-lg bg-[#8C4D3B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#733D2E]"
                    >
                      Confirm Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="cursor-pointer text-xs font-medium text-[#6E5546] hover:text-[#2D1E17]"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#2D1E17]">
                  Café Menu
                </h2>
                <p className="mt-1 text-xs text-[#6E5546]">
                  All 12 drinks your mini regulars can order during a shift.
                </p>
              </div>

              <div className="divide-y divide-[#2D1E17]/10 border-t border-[#2D1E17]/10">
                {SIGNATURE_RECIPES.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-start justify-between gap-4 py-3.5"
                  >
                    <div>
                      <h3 className="font-display text-base font-semibold text-[#2D1E17]">
                        {r.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-[#487355]">
                        {r.temperature === 'iced' ? 'Iced' : 'Hot'}
                        {' · '}
                        {BASE_MAP[r.base].name} +{' '}
                        {r.mixIns.map((m) => MIXIN_MAP[m].name).join(' + ')}
                      </p>
                      <p className="mt-1 text-xs text-[#5A4235]">
                        {r.description}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-[#2D1E17] tabular-nums">
                      ${getRecipePrice(r.id, save.upgrades.beans).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
