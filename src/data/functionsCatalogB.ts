import { PySparkFunctionSpec } from '../types/functionsLab';

export const FUNCTIONS_CATALOG_B: PySparkFunctionSpec[] = [
  // 8. Window Functions
  {
    id: 'fn-window-ranking-frames',
    name: 'Window (row_number / rank / lag / rowsBetween)',
    category: 'windows',
    categoryLabel: 'Window Frames & Ranking',
    signature: 'fn.over(Window.partitionBy(...).orderBy(...).rowsBetween(start, end))',
    sparkVersion: 'Spark 1.4 – 4.0',
    complexityBadge: 'Shuffle + Sort + WindowBuffer Array',
    coveredApiList: ['row_number', 'rank', 'dense_rank', 'lag', 'lead', 'ntile', 'first', 'last', 'rowsBetween', 'rangeBetween'],
    summary:
      'Executes intra-partition window aggregations (`WindowExec`). Reveals why omitting `partitionBy()` funnels the ENTIRE dataset onto 1 machine (`Exchange SinglePartition`) and why `rangeBetween` keeps unbounded peer buffers in RAM/disk!',
    sampleOutput: `+-------+----------+---+--+-------+
|user_id|        dt|amt|rn|prev_dt|
+-------+----------+---+--+-------+
|     u1|2026-01-01|100| 1|   NULL|
|     u1|2026-01-02|250| 2| 100.0 |
+-------+----------+---+--+-------+`,
    trapWarning:
      'Calling `Window.orderBy("dt")` WITHOUT `partitionBy(...)` triggers `Exchange SinglePartition` — crushing 100% of a 10 TB table onto ONE Executor core until container crash!',
    lines: [
      {
        lineNumber: 1,
        code: 'w = Window.partitionBy("user_id").orderBy(col("ts").desc()).rowsBetween(-2, 0)',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple: 'Constructs WindowSpec partition key, descending sort key, and bounded 3-row sliding frame.',
        driverAndCatalyst:
          'Creates `WindowSpecDefinition`: hashes `user_id` across `shuffle.partitions`, schedules `SortExec(user_id ASC, ts DESC)` inside `WindowExec`, and tags `SpecifiedWindowFrame(RowFrame, -2, 0)`.',
        executorBackend: 'No Executor tasks run yet — pure specification metadata inside Catalyst.',
        memoryAndHeapDeepDive:
          '`rowsBetween(-2, 0)` bounds Executor RAM strictly to `3 rows` per sliding step instead of buffering an entire user history!',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: '2 KB WindowSpec AST descriptor',
          executorJvmHeapPct: 0,
          jvmHeapNote: 'No runtime buffer yet',
          tungstenOffHeapPct: 0,
          tungstenNote: 'No UnsafeRows allocated',
          pythonOverheadPct: 2,
          pythonNote: 'Thin Py4J WindowSpec handle',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'ranked = df.withColumn("rn", row_number().over(w)).filter("rn == 1")',
        stageTag: 'SHUFFLE NET',
        whatHappensSimple:
          'Shuffles by `user_id`, sorts partition runs, AND triggers `WindowTopK` pushdown (`TakeOrderedAndProject`)!',
        driverAndCatalyst:
          'CRITICAL OPTIMIZATION: When filtering `rn == 1` directly after `row_number()`, Catalyst (`RankLimit` / Spark 3.5+ Top-K window pushdown) pre-filters per partition BEFORE Network Shuffle, cutting shuffle volume by 90%!',
        executorBackend:
          '`WindowExec` pulls sorted stream using `ExternalAppendOnlyUnsafeRowArray`; once a partition exceeds `windowExec.buffer.in.memory.threshold` (`4096` rows), it spills remaining frame rows to SSD!',
        memoryAndHeapDeepDive:
          '`Tungsten Sort + Window Buffer`: Bounded frame uses tiny circular queue; unbounded `UNBOUNDED FOLLOWING` or huge skewed user keys force `UnsafeExternalSorter` NVMe disk spill!',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'Plans Exchange + Sort + WindowExec',
          executorJvmHeapPct: 14,
          jvmHeapNote: 'Minimal JVM refs; row pointers off-heap',
          tungstenOffHeapPct: 54,
          tungstenNote: 'UnsafeExternalRowSorter + ExternalAppendOnlyUnsafeRowArray',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python worker serialization',
          networkShufflePct: 65,
          diskSpillRisk: 'Medium',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 9. Arrays & Higher-Order Functions vs explode
  {
    id: 'fn-arrays-higher-order',
    name: 'transform() / filter() / explode() / explode_outer()',
    category: 'arrays-json',
    categoryLabel: 'Arrays, Structs, Maps & JSON',
    signature: 'transform(arr, lambda x: ...)  |  filter(arr, lambda x: ...)  |  explode_outer(arr)',
    sparkVersion: 'Spark 2.4 – 4.0',
    complexityBadge: 'In-Place Array Byte Loop vs Row Fan-Out',
    coveredApiList: ['explode', 'explode_outer', 'posexplode', 'transform', 'filter', 'aggregate', 'array_distinct', 'flatten'],
    summary:
      'Higher-order array lambdas execute inline inside ONE JVM Tungsten `MapObjects` loop — keeping zero row multiplication. Contrast with `explode()`, which multiplies rows `N` times AND drops NULLs!',
    sampleOutput: `+---+----------+-------------+
|id |scores    |scores_boost |
+---+----------+-------------+
|  1|[10, 20]  |[15, 25]     |
|  2|[]        |[]           |
+---+----------+-------------+`,
    trapWarning:
      'Avoid the old pattern `explode(arr) → groupBy(id).agg(collect_list())`! It triggers a massive Row Explosion + full Network Shuffle + JVM Heap `collect_list` OOM when `transform()` runs locally in milliseconds!',
    lines: [
      {
        lineNumber: 1,
        code: 'df_fast = df.withColumn("scores_boost", transform(col("scores"), lambda x: x + 5))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Mutates array elements inside native JVM bytecode loop — ZERO row fan-out and ZERO Shuffle!',
        driverAndCatalyst:
          'Even though written using a Python `lambda x`, Catalyst traces the lambda symbolically ONCE (`LambdaVariable`) and compiles it to pure Java bytecode — Python is NEVER executed per row!',
        executorBackend:
          '`ArrayTransform` iterates `ArrayData.numElements()` inside contiguous byte memory writing output `UnsafeArrayData` in-place.',
        memoryAndHeapDeepDive:
          '`Off-Heap ArrayData`: Zero Python socket overhead, zero `Row` duplication, zero G1GC Old-Gen allocation!',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'Symbolic trace captures lambda expression tree',
          executorJvmHeapPct: 4,
          jvmHeapNote: 'Zero Python objects or Boxed integers',
          tungstenOffHeapPct: 18,
          tungstenNote: 'Contiguous UnsafeArrayData byte copy in Execution RAM',
          pythonOverheadPct: 0,
          pythonNote: 'Python lambda NOT called at runtime!',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'df_flat = df.select("id", explode_outer("scores").alias("score"))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Flattens array into N separate rows (`GenerateExec`) while keeping empty/NULL parent rows.',
        driverAndCatalyst:
          'Compiles into `Generate Explode(scores), outer=true` — stays Narrow (no Shuffle!), UNLESS you follow with `.groupBy()`.',
        executorBackend:
          '`GenerateExec` yields multiple `UnsafeRow` pointers referencing the repeated `id` column + next `ArrayData` slot.',
        memoryAndHeapDeepDive:
          'Note RAM multiplication hazard: if parent row has a 10 KB string alongside a 1,000-element array, emitting 1,000 duplicated rows inflates memory 1,000x downstream (`Shuffles / Spill`)! Always drop wide unused columns BEFORE `explode()`!',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'GenerateExec AST node',
          executorJvmHeapPct: 12,
          jvmHeapNote: 'Duplicated parent reference fields during iteration',
          tungstenOffHeapPct: 48,
          tungstenNote: 'Row fan-out multiplies downstream Execution buffer size N times',
          pythonOverheadPct: 0,
          pythonNote: 'Native JVM GenerateExec',
          networkShufflePct: 0,
          diskSpillRisk: 'Low',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 10. JSON & Struct Parsing
  {
    id: 'fn-json-struct',
    name: 'from_json() / to_json() / get_json_object() / struct()',
    category: 'arrays-json',
    categoryLabel: 'Arrays, Structs, Maps & JSON',
    signature: 'from_json(col, schema)  |  get_json_object(col, "$.user.id")  |  struct(*cols)',
    sparkVersion: 'Spark 2.1 – 4.0',
    complexityBadge: 'Jackson JSON Parser + Struct UnsafeRow',
    coveredApiList: ['from_json', 'to_json', 'get_json_object', 'json_tuple', 'struct', 'schema_of_json', 'map_from_arrays'],
    summary:
      'Parses messy raw JSON log strings into fast typed binary `StructType` columns using Jackson Streaming Parser. Parsing once with `from_json()` beats calling `get_json_object()` 10 times (`10x` re-parsing cost)!',
    sampleOutput: `+------------------------+------+-----+
|raw_json                |u_id  |total|
+------------------------+------+-----+
|{"user":8,"amt":49.9}   |     8| 49.9|
+------------------------+------+-----+`,
    trapWarning:
      'Calling `get_json_object(col, ...)` on 15 different fields runs the Jackson JSON parser FIFTEEN separate times per row! Always call `from_json(col, schema)` ONCE into a `Struct`!',
    lines: [
      {
        lineNumber: 1,
        code: '# Slow if repeated: a = get_json_object("j", "$.a"); b = get_json_object("j", "$.b")',
        stageTag: 'HEAP DANGER',
        whatHappensSimple: 'Re-parses the full JSON text string cleanly from byte 0 for EVERY separate `get_json_object()` call!',
        driverAndCatalyst: 'Emits independent `GetJsonObject` expressions that cannot share a single Jackson parse pass.',
        executorBackend: 'Instantiates Jackson `JsonParser` state machine multiple times per single input row.',
        memoryAndHeapDeepDive:
          '`Executor JVM Heap`: Creates temporary Jackson `TextBuffer` / char arrays N times per row, burning CPU + Eden GC.',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'Multiple GetJsonObject AST leaves',
          executorJvmHeapPct: 52,
          jvmHeapNote: 'Jackson repeated parser objects in Eden space',
          tungstenOffHeapPct: 18,
          tungstenNote: 'Multiple output UTF8String allocations',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Moderate',
        },
      },
      {
        lineNumber: 2,
        code: 'parsed = df.withColumn("data", from_json("raw_json", schema)).select("data.user", "data.amt")',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Parses entire JSON blob ONCE cleanly into native fixed-width Tungsten `UnsafeRow` struct slots!',
        driverAndCatalyst:
          '`JsonToStructs` binds Jackson streaming parser directly to `StructType`; Catalyst even supports JSON Schema Pruning (`spark.sql.optimizer.nestedSchemaPruning.enabled`)!',
        executorBackend:
          'Reads UTF-8 JSON bytes directly without building intermediate `HashMap` or `String` trees, emitting one compact binary struct.',
        memoryAndHeapDeepDive:
          'Saves 70%–85% RAM vs storing raw JSON text strings inside Parquet/Cache, enabling fast columnar analytics downstream.',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'JsonToStructs + Nested Schema pruning',
          executorJvmHeapPct: 18,
          jvmHeapNote: 'Single pooled Jackson parser instance per task thread',
          tungstenOffHeapPct: 24,
          tungstenNote: 'Binary UnsafeRow nested struct slots',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 11. Joins, Broadcast & Set Ops
  {
    id: 'fn-joins-union',
    name: 'join() / broadcast() / eqNullSafe() / unionByName()',
    category: 'joins-sets',
    categoryLabel: 'Joins, Broadcast & Set Ops',
    signature: 'df1.join(broadcast(df2), on, how)  |  df1.unionByName(df2, allowMissingColumns=True)',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'Driver RAM Limit vs Hash Shuffle',
    coveredApiList: ['join', 'broadcast', 'eqNullSafe', 'union', 'unionByName', 'intersect', 'exceptAll'],
    summary:
      'Joins or merges datasets across the cluster. Unveils the hidden Driver JVM trap inside `broadcast()` AND why `union()` breaks silently when columns are out of order vs `unionByName()`!',
    sampleOutput: `+---+-----+----+
|id |name |dept|
+---+-----+----+
|  1|Alice| ENG|
|  2|  Bob|NULL|
+---+-----+----+`,
    trapWarning:
      'Forcing `broadcast(big_table)` (e.g., 4 GB!) pulls ALL 4 GB over TCP straight into **Driver JVM Heap**, triggering instant `Driver OutOfMemoryError` or `Broadcast timeout (300s)`!',
    lines: [
      {
        lineNumber: 1,
        code: 'res = orders.join(broadcast(dim_customers), orders["cid"].eqNullSafe(dim_customers["cid"]), "left")',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple: 'Collects small `dim_customers` to Driver, builds Read-Only HashMap (`HashedRelation`), and ships via TorrentBroadcast.',
        driverAndCatalyst:
          'Spawns Job #0 on `dim_customers` (`BroadcastExchangeExec`), pulling bytes into Driver JVM to construct `LongHashedRelation` / `BytesToBytesMap`!',
        executorBackend:
          'Executors pull 4 MB P2P chunks via `TorrentBroadcast`, storing ONE shared HashMap per Executor JVM (`memoryStore`) accessed read-only by all 4 task threads concurrently!',
        memoryAndHeapDeepDive:
          '**Driver & Executor Heap Limit:** The broadcasted table MUST fit comfortably in Driver Memory (`spark.driver.memory`) AND leave room inside Executor Unified Storage (`1x` per Executor JVM, NOT per task core!).',
        memorySnapshot: {
          driverHeapPct: 42,
          driverNote: 'Driver JVM holds materialized HashedRelation before broadcast!',
          executorJvmHeapPct: 26,
          jvmHeapNote: '1 shared HashedRelation instance cached per Executor node',
          tungstenOffHeapPct: 22,
          tungstenNote: 'UnsafeHashedRelation binary lookup array',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python execution',
          networkShufflePct: 18,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'merged = df_jan.unionByName(df_feb, allowMissingColumns=True)',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Zero-Shuffle concatenation aligning columns safely by NAME (inserts `NULL` literals for missing fields)!',
        driverAndCatalyst:
          'Classic `.union()` aligns strictly by column INDEX (causing silent data corruption if columns reorder!). `unionByName()` aligns Catalyst `AttributeReference` by column name cleanly.',
        executorBackend:
          '`UnionExec` simply concatenates task split lists (`partition_0..N` + `partition_N+1..M`) with zero data movement across nodes!',
        memoryAndHeapDeepDive:
          'Costs `0 bytes` network traffic & `0` extra heap (`except` when calling `.distinct()` afterward via `union()` — SQL `UNION` deduplicates, DataFrame `.union()` = SQL `UNION ALL`!).',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Aligns schemas + fills Literal(NULL) missing projections',
          executorJvmHeapPct: 4,
          jvmHeapNote: 'No extra runtime objects',
          tungstenOffHeapPct: 12,
          tungstenNote: 'Direct partition concatenation',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 12. UDFs vs Arrow
  {
    id: 'fn-udf-arrow-ipc',
    name: '@udf vs @pandas_udf vs mapInPandas()',
    category: 'udf-arrow',
    categoryLabel: 'Python UDFs & Arrow Vectorization',
    signature: '@udf("double")  |  @pandas_udf("double")  |  df.mapInPandas(fn, schema)',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'Pickle OOM vs Zero-Copy Arrow IPC',
    coveredApiList: ['@udf', '@pandas_udf', 'mapInPandas', 'mapInArrow', 'applyInPandas'],
    summary:
      'Shows why naive Python `@udf` starves JVM CPU while inflating Python worker OS RAM (`memoryOverhead` `Exit 137`), whereas `@pandas_udf` / `mapInPandas` streams columnar C Arrow buffers across shared pipes.',
    sampleOutput: `+------+----------+
|val   |scored    |
+------+----------+
| 100.0|  1.414213|
+------+----------+`,
    trapWarning:
      'Every Spark core (`--executor-cores 4`) launches its OWN independent OS `python3` daemon (`4` processes/container)! Loading a 3 GB ML model inside Python UDF × 4 cores = **12 GB off-JVM OS RAM** → instant Linux `OOMKill 137`!',
    lines: [
      {
        lineNumber: 1,
        code: '@udf("double")\ndef row_udf(x): return math.sqrt(x)  # Row-by-Row Pickle!',
        stageTag: 'PYTHON WORKER',
        whatHappensSimple: 'Serializes EVERY SINGLE ROW out of Tungsten JVM memory over local loopback socket into Python!',
        driverAndCatalyst: 'Completely opaque black box (`BatchEvalPythonExec`) — disables `WholeStageCodegen` & filter pushdown around output!',
        executorBackend:
          'Spawns separate `python3` worker OS process per CPU slot; JVM unpacks `UnsafeRow` → Pickle → TCP socket → Python executes 1 row → Pickle back!',
        memoryAndHeapDeepDive:
          '**Dual Memory Spike:** Consumes BOTH Executor JVM Heap (serialization staging) AND Linux `Container memoryOverhead` (`python3` OS RSS)!',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'Pickles closed Python function into every Task closure',
          executorJvmHeapPct: 35,
          jvmHeapNote: 'Serialization staging buffers in JVM',
          tungstenOffHeapPct: 10,
          tungstenNote: 'Forced out of Tungsten binary format',
          pythonOverheadPct: 82,
          pythonNote: '4x separate python3 OS worker processes risk Exit 137!',
          networkShufflePct: 15,
          diskSpillRisk: 'None',
          gcPressure: 'Moderate',
        },
      },
      {
        lineNumber: 2,
        code: 'df.mapInPandas(batch_infer, schema=out_schema)  # Stateful Model Init Once/Partition!',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Initializes heavy ML objects ONCE per partition iterator, streaming zero-copy C Arrow batches!',
        driverAndCatalyst:
          '`MapInPandasExec` (`ArrowEvalPythonExec` for `@pandas_udf`) slices data via `spark.sql.execution.arrow.maxRecordsPerBatch` (`10,000`).',
        executorBackend:
          'JVM converts off-heap Tungsten directly into columnar **Apache Arrow** memory arrays; Pandas operates cleanly in SIMD C / NumPy arrays!',
        memoryAndHeapDeepDive:
          'Still runs inside Python OS `memoryOverhead` (size `spark.executor.memoryOverhead` generously!), while cutting per-row serialization overhead by **95%**!',
        memorySnapshot: {
          driverHeapPct: 8,
          driverNote: 'Lightweight Arrow schema negotiation',
          executorJvmHeapPct: 10,
          jvmHeapNote: 'Minimal JVM object copies',
          tungstenOffHeapPct: 26,
          tungstenNote: 'Off-heap Tungsten → Arrow IPC direct copy',
          pythonOverheadPct: 48,
          pythonNote: 'Vectorized Arrow DataFrames bounded cleanly by maxRecordsPerBatch',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 13. Streaming & ACID Lakehouse
  {
    id: 'fn-streaming-watermark-merge',
    name: 'withWatermark() + window() + MERGE INTO (RocksDB State)',
    category: 'streaming-acid',
    categoryLabel: 'Streaming & Delta Lake ACID',
    signature: 'stream.withWatermark(col, delay).groupBy(window(col, dur)).count()  |  MERGE INTO ...',
    sparkVersion: 'Spark 2.2 – 4.0',
    complexityBadge: 'RocksDB Off-Heap SSTables + S3 WAL Log',
    coveredApiList: ['readStream', 'writeStream', 'withWatermark', 'window', 'trigger', 'MERGE INTO', 'VACUUM', 'OPTIMIZE'],
    summary:
      'Coordinates real-time sliding state across crashes (`checkpointLocation`). Exposes why default HDFS-backed StateStore blows up JVM Old-Gen Heap vs RocksDB off-heap SSTables!',
    sampleOutput: `Batch #42 Progress:
inputRowsPerSec: 45,000 | processRowsPerSec: 62,140
RocksDB State Rows: 4,210,000 (Watermark 10:02:00Z evicted expired)`,
    trapWarning:
      'Default `HDFSBackedStateStoreProvider` stores ALL live stateful streaming hash maps inside **Executor JVM Heap**! Millions of keys freeze cluster with 90% Red GC pauses — ALWAYS switch to `RocksDBStateStoreProvider`!',
    lines: [
      {
        lineNumber: 1,
        code: 'agg = stream.withWatermark("event_time", "10 minutes").groupBy(window("event_time", "5 minutes")).count()',
        stageTag: 'SHUFFLE NET',
        whatHappensSimple: 'Tracks per-event timestamp watermarks cleanly to bound and delete expired window buckets.',
        driverAndCatalyst:
          'Inserts `EventTimeWatermarkExec` + stateful `StateStoreSaveExec`; Driver propagates `globalWatermark` (`max(batch) - 10m`) across micro-batch commits.',
        executorBackend:
          'Default `HDFSBackedStateStore` stores every key-value in JVM Heap `ConcurrentHashMap`; setting `RocksDBStateStoreProvider` offloads state into C++ native **RocksDB** off-heap + NVMe SSTables!',
        memoryAndHeapDeepDive:
          '**JVM vs C++ Off-Heap:** RocksDB keeps JVM Heap flat near `< 5% GC`, shifting lookup cache cleanly into OS `memoryOverhead` C++ memory (`writeChangelog` checkpoints incrementally to S3)!',
        memorySnapshot: {
          driverHeapPct: 12,
          driverNote: 'Tracks OffsetSeqLog + CommitLog JSONs in S3 checkpoint',
          executorJvmHeapPct: 12,
          jvmHeapNote: 'Flat & safe when RocksDB provider enabled (90% GC if HDFS provider!)',
          tungstenOffHeapPct: 24,
          tungstenNote: 'UnsafeRow window aggregates encoded cleanly',
          pythonOverheadPct: 45,
          pythonNote: 'Native C++ RocksDB off-heap block cache + SSTables in memoryOverhead',
          networkShufflePct: 52,
          diskSpillRisk: 'Low',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'agg.writeStream.foreachBatch(upsert_delta_merge).option("checkpointLocation", "s3a://chk/clicks").start()',
        stageTag: 'ACTION DISK',
        whatHappensSimple: 'Executes atomic Delta `MERGE INTO` per micro-batch committed cleanly against durable checkpoint offsets.',
        driverAndCatalyst:
          'Locks batch epoch ID (`batch_id`) inside S3 WAL before running `DeltaMergeCommand` optimistic concurrency protocol.',
        executorBackend:
          '`foreachBatch` writes new Parquet parts + `_delta_log/0000x.json`, guaranteeing idempotent recovery if a node restarts mid-batch.',
        memoryAndHeapDeepDive:
          'If restarting from an existing checkpoint, NEVER change `spark.sql.shuffle.partitions` (StateStore directories `0..N-1` are tightly bound to original partition count!).',
        memorySnapshot: {
          driverHeapPct: 16,
          driverNote: 'Atomic WAL + Delta Log JSON MVCC transaction commit',
          executorJvmHeapPct: 18,
          jvmHeapNote: 'Standard batch execution inside foreachBatch epoch',
          tungstenOffHeapPct: 38,
          tungstenNote: 'Join hash + Parquet encoder buffers',
          pythonOverheadPct: 25,
          pythonNote: 'Incremental RocksDB changelog upload',
          networkShufflePct: 40,
          diskSpillRisk: 'Low',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 14. filter / where + Predicate Pushdown
  {
    id: 'fn-filter-pushdown',
    name: 'filter() / where() & PushDownPredicate Internals',
    category: 'columns-logic',
    categoryLabel: 'Columns, Nulls & Conditions',
    signature: 'df.filter(condition)  |  df.where("dt >= \'2026-01-01\' AND amt > 0")',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'Partition Pruning + Parquet Min/Max Skip',
    coveredApiList: ['filter', 'where', 'PushedFilters', 'PartitionFilters', 'UnwrapCast'],
    summary:
      'Drops non-matching rows at 3 physical boundaries simultaneously: Folder Partition Pruning, Parquet Footer RowGroup Skipping, and CPU Branchless SIMD Masks (`VectorizedColumnar`)!',
    sampleOutput: `PartitionFilters: [(dt = 2026-12-01)]
PushedFilters: [IsNotNull(amt), GreaterThan(amt,100.0)]
Files Skipped: 4,188 / 4,500 (93%)`,
    trapWarning:
      'Wrapping partition column `dt` inside ANY Python/SQL function (`year(dt) == 2026`, `cast(dt as string)`) prevents folder pushdown cleanly unless Spark rewrites simple expressions — causing full 100 TB S3 scans!',
    lines: [
      {
        lineNumber: 1,
        code: 'bad = df.filter(year(col("dt")) == 2026)  # Forces Full Table Scan!',
        stageTag: 'CATALYST RULE',
        whatHappensSimple: 'Function wrapping partition key hides raw folder values from `PruneFileSourcePartitions`.',
        driverAndCatalyst:
          'Analyzer checks `PartitionFilters`; because expression checks `year(dt#1)`, Driver cannot eliminate ANY `dt=2025-*` folder statically and lists EVERY object in cloud storage!',
        executorBackend: 'All tasks launch opening 100% of historical Parquet files across the cluster just to extract dates and discard 90% of rows after deserialization.',
        memoryAndHeapDeepDive:
          '`Driver + Executor I/O Waste`: Inflates Driver `InMemoryFileIndex` listing cache AND burns S3 bandwidth decoding discarded compressed column chunks!',
        memorySnapshot: {
          driverHeapPct: 45,
          driverNote: 'Lists all unpruned historical S3 file paths',
          executorJvmHeapPct: 22,
          jvmHeapNote: 'Allocates unused buffers for dropped partitions',
          tungstenOffHeapPct: 55,
          tungstenNote: 'Decodes billions of discarded Parquet dictionary strings',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python execution',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'fast = df.filter((col("dt") >= "2026-01-01") & (col("dt") <= "2026-12-31"))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Direct boundary comparison pushes down into folder pruning AND Parquet RowGroup footer skips!',
        driverAndCatalyst:
          '`PushDownPredicate` converts string bounds straight into `PartitionFilters`, dropping 95% of folders on Driver BEFORE launching a single Executor task!',
        executorBackend:
          '`ParquetFilters` compares `(min_stat, max_stat)` inside each 128 MB Parquet footer — skipping entire blocks cleanly in microseconds without decompressing data pages!',
        memoryAndHeapDeepDive:
          'Near-zero RAM & GC footprint: non-matching chunks are never even loaded into Tungsten off-heap buffers.',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Lists ONLY matching 2026 folders cleanly',
          executorJvmHeapPct: 4,
          jvmHeapNote: 'Minimal wrapper state',
          tungstenOffHeapPct: 10,
          tungstenNote: 'Loads ONLY kept column chunks into off-heap vectors',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 15. cache / persist / localCheckpoint
  {
    id: 'fn-cache-persist-memory',
    name: 'cache() / persist() / localCheckpoint()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'df.persist(StorageLevel.MEMORY_AND_DISK)  |  df.localCheckpoint(eager=True)  |  df.unpersist()',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'Unified Memory Storage vs Lineage Truncation',
    coveredApiList: ['cache', 'persist', 'unpersist', 'checkpoint', 'localCheckpoint', 'StorageLevel'],
    summary:
      'Controls whether reused DataFrames reside compressed in Executor Storage Memory (`InMemoryTableScan`) vs truncating massive iterative Catalyst/RDD DAG plans cleanly.',
    sampleOutput: `Storage Tab:
RDD: InMemoryTableScan [orders_hot] | Cached Partitions: 200/200 (100%)
Size in Memory: 8.4 GB (Compressed Columnar) | Size on Disk: 0 B`,
    trapWarning:
      'Calling `.cache()` on a DataFrame before ONE single `.write()` adds pure RAM/serialization overhead for ZERO speedup — caching ONLY wins when a filtered table is reused `>= 2` times!',
    lines: [
      {
        lineNumber: 1,
        code: 'hot = orders.filter("status == \'PAID\'").persist(StorageLevel.MEMORY_AND_DISK)',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple: 'Lazy flag wrapping plan in `InMemoryRelation`; consumes 0 bytes until Action #1 runs!',
        driverAndCatalyst:
          'Wraps `FilterExec` inside `InMemoryRelation` / `InMemoryTableScan`, compressing repeated values using Spark column encodings (`RLE`, `Dictionary`, `IntDelta`, `LZ4`).',
        executorBackend: 'Nothing cached on Executors yet (`0%` RAM used until Action triggers computation).',
        memoryAndHeapDeepDive:
          '**Storage Pool Boundary:** `spark.memory.fraction` (`60%`) × `spark.memory.storageFraction` (`50%`) protects `~30%` of Executor JVM heap from eviction during normal runs!',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'InMemoryRelation plan wrapper metadata',
          executorJvmHeapPct: 0,
          jvmHeapNote: 'Lazy until first Action',
          tungstenOffHeapPct: 0,
          tungstenNote: 'No columnar cache blocks materialized yet',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'count1 = hot.count(); count2 = hot.groupBy("country").sum("amt").collect(); hot.unpersist()',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Action #1 populates columnar Storage blocks in Executor RAM; Action #2 reads straight from RAM (`PROCESS_LOCAL`); `.unpersist()` releases!',
        driverAndCatalyst:
          '`BlockManagerMaster` registers each cached partition block ID on Driver (`PROCESS_LOCAL` task locality scheduled automatically on Action #2!).',
        executorBackend:
          'Action #1 streams compressed `CachedBatch` pages into `MemoryStore`; if Storage exceeds free Unified Pool, overflow serializes cleanly to NVMe (`DiskStore`) instead of throwing OOM!',
        memoryAndHeapDeepDive:
          'Compressed `InMemoryRelation` uses 3x–5x LESS RAM than old RDD `Java` serialized objects (`MEMORY_ONLY`) — ALWAYS call `.unpersist()` afterward so downstream Shuffles reclaim full Execution RAM!',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'BlockManagerMaster tracks 200 block locations',
          executorJvmHeapPct: 44,
          jvmHeapNote: 'Columnar CachedBatches inside Unified Storage Memory pool',
          tungstenOffHeapPct: 20,
          tungstenNote: 'Execution pool operates alongside cached blocks',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 22,
          diskSpillRisk: 'Low',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 16. rollup / cube / pivot
  {
    id: 'fn-rollup-cube-pivot',
    name: 'pivot() / rollup() / cube() & ExpandExec Explosion',
    category: 'agg-pivot',
    categoryLabel: 'Aggregations, Distinct & Pivot',
    signature: 'df.groupBy("yr").pivot("country", ["US", "IN"]).sum("rev")  |  df.cube("a", "b", "c").sum("x")',
    sparkVersion: 'Spark 1.6 – 4.0',
    complexityBadge: '2^N Row ExpandExec Multiplier',
    coveredApiList: ['pivot', 'rollup', 'cube', 'unpivot', 'stack'],
    summary:
      'Computes multi-dimensional OLAP subtotals or dynamic column pivots. Unveils the hidden `pivot()` pre-Action Job #0 AND why `cube()` multiplies cluster Shuffle traffic by `2^N`!',
    sampleOutput: `+----+----+----+
|yr  |  US|  IN|
+----+----+----+
|2026| 900| 620|
+----+----+----+`,
    trapWarning:
      'Calling `.pivot("col")` WITHOUT providing an explicit value list `["US", "IN"]` forces Spark to run an extra full-table `DISTINCT` Action BEFORE building the pivot plan — AND >1000 distinct values crashes Driver schema limits!',
    lines: [
      {
        lineNumber: 1,
        code: 'pv = sales.groupBy("yr").pivot("country", ["US", "IN", "JP"]).sum("amt")',
        stageTag: 'CATALYST RULE',
        whatHappensSimple: 'Providing explicit pivot keys skips extra full-table scan Job #0 cleanly!',
        driverAndCatalyst:
          'Compiles directly into 1-pass `HashAggregate` with 3 conditional `PivotFirst` output accumulator registers (`[US, IN, JP]`), saving an entire cluster pass!',
        executorBackend:
          'Single `Exchange hashpartitioning(yr)` shuffles rows once; each reducer maintains fixed slots matching `US, IN, JP`.',
        memoryAndHeapDeepDive:
          '`Tungsten UnsafeRow`: Fixed 3-slot conditional sum keeps execution memory flat with zero extra Driver metadata jobs.',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Skipped pre-pivot DISTINCT Job #0!',
          executorJvmHeapPct: 6,
          jvmHeapNote: 'Minimal wrapper state',
          tungstenOffHeapPct: 24,
          tungstenNote: 'Fixed PivotFirst slots inside Tungsten HashAggregate',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 38,
          diskSpillRisk: 'Low',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'olap = sales.cube("region", "country", "tier", "channel").sum("amt")',
        stageTag: 'HEAP DANGER',
        whatHappensSimple: 'Computes ALL `2^4 = 16` dimensional subtotals simultaneously by cloning every single input row 16 times!',
        driverAndCatalyst:
          'Inserts `ExpandExec` right below `Exchange`: takes 1 row `(r, c, t, ch)` and generates **16 copies** containing every NULL subtotal combination before hashing across cluster!',
        executorBackend:
          'If input has 1 Billion rows, `ExpandExec` pumps **16 Billion rows** across the Shuffle network and `BytesToBytesMap`!',
        memoryAndHeapDeepDive:
          '**Shuffle & Spill Multiplier:** On 5+ cube dimensions (`2^5 = 32x`), Reducer buffers saturate Execution RAM triggering heavy NVMe Spill — prefer `.rollup()` (`N+1` copies) or separate filtered queries!',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'ExpandExec generates 2^N projection masks',
          executorJvmHeapPct: 18,
          jvmHeapNote: 'Moderate JVM container tracking',
          tungstenOffHeapPct: 78,
          tungstenNote: '16x multiplied rows flood UnsafeExternalSorter / HashAggregate!',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 90,
          diskSpillRisk: 'HIGH / SPILL',
          gcPressure: 'Moderate',
        },
      },
    ],
  },

  // 17. Global orderBy() vs Local sortWithinPartitions()
  {
    id: 'fn-sort-orderby',
    name: 'orderBy() / sort() vs sortWithinPartitions()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'df.orderBy(col("ts").desc())  vs  df.sortWithinPartitions("user_id")',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'RangePartition Sampling Shuffle vs 0-Net Sort',
    coveredApiList: ['orderBy', 'sort', 'sortWithinPartitions', 'limit'],
    summary:
      'Explains why `df.orderBy()` launches a hidden sampling Job #0 + massive global Range Shuffle, whereas `sortWithinPartitions()` sorts locally with zero network transfer cleanly optimizing Parquet RowGroup stats!',
    sampleOutput: `== orderBy() Physical Plan ==
+- Sort [ts DESC]
   +- Exchange rangepartitioning(ts DESC, 200)  <-- triggers sampling Job + full Shuffle!`,
    trapWarning:
      'Running `df.orderBy("ts").write.parquet(...)` destroys write speed unnecessarily — Parquet queries benefit just as much from `repartition("dt").sortWithinPartitions("ts")` with zero expensive global range shuffle!',
    lines: [
      {
        lineNumber: 1,
        code: 'globally_sorted = df.orderBy("ts")  # Runs hidden Sampling Job + Global Range Shuffle!',
        stageTag: 'SHUFFLE NET',
        whatHappensSimple: 'Triggers `RangePartitioner` to sample quantiles across partitions before shuffling ALL data globally in sorted order.',
        driverAndCatalyst:
          'Inserts `Exchange rangepartitioning(ts ASC, 200)` — BEFORE shuffling, Driver runs a quick sampling Job collecting sample boundaries so partition 0 holds lowest timestamps and partition 199 holds highest!',
        executorBackend:
          '`UnsafeExternalRowSorter` performs radix/TimSort over raw 8-byte key prefix pointers inside Tungsten; spills sorted LZ4 runs to NVMe if partition > RAM.',
        memoryAndHeapDeepDive:
          'Even if input keys are skewed, skewed range boundaries cause 1 Task to sort 40 GB cleanly on NVMe Spill; avoid `.orderBy()` before `.write()` unless strict sequential file order is mandatory!',
        memorySnapshot: {
          driverHeapPct: 22,
          driverNote: 'RangePartitioner collects quantile bounds from partitions to Driver',
          executorJvmHeapPct: 14,
          jvmHeapNote: 'Minimal JVM pointers',
          tungstenOffHeapPct: 64,
          tungstenNote: 'UnsafeExternalRowSorter key-prefix sort array',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 78,
          diskSpillRisk: 'Medium',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'parquet_ready = df.repartition("dt").sortWithinPartitions("user_id")',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Co-locates each date folder, then sorts `user_id` strictly INSIDE local Task RAM with zero extra network Shuffle!',
        driverAndCatalyst:
          'Inserts `Sort [user_id ASC] false` (global=`false`) straight above Parquet writer — keeping `Partition 0..N` completely independent.',
        executorBackend:
          'Sorts keys locally inside each Executor core memory before flushing Parquet RowGroups so `[min_user_id, max_user_id]` bounds shrink 50x!',
        memoryAndHeapDeepDive:
          'Eliminates 100% of Range Sampling RPCs and 2nd network hops, turning downstream point lookups (`user_id = 8812`) into instant 95% Parquet footer skips!',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Single clean hash shuffle + local SortExec',
          executorJvmHeapPct: 8,
          jvmHeapNote: 'Minimal objects',
          tungstenOffHeapPct: 36,
          tungstenNote: 'Bounded per-partition Tungsten Radix sort buffer',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 32,
          diskSpillRisk: 'Low',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 18. Storage Formats & Parquet Modular Encryption (PME)
  {
    id: 'fn-storage-formats-crypto',
    name: 'write.parquet() / orc() / format("avro") + Column Encryption (PARE)',
    category: 'streaming-acid',
    categoryLabel: 'Streaming & Delta Lake ACID',
    signature: 'df.write.option("parquet.encryption.column.keys", "k1:ssn").parquet(path)',
    sparkVersion: 'Spark 3.2+ (Parquet 1.12+ Modular Crypto)',
    complexityBadge: 'Footer Seek (-8B) + AES-GCM + Off-Heap Vectors',
    coveredApiList: ['parquet', 'orc', 'avro', 'parquet.encryption.column.keys', 'parquet.encryption.footer.key', 'AES_GCM_V1'],
    summary:
      'Traces every physical byte phase of writing and reading encrypted columnar files: KMS Envelope key wrapping (`KEK → DEK`), Footer `PARE` metadata seek (`EOF - 8B`), `AES-GCM` page authentication, and hardware AES-NI decryption straight into Tungsten!',
    sampleOutput: `Magic Bytes: PARE (Encrypted Footer + Per-Column AES_GCM_V1)
Authorized Columns [country, amount]: Decrypted in 4,096-row Off-Heap Vector batch
Unauthorized Column [ssn]: KeyAccessDeniedException (cannot unwrap PII DEK)`,
    trapWarning:
      'Never set `parquet.encryption.cache.lifetime.seconds = 0` in production — without Executor DEK caching, every task of a 50,000-file read sends live KMS HTTP requests triggering AWS KMS `ThrottlingException`!',
    lines: [
      {
        lineNumber: 1,
        code: 'hconf.set("parquet.encryption.kms.client.class", "AwsKmsClient"); hconf.set("parquet.encryption.cache.lifetime.seconds", "3600")',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple: 'Configures Envelope KMS client & caches unwrapped DEKs per Executor container cleanly.',
        driverAndCatalyst:
          'Serializes `parquet.encryption.*` flags inside Spark Hadoop Configuration broadcast to Executors; Master KEK stays safely inside AWS KMS HSM.',
        executorBackend: 'Each Executor initializes 1 local thread-safe `KeyMaterial` cache holding unwrapped DEKs up to 1 hour.',
        memoryAndHeapDeepDive:
          '`Executor JVM Heap`: Costs `< 100 KB` for cached 256-bit DEKs while saving millions of external KMS HTTP calls!',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Broadcasts crypto factory & KMS endpoints cleanly in task HadoopConf',
          executorJvmHeapPct: 4,
          jvmHeapNote: '< 100 KB key ring cache in Executor RAM',
          tungstenOffHeapPct: 0,
          tungstenNote: 'Buffers allocate upon scan',
          pythonOverheadPct: 0,
          pythonNote: 'Native Java parquet-mr crypto engine',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'df.write.option("parquet.encryption.column.keys", "k_pii:ssn").option("parquet.encryption.footer.key", "k_meta").parquet(path)',
        stageTag: 'ACTION DISK',
        whatHappensSimple: 'Writes Zstd-compressed Pages encrypted per-column via `AES_GCM_V1` + binds 16B `AAD` tamper tag + writes `PARE` Footer.',
        driverAndCatalyst:
          'Plans parallel `FileFormatWriter`: each output Partition generates random file DEKs, wraps them cleanly via 1 KMS request, and writes encrypted RowGroups.',
        executorBackend:
          '`ColumnWriter` encodes Dremel `(R, D)` + Dictionary -> Zstd -> encrypts page in `AES-GCM` appending 16-byte auth tag -> commits `PARE` encrypted Footer at EOF.',
        memoryAndHeapDeepDive:
          '`DirectByteBuffer` & `Unified Pool`: Encryption staging buffer (~1–4 MB/column) operates off-heap via hardware Intel/AMD **AES-NI** instructions with minimal GC overhead.',
        memorySnapshot: {
          driverHeapPct: 12,
          driverNote: 'Commits final Parquet files cleanly via Hadoop Committer',
          executorJvmHeapPct: 16,
          jvmHeapNote: 'Tiny crypto cipher contexts',
          tungstenOffHeapPct: 44,
          tungstenNote: 'Zstd + AES-NI off-heap DirectByteBuffers compress & encrypt in C/JVM',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python execution',
          networkShufflePct: 10,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 3,
        code: 'spark.read.parquet(path).filter("country == \'US\'").select("country", "amount").show()',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Seeks `EOF - 8B` (`PARE`), unwraps authorized DEKs ONLY (`never touches k_pii`!), decrypts `amount`, and populates Off-Heap `ColumnarBatch`!',
        driverAndCatalyst:
          '`ColumnPruning` drops `ssn` from `ReadSchema` completely BEFORE opening files — so even an Analyst WITHOUT `k_pii` permission reads `country` & `amount` smoothly!',
        executorBackend:
          'Decrypts `PARE` Footer -> skips RowGroups -> Range-GETs `country` & `amount` pages -> validates 16B `AAD` tags -> unpacks 4,096 rows into `OffHeapColumnVector`!',
        memoryAndHeapDeepDive:
          'Because decryption happens cleanly BEFORE `VectorizedParquetRecordReader` populates `ColumnarBatch`, Tungsten receives 100% normal plaintext off-heap vectors cleanly inside WholeStageCodegen!',
        memorySnapshot: {
          driverHeapPct: 8,
          driverNote: 'Collects 20 rows for show()',
          executorJvmHeapPct: 10,
          jvmHeapNote: 'Reuses DEK cache & cipher buffers cleanly',
          tungstenOffHeapPct: 28,
          tungstenNote: 'Hardware AES-NI decrypts straight to OffHeapColumnVector batch',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 19. fillna / dropna / replace / isnan vs isNull
  {
    id: 'fn-na-handling',
    name: 'fillna() / dropna() / replace() & isNull() vs isnan()',
    category: 'columns-logic',
    categoryLabel: 'Columns, Nulls & Conditions',
    signature: 'df.fillna({"col": val}) | df.dropna(subset=[...]) | df.replace(["N/A"], None)',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'Narrow SafeRewrite · Zero Shuffle',
    coveredApiList: ['fillna', 'na.fill', 'dropna', 'na.drop', 'replace', 'isNull', 'isNotNull', 'isnan'],
    summary:
      'Sanitizes missing `NULL` and IEEE-754 floating `NaN` values cleanly before joins or ML models. Exposes the classic trap where `.fillna(0)` fixes BOTH `NULL` and `Float("nan")`, whereas `.isNull()` misses `NaN` completely!',
    sampleOutput: `+---+-----+------+
| id| dept|amount|
+---+-----+------+
|  1|Sales| 120.0|
|  2|  N/A|   0.0|
+---+-----+------+`,
    trapWarning:
      'Calling `df.fillna("Unknown")` only fills STRING columns; float/int nulls remain untouched! And `df.dropna()` without `subset=` silently deletes an entire row if ANY of 200 columns happens to be null!',
    lines: [
      {
        lineNumber: 1,
        code: 'clean = df.replace(["N/A", ""], None).fillna({"dept": "Unknown", "amount": 0.0})',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Converts sentinel strings to real SQL NULL, then fills column defaults type-safely in one fused pipeline.',
        driverAndCatalyst:
          'Catalyst rewrites `.fillna(dict)` strictly by target column data type (`CaseWhen(IsNull(col) || IsNaN(col), literal)`) — string defaults only attach to String columns, floats to numeric columns!',
        executorBackend:
          'Executes inside `WholeStageCodegen *(1)` zero-allocation registers per partition with 0 network exchange.',
        memoryAndHeapDeepDive:
          '`Tungsten UnsafeRow`: Replacing NULL flags sets the 1-bit `NullBitSet` cleanly to `0` and writes fixed primitive doubles straight into off-heap memory.',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Catalyst type-checks fillna dict against DataFrame StructType',
          executorJvmHeapPct: 8,
          jvmHeapNote: 'Minimal temporary UTF8String objects on empty string swap',
          tungstenOffHeapPct: 20,
          tungstenNote: 'Updates UnsafeRow NullBitSet & inline values in Execution RAM',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python runtime callbacks',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'valid = clean.dropna(how="any", subset=["user_id", "country"]).filter(~isnan(col("amount")))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Drops rows ONLY if key columns are NULL and explicitly filters IEEE NaN poison values.',
        driverAndCatalyst:
          '`dropna(subset=...)` compiles straight into `FilterExec (isnotnull(user_id) AND isnotnull(country))` — pushing non-null checks directly into Parquet `PushedFilters`!',
        executorBackend:
          'Evaluates bitwise null mask first (`< 1 CPU cycle` per row), skipping corrupt records immediately before downstream joins.',
        memoryAndHeapDeepDive:
          'Dropping NULL join keys early prevents 10 GB null-key skew storms (`user_id IS NULL`) inside downstream SortMergeJoin stages!',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Pushes IsNotNull down to FileScan Parquet filters',
          executorJvmHeapPct: 6,
          jvmHeapNote: 'No heap allocation',
          tungstenOffHeapPct: 16,
          tungstenNote: 'Bitmask filter skips invalid rows in place',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 20. isin / between / left_semi
  {
    id: 'fn-isin-between',
    name: 'isin() / between() vs left_semi Broadcast',
    category: 'columns-logic',
    categoryLabel: 'Columns, Nulls & Conditions',
    signature: 'col("country").isin(["US", "IN"])  |  col("age").between(18, 65)  |  df.join(allow_df, "id", "left_semi")',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'InSet Hash Lookup vs Driver OOM List',
    coveredApiList: ['isin', 'between', 'contains', 'startswith', 'endswith', 'left_semi', 'left_anti'],
    summary:
      'Compiles small allow-lists into constant O(1) JVM HashSet (`InSet`), while warning against passing 500,000 IDs directly into `.isin(*python_list)` which bloats the Driver Catalyst AST instead of using a `left_semi` broadcast join!',
    sampleOutput: `+---+-------+---+
| id|country|age|
+---+-------+---+
|  1|     US| 29|
|  3|     IN| 42|
+---+-------+---+`,
    trapWarning:
      'Passing 100,000 IDs inside `col("id").isin(huge_list)` serializes giant Expression literals across Driver Catalyst & Task closure RPCs! Put large allow-lists into a small DataFrame and run `.join(..., "left_semi")`!',
    lines: [
      {
        lineNumber: 1,
        code: 'f1 = df.filter(col("country").isin(["US", "IN", "JP"]) & col("age").between(18, 65))',
        stageTag: 'CATALYST RULE',
        whatHappensSimple: 'Rewrites `.isin(...)` into `InSet` O(1) hash check and `.between()` into two SARGable `>= / <=` range bounds.',
        driverAndCatalyst:
          'When `isin` list size > `spark.sql.optimizer.inSetConversionThreshold` (`10` default, or small sets pushed down), Optimizer turns `In` into hash-backed `InSet`, and pushes `GreaterThanOrEqual` + `LessThanOrEqual` to Parquet RowGroup stats!',
        executorBackend:
          'Tasks check ranges and `InSet` directly inside `VectorizedParquetRecordReader` & `*(1) Filter`.',
        memoryAndHeapDeepDive:
          'Safe `< 1 KB` Driver footprint for small allow-lists (< 500 elements); huge Python lists (`> 50,000`) bloat Catalyst Heap & Task serialization size.',
        memorySnapshot: {
          driverHeapPct: 8,
          driverNote: 'InSet expression AST nodes in Driver JVM',
          executorJvmHeapPct: 6,
          jvmHeapNote: 'Small static lookup set',
          tungstenOffHeapPct: 16,
          tungstenNote: 'Parquet Min/Max skips non-matching RowGroups',
          pythonOverheadPct: 2,
          pythonNote: 'Copies small Python list to Py4J',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'res = df.join(broadcast(allowed_ids_df), on="user_id", how="left_semi")',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Replaces massive 500k `.isin(...)` lists with O(1) off-heap `BroadcastHashJoin` (`LeftSemi`)!',
        driverAndCatalyst:
          'Driver collects small `allowed_ids_df` ONCE into `HashedRelation` broadcast table and emits short-circuit `LeftSemi` join plan — keeping ONLY left-side rows that match cleanly without duplicating duplicates!',
        executorBackend:
          'Each Executor probes shared broadcast hash set cleanly inside `WholeStageCodegen *(2)` with zero fact-table network shuffle.',
        memoryAndHeapDeepDive:
          'Scales easily to millions of filter keys in `50 MB` Executor RAM without overwhelming Driver Catalyst AST compiler!',
        memorySnapshot: {
          driverHeapPct: 18,
          driverNote: 'Broadcasts compact HashedRelation for allowed_ids_df',
          executorJvmHeapPct: 10,
          jvmHeapNote: 'Hash table index ref',
          tungstenOffHeapPct: 34,
          tungstenNote: 'VectorizedHashMap probe inside WholeStageCodegen *(2)',
          pythonOverheadPct: 0,
          pythonNote: 'Pure JVM lookup',
          networkShufflePct: 5,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 21. substring / instr / lpad / rpad
  {
    id: 'fn-substring-pad',
    name: 'substring() / instr() / lpad() / rpad()',
    category: 'strings-regex',
    categoryLabel: 'Strings & Regex Engine',
    signature: 'substring(col, pos, len)  |  instr(col, substr)  |  lpad(col, len, pad)',
    sparkVersion: 'Spark 1.5 – 4.0',
    complexityBadge: '1-Based UTF8String Byte Slicing',
    coveredApiList: ['substring', 'substring_index', 'instr', 'lpad', 'rpad', 'locate', 'length'],
    summary:
      'Fixed-width positional slicing & zero-padding (e.g., 9-digit ZIP codes, bank routing numbers, log prefixes) directly inside Tungsten `UTF8String` — 3x–5x faster than regex when positions are fixed!',
    sampleOutput: `+----------+-------+--------+
|raw_code  |prefix |zip_pad |
+----------+-------+--------+
|IND-0042  |IND    |00042   |
+----------+-------+--------+`,
    trapWarning:
      'CRITICAL INDEXING TRAP: PySpark `substring(col, 1, 3)` is **1-BASED (SQL convention)**, NOT 0-based Python slicing! Calling `substring(col, 0, 3)` acts identically to `1` — whereas negative `pos = -3` counts backward from the end!',
    lines: [
      {
        lineNumber: 1,
        code: 'df_clean = df.withColumn("prefix", substring(col("code"), 1, 3)).withColumn("zip_pad", lpad(col("zip"), 5, "0"))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Slices UTF-8 codepoints at 1-based offset and left-pads fixed-length strings in native bytecode.',
        driverAndCatalyst:
          'Binds `Substring` and `StringLPad` Catalyst expressions with zero regex compilation overhead.',
        executorBackend:
          '`UTF8String.substringSQL()` computes character/byte spans directly in JVM registers without regex engine backtracking.',
        memoryAndHeapDeepDive:
          'Writes fixed-length slices into new `UnsafeRow` variable-length data region cleanly with low G1GC churn.',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: 'Lightweight AST expression',
          executorJvmHeapPct: 10,
          jvmHeapNote: 'Reused UTF8String copy slices',
          tungstenOffHeapPct: 22,
          tungstenNote: 'UnsafeRow variable-width string buffer',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python loop overhead',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
      {
        lineNumber: 2,
        code: 'hits = df_clean.filter(instr(col("url"), "checkout") > 0).show()',
        stageTag: 'ACTION DISK',
        whatHappensSimple: 'Checks fast substring offset (> 0 found, 0 not found) and streams filtered table to stdout.',
        driverAndCatalyst:
          'Translates `.filter(instr(...) > 0)` into `StringInstr` inside `*(1) Filter` avoiding expensive `.rlike()`.',
        executorBackend:
          'Byte-level substring match runs 5x faster than Java `Pattern.matcher` inside the partition scan loop.',
        memoryAndHeapDeepDive:
          'Zero heap retained on Executor; `.show()` returns top 20 formatted strings to Driver Console.',
        memorySnapshot: {
          driverHeapPct: 6,
          driverNote: 'Receives max 20 rows from CollectLimit',
          executorJvmHeapPct: 6,
          jvmHeapNote: 'Flat memory footprint',
          tungstenOffHeapPct: 16,
          tungstenNote: 'Byte scan on UTF8String pointers',
          pythonOverheadPct: 2,
          pythonNote: 'Stdout display',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
    ],
  },

  // 22. create_map / map_keys / element_at
  {
    id: 'fn-map-functions',
    name: 'create_map() / map_keys() / element_at()',
    category: 'arrays-json',
    categoryLabel: 'Arrays, Structs, Maps & JSON',
    signature: 'create_map(k1, v1, k2, v2) | element_at(map_col, key) | str_to_map(col, ",", "=")',
    sparkVersion: 'Spark 2.0 – 4.0',
    complexityBadge: 'Dual-Array MapData Key Lookup',
    coveredApiList: ['create_map', 'map_keys', 'map_values', 'element_at', 'map_from_arrays', 'str_to_map', 'map_concat'],
    summary:
      'Models dynamic key-value attributes (URL query params, ad tags, telemetry properties) as native Spark `MapType` (`UnsafeMapData`) without paying repeated JSON parsing overhead.',
    sampleOutput: `+---+--------------------+---------+
| id|attrs               |env_val  |
+---+--------------------+---------+
|  1|{env -> prod}       |prod     |
+---+--------------------+---------+`,
    trapWarning:
      'By default `col("map")["missing"]` or `element_at(map, "missing")` returns `NULL`, BUT in `spark.sql.ansi.enabled=true`, out-of-bounds array indexing throws `ArrayIndexOutOfBoundsException` while `element_at(arr, 1)` on Arrays is **1-based**!',
    lines: [
      {
        lineNumber: 1,
        code: 'kv = df.withColumn("attrs", str_to_map(col("query_str"), "&", "=")).withColumn("env", element_at(col("attrs"), "env"))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Parses `k=v&k2=v2` directly into native `UnsafeMapData` and extracts `"env"` safely in JVM bytecode.',
        driverAndCatalyst:
          'Binds `StringToMap` & `ElementAt` expressions natively on Catalyst Project node.',
        executorBackend:
          '`UnsafeMapData` stores `[keyArraySize | keyArrayBytes | valueArrayBytes]` contiguously in memory so `map_keys` reads ONLY the key array slice!',
        memoryAndHeapDeepDive:
          'Compact single off-heap byte block avoids allocating hundreds of `java.util.HashMap$Node` objects in Executor G1GC heap.',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'Catalyst MapType metadata planning',
          executorJvmHeapPct: 10,
          jvmHeapNote: 'Temporary token splits before MapData pack',
          tungstenOffHeapPct: 26,
          tungstenNote: 'Contiguous UnsafeMapData off-heap dual array layout',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python execution',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 23. monotonically_increasing_id / xxhash64 / sha2
  {
    id: 'fn-hash-ids',
    name: 'xxhash64() / sha2() / monotonically_increasing_id()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'xxhash64(*cols)  |  sha2(concat_ws("|", *cols), 256)  |  monotonically_increasing_id()',
    sparkVersion: 'Spark 1.6 – 4.0',
    complexityBadge: '64-Bit Surrogate Key & Bit-Packed Partition IDs',
    coveredApiList: ['xxhash64', 'hash', 'sha2', 'md5', 'monotonically_increasing_id', 'uuid'],
    summary:
      'Deterministic 64-bit `xxhash64()` & cryptographic `sha2()` build fast surrogate keys, CDC row diffs, and PII pseudonymization. Meanwhile `monotonically_increasing_id()` packs `[PartitionId (31 bits) | RowOffset (33 bits)]` without cross-node coordination!',
    sampleOutput: `+-------+--------------------+---+
|user_id|hash_key            |id |
+-------+--------------------+---+
|alice  |-3948102938471203   |  0|
|bob    | 8192039481726391   |8589934592|
+-------+--------------------+---+`,
    trapWarning:
      'WARNING: `monotonically_increasing_id()` IS NON-DETERMINISTIC across retries & leaves huge gaps (`0, 1, 8589934592...`)! Never use it as a stable business primary key across incremental loads — use deterministic `xxhash64()` / `sha2()` on natural keys!',
    lines: [
      {
        lineNumber: 1,
        code: 'keyed = df.withColumn("row_hash", xxhash64("acct_id", "tx_ts")).withColumn("pii_tok", sha2(col("email"), 256))',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Computes ultra-fast deterministic 64-bit numeric hash + 256-bit cryptographic SHA-2 hex inline with ZERO shuffle!',
        driverAndCatalyst:
          'Binds `XxHash64` (fast non-crypto hash matching Murmur3/CityHash principles) & `Sha2` right inside `WholeStageCodegen *(1)`.',
        executorBackend:
          'CPU performs bitwise shifts directly over column bytes in L1/L2 cache without converting to Strings (for numeric inputs).',
        memoryAndHeapDeepDive:
          '`xxhash64` outputs a primitive 8-byte `long` (far lighter in joins/storage than a 64-character `sha2` hex string!).',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: 'Static expression AST',
          executorJvmHeapPct: 6,
          jvmHeapNote: 'Minimal byte buffer for SHA-256 digest strings',
          tungstenOffHeapPct: 18,
          tungstenNote: '64-bit primitive long written inline into UnsafeRow',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python hashing IPC',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'with_id = keyed.withColumn("surrogate_id", monotonically_increasing_id())',
        stageTag: 'HEAP DANGER',
        whatHappensSimple: 'Generates bit-shifted `[partitionId << 33 | seq]` IDs — NON-DETERMINISTIC across Executor task retries!',
        driverAndCatalyst:
          'Marks expression `NonDeterministic = true` in Catalyst! Catalyst BLOCKS Predicate Pushdown & Column Pruning below non-deterministic expressions to preserve ID semantics!',
        executorBackend:
          'Task #P sets upper 31 bits to `P` (`TaskContext.partitionId()`) and increments lower 33 bits per row.',
        memoryAndHeapDeepDive:
          'Forces downstream `.cache()` or eager checkpointing if consumed twice; otherwise re-evaluation can yield completely different IDs!',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'Catalyst disables optimization rewrites across non-deterministic barrier',
          executorJvmHeapPct: 8,
          jvmHeapNote: 'Single long counter per task',
          tungstenOffHeapPct: 18,
          tungstenNote: '64-bit long slot',
          pythonOverheadPct: 0,
          pythonNote: 'None',
          networkShufflePct: 0,
          diskSpillRisk: 'Low',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 24. first / last(ignorenulls=True) / ntile
  {
    id: 'fn-first-last-ntile',
    name: 'first() / last(ignorenulls=True) / ntile()',
    category: 'windows',
    categoryLabel: 'Window Frames & Ranking',
    signature: 'last("val", ignorenulls=True).over(w)  |  ntile(4).over(w)',
    sparkVersion: 'Spark 1.6 – 4.0',
    complexityBadge: 'Forward-Fill Carry & Quartile Window Bucketing',
    coveredApiList: ['first', 'last', 'ntile', 'percent_rank', 'cume_dist', 'ignorenulls'],
    summary:
      'Classic time-series forward-fill (`last("status", ignorenulls=True)` carrying the latest non-null sensor/price event downward) and percentile slicing (`ntile(4)` for Top-Quartile LTV customer tiers).',
    sampleOutput: `+----+---+------+-----------+
|user|day|status|filled_stat|
+----+---+------+-----------+
|  u1|  1|ACTIVE|     ACTIVE|
|  u1|  2|  NULL|     ACTIVE|
+----+---+------+-----------+`,
    trapWarning:
      'Default Window frame in Spark is `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` when `orderBy` is present — meaning `last("col")` checks up to `currentRow`, whereas `first` works forward, and forgetting `rowsBetween(UNBOUNDED_PRECEDING, UNBOUNDED_FOLLOWING)` makes `last()` miss future rows!',
    lines: [
      {
        lineNumber: 1,
        code: 'w_ff = Window.partitionBy("user_id").orderBy("event_ts").rowsBetween(Window.unboundedPreceding, 0)',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple: 'Defines cumulative window from session start up to the current row inside each user partition.',
        driverAndCatalyst:
          'Builds `WindowSpecDefinition` instructing `EnsureRequirements` to insert `Exchange hashpartitioning(user_id)` + `Sort(user_id, event_ts)`.',
        executorBackend: 'Zero Executor work yet until an Action runs.',
        memoryAndHeapDeepDive:
          'Because upper bound is `0` (`CURRENT ROW`), Executor only accumulates ONE running non-null value instead of full row buffers.',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'WindowSpec AST node on Driver',
          executorJvmHeapPct: 0,
          jvmHeapNote: 'Idle',
          tungstenOffHeapPct: 0,
          tungstenNote: 'Idle',
          pythonOverheadPct: 2,
          pythonNote: 'Py4J proxy',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'res = df.withColumn("filled_status", last("status", ignorenulls=True).over(w_ff)).withColumn("tier", ntile(4).over(w_ff))',
        stageTag: 'SHUFFLE NET',
        whatHappensSimple: 'Shuffles users, sorts timestamps, forward-fills latest non-null `status`, and buckets users into 4 quartiles.',
        driverAndCatalyst:
          'Combines both `last` and `ntile` inside ONE single `WindowExec` pass whenever their `partitionBy`/`orderBy` matches (just 1 shuffle!).',
        executorBackend:
          '`UnsafeExternalRowSorter` sorts each partition cleanly in Execution RAM; `ntile` scans total partition row count first to assign balanced buckets `1..4`.',
        memoryAndHeapDeepDive:
          '`WindowExec`: Requires full partition length buffering when using `ntile(4)`, writing spills to SSD if one skewed user owns millions of events.',
        memorySnapshot: {
          driverHeapPct: 8,
          driverNote: 'Plans unified WindowExec sharing 1 Exchange',
          executorJvmHeapPct: 16,
          jvmHeapNote: 'Partition scan frame buffer wrappers',
          tungstenOffHeapPct: 52,
          tungstenNote: 'UnsafeExternalRowSorter + Window frame array',
          pythonOverheadPct: 0,
          pythonNote: 'Native JVM',
          networkShufflePct: 58,
          diskSpillRisk: 'Medium',
          gcPressure: 'Minimal',
        },
      },
    ],
  },

  // 25. limit / sample / randomSplit
  {
    id: 'fn-sample-limit',
    name: 'limit() / take() vs sample() / randomSplit()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'df.limit(100)  |  df.sample(False, 0.05, seed=42)  |  df.randomSplit([0.8, 0.2], seed=42)',
    sparkVersion: 'Spark 1.3 – 4.0',
    complexityBadge: 'GlobalLimit Shuffle Bottleneck vs Map Sampling',
    coveredApiList: ['limit', 'take', 'head', 'sample', 'sampleBy', 'randomSplit'],
    summary:
      'Compares `df.limit(N)` (which pulls slices through `GlobalLimit -> SinglePartition Collect`!) against parallel `sample()` and ML train/test `randomSplit()` (which sorts partitions FIRST to guarantee deterministic splits!).',
    sampleOutput: `+--------+-------+
|order_id|amount |
+--------+-------+
|   10042|  249.5|
+--------+-------+`,
    trapWarning:
      'TWO HIDDEN TRAPS: 1) `df.limit(5_000_000)` triggers `CollectLimitExec` pulling ALL 5M rows into ONE Driver/Single Partition causing `Driver OOM`! 2) `df.randomSplit([0.8, 0.2])` runs an **implicit full Sort per partition (`sortWithinPartitions`)** BEFORE Bernoulli sampling — costing far more CPU than expected if un-cached!',
    lines: [
      {
        lineNumber: 1,
        code: 'small_sample = df.sample(withReplacement=False, fraction=0.05, seed=42)',
        stageTag: 'NARROW CPU',
        whatHappensSimple: 'Each partition independently runs a Bernoulli RNG filter locally in memory — ZERO Shuffle!',
        driverAndCatalyst:
          'Binds `SampleExec(lb=0.0, ub=0.05, seed=42)` directly above `FileScan` inside `Stage 0` with zero partition re-distribution.',
        executorBackend:
          'Task #K initializes `Poisson/BernoulliSampler(seed + K)` so parallel workers retain identical proportions without sorting or talking.',
        memoryAndHeapDeepDive:
          'Ultra-lightweight `< 5%` heap/off-heap cost. Unlike `randomSplit`, single `.sample()` does NOT insert an implicit partition sort!',
        memorySnapshot: {
          driverHeapPct: 4,
          driverNote: 'Sample AST descriptor',
          executorJvmHeapPct: 6,
          jvmHeapNote: 'RNG iterator state per task',
          tungstenOffHeapPct: 14,
          tungstenNote: 'Streams 5% surviving rows downstream',
          pythonOverheadPct: 0,
          pythonNote: 'Zero Python execution',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'top_n = small_sample.limit(500).collect()',
        stageTag: 'HEAP DANGER',
        whatHappensSimple: '`LocalLimit(500)` per partition -> `CollectLimit(500)` funnels rows onto Driver JVM Heap!',
        driverAndCatalyst:
          'Note: Spark optimizes `limit(500)` cleanly using incremental doubling partition reads (`CollectLimit` fetches 1 partition first, then 4, then 16...), NOT scanning all 10,000 partitions upfront!',
        executorBackend:
          'If `df` had a selective upstream filter yielding 0 rows in Partition 0, Driver fires more batches until 500 rows collect or all partitions finish.',
        memoryAndHeapDeepDive:
          '**Driver Heap Risk:** Passing `.limit(2_000_000).collect()` materializes 2M Python `Row()` + `dict` objects inside Driver RAM (`4x–10x` blowup), throwing Driver OOM!',
        memorySnapshot: {
          driverHeapPct: 62,
          driverNote: 'CollectLimit funnels serialized rows into Driver JVM + Python Row objects!',
          executorJvmHeapPct: 12,
          jvmHeapNote: 'LocalLimit caps rows buffered per task',
          tungstenOffHeapPct: 18,
          tungstenNote: 'Collect serializer buffer',
          pythonOverheadPct: 42,
          pythonNote: 'Unpickles Python Row list inside Driver Python RAM!',
          networkShufflePct: 12,
          diskSpillRisk: 'None',
          gcPressure: 'Moderate',
        },
      },
    ],
  },

  // 26. createOrReplaceTempView / spark.sql / expr
  {
    id: 'fn-tempview-sql',
    name: 'createOrReplaceTempView() / spark.sql(args={}) / expr()',
    category: 'core-df',
    categoryLabel: 'DataFrame Core & Partitioning',
    signature: 'df.createOrReplaceTempView("v") | spark.sql("SELECT * FROM v WHERE id = :id", args={"id": 42})',
    sparkVersion: 'Spark 2.0 – 4.0 (Parameterized SQL 3.4+)',
    complexityBadge: 'SessionCatalog Pointer · Zero Data Copy',
    coveredApiList: ['createOrReplaceTempView', 'createOrReplaceGlobalTempView', 'spark.sql', 'expr', 'sql.args'],
    summary:
      'Registers any DataFrame lazily inside `SparkSession.catalog` with ZERO bytes copied in RAM, letting SQL analysts & PySpark engineers share the exact same Catalyst optimization tree cleanly — and preventing SQL injection via Spark 3.4+ `args={}`!',
    sampleOutput: `+---+-------+------+
| id|country|amount|
+---+-------+------+
| 42|     JP| 240.0|
+---+-------+------+`,
    trapWarning:
      'COMMON MYTH: `createOrReplaceTempView("orders")` does NOT cache or materialize rows in memory! It merely binds `"orders"` -> current LogicalPlan inside your ONE `SparkSession` (invisible to other SparkSessions unless `global_temp` is used!). Never f-string user inputs into `spark.sql()` — always use `args={"param": val}`!',
    lines: [
      {
        lineNumber: 1,
        code: 'df.filter(expr("amount * 1.18 > 100")).createOrReplaceTempView("high_orders")',
        stageTag: 'DRIVER PLAN',
        whatHappensSimple: 'Parses SQL string expression via ANTLR and registers a name pointer inside Driver `SessionCatalog` — ZERO data copied!',
        driverAndCatalyst:
          '`expr("amount * 1.18 > 100")` invokes Catalyst `SparkSqlParser` generating identical AST to PySpark `(col("amount") * 1.18) > 100`. `createOrReplaceTempView` inserts `View("high_orders", plan)` into `SessionCatalog`.',
        executorBackend: 'Executors do 0% work — not a single byte stored or read yet.',
        memoryAndHeapDeepDive:
          'Costs `< 1 KB` in Driver JVM `SessionCatalog` map. Scoped strictly to that `SparkSession` lifecycle.',
        memorySnapshot: {
          driverHeapPct: 5,
          driverNote: 'Registers logical view alias inside active SparkSession.catalog',
          executorJvmHeapPct: 0,
          jvmHeapNote: '0 bytes cached on Executors',
          tungstenOffHeapPct: 0,
          tungstenNote: 'Lazy pointer only',
          pythonOverheadPct: 2,
          pythonNote: 'Thin Py4J return',
          networkShufflePct: 0,
          diskSpillRisk: 'None',
          gcPressure: 'Zero',
        },
      },
      {
        lineNumber: 2,
        code: 'res = spark.sql("SELECT country, SUM(amount) AS total FROM high_orders WHERE country = :ctry GROUP BY country", args={"ctry": "JP"}).show()',
        stageTag: 'SHUFFLE NET',
        whatHappensSimple: 'Compiles parameterized SQL string safely into the EXACT same Catalyst Physical Plan & executes 2-stage HashAgg across Executors.',
        driverAndCatalyst:
          'Driver `Analyzer` resolves `high_orders` from `SessionCatalog`, pushes `:ctry = "JP"` straight BELOW the original DataFrame `.filter()` into Parquet FileScan (`Predicate Pushdown` seamlessly across SQL + DataFrame API boundary!), then runs Partial -> Final `HashAggregate`.',
        executorBackend:
          'Workers run identical `WholeStageCodegen` bytecode loops regardless of whether written in Python API or SQL string.',
        memoryAndHeapDeepDive:
          '`Unified Execution Memory`: Partial HashAggregate buffers per Executor (`BytesToBytesMap`), tiny Driver sample returned for `.show()`.',
        memorySnapshot: {
          driverHeapPct: 10,
          driverNote: 'Safely binds SQL parameter literal + receives show() preview',
          executorJvmHeapPct: 12,
          jvmHeapNote: 'Partial aggregation group metadata',
          tungstenOffHeapPct: 38,
          tungstenNote: 'BytesToBytesMap + Exchange shuffle buffers',
          pythonOverheadPct: 2,
          pythonNote: 'Prints stdout table',
          networkShufflePct: 35,
          diskSpillRisk: 'None',
          gcPressure: 'Minimal',
        },
      },
    ],
  },
];

