export type SimulatorId =
  | 'what-is-spark-and-history'
  | 'single-vs-distributed'
  | 'rdd-vs-dataframe'
  | 'cluster-anatomy'
  | 'dag-lineage'
  | 'spark-connect'
  | 'catalyst-optimizer'
  | 'tungsten-codegen'
  | 'complex-types'
  | 'spark-sql-catalog-tables'
  | 'shuffle-mechanics'
  | 'partition-salting'
  | 'join-strategies'
  | 'aqe-runtime'
  | 'memory-spill'
  | 'caching-checkpoint'
  | 'null-logic'
  | 'arrow-udf'
  | 'window-frames'
  | 'parquet-pruning'
  | 'lakehouse-acid'
  | 'structured-streaming'
  | 'spark-ui-anatomy'
  | 'spark-ui-forensics'
  | 'data-ingestion-sources'
  | 'shared-variables-rdd'
  | 'databricks-1tb-playbook'
  | 'mllib-pipelines'
  | 'graph-analytics-spark';

export type TrackId =
  | 'zero-foundations'
  | 'core-architecture'
  | 'engine-optimizer'
  | 'shuffles-joins'
  | 'memory-correctness'
  | 'vectorization-lakehouse'
  | 'streaming-forensics'
  | 'production-lakehouse-ml';

export type ExperienceLevel = 'zero' | 'practitioner' | 'internals' | 'principal';

export interface Track {
  id: TrackId;
  order: number;
  title: string;
  subtitle: string;
  experienceRange: string;
  accentColor: string;
  badgeText: string;
}

export interface SyntaxParam {
  name: string;
  description: string;
}

export interface SyntaxSpec {
  signature: string;
  params: SyntaxParam[];
  returns?: string;
}

export interface InlineCodeBlockSpec {
  title: string;
  code: string;
  outputTable?: string;
  note?: string;
}

export interface PipelineAnimStep {
  label: string;
  detail: string;
  metric?: string;
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'cyan';
}

export interface DataTransformRow {
  input: string[];
  output: string[] | null;
  status: 'keep' | 'drop' | 'transform' | 'skew';
  note?: string;
}

export type InlineAnimSpec =
  | {
      kind: 'pipeline';
      title: string;
      subtitle: string;
      steps: PipelineAnimStep[];
    }
  | {
      kind: 'data-transform';
      title: string;
      operationTag: string;
      inputCols: string[];
      outputCols: string[];
      rows: DataTransformRow[];
    };

export interface DeepSection {
  title: string;
  level: ExperienceLevel;
  badge?: string;
  summary: string;
  syntax?: SyntaxSpec;
  codeBlock?: InlineCodeBlockSpec;
  inlineAnim?: InlineAnimSpec;
  bullets: {
    label: string;
    detail: string;
  }[];
  callout?: {
    type: 'invariant' | 'warning' | 'performance';
    title: string;
    body: string;
  };
}

export interface CodeExample {
  title: string;
  subtitle: string;
  badCode?: {
    label: string;
    code: string;
    whySlow: string;
  };
  goodCode: {
    label: string;
    code: string;
    whyFast: string;
  };
}

export interface PlanLine {
  indent: number;
  operator: string;
  annotation: string;
  highlight?: 'shuffle' | 'codegen' | 'scan' | 'broadcast' | 'skew' | 'normal';
}

export interface SparkKnob {
  key: string;
  defaultVal: string;
  recommended: string;
  impact: string;
}

export interface QuizQuestion {
  id: string;
  scenario: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Topic {
  id: string;
  number: number;
  trackId: TrackId;
  simulatorId: SimulatorId;
  title: string;
  shortTitle: string;
  tagline: string;
  difficulty: 'Zero → Foundation' | 'Practitioner' | 'Deep Internals' | 'Principal / 40-Yr Master';
  experienceBand: string;
  readMinutes: number;
  sparkVersions: string;
  zeroAnalogy: string;
  mentalModel: string;
  scaleImpact: string;
  deepSections: DeepSection[];
  codeExample: CodeExample;
  physicalPlan: {
    queryContext: string;
    lines: PlanLine[];
  };
  tuningKnobs: SparkKnob[];
  quiz: QuizQuestion[];
}
