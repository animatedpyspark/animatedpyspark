import { Track } from '../types/curriculum';

export const TRACKS: Track[] = [
  {
    id: 'core-architecture',
    order: 1,
    title: 'Cluster Anatomy & DAG Execution',
    subtitle: 'JVM vs Python IPC, Driver scheduling, lazy lineage & fault tolerance',
    accentColor: 'orange',
    badgeText: 'Track 01',
  },
  {
    id: 'engine-optimizer',
    order: 2,
    title: 'Catalyst & Tungsten Internals',
    subtitle: 'AST transformations, off-heap UnsafeRow & Whole-Stage Java CodeGen',
    accentColor: 'cyan',
    badgeText: 'Track 02',
  },
  {
    id: 'shuffles-partitioning',
    order: 3,
    title: 'Shuffles, Partitioning & Skew',
    subtitle: 'SortShuffleManager, spill files, coalesce vs repartition & key salting',
    accentColor: 'violet',
    badgeText: 'Track 03',
  },
  {
    id: 'joins-aqe',
    order: 4,
    title: 'Joins & Adaptive Query Execution',
    subtitle: 'BHJ vs SMJ vs SHJ physical costs & Spark 3.x runtime re-planning',
    accentColor: 'emerald',
    badgeText: 'Track 04',
  },
  {
    id: 'memory-io-streaming',
    order: 5,
    title: 'Memory, Arrow, Parquet & Streaming',
    subtitle: 'Unified memory eviction, Arrow batches, Windows, Parquet pruning & Watermarks',
    accentColor: 'rose',
    badgeText: 'Track 05',
  },
];
