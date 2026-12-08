import { TopicEnrichmentMap } from './enrichmentsPart1';

export const ENRICHMENTS_PART_3: TopicEnrichmentMap = {
  // Lesson 11
  'join-strategies': {
    zero: {
      syntax: {
        signature: 'df1.join(broadcast(df2), on="key", how="inner" | "left" | "right" | "full" | "left_semi" | "left_anti")',
        params: [
          { name: 'on', description: 'Join key column name or list/boolean expression (`df1.id == df2.cust_id`).' },
          { name: 'how', description: '`inner`, `left`, `right`, `full`, `left_semi` (keep matching rows without dupes), `left_anti` (find missing rows).' },
          { name: 'broadcast(df2)', description: 'Eliminates network Shuffle on `df1` by copying small lookup `df2` (`< 10 MB` default) to every Executor.' },
        ],
        returns: 'Joined `DataFrame` — choose `left_semi`/`left_anti` when filtering without duplicating left rows.',
      },
      codeBlock: {
        title: 'Example — Inner, Broadcast & `left_anti` Joins With Output',
        code: `from pyspark.sql.functions import broadcast

orders = spark.createDataFrame([(1, 10, 200), (2, 20, 50), (3, 99, 75)], ["oid", "cid", "amt"])
customers = spark.createDataFrame([(10, "Alice"), (20, "Bob")], ["cid", "name"])

# Fast Broadcast Hash Join (zero shuffle of orders!)
joined = orders.join(broadcast(customers), on="cid", how="inner")
joined.show()

# Left Anti Join: find orders referencing missing customers cleanly!
orders.join(customers, on="cid", how="left_anti").show()`,
        outputTable: `+---+---+---+-----+
|cid|oid|amt| name|
+---+---+---+-----+
| 10|  1|200|Alice|
| 20|  2| 50|  Bob|
+---+---+---+-----+

+---+---+---+
|oid|cid|amt|
+---+---+---+
|  3| 99| 75|
+---+---+---+`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Join Decision Pipeline: BroadcastHashJoin vs SortMergeJoin',
        subtitle: 'Why eliminating Shuffle is 10x faster for dimension tables',
        steps: [
          { label: '1. Size Check (< 10 MB)', detail: 'Catalyst or AQE detects small right table fits comfortably in Executor RAM.', metric: '4.8 MB Lookup', accent: 'cyan' },
          { label: '2. TorrentBroadcast', detail: 'Driver splits & distributes read-only hash map chunks over P2P Executor network.', metric: 'No Sort Needed', accent: 'indigo' },
          { label: '3. Local Hash Probe', detail: 'Every big fact partition stays stationary in RAM and probes local HashMap.', metric: 'Zero Fact Shuffle', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 12
  'aqe-runtime': {
    zero: {
      syntax: {
        signature: 'spark.conf.set("spark.sql.adaptive.enabled", "true")  # Default ON since Spark 3.2+',
        params: [
          { name: 'coalescePartitions.enabled', description: 'Dynamically merges hundreds of tiny empty post-shuffle partitions into ~64–128 MB tasks.' },
          { name: 'skewJoin.enabled', description: 'Detects oversized join partitions mid-flight and splits them across parallel sub-tasks.' },
          { name: 'localShuffleReader', description: 'Converts `SortMergeJoin` to `BroadcastHashJoin` dynamically after filters shrink a table!' },
        ],
      },
      codeBlock: {
        title: 'Inspecting AQE Dynamic Coalescing (`200 → 2`) Live in `explain()`',
        code: `spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.shuffle.partitions", "200")

df = spark.range(0, 10000).selectExpr("id % 5 as grp", "id as v")
agg = df.groupBy("grp").count()
agg.show()
agg.explain()`,
        outputTable: `+---+-----+
|grp|count|
+---+-----+
|  0| 2000|
|  1| 2000|
...
== Physical Plan ==
AdaptiveSparkPlan isFinalPlan=true
+- *(2) HashAggregate(keys=[grp], functions=[count(1)])
   +- AQEShuffleRead coalesced (number of partitions: 200 -> 1)`,
        note: 'Instead of wasting 200 Reducer tasks on tiny output, AQE inspected Shuffle Stage 0 bytes and coalesced 200 down to 1 task dynamically!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'AQE Runtime Feedback Loop Between Shuffle Stages',
        subtitle: 'Plan rewrites happen LIVE mid-query based on real byte counts',
        steps: [
          { label: 'Initial Plan (isFinalPlan=false)', detail: 'Starts with conservative `SortMergeJoin` + `2000` shuffle partitions.', metric: 'Static Guess', accent: 'amber' },
          { label: 'Stage 0 MapStats Hook', detail: 'Reads exact compressed shuffle byte sizes from `MapOutputTracker`.', metric: 'Real Bytes Seen', accent: 'indigo' },
          { label: 'Live Reoptimization', detail: 'Merges empty slots (`2000→28`), splits skewed keys, switches to Broadcast!', metric: 'isFinalPlan=true', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 13
  'memory-spill': {
    zero: {
      syntax: {
        signature: 'spark.memory.fraction = 0.6  |  spark.memory.storageFraction = 0.5  |  spark.executor.memoryOverhead',
        params: [
          { name: 'Unified Memory (60%)', description: 'Shared RAM pool dynamically balancing Cached Storage and Shuffle/Sort Execution.' },
          { name: 'User Memory (40% - 300MB)', description: 'Stores Python objects, UDF structures & Catalyst metadata.' },
          { name: 'memoryOverhead', description: 'Container RAM OUTSIDE JVM `-Xmx` (PySpark worker, Netty direct buffers, Arrow off-heap!).' },
        ],
      },
      codeBlock: {
        title: 'Calculating Executor Memory Split Cleanly in PySpark',
        code: `exec_mem_gb = 20
reserved_mb = 300
usable_mb = (exec_mem_gb * 1024) - reserved_mb
unified_pool = usable_mb * 0.60
storage_floor = unified_pool * 0.50
overhead_rec = max(384, int(exec_mem_gb * 1024 * 0.15))

print(f"Unified Spark Pool: {unified_pool/1024:.1f} GB")
print(f"Protected Storage Floor: {storage_floor/1024:.1f} GB")
print(f"Recommended Overhead (PySpark): {overhead_rec} MB")`,
        outputTable: `Unified Spark Pool: 12.1 GB
Protected Storage Floor: 6.1 GB
Recommended Overhead (PySpark): 3072 MB`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'What Happens When Execution Memory Hits Pool Limit (`UnsafeExternalSorter`)',
        subtitle: 'Execution steals unused Storage first — then evicts cache — then Spills',
        steps: [
          { label: '1. Allocate Tungsten Pages', detail: 'Task borrows 128 MB blocks from free Execution Memory pool.', metric: 'Fast RAM', accent: 'emerald' },
          { label: '2. Evict Unprotected Cache', detail: 'Execution expands beyond `50%` boundary, evicting excess `Storage` blocks cleanly.', metric: 'Borrow Free RAM', accent: 'amber' },
          { label: '3. Spill to Local NVMe SSD', detail: 'Wait: if all tasks consume 100% RAM simultaneously, Sorter compresses & flushes `.spill` files!', metric: '5x–20x Slower', accent: 'rose' },
        ],
      },
    },
  },

  // Lesson 14
  'caching-checkpoint': {
    zero: {
      syntax: {
        signature: 'df.cache()  |  df.persist(StorageLevel.MEMORY_AND_DISK)  |  df.unpersist()  |  df.localCheckpoint()',
        params: [
          { name: 'cache() / persist()', description: 'Lazy marker! Materializes compressed columnar blocks ONLY on first Action; preserves full DAG lineage.' },
          { name: 'unpersist()', description: 'Frees Storage RAM immediately once downstream Actions finish.' },
          { name: 'checkpoint() / localCheckpoint()', description: 'Cuts massive recursive DAG lineage (essential for ML iterative loops & graph algorithms).' },
        ],
      },
      codeBlock: {
        title: 'Proper Cache Lifecycle (Action Reuse + Clean `unpersist()`)',
        code: `from pyspark import StorageLevel

hot_df = spark.range(0, 500000).selectExpr("id", "id % 10 as grp").filter("grp < 3")
hot_df.persist(StorageLevel.MEMORY_AND_DISK)

# Materializes cache once on Action #1:
print("Count:", hot_df.count())

# Reuses cached RAM blocks cleanly on Action #2:
hot_df.groupBy("grp").count().show()

# Free Storage RAM cleanly:
hot_df.unpersist()`,
        outputTable: `Count: 150000
+---+-----+
|grp|count|
+---+-----+
|  0|50000|
|  1|50000|
|  2|50000|
+---+-----+`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Storage vs Checkpoint Tradeoff: Lineage Recovery vs Truncation',
        subtitle: 'Why iterative loops OOM the Driver unless checkpoint() cuts lineage',
        steps: [
          { label: 'df.cache() (RAM Reuse)', detail: 'Stores columnar blocks in Executor RAM while keeping full parent DAG history for recovery.', metric: 'Fast + Lineage', accent: 'indigo' },
          { label: 'df.localCheckpoint()', detail: 'Writes to Executor local SSD & cuts 100-stage recursive AST plans cleanly.', metric: 'Cuts Driver RAM', accent: 'amber' },
          { label: 'df.checkpoint() (S3/HDFS)', detail: 'Writes fault-tolerant Parquet blocks to cloud storage — zero Executor dependency.', metric: '100% Durable', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 15
  'null-logic': {
    zero: {
      syntax: {
        signature: 'col.eqNullSafe(other) | na.fill(val, subset) | na.drop(how="any"|"all") | expr("x IS NOT DISTINCT FROM y")',
        params: [
          { name: '== vs eqNullSafe (<=>)', description: 'Standard `NULL == NULL` evaluates to `NULL` (dropped by filters!). `eqNullSafe` treats two NULLs as equal `True`.' },
          { name: 'NOT IN Trap', description: 'If subquery `NOT IN (1, 2, NULL)` contains ONE NULL, SQL 3-valued logic returns ZERO rows!' },
          { name: 'coalesce(a, b, 0)', description: 'Returns first non-NULL expression left to right.' },
        ],
      },
      codeBlock: {
        title: 'Example — Null-Safe Join (`eqNullSafe`) & Handling Missing Values',
        code: `from pyspark.sql.functions import col, coalesce, lit

left_df = spark.createDataFrame([(1, "A"), (None, "B")], ["k", "val"])
right_df = spark.createDataFrame([(1, "X"), (None, "Y")], ["k", "tag"])

# Standard == drops the matching (None, "B") row completely!
left_df.join(right_df, left_df["k"] == right_df["k"]).show()

# Null-safe <=> matches NULL with NULL reliably:
left_df.join(right_df, left_df["k"].eqNullSafe(right_df["k"])).select(
    coalesce(left_df["k"], lit(-1)).alias("k_clean"), "val", "tag"
).show()`,
        outputTable: `+---+---+---+---+
|  k|val|  k|tag|
+---+---+---+---+
|  1|  A|  1|  X|
+---+---+---+---+

+-------+---+---+
|k_clean|val|tag|
+-------+---+---+
|      1|  A|  X|
|     -1|  B|  Y|
+-------+---+---+`,
      },
      inlineAnim: {
        kind: 'data-transform',
        title: 'Animated Interlude: Standard `==` vs `eqNullSafe()` & `NOT IN` 3-Valued Logic',
        operationTag: 'eqNullSafe (<=>)',
        inputCols: ['left.k', 'right.k'],
        outputCols: ['Match Result', 'Status'],
        rows: [
          { input: ['1', '1'], output: ['True (Joined)', 'Standard + NullSafe'], status: 'keep', note: 'Normal values match identically in both operators.' },
          { input: ['NULL', 'NULL'], output: ['UNKNOWN w/ == · True w/ <=>', 'Use eqNullSafe!'], status: 'transform', note: '`NULL == NULL` silently returns `NULL` (dropped) unless `.eqNullSafe()` is used!' },
          { input: ['1', 'NULL'], output: null, status: 'drop', note: 'Non-matching row drops safely under both comparisons.' },
        ],
      },
    },
  },

  // Lesson 16
  'arrow-udf': {
    zero: {
      syntax: {
        signature: '@pandas_udf("double") def vec_fn(s: pd.Series) -> pd.Series: ...  |  df.mapInPandas(...)',
        params: [
          { name: '@udf (Row Python)', description: 'Pickles 1 row at a time over socket to Python worker — 20x–100x slower and kills Catalyst!' },
          { name: '@pandas_udf (Arrow)', description: 'Streams zero-copy columnar Apache Arrow batches directly into NumPy / Pandas vector C loops!' },
        ],
      },
      codeBlock: {
        title: 'Vectorized Arrow `@pandas_udf` Speedup Example',
        code: `import pandas as pd
from pyspark.sql.functions import pandas_udf, col

@pandas_udf("double")
def z_score_scaled(val: pd.Series) -> pd.Series:
    return (val - val.mean()) / (val.std() or 1.0)

df = spark.createDataFrame([(10.0,), (20.0,), (30.0,)], ["score"])
df.withColumn("z", z_score_scaled(col("score"))).show()`,
        outputTable: `+-----+----+
|score|   z|
+-----+----+
| 10.0|-1.0|
| 20.0| 0.0|
| 30.0| 1.0|
+-----+----+`,
        note: 'Remember: use built-in `pyspark.sql.functions` FIRST (zero Python!), and use `@pandas_udf` only when external SciPy/ML libraries are needed.',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Apache Arrow Zero-Copy Vectorization Path vs Pickle Row UDF',
        subtitle: 'Processes 10,000 rows per SIMD C call instead of 1 Python object',
        steps: [
          { label: 'JVM Tungsten Columnar', detail: 'Allocates off-heap columnar Arrow memory buffers (`maxRecordsPerBatch=10000`).', metric: 'Zero Pickle', accent: 'indigo' },
          { label: 'Shared Socket Arrow IPC', detail: 'Transfers contiguous binary C arrays straight into C-backed Pandas/NumPy arrays.', metric: 'SIMD C Speed', accent: 'cyan' },
          { label: 'Vectorized Batch Out', detail: 'Returns Arrow result array cleanly back into Spark `Project` stage.', metric: '15x–40x Faster', accent: 'emerald' },
        ],
      },
    },
  },
};
