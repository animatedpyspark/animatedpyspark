import React from 'react';

export type CourseArtKind =
  | 'core-dag'
  | 'catalyst-shuffle'
  | 'memory-lakehouse'
  | 'streaming-1tb'
  | 'sql-arena'
  | 'xray-study';

/**
 * Crisp dark-canvas SVG architectural diagrams modeled after AlgoMaster's
 * dark vector course thumbnails for immediate visual contrast in both modes.
 */
export const CourseArtwork: React.FC<{ kind: CourseArtKind }> = ({ kind }) => {
  return (
    <div className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-[#070b12]">
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(rgba(148,163,184,0.35) 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />

      {kind === 'core-dag' && (
        <svg viewBox="0 0 360 176" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="glowCore" cx="50%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#070b12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="176" fill="url(#glowCore)" />
          {/* Driver Box */}
          <rect x="34" y="58" width="84" height="58" rx="10" fill="#0f172a" stroke="#34d399" strokeWidth="1.6" />
          <text x="76" y="82" textAnchor="middle" fill="#6ee7b7" fontSize="11" fontWeight="700" fontFamily="monospace">
            DRIVER
          </text>
          <text x="76" y="99" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">
            DAG Scheduler
          </text>
          {/* Arrows to Stage Cut */}
          <line x1="118" y1="87" x2="162" y2="54" stroke="#34d399" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="118" y1="87" x2="162" y2="120" stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="4 3" />
          {/* Stage 0 / 1 Nodes */}
          <rect x="164" y="30" width="82" height="44" rx="8" fill="#111827" stroke="#34d399" strokeWidth="1.3" />
          <text x="205" y="50" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600" fontFamily="monospace">
            Executor 1
          </text>
          <text x="205" y="64" textAnchor="middle" fill="#34d399" fontSize="8.5" fontFamily="monospace">
            Tasks P0 · P1
          </text>
          <rect x="164" y="98" width="82" height="44" rx="8" fill="#111827" stroke="#38bdf8" strokeWidth="1.3" />
          <text x="205" y="118" textAnchor="middle" fill="#e2e8f0" fontSize="10" fontWeight="600" fontFamily="monospace">
            Executor 2
          </text>
          <text x="205" y="132" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">
            Tasks P2 · P3
          </text>
          {/* Output Partitions */}
          <line x1="246" y1="52" x2="278" y2="52" stroke="#34d399" strokeWidth="1.5" />
          <line x1="246" y1="120" x2="278" y2="120" stroke="#38bdf8" strokeWidth="1.5" />
          <rect x="280" y="34" width="50" height="36" rx="7" fill="#064e3b" stroke="#34d399" strokeWidth="1.3" />
          <text x="305" y="56" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            Stage 0
          </text>
          <rect x="280" y="102" width="50" height="36" rx="7" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.3" />
          <text x="305" y="124" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            Stage 1
          </text>
        </svg>
      )}

      {kind === 'catalyst-shuffle' && (
        <svg viewBox="0 0 360 176" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="glowCat" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#070b12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="176" fill="url(#glowCat)" />
          {/* Left Map Partitions */}
          <rect x="30" y="30" width="76" height="32" rx="7" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
          <text x="68" y="50" textAnchor="middle" fill="#bae6fd" fontSize="10" fontFamily="monospace">Map Part 0</text>
          <rect x="30" y="72" width="76" height="32" rx="7" fill="#0f172a" stroke="#a78bfa" strokeWidth="1.4" />
          <text x="68" y="92" textAnchor="middle" fill="#ddd6fe" fontSize="10" fontFamily="monospace">Map Part 1</text>
          <rect x="30" y="114" width="76" height="32" rx="7" fill="#0f172a" stroke="#34d399" strokeWidth="1.4" />
          <text x="68" y="134" textAnchor="middle" fill="#a7f3d0" fontSize="10" fontFamily="monospace">Broadcast</text>
          {/* Shuffle Exchange criss-cross */}
          <path d="M 106 46 C 148 46, 148 90, 192 90" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
          <path d="M 106 88 C 148 88, 148 46, 192 46" stroke="#a78bfa" strokeWidth="1.5" fill="none" />
          <path d="M 106 130 C 155 130, 155 130, 192 130" stroke="#34d399" strokeWidth="1.6" strokeDasharray="4 3" fill="none" />
          {/* AQE center pill */}
          <rect x="194" y="34" width="136" height="108" rx="11" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
          <text x="262" y="58" textAnchor="middle" fill="#38bdf8" fontSize="10" fontWeight="700" fontFamily="monospace">
            CATALYST + AQE
          </text>
          <rect x="210" y="70" width="104" height="22" rx="5" fill="#1e293b" stroke="#34d399" strokeWidth="1" />
          <text x="262" y="85" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontFamily="monospace">Coalesce Parts</text>
          <rect x="210" y="102" width="104" height="22" rx="5" fill="#1e293b" stroke="#f59e0b" strokeWidth="1" />
          <text x="262" y="117" textAnchor="middle" fill="#fcd34d" fontSize="9.5" fontFamily="monospace">Skew Split Join</text>
        </svg>
      )}

      {kind === 'memory-lakehouse' && (
        <svg viewBox="0 0 360 176" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="glowMem" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#070b12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="176" fill="url(#glowMem)" />
          {/* Unified Memory Bar */}
          <rect x="34" y="32" width="292" height="44" rx="9" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />
          <rect x="42" y="40" width="110" height="28" rx="6" fill="#065f46" stroke="#34d399" strokeWidth="1.2" />
          <text x="97" y="58" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            Execution Pool
          </text>
          <rect x="158" y="40" width="94" height="28" rx="6" fill="#0c4a6e" stroke="#38bdf8" strokeWidth="1.2" />
          <text x="205" y="58" textAnchor="middle" fill="#bae6fd" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            Storage Cache
          </text>
          <rect x="258" y="40" width="60" height="28" rx="6" fill="#312e81" stroke="#818cf8" strokeWidth="1.2" />
          <text x="288" y="58" textAnchor="middle" fill="#c7d2fe" fontSize="9" fontFamily="monospace">
            Overhead
          </text>
          {/* Delta / Parquet layer below */}
          <rect x="34" y="96" width="136" height="48" rx="9" fill="#111827" stroke="#f59e0b" strokeWidth="1.3" />
          <text x="102" y="117" textAnchor="middle" fill="#fcd34d" fontSize="10" fontWeight="700" fontFamily="monospace">
            PARQUET COLUMNAR
          </text>
          <text x="102" y="133" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="monospace">
            Min/Max RowGroup Skip
          </text>
          <rect x="190" y="96" width="136" height="48" rx="9" fill="#111827" stroke="#34d399" strokeWidth="1.3" />
          <text x="258" y="117" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700" fontFamily="monospace">
            _delta_log/001.json
          </text>
          <text x="258" y="133" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="monospace">
            ACID MVCC + Time Travel
          </text>
        </svg>
      )}

      {kind === 'streaming-1tb' && (
        <svg viewBox="0 0 360 176" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="glowStrm" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#070b12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="176" fill="url(#glowStrm)" />
          {/* Databricks Plane Split + 1TB Wave */}
          <rect x="30" y="28" width="142" height="54" rx="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
          <text x="101" y="51" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontWeight="700" fontFamily="monospace">
            CONTROL PLANE
          </text>
          <text x="101" y="67" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="monospace">
            Jobs · UI · Notebooks
          </text>
          <rect x="188" y="28" width="142" height="54" rx="9" fill="#0f172a" stroke="#34d399" strokeWidth="1.4" />
          <text x="259" y="51" textAnchor="middle" fill="#6ee7b7" fontSize="10" fontWeight="700" fontFamily="monospace">
            DATA PLANE (VPC)
          </text>
          <text x="259" y="67" textAnchor="middle" fill="#94a3b8" fontSize="8.8" fontFamily="monospace">
            Workers + Cloud Storage
          </text>
          {/* Bottom 1 TB Wave bar */}
          <rect x="30" y="98" width="300" height="48" rx="9" fill="#111827" stroke="#f59e0b" strokeWidth="1.4" />
          <text x="52" y="119" fill="#fcd34d" fontSize="10" fontWeight="700" fontFamily="monospace">
            1 TB = 8,000 Tasks @ 128 MB
          </text>
          <text x="52" y="135" fill="#94a3b8" fontSize="8.8" fontFamily="monospace">
            100 Exec × 5 Cores = 16 Clean Waves · + Watermark
          </text>
        </svg>
      )}

      {kind === 'sql-arena' && (
        <svg viewBox="0 0 360 176" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="glowSql" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#070b12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="176" fill="url(#glowSql)" />
          {/* Left Table */}
          <rect x="28" y="34" width="112" height="108" rx="8" fill="#0f172a" stroke="#475569" strokeWidth="1.3" />
          <rect x="28" y="34" width="112" height="24" rx="8" fill="#1e293b" />
          <text x="84" y="50" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            INPUT ROWS
          </text>
          <rect x="38" y="68" width="92" height="16" rx="4" fill="#1e293b" />
          <text x="84" y="79" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">[u1, 200, null]</text>
          <rect x="38" y="92" width="92" height="16" rx="4" fill="#064e3b" stroke="#34d399" strokeWidth="0.9" />
          <text x="84" y="103" textAnchor="middle" fill="#a7f3d0" fontSize="8.5" fontFamily="monospace">[u2, 500, "NY"]</text>
          <rect x="38" y="116" width="92" height="16" rx="4" fill="#1e293b" />
          <text x="84" y="127" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">[u3, 120, "LA"]</text>

          {/* Transform Pill Arrow */}
          <path d="M 145 88 L 210 88" stroke="#34d399" strokeWidth="2" />
          <polygon points="208,83 216,88 208,93" fill="#34d399" />
          <rect x="150" y="62" width="60" height="18" rx="9" fill="#065f46" stroke="#34d399" strokeWidth="1" />
          <text x="180" y="74" textAnchor="middle" fill="#a7f3d0" fontSize="8" fontWeight="700" fontFamily="monospace">
            row_number
          </text>

          {/* Output Table */}
          <rect x="220" y="34" width="112" height="108" rx="8" fill="#0f172a" stroke="#34d399" strokeWidth="1.4" />
          <rect x="220" y="34" width="112" height="24" rx="8" fill="#064e3b" />
          <text x="276" y="50" textAnchor="middle" fill="#a7f3d0" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            OUTPUT TABLE
          </text>
          <rect x="230" y="68" width="92" height="16" rx="4" fill="#1e293b" />
          <text x="276" y="79" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">rn: 1 · fill: 0</text>
          <rect x="230" y="92" width="92" height="16" rx="4" fill="#065f46" />
          <text x="276" y="103" textAnchor="middle" fill="#6ee7b7" fontSize="8.5" fontWeight="700" fontFamily="monospace">rn: 1 · PASS ✓</text>
          <rect x="230" y="116" width="92" height="16" rx="4" fill="#1e293b" />
          <text x="276" y="127" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">rn: 2 · clean</text>
        </svg>
      )}

      {kind === 'xray-study' && (
        <svg viewBox="0 0 360 176" className="relative h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="glowXray" cx="50%" cy="40%" r="55%">
              <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#070b12" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="176" fill="url(#glowXray)" />
          {/* Left Code Line Window */}
          <rect x="28" y="32" width="144" height="112" rx="9" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.4" />
          <text x="42" y="52" fill="#7dd3fc" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            CODE X-RAY LAB
          </text>
          <rect x="38" y="64" width="124" height="18" rx="4" fill="#0c4a6e" />
          <text x="44" y="76" fill="#e0f2fe" fontSize="8.2" fontFamily="monospace">df.join(broadcast(d))</text>
          <rect x="38" y="88" width="124" height="18" rx="4" fill="#1e293b" />
          <text x="44" y="100" fill="#94a3b8" fontSize="8.2" fontFamily="monospace">→ Driver HashedRel</text>
          <rect x="38" y="112" width="124" height="18" rx="4" fill="#1e293b" />
          <text x="44" y="124" fill="#34d399" fontSize="8.2" fontFamily="monospace">→ Zero Shuffle ✓</text>

          {/* Right Study Hub Card */}
          <rect x="188" y="32" width="144" height="112" rx="9" fill="#0f172a" stroke="#2dd4bf" strokeWidth="1.4" />
          <text x="202" y="52" fill="#5eead4" fontSize="9.5" fontWeight="700" fontFamily="monospace">
            STUDY HUB &amp; Q&amp;A
          </text>
          <rect x="198" y="64" width="124" height="22" rx="4" fill="#134e4a" />
          <text x="205" y="78" fill="#99f6e4" fontSize="8.3" fontFamily="monospace">6 Visual Cheat Sheets</text>
          <rect x="198" y="92" width="124" height="20" rx="4" fill="#1e293b" />
          <text x="205" y="105" fill="#fcd34d" fontSize="8.3" fontFamily="monospace">6 Symptom → Fix Rows</text>
          <rect x="198" y="118" width="124" height="18" rx="4" fill="#1e293b" />
          <text x="205" y="130" fill="#cbd5e1" fontSize="8.3" fontFamily="monospace">30 Interview Q&amp;As</text>
        </svg>
      )}
    </div>
  );
};
