export interface PySparkFunctionBlogSpec {
  id: string;
  blogHeadline: string;
  blogSubtitle: string;
  readTimeMin: number;
  tldr: string[];
  problemStory: string;
  solutionNarrative: string;
  beforeCode: { title: string; code: string; issue: string };
  afterCode: { title: string; code: string; benefit: string };
  driverMemoryBreakdown: string[];
  executorMemoryBreakdown: string[];
  backendFlowSummary: string;
  ruleOfThumb: string;
}

export const FUNCTIONS_BLOG_PART1: Record<string, PySparkFunctionBlogSpec> = {
  'fn-read-scan': {
    id: 'fn-read-scan',
    blogHeadline: 'Reading Terabytes Without Melting the Driver: Inside spark.read, File Indexes, and Vectorized Parquet',
    blogSubtitle:
      'Why inferSchema=True and gzip CSVs stall clusters before Stage 0 — and how Driver InMemoryFileIndex differs from Executor off-heap batches.',
    readTimeMin: 7,
    tldr: [
      'Pass an explicit `StructType` schema and store hot analytics in splittable Parquet or Delta instead of `.csv(inferSchema=True)`.',
      'Driver JVM holds `InMemoryFileIndex` file trees (~300 bytes/file); 5M small S3 files eat ~1.5 GB of Driver heap before Stage 0 even begins.',
      'Executors stream Parquet into reusable off-heap `ColumnarBatch` buffers (`VectorizedParquetRecordReader`), keeping JVM GC pauses near zero.',
    ],
    problemStory:
      'Someone drops `spark.read.option("inferSchema", True).csv("s3a://landing/events.csv.gz")` into a nightly ingestion job. On 500 GB of data, Spark first runs an entire hidden Job just to sample and guess column types before touching a single transform.\n\nThen the real stall hits. Gzip streams have no byte-offset boundaries, so Spark cannot split the file across tasks: one Executor core grinds through 20 GB of decompression while 199 cores sit idle, burning JVM GC pauses allocating a Java `String` object per cell.',
    solutionNarrative:
      'Switching to `spark.read.schema(explicit_schema).parquet(...)` turns brute-force text parsing into indexed planning. Think of Parquet like a binder with a table of contents at the back: Catalyst checks footer `[min, max]` stats to skip entire multi-MB RowGroups via **Predicate Pushdown**, and **Column Pruning** pulls only referenced columns over S3 Range GETs.\n\nHere is where the memory savings land on Executors. `VectorizedParquetRecordReader` bypasses per-row Java object allocation and streams 4,096-row chunks straight into reusable off-heap `OffHeapColumnVector` buffers (`tungstenOffHeap`), keeping Eden GC flat.\n\nThat layout still has limits if upstream storage fragments. Millions of tiny 100 KB files or leaving `mergeSchema=True` enabled forces the Driver to hold massive path maps and reconcile shifting footers before Stage 0 even schedules.',
    beforeCode: {
      title: 'Blind InferSchema + Unsplittable .csv.gz Scan',
      code: `# Scans EVERY file twice and traps 20 GB .gz onto 1 core!
df = spark.read.option("header", True).option("inferSchema", True).csv("s3a://raw/events.csv.gz")`,
      issue: 'Runs an extra full discovery Job for schema inference plus single-threaded gzip decompression pinning 1 Executor core.',
    },
    afterCode: {
      title: 'Explicit Schema + Columnar Splittable Parquet Read',
      code: `schema = StructType([StructField("order_id", LongType()), StructField("country", StringType()), StructField("amount", DoubleType())])
df = spark.read.schema(schema).parquet("s3a://lake/orders/")`,
      benefit: 'Skips schema discovery scans, splits files into 128 MB parallel tasks across all cores, and prunes unused S3 byte ranges.',
    },
    driverMemoryBreakdown: [
      'Driver JVM allocates `InMemoryFileIndex` storing every file path string, byte size, and block offset (~300 bytes/file — like a warehouse clerk holding a sticky note per box; 5M files ≈ 1.5 GB Driver Heap!).',
      'When `mergeSchema=True` is enabled, Driver opens and merges Parquet footers one by one in Driver JVM memory before launching tasks.',
      'Catalyst `FileSourceScanExec` slices listed files by `spark.sql.files.maxPartitionBytes` (`128 MB`) on the Driver without reading row payloads.',
    ],
    executorMemoryBreakdown: [
      'When an Action fires, each Executor Task receives a tiny serialized `FilePartition` byte-range descriptor (~2 KB).',
      '`VectorizedParquetRecordReader` decodes column chunks into reusable 4,096-row `OffHeapColumnVector` arrays (`tungstenOffHeap`), allocating almost zero short-lived Java objects.',
      'Native Snappy/Zstd decompression buffers live outside `-Xmx` inside `spark.executor.memoryOverhead`.',
    ],
    backendFlowSummary:
      'Driver constructs a lightweight `StructType` and caches S3 file metadata in `InMemoryFileIndex` (0% Executor CPU); Actions fan byte ranges across cores for vectorized off-heap decoding.',
    ruleOfThumb:
      'Pass explicit schemas, compact Parquet/Delta partitions to 128–512 MB files, and keep `.csv.gz` and `mergeSchema=True` off hot pipelines.',
  },

  'fn-withcolumns-select': {
    id: 'fn-withcolumns-select',
    blogHeadline: 'The White-Gap Driver Killer: Why .withColumn() in Loops Freezes Clusters (and How withColumns Fixes It)',
    blogSubtitle:
      'How looping .withColumn() explodes Catalyst O(N²) AST trees in Driver Heap — versus single-pass WholeStageCodegen fusion on Executors.',
    readTimeMin: 6,
    tldr: [
      'Every `.withColumn()` wraps a brand-new `Project` node around the entire prior plan tree inside Driver memory.',
      'Looping 200 `.withColumn()` calls creates quadratic `O(N²)` Catalyst rule-walking overhead — causing a 10-minute Driver White Gap or `StackOverflowError`.',
      'Batch mutations into `df.withColumns({...})` (Spark 3.3+) or `df.select([...])` so Catalyst builds one flat `Project` node and Executors run all columns in one CPU loop.',
    ],
    problemStory:
      'Feature pipelines often normalize 150+ columns using a Python `for col_name in cols: df = df.withColumn(...)` loop. Each iteration hands Catalyst a new `Project` wrapper nested around the entire previous plan, like packing one shipping box inside another 200 layers deep.\n\nNotice what happens in Spark UI when an Action runs: Executors sit at 0% utilization for 12 minutes before Stage 0 even appears. Driver CPU hits 100% walking that nested tree across dozens of Optimizer passes until planning drags on or throws `java.lang.StackOverflowError`.',
    solutionNarrative:
      'Handing Spark `df.withColumns({...})` (Spark 3.3+) or a single `df.select("*", *derived_exprs)` places every column expression onto one flat `Project` pallet. Catalyst validates and optimizes the entire 200-column matrix in under 50 ms inside Driver Heap.\n\nOn Executors, Janino compiles all projections together inside one fused `WholeStageCodegen *(1)` loop reading primitive `UnsafeRow` byte offsets in sequence. No intermediate row objects hit JVM heap.\n\nOne edge case trips teams refactoring loops: `withColumns()` evaluates expressions against the input DataFrame schema, so column `b` cannot reference column `a` added in the same dictionary. Split dependent steps into two or three flat `withColumns()` batches instead of chaining 200 individual calls.',
    beforeCode: {
      title: 'O(N²) Nested AST Loop on Driver',
      code: `for c in feature_cols:  # 200 iterations = 200 nested Project nodes!
    df = df.withColumn(f"{c}_norm", F.round(F.col(c) / 100.0, 4))`,
      issue: 'Multiplies Driver Catalyst AST depth -> minutes of pre-Stage Driver stall or StackOverflowError before any Executor reads a byte.',
    },
    afterCode: {
      title: 'Single-Pass withColumns() Dictionary (O(1) Tree)',
      code: `updates = {f"{c}_norm": F.round(F.col(c) / 100.0, 4) for c in feature_cols}
df = df.withColumns(updates)  # Spark 3.3+ compiles into 1 flat Project node`,
      benefit: 'Cuts Driver planning from minutes to milliseconds and runs all 200 formulas inside one fused Executor Tungsten loop.',
    },
    driverMemoryBreakdown: [
      'All Catalyst AST cloning (`LogicalPlan`, `AttributeReference` resolution, `ColumnPruning`) executes inside **Driver JVM Old Gen Heap** before Tasks exist.',
      'Chaining 200 `withColumn()` calls allocates tens of thousands of throwaway Scala AST nodes and overflows stack frames during `transformDown` recursion.',
      '`withColumns()` allocates one flat `Project` sequence in Driver Heap regardless of dictionary width.',
    ],
    executorMemoryBreakdown: [
      'Executors fuse every column expression inside one Janino `WholeStageCodegen *(1)` loop over raw `UnsafeRow` byte offsets.',
      'Zero intermediate `Row` objects allocate on JVM heap -> Executor Eden GC and Shuffle Write remain `0%` (`Narrow CPU`).',
    ],
    backendFlowSummary:
      'Chained projections accumulate exclusively on the Driver as an AST until an Action triggers a single WholeStageCodegen compilation across Executor cores.',
    ruleOfThumb:
      'Never call `.withColumn()` inside loops of 10+ columns — batch independent columns into `.withColumns({...})` or `.select([...])`.',
  },

  'fn-repartition-coalesce': {
    id: 'fn-repartition-coalesce',
    blogHeadline: 'repartition() vs coalesce(): Upstream Stage Traps, Shuffle Buffers, and Buying Speed Back',
    blogSubtitle:
      'Why coalesce(1) throttles heavy upstream math onto a single CPU core — and when paying the repartition() shuffle tax actually runs faster.',
    readTimeMin: 7,
    tldr: [
      '`repartition(N)` inserts a full **Wide Shuffle** (`RoundRobinPartitioning` or `HashPartitioning`), moving 100% of rows across Netty.',
      '`coalesce(N)` skips network traffic by merging local partition handles — BUT shrinks UPSTREAM task parallelism in that same Stage down to `N` cores!',
      'Calling `coalesce(1000)` on 50 partitions stays stuck at `50`; scaling down safely takes `coalesce()` after heavy compute, while scaling up takes `repartition()`.',
    ],
    problemStory:
      'To avoid scattering thousands of tiny output files across S3, an engineer appends `.coalesce(1).write.parquet(...)` onto a heavy `sha2` hashing pipeline. Instead of running fast on the 400-core cluster, the job crawls for 45 minutes with 399 cores completely idle.\n\nMost teams trip over the exact opposite case too: spotting an 8-file CSV input, they add `.coalesce(800)` hoping for 800 parallel tasks. Spark ignores the request and stays locked at 8 tasks.',
    solutionNarrative:
      'Look at the DAG stage boundary to see why `coalesce(1)` steals upstream CPU slots. Because `coalesce()` is a **Narrow** operator, Catalyst fuses it directly into the Stage containing your upstream `filter()` and `sha2()` calls — closing 399 toll booths before cars even enter the inspection lane so 1 core executes the entire Stage alone.\n\nCalling `repartition(16)` intentionally cuts a Stage boundary (`Exchange`). All 400 cores burn through heavy CPU math in Stage 0, `SortShuffleWriter` writes balanced spills to local SSD, and Stage 1 fetches 16 even partitions over Netty — meaning the shuffle tax buys massive wall-clock speed back.\n\nThat trade-off flips if upstream compute is trivial or if you pick absurd target counts. `coalesce()` works great right after an existing shuffle (or let AQE coalesce automatically), whereas `repartition(50000)` bloats `MapOutputTrackerMaster` partition offset maps inside Driver Heap.',
    beforeCode: {
      title: 'Narrow coalesce(1) Throttling Upstream Parallelism',
      code: `# Forces upstream heavy regex/calcs onto 1 SINGLE CORE inside the stage!
df.withColumn("sig", F.sha2("payload", 256)).coalesce(1).write.parquet("out/")`,
      issue: '399 of 400 cluster cores sit idle while 1 Executor runs sha2() across the whole table and writes 1 giant file.',
    },
    afterCode: {
      title: 'Parallel Compute + Controlled Partition Alignment',
      code: `# Stage 0 hashes across all cores; Exchange balances 16 output files
df.withColumn("sig", F.sha2("payload", 256)).repartition(16).write.parquet("out/")`,
      benefit: 'Keeps 100% cluster parallelism on Stage 0 CPU work, then writes 16 evenly sized Parquet files.',
    },
    driverMemoryBreakdown: [
      'Driver `DAGScheduler` splits `repartition()` into 2 Stages at the `Exchange` boundary (`Stage 0 ShuffleMap` -> `Stage 1`).',
      'Driver `MapOutputTrackerMaster` keeps a sticky-note registry entry for every `(mapPartition, reducePartition)` byte location in **Driver Heap** — huge partition grids (`30,000 × 30,000`) eat serious Driver RAM.',
      '`coalesce()` adds near-zero Driver tracking overhead because it creates no shuffle map registry.',
    ],
    executorMemoryBreakdown: [
      '`repartition()` allocates Unified Execution Memory in Stage 0 Mappers (`SortShuffleWriter` + 32 KB `spark.shuffle.file.buffer` streams) to write sorted `.data` + `.index` blocks to local NVMe SSDs.',
      'Stage 1 Reducers open Netty fetch buffers (`maxSizeInFlight = 48 MB` default) pulling partition slices across hosts.',
      '`coalesce()` allocates zero shuffle buffers; each surviving task loops sequentially over combined local `FilePartition` handles.',
    ],
    backendFlowSummary:
      '`repartition()` hits Driver MapTracker plus Executor Shuffle Write/Read network paths; `coalesce()` merges local partition iterators inside one Stage.',
    ruleOfThumb:
      'Scale UP parallelism with `repartition(N)`; scale DOWN with `coalesce(N)` only when upstream Stage compute is already cheap or right after a Stage boundary.',
  },

  'fn-when-coalesce-cast': {
    id: 'fn-when-coalesce-cast',
    blogHeadline: 'Register-Speed Type Cleaning: when(), coalesce(), cast(), and SQL 3-Valued NULL Traps',
    blogSubtitle:
      'How Spark compiles conditionals straight to JVM bitmask checks — and why != drops NULL rows while NaN slips right past coalesce().',
    readTimeMin: 5,
    tldr: [
      '`when().otherwise()`, `coalesce()`, and `.cast()` compile into pure narrow `UnsafeRow` bytecode with **0 shuffle**.',
      'Under SQL 3-valued logic, `col != "US"` turns `NULL != "US"` into `UNKNOWN`, dropping every NULL row out of `.filter()`.',
      'Floating-point `NaN` bypasses `coalesce(x, 0)` because `NaN` is a valid float bit pattern, not `NULL` — guard with `nanvl()` or `isnan()`.',
    ],
    problemStory:
      'A cleansing pipeline casts amounts with `coalesce(col("amt").cast("double"), lit(0.0))` and filters bad orders via `df.filter(col("status") != "CANCELLED")`. Days later, Finance finds 14% of valid transactions vanished and grand totals show `NaN`.\n\nTwo subtle Spark SQL defaults caused the loss. Under 3-valued logic, `NULL != "CANCELLED"` evaluates to `UNKNOWN` rather than `TRUE`, stripping every `NULL` status row — while permissive `.cast("double")` turned strings like `"N/A"` into `NULL` without raising an alarm and `Float("NaN")` walked past `coalesce()` untouched.',
    solutionNarrative:
      'Inside Executors, `UnsafeRow` starts every row with a compact null bitmask — like a strip of breaker switches preceding the raw field bytes. `when().otherwise()`, `coalesce()`, and `.cast()` compile via `WholeStageCodegen` straight into CPU register jumps over that bitmask, touching zero JVM heap.\n\nTo avoid dropping records at register speed, negate with `.eqNullSafe()` (`~col("status").eqNullSafe("CANCELLED")`) and strip `NaN` via `F.nanvl(..., lit(0.0))` before `coalesce()`.\n\nThink deliberately about cast strictness too: enabling `spark.sql.ansi.enabled=true` throws hard failures on garbage strings like `"N/A"` instead of masking upstream data rot as `0.0`.',
    beforeCode: {
      title: 'Silent NULL Drops & NaN Leakage',
      code: `# SQL UNKNOWN drops NULL status rows & leaves Float("NaN") untouched by coalesce!
df.filter(F.col("status") != "CANCELLED").withColumn("amt", F.coalesce("amt", F.lit(0.0)))`,
      issue: 'SQL UNKNOWN filter semantics drop all NULL-status records; NaN values poison downstream SUM aggregates.',
    },
    afterCode: {
      title: 'Explicit Null-Safe Logic + NaN/Cast Protection',
      code: `df.filter(~F.col("status").eqNullSafe("CANCELLED")) \\
  .withColumn("amt", F.coalesce(F.nanvl(F.col("amt"), F.lit(0.0)), F.lit(0.0)))`,
      benefit: 'Preserves valid NULL records and repairs NaN values using compiled off-heap register bytecode with 0 GC overhead.',
    },
    driverMemoryBreakdown: [
      'Catalyst optimizer runs `ConstantFolding` and flattens `CaseWhen` literal checks inside **Driver Heap** in under 2 ms.',
      'Catalyst Analyzer verifies output column types (`DoubleType` vs `DecimalType`) statically on the Driver before task launch.',
    ],
    executorMemoryBreakdown: [
      'On Executors, `WholeStageCodegen` compiles `.when()` and `.coalesce()` straight into tight primitive `if/else` register checks against `UnsafeRow` null bitmask bits.',
      'Zero heap object allocation per row (`Minimal` GC, `0%` Network Shuffle, `None` Disk Spill risk).',
    ],
    backendFlowSummary:
      'Pure narrow expression evaluation: Driver compiles SQL bitmask checks; Executors execute register jumps directly in off-heap memory.',
    ruleOfThumb:
      'Assume SQL 3-valued logic (`True`, `False`, `Unknown`) on every negative filter (`!=`, `NOT IN`), guard floats with `nanvl`, and check whether ANSI strict casting fits your SLA.',
  },

  'fn-strings-regex': {
    id: 'fn-strings-regex',
    blogHeadline: 'Reining In Regex & UTF8String Allocations: Inside regexp_extract(), split(), and trim()',
    blogSubtitle:
      'Why backtracking regexes pin Executor CPUs and flood Eden GC — plus when Tungsten UTF8String skips full Java String deserialization.',
    readTimeMin: 6,
    tldr: [
      'Regex transforms are **Narrow CPU-bound** (zero shuffle), yet catastrophic backtracking like `(a+)+` can lock a single Executor core indefinitely.',
      'Prefer native byte-scanning primitives (`split`, `trim`, `substring`, `instr`, `substring_index`) over regexes whenever patterns are fixed delimiters.',
      'Tungsten holds raw text as packed `UTF8String` byte slices off-heap; temporary Java `String` and regex `Matcher` garbage allocates in Eden Heap only on transformed columns.',
    ],
    problemStory:
      'Log enrichment pipelines often parse 500M raw URLs per hour using a Python `@udf` wrapping `re.search()`, or long chains of unanchored `regexp_extract()` calls. Shuffle bytes in Spark UI read flat at 0 B, yet the Stage runs for hours with Executor CPUs pinned to 100%.\n\nTwo separate mechanisms grind the cluster down. Python `@udf` serializes every string across local socket pipes via Pickle, while complex unanchored regexes hit catastrophic backtracking on malformed URLs and flood Executor Eden Heap with transient `java.lang.String` and `Matcher` objects.',
    solutionNarrative:
      'Replacing Python regex `@udf`s with Spark native `F.split()`, `F.instr()`, or `F.substring_index()` keeps execution inside the JVM and skips regex state machines completely. Think of `UTF8String` like shipping manifests glued straight onto moving crates inside `UnsafeRow`: byte-offset functions inspect those bytes in place without unpacking full Java `String` copies.\n\nWhen pattern matching is genuinely unavoidable, native `regexp_extract` leverages Catalyst `Foldable` checks to call `Pattern.compile()` once per Task partition rather than once per row. Anchor regexes (`^...`) without nested quantifiers like `(a+)+`, and drop wide raw text columns early.\n\nHere is where the caching optimization breaks down: passing a DataFrame column as the regex pattern instead of a string literal forces `Pattern.compile()` on every single row, spiking CPU and Eden GC right back up.',
    beforeCode: {
      title: 'Backtracking Regex + Python UDF overhead',
      code: `@F.udf("string")
def extract_domain(url): return re.search(r"https?://([^/]+)", url or "").group(1)`,
      issue: 'Serializes every URL row across local Python Pickle pipes and runs slow backtracking regex evaluation.',
    },
    afterCode: {
      title: 'JVM-Native Compiled Split / Anchor Regex',
      code: `df.withColumn("clean_url", F.trim(F.col("url"))) \\
  .withColumn("domain", F.split(F.col("clean_url"), "/").getItem(2))`,
      benefit: 'Scans UTF8String bytes inside native JVM executors — zero Python worker pipes and far less Eden GC.',
    },
    driverMemoryBreakdown: [
      'Driver compiles literal regex AST once (`Driver JVM < 5%`) and embeds the compact pattern string inside Task closures.',
      'Catalyst `Foldable` checks ensure constant regex strings compile once per partition (`Pattern.compile`) inside Executors rather than per row.',
    ],
    executorMemoryBreakdown: [
      'Raw string columns live off-heap as byte-backed `UTF8String` slices inside `UnsafeRow`.',
      '`regexp_extract` and `split` temporarily allocate `java.lang.String`, `String[]`, and `Matcher` objects in **Executor JVM Eden Heap** on transformed columns.',
      'Drop wide unused log payloads right after extraction and size G1GC Eden space if splitting giant JSON/log blobs.',
    ],
    backendFlowSummary:
      'Constant patterns compile once per Task in JVM Executor threads; byte scanners (`trim`, `instr`) stay mostly off-heap while `split`/`regex` touch Eden Heap briefly.',
    ruleOfThumb:
      'Never parse logs through Python `@udf` regex; reach for `split()`/`instr()` first, anchor any regex (`^...`), and never pass non-literal column patterns unless forced.',
  },

  'fn-dates-timestamps': {
    id: 'fn-dates-timestamps',
    blogHeadline: '8-Byte Time Internals & Session Timezone Bugs: Inside to_timestamp(), date_trunc(), and datediff()',
    blogSubtitle:
      'Why Catalyst stores timestamps as 64-bit UTC microseconds off-heap — and how an unpinned spark.sql.session.timeZone shifts midnight boundaries.',
    readTimeMin: 6,
    tldr: [
      '`TimestampType` packs **8-byte `long` microseconds since 1970 UTC** inside Tungsten (`DateType` packs 4-byte days) — bare integer ticks with no embedded timezone label.',
      'Parsing (`to_timestamp`) and formatting use `spark.sql.session.timeZone`, which inherits the worker Linux OS clock unless pinned explicitly to `"UTC"`.',
      'Date functions run Narrow (0 shuffle), yet wrapping a partition column in `date_trunc()` or `date_format()` inside `.filter()` breaks Parquet partition and footer pruning.',
    ],
    problemStory:
      'A daily billing pipeline passes every QA test on an `EST` laptop, then ships to `UTC` Kubernetes pods. Overnight, `date_trunc("day", to_timestamp(ts_str))` shifts every midnight boundary by five hours, double-counting or dropping daily revenue without throwing a single error.\n\nWorse, wrapping the partition column inside `F.date_format(F.to_timestamp("event_str"), "yyyy-MM-dd") == "2026-12-01"` disables Parquet directory pruning. Spark scans every historical S3 folder in the bucket just to format dates row by row.',
    solutionNarrative:
      'Inside Tungsten `UnsafeRow`, `TimestampType` holds no timezone tag at all — only an 8-byte `long` counting UTC microseconds (`DateType` holds a 4-byte `int` day count). Once parsed, `date_trunc`, `date_add`, and `datediff` execute pure 64-bit integer calendar math off-heap with near-zero GC.\n\nBecause `spark.sql.session.timeZone` acts as the lens translating incoming strings and outgoing displays, pin `spark.conf.set("spark.sql.session.timeZone", "UTC")` at `SparkSession` startup so laptops and cloud containers match identically. When storing local wall-clock events like store opening hours that must never shift across timezones, use `TimestampNTZType` (Spark 3.4+).\n\nAlways write range predicates against bare date/timestamp columns (`dt >= ... & dt < ...`) instead of wrapping the column in a function. Catalyst folds constant ranges on the Driver and skips 99% of cold S3 partitions via directory pruning and RowGroup `[min, max]` stats.',
    beforeCode: {
      title: 'OS-Dependent Timezone + Non-SARGable Partition Filter',
      code: `# Timezone depends on worker Linux OS! Plus date_format(dt) breaks Parquet pruning!
df.filter(F.date_format(F.to_timestamp("event_str"), "yyyy-MM-dd") == "2026-12-01")`,
      issue: 'Shifts midnight cutoffs across host OS timezones and forces full historical Parquet scans by disabling pruning.',
    },
    afterCode: {
      title: 'Explicit UTC Session Conf + Integer Timestamp Pruning',
      code: `spark.conf.set("spark.sql.session.timeZone", "UTC")
df.filter((F.col("dt") >= "2026-12-01") & (F.col("dt") < "2026-12-02")) \\
  .withColumn("hour_bucket", F.date_trunc("hour", F.to_timestamp("event_str")))`,
      benefit: 'Pins UTC microsecond parsing across all environments and pushes bare date bounds into S3 folder pruning.',
    },
    driverMemoryBreakdown: [
      'Catalyst `SessionCatalog` bakes `spark.sql.session.timeZone` straight into logical `Cast` and `ParseToTimestamp` nodes on the Driver.',
      'Driver also folds constant range bounds before pruning partition directories inside `InMemoryFileIndex`.',
    ],
    executorMemoryBreakdown: [
      '`TimestampType` occupies 8 raw bytes (`Micros`) and `DateType` occupies 4 raw bytes (`Days`) inside off-heap `UnsafeRow`.',
      '`date_trunc` and `datediff` execute integer bit and calendar math with near-zero JVM heap garbage and `0%` network shuffle.',
    ],
    backendFlowSummary:
      'Driver binds `SparkSession` timezone rules and prunes partition folders at planning time; Executors run 64-bit integer math inside Tungsten registers.',
    ruleOfThumb:
      'Pin `spark.sql.session.timeZone = "UTC"` in every production job, use `TimestampNTZType` for wall-clock local times, and filter bare columns (`>=`, `<`) for pruning.',
  },

  'fn-agg-distinct-collect': {
    id: 'fn-agg-distinct-collect',
    blogHeadline: 'Exact vs HyperLogLog++ vs OOM: How countDistinct(), approx_count_distinct(), and collect_list() Hit Shuffle & Heap',
    blogSubtitle:
      'Why countDistinct amplifies shuffle stages and collect_list forces JVM heap allocations — whereas sum() and HyperLogLog++ merge on Mappers.',
    readTimeMin: 8,
    tldr: [
      '`sum()` and `count()` perform **Partial Map-Side Combining** inside off-heap `BytesToBytesMap` hash tables before crossing Netty.',
      '`countDistinct(col)` disables simple map-side merging and rewrites the DAG into a 2-Stage `Expand -> Shuffle` pipeline — amplifying traffic on high-cardinality IDs.',
      '`approx_count_distinct()` merges ~1.5 KB HyperLogLog++ sketches off-heap (~10x faster); `collect_list()` buffers variable Java objects in Executor JVM Heap (`ObjectHashAggregate`), risking OOM on skewed keys.',
    ],
    problemStory:
      'Running `df.groupBy("tenant_id").agg(F.countDistinct("user_id"), F.collect_list("raw_json"))` across 4 billion rows turns a 3-minute job into a 2-hour crawl. Executors spill 400 GB of `.data` shuffle files onto local SSDs and eventually crash with `OutOfMemoryError`.\n\nTwo distinct bottlenecks stack on top of each other inside that `agg()` block. Exact `countDistinct` stops Spark from shrinking rows on Mappers, while `collect_list` hoards full Java string lists inside JVM Heap on skewed tenant keys.',
    solutionNarrative:
      'Think of `sum()` like cashiers counting bills at each register before loading the armored truck: Mappers shrink 100 million sales rows into one 8-byte total per key inside off-heap `BytesToBytesMap`. Exact `countDistinct()` cannot merge safely that way, so Catalyst builds a multi-stage `Expand -> Partial -> Shuffle -> Final` plan — and duplicates every input row `K` times if you ask for `K` distinct columns.\n\nSwitching dashboards and funnel KPIs to `F.approx_count_distinct("user_id", 0.02)` packs billions of IDs into one fixed ~1.5 KB HyperLogLog++ register sketch. Mappers merge sketches locally just like `sum()`, trading ~2% relative error for 90%+ less shuffle and flat off-heap RAM.\n\nMeanwhile, `collect_list()` cannot fit variable-length lists into fixed `UnsafeRow` slots, forcing `ObjectHashAggregate` in JVM Heap until groups exceed `fallbackThreshold` (128 keys) and drop to `SortAggregate`. Pre-deduplicate or slice arrays early rather than collecting raw JSON payloads onto skewed keys — and save exact `countDistinct` strictly for audited billing counts.',
    beforeCode: {
      title: 'Exact Distinct + Unbounded collect_list() Heap Killer',
      code: `# Explodes shuffle bytes & buffers millions of Java Strings in ObjectHashAggregate heap!
df.groupBy("tenant_id").agg(F.countDistinct("user_id"), F.collect_list("raw_json"))`,
      issue: 'Amplifies multi-stage network shuffle and exhausts Executor JVM Object Heap on skewed tenant keys.',
    },
    afterCode: {
      title: 'HyperLogLog++ Sketch + Bounded Pre-Trimmed Collect',
      code: `df.groupBy("tenant_id").agg(
    F.approx_count_distinct("user_id", 0.02).alias("approx_users"),
    F.sum("amount").alias("total_spend")
)`,
      benefit: 'Merges fixed binary HyperLogLog++ sketches locally on Mappers, cutting shuffle and Executor heap pressure by 90%+.',
    },
    driverMemoryBreakdown: [
      'Driver Catalyst rewrites `countDistinct` into `Expand -> Partial HashAggregate -> Exchange -> Final HashAggregate` stages.',
      'Driver tracks partition offsets in `MapOutputTrackerMaster`; calling `.collect()` instead of `.write` after aggregation floods Driver Heap.',
    ],
    executorMemoryBreakdown: [
      '`sum()` and `approx_count_distinct()` run inside **off-heap `BytesToBytesMap` hash tables** in Execution Memory (`tungstenOffHeap`), spilling sorted pages safely under pressure.',
      '`collect_list()` allocates Java objects inside **Executor JVM Heap** via `ObjectHashAggregate`, falling back to `SortAggregate` past `fallbackThreshold` (128 keys) with severe GC and OOM risk on skewed groups.',
    ],
    backendFlowSummary:
      'Fixed primitives (`sum`, HLL++) map-combine off-heap in `BytesToBytesMap`; `collect_list` spills out of Tungsten into JVM Heap objects.',
    ruleOfThumb:
      'Use `approx_count_distinct()` for billion-row KPIs where ~2% RSD is acceptable; reserve exact `countDistinct()` for financial reconciliation and avoid unbounded `collect_list()` on hot keys.',
  },

  'fn-window-ranking-frames': {
    id: 'fn-window-ranking-frames',
    blogHeadline: 'Window Functions Under the Hood: Empty partitionBy() Traps, Bounded Top-N, and Frame Spill Buffers',
    blogSubtitle:
      'How Window specs trigger HashPartitioning, UnsafeExternalSorter, and ExternalAppendOnlyUnsafeRowArray — and why missing partitionBy() collapses clusters onto 1 core.',
    readTimeMin: 8,
    tldr: [
      'Calling `Window.orderBy("ts")` without `.partitionBy(...)` forces **every terabyte in the cluster onto ONE CPU core (`SinglePartition`)**.',
      'Each partition key shuffles across Netty (`Exchange`), sorts in Execution RAM (`UnsafeExternalSorter`), and streams through `WindowExec`.',
      'Default `RANGE` or unbounded frames buffer partitions inside `ExternalAppendOnlyUnsafeRowArray`, spilling to SSD past `4,096` rows — whereas filtering `row_number() <= K` triggers bounded Top-N optimization.',
    ],
    problemStory:
      'A developer drops `df.withColumn("rn", F.row_number().over(Window.orderBy(F.desc("score"))))` into a pipeline and tests it on a 5 MB notebook sample. In production on 500 GB, Spark UI shows 499 cores idle while 1 lonely Task grinds for hours, spills hundreds of gigabytes to local SSD, and dies.\n\nWithout `.partitionBy(...)`, Catalyst has no choice except inserting a `SinglePartition` exchange. Every row across the entire cluster funnels through one corner deli counter on a single Executor thread.',
    solutionNarrative:
      'Adding a balanced high-cardinality `.partitionBy("region_id")` spreads work across hash buckets via `Exchange hashpartitioning`. Each Executor sorts its local partitions in Execution RAM (`UnsafeExternalSorter`) and walks rows through `ExternalAppendOnlyUnsafeRowArray`, holding up to `4,096` rows in RAM before spilling sliding window buffers to local SSD.\n\nTwo tricks cut Window cost dramatically once partitioning is right. First, adding `.filter(F.col("rn") <= 3)` lets Catalyst rewrite Top-N queries into bounded priority heaps (`WindowGroupLimitExec` in Spark 3.4+), skipping full-partition sorts and spills.\n\nSecond, watch the frame default when `orderBy` is set: Spark defaults to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`, which buffers tied peer values together. Use explicit physical offsets like `rowsBetween(-7, 0)` for rolling calculations — and use `monotonically_increasing_id()` or `zipWithIndex()` if you genuinely need non-consecutive global IDs without single-node sorting.',
    beforeCode: {
      title: 'Missing partitionBy() = Single-Core Cluster Suicide',
      code: `# Funnel ALL cluster data into ONE Task Executor via SinglePartition!
df.withColumn("rn", F.row_number().over(Window.orderBy(F.desc("score"))))`,
      issue: 'Collapses a 500-core cluster to 0.2% CPU utilization while 1 Executor tries to sort and spill 500 GB alone.',
    },
    afterCode: {
      title: 'Partitioned Window + Filter Pushdown Top-N Optimization',
      code: `w = Window.partitionBy("region_id").orderBy(F.desc("score"))
# Filtering rn <= 3 lets Catalyst optimize top-N priority heaps per key!
top3 = df.withColumn("rn", F.row_number().over(w)).filter(F.col("rn") <= 3)`,
      benefit: 'Distributes work across hash buckets and triggers Catalyst Top-N priority queues to cap sort memory.',
    },
    driverMemoryBreakdown: [
      'Catalyst validates partition keys and distinguishes physical `ROWS` offsets from logical value `RANGE` frames on the Driver.',
      'Pushing `filter(rn <= K)` down into `WindowGroupLimitExec` (Spark 3.4+) shrinks Task memory footprints during planning.',
    ],
    executorMemoryBreakdown: [
      '`Exchange hashpartitioning(key)` routes partition keys across Netty into target Reducers.',
      'Executors radix-sort partitions in Execution RAM via `UnsafeExternalSorter`, spilling `.spill` runs to local NVMe when tight.',
      '`WindowExec` buffers sliding frames in `ExternalAppendOnlyUnsafeRowArray` up to `spark.sql.windowExec.buffer.in.memory.threshold` (`4096` rows) before spilling overflow buffers to SSD.',
    ],
    backendFlowSummary:
      'Wide Shuffle (`HashPartitioning`) -> Radix Sort in Execution RAM -> Sequential Frame Buffer (`UnsafeRowArray`) scan.',
    ruleOfThumb:
      'Never ship `Window.orderBy(...)` without `.partitionBy()` at TB scale; filter `row_number() <= K` early for Top-N and prefer `ROWS BETWEEN` over unbounded `RANGE` frames.',
  },

  'fn-arrays-higher-order': {
    id: 'fn-arrays-higher-order',
    blogHeadline: 'Escaping explode() Row Multiplication: Higher-Order Functions (transform, filter) Inside Tungsten Off-Heap',
    blogSubtitle:
      'Why exploding 200-element arrays multiplies Shuffle traffic 200x — and how Higher-Order Functions mutate nested arrays in place.',
    readTimeMin: 7,
    tldr: [
      '`explode()` clones every wide parent column `K` times across a `K`-element array — multiplying row counts and downstream shuffle bytes by 100x–200x.',
      'Higher-Order Functions (`F.transform()`, `F.filter()`, `F.aggregate()`, `F.exists()`) edit nested arrays **inside one row with 0 shuffle and 0 row cloning**.',
      '`explode()` drops rows whose array is empty `[]` or `NULL` — use `explode_outer()` when you actually need to flatten and preserve parent rows.',
    ],
    problemStory:
      'An IoT table stores 100M device sessions, each carrying an array of 150 telemetry readings (`events: array<struct>`). To drop readings below 80 degrees and convert Celsius to Fahrenheit, an engineer writes `df.withColumn("ev", F.explode("events")).filter(...).groupBy("device_id").agg(F.collect_list(...))`.\n\nThat three-step pattern inflates 100M rows into **15 billion duplicated rows** across the wire. Network shuffle floods terabytes of disk, and the trailing `collect_list()` hammers Executor JVM Heap rebuilding arrays that were already grouped before the Stage started.',
    solutionNarrative:
      'Higher-Order Functions (`F.transform`, `F.filter`, `F.exists`, `F.aggregate`) modify nested `ArrayData` elements inline inside `UnsafeRow`. Think of walking an inspector along a conveyor belt to swap parts inside sealed crates rather than ripping every crate open, trucking 15 billion loose bolts to another building, and re-crating them.\n\nEven though you pass a Python `lambda`, Spark does not spawn Python worker daemons. PySpark calls that lambda once on the Driver with a symbolic `Column` proxy, compiling it straight into native JVM Tungsten bytecode (`ArrayFilter` / `ArrayTransform`) with zero network shuffle.\n\nKeep two boundaries in mind. Unlike `explode()`, `F.filter()` leaves rows with empty `[]` or `NULL` arrays intact unless you filter `F.size(...) > 0` afterward — and reach for `explode()` only when joining array items to another table or aggregating across all elements globally.',
    beforeCode: {
      title: 'Catastrophic Explode -> Filter -> Re-Collect Anti-Pattern',
      code: `# Multiplies ALL outer columns by 150x across Shuffle, then rebuilds arrays in JVM Heap!
df.withColumn("ev", F.explode("events")).filter("ev.temp > 80") \\
  .groupBy("device_id").agg(F.collect_list("ev").alias("hot_events"))`,
      issue: 'Multiplies parent rows 150x across SortShuffle, bloats ObjectHashAggregate heap, and drops empty-array sessions.',
    },
    afterCode: {
      title: 'In-Place Zero-Shuffle Higher-Order Filter & Transform',
      code: `df.withColumn("hot_events", F.filter("events", lambda ev: ev["temp"] > 80)) \\
  .withColumn("temps_f", F.transform("hot_events", lambda ev: ev["temp"] * 1.8 + 32))`,
      benefit: 'Runs in 1 narrow Stage (0 B network shuffle) directly over off-heap Tungsten ArrayData offsets.',
    },
    driverMemoryBreakdown: [
      'PySpark evaluates `lambda ev: ...` once on the Driver using symbolic `Column` proxies, translating it into pure JVM Catalyst `LambdaFunction` nodes with zero Python UDF serialization.',
      'No `Exchange` shuffle nodes enter the physical plan.',
    ],
    executorMemoryBreakdown: [
      'Nested `ArrayData` lives contiguously inside off-heap `UnsafeRow` offsets (`tungstenOffHeap`).',
      'Higher-Order loops write transformed primitives straight into compact output arrays — avoiding 150x parent-column copies and multi-GB `collect_list()` JVM heap builds.',
    ],
    backendFlowSummary:
      'Driver translates Python lambda syntax into native JVM `ArrayFilter`/`ArrayTransform` nodes -> Executors scan byte offsets in place with 0 network shuffle.',
    ruleOfThumb:
      'Pause before writing `explode() -> groupBy(collect_list)`: 90% of per-row array edits run zero-shuffle via `F.filter()` and `F.transform()`.',
  },

  'fn-json-struct': {
    id: 'fn-json-struct',
    blogHeadline: 'Stop Reparsing JSON Strings 10 Times: Inside from_json(), struct(), and to_json()',
    blogSubtitle:
      'Why calling get_json_object() per field burns 10x Jackson CPU in Eden Heap — and how one from_json() unpacks to binary Tungsten structs.',
    readTimeMin: 6,
    tldr: [
      'Calling `get_json_object()` across 12 fields runs the Jackson text parser across the exact same JSON string **12 times per row**.',
      'Calling `from_json(col, schema)` once unpacks every field in one pass straight into compact off-heap `UnsafeRow` `Struct` byte offsets.',
      'In default `PERMISSIVE` mode, invalid JSON turns the entire parsed struct into `NULL` without throwing — check corrupt lines explicitly if data completeness has an SLA.',
    ],
    problemStory:
      'Kafka Bronze topics land as raw `value: string` JSON payloads. Downstream jobs commonly pull 15 attributes using 15 `F.get_json_object(F.col("value"), "$.field_k")` expressions.\n\nSpark UI shows Stage CPUs pinned at 100% while Eden GC climbs fast. Every single `get_json_object()` spins up Jackson to scan and tokenize the entire JSON string from scratch — parsing every Kafka message 15 separate times.',
    solutionNarrative:
      'Passing an explicit `StructType` schema to `F.from_json("raw", payload_schema)` scans each message once through `JacksonParser` and writes typed fields side by side inside an off-heap `UnsafeRow` `Struct`. Once unpacked, `.select("parsed.*")` or downstream filters read `parsed.amt` at fixed binary offsets with zero text scanning.\n\nNotice the quiet failure edge case in ingestion pipelines. By default, `from_json()` runs in `PERMISSIVE` mode and turns malformed JSON strings into a `NULL` struct, so quarantine rows where `raw IS NOT NULL AND parsed IS NULL` before dropping the raw payload.\n\nWhere does `get_json_object()` still make sense? When plucking one routing field out of a giant unstructured 50-key blob, a single `get_json_object()` beats maintaining a massive schema — just never chain two or more against the same column, and avoid `spark.read.json()` schema inference in production.',
    beforeCode: {
      title: '15x Repeated get_json_object() Jackson Overhead',
      code: `# Runs full Jackson text lexer 4 separate times per Kafka event!
df.withColumn("id", F.get_json_object("raw", "$.id")) \\
  .withColumn("amt", F.get_json_object("raw", "$.amt"))`,
      issue: 'Runs full Jackson text parsing once per extracted field per row, multiplying CPU burn and Eden GC churn.',
    },
    afterCode: {
      title: 'Single-Pass from_json() Binary Struct Extraction',
      code: `payload_schema = StructType([StructField("id", LongType()), StructField("amt", DoubleType())])
df = df.withColumn("parsed", F.from_json("raw", payload_schema)).select("parsed.*")`,
      benefit: 'Tokenizes raw JSON once straight into binary off-heap UnsafeRow structs for fast primitive field reads.',
    },
    driverMemoryBreakdown: [
      'Driver binds the explicit `StructType` blueprint into a single Catalyst `JsonToStructs` node (`< 10 KB` Driver Heap).',
      'Avoid `spark.read.json(huge_df)` dynamic schema inference in production — it launches an extra Executor scan across all payloads to unify schemas.',
    ],
    executorMemoryBreakdown: [
      '`JacksonParser` decodes UTF8 tokens once per row inside Task threads (brief parser buffers in JVM Eden Heap) and packs primitives into **off-heap Tungsten `Struct` slots**.',
      'Downstream expressions read `parsed.amt` by binary byte offset without touching string parsers again.',
    ],
    backendFlowSummary:
      'Single `JsonToStructs` pass converts raw text JSON once inside Task threads into typed binary `UnsafeRow` structs.',
    ruleOfThumb:
      'When pulling 2+ fields from a JSON string column, parse once with `from_json(col, schema)` and quarantine `parsed IS NULL` corrupt records.',
  },

  'fn-joins-union': {
    id: 'fn-joins-union',
    blogHeadline: 'Joins, Broadcast RAM, and Unions: BroadcastHashJoin vs SortMergeJoin and unionByName()',
    blogSubtitle:
      'What physically moves between Driver Heap and Executor Storage during a broadcast — and why union() scrambles reordered schemas.',
    readTimeMin: 8,
    tldr: [
      'Joins larger than `autoBroadcastJoinThreshold` (10 MB default) trigger an **All-to-All Shuffle plus Sort** (`SortMergeJoin`) on both tables.',
      '`F.broadcast(small_df)` keeps the multi-TB Fact table local — collecting the dimension table onto **Driver JVM Heap**, hashing it, and `TorrentBroadcast`ing 4 MB blocks to Executor Storage.',
      'Never chain positional `df1.union(df2)` in production — use `unionByName(..., allowMissingColumns=True)` and reserve `.eqNullSafe()` for keys where `NULL == NULL` is desired.',
    ],
    problemStory:
      'Two join and append bugs hit production teams every week. First, joining a 500 GB Orders table with a 25 MB Stores lookup triggers a 30-minute `SortMergeJoin` shuffle because 25 MB exceeds Spark\'s conservative 10 MB `autoBroadcastJoinThreshold`.\n\nSecond, combining a legacy table with `df1.union(df2)` after a column reorder staples fields by column index instead of header name — dumping `country` codes straight into `currency` columns with zero runtime errors.',
    solutionNarrative:
      'Wrapping the lookup table in `F.broadcast(stores_25mb)` switches Spark to `BroadcastHashJoin`. The Driver collects the 25 MB dimension into a Java `HashedRelation`, splits it into 4 MB `TorrentBroadcast` chunks, and pins one read-only hash table in each Executor\'s Storage Memory Pool so local cores probe local Orders partitions in `O(1)` with zero Fact network shuffle.\n\nBefore calling `F.broadcast()` on anything bigger, check its uncompressed JVM object size. A 400 MB Snappy Parquet table can inflate 5x–8x inside `HashedRelation`, blowing `spark.driver.maxResultSize` or crashing Driver JVM Heap before tasks start — and never tag the preserved left table of a `LEFT OUTER JOIN` for broadcast.\n\nPair broadcast hygiene with `unionByName(..., allowMissingColumns=True)` so Catalyst binds columns by name regardless of physical column order, and use `.eqNullSafe()` only when `NULL == NULL` matches intentional business rules rather than missing foreign keys.',
    beforeCode: {
      title: 'Unnecessary 500 GB Shuffle + Unsafe Positional Union',
      code: `# 25 MB stores > 10 MB default -> SortMergeJoin shuffles 500 GB! And union swaps columns!
joined = orders_500gb.join(stores_25mb, "store_id").union(legacy_orders)`,
      issue: 'Triggers a 500 GB SortMergeJoin network shuffle plus positional column corruption risk from union().',
    },
    afterCode: {
      title: 'Explicit BroadcastHashJoin + Name-Safe unionByName()',
      code: `joined = orders_500gb.join(F.broadcast(stores_25mb), orders_500gb.store_id.eqNullSafe(stores_25mb.store_id))
combined = joined.unionByName(legacy_orders, allowMissingColumns=True)`,
      benefit: 'Keeps the 500 GB Fact table local (BroadcastHashJoin) while matching columns by header name and null-safe rules.',
    },
    driverMemoryBreakdown: [
      'Calling `F.broadcast(small)` runs a hidden Driver collection building a `HashedRelation` directly inside **Driver JVM Heap**, then slices it into 4 MB `TorrentBroadcast` pieces.',
      'Accidentally broadcasting a multi-GB or Parquet-compressed 500 MB table inflates Driver heap and trips `spark.driver.maxResultSize` `OutOfMemoryError` before Stage 1 launches.',
    ],
    executorMemoryBreakdown: [
      '**BroadcastHashJoin**: Each Executor stores one shared read-only `HashedRelation` in its **Storage Memory Pool** (`BlockManager`), letting every Task thread on that host probe in `O(1)` against local Fact chunks (`0%` Fact Shuffle).',
      '**SortMergeJoin**: Both tables shuffle across Netty into Unified Execution Memory, radix-sort via `UnsafeExternalSorter`, and stream-merge.',
    ],
    backendFlowSummary:
      'Broadcast collects dim to Driver Heap -> TorrentBroadcasts to Executor Storage -> O(1) local Fact probe; un-broadcasted joins trigger All-to-All Shuffle plus Execution Sort.',
    ruleOfThumb:
      'Broadcast dimension tables safely up to ~50–150 MB uncompressed RAM; reserve `eqNullSafe` for explicit NULL matches and always choose `unionByName` over `union`.',
  },

  'fn-udf-arrow-ipc': {
    id: 'fn-udf-arrow-ipc',
    blogHeadline: '@udf vs @pandas_udf vs mapInPandas(): JVM-to-Python IPC Pipes and Linux Exit Code 137',
    blogSubtitle:
      'How PySpark spawns forked CPython workers inside Executor containers — and why Python RAM kills pods via memoryOverhead while JVM Heap looks empty.',
    readTimeMin: 8,
    tldr: [
      'Standard `@udf` pickles rows **one by one** over local socket pipes between the Executor JVM and forked `pyspark.daemon` Python processes (10x–100x slower).',
      '`@pandas_udf` with Apache Arrow transfers 10,000-row columnar batches straight into NumPy/Pandas vectors (~14x faster); `mapInPandas()` loads heavy ML models once per partition.',
      'Forked Python workers allocate RAM inside **OS native `spark.executor.memoryOverhead`**, never JVM `-Xmx` heap — crossing the container cgroup limit triggers instant Linux **Exit 137** SIGKILL.',
    ],
    problemStory:
      'Wrapping `scipy` or `nltk` inside `@F.udf` looks straightforward on sample data. On 100M rows, the job drags for 45 minutes while Spark UI shows JVM heap barely used — or Kubernetes abruptly kills Executor pods with `Container killed. Exit code is 137`.\n\nEngineers check JVM GC logs and find flat baselines, because JVM heap wasn\'t the problem. One-by-one Pickle serialization throttled the socket pipe while forked CPython workers blew past the pod\'s OS memory cap.',
    solutionNarrative:
      'Executor JVMs never run Python bytecode directly; every active Task sends data over a local socket to a forked `pyspark.daemon` worker. Standard `@udf` serializes one row per round-trip, whereas enabling Apache Arrow and switching to `@pandas_udf` passes 10,000-row columnar buffers straight into vectorized NumPy and Pandas.\n\nAll Python objects, Arrow C buffers, and ML tensors reside strictly inside `spark.executor.memoryOverhead`, outside JVM `-Xmx`. When JVM plus Python memory crosses the Linux cgroup ceiling, the kernel issues SIGKILL Exit 137 — so reserve `25%–35%` `memoryOverhead` upfront and avoid setting `arrow.maxRecordsPerBatch` too high on wide nested columns.\n\nFollow a clear hierarchy: reach for built-in `F.*` functions first (zero Python processes spawned), use `@pandas_udf` for vectorized column math, and pick `mapInPandas()` when running ML inference so models load once per partition rather than per Arrow batch.',
    beforeCode: {
      title: 'Slow Row-by-Row Pickle @udf (Zero Batching)',
      code: `@F.udf("double")
def custom_score(x):  # Invoked 100,000,000 separate times via Python Pickle!
    return complex_python_math(x)`,
      issue: '100M individual Java-Python Pickle round-trips burn CPU on serialization and choke local socket pipes.',
    },
    afterCode: {
      title: 'Arrow Vectorized @pandas_udf + Model-Per-Partition mapInPandas',
      code: `spark.conf.set("spark.sql.execution.arrow.pyspark.enabled", "true")

@F.pandas_udf("double")
def fast_score(s: pd.Series) -> pd.Series:
    return np.log1p(s) * 1.42`,
      benefit: 'Streams 10k-row Apache Arrow columnar batches directly to vectorized NumPy/Pandas buffers (~14x faster than Pickle @udf).',
    },
    driverMemoryBreakdown: [
      'Driver runs `cloudpickle.dumps(fn)` on your Python closure inside Driver Python RAM (tiny normally, unless a closure accidentally captures a huge local dict or `SparkSession` reference, causing `PicklingError` or Driver hangs).',
    ],
    executorMemoryBreakdown: [
      'Executor JVM (`spark.executor.memory`) delegates Python work over local sockets to forked OS `pyspark.daemon` CPython processes.',
      'CPython objects, NumPy tensors, Pandas DataFrames, and Arrow buffers allocate inside **`spark.executor.memoryOverhead`** — exceeding `(heap + overhead)` triggers OS SIGKILL Exit 137 even when JVM heap looks healthy.',
    ],
    backendFlowSummary:
      'Driver pickles closure into Tasks -> Executor JVM streams rows (Pickle) or columnar batches (Arrow) over local pipes to forked CPython daemons in memoryOverhead.',
    ruleOfThumb:
      'Prefer built-in `F.*` expressions (0 Python IPC); otherwise use Arrow `@pandas_udf` or `mapInPandas` with `memoryOverhead` >= 25–30%, never row-by-row `@udf`.',
  },

  'fn-streaming-watermark-merge': {
    id: 'fn-streaming-watermark-merge',
    blogHeadline: 'Stateful Streaming Memory Internals: withWatermark(), RocksDB State Store, and Delta MERGE INTO',
    blogSubtitle:
      'Why unwatermarked streams crash JVM heaps with Full GC spirals — and how RocksDB off-heap SSTables keep multi-million-key state stable.',
    readTimeMin: 8,
    tldr: [
      'Stateful operators (`groupBy(window(ts))`, `dropDuplicates`) buffer open keys across micro-batches — without `withWatermark()`, state grows unbounded until Executors OOM.',
      'Default `HDFSBackedStateStoreProvider` keeps every state key inside **Executor JVM Heap** (triggering multi-second Full GC); switching to `RocksDBStateStoreProvider` moves millions of keys off-heap into `memoryOverhead` + NVMe.',
      '`foreachBatch` paired with Delta `MERGE INTO` turns micro-batch streams into atomic, idempotent Silver upserts across retries.',
    ],
    problemStory:
      'A Kafka telemetry stream aggregating 5-minute windows runs smoothly on Day 1. By Day 14, micro-batch latency spikes, Executor Full GC freezes containers for 25 seconds every trigger, and tasks die with `OutOfMemoryError`.\n\nThink of stateful streaming like a hotel coat check holding open claim tickets across batches. Without a watermark, old unclaimed tickets from two weeks ago stay in the rack forever — and the default `HDFSBackedStateStoreProvider` piles all of them inside Executor JVM Heap.',
    solutionNarrative:
      'Adding `.withWatermark("event_ts", "10 minutes")` sets an explicit eviction clock (`maxObservedEventTime - 10m`) so expired window buckets flush out of state automatically. Tune that slack carefully against real arrival skew: too tight drops legitimate delayed mobile events as late data, while too wide bloats active state retention.\n\nOnce active state exceeds ~100K keys, switch `stateStore.providerClass` to `RocksDBStateStoreProvider`. RocksDB moves the state rack out of JVM Heap into native C++ off-heap block cache (`spark.executor.memoryOverhead`) backed by local NVMe SSTables and incremental cloud checkpoints — flattening JVM GC even across millions of keys, provided you budget `memoryOverhead` for RocksDB\'s native cache.\n\nPair bounded state with `foreachBatch` and Delta `MERGE INTO` for Silver deduplication. Unlike blind file appends that create duplicate rows if a micro-batch retries after a driver failure, `MERGE` keeps Lakehouse commits atomic and idempotent.',
    beforeCode: {
      title: 'Unbounded State in Default JVM Heap State Store',
      code: `# Zero watermark -> retains ALL historical window states in Executor JVM Heap forever -> OOM!
stream.groupBy(F.window("event_ts", "5 minutes"), "device").count().writeStream.start()`,
      issue: 'State grows forever across weeks until Executor JVM heap fills and Full GC collapses the stream.',
    },
    afterCode: {
      title: 'Bounded Watermark + RocksDB Off-Heap State Store',
      code: `spark.conf.set("spark.sql.streaming.stateStore.providerClass",
  "org.apache.spark.sql.execution.streaming.state.RocksDBStateStoreProvider")
bounded = stream.withWatermark("event_ts", "10 minutes") \\
  .groupBy(F.window("event_ts", "5 minutes"), "device").count()`,
      benefit: 'Evicts stale windows past the 10-minute watermark and isolates massive state maps off-heap inside RocksDB.',
    },
    driverMemoryBreakdown: [
      'Driver Coordinator (`MicroBatchExecution`) tracks Kafka offsets, computes global event-time watermarks (`offsetLog`, `commitLog`), and schedules micro-batch DAGs.',
      'During `foreachBatch` `MERGE INTO`, Driver inspects Delta `_delta_log` file stats to prune target Parquet files before launching Tasks.',
    ],
    executorMemoryBreakdown: [
      'Default `HDFSBackedStateStoreProvider` holds state hash maps inside **Executor JVM Heap**, competing with Execution pools and spiking Full GC past ~100K active keys.',
      '`RocksDBStateStoreProvider` stores state in **native C++ off-heap RAM (`spark.executor.memoryOverhead`)** plus local NVMe SST files, writing incremental delta checkpoints to cloud storage.',
    ],
    backendFlowSummary:
      'Driver advances watermarks per micro-batch -> Shuffle routes state keys -> Executors update RocksDB SSTables off-heap and evict expired windows before checkpoint commit.',
    ruleOfThumb:
      'Always attach a realistic `withWatermark()` to stateful streams (`window`, `dropDuplicates`, stream-stream joins) and switch to RocksDB once active keys exceed ~100K.',
  },
};
