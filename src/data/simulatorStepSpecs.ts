import { SimulatorId } from '../types/curriculum';
import { LineStageTag, MemoryTelemetrySnapshot } from '../types/functionsLab';

export interface SimStepTelemetry {
  stageTag: LineStageTag;
  requestSummary: string;
  activeLine?: number;
  memory: MemoryTelemetrySnapshot;
}

export interface SimulatorStepBundle {
  codeLines?: string[];
  steps: SimStepTelemetry[];
}

function snap(
  driverHeapPct: number,
  driverNote: string,
  executorJvmHeapPct: number,
  jvmHeapNote: string,
  tungstenOffHeapPct: number,
  tungstenNote: string,
  pythonOverheadPct = 0,
  pythonNote = 'Pure JVM / Native execution',
  networkShufflePct = 0,
  diskSpillRisk: MemoryTelemetrySnapshot['diskSpillRisk'] = 'None',
  gcPressure: MemoryTelemetrySnapshot['gcPressure'] = 'Minimal'
): MemoryTelemetrySnapshot {
  return {
    driverHeapPct,
    driverNote,
    executorJvmHeapPct,
    jvmHeapNote,
    tungstenOffHeapPct,
    tungstenNote,
    pythonOverheadPct,
    pythonNote,
    networkShufflePct,
    diskSpillRisk,
    gcPressure,
  };
}

