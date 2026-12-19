import type { SparkConfEntry } from '../data/sparkConfData';
import type { SparkConfArticle } from '../data/sparkConfArticlesPart1';
import type {
  OfficialConfMutability,
  OfficialSparkConfItem,
} from '../data/sparkConfOfficialCatalog';

interface SectionArchProfile {
  headlineTag: string;
  subsystemName: string;
  analogy: string;
  driverMechanism: string;
  executorMechanism: string;
  linkedTopicId: string;
  sampleCodeHint?: string;
}

interface StandaloneInsight {
  headline: string;
  subheadline: string;
  recommended: string;
  storyHook: string;
  pitfall: string;
  beforeCode: string;
  beforeIssue: string;
  afterCode: string;
  afterBenefit: string;
  rule: string;
  commonMistake: string;
}

const SECTION_PROFILES: Record<string, SectionArchProfile> = {
  'Application Properties': {
    headlineTag: 'Driver & Cluster Lifecycle',
    subsystemName: 'SparkContext & Application Master',
    analogy: 'main circuit breaker and staffing ledger before the factory shifts start',
    driverMechanism:
      'Evaluated inside the Driver JVM when `SparkContext` initializes or registers resource asks with YARN, Kubernetes, or Standalone.',
    executorMechanism:
      'Propagates into container allocation envelopes, scratch disk directories, or worker graceful teardown timers.',
    linkedTopicId: 'cluster-py4j',
  },
  'Runtime Environment': {
    headlineTag: 'JVM Classpath, Python & Dependencies',
    subsystemName: 'JVM Bootstrap & Python Worker Spawner',
    analogy: 'shipping every worker the exact same toolbox and pinned Python interpreter before tasks open',
    driverMechanism:
      'Consumed before or right as `spark-submit` launches the Driver JVM to configure JAR precedence, native paths, and log redaction.',
    executorMechanism:
      'Governs worker JVM classpath resolution, `SPARK_HOME`/Python worker binaries, and unpacked `--archives` assets on every worker container.',
    linkedTopicId: 'cluster-py4j',
  },
  'Shuffle Behavior': {
    headlineTag: 'SortShuffle, Spill Disk & Netty Fetch',
    subsystemName: 'ShuffleMapStage Writer & Reducer Network Client',
    analogy: 'loading labeled shipping pallets onto NVMe docks and pulling chunks across warehouse aisles',
    driverMechanism:
      'Controls `MapOutputTrackerMaster` metadata broadcasts and stage retry policies when block fetch errors occur.',
    executorMechanism:
      'Shapes `SortShuffleWriter` disk write buffers, Netty direct-buffer pools, checksum verification, and remote block transfer limits.',
    linkedTopicId: 'shuffle-mechanics',
  },
  'Spark UI': {
    headlineTag: 'EventLog Forensics & Driver KVStore',
    subsystemName: 'AppStatusListener & History Server EventLog',
    analogy: 'flight data black box storing DAG metrics without filling cockpit storage',
    driverMechanism:
      'Controls in-memory `ElementTrackingStore` retention thresholds inside Driver Old Gen or flushes rolling compressed JSON/protobuf events.',
    executorMechanism:
      'Streams compressed per-stage task metrics and executor thread-dump triggers back over heartbeats.',
    linkedTopicId: 'spark-ui-forensics',
  },
  'Executor Metrics': {
    headlineTag: 'JVM GC & OS RSS Telemetry',
    subsystemName: 'ExecutorMetricsPoller & Heartbeat Reporter',
    analogy: 'vital-signs monitor sampling OS process tree RAM and GC counters on heartbeat ticks',
    driverMechanism:
      'Aggregates per-stage peak executor memory metrics for Stage Summary tables and EventLog recording.',
    executorMechanism:
      'Polls MXBeans and `/proc` RSS metrics either on `executor.heartbeatInterval` or tighter millisecond windows.',
    linkedTopicId: 'memory-spill',
  },
  'Compression and Serialization': {
    headlineTag: 'Codec Throughput & Kryo Byte Packing',
    subsystemName: 'SerializerInstance & Block Compression Stream',
    analogy: 'shrink-wrapping pallets tightly so fewer trucks cross the network without choking CPU packing stations',
    driverMechanism:
      'Broadcasts registered Kryo IDs and closure payloads using the configured serializer before tasks dispatch.',
    executorMechanism:
      'Compresses shuffle outputs, cached RDD partitions, and checkpoint blocks using LZ4, Zstd, or Snappy JNI buffer pools.',
    linkedTopicId: 'tungsten-codegen',
  },
  'Memory Management': {
    headlineTag: 'Unified Memory, Off-Heap & Cleaner GC',
    subsystemName: 'UnifiedMemoryManager & ContextCleaner',
    analogy: 'shared loading bay where Execution sorts and Cached tables negotiate floor space dynamically',
    driverMechanism:
      'Schedules weak-reference cleanup (`ContextCleaner`) so stale shuffle files and broadcast blocks release on time.',
    executorMechanism:
      'Enforces Execution vs Storage bounds, direct off-heap page pools, and unroll safety gates before materializing cached partitions.',
    linkedTopicId: 'memory-spill',
  },
  'Execution Behavior': {
    headlineTag: 'Task Splits, Broadcast Chunks & Committers',
    subsystemName: 'FilePartition Planner & TorrentBroadcast',
    analogy: 'chopping storage folders into evenly sized read tickets before launching workers',
    driverMechanism:
      'Plans input file splits (`openCostInBytes`), initializes broadcast chunks, and coordinates Hadoop output specs.',
    executorMechanism:
      'Fetches broadcast pieces peer-to-peer, clones thread-unsafe Hadoop configs if enabled, or ignores bad input files.',
    linkedTopicId: 'parquet-pruning',
  },
  Networking: {
    headlineTag: 'RPC Frames, Timeouts & Netty Buffers',
    subsystemName: 'TransportContext & NettyRpcEnv',
    analogy: 'highway toll timeout timers keeping control-plane envelopes separate from bulk cargo trucks',
    driverMechanism:
      'Sets heartbeat expiration timers, port retry counts, and `spark.rpc.message.maxSize` ceilings inside Driver RPC.',
    executorMechanism:
      'Manages shared Netty off-heap allocators, connection idle timeouts, and disk-spilled oversized remote block fetches.',
    linkedTopicId: 'cluster-py4j',
  },
  Scheduling: {
    headlineTag: 'TaskScheduler, Locality & Failure Isolation',
    subsystemName: 'TaskSchedulerImpl & DAGScheduler',
    analogy: 'dispatch tower balancing rack proximity, Fair share pools, and quarantining sick trucks',
    driverMechanism:
      'Drives task placement waits (`PROCESS_LOCAL -> ANY`), listener bus queue capacities, failure exclusion, and speculation.',
    executorMechanism:
      'Executes slot math (`floor(executor.cores / spark.task.cpus)`) and monitors killed tasks for runaway threads.',
    linkedTopicId: 'dag-lineage',
  },
  'Barrier Execution Mode': {
    headlineTag: 'Gang Scheduling for Distributed ML',
    subsystemName: 'BarrierCoordinator & TaskScheduler',
    analogy: 'all runners waiting at starting blocks until every lane checks in simultaneously',
    driverMechanism:
      'Verifies cluster capacity holds enough concurrent slots (`maxConcurrentTasksCheck`) before launching a barrier stage.',
    executorMechanism:
      'Holds `TaskContext.barrier()` synchronization calls across all tasks inside one stage; any failure aborts and restarts the entire gang.',
    linkedTopicId: 'mllib-pipeline',
  },
  'Dynamic Allocation': {
    headlineTag: 'Autoscaling & Shuffle Pinning',
    subsystemName: 'ExecutorAllocationManager',
    analogy: 'hiring extra forklifts during rush hour and parking idle ones without throwing away half-packed pallets',
    driverMechanism:
      'Polls backlogged pending tasks every second and asks Kubernetes or YARN for extra executors up to `maxExecutors`.',
    executorMechanism:
      'Preserves executors holding active shuffle blocks unless an External Shuffle Service or block decommission offload exists.',
    linkedTopicId: 'cluster-py4j',
  },
  'Thread Configurations': {
    headlineTag: 'Netty Server, Client & RPC Thread Pools',
    subsystemName: 'TransportConf Thread Pool Sizer',
    analogy: 'dedicated mailroom clerks handling incoming fetch calls separately from task worker threads',
    driverMechanism:
      'Sizes independent RPC server/client/dispatcher pools capped at 8 threads by default unless core count overrides it.',
    executorMechanism:
      'Separates shuffle Netty socket I/O threads from compute task slots so congested fetches don\'t stall CPU work.',
    linkedTopicId: 'shuffle-mechanics',
  },
  'Spark Connect: Server Configuration': {
    headlineTag: 'Spark 4.x Thin-Client gRPC & Arrow IPC',
    subsystemName: 'SparkConnectService & gRPC StreamHandler',
    analogy: 'sending compact blueprints over a phone call instead of dragging the entire compiler to the server',
    driverMechanism:
      'Parses incoming Protobuf Relation trees, manages per-session state, and enriches error traces sent back to IDE clients.',
    executorMechanism:
      'Streams encoded Arrow batches capped under `arrow.maxBatchSize` back through the Connect server to Python clients.',
    linkedTopicId: 'spark-connect-arch',
  },
  'Spark SQL: Runtime SQL Configuration': {
    headlineTag: 'Session-Mutable Catalyst & AQE Controls',
    subsystemName: 'Catalyst Optimizer & Physical Planner (SQLConf)',
    analogy: 'live cockpit switches you can flip between queries inside a notebook without rebooting engines',
    driverMechanism:
      'Re-evaluated per query inside `SparkSession.sessionState`; governs Catalyst pushdowns, AQE stage splits, Parquet/ORC/Delta I/O, and Arrow UDF batching.',
    executorMechanism:
      'Compiles selected physical nodes (`WholeStageCodegen`, `BroadcastHashJoin`, vectorized Parquet readers) directly per query plan.',
    linkedTopicId: 'catalyst-optimizer',
  },
  'Spark SQL: Static SQL Configuration': {
    headlineTag: 'Cross-Session Immutable Engine Bindings',
    subsystemName: 'SharedState & StaticSQLConf Boot Registry',
    analogy: 'structural steel beams bolted down when the SparkContext boots — locked across all sessions',
    driverMechanism:
      'Locked inside `SparkContext` / `SharedState` before any user `SparkSession` runs; mutating via `SET` or `spark.conf.set()` raises an error.',
    executorMechanism:
      'Applies uniformly across every session sharing that application cluster (e.g., cached batch serializers and SQL extensions).',
    linkedTopicId: 'catalog-tables',
  },
  'Spark Streaming': {
    headlineTag: 'DStream Micro-Batch & Receiver Controls',
    subsystemName: 'StreamingContext JobGenerator & BlockGenerator',
    analogy: 'conveyor timer slicing continuous incoming network streams into fixed micro-batch buckets',
    driverMechanism:
      'Controls rate-limiting backpressure, write-ahead logs (WAL), and metadata checkpoint retention.',
    executorMechanism:
      'Batches received stream chunks into Spark blocks safely within storage memory.',
    linkedTopicId: 'structured-streaming',
  },
  'SparkR (deprecated)': {
    headlineTag: 'Legacy R Runtime Bridge',
    subsystemName: 'SparkR Backend Socket & Arrow R Bridge',
    analogy: 'legacy side-door socket connecting R scripts into Spark JVM contexts (deprecated in modern pipelines)',
    driverMechanism:
      'Tunes local R-to-JVM socket timeouts and connection ceilings.',
    executorMechanism:
      'Controls Arrow or native R worker invocation limits when legacy R UDFs run.',
    linkedTopicId: 'cluster-py4j',
  },
  GraphX: {
    headlineTag: 'Distributed Vertex & Edge Pregel Engine',
    subsystemName: 'GraphX EdgePartition & Pregel Loop',
    analogy: 'routing iterative graph messages across partitioned edge lists without overflowing old RDD checkpoints',
    driverMechanism:
      'Tracks lineage depth and checkpoint intervals during iterative Pregel hops.',
    executorMechanism:
      'Manages EdgePartition array allocations; heavily sensitive to Kryo registration for graph vertex objects.',
    linkedTopicId: 'graph-analytics',
  },
  'Environment Variables': {
    headlineTag: 'OS-Level Pre-JVM Bootstrap (spark-env.sh)',
    subsystemName: 'Shell Launch Environment (Before spark-submit Boots JVM)',
    analogy: 'configuring the room power supply and Python path before flipping on Spark\'s JVM',
    driverMechanism:
      'Loaded once by shell wrappers (`conf/spark-env.sh`) prior to JVM startup; note `spark.*` properties often override `PYSPARK_*` counterparts.',
    executorMechanism:
      'Sets worker node local scratch directories (`SPARK_LOCAL_DIRS`), network interfaces (`SPARK_LOCAL_IP`), and OS Python defaults.',
    linkedTopicId: 'cluster-py4j',
  },
  'Push-Based Shuffle (Server)': {
    headlineTag: 'ESS Server-Side Push Merge Coordinator',
    subsystemName: 'RemoteBlockPushResolver on External Shuffle Service',
    analogy: 'pre-sorting incoming mail sacks at regional hubs before recipients ask for them',
    driverMechanism:
      'Coordinates fallback merge timers when map tasks push shuffle blocks eagerly.',
    executorMechanism:
      'External Shuffle Service threads merge pushed partition blocks sequentially onto local node disks to cut random small reads.',
    linkedTopicId: 'shuffle-mechanics',
  },
  'Push-Based Shuffle (Client)': {
    headlineTag: 'Mapper Push Threads & Merger Selection',
    subsystemName: 'ShuffleBlockPusher Client Pool',
    analogy: 'delivery trucks pre-pushing shuffle chunks asynchronously while compute continues',
    driverMechanism:
      'Selects reliable merge target hosts per stage; disables push automatically if merger availability drops too low.',
    executorMechanism:
      'Enqueues non-blocking Netty push requests capped by in-flight size budgets so push overhead never stalls map computation.',
    linkedTopicId: 'shuffle-mechanics',
  },
};

