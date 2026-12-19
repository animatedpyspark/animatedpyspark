import { SparkConfArticle } from './sparkConfArticlesPart1';

export const SPARK_CONF_ARTICLES_PART2: Record<string, SparkConfArticle> = {
  'conf-auto-broadcast': {
    confId: 'conf-auto-broadcast',
    headline: 'Stopping 900 GB Shuffles: How spark.sql.autoBroadcastJoinThreshold Picks Your Join Plan',
    subheadline:
      'Why Spark still caps auto-broadcasts at 10 MB — and when bumping the ceiling to 50–200 MB swaps SortMergeJoin for zero-shuffle BroadcastHashJoin.',
    readTimeMin: 6,
    simMode: 'join-broadcast',
    simInitial: {
      labelA: 'autoBroadcastJoinThreshold',
      minA: 0,
      maxA: 256,
      stepA: 8,
      defaultGoodA: 128,
      defaultBadA: 10,
      unitA: 'MB',
      labelB: 'Dimension Table (Disk Size)',
      minB: 4,
      maxB: 200,
      stepB: 4,
      defaultGoodB: 64,
      defaultBadB: 64,
      unitB: 'MB',
      toggleLabel: 'Parquet Decompress Expansion (5x RAM)',
      defaultToggle: false,
    },
    tldr: [
      '`BroadcastHashJoin` pins the multi-TB Fact table in place on reading executors — zero network shuffle across the cluster.',
      'The `10 MB` default ceiling forces full `SortMergeJoin` shuffles on everyday `20–150 MB` enterprise lookup tables.',
      'Disk size lies: a `60 MB` Snappy Parquet file can inflate 5x to `~300 MB` of JVM objects inside `HashedRelation` and crash executors with OOM.',
    ],
    storyHook:
      'Picture joining a 900 GB Logistics Shipments table against a 64 MB Hub Locations lookup. Because 64 MB sits above the `10 MB` threshold, Spark shrugs and picks `SortMergeJoin`.\n\nInstead of copying one small lookup table, the cluster ships **all 900 GB** across the network, sorts both sides on disk, and burns 34 minutes — all over a conservative default from 2015.',
    howInternallyWorks: {
      heading: 'How Driver Collection, TorrentBroadcast, and Parquet Inflation Interact',
      paragraphs: [
        'During Catalyst physical planning, Spark checks table size statistics (`sizeInBytes`) on both sides of an equi-join. Think of it like a warehouse shipping floor: if the lookup sheet fits in a pocket folder (`<= spark.sql.autoBroadcastJoinThreshold`), Spark mails copies to every packing station instead of hauling 900 GB of pallets across docks.',
        'At runtime, the Driver pulls every partition of that small table over Netty and builds one read-only hash table (`HashedRelation`). It slices the table into 4 MB chunks (`spark.broadcast.blockSize`) and distributes them peer-to-peer via `TorrentBroadcast` so 200 executors do not overwhelm the Driver\'s single network card at once.',
        'Here is where things get tricky: Parquet stores columns compressed and dictionary-encoded on disk. A tidy 64 MB `.parquet` file can expand 4x to 6x into **250–380 MB of live JVM objects** inside the Driver and every single Executor simultaneously.\n\nDisk size lies. Always check **BroadcastExchange data size** in the Spark UI SQL tab before pushing this threshold above 200 MB.',
      ],
      bulletSteps: [
        {
          title: 'Set `-1` as an Emergency Brake',
          detail: 'Setting `-1` turns off automatic broadcasts completely when Catalyst misjudges a filtered CTE and blows up the Driver.',
        },
        {
          title: 'Target One Table With `.hint("broadcast")`',
          detail: 'Broadcasts a single trusted lookup table without raising the global ceiling for every unsafe query in the same session.',
        },
        {
          title: 'AQE Runtime Plan Flip',
          detail: 'With AQE on, a 500 MB dimension table that shrinks below the threshold after filtering switches from SortMerge to Broadcast between stages.',
        },
      ],
    },
    beforeCode: {
      title: 'Default 10 MB Forces 900 GB Shuffle',
      code: `# Default spark.sql.autoBroadcastJoinThreshold = 10 MB
# hub_dim = 64 MB Parquet -> Spark picks SortMergeJoin!
shipments.join(hub_dim, "hub_id").write.parquet("enriched/")`,
      issue: 'Both the 900 GB Fact table and 64 MB Dimension table undergo a full cluster Sort-Merge shuffle (34 min).',
    },
    afterCode: {
      title: 'Tuned Broadcast Threshold (Zero Fact Shuffle)',
      code: `spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 128 * 1024 * 1024)  # 128 MB
shipments.join(hub_dim, "hub_id").write.parquet("enriched/")`,
      benefit: 'The 900 GB Fact table never leaves its reading executors; the 64 MB lookup clones once and finishes in 4.2 min.',
    },
    incidentTimeline: [
      'Nightly logistics job shuffled 900 GB just to attach a 64 MB warehouse lookup table.',
      'Spark UI SQL tab showed `SortMergeJoin` preceded by two full `Exchange hashpartitioning` blocks.',
      'Raised `autoBroadcastJoinThreshold` to 128 MB; the physical plan flipped to `BroadcastHashJoin` and cut runtime from 34m to 4.2m.',
    ],
    formulaOrRule: 'Broadcast Safely When: Compressed Parquet Size × 5 <= Driver/Executor Heap × 0.15 (usually <= 150–200 MB on disk).',
    commonMistakes: [
      'Cranking `autoBroadcastJoinThreshold` to 2 GB — crashes the Driver and every Executor JVM at the exact same instant.',
      'Expecting Outer Joins to broadcast the preserved side — a `LEFT OUTER JOIN` can only broadcast the right table, never the left.',
    ],
  },

  'conf-broadcast-timeout': {
    confId: 'conf-broadcast-timeout',
    headline: 'Fixing "Could Not Execute Broadcast in 300 Secs": broadcastTimeout and crossJoin Safety',
    subheadline:
      'Why a 4 MB lookup times out at minute five — and when to extend the countdown vs materialize the upstream subquery.',
    readTimeMin: 5,
    simMode: 'join-broadcast',
    simInitial: {
      labelA: 'spark.sql.broadcastTimeout',
      minA: 60,
      maxA: 900,
      stepA: 60,
      defaultGoodA: 600,
      defaultBadA: 300,
      unitA: 'secs',
      labelB: 'Subquery Build Duration',
      minB: 60,
      maxB: 720,
      stepB: 30,
      defaultGoodB: 360,
      defaultBadB: 360,
      unitB: 'secs',
      toggleLabel: 'Materialize / Cache Filtered Dim First',
      defaultToggle: true,
    },
    tldr: [
      'Spark enforces a hard `300s` ceiling for the Driver to materialize, collect, and build any broadcast branch.',
      'Every upstream S3 scan, filter, and aggregation feeding that branch burns the same 300-second clock — not just the final network transfer.',
      'Either raise `broadcastTimeout=600` when the scan genuinely takes 6 minutes, or materialize the filtered dimension before the join.',
      'Leave `spark.sql.crossJoin.enabled=false` so accidental joins missing an `ON` key fail fast instead of launching O(N × M) loops.',
    ],
    storyHook:
      'A pipeline joins a massive Orders stream against a tiny 4 MB Cohort Filter DataFrame. Instead of finishing in seconds, it aborts right at minute five: `SparkException: Could not execute broadcast in 300 secs`.\n\nHow can shipping 4 MB across a local cluster take five full minutes? Because the 4 MB didn\'t exist yet — Spark had to scan and aggregate 300 GB of raw event history while the broadcast timer was already ticking.',
    howInternallyWorks: {
      heading: 'Why Broadcast Futures Race Against Upstream Subquery Compute',
      paragraphs: [
        'In Spark SQL, `BroadcastExchangeExec` spins off an asynchronous `Future` to execute the child DAG of the small join side and ship the built `HashedRelation` back to the Driver.',
        'The Driver blocks on `ThreadUtils.awaitResult(broadcastFuture, 300.seconds)`. That countdown starts the moment the query launches — so S3 listing, Parquet reads, filters, and any upstream shuffles all burn down that single 300-second fuse.\n\nOn busy shared YARN or Kubernetes queues, waiting 60 seconds just for executor allocation leaves only 4 minutes for compute.',
        'Meanwhile, `spark.sql.crossJoin.enabled=false` acts as a guardrail against missing join predicates (`df1.join(df2)`), rejecting accidental Cartesian `BroadcastNestedLoopJoin` explosions at compile time.',
      ],
      bulletSteps: [
        {
          title: 'Clock Includes All Upstream Stages',
          detail: 'Spark UI shows the failure inside Stage 0 (`BroadcastExchange`) before the join stage ever starts running.',
        },
        {
          title: 'Better Fix: Materialize Upstream',
          detail: 'Running `.localCheckpoint()` or writing a small temp table + `.count()` before the join avoids the timeout and speeds retries.',
        },
        {
          title: 'Keep Cross Joins Explicit',
          detail: 'Leave `crossJoin.enabled=false` globally and call `df1.crossJoin(df2)` at the exact spot where a Cartesian product is deliberate.',
        },
      ],
    },
    beforeCode: {
      title: 'Heavy Subquery Inside Implicit 300s Broadcast Timer',
      code: `cohort = raw_events_300gb.filter("cohort_flag = true").select("user_id").distinct()
orders.join(F.broadcast(cohort), "user_id").write.parquet("out/")
# Boom at 300s while raw_events_300gb is still scanning!`,
      issue: 'The Driver await timer expires at 300 seconds before the 300 GB cohort scan finishes aggregating.',
    },
    afterCode: {
      title: 'Safe Timeout + Pre-Materialized Dimension',
      code: `spark.conf.set("spark.sql.broadcastTimeout", "600")
cohort = raw_events_300gb.filter("cohort_flag = true").select("user_id").distinct()
orders.join(F.broadcast(cohort), "user_id").write.parquet("out/")`,
      benefit: 'Gives the Driver 10 minutes of runway for heavy upstream filters, or pairs with upstream caching for sub-minute joins.',
    },
    incidentTimeline: [
      'Healthcare cohort filter scanned 300 GB down to 12 MB, taking ~340 seconds on busy shared YARN queues.',
      'Whenever queue contention delayed Stage 0 by even 40 seconds, the job died at the hardcoded 300s ceiling.',
      'Pre-materialized the cohort and set `broadcastTimeout=600`; job held 100% reliability in 5.8 min.',
    ],
    formulaOrRule: 'Keep 300s for static lookup tables; bump to 600s–900s (or materialize first) when broadcasting filtered multi-hundred-GB CTEs.',
    commonMistakes: [
      'Cranking `broadcastTimeout` to 3600s when Catalyst actually misread statistics and tried to broadcast a 20 GB table.',
    ],
  },

  'conf-max-partition-bytes': {
    confId: 'conf-max-partition-bytes',
    headline: 'Taming Small Files and Task Lag: maxPartitionBytes + openCostInBytes',
    subheadline:
      'Control how Spark bins cloud objects into parallel read tasks — packing 62,000 tiny S3 files down into 4,100 steady tasks.',
    readTimeMin: 6,
    simMode: 'io-pruning-files',
    simInitial: {
      labelA: 'maxPartitionBytes',
      minA: 32,
      maxA: 512,
      stepA: 32,
      defaultGoodA: 256,
      defaultBadA: 64,
      unitA: 'MB',
      labelB: 'openCostInBytes (Pad Tiny Files)',
      minB: 0,
      maxB: 16,
      stepB: 2,
      defaultGoodB: 8,
      defaultBadB: 0,
      unitB: 'MB',
      toggleLabel: 'Simulate 62,000 Tiny 2 MB S3 Files',
      defaultToggle: true,
      defaultBadToggle: true,
    },
    tldr: [
      '`maxPartitionBytes` (default 128 MB) caps how many uncompressed bytes Spark packs into one Stage 0 read task.',
      '`openCostInBytes` (default 4 MB) pads every file\'s virtual size so tiny 1–2 MB files bundle together into a single executor task.',
      'At 1 TB+ scale on wide Parquet, bumping `maxPartitionBytes` to 256 MB halves read task counts and cuts Driver RPC scheduling lag.',
    ],
    storyHook:
      'An upstream Kafka sink dumps 62,000 tiny 2 MB Parquet files into S3 every day. If `openCostInBytes` is zero or split caps stay too small, Spark spawns tens of thousands of separate read tasks.\n\nThink of sending a warehouse forklift out from the loading dock to fetch one envelope at a time. Executors burn 90% of CPU doing TLS handshakes and S3 `HEAD`/`GET` round-trips instead of reading column data.',
    howInternallyWorks: {
      heading: 'How FilePartition Bin-Packing Groups Tiny Files and Splits Huge Ones',
      paragraphs: [
        'Before Stage 0 launches, `FileSourceScanExec` lists objects in S3 or ADLS and adds virtual padding to every file: `paddedSize = fileBytes + spark.sql.files.openCostInBytes` (default 4 MB).',
        'Spark sorts files largest-first and packs them greedily into `FilePartition` bins up to `maxPartitionBytes`. With 2 MB files and `openCostInBytes=8 MB`, each file eats `2 + 8 = 10 MB` of virtual bin budget — stuffing ~25 tiny files into one 256 MB task instead of 25 separate HTTP requests.',
        'On healthy 500 MB–1 GB Parquet files at multi-TB scale, Spark slices row groups into chunks of `maxPartitionBytes`. Raising it from 128 MB to 256 MB cuts Stage 0 task count in half (`8,000 -> 4,000`), reducing task waves (`R = Tasks / Cores`) and Driver scheduling overhead.\n\nNotice the trade-off: if median task time in Spark UI is under 500 ms with big **Scheduler Delay** bars, partitions are too small. Go the other way on wide nested JSON or array-heavy Parquet — 256 MB compressed on disk can unpack past 3 GB in JVM heap and OOM executors.',
      ],
      bulletSteps: [
        {
          title: 'Tiny File Packing Formula',
          detail: 'Files per task ≈ `maxPartitionBytes / (avgFileSize + openCostInBytes)`. Raising `openCostInBytes` stops S3 HTTP thrashing.',
        },
        {
          title: 'Wide Nested Schema Cap',
          detail: 'Keep `maxPartitionBytes <= 64–128 MB` when columns carry deep arrays, maps, or wide JSON strings that bloat in heap.',
        },
      ],
    },
    beforeCode: {
      title: 'Tens of Thousands of Tiny S3 Read Tasks',
      code: `# Reading 62,000 tiny 2 MB Parquet files with conservative splits
spark.conf.set("spark.sql.files.maxPartitionBytes", 64 * 1024 * 1024)
df = spark.read.parquet("s3a://bronze/iot_tiny_files/")`,
      issue: 'Spawns ~28,000 read tasks across 200 cores -> 9+ minutes lost opening cloud HTTP files and scheduling tasks.',
    },
    afterCode: {
      title: '256 MB Bin-Packing + 8 MB Open Cost',
      code: `spark.conf.set("spark.sql.files.maxPartitionBytes", 256 * 1024 * 1024)
spark.conf.set("spark.sql.files.openCostInBytes", 8 * 1024 * 1024)
df = spark.read.parquet("s3a://bronze/iot_tiny_files/")`,
      benefit: 'Bundles ~16 tiny files into each read task -> 4,100 steady tasks finish Stage 0 reads 3.7x faster (2.4 min).',
    },
    incidentTimeline: [
      'Bronze ingestion job read 62,000 fragmented streaming micro-files on S3 across 200 cores.',
      'Spark UI Stage 0 showed 28,000 tasks spending 9 minutes in Driver scheduling delay and S3 `GET` opens.',
      'Set `maxPartitionBytes=256 MB` and `openCostInBytes=8 MB`; read stage finished in 2.4 minutes.',
    ],
    formulaOrRule: 'Healthy 1 TB Parquet: 128–256 MB splits. Deep Nested Arrays/Maps: cap at 64–128 MB.',
    commonMistakes: [
      'Expecting `maxPartitionBytes` to split `.csv.gz` files — gzip is non-splittable, so a single 50 GB `.csv.gz` runs on 1 core.',
    ],
  },

  'conf-parquet-pushdown-dpp': {
    confId: 'conf-parquet-pushdown-dpp',
    headline: 'Skipping 95% of Cloud Storage: Parquet Filter Pushdown and Dynamic Partition Pruning',
    subheadline:
      'The biggest read speedup is not faster CPUs — it is skipping 1,733 S3 folders before reading a single byte.',
    readTimeMin: 6,
    simMode: 'io-pruning-files',
    simInitial: {
      labelA: 'Partition Filter Selectivity',
      minA: 5,
      maxA: 100,
      stepA: 5,
      defaultGoodA: 5,
      defaultBadA: 100,
      unitA: '% folders needed',
      labelB: 'Total Historical Partitions',
      minB: 100,
      maxB: 2000,
      stepB: 100,
      defaultGoodB: 1800,
      defaultBadB: 1800,
      unitB: 'folders',
      toggleLabel: 'Dynamic Partition Pruning + Filter Pushdown ON',
      defaultToggle: true,
    },
    tldr: [
      'Static Partition Pruning skips folders directly when `WHERE` filters target bare partition columns (`dt >= "2025-10-01"`).',
      'Parquet Filter Pushdown inspects row-group `min`/`max` footers first and skips whole multi-MB blocks without decompressing them.',
      'Dynamic Partition Pruning (`DPP`) executes a small filtered Dimension branch first and injects matching keys into the Fact table scan.',
      'Wrapping partition columns in `F.date_format()`, `F.substring()`, or Python UDFs kills both pruning mechanisms on the spot.',
    ],
    storyHook:
      'A BI query joins a 14 TB `sales_fact` table — split across 5 years into 1,825 daily S3 folders — against `dim_date WHERE fiscal_quarter = "Q4_2025"`. Only 92 folders belong to Q4.\n\nYet Spark cannot see which dates match `Q4_2025` at SQL parse time, because that filter lives on the dimension table. Think of hunting for October receipts by opening every binder in a 5-year filing cabinet instead of reading the year tabs first.',
    howInternallyWorks: {
      heading: 'How Parquet Row-Group Footers and DPP Join Injection Skip 95% I/O',
      paragraphs: [
        'Inside `.parquet` files, rows sit in Columnar Row Groups (~128 MB chunks) indexed by a trailing footer holding exact `min` and `max` values for every column. With `filterPushdown=true` and `enableVectorizedReader=true`, executors read only that small footer first: if `WHERE amount > 5000` hits a Row Group with `max(amount) = 240`, Spark skips the entire block untouched.',
        'For Star Schema joins (`fact.join(dim_filtered, "dt")`), **Dynamic Partition Pruning (DPP)** bridges the gap between tables. Spark executes the small `dim_date` broadcast branch first, gathers the matching `dt` keys (`[2025-10-01 .. 2025-12-31]`), and injects a live `DynamicPruningExpression` right inside `fact`\'s `Scan parquet` node.\n\nThe unrelated 1,733 S3 folders never even get opened. In Spark UI SQL tab, check the `Scan parquet` metrics for `number of partitions read` and `dynamicpruningexpression`.',
      ],
      bulletSteps: [
        {
          title: 'Conditions Required for DPP to Fire',
          detail: 'The Fact table must be partitioned on the join column, the join must be Inner or Left-Semi on the broadcast side, and DPP must be `true`.',
        },
        {
          title: 'How Engineers Accidentally Break Pruning',
          detail: 'Writing `F.year("dt") == 2025` hides `dt` inside an expression — write `F.col("dt").between("2025-01-01", "2025-12-31")` instead.',
        },
      ],
    },
    beforeCode: {
      title: 'Pruning Killed by Expression Wrapping / DPP Off',
      code: `# Wrapping partition col in substr/udf OR disabling DPP forces full 14 TB scan!
sales_fact.filter(F.substring("dt", 1, 7) == "2025-10")`,
      issue: 'Catalyst cannot map `substring()` back to S3 folder names, forcing a brute-force scan across all 1,825 daily folders (22 min).',
    },
    afterCode: {
      title: 'Bare SARGable Filter + Dynamic Partition Pruning Enabled',
      code: `spark.conf.set("spark.sql.parquet.filterPushdown", "true")
spark.conf.set("spark.sql.optimizer.dynamicPartitionPruning.enabled", "true")
sales_fact.join(dim_date.filter("quarter = 'Q4_2025'"), "dt")  # Skips 95% S3 paths!`,
      benefit: 'Injects Q4 date keys before Fact scan -> reads only 92 folders (95% less I/O) and finishes in 1.8 min.',
    },
    incidentTimeline: [
      'Retail BI job joined a 14 TB 5-year sales fact table with a filtered fiscal quarter dimension.',
      'Spark UI SQL tab showed `Scan parquet` reading all 1,825 partitions instead of 92.',
      'Replaced `date_format` wrapping with bare equality keys and enabled DPP; scanned 92 partitions and dropped runtime from 22 min to 1.8 min.',
    ],
    formulaOrRule: 'Write SARGable range predicates (`col >= lit AND col < lit`) directly on bare partition and Z-Order columns.',
    commonMistakes: [
      'Wrapping partition columns in `F.to_date()`, `F.year()`, or `F.substring()` inside `.filter()`.',
      'Enabling `spark.sql.parquet.mergeSchema=true` globally when schemas match — forces the Driver to read footers of every single file at plan time.',
    ],
  },

  'conf-delta-optimize-write': {
    confId: 'conf-delta-optimize-write',
    headline: 'Stopping Small-File Sprawl at Write Time: Delta optimizeWrite and maxRecordsPerFile',
    subheadline:
      'Why a daily append with 500 shuffle tasks drops 25,000 tiny 200 KB files on S3 every night — and how pre-write bin-packing stops it.',
    readTimeMin: 5,
    simMode: 'io-pruning-files',
    simInitial: {
      labelA: 'Shuffle Partitions Writing Per Day',
      minA: 20,
      maxA: 1000,
      stepA: 20,
      defaultGoodA: 500,
      defaultBadA: 500,
      unitA: 'tasks',
      labelB: 'Target Partition Folders',
      minB: 1,
      maxB: 100,
      stepB: 5,
      defaultGoodB: 50,
      defaultBadB: 50,
      unitB: 'folders',
      toggleLabel: 'optimizeWrite / Pre-Write Repartition ON',
      defaultToggle: true,
    },
    tldr: [
      'Writing `P` Spark shuffle tasks into `K` `partitionBy` output folders multiplies file output up to `P × K` tiny shards.',
      '`optimizeWrite` (Databricks Delta) inserts an adaptive shuffle right before object storage writes, producing dense `128–512 MB` files.',
      'On open-source Spark, Iceberg, or plain Parquet, pair `.repartition(N, "part_col")` with `maxRecordsPerFile` and scheduled compaction.',
    ],
    storyHook:
      'Why do analytics teams burn weekend clusters running compaction jobs just so Monday dashboards stay alive? Blame the **`P × K` file multiplier**.\n\nWhen 500 active reducer tasks each hold rows across 50 countries and `.partitionBy("country")` fires, every reducer acts like a mail sorter opening 50 bags at once. Each worker drops a 200 KB file into every folder — creating **25,000 tiny files in one run**.',
    howInternallyWorks: {
      heading: 'How Pre-Commit Bin-Packing Stops the P × K File Explosion',
      paragraphs: [
        'Without coordination, a `DataFrameWriter.partitionBy("country")` task opens up to `K` parallel output writers — one for every distinct partition key inside that task\'s slice of rows.',
        'On Databricks Delta Lake, `spark.databricks.delta.optimizeWrite.enabled=true` injects a lightweight adaptive shuffle (`OptimizeWriteExchange`) right before committing files to object storage. Identical folder keys route together, so each country folder receives **1–2 dense 128 MB–512 MB files** instead of 500 tiny shards.\n\nNotice the trade-off: you pay a few seconds of network shuffle at write time to avoid 8 minutes of S3 file listing on every downstream read.',
        'In open-source Apache Spark with Parquet or Iceberg, Delta AutoOptimize flags have no effect. Use `.repartition(N, "country")` (or AQE rebalance) to align writers with folders, and cap `spark.sql.files.maxRecordsPerFile` so one skewed country cannot write a 20 GB monster file.',
      ],
      bulletSteps: [
        {
          title: 'Worst-Case Output Formula',
          detail: 'Unaligned Partitioned Write = `ActiveTasks × UniquePartitionFolderKeys` tiny cloud files.',
        },
        {
          title: 'When OSS Replaces `optimizeWrite`',
          detail: 'On open-source Spark, `.repartition("country")` aligns partitions to folders before write while `maxRecordsPerFile` caps hot keys.',
        },
      ],
    },
    beforeCode: {
      title: '500 Reducers × 50 Folders = 25,000 Tiny Files/Run',
      code: `# Each of 500 reducers splits output into 50 country folders!
events.write.partitionBy("country").format("delta").mode("append").save("s3://lake/iot/")`,
      issue: 'Writes 192,000 fragmented tiny files per day; downstream BI dashboards time out listing cloud metadata.',
    },
    afterCode: {
      title: 'Delta optimizeWrite + autoCompact (or Open Repartition)',
      code: `spark.conf.set("spark.databricks.delta.optimizeWrite.enabled", "true")
spark.conf.set("spark.databricks.delta.autoCompact.enabled", "true")
spark.conf.set("spark.sql.files.maxRecordsPerFile", "5000000")
events.write.partitionBy("country").format("delta").mode("append").save("s3://lake/iot/")`,
      benefit: 'Bin-packs rows into ~380 dense 128 MB–512 MB files per day and speeds downstream BI queries 10x.',
    },
    incidentTimeline: [
      'Hourly global IoT ingestion across 50 country folders created 192,000 tiny files every 24 hours.',
      'Downstream Tableau and Spark SQL reads spent 8 minutes in S3 metadata listing before reading 1 byte.',
      'Enabled Delta `optimizeWrite` + `autoCompact`; daily file count dropped to ~380 and dashboards ran 10x faster.',
    ],
    formulaOrRule: 'Target 128 MB – 1 GB per Parquet file; never leave `>1,000` sub-10 MB files accumulating in an active partition.',
    commonMistakes: [
      'Calling `.coalesce(1)` before `.partitionBy()` to avoid small files — bottlenecks the entire dataset through 1 single CPU core.',
    ],
  },

  'conf-dynamic-allocation': {
    confId: 'conf-dynamic-allocation',
    headline: 'Autoscaling Without Broken Shuffles: dynamicAllocation and shuffleTracking on Kubernetes',
    subheadline:
      'Cut cloud notebook and batch bills by 58% — without letting Kubernetes terminate pods that still hold live shuffle blocks.',
    readTimeMin: 6,
    simMode: 'elasticity-ipc-speculation',
    simInitial: {
      labelA: 'maxExecutors (Autoscaling Burst)',
      minA: 4,
      maxA: 200,
      stepA: 4,
      defaultGoodA: 80,
      defaultBadA: 80,
      unitA: 'executors',
      labelB: 'Idle Timeout Window',
      minB: 15,
      maxB: 180,
      stepB: 15,
      defaultGoodB: 60,
      defaultBadB: 60,
      unitB: 'sec',
      toggleLabel: 'shuffleTracking.enabled ON (K8s Safe)',
      defaultToggle: true,
    },
    tldr: [
      '`dynamicAllocation.enabled=true` adds executors when tasks sit pending and removes idle workers during lightweight stages or notebook pauses.',
      'Traditional YARN uses an External Shuffle Service daemon on each NodeManager so local shuffle files outlive the JVM.',
      'Kubernetes has no External Shuffle Service — you must set `spark.dynamicAllocation.shuffleTracking.enabled=true`, or pods vanish with live shuffle files and break joins.',
    ],
    storyHook:
      'Your platform team moves Spark onto Kubernetes (`EKS`) and flips on `spark.dynamicAllocation.enabled=true` to stop paying $42k/month for idle interactive notebooks. Immediately, one of two failures hits.\n\nEither clusters refuse to scale down at all, or Kubernetes evicts an idle executor pod whose local disk still holds Stage 1 shuffle files — crashing Stage 2 with `FetchFailedException`. Unlike YARN, Kubernetes has no night watchman guarding shuffle files after a worker pod exits.',
    howInternallyWorks: {
      heading: 'External Shuffle Service (YARN) vs Driver Shuffle Tracking (Kubernetes)',
      paragraphs: [
        'In Spark, Stage 0 map tasks write intermediate `.data` and `.index` shuffle files onto the local scratch volume of each executor. If the cluster manager kills that executor before Stage 1 reducers finish pulling those bytes, Stage 1 fails with `FetchFailedException`.',
        'On **Hadoop YARN**, a separate host daemon (`spark.shuffle.service.enabled=true`) stays alive outside the Executor JVM and keeps serving shuffle files even after idle workers shut down.',
        'On **Kubernetes**, pods own ephemeral volumes — delete the pod and its disk vanishes on the spot. Setting `spark.dynamicAllocation.shuffleTracking.enabled=true` instructs the Driver to keep a live sticky-note registry of every executor holding unconsumed shuffle blocks (`pinned`).\n\nTruly idle executors shut down after `executorIdleTimeout`, while shuffle holders stay protected until downstream stages finish reading them. Watch out for `.cache()`: cached blocks pin executors too until you call `.unpersist()` or `cachedExecutorIdleTimeout` expires.',
      ],
      bulletSteps: [
        {
          title: 'Scale-Up Trigger (`schedulerBacklogTimeout`)',
          detail: 'Default 1s: once tasks queue past 1 second, Spark requests new executors exponentially (`1 -> 2 -> 4 -> 8...`) up to `maxExecutors`.',
        },
        {
          title: 'Scale-Down Pinning (`shuffleTracking`)',
          detail: 'Protects pods storing active Stage N shuffle files until Stage N+1 consumes them, then releases the pods back to the node pool.',
        },
      ],
    },
    beforeCode: {
      title: 'Static 60-Executor Cluster Sitting 90% Idle Between Cells',
      code: `spark-submit \\
  --master k8s://https://eks-cluster \\
  --num-executors 60 \\
  # Either wastes $42k/mo idle OR fails K8s shuffle without shuffleTracking!`,
      issue: 'Pays the peak 60-executor bill non-stop while users read notebook charts or run light final writes.',
    },
    afterCode: {
      title: 'Kubernetes-Safe Dynamic Autoscaling + Shuffle Tracking',
      code: `spark-submit \\
  --conf spark.dynamicAllocation.enabled=true \\
  --conf spark.dynamicAllocation.shuffleTracking.enabled=true \\
  --conf spark.dynamicAllocation.minExecutors=2 \\
  --conf spark.dynamicAllocation.maxExecutors=80 \\
  --conf spark.dynamicAllocation.executorIdleTimeout=60s`,
      benefit: 'Bursts to 80 executors for heavy shuffles, shrinks back to 2 pods between cells, and drops compute spend 58%.',
    },
    incidentTimeline: [
      'Shared Data Science notebooks on AWS EKS kept 60 executors pinned per session while idle 92% of the day ($42k/mo).',
      'Enabled `dynamicAllocation.enabled=true` paired with `shuffleTracking.enabled=true` (`min=2`, `max=80`, `idle=60s`).',
      'Monthly compute spend fell 58% ($17.6k/mo) with zero lost shuffle blocks across interactive notebooks.',
    ],
    formulaOrRule: 'YARN: dynamicAllocation + shuffle.service.enabled=true. Kubernetes: dynamicAllocation + shuffleTracking.enabled=true.',
    commonMistakes: [
      'Setting `minExecutors=0` on scheduled batch jobs — forces 30–60s cold-start pod provisioning penalties before even small queries begin.',
      'Caching intermediate tables with `.cache()` and expecting pods to scale down — cached blocks keep executors pinned until unpersisted.',
    ],
  },

  'conf-kryo-serializer': {
    confId: 'conf-kryo-serializer',
    headline: 'Cutting Cache RAM 4x: When KryoSerializer Matters (and When Tungsten Skips It)',
    subheadline:
      'Drop GraphX, MLlib, and RDD cache footprints from 310 GB to 78 GB — and see why pure SQL DataFrames bypass Kryo entirely.',
    readTimeMin: 5,
    simMode: 'elasticity-ipc-speculation',
    simInitial: {
      labelA: 'Object Size / Payload (Million Edges)',
      minA: 10,
      maxA: 300,
      stepA: 10,
      defaultGoodA: 200,
      defaultBadA: 200,
      unitA: 'M objects',
      labelB: 'kryoserializer.buffer.max',
      minB: 64,
      maxB: 1024,
      stepB: 64,
      defaultGoodB: 512,
      defaultBadB: 64,
      unitB: 'MB',
      toggleLabel: 'Use KryoSerializer (vs JavaSerializer)',
      defaultToggle: true,
    },
    tldr: [
      'Default `JavaSerializer` embeds full class names and reflection headers into every serialized object, inflating shuffle and cache RAM.',
      '`KryoSerializer` runs 5x–10x faster and shrinks custom Scala/Java RDDs, GraphX edges, MLlib vectors, and large Broadcast variables.',
      'Pure DataFrame and Spark SQL queries already serialize via **Tungsten `UnsafeRow`** binary buffers and bypass both Java and Kryo completely.',
    ],
    storyHook:
      'An engineer runs PageRank across 200 million social graph edges in GraphX, caches the edge triplets, and watches cluster RAM balloon to **310 GB** while 60% of CPU melts inside Java serialization.\n\nDefault `JavaSerializer` ships every single object like packing each nut and bolt in a separate box stamped with a full engineering blueprint. Switching one cluster flag (`KryoSerializer`) drops RAM usage 4x down to **78 GB**.',
    howInternallyWorks: {
      heading: 'ObjectOutputStream Bloat vs Kryo Byte Encoding vs Tungsten SQL',
      paragraphs: [
        'Java\'s built-in `ObjectOutputStream` is built for backward-compatible RPC across mismatched class versions. Because of that, it writes full class names, inheritance chains, and field descriptors repeatedly into shuffle streams and `MEMORY_ONLY_SER` cache blocks.',
        '`org.apache.spark.serializer.KryoSerializer` swaps those verbose headers for compact variable-length numeric field IDs (registering custom classes via `spark.kryo.classesToRegister` removes even the class string). On RDDs and GraphX triplets, serialized byte sizes fall sharply.',
        'Most teams trip over the exact opposite case: enabling Kryo on a pure PySpark SQL DataFrame pipeline expecting a 10x speedup. Catalyst compiles DataFrames straight into Spark\'s own fixed-offset **Tungsten `UnsafeRow`** format.\n\nSQL skips both Java and Kryo completely, except when sending Driver task closures or custom ML models.',
      ],
      bulletSteps: [
        {
          title: 'Where Kryo Pays Off',
          detail: 'GraphX/Pregel graphs, custom Scala/Java RDD types, MLlib `SparseVector` pipelines, and large custom Broadcast objects.',
        },
        {
          title: 'Raise `buffer.max` Together',
          detail: 'Always pair Kryo with `spark.kryoserializer.buffer.max=512m` so large ML matrices do not crash past the 64 MB default limit.',
        },
      ],
    },
    beforeCode: {
      title: 'Default Slow JavaSerializer Bloating RDD/Graph Memory',
      code: `# Uses heavy Java ObjectOutputStream + default 64m Kryo buffer
spark-submit graph_affinity_job.py`,
      issue: 'Edge and vector serialization swells to 310 GB RAM, forces heavy disk spill, and runs 45 min.',
    },
    afterCode: {
      title: 'KryoSerializer + 512m Max Buffer Headroom',
      code: `spark-submit \\
  --conf spark.serializer=org.apache.spark.serializer.KryoSerializer \\
  --conf spark.kryoserializer.buffer.max=512m \\
  graph_affinity_job.py`,
      benefit: 'Cuts graph and model cache footprint 4x (310 GB to 78 GB) and completes 3.2x faster (14 min).',
    },
    incidentTimeline: [
      'Graph affinity job caching 200M edges swelled to 310 GB RAM and spilled on every Pregel iteration.',
      'Switched `spark.serializer` to `KryoSerializer` and bumped `buffer.max` to `512m` in submit flags.',
      'Cache footprint dropped to 78 GB RAM and job runtime fell from 45 min to 14 min.',
    ],
    formulaOrRule: 'Set `KryoSerializer` + `buffer.max=512m` in `spark-defaults.conf` (static config — ignored in `spark.conf.set()`).',
    commonMistakes: [
      'Expecting Kryo to accelerate pure DataFrame `groupBy().agg()` pipelines — SQL already uses Tungsten `UnsafeRow` encoders.',
      'Leaving `kryoserializer.buffer.max` at default `64m` and hitting `KryoException: Buffer overflow` on large ML broadcasts.',
    ],
  },

  'conf-arrow-ipc': {
    confId: 'conf-arrow-ipc',
    headline: '14x Faster PySpark UDFs: Apache Arrow Columnar IPC (arrow.pyspark.enabled)',
    subheadline:
      'Why Pickle round-trips choke @udf and .toPandas() — and how columnar Arrow buffers bridge the JVM and Pandas without row-by-row boxing.',
    readTimeMin: 6,
    simMode: 'elasticity-ipc-speculation',
    simInitial: {
      labelA: 'maxRecordsPerBatch (Arrow)',
      minA: 1000,
      maxA: 100000,
      stepA: 2000,
      defaultGoodA: 10000,
      defaultBadA: 1000,
      unitA: 'rows/batch',
      labelB: 'Dataset Volume',
      minB: 5,
      maxB: 100,
      stepB: 5,
      defaultGoodB: 40,
      defaultBadB: 40,
      unitB: 'M rows',
      toggleLabel: 'Arrow IPC + Vectorized @pandas_udf Enabled',
      defaultToggle: true,
    },
    tldr: [
      'A row-level Python `@udf` forces the JVM to convert every binary `UnsafeRow` into Pickle bytes, pipe it over a socket to Python, and Pickle the result back.',
      'Setting `spark.sql.execution.arrow.pyspark.enabled=true` hands 10,000-row columnar batches straight into Pandas Series and NumPy arrays (`@pandas_udf`, `.toPandas()`).',
      'Arrow buffers allocate in native OS RAM — raise `spark.executor.memoryOverhead` (25–30%) and keep `maxRecordsPerBatch` sensible (`10,000`) to avoid Exit 137.',
    ],
    storyHook:
      'A data science team writes a 5-line PySpark `@udf` using `nltk` to score 40 million product reviews and waits 44 minutes while executor CPUs swing erratically.\n\nSpark isn\'t spending 44 minutes running NLP. It is packing and unpacking 40 million individual luggage bags one sock at a time across the JVM-Python socket bridge via `cloudpickle`.',
    howInternallyWorks: {
      heading: 'Row-by-Row Pickle Pipe vs Columnar Apache Arrow IPC',
      paragraphs: [
        'Python processes cannot read Spark\'s JVM `UnsafeRow` buffers directly, so each executor forks sidecar `pyspark.daemon` workers connected over local pipes.',
        'Without Arrow, legacy `@udf` execution turns every single row into Python `cloudpickle` bytes, crosses the pipe, executes one Python function call, pickles the scalar output, and hands it back to the JVM. Repeating that round-trip 40 million times wastes up to 90% of CPU on serialization.',
        'With **Apache Arrow** (`arrow.pyspark.enabled=true`), Spark packs `10,000` rows at a time (`maxRecordsPerBatch`) into one aligned columnar memory slab and ships the entire column vector to Python in one shot. C-backed NumPy and Pandas process all 10,000 values vectorized at once.\n\nHere is the catch: those Arrow batches live in native OS RAM outside JVM heap. If you bump `maxRecordsPerBatch` to `1,000,000` on wide text columns without raising `memoryOverhead`, Kubernetes kills the pod with **Exit Code 137**.',
      ],
      bulletSteps: [
        {
          title: 'First Choice: Built-In SQL `F.*`',
          detail: 'Use `F.regexp_replace`, `F.when`, or Spark SQL expressions whenever possible — zero Python process hops at all.',
        },
        {
          title: 'Second Choice: `@pandas_udf` + Arrow',
          detail: 'When SciPy, scikit-learn, or NLP libraries are mandatory, rewriting `@udf` to `@pandas_udf` cuts IPC overhead 10x–100x.',
        },
      ],
    },
    beforeCode: {
      title: 'Slow Row-by-Row Pickle @udf (44 Min Bottle-Neck)',
      code: `@F.udf("double")
def score_text(text):  # Executes 40,000,000 separate Pickle round-trips!
    return run_model(text)`,
      issue: 'Pickles one row at a time across the JVM-Python socket -> 44 minutes burning pure serialization CPU.',
    },
    afterCode: {
      title: 'Arrow IPC + Vectorized @pandas_udf (3.2 Min!)',
      code: `spark.conf.set("spark.sql.execution.arrow.pyspark.enabled", "true")
spark.conf.set("spark.sql.execution.arrow.maxRecordsPerBatch", "10000")

@F.pandas_udf("double")
def score_text_vec(texts: pd.Series) -> pd.Series:
    return run_vectorized_model(texts)`,
      benefit: 'Ships 10k-row columnar NumPy/Arrow vectors per IPC batch -> 13.7x faster execution (3.2 min).',
    },
    incidentTimeline: [
      'NLP scoring across 40M product reviews ran 44 minutes using a row-level `@udf` on 20 executors.',
      'Enabled Apache Arrow (`arrow.pyspark.enabled=true`), bumped `memoryOverhead=6g`, and rewrote the function as `@pandas_udf`.',
      'Job finished in 3.2 minutes (13.7x faster) with zero Python worker timeouts.',
    ],
    formulaOrRule: 'Speed Order: Native Spark SQL (`F.*`) > `@pandas_udf` / `mapInPandas()` + Arrow > Legacy Row `@udf` (avoid).',
    commonMistakes: [
      'Turning on `arrow.pyspark.enabled=true` and expecting old `@udf` functions to speed up — you must rewrite them to `@pandas_udf` or `mapInPandas()`.',
      'Setting `maxRecordsPerBatch=1000000` on wide strings or arrays — spikes native OS RAM and triggers container Exit Code 137.',
    ],
  },

  'conf-speculation': {
    confId: 'conf-speculation',
    headline: 'Bypassing Sick Cloud Nodes: When spark.speculation Rescues Jobs (and When It Corrupts Data)',
    subheadline:
      'Separate slow hardware stragglers from data skew — and know why speculative duplicates break non-idempotent database sinks.',
    readTimeMin: 5,
    simMode: 'elasticity-ipc-speculation',
    simInitial: {
      labelA: 'speculation.multiplier (Slow Threshold)',
      minA: 1.2,
      maxA: 4.0,
      stepA: 0.3,
      defaultGoodA: 1.5,
      defaultBadA: 3.0,
      unitA: 'x median',
      labelB: 'speculation.quantile',
      minB: 70,
      maxB: 99,
      stepB: 5,
      defaultGoodB: 90,
      defaultBadB: 99,
      unitB: '% tasks done',
      toggleLabel: 'spark.speculation=true (Degraded Hardware Node)',
      defaultToggle: true,
    },
    tldr: [
      '`spark.speculation=true` watches running tasks; once `quantile` (e.g. 90%) finish and a straggler exceeds `multiplier` (e.g. 1.5x median), Spark launches a race duplicate on another host.',
      'Whichever copy commits first wins, and Spark sends `TaskKilled` to cancel the slow twin.',
      'Speculation fixes **slow disks and noisy VMs** — never **data skew** (a 50 GB skewed partition crawls on both nodes).',
      'Keep `speculation=false` when writing direct `append` JDBC inserts, Kafka pushes, or REST webhooks without Spark\'s staging committer.',
    ],
    storyHook:
      'On any big cluster, one node eventually develops a dying NVMe drive, congested rack switch, or noisy hypervisor neighbor. Three hundred ninety-nine tasks wrap up in 20 seconds, while Task #88 stalls for 40 minutes.\n\nEvery other core sits idle at the stage barrier waiting on that one machine. `spark.speculation=true` breaks the deadlock like a two-runner race: Spark leaves Task #88 running, launches a clone on a healthy node, and takes whichever finishes first.',
    howInternallyWorks: {
      heading: 'How Spark Speculation Races Tasks Safely Inside Staging Commits',
      paragraphs: [
        'Every `spark.speculation.interval` (default 100 ms), `TaskSchedulerImpl` scans active TaskSets. Once `speculation.quantile` (default `0.75`, safer at `0.90` in production) of tasks finish, Spark computes the median duration `M`.',
        'If Task #88 runs past `max(speculation.minTaskRuntime, M × speculation.multiplier)` (default multiplier `1.5`), Spark launches a **speculative copy** on a completely different host. For Parquet, ORC, and Delta writes, Spark\'s `OutputCommitter` isolates writes inside `_temporary` attempt directories and promotes only the winning `attemptId`.\n\nThe losing attempt\'s scratch files get wiped with zero duplicate rows. Two workers running custom `foreachPartition` JDBC or REST writes have no staging coordinator — both attempts hit your external database and write duplicate rows.',
        'Check Spark UI Task Metrics before flipping this flag on. If Task #88 reads the same 128 MB as every other task yet runs 20x slower, you have a sick host and speculation shines.\n\nIf Task #88 reads **50 GB** while median tasks read 128 MB, you have data skew — the duplicate copy gets 50 GB too and burns twice the cluster CPU.',
      ],
      bulletSteps: [
        {
          title: 'Works Only on Hardware Stragglers',
          detail: 'Flat Task Input Bytes across all tasks + one long duration bar in Spark UI = sick node; speculation recovers inside seconds.',
        },
        {
          title: 'Wastes Compute on Data Skew',
          detail: 'Skewed partition byte counts run equally slow on the duplicate node — fix skew with AQE `skewJoin` or salting instead.',
        },
      ],
    },
    beforeCode: {
      title: 'Default speculation=false Held Hostage by 1 Bad Host',
      code: `# Task #88 reads normal 128 MB on degraded NVMe disk -> hangs 40 minutes!
spark-submit --master yarn nightly_compaction.py`,
      issue: 'One unhealthy worker freezes 400 cores at the stage barrier and causes weekly 6 AM SLA misses.',
    },
    afterCode: {
      title: 'Speculation Tuned Safely for Parquet/Delta Lakehouse Jobs',
      code: `spark-submit \\
  --conf spark.speculation=true \\
  --conf spark.speculation.multiplier=1.5 \\
  --conf spark.speculation.quantile=0.9 \\
  nightly_compaction.py`,
      benefit: 'Races lagging tasks onto healthy hosts within <30s; OutputCommitter discards the losing temp files.',
    },
    incidentTimeline: [
      '120-node bare-metal lakehouse compaction missed morning SLAs by 40 minutes whenever aging disks stalled.',
      'Checked Spark UI Task Input Sizes: distribution was flat (no skew), isolating degraded hardware.',
      'Enabled `speculation=true` (`multiplier=1.5`, `quantile=0.9`); lagging tasks finished on healthy nodes in <30 seconds.',
    ],
    formulaOrRule: 'Enable on Spot/cloud Parquet or Delta read-transform stages; disable for non-idempotent JDBC/REST sinks and skewed jobs.',
    commonMistakes: [
      'Setting `speculation.quantile=0.5` on skewed stages — spawns duplicate copies of the slow half of the stage and doubles memory pressure.',
    ],
  },
};
