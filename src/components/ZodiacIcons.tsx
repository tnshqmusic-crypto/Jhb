import { PC, PlanetKey } from '../engine/astroData';

export const ZODIAC_PATHS: readonly string[] = [
  '<path d="M12 21v-9"/><path d="M12 12C7 13 3.5 9.5 5.5 6 7.5 3 11 5 10 8"/><path d="M12 12c5 1 8.5-2.5 6.5-6-2-3-5.5-1-4.5 2"/>',
  '<circle cx="12" cy="14" r="5"/><path d="M4 4c0 4.5 3.5 7 8 7s8-2.5 8-7"/>',
  '<path d="M5 4c4 2 10 2 14 0M5 20c4-2 10-2 14 0M9 6.5v11M15 6.5v11"/>',
  '<ellipse cx="12" cy="14" rx="6" ry="4"/><path d="M6 12C3 11 3 6 6.5 6M18 12c3-1 3-6-.5-6M8 17.5l-2 3M12 18v3M16 17.5l2 3"/>',
  '<circle cx="12" cy="12" r="8.5" stroke-dasharray="2.2 1.8"/><circle cx="12" cy="12.5" r="5"/><path d="M10 11.5h.01M14 11.5h.01M11 14.5h2l-1 1.3z"/>',
  '<circle cx="10" cy="5.5" r="2.5"/><path d="M10 8c-4 2-5 6-5 13h10c0-7-1-11-5-13z"/><path d="M19 3v9M17.5 5.5L19 7l1.5-1.5M17.5 8.5L19 10l1.5-1.5"/>',
  '<path d="M4 19h16M12 19V6M5 9h14M5 9l-2.5 6a2.8 2.8 0 0 0 5 0zM19 9l-2.5 6a2.8 2.8 0 0 0 5 0z"/><circle cx="12" cy="4.5" r="1.2"/>',
  '<path d="M3 7v9M3 8c0-3 3-3 3 0v8M6 8c0-3 3-3 3 0v8M9 8c0-3 3-3 3 0v7c0 3 3 4 7 3M19 18l-2-2.5M19 18l-2.8 1.2"/>',
  '<path d="M5 3c10 1 15 6 16 16M5 3c1 10 6 15 16 16"/><path d="M3 21L20 4M20 4h-5M20 4v5"/>',
  '<path d="M4 5c2 0 3 2 3 5v5M7 10c0-3 1-5 3-5s3 2 3 5v7c0 2 2 3 4 2a3 3 0 1 0-2-5"/>',
  '<path d="M3 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0M3 16c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>',
  '<path d="M4 4c4 3 4 13 0 16M20 4c-4 3-4 13 0 16M5 12h14"/>',
];

export function ZodiacIcon({
  index,
  size = 18,
  className = '',
}: {
  index: number;
  size?: number;
  className?: string;
}) {
  const safe = ((index % 12) + 12) % 12;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ZODIAC_PATHS[safe] }}
    />
  );
}

export function PlanetIconSvg({
  planet,
  size = 28,
  retro = false,
}: {
  planet: PlanetKey;
  size?: number;
  retro?: boolean;
}) {
  const c = PC[planet];
  const r = 10;
  return (
    <svg viewBox="-20 -20 40 40" width={size} height={size} aria-hidden="true" className="shrink-0">
      <defs>
        <radialGradient id={`picon-${planet}`} cx="32%" cy="28%" r="78%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
          <stop offset="52%" stopColor={c} />
          <stop offset="100%" stopColor={c} stopOpacity="0.88" />
        </radialGradient>
      </defs>
      {planet === 'Su' && (
        <>
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              y1={-r - 2}
              y2={-r - (i % 2 ? 3.5 : 5.6)}
              stroke="#F4B13E"
              strokeWidth={1.45}
              strokeLinecap="round"
              transform={`rotate(${i * 30})`}
            />
          ))}
          <circle r={r * 0.9} fill={`url(#picon-${planet})`} />
        </>
      )}
      {planet === 'Mo' && (
        <path
          d={`M${r * 0.25} ${-r * 0.95}A${r * 0.95} ${r * 0.95} 0 1 0 ${r * 0.25} ${r * 0.95}A${r * 0.62} ${r * 0.95} 0 1 1 ${r * 0.25} ${-r * 0.95}Z`}
          fill="#EEF2FA"
        />
      )}
      {planet === 'Sa' && (
        <g transform="rotate(-18)">
          <path d={`M${-r * 1.75} 0A${r * 1.75} ${r * 0.48} 0 0 1 ${r * 1.75} 0`} fill="none" stroke="#EAD59B" strokeWidth={2} strokeLinecap="round" />
          <circle r={r * 0.78} fill={`url(#picon-${planet})`} />
          <path d={`M${-r * 1.75} 0A${r * 1.75} ${r * 0.48} 0 0 0 ${r * 1.75} 0`} fill="none" stroke="#EAD59B" strokeWidth={2} strokeLinecap="round" />
        </g>
      )}
      {planet === 'Ju' && (
        <>
          <circle r={r} fill={`url(#picon-${planet})`} />
          {[-0.42, 0, 0.42].map((t) => {
            const y = t * r;
            const hx = Math.sqrt(r * r - y * y) - 0.8;
            return (
              <path
                key={t}
                d={`M${-hx} ${y}H${hx}`}
                stroke="#9E5E1E"
                strokeOpacity={0.7}
                strokeWidth={1.6}
                strokeLinecap="round"
              />
            );
          })}
        </>
      )}
      {planet === 'Ra' && (
        <>
          <circle r={r * 0.92} fill={`url(#picon-${planet})`} />
          <path d="M-5.5 0.5A5.5 5.5 0 0 1 5.5 0.5" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={-5.5} cy={0.5} r={1.25} fill="#fff" />
          <circle cx={5.5} cy={0.5} r={1.25} fill="#fff" />
        </>
      )}
      {planet === 'Ke' && (
        <>
          <circle r={r * 0.92} fill={`url(#picon-${planet})`} />
          <path d="M-5.5 -0.5A5.5 5.5 0 0 0 5.5 -0.5" fill="none" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" />
          <circle cx={-5.5} cy={-0.5} r={1.25} fill="#fff" />
          <circle cx={5.5} cy={-0.5} r={1.25} fill="#fff" />
        </>
      )}
      {(planet === 'Ma' || planet === 'Me' || planet === 'Ve') && (
        <circle r={planet === 'Me' ? r * 0.85 : r * 0.94} fill={`url(#picon-${planet})`} />
      )}
      {retro && (
        <g transform="translate(10 -10)">
          <circle r={4.6} fill="#9F223A" />
          <text y={2.5} textAnchor="middle" fill="#fff" fontSize={6.5} fontWeight={700}>
            R
          </text>
        </g>
      )}
    </svg>
  );
}
