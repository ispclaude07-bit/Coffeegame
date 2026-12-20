const MOTES = [
  { left: '14%', top: '18%', size: 4, delay: '0s', dur: '10s' },
  { left: '26%', top: '34%', size: 3, delay: '1.8s', dur: '8.5s' },
  { left: '42%', top: '15%', size: 5, delay: '3.2s', dur: '11s' },
  { left: '58%', top: '28%', size: 3, delay: '0.9s', dur: '9.5s' },
  { left: '72%', top: '22%', size: 4, delay: '2.4s', dur: '10.5s' },
  { left: '84%', top: '42%', size: 3, delay: '4.1s', dur: '9s' },
  { left: '34%', top: '52%', size: 4, delay: '1.2s', dur: '12s' },
  { left: '66%', top: '56%', size: 3, delay: '3.7s', dur: '8s' },
];

export function SunlitMotes() {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {MOTES.map((m, i) => (
        <span
          key={i}
          className="animate-mote absolute rounded-full bg-[#FFE4A8]"
          style={{
            left: m.left,
            top: m.top,
            width: `${m.size}px`,
            height: `${m.size}px`,
            animationDelay: m.delay,
            animationDuration: m.dur,
          }}
        />
      ))}
    </div>
  );
}
