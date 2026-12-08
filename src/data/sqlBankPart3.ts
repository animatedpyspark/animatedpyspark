import { SqlFunctionModule } from '../types/sqlBank';

export const SQL_BANK_PART_3: SqlFunctionModule[] = [
  {
    id: 'fn-date-add',
    name: 'date_add',
    category: 'Casting & Dates',
    signature: 'from pyspark.sql.functions import date_add',
    sparkNote:
      'Adds signed integer days directly to 4-byte epoch day integers (`epoch_days + N`) inside WholeStageCodegen *(1) with zero object allocations.',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · 32-Bit Epoch Arithmetic',
    questions: [
      {
        id: 'dad-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Add `7` days to each `order_date`.',
        inputCode: `df = spark.createDataFrame([('2026-01-01',)], ['order_date'])`,
        inputTables: [{ columns: ['order_date'], rows: [['2026-01-01']] }],
        expectedOutput: { columns: ['order_date', 'next_date'], rows: [['2026-01-01', '2026-01-08']] },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, col
df.select("order_date", date_add(to_date(col("order_date")), 7).alias("next_date")).show()`,
        animationHint: 'Performs simple `int32 + 7` arithmetic on DateType.',
      },
      {
        id: 'dad-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Add `30` days to `start`.',
        inputCode: `df = spark.createDataFrame([('2026-02-01',)], ['start'])`,
        inputTables: [{ columns: ['start'], rows: [['2026-02-01']] }],
        expectedOutput: { columns: ['start', 'end'], rows: [['2026-02-01', '2026-03-03']] },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, col
df.select("start", date_add(to_date(col("start")), 30).alias("end")).show()`,
        animationHint: 'Handles month length boundaries (Feb 28 -> Mar 3) accurately.',
      },
      {
        id: 'dad-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Add `1` day to `event_date`.',
        inputCode: `df = spark.createDataFrame([('2026-03-10',)], ['event_date'])`,
        inputTables: [{ columns: ['event_date'], rows: [['2026-03-10']] }],
        expectedOutput: { columns: ['event_date', 'next_day'], rows: [['2026-03-10', '2026-03-11']] },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, col
df.select("event_date", date_add(to_date(col("event_date")), 1).alias("next_day")).show()`,
        animationHint: 'Executes in single CPU cycle.',
      },
      {
        id: 'dad-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Add `90` days to `start`.',
        inputCode: `df = spark.createDataFrame([('2026-01-01',)], ['start'])`,
        inputTables: [{ columns: ['start'], rows: [['2026-01-01']] }],
        expectedOutput: { columns: ['start', 'review'], rows: [['2026-01-01', '2026-04-01']] },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, col
df.select("start", date_add(to_date(col("start")), 90).alias("review")).show()`,
        animationHint: 'Zero GC allocations inside Tungsten projection.',
      },
      {
        id: 'dad-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Add `365` days to a date.',
        inputCode: `df = spark.createDataFrame([('2026-01-01',)], ['d'])`,
        inputTables: [{ columns: ['d'], rows: [['2026-01-01']] }],
        expectedOutput: { columns: ['d', 'next_year'], rows: [['2026-01-01', '2027-01-01']] },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, col
df.select("d", date_add(to_date(col("d")), 365).alias("next_year")).show()`,
        animationHint: 'Use `add_months(col, 12)` if leap-year calendar anniversaries matter.',
      },
      {
        id: 'dad-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Calculate an SLA `sla` deadline as `order_date + 3 days`.',
        inputCode: `df = spark.createDataFrame([(1, '2026-01-01'), (2, '2026-01-10')], ['id', 'order_date'])`,
        inputTables: [{ columns: ['id', 'order_date'], rows: [['1', '2026-01-01'], ['2', '2026-01-10']] }],
        expectedOutput: { columns: ['id', 'sla'], rows: [['1', '2026-01-04'], ['2', '2026-01-13']] },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, col
df.select("id", date_add(to_date(col("order_date")), 3).alias("sla")).show()`,
        animationHint: 'Computes SLA dates purely in narrow map stage.',
      },
      {
        id: 'dad-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Classify orders as `overdue` when `2026-09-24 > order_date + 7 days`.',
        inputCode: `df = spark.createDataFrame([(1, '2026-09-01'), (2, '2026-09-20')], ['id', 'order_date'])`,
        inputTables: [{ columns: ['id', 'order_date'], rows: [['1', '2026-09-01'], ['2', '2026-09-20']] }],
        expectedOutput: { columns: ['id', 'overdue'], rows: [['1', 'true'], ['2', 'false']] },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, lit, col
df.select("id", (lit("2026-09-24").cast("date") > date_add(to_date(col("order_date")), 7)).alias("overdue")).show()`,
        animationHint: 'Catalyst constant-folds `"2026-09-24"` literal cleanly once.',
      },
      {
        id: 'dad-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Calculate `deadline` using `date_add` with dynamic per-row `sla_days`, then flag `overdue` as of `2026-09-24`.',
        inputCode: `df = spark.createDataFrame([(1, '2026-09-15', 5), (2, '2026-09-20', 10)], ['id', 'order_date', 'sla_days'])`,
        inputTables: [
          { columns: ['id', 'order_date', 'sla_days'], rows: [['1', '2026-09-15', '5'], ['2', '2026-09-20', '10']] },
        ],
        expectedOutput: {
          columns: ['id', 'deadline', 'overdue'],
          rows: [['1', '2026-09-20', 'true'], ['2', '2026-09-30', 'false']],
        },
        solutionCode: `from pyspark.sql.functions import date_add, to_date, lit, col
dl = date_add(to_date(col("order_date")), col("sla_days"))
df.select("id", dl.alias("deadline"), (lit("2026-09-24").cast("date") > dl).alias("overdue")).show()`,
        animationHint: 'Spark 3.0+ supports dynamic column offset directly inside `date_add(date, col)`!',
      },
    ],
  },
  {
    id: 'fn-datediff',
    name: 'datediff',
    category: 'Casting & Dates',
    signature: 'from pyspark.sql.functions import datediff',
    sparkNote:
      'Subtracts internal `int32` epoch days (`end - start`) in a single CPU instruction inside WholeStageCodegen *(1). Note: strips time-of-day hours cleanly!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Epoch Day Delta',
    questions: [
      {
        id: 'ddf-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Calculate days between `order` and `delivery`.',
        inputCode: `df = spark.createDataFrame([('2026-01-01', '2026-01-05')], ['order', 'delivery'])`,
        inputTables: [{ columns: ['order', 'delivery'], rows: [['2026-01-01', '2026-01-05']] }],
        expectedOutput: { columns: ['days'], rows: [['4']] },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, col
df.select(datediff(to_date(col("delivery")), to_date(col("order"))).alias("days")).show()`,
        animationHint: '`datediff(end, start)` takes END date first!',
      },
      {
        id: 'ddf-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Calculate account `age_days` as of `2026-09-24`.',
        inputCode: `df = spark.createDataFrame([('2026-09-20',)], ['signup'])`,
        inputTables: [{ columns: ['signup'], rows: [['2026-09-20']] }],
        expectedOutput: { columns: ['age_days'], rows: [['4']] },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, lit, col
df.select(datediff(lit("2026-09-24").cast("date"), to_date(col("signup"))).alias("age_days")).show()`,
        animationHint: 'Single integer register subtraction.',
      },
      {
        id: 'ddf-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Calculate days between `start` and `end`.',
        inputCode: `df = spark.createDataFrame([('2026-02-01', '2026-02-10')], ['start', 'end'])`,
        inputTables: [{ columns: ['start', 'end'], rows: [['2026-02-01', '2026-02-10']] }],
        expectedOutput: { columns: ['days'], rows: [['9']] },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, col
df.select(datediff(to_date(col("end")), to_date(col("start"))).alias("days")).show()`,
        animationHint: 'Zero heap churn.',
      },
      {
        id: 'ddf-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Find how many days an employee worked (`join` to `as_of`).',
        inputCode: `df = spark.createDataFrame([('2026-01-01', '2026-01-31')], ['join', 'as_of'])`,
        inputTables: [{ columns: ['join', 'as_of'], rows: [['2026-01-01', '2026-01-31']] }],
        expectedOutput: { columns: ['days'], rows: [['30']] },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, col
df.select(datediff(to_date(col("as_of")), to_date(col("join"))).alias("days")).show()`,
        animationHint: 'Fast date diff projection.',
      },
      {
        id: 'ddf-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Calculate `transit_days` between `ship` and `receive`.',
        inputCode: `df = spark.createDataFrame([('2026-03-01', '2026-03-04')], ['ship', 'receive'])`,
        inputTables: [{ columns: ['ship', 'receive'], rows: [['2026-03-01', '2026-03-04']] }],
        expectedOutput: { columns: ['transit_days'], rows: [['3']] },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, col
df.select(datediff(to_date(col("receive")), to_date(col("ship"))).alias("transit_days")).show()`,
        animationHint: 'Computed natively in Java bytecode.',
      },
      {
        id: 'ddf-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Flag `late` orders delivered strictly after `7` days.',
        inputCode: `df = spark.createDataFrame([(1, '2026-01-01', '2026-01-05'), (2, '2026-01-01', '2026-01-10')], ['id', 'order', 'delivery'])`,
        inputTables: [
          {
            columns: ['id', 'order', 'delivery'],
            rows: [['1', '2026-01-01', '2026-01-05'], ['2', '2026-01-01', '2026-01-10']],
          },
        ],
        expectedOutput: { columns: ['id', 'late'], rows: [['1', 'false'], ['2', 'true']] },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, col
df.select("id", (datediff(to_date(col("delivery")), to_date(col("order"))) > 7).alias("late")).show()`,
        animationHint: 'Direct boolean predicate (`> 7`) avoids verbose when/otherwise.',
      },
      {
        id: 'ddf-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Calculate `tenure_days` as of `2026-09-24` and classify `tenure >= 365` as `LONG_TERM`, else `NEW`.',
        inputCode: `df = spark.createDataFrame([(1, '2025-01-01'), (2, '2026-01-01')], ['id', 'signup'])`,
        inputTables: [{ columns: ['id', 'signup'], rows: [['1', '2025-01-01'], ['2', '2026-01-01']] }],
        expectedOutput: {
          columns: ['id', 'tenure_days', 'segment'],
          rows: [['1', '631', 'LONG_TERM'], ['2', '266', 'NEW']],
        },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, when, lit, col
t_days = datediff(lit("2026-09-24").cast("date"), to_date(col("signup")))
df.select("id", t_days.alias("tenure_days"), when(t_days >= 365, "LONG_TERM").otherwise("NEW").alias("segment")).show()`,
        animationHint: 'Evaluates `datediff` once in register and classifies cleanly.',
      },
      {
        id: 'ddf-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Calculate `delivery_days`, flagging `SLA_BREACH` (`> sla`), `WITHIN_SLA`, and `PENDING` when `delivery` is null.',
        inputCode: `df = spark.createDataFrame([
    (1, '2026-01-01', '2026-01-04', 3),
    (2, '2026-01-01', '2026-01-10', 5),
    (3, '2026-01-01', None, 5),
], ['id', 'order', 'delivery', 'sla'])`,
        inputTables: [
          {
            columns: ['id', 'order', 'delivery', 'sla'],
            rows: [['1', '2026-01-01', '2026-01-04', '3'], ['2', '2026-01-01', '2026-01-10', '5'], ['3', '2026-01-01', 'NULL', '5']],
          },
        ],
        expectedOutput: {
          columns: ['id', 'delivery_days', 'status'],
          rows: [['1', '3', 'WITHIN_SLA'], ['2', '9', 'SLA_BREACH'], ['3', 'NULL', 'PENDING']],
        },
        solutionCode: `from pyspark.sql.functions import datediff, to_date, when, col
days = datediff(to_date(col("delivery")), to_date(col("order")))
df.select("id", days.alias("delivery_days"), when(days.isNull(), "PENDING").when(days > col("sla"), "SLA_BREACH").otherwise("WITHIN_SLA").alias("status")).show()`,
        animationHint: 'Notice `isNull()` fires FIRST so pending NULLs never fall into `WITHIN_SLA`!',
      },
    ],
  },
  {
    id: 'fn-sum',
    name: 'sum',
    category: 'Aggregations',
    signature: 'from pyspark.sql.functions import sum as s_sum',
    sparkNote:
      'Triggers **Map-Side Partial HashAggregate *(1)** BEFORE Shuffle Exchange -> reducing network traffic by 90%–99% cleanly before Final Sum in Stage 1!',
    dagPattern: 'shuffle',
    internalsTag: 'Shuffle · Map PartialAgg + Reduce Sum',
    questions: [
      {
        id: 'sum-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Calculate `total_sales` across all rows.',
        inputCode: `df = spark.createDataFrame([(100,), (200,), (50,)], ['amount'])`,
        inputTables: [{ columns: ['amount'], rows: [['100'], ['200'], ['50']] }],
        expectedOutput: { columns: ['total_sales'], rows: [['350']] },
        solutionCode: `from pyspark.sql.functions import sum as s_sum
df.agg(s_sum("amount").alias("total_sales")).show()`,
        animationHint: 'Stage 0 sums locally per partition, Stage 1 merges partial sums on `SinglePartition`.',
      },
      {
        id: 'sum-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Calculate `total_qty` sold.',
        inputCode: `df = spark.createDataFrame([(2,), (3,)], ['qty'])`,
        inputTables: [{ columns: ['qty'], rows: [['2'], ['3']] }],
        expectedOutput: { columns: ['total_qty'], rows: [['5']] },
        solutionCode: `from pyspark.sql.functions import sum as s_sum
df.agg(s_sum("qty").alias("total_qty")).show()`,
        animationHint: 'Alias `sum as s_sum` avoids shadowing Python built-in `sum()`!',
      },
      {
        id: 'sum-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Calculate `total` transaction amount per `dept`.',
        inputCode: `df = spark.createDataFrame([('IT', 100), ('IT', 200), ('HR', 50)], ['dept', 'amount'])`,
        inputTables: [{ columns: ['dept', 'amount'], rows: [['IT', '100'], ['IT', '200'], ['HR', '50']] }],
        expectedOutput: { columns: ['dept', 'total'], rows: [['HR', '50'], ['IT', '300']] },
        solutionCode: `from pyspark.sql.functions import sum as s_sum
df.groupBy("dept").agg(s_sum("amount").alias("total")).orderBy("dept").show()`,
        animationHint: 'Mappers emit ONLY 1 partial tuple per `(partition, dept)` over network!',
      },
      {
        id: 'sum-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Calculate `total` revenue per `product`.',
        inputCode: `df = spark.createDataFrame([('A', 10), ('A', 20)], ['product', 'amount'])`,
        inputTables: [{ columns: ['product', 'amount'], rows: [['A', '10'], ['A', '20']] }],
        expectedOutput: { columns: ['product', 'total'], rows: [['A', '30']] },
        solutionCode: `from pyspark.sql.functions import sum as s_sum
df.groupBy("product").agg(s_sum("amount").alias("total")).show()`,
        animationHint: 'Uses Tungsten `BytesToBytesMap` off-heap hash aggregation.',
      },
      {
        id: 'sum-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Calculate `total_salary` per `dept`.',
        inputCode: `df = spark.createDataFrame([('IT', 100), ('IT', 200)], ['dept', 'salary'])`,
        inputTables: [{ columns: ['dept', 'salary'], rows: [['IT', '100'], ['IT', '200']] }],
        expectedOutput: { columns: ['dept', 'total_salary'], rows: [['IT', '300']] },
        solutionCode: `from pyspark.sql.functions import sum as s_sum
df.groupBy("dept").agg(s_sum("salary").alias("total_salary")).show()`,
        animationHint: 'WholeStageCodegen *(1) & *(2) active.',
      },
      {
        id: 'sum-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Calculate monthly `revenue` grouped by `month` and `region`.',
        inputCode: `df = spark.createDataFrame([('2026-01', 'IN', 100), ('2026-01', 'IN', 200), ('2026-01', 'US', 50)], ['month', 'region', 'amount'])`,
        inputTables: [
          {
            columns: ['month', 'region', 'amount'],
            rows: [['2026-01', 'IN', '100'], ['2026-01', 'IN', '200'], ['2026-01', 'US', '50']],
          },
        ],
        expectedOutput: {
          columns: ['month', 'region', 'revenue'],
          rows: [['2026-01', 'IN', '300'], ['2026-01', 'US', '50']],
        },
        solutionCode: `from pyspark.sql.functions import sum as s_sum
df.groupBy("month", "region").agg(s_sum("amount").alias("revenue")).orderBy("region").show()`,
        animationHint: 'Hashes composite `(month, region)` pair during Exchange.',
      },
      {
        id: 'sum-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: "Calculate `total_success` per `customer`, excluding `'FAILED'` records.",
        inputCode: `df = spark.createDataFrame([(1, 'SUCCESS', 100), (1, 'FAILED', 50), (2, 'SUCCESS', 70)], ['customer', 'status', 'amount'])`,
        inputTables: [
          { columns: ['customer', 'status', 'amount'], rows: [['1', 'SUCCESS', '100'], ['1', 'FAILED', '50'], ['2', 'SUCCESS', '70']] },
        ],
        expectedOutput: { columns: ['customer', 'total_success'], rows: [['1', '100'], ['2', '70']] },
        solutionCode: `from pyspark.sql.functions import sum as s_sum, col
df.filter(col("status") != "FAILED").groupBy("customer").agg(s_sum("amount").alias("total_success")).show()`,
        animationHint: 'Filtering BEFORE `groupBy()` avoids shuffling dead `FAILED` rows!',
      },
      {
        id: 'sum-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Compute `customer_total` and percentage contribution `pct` per transaction without UDFs.',
        inputCode: `df = spark.createDataFrame([(1, 'T1', 100), (1, 'T2', 300), (2, 'T3', 200)], ['customer', 'txn', 'amount'])`,
        inputTables: [
          { columns: ['customer', 'txn', 'amount'], rows: [['1', 'T1', '100'], ['1', 'T2', '300'], ['2', 'T3', '200']] },
        ],
        expectedOutput: {
          columns: ['customer', 'txn', 'amount', 'customer_total', 'pct'],
          rows: [['1', 'T1', '100', '400', '25.0'], ['1', 'T2', '300', '400', '75.0'], ['2', 'T3', '200', '200', '100.0']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import sum as s_sum, col
w = Window.partitionBy("customer")
tot = s_sum("amount").over(w)
df.withColumns({"customer_total": tot, "pct": (col("amount") / tot) * 100.0}).show()`,
        animationHint: 'Window `sum().over(w)` computes group sum alongside detail rows cleanly in 1 Shuffle!',
      },
    ],
  },
  {
    id: 'fn-avg',
    name: 'avg',
    category: 'Aggregations',
    signature: 'from pyspark.sql.functions import avg',
    sparkNote:
      'Tracks TWO accumulators `(partial_sum, partial_count)` per key during Map Phase so merging across shuffled Reducers remains mathematically exact (never averages-of-averages!).',
    dagPattern: 'shuffle',
    internalsTag: 'Shuffle · Exact (Sum, Count) Tuple',
    questions: [
      {
        id: 'avg-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Calculate `avg_salary` across rows.',
        inputCode: `df = spark.createDataFrame([(100,), (200,), (300,)], ['salary'])`,
        inputTables: [{ columns: ['salary'], rows: [['100'], ['200'], ['300']] }],
        expectedOutput: { columns: ['avg_salary'], rows: [['200.0']] },
        solutionCode: `from pyspark.sql.functions import avg
df.agg(avg("salary").alias("avg_salary")).show()`,
        animationHint: 'Accumulates `(600, 3)` cleanly -> `200.0`.',
      },
      {
        id: 'avg-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Calculate `avg_amount` across rows.',
        inputCode: `df = spark.createDataFrame([(10,), (20,)], ['amount'])`,
        inputTables: [{ columns: ['amount'], rows: [['10'], ['20']] }],
        expectedOutput: { columns: ['avg_amount'], rows: [['15.0']] },
        solutionCode: `from pyspark.sql.functions import avg
df.agg(avg("amount").alias("avg_amount")).show()`,
        animationHint: 'Automatically ignores NULL inputs cleanly.',
      },
      {
        id: 'avg-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Calculate `avg_score` per `class`.',
        inputCode: `df = spark.createDataFrame([('A', 80), ('A', 90)], ['class', 'score'])`,
        inputTables: [{ columns: ['class', 'score'], rows: [['A', '80'], ['A', '90']] }],
        expectedOutput: { columns: ['class', 'avg_score'], rows: [['A', '85.0']] },
        solutionCode: `from pyspark.sql.functions import avg
df.groupBy("class").agg(avg("score").alias("avg_score")).show()`,
        animationHint: 'Shuffle merges per-partition `(sum, count)` tuples accurately.',
      },
      {
        id: 'avg-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Calculate `avg_price` per `product`.',
        inputCode: `df = spark.createDataFrame([('P', 10), ('P', 20)], ['product', 'price'])`,
        inputTables: [{ columns: ['product', 'price'], rows: [['P', '10'], ['P', '20']] }],
        expectedOutput: { columns: ['product', 'avg_price'], rows: [['P', '15.0']] },
        solutionCode: `from pyspark.sql.functions import avg
df.groupBy("product").agg(avg("price").alias("avg_price")).show()`,
        animationHint: 'Executes in off-heap HashAggregate.',
      },
      {
        id: 'avg-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Calculate `avg_age` per `city`.',
        inputCode: `df = spark.createDataFrame([('X', 20), ('X', 30)], ['city', 'age'])`,
        inputTables: [{ columns: ['city', 'age'], rows: [['X', '20'], ['X', '30']] }],
        expectedOutput: { columns: ['city', 'avg_age'], rows: [['X', '25.0']] },
        solutionCode: `from pyspark.sql.functions import avg
df.groupBy("city").agg(avg("age").alias("avg_age")).show()`,
        animationHint: 'Standard Map-Reduce aggregation pair.',
      },
      {
        id: 'avg-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: "Calculate `avg_success` transaction amount per `customer` (ignoring `'FAILED'`).",
        inputCode: `df = spark.createDataFrame([(1, 'SUCCESS', 100), (1, 'FAILED', 500), (2, 'SUCCESS', 50)], ['customer', 'status', 'amount'])`,
        inputTables: [
          { columns: ['customer', 'status', 'amount'], rows: [['1', 'SUCCESS', '100'], ['1', 'FAILED', '500'], ['2', 'SUCCESS', '50']] },
        ],
        expectedOutput: { columns: ['customer', 'avg_success'], rows: [['1', '100.0'], ['2', '50.0']] },
        solutionCode: `from pyspark.sql.functions import avg, col
df.filter(col("status") == "SUCCESS").groupBy("customer").agg(avg("amount").alias("avg_success")).show()`,
        animationHint: 'Pushdown drops FAILED before shuffle.',
      },
      {
        id: 'avg-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Calculate `avg_daily_revenue` per `region` (daily sum first, then average over days).',
        inputCode: `df = spark.createDataFrame([('IN', '2026-01-01', 100), ('IN', '2026-01-02', 300)], ['region', 'day', 'amount'])`,
        inputTables: [
          { columns: ['region', 'day', 'amount'], rows: [['IN', '2026-01-01', '100'], ['IN', '2026-01-02', '300']] },
        ],
        expectedOutput: { columns: ['region', 'avg_daily_revenue'], rows: [['IN', '200.0']] },
        solutionCode: `from pyspark.sql.functions import sum as s_sum, avg
df.groupBy("region", "day").agg(s_sum("amount").alias("daily")).groupBy("region").agg(avg("daily").alias("avg_daily_revenue")).show()`,
        animationHint: '2-Stage aggregation sums multiple same-day transactions safely before averaging days.',
      },
      {
        id: 'avg-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Compute each customer average and classify every transaction `ABOVE_AVG` vs `NOT_ABOVE_AVG`.',
        inputCode: `df = spark.createDataFrame([(1, 100), (1, 300), (2, 50)], ['customer', 'amount'])`,
        inputTables: [{ columns: ['customer', 'amount'], rows: [['1', '100'], ['1', '300'], ['2', '50']] }],
        expectedOutput: {
          columns: ['customer', 'amount', 'avg', 'label'],
          rows: [['1', '100', '200.0', 'NOT_ABOVE_AVG'], ['1', '300', '200.0', 'ABOVE_AVG'], ['2', '50', '50.0', 'NOT_ABOVE_AVG']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import avg, when, col
w = Window.partitionBy("customer")
c_avg = avg("amount").over(w)
df.select("customer", "amount", c_avg.alias("avg"), when(col("amount") > c_avg, "ABOVE_AVG").otherwise("NOT_ABOVE_AVG").alias("label")).show()`,
        animationHint: 'Uses Window `avg().over(w)` cleanly avoiding expensive self-join!',
      },
    ],
  },
  {
    id: 'fn-count',
    name: 'count',
    category: 'Aggregations',
    signature: 'from pyspark.sql.functions import count',
    sparkNote:
      'Crucial difference: `count("*")` counts ALL rows (including NULLs), whereas `count("col")` inspects `NullBitSet` and SKIPS NULL values cleanly!',
    dagPattern: 'shuffle',
    internalsTag: 'Shuffle · Non-Null Row Counter',
    questions: [
      {
        id: 'cnt-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Count the total number of rows.',
        inputCode: `df = spark.createDataFrame([(1,), (2,), (3,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1'], ['2'], ['3']] }],
        expectedOutput: { columns: ['count'], rows: [['3']] },
        solutionCode: `from pyspark.sql.functions import count
df.agg(count("*").alias("count")).show()`,
        animationHint: 'Unfiltered `parquet` metadata often answers full `.count()` fast!',
      },
      {
        id: 'cnt-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Count customers per `city`.',
        inputCode: `df = spark.createDataFrame([('A',), ('A',), ('B',)], ['city'])`,
        inputTables: [{ columns: ['city'], rows: [['A'], ['A'], ['B']] }],
        expectedOutput: { columns: ['city', 'count'], rows: [['A', '2'], ['B', '1']] },
        solutionCode: `from pyspark.sql.functions import count
df.groupBy("city").agg(count("*").alias("count")).orderBy("city").show()`,
        animationHint: 'Map-side partial counts eliminate transmitting raw strings repeatedly.',
      },
      {
        id: 'cnt-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Count transactions per `status`.',
        inputCode: `df = spark.createDataFrame([('SUCCESS',), ('FAILED',), ('SUCCESS',)], ['status'])`,
        inputTables: [{ columns: ['status'], rows: [['SUCCESS'], ['FAILED'], ['SUCCESS']] }],
        expectedOutput: { columns: ['status', 'count'], rows: [['FAILED', '1'], ['SUCCESS', '2']] },
        solutionCode: `from pyspark.sql.functions import count
df.groupBy("status").agg(count("*").alias("count")).orderBy("status").show()`,
        animationHint: 'Low-cardinality aggregation shrinks cleanly in PartialAgg.',
      },
      {
        id: 'cnt-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Count employees per `dept`.',
        inputCode: `df = spark.createDataFrame([('IT',), ('IT',), ('HR',)], ['dept'])`,
        inputTables: [{ columns: ['dept'], rows: [['IT'], ['IT'], ['HR']] }],
        expectedOutput: { columns: ['dept', 'count'], rows: [['HR', '1'], ['IT', '2']] },
        solutionCode: `from pyspark.sql.functions import count
df.groupBy("dept").agg(count("*").alias("count")).orderBy("dept").show()`,
        animationHint: 'Outputs 64-bit `long` totals.',
      },
      {
        id: 'cnt-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Count non-null `customer_id` values.',
        inputCode: `df = spark.createDataFrame([(1,), (None,)], ['customer_id'])`,
        inputTables: [{ columns: ['customer_id'], rows: [['1'], ['NULL']] }],
        expectedOutput: { columns: ['count_customer_id'], rows: [['1']] },
        solutionCode: `from pyspark.sql.functions import count
df.agg(count("customer_id").alias("count_customer_id")).show()`,
        animationHint: '`count("customer_id")` skips `NULL`, returning `1` instead of `2`!',
      },
      {
        id: 'cnt-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Find `customer` IDs having more than two transactions (`HAVING COUNT(*) > 2`).',
        inputCode: `df = spark.createDataFrame([(1,), (1,), (1,), (2,)], ['customer'])`,
        inputTables: [{ columns: ['customer'], rows: [['1'], ['1'], ['1'], ['2']] }],
        expectedOutput: { columns: ['customer', 'txn_count'], rows: [['1', '3']] },
        solutionCode: `from pyspark.sql.functions import count
df.groupBy("customer").agg(count("*").alias("txn_count")).filter("txn_count > 2").show()`,
        animationHint: 'Post-Shuffle Filter drops customer 2 in Stage 1.',
      },
      {
        id: 'cnt-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Count `success_count` and `failed_count` per `customer` in one aggregation pass.',
        inputCode: `df = spark.createDataFrame([(1, 'SUCCESS'), (1, 'FAILED'), (1, 'SUCCESS')], ['customer', 'status'])`,
        inputTables: [
          { columns: ['customer', 'status'], rows: [['1', 'SUCCESS'], ['1', 'FAILED'], ['1', 'SUCCESS']] },
        ],
        expectedOutput: { columns: ['customer', 'success_count', 'failed_count'], rows: [['1', '2', '1']] },
        solutionCode: `from pyspark.sql.functions import count, when, col
df.groupBy("customer").agg(
    count(when(col("status") == "SUCCESS", 1)).alias("success_count"),
    count(when(col("status") == "FAILED", 1)).alias("failed_count")
).show()`,
        animationHint: 'Conditional `count(when(..., 1))` skips NULL branch -> 1 single Shuffle!',
      },
      {
        id: 'cnt-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Compute `total`, `success`, and `success_rate` (%) per customer, filtering customers with `total >= 3`.',
        inputCode: `df = spark.createDataFrame([
    (1, 'SUCCESS'), (1, 'SUCCESS'), (1, 'SUCCESS'), (1, 'FAILED'),
    (2, 'SUCCESS'), (2, 'FAILED'),
], ['customer', 'status'])`,
        inputTables: [
          {
            columns: ['customer', 'status'],
            rows: [['1', 'SUCCESS'], ['1', 'SUCCESS'], ['1', 'SUCCESS'], ['1', 'FAILED'], ['2', 'SUCCESS'], ['2', 'FAILED']],
          },
        ],
        expectedOutput: { columns: ['customer', 'total', 'success', 'success_rate'], rows: [['1', '4', '3', '75.0']] },
        solutionCode: `from pyspark.sql.functions import count, when, col
agg = df.groupBy("customer").agg(
    count("*").alias("total"),
    count(when(col("status") == "SUCCESS", 1)).alias("success"),
).filter("total >= 3").withColumn("success_rate", (col("success") / col("total")) * 100.0)
agg.show()`,
        animationHint: 'Computes `total=4`, `success=3` -> `75.0%` cleanly in one 2-stage pass.',
      },
    ],
  },
  {
    id: 'fn-count-distinct',
    name: 'countDistinct',
    category: 'Aggregations',
    signature: 'from pyspark.sql.functions import countDistinct',
    sparkNote:
      'Exact distinct forces TWO Hash Shuffles (`group(k, v)` then `count`!). Prefer `approx_count_distinct(col)` (`1.5 KB` HLL sketch, 1 shuffle!) when 2% tolerance is acceptable!',
    dagPattern: 'distinct',
    internalsTag: '2-Shuffle Exact Distinct Pipeline',
    questions: [
      {
        id: 'cd-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Count `distinct_customers`.',
        inputCode: `df = spark.createDataFrame([(1,), (1,), (2,)], ['customer'])`,
        inputTables: [{ columns: ['customer'], rows: [['1'], ['1'], ['2']] }],
        expectedOutput: { columns: ['distinct_customers'], rows: [['2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct
df.agg(countDistinct("customer").alias("distinct_customers")).show()`,
        animationHint: 'Map-dedups keys first, then shuffles to global count.',
      },
      {
        id: 'cd-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Count `distinct_products`.',
        inputCode: `df = spark.createDataFrame([('A',), ('A',), ('B',)], ['product'])`,
        inputTables: [{ columns: ['product'], rows: [['A'], ['A'], ['B']] }],
        expectedOutput: { columns: ['distinct_products'], rows: [['2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct
df.agg(countDistinct("product").alias("distinct_products")).show()`,
        animationHint: 'Notice `count_distinct()` alias is preferred in Spark 3.2+!',
      },
      {
        id: 'cd-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Count `distinct_cities`.',
        inputCode: `df = spark.createDataFrame([('Delhi',), ('Delhi',), ('Mumbai',)], ['city'])`,
        inputTables: [{ columns: ['city'], rows: [['Delhi'], ['Delhi'], ['Mumbai']] }],
        expectedOutput: { columns: ['distinct_cities'], rows: [['2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct
df.agg(countDistinct("city").alias("distinct_cities")).show()`,
        animationHint: 'Two-stage aggregation dedups strings before counting.',
      },
      {
        id: 'cd-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Count `distinct_orders`.',
        inputCode: `df = spark.createDataFrame([('O1',), ('O2',), ('O1',)], ['order'])`,
        inputTables: [{ columns: ['order'], rows: [['O1'], ['O2'], ['O1']] }],
        expectedOutput: { columns: ['distinct_orders'], rows: [['2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct
df.agg(countDistinct("order").alias("distinct_orders")).show()`,
        animationHint: 'Excludes NULL values automatically.',
      },
      {
        id: 'cd-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Count `distinct_accounts`.',
        inputCode: `df = spark.createDataFrame([('A',), ('A',), ('B',)], ['account'])`,
        inputTables: [{ columns: ['account'], rows: [['A'], ['A'], ['B']] }],
        expectedOutput: { columns: ['distinct_accounts'], rows: [['2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct
df.agg(countDistinct("account").alias("distinct_accounts")).show()`,
        animationHint: 'Tungsten BytesToBytesMap hashes unique accounts.',
      },
      {
        id: 'cd-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: "Calculate distinct `'ACTIVE'` customers per `month`.",
        inputCode: `df = spark.createDataFrame([('2026-01', 1, 'ACTIVE'), ('2026-01', 1, 'ACTIVE'), ('2026-01', 2, 'ACTIVE')], ['month', 'customer', 'status'])`,
        inputTables: [
          {
            columns: ['month', 'customer', 'status'],
            rows: [['2026-01', '1', 'ACTIVE'], ['2026-01', '1', 'ACTIVE'], ['2026-01', '2', 'ACTIVE']],
          },
        ],
        expectedOutput: { columns: ['month', 'active_customers'], rows: [['2026-01', '2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct, col
df.filter(col("status") == "ACTIVE").groupBy("month").agg(countDistinct("customer").alias("active_customers")).show()`,
        animationHint: 'Stage 1 shuffles `(month, customer)`; Stage 2 shuffles `(month)`.',
      },
      {
        id: 'cd-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Calculate distinct `products` purchased per `customer`.',
        inputCode: `df = spark.createDataFrame([(1, 'A'), (1, 'A'), (1, 'B')], ['customer', 'product'])`,
        inputTables: [{ columns: ['customer', 'product'], rows: [['1', 'A'], ['1', 'A'], ['1', 'B']] }],
        expectedOutput: { columns: ['customer', 'distinct_products'], rows: [['1', '2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct
df.groupBy("customer").agg(countDistinct("product").alias("distinct_products")).show()`,
        animationHint: 'Partial dedup shrinks duplicate `' + "'A'" + '` map-side.',
      },
      {
        id: 'cd-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Find `(month, user)` pairs that used at least `2` distinct devices.',
        inputCode: `df = spark.createDataFrame([('2026-01', 1, 'D1'), ('2026-01', 1, 'D2'), ('2026-01', 1, 'D1')], ['month', 'user', 'device'])`,
        inputTables: [
          { columns: ['month', 'user', 'device'], rows: [['2026-01', '1', 'D1'], ['2026-01', '1', 'D2'], ['2026-01', '1', 'D1']] },
        ],
        expectedOutput: { columns: ['month', 'user', 'distinct_devices'], rows: [['2026-01', '1', '2']] },
        solutionCode: `from pyspark.sql.functions import countDistinct
df.groupBy("month", "user").agg(countDistinct("device").alias("distinct_devices")).filter("distinct_devices >= 2").show()`,
        animationHint: 'Double shuffle avoids OOM vs unbounded `size(collect_set("device"))`.',
      },
    ],
  },
  {
    id: 'fn-row-number',
    name: 'row_number',
    category: 'Window & Ranking',
    signature: 'from pyspark.sql.functions import row_number',
    sparkNote:
      'Triggers Shuffle (`partitionBy`) + `SortExec` + `WindowExec`. Filtering `rn == 1` triggers Spark **WindowTopK** optimization, pre-filtering per partition BEFORE network shuffle!',
    dagPattern: 'window',
    internalsTag: 'Window Shuffle + Sort + WindowTopK',
    questions: [
      {
        id: 'rn-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Assign `row_number` ordered by `salary` descending.',
        inputCode: `df = spark.createDataFrame([(1, 100), (2, 200)], ['id', 'salary'])`,
        inputTables: [{ columns: ['id', 'salary'], rows: [['1', '100'], ['2', '200']] }],
        expectedOutput: { columns: ['id', 'salary', 'row_number'], rows: [['2', '200', '1'], ['1', '100', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number, col
df.withColumn("row_number", row_number().over(Window.orderBy(col("salary").desc()))).show()`,
        animationHint: 'Note: global `Window.orderBy(...)` without partitionBy uses `SinglePartition`!',
      },
      {
        id: 'rn-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Assign `row_number` ordered by `date` ascending.',
        inputCode: `df = spark.createDataFrame([(1, '2026-01-02'), (2, '2026-01-01')], ['id', 'date'])`,
        inputTables: [{ columns: ['id', 'date'], rows: [['1', '2026-01-02'], ['2', '2026-01-01']] }],
        expectedOutput: {
          columns: ['id', 'date', 'row_number'],
          rows: [['2', '2026-01-01', '1'], ['1', '2026-01-02', '2']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number
df.withColumn("row_number", row_number().over(Window.orderBy("date"))).show()`,
        animationHint: 'Sorts timestamps ascending and assigns 1..N.',
      },
      {
        id: 'rn-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Assign sequential `row_number` to products by `price` descending.',
        inputCode: `df = spark.createDataFrame([('A', 10), ('B', 20)], ['product', 'price'])`,
        inputTables: [{ columns: ['product', 'price'], rows: [['A', '10'], ['B', '20']] }],
        expectedOutput: { columns: ['product', 'price', 'row_number'], rows: [['B', '20', '1'], ['A', '10', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number, col
df.withColumn("row_number", row_number().over(Window.orderBy(col("price").desc()))).show()`,
        animationHint: 'Breaks ties arbitrarily unless a secondary sort key is added.',
      },
      {
        id: 'rn-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Assign `row_number` to transactions ordered by timestamp `ts`.',
        inputCode: `df = spark.createDataFrame([(1, '10:05'), (2, '10:01')], ['id', 'ts'])`,
        inputTables: [{ columns: ['id', 'ts'], rows: [['1', '10:05'], ['2', '10:01']] }],
        expectedOutput: { columns: ['id', 'ts', 'row_number'], rows: [['2', '10:01', '1'], ['1', '10:05', '2']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number
df.withColumn("row_number", row_number().over(Window.orderBy("ts"))).show()`,
        animationHint: 'Streaming counter increments per sorted UnsafeRow.',
      },
      {
        id: 'rn-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Assign `row_number` separately within each `dept` by `salary` descending.',
        inputCode: `df = spark.createDataFrame([(1, 'IT', 100), (2, 'IT', 200), (3, 'HR', 150)], ['id', 'dept', 'salary'])`,
        inputTables: [{ columns: ['id', 'dept', 'salary'], rows: [['1', 'IT', '100'], ['2', 'IT', '200'], ['3', 'HR', '150']] }],
        expectedOutput: {
          columns: ['id', 'dept', 'salary', 'row_number'],
          rows: [['2', 'IT', '200', '1'], ['1', 'IT', '100', '2'], ['3', 'HR', '150', '1']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number, col
w = Window.partitionBy("dept").orderBy(col("salary").desc())
df.withColumn("row_number", row_number().over(w)).show()`,
        animationHint: '`partitionBy("dept")` scales across Cluster cores cleanly without SinglePartition bottleneck!',
      },
      {
        id: 'rn-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Keep ONLY the latest record for each `customer` ordered by `updated_at` descending.',
        inputCode: `df = spark.createDataFrame([(1, '2026-01-01', 'A'), (1, '2026-01-03', 'B'), (2, '2026-01-02', 'C')], ['customer', 'updated_at', 'value'])`,
        inputTables: [
          {
            columns: ['customer', 'updated_at', 'value'],
            rows: [['1', '2026-01-01', 'A'], ['1', '2026-01-03', 'B'], ['2', '2026-01-02', 'C']],
          },
        ],
        expectedOutput: {
          columns: ['customer', 'updated_at', 'value'],
          rows: [['1', '2026-01-03', 'B'], ['2', '2026-01-02', 'C']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number, col
w = Window.partitionBy("customer").orderBy(col("updated_at").desc())
df.withColumn("rn", row_number().over(w)).filter("rn == 1").drop("rn").show()`,
        animationHint: 'WindowTopK pre-filters top-1 per partition inside Stage 0 before Shuffle!',
      },
      {
        id: 'rn-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Find the first transaction for each `customer` ordered by `ts`.',
        inputCode: `df = spark.createDataFrame([(1, '10:02'), (1, '10:01'), (2, '11:00')], ['customer', 'ts'])`,
        inputTables: [{ columns: ['customer', 'ts'], rows: [['1', '10:02'], ['1', '10:01'], ['2', '11:00']] }],
        expectedOutput: { columns: ['customer', 'ts'], rows: [['1', '10:01'], ['2', '11:00']] },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number
w = Window.partitionBy("customer").orderBy("ts")
df.withColumn("rn", row_number().over(w)).filter("rn == 1").drop("rn").show()`,
        animationHint: 'Keeps earliest timestamp cleanly with deterministic window sort.',
      },
      {
        id: 'rn-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Deduplicate CDC events per `key`: keep latest `updated_at`, breaking timestamp ties with highest `seq`.',
        inputCode: `df = spark.createDataFrame([
    ('A', '2026-01-01', 1, 'old'),
    ('A', '2026-01-02', 1, 'new1'),
    ('A', '2026-01-02', 2, 'new2'),
], ['key', 'updated_at', 'seq', 'value'])`,
        inputTables: [
          {
            columns: ['key', 'updated_at', 'seq', 'value'],
            rows: [['A', '2026-01-01', '1', 'old'], ['A', '2026-01-02', '1', 'new1'], ['A', '2026-01-02', '2', 'new2']],
          },
        ],
        expectedOutput: {
          columns: ['key', 'updated_at', 'seq', 'value'],
          rows: [['A', '2026-01-02', '2', 'new2']],
        },
        solutionCode: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number, col
w = Window.partitionBy("key").orderBy(col("updated_at").desc(), col("seq").desc())
df.withColumn("rn", row_number().over(w)).filter("rn == 1").drop("rn").show()`,
        animationHint: 'Secondary `seq DESC` key guarantees 100% deterministic CDC winner on tied timestamps!',
      },
    ],
  },
];
