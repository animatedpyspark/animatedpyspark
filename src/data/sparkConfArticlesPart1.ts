export type ConfSimMode =
  | 'pod-memory-ram'
  | 'shuffle-dag-aqe'
  | 'join-broadcast'
  | 'io-pruning-files'
  | 'elasticity-ipc-speculation'
  | 'official-prop-sandbox';

export interface SparkConfArticle {
  confId: string;
  headline: string;
  subheadline: string;
  readTimeMin: number;
  simMode: ConfSimMode;
  simOfficialMeta?: {
    propKey: string;
    section: string;
    defaultVal: string;
    mutability: string;
    subsystemName: string;
    topicLink: string;
  };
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
    headline: 'Tiny vs. Fat Executors: Sizing spark.executor.cores Without Triggering GC Storms',
    subheadline:
      'Why 4 to 5 cores per JVM beats both 1-core micro-pods and 16-core monoliths — and where node core math breaks down.',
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
      'Each core maps to one active task slot inside a single Executor JVM process.',
      'Setting 1–2 cores duplicates `TorrentBroadcast` tables and heartbeat overhead across way too many JVMs.',
      'Pushing past 6–8 cores packs concurrent `UnsafeRow` allocations into a huge heap, crowding I/O sockets and stretching GC pauses.',
      'Aim for 4 to 5 cores per executor that divides your node\'s usable vCPUs with zero leftover slots.',
    ],
    storyHook:
      'Provision a 320-core cluster as twenty 16-core executors and the Spark UI looks tidy at launch. Only twenty JVMs to schedule, almost zero process sprawl.\n\nTen minutes into the first heavy `SortMergeJoin`, task durations triple and the Executors tab flashes red with Garbage Collection eating 35% of wall time. Two executors miss heartbeats while frozen in Full GC, forcing the Driver to replay completed shuffle map stages.',
    howInternallyWorks: {
      heading: 'How spark.executor.cores Governs Task Threads and Heap Churn',
      paragraphs: [
        'Think of an Executor JVM as a single shared commercial kitchen, and `spark.executor.cores` as the number of chefs working at that same prep counter. Each slot executes one partition task at a time inside `Executor.threadPool`.',
        'Every chef in that JVM shares one heap, one Netty shuffle client pool, and one local copy of each `TorrentBroadcast` table. Drop down to 1 core per executor and you spin up 5x more kitchens just to process the same data, paying 5x the RAM for duplicated broadcast tables and Driver RPC tracking.',
        'Here is where the opposite cliff hits: push one JVM to 12 or 16 cores and those threads hammer the same Eden space with millions of short-lived `UnsafeRow` and sort buffers at once.\n\nTo feed 16 cores you also raise heap past 32 GB, disabling Compressed Oops and turning minor pauses into multi-second Stop-The-World freezes. Then every healthy task in that JVM stalls together.',
      ],
      bulletSteps: [
        {
          title: '1–2 Cores (Tiny Executor Trap)',
          detail:
            'Multiplies `TorrentBroadcast` copies, off-heap Netty buffers, and Driver heartbeat load across redundant JVMs.',
        },
        {
          title: '4–5 Cores (Production Sweet Spot)',
          detail:
            'Saturates S3 and HDFS read streams, shares broadcast memory 4–5 ways, and keeps JVM heap at or below 29 GB.',
        },
        {
          title: '8–16 Cores (Fat Executor Cliff)',
          detail:
            'Exceeds the 32 GB Compressed Oops boundary, contends on cloud NIC queues, and triggers multi-second GC freezes.',
        },
      ],
    },
    beforeCode: {
      title: 'Fat 16-Core Executors (GC Thrashing)',
      code: `spark-submit \\
  --num-executors 10 \\
  --executor-cores 16 \\
  --executor-memory 64g \\
  job.py`,
      issue:
        'Pushing heap to 64 GB turns off 32-bit Compressed Oops while 16 shuffle threads fight over one collector, stalling heartbeats.',
    },
    afterCode: {
      title: 'Balanced 5-Core Topology',
      code: `spark-submit \\
  --num-executors 32 \\
  --executor-cores 5 \\
  --executor-memory 24g \\
  --conf spark.executor.memoryOverhead=5g \\
  job.py`,
      benefit:
        'Delivers the exact same 160 task slots while keeping heaps under the 32 GB pointer cliff and total GC time below 2%.',
    },
    incidentTimeline: [
      '00:00 — Nightly 1.8 TB clickstream ETL launches on 10 × 16-core executors (110 GB node RAM each).',
      '00:14 — Wide `groupBy` shuffle saturates Eden allocation across 16 threads; Full GC spikes to 14s.',
      '00:22 — Two executors miss heartbeat windows while paused; Driver marks them dead and replays Stage 2.',
      'FIX — Switched to 32 × 5-core executors (24 GB heap + 5 GB overhead). Runtime fell from 48 min to 19 min.',
    ],
    formulaOrRule:
      'Pick 4 or 5 cores per executor that divides each worker node\'s usable cores evenly (leaving zero stranded vCPUs), while holding `spark.executor.memory` at or below 29 GB.',
    commonMistakes: [
      'Calling `spark.conf.set("spark.executor.cores", 5)` inside Python after `SparkSession` starts — executor JVMs already booted with cluster defaults.',
      'Choosing 5 cores on a node with 16 usable vCPUs (3 × 5 = 15), stranding 1 core per node across a 100-node fleet instead of packing 4 × 4.',
    ],
  },

  'conf-executor-overhead': {
    confId: 'conf-executor-overhead',
    headline: 'Linux OOMKill Exit Code 137: Why spark.executor.memoryOverhead Saves PySpark Containers',
    subheadline:
      'Why containers die with zero Java OutOfMemoryError — and how forked Python workers, Arrow batches, and Netty devour native OS RAM.',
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
      'YARN and Kubernetes cap each pod at `spark.executor.memory` + `spark.executor.memoryOverhead`.',
      'JVM `-Xmx` only covers Java and Catalyst objects; Python workers, Arrow, Netty, and RocksDB allocate native OS memory out of Overhead.',
      'Exit Code 137 is Linux `SIGKILL` (`128 + 9`), meaning combined RSS breached the container cgroup ceiling.',
      'Raise overhead to 20–35% for `@pandas_udf`, Arrow IPC, native ML models, or RocksDB streaming state.',
    ],
    storyHook:
      'Open the stderr log of a crashed PySpark executor and you often see healthy GC numbers, 60% JVM heap usage, and zero `OutOfMemoryError` traces. Right at the bottom sits one blunt line: `Container killed on request. Exit code is 137`.\n\nSpark did not throw that error. The Linux kernel cgroup OOM killer shot the container dead because native OS processes outside Java heap pushed total pod RAM past its ceiling.',
    howInternallyWorks: {
      heading: 'Inside the Container Cgroup: JVM Heap vs. Native OS Memory',
      paragraphs: [
        'YARN NodeManager and Kubernetes kubelet wrap each executor inside a strict cgroup memory fence equal to `spark.executor.memory + spark.executor.memoryOverhead`. By default, Spark grants only `max(384 MB, 10%)` for that overhead buffer.',
        'Picture the pod as a shipping container split into a locked Java crate and an open OS deck. When PySpark runs UDFs or `@pandas_udf`, Spark forks one CPython `pyspark.daemon` worker per active core on that open OS deck.\n\nArrow column batches, NumPy arrays, XGBoost trees, Netty direct shuffle buffers, and RocksDB state all live there — completely invisible to `-Xmx`.',
        'Watch what happens when a 24 GB heap sits at 23 GB RSS under legal `-Xmx` rules while 4 Python workers spike to 3.5 GB of Arrow batches against a 2.4 GB default overhead. Pod RSS hits 26.5 GB against a 26.4 GB fence. The kernel does not trigger a GC pause or warn the Driver — it terminates the pod instantaneously with Exit 137.',
      ],
      bulletSteps: [
        {
          title: 'JVM Heap (executor.memory)',
          detail: 'Holds Catalyst query operators, `HashedRelation` broadcast maps, shuffle sort arrays, and `.cache()` blocks.',
        },
        {
          title: 'OS Overhead (memoryOverhead)',
          detail: 'Feeds forked Python workers, Apache Arrow IPC buffers, Netty direct I/O memory, and RocksDB state stores.',
        },
        {
          title: 'Exit Code 137 Trigger',
          detail: 'Kernel kills the container the millisecond `(JVM RSS + Native OS RSS) > Container Limit` — even 50 MB over.',
        },
      ],
    },
    beforeCode: {
      title: 'Default 10% Overhead Under Arrow & Python',
      code: `spark-submit \\
  --executor-cores 4 \\
  --executor-memory 24g \\
  # Implicit default overhead = 2.4g! Crashes on 4 Python workers
  ml_scoring.py`,
      issue:
        'Four Python workers plus Arrow batches claim ~4.5 GB of native OS RAM against a 2.4 GB default overhead budget, triggering Exit 137.',
    },
    afterCode: {
      title: 'Carved Heap + 30% Native Overhead',
      code: `spark-submit \\
  --executor-cores 4 \\
  --executor-memory 20g \\
  --conf spark.executor.memoryOverhead=6g \\
  ml_scoring.py`,
      benefit:
        'Keeps the same ~26 GB node footprint while shifting 3.6 GB from JVM heap into native headroom so Python and Arrow run without kernel kills.',
    },
    incidentTimeline: [
      'Symptom: Daily fraud-scoring pipeline aborted randomly during Stage 4 on EKS with Exit Code 137.',
      'Diagnosis: Executor heap telemetry peaked at 62%, clearing Java GC; forked Pandas UDFs + Arrow consumed 4.2 GB off-heap.',
      'Fix: Trimmed `executor.memory` from `24g` to `20g`, set `memoryOverhead=6g`, and lowered `arrow.maxRecordsPerBatch` to `10000`.',
      'Result: Zero Exit 137 kills across the next 90 consecutive SLA runs.',
    ],
    formulaOrRule:
      'Keep `executor.memory + memoryOverhead` inside usable node RAM. Use 15–20% overhead for pure Scala/SQL and 25–35% for PySpark UDFs, Arrow, or RocksDB.',
    commonMistakes: [
      'Raising `spark.executor.memory` to fix Exit 137 — giving the JVM a larger `-Xmx` lets Java hoard even more RAM before GC runs, starving Python overhead further or busting node limits.',
      'Leaving `spark.sql.execution.arrow.maxRecordsPerBatch` at huge batch counts alongside 5+ cores per pod without scaling overhead to match.',
    ],
  },

  'conf-driver-memory': {
    confId: 'conf-driver-memory',
    headline: 'Protecting the Spark Driver: Sizing spark.driver.memory and maxResultSize Before Stage 0',
    subheadline:
      'Why a 1 GB default Driver crashes while parsing Delta logs and building broadcasts — and why setting maxResultSize to 0 destroys shared edge nodes.',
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
      'The Driver is a single JVM running Catalyst optimization, lakehouse metadata pruning, broadcast prep, and result collection.',
      'Spark\'s 1 GB default driver heap breaks quickly on wide schemas, thousands of Parquet partitions, or concurrent `BroadcastHashJoin` builds.',
      'Allocate 8–16 GB for enterprise production Drivers and lock `spark.driver.maxResultSize` at 2–4 GB as a circuit breaker against `.collect()` mistakes.',
    ],
    storyHook:
      'Teams often throw 40 beefy executors at a job while leaving the single Driver on its `1g` default. Then a 12-way star-schema join dies with `OutOfMemoryError: Java heap space` before a single executor launches Stage 0.\n\nNo shuffle ran yet. The Driver collapsed alone while unpacking Catalyst query plans, scanning `_delta_log` file manifests, and indexing broadcast tables.',
    howInternallyWorks: {
      heading: 'Four Memory Spikes That Strike Only the Driver JVM',
      paragraphs: [
        'Think of the Driver as an air-traffic control tower holding every flight manifest in RAM before clearing a plane for takeoff. Catalyst parses, resolves, and optimizes your entire SQL or DataFrame AST right inside that single process.',
        'Next, reading Delta Lake or Iceberg tables loads Parquet file-level stats and partition manifests (`_delta_log` checkpoints) into Driver memory for data skipping.\n\nThen every `BroadcastHashJoin` pulls the small table back to the Driver first to pack a `HashedRelation` index and chop it into chunks for `TorrentBroadcast`.',
        'Finally, every `.collect()`, `.toPandas()`, or `take(N)` streams executor partitions over Netty straight into Driver heap. Leave `spark.driver.maxResultSize` at `0` (unlimited) and one careless `.collect()` on a 500 GB table will blow up the entire gateway host.',
      ],
      bulletSteps: [
        {
          title: 'Catalyst Plans & Delta Manifests',
          detail: 'Wide 300+ column projections and 100k+ Parquet files routinely consume 1–3 GB before tasks ever ship.',
        },
        {
          title: 'Concurrent Broadcast Prep',
          detail: 'Materializing three 150 MB dimension tables in parallel burns 1–2 GB of temporary Driver heap during `HashedRelation` builds.',
        },
        {
          title: 'maxResultSize Circuit Breaker',
          detail: 'Keeping `maxResultSize` at `2g`–`4g` fails fast on accidental `.collect()` calls instead of OOM-killing shared Airflow or edge boxes.',
        },
      ],
    },
    beforeCode: {
      title: 'Starved 1 GB Default Driver',
      code: `spark-submit \\
  --num-executors 40 \\
  --executor-memory 16g \\
  # Driver left at default 1g! Crashes compiling wide Delta join + broadcasts
  star_schema_etl.py`,
      issue:
        'Driver crashes during Catalyst planning or `TorrentBroadcast` construction with `OutOfMemoryError: Java heap space`.',
    },
    afterCode: {
      title: 'Right-Sized 12 GB Driver + 4 GB Safety Cap',
      code: `spark-submit \\
  --driver-memory 12g \\
  --conf spark.driver.maxResultSize=4g \\
  --num-executors 40 --executor-memory 16g \\
  star_schema_etl.py`,
      benefit:
        'Gives Catalyst, Delta file skipping, and concurrent broadcasts ample heap while tripping fast if code tries to `.collect()` gigabytes.',
    },
    incidentTimeline: [
      'Retail pricing job joined 4 filtered product and promo broadcasts across a 400-column Star Schema.',
      'Driver died repeatedly before Stage 0 while building concurrent `HashedRelation` maps.',
      'Setting `--driver-memory 12g` and `maxResultSize=4g` dropped plan and broadcast prep to 1.4s.',
    ],
    formulaOrRule: 'Dev and medium pipelines: 4–8 GB Driver. Production Delta, wide SQL, or ML pipelines: 8–16 GB Driver with `maxResultSize=2g`–`4g`.',
    commonMistakes: [
      'Setting `spark.driver.maxResultSize=0` to silence a Driver threshold error instead of removing `.collect()` or `.toPandas()`.',
      'Submitting `--deploy-mode client --driver-memory 16g` from a 4 GB Airflow worker pod — the kernel kills your Airflow container at JVM startup.',
    ],
  },

  'conf-memory-fraction': {
    confId: 'conf-memory-fraction',
    headline: 'Spark Unified Memory: Tuning spark.memory.fraction and storageFraction to Stop Disk Spills',
    subheadline:
      'How Execution sort buffers and Storage cache blocks share one dynamic heap pool — and why aggressive .cache() calls starve downstream joins.',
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
      'Execution (shuffles, joins, sorts) and Storage (`.cache()`, broadcasts) share one Unified Memory Pool equal to `spark.memory.fraction` (default `60%`) of `(heap - 300 MB)`.',
      'Only `spark.memory.storageFraction` (default `50%` of Unified Memory) acts as a protected floor for cached blocks.',
      'Execution can borrow unused Storage space and evict cached blocks down to that floor; Storage can never evict Execution.',
      'Dropping `storageFraction` to `0.2`–`0.3` in ETL jobs with minimal caching prevents `ExternalSorter` from dumping shuffle data to disk.',
    ],
    storyHook:
      'A pipeline runs twice as slowly without throwing one exception. Open the Spark UI Stages tab and two numbers explain the drag: `Shuffle Spill (Memory): 120 GB` and `Shuffle Spill (Disk): 48 GB`.\n\nExecution ran out of JVM heap inside the Unified Pool. Instead of aggregating in memory, Spark froze the sort, serialized `UnsafeRow` pages, and dumped them onto local NVMe or EBS disks.',
    howInternallyWorks: {
      heading: 'Inside UnifiedMemoryManager: Elastic Walls and Asymmetric Eviction',
      paragraphs: [
        'Every Executor carves its JVM heap into three buckets: **300 MB Reserved** for Spark internal metadata, **User Memory** (`1 - spark.memory.fraction`, holding Python wrappers and custom UDF objects), and **Unified Memory** (`spark.memory.fraction`, defaulting to `60%`).',
        'Picture Unified Memory as two adjacent loading bays separated by a sliding divider set at `spark.memory.storageFraction` (`50%`). **Storage** holds `.cache()` blocks and unrolled broadcast data; **Execution** holds hash aggregation maps, radix sort buffers, and window frames.',
        'Here is the catch most engineers miss: that divider moves in only one direction under pressure. If Storage sits empty, Execution expands across almost 100% of the pool.\n\nIf `.persist(MEMORY_ONLY)` fills 75% of the pool first and a heavy join arrives later, Execution shoves the divider back to the 50% `storageFraction` floor and evicts excess cache blocks — yet can never reclaim the protected 50% floor, forcing the join to spill to disk.',
      ],
      bulletSteps: [
        {
          title: 'Over-Caching With MEMORY_ONLY',
          detail:
            'When cached blocks occupy the `storageFraction` floor, Execution loses half of Unified Memory and spills shuffle partitions to disk.',
        },
        {
          title: 'Why MEMORY_AND_DISK Wins',
          detail:
            'Evicted cache partitions drop sequentially to local disk instead of triggering expensive full-DAG recomputation on the next stage.',
        },
        {
          title: 'Where Raising fraction Backfires',
          detail:
            'Cranking `spark.memory.fraction` to `0.85` shrinks User Memory to 15%, starving custom UDF data structures and triggering sudden heap OOMs.',
        },
      ],
    },
    beforeCode: {
      title: 'Unbounded Caching Starving Downstream Sort',
      code: `df_raw.persist(StorageLevel.MEMORY_ONLY)  # consumes 55% Unified Pool
df_agg = df_raw.groupBy("acct").agg(...)  # only 45% left -> heavy Disk Spill!`,
      issue:
        'Cached `df_raw` claims the Unified Pool floor, forcing `ExternalSorter` to spill `groupBy` buckets to disk.',
    },
    afterCode: {
      title: 'Lower Storage Floor + Explicit Unpersist',
      code: `--conf spark.memory.fraction=0.65 \\
--conf spark.memory.storageFraction=0.3 \\
# And use MEMORY_AND_DISK + df.unpersist() right after downstream reuse!`,
      benefit:
        'Opens 70%+ of Unified Memory for shuffle and join operators while freeing cached blocks the moment reuse ends.',
    },
    incidentTimeline: [
      'Six-stage credit-risk pipeline persisted three large intermediate DataFrames with `StorageLevel.MEMORY_ONLY`.',
      'Stage 5 `SortMergeJoin` recorded 85 GB of disk spill despite 32 GB node RAM.',
      'Dropped redundant caches, added `.unpersist()`, and set `storageFraction=0.3` — disk spill fell to 0 GB and runtime dropped from 38m to 11m.',
    ],
    formulaOrRule: 'Unified Memory Pool = `(executor.memory - 300 MB) × spark.memory.fraction`. Default `fraction=0.6` works well; drop `storageFraction` to `0.2`–`0.3` for cache-light ETL.',
    commonMistakes: [
      'Pushing `spark.memory.fraction` to `0.9` — User Memory collapses and UDF allocations OOM the executor.',
      'Calling `.cache()` on a DataFrame consumed by only one `.write()` action — you burn serialization CPU and pool RAM for zero reuse.',
    ],
  },

  'conf-g1gc-oops': {
    confId: 'conf-g1gc-oops',
    headline: 'Eliminating 15-Second GC Freezes: G1GC and the 32 GB Compressed Oops Cliff',
    subheadline:
      'Why executors vanish mid-shuffle during Stop-The-World sweeps — and why a 34 GB JVM holds less data than a 29 GB one.',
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
      'Keep `spark.executor.memory` at or below `29`–`31 GB` so the JVM retains 32-bit Compressed Oops pointers.',
      'Step over ~32 GB and object references double from 4 bytes to 8 bytes, cutting usable heap capacity by ~15–20%.',
      'Adding `-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35` sweeps Old Gen regions early, preventing multi-second heartbeat timeouts.',
    ],
    storyHook:
      'Bump executor memory from `28g` to `36g` expecting headroom and something counterintuitive happens: GC time climbs, cache eviction accelerates, and executors start dying mid-shuffle with `ExecutorLostFailure (heartbeat timed out)`.\n\nThose executors did not crash. They crossed two JVM traps at once: the 32 GB Compressed Oops boundary and a late full-heap GC freeze.',
    howInternallyWorks: {
      heading: 'Two JVM Cliffs Every Large Spark Executor Hits',
      paragraphs: [
        'Think of JVM object pointers like warehouse bin numbers. Below ~32 GB of heap (`29`–`31 GB` is the safe ceiling depending on object alignment), the JVM compresses 64-bit addresses into compact 4-byte Compressed Oops.',
        'Cross that ~32 GB threshold by even a few megabytes and every object reference swells to 8 bytes. Metadata overhead balloons across millions of Spark objects, meaning a 34 GB heap often fits fewer cached records than a 29 GB heap.',
        'Then comes the collector cliff. Legacy ParallelGC lets Old Generation fill nearly to 100% before freezing every thread in the JVM for 10–25 seconds to compact it all at once.\n\nWhile paused, the executor misses Driver heartbeats and gets declared dead. Switching to `G1GC` with `InitiatingHeapOccupancyPercent=35` kicks off incremental background marking at 35% occupancy so pauses stay under 200 ms.',
      ],
      bulletSteps: [
        {
          title: 'The 32 GB Pointer Penalty',
          detail: 'At `29g`, pointers take 4 bytes; at `34g`, every pointer doubles to 8 bytes and eats gigabytes of capacity before storing a single row.',
        },
        {
          title: 'Early G1 Marking (IHOP=35)',
          detail: 'Sweeps Old Gen regions concurrently at 35% occupancy instead of waiting for an emergency Stop-The-World compaction.',
        },
        {
          title: 'Where G1 Tuning Backfires',
          detail: 'Setting IHOP too low (e.g., `10`) keeps background GC threads burning CPU constantly on healthy steady-state caches.',
        },
      ],
    },
    beforeCode: {
      title: 'Oversized 36 GB Heap on ParallelGC',
      code: `--executor-memory 36g \\
# 64-bit uncompressed pointers + late full-heap sweeps!`,
      issue:
        'Loses 32-bit Compressed Oops pointers and lets Old Gen fill until 12–18s Stop-The-World pauses sever Driver heartbeats.',
    },
    afterCode: {
      title: 'Sub-31 GB Heap + Early G1GC Sweeps',
      code: `--executor-memory 24g \\
--conf "spark.executor.extraJavaOptions=-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35"`,
      benefit:
        'Preserves 4-byte pointers and keeps max GC pauses under 200 ms so executors never miss heartbeat intervals.',
    },
    incidentTimeline: [
      'AdTech window aggregation pipeline showed >20% red GC time in Spark UI and repeated `ExecutorLostFailure` timeouts in Stage 3.',
      'Replaced 36 GB ParallelGC executors with `24g` executors running `-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35`.',
      'Max GC pause dropped from 14 seconds to 180 milliseconds with zero stage retries.',
    ],
    formulaOrRule: 'Scale out with more `<= 29 GB` executors instead of scaling any single JVM past 32 GB.',
    commonMistakes: [
      'Passing `-Xmx24g` inside `spark.executor.extraJavaOptions` — Spark refuses to boot executors because `spark.executor.memory` owns `-Xmx`.',
      'Increasing `spark.network.timeout` to hide 25-second GC freezes instead of fixing heap sizing and G1GC flags.',
    ],
  },

  'conf-shuffle-partitions': {
    confId: 'conf-shuffle-partitions',
    headline: 'Tuning spark.sql.shuffle.partitions: Leaving the 200 Default Behind at TB Scale',
    subheadline:
      'Why Spark\'s hardcoded 200 chokes 1 TB joins on disk spill — and why blindly jumping to 40,000 clogs the Driver\'s MapOutputTracker.',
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
      '`spark.sql.shuffle.partitions` (default `200`) sets how many target buckets wide operators (`groupBy`, `join`, `window`) split rows into.',
      'Size initial shuffle partitions for roughly `128`–`256 MB` of post-map data per task (`2,000`–`4,000` for a 500 GB shuffle).',
      'Leaving `200` on a 1 TB shuffle forces 5 GB per reducer slot, triggering massive disk spills and leaving extra cluster cores idle.',
      'Cap initial partitions around `2,000`–`8,000` when AQE is enabled so `MapOutputTracker` metadata never overwhelms Driver RAM.',
    ],
    storyHook:
      'A job finishes smoothly on 20 GB in staging, then hits 1.2 TB in production and collapses under 140 GB of shuffle disk spill. Check the cluster config and Spark\'s decade-old default sits untouched: `spark.sql.shuffle.partitions = 200`.\n\nTwo hundred tasks sounded fine on 20 GB (100 MB each). At 1.2 TB, every single reducer task has to haul and sort 6 GB of records inside a ~3 GB task memory budget.',
    howInternallyWorks: {
      heading: 'SortShuffleManager at 200 vs. 2,000 vs. 40,000 Partitions',
      paragraphs: [
        'Every wide exchange (`groupBy`, `join`, `distinct`, `repartition`, `window`) runs a hash partitioner across Map outputs: `abs(hash(key)) % P`, where `P` equals `spark.sql.shuffle.partitions`.',
        'Picture sorting incoming freight into `P` shipping pallets. With `P = 200` on `1,000 GB`, each pallet weighs `5 GB`. When a 24 GB executor shares heap across 5 cores, each slot gets maybe 2–3 GB of Unified Memory — so `ExternalSorter` dumps overflow pages onto local disk. Worse, if your cluster holds 400 cores, 200 cores sit completely idle while waiting.',
        'Here is the opposite cliff: jump straight to `P = 40,000` thinking AQE will merge it later, and every Mapper still writes index slices for 40,000 buckets and reports `MapStatus` arrays back to the Driver\'s `MapOutputTracker`.\n\nScheduler overhead and metadata RPCs balloon before AQE even executes coalescing. Pick `1,000`–`8,000` (~128–256 MB slices) and let `coalescePartitions` shrink the tail.',
      ],
      bulletSteps: [
        {
          title: 'Too Few (200 on 1 TB)',
          detail: 'Loads ~5 GB onto every reducer slot, triggers heavy NVMe/EBS disk spills, and leaves any cluster above 200 cores partially idle.',
        },
        {
          title: 'Balanced (1,000–4,000 on 1 TB)',
          detail: 'Keeps every task slot near 128–256 MB in memory with zero disk spill while saturating cluster cores.',
        },
        {
          title: 'Excessive (40,000+)',
          detail: 'Inflates `MapOutputTracker` RPC payloads on the Driver, slows task scheduling, and explodes small-file counts if AQE cannot coalesce.',
        },
      ],
    },
    beforeCode: {
      title: 'Default 200 Partitions (5–6 GB Per Task)',
      code: `# Runs with hidden spark.sql.shuffle.partitions = 200
orders.groupBy("customer_id").agg(F.sum("amount")).write.parquet("out/")`,
      issue:
        'Every reducer sorts 5–6 GB on a 1.2 TB input, dumping 140 GB of shuffle spill onto disk and stretching runtime to 52 minutes.',
    },
    afterCode: {
      title: 'Right-Sized Shuffle + AQE Coalescing',
      code: `spark.conf.set("spark.sql.shuffle.partitions", "2000")
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", 256 * 1024 * 1024)
orders.groupBy("customer_id").agg(F.sum("amount")).write.parquet("out/")`,
      benefit:
        'Bounds peak per-task shuffle memory to ~256 MB during the wide exchange while AQE merges sparse post-aggregation output files.',
    },
    incidentTimeline: [
      'E-commerce order deduplication at 1.2 TB raw volume stalled at 52 minutes with 140 GB of shuffle disk spill.',
      'Raised `spark.sql.shuffle.partitions` from `200` to `4000` with AQE coalescing enabled.',
      'Disk spill dropped from 140 GB to 0 bytes and job runtime fell from 52 min to 11 min.',
    ],
    formulaOrRule: 'Target `P = min(8000, max(totalCores * 2, ceil(shuffleMB / 256)))` with AQE enabled.',
    commonMistakes: [
      'Assuming `spark.default.parallelism` tunes DataFrames and SQL — it only governs legacy RDD transformations; SQL and DataFrames strictly follow `spark.sql.shuffle.partitions`.',
      'Leaving `200` hardcoded in shared cluster configs across both 50 MB micro-jobs and 2 TB nightly batch jobs.',
    ],
  },

  'conf-reducer-in-flight': {
    confId: 'conf-reducer-in-flight',
    headline: 'Stopping FetchFailedException Storms: Throttling Shuffle Netty Fetches and Retries',
    subheadline:
      'Why multi-terabyte joins crash at 88% on Spot fleets — and how maxReqsInFlight plus a 100-second retry budget keeps stages alive.',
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
      'Reducers fetch shuffle segments concurrently over Netty (`BlockTransferService`).',
      'Unbounded `spark.reducer.maxReqsInFlight` (`Int.MaxValue`) lets hundreds of tasks slam one mapper socket at once, spiking native Netty buffers and timeouts.',
      'Default retry settings (`3 × 5s = 15s`) give up before a Spot replacement or 20s GC freeze finishes.',
      'Throttle `maxReqsInFlight=2`, `maxBlocksInFlightPerAddress=1`, and stretch retries (`10 × 10s = 100s`) on Spot or multi-TB clusters.',
    ],
    storyHook:
      'Few Spark failures hurt worse than watching a 4 TB join cruise to 88% completion, only to abort with `FetchFailedException: Failed to connect to /10.0.14.22:7337`.\n\nBecause a shuffle block timed out during a brief Spot interruption or GC stall, Spark tears down the stage and replays an hour of map compute.',
    howInternallyWorks: {
      heading: 'Netty Fetch Congestion and the 15-Second Timeout Cliff',
      paragraphs: [
        'When a Reducer stage starts, every task opens parallel TCP streams to pull its `.index`-mapped byte slices from dozens or hundreds of Mapper nodes (capped by default only at `48 MB` per fetch via `maxSizeInFlight`).',
        'Think of hundreds of delivery trucks backing into the same loading dock at once. Because `spark.reducer.maxReqsInFlight` defaults to `Int.MaxValue`, burst fetches spike off-heap Netty direct buffers on target nodes simultaneously.',
        'If one busy Mapper hits an 18-second GC freeze or AWS Spot termination notice right during that burst, Spark\'s default patience (`maxRetries=3`, `retryWait=5s` = 15 seconds total) expires and throws `FetchFailedException`.\n\nCapping concurrency (`maxReqsInFlight=2`, `maxBlocksInFlightPerAddress=1`) and expanding the budget to `10 × 10s = 100s` lets the stage ride out transient hiccups — though note that over-throttling to `1` request on healthy on-demand NVMe clusters can cap network throughput slightly.',
      ],
      bulletSteps: [
        {
          title: 'The 15-Second Default Cliff',
          detail: 'Default `3` retries × `5s` wait gives only 15 seconds to survive a busy shuffle node; `10 × 10s` provides a 100-second runway.',
        },
        {
          title: 'Capping Netty Direct Memory',
          detail: 'Setting `maxReqsInFlight=2` and `maxBlocksInFlightPerAddress=1` prevents concurrent socket bursts from blowing native OS overhead.',
        },
      ],
    },
    beforeCode: {
      title: 'Unthrottled Netty Burst + 15s Retry Limit',
      code: `# Uses default maxReqsInFlight=Int.Max, maxRetries=3, retryWait=5s
spark-submit heavy_spot_join.py`,
      issue:
        'Dies mid-shuffle at ~85% progress whenever one Spot node or congested NIC delays shuffle block replies past 15 seconds.',
    },
    afterCode: {
      title: 'Throttled Fetches + 100-Second Recovery Runway',
      code: `spark-submit \\
  --conf spark.reducer.maxReqsInFlight=2 \\
  --conf spark.reducer.maxBlocksInFlightPerAddress=1 \\
  --conf spark.shuffle.io.maxRetries=10 \\
  --conf spark.shuffle.io.retryWait=10s \\
  heavy_spot_join.py`,
      benefit:
        'Flattens Netty off-heap memory spikes and waits out brief Spot churn or GC stalls without failing the stage.',
    },
    incidentTimeline: [
      'Monthly 4 TB Telecom CDR join on EMR Spot instances failed almost weekly past 80% progress.',
      'Executor logs showed `FetchFailedException` timeouts breaking right after the 15s default retry budget elapsed during Spot replacements.',
      'Set `maxReqsInFlight=2`, `maxBlocksInFlightPerAddress=1`, `maxRetries=10`, and `retryWait=10s` — zero failed runs over the next four months.',
    ],
    formulaOrRule: 'Shuffle Fetch Recovery Runway = `spark.shuffle.io.maxRetries × spark.shuffle.io.retryWait`. Target `60`–`120s` on cloud Spot fleets.',
    commonMistakes: [
      'Misreading `FetchFailedException` as a heap OOM and throwing more RAM at executors when Netty burst concurrency and a 15s retry timer caused the drop.',
      'Setting `maxReqsInFlight=1` and tiny `maxSizeInFlight` globally even on dedicated on-demand clusters with light shuffles, throttling healthy I/O.',
    ],
  },

  'conf-aqe-enabled': {
    confId: 'conf-aqe-enabled',
    headline: 'Adaptive Query Execution (AQE): How Spark 3+ Rewrites Slow Physical Plans Mid-Flight',
    subheadline:
      'Why static planning always guessed blind — and how spark.sql.adaptive.enabled merges empty partitions and flips join strategies at runtime.',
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
      'Static Catalyst optimizes queries before reading data sizes, guessing blindly on `WHERE` filters and selectivity.',
      'AQE pauses at each shuffle or broadcast barrier, reads exact byte counts from `MapOutputTracker`, and rewrites downstream stages live.',
      'It merges sparse partitions (`coalescePartitions`), downgrades inflated `SortMergeJoin` to `BroadcastHashJoin`, and splits skewed join reads.',
      'Blind spot: narrow map-only jobs with zero shuffles never trigger AQE rewrites.',
    ],
    storyHook:
      'Static query planning is like booking moving trucks before opening the closets to see if you own two boxes or two hundred.\n\nBefore Spark 3.0, Catalyst locked `spark.sql.shuffle.partitions = 2000` before knowing `WHERE country = "LU"` threw away 99.8% of rows. The job finished with 2,000 tasks writing 2,000 tiny 40 KB Parquet files onto S3.',
    howInternallyWorks: {
      heading: 'Inside AdaptiveSparkPlanExec: The Runtime Feedback Loop',
      paragraphs: [
        'With `spark.sql.adaptive.enabled=true`, Catalyst wraps the query inside an `AdaptiveSparkPlanExec` coordinator. Spark runs only up to the next `ShuffleMapStage` or broadcast boundary, then pauses.',
        'Once those mappers finish, every partition ID reports exact byte counts to the Driver\'s `MapOutputTracker`. AQE feeds those ground-truth statistics straight back into Catalyst before launching the next stage.',
        'Notice what shifts in the physical plan: if 2,000 shuffle buckets hold only 180 MB combined, `CoalesceShufflePartitions` stitches adjacent buckets up to `advisoryPartitionSizeInBytes` (`64`–`128 MB`), cutting 2,000 tasks down to 2 or 3.\n\nIf a filtered join side drops below `autoBroadcastJoinThreshold`, AQE swaps `SortMergeJoin` for `BroadcastHashJoin` mid-run. Just watch out: map-only `.filter().write()` jobs contain no shuffle barrier, so AQE cannot coalesce their input files.',
      ],
      bulletSteps: [
        {
          title: 'Dynamic Partition Coalescing',
          detail: 'Stitches hundreds of tiny or empty shuffle buckets into healthy ~64–128 MB tasks and output files.',
        },
        {
          title: 'Runtime Join Downgrades',
          detail: 'Converts heavy `SortMergeJoin` into `BroadcastHashJoin` when upstream filters shrink one side under the broadcast threshold.',
        },
        {
          title: 'Where AQE Stays Blind',
          detail: 'Pure map-only pipelines with zero exchanges have no stage barrier, so `coalescePartitions` never runs there.',
        },
      ],
    },
    beforeCode: {
      title: 'AQE Disabled: 4,000 Tiny 100 KB S3 Files',
      code: `spark.conf.set("spark.sql.adaptive.enabled", "false")
spark.conf.set("spark.sql.shuffle.partitions", "4000")
df.filter("plan = 'enterprise'").groupBy("org").count().write.parquet("out/")`,
      issue:
        'Filtered enterprise slice shrinks to 200 MB, yet Spark still launches 4,000 reducers writing 4,000 tiny Parquet files.',
    },
    afterCode: {
      title: 'AQE Enabled: Auto-Coalesced Into ~128 MB Files',
      code: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", 128 * 1024 * 1024)
df.filter("plan = 'enterprise'").groupBy("org").count().write.parquet("out/")`,
      benefit:
        'Starts safely at 4,000 buckets for peak volume while collapsing sparse filtered runs down to 2 tasks and 2 output files.',
    },
    incidentTimeline: [
      'Multi-tenant SaaS funnel job wrote 4,000 × 120 KB files every hour, driving S3 metadata listing latency to 6 minutes.',
      'Turned on AQE with `coalescePartitions.enabled=true` and `advisoryPartitionSizeInBytes=128MB`.',
      'Hourly output collapsed to 14 files (~130 MB each) and total job runtime fell from 6+ min to 1.1 min.',
    ],
    formulaOrRule: 'Keep `spark.sql.adaptive.enabled` and `coalescePartitions.enabled` turned ON in Spark 3.2+, with `advisoryPartitionSizeInBytes` set to `64m`–`256m`.',
    commonMistakes: [
      'Expecting `coalescePartitions` to merge small files on a map-only `.read().filter().write()` pipeline that contains zero shuffles.',
      'Disabling AQE because an old Spark 2 tuning template told your team to turn off adaptive flags.',
    ],
  },

  'conf-aqe-skew': {
    confId: 'conf-aqe-skew',
    headline: 'Escaping the "Stuck at 99%" Join Freeze With spark.sql.adaptive.skewJoin',
    subheadline:
      'When 199 tasks wrap up in 45 seconds and Task #11 grinds 48 GB for an hour — and why skewJoin still leaves groupBy skew untouched.',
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
      'Data skew funnels millions of `NULL`, `"UNKNOWN"`, or whale-tenant keys onto a single reducer task.',
      '`spark.sql.adaptive.skewJoin.enabled=true` inspects shuffle output sizes and splits any join partition exceeding both `skewedPartitionFactor * median` and `skewedPartitionThresholdInBytes`.',
      'Critical boundary: `skewJoin` only heals skewed `JOIN` stages — `groupBy().agg()` and `Window.partitionBy()` skew still demand two-phase salting or null filtering.',
    ],
    storyHook:
      'Watch the Spark UI progress bar sprint from 0% to 99% in 45 seconds, then stall cold on `199/200 tasks` for over an hour.\n\nOpen the Tasks table and the bottleneck jumps out: 199 tasks chewed through 120 MB each while Task #11 swallowed 48 GB because one whale merchant — or a wave of `NULL` keys — hashed to the same bucket.',
    howInternallyWorks: {
      heading: 'How AQE Splits Hot Join Partitions Without Manual Salting',
      paragraphs: [
        'In a standard `SortMergeJoin`, Spark binds Partition `k` of Table A strictly to Partition `k` of Table B on one task slot. If key `NULL` accounts for 40% of rows, one CPU core owns the entire pile while 300 sibling cores sit idle.',
        'When `spark.sql.adaptive.skewJoin.enabled=true` is active, AQE checks every shuffle bucket at the stage barrier against two gates: is `partitionBytes > skewedPartitionFactor (default 5) × medianSize` AND `partitionBytes > skewedPartitionThresholdInBytes (default 256 MB)`?',
        'When Partition #11 (48 GB) fails both checks, AQE chops that hot map read into parallel ~128–256 MB slices (`SkewSplit 11a..11p`) and replicates the matching right-side Partition #11 across all 16 sub-tasks.\n\nNotice the one hard limit: this optimization only rewrites joins — skewed `groupBy()` or `Window` stages stay single-threaded until you salt the key or filter out hot nulls.',
      ],
      bulletSteps: [
        {
          title: 'Factor Gate (skewedPartitionFactor)',
          detail: 'Default `5x` median misses moderate 3x–4x spikes; lowering to `3` catches whale keys sooner.',
        },
        {
          title: 'Absolute Size Floor (thresholdInBytes)',
          detail: 'Default `256 MB` ignores harmless skew on small tables — drop to `64m`–`128m` for mid-size joins.',
        },
        {
          title: 'Join-Only Boundary',
          detail: 'Leaves skewed `groupBy().agg()` and `Window.partitionBy()` untouched; salt those keys manually or filter nulls pre-shuffle.',
        },
      ],
    },
    beforeCode: {
      title: 'Unprotected Skewed SortMergeJoin (99% Hang)',
      code: `# Single NULL / whale merchant key forces 48 GB onto 1 Reducer Task!
txns.join(merchants, "merchant_id").write.parquet("ledger/")`,
      issue:
        'One whale merchant funnels 48 GB onto Task #11, starving 300+ cores for 72 minutes while spilling to disk.',
    },
    afterCode: {
      title: 'AQE Skew Join With Tuned 3x / 128 MB Gates',
      code: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "3")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", 128 * 1024 * 1024)
txns.join(merchants, "merchant_id").write.parquet("ledger/")`,
      benefit:
        'Detects Task #11 at the shuffle barrier, splits it into 16 parallel sub-reads, and drops runtime to 6.5 minutes.',
    },
    incidentTimeline: [
      '750 GB Fintech transaction ledger joined a 180 GB merchant dimension where one payment aggregator held 38% of traffic.',
      'Under static partitioning, Task #11 churned for 72 minutes after the other 199 tasks finished.',
      'Enabled `skewJoin` with `skewedPartitionFactor=3` and `threshold=128MB` — AQE split the hot bucket across 16 tasks and finished in 6.5 minutes.',
    ],
    formulaOrRule: 'Skew rewrite activates when `partitionBytes > max(advisoryPartitionSizeInBytes, medianSize × skewedPartitionFactor)` AND `partitionBytes > skewedPartitionThresholdInBytes`.',
    commonMistakes: [
      'Relying on `skewJoin` to fix a stuck `df.groupBy("country").count()` or `Window.partitionBy("country")` — those stages never use the skew-join rule.',
      'Joining nullable foreign keys directly instead of filtering or splitting `NULL` rows prior to an `INNER` or `LEFT` join.',
    ],
  },
};
