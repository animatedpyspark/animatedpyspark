export type SparkConfCategoryId =
  | 'executor-compute'
  | 'memory-jvm'
  | 'shuffle-parallelism'
  | 'aqe-skew'
  | 'joins-broadcast'
  | 'files-parquet-delta'
  | 'networking-scheduling'
  | 'stability-serialization';

export type ConfMutability = 'Static (Set Before JVM Boot)' | 'Runtime (spark.conf.set Allowed)';

export interface SparkConfEntry {
  id: string;
  key: string;
  category: SparkConfCategoryId;
  categoryLabel: string;
  mutability: ConfMutability;
  defaultVal: string;
  recommended: string;
  whyImportant: string;
  useCase: string;
  problemStatement: string;
  solution: string;
  realWorldScenario: {
    title: string;
    beforeMetrics: string;
    afterMetrics: string;
    howItHelped: string;
  };
  snippet: string;
  gotcha: string;
  linkedTopicId: string;
}

export interface SparkConfCategoryMeta {
  id: SparkConfCategoryId;
  title: string;
  subtitle: string;
  accent: 'emerald' | 'sky' | 'amber' | 'indigo' | 'violet' | 'teal' | 'rose';
}

export interface SparkConfPrecedenceRule {
  rank: number;
  method: string;
  example: string;
  scope: string;
  note: string;
}

export interface SparkConfBundle {
  id: string;
  title: string;
  badge: string;
  whenToUse: string;
  code: string;
}

export const CONF_PRECEDENCE_RULES: SparkConfPrecedenceRule[] = [
  {
    rank: 1,
    method: 'SparkConf.set() / SparkSession.builder.config() (Highest Priority)',
    example: 'SparkSession.builder.config("spark.sql.shuffle.partitions", "800").getOrCreate()',
    scope: 'Code-level SparkConf settings & runtime spark.conf.set() overrides',
    note: 'Highest precedence in Apache Spark: overrides --conf flags and defaults. Exception: JVM-boot keys like spark.driver.memory in client mode cannot apply here because the Driver JVM already started!',
  },
  {
    rank: 2,
    method: 'spark-submit --conf / -c & --properties-file Flags',
    example: 'spark-submit --executor-cores 5 --conf spark.executor.memory=20g job.py',
    scope: 'Deploy-time flags & container launch parameters',
    note: 'Overrides spark-defaults.conf and is required for deploy keys before JVMs launch. Gotcha: passing --properties-file disables conf/spark-defaults.conf unless you also pass --load-spark-defaults.',
  },
  {
    rank: 3,
    method: 'conf/spark-defaults.conf (Cluster Baseline Defaults)',
    example: 'spark.serializer org.apache.spark.serializer.KryoSerializer',
    scope: 'Lowest-priority workspace/cluster fallback file',
    note: 'Platform teams set org-wide baselines here (EventLog paths, Kryo, S3A timeouts). Spark UI Environment tab (:4040) lists only keys set by these 3 layers; omitted keys use Spark defaults.',
  },
];

export const CONF_CATEGORIES: SparkConfCategoryMeta[] = [
  {
    id: 'executor-compute',
    title: 'Executor & Compute Sizing',
    subtitle: 'CPU cores per executor, instance count, and off-heap Python/Netty overhead',
    accent: 'emerald',
  },
  {
    id: 'memory-jvm',
    title: 'Unified Memory & JVM',
    subtitle: 'Execution vs storage fractions, <32 GB Compressed Oops, and G1GC tuning',
    accent: 'indigo',
  },
  {
    id: 'shuffle-parallelism',
    title: 'Shuffle & Parallelism',
    subtitle: 'Partition counts, in-flight Netty limits, and External Shuffle stability',
    accent: 'amber',
  },
  {
    id: 'aqe-skew',
    title: 'Adaptive Query Execution (AQE)',
    subtitle: 'Live partition coalescing, automatic skew splitting, and runtime strategy flips',
    accent: 'sky',
  },
  {
    id: 'joins-broadcast',
    title: 'Joins & Broadcast Thresholds',
    subtitle: 'Map-side hash broadcasts vs SortMergeJoin, timeouts, and cross-join safety',
    accent: 'violet',
  },
  {
    id: 'files-parquet-delta',
    title: 'Files, Parquet & Delta I/O',
    subtitle: 'Input split sizing, tiny-file merging, predicate pushdown, and Optimize Write',
    accent: 'teal',
  },
  {
    id: 'networking-scheduling',
    title: 'Networking, Scheduling & Spark Connect',
    subtitle: 'Heartbeats, RPC caps, Spot decommissioning, task exclusion, and gRPC Connect tuning',
    accent: 'sky',
  },
  {
    id: 'stability-serialization',
    title: 'Python Workers, UI Logs & Serialization',
    subtitle: 'Autoscaling, Python worker RAM, EventLog History, Kryo, Arrow IPC, and speculation',
    accent: 'rose',
  },
];

