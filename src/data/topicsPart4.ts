import { Topic } from '../types/curriculum';

export const TOPICS_PART_4: Topic[] = [
  {
    id: 'window-frames',
    number: 19,
    trackId: 'vectorization-lakehouse',
    simulatorId: 'window-frames',
    title: 'Window Functions: Exchange, Sort, ROWS vs RANGE & SinglePartition',
    shortTitle: 'Window Functions',
    tagline:
      'Why Window.orderBy() without partitionBy() collapses your cluster to 1 task, and the subtle ROWS vs RANGE tie bug.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Unlike `groupBy()` (which squashes 100 transactions for a user into 1 summary row), a Window function keeps all 100 rows and lets each row peek at its neighbors (e.g., "my balance so far" or "my rank within my city"). Just don’t ask for "rank across the entire planet" without `partitionBy()`, or one worker has to sort the whole planet alone!',
    mentalModel:
      'Every `Window.partitionBy(p).orderBy(o)` triggers `Exchange hashpartitioning(p)` + `Sort(p, o)` + `WindowExec`. Omitting `partitionBy()` forces `Exchange SinglePartition` onto ONE task! And `rangeBetween` groups rows by **value offset** (merging ties), whereas `rowsBetween` counts **physical row offsets**.',
    scaleImpact:
      'Knowing `WindowExec` frame boundaries prevents silent financial bugs on tied timestamps and stops `SinglePartition` OOM crashes.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): `groupBy()` vs `Window` + `row_number` vs `rank` vs `dense_rank`',
        level: 'zero',
        badge: 'Analytical Basics',
        summary:
          'Windows compute aggregations across related rows WITHOUT collapsing rows down.',
        bullets: [
          {
            label: 'Ranking Functions on Ties (`[100, 100, 80]`)',
            detail:
              '`row_number()` -> `[1, 2, 3]` (unique), `rank()` -> `[1, 1, 3]` (leaves gaps), `dense_rank()` -> `[1, 1, 2]` (no gaps). Use `row_number() == 1` for latest-record deduplication!',
          },
          {
            label: 'Distribution & Value Functions (`lag`, `lead`, `cume_dist`, `percent_rank`)',
            detail:
              'Compare a user’s current session timestamp against their previous/next session (`F.lag("ts", 1).over(w)` / `F.lead(...)`), compute percentile ranks (`percent_rank()`), or measure cumulative distribution within each group (`cume_dist()`) without self-joins!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Always Provide `partitionBy()` + Tie-Breaker in `orderBy()`',
        level: 'practitioner',
        badge: 'Safe Production Pattern',
        summary:
          'Two subtle bugs break production Window queries repeatedly:',
        bullets: [
          {
            label: 'Never Omit `partitionBy()` on Large Tables',
            detail:
              'Writing `Window.orderBy("ts")` without `partitionBy` triggers `Exchange SinglePartition`—pulling 100% of data onto 1 single task on 1 Executor!',
          },
          {
            label: 'Non-Deterministic Tie-Breaking in Deduplication',
            detail:
              'If two events share the exact same `updated_at`, `Window.partitionBy("id").orderBy(F.desc("updated_at"))` picks a random winner across runs unless you add a deterministic tie-breaker like `.orderBy(F.desc("updated_at"), F.desc("tx_id"))`!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Default `RANGE` Frame Surprise & `WindowExec` Buffering',
        level: 'internals',
        badge: 'Frame Semantics',
        summary:
          'Why `F.sum("amt").over(Window.partitionBy("u").orderBy("ts"))` surprises engineers on duplicate timestamps.',
        bullets: [
          {
            label: 'Default Frame = `RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW`',
            detail:
              'When `.orderBy()` is set without `.rowsBetween()`, Spark uses `RANGE`! Duplicate `ts` values are treated as peer values and BOTH receive the combined sum of tied rows. Use `.rowsBetween(Window.unboundedPreceding, Window.currentRow)` for strict row-by-row running totals!',
          },
          {
            label: '`rangeBetween(-3600, 0)` (Value-Range Sliding Window)',
            detail:
              'Cast timestamp to Unix seconds (`col("ts").cast("long")`) and use `rangeBetween(-3600, 0)` for true 1-hour sliding windows even when events arrive at irregular gaps!',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Multiple Window Specs = Multiple Shuffles!',
          body: 'Using 3 different `partitionBy` keys in 1 `.select()` forces Spark to run 3 separate `Exchange` + `Sort` stages! Group identical `partitionBy` specs together whenever possible.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Top-K `Filter` Pushdown & Unbounded Frame Spill',
        level: 'principal',
        badge: 'Engine Optimizations',
        summary:
          'How Catalyst optimizes `row_number() <= K` and manages `WindowExec` memory.',
        bullets: [
          {
            label: 'Top-N Optimization (`WindowTopN` / `TakeOrderedAndProject`)',
            detail:
              'When you write `.withColumn("rn", row_number().over(w)).filter("rn <= 3")`, Spark’s optimizer pushes `rn <= 3` into a map-side local Top-3 priority heap BEFORE the Exchange—shrinking network traffic from billions of rows to at most `3 * num_mappers` per key!',
          },
          {
            label: '`ExternalAppendOnlyUnsafeRowArray` Spill Buffer',
            detail:
              'Unbounded frames (`unboundedFollowing`) or wide `RANGE` buckets buffer rows in memory up to `windowExec.buffer.in.memory.threshold` (4096 rows) before spilling to local SSD.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Safe Running Totals, Sliding Value Ranges & Fast Deduplication',
      subtitle: 'Distinguishing ROWS vs RANGE on ties and sharing Window specs to prevent extra shuffles',
      badCode: {
        label: 'Anti-Pattern: Global Window Without partitionBy + Implicit RANGE Tie Bug',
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
        impact: 'Max rows buffered in memory inside WindowExec before spilling to disk.',
      },
      {
        key: 'spark.sql.execution.topKSortFallbackThreshold',
        defaultVal: '4096',
        recommended: 'Default (tune on massive top-K window pushes)',
        impact: 'Controls Top-K sort heap vs full sort fallback threshold.',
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
        scenario: 'In Spark UI Physical Plan, you spot `Exchange SinglePartition` immediately below `Window`. What caused it?',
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
    number: 20,
    trackId: 'vectorization-lakehouse',
    simulatorId: 'parquet-pruning',
    title: 'File Formats & Encryption Internals: Parquet, ORC, Avro, KMS & Binary Pruning',
    shortTitle: 'File Formats & Encryption',
    tagline:
      'Complete byte-level architecture of Parquet, ORC, Avro, and CSV/JSON, exact production use cases, how Spark reads/decodes bytes into Tungsten off-heap batches, and Parquet Modular Encryption (KMS Envelope + AES-GCM + AAD).',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 24,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Reading a CSV to get 2 columns is like reading an entire 1,000-page book cover-to-cover. **Parquet** adds a table of contents at the very back (`Footer` + `Min/Max`), **ORC** adds mini indexes every 10,000 rows, **Avro** stamps checkpoint bookmarks every block so streaming writers stay fast, and **Parquet Modular Encryption (`PARE`)** locks individual sensitive columns (like `ssn`) in hardware safes while letting analysts read unlocked columns (`country`)!',
    mentalModel:
      'Spark seeks to **EOF - 8 bytes** on Parquet (`PAR1`/`PARE`) to inspect Footer metadata FIRST, eliminates non-matching folders & RowGroups via `[min, max]` and Bloom filters, unwraps cached `DEK` keys via KMS (`AES-GCM`), decompresses via `Zstd`/`Snappy`, and decodes Dremel `(R, D)` levels straight into Off-Heap 4,096-row `ColumnarBatch` vectors.',
    scaleImpact:
      'Choosing the right storage format + columnar Zstd + RowGroup sorting + column encryption routinely slashes S3 I/O from `10 TB` to `< 50 GB` while keeping zero unencrypted PII bytes on disk or JVM Heap.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Parquet vs ORC vs Avro vs CSV/JSON — Format Architectures & Use Cases',
        level: 'zero',
        badge: 'Format Comparison',
        summary:
          'Choosing a file format defines how bytes sit on disk, whether Spark can skip unopened columns, and whether compression chunks split cleanly across cluster workers.',
        bullets: [
          {
            label: '1) Apache Parquet (`.parquet`) — Hybrid Columnar (Best Overall Analytics & Data Lakes)',
            detail:
              'Groups rows into **~128 MB Row Groups**, each storing contiguous **Column Chunks** compressed into **Pages** (`Dictionary` + `Data`). Header & Footer both end in 4 magic bytes `PAR1`. Use for Delta/Iceberg lakes, Spark/Trino/DuckDB OLAP scans, and nested Struct/Array pruning.',
          },
          {
            label: '2) Apache ORC (`.orc`) — Stripe Columnar (Best for Hive & Maximum String Compression)',
            detail:
              'Organizes data into **64–256 MB Stripes**, embedding lightweight **10,000-row Index Strides** (`min/max` + Bloom filters), RLE v2 integer bit-packing, and high Zlib/Zstd ratios. Ideal for Hive ACID legacy warehouses and wide repetitive string tables.',
          },
          {
            label: '3) Apache Avro (`.avro`) — Splittable Binary Row Format (Best for Kafka & Schema Evolution)',
            detail:
              'Writes row-by-row compact binary records prefixed by a header JSON Schema and split cleanly across cluster tasks using a **16-byte `SyncMarker`**. Ideal for high-speed streaming append ingestion & strict Schema Registry forward/backward evolution — slow for reading 2 out of 100 columns.',
          },
          {
            label: '4) CSV / JSON Lines (`.csv`, `.json`) — Row-Based UTF-8 Text (Ingestion Landing Only)',
            detail:
              'Must parse every delimiter & quote character on CPU with ZERO column statistics (`inferSchema=True` scans files twice!). Never leave terabytes in raw CSV/JSON; `.csv.gz` disables Spark splitting and traps entire files on 1 single core!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Partitioning Hygiene, Compaction & Codecs (`Zstd` vs `Snappy` vs `Gzip`)',
        level: 'practitioner',
        badge: 'Data Lake Hygiene',
        summary:
          'Format efficiency collapses if partitioned wrong or compressed with unsplittable codecs.',
        bullets: [
          {
            label: 'Target `128 MB – 512 MB` Files & Low-Cardinality Partition Folders',
            detail:
              'Partition cleanly on coarse keys (`event_date`, `region`) and sort within files (`sortWithinPartitions("merchant_id")`) so each RowGroup traps tight `[min, max]` bounds. Never `partitionBy("user_id")`!',
          },
          {
            label: 'Codec Rules: `Zstd` (Default Lake), `Snappy` (Ultra-Low CPU), Avoid `.gz` Text',
            detail:
              'Inside Parquet/ORC, each **Page** is compressed individually (`Snappy` or `Zstd` level 3–6), so files remain 100% splittable across RowGroups! Outside Parquet (raw `.csv.gz` / `.json.gz`), Gzip streams CANNOT split — 1 task suffers reading the entire file!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Inside Parquet Binary Layout, Dremel `(R, D)` Levels & How Spark Reads Files',
        level: 'internals',
        badge: 'Binary Seek & Vectorization',
        summary:
          'Here is exact byte-level execution from S3 object open to Tungsten Off-Heap registers:',
        bullets: [
          {
            label: 'Step 1 — Driver Split Planning & EOF `-8 Byte` Reverse Seek',
            detail:
              'Driver slices paths into `128 MB` `FilePartition` splits. Executor opens file stream, seeks straight to `EOF - 8` (`4-byte Footer Length + PAR1`), parses `FileMetaData` Thrift struct FIRST before touching 1 row byte!',
          },
          {
            label: 'Step 2 — Skip Whole Row Groups & Decode Nulls Without Object Overhead',
            detail:
              'Before reading rows, Spark checks each Row Group’s **`[min, max]` summary** and optional **Bloom Filter**. If you filter `amount > 900` and a Row Group’s `max(amount)` is `450`, Spark skips the entire 128 MB chunk! For surviving chunks, Spark stores `null`s and nested lists using compact **Repetition (`R`) and Definition (`D`) bit-numbers** — avoiding heavy Java null-wrapper objects.',
          },
          {
            label: 'Step 3 — Decode Batches of 4,096 Rows Straight Into Off-Heap RAM',
            detail:
              '`VectorizedParquetRecordReader` issues combined byte-range fetches ONLY for columns in your `.select()` and decodes repeating values straight into reusable 4,096-row off-heap arrays (`ColumnarBatch`), keeping JVM Garbage Collection near `0%`!',
          },
        ],
        callout: {
          type: 'performance',
          title: 'Why Z-Ordering / Liquid Clustering Multiplies File Skipping',
          body: 'Plain `sort("colA")` leaves `colB` scattered randomly across all RowGroups (`min=1, max=999999`). Space-filling **Z-Order curves** interleave bits of `(colA, colB)` so BOTH columns skip 90%+ RowGroups cleanly!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): How Encryption & Decryption Work (`SSE-KMS` vs `Parquet Modular Encryption PARE`)',
        level: 'principal',
        badge: 'Security & Cryptography',
        summary:
          'Two fundamentally different encryption architectures exist in production Spark lakes — understanding their byte boundaries protects PII without killing KMS or cluster speed.',
        bullets: [
          {
            label: 'Mode A: Cloud Storage Encryption (`SSE-S3` / `SSE-KMS`) — Whole-File Blob Security',
            detail:
              'Cloud storage encrypts the entire `.parquet` file at rest using one key. When Spark reads via `S3AFileSystem`, AWS/Azure decrypts the entire HTTP stream transparently before Executor parses Parquet. **Limitation:** Anyone with S3 bucket + KMS read access can read EVERY column (`ssn`, `salary`, `country`)!',
          },
          {
            label: 'Mode B: Parquet Modular Encryption (`PME` / `PARE`) — Lock Individual Sensitive Columns',
            detail:
              'Normal S3 encryption locks the whole file with one key — so if an analyst can open the file for `country`, they can read `ssn` too! **Parquet Modular Encryption** flips the file signature from `PAR1` to **`PARE`** and locks individual columns inside the file (`ssn` gets `Key_PII`, `amount` gets `Key_Finance`). Analysts without `Key_PII` still run fast queries on `country` while `ssn` bytes and min/max stats stay completely unreadable!',
          },
          {
            label: 'How Envelope Key Caching Works Without Flooding Your KMS Server',
            detail:
              'If 100,000 Executor tasks called AWS KMS for every page, KMS would crash from rate limits! Instead, KMS only unwraps a small **Data Key (`DEK`)** once per Executor and caches it briefly (`parquet.encryption.cache.lifetime.seconds`). CPUs then decrypt pages in RAM at wire speed via hardware **AES-NI**, while checking a 16-byte tamper seal (**`AAD` tag**) on every page so corrupted/modified bytes fail immediately!',
          },
        ],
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
    df.repartition("event_date")
      .sortWithinPartitions("merchant_id", "amount")
      .write
      .option("compression", "zstd")
      .partitionBy("event_date")
      .mode("overwrite")
      .parquet("s3a://lake/events_optimized/")
)`,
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
        impact: 'Reads batches of 4,096 columnar values directly into off-heap `ColumnarBatch` arrays.',
      },
      {
        key: 'spark.sql.optimizer.dynamicPartitionPruning.enabled',
        defaultVal: 'true',
        recommended: 'true',
        impact: 'Prunes partitioned Fact scans dynamically using filtered dimension keys during Joins.',
      },
      {
        key: 'parquet.encryption.column.keys / footer.key',
        defaultVal: 'unset (plaintext)',
        recommended: 'Set per-column KMS keys + DEK cache for PII columns',
        impact: 'Enables Apache Parquet Modular AES-GCM Encryption (`PARE` header) without blocking non-PII analytics.',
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
          'Parquet Min/Max skipping only works when values are clustered/sorted! If every Row Group spans `[1, 99999999]`, `min <= 42819 <= max` evaluates TRUE everywhere, forcing Spark to scan all 5,000 files.',
      },
      {
        id: 'q13-2',
        scenario: 'What is Dynamic Partition Pruning (DPP)?',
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
    id: 'lakehouse-acid',
    number: 21,
    trackId: 'vectorization-lakehouse',
    simulatorId: 'lakehouse-acid',
    title: 'Lakehouse ACID Internals: _delta_log MVCC, MERGE INTO & Liquid Clustering',
    shortTitle: 'Lakehouse ACID & MERGE',
    tagline:
      'How Delta Lake & Apache Iceberg achieve atomic ACID transactions, Time Travel, zero-list metadata, and Deletion Vectors on immutable S3/ADLS.',
    difficulty: 'Principal / 40-Yr Master',
    experienceBand: 'Level 1 → Year 40',
    readMinutes: 16,
    sparkVersions: 'Spark 3.x + Delta / Iceberg',
    zeroAnalogy:
      'Raw Parquet on S3 is like erasing and rewriting pages of a live book while readers are reading—if power fails halfway, readers see half-written garbage! A Lakehouse (`_delta_log`) never erases active pages: writers write new pages cleanly, then atomically publish a numbered table-of-contents entry (`000003.json`: "remove file A, add file B") so readers NEVER see partial commits!',
    mentalModel:
      'Cloud object stores (S3/GCS) cannot update Parquet files in place. Delta Lake & Iceberg implement **MVCC (Snapshot Isolation)** by keeping Parquet files immutable and recording atomic `add` / `remove` file actions in an ordered transaction log (`_delta_log/00000N.json` + periodic Parquet checkpoints).',
    scaleImpact:
      'Eliminates corrupted half-written `overwrite` failures, replaces costly S3 `LIST` scans with sub-second log reads, enables `MERGE INTO` CDC upserts, and unlocks instant Time Travel rollback.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Why Raw `.mode("overwrite")` Parquet Breaks in Production',
        level: 'zero',
        badge: 'Why Lakehouse Exists',
        summary:
          'If a 45-minute Spark job writes to raw Parquet with `.mode("overwrite")` and crashes at minute 40, your production table is wiped or left half-written!',
        bullets: [
          {
            label: 'Atomic Commits (All-or-Nothing)',
            detail:
              'With Delta / Iceberg (`format("delta")` / `format("iceberg")`), readers continue seeing Version 4 cleanly while Version 5 builds—only flipping atomically once every partition finishes!',
          },
          {
            label: 'Time Travel (`versionAsOf`) & Instant Rollback',
            detail:
              'Because old Parquet files aren’t immediately deleted, querying `spark.read.option("versionAsOf", 4)` or running `RESTORE TABLE t TO VERSION AS OF 4` instantly recovers accidental bad deletes!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): `MERGE INTO` Upserts, `OPTIMIZE` & `VACUUM`',
        level: 'practitioner',
        badge: 'Lakehouse Operations',
        summary:
          'Streaming CDC pipelines rely on `MERGE INTO` to update/insert/delete rows cleanly without rewriting the whole terabyte table.',
        bullets: [
          {
            label: 'Prune `MERGE INTO` Search Scope With Partition Filters!',
            detail:
              'Writing `MERGE INTO target t USING updates s ON t.id = s.id` scans ALL of `target`! Adding `AND t.event_date >= current_date() - 7` prunes 99% of untouched historical Parquet files!',
          },
          {
            label: '`OPTIMIZE` (`ZORDER BY`) + `VACUUM` + `DESCRIBE HISTORY`',
            detail:
              'Frequent micro-batches create small files; `OPTIMIZE tbl ZORDER BY (customer_id)` compacts files and co-locates hot filter columns. Run `DESCRIBE HISTORY tbl` to inspect versions (`versionAsOf` / `timestampAsOf`) and `VACUUM tbl RETAIN 168 HOURS` to remove old orphaned Parquet files safely.',
          },
          {
            label: 'Delta Python `DeltaTable.forPath()` + Schema Evolution (`mergeSchema`) + Auto Loader & DLT',
            detail:
              'Programmatically update/delete via `DeltaTable.forPath(spark, path).update(condition, set)` or `.merge()`. Opt-in additive columns safely with `.option("mergeSchema", "true")`, ingest cloud landing zones incrementally via Databricks **Auto Loader (`cloudFiles`)**, or declare managed tables cleanly using **Delta Live Tables (DLT)**.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `_delta_log` Transaction Log, Checkpoints & 2-Pass `MERGE`',
        level: 'internals',
        badge: 'MVCC Mechanics',
        summary:
          'Inside `_delta_log/`: sequential JSON files (`000000.json`, `000001.json`) store `add`, `remove`, `metaData`, and `protocol` actions.',
        bullets: [
          {
            label: 'Log Checkpoint Every 10 Commits (000010.checkpoint.parquet)',
            detail:
              'Instead of replaying 50,000 JSON files, Spark reads the latest Parquet checkpoint file (`000010.checkpoint.parquet`) + tiny trailing JSONs in milliseconds—AND extracts per-file `min/max` stats directly from that single checkpoint without touching data files!',
          },
          {
            label: 'How `MERGE INTO` Executes Under the Hood (Copy-on-Write)',
            detail:
              '1) Pass 1 (Inner/Right Join): Scans ONLY file candidates matching `ON` predicates to find which target files contain touched keys. 2) Pass 2 (Outer Join + Write): Reads ONLY those touched files, applies `UPDATE/DELETE/INSERT`, writes new files, and commits `remove(old) + add(new)` atomically!',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Never Run `VACUUM RETAIN 0 HOURS` on Live Concurrent Readers!',
          body: 'Deleting unreferenced files immediately (`0 hours`) breaks active long-running queries reading the previous snapshot and destroys Time Travel recovery!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Deletion Vectors (MoR), Optimistic Concurrency & Liquid Clustering',
        level: 'principal',
        badge: 'Modern Lakehouse Physics',
        summary:
          'Rewriting an entire 1 GB Parquet file just to delete 1 single row (Copy-on-Write amplification) kills CDC latency. Modern engines fix this!',
        bullets: [
          {
            label: 'Deletion Vectors (Merge-on-Read)',
            detail:
              'Instead of rewriting the 1 GB Parquet file for 5 deleted/updated rows, Delta/Iceberg writes a tiny Roaring Bitmap sidecar file marking row positions `[42, 918]` as deleted, deferring full physical compaction to asynchronous `OPTIMIZE`!',
          },
          {
            label: 'Optimistic Concurrency Control (OCC) & Row-Level Conflict Resolution',
            detail:
              'Two concurrent writers commit Version `N+1` optimistically via object-store conditional `PutIfAbsent` (`_delta_log/0000N+1.json`). If Writer B loses the race, Delta checks whether Writer A touched disjoint partitions (`FileRead` predicates vs `FileAdded`)—auto-retrying safely without user errors!',
          },
          {
            label: 'Liquid Clustering Replaces Rigid `partitionBy` + `ZORDER`',
            detail:
              'Physical Hive directory partitioning locks layout forever (`year/month`). Liquid Clustering (`CLUSTER BY (merchant_id, event_date)`) uses incremental Hilbert space-filling curves dynamically without rigid directory splits or full-table rewrites when query keys evolve!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Partition-Pruned `MERGE INTO` Upserts & Snapshot Time Travel',
      subtitle: 'Avoiding full-table scans during CDC upserts on petabyte Lakehouse tables',
      badCode: {
        label: 'Anti-Pattern: Unbounded MERGE Scans Entire 5-Year Table + Raw Overwrite',
        code: `-- Scans ALL historical Parquet files just to update today's 10,000 rows!
MERGE INTO lake.orders t
USING staging_updates s
ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *`,
        whySlow:
          'Without a partition/clustering range predicate inside the `ON` clause, Spark cannot prune untouched historical files in Pass 1.',
      },
      goodCode: {
        label: 'Production Pattern: Bounded MERGE + Deletion Vectors + Time Travel Audit',
        code: `-- 1) Prune Pass 1 scan down to last 7 days using target partition/cluster predicate:
MERGE INTO lake.orders t
USING staging_updates s
ON t.order_id = s.order_id
   AND t.order_date >= date_sub(current_date(), 7)
WHEN MATCHED AND s.op = 'DELETE' THEN DELETE
WHEN MATCHED THEN UPDATE SET t.status = s.status, t.amount = s.amount
WHEN NOT MATCHED THEN INSERT *

-- 2) PySpark Time Travel inspection before/after commit:
prev = spark.read.format("delta").option("versionAsOf", 12).table("lake.orders")`,
        whyFast:
          'Prunes 99% of untouched historical Parquet files via `_delta_log` min/max stats, applies atomic MVCC commit, and preserves full rollback history.',
      },
    },
    physicalPlan: {
      queryContext: 'Two-Pass Delta MERGE INTO with File Pruning via _delta_log Metadata',
      lines: [
        {
          indent: 0,
          operator: 'Execute MergeIntoCommand (MVCC Commit -> _delta_log/000013.json)',
          annotation: 'Atomically records remove(touched_files) + add(new_files) via OCC',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: ':- Pass 1: BroadcastHashJoin (Identify touched target files only)',
          annotation: 'Uses _delta_log checkpoint min/max stats to skip 99% of target files!',
          highlight: 'scan',
        },
        {
          indent: 1,
          operator: '+- Pass 2: SortMergeJoin (FullOuter on touched target files + updates)',
          annotation: 'Rewrites ONLY touched files (or emits Roaring Bitmap Deletion Vector!)',
          highlight: 'shuffle',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.databricks.delta.optimizeWrite.enabled / autoCompact',
        defaultVal: 'false (OSS configurable)',
        recommended: 'true (reduces small-file explosion automatically)',
        impact: 'Coalesces small executor output partitions before committing to `_delta_log`.',
      },
      {
        key: 'delta.enableDeletionVectors',
        defaultVal: 'false (Delta 2.3+ / 3.0)',
        recommended: 'true (for frequent DELETE/MERGE CDC tables)',
        impact: 'Writes tiny bitmap sidecars instead of rewriting entire multi-hundred-MB Parquet files on updates.',
      },
    ],
    quiz: [
      {
        id: 'q19-1',
        scenario:
          'You run `MERGE INTO target USING updates ON target.id = updates.id` on a 50 TB Delta table partitioned by `date`. `updates` only touches dates from yesterday. Why does Pass 1 still read 50 TB?',
        options: [
          'Delta Lake ignores `date` partitions',
          'The `ON` clause had no `target.date` bound, so Spark cannot guarantee `updates.id` doesn’t exist in 2021 files unless it scans all files (or Z-Order/Liquid stats show disjoint min/max)',
          'MERGE runs on the Driver',
          'You forgot VACUUM',
        ],
        correctIndex: 1,
        explanation:
          'Adding explicit partition/clustering range predicates (`AND target.date >= date_sub(current_date(), 2)`) lets Spark prune 99% of historical files cleanly before matching `id`.',
      },
      {
        id: 'q19-2',
        scenario:
          'How do Delta Lake and Iceberg avoid listing 100,000 files on S3 during query planning?',
        options: [
          'They store the entire dataset inside Driver RAM',
          'They read active file lists and per-file min/max column statistics directly from compact transaction log checkpoints (`_delta_log/*.checkpoint.parquet`) instead of running slow S3 LIST calls',
          'They convert Parquet to CSV',
          'They disable Catalyst',
        ],
        correctIndex: 1,
        explanation:
          'The centralized transaction log holds the authoritative list of active files plus their min/max stats, skipping S3 object-listing APIs completely.',
      },
    ],
  },
  {
    id: 'structured-streaming',
    number: 22,
    trackId: 'streaming-forensics',
    simulatorId: 'structured-streaming',
    title: 'Structured Streaming: Micro-Batch WAL, Watermarks & RocksDB State',
    shortTitle: 'Streaming & Watermarks',
    tagline:
      'Event-Time vs Processing-Time, Watermark bounds (`maxEventTime - delay`), RocksDB State Store eviction, and Output Modes.',
    difficulty: 'Principal / 40-Yr Master',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 18,
    sparkVersions: 'Spark 3.x – 4.0',
    zeroAnalogy:
      'Think of counting votes arriving by mail for each 5-minute interval: some letters get delayed in the post office (Late Events). A Watermark ("10 minutes") tells the counter: "Wait until the latest letter I’ve seen is 10 minutes past a voting window—then close that box forever, lock the total, and throw away the temporary scratchpad!"',
    mentalModel:
      'Structured Streaming models an endless stream as an **unbounded append-only table** processed via deterministic micro-batches. Stateful operations rely on a **Watermark** (`max_event_time - delay`) to drop too-late records and evict old window state from RocksDB/RAM!',
    scaleImpact:
      'Forgetting a Watermark on a stateful streaming aggregation leaks state memory indefinitely until every Executor crashes with OOM; picking the wrong Output Mode silently delays emissions or breaks sinks.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Batch vs Streaming & Event Time vs Processing Time',
        level: 'zero',
        badge: 'Streaming Basics',
        summary:
          'Instead of rewriting a second codebase for streaming, PySpark uses the exact same `df.filter().groupBy()` DataFrame API—just swapping `spark.read` → `spark.readStream` and `.write` → `.writeStream`!',
        bullets: [
          {
            label: 'Processing Time vs Event Time',
            detail:
              '**Event Time** is when a user clicked inside their phone app (`10:02`). **Processing Time** is when your Kafka consumer actually received it (`10:15` after tunnel offline sync). Always group windows by Event Time!',
          },
          {
            label: 'Kafka Ingestion (`from_json`, Multi-Topic & SSL/SASL) + Triggers (`availableNow`, `processingTime`)',
            detail:
              'Read multiple Kafka topics via `.option("subscribe", "t1,t2").option("startingOffsets", "latest")` (add `kafka.security.protocol` / SASL/SSL in prod), then cast binary Kafka values with `F.from_json(F.col("value").cast("string"), schema)`. Control micro-batch latency via `.trigger(processingTime="10 seconds")`, experimental `.trigger(continuous="1 second")`, or incremental batch-priced `.trigger(availableNow=True)`!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Output Modes (`Append`, `Update`, `Complete`) & Checkpoints',
        level: 'practitioner',
        badge: 'Sink Semantics',
        summary:
          'Every `.writeStream` MUST specify `.option("checkpointLocation", "s3a://...")` so Spark never loses or duplicates Kafka offsets across restarts.',
        bullets: [
          {
            label: '`Append` vs `Update` vs `Complete` + `foreachBatch` Delta Upserts',
            detail:
              '**Update** emits changed rows immediately every micro-batch. **Append** (required for raw Parquet file sinks!) holds windowed rows back until the Watermark crosses `window.end`. Need streaming CDC upserts into Delta? Use **`.foreachBatch(upsert_to_delta)`** with `MERGE INTO` and idempotency (`batchId` / key dedup)!',
          },
          {
            label: 'Stream-Static Broadcast Joins & Receiver WAL History (`DStreams`)',
            detail:
              'Joining a live Kafka stream with a small static Delta dimension table triggers a **Stream-Static Join** (broadcasts the static side cleanly with ZERO stream state accumulation!). Notice legacy RDD `DStreams` required reliable vs unreliable **Receivers** with `WriteAheadLog` enabled—**Structured Streaming** replaces receivers cleanly using replayable Kafka/cloud checkpoints.',
          },
          {
            label: 'Cannot Change `shuffle.partitions` Across Checkpoint Restarts!',
            detail:
              'State Store directories inside your checkpoint are strictly keyed by partition ID (`0..199`). Changing `spark.sql.shuffle.partitions` after launch crashes recovery!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Watermark Advancement & WAL Fault-Tolerance Protocol',
        level: 'internals',
        badge: 'Late Data Engine',
        summary:
          'Every micro-batch follows a strict Write-Ahead Log (WAL) lifecycle for end-to-end **Exactly-Once** guarantees.',
        bullets: [
          {
            label: 'Offset Log → State Store → Sink → Commit Log',
            detail:
              'Driver commits exact Kafka offset ranges to `checkpoint/offsets/N` BEFORE running tasks. If Executors crash mid-batch, replay restores the exact pre-batch State Store snapshot + identical input offsets!',
          },
          {
            label: 'Watermark Math (`W = max(EventTime_seen) - DelayThreshold`)',
            detail:
              'Watermark moves strictly monotonically driven by **event timestamps inside your data**, NOT wall-clock time! Events older than `W` are dropped; state windows with `window.end < W` are evicted.',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'Append Mode Latency Surprise!',
          body: 'With a 10-minute watermark and `outputMode("append")`, a `[10:00, 10:05)` window will NOT be written to Parquet until an event with `event_time > 10:15` arrives to push the Watermark past `10:05`!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `RocksDBStateStoreProvider` & Stream-Stream Watermarks',
        level: 'principal',
        badge: 'Scale State Engine',
        summary:
          'Default `HDFSBackedStateStoreProvider` pins all active state keys inside Executor JVM Heap (`HashMap`), triggering multi-second GC pauses above ~1–5M keys.',
        bullets: [
          {
            label: 'RocksDB Off-Heap State Store (`changelogCheckpointing`)',
            detail:
              'Stores state keys in native C++ RocksDB SSTables + incremental changelog uploads to S3 (`spark.sql.streaming.stateStore.rocksdb.changelogCheckpointing.enabled=true`), scaling to 100M+ keys with zero JVM GC impact!',
          },
          {
            label: 'Stream-Stream Join Double-Watermark Requirement',
            detail:
              'Joining two streams buffers unmatched rows from BOTH streams inside State Store. You MUST set `.withWatermark()` on BOTH inputs AND a bounded range predicate (`click_ts BETWEEN imp_ts AND imp_ts + INTERVAL 15 MINUTES`) so RocksDB can evict old unmatched keys!',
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
    .withWatermark("event_time", "10 minutes")
    .groupBy(
        F.window("event_time", "5 minutes", "1 minute"),
        F.col("service_name")
    )
    .agg(F.count("*").alias("req_count"))
)

query = (
    windowed_counts.writeStream
    .outputMode("append")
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
        impact: 'Moves streaming state off JVM heap into native RocksDB, eliminating JVM GC pauses.',
      },
      {
        key: 'spark.sql.shuffle.partitions',
        defaultVal: '200 (Cannot change across restarts from same checkpoint!)',
        recommended: 'Pick carefully before first deploy',
        impact: 'WARNING: Changing `shuffle.partitions` after a stateful stream starts breaks State Store checkpoint recovery!',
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
          'Append mode guarantees finalized immutable rows: it cannot emit `[10:00, 10:05)` until `Watermark = max(event_time) - 10m > 10:05`.',
      },
      {
        id: 'q14-2',
        scenario:
          'Your stateful stream has been running in production for 3 weeks with a checkpoint on S3. You try changing `spark.sql.shuffle.partitions` from `200` to `50` and restarting from the same checkpoint. What happens?',
        options: [
          'AQE smoothly shrinks state to 50 partitions',
          'Spark throws an IllegalStateException / fails because State Store directories are keyed strictly by partition count (0..199) in the existing checkpoint!',
          'Spark doubles throughput immediately',
          'Old keys are silently duplicated 4 times',
        ],
        correctIndex: 1,
        explanation:
          'Stateful streaming queries hash keys across the exact number of State Store partitions recorded in checkpoint metadata; changing `shuffle.partitions` invalidates state partition mapping.',
      },
    ],
  },
  {
    id: 'spark-ui-anatomy',
    number: 23,
    trackId: 'streaming-forensics',
    simulatorId: 'spark-ui-anatomy',
    title: 'Spark UI Complete Anatomy: All 47 Parts, DAGs, Blueprint Connections & Colors',
    shortTitle: 'Spark UI Blueprint Guide',
    tagline:
      'Interactive CSS Spark UI simulator covering all 8 sections, 3 DAG graphs (Job DAG, Stage Codegen DAG, SQL Operator Tree), and 47 clickable elements with live architectural blueprint wiring.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 22,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Think of Spark UI as an airplane cockpit dashboard: Jobs is your flight itinerary, Stages are individual flight legs, Tasks are each engine cylinder, Storage is cargo shelves, Environment is the aircraft manual, Executors are the physical planes, SQL is the flight route map, and Streaming is the live radar feed.',
    mentalModel:
      'Spark’s Web UI (:4040 while live, :18080 via History Server afterward) records every RPC, shuffle byte, memory watermark, GC pause, and SQL operator counter from `SparkListener` events on the Driver—giving complete ground-truth observability without guessing.',
    scaleImpact:
      'Knowing every single tab, color, and percentile column lets you pinpoint why any terabyte job is slow, stuck, spilling, or crashing in seconds.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Port 4040, Spark History Server & The 8 Top-Level Tabs',
        level: 'zero',
        badge: 'Complete Map',
        summary:
          'Whenever `SparkSession` starts, the Driver starts an embedded Jetty web UI on port `4040` (`4041`, `4042` if multiple sessions run). Once the job finishes, that UI dies—unless you save logs to the **Spark History Server (`:18080`)**.',
        bullets: [
          {
            label: '1) Jobs Tab — Triggered Actions & Job Groups',
            detail:
              'Lists every Action (`Active`, `Completed`, `Failed`). Shows Job ID, Description (customizable via `sc.setJobGroup("etl", "step1")` or `spark.sparkContext.setJobDescription(...)` in non-Connect Spark!), Submitted time, Duration, Stages (`Succeeded / Total` + `(skipped)`), and Tasks progress bar. Click **Event Timeline** to watch Executors join/die over time!',
          },
          {
            label: '2) Stages Tab — Every Shuffle Boundary Sliced Open',
            detail:
              'Groups all Stages (`Active`, `Pending`, `Completed`, `Skipped`, `Failed`). Shows Stage ID, Pool Name (FAIR vs FIFO scheduler), Input, Output, Shuffle Read, Shuffle Write, and Tasks progress. Note: **Skipped** stages mean Spark reused already-computed shuffle outputs or cached RDD blocks from an earlier Job!',
          },
          {
            label: '3) Storage Tab — Cached DataFrames & Partition Fractions',
            detail:
              'Shows every `.cache()` / `.persist()` block: RDD/Table Name, Storage Level (`Memory`, `Disk`, `Deserialized`, `1x Replicated`), Cached Partitions vs Total Partitions, **Fraction Cached (%)**, Size in Memory, and Size on Disk. Clicking a table shows exact executor placement of every single partition!',
          },
          {
            label: '4) Environment Tab — Ground-Truth Configs & Classpaths',
            detail:
              'Displays Runtime Info (Java/Scala version), Spark Properties (confirms whether `--conf` flags actually took effect!), Hadoop Properties, System Properties, and Classpath Entries (essential for spotting duplicate/conflicting JARs!).',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Executors Tab, SQL / DataFrame Tab & Streaming Tab',
        level: 'practitioner',
        badge: 'Production Tabs',
        summary:
          'The remaining 4 tabs expose hardware health, Catalyst plans, and real-time streaming backlogs:',
        bullets: [
          {
            label: '5) Executors Tab — Hardware, Memory, GC & Dead Nodes',
            detail:
              'Row 0 is always the **driver**; remaining rows are **Executors** (`Active` vs `Dead` with exit reasons like YARN/K8s OOMKill 137!). Columns show Address, Status, Storage Memory (`Used / Total`), On-Heap vs Off-Heap Memory (`Peak`!), Disk Used, Cores, Active/Failed/Complete/Total Tasks, Task Time (with **GC Time highlighted RED** when > 10%!), Input, Shuffle Read, Shuffle Write, Logs (`stdout`/`stderr`), **Thread Dump**, and **Heap Histogram / Flame Graph**!',
          },
          {
            label: '6) SQL / DataFrame Tab — Operator Graphs & Live SQL Metrics',
            detail:
              'Every DataFrame/SQL query gets an interactive box graph. Every box reveals real runtime counters: `FileScan` (`number of files read`, `files pruned`, `metadata time`, `scan time`, `number of output rows`), `Exchange` (`shuffle bytes written`, `shuffle records written`, `shuffle write time`, `fetch wait time`), `BroadcastHashJoin` (`data size`, `build time`), `SortMergeJoin` (`spill size`, `sort time`), and `WholeStageCodegen` (`duration`). Scroll down to **Details** to read Parsed → Analyzed → Optimized → Physical Plans (`isFinalPlan=true`)!',
          },
          {
            label: '7) Structured Streaming Tab — Input vs Process Rate & State Store',
            detail:
              'Plots micro-batch charts: **Input Rate** (rows/sec arriving from Kafka/files) vs **Process Rate** (rows/sec Spark completes—if Input > Process, backlog grows endlessly!), **Batch Duration** vs Trigger interval, **Operation Duration** (`getOffset`, `walCommit`, `queryPlanning`, `addBatch`, `commitOffsets`), and **State Store Rows / Memory Used**!',
          },
          {
            label: '8) JDBC/ODBC Server Tab (Optional)',
            detail:
              'Appears when running Spark Thrift Server (`start-thriftserver.sh`), listing connected BI tools (Tableau/PowerBI/JDBC), active SQL sessions, and query execution histories.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Inside Stage Detail — All 8 Timeline Colors, DAG Colors & Locality',
        level: 'internals',
        badge: 'Stage Detail Forensics',
        summary:
          'Clicking any Stage ID opens the richest diagnostic screen in Spark: DAG Visualization, Event Timeline, Summary Metrics Percentiles, Aggregated Metrics by Executor, and the per-Task Table.',
        bullets: [
          {
            label: 'All 8 Task Event Timeline Colors Decoded',
            detail:
              '1) **Light Blue (`Scheduler Delay`)**: Driver closure serialization + RPC wait. 2) **Grey/Purple (`Task Deserialization`)**: Unpickling task closure on Executor. 3) **Teal/Orange (`Shuffle Read Blocked Time`)**: Stalled waiting on Netty shuffle fetch from Mappers. 4) **Green (`Executor Computing`)**: Actual CPU data processing. 5) **Red (`GC Time`)**: Stop-The-World JVM Garbage Collection pauses. 6) **Yellow (`Shuffle Write`)**: Sorting & flushing `.data`/`.index` files to local disk. 7) **Dark Blue (`Result Serialization`)**: Packing outputs. 8) **Orange (`Getting Result Time`)**: Driver pulling `.collect()` results!',
          },
          {
            label: 'DAG Visualization Box & Dot Colors',
            detail:
              'Inside the Stage DAG: **Light Blue boxes** = RDD/operator stages; **Dark Blue boxes** = `WholeStageCodegen` fused Java bytecode scopes; **Green filled circles** = Cached / Persisted / Checkpointed RDDs where lineage shortcuts!',
          },
          {
            label: 'Task `Locality Level` Column (`PROCESS_LOCAL` → `ANY`)',
            detail:
              '`PROCESS_LOCAL`: data already in same Executor JVM RAM (cached!). `NODE_LOCAL`: on same physical machine (local disk/HDFS). `RACK_LOCAL`: same rack switch. `ANY`: remote machine/S3 object store (normal for cloud lakes!).',
          },
          {
            label: 'Summary Metrics Percentiles (`Min`, `25th`, `Median`, `75th`, `Max`)',
            detail:
              'Tracks Duration, Scheduler Delay, Task Deserialization, GC Time, Result Serialization, Getting Result, **Peak Execution Memory** (Tungsten high-water mark per task), Input Size/Records, Output Size/Records, Shuffle Read/Write Size & Records, Shuffle Read Fetch Wait Time, Remote vs Local Bytes Read, **Spill (Memory)** (deserialized RAM before spill) vs **Spill (Disk)** (compressed bytes written to SSD)!',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'How `Shuffle Read Remote Bytes` vs `Local Bytes` Works',
          body: 'In the Stage Summary table, Spark splits Shuffle Read into `Remote Bytes Read` (fetched across network via Netty) vs `Local Blocks Read` (already on the same host SSD—zero network!). High `Fetch Wait Time` alongside huge `Remote Bytes` signals network or Mapper disk bottlenecks.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `SparkListener` Overhead, Event Log Retention & UI Saturation',
        level: 'principal',
        badge: '40-Yr UI Architecture',
        summary:
          'Even Spark UI itself runs inside the Driver JVM and can exhaust Driver memory on huge long-running apps!',
        bullets: [
          {
            label: '`AsyncEventQueue` Drops Events Under Driver Load (`spark.scheduler.listenerbus.eventqueue.capacity`)',
            detail:
              'When launching 200,000 tiny tasks, `LiveListenerBus` buffers millions of `SparkListenerTaskEnd` events in Driver RAM. If the Driver falls behind processing events, Spark logs `"Dropping SparkListenerEvent because no remaining room in event queue"`—leaving SQL/Stage tabs incomplete! Fix by eliminating tiny tasks or raising `spark.ui.retainedTasks` / queue capacity carefully.',
          },
          {
            label: 'Memory-Capped In-Memory UI Store (`spark.ui.retainedJobs/Stages/Tasks`)',
            detail:
              'By default Spark keeps only `1000` jobs, `1000` stages, `100,000` tasks, and `1000` SQL executions (`spark.sql.ui.retainedExecutions`) in Driver heap (older entries roll off into LevelDB/RocksDB disk store via `spark.ui.store.path` or persistent `spark.eventLog.rolling.enabled=true` zstd logs on S3 for 24/7 Streaming apps!).',
          },
          {
            label: 'Reading `Task Attempt` IDs (Speculation & Task Retries)',
            detail:
              'In the Tasks Table, Task `Index = 47` can appear multiple times (`Attempt 0`, `Attempt 1`). If Attempt 0 says `KILLED` with `"another attempt succeeded"`, Speculative Execution won the race! If Attempt 0..3 failed with `FetchFailedException` or `ExecutorLostFailure`, inspect which Executor died in the Executors tab!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Instrumenting Jobs & Configuring Spark History Server Cleanly',
      subtitle: 'Tagging Spark UI job descriptions and retaining compressed rolling event logs',
      badCode: {
        label: 'Anti-Pattern: Unnamed Jobs + Missing Event Logs + Live UI Only',
        code: `# Every job in Spark UI looks identical ("save at main.py:88")
# When the job crashes at 3 AM, port 4040 vanishes completely!
spark = SparkSession.builder.appName("ETL").getOrCreate()
df.write.parquet("s3a://out/")`,
        whySlow:
          'Without `spark.eventLog.enabled`, you lose every Stage timeline, SQL metric, and error stack trace the second the Driver exits.',
      },
      goodCode: {
        label: 'Production Pattern: History Server Rolling Zstd Logs + Descriptive Job Groups',
        code: `spark = (
    SparkSession.builder
    .appName("OrdersSilverETL")
    .config("spark.eventLog.enabled", "true")
    .config("spark.eventLog.dir", "s3a://spark-logs/history/")
    .config("spark.eventLog.compress", "true")
    .config("spark.eventLog.compression.codec", "zstd")
    .config("spark.eventLog.rolling.enabled", "true")  # Crucial for 24/7 Streaming!
    .config("spark.sql.ui.retainedExecutions", "2000")
    .getOrCreate()
)

# Tag steps clearly (appears directly in Spark UI Jobs & SQL tabs!):
spark.sparkContext.setJobGroup("silver_orders", "Join Orders x Customers (AQE)")
orders.join(customers, "cust_id").write.mode("overwrite").parquet("s3a://lake/silver/orders/")`,
        whyFast:
          'Rolling compressed event logs keep Spark History Server (:18080) fast forever even for continuous streams, and descriptive job tags make debugging 50-stage pipelines instant.',
      },
    },
    physicalPlan: {
      queryContext: 'SQL Tab Details + Metrics Exposed Inside Operator Nodes',
      lines: [
        {
          indent: 0,
          operator: '*(2) BroadcastHashJoin [cust_id#1L], [cust_id#10L], Inner, BuildRight',
          annotation: 'SQL Box Metrics: number of output rows, build time, hash probe time',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: ':- Exchange hashpartitioning(cust_id#1L, 200)',
          annotation: 'SQL Box Metrics: shuffle bytes written, records written, fetch wait time',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- FileScan parquet [cust_id#1L,amount#2]',
          annotation: 'SQL Box Metrics: number of files read, files pruned, metadata time, scan time',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.eventLog.enabled / compress',
        defaultVal: 'false / false',
        recommended: 'true / true (zstd codec)',
        impact: 'Writes SparkListener events to durable storage so Spark History Server (:18080) preserves all UI tabs post-mortem.',
      },
      {
        key: 'spark.eventLog.rolling.enabled',
        defaultVal: 'false',
        recommended: 'true (mandatory for long-running Structured Streaming)',
        impact: 'Rotates event logs periodically so History Server can open live running streams without waiting for termination.',
      },
      {
        key: 'spark.ui.retainedTasks / sql.ui.retainedExecutions',
        defaultVal: '100000 / 1000',
        recommended: 'Default (cap lower if Driver OOMs on huge multi-day notebooks)',
        impact: 'Bounds how many historical UI task/SQL entries stay retained in Driver memory.',
      },
    ],
    quiz: [
      {
        id: 'q21a-1',
        scenario:
          'In the Spark UI **Jobs** tab, Job #4 displays `Stages: 2 / 3 (1 skipped)` in green. Why was 1 stage marked Skipped?',
        options: [
          'The stage crashed and Spark ignored it',
          'That upstream shuffle stage or cached DataFrame was ALREADY materialized in an earlier Job, so Spark reused its saved output directly without recomputing it',
          'AQE deleted the stage because it had 0 rows',
          'Dynamic Allocation ran out of executors',
        ],
        correctIndex: 1,
        explanation:
          'Spark never recomputes an upstream `ShuffleMapStage` or `.cache()` block whose outputs are already saved on Executors from an earlier Job—marking that stage cleanly as `Skipped`!',
      },
      {
        id: 'q21a-2',
        scenario:
          'In the **Structured Streaming** tab of Spark UI, you observe `Input Rate = 50,000 rows/sec`, `Process Rate = 28,000 rows/sec`, and `Batch Duration = 58s` on a `30s` Trigger. What is happening?',
        options: [
          'The stream is healthy and caught up',
          'Spark is falling behind live incoming traffic (`Input > Process`), building an ever-growing micro-batch backlog & rising end-to-end latency',
          'RocksDB already evicted all rows',
          'Watermarking disabled batching',
        ],
        correctIndex: 1,
        explanation:
          'For a stable real-time stream, `Process Rate` must exceed `Input Rate` and `Batch Duration` must remain shorter than the `Trigger` interval.',
      },
    ],
  },
  {
    id: 'spark-ui-forensics',
    number: 24,
    trackId: 'streaming-forensics',
    simulatorId: 'spark-ui-forensics',
    title: 'Production Forensics: Task Timeline Signatures, Thread Dumps & G1GC Tuning',
    shortTitle: 'Forensics & G1GC Tuning',
    tagline:
      'Diagnosing any failing or slow Spark job in 60 seconds: reading Thread Dumps, hunting White Gaps, fixing GC storms, and profiling Python UDFs.',
    difficulty: 'Principal / 40-Yr Master',
    experienceBand: 'Level 1 → Year 40',
    readMinutes: 17,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Think of Spark UI’s Task Breakdown bar as a pit-stop stopwatch in Formula 1: if a lap takes 60 seconds, you don’t guess! The stopwatch splits exact milliseconds into "Waiting in Pit Lane" (Scheduler Delay), "Refueling" (Shuffle Read), "Fixing Broken Engine" (GC Time), and "Actual Driving" (Executor Compute).',
    mentalModel:
      'Every Spark bottleneck leaves an unmistakable color signature on the **Stage Event Timeline & Summary Metrics** (`Min / 25th / Median / 75th / Max`): Red (`GC Time`) = Heap starvation / Python object bloat; Orange (`Shuffle Read Blocked`) = Network/disk congestion; Blue (`Scheduler Delay`) = Tiny-task storm / Driver saturation; Huge `Max` vs tiny `Median` = Data Skew!',
    scaleImpact:
      'Mastering Spark UI forensics stops blind guesswork ("just double the cluster!") and lets you pinpoint exact root causes in under 60 seconds.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): The 4 Tabs You Open First in Spark UI',
        level: 'zero',
        badge: 'UI Navigation',
        summary:
          'Spark UI (`http://<driver>:4040` or Spark History Server) exposes live cluster metrics across 4 essential tabs:',
        bullets: [
          {
            label: '1) SQL / DataFrame Tab',
            detail:
              'Shows your visual DAG boxes (`FileScan` → `Exchange` → `BroadcastHashJoin`) with exact row counts, byte sizes, and spill per operator!',
          },
          {
            label: '2) Stages Tab (Percentile Table: Min / Median / 75th / Max)',
            detail:
              'Look straight at `Median` vs `Max` Task Duration! If Median = `2s` and Max = `35m`, you have Data Skew or a dying straggler node!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Decoding Every Color in the Task Event Timeline',
        level: 'practitioner',
        badge: 'Timeline Signature',
        summary:
          'Inside a Stage page, click **Event Timeline** and **Aggregated Metrics by Executor**:',
        bullets: [
          {
            label: 'Green (`Executor Computing Time`) > 80%',
            detail:
              'Healthy CPU-bound compute! (Unless `BatchEvalPython` is burning 90% in Python UDFs—check Flame Graph / Thread Dump!).',
          },
          {
            label: 'Red (`GC Time`) > 10–15% of Task Time',
            detail:
              'CRITICAL RED FLAG! JVM Garbage Collector is freezing Executor threads constantly. Causes: huge Broadcast maps, RDD/UDF object bloat, or heap > 32 GB without Compressed Oops / G1GC.',
          },
          {
            label: 'Light Blue (`Scheduler Delay`) + `Task Deserialization` High',
            detail:
              'Happens when you have 50,000 tiny tasks (< 200ms each) or accidentally closed over a 500 MB Python dictionary inside a task lambda!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `Thread Dump` Forensics & Shuffle Wait Signatures',
        level: 'internals',
        badge: 'Live Debugging',
        summary:
          'When a Stage hangs at 99% (`1999/2000` tasks complete) with zero progress for 10 minutes:',
        bullets: [
          {
            label: 'Executors Tab → `Thread Dump` (No Guessing!)',
            detail:
              'Find the single Executor running Task #2000, click **Thread Dump**, and inspect the active `Executor task launch worker` stack trace: is it stuck inside `UnsafeExternalSorter.spill` (skew), `SocketInputStream` (Python UDF / DB connection hang), or `BlockManager` wait?',
          },
          {
            label: 'Dark Orange (`Shuffle Read Blocked Time`)',
            detail:
              'Tasks waiting on Netty sockets to receive blocks from busy Mapper disks—often solved by increasing `spark.reducer.maxSizeInFlight`, enabling Push-Based Shuffle, or reducing disk spill on Stage 0!',
          },
        ],
        callout: {
          type: 'warning',
          title: 'White Gaps Between Stages on the Timeline!',
          body: 'If you see massive blank white gaps on the Timeline where NO Executor tasks are running, the bottleneck is on the **DRIVER**! Common causes: `S3 LIST` on 500K files, `Catalyst` optimizing a 300-join DAG, Python driver code running single-threaded, or `collect()` pulling giant results.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): G1GC Tuning, String Deduplication & Python Profiling',
        level: 'principal',
        badge: 'JVM & Systems Mastery',
        summary:
          'Default ParallelGC pauses scale linearly with heap size. On modern Spark 3.x/4.0 (JDK 11/17/21), tuned G1GC keeps pause times bounded under 200ms.',
        bullets: [
          {
            label: 'Speculative Execution (`spark.speculation`) for Straggler Nodes',
            detail:
              'Enable `spark.speculation=true` (`interval=100ms`, `multiplier=1.5`, `quantile=0.75`) when transient slow hardware/disk nodes lag behind peers: Spark launches a duplicate backup task and accepts whichever completes first (**caveat**: only safe if downstream side-effects are idempotent!).',
          },
          {
            label: 'Kryo Serialization (`KryoSerializer`) & `spark.cleaner.ttl` Metadata Cleanup',
            detail:
              'When using custom RDD/broadcast Java/Scala classes, set `spark.serializer=org.apache.spark.serializer.KryoSerializer` (up to 10x tighter/faster than Java serialization). In very long-running apps accumulating shuffle metadata on Driver, periodically checkpoint or split batches rather than aggressively wiping state via `spark.cleaner.ttl`.',
          },
          {
            label: 'Production G1GC Executor Flags',
            detail:
              '`-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35 -XX:ConcGCThreads=4 -XX:+UseStringDeduplication`. Lowering IHOP from default 45% to 35% starts concurrent marking earlier before Evacuation Failure ("To-space exhausted") triggers a catastrophic 30-second Full GC!',
          },
          {
            label: 'PySpark Worker Profiling (`spark.python.profile=true` & `pyspark.profiler`)',
            detail:
              'Spark UI doesn’t see inside forked Python UDFs! Use `spark.python.profile=true` or py-spy / `sc.show_profiles()` to reveal whether Python time goes to Pickle serialization vs Pandas/NumPy vs pure-Python loops.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Production Spark Submit Flags for G1GC, Observability & Python Profiling',
      subtitle: 'Catching GC storms, Driver bottlenecks, and task closure leaks cleanly',
      badCode: {
        label: 'Anti-Pattern: Capturing Huge Python Object in Closure + Blind Default GC',
        code: `# Captures 300 MB Python dict into EVERY SINGLE TASK serialization!
# Spark UI shows massive "Task Deserialization Time" + "Scheduler Delay"!
huge_lookup = {i: f"val_{i}" for i in range(5_000_000)}

@udf("string")
def lookup_udf(k):
    return huge_lookup.get(k)  # Serialized 10,000 times if 10,000 tasks!`,
        whySlow:
          'Serializing a giant Python dictionary inside a task closure multiplies Driver network egress by number of tasks and explodes Task Deserialization Time.',
      },
      goodCode: {
        label: 'Production Pattern: Broadcast Lookup (or Join) + G1GC + Spark History Metrics',
        code: `# Use Distributed Join or Broadcast instead of closure capture; configure G1GC cleanly:
spark = (
    SparkSession.builder
    .appName("ProductionTunedApp")
    .config("spark.executor.extraJavaOptions",
            "-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35 -XX:+UseStringDeduplication")
    .config("spark.sql.shuffle.partitions", "auto")  # AQE enabled
    .config("spark.eventLog.enabled", "true")
    .getOrCreate()
)

# Convert lookup dict into a proper DataFrame BroadcastJoin (100% JVM Tungsten!):
lookup_df = spark.createDataFrame(huge_lookup.items(), ["k", "val"])
res = df.join(F.broadcast(lookup_df), on="k", how="left")`,
        whyFast:
          'TorrentBroadcast sends the lookup table once per Executor JVM instead of per task, while G1GC prevents Stop-The-World Full GC freezes.',
      },
    },
    physicalPlan: {
      queryContext: 'SQL Tab Plan + Stage Summary Metrics Correlation',
      lines: [
        {
          indent: 0,
          operator: '*(2) BroadcastHashJoin [k#1L], [k#10L], LeftOuter, BuildRight',
          annotation: 'Zero closure serialization; Executor Compute > 88%, GC Time < 3%',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: ':- *(2) FileScan parquet [k#1L,amount#2]',
          annotation: 'Check SQL tab "number of files read" & "metadata time" for white-gap S3 LIST spikes',
          highlight: 'scan',
        },
        {
          indent: 1,
          operator: '+- BroadcastExchange HashedRelationBroadcastMode',
          annotation: 'Monitor Driver "Broadcast build time" in Stage 0 SQL metrics',
          highlight: 'broadcast',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.executor.extraJavaOptions',
        defaultVal: 'JVM default (G1GC on JDK 11/17/21)',
        recommended: '-XX:+UseG1GC -XX:InitiatingHeapOccupancyPercent=35',
        impact: 'Triggers concurrent GC marking earlier, preventing multi-second Stop-The-World Full GC pauses.',
      },
      {
        key: 'spark.eventLog.enabled',
        defaultVal: 'false',
        recommended: 'true (write to S3/HDFS History Server path)',
        impact: 'Persists full Stage timelines, SQL physical plans, and GC metrics for post-mortem Spark UI analysis.',
      },
      {
        key: 'spark.reducer.maxReqsInFlight / maxBlocksInFlightPerAddress',
        defaultVal: 'Int.MaxValue',
        recommended: 'Cap only if shuffle fetch timeouts occur under heavy fan-in',
        impact: 'Protects target Executor Netty shuffle servers from socket overload.',
      },
    ],
    quiz: [
      {
        id: 'q21-1',
        scenario:
          'In Spark UI’s Stage Event Timeline, you see a 12-minute blank WHITE GAP between Stage 2 completing and Stage 3 starting (zero tasks running on any Executor). Where is the bottleneck?',
        options: [
          'Executor Garbage Collection',
          'On the DRIVER — e.g. Catalyst planning huge trees, S3 file listing, Driver Python code, or Driver Broadcast/collect()',
          'Network switch between Executors',
          'Parquet compression inside tasks',
        ],
        correctIndex: 1,
        explanation:
          'When NO tasks are scheduled across all Executors, the cluster is waiting on the Driver (planning, listing files, collecting results, or building a broadcast relation).',
      },
      {
        id: 'q21-2',
        scenario:
          'Your Stage Summary table shows Median Task Time = `1.8s`, 75th Percentile = `2.2s`, Max Task Time = `48 min`, and `Spill (Disk)` on that single slow task is `38 GB`. What is the diagnosis?',
        options: [
          'Too many shuffle partitions',
          'Classic Data Skew on 1 hot key funneling ~38 GB into one single straggler task',
          'Scheduler Delay from tiny tasks',
          'G1GC needs higher InitiatingHeapOccupancyPercent',
        ],
        correctIndex: 1,
        explanation:
          'Tiny Median/75th paired with a massive Max task duration and giant single-task Spill is the textbook Spark UI signature of hot-key Data Skew.',
      },
    ],
  },
];
