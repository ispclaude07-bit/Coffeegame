import { Coffee } from 'lucide-react';
import {
  DOOR_POS,
  QUEUE_SLOTS,
  TABLE_SLOTS,
} from '../data/cafeSim';
import {
  BaristaEntity,
  CustomerEntity,
  FloatingNote,
  OrderTicket,
} from '../types/sim';
import { MiniFigure } from './MiniFigure';

interface CafeFloorProps {
  customers: CustomerEntity[];
  baristas: BaristaEntity[];
  tickets: OrderTicket[];
  floatingNotes: FloatingNote[];
  seatingLevel: number;
  decorLevel: number;
  selectedTicketId: string | null;
  brewingProgress: number | null;
  onTakeOrder: (customerId: string) => void;
  onSelectTicket: (ticketId: string) => void;
}

export function CafeFloor({
  customers,
  baristas,
  tickets,
  floatingNotes,
  seatingLevel,
  decorLevel,
  selectedTicketId,
  brewingProgress,
  onTakeOrder,
  onSelectTicket,
}: CafeFloorProps) {
  const unlockedTables = TABLE_SLOTS.filter(
    (t) => t.requiresSeatingLevel <= seatingLevel
  );
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId);
  const hasWaitingOrderCustomer = customers.some(
    (c) => c.state === 'WAITING_ORDER'
  );

  return (
    <div
      aria-label="Sunlit café floorplan"
      className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#F2DCB8]/35 bg-[#C89D72] shadow-[0_20px_48px_rgba(20,10,5,0.44)] select-none"
    >
      {/* Warm sunlit timber plank background */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'repeating-linear-gradient(0deg, #C79A6D 0px, #C79A6D 31px, #B4865B 31px, #B4865B 33px)',
        }}
      />

      {/* Sunlit window light beams falling across the floor */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, rgba(255,244,210,0.34) 0%, rgba(255,244,210,0.12) 32%, transparent 54%), linear-gradient(125deg, transparent 58%, rgba(255,237,191,0.22) 72%, transparent 88%)',
        }}
      />

      {/* Back wall (tall sunlit windows & timber trim) */}
      <div className="absolute inset-x-0 top-0 h-[13%] border-b-4 border-[#5C3A23] bg-[#462B1A]">
        {/* Three tall golden window panes */}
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

      {/* Behind-the-bar stone tile strip */}
      <div
        aria-hidden="true"
        className="absolute inset-x-[6%] top-[13%] h-[15%] border-x border-[#8C613E]/30 bg-[#8E6C4D]/45"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(60,36,20,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(60,36,20,0.12) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Long Wooden Barista Counter */}
      <div className="absolute inset-x-[7%] top-[27.5%] h-[8%] rounded-md border-2 border-[#4A2E1B] bg-gradient-to-b from-[#6F482D] to-[#52331E] shadow-[0_6px_14px_rgba(32,18,10,0.34)]">
        {/* Pickup Pass Mat */}
        <div
          className="absolute top-1 bottom-1 flex w-[16%] -translate-x-1/2 items-center justify-center rounded border border-[#E6CEAC]/40 bg-[#487355]/85 text-[10px] font-semibold tracking-wide text-[#F5F9F5]"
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
          {brewingProgress !== null && (
            <div className="mt-0.5 h-1.5 w-[80%] overflow-hidden rounded-full bg-[#2B1B12]/35">
              <div
                className="h-full bg-[#C47724] transition-all duration-75"
                style={{ width: `${Math.round(brewingProgress * 100)}%` }}
              />
            </div>
          )}
        </div>

        {/* Syrup & Milk Rack */}
        <div
          className="absolute -top-1 flex h-[86%] w-[13%] -translate-x-1/2 items-center justify-center gap-1 rounded border border-[#4A2E1B]/60 bg-[#E6D6BE] shadow-xs"
          style={{ left: '45.3%' }}
        >
          <span className="h-3 w-2 rounded-sm bg-[#6C8C57]" />
          <span className="h-3.5 w-2 rounded-sm bg-[#D4922A]" />
          <span className="h-3 w-2 rounded-sm bg-[#FFFDF9]" />
          <span className="h-3 w-2 rounded-sm bg-[#A55A31]" />
        </div>

        {/* Brass Cash Register (clickable to take next order!) */}
        <button
          type="button"
          onClick={() => {
            const waiter = customers.find((c) => c.state === 'WAITING_ORDER');
            if (waiter) onTakeOrder(waiter.id);
          }}
          disabled={!hasWaitingOrderCustomer}
          aria-label="Cash register — take next customer order"
          className={`absolute -top-2 flex h-[106%] w-[14%] -translate-x-1/2 flex-col items-center justify-center rounded-md border-2 border-[#3C2B20] shadow-md transition-transform ${
            hasWaitingOrderCustomer
              ? 'cursor-pointer bg-gradient-to-b from-[#E5A952] to-[#C47724] hover:scale-105 active:scale-95'
              : 'cursor-default bg-gradient-to-b from-[#B3936B] to-[#8C6E49]'
          }`}
          style={{ left: '66.3%' }}
        >
          <span className="text-[9px] font-bold text-[#2D1E17]">
            {hasWaitingOrderCustomer ? 'Take Order' : 'Register'}
          </span>
        </button>
      </div>

      {/* Subtle Queue Rope / Floor Markers */}
      {QUEUE_SLOTS.map((slot, idx) => (
        <div
          key={idx}
          aria-hidden="true"
          className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#FFF4DE]/45 bg-[#5C3A23]/18"
          style={{ left: `${slot.x}%`, top: `${slot.y + 3}%` }}
        />
      ))}

      {/* Cozy Wooden Tables & Chairs */}
      {unlockedTables.map((table) => {
        const seatedCustomer = customers.find(
          (c) =>
            c.tableId === table.id &&
            (c.state === 'WAITING_DRINK' || c.state === 'DRINKING')
        );
        const ticket = seatedCustomer
          ? tickets.find((t) => t.id === seatedCustomer.orderId)
          : null;

        return (
          <div
            key={table.id}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${table.x}%`, top: `${table.y}%` }}
          >
            {/* Chair behind table */}
            <div className="mx-auto mb-0.5 h-3 w-7 rounded-t-md border border-[#3C2415] bg-[#5C3A23]/80" />
            {/* Table top */}
            <button
              type="button"
              disabled={!ticket}
              onClick={() => ticket && onSelectTicket(ticket.id)}
              aria-label={`${table.label}${ticket ? ` — ${ticket.customerName}` : ''}`}
              className={`relative flex h-11 w-16 items-center justify-center rounded-xl border-2 shadow-[0_6px_12px_rgba(32,18,10,0.3)] transition-transform ${
                ticket && ticket.id === selectedTicketId
                  ? 'cursor-pointer border-[#C47724] bg-[#8D5A36] scale-105'
                  : ticket
                    ? 'cursor-pointer border-[#4A2E1B] bg-[#7A4E2F] hover:scale-105'
                    : 'cursor-default border-[#4A2E1B] bg-[#7A4E2F]'
              }`}
            >
              {/* Small vase or cup on table */}
              {seatedCustomer?.holdingDrinkColor ? (
                <span
                  className="h-3.5 w-3.5 rounded-full border-2 border-[#FFF8EC] shadow-xs"
                  style={{ backgroundColor: seatedCustomer.holdingDrinkColor }}
                />
              ) : (
                <span className="h-2.5 w-2.5 rounded-full bg-[#E8D5B7]/60" />
              )}
            </button>
          </div>
        );
      })}

      {/* Potted Corner Plants */}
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
      {decorLevel > 0 && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[18%] right-[4%] flex h-8 w-8 items-center justify-center rounded-full border border-[#2C4735] bg-[#487355] shadow-md"
          >
            <span className="h-3.5 w-3.5 rounded-full bg-[#7CA67F]" />
          </div>
          {decorLevel >= 2 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[18%] left-[53%] rounded border border-[#3C2415] bg-[#4A2E1B] px-1.5 py-0.5 text-[8px] font-medium text-[#FFD996]"
            >
              Vinyl
            </div>
          )}
        </>
      )}

      {/* Entrance Door & Welcome Mat */}
      <div
        className="pointer-events-none absolute -translate-x-1/2 flex flex-col items-center"
        style={{ left: `${DOOR_POS.x}%`, bottom: '0%' }}
      >
        <div className="mb-1 rounded border border-[#6E472D]/50 bg-[#5C3A23]/80 px-2.5 py-0.5 text-[9px] font-semibold text-[#F7E8CF]">
          Entrance
        </div>
        <div className="h-2.5 w-16 rounded-t-sm border-x-2 border-t-2 border-[#3C2415] bg-[#D9A760]" />
      </div>

      {/* Barista Mini Figures (You & Sam!) */}
      {baristas.map((barista) => {
        const isMoving =
          Math.hypot(barista.target.x - barista.pos.x, barista.target.y - barista.pos.y) >
          1.2;
        return (
          <MiniFigure
            key={barista.id}
            name={barista.name}
            labelSub={barista.id === 'player' ? 'You' : 'Sam'}
            x={barista.pos.x}
            y={barista.pos.y}
            shirtColor={barista.id === 'player' ? '#EFE6D5' : '#D9E4DC'}
            hairColor={barista.hairColor}
            skinColor={barista.skinColor}
            hairStyle={barista.id === 'player' ? 'bun' : 'short'}
            isBarista
            apronColor={barista.apronColor}
            carryingColor={barista.carryingColor}
            isMoving={isMoving}
            facing={barista.facing}
          />
        );
      })}

      {/* Customer Mini Figures */}
      {customers.map((customer) => {
        const isMoving =
          Math.hypot(
            customer.target.x - customer.pos.x,
            customer.target.y - customer.pos.y
          ) > 1.2;
        const canTakeOrder = customer.state === 'WAITING_ORDER';
        const isTicketHighlighted =
          selectedTicket?.customerId === customer.id;
        const hasTicket =
          customer.state === 'WAITING_DRINK' ||
          customer.state === 'WALKING_TO_SEAT';

        return (
          <MiniFigure
            key={customer.id}
            name={customer.appearance.name}
            x={customer.pos.x}
            y={customer.pos.y}
            shirtColor={customer.appearance.shirtColor}
            hairColor={customer.appearance.hairColor}
            skinColor={customer.appearance.skinColor}
            hairStyle={customer.appearance.hairStyle}
            carryingColor={customer.holdingDrinkColor}
            moodIcon={customer.moodIcon}
            patiencePct={(customer.patience / customer.maxPatience) * 100}
            highlighted={isTicketHighlighted}
            clickable={canTakeOrder || hasTicket}
            isMoving={isMoving}
            facing={customer.facing}
            onClick={() => {
              if (canTakeOrder) {
                onTakeOrder(customer.id);
              } else if (hasTicket) {
                onSelectTicket(customer.orderId);
              }
            }}
          />
        );
      })}

      {/* Floating Revenue / Tip / Heart Popups */}
      {floatingNotes.map((note) => (
        <span
          key={note.id}
          aria-hidden="true"
          className={`pointer-events-none absolute z-40 -translate-x-1/2 font-bold drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] tabular-nums ${
            note.tone === 'gold'
              ? 'text-xs text-[#FFE08A]'
              : note.tone === 'sage'
                ? 'text-xs text-[#C6F0CF]'
                : 'text-[11px] text-[#F7EAE5]'
          }`}
          style={{
            left: `${note.x}%`,
            top: `${note.y - note.age * 10}%`,
            opacity: Math.max(0, 1 - note.age / 1.4),
          }}
        >
          {note.text}
        </span>
      ))}
    </div>
  );
}
