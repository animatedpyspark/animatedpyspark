export type FunctionCategoryId =
  | 'core-df'
  | 'columns-logic'
  | 'strings-regex'
  | 'dates-time'
  | 'agg-pivot'
  | 'windows'
  | 'arrays-json'
  | 'joins-sets'
  | 'udf-arrow'
  | 'streaming-acid';

export type LineStageTag =
  | 'DRIVER PLAN'
  | 'PY4J RPC'
  | 'CATALYST RULE'
  | 'NARROW CPU'
  | 'SHUFFLE NET'
  | 'PYTHON WORKER'
  | 'ACTION DISK'
  | 'HEAP DANGER';

export interface MemoryTelemetrySnapshot {
  driverHeapPct: number;
  driverNote: string;
  executorJvmHeapPct: number;
  jvmHeapNote: string;
  tungstenOffHeapPct: number;
  tungstenNote: string;
  pythonOverheadPct: number;
  pythonNote: string;
  networkShufflePct: number;
  diskSpillRisk: 'None' | 'Low' | 'Medium' | 'HIGH / SPILL';
  gcPressure: 'Zero' | 'Minimal' | 'Moderate' | 'Red G1GC Risk';
}

export interface CodeLineAnatomy {
  lineNumber: number;
  code: string;
  stageTag: LineStageTag;
  whatHappensSimple: string;
  driverAndCatalyst: string;
  executorBackend: string;
  memoryAndHeapDeepDive: string;
  memorySnapshot: MemoryTelemetrySnapshot;
}

export interface PySparkFunctionSpec {
  id: string;
  name: string;
  category: FunctionCategoryId;
  categoryLabel: string;
  signature: string;
  sparkVersion: string;
  complexityBadge: string;
  coveredApiList: string[];
  summary: string;
  sampleOutput: string;
  trapWarning: string;
  lines: CodeLineAnatomy[];
}

export const FUNCTION_CATEGORIES: { id: FunctionCategoryId; label: string }[] = [
  { id: 'core-df', label: 'DataFrame Core & Partitioning' },
  { id: 'columns-logic', label: 'Columns, Nulls & Conditions' },
  { id: 'strings-regex', label: 'Strings & Regex Engine' },
  { id: 'dates-time', label: 'Date, Timestamp & Intervals' },
  { id: 'agg-pivot', label: 'Aggregations, Distinct & Pivot' },
  { id: 'windows', label: 'Window Frames & Ranking' },
  { id: 'arrays-json', label: 'Arrays, Structs, Maps & JSON' },
  { id: 'joins-sets', label: 'Joins, Broadcast & Set Ops' },
  { id: 'udf-arrow', label: 'Python UDFs & Arrow Vectorization' },
  { id: 'streaming-acid', label: 'Streaming & Delta Lake ACID' },
];
