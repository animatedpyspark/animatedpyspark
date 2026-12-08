import type { SqlCornerCase } from './sqlGuidesExtra1';

export interface FunctionCornerBundle {
  problemStatement: string;
  cornerCases: SqlCornerCase[];
}

export const FUNCTIONS_CORNER_CASES: Record<string, FunctionCornerBundle> = {
  'fn-read-scan': {
    problemStatement:
      'Loading multi-terabyte cloud lakes naively (without explicit schemas or columnar Parquet stats) causes double full-file scans (`inferSchema=True`), single-core `.gz` stalls, and S3 listing delays on the Driver.',
    cornerCases: [
      {
        caseName: 'Unsplittable `.csv.gz` / `.json.gz` compression trap',
        behavior: 'Even on a 500-core cluster, a single 20 GB `.csv.gz` runs on **1 single CPU core** (`1 Partition`) because standard Gzip streams cannot seek to mid-file offsets!',
      },
      {
        caseName: 'Driver `InMemoryFileIndex` listing OOM on millions of small files',
        behavior: 'Listing 5M small uncompacted S3 files caches ~1.5 GB of file metadata strings inside Driver Heap, triggering pre-stage White Gaps on Spark UI.',
      },
      {
        caseName: 'Corrupt JSON/CSV line handling (`mode`)',
        behavior: 'Default `PERMISSIVE` sets corrupt rows to `NULL`; `DROPMALFORMED` deletes them quietly; `FAILFAST` throws immediately on malformed syntax.',
      },
      {
        caseName: '`mergeSchema=True` scans every Parquet footer on the Driver',
        behavior: 'Enabling `mergeSchema=True` across 100k Parquet files can stall Driver planning for minutes — rely on Iceberg/Delta catalog schemas instead.',
      },
    ],
  },
  'fn-withcolumns-select': {
    problemStatement:
      'Transforming dozens of columns cleanly is a staple of feature pipelines, yet chaining `.withColumn()` in Python loops explodes Catalyst’s Driver AST tree exponentially (`O(N^2)`).',
    cornerCases: [
      {
        caseName: '200+ Chained `withColumn()` Loop -> Driver StackOverflow / Hang',
        behavior: 'Each `withColumn` wraps another `Project` node around the plan. Replace loops with ONE `df.withColumns({...})` (Spark 3.3+) or `df.select([...])`.',
      },
      {
        caseName: 'Referencing a newly added column inside the SAME `withColumns()` dict!',
        behavior: '`df.withColumns({"a": x + 1, "b": col("a") * 2})` works in Spark 3.3+ ONLY because `withColumns` resolves dependencies, whereas inside single `.select()`, referencing sibling aliases fails!',
      },
      {
        caseName: 'Overwrite silently drops previous column with same name (case-insensitive)',
        behavior: '`withColumn("Salary", ...)` overwrites existing `"salary"` when `caseSensitive=false`.',
      },
      {
        caseName: 'Column order shifts when replacing vs appending',
        behavior: 'Replacing updates in-place; adding new names appends at the far right of schema.',
      },
    ],
  },
  'fn-repartition-coalesce': {
    problemStatement:
      'Wrong partition counts stall clusters: too many tiny partitions spend 80% runtime in Driver Task scheduling RPC overhead, while too few partitions cause Executor Memory spills and idle cores.',
    cornerCases: [
      {
        caseName: '`df.coalesce(1)` kills UPSTREAM stage parallelism too!',
        behavior: 'Wait — placing `coalesce(1)` right after heavy transformations forces the **entire upstream pipeline** in that stage onto 1 single core! Use `repartition()` or write with AQE `coalescePartitions`.',
      },
      {
        caseName: '`df.coalesce(1000)` NEVER increases partition count!',
        behavior: 'On a 50-partition DataFrame, `coalesce(1000, shuffle=False)` stays at **50 partitions** silently! Use `repartition(1000)` to fan UP.',
      },
      {
        caseName: '`repartition(col)` vs `repartition(N, col)` hash skewness',
        behavior: 'If `NULL` or 1 hot tenant holds 70% of rows, `repartition("tenant")` creates 1 giant partition that crashes an Executor!',
      },
      {
        caseName: '`repartition()` destroys upstream `.sortWithinPartitions()` ordering',
        behavior: 'Always call `sortWithinPartitions` AFTER final `repartition`.',
      },
    ],
  },
  'fn-when-coalesce-cast': {
    problemStatement:
      'Dirty raw ingestion mixes NULLs, IEEE `NaN`s, empty strings, and mixed numeric strings — leading to silent `NULL` arithmetic, dropped filter rows, or ANSI crashes.',
    cornerCases: [
      {
        caseName: 'Three-valued SQL NULL comparisons (`x != "US"` drops `NULL`s!)',
        behavior: '`NULL != "US"` evaluates to `UNKNOWN` (filtered out just like `False`!). Use `.eqNullSafe()` / `coalesce` when nulls must match/survive.',
      },
      {
        caseName: 'Omitting `.otherwise()` produces `NULL` on fallback',
        behavior: 'All unmatched rows inside `when(...)` without `.otherwise()` become `NULL`.',
      },
      {
        caseName: 'Float `NaN` ignores `coalesce()` (`nanvl` / `isnan` required)',
        behavior: 'IEEE `Float("nan")` passes cleanly right through `coalesce(col, 0)`.',
      },
      {
        caseName: 'ANSI Mode strict cast failures (`"abc".cast("int")`)',
        behavior: 'Fails job in Spark 4.0 / `ansi=true` unless guarded via `try_cast`.',
      },
    ],
  },
  'fn-strings-regex': {
    problemStatement:
      'Normalizing raw logs, phone numbers, URLs, and semi-structured tokens with Python `re` UDFs serializes every row out of JVM Tungsten memory into slow single-core Python interpreters.',
    cornerCases: [
      {
        caseName: '`split(col, ".")` Regex Dot Trap',
        behavior: '`.` and `|` are Regex metacharacters! Always escape `r"\\."` / `r"\\|"`.',
      },
      {
        caseName: 'Zero-based (`regexp_extract(..., 0)`) vs Capture Groups (`1, 2...`)',
        behavior: '`idx=0` returns the entire regex match; `idx=1` returns 1st `(...)` group; non-matching strings return **`""` empty string**, NOT `NULL`!',
      },
      {
        caseName: 'ReDoS exponential backtracking freezes Executors at 100% CPU',
        behavior: 'Nested quantifiers `(.*)*` spin infinitely on tricky non-matching lines.',
      },
      {
        caseName: 'Trim only removes ASCII spaces `0x20` by default',
        behavior: 'Clean `\t`, `\r`, `\n` explicitly via `regexp_replace`.',
      },
    ],
  },
  'fn-dates-timestamps': {
    problemStatement:
      'Global distributed datasets suffer off-by-hours timezone bugs, Proleptic Gregorian formatting crashes (`MM` vs `mm`), and slow partition scans when date columns are wrapped inside functions.',
    cornerCases: [
      {
        caseName: '`spark.sql.session.timeZone` silently shifts Timestamp wall-clock strings!',
        behavior: 'Parquet stores UTC microseconds; `.show()` / `hour()` renders using the active `SparkSession` timezone! Always pin `spark.conf.set("spark.sql.session.timeZone", "UTC")`.',
      },
      {
        caseName: '`year(dt) == 2026` can defeat Parquet Min/Max pushdown',
        behavior: 'Rewrite cleanly as `dt >= "2026-01-01" AND dt < "2027-01-01"` (SARGable range predicate).',
      },
      {
        caseName: '`datediff(end, start)` truncates time-of-day completely',
        behavior: 'Computes calendar date difference ignoring HH:MM:SS (`23:59` -> `00:01` returns 1 day!).',
      },
      {
        caseName: 'Spark 3+ strict Java `DateTimeFormatter` (`"YYYY"` vs `"yyyy"`)',
        behavior: 'Week-year `"YYYY"` or `"mm"` minutes in month slot throws `DateTimeParseException`.',
      },
    ],
  },
  'fn-agg-distinct-collect': {
    problemStatement:
      'Rolling up billion-row datasets naively using `countDistinct` or hot-key `collect_list()` triggers dual full-cluster network shuffles, ObjectHashAggregate JVM heap exhaustion, and `2 GB ByteBuffer` limits.',
    cornerCases: [
      {
        caseName: '`collect_list` forces non-Tungsten `ObjectHashAggregate` in JVM Heap',
        behavior: 'Disables WholeStageCodegen! Collecting huge lists per hot key triggers severe G1GC stops & Executor OOM.',
      },
      {
        caseName: '`approx_count_distinct(col, rsd=0.05)` swaps 2 Shuffles for 1.5 KB HLL Sketch',
        behavior: 'Runs in 1 fast Shuffle with constant memory regardless of billion-row cardinality.',
      },
      {
        caseName: '`collect_list` order is random unless wrapped in `array_sort`',
        behavior: 'Different partition execution speeds shuffle array elements arbitrarily across runs.',
      },
      {
        caseName: 'Skewed group key (`country IS NULL`) starves 1 Reducer core',
        behavior: 'Salt keys (`salt_key + groupBy -> re-aggregate`) or filter nulls early!',
      },
    ],
  },
  'fn-window-ranking-frames': {
    problemStatement:
      'Ranking, deduplication (`rn == 1`), running totals, and period comparisons (`lag/lead`) previously required costly multi-pass self-joins across intermediate datasets.',
    cornerCases: [
      {
        caseName: 'Missing `.partitionBy(...)` triggers `Exchange SinglePartition` OOM!',
        behavior: 'Forces 100% of dataset rows into ONE task slot on ONE Executor!',
      },
      {
        caseName: 'Default frame switches to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` when `orderBy` is present!',
        behavior: '`last()` or `sum()` with `orderBy` ONLY inspects up to Current Row (AND ties share Current Row in `RANGE` mode!) unless explicit `rowsBetween(...)` is set!',
      },
      {
        caseName: '`rank()` vs `dense_rank()` vs `row_number()` tie behavior',
        behavior: '`rank`: `1,1,3`; `dense_rank`: `1,1,2`; `row_number`: `1,2,3`.',
      },
      {
        caseName: 'Skewed `partitionBy` spills `ExternalAppendOnlyUnsafeRowArray` to NVMe',
        behavior: 'One user with 50M events triggers multi-GB sort/window spill.',
      },
    ],
  },
  'fn-arrays-higher-order': {
    problemStatement:
      'Modifying elements inside nested Arrays historically forced `explode -> filter/math -> groupBy(collect_list)` pipelines that blew up memory 100x over Shuffles.',
    cornerCases: [
      {
        caseName: '`explode()` silently deletes rows with `null` or empty `[]` arrays',
        behavior: 'Use **`explode_outer()`** / **`posexplode_outer()`** to preserve every parent row.',
      },
      {
        caseName: '`transform()` / `filter()` run in native JVM despite looking like Python `lambda`!',
        behavior: 'Zero Python worker fork; symbolic Catalyst trace compiles lambda to Java loop — NEVER call arbitrary Python libraries like `json.loads()` inside Higher-Order lambdas!',
      },
      {
        caseName: 'Python closure variable capture freezes scalar value at planning time',
        behavior: 'Works cleanly for scalar constants, cannot mutate external Python lists per row.',
      },
      {
        caseName: 'Dual independent `explode()` creates N×M row amplification',
        behavior: 'Zip parallel arrays first with `arrays_zip(a, b)` before exploding once!',
      },
    ],
  },
  'fn-json-struct': {
    problemStatement:
      'Parsing variable-schema webhook payloads column-by-column using repeated `get_json_object()` calls re-scans massive JSON strings 10–20 times per row inside Executor CPUs.',
    cornerCases: [
      {
        caseName: 'Single `from_json(col, schema)` parses JSON ONCE (5x–10x faster than multiple `get_json_object`)',
        behavior: 'Outputs typed Struct directly cleanly enabling nested Parquet pruning later.',
      },
      {
        caseName: '`get_json_object` ALWAYS returns `StringType` (even integers & booleans!)',
        behavior: 'Explicit `.cast("double")` / `.cast("int")` required for arithmetic.',
      },
      {
        caseName: 'Schema mismatch inside `from_json` sets whole Struct to `NULL` (`PERMISSIVE`)',
        behavior: 'One wrong field type inside corrupt JSON can null the ENTIRE parsed struct unless captured via `columnNameOfCorruptRecord`!',
      },
      {
        caseName: '`schema_of_json(lit("{...}"))` vs collecting dynamic schemas safely',
        behavior: 'Infers struct DDL deterministically from a sample JSON string.',
      },
    ],
  },
  'fn-joins-union': {
    problemStatement:
      'Joining huge tables without sizing awareness causes 10 TB network Shuffles (`SortMergeJoin`), NULL-key skew hangs, Broadcast Driver OOMs, or corrupted positional `.union()` column swaps!',
    cornerCases: [
      {
        caseName: 'NULL keys NEVER match on `==` (`c1 == c2`), use `eqNullSafe()` (`<=>`) if `NULL == NULL` should join!',
        behavior: 'Standard equijoin drops NULL join rows; `c1.eqNullSafe(c2)` treats two NULLs as equal cleanly.',
      },
      {
        caseName: 'Broadcast (`broadcast(df)`) pulls ENTIRE table to **Driver JVM Heap** first!',
        behavior: 'Force-broadcasting a 4 GB table exceeds `spark.driver.maxResultSize` or `spark.driver.memory`, crashing the Driver!',
      },
      {
        caseName: '`df1.union(df2)` aligns by POSITION (silently swapping swapped columns!), NOT Name!',
        behavior: 'ALWAYS use **`df1.unionByName(df2, allowMissingColumns=True)`** so schema evolution never corrupts `(amount, tax)` columns!',
      },
      {
        caseName: 'Missing join key or Cartesian `crossJoin` without condition',
        behavior: 'Triggers `AnalysisException: Detected implicit cartesian product` unless explicit `.crossJoin()` is invoked.',
      },
    ],
  },
  'fn-udf-arrow-ipc': {
    problemStatement:
      'When Python libraries (Scikit-Learn, custom tokenizers, crypto) are needed inside Spark, naive `@udf` row serialization stalls CPU 100x while vectorized `@pandas_udf` / `mapInPandas()` risk Executor `OOMKilled Exit 137` if misconfigured.',
    cornerCases: [
      {
        caseName: 'Black-box Python `@udf` disables Catalyst Pushdown & breaks `WholeStageCodegen`!',
        behavior: 'Predicate filters below a Python `@udf` cannot skip Parquet files; always run built-in SQL filters BEFORE UDFs.',
      },
      {
        caseName: 'Container `OOMKilled (Exit 137)` happens in Python RAM (`memoryOverhead`), NOT JVM Heap!',
        behavior: 'Forked `python3` workers live outside `spark.executor.memory`! Tune `spark.executor.memoryOverhead` + `maxRecordsPerBatch` (`10,000` default -> lower to `2,000` for wide string/embedding batches!).',
      },
      {
        caseName: 'Closing over `spark` / `DataFrame` inside `@udf` throws `PicklingError`',
        behavior: 'Executors have zero `SparkSession` reference; only broadcast small lookup dicts cleanly.',
      },
      {
        caseName: '`StructType` return schemas vs Nullable type mismatches raise Arrow IPC crashes',
        behavior: 'Ensure Pandas Series returned match the exact declared PySpark return type (`DoubleType` vs `LongType`).',
      },
    ],
  },
  'fn-streaming-watermark-merge': {
    problemStatement:
      'Continuous event streams with out-of-order late mobile events either drop late traffic blindly OR retain state forever in memory until RocksDB / Executors explode with OOM.',
    cornerCases: [
      {
        caseName: 'Stateful aggregation/dedup WITHOUT `.withWatermark()` = Infinite Memory Leak!',
        behavior: 'Spark keeps every key from Day 1 forever unless `withWatermark("event_ts", ...)` establishes an eviction threshold.',
      },
      {
        caseName: '`append` output mode requires watermark BEFORE emitting grouped windows',
        behavior: 'In `append` mode, Spark suppresses emitting a window row until `globalMaxEventTime - delay > windowEnd`! (`complete` or `update` emits incrementally every micro-batch).',
      },
      {
        caseName: 'Stream-Static vs Stream-Stream Join Watermark requirements',
        behavior: 'Left/Right outer stream-stream joins MUST set watermarks + range time conditions on BOTH sides cleanly for RocksDB eviction.',
      },
      {
        caseName: 'Micro-batch `foreachBatch` must be IDEMPOTENT across retries (`batch_id`)',
        behavior: 'Use Delta `MERGE INTO` (`whenNotMatchedInsert`) rather than blind `append()` so retried failed batches never duplicate rows!',
      },
    ],
  },
  'fn-filter-pushdown': {
    problemStatement:
      'Placing filters after joins/functions or filtering unindexed text wastes cluster money scanning 100% of 10 TB buckets when only 2% of rows were needed.',
    cornerCases: [
      {
        caseName: 'Wrapping partition columns in expressions (`month(dt) == 12`) kills Partition Pruning!',
        behavior: 'Write SARGable range predicates (`dt >= "2026-12-01" AND dt < "2027-01-01"`) so Catalyst skips whole storage folders.',
      },
      {
        caseName: 'OR across columns (`a > 5 OR b > 5`) fails Parquet Min/Max RowGroup skipping cleanly unless BOTH match',
        behavior: 'Parquet skips RowGroups cleanly primarily on conjunctive (`AND`) bounds; complex `OR` across unaligned columns scans widely.',
      },
      {
        caseName: 'Filtering after non-deterministic `rand()` / `monotonically_increasing_id()` blocks pushdown!',
        behavior: 'Catalyst refuses to push filters past non-deterministic nodes.',
      },
      {
        caseName: '`filter(col != "X")` silently drops rows where `col IS NULL`!',
        behavior: 'Include `| col.isNull()` or use `~col.eqNullSafe("X")` cleanly!',
      },
    ],
  },
  'fn-cache-persist-memory': {
    problemStatement:
      'Engineers either re-compute expensive 20-minute joins 4 times across branching actions OR overuse `.cache()` on 1-use tables — evicting Execution Shuffle memory and triggering heavy Disk Spill!',
    cornerCases: [
      {
        caseName: '`.cache()` is LAZY — nothing hits Storage RAM until an Action runs!',
        behavior: 'Calling `df.cache(); df.filter(...).count()` ONLY caches rows needed or forces scan depending on plan; wait for full Action to warm `Storage` tab!',
      },
      {
        caseName: 'Cached table read by `.limit(10)` leaves 99% partitions un-cached (`Fraction Cached 2%`)',
        behavior: 'Partial scan caches ONLY visited partitions cleanly.',
      },
      {
        caseName: 'Forgetting `.unpersist()` starves Unified Shuffle Execution Memory downstream',
        behavior: 'Always call `df.unpersist()` as soon as downstream fan-out completes.',
      },
      {
        caseName: '`MEMORY_ONLY` re-computes evicted partitions from scratch (`MEMORY_AND_DISK` is Spark SQL default!)',
        behavior: '`df.cache()` uses `MEMORY_AND_DISK_DESER` safely spilling evicted blocks to local SSD.',
      },
    ],
  },
  'fn-rollup-cube-pivot': {
    problemStatement:
      'Building multi-dimensional BI summaries (`cube`/`rollup`) or dynamic cross-tabs (`pivot`) unexpectedly multiplies shuffled bytes exponentially ($2^k$) or triggers secret pre-jobs that crash Drivers.',
    cornerCases: [
      {
        caseName: '`groupBy().pivot("col")` WITHOUT `values=[...]` fires a Hidden Eager Job to Driver!',
        behavior: 'Scans distinct category values to Driver Heap immediately (`capped at spark.sql.pivotMaxValues=10000`). Always pass explicit list `.pivot("region", ["US", "IN", "JP"])`!',
      },
      {
        caseName: '`cube(a, b, c, d, e)` duplicates input rows **`32x`** (`ExpandExec`) BEFORE Shuffle!',
        behavior: 'Keep `cube()` dimensions small (`<= 4`) or pre-aggregate fine-grained keys first!',
      },
      {
        caseName: 'Aggregated subtotals put `NULL` inside rolled-up dimension columns (ambiguous with real NULL keys!)',
        behavior: 'Use **`grouping("col")` / `grouping_id()`** cleanly to tell `SUBTOTAL NULL` (`1`) apart from an actual `NULL` data record (`0`)!',
      },
      {
        caseName: '`rollup(year, month)` order matters (Hierarchical), unlike `cube` (All combinations)',
        behavior: '`rollup(year, month)` yields `(year, month)`, `(year, null)`, `(null, null)` cleanly.',
      },
    ],
  },
  'fn-sort-orderby': {
    problemStatement:
      'Calling global `orderBy()` before Parquet writes triggers two extra cluster passes (Range Sampling Job + Full Network Shuffle) when local `sortWithinPartitions()` achieves equal Min/Max skipping with ZERO network cost!',
    cornerCases: [
      {
        caseName: '`.orderBy().write` does NOT preserve global file ordering cleanly across parallel output files!',
        behavior: 'Outputs multiple sorted files whose filenames alone aren’t globally merged — use `sortWithinPartitions()` for RowGroup pruning, OR `coalesce(1).orderBy()` only for tiny final exports!',
      },
      {
        caseName: 'Global `.orderBy()` runs a hidden **Stage 0 Sampling Job** before Shuffle',
        behavior: 'Draws partition samples via `RangePartitioner` to Driver to find balanced sort boundaries.',
      },
      {
        caseName: 'ASC vs DESC Null ordering defaults (`asc_nulls_first`, `desc_nulls_last`)',
        behavior: 'In SQL standard & Spark, ascending sort puts `NULL` FIRST unless `.asc_nulls_last()` is specified!',
      },
      {
        caseName: 'Wide string sort spills `UnsafeExternalRowSorter` to SSD cleanly',
        behavior: 'Only 16-byte `[prefix + pointer]` keys stay in hot CPU cache while large string values spill nicely if RAM fills.',
      },
    ],
  },
  'fn-storage-formats-crypto': {
    problemStatement:
      'Dumping petabytes in unindexed CSV/JSON bloats cloud storage 10x and exposes PII columns across the whole file when bucket-level KMS lets any analyst decrypt all columns together.',
    cornerCases: [
      {
        caseName: '`parquet.encryption.cache.lifetime.seconds = 0` DDoSes AWS KMS!',
        behavior: 'Disabling Executor DEK caching makes every task hit KMS over HTTP (`ThrottlingException`). Keep `3600` seconds cleanly.',
      },
      {
        caseName: 'Analyst WITHOUT `Key_PII` still queries non-PII columns cleanly on `PARE` files!',
        behavior: 'Provided `ssn` is omitted from `.select()` (pruned by Catalyst), Spark never asks KMS for `Key_PII`!',
      },
      {
        caseName: 'Over-partitioning by high-cardinality `user_id` creates millions of tiny Parquet files',
        behavior: 'Target coarse partition keys (`date`) + `sortWithinPartitions` for tight `128–512 MB` files.',
      },
      {
        caseName: 'Avro excels for Kafka/Schema Registry evolution; Parquet/ORC excel for columnar analytical scans',
        behavior: 'Avro cannot skip columns without reading whole records; Parquet skips whole 128 MB RowGroups cleanly.',
      },
    ],
  },
  'fn-na-handling': {
    problemStatement:
      'Production ingestion arrives with `None`, empty strings `""`, sentinel `"N/A"`, and IEEE `Float("nan")` mixed together — corrupting aggregations and skewing joins on NULL keys.',
    cornerCases: [
      {
        caseName: '`fillna(val)` strictly matches Column DataType (`String` ignores `Int`!)',
        behavior: 'Passing a scalar fills only compatible columns; use a dictionary `{col: typed_default}` for reliability.',
      },
      {
        caseName: '`isNull()` misses `Float("nan")`! Use `isnan()` OR `fillna()`',
        behavior: '`df.filter(col("amt").isNull())` skips `NaN` rows completely!',
      },
      {
        caseName: '`dropna()` with default `how="any"` deletes rows if ANY column in schema is NULL',
        behavior: 'ALWAYS scope via `subset=["primary_key"]` so optional sparse fields don’t wipe out valid rows!',
      },
      {
        caseName: 'Empty strings `""` survive `fillna()` untouched',
        behavior: 'Normalize via `df.replace("", None, subset=[...])` before `.fillna(...)`.',
      },
    ],
  },
  'fn-isin-between': {
    problemStatement:
      'Filtering against allow-lists (`isin`) using 500k IDs crashes Catalyst planning & balloons Task closure serialization sizes on Driver RAM.',
    cornerCases: [
      {
        caseName: '`col.isin(*huge_list)` > 50k items stalls Driver JVM AST & Task RPCs',
        behavior: 'Convert large allow-lists into a small DataFrame and run `df.join(broadcast(allow), "id", "left_semi")` instead!',
      },
      {
        caseName: '`between(a, b)` IS INCLUSIVE on BOTH endpoints (`>= a AND <= b`)',
        behavior: 'Unlike Python `range(1, 5)`, `.between(1, 5)` includes BOTH `1` and `5` — watch Timestamp date boundaries (`between("2026-01-01", "2026-01-31")` misses `2026-01-31 14:00:00` because bare date casts to `00:00:00`!)!',
      },
      {
        caseName: '`NULL` in `isin([1, 2, None])` NEVER matches `NULL` rows cleanly!',
        behavior: '`col("x").isin([1, None])` STILL yields `UNKNOWN` for rows where `x IS NULL`! Add `| col("x").isNull()` explicitly.',
      },
      {
        caseName: 'Negating `~col.isin(...)` drops `NULL` rows silently unless checked!',
        behavior: '`NOT IN` returns `UNKNOWN` whenever `col` is `NULL` (even worse if list contains `None`!).',
      },
    ],
  },
  'fn-substring-pad': {
    problemStatement:
      'Slicing fixed prefixes or zero-padding bank/ZIP codes via complex regex UDFs wastes CPU and risks off-by-one bugs between Python 0-based indexing and SQL 1-based indexing.',
    cornerCases: [
      {
        caseName: '`substring()` is **1-BASED** (`pos=0` behaves identically to `pos=1`)!',
        behavior: 'Negative `pos` (`-4`) counts backward from the right tail cleanly.',
      },
      {
        caseName: '`lpad(col, 5, "0")` TRUNCATES strings ALREADY longer than length 5!!',
        behavior: 'CRITICAL TRAP: `lpad("1234567", 5, "0")` silently chops off digits -> `"12345"`! Check `length() <= 5` cleanly before padding IDs!',
      },
      {
        caseName: '`instr(col, sub)` returns `1`-based offset if found and **`0`** if NOT found (NEVER `-1`!)',
        behavior: 'Unlike Python `.find()`, missing match returns `0` cleanly (and `NULL` if input is `NULL`).',
      },
      {
        caseName: 'Out-of-range substring start returns `""` cleanly (zero exception)',
        behavior: 'Safe clamping on short codes without IndexOutOfBounds.',
      },
    ],
  },
  'fn-map-functions': {
    problemStatement:
      'Parsing variable query parameters (`utm_source`, telemetry attributes) via repeated JSON decoding allocates heavy JVM objects instead of storing compact binary Map columns.',
    cornerCases: [
      {
        caseName: '`map["missing"]` vs `element_at(map, "missing")` & ANSI Mode bounds',
        behavior: 'With `ansi=false` both return `NULL` safely; note on **Arrays**, `element_at(arr, 1)` is **1-based** while `arr[0]` is 0-based!',
      },
      {
        caseName: '`str_to_map` splits key/value delimiters using REGEX!',
        behavior: 'Escape regex dots/pipes in `str_to_map(col, "\\|", "=")` cleanly.',
      },
      {
        caseName: 'Map KEYS cannot be `NULL` (`NULL_IN_MAP_KEY`)',
        behavior: 'Filter out empty/null key pairs before constructing `create_map` / `map_from_arrays`.',
      },
      {
        caseName: 'Duplicate keys handling (`spark.sql.mapKeyDedupPolicy`)',
        behavior: 'Controls whether duplicate keys throw `EXCEPTION` or keep `LAST_WIN`.',
      },
    ],
  },
  'fn-hash-ids': {
    problemStatement:
      'Generating surrogate primary keys, Change Data Capture diff hashes, or masked PII cleanly across distributed clusters without single-node sequence locks or non-deterministic task-retry corruption.',
    cornerCases: [
      {
        caseName: '`monotonically_increasing_id()` leaves huge 8.5-Billion gaps (`0, 1, 8589934592...`) and changes on task retries!',
        behavior: 'Never use for stable incremental business keys — use deterministic `xxhash64()` / `sha2()` on natural keys instead!',
      },
      {
        caseName: '`xxhash64` (`64-bit` primitive long) is far faster & lighter in joins than 64-char `sha2(..., 256)` strings',
        behavior: 'Use `xxhash64` for fast CDC diffs / surrogate keys; reserve `sha2(..., 256)` for cryptographic PII masking (with secret salt!).',
      },
      {
        caseName: '`sha2(concat_ws("|", ...), 256)` vs unsalted PII hashing risk',
        behavior: 'Unsalted `sha2(phone, 256)` can be rainbow-table cracked easily; concatenate a KMS secret pepper safely!',
      },
      {
        caseName: 'Non-deterministic `monotonically_increasing_id()` blocks Catalyst Filter Pushdown!',
        behavior: 'Catalyst isolates non-deterministic projections cleanly.',
      },
    ],
  },
  'fn-first-last-ntile': {
    problemStatement:
      'Time-series forward-fill of sparse telemetry values or quartile bucketing fails when learners misunderstand Spark’s default Window bounds (`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`).',
    cornerCases: [
      {
        caseName: '`first()` / `last()` ignoreNULL flag is `FALSE` by default!',
        behavior: 'Must explicitly pass **`ignorenulls=True`** (`last("status", ignorenulls=True)`) otherwise NULLs overwrite previous valid values cleanly!',
      },
      {
        caseName: '`last()` without full window frame (`UNBOUNDED FOLLOWING`) stops at CURRENT ROW when `orderBy` is set!',
        behavior: 'For global partition last value, specify `.rowsBetween(Window.unboundedPreceding, Window.unboundedFollowing)` cleanly!',
      },
      {
        caseName: '`first` / `last` are NON-DETERMINISTIC without `orderBy` across partitions',
        behavior: 'Always include deterministic ordering keys cleanly.',
      },
      {
        caseName: '`ntile()` assigns remainder rows to EARLIER buckets (`5/3 -> 2, 2, 1`) and requires full partition scan',
        behavior: 'Large skewed partitions spill inside `WindowExec`.',
      },
    ],
  },
  'fn-sample-limit': {
    problemStatement:
      'Inspecting previews, sampling skews, or splitting ML train/test datasets naively triggers `CollectLimit` Driver OOMs (`limit(5_000_000).collect()`) or hidden full-partition sorts (`randomSplit`).',
    cornerCases: [
      {
        caseName: '`df.randomSplit([0.8, 0.2])` runs a HIDDEN SORT on every partition (`SortExec`) before splitting!',
        behavior: 'Without sorting, partition row ordering isn’t deterministic cleanly — so Spark pays a full local sort on EVERY split unless cached!',
      },
      {
        caseName: '`df.limit(N).collect()` pulls rows back to Driver JVM Heap (`maxResultSize` OOM!)',
        behavior: 'Never collect huge row counts; write partitioned datasets cleanly with `.write` or `.limit(20).show()`.',
      },
      {
        caseName: '`sample()` fraction (`0.05`) is approximate (Bernoulli coin flip), NOT exact `count * 0.05` rows!',
        behavior: 'Small tables vary slightly around 5% per run cleanly.',
      },
      {
        caseName: '`randomSplit([0.8, 0.2], seed=42)` WITHOUT upstream cache can overlap/leak rows across train/test if upstream data isn’t sorted deterministically!',
        behavior: 'Always `.cache()` or checkpoint cleansed input before `randomSplit` in ML pipelines!',
      },
    ],
  },
  'fn-tempview-sql': {
    problemStatement:
      'Teams mixing DataFrames & complex SQL often confuse TempViews with cached memory, f-string parameters directly (SQL Injection!), or lose TempViews across separate `SparkSession`s.',
    cornerCases: [
      {
        caseName: '`createOrReplaceTempView` caches **0 bytes** in RAM (Pure Logical AST Pointer!)',
        behavior: 'Querying a TempView 3 times re-scans source Parquet 3 times unless explicitly `.cache()`d!',
      },
      {
        caseName: 'Strictly scoped to ONE **`SparkSession`** (`global_temp` required across sessions)',
        behavior: 'Views from `sessionA.createOrReplaceTempView("v")` are invisible inside `sessionB = sessionA.newSession()`. Use `createOrReplaceGlobalTempView("v")` -> `SELECT * FROM global_temp.v`.',
      },
      {
        caseName: 'NEVER use Python f-strings inside `spark.sql(f"... {user_val} ...")` (SQL Injection!)',
        behavior: 'Always use Spark 3.4+ parameterized SQL: `spark.sql("... WHERE id = :id", args={"id": val})`.',
      },
      {
        caseName: 'Re-registering the same TempView name silently overwrites previous view cleanly',
        behavior: '`createTempView` throws `TempTableAlreadyExistsException`, while `createOrReplaceTempView` swaps atomically.',
      },
    ],
  },
};
