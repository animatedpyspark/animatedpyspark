import React, { useState } from 'react';
import { StoryboardFrame, StoryStep } from '../visuals/StoryboardFrame';
import { useStepAnimation } from '../../hooks/useStepAnimation';
import { GitBranch, Network, Share2 } from 'lucide-react';

const CODE = [
  'g = GraphFrame(vertices_df, edges_df)  # vertices need "id"; edges need "src", "dst"',
  'triangles = g.find("(a)-[e1]->(b); (b)-[e2]->(a)").filter("a.id != b.id")',
  'ranks = g.pageRank(resetProbability=0.15, maxIter=10).vertices.orderBy(F.desc("pagerank"))',
];

const STEPS: StoryStep[] = [
  {
    title: '1. Vertices (`id`) & Directed Edges (`src` -> `dst`) DataFrames',
    caption:
      'GraphFrames wraps Spark DataFrames cleanly for PySpark & Scala: vertices carry an "id" column and edges carry "src" and "dst" relational attributes.',
    activeLines: [0],
    deepNote:
      'Legacy GraphX only exposed Scala/Java VertexRDD & EdgeRDD abstractions; GraphFrames layers DataFrame queries + Catalyst optimization cleanly over GraphX algorithms.',
  },
  {
    title: '2. Pattern / Motif Finding Across Edges',
    caption:
      'g.find("(a)-[e1]->(b); (b)-[e2]->(a)") translates graph patterns directly into Spark SQL self-joins over edge DataFrames to flag fraud rings or mutual connections!',
    activeLines: [1],
  },
  {
    title: '3. Iterative PageRank & Connected Components',
    caption:
      'Iterative algorithms like PageRank pass vertex weights across edges over maxIter rounds — remember to checkpoint every few iterations so lineage never explodes!',
    activeLines: [2],
  },
];

export const GraphAnalyticsSim: React.FC = () => {
  const anim = useStepAnimation(STEPS.length, 2500);
  const [graphView, setGraphView] = useState<'motif' | 'pagerank' | 'vs-db'>('motif');

  return (
    <StoryboardFrame
      codeLines={CODE}
      steps={STEPS}
      step={anim.step}
      onSelectStep={(i) => {
        anim.setIsPlaying(false);
        anim.setStep(i);
      }}
      isPlaying={anim.isPlaying}
      onTogglePlay={anim.togglePlay}
      onStepBack={anim.stepBack}
      onStepForward={anim.stepForward}
      onReset={anim.reset}
      speed={anim.speed}
      onCycleSpeed={anim.cycleSpeed}
      controls={
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['motif', 'Motif Cycle Detection (Fraud Ring)'],
              ['pagerank', 'PageRank Weight Flow'],
              ['vs-db', 'Spark GraphFrames vs Neo4j OLTP'],
            ] as const
          ).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setGraphView(m)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 font-mono text-[11px] font-semibold transition ${
                graphView === m
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {graphView === 'motif' && (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3 font-mono text-xs">
            {[
              { id: 'Acct_A', role: 'Node a (Origin)', edge: '-[$9.9k]-> Acct_B', flag: anim.step >= 1 },
              { id: 'Acct_B', role: 'Node b (Hop)', edge: '-[$9.8k]-> Acct_A', flag: anim.step >= 1 },
              { id: 'Acct_C', role: 'Normal Customer', edge: '-> Merchant_1', flag: false },
            ].map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-3 ${
                  n.flag
                    ? 'border-amber-500/55 bg-amber-500/12'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-node)]'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-[var(--text-primary)]">
                  <span>{n.id}</span>
                  {n.flag && <Share2 className="h-3.5 w-3.5 text-amber-500" />}
                </div>
                <div className="text-[10.5px] text-[var(--text-muted)] mt-0.5">{n.role}</div>
                <div className="mt-2 rounded bg-[var(--bg-stage)] px-2 py-1 text-[10.5px] text-[var(--text-secondary)]">
                  {n.edge}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/8 px-3.5 py-2 font-mono text-[11px] text-amber-700 dark:text-amber-300">
            <GitBranch className="mr-1.5 inline h-3.5 w-3.5" />
            {anim.step >= 1
              ? 'Motif Match Found: (Acct_A)->(Acct_B)->(Acct_A) mutual transfer ring flagged via DataFrame join!'
              : 'Vertices & Edges registered in distributed Spark DataFrames.'}
          </div>
        </div>
      )}

      {graphView === 'pagerank' && (
        <div className="space-y-2.5 font-mono text-xs">
          <div className="grid gap-2 sm:grid-cols-3">
            {[
              ['Hub Page (Station A)', anim.step === 0 ? '1.00' : anim.step === 1 ? '1.84' : '2.42'],
              ['Relay Node (Station B)', anim.step === 0 ? '1.00' : anim.step === 1 ? '1.12' : '1.19'],
              ['Leaf Node (Station C)', anim.step === 0 ? '1.00' : anim.step === 1 ? '0.45' : '0.38'],
            ].map(([name, score]) => (
              <div key={name} className="rounded-xl border border-indigo-500/35 bg-[var(--bg-node)] p-3">
                <div className="text-[11px] text-[var(--text-muted)]">{name}</div>
                <div className="mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                  PR: {score}
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-node)] px-3.5 py-2 text-[11px] text-[var(--text-secondary)]">
            <Network className="mr-1.5 inline h-3.5 w-3.5 text-indigo-500" />
            Each iteration dampens (<code>0.85 * incoming_votes + 0.15</code>) across vertex partitions — set checkpointDir on large loops!
          </div>
        </div>
      )}

      {graphView === 'vs-db' && (
        <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/8 p-3.5 space-y-1">
            <div className="font-bold text-emerald-700 dark:text-emerald-300">
              Spark GraphFrames / GraphX (OLAP)
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Full-graph scans, iterative PageRank, Connected Components, and feature engineering across billions of batch edges.
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/35 bg-sky-500/8 p-3.5 space-y-1">
            <div className="font-bold text-sky-700 dark:text-sky-300">
              Neo4j / Neptune Graph DB (OLTP)
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              Millisecond single-entity 1–3 hop real-time serving &amp; transactional point mutations (Spark is NOT a transactional DB!).
            </p>
          </div>
        </div>
      )}
    </StoryboardFrame>
  );
};
