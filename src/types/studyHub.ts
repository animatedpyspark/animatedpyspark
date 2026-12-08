export type StudyCategory =
  | 'All'
  | 'Fundamentals & Architecture'
  | 'Performance & Tuning'
  | 'Joins, Shuffles & Skew'
  | 'Delta Lake, SCD & Incremental'
  | 'Streaming & Kafka'
  | 'Databricks, Azure & Security'
  | 'PySpark Coding Scenarios';

export interface CheatSheetCard {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accent: 'indigo' | 'emerald' | 'amber' | 'violet' | 'cyan' | 'rose';
  plainRule: string;
  comparisonRows?: {
    item: string;
    left: string;
    right: string;
  }[];
  comparisonHeaders?: [string, string, string];
  bullets: {
    label: string;
    detail: string;
  }[];
  codeSnippet?: {
    title: string;
    code: string;
  };
  linkedTopicId?: string;
}

export interface TroubleshootingRow {
  symptom: string;
  whatYouSee: string;
  rootCause: string;
  exactFix: string;
  linkedTopicId: string;
}

export interface InterviewQaItem {
  id: string;
  category: Exclude<StudyCategory, 'All'>;
  difficulty: 'Core' | 'Practitioner' | 'Scenario';
  question: string;
  plainSummary: string;
  deepAnswer: string;
  tradeOff: string;
  code?: string;
  linkedTopicId?: string;
}