export const SPARK_CONF_ENTRIES: SparkConfEntry[] = [
  // 1. EXECUTOR & COMPUTE
  {
    id: 'conf-executor-cores',
    key: 'spark.executor.cores',
    category: 'executor-compute',
    categoryLabel: 'Executor & Compute Sizing',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: '1 (YARN) / All cores (Standalone)',
    recommended: '4 – 5 cores per Executor',
    whyImportant:
      'Controls how many parallel tasks share one JVM process and one Unified Memory pool. Too few (1 core) wastes JVM/Broadcast memory replicas; too many (>8 cores) stalls HDFS/S3 I/O and triggers multi-second Stop-The-World GC pauses.',
    useCase:
      'Sizing worker containers on Kubernetes, YARN, EMR, or Databricks for any batch or streaming ETL pipeline.',
    problemStatement:
      'Deploying 16-core "fat executors" (spark.executor.cores=16) causes 16 tasks to contend for the same JVM garbage collector and saturates single-container cloud network NIC throughput.',
    solution:
      'Lock spark.executor.cores to 4 or 5 so tasks saturate cloud storage I/O without thrashing GC or crossing 32 GB Compressed Oops heap bounds.',
    realWorldScenario: {
      title: 'Clickstream Nightly Aggregation (1.8 TB Daily)',
      beforeMetrics: '10 fat executors × 16 cores (110 GB RAM) -> 48 min runtime + 18% GC pause overhead',
      afterMetrics: '32 balanced executors × 5 cores (24 GB heap) -> 19 min runtime (<2% GC time)',
      howItHelped:
        'Shrinking from 16 cores/JVM to 5 cores/JVM kept every executor under 32 GB Compressed Oops and eliminated multi-thread GC lock contention during sort-merge joins.',
    },
    snippet: `spark-submit --executor-cores 5 --executor-memory 20g --conf spark.executor.memoryOverhead=4g job.py`,
    gotcha:
      'Must be passed via spark-submit CLI or cluster config before cluster startup; calling spark.conf.set() inside notebook code is ignored for executor boot specs.',
    linkedTopicId: 'cluster-anatomy',
  },
  {
    id: 'conf-executor-overhead',
    key: 'spark.executor.memoryOverhead',
    category: 'executor-compute',
    categoryLabel: 'Executor & Compute Sizing',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'max(384 MB, 10% of executor.memory)',
    recommended: '20% – 30% of executor.memory (higher for PySpark UDF / Arrow)',
    whyImportant:
      'Kubernetes and YARN kill the entire container instantly with SIGKILL Exit Code 137 the millisecond total Pod RAM exceeds (heap + memoryOverhead). Native C++ libraries, Netty shuffle buffers, RocksDB state stores, and forked Python workers live INSIDE overhead—not JVM heap!',
    useCase:
      'Running PySpark @udf / @pandas_udf, NLP/XGBoost models, heavy Netty shuffles, or Structured Streaming with RocksDB.',
    problemStatement:
      'Spark UI shows zero JVM OutOfMemoryError and plenty of free heap, yet Executors randomly vanish mid-stage with "Container killed on request. Exit code is 137".',
    solution:
      'Reserve generous non-JVM headroom by raising spark.executor.memoryOverhead (e.g., 4g–8g alongside 20g heap) while slightly lowering heap if container RAM is fixed.',
    realWorldScenario: {
      title: 'PySpark Fraud Feature Scoring Job (Pandas UDF + Arrow)',
      beforeMetrics: '24 GB heap + default 2.4 GB overhead -> Frequent Exit 137 YARN/K8s OOMKills at stage 4',
      afterMetrics: '20 GB heap + 6 GB memoryOverhead -> 0 OOMKills across 90 consecutive daily SLA runs',
      howItHelped:
        'Each executor forked 4 Python processes holding Arrow record batches and scikit-learn weights (~4.2 GB native OS RAM). Default 10% overhead starved OS memory; 6 GB fixed Exit 137 permanently.',
    },
    snippet: `--conf spark.executor.memory=20g --conf spark.executor.memoryOverhead=6g`,
    gotcha:
      'Adding memoryOverhead increases total container request size—verify (executor.memory + memoryOverhead) still fits comfortably inside the underlying VM node RAM!',
    linkedTopicId: 'cluster-anatomy',
  },
  {
    id: 'conf-driver-memory',
    key: 'spark.driver.memory / spark.driver.maxResultSize',
    category: 'executor-compute',
    categoryLabel: 'Executor & Compute Sizing',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: '1g driver / 1g maxResultSize',
    recommended: '8g–16g driver · 2g–4g maxResultSize',
    whyImportant:
      'The Driver holds Catalyst AST plans, Delta transaction logs, broadcast hash tables before TorrentBroadcast, and returned results. Default 1 GB Driver RAM crashes easily on wide Star Schemas or large .toPandas() / broadcast prep.',
    useCase:
      'Wide SQL queries with 200+ columns, multiple broadcast joins, Unity Catalog / Delta metadata scans, or MLlib hyperparameter tuning.',
    problemStatement:
      'Jobs fail BEFORE Stage 0 even runs with Driver OutOfMemoryError or "Total size of serialized results is bigger than spark.driver.maxResultSize (1024 MB)".',
    solution:
      'Provision 8g–16g Driver heap for production ETL and set maxResultSize=4g as a protective circuit-breaker (still avoid .collect() on multi-GB tables!).',
    realWorldScenario: {
      title: 'Retail Pricing Engine With 4 Concurrent Broadcast Tables',
      beforeMetrics: 'Default 1g driver / 1g maxResultSize -> Crashed compiling 400-column join plan + 150 MB dim collect',
      afterMetrics: '12g driver / 4g maxResultSize -> Plan compiled in 1.4s and broadcasts succeeded consistently',
      howItHelped:
        'Driver needed ~3.2 GB headroom just to build HashedRelations for multiple 100 MB broadcast tables and parse 50k Delta Parquet file footers.',
    },
    snippet: `spark-submit --driver-memory 12g --conf spark.driver.maxResultSize=4g job.py`,
    gotcha:
      'Never set maxResultSize=0 (unlimited)—keeping a 2g–4g safety cap catches accidental .collect() bugs before they take down shared clusters or gateways.',
    linkedTopicId: 'cluster-anatomy',
  },

  // 2. MEMORY & JVM
  {
    id: 'conf-memory-fraction',
    key: 'spark.memory.fraction / spark.memory.storageFraction',
    category: 'memory-jvm',
    categoryLabel: 'Unified Memory & JVM',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: '0.6 (Unified) / 0.5 (Storage Floor)',
    recommended: 'Keep 0.6 / 0.5 default (or storageFraction=0.3 if zero caching)',
    whyImportant:
      'Spark allocates 60% of usable JVM heap into ONE Unified Memory Pool shared dynamically by Execution (shuffles, joins, sorts) and Storage (.cache()). Execution ALWAYS takes eviction priority when cached blocks exceed Storage Floor (50% of Unified).',
    useCase:
      'Understanding disk spill behavior or reclaiming extra shuffle buffer RAM in pipelines that never call .cache().',
    problemStatement:
      'A pipeline caches 3 huge intermediate DataFrames via .persist(MEMORY_ONLY), leaving shuffles starved and forcing multi-GB ExternalAppendOnlyMap disk spills.',
    solution:
      'Lower storageFraction (e.g. 0.3) if relying minimally on caching, OR use MEMORY_AND_DISK and only cache DataFrames reused 2+ times.',
    realWorldScenario: {
      title: 'Credit Risk Feature Engineering (6-Stage Join Pipeline)',
      beforeMetrics: 'Over-cached raw tables + default 0.5 floor -> 85 GB shuffle spill to slow EBS disks (38 min)',
      afterMetrics: 'Unpersisted single-use DFs + storageFraction=0.3 -> Spill dropped from 85 GB to 0 B (11 min)',
      howItHelped:
        'Lowering the protected storage floor let shuffle sort/hash maps use the full Unified RAM pool instead of spilling early to disk.',
    },
    snippet: `--conf spark.memory.fraction=0.65 --conf spark.memory.storageFraction=0.3`,
    gotcha:
      'Keep executor.memory <= 29–31 GB! Above 32 GB, JVM switches from 32-bit Compressed Oops pointers to 64-bit pointers, wasting ~20% RAM on pointer bloat.',
    linkedTopicId: 'memory-spill',
  },
  {
    id: 'conf-g1gc-oops',
    key: 'spark.executor.extraJavaOptions (-XX:+UseG1GC)',
    category: 'memory-jvm',
    categoryLabel: 'Unified Memory & JVM',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'ParallelGC on older JDK8 setups',
    recommended: '-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35',
    whyImportant:
      'Long Stop-The-World garbage collection pauses look identical to dead executors—Driver heartbeat times out and restarts finished tasks repeatedly.',
    useCase:
      'Preventing GC pause spikes (>10s) on high-throughput Scala/PySpark workloads with 16–30 GB JVM heaps.',
    problemStatement:
      'Spark UI Executor tab displays red GC Time (>15% of task duration) followed by ExecutorLostFailure ("Executor heartbeat timed out after 120000 ms").',
    solution:
      'Enable G1GC with earlier concurrent marking threshold (IHOP=35) and cap executor heap <= 29 GB so Compressed Oops remains active.',
    realWorldScenario: {
      title: 'AdTech Attribution Window Join (24 GB Heap)',
      beforeMetrics: 'Default collector hit 14s Full-GC pauses -> Driver dropped executors and re-ran Stage 3 thrice',
      afterMetrics: '-XX:+UseG1GC + IHOP=35 + 24 GB heap -> Max GC pause < 180 ms, 0 lost executors',
      howItHelped:
        'Concurrent G1 marking reclaimed old-gen UnsafeRow/object buffers incrementally instead of freezing all task threads during full-heap sweeps.',
    },
    snippet: `--conf "spark.executor.extraJavaOptions=-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35"`,
    gotcha:
      'Spark strictly forbids setting -Xmx inside extraJavaOptions—always use spark.executor.memory instead.',
    linkedTopicId: 'memory-spill',
  },

  // 3. SHUFFLE & PARALLELISM
  {
    id: 'conf-shuffle-partitions',
    key: 'spark.sql.shuffle.partitions',
    category: 'shuffle-parallelism',
    categoryLabel: 'Shuffle & Parallelism',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: '200 (Way too small for TBs, too big for MBs!)',
    recommended: '1–3× total cores for <200 GB; 1,000–8,000 + AQE for TB scale',
    whyImportant:
      'THE single highest-leverage SQL config in Spark. Every groupBy, join, distinct, or window forces data across `N` shuffle partitions. Default `200` on 1 TB creates 5 GB/partition monster tasks that spill and OOM; default `200` on 10 MB creates 200 tiny tasks wasting scheduler time.',
    useCase:
      'ANY DataFrame aggregation, join, window function, deduplication, or repartition.',
    problemStatement:
      'A 1.2 TB groupBy pipeline runs with default 200 partitions—meaning each partition crunches 6 GB per core, overflowing Unified RAM and spilling gigabytes to disk.',
    solution:
      'Scale initial shuffle partitions to keep post-shuffle slices ~128–256 MB (or ~2,000–8,000 max at multi-TB scale) and pair with AQE coalesce.',
    realWorldScenario: {
      title: 'E-Commerce Order Deduplication (1.2 TB Raw Orders)',
      beforeMetrics: 'Default 200 partitions -> ~6 GB/task, 140 GB disk spill, 52 min runtime + OOM retries',
      afterMetrics: 'spark.sql.shuffle.partitions=4000 + AQE ON -> ~300 MB peak slice, 0 GB spill, 11 min runtime',
      howItHelped:
        'Increasing initial partitions 20x cut per-task memory pressure by 95%, and AQE collapsed sparse post-aggregation partitions back down before write.',
    },
    snippet: `spark.conf.set("spark.sql.shuffle.partitions", "2000")
spark.conf.set("spark.sql.adaptive.enabled", "true")`,
    gotcha:
      'Do NOT blindly set 38,800+ static shuffle partitions on multi-TB jobs when AQE is ON—huge MapStatus arrays bloat Driver RPC! Cap initial pre-AQE count ~2,000–8,000 using 256 MB target splits.',
    linkedTopicId: 'shuffle-mechanics',
  },
  {
    id: 'conf-reducer-in-flight',
    key: 'spark.reducer.maxReqsInFlight / spark.shuffle.io.maxRetries',
    category: 'shuffle-parallelism',
    categoryLabel: 'Shuffle & Parallelism',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'maxReqsInFlight=Int.Max / maxRetries=3',
    recommended: 'maxReqsInFlight=1–3, maxRetries=10, retryWait=10s (large shuffles)',
    whyImportant:
      'Prevents reducers from hammering upstream Shuffle servers simultaneously and prevents transient network FetchFailedException storms from killing multi-hour jobs.',
    useCase:
      'Multi-terabyte joins/aggregations across Spot/Preemptible nodes or busy shared clusters.',
    problemStatement:
      'Stage 5 fails near completion with FetchFailedException ("Failed to connect to /10.x.x.x:7337") when hundreds of reducers open concurrent Netty sockets.',
    solution:
      'Throttle maxReqsInFlight (e.g. 2) / maxBlocksInFlightPerAddress (1) and raise shuffle.io.maxRetries=10 + retryWait=10s so transient GC or node hiccups recover without aborting the stage.',
    realWorldScenario: {
      title: 'Telecom CDR Monthly Join on AWS Spot Fleet (4 TB)',
      beforeMetrics: 'Default retries=3 -> Weekly Spot node reclamation caused FetchFailedException abort at 85%',
      afterMetrics: 'maxReqsInFlight=2 + maxRetries=10 + retryWait=10s -> 0 failed jobs in 4 months',
      howItHelped:
        'Throttling simultaneous block pulls reduced Netty off-heap spikes while longer retry backoff gave Cluster Manager time to re-serve blocks.',
    },
    snippet: `--conf spark.reducer.maxReqsInFlight=2 --conf spark.shuffle.io.maxRetries=10 --conf spark.shuffle.io.retryWait=10s`,
    gotcha:
      'Also watch spark.reducer.maxSizeInFlight (default 48m)—lowering slightly to 24m protects tight executor memoryOverhead containers.',
    linkedTopicId: 'spark-ui-forensics',
  },

  // 4. AQE & SKEW
  {
    id: 'conf-aqe-enabled',
    key: 'spark.sql.adaptive.enabled (+ coalescePartitions.enabled)',
    category: 'aqe-skew',
    categoryLabel: 'Adaptive Query Execution (AQE)',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'true (Spark 3.2+) / false (Spark 3.0)',
    recommended: 'true (+ coalescePartitions.enabled=true)',
    whyImportant:
      'Before AQE, Spark locked physical query plans blindly before seeing actual runtime byte sizes. AQE pauses at every Shuffle Map stage barrier, reads true ShuffleMapStatistics, merges tiny sparse partitions into 64–256 MB chunks, and upgrades SortMergeJoin -> BroadcastHashJoin on the fly!',
    useCase:
      'Every Spark 3.x / 4.x workload with filters, joins, aggregations, or unpredictable partition distributions.',
    problemStatement:
      'Filtering data down from 500 GB to 200 MB before a groupBy still writes 2,000 tiny 100 KB files because shuffle.partitions was statically set for peak load.',
    solution:
      'Enable AQE coalescing so Spark dynamically merges contiguous small shuffle partitions up to advisoryPartitionSizeInBytes (e.g. 128m or 256m).',
    realWorldScenario: {
      title: 'Multi-Tenant SaaS Nightly Funnel Metrics',
      beforeMetrics: 'Spark 2 legacy mode -> Wrote 4,000 × 120 KB files per hourly partition; S3 listing took 6 min',
      afterMetrics: 'AQE ON + coalescePartitions=true + advisorySize=128m -> Wrote 14 clean 130 MB files (~1.1 min total)',
      howItHelped:
        'After heavy WHERE filtering shrank intermediate shuffle bytes by 98%, AQE collapsed 4,000 shuffle slices down to 14 optimal tasks automatically.',
    },
    snippet: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", 128 * 1024 * 1024)`,
    gotcha:
      'AQE only activates when there is at least ONE shuffle exchange (wide stage) or subquery, and disables coalescing if a query specifies explicit repartition(N) with mismatched goals unless optimizeSkewsInRebalancePartitions is enabled.',
    linkedTopicId: 'aqe-runtime',
  },
  {
    id: 'conf-aqe-skew',
    key: 'spark.sql.adaptive.skewJoin.enabled',
    category: 'aqe-skew',
    categoryLabel: 'Adaptive Query Execution (AQE)',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'true (Spark 3.2+)',
    recommended: 'true + tune skewedPartitionFactor (5) & Threshold (256m)',
    whyImportant:
      'The 99%-stuck-task trap: one NULL, "UNKNOWN", or whale customer key sends 80 GB to Reducer #42 while Reducers #0..#199 finish in 3 seconds. AQE splits oversized join partitions into sub-chunks and replicates matching right-side chunks!',
    useCase:
      'Fact-to-Fact or Fact-to-Medium-Dimension SortMergeJoins where null/bot/enterprise keys create heavy hot spots.',
    problemStatement:
      '199 tasks finish in 15 seconds, while Task 200 runs for 90 minutes churning 60 GB of skewed user_id="NULL" rows before spilling and crashing.',
    solution:
      'Keep AQE skewJoin enabled (or tune skewedPartitionFactor down from 5 to 3 and threshold to 128m for smaller datasets) — and filter/salt extreme keys.',
    realWorldScenario: {
      title: 'Fintech Merchant Ledger Join (750 GB vs 180 GB)',
      beforeMetrics: 'One aggregator merchant held 38% of transactions -> Task #11 took 72 min and spilled 48 GB',
      afterMetrics: 'AQE skewJoin ON + skewedPartitionFactor=3 + Threshold=128m -> Split into 16 sub-tasks; completed in 6.5 min',
      howItHelped:
        'At the shuffle barrier, AQE noticed Partition #11 was >10x the median size, split it into 16 readable splits, and duplicated matching merchant metadata.',
    },
    snippet: `spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "3")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", 128 * 1024 * 1024)`,
    gotcha:
      'AQE skewJoin ONLY handles JOIN skew—NOT skewed `groupBy().agg()` or skewed `Window.partitionBy()`! For `groupBy`/`Window` skew, use 2-phase salting or filter nulls.',
    linkedTopicId: 'partition-salting',
  },

  // 5. JOINS & BROADCAST
  {
    id: 'conf-auto-broadcast',
    key: 'spark.sql.autoBroadcastJoinThreshold',
    category: 'joins-broadcast',
    categoryLabel: 'Joins & Broadcast Thresholds',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: '10 MB (10485760 bytes)',
    recommended: '50 MB – 200 MB (for 16g+ Executors); -1 to force SortMerge',
    whyImportant:
      'BroadcastHashJoin pins the multi-TB Fact table in place (zero network shuffle) by cloning the small lookup table to every executor. The 10 MB default misses most 40–150 MB enterprise lookup tables and triggers full SortMergeJoin shuffles!',
    useCase:
      'Star-schema Fact × Dimension joins, Lookup enrichment, and slow SortMergeJoin elimination.',
    problemStatement:
      'An 800 GB Sales table joins a 65 MB Stores table. Because 65 MB exceeds the 10 MB default, Spark serializes and shuffles all 800 GB across the cluster!',
    solution:
      'Raise spark.sql.autoBroadcastJoinThreshold (e.g., 100–200 MB) OR apply df.hint("broadcast"), while keeping Executor heap & broadcastTimeout healthy.',
    realWorldScenario: {
      title: 'Logistics Shipment Fact (900 GB) × Hub Dim (64 MB Parquet)',
      beforeMetrics: 'Default 10 MB threshold forced SortMergeJoin -> Shuffled 900 GB across 40 nodes in 34 min',
      afterMetrics: 'autoBroadcastJoinThreshold=128MB -> BroadcastHashJoin zero fact shuffle -> Finished in 4.2 min',
      howItHelped:
        'Eliminated 900 GB of network serialization and disk spill completely because the 64 MB dimension uncompressed safely to ~140 MB hash map per executor.',
    },
    snippet: `spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 128 * 1024 * 1024)  # 128 MB`,
    gotcha:
      'Parquet compression hides true RAM size! A 60 MB Parquet file on disk can expand 5x into a 300 MB Java HashedRelation in RAM and crash executors with OOM — inspect "BroadcastExchange data size" in the SQL tab first!',
    linkedTopicId: 'join-strategies',
  },
  {
    id: 'conf-broadcast-timeout',
    key: 'spark.sql.broadcastTimeout / spark.sql.crossJoin.enabled',
    category: 'joins-broadcast',
    categoryLabel: 'Joins & Broadcast Thresholds',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'broadcastTimeout=300s / crossJoin=false',
    recommended: '600s if complex broadcast upstream; keep crossJoin=false!',
    whyImportant:
      'The 300s broadcastTimeout clock starts while the upstream subquery is still scanning and filtering raw data — not just during the final 4 MB transfer. If upstream work takes 320s, the Driver aborts with TimeoutException. Keeping crossJoin=false blocks accidental N×M Cartesian loops.',
    useCase:
      'Multi-hop CTE joins where small side is a filtered/aggregated subquery over large raw tables.',
    problemStatement:
      'Job dies with "Could not execute broadcast in 300 secs" because calculating the 5 MB broadcast table required scanning a 500 GB filtered view first.',
    solution:
      'Either raise spark.sql.broadcastTimeout=600, materialize/optimize the filtered dim upstream first, or use crossJoin ONLY intentionally via .crossJoin().',
    realWorldScenario: {
      title: 'Healthcare Cohort Filter Join',
      beforeMetrics: 'Subquery filtered 300 GB down to 12 MB taking ~340s -> Failed repeatedly at 300s broadcast timeout',
      afterMetrics: 'Materialized dim + broadcastTimeout=600s -> 100% reliable completion in 5.8 min',
      howItHelped:
        'Raising the timeout gave the upstream filtered broadcast subquery enough runway while keeping accidental cross joins blocked.',
    },
    snippet: `spark.conf.set("spark.sql.broadcastTimeout", "600")`,
    gotcha:
      'If Spark needs 10+ minutes just to materialize a broadcast table, check Spark UI—usually the wrong table or skewed upstream join is being broadcast!',
    linkedTopicId: 'join-strategies',
  },

  // 6. FILES, PARQUET & DELTA I/O
  {
    id: 'conf-max-partition-bytes',
    key: 'spark.sql.files.maxPartitionBytes / openCostInBytes',
    category: 'files-parquet-delta',
    categoryLabel: 'Files, Parquet & Delta I/O',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'maxPartitionBytes=128 MB / openCostInBytes=4 MB',
    recommended: '128 MB – 256 MB splits · 4 MB – 8 MB openCost',
    whyImportant:
      'Sets how many Map tasks Spark spawns when scanning Parquet, ORC, CSV, or Delta. Raising maxPartitionBytes to 256 MB halves read task count and Driver scheduling lag at TB scale, while openCostInBytes pads tiny files so thousands of 2 MB objects pack into single tasks.',
    useCase:
      'Balancing task wave count (`T = E × C × R`) and taming S3/ADLS "small file syndrome".',
    problemStatement:
      'Reading 100,000 small 2 MB Parquet files spawns 100,000 tiny read tasks where opening/closing cloud HTTP connections wastes 90% of CPU time.',
    solution:
      'Raise maxPartitionBytes to 256 MB and openCostInBytes (4–8 MB) so Spark packs dozens of tiny files into 1 single executor task, then run Delta OPTIMIZE.',
    realWorldScenario: {
      title: '1 TB Parquet Bronze Ingestion + Streaming Catchup (62,000 Small Files)',
      beforeMetrics: 'Default splits spawned ~28,000 tasks across 200 cores -> 9 min spent just in Driver task scheduling + S3 opens',
      afterMetrics: 'maxPartitionBytes=256m + openCostInBytes=8m -> Packed into 4,100 tasks -> Finished read in 2.4 min',
      howItHelped:
        'Each S3 file cost 8 MB virtual padding during FilePartition bin-packing, bundling ~16 tiny files per single executor task automatically.',
    },
    snippet: `spark.conf.set("spark.sql.files.maxPartitionBytes", 256 * 1024 * 1024)  # 256 MB
spark.conf.set("spark.sql.files.openCostInBytes", 8 * 1024 * 1024)       # 8 MB`,
    gotcha:
      'Keep maxPartitionBytes <= 64–128 MB on wide nested JSON or Parquet with large array columns — 128 MB on disk can decompress past 2 GB in Java heap. Also remember `.csv.gz` files cannot split across cores regardless of this setting!',
    linkedTopicId: 'databricks-1tb-playbook',
  },
  {
    id: 'conf-parquet-pushdown-dpp',
    key: 'spark.sql.parquet.filterPushdown / dynamicPartitionPruning.enabled',
    category: 'files-parquet-delta',
    categoryLabel: 'Files, Parquet & Delta I/O',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'Both true (Verify in SQL tab!)',
    recommended: 'Always ON + VectorizedReader=true; watch nestedColumnPruning',
    whyImportant:
      'Skips 90–99% of storage I/O! Parquet row-group min/max footer stats skip non-matching blocks before decompression, while Dynamic Partition Pruning (DPP) forwards runtime filtered Dimension keys directly into the Fact scan to skip irrelevant S3 folders.',
    useCase:
      'Partitioned Star-Schema Lakehouses joining filtered Date/Region tables against 5-year Fact tables.',
    problemStatement:
      'Query filters dim_date WHERE year=2025, yet Fact table scan reads ALL 1,825 daily partitions (2020–2025) because date filter lived on the joined dim table!',
    solution:
      'Keep Dynamic Partition Pruning enabled, use partition column equality joins without wrapping columns in Python UDFs or substr() casts.',
    realWorldScenario: {
      title: 'BI Reporting Join Across 5-Year Retail Sales Table (14 TB)',
      beforeMetrics: 'Fact table scanned all 1,825 partitions despite dim_date="Q4_2025" filter -> 22 min',
      afterMetrics: 'Dynamic Partition Pruning injected Q4 filter before scan -> Read only 92 partitions (95% I/O cut!) -> 1.8 min',
      howItHelped:
        'Spark executed the dim_date branch first, sent dynamic partition keys to the Fact scan node, and skipped 1,733 unrelated S3 folders completely.',
    },
    snippet: `spark.conf.set("spark.sql.parquet.filterPushdown", "true")
spark.conf.set("spark.sql.parquet.enableVectorizedReader", "true")
spark.conf.set("spark.sql.optimizer.dynamicPartitionPruning.enabled", "true")`,
    gotcha:
      'Wrapping partition keys in UDFs or functions like `F.date_format(col("dt"), ...)` kills BOTH Parquet pushdown and DPP immediately!',
    linkedTopicId: 'parquet-pruning',
  },
  {
    id: 'conf-delta-optimize-write',
    key: 'spark.databricks.delta.optimizeWrite.enabled (+ maxRecordsPerFile)',
    category: 'files-parquet-delta',
    categoryLabel: 'Files, Parquet & Delta I/O',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'false (Open Spark) / Adaptive per runtime',
    recommended: 'true on partitioned Delta writes; maxRecordsPerFile for plain Parquet',
    whyImportant:
      'Stops the P × K file explosion where 200 write tasks × 100 date folders write 20,000 tiny 200 KB output files on every run, protecting downstream readers from S3 metadata listing stalls.',
    useCase:
      'Daily or hourly partitioned writes to Silver/Gold Delta Lakehouse or partitioned Parquet tables.',
    problemStatement:
      'Nightly append job runs with 500 shuffle partitions and writes by country (50 values), creating 25,000 tiny files EVERY single night.',
    solution:
      'Enable Delta optimizeWrite + autoCompact (or .repartition("country") + maxRecordsPerFile in OSS Parquet/Iceberg) so each target partition writes 1–2 dense ~128–512 MB files.',
    realWorldScenario: {
      title: 'Global IoT Telemetry Lakehouse Partitioned by Country & Date',
      beforeMetrics: '24 hourly runs/day × 8,000 tiny files = 192,000 files/day -> Downstream Tableau queries timed out',
      afterMetrics: 'Delta optimizeWrite + autoCompact ON -> Bin-packed into ~380 files/day; BI dashboard latency 10x faster',
      howItHelped:
        'OptimizeWrite ran an adaptive bin-pack shuffle right before committing cloud object files, stopping small-file sprawl before it hit storage.',
    },
    snippet: `spark.conf.set("spark.databricks.delta.optimizeWrite.enabled", "true")
spark.conf.set("spark.databricks.delta.autoCompact.enabled", "true")
spark.conf.set("spark.sql.files.maxRecordsPerFile", "5000000")`,
    gotcha:
      'In open-source Apache Spark (non-Databricks), Delta AutoOptimize flags do nothing unless running Databricks Delta—use `.repartition(N, "partition_col")` + periodic `OPTIMIZE` instead.',
    linkedTopicId: 'lakehouse-acid',
  },

  // 7. STABILITY, ELASTICITY & SERIALIZATION
  {
    id: 'conf-dynamic-allocation',
    key: 'spark.dynamicAllocation.enabled (+ shuffleTracking.enabled)',
    category: 'stability-serialization',
    categoryLabel: 'Elasticity, Kryo & Stability',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'false (YARN uses shuffle.service; K8s uses shuffleTracking!)',
    recommended: 'true + shuffleTracking.enabled=true on Kubernetes; set min/maxExecutors',
    whyImportant:
      'Bursts clusters up to 200 executors during heavy 1 TB shuffles and shrinks back to a small baseline during light steps or notebook pauses — cutting cloud compute bills 40–70%!',
    useCase:
      'Multi-tenant shared YARN / EMR / Kubernetes clusters and unpredictable batch jobs.',
    problemStatement:
      'Users enable dynamicAllocation.enabled=true on Kubernetes, and Spark refuses to scale down OR kills executors holding shuffle files causing continuous FetchFailed loops!',
    solution:
      'On Kubernetes (no External Shuffle Service daemon), MUST pair dynamicAllocation.enabled=true with spark.dynamicAllocation.shuffleTracking.enabled=true + min/max bounds!',
    realWorldScenario: {
      title: 'Shared Data Science Notebook Platform on EKS (Kubernetes)',
      beforeMetrics: 'Static 60-executor cluster stayed 92% idle between cells -> $42k/month wasted compute',
      afterMetrics: 'dynamicAllocation + shuffleTracking.enabled=true (min=2, max=80) -> Cost dropped 58% ($17.6k/mo) with 0 lost shuffles',
      howItHelped:
        'shuffleTracking kept a live Driver registry of executors holding active Stage 0–2 shuffle blocks, releasing truly idle pods without dropping unconsumed shuffle data.',
    },
    snippet: `--conf spark.dynamicAllocation.enabled=true \\
--conf spark.dynamicAllocation.shuffleTracking.enabled=true \\
--conf spark.dynamicAllocation.minExecutors=4 \\
--conf spark.dynamicAllocation.maxExecutors=100`,
    gotcha:
      'Keep a safe minExecutors >= 2–4 for batch jobs so the cluster doesn’t cold-start from 0 at every stage.',
    linkedTopicId: 'spark-connect',
  },
  {
    id: 'conf-kryo-serializer',
    key: 'spark.serializer (+ spark.kryoserializer.buffer.max)',
    category: 'stability-serialization',
    categoryLabel: 'Elasticity, Kryo & Stability',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'JavaSerializer',
    recommended: 'org.apache.spark.serializer.KryoSerializer + buffer.max=512m (for RDD/ML)',
    whyImportant:
      'JavaSerializer writes full class descriptors and reflection metadata into every object across RDDs, Broadcasts, and GraphX. Kryo shrinks serialized payloads and runs 5x–10x faster!',
    useCase:
      'Custom Scala/Java RDDs, GraphX / GraphFrames Pregel passes, MLlib vectors, and custom object caching.',
    problemStatement:
      'GraphX PageRank or custom RDD pipelines spend 60% CPU inside ObjectOutputStream serialization and blow past 64 MB Kryo buffer defaults.',
    solution:
      'Switch spark.serializer to KryoSerializer and raise kryoserializer.buffer.max (e.g., 512m) when broadcasting large lookup objects or ML models.',
    realWorldScenario: {
      title: 'Recommendation Graph Affinity Pipeline (GraphX + 200M Edges)',
      beforeMetrics: 'JavaSerializer bloated shuffle & cache footprint to 310 GB RAM and crashed on Spill',
      afterMetrics: 'KryoSerializer + buffer.max=512m -> Cache shrank to 78 GB RAM and runtime fell from 45m -> 14m',
      howItHelped:
        'DataFrame Tungsten UnsafeRow handles SQL natively, so Kryo mostly sped up RDD graph edges and broadcast model weights.',
    },
    snippet: `--conf spark.serializer=org.apache.spark.serializer.KryoSerializer --conf spark.kryoserializer.buffer.max=512m`,
    gotcha:
      'Pure DataFrame/SQL columns already bypass both JavaSerializer and Kryo via Tungsten UnsafeRow binary encoders — Kryo impacts RDDs, GraphX, closure broadcasts, and Spark ML internals!',
    linkedTopicId: 'rdd-vs-dataframe',
  },
  {
    id: 'conf-arrow-ipc',
    key: 'spark.sql.execution.arrow.pyspark.enabled (+ maxRecordsPerBatch)',
    category: 'stability-serialization',
    categoryLabel: 'Elasticity, Kryo & Stability',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'false (Pickle row-by-row!) / 10,000 rows per batch',
    recommended: 'true for @pandas_udf / toPandas() / createDataFrame(pdf); batch=10000',
    whyImportant:
      'Without Arrow, moving data between JVM Spark and Python runs row-by-row cloudpickle serialization (10x–100x slower!). Arrow hands columnar memory batches directly into NumPy and Pandas vectors!',
    useCase:
      'PySpark Pandas UDFs (`@pandas_udf`), Databricks/Jupyter `.toPandas()`, SciPy/PyTorch scoring, and Polars/DuckDB handoffs.',
    problemStatement:
      'Calling a simple Python transformation via @udf or converting 5M rows via `.toPandas()` stalls for 25+ minutes burning 100% single-core pickle CPU.',
    solution:
      'Enable Arrow (`arrow.pyspark.enabled=true`) and refactor row `@udf` to `@pandas_udf` vectorized functions!',
    realWorldScenario: {
      title: 'NLP Sentiment Scoring Across 40M Product Reviews',
      beforeMetrics: 'Row-by-row @udf + Pickle IPC took 44 minutes on 20 executors',
      afterMetrics: 'Vectorized @pandas_udf + Arrow enabled -> Completed in 3.2 minutes (~13.7x faster!)',
      howItHelped:
        'JVM shipped columnar 10,000-row Apache Arrow batches directly into Python memory with zero per-row object boxing.',
    },
    snippet: `spark.conf.set("spark.sql.execution.arrow.pyspark.enabled", "true")
spark.conf.set("spark.sql.execution.arrow.maxRecordsPerBatch", "10000")`,
    gotcha:
      'Enabling Arrow does not speed up legacy row `@udf` functions — rewrite them as `@pandas_udf` or `mapInPandas()`. Also bump `spark.executor.memoryOverhead` (25–30%) so large `maxRecordsPerBatch` values do not trigger OS Exit 137!',
    linkedTopicId: 'arrow-udf',
  },
  {
    id: 'conf-speculation',
    key: 'spark.speculation',
    category: 'stability-serialization',
    categoryLabel: 'Elasticity, Kryo & Stability',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'false',
    recommended: 'true on noisy multi-tenant/Spot cloud hardware ONLY for idempotent tasks!',
    whyImportant:
      'When one degraded SSD or noisy VM drags a single task past 1.5x median runtime, 400 cores wait at the stage barrier. Speculation races a duplicate copy on a healthy host and kills whichever loses!',
    useCase:
      'Read/transform stages on Spot cloud instances or large bare-metal clusters prone to hardware slowdowns.',
    problemStatement:
      'One degrading host slows Task #88 down 15x purely from bad NVMe I/O (not data skew!), holding up 400 idle cores waiting at Stage barrier.',
    solution:
      'Turn on spark.speculation=true so Spark spawns a duplicate speculative attempt on another node and kills the slower twin.',
    realWorldScenario: {
      title: 'Overnight Lakehouse Compaction Across 120 Bare-Metal Workers',
      beforeMetrics: 'Degraded rack NIC slowed random read tasks weekly -> Job missed 6 AM SLA by 40 minutes',
      afterMetrics: 'spark.speculation=true (multiplier=1.5, quantile=0.9) -> Stragglers bypassed automatically in <30s',
      howItHelped:
        'Flat Task Input sizes in Spark UI proved bad disk hardware rather than data skew — if Task #88 held 50x more bytes, the duplicate attempt would crawl too!',
    },
    snippet: `--conf spark.speculation=true --conf spark.speculation.multiplier=1.5 --conf spark.speculation.quantile=0.9`,
    gotcha:
      'NEVER enable speculation when writing non-idempotent external sinks (like non-transactional JDBC inserts or webhooks)—duplicate tasks may write duplicate rows!',
    linkedTopicId: 'shared-variables-rdd',
  },
  {
    id: 'conf-network-timeout',
    key: 'spark.network.timeout / spark.rpc.message.maxSize',
    category: 'networking-scheduling',
    categoryLabel: 'Networking, Scheduling & Spark Connect',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: '120s / 128 MiB',
    recommended: '240s–300s on wide shuffles · rpc.message.maxSize=256–512',
    whyImportant:
      'A single timeout governs heartbeats, block transfers, and RPC lookups. Meanwhile, spark.rpc.message.maxSize caps the serialized map-status envelope shipped between Executors and the Driver.',
    useCase:
      'Large multi-stage joins with thousands of partitions, heavy GC pauses, or collect/treeAggregate payloads.',
    problemStatement:
      'During a dense shuffle, an executor freezes in GC for 130 seconds or sends 20,000 map-status blocks that exceed the 128 MiB RPC ceiling—declaring healthy executors dead or crashing with SparkException.',
    solution:
      'Raise spark.network.timeout above peak GC windows (keep heartbeatInterval at ~10s, well below 1/3 of network timeout) and bump spark.rpc.message.maxSize to 512.',
    realWorldScenario: {
      title: '18,000-Partition Global Agg + Wide Window Job',
      beforeMetrics: 'Default rpc.message.maxSize=128 failed Stage 2 right after shuffle map completion',
      afterMetrics: 'rpc.message.maxSize=512 + network.timeout=300s -> Zero RPC frame crashes',
      howItHelped:
        'Stopped the Driver from tearing down slow-but-healthy executors during peak Netty shuffle reads and let map-output arrays fit inside control-plane RPC frames.',
    },
    snippet: `--conf spark.network.timeout=300s --conf spark.executor.heartbeatInterval=10s --conf spark.rpc.message.maxSize=512`,
    gotcha:
      'Never raise `executor.heartbeatInterval` close to `network.timeout` — a single GC hiccup or packet drop misses the heartbeat window and marks the executor dead.',
    linkedTopicId: 'cluster-py4j',
  },
  {
    id: 'conf-task-blacklist',
    key: 'spark.task.maxFailures / spark.excludeOnFailure.enabled',
    category: 'networking-scheduling',
    categoryLabel: 'Networking, Scheduling & Spark Connect',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'maxFailures=4 / excludeOnFailure=false',
    recommended: 'excludeOnFailure=true (stage/task tracking) on large clusters',
    whyImportant:
      'Without failure exclusion, Spark can reschedule the same retried task right back onto the exact broken VM or bad disk that killed it three seconds ago, burning all 4 attempts in a row.',
    useCase:
      'Large multi-node clusters where intermittent bad disks, missing Python wheels, or flaky network racks poison scheduled tasks.',
    problemStatement:
      'Host #42 develops a read-only local disk. Spark retries failed Task #19 four consecutive times, landing twice on Host #42, exhausting maxFailures=4 and aborting a 3-hour job.',
    solution:
      'Enable spark.excludeOnFailure.enabled=true so the scheduler tracks failing executor/node pairs and sidelines bad hosts before they consume all retries.',
    realWorldScenario: {
      title: 'Nightly Multi-Rack Pipeline Surviving Bad EBS Volumes',
      beforeMetrics: '1 bad node failed 4 tasks in 90 seconds -> Whole 500-core pipeline aborted',
      afterMetrics: 'excludeOnFailure.enabled=true quarantined sick host in 15s -> Clean completion',
      howItHelped:
        'Forced TaskSchedulerImpl to route retries onto healthy hosts while quarantining the failing worker for 1 hour.',
    },
    snippet: `--conf spark.task.maxFailures=4 --conf spark.excludeOnFailure.enabled=true --conf spark.excludeOnFailure.timeout=1h`,
    gotcha:
      'If every node runs out of retries because ALL hosts hit a deterministic poison record or OOM, exclusion locks up until `unschedulableTaskSetTimeout` (120s) fails the stage anyway.',
    linkedTopicId: 'dag-lineage',
  },
  {
    id: 'conf-decommission',
    key: 'spark.decommission.enabled (+ shuffleBlocks.enabled)',
    category: 'networking-scheduling',
    categoryLabel: 'Networking, Scheduling & Spark Connect',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'false',
    recommended: 'true on Spot/Preemptible cloud VMs alongside storage block migration',
    whyImportant:
      'When AWS Spot, GCP Preemptible, or Kubernetes autoscalers give 2 minutes warning before killing a node, graceful decommissioning drains tasks and migrates live shuffle files off the dying host.',
    useCase:
      'Cloud cost optimization using Spot/Preemptible nodes on Kubernetes or YARN without an External Shuffle Service.',
    problemStatement:
      'Cloud Spot reclaims 15 workers mid-join. Without decommissioning, every Stage 0 shuffle file on those ephemeral disks vanishes, triggering FetchFailedException and replaying hours of work.',
    solution:
      'Enable spark.decommission.enabled=true and spark.storage.decommission.shuffleBlocks.enabled=true with a generous forceKillTimeout and optional fallback object storage.',
    realWorldScenario: {
      title: 'Spot Kubernetes Cluster Running 6 TB Fact-Fact Joins',
      beforeMetrics: 'Each Spot eviction triggered FetchFailed stage replays (+50 min average delay)',
      afterMetrics: 'Decommission migrated 98% of shuffle files in 45s -> Zero full-stage replays',
      howItHelped:
        'Copied active shuffle `.data`/`.index` partitions to surviving peers or fallback S3 storage during the cloud termination grace window.',
    },
    snippet: `--conf spark.decommission.enabled=true --conf spark.storage.decommission.enabled=true --conf spark.storage.decommission.shuffleBlocks.enabled=true --conf spark.executor.decommission.forceKillTimeout=120s`,
    gotcha:
      'Kubernetes `terminationGracePeriodSeconds` on the executor pod must exceed `forceKillTimeout`, otherwise kubelet sends SIGKILL mid-migration!',
    linkedTopicId: 'shuffle-mechanics',
  },
  {
    id: 'conf-pyspark-worker',
    key: 'spark.pyspark.python / spark.python.worker.memory (+ reuse)',
    category: 'stability-serialization',
    categoryLabel: 'Python Workers, UI Logs & Serialization',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'python3 / 512m / reuse=true',
    recommended: 'Pin matching conda/venv path · worker.memory=512m–1g · reuse=true',
    whyImportant:
      'Controls which Python executable spawns on executors, whether Spark reuses warm worker processes across tasks, and the 512 MB cap before Python RDD aggregations spill to disk.',
    useCase:
      'PySpark apps using custom ML libraries, heavy UDFs, or RDD `groupByKey`/aggregations.',
    problemStatement:
      'Driver runs Python 3.11 conda env while Executors launch OS Python 3.9, crashing at task runtime with PYTHON_VERSION_MISMATCH — or Python workers spill constantly past 512m.',
    solution:
      'Pin identical `spark.pyspark.python` (or `PYSPARK_PYTHON` in spark-env.sh) across Driver & Workers, keep `worker.reuse=true`, and size `worker.memory` inside `executor.memoryOverhead`.',
    realWorldScenario: {
      title: 'ML Scoring Pipeline Hitting Constant Worker Fork Latency',
      beforeMetrics: 'worker.reuse=false forked 1.2 GB PyTorch weights 800 times per stage',
      afterMetrics: 'worker.reuse=true + 1g worker.memory -> Stage time dropped from 28m to 4m',
      howItHelped:
        'Kept warm `python.daemon` processes resident across tasks so broadcast ML models loaded once per executor lifecycle.',
    },
    snippet: `--conf spark.pyspark.python=./venv/bin/python --conf spark.python.worker.reuse=true --conf spark.python.worker.memory=1g`,
    gotcha:
      'Remember `spark.python.worker.memory` sits inside native non-JVM container memory (`executor.memoryOverhead`), NOT `spark.executor.memory`.',
    linkedTopicId: 'cluster-py4j',
  },
  {
    id: 'conf-eventlog-ui',
    key: 'spark.eventLog.enabled / spark.ui.retainedTasks (+ Structured Logs)',
    category: 'stability-serialization',
    categoryLabel: 'Python Workers, UI Logs & Serialization',
    mutability: 'Static (Set Before JVM Boot)',
    defaultVal: 'eventLog=false / 100k tasks / zstd',
    recommended: 'eventLog=true + rolling=true (128m) + retainedTasks capped <= 100k',
    whyImportant:
      'Without EventLog, the moment a job finishes or crashes, localhost:4040 vanishes forever. Meanwhile in Spark 4.0+, Structured JSON Logs let you query cluster errors using Spark SQL directly!',
    useCase:
      'Production observability, post-mortem root-cause forensics in Spark History Server, and preventing Driver UI OOMs.',
    problemStatement:
      'An overnight job crashes at 3 AM, port 4040 disappears, and engineers have zero DAG metrics. Raising `ui.retainedTasks` to 2,000,000 hoping for history instead OOMs the Driver JVM.',
    solution:
      'Enable rolling `spark.eventLog.enabled=true` to S3/HDFS with `zstd` compression and disk-backed UI (`spark.ui.store.path`), and turn on `spark.log.structuredLogging.enabled=true` for queryable JSON logs.',
    realWorldScenario: {
      title: '12,000-Stage Streaming Microbatch Driver OOM Fix',
      beforeMetrics: 'ui.retainedStages=10000 kept gigabytes of task objects in Driver Heap until Crash',
      afterMetrics: 'eventLog.rolling=true + ui.store.path + ui.retainedTasks=50000 -> Flat Driver Heap',
      howItHelped:
        'Offloaded History Server forensics to object storage (`zstd` compressed rolling files) while capping live UI memory overhead.',
    },
    snippet: `--conf spark.eventLog.enabled=true --conf spark.eventLog.dir=s3a://logs/spark-events --conf spark.eventLog.rolling.enabled=true --conf spark.log.structuredLogging.enabled=true`,
    gotcha:
      'Turning on `spark.eventLog.logBlockUpdates.enabled=true` logs every single cached/shuffle block event—it bloats event logs gigabytes fast; keep it `false` in production.',
    linkedTopicId: 'spark-ui-forensics',
  },
  {
    id: 'conf-spark-connect',
    key: 'spark.api.mode / spark.connect.grpc.arrow.maxBatchSize',
    category: 'networking-scheduling',
    categoryLabel: 'Networking, Scheduling & Spark Connect',
    mutability: 'Runtime (spark.conf.set Allowed)',
    defaultVal: 'classic / maxBatchSize=4m / keepAlive=true',
    recommended: 'api.mode=connect for lightweight IDE clients · maxBatchSize=4m–16m',
    whyImportant:
      'Spark Connect decouples your Python IDE/notebook from the Driver JVM over gRPC + Protobuf + Arrow streams. Proper batch sizing and HTTP2 keepalives keep long queries alive across NAT gateways.',
    useCase:
      'Spark 4.x thin-client DataFrames from notebooks, IDEs, microservices, and multi-tenant Connect servers.',
    problemStatement:
      'Long-running Connect queries get dropped at 300s when cloud load balancers close idle TCP sockets, or huge `.toPandas()` streams exceed gRPC frame limits.',
    solution:
      'Tune `spark.connect.grpc.arrow.maxBatchSize` (`8m`), raise `maxInboundMessageSize` if shipping large local tables/UDFs, and keep HTTP2 keepalive PINGs above the 10s server floor.',
    realWorldScenario: {
      title: 'Shared Kubernetes Spark Connect Server Behind ALB Ingress',
      beforeMetrics: 'Idle NAT sockets dropped 8-minute queries mid-execution (`UNAVAILABLE: Keepalive`)',
      afterMetrics: 'grpc.keepAlive.enabled=true (60s) + arrow.maxBatchSize=8m -> Stable thin clients',
      howItHelped:
        'Prevented idle load-balancer disconnects while streaming 70%-capped Arrow chunks smoothly back to local Python clients.',
    },
    snippet: `--conf spark.api.mode=connect --conf spark.connect.grpc.arrow.maxBatchSize=8m --conf spark.connect.grpc.keepAlive.enabled=true`,
    gotcha:
      'Setting client `grpc_keepalive_time_ms` below the server 10s tolerance causes Spark Connect Server to kill the connection itself with `"too_many_pings"`.',
    linkedTopicId: 'spark-connect-arch',
  },
];

