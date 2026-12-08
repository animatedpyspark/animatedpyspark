export interface FunctionInternalsMeta {
  useCaseWhereAndWhy: string;
  productionImpact: string;
  driverMemoryDepth: string;
  executorMemoryDepth: string;
  callBoundarySummary: string;
  sparkSessionScopeNote: string;
  sparkUiAppearanceWhy: string;
  dagReadingGuide: string;
}

export const FUNCTIONS_INTERNALS_META: Record<string, FunctionInternalsMeta> = {
  'fn-read-scan': {
    useCaseWhereAndWhy:
      'Use `spark.read.schema(...).parquet(...)` at the entry of every ETL ingestion pipeline (landing Bronze/Silver lake data) because Parquet stores column types, RowGroup `[min, max]` statistics, and splits cleanly across 128 MB tasks—unlike `.csv(inferSchema=True)` which scans every byte twice.',
    productionImpact:
      'Narrow map-only read stage (Zero Shuffle). Passing explicit `StructType` + selecting only needed columns typically cuts S3/ADLS network reads by 70%–95%.',
    driverMemoryDepth:
      'Driver JVM Heap holds `InMemoryFileIndex` (every discovered file path, size, and Parquet block location — ~300 bytes/file). Listing 5M uncompacted files can eat ~1.5 GB Old Gen on the Driver before 1 task even starts! Plus reading merged schemas collects footers on Driver unless `mergeSchema=false`.',
    executorMemoryDepth:
      'Executor JVM Heap stays tiny (~10–15%): `VectorizedParquetRecordReader` decodes columns into reusable 4,096-row off-heap `ColumnarBatch` arrays. `memoryOverhead` handles native Snappy/Zstd C-library decompression buffers.',
    callBoundarySummary:
      'Lines 1–2 stop inside Driver JVM (`InMemoryFileIndex` metadata only); Executors receive ZERO RPCs until an Action (Line 3) schedules `FilePartition` tasks.',
    sparkSessionScopeNote:
      '`spark.read` configs (`spark.sql.files.maxPartitionBytes`) are scoped to the active `SparkSession.conf`, while the underlying Hadoop filesystem cache and Executor file readers run inside the shared `SparkContext` & `CoarseGrainedExecutorBackend` JVMs.',
    sparkUiAppearanceWhy:
      'Appears on Spark UI as **1 Job · 1 Stage** (`Scan parquet`) with a blue `#5bc0de` task bar equal to the number of 128 MB splits. Notice **0 B Shuffle Read/Write** because reading + filtering is 100% map-local.',
    dagReadingGuide:
      '`FileScan parquet` box shows `PushedFilters`, `PartitionFilters`, and `ReadSchema` (only projected columns). Followed directly by fused `*(1) Filter` + `Project` inside one dark-blue `WholeStageCodegen` scope.',
  },
  'fn-withcolumns-select': {
    useCaseWhereAndWhy:
      'Use `df.withColumns({...})` (Spark 3.3+) or `df.select([...])` whenever deriving or renaming 5–500 feature columns in ML feature engineering or Silver cleansing—NEVER call `df.withColumn(...)` inside a Python `for` loop.',
    productionImpact:
      'Dramatically impacts Driver planning latency & Driver JVM Heap: 200 chained `.withColumn()` calls create an `O(N^2)` nested Catalyst AST causing multi-minute Driver stalls before tasks even launch.',
    driverMemoryDepth:
      'ALL AST rewriting happens in Driver JVM Heap inside Catalyst `RuleExecutor`. Deeply nested `Project(Project(Project(...)))` trees exhaust Driver CPU and Driver Old Gen Heap (`StackOverflowError` or white gap on Spark UI!).',
    executorMemoryDepth:
      'Once compiled by Janino CodeGen, Executors fuse all 50 columns into ONE `*(1)` loop reading primitive `UnsafeRow` offsets in Execution RAM with zero intermediate object allocations.',
    callBoundarySummary:
      '100% Driver-only Py4J AST construction until `.show()` / `.write()`. `SparkSession` builds and rewrites the Catalyst LogicalPlan tree without contacting any Executor.',
    sparkSessionScopeNote:
      'Column expressions (`col`, `round`) create lightweight Scala expression objects via Py4J scoped only to the current DataFrame transformation graph until an Action binds a `Job` to `SparkContext`.',
    sparkUiAppearanceWhy:
      'Looping `withColumn()` shows up on Spark UI `Jobs → Event Timeline` as a long **White Driver Stall Gap** before Stage 0 starts. Switching to `withColumns()` eliminates the stall completely!',
    dagReadingGuide:
      'On `SQL / DataFrame` DAG, the entire 50-column calculation collapses into a single `Project` node inside `WholeStageCodegen *(1)`.',
  },
  'fn-repartition-coalesce': {
    useCaseWhereAndWhy:
      'Use `df.repartition(n)` when scaling UP partitions after heavy filters or distributing skewed keys evenly before expensive joins/writes. Use `df.coalesce(n)` ONLY when shrinking partitions downward (e.g. writing 16 compact files instead of 2,000 tiny files) to avoid a full network shuffle.',
    productionImpact:
      '`repartition(n)` triggers a **full Wide Shuffle (`RoundRobinPartitioning` or `HashPartitioning`)**, creating a new Stage boundary and transferring all bytes over network. `coalesce(n)` is Narrow (merges upstream partitions on each Executor—no network exchange) but limits upstream parallelism to `n` tasks!',
    driverMemoryDepth:
      'Driver tracks shuffle map output statuses (`MapOutputTrackerMaster`) in Driver Heap (~bytes per `(mapId, reduceId)` entry). High partition counts (`20,000 x 20,000`) can spike Driver Heap tracking metadata.',
    executorMemoryDepth:
      'In `repartition()`, upstream Executors allocate off-heap shuffle write buffers (`spark.shuffle.file.buffer`), sort partition IDs in Unified Execution Memory, write shuffle files to local NVMe disk, and downstream Executors allocate `48 MB` `reducer.maxSizeInFlight` fetch buffers.',
    callBoundarySummary:
      '`repartition()` / `dropDuplicates()` stops at Catalyst `Exchange` planning in Driver until an Action executes both Stage 0 (Shuffle Write) and Stage 1 (Shuffle Read) on Executors.',
    sparkSessionScopeNote:
      'Configured via `spark.sql.shuffle.partitions` on `SparkSession.conf` (default `200`). Dynamic AQE coalescing (`AQEShuffleRead`) operates per-query execution inside that `SparkSession`.',
    sparkUiAppearanceWhy:
      '`repartition()` splits the DAG into **2 Stages** (`Exchange` Stage 0 -> `AQEShuffleRead` Stage 1) with visible **Shuffle Write** & **Shuffle Read** MB metrics. `coalesce()` stays inside **1 single Stage** with `0 B` shuffle!',
    dagReadingGuide:
      'Look for the purple `Exchange RoundRobinPartitioning` / `HashPartitioning` box separating Stage boundaries on the SQL DAG for `repartition()`. `coalesce()` simply wraps `CoalesceExec` inline.',
  },
  'fn-when-coalesce-cast': {
    useCaseWhereAndWhy:
      'Use `when(...).otherwise(...)` + `coalesce()` + `.cast()` in data standardization and NULL-safe schema enforcement (e.g., turning null/empty amounts into `0.0`, bucketing credit risk tiers, enforcing strict Decimal/Double precision).',
    productionImpact:
      'Zero Shuffle, pure narrow CPU projection (`WholeStageCodegen *(1)`). Beware implicit string-to-double casts that return `NULL` silently unless `spark.sql.ansi.enabled=true` is set on `SparkSession`.',
    driverMemoryDepth:
      'Negligible Driver Heap: Catalyst `ConstantFolding` & `CaseWhen` optimizer rules fold literal branches on Driver in `< 1 ms`.',
    executorMemoryDepth:
      'Runs at register speed inside Tungsten `UnsafeRow` (`Project` bytecode loop). Nearly zero JVM Eden Heap pressure unless building giant string concatenations inside multiple `when` branches.',
    callBoundarySummary:
      'Py4J wraps each `.when()` chain into `CaseWhen` expression trees inside Driver `SparkSession`; Executor runs the compiled ternary Java `if/else` bytecode per row inside Tasks.',
    sparkSessionScopeNote:
      'Null/overflow casting semantics (`spark.sql.ansi.enabled`) are strictly scoped to the active `SparkSession` and can vary between sessions sharing one `SparkContext`.',
    sparkUiAppearanceWhy:
      'Merges invisibly into whatever parent/child Stage reads/writes the DataFrame (`Scan -> Filter -> Project`). Task timeline stays solid green (**Computing Time**) with near-zero GC or Shuffle wait.',
    dagReadingGuide:
      'Inspect `*(1) Project` in `SQL / DataFrame` -> `+ Details`: you will see compiled `CASE WHEN ... THEN ... ELSE ... END` expressions fused into one Java loop.',
  },
  'fn-strings-regex': {
    useCaseWhereAndWhy:
      'Use built-in Catalyst regex/string functions (`regexp_extract`, `regexp_replace`, `split`, `trim`) instead of Python `re` inside `@udf` to clean messy logs, URLs, emails, and delimited text at JVM speed (10x–30x faster).',
    productionImpact:
      'Narrow CPU stage (`0 B Shuffle`), EXCEPT **catastrophic backtracking regexes** like `(a+)+$` lock CPU cores at 100% for hours inside tasks, and very long string results allocate short-lived JVM Heap objects before writing into `UTF8String` off-heap buffers.',
    driverMemoryDepth:
      'Driver compiles/validates pattern literals at plan time (~KB of Driver Heap). Note: Python raw strings `r"..."` pass regex cleanly over Py4J socket to Driver JVM.',
    executorMemoryDepth:
      'Executors compile `java.util.regex.Pattern` once per Task/partition (`RegExp`), NOT per row! High regex allocations create temporary char arrays in Executor Young Gen (`Eden`), triggering frequent minor G1GC sweeps if strings are multi-MB JSON blobs.',
    callBoundarySummary:
      'Py4J sends the regex string to Driver `SparkSession` expression nodes; Executors instantiate JVM `Matcher` inside TaskRunner loops—never calling back to Python!',
    sparkSessionScopeNote:
      'Pattern engine flags & string escaping (`spark.sql.parser.escapedStringLiterals`) live on `SparkSession.conf`. Built-in functions stay inside JVM Executor scope (no Python Worker fork needed!).',
    sparkUiAppearanceWhy:
      'Shows high **Executor Computing Time** (solid green in Event Timeline) on the `Stages` tab; if strings are massive, minor **GC Time** (red sliver) grows slightly on `Executors`.',
    dagReadingGuide:
      'Fused directly inside `*(1) Project [regexp_extract(...)]` on the SQL DAG — zero Python operator (`BatchEvalPython`) box appears!',
  },
  'fn-dates-timestamps': {
    useCaseWhereAndWhy:
      'Use `to_timestamp`, `to_date`, `date_trunc`, and `datediff` for event-time windowing, partition pruning (`event_date = current_date()`), SLA latency checks, and time-series cohorts.',
    productionImpact:
      'Narrow per-row bit/integer math (`WholeStageCodegen`), EXCEPT **Timezone traps**: Spark converts timestamps using `spark.sql.session.timeZone`! Plus wrapping column filters like `year(ts) == 2026` can defeat Parquet Min/Max skipping if not rewritten.',
    driverMemoryDepth:
      'Negligible Driver RAM; Driver injects current session timezone string (`UTC` vs `America/New_York`) directly into generated physical timestamp expressions during Catalyst binding.',
    executorMemoryDepth:
      'Extremely lean Executor footprint: `DateType` is a 4-byte `int` (days since 1970) and `TimestampType` is an 8-byte `long` (microseconds since 1970) stored raw inside off-heap `UnsafeRow`—0 objects!',
    callBoundarySummary:
      'Driver binds session timezone & `DateTimeFormatter` pattern in `Catalyst`; Executors perform pure integer arithmetic on epoch days/microseconds.',
    sparkSessionScopeNote:
      '`spark.sql.session.timeZone` is scoped strictly per **`SparkSession`**! Two notebooks sharing the same `SparkContext` can parse the exact same Parquet timestamp column into different local wall-clock strings!',
    sparkUiAppearanceWhy:
      'Runs cleanly inside `Scan -> Filter -> Project` on 1 Stage. Watch `SQL -> Scan Parquet` **`PartitionFilters`** if filtering raw date columns vs wrapped functions!',
    dagReadingGuide:
      'Sits inside `*(1) Filter` / `*(1) Project` in SQL DAG; when comparing SARGable timestamps (`ts >= ...`), `PushedFilters` populates inside the `FileScan` node.',
  },
  'fn-agg-distinct-collect': {
    useCaseWhereAndWhy:
      'Use `sum`/`count` with `groupBy` for KPI rollups, `approx_count_distinct()` (HyperLogLog) for fast unique-user metrics across billions of rows, and **strictly limit** `collect_list()` / `collect_set()` only to bounded small lists.',
    productionImpact:
      'Triggers a **2-Stage Wide Shuffle**: Stage 0 does partial aggregation in map memory; `countDistinct()` forces 2 shuffles / huge hash sets; `collect_list()` on skewed keys throws **`Executor OOM` / `2 GB ByteBuffer limit`** because all values pile into one single Task!',
    driverMemoryDepth:
      'Driver tracks `HashAggregate` plans and shuffle maps. Calling `.collect()` after `collect_list()` pulls gigabytes of nested JVM Array objects across Netty straight into **Driver JVM Heap**, triggering `Driver OOM`!',
    executorMemoryDepth:
      '**Execution Memory Spike (`BytesToBytesMap`):** Partial `HashAggregate` allocates Tungsten off-heap hash pages; once Execution Memory fills, Spark falls back to `SortBasedAggregate` and **Spills to Disk**. Meanwhile `collect_list` allocates heap-heavy `ArrayBuffer`s (`ObjectHashAggregateExec`) causing severe Red G1GC!',
    callBoundarySummary:
      'Lazy until Action: Driver plans two `HashAggregate` stages separated by `Exchange`; upon Action, Driver schedules Stage 0 map tasks across Executors, awaits shuffle map files, then dispatches Stage 1 reduce tasks.',
    sparkSessionScopeNote:
      '`spark.sql.shuffle.partitions` & `adaptive.enabled` govern how Stage 1 reduce tasks split across the `SparkSession`. Task accumulators report Shuffle Write/Read & Spill bytes back to Driver `LiveListenerBus`.',
    sparkUiAppearanceWhy:
      'Shows **2 Stages (`Stage 0` HashAgg -> Shuffle Cut -> `Stage 1` Merge HashAgg)**. Watch `Spill (Memory / Disk)` on Stages tab and `GC Time` red alert on Executors tab when skewed `collect_list` runs!',
    dagReadingGuide:
      'SQL DAG displays: `Partial HashAggregate` -> `Exchange hashpartitioning(key)` -> `Final HashAggregate`. Notice `ObjectHashAggregate` (un-codegened!) if using `collect_list()`.',
  },
  'fn-window-ranking-frames': {
    useCaseWhereAndWhy:
      'Use `Window.partitionBy(...).orderBy(...)` with `row_number`, `rank`, `dense_rank`, `lag`, `lead`, or `rowsBetween` for Top-N per category, deduplication (`rn == 1`), session gaps, and rolling averages without expensive self-joins.',
    productionImpact:
      'Triggers **`Exchange` (Shuffle by `partitionBy`) + `Sort` (TimSort by `orderBy`) + `WindowExec`**. **Dangerous Trap:** Omitting `.partitionBy(...)` forces **100% of your entire cluster’s dataset onto 1 single Executor task (`1 Partition`!)**.',
    driverMemoryDepth:
      'Driver Optimizer checks `EnsureRequirements` rule to inject `Exchange` + `Sort`. Driver Heap only holds stage status unless `.show()`/`.collect()` is called.',
    executorMemoryDepth:
      '**Heavy Execution Memory + Spill Zone:** `UnsafeExternalRowSorter` buffers partitions in Unified Execution Memory during Sort. Unbounded frames (`UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`) or giant single partitions spill GBs to local NVMe disk (`ExternalAppendOnlyUnsafeRowArray`).',
    callBoundarySummary:
      'Driver translates `.over(w)` via Catalyst `Window` physical operator into `Exchange -> Sort -> WindowExec`; Executors execute Shuffle Write -> Shuffle Read + Sort -> Frame Slide.',
    sparkSessionScopeNote:
      'Window partition distribution uses `spark.sql.shuffle.partitions` and AQE skew-split configs (`spark.sql.adaptive.skewJoin.enabled`) from active `SparkSession`.',
    sparkUiAppearanceWhy:
      'Stages tab clearly shows **`Shuffle Read` + heavy `Duration` + `Spill (Mem/Disk)`** if one `partitionBy` key has 80% of rows (1 straggler task `199/200` on the `#5bc0de` progress bar!).',
    dagReadingGuide:
      'SQL DAG stacks 3 mandatory boxes vertically: `Exchange hashpartitioning` -> `Sort [partition ASC, order DESC]` -> `Window` (notice WindowExec often runs outside WholeStageCodegen `*`).',
  },
  'fn-arrays-higher-order': {
    useCaseWhereAndWhy:
      'Use Higher-Order Functions (`transform`, `filter`, `aggregate`) to mutate arrays **inline inside each row** with zero row duplication; use `explode()` / `explode_outer()` only when you genuinely need 1 child row per array element (e.g. unnesting items for joins).',
    productionImpact:
      'Narrow `GenerateExec` (zero Shuffle on explode itself), **HOWEVER explode multiplies row counts (`1M rows x 50 items = 50M rows`)**, exploding downstream Sort/Shuffle/Parquet I/O costs 50x! `transform()` keeps 1:1 cardinality!',
    driverMemoryDepth:
      'Catalyst resolves lambda variables (`LambdaVariable` -> `ArrayTransform`) inside Driver JVM with negligible RAM.',
    executorMemoryDepth:
      '`transform()` updates compact `UnsafeArrayData` off-heap bytes in Execution RAM. By contrast, `explode()` repeats parent columns N times downstream, multiplying Shuffle buffer & Memory Spill pressure!',
    callBoundarySummary:
      'Lambda functions like `transform(arr, x -> x * 2)` compile to native JVM Java code inside Driver Catalyst (zero Python callback!), then stream locally inside Executor Tasks.',
    sparkSessionScopeNote:
      'Higher-order lambdas look like Python `lambda x:` locally, so Python variables referenced inside get frozen as literals at Driver planning time in `SparkSession`—never dynamically synced from Executors.',
    sparkUiAppearanceWhy:
      'Notice the **`number of output rows`** metric jumping sharply inside `Generate` on `SQL / DataFrame` (`1M -> 50M` rows!). Using `transform()` keeps output rows flat (`1M -> 1M`).',
    dagReadingGuide:
      'Look on SQL DAG for `Generate explode(items)` causing output row count multiplier, whereas `transform()` remains packed inside `*(1) Project`!',
  },
  'fn-json-struct': {
    useCaseWhereAndWhy:
      'Use `from_json(col, schema)` once when extracting 3+ fields from a raw JSON payload string (like Kafka values or API webhooks). Use `get_json_object` only when grabbing 1 quick nested key (remember it re-parses the full JSON string every call!).',
    productionImpact:
      'Calling `get_json_object()` 15 times on the same row parses JSON 15x on Executor CPUs! Single `from_json()` parses once into a compact nested `UnsafeRow` Struct (~5x–10x faster CPU).',
    driverMemoryDepth:
      'Driver stores the target `StructType` (or JSON schema inferred via `schema_of_json`) inside Catalyst LogicalPlan.',
    executorMemoryDepth:
      'Jackson token parser runs inside Executor JVM Tasks: malformed huge JSON strings allocate temporary parser byte buffers (`Eden` G1GC sweeps). Corrupt JSON payloads produce `null` structs or populate `columnNameOfCorruptRecord`.',
    callBoundarySummary:
      'Driver validates schema + JSONPath AST via Py4J; Executors decode UTF-8 JSON bytes into binary Struct columns inside `*(1) Project` loops.',
    sparkSessionScopeNote:
      '`PERMISSIVE` / `DROPMALFORMED` / `FAILFAST` JSON parse modes and timestamp formats obey options bound to that `SparkSession`.',
    sparkUiAppearanceWhy:
      '1 Stage Narrow Map task: compare **Task Computing Time** dropping 5x when replacing 15x `get_json_object` calls with 1x `from_json` in the Stages Detail timeline!',
    dagReadingGuide:
      'SQL DAG collapses multiple nested `struct.*` field pulls cleanly into one `*(1) Project` operator after `from_json`.',
  },
  'fn-joins-union': {
    useCaseWhereAndWhy:
      'Use `broadcast(small_df)` when joining a large fact table (`1 TB`) with a small dimension table (`< 50 MB`) to skip shuffles completely (`BroadcastHashJoin`). Use `unionByName(..., allowMissingColumns=True)` for safe schema evolution instead of positional `.union()`.',
    productionImpact:
      '`BroadcastHashJoin` eliminates sorting and shuffling of the TB fact table! Failing to broadcast triggers a `SortMergeJoin` shuffling & sorting BOTH tables across the network.',
    driverMemoryDepth:
      '**CRITICAL DRIVER OOM ZONE:** Broadcast Join executes `SubqueryBroadcastExec` -> **`collect()`** pulls the ENTIRE small table into **Driver JVM Heap**, builds a `HashedRelation`, and broadcasts copies over Netty! Broadcasting a 4 GB table crashes the Driver!',
    executorMemoryDepth:
      'In `BroadcastHashJoin`, every Executor receives 1 read-only copy of `HashedRelation` in Memory (`Execution/BlockManager`). In `SortMergeJoin`, Executors spill heavily (`UnsafeExternalRowSorter`) sorting massive skewed join keys!',
    callBoundarySummary:
      'Driver coordinates a 2-phase dance for Broadcast: Stage 0 Tasks scan `small_df` -> send rows BACK to Driver Heap -> Driver broadcasts read-only bytes to all Executors running Stage 1 Tasks!',
    sparkSessionScopeNote:
      '`spark.sql.autoBroadcastJoinThreshold` (`10 MB` default), `spark.driver.maxResultSize`, and `adaptive.autoBroadcastJoinThreshold` are scoped to the `SparkSession` runtime.',
    sparkUiAppearanceWhy:
      '`Jobs` & `SQL` show a parallel side branch (`BroadcastExchange`) feeding `BroadcastHashJoin` (Stage 0 -> Stage 1, 0 shuffle on the huge table!). In `SortMergeJoin`, you see **2 parallel `Exchange` + `Sort` branches**!',
    dagReadingGuide:
      'Diamond DAG on `SQL / DataFrame`: Look for `BroadcastExchange` vs dual `Exchange -> Sort -> SortMergeJoin` (`AQEShuffleRead` shows runtime join switching in Spark 3+!).',
  },
  'fn-udf-arrow-ipc': {
    useCaseWhereAndWhy:
      'Always prefer built-in Spark SQL expressions first (`0` Python IPC). When custom Python/NumPy/Scikit-Learn/PyTorch logic is mandatory, use **`@pandas_udf` / `mapInPandas()`** (Apache Arrow columnar batches) — NEVER row-by-row Python `@udf`.',
    productionImpact:
      'Row `@udf` pickles EVERY row across local loopback sockets to Python (`10x–100x slower!`). `@pandas_udf` sends zero-copy Arrow vectors (`maxRecordsPerBatch=10,000`) for `5x–30x` faster Python ML inference.',
    driverMemoryDepth:
      'Driver `SparkSession` pickles your Python function (`cloudpickle`) inside the Stage TaskSet closure (`spark.closure.serializer`). Warning: referencing huge global arrays in closure bloats Driver RPC & crashes!',
    executorMemoryDepth:
      '**Python Worker Container `memoryOverhead` Trap:** JVM Executor forks `python3` OS processes OUTSIDE JVM Heap (`Xms/Xmx`) inside container RAM! Large Pandas DataFrames inside `memoryOverhead` trigger Kubernetes **`OOMKilled Exit 137`**!',
    callBoundarySummary:
      'Longest chain in Spark: Python Driver -> Py4J -> Driver JVM -> Scheduler -> Executor JVM Task -> **Loopback Socket / Unix Pipe -> Forked `python3` Worker -> Returns Pickle/Arrow back to Executor JVM!**',
    sparkSessionScopeNote:
      'Arrow batching (`spark.sql.execution.arrow.pyspark.enabled`, `maxRecordsPerBatch`) is scoped to `SparkSession.conf`. Python closure **CANNOT** access `spark` (`SparkSession`) inside Executors (`PicklingError`)!',
    sparkUiAppearanceWhy:
      'SQL DAG displays bright orange/purple **`ArrowEvalPython`** (Vectorized) or **`BatchEvalPython`** (Slow Row UDF). Stages tab shows large `Python Serialization` wait & container `Exit 137` on Executors if `memoryOverhead` overflows.',
    dagReadingGuide:
      '`WholeStageCodegen` BREAKS at `BatchEvalPython` / `ArrowEvalPython`: watch the dashed blue codegen box split before and after Python evaluation!',
  },
  'fn-streaming-watermark-merge': {
    useCaseWhereAndWhy:
      'Use `.withWatermark("event_ts", "10 minutes")` on every streaming stateful aggregation/dedup + Delta `MERGE INTO` (`foreachBatch`) to bound late event memory forever cleanly.',
    productionImpact:
      '**NO WATERMARK = GUARANTEED OOM EVENTUALLY:** Without a watermark cutoff, RocksDB / HDFS State Store retains every key from Day 1 until Executor state RAM or checkpoint compaction collapses!',
    driverMemoryDepth:
      'Micro-batch Coordinator (`StreamExecution`) plans incremental micro-batches every trigger on Driver JVM, committing offsets atomically to `_spark_metadata` / `commits/` checkpoint logs.',
    executorMemoryDepth:
      'State keys live inside Executor off-heap native **RocksDB** instances (`spark.sql.streaming.stateStore.providerClass`) plus small JVM cache. Delta `MERGE INTO` uses `BroadcastHashJoin`/`SortMergeJoin` to rewrite affected Parquet files.',
    callBoundarySummary:
      'Continuous loop: `SparkSession.readStream` launches persistent Driver micro-batch polling thread (`trigger`), scheduling micro-jobs across `SparkContext` Executors indefinitely until `.stop()`.',
    sparkSessionScopeNote:
      'Each `StreamingQuery` runs asynchronously inside the Driver’s `SparkSession.streams` registry with its own isolated Watermark state & checkpoint directory.',
    sparkUiAppearanceWhy:
      'Activates the **`Streaming` tab** (Input Rate vs Process Rate, Batch Duration stack, **Number of Total State Rows** in RocksDB) AND logs 1 new `Job` on the `Jobs` tab per micro-batch!',
    dagReadingGuide:
      '`SQL / DataFrame` displays **`StateStoreRestore`** -> **`HashAggregate`** -> **`StateStoreSave`** boxes on every micro-batch.',
  },
  'fn-filter-pushdown': {
    useCaseWhereAndWhy:
      'Write SARGable `.filter()` predicates directly on raw partitioned/sorted columns (`event_date >= "2026-12-01"`, `amount > 100`) instead of wrapping columns in functions (`year(dt) == 2026`) or Python UDFs so Catalyst pushes checks into storage!',
    productionImpact:
      'Pushes `PartitionFilters` and Parquet `PushedFilters` down to disk: skips 95%+ folders and RowGroups BEFORE opening compressed pages!',
    driverMemoryDepth:
      'Catalyst `PushDownPredicate` runs on Driver JVM during Planning (`< 1 ms`) and prunes non-matching metadata directories in `InMemoryFileIndex`.',
    executorMemoryDepth:
      'Executors read only surviving Parquet ColumnChunks (`VectorizedParquetRecordReader`) and immediately skip filtered RowGroups inside `*(1) Filter` without decoding unused rows.',
    callBoundarySummary:
      'Driver Catalyst pushes filter AST nodes directly into `HadoopFsRelation` / `ParquetFileFormat` scan descriptors sent inside Stage 0 Tasks.',
    sparkSessionScopeNote:
      '`spark.sql.parquet.filterPushdown` and `spark.sql.optimizer.dynamicPartitionPruning.enabled` are session-level switches inside `SparkSession.conf`.',
    sparkUiAppearanceWhy:
      'Drastically drops **`Input Size / Records`** on `Stages` tab and shows **`number of files read: 12` (with `4,000 pruned`)** on the `SQL / DataFrame` `FileScan` box!',
    dagReadingGuide:
      'Inspect `FileScan parquet` metrics in `SQL` tab: verify `PartitionFilters` and `PushedFilters` are NON-EMPTY and precede downstream `Filter`!',
  },
  'fn-cache-persist-memory': {
    useCaseWhereAndWhy:
      'Use `df.persist(StorageLevel.MEMORY_AND_DISK)` ONLY when an expensive intermediate DataFrame is reused **2+ times** across branching Actions (ML iterations, multi-sink splits). Use `df.localCheckpoint(eager=True)` to break huge iterative DAG lineages!',
    productionImpact:
      'Prevents re-computing upstream joins/scans multiple times, BUT caching once-used data **WASTES Storage Memory and evicts Execution Shuffle RAM**, causing more Disk Spill!',
    driverMemoryDepth:
      'Driver `BlockManagerMaster` tracks every cached partition `(rdd_id_partitionId -> ExecutorHost)` block status in Driver Heap. Calling `.unpersist()` releases Driver tracking metadata & Executor memory.',
    executorMemoryDepth:
      'Occupies **Spark Unified Storage Pool**: cached partitions persist across Tasks (`InMemoryColumnarTableScan` compressed columnar bytes in Spark SQL `cache()`, or deserialized objects on Java RDDs) and spill evicted partitions to local SSD if `MEMORY_AND_DISK`.',
    callBoundarySummary:
      '`.cache()` is **LAZY** (`Marks logical cache plan in Driver SparkSession only — 0 bytes stored!`); ONLY the first Action triggers Executors to populate `BlockManager` RAM (`Storage` tab lights up!).',
    sparkSessionScopeNote:
      '`spark.catalog.cacheTable` & DataFrame `.cache()` register cached plans inside the active **`SparkSession` CacheManager**, backed physically by `BlockManager` on `SparkContext` Executors!',
    sparkUiAppearanceWhy:
      'Populates the **`Storage` tab** (`Fraction Cached 100%`, `Size in Memory / Disk`) AND turns upstream DAG nodes **BRIGHT GREEN DOT (`InMemoryTableScan`)** with **`Skipped`** stages when reused!',
    dagReadingGuide:
      'Look for the green `InMemoryTableScan` node on `SQL` / `Stages` DAG replacing the entire gray upstream scan/join tree!',
  },
  'fn-rollup-cube-pivot': {
    useCaseWhereAndWhy:
      'Use `groupBy().pivot("region", ["US", "IN", "JP"]).sum("amt")` cleanly with an explicit pivot list (`values` arg) for cross-tabs, and `rollup()` / `cube()` for multi-level BI subtotals.',
    productionImpact:
      'Omitting the explicit list on `.pivot("region")` triggers a **Hidden Extra Spark Job** scanning distinct values to Driver! Meanwhile `cube(c1, c2, c3, c4)` uses `ExpandExec` to **multiply row count by $2^4 = 16x$** before shuffling!',
    driverMemoryDepth:
      'Without pivot values specified, Driver runs a preliminary distinct Job, collects ALL distinct category strings to **Driver Heap**, and builds output columns (fails if distinct values > `spark.sql.pivotMaxValues = 10000`!).',
    executorMemoryDepth:
      '`ExpandExec` clones every input row $2^k$ times in Executor memory just BEFORE Shuffle Write (`BytesToBytesMap`), driving massive Shuffle Write volume and Execution Memory spill if dimensions > 4!',
    callBoundarySummary:
      'Dynamic `pivot(col)` without values list triggers an immediate **Eager Hidden Action Job** inside Driver `SparkSession` BEFORE returning the lazy DataFrame!',
    sparkSessionScopeNote:
      'Capped by `spark.sql.pivotMaxValues` (`10000`) inside active `SparkSession.conf` to guard Driver Heap from high-cardinality pivot explosions.',
    sparkUiAppearanceWhy:
      'Unbounded `.pivot()` shows an **extra tiny Job #0** (`pivot` distinct collect) BEFORE your real aggregation Job! `cube()` shows output rows exploding `16x` out of **`Expand`** on SQL DAG!',
    dagReadingGuide:
      'Watch `SQL / DataFrame` DAG for the purple **`Expand`** operator multiplying rows (`1M -> 16M`) right before `Exchange` -> `HashAggregate`.',
  },
  'fn-sort-orderby': {
    useCaseWhereAndWhy:
      'Use `.sortWithinPartitions()` when preparing sorted Parquet RowGroups before writes (Zero Shuffle!), and reserve global `.orderBy()` ONLY for final small reports / windowed rankings (`LIMIT`).',
    productionImpact:
      'Global `orderBy()` executes a **2-Pass `RangePartitioner` Shuffle**: Stage 0 samples partitions to Driver, Stage 1 shuffles all rows into sorted ranges, then TimSorts every partition — often followed by `limit(N)`!',
    driverMemoryDepth:
      '`RangePartitioner` draws random reservoir samples across partitions and collects boundary arrays onto Driver JVM Heap to compute even range splits!',
    executorMemoryDepth:
      '`UnsafeExternalRowSorter` sorts raw pointers (`16-byte [prefix + recordPtr]` arrays!) inside off-heap Unified Execution RAM so pointer comparisons run CPU-cache friendly; spills sorted runs to NVMe if RAM fills.',
    callBoundarySummary:
      'If sorting globally (`orderBy`), Stage 0 Action executes `RangePartitioner` sampling -> returns split bounds to Driver -> Driver schedules Stage 1 Range-Exchange + TimSort!',
    sparkSessionScopeNote:
      '`spark.sql.execution.sortBeforeRepartition` & Execution Spill thresholds live inside `SparkSession.conf`; pointer sorting runs inside Executor `TaskMemoryManager` scope.',
    sparkUiAppearanceWhy:
      'Global `orderBy()` shows **an extra sampling stage/job** + `Exchange rangepartitioning` shuffle + `Sort` box on SQL DAG. `.sortWithinPartitions()` shows **1 single Stage & `0 B` Shuffle**!',
    dagReadingGuide:
      '`Exchange rangepartitioning(col ASC)` -> `*(2) Sort` (`orderBy`) vs `*(1) Sort` inside same Stage (`sortWithinPartitions`).',
  },
  'fn-storage-formats-crypto': {
    useCaseWhereAndWhy:
      'Use **Parquet + Zstd** for general analytical Delta/Iceberg lakes, **ORC** for legacy Hive wide-string tables, **Avro** for streaming append/Schema Registry logs, and **Parquet Modular Encryption (`PARE`)** when masking PII columns (`ssn`, `card`) cleanly per KMS policy!',
    productionImpact:
      'Compressing pages cleanly inside Parquet Zstd cuts S3 storage & reads 4x–8x, while Parquet Modular Encryption encrypts ONLY sensitive columns (`AES-GCM + KMS DEK caching`) leaving non-PII queries completely unblocked.',
    driverMemoryDepth:
      'Driver commits final Parquet footers (`_SUCCESS` / `_delta_log/*.json`) and initializes KMS envelope policy (`parquet.encryption.kms.client.class`) in Driver session config.',
    executorMemoryDepth:
      'Executors cache unwrapped 128/256-bit **DEK** keys briefly in RAM (`parquet.encryption.cache.lifetime.seconds`) to decrypt Pages at wire speed via CPU **AES-NI** hardware instructions without flooding KMS! Native Zstd page compression runs inside `memoryOverhead`.',
    callBoundarySummary:
      'Driver plans output partitions & KMS envelope key wrapping instructions -> Executors write encrypted ColumnChunks & `PARE` footers concurrently straight from off-heap buffers to object storage.',
    sparkSessionScopeNote:
      'Format & Parquet encryption keys (`parquet.crypto.factory.class`, column key mappings) are configured per **`SparkSession` Hadoop config** (`spark.conf` / `hadoopConfiguration`), enforcing per-session KMS ACLs!',
    sparkUiAppearanceWhy:
      'Appears as a final write Stage (`InsertIntoHadoopFsRelationCommand` / `SaveDataFrame`): check **`Output Size / Records`** & **`File Size`** on SQL tab to ensure healthy 128–512 MB files (no tiny-file storm!).',
    dagReadingGuide:
      '`SQL / DataFrame` terminates at `Execute InsertIntoHadoopFsRelationCommand` (or `DeltaInvariantChecks` -> Parquet/ORC writer inside each Task).',
  },
  'fn-na-handling': {
    useCaseWhereAndWhy:
      'Use `fillna()`, `dropna(subset=...)`, and `replace()` at data ingestion cleanup boundaries before joins or ML pipelines so missing keys don’t skew joins or corrupt float math with `NaN`.',
    productionImpact:
      'Zero network shuffle (`WholeStageCodegen *(1)`). Specifying `subset=` on `dropna` prevents unintended deletion of valid rows while turning `dropna` on join keys into Parquet `IsNotNull` pushdown!',
    driverMemoryDepth:
      'Minimal Driver RAM: `fillna(dict)` iterates schema fields in Driver JVM (`< 1 ms`) building typed `Coalesce/CaseWhen` expressions.',
    executorMemoryDepth:
      'Operates straight on `UnsafeRow` null bitmasks in Execution registers (`< 1 CPU cycle` bit check) with nearly zero Heap GC overhead.',
    callBoundarySummary:
      'Lines run as lazy Py4J expression trees inside Driver `SparkSession` until an Action streams filtered/filled `UnsafeRow` partitions across Executor Tasks.',
    sparkSessionScopeNote:
      'Schema nullability checks & NaN handling run per DataFrame inside your active `SparkSession`; ANSI checks if enabled govern strict type casting during fills.',
    sparkUiAppearanceWhy:
      'Runs invisibly inside Stage 0 map Tasks (`Scan -> Filter (IsNotNull) -> Project`) with 0 B Shuffle Read/Write and flat GC Time.',
    dagReadingGuide:
      '`FileScan parquet` shows `PushedFilters: [IsNotNull(key)]` pushed by `.dropna(subset=...)`, followed by `*(1) Filter` and `Project`.',
  },
  'fn-isin-between': {
    useCaseWhereAndWhy:
      'Use `.isin(...)` and `.between(low, high)` for clean categorical/range filtering (< 500 values), and switch immediately to `.join(broadcast(ids), ..., "left_semi")` when filtering against thousands/millions of IDs.',
    productionImpact:
      'Small `isin`/`between` compiles to O(1) `InSet` and Parquet Min/Max skipping (`0 B` shuffle). Giant Python `isin(500k_list)` explodes Driver AST compile times unless replaced with `left_semi` BroadcastHashJoin.',
    driverMemoryDepth:
      'Critical contrast: small `isin` takes `< 5 KB` on Driver, while passing 200k Python elements inside `isin()` eats hundreds of MBs of Driver Heap serializing expressions per task!',
    executorMemoryDepth:
      '`between` and `InSet` evaluate inside off-heap registers; `left_semi` stores 1 read-only `HashedRelation` broadcast table per Executor in Execution/BlockManager RAM.',
    callBoundarySummary:
      'Driver compiles `InSet` literals directly into Task bytecode or dispatches Stage 0 broadcast build + Stage 1 probe for `left_semi` joins.',
    sparkSessionScopeNote:
      '`spark.sql.optimizer.inSetConversionThreshold` and `autoBroadcastJoinThreshold` live on active `SparkSession.conf`.',
    sparkUiAppearanceWhy:
      'Small `isin`/`between` shows 1 single map Stage with high input row reduction; `left_semi` shows a parallel `BroadcastExchange` side branch feeding `BroadcastHashJoin`!',
    dagReadingGuide:
      'Watch `PushedFilters: [In(country, [US,IN,JP]), GreaterThanOrEqual(age,18)]` inside `FileScan parquet` on the SQL DAG.',
  },
  'fn-substring-pad': {
    useCaseWhereAndWhy:
      'Use `substring`, `instr`, `lpad`, and `rpad` instead of heavy regex functions whenever parsing fixed-position product codes, account IDs, or normalizing 9-digit padded strings.',
    productionImpact:
      'Runs 3x–5x faster CPU than regex engines inside `WholeStageCodegen *(1)` with zero shuffle exchange.',
    driverMemoryDepth:
      'Minimal (`< 2 KB`) static expression nodes inside Catalyst Project plan on Driver.',
    executorMemoryDepth:
      'Reads/slices `UTF8String` byte spans directly in L1/L2 CPU cache; modest Young Gen turnover only when padding/allocating long strings.',
    callBoundarySummary:
      'Py4J creates Catalyst string expressions on Driver `SparkSession`; Executor runs native JVM `UTF8String` slice routines per row inside Tasks.',
    sparkSessionScopeNote:
      '1-based SQL indexing obeys ANSI SQL semantics configured on `SparkSession`.',
    sparkUiAppearanceWhy:
      'Appears as fast green **Computing Time** inside 1 map Stage with `0 B` Shuffle Read/Write.',
    dagReadingGuide:
      'Fused directly inside `*(1) Filter` (`instr > 0`) and `*(1) Project` (`substring`, `lpad`) on the SQL DAG.',
  },
  'fn-map-functions': {
    useCaseWhereAndWhy:
      'Use `create_map`, `str_to_map`, and `element_at` when storing semi-structured dynamic key-value tags (`utm_source`, HTTP params, JSON dicts) cleanly inside native Parquet Map columns.',
    productionImpact:
      'Narrow CPU transformation (`0` Shuffle). Reading keys/values from `UnsafeMapData` avoids Python dict unpickling and repeated JSON scanning.',
    driverMemoryDepth:
      'Lightweight Catalyst schema binding (`MapType(StringType, StringType)`) inside Driver LogicalPlan.',
    executorMemoryDepth:
      'Stores contiguous `[keyArray | valueArray]` inside off-heap `UnsafeMapData` binary chunks—preventing massive Java `HashMap` GC overhead.',
    callBoundarySummary:
      'Lazy Driver AST construction until Action streams Tasks computing `str_to_map` / `element_at` directly inside Executors.',
    sparkSessionScopeNote:
      '`spark.sql.ansi.enabled` controls out-of-bounds index/missing-key behavior inside your active `SparkSession`.',
    sparkUiAppearanceWhy:
      'Single-stage narrow pipeline (`0 B` shuffle) with tight GC profile compared to UDF `json.loads()` dictionaries.',
    dagReadingGuide:
      'Compiled straight inside `*(1) Project [str_to_map(...), element_at(...)]` on SQL / DataFrame DAG.',
  },
  'fn-hash-ids': {
    useCaseWhereAndWhy:
      'Use `xxhash64()` for fast deterministic integer surrogate keys & CDC row comparison hashes, `sha2(..., 256)` for irreversible PII masking, and reserve `monotonically_increasing_id()` strictly when partition-scoped temporary IDs suffice.',
    productionImpact:
      '`xxhash64` runs narrow bitwise math in primitive CPU registers! Caution: `monotonically_increasing_id()` is non-deterministic and blocks Catalyst pushdown rewrites across it!',
    driverMemoryDepth:
      'Non-deterministic markers force Catalyst to isolate downstream plans; keep pipelines simple or cache if reusing monotonic IDs twice.',
    executorMemoryDepth:
      '`xxhash64` creates zero strings (`8-byte long`), while `sha2` allocates 64-byte hex `UTF8String` values per row.',
    callBoundarySummary:
      'Driver marks determinism attribute in Catalyst plan; Task threads execute deterministic CPU hashing or read `TaskContext.partitionId()` bit offsets locally.',
    sparkSessionScopeNote:
      '`spark.sql.function.sha2` and deterministic plan flags live in active `SparkSession` Catalyst rules.',
    sparkUiAppearanceWhy:
      '1 Stage Narrow Map (`0 B` shuffle). If calling `monotonically_increasing_id()` then filtering, SQL DAG shows Filter sitting ABOVE Project (Pushdown blocked!).',
    dagReadingGuide:
      'Inspect `Filter` position relative to `Project` on SQL DAG — `xxhash64` pushes filters underneath cleanly while non-deterministic IDs block pushdown.',
  },
  'fn-first-last-ntile': {
    useCaseWhereAndWhy:
      'Use `last(col, ignorenulls=True)` over cumulative windows for IoT/financial forward-filling (`carry last known price/status`), and `ntile(N)` for customer value tiers/quartiles without manual percentile UDFs.',
    productionImpact:
      'Forces **Shuffle by `partitionBy` -> TimSort by `orderBy` -> WindowExec scan**. Grouping multiple functions on the identical `WindowSpec` merges cleanly into ONE single shuffle!',
    driverMemoryDepth:
      'Driver Optimizer checks `EnsureRequirements` to schedule `Exchange -> Sort -> Window` stages.',
    executorMemoryDepth:
      '`UnsafeExternalRowSorter` consumes Unified Execution Memory during Sort; `ntile` tracks full partition lengths inside `ExternalAppendOnlyUnsafeRowArray`, spilling to SSD on giant skewed keys.',
    callBoundarySummary:
      'Driver compiles unified `WindowExec`; Stage 0 shuffles by `partitionBy`, Stage 1 sorts & slides rows inside Executor Tasks.',
    sparkSessionScopeNote:
      'Shuffle partitions & AQE skew mitigation govern Stage 1 execution inside that `SparkSession`.',
    sparkUiAppearanceWhy:
      'Shows **2 Stages (`Exchange` Shuffle Write -> `Sort + WindowExec`)**. Watch `Duration max` vs median percentiles if one skewed key dominates `partitionBy`.',
    dagReadingGuide:
      'One shared `Exchange hashpartitioning` -> `Sort` -> single `Window [last(...), ntile(4)]` operator box on SQL DAG!',
  },
  'fn-sample-limit': {
    useCaseWhereAndWhy:
      'Use `.sample()` for cheap unbiased skew debugging or random subsets, `.randomSplit()` for reproducible ML train/test splits, and strictly tiny `.limit(20)` previews (NOT `.limit(5_000_000).collect()`!).',
    productionImpact:
      '`.sample()` is 100% map-only (`0 B` shuffle). Beware `.limit(N)` forces a `CollectLimit` single-partition collection to Driver if combined with `.collect()`, and `.randomSplit()` triggers hidden partition sorts!',
    driverMemoryDepth:
      '**High Risk on `.limit(N).collect()`:** Pulls N rows through Netty into Driver JVM Heap (`driver.maxResultSize`) -> unpickles into Python `Row` dicts causing frequent Driver OOM!',
    executorMemoryDepth:
      '`Sample` allocates tiny RNG state; `LocalLimit` truncates task streams early so downstream executors avoid scanning unnecessary partitions.',
    callBoundarySummary:
      '`.sample()` stops in Driver until Action; `.limit(N).collect()` actively pulls surviving Executor partition batches BACK across Netty socket into Driver RAM!',
    sparkSessionScopeNote:
      '`spark.driver.maxResultSize` (`1 GB` default) and `spark.sql.limit.scaleUpFactor` are configured on active `SparkSession / SparkContext`.',
    sparkUiAppearanceWhy:
      '`sample()` + write runs 1 clean stage. `limit(N).collect()` runs incremental `CollectLimit` jobs reading 1 -> 4 -> 16 partitions dynamically until N rows return!',
    dagReadingGuide:
      'Look on SQL DAG for `Sample` (Narrow) vs `CollectLimit` (SinglePartition pull back to Driver).',
  },
  'fn-tempview-sql': {
    useCaseWhereAndWhy:
      'Use `createOrReplaceTempView()` + `spark.sql(..., args={})` when combining readable multi-CTE SQL analytics (`MERGE INTO`, window reports) cleanly with modular PySpark DataFrames inside ONE Catalyst pipeline!',
    productionImpact:
      'Zero performance penalty vs PySpark DataFrame API and **zero memory copy** (`createOrReplaceTempView` creates a logical pointer only!). Always use parameterized `args={}` to block SQL injection.',
    driverMemoryDepth:
      'Stores a tiny logical view entry (`< 1 KB`) inside Driver `SparkSession.catalog` (`SessionCatalog`) hash map.',
    executorMemoryDepth:
      'Identical Tungsten off-heap / Shuffle execution to native DataFrames — Catalyst pushes filters seamlessly across the TempView boundary down to Parquet!',
    callBoundarySummary:
      'Line 1 (`createOrReplaceTempView`) stops 100% inside Driver `SparkSession.catalog` (zero cluster communication); Line 2 Action executes full Cluster Plan!',
    sparkSessionScopeNote:
      '**Exact Scope Boundary:** Temporary views (`createOrReplaceTempView`) are visible **ONLY inside that single `SparkSession`**! Use `createOrReplaceGlobalTempView` (`global_temp.view`) to share across multiple sessions on the same `SparkContext`.',
    sparkUiAppearanceWhy:
      'SQL queries appear in Spark UI identically to DataFrame pipelines — showing full SQL DAG, `PushedFilters`, and Stage timelines under `SQL / DataFrame`!',
    dagReadingGuide:
      'Catalyst expands the TempView pointer inline before Optimization — so SQL DAG shows `FileScan -> Filter -> HashAggregate` with ZERO view overhead node!',
  },
};
