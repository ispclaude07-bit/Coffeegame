import { ArrowRight, Store } from 'lucide-react';
import { DayReport } from '../types/sim';

interface DayLedgerCardProps {
  report: DayReport;
  totalCash: number;
  bestDayRevenue: number;
  onNextDay: () => void;
  onOpenUpgrades: () => void;
}

export function DayLedgerCard({
  report,
  totalCash,
  bestDayRevenue,
  onNextDay,
  onOpenUpgrades,
}: DayLedgerCardProps) {
  const gross = report.revenue + report.tips;

  return (
    <section
      aria-label="End of day ledger"
      className="animate-fade-up mx-auto w-full max-w-2xl rounded-2xl bg-[#F7F2E8]/96 p-7 text-[#2D1E17] shadow-[0_24px_60px_rgba(20,10,5,0.45)] backdrop-blur-sm sm:p-9"
    >
      <p className="text-xs text-[#6E5546] tabular-nums">
        Closing bell · 5:00 PM
        <span className="mx-1.5" aria-hidden="true">
          ·
        </span>
        Rating {report.endReputation.toFixed(1)} / 5.0
      </p>

      <h2 className="font-display mt-2 text-3xl font-semibold text-[#2D1E17] sm:text-4xl">
        Day {report.dayNumber} Register Report
      </h2>

      {/* Key metrics row */}
      <div className="mt-6 grid grid-cols-2 gap-4 border-y border-[#2D1E17]/12 py-5 sm:grid-cols-4">
        <div>
          <p className="text-xs text-[#6E5546]">Total Earned</p>
          <p className="font-display mt-1 text-2xl font-semibold text-[#487355] tabular-nums">
            ${gross.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6E5546]">Tips</p>
          <p className="font-display mt-1 text-2xl font-semibold text-[#2D1E17] tabular-nums">
            ${report.tips.toFixed(2)}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6E5546]">Cups Served</p>
          <p className="font-display mt-1 text-2xl font-semibold text-[#2D1E17] tabular-nums">
            {report.cupsServed}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#6E5546]">Perfect Pours</p>
          <p className="font-display mt-1 text-2xl font-semibold text-[#2D1E17] tabular-nums">
            {report.perfectCups}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 text-sm text-[#523A2E]">
        <p>
          Cash on hand:{' '}
          <span className="font-semibold text-[#2D1E17] tabular-nums">
            ${totalCash.toFixed(2)}
          </span>
          <span className="mx-2 text-[#8C7263]" aria-hidden="true">
            ·
          </span>
          Best day:{' '}
          <span className="font-semibold text-[#2D1E17] tabular-nums">
            ${bestDayRevenue.toFixed(2)}
          </span>
        </p>
        <p>
          Most ordered:{' '}
          <span className="font-semibold text-[#2D1E17]">
            {report.bestDrink}
          </span>
          {report.walkouts > 0 && (
            <span className="ml-2 text-xs text-[#8C4D3B] tabular-nums">
              · {report.walkouts} left early
            </span>
          )}
        </p>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onNextDay}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#C47724] px-6 py-2.5 text-sm font-semibold text-[#FFFBF4] shadow-sm transition-colors hover:bg-[#A9631A] whitespace-nowrap shrink-0"
        >
          Open Day {report.dayNumber + 1}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onOpenUpgrades}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#2D1E17]/18 bg-[#FFFDF9] px-5 py-2.5 text-sm font-medium text-[#2D1E17] transition-colors hover:bg-[#EDE4D3] whitespace-nowrap shrink-0"
        >
          <Store className="h-4 w-4" aria-hidden="true" />
          Shop Upgrades
        </button>
      </div>
    </section>
  );
}