export const CONF_PRODUCTION_BUNDLES: SparkConfBundle[] = [
  {
    id: 'bundle-1tb-etl',
    title: 'Golden 1 TB Cloud Lakehouse Bundle',
    badge: 'RECOMMENDED DEFAULT',
    whenToUse: 'S3 / ADLS / GCS batch pipelines crunching 200 GB – 5 TB on Parquet or Delta',
    code: `# Compute (submit flags / cluster config)
--executor-cores 5 --executor-memory 20g --conf spark.executor.memoryOverhead=4g

# Runtime SQL & Adaptive Execution (PySpark)
spark.conf.set("spark.sql.files.maxPartitionBytes", 256 * 1024 * 1024)
spark.conf.set("spark.sql.files.openCostInBytes", 4 * 1024 * 1024)
spark.conf.set("spark.sql.shuffle.partitions", "2000")
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 64 * 1024 * 1024)`,
  },
  {
    id: 'bundle-heavy-skew',
    title: 'Heavy Join & Skew Resilience Bundle',
    badge: 'JOINS & SHUFFLE',
    whenToUse: 'Multi-hundred GB joins suffering from hot keys, FetchFailed, or spill',
    code: `# Static submit safety
--conf spark.reducer.maxReqsInFlight=2 --conf spark.shuffle.io.maxRetries=10 --conf spark.shuffle.io.retryWait=10s

# Runtime Skew & Shuffle Protection
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "3")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", 128 * 1024 * 1024)
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 100 * 1024 * 1024)
spark.conf.set("spark.sql.broadcastTimeout", "600")`,
  },
  {
    id: 'bundle-pyspark-arrow',
    title: 'PySpark Vectorized Arrow / ML Bundle',
    badge: 'PYTHON + PANDAS UDF',
    whenToUse: 'Pipelines executing @pandas_udf, scikit-learn/PyTorch batch scoring, or toPandas()',
    code: `# Reserve 30%+ Off-Heap Overhead for forked python.daemon + Arrow buffers!
--executor-cores 4 --executor-memory 16g --conf spark.executor.memoryOverhead=6g

spark.conf.set("spark.sql.execution.arrow.pyspark.enabled", "true")
spark.conf.set("spark.sql.execution.arrow.maxRecordsPerBatch", "10000")
spark.conf.set("spark.python.worker.reuse", "true")`,
  },
];
