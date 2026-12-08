import { Topic } from '../types/curriculum';

export const TOPICS_PART_2: Topic[] = [
  {
    id: 'catalyst-optimizer',
    number: 7,
    trackId: 'engine-optimizer',
    simulatorId: 'catalyst-optimizer',
    title: 'Catalyst Optimizer: Unresolved AST to Physical Plan',
    shortTitle: 'Catalyst Optimizer',
    tagline:
      'Inside the 4-phase tree-rewriting engine that turns declarative PySpark into an optimized execution blueprint.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 16,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'If you tell a chef "make a sandwich with everything in the fridge, then throw away the tomatoes and throw away everything except bread and cheese," a smart chef (Catalyst) skips carrying 20 jars to the table and only grabs bread and cheese right from the start!',
    mentalModel:
      'Whether you write Python DataFrame API or raw SQL, Catalyst builds the exact same immutable Scala `TreeNode` graph and applies pattern-matching rules across 4 phases: Analysis → Logical Optimization → Physical Planning → Code Generation.',
    scaleImpact:
      'Catalyst routinely shrinks network shuffles by 10x–100x via Predicate Pushdown and Column Pruning—and knowing when Catalyst CANNOT optimize (opaque UDFs, non-deterministic expressions) saves entire pipelines.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Why Order of `.filter()` vs `.select()` Usually Doesn’t Matter',
        level: 'zero',
        badge: 'Beginner Insight',
        summary:
          'Newcomers worry whether writing `.join()` before `.filter()` wastes time. Because Spark is declarative, Catalyst reorders your plan automatically!',
        bullets: [
          {
            label: 'Automatic Filter Pushdown',
            detail:
              'If you join `orders` and `users` and put `.filter("country == JP")` AFTER the join, Catalyst moves the filter BEFORE the join automatically so non-JP users are dropped first.',
          },
          {
            label: 'Automatic Column Pruning',
            detail:
              'If your Parquet table has 200 columns and you end with `.select("id", "total")`, Catalyst skips reading the other 198 columns off disk.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Reading `df.explain("extended")` & Avoiding Pushdown Blockers',
        level: 'practitioner',
        badge: 'SQL Diagnostics',
        summary:
          'Always verify your optimization assumptions using `df.explain("extended")` (which prints Parsed → Analyzed → Optimized → Physical plans).',
        bullets: [
          {
            label: 'Keep Predicates SARGable (Raw Column Comparisons)',
            detail:
              'Writing `WHERE year(event_ts) = 2026` wraps the column in a function and can defeat partition/Parquet pushdown; writing `WHERE event_ts >= "2026-01-01" AND event_ts < "2027-01-01"` pushes directly into file scans!',
          },
          {
            label: 'Never Hide Filters Inside Python `@udf`',
            detail:
              'Catalyst sees `@udf` as an unreadable black box and cannot push predicates through or below it cleanly.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Phase 1 Analysis → Phase 2 RuleExecutor Fixed-Point Rewrites',
        level: 'internals',
        badge: 'TreeNode Rules',
        summary:
          'Catalyst represents plans as immutable Scala `TreeNode` ASTs transformed by pattern-matching `Rule[LogicalPlan]` batches.',
        bullets: [
          {
            label: 'Phase 1 — Analyzer + SessionCatalog',
            detail:
              'Transforms `UnresolvedAttribute("amount")` and `UnresolvedRelation("orders")` into typed attributes bound against Metastore/Parquet schema—throwing `AnalysisException` only when types/columns fail resolution.',
          },
          {
            label: 'Phase 2 — RuleExecutor Fixed-Point Loops',
            detail:
              'Rules like `PushDownPredicate`, `ColumnPruning`, `ConstantFolding`, `BooleanSimplification`, and `NullPropagation` run repeatedly until the tree stops changing (or `spark.sql.optimizer.maxIterations = 100` hits).',
          },
        ],
        callout: {
          type: 'warning',
          title: 'What Breaks Catalyst Optimization?',
          body: 'Standard Python `@udf`, `rand()`, `monotonically_increasing_id()`, or 300+ chained `withColumn()` nodes causing `RuleExecutor` fixed-point slowdown and Driver CPU spikes!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): CBO Join Reordering, `EnsureRequirements` & Extensions',
        level: 'principal',
        badge: 'Optimizer Internals',
        summary:
          'Physical planning translates abstract relational operators into concrete distributed execution strategies and inserts missing network/sort boundaries.',
        bullets: [
          {
            label: 'Cost-Based Optimizer (CBO) Multi-Way Join Ordering',
            detail:
              'When `spark.sql.cbo.enabled=true` and `ANALYZE TABLE ... COMPUTE STATISTICS FOR COLUMNS` is populated, `ReorderJoin` uses dynamic programming (`rowCount`, `sizeInBytes`, NDV histograms) to choose optimal bushy/left-deep join trees!',
          },
          {
            label: '`EnsureRequirements` Rule & `SparkSessionExtensions`',
            detail:
              'Physical planners check `requiredChildDistribution` & `requiredChildOrdering`. If `SortMergeJoinExec` asks for `HashClusteredDistribution` + `SortOrder` and children don’t satisfy it, `EnsureRequirements` injects `Exchange` + `SortExec`. Senior architects can even inject custom Catalyst rules via `spark.sql.extensions`!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Helping Catalyst Push Filters Through Joins & Scans',
      subtitle: 'Inspecting why column transforms in predicates block pushdown',
      badCode: {
        label: 'Anti-Pattern: Predicate Blocks Parquet / Partition Pushdown',
        code: `# Wrapping event_date in string substring/UDF prevents partition pruning
# and forces Spark to scan every Parquet file in the lake!
df_joined = orders.join(users, "user_id")
result = df_joined.filter(F.substring(F.col("event_date"), 1, 7) == "2026-12")`,
        whySlow:
          'Parquet min/max footer stats and Hive partition pruning understand raw column bounds (event_date >= "2026-12-01"), not arbitrary expression outputs like substring().',
      },
      goodCode: {
        label: 'Production Pattern: SARGable Range Predicate + Clean Column Lineage',
        code: `df_joined = orders.join(users, "user_id")

# Catalyst pushes this filter THROUGH the Join directly into FileScan!
result = df_joined.filter(
    (F.col("event_date") >= "2026-12-01") &
    (F.col("event_date") <= "2026-12-31")
)
result.explain("extended")  # Verify Parsed -> Analyzed -> Optimized -> Physical`,
        whyFast:
          'Catalyst pushes the range predicate past the Join into orders FileScan, skips 11 months of partitions, and shuffles 90%+ fewer rows.',
      },
    },
    physicalPlan: {
      queryContext: 'df.explain("extended") showing pushed filters & pruned columns',
      lines: [
        {
          indent: 0,
          operator: '*(3) Project [user_id#1, total#8]',
          annotation: 'ColumnPruning stripped 42 unused columns from both tables',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- *(3) SortMergeJoin [user_id#1], [user_id#20], Inner',
          annotation: 'Physical strategy selected after EnsureRequirements added Exchange+Sort',
          highlight: 'normal',
        },
        {
          indent: 2,
          operator: ':- *(1) Sort [user_id#1 ASC NULLS FIRST]',
          annotation: 'Sorts filtered orders inside Stage 1',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- Exchange hashpartitioning(user_id#1, 200)',
          annotation: 'Only rows passing the pushed filter cross the network!',
          highlight: 'shuffle',
        },
        {
          indent: 4,
          operator: '+- FileScan parquet [user_id#1,total#8] PushedFilters: [GreaterThanOrEqual(event_date,2026-12-01)]',
          annotation: 'Predicate pushed ALL THE WAY into Parquet row-group reader!',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.cbo.enabled',
        defaultVal: 'false',
        recommended: 'true (when metastore table stats are kept fresh)',
        impact:
          'Enables Cost-Based Optimizer to reorder multi-way joins and pick optimal join strategies using row counts and column NDV histograms.',
      },
      {
        key: 'spark.sql.optimizer.maxIterations',
        defaultVal: '100',
        recommended: '100 (increase only for huge auto-generated SQL)',
        impact: 'Max fixed-point iterations Catalyst runs per rule batch before stopping.',
      },
      {
        key: 'spark.sql.codegen.wholeStage',
        defaultVal: 'true',
        recommended: 'true',
        impact: 'Enables Phase 4 Whole-Stage Java CodeGen. Disabling drops performance 3x–10x.',
      },
    ],
    quiz: [
      {
        id: 'q3-1',
        scenario:
          'You write `orders.join(users, "id").filter(F.col("country") == "JP")` where `country` comes from `users`. What does Catalyst do during Phase 2?',
        options: [
          'Executes the full join first, then filters for JP afterward as written',
          'Pushes the country == "JP" filter BELOW the Join directly onto the users scan before shuffling',
          'Broadcasts orders to all executors automatically',
          'Converts the filter into a Python UDF',
        ],
        correctIndex: 1,
        explanation:
          'Catalyst’s PushDownPredicate rule identifies that `country` belongs exclusively to `users` and pushes the filter underneath the Join operator, reducing both shuffle volume and join work.',
      },
      {
        id: 'q3-2',
        scenario:
          'Which expression prevents Catalyst from optimizing away dead computations or pushing predicates down to Parquet file statistics?',
        options: [
          'F.col("price") * F.lit(1.1)',
          'F.col("created_at") >= F.lit("2026-01-01")',
          'A standard @udf wrapping Python logic inside .filter()',
          'F.coalesce(F.col("zip"), F.lit("00000"))',
        ],
        correctIndex: 2,
        explanation:
          'A standard Python @udf is an opaque black box (PythonUDF) to Catalyst: Catalyst cannot inspect its body for Constant Folding, Null Propagation, or Parquet PushedFilters.',
      },
    ],
  },
  {
    id: 'tungsten-codegen',
    number: 8,
    trackId: 'engine-optimizer',
    simulatorId: 'tungsten-codegen',
    title: 'Tungsten Engine: Off-Heap UnsafeRow & Whole-Stage CodeGen',
    shortTitle: 'Tungsten & CodeGen',
    tagline:
      'Why Spark bypassed JVM Objects and the Volcano Iterator model to hit C-like CPU cache and register speeds.',
    difficulty: 'Principal / 40-Yr Master',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 17,
    sparkVersions: 'Spark 2.0 – 4.0',
    zeroAnalogy:
      'Normal Java objects are like shipping every single pencil inside its own padded cardboard box (huge RAM waste and trash cleanup). Tungsten packs 1,000 pencils side-by-side in a tight vacuum-sealed brick (`UnsafeRow`) and uses a custom assembly-line machine (CodeGen) to process the whole brick without opening boxes!',
    mentalModel:
      'Project Tungsten fixes the two biggest bottlenecks in big-data JVM computing: (1) Java objects waste 2–5x RAM on headers and choke GC, so Tungsten packs rows into raw contiguous bytes (`UnsafeRow`); (2) Volcano iterators bounce through virtual `next()` calls per row, so Whole-Stage CodeGen fuses operators into one tight Java `while` loop compiled via Janino.',
    scaleImpact:
      'Whole-Stage CodeGen + UnsafeRow speeds up CPU-bound scans, filters, projections, and hash joins by 5x–15x while eliminating 90% of Garbage Collection pauses.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Why Standard Java/Python Objects Are So Heavy',
        level: 'zero',
        badge: 'Memory Intuition',
        summary:
          'Storing just a 4-character string `"abcd"` as a regular Java `String` takes ~48 bytes in JVM memory (object header + hash + array wrapper), plus Garbage Collector CPU scans.',
        bullets: [
          {
            label: '10x Smaller In-Memory Rows',
            detail:
              'Instead of creating millions of tiny Java objects per second, Tungsten writes raw column bytes back-to-back in a flat byte block (`UnsafeRow`).',
          },
          {
            label: 'Spot CodeGen in `df.explain()` (`*(1)`)',
            detail:
              'Whenever you see `*(1)` or `*(2)` next to `Filter`, `Project`, or `HashAggregate` in `df.explain()`, Spark compiled those steps together into ONE ultra-fast fused loop!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Keeping Your Query Inside `*(N)` Whole-Stage CodeGen',
        level: 'practitioner',
        badge: 'CodeGen Habits',
        summary:
          'Every time your plan leaves `*(N)` for an un-starred node (like `BatchEvalPython` or `ObjectHashAggregate`), Spark unpacks and repacks memory.',
        bullets: [
          {
            label: 'Native Expressions Stay Inside `*(1)`',
            detail:
              'Built-in math, string ops, `F.when()`, `F.transform()`, and `HashAggregate` stay fused inside WholeStageCodegen.',
          },
          {
            label: 'Avoid 500-Branch `CASE WHEN` Chains',
            detail:
              'A giant nested `when().when()...` with hundreds of branches blows past the JVM 64 KB method bytecode limit (`hugeMethodLimit`), silently forcing Spark to drop out of fast compiled mode!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Exact Binary Layout of `UnsafeRow`',
        level: 'internals',
        badge: 'Byte Anatomy',
        summary:
          '`UnsafeRow` is always 8-byte word aligned so 64-bit CPUs read fields in a single memory fetch.',
        bullets: [
          {
            label: 'Region 1: Null Bitset (`ceil(numCols / 64) * 8` bytes)',
            detail:
              '1 bit per column! Checking `isNullAt(col)` is a single CPU bitwise `AND` rather than chasing heap pointers.',
          },
          {
            label: 'Region 2: Fixed-Width Words (8 bytes × numCols)',
            detail:
              'Primitives (`Int`, `Long`, `Double`) sit inline. Variable-length columns (`String`, `Array`, nested `Struct`) pack `(relativeOffset << 32) | byteLength` into their 8-byte word!',
          },
          {
            label: 'Region 3: Variable-Length Data Tail',
            detail:
              'Contiguous UTF-8 bytes padded to 8-byte multiples—meaning a whole `UnsafeRow` can be copied via `memcpy` (`Platform.copyMemory`) or sent over Netty without serialization!',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Volcano vs Janino Bytecode & L1 Cache Radix Sort',
        level: 'principal',
        badge: 'CPU Microarchitecture',
        summary:
          'At billions of rows, memory latency and CPU branch misprediction—not big-O complexity—dominate wall-clock time.',
        bullets: [
          {
            label: 'Eliminating Vtable Dispatch & Register Spills',
            detail:
              'Legacy Volcano operators invoke virtual `Iterator.next()` at every node (`Scan -> Filter -> Project`), polluting CPU L1 instruction cache and defeating branch predictors. Janino’s `CodegenContext` compiles a single `BufferedRowIterator` method keeping columns directly inside CPU registers.',
          },
          {
            label: 'Cache-Aware Pointer Sorting (`UnsafeInMemorySorter`)',
            detail:
              'During Shuffle or SortMergeJoin, Tungsten builds a dense array of 16-byte `(8-byte recordPointer, 8-byte normalizedKeyPrefix)` pairs. Radix/TimSort compares 8-byte key prefixes sequentially in L1/L2 cache—only dereferencing `UnsafeRow` bytes on tie prefixes!',
          },
        ],
        callout: {
          type: 'performance',
          title: 'Off-Heap Tungsten (`spark.memory.offHeap.enabled=true`)',
          body: 'Using `sun.misc.Unsafe` (`Platform.allocateMemory`), Tungsten can store `UnsafeRow` execution & storage pages completely outside JVM GC tracking, eliminating multi-second G1GC pauses on memory-intensive joins.',
        },
      },
    ],
    codeExample: {
      title: 'Keeping Operators Inside Fused Whole-Stage CodeGen',
      subtitle: 'Watch how a single UDF or unsupported expression fractures the `*(id)` pipeline',
      badCode: {
        label: 'Anti-Pattern: Giant 200-column map/UDF breaks CodeGen',
        code: `# Using RDD .map() or Python @udf destroys Tungsten UnsafeRow + CodeGen:
# Every UnsafeRow must be unpacked into JVM objects -> Pickled -> Python -> packed back!
rdd_res = df.rdd.map(lambda row: (row.id, row.val * 2)).toDF(["id", "doubled"])`,
        whySlow:
          'Converting DataFrame -> RDD forces full deserialization of Tungsten UnsafeRow binary bytes into slow Python/JVM objects, losing all Catalyst + CodeGen optimization.',
      },
      goodCode: {
        label: 'Production Pattern: Native Expressions or Spark Higher-Order Functions',
        code: `from pyspark.sql import functions as F

# Native Catalyst array transform & arithmetic stay 100% inside UnsafeRow + *(1) CodeGen!
res = df.select(
    F.col("id"),
    (F.col("val") * 2).alias("doubled"),
    F.transform("tags", lambda t: F.upper(t)).alias("upper_tags")
)
res.explain()`,
        whyFast:
          'F.transform and arithmetic compile directly into Janino Java loops operating on raw UnsafeRow memory offsets without allocating JVM heap objects.',
      },
    },
    physicalPlan: {
      queryContext: 'Inspecting *(1) WholeStageCodegen boundaries',
      lines: [
        {
          indent: 0,
          operator: '*(1) Project [id#0L, (val#1L * 2) AS doubled#5L]',
          annotation: 'Part of CodeGen ID *(1) — variables stay directly in CPU registers',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- *(1) Filter (isnotnull(val#1L) AND (val#1L > 0))',
          annotation: 'Fused inside the exact same Java while() loop as Project!',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- *(1) ColumnarToRow',
          annotation: 'Converts Parquet Vectorized ColumnarBatch into UnsafeRow bytes',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- FileScan parquet [id#0L,val#1L]',
          annotation: 'No asterisk: Parquet reader emits ColumnarBatch feeds to *(1)',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.codegen.wholeStage',
        defaultVal: 'true',
        recommended: 'true',
        impact: 'Toggles Janino Whole-Stage CodeGen across physical operators.',
      },
      {
        key: 'spark.sql.codegen.maxFields',
        defaultVal: '100',
        recommended: '100–200 (careful on wide tables)',
        impact:
          'If a schema has more fields than maxFields, WholeStageCodeGen disables itself for that node to avoid exceeding the JVM 64KB bytecode limit.',
      },
      {
        key: 'spark.memory.offHeap.enabled',
        defaultVal: 'false',
        recommended: 'true (with offHeap.size tuned on memory-heavy workloads)',
        impact:
          'Allows Tungsten to allocate UnsafeRow execution/storage buffers outside JVM heap using sun.misc.Unsafe, drastically cutting GC pauses.',
      },
    ],
    quiz: [
      {
        id: 'q4-1',
        scenario:
          'In `df.explain()`, you see `*(1) HashAggregate`, `*(1) Project`, `*(1) Filter`. What does the shared `*(1)` prefix mean?',
        options: [
          'They run on 1 single core on Executor 1',
          'All three operators were compiled into a single fused Java loop via Janino Whole-Stage CodeGen',
          'Spark is running with 1 partition',
          'Adaptive Query Execution merged 1 shuffle',
        ],
        correctIndex: 1,
        explanation:
          'The `*(N)` prefix marks operators belonging to WholeStageCodegen stage N, meaning Spark generated and compiled unified Java bytecode without Volcano virtual `next()` call overhead between them.',
      },
      {
        id: 'q4-2',
        scenario:
          'How does Tungsten’s `UnsafeRow` store a String column so row scanning avoids chasing Java heap pointers?',
        options: [
          'As a compressed JSON string per row',
          'Fixed 8-byte slot holding (offset << 32 | length) pointing into a contiguous variable-length tail region in the same byte buffer',
          'As a Java HashMap inside Executor Storage memory',
          'Strings are always stored on local NVMe disk outside UnsafeRow',
        ],
        correctIndex: 1,
        explanation:
          'UnsafeRow packs all fixed-width values and `(offset, length)` descriptors in contiguous 8-byte words right after the null bitset, with UTF-8 string bytes appended immediately afterward in one flat memory block.',
      },
    ],
  },
  {
    id: 'complex-types',
    number: 9,
    trackId: 'engine-optimizer',
    simulatorId: 'complex-types',
    title: 'Nested Data: StructType, explode() Blowups & Higher-Order Functions',
    shortTitle: 'Nested Data & HOFs',
    tagline:
      'Handling nested JSON, Arrays, and Maps without OOM Cartesian explosions—using `F.transform`, `F.filter`, `F.aggregate`, and `from_json`.',
    difficulty: 'Practitioner',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 14,
    sparkVersions: 'Spark 2.4 – 4.0 (VARIANT)',
    zeroAnalogy:
      'Suppose every customer receipt has 20 line items inside a folder. Calling `explode()` photocopies the entire customer profile 20 times and then glues everything back together—wasting huge paper! Higher-Order Functions (`F.transform`, `F.filter`) simply edit the items *inside* the folder in place without photocopying anything!',
    mentalModel:
      'Spark natively stores hierarchical `StructType`, `ArrayType`, and `MapType` directly inside Parquet nested columns and `UnsafeArrayData`. `explode()` executes a `Generate` row-multiplication explosion (and drops NULL/empty arrays unless `explode_outer` is used!), whereas Higher-Order Functions operate inline at zero row-multiplication cost.',
    scaleImpact:
      'Replacing `explode() -> transform -> groupBy().collect_list()` with `F.transform()` / `F.filter()` / `F.aggregate()` completely eliminates an entire network shuffle and prevents OOM on large arrays.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Working With Nested JSON, Structs, Arrays & Maps',
        level: 'zero',
        badge: 'Nested Foundations',
        summary:
          'Real-world Kafka and API payloads aren’t flat tables—they contain nested objects (`user.address.city`) and arrays (`items[]`).',
        bullets: [
          {
            label: 'Struct Dot Access (`F.col("user.address.city")`)',
            detail:
              'Structs behave like sub-columns! Reading `user.city` from Parquet only reads the `city` leaf column chunk—ignoring the other 30 sibling fields inside `user`!',
          },
          {
            label: 'Parsing Raw JSON Strings (`F.from_json` vs `F.schema_of_json`)',
            detail:
              'Never parse JSON strings row-by-row with Python `json.loads()` inside a UDF! Use native `F.from_json(col, schema)` inside JVM Tungsten.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): `explode()` vs `explode_outer()` Silent Row Loss Trap',
        level: 'practitioner',
        badge: 'Common Bug',
        summary:
          'Two critical pitfalls happen with `explode()` in production ETL pipelines.',
        bullets: [
          {
            label: 'Silent Drop of NULL or `[]` Empty Arrays!',
            detail:
              '`F.explode(items)` behaves like an INNER JOIN: any row where `items` is `NULL` or empty `[]` **disappears completely**! Always use `F.explode_outer()` when preserving parent records matters.',
          },
          {
            label: 'Double `explode()` Cartesian Explosion!',
            detail:
              'Calling `df.withColumn("a", explode("arrA")).withColumn("b", explode("arrB"))` multiplies row count by `len(arrA) * len(arrB)`! Instead, zip them first with `F.arrays_zip("arrA", "arrB")` and explode once!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `GenerateExec` vs Inline Higher-Order Functions (`ArrayTransform`)',
        level: 'internals',
        badge: 'Zero-Shuffle Math',
        summary:
          'Look at `df.explain()`: `explode()` creates `Generate explode(...)`, while `F.transform()` runs inside `*(1) Project` directly on `UnsafeArrayData`!',
        bullets: [
          {
            label: 'The Explode-Then-Regroup Anti-Pattern',
            detail:
              'Exploding a 100-element array turns 100M rows into 10B rows, shuffles 10B rows in `groupBy("id")`, and collects them back! `F.transform`, `F.filter`, `F.exists`, and `F.aggregate` execute `O(N)` strictly inside a single narrow task with **0 shuffles and 0 row duplication**.',
          },
          {
            label: 'Spark 4.0 `VARIANT` Semi-Structured Type',
            detail:
              'Spark 4.0 introduces native binary `VARIANT` (faster than raw JSON strings, more flexible than rigid `StructType`), shredding hot sub-fields cleanly in Parquet/Delta!',
          },
        ],
        callout: {
          type: 'performance',
          title: 'Parquet Nested Column Pruning Works!',
          body: 'Because Parquet uses Dremel shredding (`repetition`/`definition` levels), selecting `events.payload.device.os` reads ONLY that nested leaf column—zero wasted I/O on sibling JSON fields.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `UnsafeArrayData` Memory & `ObjectHashAggregate`',
        level: 'principal',
        badge: 'Tungsten Nested Buffers',
        summary:
          'Even in Higher-Order Functions, deeply nested arrays or huge `collect_list()` aggregations fall out of fixed-width optimization.',
        bullets: [
          {
            label: '`ObjectHashAggregate` Fallback on `collect_list` / `collect_set`',
            detail:
              'Unlike `sum()`, `collect_list()` builds variable-sized JVM collections inside `ObjectHashAggregateExec` (falling back to `SortAggregateExec` if distinct keys exceed `spark.sql.objectHashAggregate.sortBased.fallbackThreshold = 128`). Heavy `collect_list` triggers frequent GC and spill!',
          },
          {
            label: 'Wide Exploded Skew Partition OOM',
            detail:
              'If one single parent row holds an array of 5,000,000 items, `Generate explode()` materializes all 5M output rows inside ONE task loop before downstream stages can split it—causing sudden single-task memory spikes.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Eliminating `explode() + groupBy()` Shuffles With Higher-Order Functions',
      subtitle: 'Process nested arrays at 10x speed inside a single narrow Catalyst Project',
      badCode: {
        label: 'Anti-Pattern: Double Explode + Full Shuffle to Filter Array Elements',
        code: `# 1) Multiplies rows 50x and drops empty arrays!
# 2) Forces a giant network Exchange just to filter & sum line items!
res = (
    orders.withColumn("item", F.explode("items"))
          .filter(F.col("item.price") > 20)
          .groupBy("order_id")
          .agg(F.sum(F.col("item.price") * F.col("item.qty")).alias("big_total"))
)`,
        whySlow:
          'Creates `Generate` explosion followed by a cluster-wide `Exchange` shuffle, and silently loses orders that have 0 items matching `price > 20`.',
      },
      goodCode: {
        label: 'Production Pattern: Inline Higher-Order Functions (Zero Shuffle!)',
        code: `from pyspark.sql import functions as F

# Runs 100% inside *(1) Project on UnsafeArrayData — ZERO explosion, ZERO shuffle!
res = orders.select(
    F.col("order_id"),
    F.aggregate(
        F.filter(F.col("items"), lambda it: it["price"] > 20),
        F.lit(0.0),
        lambda acc, it: acc + (it["price"] * it["qty"])
    ).alias("big_total"),
    F.transform(F.col("tags"), lambda t: F.upper(t)).alias("upper_tags")
)`,
        whyFast:
          'Executes inside a single WholeStageCodegen loop per partition, preserves every order row cleanly, and avoids shuffling gigabytes of exploded duplicates.',
      },
    },
    physicalPlan: {
      queryContext: 'Zero-Shuffle Higher-Order Function Plan vs Generate+Exchange',
      lines: [
        {
          indent: 0,
          operator: '*(1) Project [order_id#0L, aggregate(filter(items#1, ...)) AS big_total#8, transform(tags#2, ...) AS upper_tags#9]',
          annotation: 'Compiled inline into 1 Java loop over UnsafeArrayData — 0 Exchange!',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- FileScan parquet [order_id#0L,items#1,tags#2]',
          annotation: 'Dremel nested Parquet reader scans only referenced nested leaf columns',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.objectHashAggregate.sortBased.fallbackThreshold',
        defaultVal: '128',
        recommended: '128 (or tune carefully with high RAM)',
        impact:
          'Controls how many aggregation buffers `ObjectHashAggregate` keeps before switching to sort-based aggregation.',
      },
      {
        key: 'spark.sql.parquet.nestedColumnPruning.enabled',
        defaultVal: 'true',
        recommended: 'true',
        impact:
          'Enables Dremel pruning of unreferenced fields inside `StructType` / `ArrayType<Struct>` columns in Parquet.',
      },
    ],
    quiz: [
      {
        id: 'q08-1',
        scenario:
          'An order table has 100 rows where 15 orders have `items = []` (empty array) and 5 have `items = NULL`. You run `orders.select("order_id", F.explode("items"))`. How many parent orders survive in the output?',
        options: [
          '100 orders (NULLs preserved as null item rows)',
          '80 orders — the 15 empty and 5 NULL orders are silently dropped!',
          '95 orders',
          'Throws NullPointerException',
        ],
        correctIndex: 1,
        explanation:
          '`explode()` drops rows whose array/map is NULL or empty (`[]`), just like an inner join. Use `explode_outer()` if you must preserve those 20 rows.',
      },
      {
        id: 'q08-2',
        scenario:
          'Why is `F.transform(arr, x -> x * 2)` faster than `explode(arr) -> x * 2 -> groupBy(id).agg(collect_list(...))`?',
        options: [
          'F.transform runs in Python workers',
          'F.transform operates directly inside the row’s UnsafeArrayData inside a single narrow stage with zero row multiplication and zero network shuffle',
          'collect_list disables Parquet',
          'F.transform caches results automatically',
        ],
        correctIndex: 1,
        explanation:
          'Higher-order functions evaluate element-wise lambdas directly in compiled Janino loops inside `*(1) Project` without duplicating parent rows or shuffling across executors.',
      },
    ],
  },
  {
    id: 'spark-sql-catalog-tables',
    number: 10,
    trackId: 'engine-optimizer',
    simulatorId: 'spark-sql-catalog-tables',
    title: 'Spark SQL Catalog, Managed vs External Tables, Views & Bucketing',
    shortTitle: 'Catalog, Tables, Views & Buckets',
    tagline:
      'Metastore vs Unity Catalog (`catalog.schema.table`), Managed DROP TABLE data-loss trap, Temp vs Global Temp Views, Thrift JDBC, and `partitionBy()` vs `bucketBy()`.',
    difficulty: 'Practitioner',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 14,
    sparkVersions: 'Spark 2.x – 4.0 · Unity Catalog',
    zeroAnalogy:
      'A **Managed Table** is like renting an apartment WITH furniture included: when you cancel the lease (`DROP TABLE`), the landlord throws out BOTH the contract AND every piece of furniture inside! An **External (Unmanaged) Table** is bringing your own furniture in a storage unit (`LOCATION "s3://..."`): deleting the catalog entry (`DROP TABLE`) removes the label on the door while leaving ALL your Parquet/Delta files untouched!',
    mentalModel:
      'Spark SQL sits on a **Catalog** (`spark.catalog` / Hive Metastore / **Unity Catalog 3-level `catalog.schema.table`**). Views are zero-storage lazy SQL aliases (`TempView` per session vs `GlobalTempView` under `global_temp.*`), while physical Tables are either **Managed** (`spark.sql.warehouse.dir`) or **External** (`LOCATION`), laid out via **`partitionBy()`** directories or **`bucketBy()`** hash files.',
    scaleImpact:
      'Understanding Managed vs External prevents accidental deletion of multi-terabyte production datasets, while picking `bucketBy(N, join_key)` on large recurring joins skips multi-stage SortMerge shuffles completely!',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Catalogs, Databases, Managed vs External Tables & Views',
        level: 'zero',
        badge: 'Table Governance',
        summary:
          'Unlike ephemeral `df` variables inside Python, SQL **Tables** persist schema + location metadata across notebooks and jobs.',
        bullets: [
          {
            label: 'Catalog Hierarchy (2-Level vs Unity Catalog 3-Level)',
            detail:
              'Classic Spark / Hive uses `database.table` (`default` database). Modern **Unity Catalog** organizes assets in a 3-level namespace: **Metastore → `catalog.schema.table`** (`prod.gold.orders`), enabling centralized permissions, column masking, and cross-notebook lineage!',
          },
          {
            label: 'Managed vs Unmanaged (External) Tables (`DROP TABLE` Trap!)',
            detail:
              '`df.write.saveAsTable("orders")` (no `path`) creates a **Managed** table inside `spark.sql.warehouse.dir`: running `DROP TABLE orders` deletes **BOTH** metadata AND physical data files! Adding `LOCATION "s3a://bucket/orders/"` (or `.option("path", ...)`) creates an **External** table: `DROP TABLE` removes ONLY catalog metadata—preserving files safely!',
          },
          {
            label: 'Temporary Views vs Global Temp Views',
            detail:
              '`df.createOrReplaceTempView("v")` registers a zero-copy SQL view strictly inside your current `SparkSession`. Need to share across multiple sessions on the same JVM app? Use `df.createOrReplaceGlobalTempView("gv")` and query `SELECT * FROM global_temp.gv`.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): `USING` vs Hive `STORED AS`, `MSCK REPAIR` & Thrift Server',
        level: 'practitioner',
        badge: 'Production SQL',
        summary:
          'Subtle DDL keywords control whether Spark executes vectorized JVM readers or falls back to slow legacy Hive SerDe.',
        bullets: [
          {
            label: 'Always Prefer `USING parquet` / `USING delta` Over `STORED AS`',
            detail:
              'Omitting `USING` or writing `STORED AS parquet` triggers slower legacy Hive SerDe adapters (`ConvertMetastoreParquet` fallbacks). Explicit `CREATE TABLE ... USING parquet` or `USING delta` activates full native Spark vectorized readers!',
          },
          {
            label: '`MSCK REPAIR TABLE` & Thrift JDBC/ODBC (`Beeline`)',
            detail:
              'When files are uploaded directly into Hive-style external partition folders (`dt=2026-12-01/`), older Hive Metastores don’t notice new folders until you run `MSCK REPAIR TABLE tbl`. BI tools (Tableau/PowerBI) connect cleanly to cluster SQL via Spark’s **Thrift JDBC/ODBC Server** (`./sbin/start-thriftserver.sh` on port `10000`).',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `partitionBy()` Folder Pruning vs `bucketBy()` Shuffle Elimination',
        level: 'internals',
        badge: 'Storage Layout Physics',
        summary:
          'Picking between directory partitioning and hash bucketing depends cleanly on **column cardinality** and query patterns.',
        bullets: [
          {
            label: '`partitionBy("year", "country")` — Directory Pruning Only',
            detail:
              'Best for **low-cardinality** date/region filters (`< ~10,000` total folders). Warning: partitioning by a high-cardinality `user_id` explodes millions of tiny directories and stalls S3/NameNode metadata listing!',
          },
          {
            label: '`bucketBy(N, "user_id").sortBy("user_id").saveAsTable(...)` — Shuffle-Free Joins',
            detail:
              'Hashes high-cardinality keys (`user_id`) into `N` fixed buckets (`murmur3(key) % N`) AND pre-sorts each file—no extra folder tree! When two tables are saved with the **exact same bucket count `N` and column**, Spark’s SortMergeJoin executes **with ZERO network Shuffle (`Exchange` skipped completely!)**.',
          },
        ],
      },
      {
        title: 'Level 3 (Principal): `sortWithinPartitions()`, Iceberg/Delta Hidden Partitioning & Catalog Cache',
        level: 'principal',
        badge: 'Principal Storage Architecture',
        summary:
          'Modern Lakehouses eliminate manual `partitionBy` and `MSCK REPAIR` maintenance.',
        bullets: [
          {
            label: '`df.sortWithinPartitions("key")` & `REFRESH TABLE`',
            detail:
              'Unlike global `.orderBy()` (which triggers a full shuffle), `sortWithinPartitions()` sorts each partition locally right before Parquet write—tightening min/max RowGroup statistics for 5x–10x better data skipping. If external tools overwrite raw Parquet paths behind Spark’s cache, run `spark.catalog.refreshTable("tbl")` to clear stale file-index caches.',
          },
          {
            label: 'Liquid Clustering Replaces Rigid Directory Buckets',
            detail:
              'Classic Hive/Parquet `bucketBy()` cannot add buckets without rewriting the whole table. Modern Delta **Liquid Clustering (`CLUSTER BY`)** and Iceberg hidden partitioning adapt layout incrementally without rigid folder coupling.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Safe External Tables, Global Temp Views & Shuffle-Free Bucketing',
      subtitle: 'Protecting data on DROP TABLE and skipping SortMerge shuffles on repeated joins',
      badCode: {
        label: 'Anti-Pattern: Partitioning by High-Cardinality user_id + Unmanaged Cleanup Risk',
        code: `# 1) Creates 10 MILLION sub-folders -> destroys S3 LIST & NameNode memory!
df.write.partitionBy("user_id").parquet("s3a://lake/orders/")

# 2) Managed saveAsTable: running DROP TABLE orders silently wipes production files!
df.write.mode("overwrite").saveAsTable("orders")`,
        whySlow:
          'High-cardinality `partitionBy` creates millions of tiny files/folders, and Managed `DROP TABLE` irreversibly deletes physical warehouse files.',
      },
      goodCode: {
        label: 'Production Pattern: External Table + Bucketing (`saveAsTable`) + Local Sort',
        code: `# 1) Pre-bucket high-cardinality join keys (requires saveAsTable Metastore tracking):
(
    orders.repartition(32, "user_id")
          .sortWithinPartitions("user_id")
          .write.mode("overwrite")
          .bucketBy(32, "user_id").sortBy("user_id")
          .option("path", "s3a://lake/ext/orders_bucketed/")  # External = safe on DROP!
          .saveAsTable("prod.gold.orders_bucketed")
)

# 2) Session vs Global view scope check:
orders.createOrReplaceTempView("session_orders")
orders.createOrReplaceGlobalTempView("shared_orders")
spark.sql("SELECT COUNT(*) FROM global_temp.shared_orders").show()`,
        whyFast:
          'Pre-bucketed tables skip future SortMergeJoin network shuffles on `user_id`, while setting explicit `path` turns the table External so `DROP TABLE` leaves cloud files untouched.',
      },
    },
    physicalPlan: {
      queryContext: 'Two Equally Bucketed Tables Joined Without Any Network Shuffle Exchange',
      lines: [
        {
          indent: 0,
          operator: '*(3) SortMergeJoin [user_id#1L], [user_id#10L], Inner',
          annotation: 'No Exchange nodes above EITHER scan — buckets & sort order already match!',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: ':- *(1) FileScan parquet prod.gold.orders_bucketed [Bucketed: 32 buckets]',
          annotation: 'Reads matching bucket hashes in lockstep across 32 tasks',
          highlight: 'scan',
        },
        {
          indent: 1,
          operator: '+- *(2) FileScan parquet prod.gold.users_bucketed [Bucketed: 32 buckets]',
          annotation: 'Zero network bytes shuffled!',
          highlight: 'broadcast',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.sources.bucketing.enabled',
        defaultVal: 'true',
        recommended: 'true',
        impact: 'Lets Catalyst exploit bucketed table metadata to eliminate Exchange shuffles on matching joins/groupBys.',
      },
      {
        key: 'spark.sql.warehouse.dir',
        defaultVal: './spark-warehouse',
        recommended: 's3a://.../warehouse (explicit durable root)',
        impact: 'Default filesystem root where Managed `saveAsTable()` tables store physical files.',
      },
    ],
    quiz: [
      {
        id: 'q10b-1',
        scenario:
          'You create `orders` using `df.write.saveAsTable("orders")` (without specifying any external `path` / `LOCATION`), and later run `DROP TABLE orders`. What happens to the Parquet files?',
        options: [
          'Only catalog metadata is dropped; all Parquet files stay safe',
          'Both the catalog metadata AND the physical Parquet files inside the warehouse directory are permanently deleted because it is a Managed table',
          'Spark throws an error preventing DROP on non-empty tables',
          'Files are moved to `global_temp` automatically',
        ],
        correctIndex: 1,
        explanation:
          'Managed tables own BOTH metadata and storage data. Always pass `LOCATION` or `.option("path", ...)` for External tables when storage must outlive catalog definitions.',
      },
      {
        id: 'q10b-2',
        scenario:
          'When is `bucketBy(64, "customer_id").saveAsTable(...)` far superior to `partitionBy("customer_id")`?',
        options: [
          'When `customer_id` has 50 million unique values (high cardinality) and participates frequently in large SortMerge joins',
          'When `customer_id` has only 3 values ("US", "EU", "APAC")',
          'When writing plain CSV files with `spark.write.csv()` without Catalog tables',
          'When reducing 100 files to 1 file',
        ],
        correctIndex: 0,
        explanation:
          '`partitionBy` on 50M unique IDs creates 50M folders and crushes storage listing. `bucketBy(64, "customer_id")` hashes them cleanly into 64 aligned buckets to eliminate future shuffle exchanges.',
      },
    ],
  },
  {
    id: 'shuffle-mechanics',
    number: 11,
    trackId: 'shuffles-joins',
    simulatorId: 'shuffle-mechanics',
    title: 'Narrow vs Wide Transforms & Sort-Based Shuffle Internals',
    shortTitle: 'Shuffle Internals',
    tagline:
      'Every byte traced from Mapper sort buffer to local SSD `.data`/`.index` files across Netty sockets to Reducer fetch.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 16,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Imagine sorting 1,000 mailbags across 10 post offices by ZIP code: each post office sorts its outgoing letters into one big truck sorted by destination ZIP (`.data` + `.index` manifest), and each destination office only pulls the exact slice meant for its ZIP code.',
    mentalModel:
      'A Shuffle is an all-to-all disk-and-network barrier. Map tasks do NOT stream records straight to reducers over TCP; instead, Spark’s `SortShuffleManager` sorts/groups outgoing records by target partition ID into a single sorted `.data` file + `.index` offset file on the Mapper’s local disk, which Reducers later pull over Netty.',
    scaleImpact:
      'Shuffles are the #1 bottleneck in production Spark jobs (Disk I/O + Serialization + Network + GC). Eliminating one unnecessary shuffle or enabling map-side aggregation often cuts runtime by 60%+.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Which Commands Trigger a Shuffle (And Why They Cost Time)',
        level: 'zero',
        badge: 'Cost Awareness',
        summary:
          'Narrow commands (`filter`, `select`, `withColumn`) work on local rows without moving data between machines. Wide commands (`groupBy`, `join`, `distinct`, `orderBy`, `repartition`) must move rows across the network.',
        bullets: [
          {
            label: 'Why Cross-Machine Movement Is Expensive',
            detail:
              'Every Shuffle writes temporary files to local SSDs, serializes bytes, transmits over cluster network cards, and reads/sorts on receiving machines.',
          },
          {
            label: 'Pre-Filter Before Shuffling!',
            detail:
              'Dropping unnecessary rows (`filter`) and columns (`select`) BEFORE a `groupBy` or `join` directly shrinks how many gigabytes cross the network.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Tuning `spark.sql.shuffle.partitions` & Partial Aggregates',
        level: 'practitioner',
        badge: 'Tuning Basics',
        summary:
          '`spark.sql.shuffle.partitions` defaults to `200`, which is almost always wrong for both tiny (10 MB) and massive (5 TB) workloads unless AQE fixes it.',
        bullets: [
          {
            label: 'Target 100–200 MB Per Shuffle Partition',
            detail:
              'On 5 TB shuffled data, 200 partitions = 25 GB per task -> instant disk spill & OOM! Use ~`ceil(shuffle_MB / 128)` (or start high + enable AQE!).',
          },
          {
            label: 'Map-Side Partial Combine (`sum` vs `collect_list`)',
            detail:
              '`sum`, `count`, `min`, `max` compress millions of rows into tiny per-key summaries BEFORE the shuffle. `collect_list` and `countDistinct` (without `approx_count_distinct`) cannot combine cleanly map-side.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `SortShuffleManager`, `.data` + `.index` Files & Netty Fetch',
        level: 'internals',
        badge: 'Disk & Network Flow',
        summary:
          'Early HashShuffle created `M × R` files (exhausting OS file descriptors). SortShuffle writes just ONE `.data` + `.index` pair per map task.',
        bullets: [
          {
            label: 'Inside the Map Task (`ExternalSorter`)',
            detail:
              'Records enter `PartitionedAppendOnlyMap` (if combining) or `PartitionedPairBuffer`, sorted by `(targetPartitionId, key)`. When RAM fills, sorted spill runs flush to disk and are merge-sorted into one `.data` file + `.index` offset table.',
          },
          {
            label: 'Bounded Reducer Fetch (`spark.reducer.maxSizeInFlight = 48m`)',
            detail:
              'Reducers query `MapOutputTracker` for `.index` byte ranges and fetch bounded 48 MB chunks concurrently via Netty `BlockTransferService` so reducers don’t OOM.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'The Default 200 Partitions Trap',
          body: 'On a 50 MB dataset, 200 tasks spend more time scheduling overhead and writing tiny 250 KB files than computing. On a 5 TB dataset, 200 partitions = 25 GB PER PARTITION, causing instant Disk Spill & OOM!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `BypassMergeSortShuffleWriter` & Push-Based Shuffle',
        level: 'principal',
        badge: 'Storage Physics',
        summary:
          'At massive scale (100+ TB shuffles), local NVMe random I/O and O(M×R) small TCP fetches become the primary bottleneck.',
        bullets: [
          {
            label: '`BypassMergeSortShuffleWriter` (`bypassMergeThreshold = 200`)',
            detail:
              'When there is NO map-side aggregation AND `numPartitions <= 200`, Spark skips sorting keys entirely—writing 200 temp streams and concatenating them straight via `FileChannel.transferTo` (zero-copy OS page sendfile)!',
          },
          {
            label: 'Magnet / Push-Based Shuffle (Spark 3.2+)',
            detail:
              'Eliminates tiny random fetches across 10,000 mappers: mappers asynchronously push blocks to remote Shuffle Merger nodes, merging each reducer’s slices into large sequential files before Stage 1 even begins!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Tuning Shuffle Partitions & Eliminating Redundant Exchanges',
      subtitle: 'Sizing partition targets (~128 MB per partition) and leveraging partial aggregation',
      badCode: {
        label: 'Anti-Pattern: Fixed 200 partitions on 2 TB data + distinct count bloat',
        code: `# 2 TB / 200 partitions = 10 GB per task -> Heavy disk spill & OOM!
# countDistinct creates an Expand operator multiplying rows before shuffle
df.groupBy("tenant_id").agg(
    F.countDistinct("session_id"),
    F.collect_list("raw_payload")  # Unbounded list per key!
)`,
        whySlow:
          'Each partition tries to absorb ~10 GB in memory, `collect_list` cannot be combined map-side, and `countDistinct` explodes data volume prior to Exchange.',
      },
      goodCode: {
        label: 'Production Pattern: Right-Sized Shuffle Partitions + Approx / Map-Side Combine',
        code: `# Target ~128 MB - 200 MB per shuffle partition (2 TB -> ~10,000 - 16,000 partitions)
# Or enable AQE to coalesce small partitions down dynamically!
spark.conf.set("spark.sql.shuffle.partitions", "2000")
spark.conf.set("spark.sql.adaptive.enabled", "true")

df.groupBy("tenant_id").agg(
    F.approx_count_distinct("session_id", rsd=0.02).alias("approx_sessions"),
    F.sum("bytes").alias("total_bytes")
)`,
        whyFast:
          'HyperLogLog (`approx_count_distinct`) and `sum` execute partial map-side aggregation inside Stage 0, shrinking network shuffle bytes by 10x–100x.',
      },
    },
    physicalPlan: {
      queryContext: 'Two-stage HashAggregate with map-side partial combine across Exchange',
      lines: [
        {
          indent: 0,
          operator: '*(2) HashAggregate(keys=[tenant_id#1], functions=[finalmerge_sum(merge sum#18L)])',
          annotation: 'Stage 1 Reducer: merges partial states from all mappers',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- Exchange hashpartitioning(tenant_id#1, 2000)',
          annotation: 'SortShuffleWriter writes 1 .data + 1 .index file per mapper; Netty serves slices',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- *(1) HashAggregate(keys=[tenant_id#1], functions=[partial_sum(bytes#2L)])',
          annotation: 'Stage 0 Map-Side Combine: compresses millions of rows before writing shuffle disk',
          highlight: 'codegen',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.shuffle.partitions',
        defaultVal: '200',
        recommended: 'ceil(shuffle_input_MB / 128) (with AQE enabled)',
        impact: 'Defines reducer partition count for every SQL shuffle. Aim for 100–200 MB per partition.',
      },
      {
        key: 'spark.shuffle.file.buffer',
        defaultVal: '32k',
        recommended: '1m (on SSD/NVMe clusters with high RAM)',
        impact:
          'In-memory buffer per shuffle output stream before flushing to local disk; larger buffer cuts random disk syscalls.',
      },
      {
        key: 'spark.reducer.maxSizeInFlight',
        defaultVal: '48m',
        recommended: '96m (if network is fast & RAM plenty)',
        impact: 'Controls how much shuffle map data a single reducer task pulls simultaneously in flight.',
      },
    ],
    quiz: [
      {
        id: 'q5-1',
        scenario:
          'A job with 500 map tasks and 200 shuffle partitions finishes Stage 0 using SortShuffleManager. How many shuffle `.data` files exist across the cluster at the end of Stage 0?',
        options: [
          '100,000 files (500 x 200)',
          '500 .data files (+ 500 .index files)',
          '200 .data files (one per reducer)',
          '1 giant consolidated file on the Driver',
        ],
        correctIndex: 1,
        explanation:
          'SortShuffleManager consolidates all 200 reducer slices per map task into ONE `.data` file and ONE `.index` offset file—so 500 map tasks create exactly 500 `.data` and 500 `.index` files.',
      },
      {
        id: 'q5-2',
        scenario:
          'Why is `df.groupBy("k").sum("v")` dramatically faster over the network than `df.groupBy("k").agg(F.collect_list("v"))` on 10 billion rows with 100,000 keys?',
        options: [
          'collect_list disables WholeStageCodeGen everywhere in the cluster',
          'sum() runs partial_sum on each mapper before the shuffle, shrinking 10B rows down to <= 100K tuples per mapper, whereas collect_list must shuffle every raw value',
          'sum() uses BroadcastHashJoin internally',
          'collect_list forces 1 single partition',
        ],
        correctIndex: 1,
        explanation:
          'Because addition is associative and commutative, Catalyst executes `partial_sum` inside Stage 0 before Exchange, sending only aggregated partial sums across the network.',
      },
    ],
  },
  {
    id: 'partition-salting',
    number: 12,
    trackId: 'shuffles-joins',
    simulatorId: 'partition-salting',
    title: 'Partitioning, repartition() vs coalesce() & Skew Salting',
    shortTitle: 'Partitioning & Salting',
    tagline:
      'Murmur3 hashing, why coalesce() sabotages upstream parallelism, and the 2-phase salt pattern for hot keys.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 16,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Suppose 100 cashiers handle customers alphabetically by last initial, and 80% of customers have last name "Smith". All 80% line up at ONE cashier while 99 cashiers sleep! Salting hands every "Smith" a random ticket #0–#9 ("Smith-0".."Smith-9") so 10 cashiers process them together, then adds up the 10 sub-totals.',
    mentalModel:
      'HashPartitioning maps keys deterministically via `abs(murmur3(key)) % N`. `coalesce(N)` avoids a shuffle by merging local partitions on the same executor—but pulls reduced parallelism UPSTREAM! When one hot key dominates 80% of rows, only 2-phase Salting breaks the single-task bottleneck.',
    scaleImpact:
      'Fixes the infamous "199/200 tasks done in 10s, task #200 stuck for 45 minutes and OOMs" production failure.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): What Are Partitions & How `repartition()` vs `coalesce()` Work',
        level: 'zero',
        badge: 'Beginner Guide',
        summary:
          'Every DataFrame is split into numbered chunks (partitions). Each CPU core processes 1 partition at a time.',
        bullets: [
          {
            label: 'Too Few Partitions = Idle CPUs',
            detail:
              'If you have 64 CPU cores and only 4 partitions, 60 cores sit completely idle doing nothing!',
          },
          {
            label: 'Simple Rule: `repartition(N)` vs `coalesce(N)`',
            detail:
              'Use `repartition(N)` to scale UP or balance uneven partitions across the cluster (pays a shuffle). Use `coalesce(N)` ONLY to shrink partition count lightly right before writing files. In Medallion Lakehouse pipelines: let **Bronze** tolerate bursty arrival, **Silver** `repartition(keys)` before big joins, and **Gold** `coalesce(N)` right before writing `256–1024 MB` output files!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): The `coalesce(1)` Upstream Parallelism Trap',
        level: 'practitioner',
        badge: 'Common Performance Bug',
        summary:
          'Calling `df.filter(heavy_regex).coalesce(1).write()` pulls `1` partition parallelism UPSTREAM into the heavy regex stage!',
        bullets: [
          {
            label: 'Why `coalesce(1)` Kills Multi-Node Parallelism',
            detail:
              'Because `coalesce()` skips creating a Shuffle Stage boundary, Spark merges upstream scan/filter logic into ONE single task thread! Use `repartition(N)` or `maxRecordsPerFile` if upstream compute is heavy.',
          },
          {
            label: '`coalesce(500)` on a 10-Partition DataFrame Does Nothing',
            detail:
              '`coalesce()` cannot increase partition count without `shuffle=True`. Always call `repartition(500)` to scale partitions up.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Safe Rule for Writing Fewer Output Files',
          body: 'Use `coalesce(N)` ONLY after a shuffle/cache boundary or use `repartition(N)` if the upstream narrow stage is expensive. Or let `spark.sql.files.maxRecordsPerFile` / AQE handle file sizes!',
        },
      },
      {
        title: 'Level 2 (Internals): Murmur3 Skew & 2-Phase Key Salting',
        level: 'internals',
        badge: 'Skew Engineering',
        summary:
          'Spark routes keys deterministically via `Murmur3Hash`. If 80% of rows have `merchant_id = "AMZN"` or `NULL`, 100% of them hit ONE partition.',
        bullets: [
          {
            label: 'Salted Aggregation (2-Phase Reduce)',
            detail:
              'Phase 1: Append random salt `0..K-1` (`salt = floor(rand() * K)`), `groupBy(key, salt).sum()`. Hot keys spread evenly across K tasks! Phase 2: Drop `salt` and run final `groupBy(key).sum()` on just K partial rows.',
          },
          {
            label: 'Salted Join (Explode the Small Side)',
            detail:
              'For `Fact JOIN Dim`: add random `0..K-1` salt column to Fact (skewed), and `explode(sequence(0, K-1))` on Dim (small) before joining on `(key, salt)`!',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `RangePartitioner` Reservoir Sampling & Isolated Hot-Key Split',
        level: 'principal',
        badge: 'Algorithm Internals',
        summary:
          'Hash partitioning scatters keys uniformly EXCEPT on skew. What about `repartitionByRange()` and surgical hot-key routing?',
        bullets: [
          {
            label: '`repartitionByRange()` Triggers a Hidden Extra Sampling Job',
            detail:
              '`RangePartitioner` runs an extra Spark Job (`sketch` reservoir sample across partitions) to compute quantile bounds before shuffling—ideal for sorting/Parquet output clustering, dangerous if unexpected extra Job cost surprises you!',
          },
          {
            label: 'Surgical Skew Isolation (Zero Explosion for Normal Keys)',
            detail:
              'Instead of replicating ALL of `Dim` × 16 for a salted join, split `Fact` into `hot_keys` (e.g. `NULL` or top-10 heavy IDs) and `normal_keys`. Join `normal_keys` cleanly without salting; broadcast/salt ONLY the small `hot_keys` slice, then `unionByName`!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Breaking an 80% Hot-Key Skew via 2-Phase Key Salting',
      subtitle: 'Eliminates single-task OOM on skewed aggregations and non-AQE joins',
      badCode: {
        label: 'Anti-Pattern: Direct groupBy on NULL / Hot Key + coalesce(1) Upstream',
        code: `# If 70% of clicks have user_id = NULL or bot_id, 1 task takes 70% of RAM!
# And coalesce(4) before write forces narrow upstream work onto 4 tasks!
df.filter("valid = true").groupBy("account_id").agg(F.sum("bytes")).coalesce(1)`,
        whySlow:
          'All rows for the hot `account_id` hash to 1 partition, causing severe straggler latency, disk spill, or Executor OOM.',
      },
      goodCode: {
        label: 'Production Pattern: 2-Phase Salted Aggregation (K = 16 buckets)',
        code: `from pyspark.sql import functions as F

K = 16
# Phase 1: Spread hot keys across K random buckets -> parallel partial sum
phase1 = (
    df.filter(F.col("valid") == True)
      .withColumn("salt", (F.rand() * K).cast("int"))
      .groupBy("account_id", "salt")
      .agg(F.sum("bytes").alias("partial_bytes"))
)

# Phase 2: Drop salt -> merge at most K partial rows per account_id!
final_df = (
    phase1.groupBy("account_id")
          .agg(F.sum("partial_bytes").alias("total_bytes"))
)`,
        whyFast:
          'Even if one account has 1 billion rows, Phase 1 processes ~62M rows per bucket across 16 tasks in parallel, and Phase 2 merges just 16 tiny rows!',
      },
    },
    physicalPlan: {
      queryContext: 'Two Exchange boundaries: first spreads by (account_id, salt), second merges 16 buckets',
      lines: [
        {
          indent: 0,
          operator: '*(3) HashAggregate(keys=[account_id#1], functions=[sum(partial_bytes#12L)])',
          annotation: 'Phase 2 Final Merge: tiny input (at most K=16 rows per skewed key)',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- Exchange hashpartitioning(account_id#1, 200)',
          annotation: 'Second tiny shuffle across post-salt aggregated keys',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- *(2) HashAggregate(keys=[account_id#1, salt#8], functions=[sum(bytes#2L)])',
          annotation: 'Phase 1 Skew-Free Reduce: 16x parallelism on hot key!',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- Exchange hashpartitioning(account_id#1, salt#8, 200)',
          annotation: 'Compound hash key breaks Murmur3 collision on hot account_id',
          highlight: 'skew',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.files.maxPartitionBytes',
        defaultVal: '134217728 (128 MB)',
        recommended: '128m–256m',
        impact: 'Controls maximum bytes packed into each initial FileScan input partition when reading Parquet/ORC/JSON.',
      },
      {
        key: 'spark.sql.files.maxRecordsPerFile',
        defaultVal: '0 (unlimited)',
        recommended: '500000–2000000 (when writing skewed output)',
        impact: 'Splits oversized output partitions across multiple output files without needing an extra coalesce/repartition.',
      },
    ],
    quiz: [
      {
        id: 'q6-1',
        scenario:
          'You read 500 GB across 4,000 partitions, apply a heavy regex filter, then call `.coalesce(2)` before writing to S3. Why does the job run 50x slower than expected?',
        options: [
          'coalesce(2) triggers a full cluster shuffle of all 500 GB',
          'Because coalesce avoids a shuffle, Spark pushes the 2-partition parallelism UPSTREAM so only 2 tasks read & regex-filter all 500 GB',
          'S3 refuses writes from fewer than 10 tasks',
          'coalesce(2) forces all work onto the Driver',
        ],
        correctIndex: 1,
        explanation:
          'Without a shuffle boundary between the scan/regex stage and coalesce(2), Catalyst/DAGScheduler executes the entire narrow pipeline in just 2 tasks!',
      },
      {
        id: 'q6-2',
        scenario:
          'In a 2-phase salted join (`Fact` 500 GB skewed, `Dim` 5 GB) with salt K=10, what MUST you do to `Dim` so no matching rows are lost?',
        options: [
          'Pick a random integer 0..9 per row in Dim using rand()',
          'Explode Dim so EVERY key in Dim gets replicated across all 10 salt values 0..9',
          'Filter out NULLs from Fact only',
          'Use coalesce(10) on Dim',
        ],
        correctIndex: 1,
        explanation:
          'Fact rows are assigned one random salt 0..9. To guarantee every Fact row matches its Dim row on `(key, salt)`, Dim must hold all 10 copies `(key, 0)..(key, 9)` via `explode(sequence(0, 9))`.',
      },
    ],
  },
];
