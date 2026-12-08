import { SparkConfArticle } from './sparkConfArticlesPart1';

export const SPARK_CONF_ARTICLES_PART2: Record<string, SparkConfArticle> = {
  'conf-auto-broadcast': {
    confId: 'conf-auto-broadcast',
    headline: 'Eliminating 900 GB Shuffles: How spark.sql.autoBroadcastJoinThreshold Picks Your Join Plan',
    subheadline:
      'Why Spark defaults to only 10 MB — and how raising it to 50–200 MB replaces slow SortMergeJoins with zero-shuffle BroadcastHashJoins.',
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
      'BroadcastHashJoin keeps the multi-TB Fact table 100% stationary — zero network shuffle!',
      'Default `autoBroadcastJoinThreshold` is only `10 MB`, forcing huge `SortMergeJoin` shuffles on typical `20–150 MB` enterprise lookup tables.',
      'Be careful: a 60 MB compressed Parquet file can expand 5x (~300 MB) in Java Heap `HashedRelation`, triggering Executor/Driver OOM if threshold is blind!',
    ],
    storyHook:
      'Picture joining a 900 GB Logistics Shipments Fact table with a 64 MB Hub Locations table. Because `64 MB > 10 MB`, Spark shrugs, serializes **all 900 GB** across the cluster network via `SortMergeJoin`, sorts both tables on disk, and takes 34 minutes — all because a single configuration limit was still at its 2015 default of 10 MB.',
    howInternallyWorks: {
      heading: 'How Driver Collection, TorrentBroadcast, and Compressed Expansion Actually Work',
      paragraphs: [
        'During Catalyst physical planning, Spark checks `CBO` / table file statistics (`sizeInBytes`) on both sides of an Equi-Join. If `smallTable.sizeInBytes <= spark.sql.autoBroadcastJoinThreshold`, Catalyst selects `BroadcastHashJoin`.',
        'At runtime, the Driver collects every partition of the small dimension table over Netty, builds a read-only in-memory hash table (`HashedRelation`), slices it into 4 MB Torrent chunks (`spark.broadcast.blockSize`), and clones it peer-to-peer (`TorrentBroadcast`) so Executors avoid hitting Driver bottleneck simultaneously.',
        'The catch? Parquet uses snappy/zstd dictionary encoding on disk! A 60 MB `.parquet` file can inflate to **300–400 MB of JVM objects** inside Driver and EVERY Executor simultaneously. Always verify actual SQL UI "BroadcastExchange data size" before pushing threshold > 200 MB.',
      ],
      bulletSteps: [
        {
          title: 'Set `-1` to Force Disable Broadcasts',
          detail: 'Emergency escape hatch when CBO underestimates a huge filtered CTE and causes Driver OOM.',
        },
        {
          title: 'Explicit `.hint("broadcast")` Power Move',
          detail: 'Lets you broadcast ONE specific table cleanly without globally inflating threshold for unsafe tables.',
        },
        {
          title: 'AQE Dynamic Upgrade',
          detail: 'With AQE enabled, even if table starts at 500 MB, filtering down < threshold flips SortMerge -> Broadcast live!',
        },
      ],
    },
    beforeCode: {
      title: 'Default 10 MB Forces 900 GB Shuffle',
      code: `# Default spark.sql.autoBroadcastJoinThreshold = 10 MB
# hub_dim = 64 MB Parquet -> Spark picks SortMergeJoin!
shipments.join(hub_dim, "hub_id").write.parquet("enriched/")`,
      issue: 'Both 900 GB Fact table and 64 MB Dim table undergo full cluster network Sort-Merge Shuffle (34 min).',
    },
    afterCode: {
      title: 'Tuned Broadcast Threshold (Zero Fact Shuffle!)',
      code: `spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 128 * 1024 * 1024)  # 128 MB
shipments.join(hub_dim, "hub_id").write.parquet("enriched/")`,
      benefit: 'Fact table stays local on reading executors; 64 MB dim clones once -> 4.2 min runtime!',
    },
    incidentTimeline: [
      'Nightly logistics join shuffled 900 GB for a tiny 64 MB warehouse lookup table.',
      'Checked Spark UI SQL tab: `SortMergeJoin` with two full `Exchange hashpartitioning` blocks.',
      'Raised `autoBroadcastJoinThreshold` to 128 MB -> plan swapped cleanly to `BroadcastHashJoin`, cutting SLA from 34m -> 4.2m.',
    ],
    formulaOrRule: 'Broadcast Safely When: Compressed Size × 4 <= Driver/Executor Heap × 0.15 (usually <= 150–200 MB compressed).',
    commonMistakes: [
      'Setting autoBroadcastJoinThreshold to 2 GB — blows up Driver JVM and Executor heaps simultaneously!',
      'Using Outer Join mismatches: Left Outer Join CANNOT broadcast the Left side!',
    ],
  },

  'conf-broadcast-timeout': {
    confId: 'conf-broadcast-timeout',
    headline: 'Solving "Could Not Execute Broadcast in 300 Secs": Tuning broadcastTimeout & crossJoin Safety',
    subheadline:
      'Why filtered CTEs trigger 5-minute broadcast timeouts — and when to extend the timer vs materialize upstream.',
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
      'Spark puts a strict `300s` (5-minute) ceiling on Driver collecting and building any broadcast branch.',
      'If the small broadcast side depends on an expensive upstream scan/agg taking 330s, Spark kills the entire job with TimeoutException.',
      'Either raise `broadcastTimeout=600` (if the scan genuinely needs 6 min) OR materialize the filtered dimension table cleanly first!',
      'Keep `spark.sql.crossJoin.enabled=false` — unintentional cross joins spawn catastrophic O(N × M) Nested Loops.',
    ],
    storyHook:
      'A pipeline joins a massive Orders stream against a tiny 4 MB Cohort Filter DataFrame. Yet instead of running fast, it blows up cleanly at the exact 5-minute mark with: `SparkException: Could not execute broadcast in 300 secs`. How could 4 MB take 5 minutes to broadcast?! Because calculating those 4 MB required scanning 300 GB of raw event history first!',
    howInternallyWorks: {
      heading: 'Why Broadcast Futures Race Against Upstream Subquery Compute',
      paragraphs: [
        'In Spark SQL, `BroadcastExchangeExec` spawns an asynchronous background `Future` to execute the child DAG computing that small branch and return the built `HashedRelation` back to the Driver.',
        'The Driver calls `ThreadUtils.awaitResult(broadcastFuture, 300.seconds)`. This 300-second countdown INCLUDES all time spent reading S3, filtering rows, and doing intermediate shuffles for the dimension subquery itself — NOT just transferring the final 4 MB!',
        'Meanwhile, `spark.sql.crossJoin.enabled=false` stops accidental joins without `ON` conditions (`df1.join(df2)`) from triggering `BroadcastNestedLoopJoin` Cartesian loops.',
      ],
      bulletSteps: [
        {
          title: 'Timeout Includes Upstream Work',
          detail: 'Any CTE/subquery feeding a Broadcast counts against the single 300s wall-clock timer.',
        },
        {
          title: 'Best Fix: Persist or Materialize Dim',
          detail: 'Running `.localCheckpoint()` or `.cache()` + `.count()` before the join avoids timeout AND speeds retries.',
        },
        {
          title: 'Intentional Cross Joins',
          detail: 'Never flip `crossJoin.enabled=true` globally — use explicit `df1.crossJoin(df2)` where intentional!',
        },
      ],
    },
    beforeCode: {
      title: 'Heavy Subquery Inside Implicit 300s Broadcast Timer',
      code: `cohort = raw_events_300gb.filter("cohort_flag = true").select("user_id").distinct()
orders.join(F.broadcast(cohort), "user_id").write.parquet("out/")
# Boom at 300s while raw_events_300gb is still scanning!`,
      issue: 'Driver broadcast await timer expires at 300 seconds before cohort finishes aggregating.',
    },
    afterCode: {
      title: 'Safe Timeout + Pre-Materialized Dimension',
      code: `spark.conf.set("spark.sql.broadcastTimeout", "600")
cohort = raw_events_300gb.filter("cohort_flag = true").select("user_id").distinct()
orders.join(F.broadcast(cohort), "user_id").write.parquet("out/")`,
      benefit: 'Gives Driver headroom for heavy upstream filters, or combine with upstream caching for sub-minute joins.',
    },
    incidentTimeline: [
      'Healthcare cohort filter scanned 300 GB down to 12 MB taking ~340 seconds on busy shared YARN queues.',
      'Hit hardcoded 300s timeout daily whenever queue contention delayed Stage 0 by even 40 seconds.',
      'Materialized cohort + set `broadcastTimeout=600` -> 100% reliable completion in 5.8 min.',
    ],
    formulaOrRule: 'Default 300s = fine for static lookup tables; set 600s–900s (or materialize) when broadcasting filtered multi-hundred-GB CTEs.',
    commonMistakes: [
      'Raising broadcastTimeout to 3600s when Catalyst actually picked the WRONG huge 20 GB table to broadcast!',
    ],
  },

  'conf-max-partition-bytes': {
    confId: 'conf-max-partition-bytes',
    headline: 'Taming Small Files & Task Scheduling Overhead: maxPartitionBytes + openCostInBytes',
    subheadline:
      'Control how Spark turns cloud object stores (S3/ADLS) into parallel tasks — turning 62,000 tiny reads into 4,100 smooth waves.',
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
      '`maxPartitionBytes` (default 128 MB) caps max uncompressed byte slices packed into ONE Map Read Task.',
      '`openCostInBytes` (default 4 MB) adds virtual cost per file so tiny 500 KB files pack cleanly together into ONE partition task.',
      'At 1 TB+ scale, bumping `maxPartitionBytes` to 256 MB halves task count and slices Driver RPC scheduling lag cleanly!',
    ],
    storyHook:
      'Suppose an upstream Kafka connector dumps 62,000 tiny 2 MB Parquet files into S3 every day. If you configure `openCostInBytes=0` or small split thresholds, Spark launches 62,000 separate Read Tasks! Executors spend 90% of CPU doing TLS/HTTP `HEAD/GET` round-trips against S3 instead of crunching actual columns.',
    howInternallyWorks: {
      heading: 'How FilePartition Bin-Packing Groups & Splits Cloud Files',
      paragraphs: [
        'Before Stage 0 launches, Spark’s `FileSourceScanExec` lists files in S3/ADLS/HDFS and computes `paddedSize = fileBytes + spark.sql.files.openCostInBytes` (default 4 MB).',
        'Spark sorts files largest-first and packs them greedily into `FilePartition` bins up to `maxBytes = max(maxPartitionBytes, totalBytes / defaultParallelism)`. When you have 1 MB files and `openCost=4 MB`, each file consumes `1 + 4 = 5 MB` of virtual bin budget — stuffing ~25 tiny files neatly into ONE 128 MB task (`51` files inside `256 MB`)!',
        'On large 1 TB–10 TB tables composed of healthy 500 MB–1 GB Parquet files, Spark ALSO slices large splittable Parquet row-groups into chunks of `maxPartitionBytes` (`128 MB` or `256 MB`). Using `256 MB` halves total Map tasks (`8,000 -> 4,000`), slashing execution waves (`R = T / (E × C)`)!',
      ],
      bulletSteps: [
        {
          title: 'Tiny Files Packing Formula',
          detail: 'Files per task ≈ `maxPartitionBytes / (avgFileSize + openCostInBytes)`. Larger openCost reduces S3 HTTP thrashing.',
        },
        {
          title: 'Beware Deep Nested JSON/Structs',
          detail: 'Never push `maxPartitionBytes > 128 MB` on complex wide nested Parquet/JSON; 256 MB compressed on disk can bloat > 3 GB in JVM heap!',
        },
      ],
    },
    beforeCode: {
      title: 'Tens of Thousands of Tiny S3 Read Tasks',
      code: `# Reading 62,000 tiny 2 MB Parquet files with conservative splits
spark.conf.set("spark.sql.files.maxPartitionBytes", 64 * 1024 * 1024)
df = spark.read.parquet("s3a://bronze/iot_tiny_files/")`,
      issue: 'Launches ~28,000 read tasks on 200 cores -> 9+ minutes lost purely opening cloud HTTP files & scheduling.',
    },
    afterCode: {
      title: '256 MB Bin-Packing + 8 MB Open Cost',
      code: `spark.conf.set("spark.sql.files.maxPartitionBytes", 256 * 1024 * 1024)
spark.conf.set("spark.sql.files.openCostInBytes", 8 * 1024 * 1024)
df = spark.read.parquet("s3a://bronze/iot_tiny_files/")`,
      benefit: 'Combines ~16 tiny files cleanly per single task -> 4,100 smooth tasks finishing read 3.7x faster!',
    },
    incidentTimeline: [
      'Bronze ingestion job read 62,000 fragmented streaming micro-files on S3 across 200 cores.',
      'Driver task launch delay & S3 GET metadata latency took 9 minutes before transformations even started.',
      'Set maxPartitionBytes=256 MB + openCostInBytes=8 MB -> read stage completed in 2.4 minutes cleanly.',
    ],
    formulaOrRule: 'Standard 1 TB Parquet: 128–256 MB. Wide Nested Arrays/Maps: keep <= 64–128 MB.',
    commonMistakes: [
      'Confusing `.csv.gz` behavior: gzipped files CANNOT be split across tasks regardless of maxPartitionBytes — 1 50 GB `.csv.gz` runs on 1 core!',
    ],
  },

  'conf-parquet-pushdown-dpp': {
    confId: 'conf-parquet-pushdown-dpp',
    headline: 'Reading 95% Less Cloud Data: Parquet Filter Pushdown & Dynamic Partition Pruning (DPP)',
    subheadline:
      'The fastest query optimization isn’t faster CPUs — it’s skipping 1,733 S3 folders completely before reading a single byte.',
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
      'Static Partition Pruning skips folders matching literal `WHERE` predicates (`WHERE dt = "2025-12-01"`).',
      'Parquet Filter Pushdown reads only row-group min/max footer stats and skips entire multi-MB blocks.',
      'Dynamic Partition Pruning (`DPP`) bridges joins — forwarding runtime filtered Dimension keys directly into the Fact table scan!',
      'CRITICAL: Wrapping partition keys in `F.date_format()` or Python UDFs breaks ALL pruning instantly!',
    ],
    storyHook:
      'A BI dashboard joins a 14 TB `sales_fact` table (partitioned daily across 5 years = 1,825 S3 folders) against `dim_date WHERE fiscal_quarter = "Q4_2025"`. Even though only 92 folders belong to Q4, legacy Spark couldn’t know WHICH dates match `Q4_2025` at parse time — so it brute-force scanned all 14 terabytes!',
    howInternallyWorks: {
      heading: 'How Parquet Row-Group Footers & DPP Join Injection Skip 95% I/O',
      paragraphs: [
        'Inside `.parquet` files, data lives in Columnar Row Groups (~128 MB chunks) accompanied by footer metadata recording exact `min` and `max` values for each column. When `spark.sql.parquet.filterPushdown=true` + `enableVectorizedReader=true` are active, Executors check the footer first: if `WHERE amount > 5000` hits a Row Group with `max(amount) = 240`, Spark skips the entire block seamlessly!',
        'Meanwhile, for Star Schema joins (`fact.join(dim_filtered, "date_key")`), **Dynamic Partition Pruning (DPP)** runs the small `dim_date` broadcast branch FIRST, gathers the matching `date_key` values (`[2025-10-01 .. 2025-12-31]`), and injects a live `DynamicPruningExpression` right inside `fact`’s FileScan before a single Fact partition folder is even listed!',
      ],
      bulletSteps: [
        {
          title: 'What Must Stay Clean for DPP to Fire',
          detail: 'Fact table MUST be partitioned by join key, join must be Inner/Left-Semi on Dim broadcast side, and DPP=true.',
        },
        {
          title: 'How Engineers Accidentally Break It',
          detail: '`df.filter(F.year("dt") == 2025)` hides `dt` inside a black-box expression — write `F.col("dt").between("2025-01-01", "2025-12-31")` instead!',
        },
      ],
    },
    beforeCode: {
      title: 'Pruning Killed by Expression Wrapping / DPP Off',
      code: `# Wrapping partition col in substr/udf OR disabling DPP forces full 14 TB scan!
sales_fact.filter(F.substring("dt", 1, 7) == "2025-10")`,
      issue: 'Catalyst cannot push substring() down to S3 partition folders -> scans all 1,825 daily directories (22 min).',
    },
    afterCode: {
      title: 'Clean SARGable Filter + Dynamic Partition Pruning Enabled',
      code: `spark.conf.set("spark.sql.parquet.filterPushdown", "true")
spark.conf.set("spark.sql.optimizer.dynamicPartitionPruning.enabled", "true")
sales_fact.join(dim_date.filter("quarter = 'Q4_2025'"), "dt")  # Skips 95% S3 paths!`,
      benefit: 'Scans ONLY 92 matching folders -> 95% cloud I/O cut, finishes in 1.8 min!',
    },
    incidentTimeline: [
      'Retail BI reporting joined 14 TB 5-year sales fact table with filtered fiscal quarter dimension.',
      'Spark UI SQL tab revealed Scan parquet reading 1,825 partitions instead of 92.',
      'Removed `date_format` expression cast + enabled DPP -> read only 92 partitions -> 22 min dropped cleanly to 1.8 min.',
    ],
    formulaOrRule: 'Always write SARGable predicates (`col >= lit AND col < lit`) directly on bare partition & Z-Order columns.',
    commonMistakes: [
      'Wrapping date columns in `F.to_date()` or `F.substring()` inside `.filter()`.',
      'Enabling `spark.sql.parquet.mergeSchema=true` globally when schemas match — forces Driver to read footers of EVERY file!',
    ],
  },

  'conf-delta-optimize-write': {
    confId: 'conf-delta-optimize-write',
    headline: 'Stopping Small-File Pollution at Write Time: Delta optimizeWrite & maxRecordsPerFile',
    subheadline:
      'How an innocuous daily append with 500 shuffle partitions creates 25,000 tiny 200 KB files every single night — and how to prevent it.',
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
      'Writing `P` Spark partitions into `K` `partitionBy` output folders multiplies file output up to `P × K` tiny files!',
      'Enabling `optimizeWrite` (Databricks Delta) performs a quick adaptive bin-pack before committing cloud files, outputting clean `128–512 MB` files.',
      'On open-source Apache Spark / Iceberg / Parquet, combine `.repartition(K, "part_col")` or `maxRecordsPerFile` + scheduled compaction.',
    ],
    storyHook:
      'Why do analytics teams end up running expensive weekend compaction jobs just to survive Monday dashboards? Because of silent **file multiplication**: if 500 active reducer tasks each contain rows across 50 country folders when `.partitionBy("country")` fires, EVERY reducer writes 50 tiny 200 KB files = **25,000 files per run**!',
    howInternallyWorks: {
      heading: 'How Pre-Commit Bin-Packing Tames the `P × K` Explosion',
      paragraphs: [
        'Without coordination, a Spark `DataFrameWriter.partitionBy("country")` task opens up to `K` parallel output streams — one per unique partition key appearing in that task’s memory slice!',
        'On Databricks Delta Lake, setting `spark.databricks.delta.optimizeWrite.enabled=true` injects a lightweight adaptive shuffle step RIGHT BEFORE writing object storage (`OptimizeWriteExchange`) — routing identical folder keys together so each partition folder receives **1–2 consolidated ~128 MB–1 GB files** instead of 500 tiny shards!',
        'In open-source Spark Parquet/Iceberg environments, setting `spark.sql.files.maxRecordsPerFile` guards individual massive files from bloating past memory, while `.repartition("country")` (or AQE rebalance) aligns tasks cleanly to output folders.',
      ],
      bulletSteps: [
        {
          title: 'Worst-Case File Formula',
          detail: 'Unaligned Partitioned Write = `ActiveTasks × UniquePartitionFolderKeys` tiny files!',
        },
        {
          title: 'Delta `optimizeWrite` Advantage',
          detail: 'Zero manual `.repartition()` guesswork — writes 128 MB+ clean target files on the fly.',
        },
      ],
    },
    beforeCode: {
      title: '500 Reducers × 50 Folders = 25,000 Tiny Files/Run',
      code: `# Each of 500 reducers splits output into 50 country folders!
events.write.partitionBy("country").format("delta").mode("append").save("s3://lake/iot/")`,
      issue: 'Generates 192,000 fragmented tiny files/day -> BI dashboard queries timeout scanning storage metadata.',
    },
    afterCode: {
      title: 'Delta optimizeWrite + autoCompact (or Open Repartition)',
      code: `spark.conf.set("spark.databricks.delta.optimizeWrite.enabled", "true")
spark.conf.set("spark.databricks.delta.autoCompact.enabled", "true")
spark.conf.set("spark.sql.files.maxRecordsPerFile", "5000000")
events.write.partitionBy("country").format("delta").mode("append").save("s3://lake/iot/")`,
      benefit: 'Bin-packs rows intelligently into ~380 clean 128 MB–512 MB files/day -> 10x faster BI query reads.',
    },
    incidentTimeline: [
      'Global IoT ingestion appended hourly across 50 country folders producing 192,000 tiny files every 24h.',
      'Downstream Tableau & Spark SQL metadata listing took 8 minutes before reading 1 byte.',
      'Enabled Delta `optimizeWrite` + `autoCompact` -> consolidated cleanly into ~380 files/day, speeding dashboards 10x.',
    ],
    formulaOrRule: 'Keep cloud table files roughly 128 MB – 1 GB each; never create `>1,000` sub-10 MB files in an active folder.',
    commonMistakes: [
      'Calling `.coalesce(1)` before `.partitionBy()` expecting clean files — it bottlenecks ALL data through 1 CPU core!',
    ],
  },

  'conf-dynamic-allocation': {
    confId: 'conf-dynamic-allocation',
    headline: 'Cloud Autoscaling Without Crashing Shuffles: dynamicAllocation + shuffleTracking on Kubernetes',
    subheadline:
      'Cut cloud cluster bills by 58% automatically — without letting Kubernetes delete Executors that still hold active shuffle blocks.',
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
      '`dynamicAllocation.enabled=true` scales executors UP when tasks queue in `pending`, and DOWN during idle/notebook thinking gaps.',
      'Traditional YARN relied on an External Shuffle Service daemon running on NodeManagers.',
      'On Kubernetes (EKS/GKE/AKS), there is NO External Shuffle Service! You MUST set `spark.dynamicAllocation.shuffleTracking.enabled=true` — otherwise Spark drops shuffle files or refuses to scale!',
    ],
    storyHook:
      'Your Platform team moves Spark onto Kubernetes (`EKS`) and enables `spark.dynamicAllocation.enabled=true` to save money on interactive notebooks. Suddenly, two bad things happen: either idle clusters refuse to scale down at all (costing $40k+/month), OR forced pod evictions kill Executors holding live Stage 1 shuffle files and crash downstream joins!',
    howInternallyWorks: {
      heading: 'External Shuffle Service (YARN) vs Shuffle Tracking (Kubernetes)',
      paragraphs: [
        'In Spark, intermediate shuffle `.data` files live on the local disk of whichever Executor ran Stage 0 Map tasks. If YARN/K8s terminates that Executor BEFORE Stage 1 Reducers finish reading its files, Stage 1 fails with `FetchFailedException`!',
        'On **Hadoop YARN**, an external background daemon (`spark.shuffle.service.enabled=true`) manages local disks separately, letting Spark safely destroy idle Executor JVMs immediately.',
        'On **Kubernetes**, Pods own ephemeral disks — when a Pod terminates, its local disk vanishes instantly! Enabling `spark.dynamicAllocation.shuffleTracking.enabled=true` (introduced in Spark 3.0+) lets the Driver maintain a live registry tracking exactly which Executors still store unconsumed shuffle blocks (`pinned`), scaling down ONLY idle Executors with zero active shuffle state!',
      ],
      bulletSteps: [
        {
          title: 'Scale-Up Trigger (`schedulerBacklogTimeout`)',
          detail: 'Default 1s: if tasks wait pending >1s, Cluster Manager requests `1 -> 2 -> 4 -> 8...` new Executors exponentially.',
        },
        {
          title: 'Scale-Down Protection (`shuffleTracking`)',
          detail: 'Keeps executors holding live Stage N shuffle outputs alive until Stage N+1 consumes them, then tears them down cleanly.',
        },
      ],
    },
    beforeCode: {
      title: 'Static 60-Executor Cluster Sitting 90% Idle Between Cells',
      code: `spark-submit \\
  --master k8s://https://eks-cluster \\
  --num-executors 60 \\
  # Either wastes $42k/mo idle OR fails K8s shuffle without shuffleTracking!`,
      issue: 'Pays peak 60-executor cluster bill continuously even while waiting on notebook interaction or small write steps.',
    },
    afterCode: {
      title: 'Kubernetes-Safe Dynamic Autoscaling + Shuffle Tracking',
      code: `spark-submit \\
  --conf spark.dynamicAllocation.enabled=true \\
  --conf spark.dynamicAllocation.shuffleTracking.enabled=true \\
  --conf spark.dynamicAllocation.minExecutors=2 \\
  --conf spark.dynamicAllocation.maxExecutors=80 \\
  --conf spark.dynamicAllocation.executorIdleTimeout=60s`,
      benefit: 'Bursts to 80 executors for heavy shuffles, shrinks cleanly back to 2 executors between cells -> 58% cost drop.',
    },
    incidentTimeline: [
      'Shared Data Science platform on AWS EKS kept 60 executors running per notebook idle 92% of the day ($42k/mo).',
      'Enabled `dynamicAllocation.enabled=true` paired cleanly with `shuffleTracking.enabled=true` (min=2, max=80).',
      'Compute spend dropped 58% ($17.6k/mo) with zero lost shuffle blocks across interactive notebooks.',
    ],
    formulaOrRule: 'YARN: dynamicAllocation + shuffle.service.enabled=true. Kubernetes: dynamicAllocation + shuffleTracking.enabled=true.',
    commonMistakes: [
      'Setting `minExecutors=0` on scheduled batch jobs — forces cold-start pod provisioning penalties before even tiny queries start!',
      'Using `.cache()` and expecting dynamicAllocation to scale down immediately — cached blocks pin executors until unpersisted or `cachedExecutorIdleTimeout` expires.',
    ],
  },

  'conf-kryo-serializer': {
    confId: 'conf-kryo-serializer',
    headline: '5x–10x Faster Network & Cache Transfers: When KryoSerializer Matters (and When Tungsten Ignores It)',
    subheadline:
      'Cut GraphX, MLlib, and RDD cache footprints from 310 GB down to 78 GB — plus why DataFrame SQL uses Tungsten encoders instead.',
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
      'Default `JavaSerializer` embeds verbose full class metadata into every serialized object (slow + huge RAM).',
      '`KryoSerializer` is 5x–10x faster and far smaller for custom Scala/Java RDDs, GraphX/GraphFrames, MLlib vectors, and large Broadcast variables.',
      'Crucial insight: DataFrame SQL queries already use Spark’s internal binary **Tungsten `UnsafeRow`** format and bypass Java/Kryo completely!',
    ],
    storyHook:
      'A senior engineer tries to run PageRank across 200 million social graph edges using GraphX/RDDs, caches the edge triplets, and watches cache footprint mushroom to **310 GB RAM** while burning 60% CPU inside Java serialization! Flipping one single line (`KryoSerializer`) collapses RAM consumption cleanly by 4x down to **78 GB**.',
    howInternallyWorks: {
      heading: 'ObjectOutputStream Bloat vs Kryo Byte Encoding vs Tungsten SQL',
      paragraphs: [
        'Java’s built-in `ObjectOutputStream` is meant for backward-compatible RPC flexibility, so it repeatedly writes class names, inheritance metadata, and reflection tags across network streams and `.persist(MEMORY_ONLY_SER)` blocks.',
        '`org.apache.spark.serializer.KryoSerializer` replaces that with compact variable-length numeric field IDs (`kryo.classesToRegister` skips even the class header string!), cutting serialized shuffle bytes on custom classes dramatically.',
        'At the same time, knowing **when Kryo does NOT run** proves true Spark mastery: pure DataFrame/SQL pipelines convert rows into fixed-offset `UnsafeRow` arrays via Catalyst CodeGen directly off-heap, never touching `JavaSerializer` or `KryoSerializer` at all except when shipping Driver closures or ML models.',
      ],
      bulletSteps: [
        {
          title: 'Where Kryo Shines',
          detail: 'GraphX/Pregel graphs, custom RDD objects, MLlib SparseVectors, huge custom Broadcast structures.',
        },
        {
          title: 'Buffer Ceiling Fix',
          detail: 'Always pair Kryo with `spark.kryoserializer.buffer.max=512m` so massive ML objects don’t hit the default 64 MB buffer crash!',
        },
      ],
    },
    beforeCode: {
      title: 'Default Slow JavaSerializer Bloating RDD/Graph Memory',
      code: `# Uses heavy Java ObjectOutputStream + default 64m Kryo buffer
spark-submit graph_affinity_job.py`,
      issue: 'Edge/Vector serialization balloons to 310 GB RAM -> spills aggressively and finishes in 45 min.',
    },
    afterCode: {
      title: 'KryoSerializer + 512m Max Buffer Headroom',
      code: `spark-submit \\
  --conf spark.serializer=org.apache.spark.serializer.KryoSerializer \\
  --conf spark.kryoserializer.buffer.max=512m \\
  graph_affinity_job.py`,
      benefit: 'Drops graph/model cache footprint 4x (310 GB -> 78 GB) and finishes 3.2x faster cleanly.',
    },
    incidentTimeline: [
      'Graph recommendation pipeline caching 200M edges bloated to 310 GB RAM and spilled continually on GraphX iterations.',
      'Switched cluster serializer to Kryo + 512m max buffer limit.',
      'Memory footprint collapsed to 78 GB RAM and runtime fell from 45 min to 14 min.',
    ],
    formulaOrRule: 'Add Kryo + buffer.max=512m safely in `spark-defaults.conf` for every GraphX/ML/RDD-touching cluster.',
    commonMistakes: [
      'Turning on Kryo for a pure PySpark SQL DataFrame pipeline and expecting a 10x speedup (SQL already bypasses Java/Kryo via Tungsten UnsafeRow!).',
      'Hitting `KryoException: Buffer overflow` by leaving `kryoserializer.buffer.max` at default `64m` when serializing large ML objects.',
    ],
  },

  'conf-arrow-ipc': {
    confId: 'conf-arrow-ipc',
    headline: '14x Faster PySpark Python Execution: Deep-Diving Apache Arrow IPC (arrow.pyspark.enabled)',
    subheadline:
      'Why Pickle serialization bottlenecks @udf and .toPandas() — and how columnar Arrow memory swaps bridge JVM Spark and NumPy/Pandas effortlessly.',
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
      'Standard Python `@udf` forces the JVM to convert every single binary row into Pickle bytes, pipe it over stdin/socket to Python, run Python, and Pickle it back!',
      'Setting `spark.sql.execution.arrow.pyspark.enabled=true` transfers columnar batches cleanly into **Pandas Series / NumPy / PyArrow** vectors (`@pandas_udf`, `.toPandas()`).',
      'Always keep `maxRecordsPerBatch` sensible (`10,000` default) and bump `memoryOverhead` (25–30%) so Arrow native buffers never hit Exit 137.',
    ],
    storyHook:
      'Data Scientists write a tiny 5-line PySpark `@udf` using `nltk` or `scipy` to clean 40 million product reviews, expecting Spark’s cluster to crush it in seconds. Instead, it stalls for **44 minutes** while CPU graphs sit weirdly uneven. Why? Spark wasn’t even crunching reviews — it spent 90% of CPU time encoding and decoding **40 million individual cloudpickle strings** back and forth across the JVM-Python process bridge!',
    howInternallyWorks: {
      heading: 'Row-by-Row Pickle Pipe vs Zero-Copy Columnar Apache Arrow',
      paragraphs: [
        'Because Python cannot read Spark’s off-heap `UnsafeRow` memory directly inside the JVM process, PySpark uses a local pipe/socket bridge to forked `pyspark.daemon` processes.',
        'Without Apache Arrow, every single row must be converted to a Python-readable tuple via Java-Python pickle serialization, parsed row-by-row in Python loops, and re-serialized back into Java objects.',
        'With **Apache Arrow** (`arrow.pyspark.enabled=true`), Spark packages `10,000` rows at a time (`spark.sql.execution.arrow.maxRecordsPerBatch`) into an aligned **columnar Arrow memory layout**, hands the whole column vector to Python in one IPC shot, lets C-accelerated NumPy/Pandas process all 10,000 rows vectorized simultaneously, and streams Arrow bytes straight back!',
      ],
      bulletSteps: [
        {
          title: 'First Priority: Pure SQL Built-Ins',
          detail: 'Always use built-in `F.*` functions first (`F.regexp_replace`, `F.when`, `F.lower`) — ZERO Python IPC at all!',
        },
        {
          title: 'Second Priority: `@pandas_udf` + Arrow',
          detail: 'When Python-only ML/SciPy logic is unavoidable, Arrow cuts IPC cost 10x–100x cleanly.',
        },
      ],
    },
    beforeCode: {
      title: 'Slow Row-by-Row Pickle @udf (44 Min Bottle-Neck)',
      code: `@F.udf("double")
def score_text(text):  # Executes 40,000,000 separate Pickle round-trips!
    return run_model(text)`,
      issue: 'Serializes one row at a time via Python Pickle -> 44 minutes burning pure serialization CPU.',
    },
    afterCode: {
      title: 'Arrow IPC + Vectorized @pandas_udf (3.2 Min!)',
      code: `spark.conf.set("spark.sql.execution.arrow.pyspark.enabled", "true")
spark.conf.set("spark.sql.execution.arrow.maxRecordsPerBatch", "10000")

@F.pandas_udf("double")
def score_text_vec(texts: pd.Series) -> pd.Series:
    return run_vectorized_model(texts)`,
      benefit: 'Swaps 10k-row columnar NumPy/Arrow vectors per IPC batch -> 13.7x faster execution (3.2 min)!',
    },
    incidentTimeline: [
      'NLP scoring across 40M product reviews ran 44 minutes using row-level `@udf` on 20 executors.',
      'Enabled Apache Arrow (`arrow.pyspark.enabled=true`), bumped `memoryOverhead=6g`, and switched to `@pandas_udf`.',
      'Job completed in 3.2 minutes (13.7x speedup) with zero Python IPC timeouts.',
    ],
    formulaOrRule: 'Speed Order: Native Spark SQL (`F.*`) > MapInPandas / `@pandas_udf` + Arrow > Legacy Row `@udf` (avoid!).',
    commonMistakes: [
      'Enabling `arrow.pyspark.enabled=true` and expecting old `@udf` decorators to magically vectorize — you MUST rewrite `@udf` to `@pandas_udf` / `mapInPandas()`!',
      'Setting `maxRecordsPerBatch=1000000` on string/array columns -> causes massive off-heap Arrow allocation -> OOMKill Exit 137.',
    ],
  },

  'conf-speculation': {
    confId: 'conf-speculation',
    headline: 'Bypassing Sick Cloud Nodes Automatically: When spark.speculation Rescues Jobs (and When It Corrupts Data)',
    subheadline:
      'Understand hardware stragglers vs data skew — and why speculative execution is dangerous on non-idempotent external databases.',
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
      '`spark.speculation=true` monitors running tasks; once `quantile` (e.g. 90%) finish and one remaining task runs > `multiplier` (e.g. 1.5x median) longer, Spark launches a race duplicate on ANOTHER executor!',
      'Whichever copy finishes first wins; Spark sends `TaskKilled` to the slow twin!',
      'CRITICAL DISTINCTION: Speculation cures **slow hardware/noisy VMs** — NOT **data skew** (a skewed partition runs slowly on BOTH hosts!).',
      'NEVER enable speculation on non-idempotent sinks like raw `append` JDBC inserts or external REST API calls.',
    ],
    storyHook:
      'Every large cluster occasionally hits a bad physical disk, noisy hypervisor neighbor, or degraded rack switch. Three hundred ninety-nine tasks finish cleanly in 20 seconds... while Task #88 crawls on a dying NVMe drive for 40 minutes — blocking all 400 cores from proceeding to Stage 2. Speculation treats that dying VM exactly like a race: it quietly clones Task #88 onto a healthy host and takes whichever finishes first.',
    howInternallyWorks: {
      heading: 'How Spark Speculation Races Tasks Safely Inside Staging Commits',
      paragraphs: [
        'Every `spark.speculation.interval` (default 100 ms), Spark’s `TaskSchedulerImpl` inspects active TaskSets. Once `speculation.quantile` (default `0.75`, safer `0.90`) of tasks complete cleanly, Spark computes the median duration `M`.',
        'If Task #88 has been running longer than `max(speculation.minTaskRuntime, M × speculation.multiplier)` (default multiplier `1.5`), Spark schedules a **speculative copy** on a completely different Executor host.',
        'Because Parquet, ORC, and Delta outputs use Spark’s `OutputCommitter` staging protocol (`_temporary` attempt folders promoted atomically ONLY for the winning `attemptId`), the losing task’s temp writes get discarded cleanly with zero duplicate rows! HOWEVER, custom `foreachPartition` JDBC/API code has no Spark commit coordinator — both attempts could write duplicate records!',
      ],
      bulletSteps: [
        {
          title: 'Fixes Hardware Stragglers ONLY',
          detail: 'Look at Spark UI Task Input Size: if Task #88 has normal bytes (128 MB) yet 20x slower time -> bad VM -> speculation shines!',
        },
        {
          title: 'Useless on Data Skew',
          detail: 'If Task #88 has 50 GB while median has 128 MB, a clone on another node ALSO gets 50 GB and stays slow — wasting double CPU!',
        },
      ],
    },
    beforeCode: {
      title: 'Default speculation=false Held Hostage by 1 Bad Host',
      code: `# Task #88 reads normal 128 MB on degraded NVMe disk -> hangs 40 minutes!
spark-submit --master yarn nightly_compaction.py`,
      issue: 'One unhealthy host stalls 400 cluster cores waiting at stage barrier -> misses 6 AM SLA weekly.',
    },
    afterCode: {
      title: 'Speculation Tuned Safely for Parquet/Delta Lakehouse Jobs',
      code: `spark-submit \\
  --conf spark.speculation=true \\
  --conf spark.speculation.multiplier=1.5 \\
  --conf spark.speculation.quantile=0.9 \\
  nightly_compaction.py`,
      benefit: 'Races lagging tasks cleanly onto healthy nodes inside <30s; OutputCommitter ensures zero duplicate files.',
    },
    incidentTimeline: [
      '120-node bare-metal lakehouse compaction randomly missed morning SLAs by 40 min due to aging disk I/O stalls.',
      'Verified Spark UI Task Input distribution was flat (no data skew!), proving pure node degradation.',
      'Enabled `speculation=true` (`multiplier=1.5`, `quantile=0.9`) -> slow tasks healed automatically in <30 seconds.',
    ],
    formulaOrRule: 'Turn ON for Spot/Cloud Parquet/Delta batch read-transform stages; Keep OFF for JDBC/REST non-idempotent sinks & skewed stages.',
    commonMistakes: [
      'Enabling speculation with `speculation.quantile=0.5` on skewed workloads — spawns redundant duplicate copies of half the stage wasting massive cluster RAM!',
    ],
  },
};
