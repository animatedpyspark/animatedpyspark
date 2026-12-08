import { CheatSheetCard, InterviewQaItem, StudyCategory, TroubleshootingRow } from '../types/studyHub';

export const STUDY_CATEGORIES: StudyCategory[] = [
  'All',
  'Fundamentals & Architecture',
  'Performance & Tuning',
  'Joins, Shuffles & Skew',
  'Delta Lake, SCD & Incremental',
  'Streaming & Kafka',
  'Databricks, Azure & Security',
  'PySpark Coding Scenarios',
];

export const CHEAT_SHEET_CARDS: CheatSheetCard[] = [
  {
    id: 'cs-origins-history',
    title: 'Spark History, Why Needed, PySpark & SQL Tables in 60s',
    subtitle: '2005 CPU wall -> Hadoop MapReduce disk bottleneck -> 2009 Spark RAM solution -> SQL tables',
    badge: 'Start From Zero',
    accent: 'cyan',
    plainRule:
      '**Hadoop MapReduce** scaled batch data across disks (`HDFS`), **BUT** flushed intermediate outputs to slow disk on EVERY step. **Matei Zaharia (UC Berkeley, 2009)** created **Apache Spark** to keep working data in **Cluster RAM (`~100x` faster)** and unify SQL, Streaming, ML, & Graphs under **one** engine—with **PySpark** giving Python a clean doorway into Spark via Py4J/Connect!',
    comparisonHeaders: ['Question', 'Direct Answer', 'Key Detail'],
    comparisonRows: [
      { item: 'Why Spark?', left: 'Beat MapReduce disk bottleneck', right: 'In-memory DAGs + unified batch, SQL, streaming, ML & graph' },
      { item: 'Spark vs PySpark', left: 'Spark = JVM/Scala compute engine', right: 'PySpark = Python frontend controlling Spark via Py4J / Connect' },
      { item: 'Need Hadoop?', left: 'No! Spark is compute-only', right: 'Runs on S3/ADLS/GCS + K8s, YARN, Standalone, Local, Databricks' },
      { item: 'Managed vs External Table', left: 'Managed: DROP deletes storage files', right: 'External (`LOCATION`): DROP removes metadata only (files safe!)' },
    ],
    bullets: [
      {
        label: 'Pandas / Polars / DuckDB vs PySpark',
        detail: 'Stay on 1 fast laptop tool (`DuckDB`/`Polars`/`Pandas`) when data fits comfortably `< 10 GB`; choose PySpark once tables scale across machines (`50 GB – PB+`).',
      },
      {
        label: '`partitionBy()` Directories vs `bucketBy()` Hash Files',
        detail: 'Use `partitionBy("dt")` for coarse low-cardinality folder pruning; use `bucketBy(N, "user_id").saveAsTable(...)` to hash high-cardinality join keys and skip SortMerge shuffles!',
      },
    ],
    linkedTopicId: 'what-is-spark-and-history',
  },
  {
    id: 'cs-spark-60s',
    title: 'Apache Spark & PySpark in 60 Seconds',
    subtitle: 'Unified in-memory compute engine vs legacy MapReduce, Driver vs Executors, and Py4J',
    badge: 'Core Mental Model',
    accent: 'indigo',
    plainRule:
      'Think of Spark as an orchestra: **Driver = Conductor** (plans the DAG and schedules tasks), **Cluster Manager = Venue Manager** (hands out CPU/RAM containers), **Executors = Musicians** (actually read data, crunch partitions in RAM, and write outputs). Python talks to the JVM Driver over **Py4J**—built-in DataFrame calls run at pure JVM speed!',
    comparisonHeaders: ['Concept', 'Left / Option A', 'Right / Option B'],
    comparisonRows: [
      {
        item: 'Engine',
        left: 'Spark: keeps intermediate data in RAM (~10x–100x faster)',
        right: 'MapReduce: writes intermediate output to HDFS disk every step',
      },
      {
        item: 'Operations',
        left: 'Transformations (`filter`, `select`, `join`): LAZY plan recipe',
        right: 'Actions (`count`, `show`, `write`): TRIGGER real execution',
      },
      {
        item: 'Dependencies',
        left: 'Narrow (`map`, `filter`): 1→1 partition, pipelined in 1 stage',
        right: 'Wide (`groupBy`, `join`, `repartition`): SHUFFLE stage cut!',
      },
      {
        item: 'Deploy Mode',
        left: 'Client mode: Driver on laptop/notebook (dies if laptop sleeps)',
        right: 'Cluster mode: Driver inside cluster container (production default)',
      },
    ],
    bullets: [
      {
        label: 'Never call `.collect()` on large DataFrames',
        detail: 'It pulls every partition back into single-machine Driver RAM and crashes with OOM. Use `.show(20)`, `.take(n)`, or `.write` instead.',
      },
      {
        label: 'Why DataFrames crush raw Python RDDs',
        detail: 'DataFrames have a typed schema, so Catalyst optimizes the query plan and Tungsten runs compact off-heap `UnsafeRow` bytecode without pickling rows to Python.',
      },
    ],
    linkedTopicId: 'cluster-anatomy',
  },
  {
    id: 'cs-repartition-coalesce',
    title: 'Repartition vs Coalesce & Partition Sizing',
    subtitle: 'Control parallelism, prevent small-file explosion, and balance Medallion layers',
    badge: 'Partition Rulebook',
    accent: 'emerald',
    plainRule:
      '**`repartition(N)`** shuffles rows across the network so you can scale UP, balance skew, or hash by key. **`coalesce(N)`** merges adjacent local partitions WITHOUT a shuffle so you can shrink file count cheaply right before writing.',
    comparisonHeaders: ['Property', 'repartition(N / cols)', 'coalesce(N)'],
    comparisonRows: [
      { item: 'Direction', left: 'Increase OR decrease partitions', right: 'Decrease ONLY (unless `shuffle=True`)' },
      { item: 'Network Shuffle', left: 'Yes — full wide shuffle', right: 'No — narrow merge on local executors' },
      { item: 'Balance / Skew', left: 'Evenly distributed (or hashed by key)', right: 'Can preserve skewed/uneven partitions' },
      { item: 'Best Use Case', left: 'Before heavy joins or after huge data growth', right: 'Right before `.write` to avoid tiny files' },
    ],
    bullets: [
      {
        label: 'Target Partition Rule of Thumb',
        detail: 'Aim for **`2–4×` total CPU cores** in active compute stages, and **`128–512 MB`** (up to `~1 GB` on Delta Gold) per written Parquet file.',
      },
      {
        label: 'Medallion Lakehouse Flow',
        detail: '**Bronze**: tolerate bursty ingestion -> **Silver**: `repartition(join_key)` before heavy joins -> **Gold**: `coalesce(N)` or `OPTIMIZE` before publishing.',
      },
    ],
    codeSnippet: {
      title: 'Safe Medallion Repartition vs Sink Coalesce',
      code: `# 1) Rebalance before big join
left = left.repartition(400, "customer_id")
right = right.repartition(400, "customer_id")
joined = left.join(right, "customer_id")

# 2) Shrink output files at sink without forcing upstream coalesce(1) bottlenecks
joined.coalesce(16).write.format("delta").mode("overwrite").save(gold_path)`,
    },
    linkedTopicId: 'partition-salting',
  },
  {
    id: 'cs-1tb-math',
    title: '1 TB Processing Math & Golden Configs',
    subtitle: 'Defensible task, wave, and executor memory calculations for production design reviews',
    badge: 'Capacity Playbook',
    accent: 'amber',
    plainRule:
      'At ~1 TB scale, don’t guess cluster numbers: compute input tasks (`T = Size ÷ Split`), verify wave count (`R = T ÷ (E × C)`), give each executor **`4–5` cores + `~10g` heap + `20%` overhead**, and turn on **AQE**.',
    bullets: [
      {
        label: 'Split Math (`1 TB ≈ 1,000,000 MB`)',
        detail: 'At `128 MB` splits (`maxPartitionBytes`), 1 TB = `~7,813` tasks (`1 TiB = 8,192`). At `256 MB`, 1 TB = `~3,906` tasks—halving scheduler RPC overhead.',
      },
      {
        label: 'Wave Math (`T ≈ E × C × R`)',
        detail: 'With `100` executors × `5` cores (`500` slots), `8,000` tasks finish in `16` waves (`~8` waves at 256 MB). You rarely need 1,600 executors!',
      },
      {
        label: '5-Point Dry-Run Sanity Check',
        detail: '(1) Input tasks > total cores, (2) Check `explain("formatted")` for skew, (3) Monitor shuffle spill, (4) Compact small files (`OPTIMIZE`), (5) Confirm broadcast dims fit RAM.',
      },
    ],
    codeSnippet: {
      title: 'Golden 1 TB PySpark Config Starter Bundle',
      code: `spark.conf.set("spark.sql.files.maxPartitionBytes", 256 * 1024 * 1024)  # 256 MB splits
spark.conf.set("spark.sql.files.openCostInBytes", 4 * 1024 * 1024)
spark.conf.set("spark.executor.cores", 5)
spark.conf.set("spark.executor.memory", "10g")
spark.conf.set("spark.executor.memoryOverhead", "2g")                     # ~20% native/Python
spark.conf.set("spark.sql.shuffle.partitions", "1000")                  # baseline for AQE
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 20 * 1024 * 1024)`,
    },
    linkedTopicId: 'databricks-1tb-playbook',
  },
  {
    id: 'cs-delta-scd',
    title: 'Delta Lake, Incremental Loads & SCD Type 1 vs Type 2',
    subtitle: 'ACID transaction logs, idempotent retries, late-arriving data guards, and maintenance',
    badge: 'Lakehouse Patterns',
    accent: 'cyan',
    plainRule:
      'Plain Parquet is just a file format; **Delta Lake = Parquet + `_delta_log` ACID transaction log**. Always deduplicate incoming batches before `MERGE INTO` and guard updates with `source.updated_at >= target.updated_at` so late retries never overwrite newer data.',
    comparisonHeaders: ['Dimension Type', 'SCD Type 1 (Overwrite)', 'SCD Type 2 (Full History)'],
    comparisonRows: [
      { item: 'What Happens on Change', left: 'Overwrites old value in place', right: 'Expires old row & inserts new active version' },
      { item: 'Extra Columns', left: 'None required', right: '`effective_start`, `effective_end`, `is_current`' },
      { item: 'Use Case', left: 'Fixing typos or latest-only status', right: 'Audit trail ("customer address on Jan 5")' },
    ],
    bullets: [
      {
        label: 'Safe Incremental Watermark Protocol',
        detail: 'Save the high-watermark **only after** the target Delta commit succeeds; use a small overlap lookback window for late arrivals + idempotent `MERGE`.',
      },
      {
        label: 'Maintenance Commands (`OPTIMIZE` + `ZORDER` + `VACUUM`)',
        detail: '`OPTIMIZE` compacts small files into ~1 GB targets; `ZORDER BY` co-locates filter columns for data skipping; `VACUUM RETAIN 168 HOURS` cleans obsolete files safely.',
      },
    ],
    linkedTopicId: 'lakehouse-acid',
  },
  {
    id: 'cs-cache-shared',
    title: 'Caching, Storage Levels & Distributed Shared Variables',
    subtitle: 'When cache() actually helps vs hurts, checkpoint() lineage cuts, and broadcast/accumulators',
    badge: 'Memory & Shared State',
    accent: 'violet',
    plainRule:
      'Only `.cache()` when a DataFrame is reused **2+ times** and always `.unpersist()` after. Use `sc.broadcast()` to share read-only lookups once per node, and update `LongAccumulator`s inside **Actions** (not `.map()`) for exact counts.',
    comparisonHeaders: ['Storage Level', 'Where Stored', 'On Eviction / Trade-Off'],
    comparisonRows: [
      { item: 'MEMORY_ONLY', left: 'JVM RAM (RDD default)', right: 'Drops evicted partitions & recomputes them' },
      { item: 'MEMORY_AND_DISK', left: 'RAM + SSD (DataFrame default)', right: 'Spills overflow cleanly to disk — no recompute' },
      { item: 'MEMORY_ONLY_SER', left: 'Serialized byte array in RAM', right: '2x–5x smaller RAM footprint; slight CPU decode cost' },
      { item: 'checkpoint()', left: 'Reliable S3 / HDFS storage', right: 'Cuts DAG lineage completely (stops StackOverflow)' },
    ],
    bullets: [
      {
        label: 'Broadcast Variable vs Broadcast Join',
        detail: '`F.broadcast(small_df)` triggers a Broadcast Hash Join in SQL/DataFrames; `sc.broadcast(dict)` caches a read-only Python object once per Executor for UDF/RDD lookups.',
      },
      {
        label: 'Kryo Serializer (`KryoSerializer`)',
        detail: 'Set `spark.serializer = org.apache.spark.serializer.KryoSerializer` for faster, tighter RDD & shuffle serialization compared to default Java serialization.',
      },
    ],
    linkedTopicId: 'shared-variables-rdd',
  },
];

