import { Topic } from '../types/curriculum';

export const TOPICS_PART_3: Topic[] = [
  {
    id: 'arrow-udf',
    number: 11,
    trackId: 'memory-io-streaming',
    simulatorId: 'arrow-udf',
    title: 'PySpark UDFs vs Pandas UDFs (Apache Arrow Vectorized IPC)',
    shortTitle: 'UDFs & Arrow Vectorization',
    tagline:
      'The Pickle row-serialization tax vs Apache Arrow zero-copy columnar batches vs pure Catalyst JVM execution.',
    difficulty: 'Intermediate Internals',
    readMinutes: 15,
    sparkVersions: 'Spark 3.0+ (Type-Hinted Pandas UDFs)',
    mentalModel:
      'Three execution tiers exist in PySpark: (1) **Built-in SQL functions** run 100% inside JVM Tungsten CodeGen (fastest); (2) **Pandas UDFs (`@pandas_udf`)** transfer batches of 10,000 rows in Apache Arrow columnar format to Python for C-speed NumPy/Pandas vector math (10x–50x faster than Pickle); (3) **Standard `@udf`** pickles one row at a time over a socket (slowest).',
    scaleImpact:
      'Replacing a standard Python `@udf` with native `F.*` functions or an Arrow `@pandas_udf` routinely drops execution time from 30 minutes to 30 seconds.',
    deepSections: [
      {
        title: '1. Why Standard Python `@udf` Kills Performance (`BatchEvalPython`)',
        badge: 'Pickle Tax',
        summary:
          'Inside the Executor, rows live in Tungsten `UnsafeRow` binary buffers. Python cannot read `UnsafeRow` directly.',
        bullets: [
          {
            label: 'Row-by-Row Serialization Loop',
            detail:
              '1) JVM unpacks each `UnsafeRow` into Java objects. 2) Pickles each tuple into Python Pickle byte stream. 3) Pipes over local Unix socket to forked `pyspark.daemon` worker. 4) Python unpickles row, runs your Python function once, pickles result back. 5) JVM unpickles back into `UnsafeRow`.',
          },
          {
            label: 'Zero Catalyst Visibility',
            detail:
              'Catalyst treats `@udf` as an opaque black box—it cannot fold constants, push filters inside, or fuse with Whole-Stage CodeGen (`*(1)` stops right at `BatchEvalPython`).',
          },
        ],
      },
      {
        title: '2. Apache Arrow & Pandas UDFs (`ArrowEvalPython`)',
        badge: 'Columnar IPC',
        summary:
          'Apache Arrow defines a standardized language-independent **in-memory columnar layout** shared by JVM and C++/NumPy.',
        bullets: [
          {
            label: 'Batch Columnar Transfer (`maxRecordsPerBatch = 10000`)',
            detail:
              'Instead of 1 row at a time, Spark buffers e.g. 10,000 rows into contiguous Arrow Columnar Arrays (`ArrowBatch`), sends the entire batch block in one shot, and Python maps it zero-copy into a `pandas.Series` / `DataFrame`!',
          },
          {
            label: 'C-Speed Vectorized Execution',
            detail:
              'Inside the Pandas UDF, `s * 1.1 + np.log1p(s)` executes in compiled C/SIMD loops over contiguous memory arrays rather than slow Python `for` loops.',
          },
          {
            label: 'Spark 3.x Type Hints + `mapInPandas()` / `applyInPandas()`',
            detail:
              'Spark 3 standardized type hints: `def fn(s: pd.Series) -> pd.Series:`. For grouped operations (`groupBy().applyInPandas()`), an entire key group arrives as a Pandas DataFrame—ideal for per-group ML inference or SciPy stats!',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Memory Overhead Warning with Arrow!',
          body: 'High-cardinality string/nested columns or large `maxRecordsPerBatch` inside Arrow batches + Pandas copies allocate native C/Python RAM OUTSIDE the JVM heap! Increase `spark.executor.memoryOverhead` when running heavy Pandas UDFs or `applyInPandas`.',
        },
      },
    ],
    codeExample: {
      title: 'Escalation Ladder: Built-In SQL > Arrow Pandas UDF > Standard UDF',
      subtitle: 'Always climb from left to right; only reach for Python when native SQL cannot express it',
      badCode: {
        label: 'Anti-Pattern: Row-by-Row Python @udf + Loop Inside @pandas_udf',
        code: `from pyspark.sql.functions import udf

@udf("double")
def z_score_row(val, mean, std):
    # Serializes EVERY SINGLE ROW via Pickle over socket!
    return (val - mean) / std if std else 0.0

df.withColumn("z", z_score_row("val", "mean", "std"))`,
        whySlow:
          'Incurs full Pickle serialization overhead and Python interpreter dispatch for every single row.',
      },
      goodCode: {
        label: 'Production Pattern: Native Built-in OR Vectorized Arrow @pandas_udf',
        code: `import pandas as pd
import numpy as np
from pyspark.sql import functions as F
from pyspark.sql.functions import pandas_udf

# Option A (Fastest — 100% JVM): Native Catalyst SQL expressions
df_native = df.withColumn("z", F.when(F.col("std") != 0, (F.col("val") - F.col("mean")) / F.col("std")).otherwise(0.0))

# Option B (When needing SciPy / ML / NumPy): Arrow Vectorized Pandas UDF
spark.conf.set("spark.sql.execution.arrow.pyspark.enabled", "true")
spark.conf.set("spark.sql.execution.arrow.maxRecordsPerBatch", "10000")

@pandas_udf("double")
def log_zscore_vec(val: pd.Series, mean: pd.Series, std: pd.Series) -> pd.Series:
    safe_std = std.replace(0, np.nan)
    return np.log1p(((val - mean) / safe_std).abs()).fillna(0.0)`,
        whyFast:
          'Arrow batches 10,000 values per columnar transfer; NumPy computes vectorized math in C without Python per-row loops.',
      },
    },
    physicalPlan: {
      queryContext: 'BatchEvalPython (Pickle) vs ArrowEvalPython (Arrow Columnar Batches)',
      lines: [
        {
          indent: 0,
          operator: '*(2) Project [id#0L, pythonUDF0#12 AS log_z#8]',
          annotation: 'Resumes WholeStageCodegen *(2) after Arrow result joins back',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- ArrowEvalPython [log_zscore_vec(val#1, mean#2, std#3)#11], [pythonUDF0#12]',
          annotation: 'Batches 10,000 rows in Apache Arrow columnar IPC -> Python Pandas/NumPy',
          highlight: 'broadcast',
        },
        {
          indent: 2,
          operator: '+- *(1) FileScan parquet [id#0L,val#1,mean#2,std#3]',
          annotation: 'Reads directly into columnar batch prior to Arrow IPC',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.execution.arrow.pyspark.enabled',
        defaultVal: 'false (for toPandas/createDataFrame; Pandas UDF always uses Arrow)',
        recommended: 'true',
        impact:
          'Enables Arrow acceleration for `df.toPandas()` and `spark.createDataFrame(pdf)` transfers.',
      },
      {
        key: 'spark.sql.execution.arrow.maxRecordsPerBatch',
        defaultVal: '10000',
        recommended: '10000 (lower to 1000–2000 for very wide rows or huge strings/arrays)',
        impact:
          'Caps rows per Arrow batch; prevents single huge Arrow vector buffers from overflowing `memoryOverhead` or Arrow 2GB buffer limits.',
      },
    ],
    quiz: [
      {
        id: 'q11-1',
        scenario:
          'You convert a slow `@udf` to a `@pandas_udf`, yet inside your Pandas UDF you write `return pd.Series([math.sqrt(x) for x in s])`. What happened?',
        options: [
          'Catalyst refuses to compile it',
          'You eliminated Pickle serialization via Arrow batches, BUT forfeited vectorized C/NumPy performance by running a pure-Python list comprehension per element',
          'Arrow crashes on Python lists',
          'It automatically converts to Java bytecode',
        ],
        correctIndex: 1,
        explanation:
          'Arrow accelerates data transport across the JVM-Python boundary, but you only unlock full speed inside Python when you use vectorized Pandas/NumPy/C operations instead of Python `for` loops.',
      },
      {
        id: 'q11-2',
        scenario:
          'Which physical plan node confirms Spark is using Arrow vectorized batches instead of row-by-row Pickle serialization?',
        options: [
          'BatchEvalPython',
          'ArrowEvalPython',
          'WholeStageCodegen(Python)',
          'BroadcastExchange',
        ],
        correctIndex: 1,
        explanation:
          '`BatchEvalPython` indicates legacy row-by-row Pickle UDF execution, while `ArrowEvalPython` indicates columnar Apache Arrow batch execution.',
      },
    ],
  },
  {
    id: 'window-frames',
    number: 12,
    trackId: 'memory-io-streaming',
    simulatorId: 'window-frames',
    title: 'Window Functions: Exchange, Sort, ROWS vs RANGE & Unpartitioned Traps',
    shortTitle: 'Window Functions',
    tagline:
      'Why Window.orderBy() without partitionBy() collapses your cluster to 1 task, and the subtle ROWS vs RANGE tie bug.',
    difficulty: 'Intermediate Internals',
    readMinutes: 15,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      'Every `Window.partitionBy(p).orderBy(o)` triggers an `Exchange hashpartitioning(p)` + `Sort(p, o)` + `WindowExec`. Omitting `partitionBy()` forces `Exchange SinglePartition`—dumping your ENTIRE dataset onto 1 single Executor task! And `rangeBetween` groups rows by **value offset** (so tie values merge), whereas `rowsBetween` counts **physical row offsets**.',
    scaleImpact:
      'Knowing `WindowExec` frame boundaries prevents silent financial/analytics bugs on tied timestamps and stops `SinglePartition` OOM crashes.',
    deepSections: [
      {
        title: '1. Physical Anatomy of `WindowExec`',
        badge: 'Execution Pipeline',
        summary:
          'Unlike `groupBy` (which collapses rows and supports map-side `partial_sum`), Window functions preserve ALL input rows and CANNOT do map-side combine!',
        bullets: [
          {
            label: 'Mandatory Shuffle + Full Partition Sort',
            detail:
              'Every distinct `partitionBy + orderBy` spec generates `Exchange hashpartitioning(partitionCols)` followed by `Sort(partitionCols ASC, orderCols ASC)`. Multiple windows with different `partitionBy` specs cause MULTIPLE shuffles!',
          },
          {
            label: 'The `SinglePartition` Cluster Collapse',
            detail:
              'Calling `Window.orderBy("ts")` WITHOUT `.partitionBy(...)` forces `Exchange SinglePartition`: 100% of rows across the cluster funnel into ONE task on ONE executor!',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Default Frame Surprise in SQL/PySpark!',
          body: 'When you specify `Window.partitionBy("u").orderBy("ts")` with `F.sum("amt")` and NO explicit `.rowsBetween()`, Spark defaults to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`! If two rows share the exact same `ts`, BOTH receive the combined sum of both tied rows—often surprising analysts expecting a strict row-by-row running total (`rowsBetween(unboundedPreceding, currentRow)`)!',
        },
      },
      {
        title: '2. `rowsBetween` vs `rangeBetween` & Top-N Optimization',
        badge: 'Frame Semantics',
        summary:
          'Picking the right frame changes both correctness on duplicates and internal buffer memory.',
        bullets: [
          {
            label: '`rowsBetween(-1, 1)` (Physical Row Window)',
            detail:
              'Includes strictly 1 physical row before, current row, and 1 row after—even if values are identical.',
          },
          {
            label: '`rangeBetween(-3600, 0)` (Logical Value Window)',
            detail:
              'Includes all rows whose `orderBy` numeric/timestamp-seconds value falls within `[current_val - 3600, current_val]`! Ideal for true 1-hour sliding event-time windows on irregular timestamps.',
          },
          {
            label: 'Top-N Filtering Optimization (`WindowExec` -> `TakeOrderedAndProject` / Filter Pushdown)',
            detail:
              'When doing `row_number() <= K` (deduplication!), Spark’s optimizer inserts a map-side `RankLimit` / partial top-K pruning or `TakeOrdered` optimization in newer versions, drastically cutting shuffle load!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Safe Running Totals, Sliding Value Ranges & Fast Deduplication',
      subtitle: 'Distinguishing ROWS vs RANGE on ties and sharing Window specs to prevent extra shuffles',
      badCode: {
        label: 'Anti-Pattern: Global Window Without partitionBy + Multiple Differing Specs',
        code: `# 1) Forces Exchange SinglePartition -> 100% data to 1 executor -> OOM!
global_w = Window.orderBy("event_ts")
df = df.withColumn("global_rank", F.row_number().over(global_w))

# 2) Implicit rangeBetween treats duplicate timestamps as a combined lump!
w_dup = Window.partitionBy("acct").orderBy("event_ts")
df = df.withColumn("running_bal", F.sum("delta").over(w_dup))`,
        whySlow:
          'Unpartitioned `Window.orderBy()` serializes the entire distributed cluster onto 1 single thread; implicit default range frame produces unexpected jumps on identical timestamps.',
      },
      goodCode: {
        label: 'Production Pattern: Explicit rowsBetween + Range Time Windows + Reused Specs',
        code: `from pyspark.sql import Window, functions as F

# 1) Deterministic row-by-row running sum (use tie-breaker column + explicit rowsBetween!)
w_running = (
    Window.partitionBy("acct")
          .orderBy("event_ts", "tx_id")
          .rowsBetween(Window.unboundedPreceding, Window.currentRow)
)

# 2) True 1-hour sliding time window using unix seconds + rangeBetween!
w_1h = (
    Window.partitionBy("acct")
          .orderBy(F.col("event_ts").cast("long"))
          .rangeBetween(-3600, 0)
)

res = (
    df.withColumn("running_bal", F.sum("delta").over(w_running))
      .withColumn("spend_last_1h", F.sum("spend").over(w_1h))
)`,
        whyFast:
          'Every window stays distributed across `acct` partitions, tie-breaking ensures deterministic order, and explicit frames match exact analytical intent.',
      },
    },
    physicalPlan: {
      queryContext: 'WindowExec pipeline vs dangerous SinglePartition plan',
      lines: [
        {
          indent: 0,
          operator: 'Window [sum(delta#3) windowspecdefinition(acct#1, event_ts#2 ASC, tx_id#4 ASC, specifiedwindowframe(RowFrame, unboundedpreceding$(), currentrow$()))]',
          annotation: 'RowFrame streams across already-sorted partition with O(1) accumulator state!',
          highlight: 'normal',
        },
        {
          indent: 1,
          operator: '+- *(2) Sort [acct#1 ASC, event_ts#2 ASC, tx_id#4 ASC]',
          annotation: 'Local partition sort (may spill if single account partition is massive)',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- Exchange hashpartitioning(acct#1, 200)',
          annotation: 'Distributes accounts across 200 partitions (avoiding SinglePartition!)',
          highlight: 'shuffle',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.windowExec.buffer.in.memory.threshold',
        defaultVal: '4096',
        recommended: '4096–10000',
        impact:
          'Max rows buffered in memory inside WindowExec for unbounded/current frame evaluation before spilling to ExternalAppendOnlyUnsafeRowArray.',
      },
      {
        key: 'spark.sql.windowExec.buffer.spill.threshold',
        defaultVal: 'Integer.MAX_VALUE (or spark.sql.execution.topKSortFallbackThreshold)',
        recommended: 'Default (tune if Window OOMs on giant unbounded frames)',
        impact:
          'Controls when WindowExec’s row buffer spills to local SSD.',
      },
    ],
    quiz: [
      {
        id: 'q12-1',
        scenario:
          'Account A1 has two transactions at the exact same timestamp `10:00:00`: $50 and $30. You compute `F.sum("amt").over(Window.partitionBy("acct").orderBy("ts"))` with NO `.rowsBetween()`. What values appear for the two rows?',
        options: [
          '$50 on row 1, $80 on row 2',
          '$80 on BOTH row 1 and row 2',
          '$50 on row 1, $30 on row 2',
          'Spark throws an AnalysisException for duplicate timestamps',
        ],
        correctIndex: 1,
        explanation:
          'When `.orderBy()` is present without an explicit frame, Spark defaults to `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`. Because both rows have the same orderBy value (`10:00:00`), both peer rows belong to the same logical range and get `$80`.',
      },
      {
        id: 'q12-2',
        scenario:
          'In Spark UI Physical Plan, you spot `Exchange SinglePartition` immediately below `Window`. What caused it?',
        options: [
          'You set AQE enabled=true',
          'Your Window specification omitted `.partitionBy(...)` (only called `Window.orderBy(...)`)',
          'Your input Parquet file was compressed with Snappy',
          'You used `dense_rank()` instead of `row_number()`',
        ],
        correctIndex: 1,
        explanation:
          'Global ordering across the entire dataset without `partitionBy` forces Spark to funnel every row to 1 partition (`SinglePartition`) on 1 task.',
      },
    ],
  },
  {
    id: 'parquet-pruning',
    number: 13,
    trackId: 'memory-io-streaming',
    simulatorId: 'parquet-pruning',
    title: 'Parquet Internals: Columnar Pruning, Row-Group Skipping & Z-Ordering',
    shortTitle: 'Parquet & Z-Ordering',
    tagline:
      'How Partition Pruning, Footer Min/Max Statistics, Dictionary/RLE encoding, and Z-Order curves eliminate 95%+ of Disk I/O.',
    difficulty: 'Staff / Production',
    readMinutes: 16,
    sparkVersions: 'Spark 3.x + Delta/Iceberg',
    mentalModel:
      'CSV/JSON forces reading every byte of every row to evaluate a filter. Parquet flips data layout on its head: files are split into **Row Groups (~128 MB)**, stored column-by-column (**Column Chunks** + **Pages**), with a **Footer** holding exact `min`, `max`, and `null_count` per column per Row Group—letting Spark skip entire chunks before reading data bytes!',
    scaleImpact:
      'Combining Partition Pruning + Column Projection + Parquet Min/Max Skipping + Z-Ordering routinely cuts S3/ADLS scan volume from 10 TB down to < 50 GB.',
    deepSections: [
      {
        title: '1. Inside a `.parquet` File: Row Groups, Pages & Footer Metadata',
        badge: 'Storage Anatomy',
        summary:
          'A Parquet file is self-describing and optimized for selective I/O (HTTP Range GETs on S3/GCS/ADLS).',
        bullets: [
          {
            label: 'Three-Level Storage Hierarchy',
            detail:
              'File → **Row Groups** (horizontal slices, ~128 MB default) → **Column Chunks** (one per column inside a Row Group) → **Pages** (1 MB units encoded with Dictionary, Run-Length Encoding [RLE], Bit-Packing, Snappy/Zstd).',
          },
          {
            label: 'Footer Read First (Seek to End of File)',
            detail:
              'Spark reads the last few KB (the Parquet Footer) FIRST: it gets the schema, exact byte offsets of every Column Chunk (so selecting 3 of 200 columns skips 98.5% of bytes!), AND `min`/`max` statistics for every Column Chunk in every Row Group!',
          },
        ],
      },
      {
        title: '2. Three Layers of Data Skipping + Dynamic Partition Pruning (DPP)',
        badge: 'I/O Elimination',
        summary:
          'Spark skips data at Directory level, File/Row-Group level, and Join-Time level.',
        bullets: [
          {
            label: 'Layer 1: Static Partition Pruning (`year=2026/month=12/`)',
            detail:
              'Directory layout skips entire folders at planning time. Danger: over-partitioning by high-cardinality keys (`user_id=`) creates millions of 10 KB "Small Files", killing S3 listing and Parquet metadata reads!',
          },
          {
            label: 'Layer 2: Parquet Row-Group Min/Max & Bloom Filters (`PushedFilters`)',
            detail:
              'If a Row Group footer says `amount: min=10, max=450` and your query asks `WHERE amount > 900`, Spark skips the ENTIRE 128 MB Row Group without decoding a single row! (Works best if data is **sorted** or **Z-ordered** on filter columns!).',
          },
          {
            label: 'Layer 3: Dynamic Partition Pruning (DPP, Spark 3.0+)',
            detail:
              'When joining a partitioned Fact table (`event_date`) against a filtered small Dim table (`WHERE quarter = "Q4"`), Spark injects the broadcasted Dim dates dynamically into the Fact `FileScan` to prune Fact partitions at runtime!',
          },
        ],
        callout: {
          type: 'performance',
          title: 'Why Z-Ordering / Liquid Clustering Beats Plain Sorting',
          body: 'Plain `sortBy("colA")` gives tight `[min, max]` ranges for `colA`, leaving `colB` scattered randomly across all files (`[0, 1M]` everywhere!). Space-filling **Z-Order curves** (in Delta Lake / Iceberg) interleave bits of `(colA, colB)` so BOTH columns stay tightly clustered inside adjacent Row Groups/Files!',
        },
      },
    ],
    codeExample: {
      title: 'Preventing Small Files & Maximizing Row-Group Data Skipping',
      subtitle: 'Writing compact sorted/clustered Parquet instead of millions of tiny files',
      badCode: {
        label: 'Anti-Pattern: Partitioning by High-Cardinality Column + Unsorted Writes',
        code: `# Partitioning by user_id or event_id creates 500,000 tiny directories!
# Listing S3 metadata takes longer than scanning the actual data!
df.write.partitionBy("user_id", "event_date").parquet("s3a://lake/bad_events/")`,
        whySlow:
          'Small-file explosion: Driver spends minutes listing S3 keys and opening millions of tiny Parquet footers, destroying vectorized throughput and blowing S3 API costs.',
      },
      goodCode: {
        label: 'Production Pattern: Coarse Partitioning + sortWithinPartitions / Z-Order',
        code: `# 1) Partition only on coarse low-cardinality keys (~1 GB+ per partition)
# 2) Sort within partitions on high-frequency filter keys so Parquet Min/Max tightly skips!
(
    df.repartition("event_date")  # Aligns 1 task per date partition (avoiding small files per task)
      .sortWithinPartitions("merchant_id", "amount")
      .write
      .option("compression", "zstd")
      .partitionBy("event_date")
      .mode("overwrite")
      .parquet("s3a://lake/events_optimized/")
)
# In Delta Lake: OPTIMIZE events ZORDER BY (merchant_id, customer_id)`,
        whyFast:
          'Produces healthy 128 MB–512 MB Parquet files with tight `[min, max]` Row Group bounds on `merchant_id` and `amount`, enabling massive `PushedFilters` skipping.',
      },
    },
    physicalPlan: {
      queryContext: 'Inspecting PartitionFilters, PushedFilters & ReadSchema in FileScan parquet',
      lines: [
        {
          indent: 0,
          operator: '*(1) Filter (isnotnull(amount#5) AND (amount#5 > 900.0))',
          annotation: 'Evaluated in Vectorized memory ONLY on surviving Row Groups',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- FileScan parquet [tx_id#1,amount#5,event_date#9]',
          annotation: 'ReadSchema pruned 48 unused columns before issuing HTTP Range GETs!',
          highlight: 'scan',
        },
        {
          indent: 2,
          operator: 'PartitionFilters: [isnotnull(event_date#9), (event_date#9 = 2026-12-01), dynamicpruningexpression(event_date#9 IN dynamicpruning#40)]',
          annotation: 'Static + Dynamic Partition Pruning skips 99% of date folders',
          highlight: 'broadcast',
        },
        {
          indent: 2,
          operator: 'PushedFilters: [IsNotNull(amount), GreaterThan(amount,900.0)]',
          annotation: 'Parquet Reader compares Row Group footer min/max & skips non-matching chunks!',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.parquet.filterPushdown',
        defaultVal: 'true',
        recommended: 'true',
        impact: 'Pushes filter predicates to Parquet Row Group & Page statistics.',
      },
      {
        key: 'spark.sql.parquet.enableVectorizedReader',
        defaultVal: 'true',
        recommended: 'true (auto-falls back for deeply nested structs/maps)',
        impact:
          'Reads batches of 4,096 columnar values directly into off-heap `ColumnarBatch` arrays instead of row-by-row.',
      },
      {
        key: 'spark.sql.optimizer.dynamicPartitionPruning.enabled',
        defaultVal: 'true',
        recommended: 'true',
        impact:
          'Prunes partitioned Fact scans dynamically using filtered dimension keys during Joins.',
      },
    ],
    quiz: [
      {
        id: 'q13-1',
        scenario:
          'Your 10 TB Parquet table has random unsorted rows across 5,000 files (`min=1, max=99999999` in every file’s footer). You run `WHERE customer_id = 42819`. How many Row Groups can Parquet Min/Max stats skip?',
        options: [
          '99.9% of Row Groups',
          'Almost 0% — because customer_id=42819 falls inside [1, 99999999] in every single Row Group!',
          '50% automatically via Bloom filters',
          'All files except 1',
        ],
        correctIndex: 1,
        explanation:
          'Parquet Min/Max skipping only works when values are clustered/sorted! If every Row Group spans `[1, 99999999]`, `min <= 42819 <= max` evaluates TRUE everywhere, forcing Spark to scan all 5,000 files (unless sorted, Z-ordered, or Parquet Bloom filters are explicitly enabled).',
      },
      {
        id: 'q13-2',
        scenario:
          'What is Dynamic Partition Pruning (DPP)?',
        options: [
          'Deleting empty partitions from S3 automatically',
          'Reusing broadcasted filter results from a small Dimension table inside a Join to skip scanning unmatched Partition folders of a large Fact table',
          'Coalescing partitions after a shuffle',
          'Compressing Parquet footers with Zstd',
        ],
        correctIndex: 1,
        explanation:
          'DPP avoids scanning irrelevant date/region folders in a huge Fact table when the filter lives on the Dimension table rather than directly on the Fact query.',
      },
    ],
  },
  {
    id: 'structured-streaming',
    number: 14,
    trackId: 'memory-io-streaming',
    simulatorId: 'structured-streaming',
    title: 'Structured Streaming: Micro-Batch, Watermarks & Stateful Eviction',
    shortTitle: 'Streaming & Watermarks',
    tagline:
      'Event-Time vs Processing-Time, Watermark bounds (`maxEventTime - delay`), RocksDB State Store eviction, and Output Modes.',
    difficulty: 'Staff / Production',
    readMinutes: 18,
    sparkVersions: 'Spark 3.x – 4.0',
    mentalModel:
      'Structured Streaming models an endless stream as an **unbounded append-only table** processed via deterministic micro-batches (or Continuous/Real-Time mode). Every stateful aggregation (`groupBy(window("event_time", ...))`, `dropDuplicates`) relies on a **Watermark** (`max_event_time - late_threshold`) to know when late events are dropped and old window buckets can safely be purged from State Store RAM/RocksDB!',
    scaleImpact:
      'Forgetting a Watermark on a stateful streaming aggregation leaks state memory indefinitely until every Executor crashes with OOM; picking the wrong Output Mode (`Append` vs `Update`) silently delays emissions or breaks sinks.',
    deepSections: [
      {
        title: '1. Micro-Batch Execution Loop & Exactly-Once Checkpointing',
        badge: 'Fault Tolerance',
        summary:
          'Every trigger (`processingTime="10 seconds"` or `availableNow=True`), Spark runs a small deterministic batch job.',
        bullets: [
          {
            label: 'Offset Log → Execution → State Store → Commit Log',
            detail:
              '1) Driver records exact Kafka offsets `[startOffset, endOffset]` to Checkpoint **Offset Log (WAL)** BEFORE executing. 2) Executors process batch, updating partitioned **State Store** (HDFSBackedStateStore or **RocksDB**). 3) Sink commits idempotently, and Driver writes **Commit Log**. On crash, Spark replays exact uncommitted offsets deterministically!',
          },
          {
            label: '`trigger(availableNow=True)` — Cost-Saving Incremental Batch',
            detail:
              'Processes all new files/Kafka messages accumulated since the last checkpoint in bounded micro-batches, then **shuts down the cluster**! Combines streaming state tracking with serverless batch costs.',
          },
        ],
      },
      {
        title: '2. Event Time vs Processing Time & Watermark Math',
        badge: 'Late Data Engine',
        summary:
          'Events from mobile devices or IoT sensors frequently arrive minutes or hours late and out-of-order.',
        bullets: [
          {
            label: 'Watermark Formula: `W = max(EventTime_seen) - DelayThreshold`',
            detail:
              'Spark tracks the global maximum `event_time` observed across Batch `N` and advances the Watermark for Batch `N+1`! Note: Watermark advances **strictly monotonically** based on `event_time` inside the data—NOT wall-clock time!',
          },
          {
            label: 'Two Critical Actions When Watermark Crosses Window End',
            detail:
              '1) **Drop Too-Late Events**: Any arriving record with `event_time < Watermark` is silently discarded (no longer updates old state). 2) **Evict & Finalize State**: Any window whose `window_end < Watermark` is purged from State Store memory forever—keeping State Store size O(active_window_duration) instead of infinite!',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'Append Mode Latency Surprise!',
          body: 'In **Update Mode**, Spark emits updated window totals immediately on every micro-batch as new events arrive. In **Append Mode** (required for Parquet/Delta file sinks!), Spark **HOLDS BACK** emitting a window’s output row until `Watermark > window_end`—meaning a 10-minute watermark delays your first output by 10+ minutes of event time!',
        },
      },
      {
        title: '3. RocksDB State Store & Stream-Stream Joins',
        badge: 'Production Scale',
        summary:
          'Default `HDFSBackedStateStoreProvider` holds ALL active state keys in Executor JVM Heap (`HashMap`), risking massive GC pauses above a few million keys.',
        bullets: [
          {
            label: 'RocksDBStateStoreProvider (Spark 3.2+)',
            detail:
              'Stores state off-heap in local native C++ RocksDB SSTables + incremental delta snapshots to S3/HDFS—scaling cleanly to hundreds of millions of active keys (`spark.sql.streaming.stateStore.providerClass`).',
          },
          {
            label: 'Stream-Stream Joins Require Double Watermarks',
            detail:
              'Joining `clicks` and `impressions` requires buffering unmatched events from BOTH sides in State Store! You MUST define `.withWatermark()` on BOTH streams AND a bounded time range condition (`click_ts BETWEEN imp_ts AND imp_ts + INTERVAL 15 MINUTES`) so Spark can evict unmatched state.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Production Stateful Streaming With Watermark & RocksDB State Store',
      subtitle: 'Handling late events cleanly while bounding Executor memory forever',
      badCode: {
        label: 'Anti-Pattern: Stateful Aggregation Without Watermark (Guaranteed State OOM)',
        code: `# NO withWatermark()! Every 5-minute window bucket since Day 1 stays
# pinned in Executor State Store memory FOREVER until cluster OOMs!
agg = (
    kafka_df.groupBy(F.window("event_time", "5 minutes"), "user_id")
            .count()
)
agg.writeStream.outputMode("update").format("delta").start("s3a://out/counts/")`,
        whySlow:
          'Without a watermark, Spark can never know if an event from 6 months ago might still arrive, so it retains 100% of historical window state keys indefinitely.',
      },
      goodCode: {
        label: 'Production Pattern: Bounded Watermark + RocksDB + Checkpointing',
        code: `from pyspark.sql import functions as F

spark.conf.set(
    "spark.sql.streaming.stateStore.providerClass",
    "org.apache.spark.sql.execution.streaming.state.RocksDBStateStoreProvider"
)
spark.conf.set("spark.sql.shuffle.partitions", "200")

windowed_counts = (
    kafka_df
    .withWatermark("event_time", "10 minutes")  # Bounds late data + enables state eviction!
    .groupBy(
        F.window("event_time", "5 minutes", "1 minute"),  # Sliding 5m window every 1m
        F.col("service_name")
    )
    .agg(F.count("*").alias("req_count"))
)

query = (
    windowed_counts.writeStream
    .outputMode("append")  # Emits finalized row once Watermark > window.end
    .option("checkpointLocation", "s3a://checkpoints/req_counts_v1/")
    .trigger(processingTime="30 seconds")
    .format("parquet")
    .start("s3a://lake/req_counts/")
)`,
        whyFast:
          'Watermark drops events older than `max(event_time) - 10m` and purges finalized windows from RocksDB off-heap state, giving bounded memory and exactly-once guarantees.',
      },
    },
    physicalPlan: {
      queryContext: 'Streaming StatefulOperator (`StateStoreSave` -> `StateStoreRestore`)',
      lines: [
        {
          indent: 0,
          operator: 'StateStoreSave [window#14, service_name#2], state info [checkpoint=..., ver=42]',
          annotation: 'Writes updated buckets & EVICTS windows where window.end < Watermark!',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: '+- *(2) HashAggregate(keys=[window#14, service_name#2], functions=[merge_count(...)])',
          annotation: 'Combines incoming micro-batch partial sums with existing state',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- StateStoreRestore [window#14, service_name#2]',
          annotation: 'Loads active state keys from RocksDB off-heap store for this partition',
          highlight: 'normal',
        },
        {
          indent: 3,
          operator: '+- Exchange hashpartitioning(window#14, service_name#2, 200)',
          annotation: 'Routes identical state keys consistently to the same Stateful partition!',
          highlight: 'shuffle',
        },
        {
          indent: 4,
          operator: '+- EventTimeWatermark event_time#1: TimestampType, delay = 10 minutes',
          annotation: 'Drops records with event_time < currentWatermark; updates max event time',
          highlight: 'skew',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.streaming.stateStore.providerClass',
        defaultVal: 'HDFSBackedStateStoreProvider',
        recommended: 'RocksDBStateStoreProvider (for >1M state keys)',
        impact:
          'Moves streaming state off JVM heap into native RocksDB, eliminating JVM GC pauses on huge stateful streams.',
      },
      {
        key: 'spark.sql.streaming.statefulOperator.checkCorrectness.enabled',
        defaultVal: 'true',
        recommended: 'true',
        impact:
          'Prevents invalid unsupported multi-stateful queries (e.g., chaining two stateful ops cleanly requires Spark 3.x watermark propagation).',
      },
      {
        key: 'spark.sql.shuffle.partitions',
        defaultVal: '200 (Cannot change across restarts from same checkpoint!)',
        recommended: 'Pick carefully before first deploy (remember: baked into State checkpoint!)',
        impact:
          'WARNING: Changing `shuffle.partitions` after a stateful stream starts breaks State Store partition mapping on restart from checkpoint!',
      },
    ],
    quiz: [
      {
        id: 'q14-1',
        scenario:
          'You deploy a streaming query with `.withWatermark("event_time", "10 minutes")` and `outputMode("append")` aggregating 5-minute windows `[10:00, 10:05)`. Events for `10:02` arrive, followed by `10:12` at wall clock `10:13`. Why hasn’t the `[10:00, 10:05)` window been written to Parquet yet?',
        options: [
          'Parquet doesn’t support Structured Streaming',
          'Watermark is `10:12 - 10m = 10:02`, which has NOT yet crossed `window.end (10:05)` — Append mode waits until `Watermark > 10:05` (an event >= 10:16 arrives)!',
          'RocksDB dropped the window',
          'You need `coalesce(1)` first',
        ],
        correctIndex: 1,
        explanation:
          'Append mode guarantees finalized immutable rows: it cannot emit `[10:00, 10:05)` until `Watermark = max(event_time) - 10m > 10:05`, meaning an event with timestamp > `10:15` must first arrive to advance the event-time watermark past `10:05`.',
      },
      {
        id: 'q14-2',
        scenario:
          'Your stateful stream has been running in production for 3 weeks with a checkpoint on S3. You notice partitions are small and try changing `spark.sql.shuffle.partitions` from `200` to `50` and restarting from the same checkpoint. What happens?',
        options: [
          'AQE smoothly shrinks state to 50 partitions',
          'Spark throws an IllegalStateException / fails because State Store directories are keyed strictly by partition count (0..199) in the existing checkpoint!',
          'Spark doubles throughput immediately',
          'Old keys are silently duplicated 4 times',
        ],
        correctIndex: 1,
        explanation:
          'Stateful streaming queries hash keys across the exact number of State Store partitions recorded in checkpoint metadata; changing `spark.sql.shuffle.partitions` invalidates state partition mapping on checkpoint recovery.',
      },
    ],
  },
];
