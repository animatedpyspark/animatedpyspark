export type ConfSimMode =
  | 'pod-memory-ram'
  | 'shuffle-dag-aqe'
  | 'join-broadcast'
  | 'io-pruning-files'
  | 'elasticity-ipc-speculation';

export interface SparkConfArticle {
  confId: string;
  headline: string;
  subheadline: string;
  readTimeMin: number;
  simMode: ConfSimMode;
  simInitial: {
    labelA: string;
    minA: number;
    maxA: number;
    stepA: number;
    defaultGoodA: number;
    defaultBadA: number;
    unitA: string;
    labelB?: string;
    minB?: number;
    maxB?: number;
    stepB?: number;
    defaultGoodB?: number;
    defaultBadB?: number;
    unitB?: string;
    toggleLabel?: string;
    defaultToggle?: boolean;
    defaultBadToggle?: boolean;
  };
  tldr: string[];
  storyHook: string;
  howInternallyWorks: {
    heading: string;
    paragraphs: string[];
    bulletSteps: { title: string; detail: string }[];
  };
  beforeCode: { title: string; code: string; issue: string };
  afterCode: { title: string; code: string; benefit: string };
  incidentTimeline: string[];
  formulaOrRule: string;
  commonMistakes: string[];
}

export const SPARK_CONF_ARTICLES_PART1: Record<string, SparkConfArticle> = {
  'conf-executor-cores': {
    confId: 'conf-executor-cores',
    headline: 'Tiny Executors vs Fat Executors: Mastering spark.executor.cores Without Killing GC',
    subheadline:
      'Why 5 cores per JVM is the golden industry sweet spot — and why setting 1 core or 16 cores silently doubles your cloud bill.',
    readTimeMin: 6,
    simMode: 'pod-memory-ram',
    simInitial: {
      labelA: 'spark.executor.cores',
      minA: 1,
      maxA: 16,
      stepA: 1,
      defaultGoodA: 5,
      defaultBadA: 16,
      unitA: 'cores',
      labelB: 'JVM Heap / Executor',
      minB: 4,
      maxB: 48,
      stepB: 2,
      defaultGoodB: 24,
      defaultBadB: 44,
      unitB: 'GB',
      toggleLabel: 'Compressed Oops Safe (<32 GB)',
      defaultToggle: true,
    },
    tldr: [
      'Each core equals 1 concurrent Task slot inside a single Executor JVM.',
      '1–2 cores per executor wastes Broadcast & Driver heartbeat RAM by multiplying JVM instances.',
      '8+ cores per executor overloads single-VM cloud I/O threads and triggers Stop-The-World GC pauses.',
      'Production sweet spot across YARN, Kubernetes, EMR, and Databricks: 4 to 5 cores per executor.',
    ],
    storyHook:
      'A classic mistake engineers make when provisioning a 320-core Spark cluster is choosing "20 giant nodes = 20 giant 16-core Executors" thinking fewer JVMs means less overhead. Ten minutes into the first heavy SortMergeJoin, Spark UI turns bright red with Garbage Collection time exceeding 35% of runtime, tasks time out waiting on heartbeat locks, and the job runs 2.5x slower than expected.',
    howInternallyWorks: {
      heading: 'How spark.executor.cores Shapes Task Scheduling & JVM Threads',
      paragraphs: [
        'Inside Spark, an Executor is a long-running operating-system JVM process. `spark.executor.cores` sets the size of its internal thread pool (`maxConcurrentTasks`), meaning 1 core runs 1 partition task at a time.',
        'All `C` threads share the exact same JVM Heap, the exact same Netty shuffle client pool, and the exact same cached broadcast variables (`TorrentBroadcast`). When `C` is small (e.g. `1`), broadcast tables must be copied 5x more times across 5x as many separate JVMs — eating RAM fast.',
        'Conversely, when `C` rises above `6–8` threads allocating short-lived `UnsafeRow` arrays and sort buffers concurrently inside one giant `>32 GB` heap, GC pause durations spike nonlinearly, freezing every healthy task inside that JVM.',
      ],
      bulletSteps: [
        {
          title: '1 Core ("Tiny Executor") Trap',
          detail:
            'No intra-JVM multi-threading; Broadcast tables & Executor metadata overhead multiply unnecessarily.',
        },
        {
          title: '4–5 Cores ("Golden Sweet Spot")',
          detail:
            'Saturates HDFS/S3 client throughput cleanly, shares broadcast tables 4–5 ways, and keeps heap <= 29 GB.',
        },
        {
          title: '12–16 Cores ("Fat Executor") Trap',
          detail:
            'Crosses 32 GB Compressed Oops pointer threshold, chokes cloud NIC throughput, and causes multi-second GC freezes.',
        },
      ],
    },
    beforeCode: {
      title: 'Fat Executor Anti-Pattern (GC Thrashing)',
      code: `spark-submit \\
  --num-executors 10 \\
  --executor-cores 16 \\
  --executor-memory 64g \\
  job.py`,
      issue:
        'Crosses 32 GB Compressed Oops cliff AND creates massive GC contention across 16 concurrent shuffle threads.',
    },
    afterCode: {
      title: 'Balanced 5-Core Production Topology',
      code: `spark-submit \\
  --num-executors 32 \\
  --executor-cores 5 \\
  --executor-memory 24g \\
  --conf spark.executor.memoryOverhead=5g \\
  job.py`,
      benefit:
        'Identical 160 active CPU slots, zero 32 GB Oops pointer bloat, and <2% total JVM GC time.',
    },
    incidentTimeline: [
      '00:00 — Nightly 1.8 TB clickstream pipeline starts on 10 × 16-core (110 GB RAM) executors.',
      '00:14 — During wide groupBy shuffle, 16 threads rapidly churn eden space -> Full GC pauses jump to 14s.',
      '00:22 — Two executors miss heartbeat deadlines -> Driver marks them dead & re-schedules Stage 2 tasks.',
      'FIX — Switched to 32 × 5-core (24 GB heap + 5 GB overhead). Runtime dropped cleanly from 48 min to 19 min.',
    ],
    formulaOrRule:
      'Pick 4 or 5 cores per executor that divides your cluster total cores cleanly (so active slots = E × C wastes 0 cores), keeping executor heap <= 29 GB.',
    commonMistakes: [
      'Calling spark.conf.set("spark.executor.cores", 5) inside Python code — executor JVMs already booted before user code ran!',
      'Using 1 core per executor on YARN/K8s and wondering why Broadcast tables consume 5x cluster RAM.',
    ],
  },

  'conf-executor-overhead': {
    confId: 'conf-executor-overhead',
    headline: 'Decoding Linux OOMKill Exit Code 137: Why spark.executor.memoryOverhead Saves PySpark Jobs',
    subheadline:
      'Why your Spark job crashes silently with zero Java OutOfMemoryError — and how native Python workers, Arrow buffers, and Netty devour OS memory.',
    readTimeMin: 7,
    simMode: 'pod-memory-ram',
    simInitial: {
      labelA: 'memoryOverhead (%)',
      minA: 5,
      maxA: 45,
      stepA: 5,
      defaultGoodA: 25,
      defaultBadA: 10,
      unitA: '% of heap',
      labelB: 'JVM Heap (executor.memory)',
      minB: 8,
      maxB: 32,
      stepB: 2,
      defaultGoodB: 20,
      defaultBadB: 24,
      unitB: 'GB',
      toggleLabel: 'PySpark @pandas_udf / Arrow Active',
      defaultToggle: true,
      defaultBadToggle: true,
    },
    tldr: [
      'Container RAM limit on YARN / Kubernetes = spark.executor.memory + spark.executor.memoryOverhead.',
      'JVM heap ONLY holds Java/Scala Spark objects; OS native libraries live in Overhead!',
      'Exit Code 137 means the Linux kernel killed the Pod because native RAM + Heap breached container ceiling.',
      'Raise memoryOverhead to 20–35% when using Python @udf, Arrow IPC, XGBoost, RocksDB, or heavy Netty shuffles.',
    ],
    storyHook:
      'Nothing puzzles PySpark teams more than opening the Executor stderr log after an aborted stage and finding ZERO Java `OutOfMemoryError` messages, healthy GC metrics, and a cryptic final line: `Container killed on request. Exit code is 137`. That error does not come from Spark at all — it is Linux SIGKILL (`128 + 9`) executing an instant OS memory termination.',
    howInternallyWorks: {
      heading: 'Inside a Spark Executor Container: Heap vs Off-Heap Native RAM',
      paragraphs: [
        'When YARN NodeManager or Kubernetes kubelet launches an Executor container, it sets a hard cgroup memory ceiling equal to `spark.executor.memory + spark.executor.memoryOverhead` (default overhead is only `max(384 MB, 10%)`).',
        'Inside PySpark pipelines, Spark forks CPython `pyspark.daemon` sub-processes (one per active core!) right inside that SAME container cgroup! When your code allocates Arrow buffers, NumPy arrays, scikit-learn tensors, Netty direct shuffle byte buffers, or RocksDB streaming state, none of those live inside JVM `-Xmx` heap — they come out of native OS overhead.',
        'If JVM heap uses 23 GB (legal under 24 GB `-Xmx`) and 4 Python workers allocate just 3.5 GB total native RAM while overhead was capped at 2.4 GB, total pod RSS hits 26.5 GB against a 26.4 GB cgroup limit. The Linux OOM Killer instantaneously shoots down the entire Pod.',
      ],
      bulletSteps: [
        {
          title: 'What Lives in Heap (`executor.memory`)',
          detail: 'Catalyst objects, broadcast HashedRelation maps, Java hash/sort buffers, `.cache()` blocks.',
        },
        {
          title: 'What Lives in Overhead (`memoryOverhead`)',
          detail: 'Forked Python workers, Apache Arrow zero-copy columns, Netty direct I/O buffers, RocksDB state.',
        },
        {
          title: 'How Exit 137 Triggers',
          detail: 'Kernel checks `(JVM Heap RSS + Native OS RSS) > Pod Limit`. Even 50 MB over triggers instant SIGKILL 137.',
        },
      ],
    },
    beforeCode: {
      title: 'Default 10% Overhead (Crashes Under Arrow/Python)',
      code: `spark-submit \\
  --executor-cores 4 \\
  --executor-memory 24g \\
  # Implicit default overhead = 2.4g! Crashes on 4 Python workers
  ml_scoring.py`,
      issue:
        '4 Python worker processes + Arrow record batches consume ~4.5 GB OS RAM, exceeding 2.4 GB default overhead -> Exit 137.',
    },
    afterCode: {
      title: 'Right-Sized Heap + Generous 25–30% Overhead',
      code: `spark-submit \\
  --executor-cores 4 \\
  --executor-memory 20g \\
  --conf spark.executor.memoryOverhead=6g \\
  ml_scoring.py`,
      benefit:
        'Same ~26 GB node footprint, shifted safely toward native OS headroom so Arrow & Python never trigger Exit 137.',
    },
    incidentTimeline: [
      'Symptom: Daily fraud feature scoring job died randomly at Stage 4 on EKS with "Pod ephemeral/memory OOMKilled (Exit 137)".',
      'Diagnosis: Heap telemetry showed only 62% JVM utilization, proving JVM heap was NOT full — forked Pandas UDFs + Arrow consumed 4.2 GB off-heap.',
      'Fix: Dropped heap from 24g -> 20g and set memoryOverhead=6g (+ tuning arrow.maxRecordsPerBatch=10000).',
      'Result: 0 Exit 137 crashes across 90 consecutive SLA runs.',
    ],
    formulaOrRule:
      'Total Container RAM <= VM Node Usable RAM. Pure Scala/SQL: 15–20% overhead. PySpark UDF / Arrow / RocksDB: 25–35% overhead.',
    commonMistakes: [
      'Raising executor.memory when hitting Exit 137 — that makes JVM claim MORE heap and pushes total container even closer to VM node limits unless memoryOverhead grows too!',
      'Using huge spark.sql.execution.arrow.maxRecordsPerBatch (e.g. 500k) without extra overhead.',
    ],
  },

  'conf-driver-memory': {
    confId: 'conf-driver-memory',
    headline: 'Sizing the Brain of Spark: Why spark.driver.memory & maxResultSize Break Before Stage 0',
    subheadline:
      'Protect your Driver JVM from planning OOMs, wide 500-column schemas, broadcast joins, and accidental .collect() bombs.',
    readTimeMin: 5,
    simMode: 'pod-memory-ram',
    simInitial: {
      labelA: 'spark.driver.memory',
      minA: 1,
      maxA: 32,
      stepA: 1,
      defaultGoodA: 12,
      defaultBadA: 1,
      unitA: 'GB',
      labelB: 'Broadcast / Result Size',
      minB: 100,
      maxB: 5000,
      stepB: 100,
      defaultGoodB: 400,
      defaultBadB: 1600,
      unitB: 'MB',
      toggleLabel: '.collect() / Heavy Metadata Load',
      defaultToggle: false,
    },
    tldr: [
      'The Driver is a single machine orchestrating AST optimization, Delta file logs, broadcasts, and returned results.',
      'Default 1 GB driver heap crashes rapidly on enterprise Star Schemas, wide joins, or multiple broadcasts.',
      'Set driver.memory to 8–16 GB in production, and keep maxResultSize at 2–4 GB as a circuit breaker against `.collect()` bugs.',
    ],
    storyHook:
      'New developers often throw 50 massive Executors at a job while leaving the single Driver on its default `1g` heap. Then a query joining 12 wide dimension tables with Delta logs fails BEFORE a single Executor ever runs a task — blowing up inside the Catalyst optimizer or while assembling Broadcast hash maps.',
    howInternallyWorks: {
      heading: 'Four Memory-Hungry Operations That Only Touch the Driver',
      paragraphs: [
        'Contrary to popular belief, the Driver does much more than ship tiny Task closures. Catalyst parses, analyzes, and rewrites massive SQL/DataFrame Logical Plans right inside the Driver JVM.',
        'Second, reading Delta Lake or Iceberg tables requires loading Parquet file metadata manifests (`_delta_log` checkpoints) into Driver memory. Third, EVERY `BroadcastHashJoin` collects and materializes the small dimension table inside the Driver first to hash-index and split it for `TorrentBroadcast`.',
        'Finally, any `.collect()`, `.toPandas()`, or unguarded `spark.driver.maxResultSize=0` streams executor partitions directly over Netty into single-node Driver heap.',
      ],
      bulletSteps: [
        {
          title: 'Catalyst AST & Delta Log Parsing',
          detail: 'Wide queries (300+ cols) and 100k+ Parquet partitions take 1–3 GB just for plan & pruning state.',
        },
        {
          title: 'Broadcast Preparation',
          detail: 'Collecting 3 concurrent 150 MB tables simultaneously requires ~1–2 GB temporary Driver RAM.',
        },
        {
          title: 'maxResultSize Guardrail',
          detail: 'Never set `0` (unlimited)! A 2g–4g circuit breaker stops an accidental `.collect()` on 500 GB before crashing shared gateway VMs.',
        },
      ],
    },
    beforeCode: {
      title: 'Undernourished 1 GB Default Driver',
      code: `spark-submit \\
  --num-executors 40 \\
  --executor-memory 16g \\
  # Driver left at default 1g! Crashes compiling wide Delta join + broadcasts
  star_schema_etl.py`,
      issue:
        'Job dies during Catalyst planning / broadcast build with Driver java.lang.OutOfMemoryError: Java heap space.',
    },
    afterCode: {
      title: 'Balanced Driver Sizing With Safe Result Cap',
      code: `spark-submit \\
  --driver-memory 12g \\
  --conf spark.driver.maxResultSize=4g \\
  --num-executors 40 --executor-memory 16g \\
  star_schema_etl.py`,
      benefit:
        'Gives Catalyst, Delta file skipping, and concurrent TorrentBroadcasts ample headroom while preventing unbounded collect.',
    },
    incidentTimeline: [
      'Retail pricing pipeline joined 4 filtered product/promo broadcasts across 400-column Star Schema.',
      'Driver crashed repeatedly before Stage 0 finished assembling broadcast HashRelations.',
      'Setting --driver-memory 12g and maxResultSize=4g cut plan prep to 1.4s cleanly.',
    ],
    formulaOrRule: 'Dev/Medium: 4–8g Driver. Production Enterprise / Delta / ML: 8–16g Driver + maxResultSize=2g–4g.',
    commonMistakes: [
      'Setting spark.driver.maxResultSize=0 to "fix" Driver errors instead of removing df.collect() or df.toPandas().',
      'Running client-mode from a 4 GB laptop/airflow pod while requesting --driver-memory 16g.',
    ],
  },

  'conf-memory-fraction': {
    confId: 'conf-memory-fraction',
    headline: 'Spark Unified Memory Explained: How spark.memory.fraction & storageFraction Prevent Disk Spill',
    subheadline:
      'See how Spark splits JVM heap between Execution shuffle buffers and Storage cache blocks — and why Execution always wins eviction.',
    readTimeMin: 6,
    simMode: 'pod-memory-ram',
    simInitial: {
      labelA: 'spark.memory.storageFraction',
      minA: 10,
      maxA: 80,
      stepA: 10,
      defaultGoodA: 30,
      defaultBadA: 70,
      unitA: '% of Unified Pool',
      labelB: 'spark.memory.fraction',
      minB: 40,
      maxB: 80,
      stepB: 5,
      defaultGoodB: 60,
      defaultBadB: 60,
      unitB: '% of Usable Heap',
      toggleLabel: '.cache() Borrowing Execution Space',
      defaultToggle: false,
    },
    tldr: [
      'Since Spark 1.6+, Execution (joins, shuffles, sorts) and Storage (.cache() / broadcasts) share ONE dynamic Unified Memory Pool (`60%` of `heap - 300 MB`).',
      '`spark.memory.storageFraction` (default `50%`) sets the protected FLOOR for cache blocks.',
      'Execution CAN borrow unused Storage space — AND CAN evict cached blocks down to the floor if shuffles need RAM! Storage CANNOT evict Execution.',
      'Lowering `storageFraction` to `0.2–0.3` in non-caching ETL pipelines prevents unnecessary shuffle disk spills.',
    ],
    storyHook:
      'Many Spark jobs slow down by 4x without throwing a single error. When you open the Stages tab in Spark UI, you spot the silent killer: `Shuffle Spill (Memory): 120 GB` and `Shuffle Spill (Disk): 48 GB`. Spark ran out of Execution RAM inside the Unified Pool and had to dump sorted UnsafeRow chunks onto local NVMe/EBS disks.',
    howInternallyWorks: {
      heading: 'Dynamic Borrowing & Priority Inside UnifiedMemoryManager',
      paragraphs: [
        'Every Executor JVM carves heap into three logical zones: **300 MB Reserved** (Spark internal metadata), **User Memory** (`40%` for UDF data structures/Python structs), and **Unified Memory** (`spark.memory.fraction = 60%`).',
        'Inside Unified Memory, `spark.memory.storageFraction = 50%` draws a boundary between **Storage** (cached RDDs/DataFrames) and **Execution** (hash aggregation maps, radix sorters, window buffers). Crucially, this wall is ELASTIC!',
        'When your job performs zero `.cache()` calls, Execution dynamically expands across almost all 100% of Unified Memory. When your job calls `.persist(MEMORY_ONLY)` aggressively, cached blocks may flood past the 50% floor — and later when a heavy SortMergeJoin demands RAM, Execution forces Storage to evict excess blocks back down to the `storageFraction` floor.',
      ],
      bulletSteps: [
        {
          title: 'Over-Caching Danger (`MEMORY_ONLY`)',
          detail:
            'If Storage fills >= storageFraction and stays immune, Execution starves -> ExternalSorter spills shuffle maps to disk.',
        },
        {
          title: 'Why MEMORY_AND_DISK Is Safer',
          detail:
            'When Execution evicts excess cached slices, MEMORY_AND_DISK writes them sequentially to disk rather than recomputing the entire DAG.',
        },
        {
          title: 'Never Cross 31 GB Heap',
          detail:
            'Even setting fraction=0.7 cannot compensate for 64-bit pointer overhead once heap exceeds ~31 GB (Compressed Oops off).',
        },
      ],
    },
    beforeCode: {
      title: 'Over-Caching Starving Downstream Shuffle Sort',
      code: `df_raw.persist(StorageLevel.MEMORY_ONLY)  # consumes 55% Unified Pool
df_agg = df_raw.groupBy("acct").agg(...)  # only 45% left -> heavy Disk Spill!`,
      issue:
        'Cached DataFrame monopolizes memory; execution hash/sort buffers cannot expand cleanly and force disk spills.',
    },
    afterCode: {
      title: 'Lower Storage Floor + Only Cache Reused Sub-DAGs',
      code: `--conf spark.memory.fraction=0.65 \\
--conf spark.memory.storageFraction=0.3 \\
# And use MEMORY_AND_DISK + df.unpersist() right after downstream reuse!`,
      benefit:
        'Frees up 70%+ of Unified Memory for execution sorts/joins, eliminating multi-GB disk spill cleanly.',
    },
    incidentTimeline: [
      '6-stage credit risk feature pipeline cached 3 large intermediate DataFrames via MEMORY_ONLY.',
      'Spark UI revealed 85 GB disk spill in Stage 5 SortMergeJoin despite 32 GB node RAM.',
      'Removed redundant intermediate caches, unpersisted aggressively, and set storageFraction=0.3 -> 0 GB spill, runtime 38m -> 11m.',
    ],
    formulaOrRule: 'Usable Unified Pool = (executor.memory - 0.3 GB) × spark.memory.fraction.',
    commonMistakes: [
      'Setting spark.memory.fraction=0.9 — starves Spark internal metadata & user UDF objects causing sudden JVM OOM!',
      'Caching a DataFrame that is only read by ONE action (`.write()`). You paid serialization/RAM overhead for zero reuse!',
    ],
  },

  'conf-g1gc-oops': {
    confId: 'conf-g1gc-oops',
    headline: 'Beating Stop-The-World GC Stalls: Tuning -XX:+UseG1GC & Keeping Heap Under 32 GB',
    subheadline:
      'Why Executors "disappear" mid-shuffle during 15-second GC pauses — and why a 33 GB executor can hold LESS data than a 29 GB one.',
    readTimeMin: 5,
    simMode: 'pod-memory-ram',
    simInitial: {
      labelA: 'JVM Heap Size (-Xmx)',
      minA: 8,
      maxA: 48,
      stepA: 1,
      defaultGoodA: 24,
      defaultBadA: 36,
      unitA: 'GB',
      labelB: 'IHOP % (Concurrent Mark)',
      minB: 20,
      maxB: 70,
      stepB: 5,
      defaultGoodB: 35,
      defaultBadB: 55,
      unitB: '%',
      toggleLabel: 'Use G1GC (-XX:+UseG1GC) Enabled',
      defaultToggle: true,
    },
    tldr: [
      'Keep spark.executor.memory strictly <= 29–31 GB so JVM Compressed Oops (32-bit pointers) stays enabled.',
      'Above 32 GB heap, JVM switches to 64-bit object pointers, instantly losing ~15–20% effective RAM capacity!',
      'G1GC (`-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35`) cleans old-gen regions incrementally, preventing 15s Stop-The-World freezes.',
    ],
    storyHook:
      'Have you ever upgraded executors from `28g` to `34g` expecting more breathing room, only to see GC pauses worsen and jobs store *less* cached data? Welcome to two subtle JVM cliffs: the 32 GB **Compressed Oops** boundary and legacy **ParallelGC** Stop-The-World sweeps.',
    howInternallyWorks: {
      heading: 'Two Hidden JVM Mechanics Behind Every Spark Executor',
      paragraphs: [
        'On 64-bit servers, normal JVM object references occupy 64 bits (8 bytes). Below roughly 32 GB heap (`~31 GB` safe cutoff), JVM enables **Compressed Oops** — encoding addresses cleanly in 32-bit shifts! Cross `32 GB` even by 1 MB and every pointer inside Spark objects instantly doubles in size.',
        'Second, when executors churn gigabytes of temporary objects (like complex JSON parsing or UDFs), ParallelGC lets Old Gen fill to 99% before pausing EVERY thread inside the JVM for 10–30 seconds ("Full GC"). During that freeze, Executors miss heartbeats — tricking the Driver into thinking they crashed!',
        'Enabling `G1GC` splits heap into tiny regions and begins concurrent background collection early (`InitiatingHeapOccupancyPercent=35`), keeping max pauses under 200 ms.',
      ],
      bulletSteps: [
        {
          title: 'Compressed Oops Cliff (~32 GB)',
          detail: '29g heap uses compact 4-byte pointers; 34g wastes gigabytes strictly on wider 8-byte memory addresses.',
        },
        {
          title: 'Early G1 Concurrent Marking (IHOP=35)',
          detail: 'Starts sweeping old-gen buffers at 35% occupancy BEFORE emergency full-heap freezes happen.',
        },
        {
          title: 'Spark UI Diagnostic Signal',
          detail: 'Executors tab shows "Task Time" vs red "GC Time". Anything > 10% GC Time demands tuning.',
        },
      ],
    },
    beforeCode: {
      title: 'Oversized 36 GB Heap With ParallelGC',
      code: `--executor-memory 36g \\
# 64-bit uncompressed pointers + late full-heap sweeps!`,
      issue:
        'Crosses Compressed Oops limit AND triggers 12–18s Stop-The-World pauses dropping executor heartbeats.',
    },
    afterCode: {
      title: 'Sub-31 GB Compressed Oops + G1GC',
      code: `--executor-memory 24g \\
--conf "spark.executor.extraJavaOptions=-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35"`,
      benefit:
        'Keeps compact 32-bit pointers and limits max GC pauses under 200 ms with zero dropped executors.',
    },
    incidentTimeline: [
      'AdTech window aggregation job hit red GC > 20% and ExecutorLostFailure heartbeat timeouts at Stage 3.',
      'Switched to 24g heap with -XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35.',
      'Max GC pause dropped from 14 seconds to 180 milliseconds with 0 retries.',
    ],
    formulaOrRule: 'Scale OUT with more <= 29 GB Executors rather than scaling UP a single Executor past 32 GB.',
    commonMistakes: [
      'Adding `-Xmx24g` inside extraJavaOptions — Spark rejects startup because `-Xmx` is managed by spark.executor.memory!',
    ],
  },

  'conf-shuffle-partitions': {
    confId: 'conf-shuffle-partitions',
    headline: 'The #1 Most Impactful Switch: Mastering spark.sql.shuffle.partitions at GB to Multi-TB Scale',
    subheadline:
      'Why Spark’s notorious hardcoded default of 200 destroys BOTH 50 MB jobs and 2 TB pipelines — and how to calculate the exact safe number.',
    readTimeMin: 7,
    simMode: 'shuffle-dag-aqe',
    simInitial: {
      labelA: 'spark.sql.shuffle.partitions',
      minA: 50,
      maxA: 10000,
      stepA: 50,
      defaultGoodA: 2000,
      defaultBadA: 200,
      unitA: 'parts',
      labelB: 'Shuffle Data Volume',
      minB: 10,
      maxB: 2000,
      stepB: 50,
      defaultGoodB: 500,
      defaultBadB: 500,
      unitB: 'GB',
      toggleLabel: 'AQE Dynamic Coalesce ON',
      defaultToggle: true,
    },
    tldr: [
      'spark.sql.shuffle.partitions (default 200) sets how many buckets every wide stage (`groupBy`, `join`, `window`) slices data into.',
      'Rule of thumb: target ~128–256 MB per shuffle partition! For 500 GB shuffle -> ~2,000–4,000 partitions.',
      'Setting 200 on a 1 TB join creates massive 5 GB tasks that spill to disk and OOM.',
      'With AQE ON at multi-TB scale, cap initial shuffle.partitions around 2,000–8,000 to protect Driver MapOutputTracker RPC memory.',
    ],
    storyHook:
      'Every Data Engineer eventually inherits a pipeline that runs fine at 20 GB in QA, then crashes horribly in production at 1.2 TB with OutOfMemory and 90 GB disk spill. Nine times out of ten, nobody changed Spark’s 10-year-old default: `spark.sql.shuffle.partitions = 200`.',
    howInternallyWorks: {
      heading: 'What Happens Inside SortShuffleManager at 200 vs 2,000 vs 40,000 Partitions',
      paragraphs: [
        'Whenever Catalyst hits a `ShuffleExchange` (triggered by `groupBy`, `join`, `repartition`, `distinct`, or `window`), Stage 0 Map tasks hash each row’s key `(hash(key) % P)` into `P = spark.sql.shuffle.partitions` target buckets.',
        'If `P = 200` on `1,000 GB` of shuffled bytes, EVERY single Reducer task must pull and sort `1,000 GB / 200 = 5 GB` of records inside a single CPU slot! No standard 16–24 GB Executor (shared across 5 slots = ~3 GB/slot) can hold 5 GB without massive disk spilling or crashing.',
        'Conversely, setting `P = 40,000` blindly when `AQE` is active creates millions of MapStatus metadata offsets tracked inside the Driver `MapOutputTracker` and slows initial planning. That is why pairing a balanced `1,000–8,000` initial `shuffle.partitions` (`~128–256 MB` splits) with `spark.sql.adaptive.coalescePartitions.enabled=true` delivers both low peak task memory AND clean post-agg output sizes!',
      ],
      bulletSteps: [
        {
          title: 'Too Few (`200` on `1 TB`)',
          detail: '5 GB/task -> spills to NVMe/EBS disk, OOMKill risk, leaves 300+ cluster cores idle after first 200 tasks!',
        },
        {
          title: 'Right-Sized (`1,000–4,000` on `1 TB`)',
          detail: 'Keep active cores busy AND cap slice weight around 128–256 MB/task -> zero disk spill.',
        },
        {
          title: 'Way Too Many (`40,000+`)',
          detail: 'Bloats Driver MapStatus tracking, scheduler task overhead, and tiny cloud files if AQE cannot coalesce.',
        },
      ],
    },
    beforeCode: {
      title: 'Stuck on Default 200 (5 GB Tasks -> Spill Explosion)',
      code: `# Runs with hidden spark.sql.shuffle.partitions = 200
orders.groupBy("customer_id").agg(F.sum("amount")).write.parquet("out/")`,
      issue:
        'Each reducer crunches ~5–6 GB on 1.2 TB dataset -> 140 GB disk spill + 52 min SLA failure.',
    },
    afterCode: {
      title: 'Calculated Partition Target + AQE Auto-Coalesce',
      code: `spark.conf.set("spark.sql.shuffle.partitions", "2000")
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", 256 * 1024 * 1024)
orders.groupBy("customer_id").agg(F.sum("amount")).write.parquet("out/")`,
      benefit:
        'Keeps every task under ~256 MB during shuffle while AQE automatically shrinks output down after grouping.',
    },
    incidentTimeline: [
      'E-commerce order deduplication at 1.2 TB raw volume ran 52 minutes with 140 GB shuffle disk spill.',
      'Changed spark.sql.shuffle.partitions from 200 -> 4000 (AQE enabled).',
      'Disk spill dropped from 140 GB to 0 bytes; runtime fell 4.7x to 11 minutes cleanly.',
    ],
    formulaOrRule: 'Initial P ≈ min(8000, max(totalCores * 2, ceil(shuffleMB / 256))) with AQE ON (use our Cluster Calculator!).',
    commonMistakes: [
      'Leaving default 200 forever on enterprise batch ETL because "it worked on sample data".',
      'Forgetting that spark.default.parallelism ONLY controls RDDs — DataFrames/SQL ONLY obey spark.sql.shuffle.partitions!',
    ],
  },

  'conf-reducer-in-flight': {
    confId: 'conf-reducer-in-flight',
    headline: 'Preventing FetchFailedException Storms: Tuning Shuffle Netty Concurrency & Retries',
    subheadline:
      'Why multi-terabyte shuffles fail near 90% on Spot instances — and how maxReqsInFlight & maxRetries make clusters resilient.',
    readTimeMin: 5,
    simMode: 'shuffle-dag-aqe',
    simInitial: {
      labelA: 'maxReqsInFlight',
      minA: 1,
      maxA: 10,
      stepA: 1,
      defaultGoodA: 2,
      defaultBadA: 8,
      unitA: 'concurrent reqs',
      labelB: 'shuffle.io.maxRetries',
      minB: 1,
      maxB: 15,
      stepB: 1,
      defaultGoodB: 10,
      defaultBadB: 3,
      unitB: 'retries',
      toggleLabel: 'Spot Preemption / Network Glitch Simulated',
      defaultToggle: true,
      defaultBadToggle: true,
    },
    tldr: [
      'Reducers pull shuffle slices concurrently over Netty (`BlockTransferService`).',
      'Default `maxReqsInFlight` (`Int.Max`) lets hundreds of tasks flood the same shuffle server socket at once, triggering `FetchFailedException`.',
      'Throttling `maxReqsInFlight=2` and setting `shuffle.io.maxRetries=10`, `retryWait=10s` survives Spot interruptions and temporary GC freezes.',
    ],
    storyHook:
      'There is nothing more heartbreaking in data engineering than watching a 4 TB Spark job cross 88% completion, only for a transient network blip or AWS Spot reclamation to trigger `org.apache.spark.shuffle.FetchFailedException: Failed to connect to /10.0.14.22:7337` — forcing Spark to tear down the entire Stage and re-run an hour of compute.',
    howInternallyWorks: {
      heading: 'Inside Netty Shuffle Fetch Congestion & Backoff Windows',
      paragraphs: [
        'At the start of a Reducer stage, every single task opens parallel TCP connections to fetch its `.index`-sliced byte ranges from up to hundreds of Mapper hosts (`spark.reducer.maxSizeInFlight` defaults to 48 MB).',
        'Because `spark.reducer.maxReqsInFlight` defaults to `Int.MaxValue`, sudden burst requests spike off-heap Netty direct buffers on target Executors simultaneously. If one Mapper host is undergoing a brief GC pause or Spot termination, the default retry policy (`3 retries × 5s = only 15 seconds total!`) gives up prematurely.',
        'By lowering concurrency (`maxReqsInFlight=2`, `maxBlocksInFlightPerAddress=1`) and stretching patience (`maxRetries=10`, `retryWait=10s` -> 100s recovery runway), Spark gracefully rides out transient node congestion without aborting the stage.',
      ],
      bulletSteps: [
        {
          title: 'Total Retry Patience Window',
          detail: 'Default 3 × 5s = only 15s! Bumping to 10 × 10s = 100s survival window acrossSpot/GC blips.',
        },
        {
          title: 'Protecting Executor Off-Heap Netty',
          detail: 'Setting `maxReqsInFlight=2` caps concurrent incoming socket streams, stopping native memory spikes.',
        },
      ],
    },
    beforeCode: {
      title: 'Default Aggressive Netty Burst + Short 15s Timeout',
      code: `# Uses default maxReqsInFlight=Int.Max, maxRetries=3, retryWait=5s
spark-submit heavy_spot_join.py`,
      issue:
        'Dies mid-shuffle at 85% progress when one Spot node or congested NIC delays shuffle block responses > 15s.',
    },
    afterCode: {
      title: 'Throttled Concurrency + 100s Retry Runway',
      code: `spark-submit \\
  --conf spark.reducer.maxReqsInFlight=2 \\
  --conf spark.reducer.maxBlocksInFlightPerAddress=1 \\
  --conf spark.shuffle.io.maxRetries=10 \\
  --conf spark.shuffle.io.retryWait=10s \\
  heavy_spot_join.py`,
      benefit:
        'Tames Netty memory spikes and waits gracefully across temporary Spot or GC hiccups with zero stage failures.',
    },
    incidentTimeline: [
      '4 TB Telecom CDR monthly join on AWS EMR Spot fleet failed almost weekly near completion.',
      'Logs revealed FetchFailed timeouts within the 15s default window during Spot node replacement.',
      'Applied maxReqsInFlight=2 + maxRetries=10 + retryWait=10s -> 0 failed jobs in 4 consecutive months.',
    ],
    formulaOrRule: 'Total Shuffle Fetch Recovery Budget = maxRetries × retryWait (target 60–120s on cloud Spot fleets).',
    commonMistakes: [
      'Confusing FetchFailed network glitches with memory OOMs when the real fix is throttling Netty fetch bursts & extending retryWait.',
    ],
  },

  'conf-aqe-enabled': {
    confId: 'conf-aqe-enabled',
    headline: 'Adaptive Query Execution (AQE): How Spark 3+ Rewrites Physical Plans Live Mid-Flight',
    subheadline:
      'Why static query planning always guessed wrong — and how spark.sql.adaptive.enabled shrinks thousands of empty partitions automatically.',
    readTimeMin: 6,
    simMode: 'shuffle-dag-aqe',
    simInitial: {
      labelA: 'Pre-Shuffle Partitions',
      minA: 200,
      maxA: 4000,
      stepA: 200,
      defaultGoodA: 2000,
      defaultBadA: 2000,
      unitA: 'parts',
      labelB: 'Advisory Target Size',
      minB: 32,
      maxB: 256,
      stepB: 32,
      defaultGoodB: 128,
      defaultBadB: 128,
      unitB: 'MB',
      toggleLabel: 'spark.sql.adaptive.enabled',
      defaultToggle: true,
    },
    tldr: [
      'Static Catalyst optimizations run BEFORE reading actual data sizes (`WHERE` selectivity, filtered joins).',
      'AQE pauses at every Shuffle stage barrier, measures real byte sizes emitted by Mappers, and re-optimizes remaining stages dynamically.',
      'It merges tiny empty partitions (`coalescePartitions`), converts inflated `SortMergeJoin` to `BroadcastHashJoin`, and splits skewed join tasks!',
    ],
    storyHook:
      'Imagine packing luggage before knowing whether you’re bringing 2 shirts or 200 winter coats. Before Spark 3.0, Catalyst had to lock the number of output partitions (`spark.sql.shuffle.partitions = 2000`) BEFORE knowing your `WHERE country = "LU"` filter threw away 99.8% of the rows — leaving Spark generating 2,000 tiny 40 KB Parquet files.',
    howInternallyWorks: {
      heading: 'The Checkpoint Pause: Inside Spark’s AQE Feedback Loop',
      paragraphs: [
        'When `spark.sql.adaptive.enabled=true` is turned on, Spark wraps SQL subtrees in an `AdaptiveSparkPlanExec` controller.',
        'Execution runs lazily up to the first **ShuffleMapStage** or Broadcast leaf. Once Stage 0 tasks complete and report exact byte lengths for every single partition ID back to the Driver’s `MapOutputTracker`, AQE WAKES UP Catalyst and hands it real ground-truth runtime statistics!',
        'If 2,000 shuffle buckets actually contain only 180 MB total, AQE’s `CoalesceShufflePartitions` combines adjacent buckets cleanly up to `spark.sql.adaptive.advisoryPartitionSizeInBytes` (`64 MB–128 MB`) — turning 2,000 wasteful tasks into just 2–3 fast tasks! And if one side of a SortMergeJoin shrank under `autoBroadcastJoinThreshold` after filtering, AQE flips the physical join into `BroadcastHashJoin` immediately!',
      ],
      bulletSteps: [
        {
          title: 'Dynamic Coalescing',
          detail: 'Combines hundreds of sparse/tiny shuffle partitions into healthy ~64–128 MB output files automatically.',
        },
        {
          title: 'Dynamic Join Conversion',
          detail: 'Downgrades costly SortMergeJoin into fast BroadcastHashJoin when post-filter data shrinks < threshold.',
        },
        {
          title: 'Skew Join Rewriting',
          detail: 'Detects fat partitions and auto-splits them cleanly when `skewJoin.enabled=true`.',
        },
      ],
    },
    beforeCode: {
      title: 'AQE Off: 4,000 Tiny 100 KB Output Files After Filter',
      code: `spark.conf.set("spark.sql.adaptive.enabled", "false")
spark.conf.set("spark.sql.shuffle.partitions", "4000")
df.filter("plan = 'enterprise'").groupBy("org").count().write.parquet("out/")`,
      issue:
        'Enterprise rows shrunk to 200 MB, yet Spark still runs 4,000 reducer tasks writing 4,000 tiny files to S3!',
    },
    afterCode: {
      title: 'AQE Enabled: Coalesces Into 2 Clean ~100 MB Files',
      code: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", 128 * 1024 * 1024)
df.filter("plan = 'enterprise'").groupBy("org").count().write.parquet("out/")`,
      benefit:
        'Starts safe at 4,000 for big runs, yet automatically merges sparse slices to 2 tasks + 2 clean files on filtered runs!',
    },
    incidentTimeline: [
      'Multi-tenant SaaS funnel pipeline generated 4,000 × 120 KB files every hourly batch; S3 metadata listing lagged 6 min.',
      'Enabled AQE + coalescePartitions + advisorySize=128 MB.',
      'Hourly outputs shrank to 14 optimal ~130 MB files; end-to-end runtime fell from 6+ min to 1.1 min.',
    ],
    formulaOrRule: 'Always keep AQE + coalescePartitions ON in Spark 3.2+ and set advisoryPartitionSizeInBytes to 64m–256m.',
    commonMistakes: [
      'Forgetting that AQE ONLY kicks in across stage boundaries (shuffles/subqueries) — a pure map-only narrow `.filter().write()` sees zero AQE rewrites.',
      'Turning AQE OFF because an old blog from 2018 (Spark 2.3 era) didn’t use it.',
    ],
  },

  'conf-aqe-skew': {
    confId: 'conf-aqe-skew',
    headline: 'Fixing the "Stuck at 99%" Nightmare: How spark.sql.adaptive.skewJoin Saves Skewed Joins',
    subheadline:
      'What happens when 199 tasks finish in 10 seconds while Task #200 churns 60 GB for an hour — and how AQE splits it dynamically without manual salting.',
    readTimeMin: 6,
    simMode: 'shuffle-dag-aqe',
    simInitial: {
      labelA: 'Skew Ratio (Max / Median Partition)',
      minA: 2,
      maxA: 20,
      stepA: 1,
      defaultGoodA: 12,
      defaultBadA: 12,
      unitA: 'x skew',
      labelB: 'skewedPartitionFactor',
      minB: 2,
      maxB: 10,
      stepB: 1,
      defaultGoodB: 3,
      defaultBadB: 5,
      unitB: 'x threshold',
      toggleLabel: 'AQE skewJoin.enabled ON',
      defaultToggle: true,
    },
    tldr: [
      'Data skew sends millions of `NULL`, `"UNKNOWN"`, or whale-customer rows onto a single unlucky partition task.',
      '`spark.sql.adaptive.skewJoin.enabled=true` inspects MapOutput sizes at the shuffle barrier and splits any partition bigger than `skewedPartitionFactor * median` AND `skewedPartitionThresholdInBytes`.',
      'WARNING: `skewJoin` ONLY cures skewed `JOIN` stages — it does NOT fix skewed `groupBy().agg()` or `Window` stages (those still need 2-phase key salting)!',
    ],
    storyHook:
      'Every Spark engineer recognizes this pain immediately: the progress bar leaps smoothly from 0% to 99% in 45 seconds... and freezes completely on `199/200 tasks` for the next 70 minutes. When you check the Spark UI Tasks page, 199 tasks processed 120 MB each, while Task #11 swallowed 48 GB because 38% of traffic came from a single whale merchant ID or `NULL` key.',
    howInternallyWorks: {
      heading: 'How AQE Rewrites Skewed Join Partitions Behind the Scenes',
      paragraphs: [
        'Without `skewJoin`, SortMergeJoin enforces a strict rule: Partition `k` from Table A MUST join strictly with Partition `k` from Table B inside one single CPU task.',
        'With `spark.sql.adaptive.skewJoin.enabled=true`, AQE pauses right after the shuffle write finishes and evaluates EVERY partition size: Is `partitionBytes > skewedPartitionFactor (default 5) × medianSize` AND `partitionBytes > skewedPartitionThresholdInBytes (default 256 MB)`?',
        'If BOTH trigger on Partition #11 (say 48 GB), AQE dynamically splits that single 48 GB ShuffleMap partition into `N` manageable ~128–256 MB sub-reads (`SkewSplit 11a, 11b, ... 11p`), AND automatically clones the corresponding right-side Partition #11 splits so all 16 sub-tasks finish in parallel across healthy cores!',
      ],
      bulletSteps: [
        {
          title: 'Trigger Condition #1 (Factor)',
          detail: 'Default factor is 5x median partition size — lower to 3x on moderately imbalanced enterprise datasets.',
        },
        {
          title: 'Trigger Condition #2 (Absolute Floor)',
          detail: 'Default 256 MB floor ignores harmless tiny skew (e.g. 5 MB vs 500 KB) — drop to 64m–128m for smaller jobs.',
        },
        {
          title: 'Critical Limitation',
          detail: 'Does NOT rewrite skewed `groupBy()` or `Window.partitionBy()`! Use 2-phase salting or filter nulls for non-join skew.',
        },
      ],
    },
    beforeCode: {
      title: 'Unprotected Skewed SortMergeJoin (99% Task Freeze)',
      code: `# Single NULL / whale merchant key forces 48 GB onto 1 Reducer Task!
txns.join(merchants, "merchant_id").write.parquet("ledger/")`,
      issue:
        'Task #11 spills 48 GB repeatedly and holds 300+ cluster cores hostage for 72 minutes.',
    },
    afterCode: {
      title: 'Tuned AQE Skew Join + Proactive Thresholds',
      code: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "3")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", 128 * 1024 * 1024)
txns.join(merchants, "merchant_id").write.parquet("ledger/")`,
      benefit:
        'AQE slices Task #11 into 16 parallel chunks automatically; execution finishes in 6.5 minutes!',
    },
    incidentTimeline: [
      '750 GB Fintech transaction ledger joined 180 GB merchant dim where 1 payment aggregator accounted for 38% rows.',
      'With default 256 MB/5x thresholds and earlier static Spark, Task #11 ran 72 minutes.',
      'Enabled AQE skewJoin with factor=3 and threshold=128m -> split skewed slice into 16 subtasks -> 6.5 min total.',
    ],
    formulaOrRule: 'Skew Triggers When: Size > max(advisorySize, medianSize × factor) AND Size > thresholdInBytes.',
    commonMistakes: [
      'Expecting AQE skewJoin to cure a skewed `df.groupBy("country").count()` or `Window.partitionBy("country")` — those remain unaffected by `skewJoin`!',
      'Not filtering `NULL` join keys cleanly before Left/Inner joins.',
    ],
  },
};