export const TROUBLESHOOTING_ROWS: TroubleshootingRow[] = [
  {
    symptom: 'High Scheduler Delay (Blue Bar in Spark UI)',
    whatYouSee: 'Thousands of tiny `<100 ms` tasks; Driver CPU high',
    rootCause: 'Too many small input files (`<16 MB`) or huge `shuffle.partitions` without AQE',
    exactFix: 'Increase `maxPartitionBytes` (128–256 MB), run `OPTIMIZE` / `coalesce`, and enable `adaptive.coalescePartitions`',
    linkedTopicId: 'spark-ui-forensics',
  },
  {
    symptom: '199/200 Tasks Done, 1 Task Stuck for 45 Min',
    whatYouSee: 'Max Task Time >> Median; huge single-task Shuffle Read & Disk Spill',
    rootCause: 'Hot-key Data Skew (e.g., `NULL` or mega-customer hash colliding on 1 partition)',
    exactFix: 'Filter `NULL`s first, enable `adaptive.skewJoin.enabled`, or apply 2-phase key salting',
    linkedTopicId: 'partition-salting',
  },
  {
    symptom: 'Shuffle Spill (Memory -> Disk) Across Many Tasks',
    whatYouSee: 'High `Spill (Memory)` and `Spill (Disk)` columns in Stage tab',
    rootCause: 'Partitions too large for Execution memory pool or insufficient `memoryOverhead`',
    exactFix: 'Increase `spark.sql.shuffle.partitions`, raise `memoryOverhead` to 20–25%, or broadcast small side',
    linkedTopicId: 'memory-spill',
  },
  {
    symptom: 'Heavy Red GC Time (>20–50% of Task Time)',
    whatYouSee: 'Stop-The-World JVM GC freezes or Java Heap OOM',
    rootCause: 'Executor heap >32 GB (loses Compressed Oops), RDD object bloat, or `collect_list` / too many cores',
    exactFix: 'Keep heap `<= 24–30 GB` with `4–5` cores/exec, avoid `collect_list`, use DataFrames + `-XX:+UseG1GC`',
    linkedTopicId: 'spark-ui-forensics',
  },
  {
    symptom: 'Pod Dies With Exit Code 137 (OOMKilled) at 40% JVM Heap',
    whatYouSee: 'Executor lost unexpectedly while JVM Heap graph looks healthy',
    rootCause: 'Off-heap native memory (`pyspark.daemon`, Arrow pandas UDFs, RocksDB, Netty) exceeded `memoryOverhead`',
    exactFix: 'Bump `spark.executor.memoryOverhead` to 20–30% or lower `arrow.maxRecordsPerBatch`',
    linkedTopicId: 'arrow-udf',
  },
  {
    symptom: 'Blank White Gap Between Stages (0 Running Tasks)',
    whatYouSee: 'Cluster sits completely idle between stages for minutes',
    rootCause: 'Driver bottleneck: `.collect()`, huge S3 file listing, or 100+ looped `.withColumn()` Catalyst compilation',
    exactFix: 'Replace `.collect()` with `.write`/`.limit()`, replace `withColumn` loops with `withColumns({...})`, compact small files',
    linkedTopicId: 'spark-ui-forensics',
  },
];