export const SIMULATOR_STEP_SPECS: Record<SimulatorId, SimulatorStepBundle> = {
  'what-is-spark-and-history': {
    codeLines: [
      'from pyspark.sql import SparkSession',
      'spark = SparkSession.builder.appName("FirstApp").master("local[*]").getOrCreate()',
      'df = spark.read.parquet("s3a://lake/sales_2025/")',
      'summary = df.filter("amount > 0").groupBy("region").sum("amount")',
      'summary.show()',
    ],
    steps: [
      {
        stageTag: 'ACTION DISK',
        activeLine: 0,
        requestSummary: 'Problem Statement (Pre-2009): Hadoop MapReduce flushed intermediate data to slow HDFS disk on EVERY step — slowing multi-step ETL and ML loops 10x–100x.',
        memory: snap(10, 'Legacy JobTracker / YARN submits isolated batch passes', 12, 'Unused idle heap waiting on HDFS disk sync', 0, 'No off-heap columnar engine', 0, 'Verbose Java Map/Reduce classes', 65, 'HIGH / SPILL', 'Moderate'),
      },
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 1,
        requestSummary: 'UC Berkeley AMPLab (2009) Spark Solution: Matei Zaharia kept working datasets inside Cluster RAM using fault-tolerant lazy lineage DAGs & unified SQL/Streaming/ML/Graph.',
        memory: snap(18, 'Unified SparkSession wraps SparkContext + Catalyst + SQLContext', 14, 'Working partitions stay warm in Executor cluster RAM', 28, 'Unified Execution + Storage pool replaces disk hops', 0, '10x–100x speedup vs disk MapReduce'),
      },
      {
        stageTag: 'PY4J RPC',
        activeLine: 3,
        requestSummary: 'PySpark = Python frontend controlling JVM Spark Core via Py4J (or Spark Connect gRPC) — runs anywhere (K8s, YARN, Local, Databricks) without Hadoop!',
        memory: snap(14, 'Python script sends tiny query AST over localhost Py4J socket', 10, 'Executors run pure JVM / Tungsten bytecode', 34, 'Full cluster parallelism across regions/partitions', 4, 'Zero Python row overhead on built-in DataFrames'),
      },
    ],
  },
  'single-vs-distributed': {
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'Driver splits S3 Parquet into 128 MB FilePartitions via InMemoryFileIndex & sends Task launch requests.',
        memory: snap(24, 'InMemoryFileIndex caches Parquet file byte slices', 8, 'Executors warm up Parquet readers', 22, 'OffHeapColumnVector batches initialized', 2, 'Py4J read call'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Executors request local Execution memory chunks (`acquireExecutionMemory`) and filter rows in-place with zero Driver RPC.',
        memory: snap(8, 'Driver monitors Task heartbeats', 10, 'Minimal Java wrapper refs', 28, 'UnsafeRow streams through L1/L2 cache cleanly', 0, 'Zero Python runtime cost'),
      },
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'Executors request Shuffle buffers in Unified Memory (`SortShuffleWriter`), write local blocks, and commit output Parquet files.',
        memory: snap(14, 'MapOutputTracker commits write metadata', 16, 'Aggregate pointer bookkeeping', 44, 'BytesToBytesMap aggregates totals locally before write', 0, 'Zero Python cost', 36, 'Low'),
      },
    ],
  },
  'rdd-vs-dataframe': {
    steps: [
      {
        stageTag: 'PYTHON WORKER',
        requestSummary: 'RDD `.map()` pickles Python closure -> Driver broadcasts serialized lambda -> Executor forks Python worker per core.',
        memory: snap(14, 'Serializes Python lambda closure into Task', 32, 'JVM socket buffer serialization queue', 8, 'Cannot use Tungsten UnsafeRow', 76, 'Python worker daemon unpickles every single row!', 15, 'None', 'Moderate'),
      },
      {
        stageTag: 'CATALYST RULE',
        requestSummary: 'DataFrame API sends symbolic Catalyst AST over 1 Py4J call — Driver optimizes Filter & Projection statically.',
        memory: snap(8, 'Catalyst Analyzer & Optimizer resolve AST', 4, 'Zero heap row churn', 22, 'Fixed 8-byte UnsafeRow binary slots', 0, 'Python never touched per row', 0, 'None', 'Zero'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Executors request Unified Execution RAM for WholeStageCodegen compiled bytecode loop (`*(1)`) with zero G1GC stalls.',
        memory: snap(6, 'Tracks task metrics cleanly', 5, 'Almost zero Java GC objects', 26, 'Tungsten Off-Heap Register Loop active', 0, 'Pure JVM bytecode', 0, 'None', 'Zero'),
      },
    ],
  },
  'cluster-anatomy': {
    steps: [
      {
        stageTag: 'PY4J RPC',
        requestSummary: 'Python process boots JVM Driver via Py4J gateway and asks Cluster Manager (K8s/YARN) to allocate Executors.',
        memory: snap(28, 'Driver JVM + SparkUI Jetty (:4040) + BlockManagerMaster boot', 0, 'Pending container allocation', 0, 'Pending', 12, 'Driver Python interpreter connected via Py4J port'),
      },
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'Driver sends `RegisterExecutor` handshake, confirms slots (`cores=4`), and ships serialized Task closures + Broadcast variables.',
        memory: snap(22, 'DAGScheduler + TaskSchedulerImpl hold cluster slot table', 18, 'Executor JVMs allocate heap (`<=30g`) + Unified Pool (`60%`)', 16, 'Task memory allocator pool ready', 4, 'Optional worker standby'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Tasks request memory pages directly from local Executor `TaskMemoryManager` while heartbeating progress to Driver.',
        memory: snap(10, 'Heartbeat / SparkListener bus ingestion', 14, 'Bounded task execution threads (`4 slots/exec`)', 38, 'Shared Storage + Execution pool active', 0, 'Standby'),
      },
    ],
  },
  'dag-lineage': {
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'Narrow transforms (`filter`, `select`) mutate ZERO data — Driver strictly appends nodes in logical lineage graph.',
        memory: snap(10, 'Builds immutable DataFrame LogicalPlan nodes', 0, '0 tasks launched (lazy)', 0, '0 bytes read', 2, 'Python chain'),
      },
      {
        stageTag: 'CATALYST RULE',
        requestSummary: 'Wide `groupBy()` tells `DAGScheduler` to cut a ShuffleDependency boundary separating Stage 0 and Stage 1.',
        memory: snap(18, 'DAGScheduler splits lineage backward at ShuffleBoundary', 0, 'Still lazy before Action', 0, 'Awaiting Action trigger', 0),
      },
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'Action `.show()` fires Job: Stage 0 requests SortShuffle buffers -> Stage 1 Reducers request remote blocks via Netty RPC!',
        memory: snap(12, 'MapOutputTracker coordinates stage 0 -> stage 1 map offsets', 16, 'Partial aggregator state', 52, 'SortShuffleManager + Reducer BytesToBytesMap', 0, 'Native JVM', 72, 'Low'),
      },
    ],
  },
  'spark-connect': {
    codeLines: [
      'spark = SparkSession.builder.remote("sc://driver:15002").getOrCreate()',
      'df = spark.table("prod.orders").filter("amount > 100")',
      'df.groupBy("country").sum("amount").show()',
    ],
    steps: [
      {
        stageTag: 'PY4J RPC',
        activeLine: 0,
        requestSummary: 'Thin Python Client opens HTTP/2 gRPC channel (`:15002`) with NO local JVM or heap overhead on user machine!',
        memory: snap(12, 'Remote Connect Server initializes SparkSession', 0, 'Executors idle', 0, 'Pending', 3, 'Thin local Python (~20MB RSS, zero JVM!)'),
      },
      {
        stageTag: 'CATALYST RULE',
        activeLine: 1,
        requestSummary: 'Local client appends `Relation + Filter` onto compact `5 KB` Protobuf AST — zero cluster traffic until Action.',
        memory: snap(14, 'Awaiting ExecutePlan gRPC message', 0, 'Executors idle', 0, 'Pending', 4, 'Builds Protobuf logical plan in RAM'),
      },
      {
        stageTag: 'ACTION DISK',
        activeLine: 2,
        requestSummary: 'gRPC `ExecutePlan` hits Connect Server -> Catalyst runs on cluster -> Executors stream Arrow batches back through Driver!',
        memory: snap(24, 'Connect Server translates Protobuf -> Catalyst & Arrow response', 14, 'Cluster Executors compute sum()', 34, 'Tungsten + Arrow stream response', 6, 'Receives lightweight Arrow RecordBatches', 42, 'Low'),
      },
    ],
  },
  'catalyst-optimizer': {
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'Catalyst builds Unresolved AST (`Parser`), then resolves table column types against Hive/Delta Catalog (`Analyzer`).',
        memory: snap(26, 'Catalyst Analyzer queries Metastore / Catalog schemas', 0, 'Executors idle', 0, '0 bytes', 2, 'Python DataFrame API'),
      },
      {
        stageTag: 'CATALYST RULE',
        requestSummary: 'Optimizer applies Constant Folding (`100+50`), Column Pruning, and Predicate Pushdown cleanly before scheduling tasks.',
        memory: snap(22, 'RuleExecutor converges LogicalPlan -> OptimizedPlan', 0, 'Executors idle', 0, '0 bytes', 0),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Physical Planner emits `PushedFilters` to Executors; Tasks request minimal buffers skipping 90%+ unnecessary columns/files!',
        memory: snap(10, 'Dispatches compact optimized TaskSet', 6, 'Tiny wrapper state', 18, 'Loads only pruned columns into UnsafeRow', 0),
      },
    ],
  },
  'tungsten-codegen': {
    steps: [
      {
        stageTag: 'HEAP DANGER',
        requestSummary: 'Legacy Volcano mode requests millions of JVM Heap `Row` allocations per partition, triggering heavy Young/Old G1GC pauses!',
        memory: snap(8, 'Standard DAG', 82, 'Volcano virtual calls churn JVM Java Heap objects!', 12, 'Bypassed by Java object boxing', 0, 'JVM', 0, 'None', 'Red G1GC Risk'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Tungsten requests contiguous Off-Heap C memory slabs (`MemoryBlock`) encoding `[NullBitSet | Fixed | Variable]` fields in 8-byte words!',
        memory: snap(8, 'Janino compiler compiles WholeStageCodegen *(1)', 6, 'JVM Garbage Collector ignores raw off-heap pages!', 46, 'UnsafeRow raw bytes live outside G1GC Heap', 0, 'JVM', 0, 'None', 'Zero'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Fused Janino Java loop runs Scan + Filter + Sum completely inside CPU L1/L2 cache with ZERO per-row allocation!',
        memory: snap(6, 'Fast completion', 4, 'Zero heap pressure', 28, 'Single reusable UnsafeRow slot in register loop', 0, 'JVM', 0, 'None', 'Zero'),
      },
    ],
  },
  'complex-types': {
    codeLines: [
      'df = spark.read.parquet("s3://nested_orders/")',
      'fast = df.withColumn("items", F.transform("items", lambda x: x.price * 0.9))',
      'flat = df.select("id", F.explode_outer("items").alias("item"))',
    ],
    steps: [
      {
        stageTag: 'NARROW CPU',
        activeLine: 1,
        requestSummary: '`transform()` traces lambda symbolically on Driver -> Executors rewrite `UnsafeArrayData` in-place with zero row blow-up!',
        memory: snap(8, 'Symbolically captures LambdaVariable expression', 6, 'Zero Python runtime invocation', 22, 'UnsafeArrayData updated contiguously in RAM', 0, 'Zero Python lambda calls'),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 2,
        requestSummary: '`explode_outer()` launches `GenerateExec`: clones parent pointer N times per array element (watch downstream memory!).',
        memory: snap(8, 'Schedules GenerateExec narrow plan', 14, 'Handles empty/NULL safely', 56, 'Parent rows multiplied N times in Execution buffer!', 0, 'JVM', 10, 'Low'),
      },
      {
        stageTag: 'CATALYST RULE',
        activeLine: 0,
        requestSummary: '`struct` + `nestedSchemaPruning` requests ONLY requested nested subfields from Parquet column chunks.',
        memory: snap(10, 'Prunes unused struct leaf columns statically', 6, 'Lean heap state', 18, 'Compact sub-struct vectors', 0),
      },
    ],
  },
  'shuffle-mechanics': {
    steps: [
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'Mappers request Execution memory from `TaskMemoryManager` for `SortShuffleManager` partition bucket arrays.',
        memory: snap(12, 'MapOutputTracker prepares shuffle registry IDs', 18, 'Sort bucket index array refs', 62, 'PartitionedPairBuffer sorts records by targetReducerId', 0, 'JVM', 40, 'Medium'),
      },
      {
        stageTag: 'ACTION DISK',
        requestSummary: 'When Execution pool approaches limit, `UnsafeExternalSorter` flushes sorted LZ4 spills & merges ONE `.data` + `.index` file to NVMe!',
        memory: snap(14, 'Map statuses committed (`file location + byte ranges`)', 14, 'Minimal heap', 54, 'Writes consolidated .data & .index files to spark.local.dir SSD', 0, 'JVM', 55, 'Medium'),
      },
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'Reducers request remote map byte ranges via Netty `BlockTransferService` (up to `maxSizeInFlight`), merging in Hash/Sort buffer.',
        memory: snap(10, 'Resolves map addresses cleanly', 16, 'Netty pooled DirectByteBuffers in overhead', 48, 'Reducer consumes remote Netty chunks smoothly', 18, 'Netty off-heap DirectByteBuffers', 82, 'Low'),
      },
    ],
  },
  'partition-salting': {
    steps: [
      {
        stageTag: 'HEAP DANGER',
        requestSummary: 'Without salting, `murmur3_hash(hot_key)` sends 95% of data to 1 Executor Task -> Executor Execution RAM hits 100% -> 38 GB NVMe Spill!',
        memory: snap(10, '1 task stalls 44 minutes while 199 finish', 54, 'Hot-key GC churn on overloaded Task #187', 92, 'TaskMemoryManager saturates & spills GBs to NVMe SSD!', 0, 'JVM', 85, 'HIGH / SPILL', 'Red G1GC Risk'),
      },
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'Phase 1 (`key + rand()%N`) splits hot key requests evenly across N Executor cores — every core gets uniform memory shares!',
        memory: snap(10, 'Balanced parallel shuffle across 200 tasks', 10, 'Even young-gen allocation', 32, 'Balanced UnsafeRow buckets across cluster RAM', 0, 'JVM', 50, 'None', 'Zero'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Phase 2 drops salt suffix on already-reduced partial sums — merging tiny KB results back on Driver cleanly.',
        memory: snap(8, 'Tiny final sum merge', 6, 'Zero spill / minimal GC', 16, 'Tiny Phase-2 reduction buffer', 0, 'JVM', 8, 'None', 'Zero'),
      },
    ],
  },
  'join-strategies': {
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'BHJ Step 1: Driver runs Job #0 collecting lookup table (`8 MB`) into Driver Heap and constructs read-only `HashedRelation`!',
        memory: snap(44, 'Driver Heap pulls lookup rows & allocates HashedRelation', 0, 'Fact executors awaiting broadcast', 0, 'Pending', 0, 'JVM', 15, 'None', 'Minimal'),
      },
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'TorrentBroadcast splits hash table into `4 MB` chunks shared P2P across Executor `MemoryStore` (1x per Executor, shared by all cores).',
        memory: snap(16, 'Releases broadcast chunks after P2P replication', 26, 'Shared HashMap pinned safely in Storage Memory', 28, 'Fact partitions stream cleanly with ZERO network shuffle', 0, 'JVM', 22, 'None', 'Minimal'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Fact table tasks probe local HashMap (`O(1)`); for SMJ instead, BOTH sides request heavy Execution Sort RAM (`ExternalSorter`).',
        memory: snap(8, 'Collects completion stats cleanly', 12, 'Low GC pressure on BHJ (higher sort pool on SMJ)', 36, 'Hash probe emits matched UnsafeRows instantaneously', 0, 'JVM', 0, 'None', 'Zero'),
      },
    ],
  },
  'aqe-runtime': {
    codeLines: [
      'spark.conf.set("spark.sql.adaptive.enabled", "true")',
      'orders.join(customers, "cid").filter("country == \'JP\'")',
      '# AQE inspects Shuffle Stage 0 bytes live & coalesces / converts to BHJ!',
    ],
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 0,
        requestSummary: 'AQE boots QueryStageExec boundaries (`isFinalPlan=false`), waiting for Shuffle Stage 0 runtime statistics before locking joins.',
        memory: snap(18, 'AdaptiveSparkPlanExec wraps Stage 0 QueryStage', 8, 'Stage 0 runs upstream read + shuffle write', 32, 'Measures exact compressed shuffle byte size per partition', 0),
      },
      {
        stageTag: 'CATALYST RULE',
        activeLine: 1,
        requestSummary: 'Driver reads real byte sizes (`8 MB` instead of `2 GB`), automatically rewriting `SortMergeJoin` -> `BroadcastHashJoin` & coalescing `2000 -> 28`!',
        memory: snap(24, 'AQE Coordinator re-optimizes Physical Plan mid-flight!', 12, 'Frees 1,972 wasted partition buffers', 22, 'Merges tiny empty blocks cleanly into 64–128 MB targets', 0, 'JVM', 18, 'None', 'Zero'),
      },
      {
        stageTag: 'SHUFFLE NET',
        activeLine: 2,
        requestSummary: 'If skewed partition detected (`> 5x median`), AQE duplicates lookup side and requests split sub-tasks across healthy Executors!',
        memory: snap(12, 'skewJoin optimizer splits skewed mapper segments', 14, 'Balanced Executor GC', 38, 'Eliminates single-task SSD spill by distributing hot slices', 0, 'JVM', 35, 'None', 'Zero'),
      },
    ],
  },
  'memory-spill': {
    steps: [
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'Tasks request memory chunks from Unified Memory (`60%` pool): Execution borrows free Storage space cleanly up to limit.',
        memory: snap(8, 'Monitors heartbeat peakExecutionMemory', 16, 'Storage cache uses protected 30% pool', 48, 'Execution Pool uses free Unified RAM at full speed', 0, 'JVM', 10, 'Low'),
      },
      {
        stageTag: 'HEAP DANGER',
        requestSummary: 'Pool fills! UnifiedMemoryManager forces `Storage -> DiskStore` eviction first, then triggers `UnsafeExternalSorter.spill()`!',
        memory: snap(10, 'Updates spill bytes counters via TaskMetrics', 48, 'Old-gen pressure rises if eviction churns cached Java objects', 86, 'TaskMemoryManager hits 100% share & spills compressed runs!', 0, 'JVM', 40, 'HIGH / SPILL', 'Moderate'),
      },
      {
        stageTag: 'ACTION DISK',
        requestSummary: 'Over-allocating Python/Arrow outside `-Xmx` blows container cgroup limit (`memory + memoryOverhead`) -> Linux `SIGKILL Exit 137`!',
        memory: snap(12, 'Driver marks Executor DEAD (Exit 137) & retries tasks', 78, 'Container hits hard memory limit', 90, 'Massive NVMe spill + lost shuffle files trigger FetchFailed!', 82, 'OS Python + Netty memoryOverhead overflowed cgroup!', 70, 'HIGH / SPILL', 'Red G1GC Risk'),
      },
    ],
  },
  'caching-checkpoint': {
    codeLines: [
      'hot = orders.filter("status == \'PAID\'").persist(StorageLevel.MEMORY_AND_DISK)',
      'hot.count()   # Materializes compressed Storage blocks on Action #1',
      'hot.localCheckpoint(eager=True)  # Cuts recursive AST Driver memory bloat!',
    ],
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 0,
        requestSummary: '`.persist()` registers `InMemoryRelation` wrapper in Catalyst (0 bytes allocated until Action #1 executes).',
        memory: snap(10, 'Registers Storage block ID lazily', 0, '0 bytes cached until Action', 0, '0 bytes'),
      },
      {
        stageTag: 'ACTION DISK',
        activeLine: 1,
        requestSummary: 'Action #1 populates columnar compressed `CachedBatch` pages inside Unified Storage pool (`MemoryStore`); Action #2 hits RAM directly!',
        memory: snap(12, 'BlockManagerMaster tracks 200 partition hosts (`PROCESS_LOCAL`)', 44, 'Compressed RLE/Dictionary blocks pinned in Storage RAM', 18, 'Unpersisted downstream reads run 5x faster', 0, 'JVM', 15, 'Low'),
      },
      {
        stageTag: 'CATALYST RULE',
        activeLine: 2,
        requestSummary: '`localCheckpoint()` writes partition blocks cleanly to Executor SSD and slices deep AST trees freeing Driver Heap!',
        memory: snap(8, 'Cuts 50+ recursive parent stages -> Driver Heap drops sharply!', 14, 'Frees stale lineage cache', 30, 'Materializes safe local SSD checkpoint boundary', 0),
      },
    ],
  },
  'null-logic': {
    codeLines: [
      'left_df.join(right_df, left_df["k"].eqNullSafe(right_df["k"]))',
      'clean = coalesce(col("amount"), lit(0.0))',
      '# Avoid NOT IN (subquery) if NULL exists -> use left_anti join!',
    ],
    steps: [
      {
        stageTag: 'NARROW CPU',
        activeLine: 0,
        requestSummary: '`UnsafeRow` encodes NULL flags in compact 1-bit `NullBitSet` header (`8-byte word`) checked in 1 CPU cycle!',
        memory: snap(6, 'Standard Catalyst expression plan', 3, 'Zero boxed Java Null/Option allocations', 14, '1-bit NullBitSet checked cleanly before reading field slot', 0),
      },
      {
        stageTag: 'CATALYST RULE',
        activeLine: 2,
        requestSummary: 'In SQL 3-valued logic, `x NOT IN (1, NULL)` drops EVERY row cleanly (`UNKNOWN`); rewrite cleanly to `left_anti` Hash/Sort join!',
        memory: snap(10, 'Catalyst NullAwareAntiJoin safely optimizes non-null filter', 8, 'Clean execution', 28, 'Hash anti-probe processes safely with zero false empties', 0, 'JVM', 25, 'None', 'Zero'),
      },
    ],
  },
  'arrow-udf': {
    steps: [
      {
        stageTag: 'PYTHON WORKER',
        requestSummary: 'Legacy Row `@udf`: JVM unpacks every row -> pickles over loopback socket to OS Python worker -> blows up `memoryOverhead` & CPU!',
        memory: snap(10, 'Ships pickled closure inside Task', 36, 'Serialization staging queue stalls Task threads', 12, 'Forced out of Tungsten binary speed', 82, '4 separate python3 OS workers eat Container Overhead!', 15, 'None', 'Moderate'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: '`@pandas_udf` / `mapInPandas`: JVM converts Tungsten pages cleanly into columnar **Apache Arrow** buffers transferred zero-copy to Pandas/NumPy!',
        memory: snap(8, 'Arrow schema negotiated cleanly', 10, 'Low JVM overhead', 26, 'Direct off-heap Tungsten <-> Arrow IPC copy', 44, 'Arrow `maxRecordsPerBatch=10000` caps worker RAM safely!', 0, 'None', 'Zero'),
      },
      {
        stageTag: 'NARROW CPU',
        requestSummary: 'SIMD vectorized C/NumPy runs at 10,000 rows per call and streams compact Arrow batches cleanly back into Spark Output!',
        memory: snap(6, 'Fast completion', 6, 'Negligible GC', 22, 'Clean return straight into WholeStageCodegen sink', 32, 'Vectorized Pandas/Arrow buffers freed per batch', 0, 'None', 'Zero'),
      },
    ],
  },
  'window-frames': {
    codeLines: [
      'w = Window.partitionBy("user_id").orderBy("dt").rowsBetween(-2, 0)',
      'df.withColumn("rolling_sum", F.sum("amt").over(w)).show()',
      '# WARNING: Missing partitionBy() funnels ALL rows onto 1 Executor!',
    ],
    steps: [
      {
        stageTag: 'SHUFFLE NET',
        activeLine: 0,
        requestSummary: 'Window `partitionBy("user_id")` triggers `Exchange hashpartitioning(user_id)` + `SortExec` cleanly across Executors.',
        memory: snap(10, 'Schedules WindowExec + Sort + Exchange', 14, 'Low Java wrapper cost', 52, 'UnsafeExternalSorter sorts user_id partitions', 0, 'JVM', 62, 'Medium'),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 1,
        requestSummary: '`rowsBetween(-2, 0)` bounds Executor `ExternalAppendOnlyUnsafeRowArray` cleanly to 3 sliding rows (`zero disk spill`).',
        memory: snap(8, 'Smooth streaming progress', 10, 'Low GC', 28, '3-row circular buffer runs in fast Execution RAM', 0, 'JVM', 0, 'None', 'Zero'),
      },
      {
        stageTag: 'HEAP DANGER',
        activeLine: 2,
        requestSummary: 'Omitting `partitionBy` triggers `Exchange SinglePartition` — Driver sends ALL TB to ONE task (`OOM / massive NVMe spill`)!',
        memory: snap(12, '1 single Task allocated across whole cluster', 68, 'Single Executor heap under severe pressure', 94, 'All partitions spill simultaneously onto 1 host NVMe SSD!', 0, 'JVM', 88, 'HIGH / SPILL', 'Red G1GC Risk'),
      },
    ],
  },
  'parquet-pruning': {
    codeLines: [
      'df = spark.read.option("parquet.encryption.kms.client.class", "AwsKmsClient").parquet(path)',
      'pruned = df.filter("dt = \'2026-12-01\' AND amount > 900")',
      'pruned.select("tx_id", "amount").show()',
    ],
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 0,
        requestSummary: 'Step 0 (Seek EOF - 8B + KMS DEK): Executor reads Parquet Footer (decrypting `PARE` via cached DEK if PME enabled) before scanning 1 data byte!',
        memory: snap(12, 'Driver lists partitions & distributes KMS config cleanly', 8, 'Tiny Parquet FileMetaData Thrift object', 14, 'Caches DEK token in RAM (1 KMS request/hr)', 0),
      },
      {
        stageTag: 'CATALYST RULE',
        activeLine: 1,
        requestSummary: 'Layer 1 (Partition Folder Pruning): Catalyst drops 75% of untouched date folders cleanly via `PartitionFilters` before launching tasks.',
        memory: snap(8, 'InMemoryFileIndex keeps ONLY 2026-12-01 path', 0, 'Skipped directories never opened', 0, '0 bytes read for pruned dates'),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 1,
        requestSummary: 'Layer 2 (RowGroup Min/Max + Format Stride): Sorted Parquet Footer / ORC 10k-Stride / Avro SyncMarker skips RG 0 & RG 1 completely!',
        memory: snap(6, 'Tracks numFilesPruned counters', 8, 'Evaluates min/max bounds & optional Bloom Filter', 18, 'DirectByteBuffer holds ONLY matching metadata pages', 0),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 2,
        requestSummary: 'Layer 3 (Selective Range GET + AES-NI Decrypt → Off-Heap Batch): Decrypts + Zstd-decompresses ONLY `tx_id, amount` into 4,096-row `ColumnarBatch`!',
        memory: snap(6, 'Receives 20 rows', 8, 'Near-zero Java Heap churn (0 Row objects)', 28, 'Hardware AES-NI + Zstd -> OffHeapColumnVector batch', 0, 'JVM', 0, 'None', 'Zero'),
      },
    ],
  },
  'lakehouse-acid': {
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'Driver reads `_delta_log/` transaction checkpoint Parquet + trailing JSON commits to construct clean Snapshot `v42`.',
        memory: snap(24, 'DeltaLog snapshot resolves active AddFile manifest on Driver', 0, 'Executors standby', 0, 'Pending'),
      },
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'Partition-pruned `MERGE INTO` hashes matching keys cleanly, rewriting ONLY touched target files (or writing Deletion Vectors!).',
        memory: snap(14, 'Checks dynamic file pruning index', 16, 'Merge state', 46, 'Rewrites ONLY modified Parquet files into temp batch', 0, 'JVM', 42, 'Low'),
      },
      {
        stageTag: 'ACTION DISK',
        requestSummary: 'Driver validates Optimistic Concurrency (`checkNoConflict`) and writes atomic `000043.json` commit inside `_delta_log/`.',
        memory: snap(18, 'Atomic S3/HDFS JSON commit seals Snapshot v43 cleanly', 4, 'Executors release write buffers cleanly', 12, 'Zero dirty reads ever exposed', 0),
      },
    ],
  },
  'structured-streaming': {
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'Driver advances Stream epoch: polls Kafka offsets (`getOffset`), writes WAL JSON to `checkpointLocation` S3 log!',
        memory: snap(22, 'OffsetSeqLog writes deterministic micro-batch range to S3 WAL', 8, 'Executors pull Kafka offsets in parallel', 20, 'Arrow/UnsafeRow Kafka consumer batches'),
      },
      {
        stageTag: 'SHUFFLE NET',
        requestSummary: 'Stateful groupBy probes RocksDB State Store off-heap SSTables (keeps JVM Heap `< 5% GC`, vs 90% GC in default Heap provider!).',
        memory: snap(16, 'Propagates updated Watermark (`max - 10m`) cleanly', 14, 'Flat healthy JVM Heap with RocksDB!', 28, 'Tungsten computes updated window states', 46, 'Native C++ RocksDB SSTables + block cache in memoryOverhead', 48, 'Low'),
      },
      {
        stageTag: 'ACTION DISK',
        requestSummary: 'RocksDB flushes compact incremental SSTable `.changelog` + Delta sink commits output -> Driver writes `CommitLog` checkpoint!',
        memory: snap(14, 'CommitLog stamps batch complete cleanly on S3', 10, 'Healthy GC (< 3%)', 22, 'Expired pre-watermark keys evicted cleanly (zero OOM!)', 30, 'RocksDB compaction + S3 changelog upload', 15, 'None', 'Zero'),
      },
    ],
  },
  'spark-ui-anatomy': {
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        requestSummary: 'SparkContext starts Jetty Web Server (`:4040`) & `LiveListenerBus` routing events asynchronously without stalling tasks.',
        memory: snap(24, 'ElementTrackingStore caches 1000 jobs / 1000 stages / 100k tasks in Driver', 6, 'Heartbeat telemetry threads lightweight', 12, 'Zero overhead on execution threads'),
      },
    ],
  },
  'spark-ui-forensics': {
    codeLines: [
      'df.groupBy("hot_key").agg(F.sum("amount")).write.parquet("s3://out/")',
      '# Check Spark UI: Max (44m) >> Median (2s) + Red GC + NVMe Disk Spill!',
      '# Fix: Salt hot key OR enable AQE skewJoin & heap <= 30g + G1GC!',
    ],
    steps: [
      {
        stageTag: 'NARROW CPU',
        activeLine: 0,
        requestSummary: 'Healthy Pipeline: Balanced partition requests -> 84% Green Computing, `< 3%` GC, `0 B` Disk Spill!',
        memory: snap(10, 'Smooth Driver dispatch', 8, '3% G1GC pauses (healthy)', 32, 'Balanced Execution buffers, 0 disk spill'),
      },
      {
        stageTag: 'HEAP DANGER',
        activeLine: 1,
        requestSummary: 'Skew Straggler (`Median 2.1s vs Max 46m`): 1 Executor receives 95% of rows -> saturates RAM -> spills 38 GB to NVMe SSD!',
        memory: snap(12, '1 stuck Task holds Job at 99% (1999/2000)', 56, 'GC climbs on straggler node', 95, '38 GB spilled to NVMe SSD (`UnsafeExternalSorter`)', 0, 'JVM', 84, 'HIGH / SPILL', 'Red G1GC Risk'),
      },
      {
        stageTag: 'HEAP DANGER',
        activeLine: 1,
        requestSummary: 'JVM GC Storm (`> 50% Red Bar`): Heap >32GB loses Compressed Oops or RDD object bloat stalls all threads in Stop-The-World GC!',
        memory: snap(12, 'Heartbeat stalls during Executor STW freezes', 94, 'JVM Old Gen full — G1GC freezes all CPU cores!', 18, 'Blocked waiting on JVM threads', 0, 'JVM', 20, 'Medium', 'Red G1GC Risk'),
      },
      {
        stageTag: 'PY4J RPC',
        activeLine: 1,
        requestSummary: 'Tiny-Task Storm (`50,000 tasks @ 45ms`): 80% Blue Scheduler Delay — Driver wastes cluster orchestrating 100 KB RPC closures!',
        memory: snap(68, 'AsyncEventQueue & TaskSchedulerImpl choke on 50k tiny Task launches!', 12, 'Mostly idle between RPCs', 8, 'Tiny 100 KB chunks finish instantly', 0, 'JVM', 15, 'None', 'Minimal'),
      },
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 2,
        requestSummary: 'White-Gap Driver Hang (`0 running tasks`): Executors completely idle while Driver freezes on `.collect()`, S3 LIST, or Catalyst loops!',
        memory: snap(92, 'Driver CPU / Heap maxed out in S3 listing or .collect() OOM!', 0, '0 Tasks scheduled — entire cluster sits idle!', 0, 'Zero work flowing', 15, 'Waiting on blocked Driver RPC'),
      },
    ],
  },
  'data-ingestion-sources': {
    codeLines: [
      'df = spark.read.format("jdbc").option("partitionColumn","id").option("numPartitions",4)...load()',
      'raw = spark.read.schema(schema).option("mode","PERMISSIVE").option("columnNameOfCorruptRecord","_bad").csv(path)',
      'combined = valid_a.unionByName(valid_b, allowMissingColumns=True)',
    ],
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 0,
        requestSummary: 'Driver splits JDBC `lowerBound..upperBound` into 4 parallel stride queries (`id < 25k`, `25k..50k`, `50k..75k`, `>= 75k`) instead of 1 bottleneck!',
        memory: snap(14, 'Computes JDBC WHERE predicates and schedules 4 parallel DB reader tasks', 6, 'Connection pools initializing', 12, 'Awaiting JDBC batch fetch', 0),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 1,
        requestSummary: 'CSV `PERMISSIVE` mode parses good rows cleanly and routes malformed rows into `_bad` column instead of crashing the 4-hour job!',
        memory: snap(10, 'Tracks valid vs quarantine metrics', 12, 'String tokenizer buffers per line', 24, 'Valid rows packed into UnsafeRow; bad rows quarantined cleanly', 0),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 2,
        requestSummary: '`unionByName(..., allowMissingColumns=True)` aligns mismatched schemas by column name with zero shuffle (`UnionExec`)!',
        memory: snap(8, 'Catalyst resolves missing columns to typed NULL literals', 8, 'Zero serialization overhead', 26, 'Direct column-aligned UnsafeRow stream', 0),
      },
    ],
  },
  'shared-variables-rdd': {
    codeLines: [
      'b_rates = spark.sparkContext.broadcast({"USD": 1.0, "EUR": 1.08})',
      'bad_rows = spark.sparkContext.longAccumulator("bad_rows")',
      'rdd.foreachPartition(lambda it: process_with_pooled_conn(it, b_rates.value, bad_rows))',
    ],
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 0,
        requestSummary: 'Driver registers `TorrentBroadcast`: ships ONE read-only copy of `b_rates` per Executor node instead of serializing inside 10,000 Task closures!',
        memory: snap(18, 'Splits serialized broadcast blocks into 4 MB chunks', 14, 'Executor BlockManager caches read-only copy once', 0, 'Not in execution buffers', 6, 'Shared lookup ready in Python worker'),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 1,
        requestSummary: 'Executors update `bad_rows` Accumulator locally in memory during `foreachPartition` Action (single-count guarantee; retries deduplicated!).',
        memory: snap(10, 'Driver merges Task metric updates upon Action completion', 10, 'Local thread-safe LongAccumulator counters', 18, 'Zero extra shuffle needed', 8, '1 connection per partition via mapPartitions/foreachPartition'),
      },
      {
        stageTag: 'SHUFFLE NET',
        activeLine: 2,
        requestSummary: 'Map-side combine (`reduceByKey`) collapses keys inside each partition BEFORE network exchange vs `groupByKey()` sending every raw row!',
        memory: snap(10, 'Tracks map/reduce stage boundaries', 16, 'Combined partial totals', 38, '90% smaller shuffle payload via map-side combiner!', 12, 'Reduced Python serialization traffic', 28, 'Low'),
      },
    ],
  },
  'databricks-1tb-playbook': {
    codeLines: [
      '# 1 TB Parquet @ 256 MB split -> ~3,906 input tasks across 100 executors x 5 cores = ~8 waves',
      'spark.conf.set("spark.sql.adaptive.enabled", "true")',
      'spark.sql("OPTIMIZE cat.gold.sales ZORDER BY (customer_id, event_date)")',
    ],
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 0,
        requestSummary: 'Control Plane dispatches plan to Data Plane Executors: 1 TB (`1,000,000 MB`) / `256 MB` = `~3,906` tasks in `~8` waves on 500 cores!',
        memory: snap(20, 'Driver plans 3,906 FilePartitions + Unity Catalog RBAC check', 14, '500 cores across 100 executors (`10g` heap + `2g` overhead)', 22, '256 MB columnar slices stream smoothly', 0),
      },
      {
        stageTag: 'SHUFFLE NET',
        activeLine: 1,
        requestSummary: 'AQE coalesces `1,000` baseline shuffle partitions down to ~128–200 MB chunks and splits skewed join partitions dynamically!',
        memory: snap(14, 'AQE reads MapOutputStatistics & merges tiny post-shuffle bins', 14, 'Healthy 10g JVM Heap (`<25%` G1GC)', 42, 'Photon / Tungsten native vectorized shuffle execution', 0, 'Native engine', 34, 'Low'),
      },
      {
        stageTag: 'ACTION DISK',
        activeLine: 2,
        requestSummary: '`OPTIMIZE ... ZORDER BY` compacts thousands of small files into ~1 GB Z-ordered Delta files for 95% min/max data skipping!',
        memory: snap(12, 'Commits atomic _delta_log compaction & stats', 10, 'Clean memory release', 30, 'Multi-dimensional space-filling curve sort', 0, 'Zero Python cost', 20, 'None', 'Zero'),
      },
    ],
  },
  'mllib-pipelines': {
    codeLines: [
      'pipe = Pipeline(stages=[StringIndexer(...), OneHotEncoder(...), VectorAssembler(...), GBTClassifier(...)])',
      'model = pipe.fit(train_df)  # Fits ONLY on train_df (zero data leakage!)',
      'preds = model.transform(test_df)',
    ],
    steps: [
      {
        stageTag: 'CATALYST RULE',
        activeLine: 0,
        requestSummary: 'Feature Pipeline converts categories into compact `SparseVector(size, indices, values)` — storing only non-zero entries instead of huge dense arrays!',
        memory: snap(12, 'Pipeline DAG chains Estimators & Transformers cleanly', 10, 'Compact index arrays', 26, 'SparseVector byte layout saves 90%+ RAM on OneHot/TF-IDF', 0),
      },
      {
        stageTag: 'SHUFFLE NET',
        activeLine: 1,
        requestSummary: 'Distributed `Estimator.fit(train_df)` computes distributed gradient histograms across workers (`cache()` recommended for iterative trees!).',
        memory: snap(18, 'Driver coordinates iterative tree split stats', 20, 'Feature quantiles & tree nodes', 48, 'Cached feature vectors reused across boosting iterations', 0, 'JVM MLlib', 44, 'Low'),
      },
      {
        stageTag: 'NARROW CPU',
        activeLine: 2,
        requestSummary: 'Fitted `PipelineModel.transform(test_df)` applies exact learned vocabulary & scaler statistics narrowly row-by-row with zero shuffle!',
        memory: snap(10, 'Broadcasts lightweight fitted PipelineModel parameters', 10, 'Zero leakage test scoring', 24, 'Narrow vectorized scoring across partitions', 0),
      },
    ],
  },
  'spark-sql-catalog-tables': {
    codeLines: [
      'df.createOrReplaceTempView("orders_view")',
      'df.write.partitionBy("dt").bucketBy(8, "user_id").sortBy("user_id").saveAsTable("prod.gold.orders")',
      'DROP TABLE prod.gold.orders;  -- Managed deletes files! External keeps files!',
    ],
    steps: [
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 0,
        requestSummary: 'Temp View stays inside current SessionCatalog (`spark`); Global Temp View spans sessions under `global_temp.*` with zero files written to disk.',
        memory: snap(10, 'LogicalPlan registered cleanly inside SessionCatalog', 0, '0 worker tasks triggered', 0, 'Lazy metadata alias', 0),
      },
      {
        stageTag: 'ACTION DISK',
        activeLine: 1,
        requestSummary: '`partitionBy("dt")` isolates date directories while `bucketBy(8, "user_id")` pre-hashes high-cardinality keys so future joins skip the shuffle!',
        memory: snap(16, 'Commits table metadata -> Unity Catalog / Hive Metastore', 14, 'Sort & Hash write buffers', 32, 'Pre-aligned buckets avoid future Exchange Sort', 0, 'Native JVM', 20, 'Low'),
      },
      {
        stageTag: 'DRIVER PLAN',
        activeLine: 2,
        requestSummary: '`DROP TABLE` on a Managed table permanently deletes underlying cloud files; External (`LOCATION`) tables remove catalog metadata only!',
        memory: snap(14, 'Checks table type (`MANAGED` vs `EXTERNAL`) in Catalog before Storage delete RPC', 0, 'Metadata operation', 0, 'Storage intact for External tables', 0),
      },
    ],
  },
  'graph-analytics-spark': {
    codeLines: [
      'g = GraphFrame(vertices_df, edges_df)  # vertices "id"; edges "src", "dst"',
      'triangles = g.find("(a)-[e1]->(b); (b)-[e2]->(a)").filter("a.id != b.id")',
      'ranks = g.pageRank(resetProbability=0.15, maxIter=10).vertices.orderBy(F.desc("pagerank"))',
    ],
    steps: [
      {
        stageTag: 'CATALYST RULE',
        activeLine: 0,
        requestSummary: 'GraphFrames constructs relational Vertex (`id`) and Edge (`src`, `dst`) DataFrames optimized by Catalyst & Tungsten.',
        memory: snap(12, 'Validates GraphFrame schema (`id`, `src`, `dst`) cleanly', 8, 'Compact relational partitioning', 20, 'No raw Scala GraphX object overhead', 0),
      },
      {
        stageTag: 'SHUFFLE NET',
        activeLine: 1,
        requestSummary: 'Structural Motif Finding `g.find(...)` compiles multi-hop graph patterns into Catalyst joins over Edge/Vertex partitions!',
        memory: snap(14, 'Plans motif multi-join over edges (`src -> dst`)', 16, 'Hash/Sort join state', 40, 'Shuffles matched vertex pairs across executors', 0, 'JVM GraphFrames', 45, 'Low'),
      },
      {
        stageTag: 'SHUFFLE NET',
        activeLine: 2,
        requestSummary: 'Iterative PageRank exchanges edge weights across supersteps — checkpoint every few iterations so lineage stays compact!',
        memory: snap(18, 'Coordinates iterative convergence & periodic lineage checkpoint', 20, 'Caches edge/vertex partitions', 46, 'Passes vertex weights across EdgeRDD triplets', 0, 'Checkpoint recommended >10 iterations', 58, 'Low'),
      },
    ],
  },
};
