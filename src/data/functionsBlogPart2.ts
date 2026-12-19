import { PySparkFunctionBlogSpec } from './functionsBlogPart1';

export const FUNCTIONS_BLOG_PART2: Record<string, PySparkFunctionBlogSpec> = {
  'fn-filter-pushdown': {
    id: 'fn-filter-pushdown',
    blogHeadline: 'Skipping 95% of Cloud Storage: How filter(), where(), and Catalyst Pushdown Dodge Disk Reads',
    blogSubtitle:
      'Why bare predicates push down to Parquet RowGroup footers on Executors — and how one wrapper function around a partition key forces a full-bucket scan.',
    readTimeMin: 6,
    tldr: [
      '`df.filter()` and `df.where()` compile to the exact same Catalyst `Filter` node (`where` is just an alias for `filter`).',
      'Bare SARGable checks like `col("dt") >= "2026-12-01"` let the Driver prune S3/ADLS directories via `PartitionFilters` and let Executors skip entire Parquet RowGroups using footer min/max stats via `PushedFilters`.',
      'Wrapping a column in `date_format(dt, ...)`, `substring(dt, 1, 7)`, or a Python `@udf` blinds Catalyst\'s pushdown rules — Spark opens every folder and decompresses every column chunk anyway.',
    ],
    problemStory:
      'A daily billing job only needs rows from `2026-12-01` — roughly `1.2 GB` tucked inside a `10 TB`, three-year Parquet table partitioned by `dt`. Someone writes `df.filter(F.date_format("dt", "yyyy-MM-dd") == "2026-12-01")` because the column arrives as a timestamp string. The job turns a 12-second read into a 28-minute crawl.\n\nOpen the Spark UI `SQL / DataFrame` tab and the culprit jumps out on the `FileScan parquet` box: `PartitionFilters: []` and `PushedFilters: []`. Catalyst cannot invert arbitrary functions to guess which folders or min/max blocks match. So Spark lists all 1,000+ date folders, schedules tens of thousands of tasks, and drags 10 TB of compressed bytes off S3 just to discard 99.9% of rows in memory.',
    solutionNarrative:
      'Think of Parquet files like indexed warehouse binders. Before unpacking a single shipping pallet, a smart clerk checks the aisle sign (partition folder name) and reads the summary sheet taped to the front of each box (Parquet RowGroup `[min, max]` footer statistics).\n\nWhen you write bare range predicates like `(F.col("dt") >= "2026-12-01") & (F.col("dt") < "2027-01-01")`, Catalyst\'s `PruneFileSourcePartitions` rule drops non-matching directories inside Driver memory before one task launches. Next, `PushDownPredicate` sinks those bounds below joins and projections straight into `FileScan parquet`. During task execution, Executors read the tiny Parquet footer first and skip entire multi-megabyte RowGroups without decompressing a single data page.\n\nWatch the trade-off on wide `OR` conditions and dictionary cardinality, though. `AND` predicates prune hard and fast, while `OR` across two different columns (`a > 100 OR b == "VIP"`) only skips a RowGroup if both min/max ranges miss. And if your table has unclustered UUIDs where every RowGroup spans `0000` to `ffff`, footer stats match every block — `PushedFilters` still passes down, yet zero blocks get skipped unless data is sorted or Z-Ordered first.',
    beforeCode: {
      title: 'Opaque Expression Kills Partition & RowGroup Pruning',
      code: `# date_format hides bare 'dt' column -> Spark brute-scans ALL 3 years of S3 folders!
df.filter(F.date_format(F.col("dt"), "yyyy-MM") == "2026-12")`,
      issue: '`PartitionFilters: []` and `PushedFilters: []` in the physical plan — Spark scans every partition folder and decompresses all 10 TB.',
    },
    afterCode: {
      title: 'Clean SARGable Range Predicates -> PushDownPredicate + DPP',
      code: `# Catalyst pushes partition filter directly to S3 directory listing + Parquet footers!
df.filter((F.col("dt") >= "2026-12-01") & (F.col("dt") < "2027-01-01"))`,
      benefit: 'Driver drops 97% of S3 directories before queueing tasks, and Executors skip non-matching RowGroups straight from Parquet footers.',
    },
    driverMemoryBreakdown: [
      'Driver `PruneFileSourcePartitions` filters `InMemoryFileIndex` path maps inside **Driver JVM Heap** before `DAGScheduler` queues tasks — stopping 50,000 dead-end tasks from ever entering the scheduler queue.',
      'If you filter via a small joined dimension table (`fact.join(dim_filtered, "dt")`), Spark\'s Dynamic Partition Pruning (DPP) waits for the `BroadcastExchange` result on the Driver, then prunes matching `fact` partition folders at runtime.',
    ],
    executorMemoryBreakdown: [
      'Surviving tasks read tiny Parquet footers into **Executor Off-Heap / Overhead** buffers first; skipped RowGroups never allocate decompression memory or `ColumnarBatch` arrays.',
      'Rows inside partially matching RowGroups stream through `VectorizedParquetRecordReader` into Tungsten off-heap `ColumnarBatch` vectors with minimal Eden GC churn.',
    ],
    backendFlowSummary:
      'Catalyst sinks bare predicates below joins -> Driver drops non-matching S3 partition paths -> Executors check Parquet footer min/max stats and skip cold RowGroups.',
    ruleOfThumb:
      'Leave partition and sorted columns bare inside `.filter()` / `.where()` (`dt >= ...`), then confirm non-empty `PartitionFilters` and `PushedFilters` in `.explain()` or the Spark UI `FileScan` node.',
  },

  'fn-cache-persist-memory': {
    id: 'fn-cache-persist-memory',
    blogHeadline: 'cache() vs persist() vs localCheckpoint(): How Unified Memory Pools Evict Blocks and Truncate DAGs',
    blogSubtitle:
      'Inside Spark\'s Execution-vs-Storage tug-of-war — why caching one-shot DataFrames triggers Shuffle spills, and why cache() never shortens Catalyst lineage.',
    readTimeMin: 7,
    tldr: [
      '`df.cache()` is an alias for `df.persist(StorageLevel.MEMORY_AND_DISK_DESER)` in PySpark SQL — it sets a lazy flag and stores zero bytes until an Action runs.',
      'Caching only pays for itself when an expensive intermediate DataFrame feeds **2 or more downstream Actions or iterative branches**; caching single-use DataFrames burns RAM that Joins and Sorts need.',
      'Calling `.cache()` inside a 40-iteration loop still lets the Catalyst LogicalPlan tree grow every step until the Driver stalls or throws `StackOverflowError`; use `df.localCheckpoint(eager=True)` every few iterations to sever the lineage graph.',
    ],
    problemStory:
      'Engineers hit a slow pipeline and start dropping `.cache()` after every major step, expecting each stage to lock in speed. Instead, downstream Shuffle stages begin spilling 50 GB to local NVMe disks and Executor GC spikes. Worse, an iterative ML or graph pipeline calling `df = df.join(deltas, "id").cache()` inside a `for` loop still freezes the Driver at iteration 30 with a massive planning hang or `StackOverflowError`.\n\nHere is why both failures catch teams off guard: Spark does not keep a separate dedicated vault for cached tables. Storage and Execution share the exact same Unified Memory room, and `.cache()` keeps the entire upstream blueprint attached to the DataFrame on the Driver.',
    solutionNarrative:
      'Picture `UnifiedMemoryManager` as a movable divider wall inside one Executor warehouse. One side holds cached blocks (Storage); the other side holds active Shuffle hash maps and Sort buffers (Execution). Execution can push that divider wall over and borrow idle Storage space, or even evict cached blocks if Storage crept past `spark.memory.storageFraction` (`50%`). Whenever you cache a table you only read once, you shrink the room available for joins and force Tungsten to spill Shuffle runs to disk.\n\nTreat `.cache()` like a surgical tool: call `.persist(StorageLevel.MEMORY_AND_DISK)` only on shared fork points reused by two or more downstream branches, materialize it once with a downstream Action, and call `.unpersist()` the moment those branches finish. Watch out for partial reads like `df.cache(); df.limit(10).show()` — Spark UI\'s `Storage` tab will read `Fraction Cached: 2%`, leaving 98% of partitions uncached until a full scan walks the whole dataset.\n\nFor deep iterative loops (`for i in range(40)`), caching does not stop Catalyst from re-walking all 40 nested join plans during Driver analysis. Calling `df = df.localCheckpoint(eager=True)` every 5–10 iterations materializes the current partitions onto Executor local storage and swaps the entire 40-hop LogicalPlan for a 1-node `ExistingRDD` stub. Notice the trade-off: `localCheckpoint()` sacrifices fault-tolerance replay across lost nodes in exchange for instant Driver planning; if node loss during the loop is unacceptable, configure `spark.sparkContext.setCheckpointDir(...)` and use `df.checkpoint(eager=True)` on durable HDFS/S3 storage.',
    beforeCode: {
      title: 'Blind Chained cache() Inside Iterative Loop',
      code: `for i in range(40):
    df = df.join(deltas, "id").cache()  # Lineage grows infinitely -> Driver hang / Execution starvation!`,
      issue: 'Shrinks Shuffle Execution headroom while letting Catalyst AST depth grow unchecked across 40 loop iterations until the Driver chokes.',
    },
    afterCode: {
      title: 'Targeted persist(MEMORY_AND_DISK) + Loop localCheckpoint()',
      code: `base_reused.persist(StorageLevel.MEMORY_AND_DISK)  # reused by 3 branches
for i in range(40):
    df = df.join(deltas, "id")
    if i % 5 == 0: df = df.localCheckpoint(eager=True)  # truncates Driver lineage!
base_reused.unpersist()`,
      benefit: 'Shares cached fork roots across branches, releases Execution memory right after use, and cuts loop AST depth on the Driver.',
    },
    driverMemoryBreakdown: [
      'Driver `BlockManagerMaster` tracks `(rddId_partitionId -> ExecutorHost)` metadata in **Driver JVM Heap**; `CacheManager` checks logical plan equivalence on every query.',
      'Calling `localCheckpoint(eager=True)` swaps deep nested `LogicalPlan` trees in **Driver Heap** for a flat `LogicalRDD` leaf, stopping exponential Catalyst rule traversal.',
    ],
    executorMemoryBreakdown: [
      'Cached SQL blocks land in Executor **Storage Memory** as compressed columnar batches (`InMemoryColumnarTableScan`), unlike raw RDD `MEMORY_ONLY` Java objects.',
      'When Execution needs RAM, blocks under `MEMORY_ONLY` get dropped from memory (forcing full upstream DAG recomputation later), while `MEMORY_AND_DISK` spills evicted blocks to local SSD.',
    ],
    backendFlowSummary:
      'Lazy cache marker in Driver `CacheManager` -> First full Action populates Executor Storage blocks -> Execution borrows or evicts excess above the 50% Storage floor -> `unpersist()` reclaims space; `localCheckpoint()` cuts Driver lineage.',
    ruleOfThumb:
      'Cache only multi-branch fork points (`MEMORY_AND_DISK`), call `.unpersist()` immediately after fan-out finishes, and drop `localCheckpoint(eager=True)` every 5–10 steps inside iterative loops.',
  },

  'fn-rollup-cube-pivot': {
    id: 'fn-rollup-cube-pivot',
    blogHeadline: 'The Row Multiplier Inside pivot(), rollup(), and cube(): Stopping ExpandExec Shuffle Explosions',
    blogSubtitle:
      'Why cube() on 8 dimensions clones every input row 256 times before shuffling — and why an unbounded pivot() secretly launches a full pre-scan job.',
    readTimeMin: 6,
    tldr: [
      '`cube(k1..kN)` multiplies every input row by **`2^N`** inside `ExpandExec` before network Shuffle (`cube` on 8 columns turns 1 TB into 256 TB on the wire).',
      '`rollup(k1..kN)` only emits **`N + 1`** hierarchical subtotals instead of all `2^N` subsets.',
      'Passing `.pivot("region")` without an explicit value list forces Spark to run an extra blocking Distinct Job that collects all unique strings back to the Driver before your real aggregation even starts.',
    ],
    problemStory:
      'A BI team adds `sales.cube("country", "channel", "brand", "tier", "device", "plan", "quarter", "currency").sum("revenue")` on a 1 TB table to serve every dashboard slice at once. Minutes later, NVMe disks saturate, network shuffle write hits hundreds of terabytes, and Executors crash with spill timeouts.\n\nThen someone swaps to `.groupBy("year").pivot("month").sum("revenue")` and spots a strange surprise on Spark UI: a mysterious `Job 0` runs first, scanning the entire 1 TB table before the actual aggregation job begins. Leaving out the second argument to `.pivot()` forces Spark to discover the output column names dynamically on the Driver.',
    solutionNarrative:
      'Catalyst implements `cube()` and `rollup()` using an operator called `ExpandExec` that works like an office photocopier standing right in front of the shipping dock. Every single `UnsafeRow` enters `ExpandExec`, gets cloned `K` times with different combinations of `NULL` masks for subtotal levels (`2^N` copies for `cube`, `N + 1` copies for `rollup`), and then marches into `SortShuffleWriter` across the network.\n\nKeep `cube()` strictly to 3 or 4 low-cardinality dimensions, or pre-aggregate fine-grained facts first so `ExpandExec` clones thousands of summarized rows instead of billions of raw events. When business only drills down a hierarchy (`country -> region -> city`), use `rollup()`, or specify exact combinations with Spark SQL `GROUPING SETS`. Also watch for `NULL` ambiguity: rolled-up subtotals inject `NULL` into omitted grouping columns, so wrap outputs with `F.grouping("country")` (`1` = subtotal row, `0` = real data `NULL`) so dashboards never confuse missing keys with grand totals.\n\nFor `.pivot()`, always pass known column values explicitly: `.pivot("month", ["Jan", "Feb", ..., "Dec"])`. The Driver builds the output schema immediately in zero seconds, skipping the extra full-table Distinct scan and guarding the Driver against `spark.sql.pivotMaxValues` (`10000`) crashes.',
    beforeCode: {
      title: 'Wildcard cube() (2^N Blowup) + Unbounded pivot()',
      code: `# Duplicate EVERY row 64x (2^6) + runs hidden Distinct scan Job for pivot columns!
df.groupBy("yr").pivot("region").sum("amt")
df.cube("c1", "c2", "c3", "c4", "c5", "c6").sum("amt")`,
      issue: 'Launches a surprise full-table pre-scan job for pivot column discovery and multiplies every row 64x inside `ExpandExec` before shuffling.',
    },
    afterCode: {
      title: 'Explicit Pivot List + Targeted Rollup / Grouping Sets',
      code: `df.groupBy("yr").pivot("region", ["US", "EU", "APAC"]).sum("amt")
df.rollup("country", "region", "city").sum("amt")  # only N+1 = 4x slices!`,
      benefit: 'Skips the pre-scan job completely and caps row expansion at linear `N + 1` slices.',
    },
    driverMemoryBreakdown: [
      'Unbounded `.pivot("region")` triggers a **blocking eager Job** that calls `collect()` on distinct pivot strings into **Driver JVM Heap** to synthesize DataFrame column names.',
      'High-cardinality pivot columns breach `spark.sql.pivotMaxValues` (`10,000` default cap) and fail Driver analysis before Stage 1 runs.',
    ],
    executorMemoryBreakdown: [
      '`ExpandExec` clones each `UnsafeRow` `2^N` (`cube`) or `N + 1` (`rollup`) times in **Execution Memory** directly upstream of `SortShuffleWriter` buffers and `HashAggregate` `BytesToBytesMap` pages.',
      'Wide `cube()` calls easily saturate Execution Memory, forcing heavy disk spills during Shuffle Write and Red GC if any `object` aggregates (like `collect_list`) sit downstream.',
    ],
    backendFlowSummary:
      'Unbounded `.pivot()` runs an extra Driver Distinct Job first; `cube`/`rollup` multiply `UnsafeRow` streams inside `ExpandExec` -> `Exchange` Shuffle -> `HashAggregate`.',
    ruleOfThumb:
      'Pass explicit value lists to `.pivot(col, [...])`, keep `cube()` under 4 dimensions (or pre-aggregate first), and tag subtotals with `F.grouping_id()` so subtotal `NULL`s never masquerade as raw data.',
  },

  'fn-sort-orderby': {
    id: 'fn-sort-orderby',
    blogHeadline: 'orderBy() vs sortWithinPartitions(): Why Global Sorting Runs a Hidden Sampler and Spills on Skew',
    blogSubtitle:
      'How RangePartitioning samples keys onto the Driver to build global order — and why local radix sorting gives Parquet identical compression with zero shuffle.',
    readTimeMin: 6,
    tldr: [
      '`df.orderBy()` (alias `.sort()`) enforces strict global order across every partition: it triggers a **RangePartitioner sampling Job**, a **full network Shuffle**, and a local **Tungsten Radix Sort**.',
      'When writing Parquet or Delta files where you only want tight Zstd compression and RowGroup min/max skipping inside each file, call `.sortWithinPartitions()` — **zero network shuffle**.',
      'Calling `.orderBy()` before `.write.parquet()` still outputs multiple parallel part files whose global boundary metadata is lost to downstream readers unless files stay small and co-located.',
    ],
    problemStory:
      'An engineer adds `.orderBy("user_id", "event_ts")` right before `.write.parquet("s3://silver/events/")` to tighten Parquet RowGroup min/max ranges. Job runtime triples overnight.\n\nChecking Spark UI reveals an unexpected extra stage before the sort shuffle even begins, plus gigabytes of network Shuffle Write and heavy NVMe disk spills inside `UnsafeExternalSorter`. Worse, writing 200 parallel Parquet files after `orderBy()` still scatters rows across 200 unordered task files on S3 if another team reads specific partitions or merges later.',
    solutionNarrative:
      'Global `orderBy()` solves a much harder problem than local file sorting: Partition 0\'s highest `user_id` must sit strictly below Partition 1\'s lowest `user_id`. To guess evenly spaced split boundaries without sorting everything on one machine, Spark\'s `RangePartitioner` runs a hidden Stage 0 sampling job, pulls key samples back into **Driver JVM Heap**, computes quantile cutoffs, and shuffles 100% of your terabytes across the network (`Exchange rangepartitioning`).\n\nNotice the trap when a single `user_id` holds 30% of all events (bot traffic or a huge enterprise tenant): `RangePartitioner` places that hot key into a single partition, and one Executor slot grinds through gigabytes of local disk spill inside `UnsafeExternalSorter` while 199 cores sit idle.\n\nIf your real goal is smaller Zstd Parquet files and sharp RowGroup min/max footers, swap `.orderBy()` for `.sortWithinPartitions("user_id", "event_ts")` (optionally preceded by `.repartition(N, "dt")` to size output files to 128–512 MB). Each Executor sorts its own local slice in-place using Tungsten\'s 16-byte `[prefix + recordPtr]` radix array, cutting out both the sampling pass and the cross-node network transfer.',
    beforeCode: {
      title: 'Unnecessary Global orderBy() Before Parquet Write',
      code: `# Runs hidden RangePartitioner sampling Job + Full 1 TB Network Shuffle before writing!
events.orderBy("user_id", "event_ts").write.parquet("s3://silver/events/")`,
      issue: 'Pays for an extra RangePartitioner key-sampling pass plus a 1 TB network shuffle right before writing parallel Parquet files.',
    },
    afterCode: {
      title: 'Zero-Shuffle sortWithinPartitions() (Co-located Sorting)',
      code: `# Repartition if needed, then sort rows INSIDE each local Executor partition!
events.sortWithinPartitions("user_id", "event_ts").write.parquet("s3://silver/events/")`,
      benefit: 'Zero sampling job, zero network shuffle, and sorted Parquet RowGroups inside every output file.',
    },
    driverMemoryBreakdown: [
      'For `.orderBy()`, `RangePartitioner` executes a reservoir-sampling stage that collects sampled sort keys into **Driver JVM Heap** to compute quantile partition bounds.',
      '`.sortWithinPartitions()` triggers zero sampling jobs and adds zero Driver heap metadata.',
    ],
    executorMemoryBreakdown: [
      'Both operations sort using Tungsten `UnsafeExternalSorter` in **Unified Execution Memory**, holding cache-friendly 16-byte `[sortPrefix + 64-bit pagePointer]` pairs off-heap and spilling sorted runs to local NVMe disk when full.',
      'The cost gap comes before sorting: `orderBy()` executes a full `Exchange rangepartitioning` network shuffle across Executors, while `sortWithinPartitions()` sorts strictly inside local task slots.',
    ],
    backendFlowSummary:
      '`orderBy()`: Driver key-sample Job -> `Exchange rangepartitioning` Shuffle -> Execution Radix Sort; `sortWithinPartitions()`: local Execution Radix Sort (`0 B` shuffle).',
    ruleOfThumb:
      'Reserve `.orderBy()` for final small outputs, `.limit(N)` top-K queries, or UI tables; use `.sortWithinPartitions()` right before `.write.parquet()` to optimize compression and RowGroup pruning with zero shuffle.',
  },

  'fn-storage-formats-crypto': {
    id: 'fn-storage-formats-crypto',
    blogHeadline: 'Parquet, Zstd, and Column Encryption: Controlling S3 File Sizes, Compression RAM, and KMS Keys',
    blogSubtitle:
      'How Spark writes columnar RowGroups in parallel — why unaligned partitionBy() spawns 100k tiny files, and how PARE locks PII columns per footer.',
    readTimeMin: 7,
    tldr: [
      'Columnar formats (**Parquet / ORC / Delta**) with **Zstd** (`zstd`) cut storage 30–50% below Snappy while decoding fast in native C buffers; row-oriented **Avro** fits Kafka/Schema Registry streams where full records are read every time.',
      'Calling `.write.partitionBy("country")` without pre-repartitioning or `maxRecordsPerFile` writes `ShuffleTasks × DistinctKeys` tiny objects, choking S3 listing and future Driver `InMemoryFileIndex` loads.',
      '**Parquet Modular Encryption (`PARE`)** encrypts sensitive columns (`ssn`, `card_num`) with envelope KMS keys per RowGroup so non-PII analytics run unencrypted at full vectorized speed.',
    ],
    problemStory:
      'An analytics team writes raw events as uncompressed JSON or row-oriented Avro, blowing up cloud storage bills 8x and forcing queries to scan every unused string field just to sum one revenue column. Another team turns on `.partitionBy("country", "event_date")` after a 400-partition shuffle, flooding S3 with 80,000 tiny 60 KB Parquet files that stall future `spark.read` planning on the Driver.\n\nWorse, compliance demands encrypting two PII columns (`ssn`, `card_num`). Dropping those columns breaks fraud joins, while encrypting the entire S3 bucket with a single KMS key means either every analyst sees raw SSNs or nobody can run basic revenue sums.',
    solutionNarrative:
      'Parquet packs columns side by side inside 128 MB RowGroups using dictionary and run-length encoding, then compresses each page with Zstd or Snappy. Think of a 128 MB Parquet file like a partitioned shipping container: `.option("compression", "zstd")` shrinks wide strings heavily in `memoryOverhead` native buffers, while `.repartition("country")` before `.partitionBy("country")` ensures each Executor task writes one fat container per country instead of 200 tiny boxes.\n\nSet `.option("maxRecordsPerFile", 5000000)` when one hot country (`US`) dominates 80% of rows so a single task does not emit one 15 GB monster file. On Delta Lake or Iceberg tables, enable `optimizeWrite` or run periodic `OPTIMIZE` to keep target files right inside the 128–512 MB sweet spot.\n\nFor strict PII isolation, **Parquet Modular Encryption (`PARE`)** wraps individual column chunks (`ssn`) in AES-GCM using a Data Encryption Key (`DEK`) locked by a KMS Key Encryption Key (`KEK`). Non-PII queries that omit `ssn` from `.select()` never request `Key_PII` from KMS, reading unencrypted columns at full vectorized speed. Just do not set `parquet.encryption.cache.lifetime.seconds = 0` — disabling Executor DEK caching sends one HTTPS request to AWS/GCP KMS per task and triggers immediate `ThrottlingException` rate limits.',
    beforeCode: {
      title: 'Row-Heavy Uncompressed Dump + Unbounded Small-File Scatter',
      code: `# Bloats S3 storage & creates 200x50 tiny fragmented folders!
df.write.partitionBy("country").json("s3://lake/transactions/")`,
      issue: 'Burns 8x storage on row-oriented JSON, loses columnar pushdown, and scatters up to `tasks × countries` tiny files across object storage.',
    },
    afterCode: {
      title: 'Compressed Columnar Parquet + Bounded File Records & KMS Encryption Hook',
      code: `df.repartition("country").write \\
  .option("compression", "zstd") \\
  .option("maxRecordsPerFile", 5000000) \\
  .partitionBy("country").parquet("s3://lake/transactions/")`,
      benefit: 'Aligns rows by partition key, compresses pages with Zstd, caps giant skewed files via `maxRecordsPerFile`, and preserves vectorized RowGroup stats.',
    },
    driverMemoryBreakdown: [
      'During commit, `FileFormatWriter` coordinates atomic `_temporary` task directories and writes `_SUCCESS` (or `_delta_log/*.json` manifests) on **Driver JVM Heap** after all tasks finish.',
      'For `PARE`, the Driver initializes KMS factory configs (`parquet.encryption.kms.client.class`) in Hadoop session configuration.',
    ],
    executorMemoryBreakdown: [
      'Each write task buffers up to `parquet.block.size` (`128 MB` target RowGroup) across **Executor Heap** and native C-library Zstd compression buffers inside **Container `memoryOverhead`** before streaming multipart S3 uploads directly in parallel.',
      'Under `PARE`, Executors cache unwrapped DEKs briefly in RAM (`parquet.encryption.cache.lifetime.seconds`) and decrypt column chunks via CPU **AES-NI** hardware instructions.',
    ],
    backendFlowSummary:
      'Executors encode and Zstd-compress parallel 128 MB RowGroups straight into multipart cloud uploads via `memoryOverhead`; Driver commits final table manifests once all tasks succeed.',
    ruleOfThumb:
      'Write analytical tables as Zstd Parquet/Delta, align partitions via `repartition("part_col")` + `maxRecordsPerFile` for 128–512 MB files, and cache KMS DEKs (`3600s`) when using column encryption.',
  },

  'fn-na-handling': {
    id: 'fn-na-handling',
    blogHeadline: 'NULL vs IEEE NaN in PySpark: Why fillna(0) Misses Float NaN and How Bitmasks Run Zero-Shuffle',
    blogSubtitle:
      'The silent floating-point trap coming out of Pandas/CSV pipelines — plus type-matching rules for fillna(), dropna(), and replace() inside Tungsten.',
    readTimeMin: 5,
    tldr: [
      'IEEE `Float("nan")` and `Double("nan")` are **NOT `NULL`** in Spark SQL (`isNull()` returns `False`, and `na.fill(0)` skips right past `NaN` values, turning downstream `SUM()` into `NaN`).',
      'Type-matching trap: scalar `df.na.fill(0)` fills **numeric** columns only, while `df.na.fill("NA")` fills **string** columns only; pass an explicit dictionary (`fillna({"amt": 0, "city": "NA"})`) so types never slip through.',
      'All `na.fill()`, `na.drop()`, and `na.replace()` calls compile into narrow Tungsten `UnsafeRow` null-bitmask checks inside `WholeStageCodegen *(1)` with **zero Shuffle**.',
    ],
    problemStory:
      'A feature pipeline ingests Parquet exported from upstream Pandas notebooks, runs `df.na.fill(0.0)` to scrub missing metrics, and feeds the result into a training job. Two hours later the trainer crashes with `ValueError: Input contains NaN`, and the daily KPI dashboard shows `NaN` for total revenue.\n\nNobody broke `fillna()` — Spark is following SQL and IEEE-754 rules strictly. In SQL, `NULL` means "absent value," tracked by a 0/1 bit in the `UnsafeRow` header. In floating-point hardware, `NaN` is an actual valid 64-bit IEEE payload stored inside the data slot, so `isNull()` returns `False` and `fillna(0.0)` leaves `NaN` completely untouched.',
    solutionNarrative:
      'Think of an `UnsafeRow` like a locked mailbox row with a status LED on each door. `NULL` turns the LED off so Spark does not even read the slot; `NaN` turns the LED on and puts a corrupt slip inside the box. `na.fill()` only checks the LED.\n\nWhenever upstream data passes through Pandas, NumPy, or messy CSV parsers, sanitize `NaN`s explicitly with `F.nanvl(F.col("ratio"), F.lit(0.0))` (or convert them to real `NULL` via `F.when(F.isnan("ratio"), F.lit(None)).otherwise(F.col("ratio"))`) before calling aggregations or `.na.fill()`. Also watch two classic mismatches: `fillna()` skips empty strings `""` (convert them first with `.na.replace("", None, subset=[...])`), and `dropna()` defaults to `how="any"` across *every* column — one optional sparse tag column can wipe out 90% of valid orders unless you pass `subset=["order_id"]`.\n\nExecution-wise, all of these `na.*` helpers compile down to `Coalesce` and `IsNotNull` predicates inside `WholeStageCodegen *(1)`. Even better: `.na.drop(subset=["order_id"])` pushes `IsNotNull(order_id)` straight down into Parquet `PushedFilters` so null blocks skip at scan time.',
    beforeCode: {
      title: 'Assuming fillna(0) Catches NaN & All Types',
      code: `# Leaves Float("nan") in column 'ratio' & breaks downstream sum() -> NaN!
clean = df.na.fill(0)`,
      issue: 'Skips string `NULL`s, ignores empty `""`, and leaves IEEE `Float("nan")` inside numeric columns to poison downstream `sum()` and ML vectors.',
    },
    afterCode: {
      title: 'Type-Explicit Fill Map + IEEE NaN Guard',
      code: `clean = df.withColumn("ratio", F.nanvl(F.col("ratio"), F.lit(0.0))) \\
  .na.fill({"ratio": 0.0, "country": "UNKNOWN"}) \\
  .na.drop(subset=["order_id"])`,
      benefit: 'Converts IEEE `NaN`s via `nanvl`, fills numeric and string columns deterministically, and pushes `IsNotNull(order_id)` into Parquet scans.',
    },
    driverMemoryBreakdown: [
      'Driver Catalyst iterates schema column types in `< 1 ms` inside **Driver JVM Heap**, rewriting `na.fill` / `na.drop` / `na.replace` dictionaries into `Coalesce`, `CaseWhen`, and `IsNotNull` expressions.',
    ],
    executorMemoryBreakdown: [
      'Executors check the `BitSet` null bitmask at byte offset `0` of every off-heap `UnsafeRow` directly in CPU registers — zero Java object allocation, minimal GC, and `0 B` shuffle.',
    ],
    backendFlowSummary:
      'Driver maps `na.*` rules to typed `Coalesce` / `IsNotNull` AST nodes -> Executors test `UnsafeRow` null bitmasks inline inside `WholeStageCodegen *(1)`.',
    ruleOfThumb:
      'Guard float metrics with `F.nanvl()` or `F.isnan()`, normalize `""` with `.na.replace()`, pass explicit `{col: default}` dicts to `.na.fill()`, and always pass `subset=[...]` to `.na.drop()`.',
  },

  'fn-isin-between': {
    id: 'fn-isin-between',
    blogHeadline: '10 Values vs 100,000 IDs: Why Huge isin() Lists Freeze Catalyst — and When Broadcast left_semi Wins',
    blogSubtitle:
      'The 64 KB Janino JVM bytecode ceiling behind giant col.isin(ids) calls, plus inclusive between() timestamp traps and NULL negation pitfalls.',
    readTimeMin: 6,
    tldr: [
      '`col.isin(...)` and `col.between(a, b)` compile into tight narrow filters (`InSet` and range bounds) that push straight into Parquet `PushedFilters` with zero Shuffle.',
      'Passing **10,000–500,000 IDs** into `col.isin(huge_list)` injects hundreds of thousands of `Literal` nodes into **Driver JVM Heap**, stalls planning for minutes, and trips Janino\'s **64 KB JVM method bytecode limit** on Executors.',
      'Above ~500 dynamic IDs, materialize the IDs into a tiny DataFrame and run `df.join(F.broadcast(ids_df), "acct_id", "left_semi")` for an instant O(1) hash probe.',
    ],
    problemStory:
      'A fraud filter pulls 80,000 flagged account IDs from an API and drops them straight into `txns.filter(F.col("acct_id").isin(blacklist_80k))`. The cluster stalls with a giant empty white gap on Spark UI\'s timeline before one task even starts.\n\nFour minutes later, the logs print `Code generation failed ... exceeds 64 KB JVM bytecode limit` and Executors fall back to slow interpreted expression evaluation — running 10x slower per row than normal compiled code.',
    solutionNarrative:
      'Passing 80,000 Python constants into `.isin()` forces Catalyst to construct an 80,000-branch AST tree in **Driver JVM Heap**, serialize that bloated expression closure to every task, and ask Janino to compile an 80,000-entry Java comparison method. JVM classfiles cap single-method bytecode at `64 KB`, so Janino gives up and forces Executors onto the slow interpreted tree walker.\n\nKeep `.isin()` strictly for small static sets (roughly under 500 values, where Catalyst converts `In` into a fast `InSet` hash check and pushes it into Parquet `PushedFilters`). Once your filter list grows past ~500 items, load the IDs into `ids_df = spark.createDataFrame([(x,) for x in ids], ["acct_id"])` and execute `txns.join(F.broadcast(ids_df), "acct_id", "left_semi")`. Spark builds one compact read-only `HashedRelation`, ships it once per Executor via `TorrentBroadcast`, and probes millions of rows in O(1) time without shuffling `txns` or bloating Catalyst ASTs.\n\nTwo small-filter traps still bite teams every week: first, `.between(a, b)` is inclusive on **both** ends (`>= a AND <= b`), so `ts.between("2026-01-01", "2026-01-31")` casts the end date to `2026-01-31 00:00:00` and drops every event on January 31 after midnight! Second, negating `~F.col("status").isin(["CLOSED", "VOID"])` returns `UNKNOWN` for `NULL` rows, dropping `NULL` records unless you explicitly write `| F.col("status").isNull()`.',
    beforeCode: {
      title: 'Giant Python List Passed to .isin() Anti-Pattern',
      code: `# 80,000 literals inside AST bloats Driver Heap & exceeds 64KB Janino bytecode ceiling!
df.filter(F.col("acct_id").isin(list_of_80k_ids))`,
      issue: 'Stalls Driver AST compilation for minutes, bloats task closure RPCs, and exceeds Janino\'s 64 KB bytecode limit on Executors.',
    },
    afterCode: {
      title: 'Broadcast left_semi Join (O(1) Hash Lookup)',
      code: `ids_df = spark.createDataFrame([(x,) for x in list_of_80k_ids], ["acct_id"])
df.join(F.broadcast(ids_df), "acct_id", "left_semi")  # Zero Fact Shuffle! O(1) hash probe!`,
      benefit: 'Compiles Driver planning in milliseconds and executes an O(1) broadcast hash probe across Executors with zero fact-table shuffle.',
    },
    driverMemoryBreakdown: [
      'Giant `.isin(list)` embeds tens of thousands of `Literal` AST objects in **Driver JVM Heap**, stalling Catalyst `RuleExecutor` and inflating serialized Task closures.',
      'Broadcast `left_semi` builds one compact `HashedRelation` (~5 MB in Driver Heap for 80k strings) and distributes it once via `TorrentBroadcast`.',
    ],
    executorMemoryBreakdown: [
      'Small `InSet` and `between` run inline inside off-heap Tungsten registers (`WholeStageCodegen *(1)`, zero heap allocation).',
      'Broadcast `left_semi` shares one read-only hash table in **Executor Storage / Execution RAM**, probing incoming fact rows in O(1) instead of checking 80,000 literals.',
    ],
    backendFlowSummary:
      'Small lists stay in Driver `PushDownPredicate` (`InSet`); lists > ~500 items switch to `createDataFrame` + `broadcast(..., "left_semi")` into shared Executor `HashedRelation` probes.',
    ruleOfThumb:
      'Use `.isin()` and `.between()` for small static bounds (< 500 items) and half-open timestamp ranges (`>= start & < end_next_day`); switch to `broadcast` + `left_semi` above ~500 dynamic keys.',
  },

  'fn-substring-pad': {
    id: 'fn-substring-pad',
    blogHeadline: '1-Based SQL Indexes and Silent Truncation: substring(), instr(), and lpad() on UTF8String Bytes',
    blogSubtitle:
      'Why instr() returning 0 breaks Python find() mental models, why lpad() chops strings past target length, and how Tungsten slices UTF-8 without Java Strings.',
    readTimeMin: 5,
    tldr: [
      'Spark SQL string positions are **1-based, not 0-based**: `substring(col, 1, 4)` grabs characters 1–4 (`pos=0` aliases `pos=1` due to legacy SQL quirks), and `instr(col, "@")` returns **`0` for not found** (unlike Python\'s `str.find()` returning `-1`).',
      'Hidden truncation trap: `lpad(col, 5, "0")` **chops off characters** when an input string is already longer than 5 characters (`lpad("1234567", 5, "0")` becomes `"12345"`).',
      'Fixed-position functions (`substring`, `instr`, `lpad`, `rpad`) run directly on Tungsten\'s off-heap `UTF8String` byte slices (`WholeStageCodegen *(1)`), skipping regex engine startup completely.',
    ],
    problemStory:
      'A Python developer porting email validation writes `df.filter(F.instr("email", "@") >= 0)` because in Python, `.find("@")` returns `-1` when missing. Every single malformed email with no `@` passes the filter anyway.\n\nNext week, a billing job calls `F.lpad("invoice_num", 8, "0")` assuming Spark only pads short IDs. When 10-digit enterprise invoices arrive, `lpad` quietly shears off the last two digits (`"1234567890"` -> `"12345678"`), merging different customers onto the same invoice key.',
    solutionNarrative:
      'Treat Spark SQL string APIs strictly by SQL rules, not Python rules: position `1` is the first character, negative `pos` counts from the right tail (`substring(col, -4, 4)`), and `instr(col, sub) == 0` means the substring is absent (`> 0` means matched). Whenever you use `lpad()` or `rpad()` on identifiers that might grow past the fixed width, wrap them in `F.when(F.length("id") < 8, F.lpad("id", 8, "0")).otherwise(F.col("id"))` so long IDs never get chopped.\n\nWhen positions are fixed or delimiter offsets are predictable, `substring()` + `instr()` outperform `regexp_extract()` by 3x–5x on Executor CPUs. Instead of decoding off-heap `UnsafeRow` bytes into temporary Java `String` objects for `java.util.regex.Matcher`, Catalyst calls `UTF8String.substringSQL()` directly on contiguous UTF-8 byte spans inside Tungsten memory, respecting multi-byte characters while keeping Young Gen GC sweeps near zero.\n\nJust keep one pushdown trade-off in mind: never put `F.substring("dt", 1, 7) == "2026-12"` inside `.filter()` on a date-partitioned table. That wrapper blocks `PartitionFilters` — write `F.col("dt").startswith("2026-12")` or a bare range (`>= "2026-12-01"`) instead.',
    beforeCode: {
      title: 'Python 0-Index Mental Model Trap in SQL String APIs',
      code: `# Assumes Python find() -1 behavior -> instr == 0 actually means NOT FOUND!
df.filter(F.instr("email", "@") >= 0)  # Matches EVERY row including missing '@'!!`,
      issue: 'Every email without `@` passes because Spark `instr()` returns `0` (not `-1`) when a substring is missing.',
    },
    afterCode: {
      title: 'Strict 1-Indexed SQL Slicing Inside UTF8String',
      code: `df.filter(F.instr("email", "@") > 0) \\
  .withColumn("acct_padded", F.lpad(F.col("acct_num").cast("string"), 10, "0")) \\
  .withColumn("prefix4", F.substring("acct_padded", 1, 4))`,
      benefit: 'Fixes the 1-based offset check (`> 0`) and slices contiguous off-heap `UTF8String` bytes without regex overhead.',
    },
    driverMemoryBreakdown: [
      'Catalyst validates column string types and constant offset/pad literals inside the `Project` LogicalPlan in **Driver JVM Heap** (`< 1 KB`).',
    ],
    executorMemoryBreakdown: [
      '`UTF8String` walks UTF-8 byte lengths directly inside off-heap `UnsafeRow` memory (`L1/L2` CPU cache speed), allocating small byte arrays only for padded outputs (`lpad` / `rpad`) with minimal Young Gen GC.',
    ],
    backendFlowSummary:
      'Pure narrow `Filter` and `Project` bytecode operating directly over Executor off-heap `UTF8String` spans with zero regex compilation and zero Shuffle.',
    ruleOfThumb:
      'Remember SQL string indexing starts at `1` (`instr == 0` means missing), guard `lpad()` against strings exceeding target length, and pick `substring`/`instr` over regex whenever offsets are predictable.',
  },

  'fn-map-functions': {
    id: 'fn-map-functions',
    blogHeadline: 'create_map(), str_to_map(), and element_at(): Safe Key Lookups Without ANSI Panics or Java HashMaps',
    blogSubtitle:
      'Why map_col["missing"] crashes under Spark ANSI mode while element_at() returns NULL — and how ArrayBasedMapData packs key/value arrays off-heap.',
    readTimeMin: 6,
    tldr: [
      'Bracket lookups (`col("tags")["os"]` or `col("arr")[0]`) throw runtime exceptions on missing keys or out-of-bounds slots when `spark.sql.ansi.enabled=true` (default in Spark 4.0 / DBR 13+); **`F.element_at(col("tags"), "os")`** (or `F.try_element_at`) returns `NULL` safely in both modes.',
      'Note the indexing split on Arrays: bracket `arr[0]` is **0-based**, while `F.element_at(arr, 1)` is **1-based** (`-1` grabs the last element).',
      'Catalyst stores Spark Maps as two parallel contiguous `UnsafeArrayData` blocks (`ArrayBasedMapData`) off-heap, avoiding heavy per-row Java `HashMap` GC pressure.',
    ],
    problemStory:
      'A team upgrades a Lakehouse job to Spark 4.0 or Databricks Runtime 13+, where `spark.sql.ansi.enabled` flips to `true` by default. Within minutes, a routine ETL job parsing sparse telemetry tags via `df.withColumn("os", F.col("tags")["device_os"])` crashes the stage with `SparkNoSuchElementException` on the first row lacking a `"device_os"` key.\n\nEarlier Spark versions quietly returned `NULL` on missing keys, masking sparse metadata schemas for years. Under strict ANSI SQL, bracket subscripting treats missing keys and out-of-bounds indices as hard errors.',
    solutionNarrative:
      'Swap bracket indexing (`tags["key"]`, `arr[0]`) for `F.element_at(F.col("tags"), "device_os")` — or `F.try_element_at()` if you want absolute immunity across both Map keys and Array out-of-bounds indices in ANSI mode. Watch the subtle syntax gotcha when using `element_at()` on Arrays instead of Maps: `element_at(arr, 1)` returns the **first** item (SQL 1-based), whereas `element_at(arr, -1)` returns the **last** item.\n\nUnder the hood, Catalyst does not allocate millions of Java `HashMap` objects on Executor heaps. `create_map()` and `str_to_map()` serialize data into `ArrayBasedMapData` inside `UnsafeRow`: all keys sit packed in one contiguous off-heap `UnsafeArrayData` block, and all values sit in a second parallel `UnsafeArrayData` block right beside it.\n\nTwo edge cases still trip engineers building maps: `str_to_map(col, pairDelim, keyValDelim)` splits using **regex**, so escape pipes and dots like `str_to_map(col, "\\|", "=")`! Second, Spark forbids `NULL` keys (`NULL_IN_MAP_KEY` runtime crash), and duplicate keys depend on `spark.sql.mapKeyDedupPolicy` (`EXCEPTION` vs `LAST_WIN`). Keep maps compact (under a few hundred keys per row), because `element_at()` scans the key array linearly inside each row and giant maps inflate `UnsafeRow` sizes.',
    beforeCode: {
      title: 'Fragile Bracket Indexing Under Spark ANSI Mode',
      code: `# Crashes entire stage under ansi.enabled=true when 'device_os' key is missing!
df.withColumn("os", F.col("tags")["device_os"])`,
      issue: 'Throws `NoSuchElement` / `ArrayIndexOutOfBounds` mid-stage when sparse rows omit `"device_os"` under `spark.sql.ansi.enabled=true`.',
    },
    afterCode: {
      title: 'ANSI-Safe element_at() + Parallel MapData Packing',
      code: `df.withColumn("os", F.element_at(F.col("tags"), "device_os")) \\
  .withColumn("meta_map", F.create_map(F.lit("src"), F.col("source"), F.lit("ver"), F.col("v")))`,
      benefit: 'Returns `NULL` safely for missing keys across permissive and ANSI modes while packing keys and values into contiguous off-heap `MapData`.',
    },
    driverMemoryBreakdown: [
      'Driver Catalyst checks uniform key types and uniform value types across `create_map()` arguments at LogicalPlan analysis time (`< 2 KB` Driver Heap).',
    ],
    executorMemoryBreakdown: [
      '`ArrayBasedMapData` stores parallel `[keyArray | valueArray]` off-heap segments directly inside `UnsafeRow`, eliminating Java `HashMap` entry objects and heavy Old Gen GC.',
      '`element_at()` performs a narrow linear scan over the packed key segment (`0 B` shuffle); avoid dumping 10,000+ keys per map or single-row binary widths spike memory.',
    ],
    backendFlowSummary:
      'Narrow `ArrayBasedMapData` packing and linear off-heap key lookups inside `*(1) Project` — safe across both permissive and ANSI Spark sessions.',
    ruleOfThumb:
      'Replace `col[key]` with `F.element_at()` / `F.try_element_at()` for sparse Maps and Arrays, escape regex delimiters in `str_to_map()`, and drop `NULL` keys before calling `create_map()`.',
  },

  'fn-hash-ids': {
    id: 'fn-hash-ids',
    blogHeadline: 'Deterministic Surrogate Keys Without Shuffles: xxhash64() vs sha2() vs monotonically_increasing_id()',
    blogSubtitle:
      'Why monotonically_increasing_id() jumps by 8.5 billion across partitions and breaks incremental joins — and when 64-bit xxhash64 beats SHA-256.',
    readTimeMin: 6,
    tldr: [
      '`monotonically_increasing_id()` packs `(partitionId << 33) + localRowOffset` into a 64-bit integer: it takes **0 Shuffle**, yet produces huge gaps (`0, 1, 8589934592...`), changes across partition re-reads, and blocks Catalyst filter pushdown.',
      'Use `F.xxhash64(*natural_keys)` for fast, repeatable 64-bit integer surrogate keys and CDC row-diff hashes (~5x faster than SHA-256, zero string allocations).',
      'Use `F.sha2(F.concat_ws("|", ...), 256)` when you need collision-resistant 256-bit cryptographic digests or salted PII masking — never unsalted `sha2(phone, 256)`, which rainbow tables crack in seconds.',
    ],
    problemStory:
      'An incremental Delta MERGE pipeline assigns primary keys with `F.monotonically_increasing_id()`. On the first run, Partition 0 gets `0, 1, 2` while Partition 1 jumps straight to `8589934592`. Worse, when the upstream table compacts or re-reads with a different partition count tomorrow, the exact same customer receives a completely different ID — turning every MERGE update into duplicate inserts.\n\nSeeing that failure, another team swings too far the other way: they wrap 30 wide columns inside `F.sha2(F.concat_ws("|", *cols), 512)` on every billion-row ingestion, watching Executor CPUs burn 40% of stage time allocating giant concatenated strings just to check if a row changed.',
    solutionNarrative:
      'Treat `monotonically_increasing_id()` strictly as a throwaway single-job tie-breaker, never as a persisted warehouse key. Because it reads `TaskContext.partitionId()` locally, it avoids shuffling at the cost of coupling every ID to physical split boundaries — and Catalyst flags it as non-deterministic, refusing to push downstream filters past it.\n\nFor repeatable warehouse surrogate keys and fast CDC change detection, use `F.xxhash64("tenant_id", "customer_id")`. Executors hash raw `UnsafeRow` column bytes directly in 64-bit CPU registers without formatting strings or shuffling across nodes, returning a compact 8-byte `BIGINT` that joins and sorts far faster than 64-character hex strings.\n\nKnow the trade-off on `xxhash64()` vs `sha2(..., 256)`: 64-bit hashes carry birthday-paradox collision risk once a single entity set grows toward billions of distinct combinations, and hashes cannot protect PII without a secret pepper. Use `xxhash64` for fast keys and CDC diffs on normal table dimensions (or pair it with natural key checks in `MERGE`), and reserve `sha2(F.concat_ws("|", F.lit(kms_pepper), "ssn"), 256)` for irreversible PII tokenization or trillion-row cryptographic checksums.',
    beforeCode: {
      title: 'Unstable Partition-Bound IDs on Incremental Lakehouse Joins',
      code: `# Changes completely if upstream partitions re-balance! Jumps by 8,589,934,592!
df.withColumn("surrogate_key", F.monotonically_increasing_id())`,
      issue: 'Couples primary keys to volatile partition indices, leaves 8.5-billion gaps, and breaks incremental CDC joins whenever input files compact.',
    },
    afterCode: {
      title: 'Deterministic 64-Bit xxhash64() Zero-Shuffle Surrogate Key',
      code: `# 100% deterministic across any partition count or cluster size — 0 Network Shuffle!
df.withColumn("customer_sk", F.xxhash64("tenant_id", "customer_id")) \\
  .withColumn("row_digest", F.sha2(F.concat_ws("|", "name", "email", "tier"), 256))`,
      benefit: 'Produces deterministic 64-bit integer keys and row digests straight from off-heap `UnsafeRow` bytes with zero network shuffle.',
    },
    driverMemoryBreakdown: [
      'Driver Catalyst compiles `XxHash64` and `Sha2` as deterministic `Project` expressions (`< 1 KB` Driver Heap) that preserve downstream filter pushdown, unlike non-deterministic `monotonically_increasing_id()`.',
    ],
    executorMemoryBreakdown: [
      '`xxhash64()` hashes raw `UnsafeRow` primitive and `UTF8String` bytes straight in CPU registers, producing an 8-byte `long` with zero heap string allocations.',
      'Watch `concat_ws()` inside `sha2()`: concatenating 30 wide columns builds temporary string buffers in **Executor Eden Heap** before writing 64-byte hex `UTF8String` outputs.',
    ],
    backendFlowSummary:
      'Narrow per-row bit hashing over local Executor `UnsafeRow` bytes (`xxhash64` / `sha2`) or `TaskContext.partitionId()` offsets (`monotonically_increasing_id`), all with `0 B` network shuffle.',
    ruleOfThumb:
      'Never persist `monotonically_increasing_id()` as a durable key; use `xxhash64(*keys)` for fast deterministic surrogate keys/CDC diffs and salted `sha2(..., 256)` for PII masking.',
  },

  'fn-first-last-ntile': {
    id: 'fn-first-last-ntile',
    blogHeadline: 'Forward-Filling Sparse Series Safely: first(), last(ignorenulls=True), and ntile() Window Internals',
    blogSubtitle:
      'Why groupBy().agg(last()) picks whichever Executor finished first — and how default RANGE frames cut off last() at the current row.',
    readTimeMin: 6,
    tldr: [
      '`df.groupBy("sensor").agg(F.last("temp"))` is **non-deterministic**: parallel tasks arrive at reducers in arbitrary network order, returning different values across runs.',
      'Two hidden traps inside `Window`: `ignorenulls` defaults to **`False`** (so `NULL`s overwrite real readings), and adding `.orderBy()` flips the default frame to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` — cutting off future rows unless you pass `.rowsBetween(...)`.',
      '`ntile(K)` buckets sorted rows evenly (`5 / 3` -> sizes `2, 2, 1`), forcing `WindowExec` to buffer the entire sorted partition first to count total rows.',
    ],
    problemStory:
      'An IoT pipeline receives sensor updates where unchanged readings arrive as `temperature = NULL`. An engineer runs `df.groupBy("sensor_id").agg(F.last("temperature", ignorenulls=True))` expecting the latest chronological reading for each device — yet consecutive runs on the exact same files return totally different temperatures.\n\nThen they move `F.last("temperature")` onto `Window.partitionBy("sensor_id").orderBy("ts")`, hoping to get either a forward-fill or the final sensor status across the whole day. Instead, `NULL`s overwrite valid readings (because `ignorenulls` defaults to `False`) and every row sees only up to its own timestamp — never the end of the partition.',
    solutionNarrative:
      'Hash-based `groupBy()` gives zero row ordering guarantees; `first()` and `last()` inside `groupBy()` just keep whichever row hits the reducer buffer first or last from the network. For chronological time-series forward-fill (last observation carried forward), always attach a deterministic `Window`: `Window.partitionBy("sensor_id").orderBy("ts").rowsBetween(Window.unboundedPreceding, 0)` paired with `F.last("temp", ignorenulls=True)`. Setting `rowsBetween(unboundedPreceding, 0)` locks the sliding frame from partition start through the exact current row.\n\nWatch the flip case: if you want the **final** reading of the whole day attached to every row, Spark\'s default `orderBy` window frame stops at `CURRENT ROW` (`RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`). You must extend it explicitly to `.rowsBetween(Window.unboundedPreceding, Window.unboundedFollowing)`. Better yet, if you only need one final row per sensor (`groupBy`), skip the Window `Sort` completely by running `df.groupBy("sensor_id").agg(F.max(F.struct("ts", "temp")))` — Spark extracts the `temp` tied to the maximum `ts` in a single `HashAggregate` shuffle!\n\nFor `ntile(N)`, remember that assigning quartiles requires knowing the exact length of each partition before outputting row 1. Executors buffer every sorted row of a partition inside `ExternalAppendOnlyUnsafeRowArray`, which spills straight to local NVMe disk if one skewed `partitionBy` key holds tens of millions of events.',
    beforeCode: {
      title: 'Non-Deterministic last() Inside Unordered groupBy()',
      code: `# Arbitrary task arrival order! Changes between runs!
df.groupBy("sensor_id").agg(F.last("temp", ignorenulls=True))`,
      issue: 'Depends on arbitrary network shuffle arrival order inside `groupBy()`, returning random readings whenever task timing shifts.',
    },
    afterCode: {
      title: 'Deterministic Window Forward-Fill (ignorenulls) / Struct Max',
      code: `w = Window.partitionBy("sensor_id").orderBy("ts").rowsBetween(Window.unboundedPreceding, 0)
df.withColumn("filled_temp", F.last("temp", ignorenulls=True).over(w))
# Or single latest non-windowed per group without sort: df.groupBy("sensor_id").agg(F.max(F.struct("ts", "temp")))`,
      benefit: 'Guarantees deterministic chronological forward-fill with `ignorenulls=True`, or avoids Window sorting altogether using `max(struct(ts, val))`.',
    },
    driverMemoryBreakdown: [
      'Driver Catalyst `EnsureRequirements` injects `Exchange -> Sort -> WindowExec` for ordered Windows, or plans a single `HashAggregate` pass when using `F.max(F.struct("ts", "temp"))`.',
    ],
    executorMemoryBreakdown: [
      'Windowed `first`/`last` shuffles by `partitionBy`, runs `UnsafeExternalRowSorter` in **Unified Execution Memory**, and tracks non-null running state per row inside `WindowExec`.',
      '`ntile(N)` and `unboundedFollowing` frames buffer the full sorted partition inside `ExternalAppendOnlyUnsafeRowArray`, spilling to SSD on skewed keys.',
    ],
    backendFlowSummary:
      'Deterministic ordering runs `Exchange` Shuffle -> `Sort` -> `WindowExec` frame scan (or single-pass `max(struct(ts, val))` inside `HashAggregate` with zero Window Sort).',
    ruleOfThumb:
      'Never trust `first()`/`last()` inside unordered `groupBy()`; use `Window.orderBy()` with explicit `ignorenulls=True` and `rowsBetween(...)`, or `F.max(F.struct("ts", "val"))` when summarizing one latest row per key.',
  },

  'fn-sample-limit': {
    id: 'fn-sample-limit',
    blogHeadline: 'CollectLimit vs collect() OOM: How limit(), take(), sample(), and randomSplit() Scan Storage',
    blogSubtitle:
      'Why df.collect()[:20] drags terabytes into Driver heap — why sample(0.01) still reads 100% of Parquet files, and why randomSplit() runs a hidden Sort.',
    readTimeMin: 5,
    tldr: [
      '`df.limit(N)` and `.take(N)` trigger `CollectLimitExec`, pulling only **1 partition first** (`scaleUpFactor`: `1 -> 2 -> 4...`) until `N` rows land safely in Driver Heap.',
      'Writing `df.collect()[:20]` evaluates `collect()` **first** — streaming 100% of terabytes over Netty into Driver JVM Heap and crashing `spark.driver.maxResultSize` before Python ever slices `[:20]`.',
      '`df.sample(0.01)` is **100% map-only** (`0 B` shuffle) yet reads **every byte** of input files to flip a Bernoulli coin per row; `df.randomSplit([0.8, 0.2])` injects a **hidden local Sort** on every partition unless upstream data is cached.',
    ],
    problemStory:
      'A data scientist debugging a 500 GB table in Jupyter runs `rows = df.collect()[:20]` to peek at 20 sample records. Python does not rewrite Spark execution plans — it evaluates `df.collect()` completely first, opening a firehose from 200 Executors into the single Driver JVM.\n\nWithin seconds, Netty buffers saturate, Driver Old Gen GC freezes, and the entire shared notebook cluster crashes with `SparkException: Total size of serialized results ... is bigger than spark.driver.maxResultSize`.',
    solutionNarrative:
      'Push row limits inside Catalyst using `df.limit(20).collect()`, `df.take(20)`, or `df.show(20)`. Catalyst inserts `LocalLimit(20)` inside Executor tasks and `CollectLimit(20)` at the Driver pull boundary. Think of `CollectLimitExec` like checking only the first crate on the dock: the Driver pulls Partition 0 first, stops immediately if 20 rows arrive, and only scales up (`1 -> 2 -> 4...` partitions) when early partitions come up short.\n\nNote one nuance when combining `.limit(N)` with `.orderBy()`: `df.orderBy("amt").limit(20)` turns into `TakeOrderedAndProjectExec`, which runs a fast local Top-20 priority heap inside each Executor and only transfers `20 × numPartitions` rows to the Driver — far cheaper than sorting the whole dataset! Conversely, calling `df.limit(5_000_000).collect()` still pulls 5 million rows into Driver Heap and triggers the same OOM; write large samples to storage instead.\n\nTwo sampling traps catch ML teams constantly: `df.sample(0.01)` skips shuffling, yet Executors still scan 100% of Parquet row data to roll a `Bernoulli` RNG per row (it is not an exact `0.01 * count` row count either). And `df.randomSplit([0.8, 0.2], seed=42)` executes two independent passes over your DAG and injects a hidden `SortExec` on every partition so splits stay deterministic — without an upstream `.cache()`, changing input file order or non-deterministic steps can leak rows across train and test!',
    beforeCode: {
      title: 'Driver OOM Trap: Python Slice AFTER Eager .collect()',
      code: `# Pulls ALL 500 GB over Netty into 1 Driver JVM BEFORE Python takes [:20]!!
preview = df.collect()[:20]`,
      issue: 'Streams 500 GB over Netty into Driver JVM Heap before Python slices `[:20]`, tripping `spark.driver.maxResultSize` OOM.',
    },
    afterCode: {
      title: 'Push-Down Limit: LocalLimit -> GlobalLimit -> CollectLimit',
      code: `# Executors emit <= 20 rows & Driver stops early after Partition 0!
sample_rows = df.limit(20).collect()  # or df.take(20)`,
      benefit: 'Bounds Driver intake to `<= 20` serialized rows via `CollectLimitExec` and halts remaining partition scans early.',
    },
    driverMemoryBreakdown: [
      '`.limit(20).collect()` / `.take(20)` polls Partition 0 first (`spark.sql.limit.scaleUpFactor`), pulling at most `20` tiny `InternalRow` objects into **Driver JVM Heap**.',
      'Unbounded `.collect()` or huge `.limit(5_000_000).collect()` blows past `spark.driver.maxResultSize` (`1 GB` default) and unpickles giant Python `Row` lists in Driver RAM.',
    ],
    executorMemoryBreakdown: [
      '`LocalLimit` short-circuits the Parquet reader iterator after `N` rows per partition (`< 5%` Executor RAM, `0` spill).',
      '`df.sample(0.01)` still reads **100% of input splits** locally (`0 B` shuffle) to evaluate a per-row RNG coin flip, emitting ~1% forward; `randomSplit()` adds a local `Sort` pass per partition.',
    ],
    backendFlowSummary:
      'Bounded `.limit(N)` / `.take(N)` stops early inside `CollectLimitExec` with `<= N` rows hitting Driver; `.sample()` scans 100% of splits locally with zero shuffle.',
    ruleOfThumb:
      'Never call `.collect()` or `.toPandas()` without `.limit(N)` (`N` small); always `.cache()` or write cleansed features before `randomSplit()` to prevent train/test leakage.',
  },

  'fn-tempview-sql': {
    id: 'fn-tempview-sql',
    blogHeadline: 'createOrReplaceTempView() and Parameterized spark.sql(): Zero RAM Overhead and Exact Catalyst Parity',
    blogSubtitle:
      'Why DataFrame chains and spark.sql() compile into identical Tungsten bytecode — plus Spark 3.4+ args={} SQL injection defense and session view boundaries.',
    readTimeMin: 6,
    tldr: [
      'Python DataFrame chains (`df.filter().groupBy()`) and `spark.sql("SELECT ... FROM v")` produce the **exact same Catalyst Physical Plan and Tungsten JVM bytecode** — zero speed gap.',
      '`df.createOrReplaceTempView("v")` uses **0 bytes of Executor RAM**; it registers only an analyzed AST pointer inside that single `SparkSession` catalog (`createOrReplaceGlobalTempView` shares across sessions via `global_temp`).',
      'Never format inputs into `spark.sql()` with Python f-strings (`f"... \'{val}\' ..."`) — use Spark 3.4+ **parameterized `args={...}`** (`:param` markers) to block SQL injection and stabilize plan compilation.',
    ],
    problemStory:
      'Two costly habits show up in mixed SQL/PySpark codebases. First, engineers rewrite readable 40-line multi-CTE `spark.sql()` queries into tangled nested DataFrame Python calls because they assume "the Python DataFrame API avoids SQL overhead." Both execute the exact same JVM code.\n\nSecond, pipelines interpolate user or job parameters directly into SQL strings via Python f-strings (`spark.sql(f"SELECT * FROM v WHERE country = \'{country}\'")`). That opens wide SQL injection holes, breaks whenever a value contains a single quote like `"O\'Hare"`, and forces Catalyst on the Driver to parse brand-new SQL strings on every run.',
    solutionNarrative:
      'Think of `df.createOrReplaceTempView("v_orders")` as pinning a sticky note on the Driver\'s `SessionCatalog` corkboard — not copying a single byte of data onto Executor RAM. Querying `v_orders` three times scans source Parquet three times unless you explicitly call `spark.catalog.cacheTable("v_orders")`. Need to share that view with a sibling session (`spark.newSession()`)? Use `createOrReplaceGlobalTempView("v_orders")` and query `global_temp.v_orders`, because standard temp views stay strictly private to one `SparkSession`.\n\nOnce registered, mix Python and SQL freely in the same pipeline: Catalyst expands the view inline before optimization, pushing `.filter()` predicates right through the SQL boundary down to Parquet `FileScan`. Use whichever syntax reads clearer for your team — SQL excels at complex multi-CTE joins and `MERGE INTO`, while DataFrame chains shine for programmatic column loops (`withColumns`).\n\nFor dynamic values in Spark 3.4+, always bind parameters using `spark.sql("... WHERE country = :country AND amt >= :min_amt", args={"country": country, "min_amt": 100.0})`. Spark passes values as safe Catalyst typed expressions instead of concatenating raw SQL text, preventing injection and escaping headaches.',
    beforeCode: {
      title: 'SQL Injection Risk + Polluting Driver Plan Cache With String Literals',
      code: `# Vulnerable to SQL injection AND compiles separate Catalyst plan for every constant input!
spark.sql(f"SELECT * FROM v_orders WHERE country = '{country_input}' AND amt >= {amt_input}")`,
      issue: 'Opens SQL injection holes, breaks on quotes like `"O\'Hare"`, and forces Catalyst to parse fresh SQL literals on every invocation.',
    },
    afterCode: {
      title: 'Spark 3.4+ Parameterized spark.sql(args={}) + Zero-RAM TempView',
      code: `df.createOrReplaceTempView("v_orders")  # Stores 0 bytes of data; binds lazy AST in Session Catalog!
clean = spark.sql(
    "SELECT order_id, amt FROM v_orders WHERE country = :country AND amt >= :min_amt",
    args={"country": "US", "min_amt": 100.0},
)`,
      benefit: 'Safely binds typed parameters (`:country`, `:min_amt`), keeps `v_orders` at zero RAM cost in `SessionCatalog`, and compiles identically to native DataFrame calls.',
    },
    driverMemoryBreakdown: [
      '`createOrReplaceTempView()` stores only a lightweight `LogicalPlan` alias (`< 5 KB`) inside `SparkSession.sessionState.catalog` on **Driver JVM Heap** — zero data materialized.',
      'Only calling `spark.catalog.cacheTable("v_orders")` schedules lazy Executor Storage caching on the next Action.',
    ],
    executorMemoryBreakdown: [
      'Executors cannot tell whether a query started as Python `df.filter()` or `spark.sql(...)`: Catalyst compiles both into the exact same `WholeStageCodegen` Tungsten bytecode with identical off-heap and Shuffle behavior.',
    ],
    backendFlowSummary:
      'TempView registers a `0 B` LogicalPlan alias inside Driver `SessionCatalog` -> Catalyst merges SQL and Python DataFrames into one optimized physical plan -> Executors run identical JVM bytecode.',
    ruleOfThumb:
      'Mix `df.*` and `spark.sql()` based on team readability since they execute identically, remember TempViews cache zero RAM (`0 B`), and always pass user/runtime inputs via Spark 3.4+ `args={...}` parameters.',
  },
};
