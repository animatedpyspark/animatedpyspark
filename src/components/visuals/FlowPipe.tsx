import React from 'react';

interface FlowPipeProps {
  /** Label rendered above/under the animated wire */
  label: string;
  /** Semantic tone for stroke & packet dot */
  tone?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
  /** Whether data packets actively flow right now */
  active?: boolean;
  /** Reverse direction (right -> left, e.g. .collect() back to Driver) */
  reverse?: boolean;
  /** Number of flowing packets (1-3) */
  packets?: number;
  /** Duration in seconds for packet traversal */
  durationSec?: number;
  /** Compact height */
  heightClass?: string;
}

const TONE_MAP = {
  indigo: { stroke: '#6366f1', dot: '#818cf8', text: 'text-indigo-600 dark:text-indigo-300', badge: 'border-indigo-500/35 bg-indigo-500/10' },
  emerald: { stroke: '#10b981', dot: '#34d399', text: 'text-emerald-600 dark:text-emerald-300', badge: 'border-emerald-500/35 bg-emerald-500/10' },
  amber: { stroke: '#f59e0b', dot: '#fbbf24', text: 'text-amber-700 dark:text-amber-300', badge: 'border-amber-500/35 bg-amber-500/10' },
  rose: { stroke: '#f43f5e', dot: '#fb7185', text: 'text-rose-600 dark:text-rose-300', badge: 'border-rose-500/40 bg-rose-500/12' },
  sky: { stroke: '#0ea5e9', dot: '#38bdf8', text: 'text-sky-600 dark:text-sky-300', badge: 'border-sky-500/35 bg-sky-500/10' },
};

/**
 * Animated SVG pipe with moving data packets for visualizing internal Spark RPC,
 * shuffle, spill, and network data movement between execution stages.
 */
export const FlowPipe: React.FC<FlowPipeProps> = ({
  label,
  tone = 'indigo',
  active = true,
  reverse = false,
  packets = 2,
  durationSec = 1.4,
  heightClass = 'h-10',
}) => {
  const t = TONE_MAP[tone];
  const pathD = reverse ? 'M 114 14 L 6 14' : 'M 6 14 L 114 14';

  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <svg className={`${heightClass} w-full max-w-[140px]`} viewBox="0 0 120 28" aria-hidden="true">
        <line
          x1="6"
          y1="14"
          x2="114"
          y2="14"
          stroke={active ? t.stroke : '#64748b'}
          strokeOpacity={active ? 0.55 : 0.28}
          strokeWidth="2.5"
          strokeDasharray={active ? '5 4' : '3 5'}
        />
        {/* Arrowhead */}
        {reverse ? (
          <polygon points="4,14 11,9 11,19" fill={active ? t.stroke : '#64748b'} opacity={active ? 0.85 : 0.35} />
        ) : (
          <polygon points="116,14 109,9 109,19" fill={active ? t.stroke : '#64748b'} opacity={active ? 0.85 : 0.35} />
        )}

        {active &&
          Array.from({ length: Math.min(3, Math.max(1, packets)) }).map((_, i) => (
            <circle key={i} r="4.2" fill={t.dot}>
              <animateMotion
                dur={`${durationSec}s`}
                begin={`${(i * durationSec) / Math.min(3, Math.max(1, packets))}s`}
                repeatCount="indefinite"
                path={pathD}
              />
            </circle>
          ))}
      </svg>
      <span className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold text-center ${t.badge} ${t.text}`}>
        {label}
      </span>
    </div>
  );
};
