import { SqlFunctionModule } from '../types/sqlBank';

export const SQL_BANK_PART_4: SqlFunctionModule[] = [
  {
    id: 'fn-rank',
    name: 'rank',
    category: 'Window & Ranking',
    signature: 'from pyspark.sql.functions import rank',
    sparkNote:
      'Gapped Olympic ranking (`1, 1, 3`) inside `WindowExec`: assigns equal ranks on ties and skips subsequent rank numbers (`unlike dense_rank`).',
    dagPattern: 'window',
    internalsTag: 'Window Shuffle + Sort (Gapped Ties)',
    questions: [
      {
        id: 'rnk-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Rank employees by `salary` descending.',
        inputCode: `df = spark.createDataFrame([(1, 100), (2, 200)], ['id', 'salary'])`,
        inputTables: [{ columns: ['id', 'salary'], rows: [['1', '100'], ['2', '200']] }],
        expectedOutput: { columns: ['id', 'salary', 'rank'], rows: [['2', '200', '1'], ['1', '100', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
df.withColumn("rank", rank().over(Window.orderBy(col("salary").desc()))).show()`,
        animationHint: 'Ranks sequentially across sorted salary values.',
      },
      {
        id: 'rnk-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Rank products by `price` descending.',
        inputCode: `df = spark.createDataFrame([('A', 10), ('B', 20)], ['product', 'price'])`,
        inputTables: [{ columns: ['product', 'price'], rows: [['A', '10'], ['B', '20']] }],
        expectedOutput: { columns: ['product', 'price', 'rank'], rows: [['B', '20', '1'], ['A', '10', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
df.withColumn("rank", rank().over(Window.orderBy(col("price").desc()))).show()`,
        animationHint: 'Higher price earns Rank 1.',
      },
      {
        id: 'rnk-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Rank students by `score` descending.',
        inputCode: `df = spark.createDataFrame([('A', 90), ('B', 80)], ['student', 'score'])`,
        inputTables: [{ columns: ['student', 'score'], rows: [['A', '90'], ['B', '80']] }],
        expectedOutput: { columns: ['student', 'score', 'rank'], rows: [['A', '90', '1'], ['B', '80', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
df.withColumn("rank", rank().over(Window.orderBy(col("score").desc()))).show()`,
        animationHint: 'Requires `orderBy` inside WindowSpec.',
      },
      {
        id: 'rnk-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Rank orders by `amount` descending.',
        inputCode: `df = spark.createDataFrame([(1, 100), (2, 200)], ['id', 'amount'])`,
        inputTables: [{ columns: ['id', 'amount'], rows: [['1', '100'], ['2', '200']] }],
        expectedOutput: { columns: ['id', 'amount', 'rank'], rows: [['2', '200', '1'], ['1', '100', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
df.withColumn("rank", rank().over(Window.orderBy(col("amount").desc()))).show()`,
        animationHint: 'Sorted desc inside SinglePartition here.',
      },
      {
        id: 'rnk-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Rank employees within each `dept` by `salary`.',
        inputCode: `df = spark.createDataFrame([(1, 'IT', 100), (2, 'IT', 200)], ['id', 'dept', 'salary'])`,
        inputTables: [{ columns: ['id', 'dept', 'salary'], rows: [['1', 'IT', '100'], ['2', 'IT', '200']] }],
        expectedOutput: { columns: ['id', 'dept', 'salary', 'rank'], rows: [['2', 'IT', '200', '1'], ['1', 'IT', '100', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
w = Window.partitionBy("dept").orderBy(col("salary").desc())
df.withColumn("rank", rank().over(w)).show()`,
        animationHint: '`partitionBy("dept")` enables parallel per-dept window evaluation.',
      },
      {
        id: 'rnk-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Find the top `3` salaries per `dept` using `rank()`.',
        inputCode: `df = spark.createDataFrame([(1, 'IT', 300), (2, 'IT', 200), (3, 'IT', 100), (4, 'IT', 50)], ['id', 'dept', 'salary'])`,
        inputTables: [
          { columns: ['id', 'dept', 'salary'], rows: [['1', 'IT', '300'], ['2', 'IT', '200'], ['3', 'IT', '100'], ['4', 'IT', '50']] },
        ],
        expectedOutput: {
          columns: ['id', 'dept', 'salary', 'rank'],
          rows: [['1', 'IT', '300', '1'], ['2', 'IT', '200', '2'], ['3', 'IT', '100', '3']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
w = Window.partitionBy("dept").orderBy(col("salary").desc())
df.withColumn("rank", rank().over(w)).filter("rank <= 3").show()`,
        animationHint: 'WindowTopK pre-sorts and truncates at 3 per partition.',
      },
      {
        id: 'rnk-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Rank products by `revenue` showing tied gap (`1, 1, 3`).',
        inputCode: `df = spark.createDataFrame([('A', 100), ('B', 100), ('C', 50)], ['product', 'revenue'])`,
        inputTables: [{ columns: ['product', 'revenue'], rows: [['A', '100'], ['B', '100'], ['C', '50']] }],
        expectedOutput: { columns: ['product', 'revenue', 'rank'], rows: [['A', '100', '1'], ['B', '100', '1'], ['C', '50', '3']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
df.withColumn("rank", rank().over(Window.orderBy(col("revenue").desc()))).show()`,
        animationHint: 'Two Rank-1 ties cause Product C to jump straight to Rank 3!',
      },
      {
        id: 'rnk-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Find top `2` revenue products per `region`, INCLUDING ties at rank `2` (`rank <= 2`).',
        inputCode: `df = spark.createDataFrame([('IN', 'A', 200), ('IN', 'B', 100), ('IN', 'C', 100), ('IN', 'D', 50)], ['region', 'product', 'revenue'])`,
        inputTables: [
          {
            columns: ['region', 'product', 'revenue'],
            rows: [['IN', 'A', '200'], ['IN', 'B', '100'], ['IN', 'C', '100'], ['IN', 'D', '50']],
          },
        ],
        expectedOutput: {
          columns: ['region', 'product', 'revenue', 'rank'],
          rows: [['IN', 'A', '200', '1'], ['IN', 'B', '100', '2'], ['IN', 'C', '100', '2']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import rank, col
w = Window.partitionBy("region").orderBy(col("revenue").desc())
df.withColumn("rank", rank().over(w)).filter("rank <= 2").show()`,
        animationHint: '`row_number` would arbitrarily drop `' + "'C'" + '`; `rank()` includes both tied rows cleanly!',
      },
    ],
  },
  {
    id: 'fn-dense-rank',
    name: 'dense_rank',
    category: 'Window & Ranking',
    signature: 'from pyspark.sql.functions import dense_rank',
    sparkNote:
      'Sequential gapless ranking (`1, 1, 2`) — essential for finding "Top N distinct salary levels" across tied rows without gaps!',
    dagPattern: 'window',
    internalsTag: 'Window Shuffle + Sort (No Gaps)',
    questions: [
      {
        id: 'drk-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Dense-rank employees by `salary` descending.',
        inputCode: `df = spark.createDataFrame([(1, 100), (2, 200)], ['id', 'salary'])`,
        inputTables: [{ columns: ['id', 'salary'], rows: [['1', '100'], ['2', '200']] }],
        expectedOutput: { columns: ['id', 'salary', 'dense_rank'], rows: [['2', '200', '1'], ['1', '100', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
df.withColumn("dense_rank", dense_rank().over(Window.orderBy(col("salary").desc()))).show()`,
        animationHint: 'Consecutive integer increments on order key changes.',
      },
      {
        id: 'drk-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Dense-rank products by `revenue` showing consecutive rank after ties (`1, 1, 2`).',
        inputCode: `df = spark.createDataFrame([('A', 100), ('B', 100), ('C', 50)], ['product', 'revenue'])`,
        inputTables: [{ columns: ['product', 'revenue'], rows: [['A', '100'], ['B', '100'], ['C', '50']] }],
        expectedOutput: {
          columns: ['product', 'revenue', 'dense_rank'],
          rows: [['A', '100', '1'], ['B', '100', '1'], ['C', '50', '2']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
df.withColumn("dense_rank", dense_rank().over(Window.orderBy(col("revenue").desc()))).show()`,
        animationHint: 'No skipped rank numbers after tied values!',
      },
      {
        id: 'drk-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Dense-rank students by `score` descending.',
        inputCode: `df = spark.createDataFrame([('A', 90), ('B', 80)], ['student', 'score'])`,
        inputTables: [{ columns: ['student', 'score'], rows: [['A', '90'], ['B', '80']] }],
        expectedOutput: { columns: ['student', 'score', 'dense_rank'], rows: [['A', '90', '1'], ['B', '80', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
df.withColumn("dense_rank", dense_rank().over(Window.orderBy(col("score").desc()))).show()`,
        animationHint: 'Runs cleanly inside `WindowExec`.',
      },
      {
        id: 'drk-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Dense-rank orders by `amount` descending.',
        inputCode: `df = spark.createDataFrame([(1, 200), (2, 100)], ['id', 'amount'])`,
        inputTables: [{ columns: ['id', 'amount'], rows: [['1', '200'], ['2', '100']] }],
        expectedOutput: { columns: ['id', 'amount', 'dense_rank'], rows: [['1', '200', '1'], ['2', '100', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
df.withColumn("dense_rank", dense_rank().over(Window.orderBy(col("amount").desc()))).show()`,
        animationHint: 'Deterministic across equal amounts.',
      },
      {
        id: 'drk-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Dense-rank salaries within each `dept`.',
        inputCode: `df = spark.createDataFrame([(1, 'IT', 200), (2, 'IT', 100)], ['id', 'dept', 'salary'])`,
        inputTables: [{ columns: ['id', 'dept', 'salary'], rows: [['1', 'IT', '200'], ['2', 'IT', '100']] }],
        expectedOutput: {
          columns: ['id', 'dept', 'salary', 'dense_rank'],
          rows: [['1', 'IT', '200', '1'], ['2', 'IT', '100', '2']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
w = Window.partitionBy("dept").orderBy(col("salary").desc())
df.withColumn("dense_rank", dense_rank().over(w)).show()`,
        animationHint: 'Paralleled evenly by `hash(dept)`.',
      },
      {
        id: 'drk-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Find the `3rd` distinct highest salary (`dense_rank == 3`).',
        inputCode: `df = spark.createDataFrame([(1, 300), (2, 200), (3, 200), (4, 100)], ['id', 'salary'])`,
        inputTables: [
          { columns: ['id', 'salary'], rows: [['1', '300'], ['2', '200'], ['3', '200'], ['4', '100']] },
        ],
        expectedOutput: { columns: ['id', 'salary', 'dense_rank'], rows: [['4', '100', '3']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
df.withColumn("dense_rank", dense_rank().over(Window.orderBy(col("salary").desc()))).filter("dense_rank == 3").show()`,
        animationHint: '`rank()` would assign `4` to `$100` (`1, 2, 2, 4`) and miss it completely!',
      },
      {
        id: 'drk-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Find top `2` distinct revenue levels per `region`.',
        inputCode: `df = spark.createDataFrame([('IN', 'A', 200), ('IN', 'B', 100), ('IN', 'C', 100), ('IN', 'D', 50)], ['region', 'product', 'revenue'])`,
        inputTables: [
          {
            columns: ['region', 'product', 'revenue'],
            rows: [['IN', 'A', '200'], ['IN', 'B', '100'], ['IN', 'C', '100'], ['IN', 'D', '50']],
          },
        ],
        expectedOutput: {
          columns: ['region', 'product', 'revenue', 'dense_rank'],
          rows: [['IN', 'A', '200', '1'], ['IN', 'B', '100', '2'], ['IN', 'C', '100', '2']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
w = Window.partitionBy("region").orderBy(col("revenue").desc())
df.withColumn("dense_rank", dense_rank().over(w)).filter("dense_rank <= 2").show()`,
        animationHint: 'WindowTopK prunes excess rows beyond distinct rank 2.',
      },
      {
        id: 'drk-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Return employees in top `3` distinct salary tiers per `dept` including ties (`dense_rank <= 3`).',
        inputCode: `df = spark.createDataFrame([(1, 'IT', 300), (2, 'IT', 200), (3, 'IT', 200), (4, 'IT', 100), (5, 'IT', 50)], ['id', 'dept', 'salary'])`,
        inputTables: [
          {
            columns: ['id', 'dept', 'salary'],
            rows: [['1', 'IT', '300'], ['2', 'IT', '200'], ['3', 'IT', '200'], ['4', 'IT', '100'], ['5', 'IT', '50']],
          },
        ],
        expectedOutput: {
          columns: ['id', 'dept', 'salary', 'dense_rank'],
          rows: [['1', 'IT', '300', '1'], ['2', 'IT', '200', '2'], ['3', 'IT', '200', '2'], ['4', 'IT', '100', '3']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import dense_rank, col
w = Window.partitionBy("dept").orderBy(col("salary").desc())
df.withColumn("dense_rank", dense_rank().over(w)).filter("dense_rank <= 3").show()`,
        animationHint: '`dense_rank` preserves `$100` cleanly as tier 3; `rank` skips tier 3 completely!',
      },
    ],
  },
  {
    id: 'fn-lag',
    name: 'lag',
    category: 'Window & Ranking',
    signature: 'from pyspark.sql.functions import lag',
    sparkNote:
      'Looks `N` rows backward inside the sorted Window buffer (`OffsetWindowFunction`), using `O(1)` ring-buffer pointer cleanly in RAM!',
    dagPattern: 'window',
    internalsTag: 'Window Shuffle + Offset Frame (-N)',
    questions: [
      {
        id: 'lag-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Return `previous_amount` for each `customer` ordered by `ts`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 100), (1, 2, 150)], ['customer', 'ts', 'amount'])`,
        inputTables: [{ columns: ['customer', 'ts', 'amount'], rows: [['1', '1', '100'], ['1', '2', '150']] }],
        expectedOutput: {
          columns: ['customer', 'ts', 'amount', 'previous_amount'],
          rows: [['1', '1', '100', 'NULL'], ['1', '2', '150', '100']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag
w = Window.partitionBy("customer").orderBy("ts")
df.withColumn("previous_amount", lag("amount", 1).over(w)).show()`,
        animationHint: 'Row 1 emits NULL default since no prior row exists.',
      },
      {
        id: 'lag-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Return `previous_salary` for each `employee` ordered by `date`.',
        inputCode: `df = spark.createDataFrame([(1, '2026-01-01', 100), (1, '2026-02-01', 120)], ['employee', 'date', 'salary'])`,
        inputTables: [
          { columns: ['employee', 'date', 'salary'], rows: [['1', '2026-01-01', '100'], ['1', '2026-02-01', '120']] },
        ],
        expectedOutput: {
          columns: ['employee', 'date', 'salary', 'previous_salary'],
          rows: [['1', '2026-01-01', '100', 'NULL'], ['1', '2026-02-01', '120', '100']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag
w = Window.partitionBy("employee").orderBy("date")
df.withColumn("previous_salary", lag("salary", 1).over(w)).show()`,
        animationHint: 'Tracks historical salary progression without self-joins.',
      },
      {
        id: 'lag-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Return `previous_event` for each `user`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 'login'), (1, 2, 'purchase')], ['user', 'ts', 'event'])`,
        inputTables: [{ columns: ['user', 'ts', 'event'], rows: [['1', '1', 'login'], ['1', '2', 'purchase']] }],
        expectedOutput: {
          columns: ['user', 'ts', 'event', 'previous_event'],
          rows: [['1', '1', 'login', 'NULL'], ['1', '2', 'purchase', 'login']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag
w = Window.partitionBy("user").orderBy("ts")
df.withColumn("previous_event", lag("event", 1).over(w)).show()`,
        animationHint: 'Clickstream previous step attribution.',
      },
      {
        id: 'lag-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Return global `previous_amount` ordered by `date`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 50), (2, 2, 70)], ['id', 'date', 'amount'])`,
        inputTables: [{ columns: ['id', 'date', 'amount'], rows: [['1', '1', '50'], ['2', '2', '70']] }],
        expectedOutput: {
          columns: ['id', 'date', 'amount', 'previous_amount'],
          rows: [['1', '1', '50', 'NULL'], ['2', '2', '70', '50']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag
df.withColumn("previous_amount", lag("amount", 1).over(Window.orderBy("date"))).show()`,
        animationHint: 'SinglePartition sort runs safely on small datasets.',
      },
      {
        id: 'lag-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Return `previous_status` per `account`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 'A'), (1, 2, 'B')], ['account', 'date', 'status'])`,
        inputTables: [{ columns: ['account', 'date', 'status'], rows: [['1', '1', 'A'], ['1', '2', 'B']] }],
        expectedOutput: {
          columns: ['account', 'date', 'status', 'previous_status'],
          rows: [['1', '1', 'A', 'NULL'], ['1', '2', 'B', 'A']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag
w = Window.partitionBy("account").orderBy("date")
df.withColumn("previous_status", lag("status", 1).over(w)).show()`,
        animationHint: 'Detects SCD Type 2 account transitions.',
      },
      {
        id: 'lag-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Calculate transaction amount `change` (`amount - lag(amount)`) per `customer`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 100), (1, 2, 150)], ['customer', 'ts', 'amount'])`,
        inputTables: [{ columns: ['customer', 'ts', 'amount'], rows: [['1', '1', '100'], ['1', '2', '150']] }],
        expectedOutput: {
          columns: ['customer', 'ts', 'amount', 'change'],
          rows: [['1', '1', '100', 'NULL'], ['1', '2', '150', '50']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag, col
w = Window.partitionBy("customer").orderBy("ts")
df.withColumn("change", col("amount") - lag("amount", 1).over(w)).show()`,
        animationHint: 'Row 1 outputs NULL cleanly since `100 - NULL = NULL`.',
      },
      {
        id: 'lag-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Detect status changes (`changed` boolean) vs prior timestamp.',
        inputCode: `df = spark.createDataFrame([(1, 1, 'A'), (1, 2, 'A'), (1, 3, 'B')], ['id', 'ts', 'status'])`,
        inputTables: [{ columns: ['id', 'ts', 'status'], rows: [['1', '1', 'A'], ['1', '2', 'A'], ['1', '3', 'B']] }],
        expectedOutput: {
          columns: ['id', 'ts', 'status', 'changed'],
          rows: [['1', '1', 'A', 'false'], ['1', '2', 'A', 'false'], ['1', '3', 'B', 'true']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag, col, coalesce, lit
w = Window.partitionBy("id").orderBy("ts")
prev = lag("status", 1).over(w)
df.withColumn("changed", coalesce(col("status") != prev, lit(False))).show()`,
        animationHint: 'Coalescing first-row NULL avoids ambiguous 3-valued result!',
      },
      {
        id: 'lag-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Identify every event switching directly from `INACTIVE` -> `ACTIVE`.',
        inputCode: `df = spark.createDataFrame([
    (1, 1, 'INACTIVE'), (1, 2, 'ACTIVE'), (1, 3, 'ACTIVE'), (1, 4, 'INACTIVE'), (1, 5, 'ACTIVE'),
], ['customer', 'ts', 'status'])`,
        inputTables: [
          {
            columns: ['customer', 'ts', 'status'],
            rows: [['1', '1', 'INACTIVE'], ['1', '2', 'ACTIVE'], ['1', '3', 'ACTIVE'], ['1', '4', 'INACTIVE'], ['1', '5', 'ACTIVE']],
          },
        ],
        expectedOutput: {
          columns: ['customer', 'ts', 'status', 'activation'],
          rows: [['1', '2', 'ACTIVE', 'true'], ['1', '5', 'ACTIVE', 'true']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lag, col, lit
w = Window.partitionBy("customer").orderBy("ts")
df.withColumn("prev", lag("status", 1).over(w)).filter("(prev == 'INACTIVE') AND (status == 'ACTIVE')").select("customer", "ts", "status", lit(True).alias("activation")).show()`,
        animationHint: 'Precision state-machine transition detector in 1 single Shuffle!',
      },
    ],
  },
  {
    id: 'fn-lead',
    name: 'lead',
    category: 'Window & Ranking',
    signature: 'from pyspark.sql.functions import lead',
    sparkNote:
      'Looks `+N` rows ahead inside sorted Window frames (`OffsetWindowFunction`), using bounded look-ahead buffering without joining the table to itself!',
    dagPattern: 'window',
    internalsTag: 'Window Shuffle + Lookahead Frame (+N)',
    questions: [
      {
        id: 'ld-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Return `next_amount` for each `customer`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 100), (1, 2, 150)], ['customer', 'ts', 'amount'])`,
        inputTables: [{ columns: ['customer', 'ts', 'amount'], rows: [['1', '1', '100'], ['1', '2', '150']] }],
        expectedOutput: {
          columns: ['customer', 'ts', 'amount', 'next_amount'],
          rows: [['1', '1', '100', '150'], ['1', '2', '150', 'NULL']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead
w = Window.partitionBy("customer").orderBy("ts")
df.withColumn("next_amount", lead("amount", 1).over(w)).show()`,
        animationHint: 'Last row per partition emits NULL default.',
      },
      {
        id: 'ld-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Return `next_event` for each `user`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 'login'), (1, 2, 'purchase')], ['user', 'ts', 'event'])`,
        inputTables: [{ columns: ['user', 'ts', 'event'], rows: [['1', '1', 'login'], ['1', '2', 'purchase']] }],
        expectedOutput: {
          columns: ['user', 'ts', 'event', 'next_event'],
          rows: [['1', '1', 'login', 'purchase'], ['1', '2', 'purchase', 'NULL']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead
w = Window.partitionBy("user").orderBy("ts")
df.withColumn("next_event", lead("event", 1).over(w)).show()`,
        animationHint: 'Funnel conversion attribution in 1 step.',
      },
      {
        id: 'ld-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Return `next_salary` per `employee`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 100), (1, 2, 120)], ['employee', 'date', 'salary'])`,
        inputTables: [{ columns: ['employee', 'date', 'salary'], rows: [['1', '1', '100'], ['1', '2', '120']] }],
        expectedOutput: {
          columns: ['employee', 'date', 'salary', 'next_salary'],
          rows: [['1', '1', '100', '120'], ['1', '2', '120', 'NULL']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead
w = Window.partitionBy("employee").orderBy("date")
df.withColumn("next_salary", lead("salary", 1).over(w)).show()`,
        animationHint: 'Classic SCD Type 2 `effective_end_date` lookahead pattern.',
      },
      {
        id: 'ld-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Return `next_date` per `customer`.',
        inputCode: `df = spark.createDataFrame([(1, '2026-01-01'), (1, '2026-01-05')], ['customer', 'date'])`,
        inputTables: [{ columns: ['customer', 'date'], rows: [['1', '2026-01-01'], ['1', '2026-01-05']] }],
        expectedOutput: {
          columns: ['customer', 'date', 'next_date'],
          rows: [['1', '2026-01-01', '2026-01-05'], ['1', '2026-01-05', 'NULL']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead
w = Window.partitionBy("customer").orderBy("date")
df.withColumn("next_date", lead("date", 1).over(w)).show()`,
        animationHint: 'Sorted ascending by date inside partition.',
      },
      {
        id: 'ld-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Return `next_status` per `account`.',
        inputCode: `df = spark.createDataFrame([(1, 1, 'A'), (1, 2, 'B')], ['account', 'ts', 'status'])`,
        inputTables: [{ columns: ['account', 'ts', 'status'], rows: [['1', '1', 'A'], ['1', '2', 'B']] }],
        expectedOutput: {
          columns: ['account', 'ts', 'status', 'next_status'],
          rows: [['1', '1', 'A', 'B'], ['1', '2', 'B', 'NULL']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead
w = Window.partitionBy("account").orderBy("ts")
df.withColumn("next_status", lead("status", 1).over(w)).show()`,
        animationHint: 'Streams efficiently cleanly across partitions.',
      },
      {
        id: 'ld-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Calculate `days_to_next` order per `customer`.',
        inputCode: `df = spark.createDataFrame([(1, '2026-01-01'), (1, '2026-01-05')], ['customer', 'date'])`,
        inputTables: [{ columns: ['customer', 'date'], rows: [['1', '2026-01-01'], ['1', '2026-01-05']] }],
        expectedOutput: {
          columns: ['customer', 'date', 'days_to_next'],
          rows: [['1', '2026-01-01', '4'], ['1', '2026-01-05', 'NULL']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead, datediff, to_date, col
w = Window.partitionBy("customer").orderBy("date")
df.withColumn("days_to_next", datediff(to_date(lead("date", 1).over(w)), to_date(col("date")))).show()`,
        animationHint: 'Zero extra shuffles combining `lead()` + `datediff()`.',
      },
      {
        id: 'ld-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Flag transactions where `next_amount > amount` (`increase` bool).',
        inputCode: `df = spark.createDataFrame([(1, 1, 100), (1, 2, 150)], ['customer', 'ts', 'amount'])`,
        inputTables: [{ columns: ['customer', 'ts', 'amount'], rows: [['1', '1', '100'], ['1', '2', '150']] }],
        expectedOutput: {
          columns: ['customer', 'ts', 'amount', 'next_amount', 'increase'],
          rows: [['1', '1', '100', '150', 'true'], ['1', '2', '150', 'NULL', 'false']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead, col, coalesce, lit
w = Window.partitionBy("customer").orderBy("ts")
nxt = lead("amount", 1).over(w)
df.withColumns({"next_amount": nxt, "increase": coalesce(nxt > col("amount"), lit(False))}).show()`,
        animationHint: 'Coalesce avoids NULL on final row of partition.',
      },
      {
        id: 'ld-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Compute `next_ts` and flag gaps `> 30 minutes` as `new_session` boundary.',
        inputCode: `df = spark.createDataFrame([(1, '10:00'), (1, '10:20'), (1, '11:00')], ['user', 'ts'])`,
        inputTables: [{ columns: ['user', 'ts'], rows: [['1', '10:00'], ['1', '10:20'], ['1', '11:00']] }],
        expectedOutput: {
          columns: ['user', 'ts', 'next_ts', 'new_session'],
          rows: [['1', '10:00', '10:20', 'false'], ['1', '10:20', '11:00', 'true'], ['1', '11:00', 'NULL', 'false']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import lead, unix_timestamp, col, coalesce, lit
w = Window.partitionBy("user").orderBy("ts")
nxt = lead("ts", 1).over(w)
gap_min = (unix_timestamp(nxt, "HH:mm") - unix_timestamp(col("ts"), "HH:mm")) / 60
df.withColumns({"next_ts": nxt, "new_session": coalesce(gap_min > 30, lit(False))}).show()`,
        animationHint: 'Sessionization detects inactive gaps cleanly with `lead()` / `lag()` in 1 Shuffle.',
      },
    ],
  },
  {
    id: 'fn-explode',
    name: 'explode',
    category: 'Arrays & JSON',
    signature: 'from pyspark.sql.functions import explode, explode_outer',
    sparkNote:
      'Compiles to narrow `GenerateExec`: creates 1 row per array item WITHOUT Shuffle. WARNING: `explode()` SILENTLY DROPS empty `[]` & `NULL` rows (`use explode_outer()` to retain them)!',
    dagPattern: 'explode',
    internalsTag: 'Narrow · GenerateExec Fan-Out',
    questions: [
      {
        id: 'exp-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Explode array of `products` into one row per product.',
        inputCode: `df = spark.createDataFrame([(1, ['A', 'B'])], ['customer', 'products'])`,
        inputTables: [{ columns: ['customer', 'products'], rows: [['1', "['A', 'B']"]] }],
        expectedOutput: { columns: ['customer', 'product'], rows: [['1', 'A'], ['1', 'B']] },
        solutionCode: `from pyspark.sql.functions import explode, col
df.select("customer", explode(col("products")).alias("product")).show()`,
        animationHint: '`GenerateExec` clones customer `1` for each item in array.',
      },
      {
        id: 'exp-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Explode a list of `tags`.',
        inputCode: `df = spark.createDataFrame([(1, ['x', 'y'])], ['id', 'tags'])`,
        inputTables: [{ columns: ['id', 'tags'], rows: [['1', "['x', 'y']"]] }],
        expectedOutput: { columns: ['id', 'tag'], rows: [['1', 'x'], ['1', 'y']] },
        solutionCode: `from pyspark.sql.functions import explode, col
df.select("id", explode(col("tags")).alias("tag")).show()`,
        animationHint: 'Runs inside Stage 0 without Shuffle!',
      },
      {
        id: 'exp-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Explode order `items`.',
        inputCode: `df = spark.createDataFrame([(1, ['A', 'B', 'C'])], ['order', 'items'])`,
        inputTables: [{ columns: ['order', 'items'], rows: [['1', "['A', 'B', 'C']"]] }],
        expectedOutput: { columns: ['order', 'item'], rows: [['1', 'A'], ['1', 'B'], ['1', 'C']] },
        solutionCode: `from pyspark.sql.functions import explode, col
df.select("order", explode(col("items")).alias("item")).show()`,
        animationHint: 'Creates 3 child rows for order 1.',
      },
      {
        id: 'exp-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Explode employee `skills`.',
        inputCode: `df = spark.createDataFrame([(1, ['SQL', 'Spark'])], ['employee', 'skills'])`,
        inputTables: [{ columns: ['employee', 'skills'], rows: [['1', "['SQL', 'Spark']"]] }],
        expectedOutput: { columns: ['employee', 'skill'], rows: [['1', 'SQL'], ['1', 'Spark']] },
        solutionCode: `from pyspark.sql.functions import explode, col
df.select("employee", explode(col("skills")).alias("skill")).show()`,
        animationHint: 'Handles variable strings via `UnsafeArrayData`.',
      },
      {
        id: 'exp-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Explode nullable `values` array (`NULL` row disappears under inner `explode()`).',
        inputCode: `df = spark.createDataFrame([(1, ['A']), (2, None)], ['id', 'values'])`,
        inputTables: [{ columns: ['id', 'values'], rows: [['1', "['A']"], ['2', 'NULL']] }],
        expectedOutput: { columns: ['id', 'value'], rows: [['1', 'A']] },
        solutionCode: `from pyspark.sql.functions import explode, col
df.select("id", explode(col("values")).alias("value")).show()`,
        animationHint: 'Notice ID `2` was dropped! Use `explode_outer()` if you want `(2, NULL)`.',
      },
      {
        id: 'exp-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Explode `products` array and aggregate product `order_count`.',
        inputCode: `df = spark.createDataFrame([(1, ['A', 'B']), (2, ['A'])], ['order', 'products'])`,
        inputTables: [{ columns: ['order', 'products'], rows: [['1', "['A', 'B']"], ['2', "['A']"]] }],
        expectedOutput: { columns: ['product', 'order_count'], rows: [['A', '2'], ['B', '1']] },
        solutionCode: `from pyspark.sql.functions import explode, count
df.select(explode("products").alias("product")).groupBy("product").agg(count("*").alias("order_count")).orderBy("product").show()`,
        animationHint: 'Prune unused columns BEFORE `explode()` so Shuffle doesn’t multiply bloat!',
      },
      {
        id: 'exp-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Explode array of structs (`item`, `qty`) and unpack both fields.',
        inputCode: `df = spark.createDataFrame([(1, [{'item': 'A', 'qty': 2}, {'item': 'B', 'qty': 3}])], ['order', 'items'])`,
        inputTables: [
          { columns: ['order', 'items'], rows: [['1', "[{'item': 'A', 'qty': 2}, {'item': 'B', 'qty': 3}]"]] },
        ],
        expectedOutput: { columns: ['order', 'item', 'qty'], rows: [['1', 'A', '2'], ['1', 'B', '3']] },
        solutionCode: `from pyspark.sql.functions import explode, col
df.select("order", explode(col("items")).alias("it")).select("order", "it.item", "it.qty").show()`,
        animationHint: '`it.*` or `it.item, it.qty` unpacks Struct fields cleanly into flat columns.',
      },
      {
        id: 'exp-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Explode nested clickstream `events` struct array keeping `user`, `session`, `type`, `ts` without UDFs.',
        inputCode: `df = spark.createDataFrame([(1, 'S1', [{'type': 'click', 'ts': 1}, {'type': 'purchase', 'ts': 2}])], ['user', 'session', 'events'])`,
        inputTables: [
          {
            columns: ['user', 'session', 'events'],
            rows: [['1', 'S1', "[{'type': 'click', 'ts': 1}, {'type': 'purchase', 'ts': 2}]"]],
          },
        ],
        expectedOutput: {
          columns: ['user', 'session', 'type', 'ts'],
          rows: [['1', 'S1', 'click', '1'], ['1', 'S1', 'purchase', '2']],
        },
        solutionCode: `from pyspark.sql.functions import explode, col
df.select("user", "session", explode(col("events")).alias("e")).select("user", "session", "e.type", "e.ts").show()`,
        animationHint: 'Executes completely in narrow Java bytecode (`GenerateExec`).',
      },
    ],
  },
  {
    id: 'fn-array-contains',
    name: 'array_contains',
    category: 'Arrays & JSON',
    signature: 'from pyspark.sql.functions import array_contains',
    sparkNote:
      'Scans contiguous `UnsafeArrayData` elements natively in Tungsten WITHOUT blowing up rows like `explode()` + `filter()` — saving massive CPU & RAM!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Direct Array Scan (No Explode!)',
    questions: [
      {
        id: 'ac-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: "Filter customers whose `products` array contains `'A'`.",
        inputCode: `df = spark.createDataFrame([(1, ['A', 'B']), (2, ['C'])], ['id', 'products'])`,
        inputTables: [{ columns: ['id', 'products'], rows: [['1', "['A', 'B']"], ['2', "['C']"]] }],
        expectedOutput: { columns: ['id', 'products'], rows: [['1', "['A', 'B']"]] },
        solutionCode: `from pyspark.sql.functions import array_contains, col
df.filter(array_contains(col("products"), "A")).show()`,
        animationHint: 'Scans ArrayData directly in memory without row fan-out!',
      },
      {
        id: 'ac-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: "Check whether `roles` contains `'ADMIN'`.",
        inputCode: `df = spark.createDataFrame([(1, ['USER', 'ADMIN']), (2, ['USER'])], ['id', 'roles'])`,
        inputTables: [{ columns: ['id', 'roles'], rows: [['1', "['USER', 'ADMIN']"], ['2', "['USER']"]] }],
        expectedOutput: { columns: ['id', 'is_admin'], rows: [['1', 'true'], ['2', 'false']] },
        solutionCode: `from pyspark.sql.functions import array_contains, col
df.select("id", array_contains(col("roles"), "ADMIN").alias("is_admin")).show()`,
        animationHint: 'Note: if array itself is `NULL`, `array_contains` returns `NULL`!',
      },
      {
        id: 'ac-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: "Check whether `tags` contains `'urgent'`.",
        inputCode: `df = spark.createDataFrame([(1, ['urgent', 'new']), (2, ['new'])], ['id', 'tags'])`,
        inputTables: [{ columns: ['id', 'tags'], rows: [['1', "['urgent', 'new']"], ['2', "['new']"]] }],
        expectedOutput: { columns: ['id', 'urgent'], rows: [['1', 'true'], ['2', 'false']] },
        solutionCode: `from pyspark.sql.functions import array_contains, col
df.select("id", array_contains(col("tags"), "urgent").alias("urgent")).show()`,
        animationHint: 'Runs inside Stage 0 codegen.',
      },
      {
        id: 'ac-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: "Check whether `skills` contains `'Spark'`.",
        inputCode: `df = spark.createDataFrame([(1, ['SQL', 'Spark'])], ['id', 'skills'])`,
        inputTables: [{ columns: ['id', 'skills'], rows: [['1', "['SQL', 'Spark']"]] }],
        expectedOutput: { columns: ['id', 'has_spark'], rows: [['1', 'true']] },
        solutionCode: `from pyspark.sql.functions import array_contains, col
df.select("id", array_contains(col("skills"), "Spark").alias("has_spark")).show()`,
        animationHint: 'Stops scanning at first match cleanly.',
      },
      {
        id: 'ac-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: "Check whether `permissions` contains `'READ'`.",
        inputCode: `df = spark.createDataFrame([(1, ['READ', 'WRITE'])], ['id', 'permissions'])`,
        inputTables: [{ columns: ['id', 'permissions'], rows: [['1', "['READ', 'WRITE']"]] }],
        expectedOutput: { columns: ['id', 'can_read'], rows: [['1', 'true']] },
        solutionCode: `from pyspark.sql.functions import array_contains, col
df.select("id", array_contains(col("permissions"), "READ").alias("can_read")).show()`,
        animationHint: 'Zero Python involvement.',
      },
      {
        id: 'ac-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: "Filter orders whose `items` array contains `'A'` OR `'B'`.",
        inputCode: `df = spark.createDataFrame([(1, ['A', 'C']), (2, ['D'])], ['order', 'items'])`,
        inputTables: [{ columns: ['order', 'items'], rows: [['1', "['A', 'C']"], ['2', "['D']"]] }],
        expectedOutput: { columns: ['order', 'items'], rows: [['1', "['A', 'C']"]] },
        solutionCode: `from pyspark.sql.functions import arrays_overlap, array, lit, col
df.filter(arrays_overlap(col("items"), array(lit("A"), lit("B")))).show()`,
        animationHint: '`arrays_overlap` / `array_contains | array_contains` both evaluate inside Stage 0.',
      },
      {
        id: 'ac-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: "Set `fraud_review = true` when `tags` contains `'FRAUD'` or `'CHARGEBACK'`.",
        inputCode: `df = spark.createDataFrame([(1, ['FRAUD']), (2, ['OTHER'])], ['id', 'tags'])`,
        inputTables: [{ columns: ['id', 'tags'], rows: [['1', "['FRAUD']"], ['2', "['OTHER']"]] }],
        expectedOutput: { columns: ['id', 'fraud_review'], rows: [['1', 'true'], ['2', 'false']] },
        solutionCode: `from pyspark.sql.functions import array_contains, col
df.select("id", (array_contains(col("tags"), "FRAUD") | array_contains(col("tags"), "CHARGEBACK")).alias("fraud_review")).show()`,
        animationHint: 'Short-circuits boolean OR without duplicating rows.',
      },
      {
        id: 'ac-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          "Mark `eligible = true` if `prefs` contains `'A'` AND `flags` does NOT contain `'DO_NOT_CONTACT'`.",
        inputCode: `df = spark.createDataFrame([(1, ['A', 'B'], []), (2, ['A'], ['DO_NOT_CONTACT'])], ['id', 'prefs', 'flags'])`,
        inputTables: [
          {
            columns: ['id', 'prefs', 'flags'],
            rows: [['1', "['A', 'B']", '[]'], ['2', "['A']", "['DO_NOT_CONTACT']"]],
          },
        ],
        expectedOutput: { columns: ['id', 'eligible'], rows: [['1', 'true'], ['2', 'false']] },
        solutionCode: `from pyspark.sql.functions import array_contains, col
df.select("id", (array_contains(col("prefs"), "A") & ~array_contains(col("flags"), "DO_NOT_CONTACT")).alias("eligible")).show()`,
        animationHint: 'Checks dual arrays inside 1 narrow map pass safely.',
      },
    ],
  },
  {
    id: 'fn-get-json-object',
    name: 'get_json_object',
    category: 'Arrays & JSON',
    signature: 'from pyspark.sql.functions import get_json_object',
    sparkNote:
      'Extracts scalar JSON strings via Jackson Streaming `JsonParser`. If extracting `3+` fields from one JSON column, parse ONCE with `from_json(col, schema)` instead of re-parsing N times!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Jackson Stream Parser',
    questions: [
      {
        id: 'jso-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Extract `customer_id` from JSON string `payload`.',
        inputCode: `df = spark.createDataFrame([('{"customer_id":101}',)], ['payload'])`,
        inputTables: [{ columns: ['payload'], rows: [['{"customer_id":101}']] }],
        expectedOutput: { columns: ['customer_id'], rows: [['101']] },
        solutionCode: `from pyspark.sql.functions import get_json_object, col
df.select(get_json_object(col("payload"), "$.customer_id").alias("customer_id")).show()`,
        animationHint: 'Note: `get_json_object` always returns a `StringType`!',
      },
      {
        id: 'jso-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Extract `status` from JSON.',
        inputCode: `df = spark.createDataFrame([('{"status":"ACTIVE"}',)], ['payload'])`,
        inputTables: [{ columns: ['payload'], rows: [['{"status":"ACTIVE"}']] }],
        expectedOutput: { columns: ['status'], rows: [['ACTIVE']] },
        solutionCode: `from pyspark.sql.functions import get_json_object, col
df.select(get_json_object(col("payload"), "$.status").alias("status")).show()`,
        animationHint: 'Jackson reads UTF-8 stream until matching key.',
      },
      {
        id: 'jso-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Extract `amount` from JSON.',
        inputCode: `df = spark.createDataFrame([('{"amount":100}',)], ['payload'])`,
        inputTables: [{ columns: ['payload'], rows: [['{"amount":100}']] }],
        expectedOutput: { columns: ['amount'], rows: [['100']] },
        solutionCode: `from pyspark.sql.functions import get_json_object, col
df.select(get_json_object(col("payload"), "$.amount").alias("amount")).show()`,
        animationHint: 'Add `.cast("int")` / `.cast("double")` before numeric math.',
      },
      {
        id: 'jso-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Extract nested `city` from JSON (`$.address.city`).',
        inputCode: `df = spark.createDataFrame([('{"address":{"city":"Delhi"}}',)], ['payload'])`,
        inputTables: [{ columns: ['payload'], rows: [['{"address":{"city":"Delhi"}}']] }],
        expectedOutput: { columns: ['city'], rows: [['Delhi']] },
        solutionCode: `from pyspark.sql.functions import get_json_object, col
df.select(get_json_object(col("payload"), "$.address.city").alias("city")).show()`,
        animationHint: 'Dot JSONPath walks nested objects safely.',
      },
      {
        id: 'jso-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Return `null` cleanly when a JSON path does not exist.',
        inputCode: `df = spark.createDataFrame([('{"id":1}',)], ['payload'])`,
        inputTables: [{ columns: ['payload'], rows: [['{"id":1}']] }],
        expectedOutput: { columns: ['missing'], rows: [['NULL']] },
        solutionCode: `from pyspark.sql.functions import get_json_object, col
df.select(get_json_object(col("payload"), "$.missing_key").alias("missing")).show()`,
        animationHint: 'Absent path returns SQL NULL cleanly instead of KeyError.',
      },
      {
        id: 'jso-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Extract `order_id` and `customer_id` cleanly (`json_tuple` parses once for both!).',
        inputCode: `df = spark.createDataFrame([('{"order_id":"O1","customer_id":"C1"}',)], ['payload'])`,
        inputTables: [{ columns: ['payload'], rows: [['{"order_id":"O1","customer_id":"C1"}']] }],
        expectedOutput: { columns: ['order_id', 'customer_id'], rows: [['O1', 'C1']] },
        solutionCode: `from pyspark.sql.functions import json_tuple, col
df.select(json_tuple(col("payload"), "order_id", "customer_id").alias("order_id", "customer_id")).show()`,
        animationHint: '`json_tuple()` / `from_json()` scans the JSON ONCE instead of twice!',
      },
      {
        id: 'jso-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Extract nested `payment.method` from JSON.',
        inputCode: `df = spark.createDataFrame([('{"payment":{"method":"CARD"}}',)], ['payload'])`,
        inputTables: [{ columns: ['payload'], rows: [['{"payment":{"method":"CARD"}}']] }],
        expectedOutput: { columns: ['method'], rows: [['CARD']] },
        solutionCode: `from pyspark.sql.functions import get_json_object, col
df.select(get_json_object(col("payload"), "$.payment.method").alias("method")).show()`,
        animationHint: 'Accesses depth 2 cleanly.',
      },
      {
        id: 'jso-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Extract `event_type`, `customer_id`, and optional `payment.status` without UDFs, returning NULL cleanly when `payment` is missing.',
        inputCode: `df = spark.createDataFrame([
    ('{"event_type":"PAYMENT","customer_id":"C1","payment":{"status":"SUCCESS"}}',),
    ('{"event_type":"LOGIN","customer_id":"C2"}',),
], ['payload'])`,
        inputTables: [
          {
            columns: ['payload'],
            rows: [['{"event_type":"PAYMENT","customer_id":"C1","payment":{"status":"SUCCESS"}}'], ['{"event_type":"LOGIN","customer_id":"C2"}']],
          },
        ],
        expectedOutput: {
          columns: ['event_type', 'customer_id', 'payment_status'],
          rows: [['PAYMENT', 'C1', 'SUCCESS'], ['LOGIN', 'C2', 'NULL']],
        },
        solutionCode: `from pyspark.sql.functions import from_json, col
schema = "event_type STRING, customer_id STRING, payment STRUCT<status: STRING>"
df.withColumn("j", from_json(col("payload"), schema)).select("j.event_type", "j.customer_id", col("j.payment.status").alias("payment_status")).show()`,
        animationHint: '`from_json()` parses once AND handles missing nested structs natively as NULL!',
      },
    ],
  },
];