const CURATED_STANDALONE: Record<string, StandaloneInsight> = {
  'spark.memory.offHeap.enabled': {
    headline: 'spark.memory.offHeap.enabled: Escaping JVM Garbage Collection Without Blowing Container Limits',
    subheadline: 'When Unsafe off-heap pools stop Stop-The-World GC pauses — and why forgetting to shrink -Xmx crashes pods with Exit 137.',
    recommended: 'true alongside explicit spark.memory.offHeap.size (and reduced executor.memory)',
    storyHook:
      'Your executors pack wide joins and large `UnsafeExternalSorter` buffers fast — except every 90 seconds G1GC pauses the whole JVM to scan gigabytes of cached objects.\n\nMoving Execution and Storage buffers off-heap via `spark.memory.offHeap.enabled=true` takes that memory completely out of JVM garbage collector eyesight. Here is the trap: off-heap RAM stacks *on top of* `-Xmx` heap inside your Linux cgroup container, not inside it.',
    pitfall:
      'Enabling off-heap without deducting `offHeap.size` from `spark.executor.memory` (or bumping container memory limits) causes Linux OOM-Killer to terminate the pod instantly with Exit Code 137.',
    beforeCode: `# Turns off-heap ON with 0 size or forgets to lower -Xmx container budget!
spark-submit --executor-memory 24g --conf spark.memory.offHeap.enabled=true job.py`,
    beforeIssue: 'With size=0, off-heap does nothing; adding 8g off-heap onto a 24g container cap pushes pod RSS over Kubernetes cgroups.',
    afterCode: `spark-submit \\
  --executor-memory 18g \\
  --conf spark.memory.offHeap.enabled=true \\
  --conf spark.memory.offHeap.size=8g \\
  --conf spark.executor.memoryOverhead=4g \\
  job.py`,
    afterBenefit: 'Cuts GC pause time dramatically while holding total container RSS safely inside node pod limits.',
    rule: 'Total Pod RAM = executor.memory + offHeap.size + executor.memoryOverhead + pyspark.memory.',
    commonMistake: 'Turning on `spark.memory.offHeap.enabled=true` while leaving `spark.memory.offHeap.size=0` (throws an exception or allocates nothing).',
  },
  'spark.memory.offHeap.size': {
    headline: 'spark.memory.offHeap.size: Sizing Direct Off-Heap RAM for Tungsten and Shuffle Buffers',
    subheadline: 'Reserve explicit native byte ceilings so Unified Memory uses zero-GC off-heap pages predictably.',
    recommended: '2g–8g matching container budget (only active when offHeap.enabled=true)',
    storyHook:
      'Tungsten stores binary `UnsafeRow` records using raw memory pointers rather than Java heap objects. Setting `spark.memory.offHeap.size` carves out a hard native ceiling via Java `Unsafe.allocateMemory` for execution sorts, aggregations, and off-heap cache storage.\n\nIf you forget this knob defaults to `0`, flipping `offHeap.enabled=true` buys nothing — and setting it larger than spare OS node RAM triggers kernel OOM kills.',
    pitfall:
      'Counted directly inside `spark.executor.memoryOverhead` / container cgroup footprint, completely separate from JVM heap `-Xmx`.',
    beforeCode: `--executor-memory 24g --conf spark.memory.offHeap.enabled=true  # Fails or starves with size=0`,
    beforeIssue: 'Zero off-heap bytes reserved — Execution still churns JVM heap or fails off-heap allocator checks.',
    afterCode: `--executor-memory 16g --conf spark.memory.offHeap.enabled=true --conf spark.memory.offHeap.size=6g`,
    afterBenefit: 'Gives Tungsten 6 GB of direct zero-GC scratch memory while reserving total node headroom properly.',
    rule: 'Shrink spark.executor.memory proportionally whenever you allocate positive spark.memory.offHeap.size.',
    commonMistake: 'Expecting `offHeap.size` to cover Python UDF/Arrow worker memory — Python uses separate process RSS accounted under `memoryOverhead` or `executor.pyspark.memory`.',
  },
  'spark.shuffle.service.enabled': {
    headline: 'spark.shuffle.service.enabled: Surviving Executor Deaths and Autoscaling Scale-Downs',
    subheadline: 'Handing shuffle file custody to a cluster node daemon so idle executors can exit without breaking downstream stages.',
    recommended: 'true on shared YARN/Standalone clusters; prefer shuffleTracking + decommission on Kubernetes',
    storyHook:
      'In Spark, shuffle map outputs belong to the node that wrote them, yet by default the Executor JVM itself serves those files. If dynamic allocation kills an idle executor — or an OOM crashes it right after Stage 0 wraps up — downstream reducers hit `FetchFailedException` and replay Stage 0 from scratch.\n\nEnabling `spark.shuffle.service.enabled=true` delegates serving `.data`/`.index` files to a long-running auxiliary service (`spark_shuffle` on NodeManager port 7337) that lives outside executor JVMs.',
    pitfall:
      'Spark config alone does nothing unless cluster admins first installed the matching External Shuffle Service JAR inside YARN NodeManagers (or Standalone Workers).',
    beforeCode: `--conf spark.dynamicAllocation.enabled=true --conf spark.shuffle.service.enabled=false --conf spark.dynamicAllocation.shuffleTracking.enabled=false`,
    beforeIssue: 'Dynamic allocation cannot reclaim idle executors carrying shuffle files — or kills them and breaks downstream Fetch requests.',
    afterCode: `# YARN / Standalone with installed ESS on port 7337:
--conf spark.shuffle.service.enabled=true --conf spark.dynamicAllocation.enabled=true`,
    afterBenefit: 'Lets executors exit the moment tasks finish while the node daemon serves their shuffle blocks reliably.',
    rule: 'On YARN/Standalone, pair dynamic allocation with ESS; on Kubernetes without ESS, enable shuffleTracking + decommissioning.',
    commonMistake: 'Setting `spark.shuffle.service.enabled=true` on plain Kubernetes pods where no DaemonSet exists — every shuffle fetch immediately hangs timing out on port 7337.',
  },
  'spark.shuffle.sort.bypassMergeThreshold': {
    headline: 'spark.shuffle.sort.bypassMergeThreshold: Skipping Expensive TimSort When Partition Counts Stay Small',
    subheadline: 'Why reduce counts above 200 jump from fast hash-bucket streaming into spill-heavy ExternalSorter merge sorts.',
    recommended: 'Default 200 (raise to 400–600 cautiously if NVMe disk handles temp file fan-out)',
    storyHook:
      'Your stage has no map-side aggregation — just a plain `repartition(190)` or `join`. Because 190 sits below `bypassMergeThreshold=200`, Spark skips sorting keys entirely, writes directly to 190 open partition streams, and concatenates them fast.\n\nBump partitions to 201, and Spark quietly flips strategies into `SortShuffleWriter` — sorting millions of records purely to order partition IDs!',
    pitfall:
      'Raising this threshold wildly (`2000+`) opens 2,000 simultaneous write file buffers per task (`cores × 2000` handles), exhausting Linux `ulimit -n` file descriptors and native `32k` write buffers.',
    beforeCode: `# 205 partitions drops out of bypass path into unnecessary sort buffering!
spark-submit --conf spark.sql.shuffle.partitions=205 job.py`,
    beforeIssue: '205 > 200 disables BypassMergeSortShuffleWriter even when downstream needs zero key ordering.',
    afterCode: `# Either fit below 200 for tiny shuffles, or stay safely in SortShuffle on huge shuffles:
spark-submit --conf spark.shuffle.sort.bypassMergeThreshold=200 --conf spark.sql.shuffle.partitions=200 job.py`,
    afterBenefit: 'Eliminates map-side sorting overhead on <200-partition non-aggregating shuffles without file descriptor exhaustion.',
    rule: 'Default 200 exists for a reason: every partition in bypass mode allocates an open OutputStream buffer simultaneously.',
    commonMistake: 'Expecting `bypassMergeThreshold` to speed up `groupBy().count()` or `reduceByKey()` — any map-side combine/aggregation already skips bypass mode.',
  },
  'spark.sql.ansi.enabled': {
    headline: 'spark.sql.ansi.enabled: Catching Overflow and Bad Casts Early Instead of Silent NULL Data Corruption',
    subheadline: 'Why Spark 4.0 enables strict ANSI SQL semantics by default — stopping silent string-to-int NULL losses and overflow wraparounds.',
    recommended: 'true (Spark 4.0+ default); use explicit try_cast / try_divide on dirty columns',
    storyHook:
      'For years in Spark 2 and 3, inserting `"abc"` into an `INT` column or dividing by zero stamped `NULL` onto millions of rows without warning, letting corrupt ETL outputs slip straight into Finance dashboards undetected.\n\nEnabling `spark.sql.ansi.enabled=true` (now default in Spark 4.0+) locks down SQL semantics: bad casts, numeric overflows, out-of-bounds array indexing, and divide-by-zero abort immediately instead of poisoning downstream metrics.',
    pitfall:
      'Upgrading legacy Spark 3 notebooks onto Spark 4 with sloppy `"unknown".cast("int")` logic immediately throws `CAST_INVALID_INPUT` unless refactored to `try_cast()`.',
    beforeCode: `df.withColumn("qty", F.col("raw_qty").cast("int"))  # Crashes on "N/A" when ANSI=true; drops nulls quietly when false`,
    beforeIssue: 'Unsafe implicit casts break strict pipelines or turn corrupt inputs into NULL undetected.',
    afterCode: `spark.conf.set("spark.sql.ansi.enabled", "true")
df.withColumn("qty", F.try_cast("raw_qty", "int"))  # Quarantines dirty strings deliberately`,
    afterBenefit: 'Enforces bank-grade arithmetic safety globally while handling dirty source fields via explicit `try_*` functions.',
    rule: 'Keep ANSI mode enabled for data integrity; use `try_cast`, `try_divide`, `try_element_at` where bad inputs are expected.',
    commonMistake: 'Flipping `spark.sql.ansi.enabled=false` globally just to silence one dirty CSV column — hides real bugs across all joins and math.',
  },
  'spark.sql.cbo.enabled': {
    headline: 'spark.sql.cbo.enabled: Teaching Catalyst Real Table Size Stats for Better Multi-Way Joins',
    subheadline: 'Why Catalyst guesses blindly on Parquet/Hive joins without ANALYZE TABLE statistics — and when CBO picks smarter join orders.',
    recommended: 'true on Hive/Delta star-schema multi-joins where ANALYZE TABLE runs regularly',
    storyHook:
      'Join four tables (`Orders -> Customers -> Regions -> Promos`) and Catalyst normally joins strictly left-to-right unless size estimates tell it `Orders ⋈ Promos` filters 99% of rows up front.\n\nTurning on `spark.sql.cbo.enabled=true` lets Catalyst read row counts, histograms, and `NDV` column stats from the metastore — shrinking intermediate shuffle footprints before Stage 1 even runs.',
    pitfall:
      'Stale `ANALYZE TABLE` statistics are worse than none: if table size grew 50x since last month, CBO can mis-trigger a huge BroadcastHashJoin and OOM executors.',
    beforeCode: `-- Joins follow textual query order blindly even when late filter shrinks rows 100x!
spark.conf.set("spark.sql.cbo.enabled", "false")`,
    beforeIssue: 'Catalyst pushes giant early join outputs across shuffles before applying selective filters.',
    afterCode: `spark.sql("ANALYZE TABLE orders COMPUTE STATISTICS FOR ALL COLUMNS")
spark.conf.set("spark.sql.cbo.enabled", "true")
spark.conf.set("spark.sql.cbo.joinReorder.enabled", "true")`,
    afterBenefit: 'Lets Catalyst plan smallest-intermediate-first join trees backed by actual column cardinality.',
    rule: 'Only enable CBO alongside fresh automated `ANALYZE TABLE` jobs (or let AQE handle runtime join flips dynamically).',
    commonMistake: 'Flipping `cbo.enabled=true` without running `ANALYZE TABLE` — Catalyst sees zero column stats and gains nothing.',
  },
  'spark.sql.sources.partitionOverwriteMode': {
    headline: 'spark.sql.sources.partitionOverwriteMode: Preventing STATIC Overwrite From Wiping Your Entire Table History',
    subheadline: 'The single config change that stops insertInto().overwrite from deleting untouched years of Parquet partitions.',
    recommended: 'DYNAMIC when writing backfills with insertInto(); prefer Delta replaceWhere where possible',
    storyHook:
      'An engineer backfills `date=2026-04-01` using `df.write.mode("overwrite").insertInto("events_partitioned")` under Spark\'s default `STATIC` mode.\n\nFive minutes later, the last three years (`2023..2026`) vanish completely from S3. Why? In `STATIC` mode, Spark deletes the *entire target table directory* before writing Tuesday\'s single partition.',
    pitfall:
      'Setting `DYNAMIC` fixes `insertInto()` and SQL `INSERT OVERWRITE`, yet note: `.write.partitionBy("dt").mode("overwrite").parquet(path)` STILL respects `partitionOverwriteMode` — unless a downstream failure leaves partial orphan files without ACID transactions.',
    beforeCode: `# DEFAULT = STATIC -> Deletes ALL historical partitions even when input only contains today!
df_today.write.mode("overwrite").insertInto("lake.events")`,
    beforeIssue: 'Wipes every historical partition folder prior to writing incoming rows — catastrophic production data loss.',
    afterCode: `spark.conf.set("spark.sql.sources.partitionOverwriteMode", "dynamic")
df_today.write.mode("overwrite").insertInto("lake.events")`,
    afterBenefit: 'Deletes and replaces ONLY the specific partition combinations present inside `df_today`.',
    rule: 'Set partitionOverwriteMode=dynamic before partitioned overwrites (or switch to Delta `replaceWhere` for atomic rollback).',
    commonMistake: 'Expecting `dynamic` mode to prune partitions missing from your input DataFrame when your job *meant* to clear empty partitions.',
  },
  'spark.hadoop.mapreduce.fileoutputcommitter.algorithm.version': {
    headline: 'FileOutputCommitter Algorithm v1 vs v2: Cloud Speed vs Task-Failure Correctness Risks',
    subheadline: 'Why v2 speeds up S3/HDFS renames at commit time — and the exact duplicate-data corruption bug warned in MAPREDUCE-7282.',
    recommended: 'Stay on v1 (or S3A Magic Committer / Delta Lake ACID) when speculative/task failures matter',
    storyHook:
      'With default FileOutputCommitter v1, the Driver spends minutes serially renaming thousands of staged part-files from `_temporary` when a huge job wraps up. Engineers find `algorithm.version=2` online because v2 skips final Driver staging — each task moves files directly on task commit!\n\nThen Task #44 dies mid-stage *after* another worker fails on speculative retry or stage replay, leaving stale un-rolled-back parquet fragments sitting right inside live production folders (`MAPREDUCE-7282`).',
    pitfall:
      'Because S3 renames are full object copies + deletes, v1 feels slow on thousands of files — yet naked v2 has NO atomic abort guarantee if a job dies halfway.',
    beforeCode: `# Dangerous speed hack on flaky Spot clusters writing non-ACID raw Parquet:
--conf spark.hadoop.mapreduce.fileoutputcommitter.algorithm.version=2`,
    beforeIssue: 'Failed tasks/stage aborts leave half-written dirty Parquet files visible directly inside target tables.',
    afterCode: `# Prefer Delta/Iceberg atomic commit logs, or keep safe committer v1 + fewer clean partitions:
--conf spark.hadoop.mapreduce.fileoutputcommitter.algorithm.version=1`,
    afterBenefit: 'Protects readers from partial uncommitted task outputs; pair with Lakehouse formats or S3A Magic Committer for speed.',
    rule: 'Never trade silent partial-file corruption (`v2`) for speed — solve S3 rename latency using Delta Lake or Magic Committer.',
    commonMistake: 'Using v2 + `spark.speculation=true` together without an ACID table format — creates subtle corrupt/duplicate part files on aborted attempts.',
  },
  'spark.sql.execution.bypassPartialAggregation': {
    headline: 'spark.sql.execution.bypassPartialAggregation: Skipping Useless Pre-Shuffle HashMaps on High-Cardinality GroupBys',
    subheadline: 'Why two-phase Partial+Final aggregation wastes Executor CPU when almost every input key is unique.',
    recommended: 'true strictly for high-cardinality non-DISTINCT groupBy aggregations; default false',
    storyHook:
      'Group 1 billion rows by `country` (200 keys) and pre-shuffle Partial Aggregation shrinks network shuffle data 99.9%. Now flip the query: group 1 billion rows by `session_uuid` where every key hits only 1 or 2 rows.\n\nExecutors allocate huge `HashAggregate` hash tables in Stage 0, fail to compress rows (`reduction ratio ~ 1:1`), spill partial maps to disk anyway, and still shuffle nearly 100% of data across Stage 1.',
    pitfall:
      'Setting `true` hurts low-cardinality queries (`groupBy("region").sum()`) massively by skipping map-side reduction and flooding the network shuffle.',
    beforeCode: `# Default Partial+Final builds and spills 50M-key hash tables twice on high-cardinality UUID keys:
spark.conf.set("spark.sql.execution.bypassPartialAggregation", "false")`,
    beforeIssue: 'Stage 0 wastes Executor heap/spill building partial hash buckets that drop almost zero rows.',
    afterCode: `# Per-query toggle ahead of high-cardinality user_id / session_id aggregations (Spark 4.3+):
spark.conf.set("spark.sql.execution.bypassPartialAggregation", "true")`,
    afterBenefit: 'Skips wasted Stage 0 HashAggregate memory allocation and streams straight through shuffle into one Complete aggregation.',
    rule: 'Use only when group cardinality approaches row count (low reduction ratio) and query contains NO `DISTINCT` aggregates.',
    commonMistake: 'Enabling globally in cluster defaults — slows normal KPI rollup queries down by 10x shuffle network inflation.',
  },
  'spark.sql.mapKeyDedupPolicy': {
    headline: 'spark.sql.mapKeyDedupPolicy: Fail Fast vs LAST_WIN on Duplicate Map Keys',
    subheadline: 'Control how create_map(), map_from_arrays(), and map_concat() behave when duplicate keys collide inside rows.',
    recommended: 'EXCEPTION (default) for data integrity; LAST_WIN for event overlay normalization',
    storyHook:
      'Combining two event attribute maps with `map_concat(defaults_map, overrides_map)` seems obvious — until Spark throws `DUPLICATE_MAP_KEY` at row #4,000,000 because one key (`"tier"`) existed in both maps.\n\nBy default Spark protects map integrity (`EXCEPTION`), yet overlay patterns deliberately intend `overrides_map` to overwrite `defaults_map`.',
    pitfall:
      'Setting `LAST_WIN` globally hides accidental duplicate joins or corrupted array-to-map builds that should raise alarms in billing pipelines.',
    beforeCode: `df.withColumn("merged", F.map_concat("base_tags", "override_tags"))  # Crashes on DUPLICATE_MAP_KEY!`,
    beforeIssue: 'Strict default aborts entire stage on any duplicate key between merged maps.',
    afterCode: `spark.conf.set("spark.sql.mapKeyDedupPolicy", "LAST_WIN")
df.withColumn("merged", F.map_concat("base_tags", "override_tags"))`,
    afterBenefit: 'Ensures later keys predictably supersede earlier keys across `create_map`, `map_from_arrays`, and `map_concat`.',
    rule: 'Scope `LAST_WIN` narrowly around intentional override merges and restore `EXCEPTION` immediately after.',
    commonMistake: 'Forgetting to reset back to `EXCEPTION` inside long-lived interactive sessions or notebooks.',
  },
  'spark.sql.session.timeZone': {
    headline: 'spark.sql.session.timeZone: Fixing Silent UTC vs Local Time Shifts Across Teams',
    subheadline: 'Why Spark renders Timestamps differently on US laptops vs European servers unless region IDs are pinned.',
    recommended: 'Always pin explicit UTC or region IDs (America/Los_Angeles), never 3-letter abbreviations',
    storyHook:
      'Parquet stores Spark timestamps internally as absolute instants (microseconds since UTC epoch). Yet when SQL casts `"2026-06-15 00:00:00"` without an offset or extracts `hour(ts)`, Spark uses `spark.sql.session.timeZone` — defaulting to whatever system clock the host JVM boots in!\n\nRunning locally in New York outputs `"2026-06-15"`, while running the same notebook on a UTC cloud container shifts late-evening rows into the next day.',
    pitfall:
      'Three-letter short names like `PST` or `EST` are ambiguous (`IST` = India, Israel, or Ireland!) and fail across Daylight Saving Time transitions.',
    beforeCode: `# Relies on local OS timezone -> laptop run != prod cloud cluster partition dates!
df.withColumn("dt", F.to_date("event_ts"))`,
    beforeIssue: 'Timestamps near midnight cross day boundaries inconsistently depending on worker OS timezone.',
    afterCode: `spark.conf.set("spark.sql.session.timeZone", "UTC")
df.withColumn("dt", F.to_date("event_ts"))`,
    afterBenefit: 'Guarantees identical day boundaries and cast offsets across every developer laptop and cloud executor.',
    rule: 'Standardize batch ETL pipelines on `UTC`; use full IANA `Area/City` strings when business reporting requires regional DST.',
    commonMistake: 'Passing legacy 3-letter timezones (`PST`, `IST`) instead of `' + '`UTC` or `America/New_York`.',
  },
  'spark.io.compression.codec': {
    headline: 'spark.io.compression.codec: Balancing CPU Speed (lz4) Against Disk/Network Footprint (zstd)',
    subheadline: 'Choosing internal shuffle and RDD cache codecs — where Zstd saves NVMe space and LZ4 wins pure latency.',
    recommended: 'lz4 (default) for fast NVMe clusters; zstd for tight scratch disks or multi-TB shuffles',
    storyHook:
      'Shuffle intermediate files (`SortShuffleWriter`), broadcast pieces, cached serialized RDDs, and EventLogs all stream through `spark.io.compression.codec`. Note this setting governs **internal Spark scratch buffers**, separate from Parquet output file compression (`spark.sql.parquet.compression.codec`).\n\nDefault `lz4` rips through gigabytes at RAM speed, yet huge multi-terabyte joins on small ephemeral cloud SSDs can still run out of `/tmp` space — where switching internal shuffle compression to `zstd` shrinks scratch usage 25–40% for mild CPU cost.',
    pitfall:
      'Picking `snappy` rarely helps over `lz4`, and tuning `zstd.level` too high (e.g. `12+`) stalls shuffle mappers waiting on compression threads.',
    beforeCode: `# Giant 8 TB shuffle runs out of /tmp SSD quota with lighter LZ4 frames:
--conf spark.io.compression.codec=lz4`,
    beforeIssue: 'Large intermediate `.data` shuffle blocks fill local executor ephemeral volumes and fail with No space left on device.',
    afterCode: `# Shrinks internal shuffle & spill footprint ~30% on tight scratch SSDs:
--conf spark.io.compression.codec=zstd --conf spark.io.compression.zstd.level=1`,
    afterBenefit: 'Cuts local `/tmp` disk pressure and Netty bytes transferred while keeping Zstd at fast level 1.',
    rule: 'Keep `lz4` when local NVMe headroom is plentiful; switch to `zstd` level 1–3 when disk space or network egress caps bind you.',
    commonMistake: 'Confusing `spark.io.compression.codec` with Parquet output file compression (`spark.sql.parquet.compression.codec`).',
  },
  'spark.scheduler.mode': {
    headline: 'spark.scheduler.mode (FIFO vs FAIR): Stopping Heavy Batch Queries from Starving Fast Interactive Notebooks',
    subheadline: 'Sharing one multi-user Driver SparkContext safely across concurrent threads using Fair Scheduler pools.',
    recommended: 'FIFO (default) for single-job batch; FAIR + fairscheduler.xml for shared BI / JDBC Thrift servers',
    storyHook:
      'On a shared JDBC ThriftServer or multi-notebook app sharing one `SparkContext`, User A kicks off a 45-minute 2 TB backfill. Three seconds later, User B runs a 2-second lookup.\n\nUnder default `FIFO` scheduling, User B\'s 10 tiny tasks sit frozen behind User A\'s 8,000-task backfill queue for 44 minutes. Switching to `FAIR` slices executor slots round-robin across jobs so tiny queries finish in 3 seconds while the big job wraps around them.',
    pitfall:
      'Within separate Python processes or Spark applications (`YARN/K8s` queues), `spark.scheduler.mode` does nothing — it strictly schedules concurrent jobs submitted *to the same `SparkContext`*.',
    beforeCode: `# User B's 2-second BI query blocks for 45 minutes behind User A's 8,000-task stage:
--conf spark.scheduler.mode=FIFO`,
    beforeIssue: 'First job monopolizes 100% cluster slots until its last task drains.',
    afterCode: `# Multi-user shared Driver / Thrift Server with per-thread fair pools:
spark-submit --conf spark.scheduler.mode=FAIR shared_server.py
# Inside user thread: sc.setLocalProperty("spark.scheduler.pool", "fast_queries")`,
    afterBenefit: 'Runs interactive queries with near-instant latency concurrently alongside heavy background pipelines.',
    rule: 'Use `FAIR` plus `sc.setLocalProperty("spark.scheduler.pool", ...)` on shared multi-thread drivers and Thrift Servers.',
    commonMistake: 'Expecting `FAIR` to allocate slots between *two separate* `spark-submit` jobs — configure YARN/Kubernetes queues for cross-app sharing.',
  },
};

