import { PlanetKey, SG, SS } from '../engine/astroData';
import { ZODIAC_PATHS } from './ZodiacIcons';

export interface ChartToken {
  k: PlanetKey | 'As' | 'Gk' | 'Md';
  r?: boolean;
  t?: boolean;
}

interface KundliChartSvgProps {
  houses: ChartToken[][]; // index 0 = house 1 (for North) or sign index (computed cleanly below)
  baseSign: number; // sign index occupying house 1 (0..11)
  styleMode: 'north' | 'south';
  label: string;
  selectedHouse?: number | null;
  onSelectHouse?: (houseNum: number) => void;
}

// House coordinates in 400x400 North Indian diamond layout
const NORTH_HOUSES: Array<[number, number, number, number, number, number, number]> = [
  [200, 42, 200, 112, 3, 28, 26],
  [103, 24, 103, 62, 2, 26, 22],
  [24, 103, 56, 103, 2, 24, 24],
  [103, 145, 103, 205, 3, 26, 24],
  [24, 297, 56, 297, 2, 24, 24],
  [103, 376, 103, 338, 2, 26, 22],
  [200, 238, 200, 306, 3, 28, 26],
  [297, 376, 297, 338, 2, 26, 22],
  [376, 297, 344, 297, 2, 24, 24],
  [297, 145, 297, 205, 3, 26, 24],
  [376, 103, 344, 103, 2, 24, 24],
  [297, 24, 297, 62, 2, 26, 22],
];

// Exact North Indian diamond/triangle polygon paths (400x400, inner square 8..392)
const NORTH_POLYGONS: string[] = [
  'M200 8 L296 104 L200 200 L104 104 Z', // H1 Top diamond
  'M8 8 L200 8 L104 104 Z',              // H2 Top-left triangle
  'M8 8 L104 104 L8 200 Z',              // H3 Upper-left triangle
  'M104 104 L200 200 L104 296 L8 200 Z', // H4 Left diamond
  'M8 200 L104 296 L8 392 Z',            // H5 Lower-left triangle
  'M8 392 L104 296 L200 392 Z',          // H6 Bottom-left triangle
  'M200 200 L296 296 L200 392 L104 296 Z', // H7 Bottom diamond
  'M200 392 L296 296 L392 392 Z',        // H8 Bottom-right triangle
  'M392 200 L392 392 L296 296 Z',        // H9 Lower-right triangle
  'M296 104 L392 200 L296 296 L200 200 Z', // H10 Right diamond
  'M392 8 L392 200 L296 104 Z',          // H11 Upper-right triangle
  'M200 8 L392 8 L296 104 Z',            // H12 Top-right triangle
];

// South Indian fixed sign grid coordinates (col, row) for Aries(0)..Pisces(11)
const SOUTH_CELLS: Array<[number, number]> = [
  [1, 0], [2, 0], [3, 0],
  [3, 1], [3, 2],
  [3, 3], [2, 3], [1, 3], [0, 3],
  [0, 2], [0, 1], [0, 0],
];

const SHORT_LABEL: Record<string, string> = {
  Su: 'Su', Mo: 'Mo', Ma: 'Ma', Me: 'Me', Ju: 'Ju',
  Ve: 'Ve', Sa: 'Sa', Ra: 'Ra', Ke: 'Ke', As: 'Asc', Gk: 'Gk', Md: 'Md',
};

const COLOR_MAP: Record<string, string> = {
  Su: '#F4B13E',
  Mo: '#DCE3F0',
  Ma: '#E25B47',
  Me: '#55C494',
  Ju: '#E9C85E',
  Ve: '#F3CCE5',
  Sa: '#9FB6F8',
  Ra: '#BFA9E0',
  Ke: '#B89171',
  As: '#E3BC66',
  Gk: '#A89F91',
  Md: '#A89F91',
};

