import { SqlFunctionModule } from '../types/sqlBank';

export const SQL_BANK_PART_1: SqlFunctionModule[] = [
  {
    id: 'fn-col',
    name: 'col',
    category: 'Columns & Conditions',
    signature: 'from pyspark.sql.functions import col',
    sparkNote:
      'Compiles symbolically into `UnresolvedAttribute` -> `AttributeReference`. Evaluates inside fused `WholeStageCodegen *(1)` zero-allocation JVM loops with zero network Shuffle.',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · WholeStageCodegen *(1)',
    questions: [
      {
        id: 'col-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Select the `name` column from the DataFrame.',
        inputCode: `df = spark.createDataFrame([
    ('Alice', 30),
    ('Bob', 25),
], ['name', 'age'])`,
        inputTables: [{ columns: ['name', 'age'], rows: [['Alice', '30'], ['Bob', '25']] }],
        expectedOutput: { columns: ['name'], rows: [['Alice'], ['Bob']] },
        solutionCode: `from pyspark.sql.functions import col
df.select(col("name")).show()`,
        animationHint: 'ColumnPruning reads only `name` column slot from Tungsten UnsafeRow.',
      },
      {
        id: 'col-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Filter employees whose salary is greater than `50000` using `col()`.',
        inputCode: `df = spark.createDataFrame([
    (1, 60000),
    (2, 45000),
], ['id', 'salary'])`,
        inputTables: [{ columns: ['id', 'salary'], rows: [['1', '60000'], ['2', '45000']] }],
        expectedOutput: { columns: ['id', 'salary'], rows: [['1', '60000']] },
        solutionCode: `from pyspark.sql.functions import col
df.filter(col("salary") > 50000).show()`,
        animationHint: 'Predicate `salary > 50000` pushes down to Parquet RowGroups and drops row 2 locally.',
      },
      {
        id: 'col-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Select `id` and `salary` from the DataFrame using column expressions.',
        inputCode: `df = spark.createDataFrame([
    (1, 70000, 'IT'),
], ['id', 'salary', 'dept'])`,
        inputTables: [{ columns: ['id', 'salary', 'dept'], rows: [['1', '70000', 'IT']] }],
        expectedOutput: { columns: ['id', 'salary'], rows: [['1', '70000']] },
        solutionCode: `from pyspark.sql.functions import col
df.select(col("id"), col("salary")).show()`,
        animationHint: 'Catalyst drops `dept` during static Projection pruning.',
      },
      {
        id: 'col-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Create `annual_salary` as `salary * 12` using `col()`.',
        inputCode: `df = spark.createDataFrame([
    (1, 5000),
    (2, 7000),
], ['id', 'salary'])`,
        inputTables: [{ columns: ['id', 'salary'], rows: [['1', '5000'], ['2', '7000']] }],
        expectedOutput: {
          columns: ['id', 'salary', 'annual_salary'],
          rows: [['1', '5000', '60000'], ['2', '7000', '84000']],
        },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("annual_salary", col("salary") * 12).show()`,
        animationHint: 'Arithmetic `salary * 12` runs directly inside primitive CPU registers.',
      },
      {
        id: 'col-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Filter rows where `status` is `ACTIVE` using `col()`.',
        inputCode: `df = spark.createDataFrame([
    (1, 'ACTIVE'),
    (2, 'INACTIVE'),
], ['id', 'status'])`,
        inputTables: [{ columns: ['id', 'status'], rows: [['1', 'ACTIVE'], ['2', 'INACTIVE']] }],
        expectedOutput: { columns: ['id', 'status'], rows: [['1', 'ACTIVE']] },
        solutionCode: `from pyspark.sql.functions import col
df.filter(col("status") == "ACTIVE").show()`,
        animationHint: '`EqualTo(status, ACTIVE)` compiles into `UTF8String` byte equality inside `*(1)`.',
      },
      {
        id: 'col-m1',
        difficulty: 'Medium',
        number: 1,
        prompt:
          'After joining `customer_df` and `order_df` on `customer_id`, select `customer_id` from `customer_df` and `amount` from `order_df` without ambiguous-column errors.',
        inputCode: `customer_df = spark.createDataFrame([
    (1, 'A'),
    (2, 'B'),
], ['customer_id', 'name'])
order_df = spark.createDataFrame([
    (1, 100),
    (2, 200),
], ['customer_id', 'amount'])`,
        inputTables: [
          { name: 'customer_df', columns: ['customer_id', 'name'], rows: [['1', 'A'], ['2', 'B']] },
          { name: 'order_df', columns: ['customer_id', 'amount'], rows: [['1', '100'], ['2', '200']] },
        ],
        expectedOutput: { columns: ['customer_id', 'amount'], rows: [['1', '100'], ['2', '200']] },
        solutionCode: `from pyspark.sql.functions import col
c = customer_df.alias("c")
o = order_df.alias("o")
c.join(o, col("c.customer_id") == col("o.customer_id")).select(col("c.customer_id"), col("o.amount")).show()`,
        animationHint: 'Aliased `col("c.customer_id")` binds exact ExprId eliminating AnalysisException.',
      },
      {
        id: 'col-m2',
        difficulty: 'Medium',
        number: 2,
        prompt:
          'Create `net_amount` as `amount - discount` and retain only orders with `net_amount` greater than `100`.',
        inputCode: `df = spark.createDataFrame([
    (1, 150, 20),
    (2, 90, 5),
], ['id', 'amount', 'discount'])`,
        inputTables: [
          { columns: ['id', 'amount', 'discount'], rows: [['1', '150', '20'], ['2', '90', '5']] },
        ],
        expectedOutput: {
          columns: ['id', 'amount', 'discount', 'net_amount'],
          rows: [['1', '150', '20', '130']],
        },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("net_amount", col("amount") - col("discount")).filter(col("net_amount") > 100).show()`,
        animationHint: 'Catalyst pushes filter `(amount - discount) > 100` directly into the scan.',
      },
      {
        id: 'col-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'A 2-TB transaction table has 200 columns. Project ONLY `customer_id`, `transaction_date`, `amount`, and `currency` using `col()` before downstream joins.',
        inputCode: `df = spark.createDataFrame([
    (1, '2026-01-01', 100, 'USD', 'x'),
], ['customer_id', 'transaction_date', 'amount', 'currency', 'unused'])`,
        inputTables: [
          {
            columns: ['customer_id', 'transaction_date', 'amount', 'currency', 'unused'],
            rows: [['1', '2026-01-01', '100', 'USD', 'x']],
          },
        ],
        expectedOutput: {
          columns: ['customer_id', 'transaction_date', 'amount', 'currency'],
          rows: [['1', '2026-01-01', '100', 'USD']],
        },
        solutionCode: `from pyspark.sql.functions import col
projected = df.select(col("customer_id"), col("transaction_date"), col("amount"), col("currency"))
projected.show()`,
        animationHint: 'ColumnPruning skips reading 196 Parquet column chunks -> cuts shuffle bytes >95%!',
      },
    ],
  },
  {
    id: 'fn-lit',
    name: 'lit',
    category: 'Columns & Conditions',
    signature: 'from pyspark.sql.functions import lit',
    sparkNote:
      'Injects compile-time constant `Literal(value, DataType)` stored ONCE inside task bytecode cleanly with zero heap duplication per row.',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Constant Literal Folding',
    questions: [
      {
        id: 'lit-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Add a constant `source_system` column with value `CRM`.',
        inputCode: `df = spark.createDataFrame([(1,), (2,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1'], ['2']] }],
        expectedOutput: {
          columns: ['id', 'source_system'],
          rows: [['1', 'CRM'], ['2', 'CRM']],
        },
        solutionCode: `from pyspark.sql.functions import lit
df.withColumn("source_system", lit("CRM")).show()`,
        animationHint: '`Literal("CRM")` stamps UTF8String constant cleanly onto every projected row.',
      },
      {
        id: 'lit-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Add a constant `batch_id` column with value `101`.',
        inputCode: `df = spark.createDataFrame([(1,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1']] }],
        expectedOutput: { columns: ['id', 'batch_id'], rows: [['1', '101']] },
        solutionCode: `from pyspark.sql.functions import lit
df.withColumn("batch_id", lit(101)).show()`,
        animationHint: 'Integer literal compiled inline as Java constant primitive.',
      },
      {
        id: 'lit-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Add an `is_valid` column containing `true` for every row.',
        inputCode: `df = spark.createDataFrame([(1,), (2,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1'], ['2']] }],
        expectedOutput: {
          columns: ['id', 'is_valid'],
          rows: [['1', 'true'], ['2', 'true']],
        },
        solutionCode: `from pyspark.sql.functions import lit
df.withColumn("is_valid", lit(True)).show()`,
        animationHint: 'Boolean literal takes 1 bit/byte inside Tungsten output schema.',
      },
      {
        id: 'lit-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Add a `region` column containing `APAC`.',
        inputCode: `df = spark.createDataFrame([(1,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1']] }],
        expectedOutput: { columns: ['id', 'region'], rows: [['1', 'APAC']] },
        solutionCode: `from pyspark.sql.functions import lit
df.withColumn("region", lit("APAC")).show()`,
        animationHint: 'Zero Python worker serialization — stamped in JVM.',
      },
      {
        id: 'lit-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Add a `retry_count` column initialized to `0`.',
        inputCode: `df = spark.createDataFrame([(1,), (2,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1'], ['2']] }],
        expectedOutput: {
          columns: ['id', 'retry_count'],
          rows: [['1', '0'], ['2', '0']],
        },
        solutionCode: `from pyspark.sql.functions import lit
df.withColumn("retry_count", lit(0)).show()`,
        animationHint: 'Zero allocation constant 0.',
      },
      {
        id: 'lit-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: "Runtime config supplies `source_system='PAYMENTS'`. Add it cleanly using `lit()`.",
        inputCode: `df = spark.createDataFrame([(1,), (2,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1'], ['2']] }],
        expectedOutput: {
          columns: ['id', 'source_system'],
          rows: [['1', 'PAYMENTS'], ['2', 'PAYMENTS']],
        },
        solutionCode: `from pyspark.sql.functions import lit
source_system = "PAYMENTS"
df.withColumn("source_system", lit(source_system)).show()`,
        animationHint: 'Python parameter evaluated once on Driver -> embedded as JVM `Literal`.',
      },
      {
        id: 'lit-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Add an `ingestion_date` column using a supplied run date of `2026-09-24`.',
        inputCode: `df = spark.createDataFrame([(1,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['1']] }],
        expectedOutput: { columns: ['id', 'ingestion_date'], rows: [['1', '2026-09-24']] },
        solutionCode: `from pyspark.sql.functions import lit
df.withColumn("ingestion_date", lit("2026-09-24")).show()`,
        animationHint: 'Use `lit("2026-09-24").cast("date")` or `to_date(lit(...))` for DateType storage.',
      },
      {
        id: 'lit-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'A reusable ETL function receives `batch_id` (`9001`) and `source_system` (`"CRM"`) as parameters. Add both safely using Spark expressions in a single projection.',
        inputCode: `df = spark.createDataFrame([(10,), (20,)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['10'], ['20']] }],
        expectedOutput: {
          columns: ['id', 'batch_id', 'source_system'],
          rows: [['10', '9001', 'CRM'], ['20', '9001', 'CRM']],
        },
        solutionCode: `from pyspark.sql.functions import lit
def stamp_audit(df, batch_id: int, source_system: str):
    return df.withColumns({"batch_id": lit(batch_id), "source_system": lit(source_system)})
stamp_audit(df, 9001, "CRM").show()`,
        animationHint: 'Uses `withColumns` + `lit` so Catalyst fuses both constants into 1 Project node.',
      },
    ],
  },
  {
    id: 'fn-when',
    name: 'when',
    category: 'Columns & Conditions',
    signature: 'from pyspark.sql.functions import when',
    sparkNote:
      'Compiles conditional trees into `CaseWhen` Java bytecode `if / else if / else`. Evaluated lazily on Tungsten primitives with short-circuit execution.',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · CaseWhen Jump Tree',
    questions: [
      {
        id: 'when-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Create `grade`: `Pass` when `score >= 70`, otherwise `Fail`.',
        inputCode: `df = spark.createDataFrame([('A', 85), ('B', 60)], ['student', 'score'])`,
        inputTables: [{ columns: ['student', 'score'], rows: [['A', '85'], ['B', '60']] }],
        expectedOutput: {
          columns: ['student', 'score', 'grade'],
          rows: [['A', '85', 'Pass'], ['B', '60', 'Fail']],
        },
        solutionCode: `from pyspark.sql.functions import when, col
df.withColumn("grade", when(col("score") >= 70, "Pass").otherwise("Fail")).show()`,
        animationHint: '`CaseWhen` branches in JVM CPU registers with zero Python callbacks.',
      },
      {
        id: 'when-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Create `salary_band`: `High` when `salary >= 100000`, otherwise `Low`.',
        inputCode: `df = spark.createDataFrame([(1, 120000), (2, 80000)], ['id', 'salary'])`,
        inputTables: [{ columns: ['id', 'salary'], rows: [['1', '120000'], ['2', '80000']] }],
        expectedOutput: {
          columns: ['id', 'salary', 'salary_band'],
          rows: [['1', '120000', 'High'], ['2', '80000', 'Low']],
        },
        solutionCode: `from pyspark.sql.functions import when, col
df.withColumn("salary_band", when(col("salary") >= 100000, "High").otherwise("Low")).show()`,
        animationHint: 'Short-circuit primitive integer comparison per UnsafeRow.',
      },
      {
        id: 'when-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: "Create `status_label`: `Active` when `status == 'A'`, otherwise `Inactive`.",
        inputCode: `df = spark.createDataFrame([(1, 'A'), (2, 'I')], ['id', 'status'])`,
        inputTables: [{ columns: ['id', 'status'], rows: [['1', 'A'], ['2', 'I']] }],
        expectedOutput: {
          columns: ['id', 'status', 'status_label'],
          rows: [['1', 'A', 'Active'], ['2', 'I', 'Inactive']],
        },
        solutionCode: `from pyspark.sql.functions import when, col
df.withColumn("status_label", when(col("status") == "A", "Active").otherwise("Inactive")).show()`,
        animationHint: 'Evaluates UTF8String match cleanly without string object boxing.',
      },
      {
        id: 'when-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Create `adult_flag`: `Adult` when `age >= 18`, otherwise `Minor`.',
        inputCode: `df = spark.createDataFrame([('A', 20), ('B', 16)], ['name', 'age'])`,
        inputTables: [{ columns: ['name', 'age'], rows: [['A', '20'], ['B', '16']] }],
        expectedOutput: {
          columns: ['name', 'age', 'adult_flag'],
          rows: [['A', '20', 'Adult'], ['B', '16', 'Minor']],
        },
        solutionCode: `from pyspark.sql.functions import when, col
df.withColumn("adult_flag", when(col("age") >= 18, "Adult").otherwise("Minor")).show()`,
        animationHint: 'Single compare-branch instruction per row.',
      },
      {
        id: 'when-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Create `amount_type`: `Positive` (`> 0`), `Zero` (`== 0`), `Negative` otherwise.',
        inputCode: `df = spark.createDataFrame([(1, 10), (2, 0), (3, -5)], ['id', 'amount'])`,
        inputTables: [{ columns: ['id', 'amount'], rows: [['1', '10'], ['2', '0'], ['3', '-5']] }],
        expectedOutput: {
          columns: ['id', 'amount', 'amount_type'],
          rows: [['1', '10', 'Positive'], ['2', '0', 'Zero'], ['3', '-5', 'Negative']],
        },
        solutionCode: `from pyspark.sql.functions import when, col
df.withColumn(
    "amount_type",
    when(col("amount") > 0, "Positive").when(col("amount") == 0, "Zero").otherwise("Negative")
).show()`,
        animationHint: 'Evaluates branches top-to-bottom and returns first true condition.',
      },
      {
        id: 'when-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Categorize `temperature` as `Hot` (`>= 30`), `Warm` (`>= 20`), or `Cold` otherwise.',
        inputCode: `df = spark.createDataFrame([('A', 32), ('B', 25), ('C', 18)], ['city', 'temperature'])`,
        inputTables: [{ columns: ['city', 'temperature'], rows: [['A', '32'], ['B', '25'], ['C', '18']] }],
        expectedOutput: {
          columns: ['city', 'temperature', 'category'],
          rows: [['A', '32', 'Hot'], ['B', '25', 'Warm'], ['C', '18', 'Cold']],
        },
        solutionCode: `from pyspark.sql.functions import when, col
df.withColumn(
    "category",
    when(col("temperature") >= 30, "Hot").when(col("temperature") >= 20, "Warm").otherwise("Cold")
).show()`,
        animationHint: 'Notice ordering matters: check `>= 30` BEFORE `>= 20`!',
      },
      {
        id: 'when-m2',
        difficulty: 'Medium',
        number: 2,
        prompt:
          'Create `risk_level`: `High` (`>=10000`), `Medium` (`>=5000`), `Low` otherwise, and `Unknown` when `amount` is null.',
        inputCode: `df = spark.createDataFrame([(1, 12000), (2, 7000), (3, 1000), (4, None)], ['id', 'amount'])`,
        inputTables: [
          { columns: ['id', 'amount'], rows: [['1', '12000'], ['2', '7000'], ['3', '1000'], ['4', 'NULL']] },
        ],
        expectedOutput: {
          columns: ['id', 'amount', 'risk_level'],
          rows: [['1', '12000', 'High'], ['2', '7000', 'Medium'], ['3', '1000', 'Low'], ['4', 'NULL', 'Unknown']],
        },
        solutionCode: `from pyspark.sql.functions import when, col
df.withColumn(
    "risk_level",
    when(col("amount").isNull(), "Unknown")
    .when(col("amount") >= 10000, "High")
    .when(col("amount") >= 5000, "Medium")
    .otherwise("Low")
).show()`,
        animationHint: 'ALWAYS check `.isNull()` FIRST! Otherwise `.otherwise("Low")` traps NULLs.',
      },
      {
        id: 'when-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Classify `delivery_status` as `Pending` (`delivery_date` is null), `Late` (`delivery_date >= order_date + 7 days`), otherwise `On-time`.',
        inputCode: `df = spark.createDataFrame([
    (1, '2026-01-01', '2026-01-05'),
    (2, '2026-01-01', '2026-01-10'),
    (3, '2026-01-01', None),
], ['order_id', 'order_date', 'delivery_date'])`,
        inputTables: [
          {
            columns: ['order_id', 'order_date', 'delivery_date'],
            rows: [
              ['1', '2026-01-01', '2026-01-05'],
              ['2', '2026-01-01', '2026-01-10'],
              ['3', '2026-01-01', 'NULL'],
            ],
          },
        ],
        expectedOutput: {
          columns: ['order_id', 'order_date', 'delivery_date', 'delivery_status'],
          rows: [
            ['1', '2026-01-01', '2026-01-05', 'On-time'],
            ['2', '2026-01-01', '2026-01-10', 'Late'],
            ['3', '2026-01-01', 'NULL', 'Pending'],
          ],
        },
        solutionCode: `from pyspark.sql.functions import when, col, to_date, date_add
o_dt, d_dt = to_date(col("order_date")), to_date(col("delivery_date"))
df.withColumn(
    "delivery_status",
    when(d_dt.isNull(), "Pending").when(d_dt >= date_add(o_dt, 7), "Late").otherwise("On-time")
).show()`,
        animationHint: 'Parses dates cleanly to 4-byte epoch integers before evaluating SLA condition.',
      },
    ],
  },
  {
    id: 'fn-coalesce',
    name: 'coalesce (SQL function)',
    category: 'Columns & Conditions',
    signature: 'from pyspark.sql.functions import coalesce',
    sparkNote:
      'SQL `coalesce(c1, c2, ...)` checks `NullBitSet` flags bit-by-bit in Tungsten leaving memory completely untouched (`vs` `df.coalesce(n)` which merges partitions!).',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · 1-Bit NullBitSet Check',
    questions: [
      {
        id: 'coa-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Select first non-null phone from `primary_phone` and `secondary_phone`.',
        inputCode: `df = spark.createDataFrame([(1, '111', '222'), (2, None, '333')], ['id', 'primary_phone', 'secondary_phone'])`,
        inputTables: [
          { columns: ['id', 'primary_phone', 'secondary_phone'], rows: [['1', '111', '222'], ['2', 'NULL', '333']] },
        ],
        expectedOutput: { columns: ['id', 'phone'], rows: [['1', '111'], ['2', '333']] },
        solutionCode: `from pyspark.sql.functions import coalesce, col
df.select("id", coalesce(col("primary_phone"), col("secondary_phone")).alias("phone")).show()`,
        animationHint: 'Short-circuits cleanly at index 0 when `NullBitSet` bit == 0.',
      },
      {
        id: 'coa-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: "Replace null `city` with `'UNKNOWN'`.",
        inputCode: `df = spark.createDataFrame([(1, 'Delhi'), (2, None)], ['id', 'city'])`,
        inputTables: [{ columns: ['id', 'city'], rows: [['1', 'Delhi'], ['2', 'NULL']] }],
        expectedOutput: { columns: ['id', 'city_final'], rows: [['1', 'Delhi'], ['2', 'UNKNOWN']] },
        solutionCode: `from pyspark.sql.functions import coalesce, col, lit
df.select("id", coalesce(col("city"), lit("UNKNOWN")).alias("city_final")).show()`,
        animationHint: 'Fallback `lit("UNKNOWN")` replaces NULL in-register.',
      },
      {
        id: 'coa-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Select the first non-null email from `email1` and `email2`.',
        inputCode: `df = spark.createDataFrame([(1, None, 'a@x.com')], ['id', 'email1', 'email2'])`,
        inputTables: [{ columns: ['id', 'email1', 'email2'], rows: [['1', 'NULL', 'a@x.com']] }],
        expectedOutput: { columns: ['id', 'email'], rows: [['1', 'a@x.com']] },
        solutionCode: `from pyspark.sql.functions import coalesce, col
df.select("id", coalesce(col("email1"), col("email2")).alias("email")).show()`,
        animationHint: 'Reads second slot only when first NullBit == 1.',
      },
      {
        id: 'coa-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Select the first non-null address from `home_address` and `office_address`.',
        inputCode: `df = spark.createDataFrame([(1, 'H', 'O')], ['id', 'home_address', 'office_address'])`,
        inputTables: [{ columns: ['id', 'home_address', 'office_address'], rows: [['1', 'H', 'O']] }],
        expectedOutput: { columns: ['id', 'address'], rows: [['1', 'H']] },
        solutionCode: `from pyspark.sql.functions import coalesce, col
df.select("id", coalesce(col("home_address"), col("office_address")).alias("address")).show()`,
        animationHint: 'Returns `H` immediately without inspecting `office_address`.',
      },
      {
        id: 'coa-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Replace a null `discount` with `0`.',
        inputCode: `df = spark.createDataFrame([(1, 10), (2, None)], ['id', 'discount'])`,
        inputTables: [{ columns: ['id', 'discount'], rows: [['1', '10'], ['2', 'NULL']] }],
        expectedOutput: { columns: ['id', 'discount_final'], rows: [['1', '10'], ['2', '0']] },
        solutionCode: `from pyspark.sql.functions import coalesce, col, lit
df.select("id", coalesce(col("discount"), lit(0)).alias("discount_final")).show()`,
        animationHint: 'Prevents `amount - NULL = NULL` arithmetic traps!',
      },
      {
        id: 'coa-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Choose the first non-null `customer_name` from `crm_name`, `billing_name`, `legacy_name`.',
        inputCode: `df = spark.createDataFrame([(1, None, 'Alice', 'A'), (2, None, None, 'Bob')], ['id', 'crm_name', 'billing_name', 'legacy_name'])`,
        inputTables: [
          {
            columns: ['id', 'crm_name', 'billing_name', 'legacy_name'],
            rows: [['1', 'NULL', 'Alice', 'A'], ['2', 'NULL', 'NULL', 'Bob']],
          },
        ],
        expectedOutput: { columns: ['id', 'customer_name'], rows: [['1', 'Alice'], ['2', 'Bob']] },
        solutionCode: `from pyspark.sql.functions import coalesce, col
df.select("id", coalesce(col("crm_name"), col("billing_name"), col("legacy_name")).alias("customer_name")).show()`,
        animationHint: 'Scans fallback chain left to right cleanly.',
      },
      {
        id: 'coa-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Calculate `net_amount` using `amount` and nullable `discount`, treating null discount as `0`.',
        inputCode: `df = spark.createDataFrame([(1, 100, 10), (2, 100, None)], ['id', 'amount', 'discount'])`,
        inputTables: [{ columns: ['id', 'amount', 'discount'], rows: [['1', '100', '10'], ['2', '100', 'NULL']] }],
        expectedOutput: { columns: ['id', 'net_amount'], rows: [['1', '90'], ['2', '100']] },
        solutionCode: `from pyspark.sql.functions import coalesce, col, lit
df.select("id", (col("amount") - coalesce(col("discount"), lit(0))).alias("net_amount")).show()`,
        animationHint: 'Guards subtraction against SQL 3-valued NULL propagation.',
      },
      {
        id: 'coa-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Return first non-null value across `s1..s5` and also compute `all_missing = true` when every source is null.',
        inputCode: `df = spark.createDataFrame([
    (1, 'A', 'B', None, None, None),
    (2, None, None, None, None, None),
], ['id', 's1', 's2', 's3', 's4', 's5'])`,
        inputTables: [
          {
            columns: ['id', 's1', 's2', 's3', 's4', 's5'],
            rows: [['1', 'A', 'B', 'NULL', 'NULL', 'NULL'], ['2', 'NULL', 'NULL', 'NULL', 'NULL', 'NULL']],
          },
        ],
        expectedOutput: {
          columns: ['id', 'value', 'all_missing'],
          rows: [['1', 'A', 'false'], ['2', 'NULL', 'true']],
        },
        solutionCode: `from pyspark.sql.functions import coalesce, col
merged = coalesce(col("s1"), col("s2"), col("s3"), col("s4"), col("s5"))
df.select("id", merged.alias("value"), merged.isNull().alias("all_missing")).show()`,
        animationHint: 'Evaluates `coalesce(s1..s5)` once and derives `isNull()` cleanly inside `*(1)`.',
      },
    ],
  },
  {
    id: 'fn-concat',
    name: 'concat',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import concat',
    sparkNote:
      'Concatenates UTF8String byte slices directly inside Tungsten buffer. CRITICAL TRAP: ONE `NULL` argument turns the entire output `NULL` unless guarded with `coalesce(col, lit(""))`!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · UTF8String Concat (Null Propagates!)',
    questions: [
      {
        id: 'con-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Create `full_name` by concatenating `first_name` and `last_name` with a space.',
        inputCode: `df = spark.createDataFrame([('John', 'Doe')], ['first_name', 'last_name'])`,
        inputTables: [{ columns: ['first_name', 'last_name'], rows: [['John', 'Doe']] }],
        expectedOutput: { columns: ['full_name'], rows: [['John Doe']] },
        solutionCode: `from pyspark.sql.functions import concat, col, lit
df.select(concat(col("first_name"), lit(" "), col("last_name")).alias("full_name")).show()`,
        animationHint: 'Copies raw UTF-8 byte lengths sequentially into variable-length UnsafeRow slice.',
      },
      {
        id: 'con-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Concatenate `country_code` and `phone` to create `phone_key`.',
        inputCode: `df = spark.createDataFrame([('+91', '98765')], ['country_code', 'phone'])`,
        inputTables: [{ columns: ['country_code', 'phone'], rows: [['+91', '98765']] }],
        expectedOutput: { columns: ['phone_key'], rows: [['+9198765']] },
        solutionCode: `from pyspark.sql.functions import concat, col
df.select(concat(col("country_code"), col("phone")).alias("phone_key")).show()`,
        animationHint: 'Zero separator literal needed for direct adjacent join.',
      },
      {
        id: 'con-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Create an `order_key` from `customer_id` and `order_id`.',
        inputCode: `df = spark.createDataFrame([('C1', 'O10')], ['customer_id', 'order_id'])`,
        inputTables: [{ columns: ['customer_id', 'order_id'], rows: [['C1', 'O10']] }],
        expectedOutput: { columns: ['order_key'], rows: [['C1O10']] },
        solutionCode: `from pyspark.sql.functions import concat, col
df.select(concat(col("customer_id"), col("order_id")).alias("order_key")).show()`,
        animationHint: 'Compiles purely off-heap via `UTF8String.concat`.',
      },
      {
        id: 'con-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Concatenate `first_name` and `last_name` without a separator.',
        inputCode: `df = spark.createDataFrame([('A', 'B')], ['first_name', 'last_name'])`,
        inputTables: [{ columns: ['first_name', 'last_name'], rows: [['A', 'B']] }],
        expectedOutput: { columns: ['name'], rows: [['AB']] },
        solutionCode: `from pyspark.sql.functions import concat, col
df.select(concat(col("first_name"), col("last_name")).alias("name")).show()`,
        animationHint: 'Allocates single summed byte buffer length.',
      },
      {
        id: 'con-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Create a string from `product` and `version`.',
        inputCode: `df = spark.createDataFrame([('Spark', '3')], ['product', 'version'])`,
        inputTables: [{ columns: ['product', 'version'], rows: [['Spark', '3']] }],
        expectedOutput: { columns: ['label'], rows: [['Spark3']] },
        solutionCode: `from pyspark.sql.functions import concat, col
df.select(concat(col("product"), col("version")).alias("label")).show()`,
        animationHint: 'Integers auto-cast to UTF8String when mixed cleanly.',
      },
      {
        id: 'con-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Create a `customer_key` by concatenating `region`, `customer_id`, and `account_type`.',
        inputCode: `df = spark.createDataFrame([('IN', '101', 'SAV')], ['region', 'customer_id', 'account_type'])`,
        inputTables: [{ columns: ['region', 'customer_id', 'account_type'], rows: [['IN', '101', 'SAV']] }],
        expectedOutput: { columns: ['customer_key'], rows: [['IN101SAV']] },
        solutionCode: `from pyspark.sql.functions import concat, col
df.select(concat(col("region"), col("customer_id"), col("account_type")).alias("customer_key")).show()`,
        animationHint: 'Deterministic key concatenation in single pass.',
      },
      {
        id: 'con-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Create composite `txn_key` from `merchant_id`, `terminal_id`, and `transaction_id`.',
        inputCode: `df = spark.createDataFrame([('M1', 'T2', 'TX9')], ['merchant_id', 'terminal_id', 'transaction_id'])`,
        inputTables: [
          { columns: ['merchant_id', 'terminal_id', 'transaction_id'], rows: [['M1', 'T2', 'TX9']] },
        ],
        expectedOutput: { columns: ['txn_key'], rows: [['M1T2TX9']] },
        solutionCode: `from pyspark.sql.functions import concat, col
df.select(concat(col("merchant_id"), col("terminal_id"), col("transaction_id")).alias("txn_key")).show()`,
        animationHint: 'Evaluated inside WholeStageCodegen *(1).',
      },
      {
        id: 'con-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Build `business_key` from `country`, `customer_id`, and nullable `account_id` (treat NULL as empty string while preserving original columns).',
        inputCode: `df = spark.createDataFrame([('IN', 'C1', None), ('US', 'C2', 'A2')], ['country', 'customer_id', 'account_id'])`,
        inputTables: [
          {
            columns: ['country', 'customer_id', 'account_id'],
            rows: [['IN', 'C1', 'NULL'], ['US', 'C2', 'A2']],
          },
        ],
        expectedOutput: {
          columns: ['country', 'customer_id', 'account_id', 'business_key'],
          rows: [['IN', 'C1', 'NULL', 'INC1'], ['US', 'C2', 'A2', 'USC2A2']],
        },
        solutionCode: `from pyspark.sql.functions import concat, coalesce, col, lit
df.withColumn("business_key", concat(col("country"), col("customer_id"), coalesce(col("account_id"), lit("")))).show()`,
        animationHint: 'Without `coalesce(account_id, lit(""))`, row 1 would return NULL!',
      },
    ],
  },
  {
    id: 'fn-concat-ws',
    name: 'concat_ws',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import concat_ws',
    sparkNote:
      'Null-safe separated join (`UTF8String.concatWs`): automatically SKIPS NULL columns AND avoids trailing double separators — far safer than `concat()` for production keys!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Null-Skipping Joiner',
    questions: [
      {
        id: 'cws-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Create `full_name` using `first_name` and `last_name` with a space separator.',
        inputCode: `df = spark.createDataFrame([('John', 'Doe')], ['first_name', 'last_name'])`,
        inputTables: [{ columns: ['first_name', 'last_name'], rows: [['John', 'Doe']] }],
        expectedOutput: { columns: ['full_name'], rows: [['John Doe']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws(" ", col("first_name"), col("last_name")).alias("full_name")).show()`,
        animationHint: '`concatWs` injects delimiter only between surviving non-null values.',
      },
      {
        id: 'cws-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Create comma-separated `tags` from `tag1`, `tag2`, and `tag3`.',
        inputCode: `df = spark.createDataFrame([('A', 'B', 'C')], ['tag1', 'tag2', 'tag3'])`,
        inputTables: [{ columns: ['tag1', 'tag2', 'tag3'], rows: [['A', 'B', 'C']] }],
        expectedOutput: { columns: ['tags'], rows: [['A,B,C']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws(",", col("tag1"), col("tag2"), col("tag3")).alias("tags")).show()`,
        animationHint: 'Single pass byte buffer copy.',
      },
      {
        id: 'cws-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: "Create `path` from `country`, `state`, and `city` using `'/'`.",
        inputCode: `df = spark.createDataFrame([('IN', 'MP', 'Indore')], ['country', 'state', 'city'])`,
        inputTables: [{ columns: ['country', 'state', 'city'], rows: [['IN', 'MP', 'Indore']] }],
        expectedOutput: { columns: ['path'], rows: [['IN/MP/Indore']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws("/", col("country"), col("state"), col("city")).alias("path")).show()`,
        animationHint: 'Handles slash path joins cleanly in binary RAM.',
      },
      {
        id: 'cws-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Create a pipe-separated composite `key` from `a`, `b`, and `c`.',
        inputCode: `df = spark.createDataFrame([('X', 'Y', 'Z')], ['a', 'b', 'c'])`,
        inputTables: [{ columns: ['a', 'b', 'c'], rows: [['X', 'Y', 'Z']] }],
        expectedOutput: { columns: ['key'], rows: [['X|Y|Z']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws("|", col("a"), col("b"), col("c")).alias("key")).show()`,
        animationHint: 'Safely embeds pipe delimiter cleanly.',
      },
      {
        id: 'cws-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Concatenate nullable `first`, `middle`, `last` name components with space separator.',
        inputCode: `df = spark.createDataFrame([('John', None, 'Doe')], ['first', 'middle', 'last'])`,
        inputTables: [{ columns: ['first', 'middle', 'last'], rows: [['John', 'NULL', 'Doe']] }],
        expectedOutput: { columns: ['name'], rows: [['John Doe']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws(" ", col("first"), col("middle"), col("last")).alias("name")).show()`,
        animationHint: 'Skips NULL `middle` completely without creating `"John  Doe"`!',
      },
      {
        id: 'cws-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Create searchable `address` string from `address_line1`, `city`, `country`, ignoring nulls.',
        inputCode: `df = spark.createDataFrame([('10 Main', 'Delhi', None)], ['address_line1', 'city', 'country'])`,
        inputTables: [{ columns: ['address_line1', 'city', 'country'], rows: [['10 Main', 'Delhi', 'NULL']] }],
        expectedOutput: { columns: ['address'], rows: [['10 Main Delhi']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws(" ", col("address_line1"), col("city"), col("country")).alias("address")).show()`,
        animationHint: 'Omits trailing NULL separator cleanly.',
      },
      {
        id: 'cws-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: "Create `account_key` from `region`, `branch`, `account_id` separated by `'-'`.",
        inputCode: `df = spark.createDataFrame([('IN', '001', 'A9')], ['region', 'branch', 'account_id'])`,
        inputTables: [{ columns: ['region', 'branch', 'account_id'], rows: [['IN', '001', 'A9']] }],
        expectedOutput: { columns: ['account_key'], rows: [['IN-001-A9']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws("-", col("region"), col("branch"), col("account_id")).alias("account_key")).show()`,
        animationHint: 'Deterministic hyphenated composite key.',
      },
      {
        id: 'cws-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          "Create `audit` string from nullable `source`, `batch_id`, and `status`, joined with `'|'` and omitting null fields.",
        inputCode: `df = spark.createDataFrame([
    ('CRM', None, 'SUCCESS'),
    (None, '10', 'FAILED'),
], ['source', 'batch_id', 'status'])`,
        inputTables: [
          {
            columns: ['source', 'batch_id', 'status'],
            rows: [['CRM', 'NULL', 'SUCCESS'], ['NULL', '10', 'FAILED']],
          },
        ],
        expectedOutput: { columns: ['audit'], rows: [['CRM|SUCCESS'], ['10|FAILED']] },
        solutionCode: `from pyspark.sql.functions import concat_ws, col
df.select(concat_ws("|", col("source"), col("batch_id"), col("status")).alias("audit")).show()`,
        animationHint: 'Notice `concat_ws` accepts BOTH `String` and `Int` columns cleanly in Spark.',
      },
    ],
  },
  {
    id: 'fn-trim',
    name: 'trim',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import trim',
    sparkNote:
      'Executes `UTF8String.trim()` purely on byte-boundary slices in Tungsten memory with ZERO Java String allocations!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Off-Heap Byte Slice',
    questions: [
      {
        id: 'trm-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Trim leading and trailing spaces from `name`.',
        inputCode: `df = spark.createDataFrame([(' Alice ',), ('Bob',)], ['name'])`,
        inputTables: [{ columns: ['name'], rows: [[' Alice '], ['Bob']] }],
        expectedOutput: { columns: ['name_clean'], rows: [['Alice'], ['Bob']] },
        solutionCode: `from pyspark.sql.functions import trim, col
df.select(trim(col("name")).alias("name_clean")).show()`,
        animationHint: 'Advances start/end byte indices directly inside `UTF8String`.',
      },
      {
        id: 'trm-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Trim spaces from `customer_id`.',
        inputCode: `df = spark.createDataFrame([(' C1 ',), ('C2',)], ['customer_id'])`,
        inputTables: [{ columns: ['customer_id'], rows: [[' C1 '], ['C2']] }],
        expectedOutput: { columns: ['customer_id_clean'], rows: [['C1'], ['C2']] },
        solutionCode: `from pyspark.sql.functions import trim, col
df.select(trim(col("customer_id")).alias("customer_id_clean")).show()`,
        animationHint: 'Clean keys prevent missed Hash Join matches.',
      },
      {
        id: 'trm-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Trim whitespace from `status`.',
        inputCode: `df = spark.createDataFrame([(' ACTIVE ',), ('INACTIVE',)], ['status'])`,
        inputTables: [{ columns: ['status'], rows: [[' ACTIVE '], ['INACTIVE']] }],
        expectedOutput: { columns: ['status_clean'], rows: [['ACTIVE'], ['INACTIVE']] },
        solutionCode: `from pyspark.sql.functions import trim, col
df.select(trim(col("status")).alias("status_clean")).show()`,
        animationHint: 'Zero Eden heap garbage created.',
      },
      {
        id: 'trm-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Trim whitespace from `city`.',
        inputCode: `df = spark.createDataFrame([(' Delhi ',), ('Mumbai',)], ['city'])`,
        inputTables: [{ columns: ['city'], rows: [[' Delhi '], ['Mumbai']] }],
        expectedOutput: { columns: ['city_clean'], rows: [['Delhi'], ['Mumbai']] },
        solutionCode: `from pyspark.sql.functions import trim, col
df.select(trim(col("city")).alias("city_clean")).show()`,
        animationHint: 'Native Tungsten byte slice.',
      },
      {
        id: 'trm-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Trim whitespace from `code`.',
        inputCode: `df = spark.createDataFrame([(' P1 ',), ('P2',)], ['code'])`,
        inputTables: [{ columns: ['code'], rows: [[' P1 '], ['P2']] }],
        expectedOutput: { columns: ['code_clean'], rows: [['P1'], ['P2']] },
        solutionCode: `from pyspark.sql.functions import trim, col
df.select(trim(col("code")).alias("code_clean")).show()`,
        animationHint: 'Strips trailing & leading ASCII whitespace bytes `<= 0x20`.',
      },
      {
        id: 'trm-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Normalize `customer_id` using `trim()` before joining `customer_df` and `order_df`. Return `customer_id` and `amount`.',
        inputCode: `customer_df = spark.createDataFrame([(' C1 ', 'Alice'), ('C2', 'Bob')], ['customer_id', 'name'])
order_df = spark.createDataFrame([('C1', 100), ('C2', 200)], ['customer_id', 'amount'])`,
        inputTables: [
          { name: 'customer_df', columns: ['customer_id', 'name'], rows: [[' C1 ', 'Alice'], ['C2', 'Bob']] },
          { name: 'order_df', columns: ['customer_id', 'amount'], rows: [['C1', '100'], ['C2', '200']] },
        ],
        expectedOutput: { columns: ['customer_id', 'amount'], rows: [['C1', '100'], ['C2', '200']] },
        solutionCode: `from pyspark.sql.functions import trim, col
c = customer_df.withColumn("customer_id", trim(col("customer_id")))
c.join(order_df, "customer_id").select("customer_id", "amount").show()`,
        animationHint: '`hash(" C1 ") != hash("C1")`! Trimming before Shuffle ensures keys hash to matching Reducer buckets!',
      },
      {
        id: 'trm-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: "Trim `status` and filter only `'ACTIVE'` records.",
        inputCode: `df = spark.createDataFrame([(1, ' ACTIVE '), (2, ' INACTIVE ')], ['id', 'status'])`,
        inputTables: [{ columns: ['id', 'status'], rows: [['1', ' ACTIVE '], ['2', ' INACTIVE ']] }],
        expectedOutput: { columns: ['id', 'status'], rows: [['1', 'ACTIVE']] },
        solutionCode: `from pyspark.sql.functions import trim, col
df.withColumn("status", trim(col("status"))).filter(col("status") == "ACTIVE").show()`,
        animationHint: 'Fuses `trim` and `Filter` inside one Stage 0 codegen pass.',
      },
      {
        id: 'trm-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Normalize messy `customer_id` on 100M-row `customer_df` using `trim()` before joining `order_df`, returning `customer_id`, `name`, and `amount`.',
        inputCode: `customer_df = spark.createDataFrame([(' C1 ', 'Alice'), ('C2', 'Bob'), (' C3', 'Carol')], ['customer_id', 'name'])
order_df = spark.createDataFrame([('C1', 100), ('C2', 200), ('C3', 300)], ['customer_id', 'amount'])`,
        inputTables: [
          {
            name: 'customer_df',
            columns: ['customer_id', 'name'],
            rows: [[' C1 ', 'Alice'], ['C2', 'Bob'], [' C3', 'Carol']],
          },
          {
            name: 'order_df',
            columns: ['customer_id', 'amount'],
            rows: [['C1', '100'], ['C2', '200'], ['C3', '300']],
          },
        ],
        expectedOutput: {
          columns: ['customer_id', 'name', 'amount'],
          rows: [['C1', 'Alice', '100'], ['C2', 'Bob', '200'], ['C3', 'Carol', '300']],
        },
        solutionCode: `from pyspark.sql.functions import trim, col
c_clean = customer_df.withColumn("customer_id", trim(col("customer_id")))
c_clean.join(order_df, "customer_id").select("customer_id", "name", "amount").show()`,
        animationHint: 'Normalizing BEFORE Shuffle Exchange prevents dropped records AND keeps Hash/Sort Partitioning intact!',
      },
    ],
  },
];