function inferRecommendedValue(item: OfficialSparkConfItem): string {
  const key = item.key.toLowerCase();
  const cur = CURATED_STANDALONE[item.key];
  if (cur) return cur.recommended;
  if (key.includes('enabled') || key.endsWith('.compress') || key.endsWith('reuse')) {
    return item.defaultVal === 'true'
      ? 'Keep true unless compatibility or memory profiling shows overhead'
      : 'Enable selectively when workload telemetry confirms gain';
  }
  if (key.includes('timeout')) return 'Size safely past peak GC / cloud stall window (with unit: s / min)';
  if (key.includes('memory') || key.includes('size') || key.includes('bytes') || key.includes('threshold')) {
    return 'Explicitly specify unit (m / g) tuned against container headroom';
  }
  if (key.includes('codec')) return 'lz4 (speed) or zstd (tight disk / network budget)';
  if (key.includes('threads')) return 'Match disk/NIC concurrency (typically 4–8; avoid oversubscribing cores)';
  return `Default: ${item.defaultVal} — tune only when Spark UI highlights a bottleneck here`;
}

function buildCodePair(
  item: OfficialSparkConfItem,
  profile: SectionArchProfile,
  insight?: StandaloneInsight
): { beforeCode: { title: string; code: string; issue: string }; afterCode: { title: string; code: string; benefit: string } } {
  if (insight) {
    return {
      beforeCode: {
        title: 'Common Default / Misconfigured Pattern',
        code: insight.beforeCode,
        issue: insight.beforeIssue,
      },
      afterCode: {
        title: 'Production Pattern',
        code: insight.afterCode,
        benefit: insight.afterBenefit,
      },
    };
  }

  const key = item.key;
  const mut: OfficialConfMutability = item.mutability;
  const rawDefault = item.defaultVal.trim();
  const isProseDefault =
    rawDefault.length > 22 ||
    /[\s*,()]/.test(rawDefault) ||
    rawDefault.toLowerCase().includes('none') ||
    rawDefault.toLowerCase().includes('not set');

  const sampleVal =
    rawDefault === 'false'
      ? 'true'
      : rawDefault === 'true'
        ? 'false'
        : isProseDefault
          ? '<value-with-unit>'
          : rawDefault;

  if (mut === 'Env Variable') {
    return {
      beforeCode: {
        title: 'Missing OS Bootstrap / Conflicted Host Paths',
        code: `# ${key} unset -> relies on unpredictable node OS defaults when launching cluster JVMs`,
        issue: `Different worker hosts may pick up mismatched local paths, Python runtimes, or IPs before Spark boots.`,
      },
      afterCode: {
        title: `Pinned Inside conf/spark-env.sh (${profile.headlineTag})`,
        code: `# Add inside conf/spark-env.sh (chmod +x) BEFORE spark-submit / cluster start:\nexport ${key}="/opt/spark/custom_value"`,
        benefit: `Applies across node shell launches before JVMs allocate (note matching spark.* properties take precedence where defined).`,
      },
    };
  }

  if (mut === 'Static SQL' || mut === 'JVM / Deploy-Time') {
    return {
      beforeCode: {
        title: `Attempting Runtime spark.conf.set() on ${mut} Key`,
        code: `# Breaks or has zero effect AFTER Driver/Executor JVMs already booted!\nspark.conf.set("${key}", "${sampleVal}")`,
        issue:
          mut === 'Static SQL'
            ? `Throws AnalysisException ("Cannot modify the value of a static config") because ${key} locks into SharedState at boot.`
            : `Ignored or fails after JVM startup because ${key} governs process launch / SharedState allocation before your Python script runs.`,
      },
      afterCode: {
        title: 'Applied Before Context Launch (spark-submit / Builder)',
        code: `spark-submit \\\n  --conf "${key}=${sampleVal}" \\\n  pipeline.py\n\n# Or via spark-defaults.conf:\n# ${key}   ${sampleVal}`,
        benefit: `Locks into ${profile.subsystemName} deterministically prior to Stage 0 allocation and appears under :4040 Environment tab.`,
      },
    };
  }

  if (mut === 'Runtime SQL') {
    return {
      beforeCode: {
        title: 'Running Unverified Global Default Without Session Audit',
        code: `# Leaves ${key} on cluster default (${item.defaultVal})\ndf = spark.read.parquet("s3a://lake/events/")`,
        issue: `Applies uniform default behavior (${item.defaultVal}) regardless of partition volume, skew, or session safety needs.`,
      },
      afterCode: {
        title: 'Scoped Dynamically per SparkSession at Runtime',
        code: `# Safe to inspect & toggle live per notebook / query without restarting cluster:\nprint(spark.conf.get("${key}", "${item.defaultVal}"))\nspark.conf.set("${key}", "${sampleVal}")`,
        benefit: `Takes effect immediately on the next Catalyst / physical plan compilation without rebuilding your SparkContext.`,
      },
    };
  }

  return {
    beforeCode: {
      title: 'Uncoordinated Cluster Baseline',
      code: `# Leaves ${key} at built-in Spark default (${item.defaultVal})\nspark = SparkSession.builder.appName("prod-etl").getOrCreate()`,
      issue: `Assumes default cluster tolerance (${item.defaultVal}), which may leave headroom or stability tuning unused under heavy scale.`,
    },
    afterCode: {
      title: 'Explicit SparkConf / CLI Submit Override',
      code: `spark = (\n    SparkSession.builder\n    .config("${key}", "${sampleVal}")\n    .getOrCreate()\n)\n# Verify active setting at runtime via Spark UI (:4040) -> Environment tab`,
      benefit: `Explicitly overrides spark-defaults.conf so ${profile.subsystemName} uses your exact production value.`,
    },
  };
}

