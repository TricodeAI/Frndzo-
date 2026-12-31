export default function DonutChart({
  total = 0,
  totalLabel = 'TOTAL',
  segments = [],
  size = 176,
  strokeWidth = 22,
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = segments.reduce((sum, s) => sum + (s.value || 0), 0);

  let cumulativePercent = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
      {/* SVG Ring */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          {/* Base track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(168, 85, 247, 0.14)"
            strokeWidth={strokeWidth}
          />
          {safeTotal > 0 &&
            segments.map((seg) => {
              if (!seg.value) return null;
              const pct = seg.value / safeTotal;
              const dashLength = pct * circumference;
              const dashOffset = -cumulativePercent * circumference;
              cumulativePercent += pct;
              return (
                <circle
                  key={seg.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-500 ease-out"
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-3xl font-extrabold tracking-tight leading-none">
            {total}
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] fz-text-muted mt-1.5">
            {totalLabel}
          </span>
        </div>
      </div>

      {/* Legend + Progress Bars */}
      <div className="flex-1 w-full space-y-4">
        {segments.map((seg) => {
          const pct = safeTotal > 0 ? Math.round((seg.value / safeTotal) * 100) : 0;
          return (
            <div key={seg.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  {seg.label}
                </span>
                <span className="text-xs font-semibold tabular-nums">
                  {seg.value}{' '}
                  <span className="fz-text-muted font-normal">({pct}%)</span>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${pct}%`, backgroundColor: seg.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