export const INTERVIEW_QA_BANK: InterviewQaItem[] = [
  {
    id: 'qa-1',
    category: 'Fundamentals & Architecture',
    difficulty: 'Core',
    question: 'What is the difference between Narrow and Wide transformations, and why do shuffles hurt?',
    plainSummary:
      'Narrow transforms (`filter`, `select`, `map`) keep each partition independent inside 1 stage; Wide transforms (`groupBy`, `join`, `distinct`, `repartition`) require a network shuffle across machines and cut a new DAG stage.',
    deepAnswer:
      'In a Narrow transformation, each output partition depends on at most one parent partition, so Spark pipelines multiple narrow steps together in a single memory loop (`WholeStageCodegen`). In a Wide transformation, rows with matching keys live on different machines, forcing Spark to serialize records, spill sort buffers to map-side disk, transfer blocks over the network, and re-read on reducers.',
    tradeOff:
      'Filter and select columns as early as possible before any wide transformation, broadcast genuinely small lookup tables, and enable AQE to merge tiny post-shuffle partitions.',
    linkedTopicId: 'shuffle-mechanics',
  },
  {
    id: 'qa-2',
    category: 'Fundamentals & Architecture',
    difficulty: 'Core',
    question: 'Explain RDD vs DataFrame vs Dataset — and why PySpark has no Dataset API.',
    plainSummary:
      'RDDs are low-level distributed collections of opaque objects; DataFrames add named, typed columns optimized by Catalyst & Tungsten; Datasets add compile-time JVM type safety (Scala/Java only because Python is dynamically typed).',
    deepAnswer:
      'Every DataFrame in PySpark actually wraps a JVM `Dataset[Row]`. Because Spark knows your column schema, Catalyst pushes filters into Parquet readers and Tungsten executes compact `UnsafeRow` binary loops—running 10x–30x faster than Python RDD lambdas that pickle every element across Py4J sockets.',
    tradeOff:
      'Use DataFrames/SQL for 99% of workloads. Drop to RDDs only for unstructured binary parsing or custom partition-level algorithms not expressible in SQL.',
    linkedTopicId: 'rdd-vs-dataframe',
  },
  {
    id: 'qa-3',
    category: 'Fundamentals & Architecture',
    difficulty: 'Core',
    question: 'How does PySpark actually execute Python code on a JVM Spark cluster?',
    plainSummary:
      'Your Python Driver talks to a local JVM Driver over **Py4J** (or gRPC in Spark Connect). Standard DataFrame/SQL calls execute 100% in the JVM on Executors with zero Python workers; Python workers only spin up for Python UDFs or RDD lambdas.',
    deepAnswer:
      'Built-in functions (`F.when`, `F.regexp_replace`, `F.sum`) build symbolic Catalyst expression trees—no Python function runs per row! Only when you invoke `@udf`, `@pandas_udf`, or `rdd.map()` do Executors fork `pyspark.daemon` Python worker processes and stream rows over loopback sockets.',
    tradeOff:
      'Follow the escalation ladder: Built-in PySpark SQL > Arrow `@pandas_udf` > standard row-by-row Python `@udf` (last resort).',
    linkedTopicId: 'arrow-udf',
  },
  {
    id: 'qa-4',
    category: 'Performance & Tuning',
    difficulty: 'Core',
    question: 'What is the Small Files problem and how do you fix it?',
    plainSummary:
      'Thousands of sub-16 MB files flood metadata/file-listing on the Driver and force Spark to launch huge waves of tiny tasks where scheduling overhead exceeds actual data processing.',
    deepAnswer:
      'Every file triggers open/close overhead, footer seeks, and Driver `InMemoryFileIndex` heap pressure (listing 5M S3 files can eat ~1.5 GB Driver RAM). Tasks under ~100 ms spend most of their time in RPC launch & teardown rather than reading rows.',
    tradeOff:
      'Compact periodically with Delta `OPTIMIZE` (targeting ~128 MB–1 GB files), `coalesce()` right before sink writes, or set `maxRecordsPerFile`. Avoid `coalesce(1)` early in a pipeline because it kills upstream parallelism.',
    linkedTopicId: 'parquet-pruning',
  },
  {
    id: 'qa-5',
    category: 'Performance & Tuning',
    difficulty: 'Practitioner',
    question: 'Explain Partition Pruning, Predicate Pushdown, Dynamic Partition Pruning (DPP), and Column Pruning.',
    plainSummary:
      '**Column Pruning** reads only selected columns; **Partition Pruning** skips entire folders (`dt=...`); **Predicate Pushdown** skips Parquet RowGroups via min/max footer stats; **DPP** prunes partitioned Fact folders at runtime using a filtered Dimension table.',
    deepAnswer:
      'Reading less data is the cheapest optimization in Spark. When you write `fact.join(dim.filter("country = \'JP\'"), "store_id")`, DPP extracts the matching `store_id` filter from the small broadcast build side and injects a runtime partition filter into the Fact scan before reading irrelevant files!',
    tradeOff:
      'Avoid wrapping filter columns in functions or UDFs (`year(col("dt")) == 2026` blocks pushdown unless `dt` is compared directly with range bounds `>= "2026-01-01"`).',
    linkedTopicId: 'catalyst-optimizer',
  },
  {
    id: 'qa-6',
    category: 'Performance & Tuning',
    difficulty: 'Practitioner',
    question: 'How does Adaptive Query Execution (AQE) optimize queries at runtime?',
    plainSummary:
      'Introduced cleanly in Spark 3.x, AQE inspects real completed shuffle stage byte statistics mid-flight to coalesce tiny partitions, downgrade SortMergeJoin to BroadcastJoin, and split skewed join partitions automatically.',
    deepAnswer:
      'Static query plans often guess wrong after selective filters shrink a 50 GB table down to 8 MB. AQE inserts `QueryStageExec` barriers at shuffle boundaries, reads actual `MapOutputStatistics`, and re-optimizes remaining stages dynamically.',
    tradeOff:
      'Set `spark.sql.shuffle.partitions` slightly high (e.g. 2–4× cores or 1000 on 1 TB) and let `coalescePartitions` merge tiny bins down—just note AQE only triggers when shuffles/exchanges exist.',
    linkedTopicId: 'aqe-runtime',
  },
  {
    id: 'qa-7',
    category: 'Performance & Tuning',
    difficulty: 'Practitioner',
    question: 'What is `cache()` vs `persist()` vs `checkpoint()` — and when should you NOT cache?',
    plainSummary:
      '`cache()` is shorthand for `persist(MEMORY_AND_DISK)` on DataFrames (keeps lineage DAG); `checkpoint()` writes data to reliable storage and **cuts the DAG lineage** to prevent Catalyst/scheduler crashes in loops.',
    deepAnswer:
      'Caching is lazy (materializes on the first full Action). Never cache a DataFrame that is only read once—you pay serialization & Unified Memory pressure for zero reuse. Always `.unpersist()` once downstream branches complete.',
    tradeOff:
      'Use `MEMORY_AND_DISK` (default) over `MEMORY_ONLY` for DataFrames so evicted partitions read back from local SSD instead of recomputing entire upstream joins.',
    linkedTopicId: 'caching-checkpoint',
  },
  {
    id: 'qa-8',
    category: 'Joins, Shuffles & Skew',
    difficulty: 'Core',
    question: 'Would you use `coalesce(1)` on a large dataset? Why or why not?',
    plainSummary:
      'No for large datasets: `coalesce(1)` funnels work into 1 single task on 1 executor, collapsing cluster parallelism and risking executor OOM/spill.',
    deepAnswer:
      'Because `coalesce()` tries to avoid a shuffle, Spark pushes the `1`-partition count UPSTREAM into preceding narrow transformations (`filter`, regex parsing, JSON extraction)—meaning 1 CPU core processes all 100 GB alone while 99 cores sit idle!',
    tradeOff:
      'Keep multiple output files (~128–512 MB each). Only `coalesce(1)` on genuinely tiny final summaries (<100 MB) after an upstream shuffle/cache boundary.',
    linkedTopicId: 'partition-salting',
  },
  {
    id: 'qa-9',
    category: 'Joins, Shuffles & Skew',
    difficulty: 'Practitioner',
    question: 'How do you detect and fix Data Skew in a PySpark join or groupBy?',
    plainSummary:
      'Detect it in Spark UI Stages when Median task time is ~2s while 1–2 tasks run for 30+ minutes with huge Shuffle Read / Spill. Fix it by filtering NULLs, enabling AQE skewJoin, broadcasting, or 2-phase Key Salting.',
    deepAnswer:
      'One hot key (like `user_id = NULL` or a mega-merchant) hashes to one partition via `Murmur3`. **Salting** appends a random bucket `0..K-1` to the skewed side (splitting 1 hot key across `K` tasks) and explodes `0..K-1` on the smaller lookup side before joining on `(key, salt)`.',
    tradeOff:
      'Salting replicates the smaller side `K` times, so only explode the small side—or split into `hot_keys` (salted) and `normal_keys` (unsalted) and `unionByName`!',
    code: `K = 10
left_salted = left.withColumn("id_salt", F.concat_ws("_", "id", (F.rand() * K).cast("int")))
right_exp = (right.withColumn("s", F.explode(F.sequence(F.lit(0), F.lit(K - 1))))
                  .withColumn("id_salt", F.concat_ws("_", "id", "s")))
res = left_salted.join(right_exp, "id_salt")`,
    linkedTopicId: 'partition-salting',
  },
  {
    id: 'qa-10',
    category: 'Joins, Shuffles & Skew',
    difficulty: 'Practitioner',
    question: 'Compare Broadcast Hash Join, Sort-Merge Join, Shuffle Hash Join, and BNLJ.',
    plainSummary:
      '**BHJ** copies a small table (<10 MB default) to every node with zero big-table shuffle; **SMJ** shuffles & sorts both huge tables; **SHJ** skips sorting when one side builds an in-memory hash table; **BNLJ** is the slow `O(N × M)` fallback for non-equi/cross joins.',
    deepAnswer:
      'Always verify your join in `df.explain("formatted")`! Accidental non-equi joins or cross joins without equality keys trigger `BroadcastNestedLoopJoin` or `CartesianProduct`, turning a 1-minute job into an hours-long OOM.',
    tradeOff:
      'Never force `broadcast()` on a 5 GB table—it must first collect onto the Driver heap (`HashedRelation`) and can crash both Driver and Executors.',
    linkedTopicId: 'join-strategies',
  },
  {
    id: 'qa-11',
    category: 'Delta Lake, SCD & Incremental',
    difficulty: 'Core',
    question: 'What is Delta Lake, and why choose it over plain Parquet?',
    plainSummary:
      'Plain Parquet is an immutable file format; Delta Lake wraps Parquet with a `_delta_log` ACID transaction log providing atomic commits, snapshot isolation, schema enforcement, time travel, and `MERGE`/`UPDATE`/`DELETE`.',
    deepAnswer:
      'If a plain Parquet `mode("overwrite")` job crashes halfway, production data is corrupted or erased. Delta commits new files atomically in `_delta_log/00000N.json` (and periodic `.checkpoint.parquet` snapshots), eliminating slow S3 `LIST` scans and guaranteeing readers never see partial writes.',
    tradeOff:
      'Requires periodic `OPTIMIZE` + `VACUUM` hygiene (default 7-day / 168-hour retention) so small files and historical versions don’t accumulate.',
    linkedTopicId: 'lakehouse-acid',
  },
  {
    id: 'qa-12',
    category: 'Delta Lake, SCD & Incremental',
    difficulty: 'Scenario',
    question: 'How do you implement an idempotent incremental load when sources can resend duplicates or late data?',
    plainSummary:
      'Persist the watermark **only after** commit succeeds, read a bounded overlap window, deduplicate the incoming batch deterministically by business key, and `MERGE INTO` guarding `source.updated_at >= target.updated_at`.',
    deepAnswer:
      'Never rely on `MERGE` alone to deduplicate duplicate keys inside the same incoming batch—Delta throws an error when multiple source rows match one target row! First rank with `row_number().over(Window.partitionBy(key).orderBy(desc("updated_at"), desc("seq_id")))` where `_rn = 1`, then run an idempotent merge.',
    tradeOff:
      'Always store event timestamps vs ingestion timestamps separately so an older late-arriving event cannot overwrite fresher state.',
    linkedTopicId: 'databricks-1tb-playbook',
  },
  {
    id: 'qa-13',
    category: 'Delta Lake, SCD & Incremental',
    difficulty: 'Scenario',
    question: 'How do you choose and implement SCD Type 1 vs SCD Type 2 in PySpark / Delta?',
    plainSummary:
      'Use **SCD Type 1** to overwrite corrections with no history; use **SCD Type 2** when business analytics needs historical point-in-time state (`effective_start`, `effective_end`, `is_current`).',
    deepAnswer:
      'In Delta SCD Type 2, you stage changed records twice inside one `MERGE`: once matching the active key (`is_current = true`) to expire it (`SET is_current = false, effective_end = src.ts`), and once with `mergeKey = NULL` to force-insert the new active version (`is_current = true, effective_end = 9999-12-31`).',
    tradeOff:
      'For late-arriving historical changes in SCD Type 2, don’t blindly mark old records as `is_current=true`—repair validity intervals or rebuild affected keys from event history.',
    linkedTopicId: 'databricks-1tb-playbook',
  },
  {
    id: 'qa-14',
    category: 'Delta Lake, SCD & Incremental',
    difficulty: 'Practitioner',
    question: 'What happens if an upstream vendor unexpectedly changes the schema?',
    plainSummary:
      'Classify the drift first: additive columns can flow via explicit `mergeSchema=true` if approved; breaking type changes, renames, or corrupt rows should fail fast or route to a quarantine table rather than silently corrupting downstream Gold metrics.',
    deepAnswer:
      'Avoid turning global `autoMerge` on blindly everywhere. Enforce an explicit `StructType` contract at Bronze/Silver ingestion, use `PERMISSIVE` + `_corrupt_record` for malformed lines, and `unionByName(..., allowMissingColumns=True)` for controlled additive batches.',
    tradeOff:
      'Schema enforcement protects downstream BI/ML consumers at the cost of handling schema-evolution approvals upfront.',
    linkedTopicId: 'data-ingestion-sources',
  },
  {
    id: 'qa-15',
    category: 'Streaming & Kafka',
    difficulty: 'Practitioner',
    question: 'How do Watermarks, Checkpoints, and RocksDB prevent OOMs in Structured Streaming?',
    plainSummary:
      'A **Watermark** (`max_event_time - delay`) bounds how long Spark holds window state before evicting old keys; **Checkpoints** store Kafka offsets + state logs for exactly-once recovery; **RocksDB** keeps millions of state keys off-heap instead of in JVM RAM.',
    deepAnswer:
      'Without `.withWatermark()`, stateful aggregations keep every 5-minute window key in Executor memory forever until OOM. Note also that `outputMode("append")` holds aggregated window rows until `watermark > window.end`, whereas `update` or `foreachBatch` emits changes every micro-batch.',
    tradeOff:
      'Once a streaming checkpoint starts, you cannot change `spark.sql.shuffle.partitions` without resetting/migrating state.',
    linkedTopicId: 'structured-streaming',
  },
  {
    id: 'qa-16',
    category: 'Streaming & Kafka',
    difficulty: 'Scenario',
    question: 'When should you use `trigger(availableNow=True)` or `foreachBatch` with Delta Lake?',
    plainSummary:
      'Use `trigger(availableNow=True)` for scheduled cost-efficient incremental processing (acts like batch pricing with streaming checkpoint tracking!), and `foreachBatch` when each micro-batch needs `MERGE INTO` CDC upserts.',
    deepAnswer:
      'Standard Delta streaming sinks handle append-only streams directly. When Kafka delivers CDC inserts/updates/deletes, `.writeStream.foreachBatch(upsert_fn)` runs a deduplicated `DeltaTable.merge(...)` per micro-batch—make `upsert_fn` idempotent across retries using `batchId` or deterministic deduplication.',
    tradeOff:
      'Requires durable `checkpointLocation` (S3/ADLS) and careful idempotency if writing to multiple non-transactional sinks inside `foreachBatch`.',
    linkedTopicId: 'structured-streaming',
  },
  {
    id: 'qa-17',
    category: 'Databricks, Azure & Security',
    difficulty: 'Core',
    question: 'Explain Databricks Control Plane vs Data Plane and All-Purpose vs Job Clusters.',
    plainSummary:
      'The **Control Plane** (in Databricks’ cloud) manages workspace UI, notebooks, Unity Catalog policies, and job scheduling; the **Data Plane** runs Spark clusters inside YOUR cloud VPC reading YOUR storage. Use **Job Clusters** for production workflows (cheaper DBUs, auto-terminated).',
    deepAnswer:
      'Your sensitive S3/ADLS data stays inside your own cloud subscription/VNet. All-Purpose clusters stay alive for interactive development across notebooks; Job clusters launch specifically for a scheduled Workflow task and tear down immediately upon completion.',
    tradeOff:
      'If cold cluster boot (~3–5 min) slows short frequent jobs, attach them to a **Databricks Cluster Pool** of warm pre-provisioned instances.',
    linkedTopicId: 'databricks-1tb-playbook',
  },
  {
    id: 'qa-18',
    category: 'Databricks, Azure & Security',
    difficulty: 'Scenario',
    question: 'How would you secure an Azure Databricks pipeline end-to-end?',
    plainSummary:
      'Use Microsoft Entra ID Managed Identities / Service Principals (least privilege), store secrets in Azure Key Vault (`dbutils.secrets.get`), govern tables via Unity Catalog RBAC, isolate traffic with Private Link/VNet injection, and enable audit logging.',
    deepAnswer:
      'Never hardcode SAS tokens, storage keys, or JDBC passwords in notebooks or Git Repos. Separate dev/test/prod Unity Catalog metastores/catalogs, apply column-masking or row-level filters on PII, and verify CI/CD service principals only have read/write scope on their target containers.',
    tradeOff:
      'Strict governance & network isolation require upfront admin setup (Metastore + IAM roles + Key Vault secret scopes) before pipelines deploy.',
    linkedTopicId: 'databricks-1tb-playbook',
  },
  {
    id: 'qa-19',
    category: 'Databricks, Azure & Security',
    difficulty: 'Scenario',
    question: 'A Databricks job normally finishes in 20 minutes but today took 90 minutes. What is your triage order?',
    plainSummary:
      'First check what changed (data volume, tiny-file count, cluster/DBR config, upstream skew, code PR). Then open Spark UI: check Stages for task skew/spill, SQL tab for Join plan flips (Broadcast → SortMerge), and Executors tab for GC or OOM kills.',
    deepAnswer:
      'A classic culprit is a dimension table crossing `autoBroadcastJoinThreshold` (10 MB) silently, flipping a fast Broadcast Join into a massive 2-sided SortMergeJoin—or upstream small files inflating Driver planning time.',
    tradeOff:
      'Change ONE likely variable at a time against the same input slice and benchmark runtime + Spark UI metrics rather than stacking blind config tweaks.',
    linkedTopicId: 'spark-ui-forensics',
  },
  {
    id: 'qa-20',
    category: 'PySpark Coding Scenarios',
    difficulty: 'Scenario',
    question: 'Coding: Deduplicate records keeping the latest row per `business_key` (handling `updated_at` ties!).',
    plainSummary:
      'Use `row_number()` partitioned by `business_key`, ordered by `updated_at` descending PLUS a deterministic tie-breaker (`source_seq` or `record_id`), and filter `_rn == 1`.',
    deepAnswer:
      'Never omit a tie-breaker when `updated_at` can tie—otherwise Spark picks an arbitrary winner across runs. Using `desc_nulls_last()` guarantees valid timestamps beat missing timestamps.',
    tradeOff:
      'Triggers 1 shuffle (`partitionBy("business_key")`) + sort, though Spark’s `WindowTopN` pushdown optimizes `rn == 1` significantly.',
    code: `from pyspark.sql import functions as F
from pyspark.sql.window import Window

w = (Window.partitionBy("business_key")
     .orderBy(F.col("updated_at").desc_nulls_last(),
              F.col("source_sequence").desc_nulls_last(),
              F.col("record_id").desc()))

latest = (df.withColumn("_rn", F.row_number().over(w))
            .filter(F.col("_rn") == 1)
            .drop("_rn"))`,
    linkedTopicId: 'window-frames',
  },
  {
    id: 'qa-21',
    category: 'PySpark Coding Scenarios',
    difficulty: 'Scenario',
    question: 'Coding: Find the Top-N salaries per department (handling ties fairly vs strictly N rows).',
    plainSummary:
      'Clarify whether ties share a rank! Use `dense_rank()` (`1, 1, 2`) when tied top salaries should all appear in Top-N, or `row_number()` (`1, 2, 3`) when strictly N rows per department are wanted.',
    deepAnswer:
      'In SQL/PySpark, `rank()` leaves gaps (`1, 1, 3`) so `rank <= 2` skips rank 2; `dense_rank()` never skips (`1, 1, 2`), making it the standard choice for "2nd highest distinct salary" or "top 3 salary tiers per department".',
    tradeOff:
      'Always partition by `department` (`Window.partitionBy("department")`)—omitting `partitionBy` pulls the whole cluster into `SinglePartition`!',
    code: `from pyspark.sql import functions as F
from pyspark.sql.window import Window

w = Window.partitionBy("department").orderBy(F.col("salary").desc())
top3 = df.withColumn("dr", F.dense_rank().over(w)).filter(F.col("dr") <= 3)`,
    linkedTopicId: 'window-frames',
  },
  {
    id: 'qa-22',
    category: 'PySpark Coding Scenarios',
    difficulty: 'Scenario',
    question: 'Coding: Read a huge SQL table in parallel over JDBC & safely merge batches with differing schemas.',
    plainSummary:
      'Provide `partitionColumn`, `lowerBound`, `upperBound`, `numPartitions`, and `fetchsize` on JDBC read; use `unionByName(..., allowMissingColumns=True)` when combining DataFrames whose column order or presence drifted.',
    deepAnswer:
      'Without `partitionColumn` + bounds, `numPartitions` is ignored and Spark opens 1 single connection. And positional `.union()` silently swaps columns if order changed—`unionByName()` prevents silent corruption.',
    tradeOff:
      'Cap JDBC `numPartitions` (`4–16`) against a read replica so you don’t overwhelm source database connection pools.',
    code: `db_df = (spark.read.format("jdbc")
         .option("url", jdbc_url).option("dbtable", "orders")
         .option("partitionColumn", "order_id").option("lowerBound", "1")
         .option("upperBound", "10000000").option("numPartitions", "8")
         .option("fetchsize", "10000").load())

merged = batch_a.unionByName(batch_b, allowMissingColumns=True)`,
    linkedTopicId: 'data-ingestion-sources',
  },
  {
    id: 'qa-23',
    category: 'PySpark Coding Scenarios',
    difficulty: 'Scenario',
    question: 'Coding: Explode nested multi-delimiter / array columns without silently dropping NULL or empty rows.',
    plainSummary:
      'Use `split()` + **`explode_outer()`** (or `posexplode_outer()`) instead of `explode()`, or keep operations inline without exploding using `flatten()` and Higher-Order Functions (`transform`, `filter`).',
    deepAnswer:
      'Standard `explode(arr)` silently **deletes the entire parent row** if the array is `NULL` or `[]`! `explode_outer()` preserves the row with `NULL` (just like a `LEFT JOIN`). Use `flatten()` to collapse `array<array<T>>` cleanly.',
    tradeOff:
      'Exploding large arrays multiplies row counts (`GenerateExec`)—use Higher-Order Functions (`F.transform`, `F.filter`) when you only need to transform elements without unnesting rows.',
    code: `from pyspark.sql import functions as F

# Keeps Hari even when Education is NULL or empty!
out = df.select("name", F.posexplode_outer(F.split("education", ",")).alias("pos", "qual"))`,
    linkedTopicId: 'complex-types',
  },
  {
    id: 'qa-24',
    category: 'PySpark Coding Scenarios',
    difficulty: 'Practitioner',
    question: 'Coding: Drop columns dynamically where 100% of values are NULL in ONE single Spark pass.',
    plainSummary:
      'Compute null counts across ALL columns in a single `.select([...])` action instead of calling `df.filter(...).count()` inside a Python `for col in df.columns` loop!',
    deepAnswer:
      'Looping `.count()` over 80 columns triggers 80 separate Spark Jobs and reads the table 80 times. A single `.select([F.count(F.col(c)).alias(c) for c in df.columns])` (remember `count(col)` skips NULLs!) scans the dataset ONCE and returns non-null counts per column in 1 tiny row.',
    tradeOff:
      'Check against `0` (`v == 0` means all rows in column `c` were NULL), then call `df.drop(*all_null_cols)`.',
    code: `from pyspark.sql import functions as F

# F.count(col) counts NON-NULL values in 1 single pass!
non_null_counts = df.select([F.count(F.col(c)).alias(c) for c in df.columns]).collect()[0].asDict()
all_null_cols = [c for c, cnt in non_null_counts.items() if cnt == 0]
clean_df = df.drop(*all_null_cols)`,
    linkedTopicId: 'null-logic',
  },
  {
    id: 'qa-25',
    category: 'Fundamentals & Architecture',
    difficulty: 'Core',
    question: 'Why was Apache Spark invented when Hadoop MapReduce already existed? Give the problem -> solution history.',
    plainSummary:
      'Around 2005 single-core CPU speed stalled while data exploded. Hadoop MapReduce scaled across servers, BUT wrote intermediate results to slow HDFS disk on EVERY step and forced a tool zoo (Hive, Storm, Mahout, Giraph). Matei Zaharia (UC Berkeley AMPLab, 2009) created Spark to keep working sets in cluster RAM (~100x faster) inside ONE unified engine.',
    deepAnswer:
      'Iterative machine learning (10–20 passes) and interactive queries in MapReduce launched separate disk-bound jobs for each step. Spark replaced per-step disk writes with lazy RDD/DataFrame lineage DAGs executed in cluster memory, later adding Spark SQL / Catalyst (Spark 1.x–2.0), Tungsten off-heap CodeGen, AQE (3.0), and Spark Connect gRPC (3.4+/4.0).',
    tradeOff:
      'Spark solves computation only—unlike legacy Hadoop, Spark runs cleanly on cloud object storage (S3/ADLS/GCS) and Kubernetes without HDFS or YARN.',
    linkedTopicId: 'what-is-spark-and-history',
  },
  {
    id: 'qa-26',
    category: 'Fundamentals & Architecture',
    difficulty: 'Core',
    question: 'What is Managed vs Unmanaged (External) table in Spark SQL, and when should you pick Temp View vs Global Temp View?',
    plainSummary:
      'For a **Managed** table, Spark owns BOTH catalog metadata AND physical files—`DROP TABLE` permanently deletes underlying storage files! For an **External** table (`LOCATION` / `.option("path", ...)`), `DROP TABLE` deletes ONLY metadata while keeping cloud files safe.',
    deepAnswer:
      'Temp Views (`createOrReplaceTempView`) are lazy SQL aliases scoped strictly to one `SparkSession`; Global Temp Views (`global_temp.view_name`) survive across multiple sessions within the same Spark application JVM without duplicating physical files.',
    tradeOff:
      'Always use External tables (`LOCATION`) or Unity Catalog managed governed tables in production so accidental schema drops never wipe raw S3/ADLS data.',
    code: `df.write.option("path", "s3a://bucket/ext/orders/").saveAsTable("prod.gold.orders")`,
    linkedTopicId: 'spark-sql-catalog-tables',
  },
  {
    id: 'qa-27',
    category: 'Joins, Shuffles & Skew',
    difficulty: 'Practitioner',
    question: 'When should you choose `bucketBy()` instead of `partitionBy()`?',
    plainSummary:
      'Use **`partitionBy("dt")`** for low-cardinality filter keys (`dates`, `country`) to prune whole directories. Use **`bucketBy(N, "user_id").saveAsTable(...)`** for high-cardinality join keys so recurring joins between equally bucketed tables skip network Shuffles completely!',
    deepAnswer:
      'Calling `partitionBy("user_id")` on 50 million users creates 50 million tiny files and overwhelms Driver file listing. Bucketing keeps a fixed hash modulus `N` inside table files without generating nested directories.',
    tradeOff:
      'In modern Delta Lake / Iceberg lakehouses, Delta Liquid Clustering (`CLUSTER BY`) gives adaptive clustering without rigid fixed bucket counts.',
    code: `orders.write.bucketBy(32, "user_id").sortBy("user_id").saveAsTable("orders_b")`,
    linkedTopicId: 'spark-sql-catalog-tables',
  },
  {
    id: 'qa-28',
    category: 'Performance & Tuning',
    difficulty: 'Practitioner',
    question: 'What are Speculative Execution and Kryo Serialization in Spark, and when should you turn them on?',
    plainSummary:
      '**Speculative Execution (`spark.speculation=true`)** launches backup copies of unusually slow straggler tasks on healthier nodes and takes whichever finishes first. **Kryo Serialization (`KryoSerializer`)** serializes custom Scala/Java objects up to ~10x faster and smaller than default Java serialization.',
    deepAnswer:
      'Tuning `spark.speculation.multiplier=1.5` and `quantile=0.75` rescues stages delayed by degraded hardware disks without stopping slow tasks prematurely—provided the stage sink write is idempotent! Kryo shines when shuffling or `MEMORY_ONLY_SER` caching custom RDD types.',
    tradeOff:
      'Avoid enabling Speculation on non-idempotent DB/API `foreachPartition` sinks, because two duplicate attempts might execute the external write concurrently.',
    linkedTopicId: 'spark-ui-forensics',
  },
  {
    id: 'qa-29',
    category: 'Fundamentals & Architecture',
    difficulty: 'Core',
    question: 'What is `map()` vs `flatMap()`, `reduceByKey()` vs `aggregateByKey()`, and `fold(zeroValue)`?',
    plainSummary:
      '`map` produces 1 element per input; `flatMap` flattens nested outputs (`1 -> 0..N` words). `reduceByKey` combines same-type values locally per partition before shuffling, whereas `aggregateByKey(zero, seqOp, combOp)` starts from a neutral value and can change result types.',
    deepAnswer:
      'Watch out for **`rdd.fold(zeroValue)`**: Spark applies `zeroValue` inside EVERY partition AND once more when merging partition results! Passing a non-neutral `zeroValue` (like `fold(5)(+)`) changes totals depending on partition count.',
    tradeOff:
      'In structured PySpark SQL pipelines, prefer DataFrame `explode()` + `groupBy().agg()` cleanly so Catalyst compiles Tungsten loops without Python RDD Pickling.',
    linkedTopicId: 'rdd-vs-dataframe',
  },
  {
    id: 'qa-30',
    category: 'PySpark Coding Scenarios',
    difficulty: 'Practitioner',
    question: 'How do GraphX and GraphFrames work in Spark, and when would you use them vs Neo4j?',
    plainSummary:
      '**GraphX** is Spark Core’s Scala RDD graph API (`VertexRDD` / `EdgeRDD`); **GraphFrames** wraps Catalyst DataFrames (`vertices` needing `"id"`, `edges` needing `"src"` and `"dst"`) so PySpark users run Motif searches (`g.find()`), PageRank, and Connected Components at cluster scale.',
    deepAnswer:
      'GraphFrames converts structural patterns like `g.find("(a)-[e1]->(b); (b)-[e2]->(a)")` into Catalyst joins and relies on GraphX iterative algorithms under the hood. Always configure `sc.setCheckpointDir(...)` before calling `connectedComponents()` to truncate superstep lineage.',
    tradeOff:
      'Spark GraphFrames is built for batch/OLAP whole-graph analytics (fraud rings, PageRank over billions of edges)—not `< 10ms` OLTP transactional lookups (use Neo4j/Neptune for serving).',
    code: `motifs = g.find("(a)-[e1]->(b); (b)-[e2]->(a)").filter("a.id < b.id")`,
    linkedTopicId: 'graph-analytics-spark',
  },
];
