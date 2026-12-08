export type SqlDifficulty = 'Easy' | 'Medium' | 'Hard';

export type SqlFunctionCategory =
  | 'Columns & Conditions'
  | 'Strings & Regex'
  | 'Casting & Dates'
  | 'Aggregations'
  | 'Window & Ranking'
  | 'Arrays & JSON';

export interface SqlTableData {
  name?: string;
  columns: string[];
  rows: string[][];
}

export interface SqlBankQuestion {
  id: string;
  difficulty: SqlDifficulty;
  number: number;
  prompt: string;
  inputCode: string;
  inputTables: SqlTableData[];
  expectedOutput: SqlTableData;
  solutionCode: string;
  animationHint: string;
}

export interface SqlFunctionModule {
  id: string;
  name: string;
  category: SqlFunctionCategory;
  signature: string;
  sparkNote: string;
  dagPattern: 'narrow' | 'shuffle' | 'window' | 'explode' | 'distinct';
  internalsTag: string;
  questions: SqlBankQuestion[];
}
