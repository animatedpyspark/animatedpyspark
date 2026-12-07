export type SimulatorId =
  | 'cluster-anatomy'
  | 'dag-lineage'
  | 'catalyst-optimizer'
  | 'tungsten-codegen'
  | 'shuffle-mechanics'
  | 'partition-salting'
  | 'join-strategies'
  | 'aqe-runtime'
  | 'memory-spill'
  | 'caching-checkpoint'
  | 'arrow-udf'
  | 'window-frames'
  | 'parquet-pruning'
  | 'structured-streaming';

export type TrackId =
  | 'core-architecture'
  | 'engine-optimizer'
  | 'shuffles-partitioning'
  | 'joins-aqe'
  | 'memory-io-streaming';

export interface Track {
  id: TrackId;
  order: number;
  title: string;
  subtitle: string;
  accentColor: string;
  badgeText: string;
}

export interface DeepSection {
  title: string;
  badge?: string;
  summary: string;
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
  difficulty: 'Foundational Deep' | 'Intermediate Internals' | 'Staff / Production';
  readMinutes: number;
  sparkVersions: string;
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