export function buildOfficialConfDeepDive(item: OfficialSparkConfItem): {
  entry: SparkConfEntry;
  article: SparkConfArticle;
} {
  const profile =
    SECTION_PROFILES[item.section] || SECTION_PROFILES['Application Properties'];
  const insight = CURATED_STANDALONE[item.key];
  const recommended = inferRecommendedValue(item);
  const { beforeCode, afterCode } = buildCodePair(item, profile, insight);

  const mutabilityLabel: SparkConfEntry['mutability'] =
    item.mutability === 'Runtime SQL'
      ? 'Runtime (spark.conf.set Allowed)'
      : 'Static (Set Before JVM Boot)';

  const mutabilityAdvice =
    item.mutability === 'Runtime SQL'
      ? `**Scope — Runtime Mutable:** Because \`${item.key}\` lives inside session-level \`SQLConf\`, you can check \`spark.conf.get("${item.key}")\` or flip it dynamically per notebook cell via \`spark.conf.set()\` and SQL \`SET\`.`
      : item.mutability === 'Static SQL'
        ? `**Scope — Static SQL (Immutable After Start):** \`${item.key}\` locks into \`SharedState\` across all sessions when the Driver initializes. Calling \`spark.conf.set()\` mid-notebook throws an AnalysisException — pass it via \`--conf\`, \`SparkSession.builder.config()\`, or \`spark-defaults.conf\`.`
        : item.mutability === 'Env Variable'
          ? `**Scope — OS Shell Variable:** Set \`${item.key}\` inside \`conf/spark-env.sh\` (copied from \`.template\` with execute permissions) *before* invoking \`spark-submit\`. Remember matching \`spark.*\` properties override shell vars when both exist.`
          : item.mutability === 'JVM / Deploy-Time'
            ? `**Scope — Deploy / JVM Boot Only:** \`${item.key}\` sizes or bootstraps JVM containers prior to executing Python code. Always pass it in \`spark-submit --conf\` or cluster job specs rather than runtime setters.`
            : `**Scope — Application SparkConf:** Set \`${item.key}\` on \`SparkSession.builder.config()\` (highest code precedence, overriding \`--conf\` and \`spark-defaults.conf\`) or via CLI flags before \`SparkContext\` starts.`;

  const storyHook = insight
    ? insight.storyHook
    : `${item.meaning}\n\nIn Spark production workloads, configurations in **${item.section}** act like the ${profile.analogy}. Leaving \`${item.key}\` at its default (\`${item.defaultVal}\`) works fine on modest batch jobs, then breaks suddenly once concurrency, partition scale, or cloud I/O latency shifts.\n\nWatch precedence carefully when tuning this knob: **${item.mutability}** rules dictate whether a notebook override applies immediately on the next query or gets ignored completely because containers already launched.`;

  const howParagraphs: string[] = [
    `${profile.driverMechanism} Specifying \`${item.key}\` directs this coordinator layer to configure behavior away from its built-in fallback (\`${item.defaultVal}\`, introduced in Spark ${item.sinceVersion !== '-' ? item.sinceVersion : 'core'}).`,
    `${profile.executorMechanism}\n\n${mutabilityAdvice}`,
    insight
      ? `Here is the concrete operational trade-off engineers trip over:\n\n${insight.pitfall}`
      : `Notice what most teams miss when debugging: opening \`http://<driver>:4040\` → **Environment** shows *only* properties explicitly set via code, \`--conf\`, or \`spark-defaults.conf\`. If \`${item.key}\` is absent from that tab, your run is executing on \`${item.defaultVal}\`.`,
  ];

  const headline =
    insight?.headline ??
    `${item.key} Explained: Internals, Precedence & Tuning in ${item.section}`;
  const subheadline =
    insight?.subheadline ??
    `Deep dive into \`${item.key}\` (default: ${item.defaultVal}) — how ${profile.subsystemName} handles it on Driver vs Executors and when to override it.`;

  const entry: SparkConfEntry = {
    id: `prop/${encodeURIComponent(item.key)}`,
    key: item.key,
    category: 'networking-scheduling',
    categoryLabel: item.section,
    mutability: mutabilityLabel,
    defaultVal: item.defaultVal,
    recommended,
    whyImportant: item.meaning,
    useCase: `Tuned whenever workloads hit bottlenecks inside ${profile.subsystemName} (${profile.headlineTag}).`,
    problemStatement:
      insight?.beforeIssue ??
      `Relying blindly on default ${item.key}=${item.defaultVal} or trying to apply it in the wrong precedence/mutability layer.`,
    solution:
      insight?.afterBenefit ??
      `Configure ${item.key} with explicit units in the right scope (${item.mutability}) and verify on Spark UI (:4040 Environment tab).`,
    realWorldScenario: {
      title: `${item.section} Production Tuning (${item.key})`,
      beforeMetrics: `Default (${item.defaultVal}) under heavy ${profile.headlineTag} contention`,
      afterMetrics: `Explicit ${item.key} override verified in :4040 Environment tab`,
      howItHelped: `${profile.executorMechanism}`,
    },
    snippet: afterCode.code,
    gotcha:
      insight?.commonMistake ??
      `Remember Spark units strictly use binary base-1024 bytes (1g = 1024 MiB) and time suffixes (ms/s/m/h) — never omit units on size or timeout configs.`,
    linkedTopicId: profile.linkedTopicId,
  };

  const article: SparkConfArticle = {
    confId: `official-prop-sandbox`,
    headline,
    subheadline,
    readTimeMin: insight ? 5 : 4,
    simMode: 'official-prop-sandbox',
    simInitial: {
      labelA: 'Precedence Layer',
      minA: 1,
      maxA: 3,
      stepA: 1,
      defaultGoodA: item.mutability === 'JVM / Deploy-Time' || item.mutability === 'Static SQL' ? 2 : 1,
      defaultBadA: 3,
      unitA: '',
      labelB: 'Cluster Scale Pressure',
      minB: 1,
      maxB: 100,
      stepB: 10,
      defaultGoodB: 70,
      defaultBadB: 90,
      unitB: '% load',
      toggleLabel: `Override Active (${item.mutability})`,
      defaultToggle: true,
      defaultBadToggle: false,
    },
    simOfficialMeta: {
      propKey: item.key,
      section: item.section,
      defaultVal: item.defaultVal,
      mutability: item.mutability,
      subsystemName: profile.subsystemName,
      topicLink: profile.linkedTopicId,
    },
    tldr: [
      `**Key & Default:** \`${item.key}\` defaults to \`${item.defaultVal}\` (Spark ${item.sinceVersion !== '-' ? item.sinceVersion : 'latest'}).`,
      mutabilityAdvice,
      `**Precedence Order:** \`SparkConf.set()\` / \`SparkSession.builder\` overrides \`spark-submit --conf\` (for runtime keys), which overrides \`spark-defaults.conf\`.`,
      insight
        ? `**Production Rule:** ${insight.rule}`
        : `Verify the live active value under **Spark UI → Environment tab (:4040)** before profiling task changes.`,
    ],
    storyHook,
    howInternallyWorks: {
      heading: `How ${item.key} Runs Inside ${profile.subsystemName}`,
      paragraphs: howParagraphs,
      bulletSteps: [
        {
          title: 'Driver Coordination Role',
          detail: profile.driverMechanism,
        },
        {
          title: 'Executor & Cluster Execution',
          detail: profile.executorMechanism,
        },
        {
          title: 'Scope & Environment Verification',
          detail: `Check \`:4040 → Environment\` for active value; remember \`${item.mutability}\` determines whether mid-job \`spark.conf.set()\` works.`,
        },
      ],
    },
    beforeCode,
    afterCode,
    incidentTimeline: [
      `Workload scaled into ${profile.headlineTag} bottleneck while running on default \`${item.key}=${item.defaultVal}\`.`,
      `Engineers audited Spark UI **Environment** + Stage metrics to trace ${profile.subsystemName} behavior.`,
      `Applied \`${item.key}\` in the matching **${item.mutability}** scope and verified the active override in \`:4040\`.`,
    ],
    formulaOrRule:
      insight?.rule ??
      `Respect ${item.mutability} scope boundaries, always pass explicit binary size/time suffixes, and confirm in :4040 Environment tab.`,
    commonMistakes: [
      insight?.commonMistake ??
        `Calling \`spark.conf.set("${item.key}", ...)\` on a \`${item.mutability}\` key and assuming it took effect when container startup already passed.`,
      `Passing \`--properties-file\` to \`spark-submit\` while expecting \`conf/spark-defaults.conf\` to load automatically without \`--load-spark-defaults\`.`,
    ],
  };

  return { entry, article };
}
