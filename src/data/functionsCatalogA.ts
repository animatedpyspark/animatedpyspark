import { PySparkFunctionSpec } from '../types/functionsLab';

export const FUNCTIONS_CATALOG_A: PySparkFunctionSpec[] = [
  // 1. read.parquet / csv / json
  {
    id: 'fn-read-scan',
    name: 'spark.read.parquet() / csv() / json()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'spark.read.schema(struct).option(...).parquet(path) | .csv(path)',
    sparkVersion: 'Spark 2.0 – 4.0',
    complexityBadge: 'Driver FileListing → Byte Split',
    coveredApiList: ['read.parquet', 'read.csv', 'read.json', 'schema', 'maxPartitionBytes'],
    summary:
      'Opens distributed cloud object storage (`s3a://`, `abfss://`, HDFS) by planning logical byte splits on the Driver before Executors stream columnar RowGroups.',
    sampleOutput: `PushedFilters: [IsNotNull(country), EqualTo(country,US)]
PartitionFilters: [dt = 2026-12-01]
+--------+-------+------+
|order_id|country|amount|
+--------+-------+------+
|   10042|     US| 249.5|
+--------+-------+------+`,
    trapWarning:
      'Calling `.csv(..., inferSchema=True)` on TB datasets scans EVERY file twice on the Driver/cluster, and `.gz` disables splitting so 1 Executor core decompresses the whole file alone!',
    lines: [
      {
        lineNumber: 1,
        code: 'schema = StructType([StructField("order_id", LongType()), StructField("country", StringType()), StructField("amount", DoubleType())])',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple: 'Defines exact binary types in Python before touching storage.',
        driverAndCatalyst:
          'Creates lightweight `StructType` JVM object via Py4J gateway. Zero S3 network calls happen here.',
        executorBackend: 'Executors idle (0% CPU) — no tasks have been scheduled yet.',
        memoryAndHeapDeepDive:
          'Costs `< 2 KB` in Driver Heap and prevents Spark from wasting a full `InferSchema` job scanning billions of CSV bytes.',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: '2 KB StructType metadata object in Driver JVM',
          executorJvmHeapPct: 0,
          jvmHeapNote: 'Executors idle',
          tungstenOffHeapPct: 0,
          tungstenNote: 'No buffers allocated',
          pythonOverheadPct: 3,
          pythonNote: 'Python type descriptors only',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'df = spark.read.schema(schema).parquet("s3a://lake/orders/")',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple:
          'Driver lists file metadata paths and groups Parquet footers into logical `FilePartition` slices.',
        driverAndCatalyst:
          '`InMemoryFileIndex` issues parallel HTTP LIST requests on the Driver to build `PartitionDirectory` list; slices files using `spark.sql.files.maxPartitionBytes` (`128 MB` default).',
        executorBackend:
          'For millions of unpartitioned tiny files, Driver can pause in a "White Gap" on Spark UI listing object keys sequentially unless Delta/Iceberg manifests exist.',
        memoryAndHeapDeepDive:
          '`Driver Heap` caches every file path + size (`~300 bytes/file`). Listing 5 million S3 files consumes `~1.5 GB` in Driver Old Gen heap!',
        memorySnapshot: {
          driverHeapPct: 32,
          driverNote: 'InMemoryFileIndex holds directory tree + file sizes in Driver heap',
          executorJvmHeapPct: 0,
          jvmHeapNote: 'Still planning lazily on Driver',
          tungstenOffHeapPct: 0,
          tungstenNote: '0 bytes read yet',
          pythonOverheadPct: 4,
          pythonNote: 'Thin Py4J reference handle',
          networkShufflePct: 5,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 3,
        code: 'df.filter("country == \'US\'").select("order_id", "amount").show()',
        stageTag: 'NARROW CPU',
        whatHappensSimple:
          'Catalyst prunes irrelevant columns & RowGroups, then Tasks stream vectorized Parquet batches.',
        driverAndCatalyst:
          'Catalyst rewrites into `FileScan parquet [order_id,country,amount]` with `PushedFilters: [EqualTo(country,US)]` + pruning unused columns (`ColumnPruning`).',
        executorBackend:
          '`VectorizedParquetRecordReader` reads ONLY 2 compressed byte ranges via HTTP Range GET and produces `OffHeapColumnVector` batches wrapped inside Tungsten `WholeStageCodegen *(1)`.',
        memoryAndHeapDeepDive:
          '`Executor JVM Heap` stays flat (~8%): decoded integers/doubles sit inside reusable off-heap `ColumnarBatch` buffers (`4,096` rows per batch), keeping G1GC near `0%`!',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'Receives 20 sample rows via CollectLimit RPC',
          executorJvmHeapPct: 12,
          jvmHeapNote: 'Tiny JVM wrapper arrays; strings decoded into byte buffers',
          tungstenOffHeapPct: 28,
          tungstenNote: 'VectorizedParquetRecordReader 4,096-row off-heap batch',
          pythonOverheadPct: 2,
          pythonNote: 'Formatting show() stdout table',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 2. select / selectExpr / withColumn / withColumns
  {
    id: 'fn-withcolumns-select',
    name: 'withColumns() vs withColumn() / select() / selectExpr()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'df.withColumns({"c1": expr1, "c2": expr2})  |  df.select(*cols)  |  df.selectExpr(*sql_exprs)',
    sparkVersion: 'Spark 1.3 – 4.0 (`withColumns` 3.3+)',
    complexityBadge: 'O(1) Project vs O(N^2) Driver AST Trap',
    coveredApiList: ['withColumn', 'withColumns', 'select', 'selectExpr', 'drop', 'withColumnRenamed'],
    summary:
      'Projects or computes new columns. Looping `df.withColumn()` inside a Python `for` loop triggers catastrophic quadratic `O(N^2)` Catalyst Driver memory stalls; `withColumns()` / `select()` compiles in one single pass!',
    sampleOutput: `+--------+-----+------+-------+
|order_id|price|   tax|  total|
+--------+-----+------+-------+
|       1|100.0|  18.0|  118.0|
+--------+-----+------+-------+`,
    trapWarning:
      'Writing `for c in cols_100: df = df.withColumn(c, ...)` creates 100 stacked `Project` nodes forcing Catalyst Analyzer (`O(N^2)`) to allocate GBs on Driver Heap before running 1 Task!',
    lines: [
      {
        lineNumber: 1,
        code: '# BAD LOOP: for i in range(100): df = df.withColumn(f"col_{i}", expr(...))',
        stageTag: 'HEAP DANGER',
        whatHappensSimple:
          'Stacks 100 deeply nested logical plans inside Driver JVM memory in Python.',
        driverAndCatalyst:
          'Each `.withColumn()` wraps ALL existing columns in a new `Project` tree node, forcing Analyzer rules (`CheckAnalysis`, `ResolveReferences`) to walk `1+2+...+100 = 5,050` attributes!',
        executorBackend: 'Executors sit 100% idle for minutes while Driver spins on single-thread Catalyst tree recursion!',
        memoryAndHeapDeepDive:
          '`Driver Heap` spikes violently with deep `TreeNode` & Scala `Seq` allocations, frequently crashing with `StackOverflowError` or `Driver OutOfMemoryError`!',
        memorySnapshot: {
          driverHeapPct: 88,
          driverNote: 'O(N^2) AST Project nodes choke Catalyst Analyzer on Driver JVM!',
          executorJvmHeapPct: 0,
          jvmHeapNote: 'Executors starved waiting on Driver',
          tungstenOffHeapPct: 0,
          tungstenNote: 'Execution has not started',
          pythonOverheadPct: 12,
          pythonNote: '100 Py4J proxy RPC round-trips',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Red G1GC Risk',
        },
      },
      {
        lineNumber: 2,
        code: 'df_fast = df.withColumns({"tax": col("price") * 0.18, "total": col("price") * 1.18})',
        stageTag: 'CATALYST RULE',
        whatHappensSimple:
          'Combines arbitrary multi-column expressions into ONE flat Catalyst `Project` operator.',
        driverAndCatalyst:
          '`withColumns()` builds ONE single `Project` list (`[price, price * 0.18 AS tax, price * 1.18 AS total]`), keeping Catalyst resolution `O(N)` (`< 1 ms`).',
        executorBackend:
          '`CollapseProject` + Janino `WholeStageCodegen` compile both expressions into consecutive CPU floating-point instructions in 1 pass.',
        memoryAndHeapDeepDive:
          'Zero intermediate `UnsafeRow` copies: writes calculated columns straight into output `UnsafeRow` fixed 8-byte slots.',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Single flat Project AST node (< 5 KB)',
          executorJvmHeapPct: 5,
          jvmHeapNote: 'Minimal JVM object overhead',
          tungstenOffHeapPct: 18,
          tungstenNote: 'Single UnsafeRow buffer updated in registers',
          pythonOverheadPct: 2,
          pythonNote: '1 single Py4J method call',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 3. repartition / coalesce / distinct / dropDuplicates
  {
    id: 'fn-repartition-coalesce',
    name: 'repartition() vs coalesce() / dropDuplicates()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'df.repartition(n, *cols)  |  df.coalesce(n)  |  df.dropDuplicates(subset=[...])',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'Network Shuffle vs Zero-Shuffle Merge',
    coveredApiList: ['repartition', 'repartitionByRange', 'coalesce', 'distinct', 'dropDuplicates'],
    summary:
      'Resizes cluster parallelism or removes duplicates. Choosing `coalesce()` before `filter()` silently collapses upstream parallelism and shrinks the entire earlier stage!',
    sampleOutput: `== Physical Plan ==
+- Exchange hashpartitioning(country, 4)   # repartition(4, "country")
+- Coalesce 4                               # coalesce(4) - No Exchange!`,
    trapWarning:
      'Calling `df.read.parquet(...).filter(...).coalesce(1)` kills parallelism BACKWARDS—causing ALL upstream parquet reads & filters to run inside ONE single Executor thread!',
    lines: [
      {
        lineNumber: 1,
        code: 'df_narrow = spark.read.parquet("s3a://lake/tx/").coalesce(1)',
        stageTag: 'NARROW CPU',
        whatHappensSimple:
          'NO SHUFFLE — dangerously forces the entire Parquet scan backward onto ONE task!',
        driverAndCatalyst:
          '`CoalesceExec(1)` has zero `Exchange` boundary, so `DAGScheduler` collapses 1,000 Parquet splits into 1 giant parent chain on 1 Executor core.',
        executorBackend: 'One Executor core streams GBs over S3 sequentially while 99% of cluster cores stay `0%` idle.',
        memoryAndHeapDeepDive:
          '`Executor JVM/Tungsten` memory on that 1 survivor task saturates quickly while local spill rises; use `repartition()` or AQE when reducing massively!',
        memorySnapshot: {
          driverHeapPct: 8,
          driverNote: '1 giant TaskSet assigned to 1 executor slot',
          executorJvmHeapPct: 45,
          jvmHeapNote: 'Single core holds entire combined stream buffer',
          tungstenOffHeapPct: 72,
          tungstenNote: 'Massive single-task buffer bottleneck',
          pythonOverheadPct: 0,
          pythonNote: 'Native JVM scan',
          networkShufflePct: 5,
          diskSpillRisk: 'HIGH / SPILL',
          gcPressure: 'Moderate',
        },
      },
      {
        lineNumber: 2,
        code: 'df_balanced = df.repartition(200, "country")',
        stageTag: 'SHUFFLE NET',
        whatHappensSimple:
          'Executes a full Hash Shuffle sending identical keys cleanly across 200 balanced tasks.',
        driverAndCatalyst:
          'Inserts `Exchange hashpartitioning(country, 200, REPARTITION_BY_COL)` splitting upstream narrow stage from downstream tasks cleanly.',
        executorBackend:
          'Mappers compute `murmur3_hash(country) % 200`, sort bucket records via `SortShuffleWriter` to local `.data`/`.index` NVMe files, then Reducers pull buckets via Netty.',
        memoryAndHeapDeepDive:
          'Memory stays evenly bounded across 200 cores (`~64–128 MB/task`); `.dropDuplicates()` runs identically (`HashAggregate` partial dedup before Shuffle Exchange + final dedup after!).',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'Tracks 200 MapOutputTracker statuses',
          executorJvmHeapPct: 16,
          jvmHeapNote: 'Bounded sort pointers',
          tungstenOffHeapPct: 44,
          tungstenNote: 'UnsafeExternalSorter radix sort buffer spills only if > pool share',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python involvement',
          networkShufflePct: 68,
          diskSpillRisk: 'Low',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 4. when / otherwise / coalesce / cast
  {
    id: 'fn-when-coalesce-cast',
    name: 'when() / otherwise() / coalesce() / cast()',
    category: 'columns-logic',
    categoryLabel: 'Columns, Nulls & Conditions',
    signature: 'when(cond1, val1).when(cond2, val2).otherwise(default)  |  coalesce(*cols)  |  col.cast(type)',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'Compiled JVM Ternary Jump Tree',
    coveredApiList: ['col', 'lit', 'when', 'otherwise', 'coalesce', 'cast', 'isnull', 'isnan'],
    summary:
      'Compiles conditional branching directly into Java `if/else` bytecode inside Tungsten. Note a subtle NULL trap: `.otherwise()` omits default `None` safely, while `isnan()` ONLY detects Float/Double `NaN` (not SQL `NULL`!).',
    sampleOutput: `+------+-------+----+--------+
|amount|country|tier|amt_safe|
+------+-------+----+--------+
|  NULL|     US|LOW |     0.0|
| 650.0|     JP|HIGH|   650.0|
+------+-------+----+--------+`,
    trapWarning:
      'Chaining 200 `.when()` branches inside one column exceeds JVM max bytecode method size (`64 KB`), causing Janino compiler crash (`Code too large`) — fallback cleanly to a broadcast lookup table join!',
    lines: [
      {
        lineNumber: 1,
        code: 'tier = when(col("amount") >= 500, lit("HIGH")).when(col("amount") >= 100, lit("MID")).otherwise(lit("LOW"))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Compiles into native short-circuit Java `if/else` registers.',
        driverAndCatalyst:
          'Catalyst maps to `CaseWhen([(GreaterThanOrEqual(amt, 500), HIGH), ...], LOW)` and evaluates common superclass (`StringType`).',
        executorBackend:
          'Janino emits primitive register comparisons directly on `UnsafeRow.getDouble()` without allocating Scala `Option` or Python strings.',
        memoryAndHeapDeepDive:
          'Strings literals `lit("HIGH")` are stored once as `UTF8String` byte constants; zero GC allocations per row.',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'Single CaseWhen Expression AST node',
          executorJvmHeapPct: 4,
          jvmHeapNote: 'Zero per-row object allocs',
          tungstenOffHeapPct: 14,
          tungstenNote: 'Writes UTF8String offset + length directly into UnsafeRow',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python execution',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'amt_safe = coalesce(col("amount").cast("double"), lit(0.0))',
        stageTag: 'CATALYST RULE',
        whatHappensSimple: 'Safe type cast (`TRY_CAST` / `CAST` returns NULL on bad string in non-ANSI mode) + NULL fallback.',
        driverAndCatalyst:
          'Note: under `spark.sql.ansi.enabled=true` (Spark 4.0 default!), invalid string `.cast("int")` THROWS an exception! Use explicit `try_cast()` when dirty strings exist.',
        executorBackend: 'Evaluates `isNullAt(idx)` bit in `UnsafeRow` bitmask (`1 CPU instruction`!).',
        memoryAndHeapDeepDive:
          '`NullBitSet` occupies just 1 bit per column inside the fixed 8-byte header of every `UnsafeRow`!',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'Constant check & type cast resolved in Analyzer',
          executorJvmHeapPct: 3,
          jvmHeapNote: 'Zero objects created',
          tungstenOffHeapPct: 10,
          tungstenNote: 'Bitwise NullBitSet check + double IEEE-754 write',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 5. Strings & Regex
  {
    id: 'fn-strings-regex',
    name: 'regexp_extract() / regexp_replace() / split() / trim()',
    category: 'strings-regex',
    categoryLabel: 'Strings & Regex Engine',
    signature: 'regexp_extract(col, pattern, idx)  |  regexp_replace(col, pattern, repl)  |  split(col, delim)',
    sparkVersion: 'Spark 1.5 – 4.0',
    complexityBadge: 'Compiled java.util.regex + UTF8String',
    coveredApiList: ['regexp_extract', 'regexp_replace', 'split', 'trim', 'lower', 'upper', 'substring', 'concat_ws'],
    summary:
      'Manipulates strings using Spark’s off-heap `UTF8String` engine (`trim`/`substring`/`concat_ws`) OR falls back to JVM `java.util.regex.Matcher` heap objects (`regexp_*` / `split`).',
    sampleOutput: `+----------------+------+------+
|raw_log         |status|path  |
+----------------+------+------+
|"[200] /api/buy "|   200|/buy  |
+----------------+------+------+`,
    trapWarning:
      'Backtracking regexes like `(a+)+$` or splitting massive multi-MB log lines allocate giant `java.lang.String` & `Matcher` arrays in JVM Heap, triggering 40%+ Red GC spikes!',
    lines: [
      {
        lineNumber: 1,
        code: 'cleaned = trim(lower(substring(col("raw_log"), 1, 64)))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Pure off-heap `UTF8String` pointer/byte slice operations — blazingly fast!',
        driverAndCatalyst: 'Fuses `Substring`, `Lower`, and `StringTrim` inside single `WholeStageCodegen` loop.',
        executorBackend: 'Scans UTF-8 byte lengths in raw byte arrays (`Platform.getByte`) without creating Java `String` char arrays!',
        memoryAndHeapDeepDive:
          '`trim()` / `substring()` work purely in byte offsets, creating ZERO temporary heap Strings!',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: 'Compiled string expressions',
          executorJvmHeapPct: 6,
          jvmHeapNote: 'Minimal temporary String churn',
          tungstenOffHeapPct: 16,
          tungstenNote: 'UTF8String byte slice directly inside UnsafeRow variable-length region',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'code = regexp_extract(col("raw_log"), r"\\[(\\d{3})\\]", 1)',
        stageTag: 'HEAP DANGER',
        whatHappensSimple: 'Compiles Java `Pattern` once per partition, then decodes rows into JVM `String` objects for Regex matching.',
        driverAndCatalyst:
          'Catalyst verifies constant pattern string; caches compiled `java.util.regex.Pattern` instance inside generated task class.',
        executorBackend:
          'For EACH row, converts raw `UTF8String` bytes → JVM `java.lang.String` (`UTF-16`) → `Matcher.find()` → allocates substring groups on Heap!',
        memoryAndHeapDeepDive:
          '**JVM Heap Warning:** Converting UTF-8 bytes to Java `String` doubles memory footprint (`UTF-16` 2 bytes/char) in Eden Space, noticeably increasing G1GC pauses on billions of text logs!',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'Pattern compiled cleanly',
          executorJvmHeapPct: 58,
          jvmHeapNote: 'UTF-16 String + regex Matcher heap churn per row!',
          tungstenOffHeapPct: 22,
          tungstenNote: 'Output UTF8String copied back to UnsafeRow',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Moderate',
        },
      },
    ],
  },

  // 6. Dates & Timestamps
  {
    id: 'fn-dates-timestamps',
    name: 'to_timestamp() / to_date() / date_trunc() / datediff()',
    category: 'dates-time',
    categoryLabel: 'Date, Timestamp & Intervals',
    signature: 'to_timestamp(col, fmt)  |  to_date(col, fmt)  |  date_trunc(unit, col)  |  datediff(end, start)',
    sparkVersion: 'Spark 1.5 – 4.0',
    complexityBadge: '64-bit Epoch Microseconds (No Object)',
    coveredApiList: ['to_date', 'to_timestamp', 'date_trunc', 'datediff', 'months_between', 'date_add', 'from_unixtime'],
    summary:
      'Parses ISO or custom date formats into raw C-primitive integers (`int32` days since 1970 for `DateType`, `int64` microseconds UTC for `TimestampType`) — taking only `4–8 bytes` in Tungsten!',
    sampleOutput: `+-------------------+----------+----------+----+
|ts_raw             |parsed_ts |month_bin |days|
+-------------------+----------+----------+----+
|2026-12-08 10:15:00|2026-12-08|2026-12-01|   7|
+-------------------+----------+----------+----+`,
    trapWarning:
      'Spark 3+ upgraded Java time parser (`Proleptic Gregorian` Strict `DateTimeFormatter`): legacy patterns like `yyyy-MM-dd` vs Java `YYYY-MM-dd` (week-year!) silently shift Jan 1 dates by 1 YEAR or crash without careful format specifiers!',
    lines: [
      {
        lineNumber: 1,
        code: 'ts = to_timestamp(col("ts_raw"), "yyyy-MM-dd HH:mm:ss")',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Converts string timestamps using session TimeZone into UTC `int64` epoch microseconds.',
        driverAndCatalyst:
          'Catalyst locks `spark.sql.session.timeZone` at planning time so identical queries across clusters compute identical UTC integers.',
        executorBackend:
          '`Iso8601TimestampFormatter` stores pure primitive `long` (microseconds since `1970-01-01T00:00:00Z`) inside fixed-width `UnsafeRow` slot.',
        memoryAndHeapDeepDive:
          'Unlike Python `datetime` (`~64+ bytes` object + TimeZone pointer), Spark stores EVERY Timestamp as an `8-byte` integer primitive (`int64`) — fitting cleanly into CPU L1 registers!',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: 'Captures sessionTimeZone metadata',
          executorJvmHeapPct: 14,
          jvmHeapNote: 'Input UTF-8 parsing formatter temporary allocations',
          tungstenOffHeapPct: 12,
          tungstenNote: 'Pure 8-byte int64 slot in UnsafeRow',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python objects',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'm_start = date_trunc("month", ts); gap = datediff(current_date(), to_date(ts))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Performs ultra-fast `int64` / `int32` microsecond & epoch-day arithmetic.',
        driverAndCatalyst: '`current_date()` folds once on Driver (`FoldablePropagation`) so all tasks use the exact same run date!',
        executorBackend: 'Bit-math / calendar day lookup directly on 8-byte / 4-byte integers inside `WholeStageCodegen`.',
        memoryAndHeapDeepDive: 'Zero heap allocations (`0 GC`); integer comparison `datediff > 7` runs in `< 1 ns` per row!',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: 'Constant current_date() pre-evaluated once',
          executorJvmHeapPct: 2,
          jvmHeapNote: 'Zero object creation',
          tungstenOffHeapPct: 8,
          tungstenNote: 'In-register 32/64-bit integer subtraction',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 7. Aggregations: countDistinct vs approx_count_distinct vs collect_list
  {
    id: 'fn-agg-distinct-collect',
    name: 'countDistinct() vs approx_count_distinct() vs collect_list()',
    category: 'agg-pivot',
    categoryLabel: 'Aggregations, Distinct & Pivot',
    signature: 'countDistinct(col)  |  approx_count_distinct(col, rsd=0.05)  |  collect_list(col)  |  rollup() / pivot()',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: '2-Stage Shuffle vs 1.5KB HyperLogLog vs JVM OOM',
    coveredApiList: ['groupBy', 'agg', 'sum', 'avg', 'countDistinct', 'approx_count_distinct', 'collect_list', 'collect_set', 'rollup', 'cube', 'pivot'],
    summary:
      'Compares three radically different memory engines behind Spark aggregations: exact `countDistinct` (forces TWO Shuffles + Expand!), `approx_count_distinct` (`1.5 KB` off-heap HyperLogLog), and dangerous `collect_list` (Java Heap OOM bomb!).',
    sampleOutput: `+-------+-----------+--------------+
|country|exact_users|approx_users  |
+-------+-----------+--------------+
|     US|    1482910|       1479400|
+-------+-----------+--------------+`,
    trapWarning:
      '`collect_list(payload)` CANNOT stay inside fixed-width Tungsten memory! It builds unbounded `java.util.ArrayList` heap objects per key — exploding JVM Heap GC and crashing containers (`Exit 137`)!',
    lines: [
      {
        lineNumber: 1,
        code: 'df.groupBy("country").agg(countDistinct("user_id"))',
        stageTag: 'SHUFFLE NET',
        whatHappensSimple: 'Exact unique count forces TWO Stage Hash Shuffles via `Expand` + `HashAggregate`!',
        driverAndCatalyst:
          'Spark inserts 4 `HashAggregate` stages separated by TWO `Exchange hashpartitioning` cuts: (1) partial dedup `(country, user_id)`, (2) shuffle by `(country, user_id)`, (3) count per `(country)`, (4) shuffle by `country`!',
        executorBackend:
          'If ONE country has 500M users, step 3 passes 500M rows across network cleanly, or blows up `SortBasedAggregation` if multiple `countDistinct(a), countDistinct(b)` run together (`Expand` duplicates every row `N` times!).',
        memoryAndHeapDeepDive:
          '`Tungsten BytesToBytesMap` stores `(country, user_id)` keys off-GC until bucket spills to NVMe SSD.',
        memorySnapshot: {
          driverHeapPct: 12,
          driverNote: 'Builds 4-phase Two-Shuffle physical plan DAG',
          executorJvmHeapPct: 24,
          jvmHeapNote: 'Partial HashAggregate object fallback if keys huge',
          tungstenOffHeapPct: 68,
          tungstenNote: 'BytesToBytesMap tracks every distinct (country, user_id) tuple',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 82,
          diskSpillRisk: 'Medium',
          gcPressure: 'Moderate',
        },
      },
      {
        lineNumber: 2,
        code: 'df.groupBy("country").agg(approx_count_distinct("user_id", rsd=0.05))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Single-stage HyperLogLog sketch using fixed tiny memory (`~1.5 KB` per country group)!',
        driverAndCatalyst:
          'Compiles into `HyperLogLogPlusPlus` declarative Tungsten byte buffer aggregator (`1` single `Exchange hashpartitioning(country)`).',
        executorBackend:
          'Mapper hashes each `user_id` into leading zero bit counts inside a fixed `1.5 KB` byte array per `country` and sends ONLY `1.5 KB` over network!',
        memoryAndHeapDeepDive:
          'Memory stays 100% deterministic in Tungsten regardless of whether a country has 10 rows or 10 BILLION unique users! Zero spill, 10x faster.',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: '1-Shuffle physical plan',
          executorJvmHeapPct: 4,
          jvmHeapNote: 'Virtually zero JVM object allocs',
          tungstenOffHeapPct: 16,
          tungstenNote: 'Fixed ~1.5 KB HyperLogLog byte buffer per distinct key',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 12,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 3,
        code: 'df.groupBy("country").agg(collect_list("raw_json_payload"))',
        stageTag: 'HEAP DANGER',
        whatHappensSimple: 'WARNING: Forces fallback to JVM Object HashAggregate causing severe GC storms / OOM!',
        driverAndCatalyst:
          '`CollectList` is an `ImperativeAggregate` — NOT Tungsten binary-compatible! Catalyst downgrades execution from `WholeStageCodegen` to `ObjectHashAggregateExec`.',
        executorBackend:
          'Allocates live `java.util.ArrayList<UTF8String>` inside Executor Java Heap for EVERY key in parallel!',
        memoryAndHeapDeepDive:
          '**Critical JVM Danger:** Large arrays bypass Tungsten Off-Heap accounting (`Unified Memory Pool`) until `G1GC` freezes 100% CPU in Full GC loops or container dies (`OOMKill 137`). Use `limit` or avoid collecting wide payloads!',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'ObjectHashAggregateExec disables WholeStageCodegen',
          executorJvmHeapPct: 92,
          jvmHeapNote: 'Unbounded ArrayList arrays exhaust Old Gen JVM Heap!',
          tungstenOffHeapPct: 10,
          tungstenNote: 'Bypassed — objects live on Java Heap',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 76,
          diskSpillRisk: 'HIGH / SPILL',
          gcPressure: 'Red G1GC Risk',
        },
      },
    ],
  },
];