export function KundliChartSvg({
  houses,
  baseSign,
  styleMode,
  label,
  selectedHouse,
  onSelectHouse,
}: KundliChartSvgProps) {
  if (styleMode === 'south') {
    // Re-index tokens by absolute sign (0..11)
    const bySign: Array<{ houseNum: number; tokens: ChartToken[] }> = Array.from({ length: 12 }, (_, sIdx) => {
      const hIdx = (sIdx - baseSign + 12) % 12;
      return { houseNum: hIdx + 1, tokens: houses[hIdx] || [] };
    });

    return (
      <svg
        viewBox="0 0 400 400"
        className="w-full max-w-[430px] h-auto mx-auto block select-none [-webkit-tap-highlight-color:transparent]"
        role="img"
        aria-label={`${label} (South Indian style)`}
      >
        <defs>
          <linearGradient id="sk-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#16234B" />
            <stop offset="100%" stopColor="#0D1530" />
          </linearGradient>
        </defs>
        <rect x={2} y={2} width={396} height={396} rx={12} fill="url(#sk-bg)" stroke="#E3BC66" strokeWidth={1.6} />

        {/* Center merged info cell */}
        <rect x={100} y={100} width={200} height={200} fill="#0F1938" stroke="#E3BC66" strokeOpacity={0.35} strokeWidth={1} />
        <text x={200} y={182} textAnchor="middle" fill="#E3BC66" fontSize={20} fontFamily="Cormorant Garamond, serif" fontWeight={600}>
          {label}
        </text>
        <text x={200} y={206} textAnchor="middle" fill="#B8AD9D" fontSize={12} fontFamily="Plus Jakarta Sans, sans-serif">
          Lagna: {SG[baseSign]} ({SS[baseSign]})
        </text>
        <text x={200} y={228} textAnchor="middle" fill="#8C8275" fontSize={11} fontFamily="Plus Jakarta Sans, sans-serif">
          Click any box for details
        </text>

        {SOUTH_CELLS.map(([col, row], signIdx) => {
          const x = col * 100;
          const y = row * 100;
          const cell = bySign[signIdx];
          const isAsc = signIdx === baseSign;
          const isSelected = selectedHouse === cell.houseNum;
          return (
            <g
              key={signIdx}
              onClick={() => onSelectHouse?.(cell.houseNum)}
              className={onSelectHouse ? 'cursor-pointer' : ''}
            >
              <rect
                x={x}
                y={y}
                width={100}
                height={100}
                fill={isSelected ? 'rgba(227,188,102,0.2)' : isAsc ? 'rgba(227,188,102,0.09)' : 'transparent'}
                stroke="#E3BC66"
                strokeOpacity={isSelected ? 0.95 : 0.4}
                strokeWidth={isSelected ? 1.8 : 1}
              />
              {isAsc && (
                <path d={`M${x + 2} ${y + 20} L${x + 20} ${y + 2}`} stroke="#E3BC66" strokeWidth={1.6} />
              )}
              <text x={x + 8} y={y + 16} fill="#E3BC66" fontSize={9.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">
                {SG[signIdx].slice(0, 3).toUpperCase()} · H{cell.houseNum}
              </text>
              <g transform={`translate(${x + 76} ${y + 6}) scale(0.62)`} fill="none" stroke="#E3BC66" strokeOpacity={0.7} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: ZODIAC_PATHS[signIdx] }} />

              <foreignObject x={x + 6} y={y + 24} width={88} height={70}>
                <div className="flex flex-wrap items-center justify-center gap-1 pt-1">
                  {cell.tokens.map((tok, i) => (
                    <span
                      key={`${tok.k}-${i}`}
                      className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold font-mono-tabular leading-none"
                      style={{
                        color: tok.k === 'As' ? '#1E1404' : COLOR_MAP[tok.k] || '#F5EEE2',
                        backgroundColor: tok.k === 'As' ? '#E3BC66' : 'rgba(255,255,255,0.06)',
                      }}
                    >
                      {SHORT_LABEL[tok.k]}
                      {tok.r && tok.k !== 'Ra' && tok.k !== 'Ke' ? '*' : ''}
                    </span>
                  ))}
                </div>
              </foreignObject>
            </g>
          );
        })}
      </svg>
    );
  }

  // North Indian Diamond Layout
  return (
    <svg
      viewBox="0 0 400 400"
      className="w-full max-w-[430px] h-auto mx-auto block select-none [-webkit-tap-highlight-color:transparent]"
      role="img"
      aria-label={`${label} (North Indian style)`}
    >
      <defs>
        <linearGradient id="nk-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#16234B" />
          <stop offset="100%" stopColor="#0D1530" />
        </linearGradient>
      </defs>

      <rect x={2} y={2} width={396} height={396} rx={12} fill="url(#nk-bg)" stroke="#E3BC66" strokeWidth={1.8} />

      {/* Subtle house shading for Ascendant diamond */}
      <path d="M200 8L296 104L200 200L104 104Z" fill="#E3BC66" fillOpacity={selectedHouse === 1 ? 0.2 : 0.09} />
      <path d="M104 104L200 200L104 296L8 200Z M200 200L296 104L392 200L296 296Z M104 296L200 200L296 296L200 392Z" fill="#E3BC66" fillOpacity={0.035} />

      {/* Sacred center dot */}
      <circle cx={200} cy={200} r={2.5} fill="#E3BC66" fillOpacity={0.6} />

      {/* Diamond grid lines */}
      <rect x={8} y={8} width={384} height={384} fill="none" stroke="#E3BC66" strokeWidth={1.25} strokeOpacity={0.8} />
      <path d="M8 8L392 392M392 8L8 392" fill="none" stroke="#E3BC66" strokeWidth={1.15} strokeOpacity={0.7} />
      <path d="M200 8L392 200L200 392L8 200Z" fill="none" stroke="#E3BC66" strokeWidth={1.4} strokeOpacity={0.9} />

      {NORTH_HOUSES.map(([sx, sy, cx, cy, mc, dx, dy], idx) => {
        const houseNum = idx + 1;
        const zi = (baseSign + idx) % 12;
        const clampedX = Math.min(Math.max(sx, 28), 372);
        const tokens = houses[idx] || [];
        const rows = Math.ceil(tokens.length / mc);
        const isSelected = selectedHouse === houseNum;

        return (
          <g
            key={houseNum}
            onClick={() => onSelectHouse?.(houseNum)}
            className={onSelectHouse ? 'cursor-pointer' : ''}
          >
            {/* Exact house polygon highlight & tap target (zero circle bleed across borders) */}
            <path
              d={NORTH_POLYGONS[idx]}
              fill={isSelected ? 'rgba(227,188,102,0.16)' : 'transparent'}
              stroke={isSelected ? '#E3BC66' : 'none'}
              strokeWidth={isSelected ? 1.5 : 0}
              strokeOpacity={isSelected ? 0.75 : 0}
            />

            {/* Sign number badge cleanly centered */}
            <rect
              x={clampedX - 18}
              y={sy - 10}
              width={36}
              height={19}
              rx={9}
              fill={isSelected ? '#E3BC66' : '#0F1836'}
              stroke="#E3BC66"
              strokeOpacity={isSelected ? 1 : 0.65}
              strokeWidth={1}
            />
            <g
              transform={`translate(${clampedX - 10} ${sy - 0.5}) scale(0.55) translate(-12 -12)`}
              fill="none"
              stroke={isSelected ? '#1C1304' : '#E3BC66'}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dangerouslySetInnerHTML={{ __html: ZODIAC_PATHS[zi] }}
            />
            <text
              x={clampedX + 8}
              y={sy + 3.5}
              textAnchor="middle"
              fill={isSelected ? '#1C1304' : '#F5EEE2'}
              fontSize={10.5}
              fontWeight={600}
              fontFamily="JetBrains Mono, monospace"
            >
              {zi + 1}
            </text>

            {/* Planets */}
            {tokens.map((tok, j) => {
              const row = Math.floor(j / mc);
              const col = j % mc;
              const colsInRow = row < rows - 1 ? mc : tokens.length - row * mc;
              const px = cx + (col - (colsInRow - 1) / 2) * dx * 1.04;
              const py = cy + (row - (rows - 1) / 2) * dy * 1.12;

              if (tok.k === 'As') {
                return (
                  <g key="As" transform={`translate(${px} ${py})`}>
                    <path d="M0 -11L13 0L0 11L-13 0Z" fill="#E3BC66" />
                    <text y={3.2} textAnchor="middle" fill="#1E1404" fontSize={8.5} fontWeight={700} fontFamily="Plus Jakarta Sans, sans-serif">
                      Asc
                    </text>
                  </g>
                );
              }
              if (tok.t) {
                return (
                  <g key={tok.k} transform={`translate(${px} ${py})`}>
                    <rect x={-11} y={-8} width={22} height={16} rx={4} fill="#2A231B" stroke="#E3BC66" strokeOpacity={0.5} />
                    <text y={3.2} textAnchor="middle" fill="#F5EEE2" fontSize={8.5} fontWeight={600} fontFamily="JetBrains Mono, monospace">
                      {SHORT_LABEL[tok.k]}
                    </text>
                  </g>
                );
              }
              return (
                <g key={tok.k} transform={`translate(${px} ${py})`}>
                  <circle r={11.5} fill="#0F1836" fillOpacity={0.92} stroke={COLOR_MAP[tok.k]} strokeOpacity={0.7} strokeWidth={1.15} />
                  <text
                    y={3.5}
                    textAnchor="middle"
                    fill={COLOR_MAP[tok.k]}
                    fontSize={9.5}
                    fontWeight={700}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {SHORT_LABEL[tok.k]}
                  </text>
                  {tok.r && tok.k !== 'Ra' && tok.k !== 'Ke' && (
                    <g transform="translate(9 -9)">
                      <circle r={4.2} fill="#9F223A" />
                      <text y={2.4} textAnchor="middle" fill="#fff" fontSize={6.2} fontWeight={700}>
                        R
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}
