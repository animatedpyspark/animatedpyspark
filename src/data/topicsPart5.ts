import { Topic } from '../types/curriculum';

export const TOPICS_PART_5: Topic[] = [
  {
    id: 'data-ingestion-sources',
    number: 25,
    trackId: 'production-lakehouse-ml',
    simulatorId: 'data-ingestion-sources',
    title: 'Data Sources, Corrupt Records, Parallel JDBC & Schema Alignment',
    shortTitle: 'Ingestion, JDBC & Schemas',
    tagline:
      'Why reading a SQL database without partition bounds opens ONE slow connection, how to quarantine bad CSV/JSON rows cleanly, and union() vs unionByName().',
    difficulty: 'Practitioner',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Imagine moving 10 million boxes out of a warehouse through ONE single narrow door (`jdbc` without `partitionColumn`): 99 movers stand outside waiting! Opening 8 loading docks (`numPartitions=8`) lets all movers haul in parallel—and putting damaged boxes onto a "Quarantine Cart" (`_corrupt_record`) prevents 1 ripped box from halting the entire shift.',
    mentalModel:
      'Every ingestion boundary needs three safeguards: (1) explicit `StructType` schema + intentional read mode (`PERMISSIVE`, `DROPMALFORMED`, `FAILFAST`), (2) `partitionColumn` + `lowerBound`/`upperBound` + `numPartitions` for parallel JDBC reads, and (3) `unionByName(..., allowMissingColumns=True)` whenever merging files whose columns shifted order or evolved.',
    scaleImpact:
      'Turns single-threaded 4-hour JDBC extracts into 15-minute parallel reads while stopping silent column-swap bugs in `.union()` and pipeline crashes from 1 malformed CSV line.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Read Modes, Save Modes & CSV/JSON Real-World Options',
        level: 'zero',
        badge: 'Safe Ingestion Basics',
        summary:
          'Real-world CSV and JSON feeds always contain unexpected quotes, multi-line records, or malformed rows. Spark gives you explicit controls instead of silent failures.',
        bullets: [
          {
            label: 'The 3 Read Modes (`PERMISSIVE` vs `DROPMALFORMED` vs `FAILFAST`)',
            detail:
              '**`PERMISSIVE`** (default) keeps the job running by setting bad fields to `null` and storing the raw broken line in `_corrupt_record` (when present in your schema). **`DROPMALFORMED`** silently discards broken lines. **`FAILFAST`** throws an immediate exception—ideal for strict financial validation.',
          },
          {
            label: 'Multi-Line JSON & Custom Delimiters',
            detail:
              'Spark expects 1 JSON object per line (`JSONL`) by default. Pretty-printed JSON arrays fail unless you set `.option("multiLine", "true")`. For multi-character delimiters like `~|`, read text or configure `sep` carefully and handle escaping (`escape`, `quote`, `nullValue`).',
          },
          {
            label: 'The 4 Save Modes (`errorIfExists`, `append`, `overwrite`, `ignore`)',
            detail:
              'Default `errorIfExists` protects against accidental wipes. Use `append` for incremental landings, `overwrite` (or Delta `replaceWhere`) for idempotent partition rebuilds, and `ignore` when a path should act as a write-once cache.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): `union()` Column-Swap Trap vs `unionByName()` & Dynamic Checks',
        level: 'practitioner',
        badge: 'Schema Alignment',
        summary:
          'Never assume two upstream batches put columns in identical order—even if they share the exact same column names!',
        bullets: [
          {
            label: 'Positional `union()` Silently Scrambles Columns!',
            detail:
              '`df1.union(df2)` matches by **column index (`0, 1, 2`)**, NOT column name! If `df1` is `(name, age)` and `df2` is `(age, name)`, `union()` quietly stuffs ages into names without raising an error!',
          },
          {
            label: 'Safe Pattern: `unionByName(df2, allowMissingColumns=True)`',
            detail:
              'Matches columns strictly by name regardless of order and automatically fills missing columns in either DataFrame with typed `NULL`s.',
          },
          {
            label: 'Hive Metastore: Managed vs External Tables',
            detail:
              'Spark connected via `.enableHiveSupport()` distinguishes **Managed tables** (Spark owns both metadata and data files; `DROP TABLE` deletes the files!) from **External tables** (`LOCATION "..."`; `DROP TABLE` removes only metastore metadata and preserves underlying S3/HDFS data).',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Always Quarantine Corrupt Records Instead of Silently Dropping Them',
          body: 'With `PERMISSIVE` mode, include `StructField("_corrupt_record", StringType(), True)` in your explicit schema, filter `_corrupt_record IS NOT NULL` into a quarantine path for ops review, and keep only clean records in Silver.',
        },
      },
      {
        title: 'Level 2 (Internals): How Parallel JDBC Partitioning Actually Splits SQL Queries',
        level: 'internals',
        badge: 'Database Extraction',
        summary:
          'Calling `spark.read.jdbc(url, table, properties)` with no partition options creates `numPartitions = 1`—pulling the entire database over ONE TCP socket!',
        bullets: [
          {
            label: 'The Stride Formula Behind `partitionColumn`',
            detail:
              'When you pass `partitionColumn`, `lowerBound`, `upperBound`, and `numPartitions`, Spark computes `stride = (upper - lower) / numPartitions` and fires N parallel SQL queries (`WHERE id < stride`, `WHERE id >= stride AND id < 2*stride`, ..., catching `IS NULL` in partition 0!).',
          },
          {
            label: 'Pushing Custom SQL Aggregation Down to the DB (`dbtable` Subquery)',
            detail:
              'Wrap a SQL query inside parentheses with an alias: `.option("dbtable", "(SELECT id, amount FROM orders WHERE dt >= \'2026-01-01\') AS sub")` so PostgreSQL/Oracle filters before sending bytes over the wire.',
          },
          {
            label: 'Predicates Array Trick for Non-Numeric Columns',
            detail:
              'When there is no evenly distributed numeric/date key, pass an explicit `predicates=["region = \'US\'", "region = \'EU\'", ...]` list to `spark.read.jdbc(...)` so each predicate becomes 1 parallel Spark partition!',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): JDBC Connection Storms, `fetchsize` & Corrupt Quarantine',
        level: 'principal',
        badge: 'Production Safeguards',
        summary:
          'Too much parallelism can DDoS an operational OLTP Postgres/MySQL primary database.',
        bullets: [
          {
            label: 'Protect OLTP Databases (`numPartitions` + `fetchsize` + Read Replicas)',
            detail:
              'Always point Spark JDBC reads at a **read replica**, cap `numPartitions` to `4–16` so you don’t exhaust `max_connections`, and set `fetchsize = 10000` (default PostgreSQL/Oracle JDBC drivers often fetch only `10–100` rows per network round-trip!).',
          },
          {
            label: 'JDBC Write `batchsize` & `truncate` Trap',
            detail:
              'On writes, tune `batchsize` (`1000` default -> `10000`) and set `option("truncate", "true")` with `mode("overwrite")` so Spark truncates rows instead of `DROP TABLE` + losing database indexes, constraints, and permissions!',
          },
          {
            label: 'Dynamic Column Pruning & Null-Column Sweeps',
            detail:
              'Before landing messy vendor feeds, count nulls per column in 1 single pass (`F.count(F.when(F.col(c).isNull(), c))`) instead of calling `df.count()` inside a loop per column!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Parallel JDBC + Corrupt Row Quarantine vs Single-Connection Bottleneck',
      subtitle: 'Reading SQL tables concurrently, routing broken CSV rows safely, and aligning schemas',
      badCode: {
        label: 'Anti-Pattern: 1-Connection JDBC Pull + Positional union() Column Swap',
        code: `# 1) Opens ONE JDBC connection -> pulls 50M rows serially on 1 executor!
orders = spark.read.format("jdbc").option("url", url).option("dbtable", "orders").load()

# 2) Positional union silently mixes up columns if order differs!
# df_a: [id, name] | df_b: [name, id] -> corrupts data with NO error!
merged = df_a.union(df_b)`,
        whySlow:
          'Default JDBC has `numPartitions=1` and tiny `fetchsize`, saturating one socket while leaving the cluster idle; `.union()` ignores column names completely.',
      },
      goodCode: {
        label: 'Production Pattern: Bounded Parallel JDBC + Quarantine + unionByName',
        code: `from pyspark.sql import functions as F
from pyspark.sql.types import StructType, StructField, LongType, StringType, DoubleType

# 1) Parallel JDBC read (8 concurrent bounded ranges + 10k fetchsize)
orders = (
    spark.read.format("jdbc")
    .option("url", jdbc_url)
    .option("dbtable", "(SELECT id, customer_id, amount FROM orders WHERE status = 'PAID') AS t")
    .option("partitionColumn", "id")
    .option("lowerBound", "1")
    .option("upperBound", "50000000")
    .option("numPartitions", "8")
    .option("fetchsize", "10000")
    .load()
)

# 2) PERMISSIVE CSV read with quarantine routing
csv_schema = StructType([
    StructField("id", LongType(), True),
    StructField("amount", DoubleType(), True),
    StructField("_corrupt_record", StringType(), True),
])
raw = (
    spark.read.schema(csv_schema)
    .option("mode", "PERMISSIVE")
    .option("columnNameOfCorruptRecord", "_corrupt_record")
    .csv("s3a://lake/raw_vendor/")
)
quarantine = raw.filter(F.col("_corrupt_record").isNotNull())
clean = raw.filter(F.col("_corrupt_record").isNull()).drop("_corrupt_record")

# 3) Safe name-based union even when batches add/reorder columns
combined = clean.unionByName(orders, allowMissingColumns=True)`,
        whyFast:
          'Distributes JDBC reads across 8 parallel tasks with large fetch batches, isolates malformed records without failing the pipeline, and aligns drifted schemas safely by name.',
      },
    },
    physicalPlan: {
      queryContext: 'Parallel 8-Partition JDBC Scan + Name-Aligned UnionExec',
      lines: [
        {
          indent: 0,
          operator: 'Union [id#0L, amount#1, customer_id#2L]',
          annotation: 'Zero-shuffle narrow union aligned by column name (missing cols padded as NULL)',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: ':- *(1) Filter isnull(_corrupt_record#3)',
          annotation: 'PERMISSIVE clean branch drops malformed rows cleanly to quarantine sink',
          highlight: 'normal',
        },
        {
          indent: 1,
          operator: '+- *(2) Scan JDBCRelation((SELECT ...)) [numPartitions=8]',
          annotation: 'Fires 8 parallel SQL WHERE id bounds concurrently against read replica',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'numPartitions / partitionColumn / lowerBound / upperBound',
        defaultVal: 'numPartitions = 1 (single thread)',
        recommended: '4–16 on indexed numeric/date key against read replica',
        impact: 'Unlocks parallel multi-task JDBC extraction without overwhelming DB connections.',
      },
      {
        key: 'fetchsize',
        defaultVal: 'JDBC driver default (often 10–100)',
        recommended: '5000–10000',
        impact: 'Cuts JDBC network round-trips by 100x when streaming millions of rows.',
      },
      {
        key: 'mode (PERMISSIVE / DROPMALFORMED / FAILFAST)',
        defaultVal: 'PERMISSIVE',
        recommended: 'PERMISSIVE + _corrupt_record quarantine (or FAILFAST for strict SLA)',
        impact: 'Controls whether dirty records are quarantined, dropped, or fail the job.',
      },
    ],
    quiz: [
      {
        id: 'q23-1',
        scenario:
          'You read a 50M-row PostgreSQL table using `spark.read.format("jdbc").option("dbtable", "orders").option("numPartitions", "16").load()`, yet Spark UI shows only 1 task reading slowly. Why?',
        options: [
          'PostgreSQL does not allow 16 connections',
          'Without `partitionColumn`, `lowerBound`, and `upperBound`, Spark ignores `numPartitions` and opens 1 single partition',
          'You forgot to call .cache()',
          'JDBC requires AQE to be disabled',
        ],
        correctIndex: 1,
        explanation:
          '`numPartitions` only bounds parallel SQL range queries when paired with `partitionColumn`, `lowerBound`, and `upperBound` (or an explicit `predicates` array).',
      },
      {
        id: 'q23-2',
        scenario:
          'Batch A has columns `["user_id", "city"]` and Batch B has `["city", "user_id", "tier"]`. What happens if you call `batch_a.union(batch_b)`?',
        options: [
          'Spark aligns columns automatically by name',
          'Spark throws an error because column counts differ (or if counts match, silently swaps values by position!)',
          'Spark runs a full shuffle to sort column names',
          'Spark drops the extra column automatically',
        ],
        correctIndex: 1,
        explanation:
          '`union()` matches strictly by column position and requires matching column counts; always use `unionByName(other, allowMissingColumns=True)` when schemas reorder or evolve.',
      },
    ],
  },
  {
    id: 'shared-variables-rdd',
    number: 26,
    trackId: 'production-lakehouse-ml',
    simulatorId: 'shared-variables-rdd',
    title: 'Broadcast Variables, Accumulators & Key-Value Execution',
    shortTitle: 'Broadcast Vars & Accumulators',
    tagline:
      'Why closures re-send lookup dicts per task, why Accumulators inside .map() double-count on task retries, and reduceByKey vs groupByKey.',
    difficulty: 'Practitioner',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 14,
    sparkVersions: 'Spark 1.x – 4.0',
    zeroAnalogy:
      'Closure variables are like stuffing a heavy 50-page price catalog into every single delivery envelope (5,000 envelopes = 250,000 pages!). A **Broadcast Variable** nails ONE laminated catalog to each warehouse wall (`TorrentBroadcast`) so every worker reads it locally. An **Accumulator** is a shared tally counter workers mail back to the Driver—just don’t tally inside lazy drafts that might be redone!',
    mentalModel:
      'Spark provides two distributed shared variables: **Broadcast Variables** (`sc.broadcast(obj)` — read-only, shipped once per Executor via P2P TorrentBroadcast) and **Accumulators** (`sc.longAccumulator()` — write-only associative counters on workers, readable ONLY on Driver, guaranteed exact-once ONLY inside Actions).',
    scaleImpact:
      'Eliminates task-closure bloat and Driver serialization bottlenecks, prevents silent double-counting in metrics, and cuts Pair-RDD shuffle traffic by 90% with map-side combiners.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Broadcast Variables vs Python Closures',
        level: 'zero',
        badge: 'Shared Lookup Basics',
        summary:
          'Any Python variable you reference inside an RDD function or UDF gets copied into every single Task closure—unless you wrap it in `sc.broadcast()`.',
        bullets: [
          {
            label: 'Why Closures Hurt at Scale',
            detail:
              'If a lookup dict is `40 MB` and Stage 1 has `2,000` tasks, referencing the raw dict ships `40 MB × 2,000 = 80 GB` across the network from the Driver!',
          },
          {
            label: 'How `sc.broadcast(obj)` Solves It',
            detail:
              '`b = spark.sparkContext.broadcast(my_dict)` splits the read-only value into chunks, replicates it efficiently once per Executor node, and lets every task read `b.value` from local RAM.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Accumulators & The Lazy Transformation Double-Count Trap',
        level: 'practitioner',
        badge: 'Correctness Guardrail',
        summary:
          'Accumulators let workers increment counters (like malformed record counts) without running a separate `.count()` job—IF you follow one strict rule.',
        bullets: [
          {
            label: 'Workers Add Only; Only the Driver Reads `.value`',
            detail:
              'Tasks call `acc.add(1)` on Executors; tasks CANNOT read `acc.value`. Only the Driver program inspects `acc.value` after an Action finishes (and named accumulators appear directly in Spark UI!).',
          },
          {
            label: 'Never Update an Accumulator Inside `.map()` or `.filter()` for Exact Counts!',
            detail:
              'If a task fails mid-stage and retries, or Speculative Execution runs a backup copy, or two downstream Actions trigger re-evaluation without caching, a transformation accumulator counts the same rows **2x or 3x**! Inside an Action like `.foreachPartition()`, Spark guarantees exact single-count updates.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Prefer Built-In SQL / DataFrame Filters Over Accumulators When Possible',
          body: 'Use accumulators for lightweight debugging/audit telemetry inside Actions. For business counts, DataFrame `.agg()` or `PERMISSIVE` quarantine tables are always exact and resilient across retries.',
        },
      },
      {
        title: 'Level 2 (Internals): `reduceByKey` Map-Side Combiners & `mapPartitions` Pooling',
        level: 'internals',
        badge: 'Low-Level Efficiency',
        summary:
          'When you drop down to RDDs or custom Python partition processing, two patterns decide whether your job finishes in seconds or crashes.',
        bullets: [
          {
            label: '`reduceByKey()` vs `groupByKey()` (Plus `aggregateByKey` / `combineByKey`)',
            detail:
              '`groupByKey()` shuffles EVERY unaggregated `(k, v)` pair over the network before reducing—risking OOM on hot keys. `reduceByKey()`, `aggregateByKey()`, and `combineByKey()` perform a **map-side combine** inside each partition BEFORE network exchange, shrinking shuffle bytes dramatically.',
          },
          {
            label: '`mapPartitions()` / `foreachPartition()` for DB Connections',
            detail:
              'Opening a Redis/Postgres client inside `map()` or `foreach()` opens 1,000,000 connections (1 per row!). `foreachPartition(fn)` runs once per partition so you open 1 pooled connection per batch.',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `TorrentBroadcast`, Kryo Serialization & Deploy Modes',
        level: 'principal',
        badge: 'Cluster Mechanics',
        summary:
          'Understanding how Spark moves bytes across nodes, serializes custom JVM objects, and places the Driver.',
        bullets: [
          {
            label: 'How `TorrentBroadcast` Scales Without Driver Chokepoints',
            detail:
              'Instead of the Driver uploading a `100 MB` broadcast object to 200 Executors sequentially (20 GB out of 1 NIC!), `TorrentBroadcast` splits it into `4 MB` blocks (`spark.broadcast.blockSize`) so Executors fetch and share blocks peer-to-peer like BitTorrent!',
          },
          {
            label: 'Kryo Serialization (`KryoSerializer`) & `spark-submit` Deploy Modes',
            detail:
              'For RDD/JVM custom objects, `spark.serializer = org.apache.spark.serializer.KryoSerializer` is 5x–10x faster and smaller than default Java serialization. In production, always submit with **`--deploy-mode cluster`** (Driver inside cluster, survives laptop disconnect) rather than `client` mode.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Broadcast + Action Accumulator + Partition Pooling vs Closure & Retry Traps',
      subtitle: 'Zero-duplication telemetry and O(nodes) broadcast sharing instead of O(tasks) closures',
      badCode: {
        label: 'Anti-Pattern: Giant Closure + Transformation Accumulator + groupByKey',
        code: `big_lookup = load_50mb_dict()  # Copied inside EVERY task closure!
bad_acc = sc.accumulator(0)

def parse_row(r):
    if r["amt"] is None:
        bad_acc.add(1)  # BUG: double-counts on retries or 2nd action!
    return (r["dept"], big_lookup.get(r["code"], 0))

# Also shuffles EVERY raw value across network via groupByKey!
totals = rdd.map(parse_row).groupByKey().mapValues(sum)`,
        whySlow:
          'Re-serializes `big_lookup` on every task, risks double-counting `bad_acc` on task retries, and floods the shuffle network with uncombined values.',
      },
      goodCode: {
        label: 'Production Pattern: sc.broadcast() + foreachPartition Action + Map-Side Combine',
        code: `# 1) Broadcast once per Executor node via TorrentBroadcast
b_lookup = spark.sparkContext.broadcast(load_50mb_dict())
bad_acc = spark.sparkContext.longAccumulator("bad_amount_rows")

# 2) Map-side combine with reduceByKey (or DataFrame groupBy!)
dept_totals = (
    rdd.map(lambda r: (r["dept"], b_lookup.value.get(r["code"], 0)))
       .reduceByKey(lambda a, b: a + b)
)

# 3) Exact-once accumulator + 1 pooled connection per partition inside Action
def audit_partition(rows_iter):
    for r in rows_iter:
        if r["amt"] is None:
            bad_acc.add(1)

df.foreachPartition(audit_partition)
print("Exact bad rows:", bad_acc.value)
b_lookup.unpersist()  # Clean up Executor BlockManager RAM when finished`,
        whyFast:
          'Ships the lookup table only once per node, collapses shuffle traffic locally before exchange, and guarantees exact accumulator counts inside the Action.',
      },
    },
    physicalPlan: {
      queryContext: 'TorrentBroadcast + Map-Side ReduceByKey Combiner + Action Telemetry',
      lines: [
        {
          indent: 0,
          operator: 'Action: foreachPartition / collect() -> Driver merges LongAccumulator',
          annotation: 'Action boundary ensures failed/speculative task retries never double-count',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: '+- ShuffleExchange (reduceByKey post-combiner)',
          annotation: 'Only 1 partial sum per key per partition crosses the network',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- MapPartitions + TorrentBroadcast.value (4 MB P2P chunks)',
          annotation: 'Reads shared lookup directly from Executor BlockManager RAM',
          highlight: 'codegen',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.broadcast.blockSize',
        defaultVal: '4m',
        recommended: '4m–16m',
        impact: 'Block chunk size used by `TorrentBroadcast` peer-to-peer distribution.',
      },
      {
        key: 'spark.serializer',
        defaultVal: 'JavaSerializer',
        recommended: 'org.apache.spark.serializer.KryoSerializer',
        impact: 'Up to 10x faster, smaller binary serialization for RDDs, shuffles, and custom objects.',
      },
      {
        key: 'spark.speculation',
        defaultVal: 'false',
        recommended: 'true (only when idempotent sinks & action-only accumulators are used)',
        impact: 'Launches backup tasks for slow stragglers—exposing transformation accumulator bugs if misused.',
      },
    ],
    quiz: [
      {
        id: 'q24-1',
        scenario:
          'You update a `LongAccumulator` inside `df.rdd.map(...)`, then run `.count()` and `.saveAsTextFile()` on that uncached RDD. Why is the accumulator value roughly 2x the real row count?',
        options: [
          'Accumulators reset randomly',
          'Because `.map()` is lazy and uncached, calling two Actions re-runs the transformation twice, incrementing the accumulator twice!',
          'Py4J multiplies integers by 2',
          'Broadcast variables interfered with the accumulator',
        ],
        correctIndex: 1,
        explanation:
          'Spark only guarantees single-update accumulator semantics inside Actions; lazy transformations re-execute on every uncached Action and on task retries.',
      },
      {
        id: 'q24-2',
        scenario:
          'Why is `rdd.reduceByKey(add)` dramatically faster and safer than `rdd.groupByKey().mapValues(sum)` on 1 billion pairs?',
        options: [
          'groupByKey runs on the Driver',
          'reduceByKey performs map-side partial combining within each partition BEFORE shuffling across the network, whereas groupByKey shuffles every raw record',
          'reduceByKey skips lazy evaluation',
          'groupByKey cannot use multiple cores',
        ],
        correctIndex: 1,
        explanation:
          'Map-side combining shrinks shuffle volume from millions of raw values per key down to 1 pre-combined value per partition.',
      },
    ],
  },
  {
    id: 'databricks-1tb-playbook',
    number: 27,
    trackId: 'production-lakehouse-ml',
    simulatorId: 'databricks-1tb-playbook',
    title: 'Databricks Architecture, Unity Catalog & 1 TB Sizing Playbook',
    shortTitle: 'Databricks & 1 TB Math',
    tagline:
      'Control Plane vs Data Plane, Unity Catalog 3-level governance, SCD Type 1/2 incremental loads, and defensible 1 TB cluster & wave math.',
    difficulty: 'Principal / 40-Yr Master',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 17,
    sparkVersions: 'Spark 3.5+ · DBR · Delta',
    zeroAnalogy:
      'Think of Databricks as a remote restaurant kitchen: the **Control Plane** is the management tablet taking orders, checking security badges (Unity Catalog), and scheduling shifts—while the **Data Plane** is the physical kitchen inside YOUR building where your own ingredients (S3 / ADLS storage) stay private and Spark chefs cook 1 TB of orders in steady waves!',
    mentalModel:
      'At ~1 TB scale, performance reduces to four numbers: split size (`T ≈ 1 TB / 256 MB ≈ 3,906 tasks`), waves (`R = T / (E × C)`), memory budget (`4–5 cores/exec`, `10g heap`, `20% overhead`), and Delta storage layout (`OPTIMIZE` + `ZORDER` + idempotent `MERGE` for SCD Type 1/2).',
    scaleImpact:
      'Eliminates arbitrary cluster over-provisioning, cuts cloud DBU spend without hurting SLAs, and makes incremental CDC and SCD Type 2 pipelines idempotent on retries.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Control Plane vs Data Plane, Clusters & Runtimes',
        level: 'zero',
        badge: 'Databricks Fundamentals',
        summary:
          'Databricks wraps Apache Spark with managed clusters, notebooks, Git Repos, Workflows, SQL Warehouses, and Photon acceleration.',
        bullets: [
          {
            label: 'Control Plane (Brain) vs Data Plane (Muscles)',
            detail:
              'The **Control Plane** (hosted by Databricks) handles workspace UI, notebooks, job schedules, and auth. The **Data Plane** runs inside YOUR cloud account (AWS VPC / Azure VNet / GCP) where Spark clusters read your S3/ADLS/GCS buckets directly—your raw data never leaves your cloud!',
          },
          {
            label: 'All-Purpose vs Job Clusters vs Cluster Pools',
            detail:
              'Use **All-Purpose clusters** for interactive notebook exploration (with auto-termination). Use **Job clusters** (cheaper DBU rate!) for scheduled production workflows—they spin up fresh and terminate on completion. **Cluster Pools** keep warm idle VMs ready to slash cluster boot time from ~5 minutes to seconds.',
          },
          {
            label: 'DBR, Photon & Unity Catalog 3-Level Namespace',
            detail:
              '**Databricks Runtime (DBR)** bundles optimized Spark + Delta + ML libraries (`DBR ML`), while **Photon** replaces JVM execution on hot SQL/Delta ops with vectorized C++ SIMD loops. **Unity Catalog** governs `catalog.schema.table` assets centrally with RBAC, column masking, and automatic table-to-column lineage.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Defensible 1 TB Sizing Math & Golden Config Bundle',
        level: 'practitioner',
        badge: '1 TB Capacity Math',
        summary:
          'Stop guessing cluster sizes in design reviews—derive task count, executor waves, and memory cleanly from first principles.',
        bullets: [
          {
            label: 'Step 1 — Input Task Math (`1 TB = 1,000,000 MB`)',
            detail:
              'Aim for `128–256 MB` columnar splits (`spark.sql.files.maxPartitionBytes`). At `128 MB`, 1 TB creates `~7,813` tasks (`1 TiB = ~8,192`); at `256 MB`, `~3,906` tasks. Combine tiny files with `openCostInBytes = 4 MB`.',
          },
          {
            label: 'Step 2 — Wave Formula (`T ≈ E × C × R`)',
            detail:
              'Keep **`4–5` cores per executor** (too many cores cause GC/I/O contention; too few waste JVM overhead). With `E = 100` executors × `C = 5` cores (`500` slots), `8,000` tasks finish cleanly in `R = 8000 / 500 = 16` short waves—no need for 1,600 executors!',
          },
          {
            label: 'Step 3 — Memory Budget & Shuffle Baseline',
            detail:
              'Budget `~1.5–2 GB` heap per core (`10g` for 5 cores) + **`20–25%` `memoryOverhead`** (`2g`) for off-heap, shuffle, and Python workers. Start `spark.sql.shuffle.partitions = 1000` (`~1–2×` cores) with **AQE enabled** (`coalescePartitions` + `skewJoin`).',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Incremental Loads, Idempotency & SCD Type 1 vs Type 2',
        level: 'internals',
        badge: 'Production Data Modeling',
        summary:
          'How reliable Lakehouse pipelines ingest incremental deltas without creating duplicates on retries or losing history on late arrivals.',
        bullets: [
          {
            label: 'Watermarks, Deduplication & Idempotent `MERGE INTO`',
            detail:
              'Persist the high-watermark **only after** target commit succeeds. Read a small overlap window for late arrivals, deduplicate incoming batches deterministically by business key (`row_number` with `updated_at` + tie-breaker!), and guard `MERGE` updates with `source.updated_at >= target.updated_at` so stale retries never overwrite newer state!',
          },
          {
            label: 'SCD Type 1 vs SCD Type 2 in Delta Lake',
            detail:
              '**SCD Type 1** overwrites attributes in place (no history). **SCD Type 2** preserves full history by expiring changed active rows (`is_current = false, effective_end = src.ts`) and inserting new active versions (`is_current = true, effective_end = 9999-12-31`).',
          },
        ],
        callout: {
          type: 'performance',
          title: '5-Point Dry-Run Sanity Check Before Pressing Run at 1 TB',
          body: 'Verify: (1) Input tasks > total cores so no core idles; (2) No skew in `explain("formatted")` / Spark UI; (3) Shuffle spill stays near 0; (4) Small files compacted (`OPTIMIZE` to ~1 GB); (5) Broadcast dims fit safely without Driver OOM.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Cloud Security, Cost Efficiency & Governance',
        level: 'principal',
        badge: 'Enterprise Architecture',
        summary:
          'Securing Azure/AWS Databricks pipelines and optimizing $/TB throughput.',
        bullets: [
          {
            label: 'Azure / Cloud Security Blueprint',
            detail:
              'Authenticate via **Microsoft Entra ID Managed Identities / Service Principals** with least privilege, store credentials in **Azure Key Vault** (never hardcoded in notebooks!), enforce **Unity Catalog** fine-grained ACLs, isolate networks via Private Link/VNet injection, and enable audit logging.',
          },
          {
            label: 'Throughput vs Dollar Efficiency (`(rows/sec) / ($/hr)`)',
            detail:
              'Doubling executors rarely halves wall-clock time due to shuffle sync and Amdahl’s Law. Often an autoscaling pool (`minExecutors=20, maxExecutors=200`) with Spot workers + Job cluster pricing delivers 2x better `rows per dollar` than a massive static cluster.',
          },
        ],
      },
    ],
    codeExample: {
      title: '1 TB Golden Config Bundle & Idempotent Late-Safe Delta Merge',
      subtitle: 'Defensible cluster settings plus deduplicated incremental upsert guarding against stale retries',
      badCode: {
        label: 'Anti-Pattern: Unbounded MERGE With Duplicate Source Keys + 200 Default Partitions',
        code: `# 1) 200 default shuffle partitions on 1 TB = 5 GB/partition -> heavy disk spill!
# 2) Merging raw source directly fails with DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW
#    if source contains duplicate keys, or overwrites newer state with late data!
spark.sql("""
  MERGE INTO cat.gold.customers t USING raw_batch s ON t.cust_id = s.cust_id
  WHEN MATCHED THEN UPDATE SET *
  WHEN NOT MATCHED THEN INSERT *
""")`,
        whySlow:
          '200 shuffle partitions spill gigabytes per task on 1 TB data; undeduplicated source batches break Delta MERGE or corrupt historical state when late records replay.',
      },
      goodCode: {
        label: 'Production Pattern: 1 TB Golden Configs + Deterministic Dedup + Late-Safe Merge',
        code: `from pyspark.sql import functions as F
from pyspark.sql.window import Window

# 1) Golden 1 TB Spark/Databricks Config Bundle
spark.conf.set("spark.sql.files.maxPartitionBytes", 256 * 1024 * 1024)  # ~3,906 tasks/TB
spark.conf.set("spark.sql.files.openCostInBytes", 4 * 1024 * 1024)
spark.conf.set("spark.sql.shuffle.partitions", "1000")                  # AQE coalesces down
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.autoBroadcastJoinThreshold", 20 * 1024 * 1024)

# 2) Deduplicate incoming CDC batch deterministically with tie-breaker
w = Window.partitionBy("cust_id").orderBy(
    F.col("updated_at").desc_nulls_last(), F.col("seq_no").desc()
)
dedup_src = (
    raw_batch.withColumn("_rn", F.row_number().over(w))
             .filter("_rn = 1").drop("_rn")
)
dedup_src.createOrReplaceTempView("src_dedup")

# 3) Idempotent MERGE guarding against stale out-of-order updates
spark.sql("""
  MERGE INTO cat.gold.customers t USING src_dedup s ON t.cust_id = s.cust_id
  WHEN MATCHED AND s.updated_at >= t.updated_at THEN UPDATE SET *
  WHEN NOT MATCHED THEN INSERT *
""")
spark.sql("OPTIMIZE cat.gold.customers ZORDER BY (cust_id)")`,
        whyFast:
          'Splits 1 TB into balanced 256 MB slices, lets AQE collapse 1,000 shuffle bins cleanly, makes MERGE retry-safe against duplicate or late records, and compacts files for skipping.',
      },
    },
    physicalPlan: {
      queryContext: '1 TB Workload: 256 MB Split -> AQE Coalesce/Skew -> Unity Catalog Delta Commit',
      lines: [
        {
          indent: 0,
          operator: 'Execute MergeIntoCommand (Unity Catalog: cat.gold.customers)',
          annotation: 'Validates Entra ID / RBAC ACLs and commits atomic _delta_log JSON',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: '+- AdaptiveSparkPlan isFinalPlan=true (AQE Coalesce + SkewJoin)',
          annotation: 'Merges 1,000 baseline shuffle partitions down to ~128 MB output targets',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- FileScan parquet [maxPartitionBytes=256m -> ~3,906 tasks]',
          annotation: 'Runs in ~8 waves across 100 executors × 5 cores (10g heap + 2g overhead)',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.files.maxPartitionBytes',
        defaultVal: '134217728 (128 MB)',
        recommended: '268435456 (256 MB) for 1 TB columnar tables',
        impact: 'Halves task scheduling count from ~7,813 to ~3,906 per TB while keeping tasks fast.',
      },
      {
        key: 'spark.executor.cores / memory / memoryOverhead',
        defaultVal: 'Cluster dependent',
        recommended: '5 cores · 10g heap · 2g overhead (~20%)',
        impact: 'Balances HDFS/S3 I/O concurrency, low G1GC pauses, and headroom for Photon/Python/shuffle.',
      },
      {
        key: 'spark.databricks.photon.enabled',
        defaultVal: 'DBR Photon runtime option',
        recommended: 'true for SQL / Delta MERGE / heavy Parquet aggregations',
        impact: 'Executes columnar operators in native vectorized C++ instead of JVM bytecode.',
      },
    ],
    quiz: [
      {
        id: 'q25-1',
        scenario:
          'You need to process 1 TB (`~1,000,000 MB`) of Parquet data using `256 MB` splits on a cluster of `50` executors with `5` cores each. Roughly how many input tasks and concurrent waves will execute?',
        options: [
          '250 tasks in 1 wave',
          '~3,906 input tasks running in ~16 waves (3,906 ÷ 250 slots)',
          '100,000 tasks in 400 waves',
          '1 task because Parquet is not splittable',
        ],
        correctIndex: 1,
        explanation:
          '1,000,000 MB ÷ 256 MB ≈ 3,906 tasks. With 50 × 5 = 250 total core slots, 3,906 ÷ 250 ≈ 15.6 (~16) execution waves.',
      },
      {
        id: 'q25-2',
        scenario:
          'Why should an idempotent `MERGE INTO` include `WHEN MATCHED AND source.updated_at >= target.updated_at` and deduplicate the incoming batch first?',
        options: [
          'To skip Catalyst optimization',
          'To prevent MERGE failures when the source has duplicate keys and prevent older late-arriving records from overwriting newer target state',
          'Because Delta Lake cannot update rows without timestamps',
          'To disable Time Travel history',
        ],
        correctIndex: 1,
        explanation:
          'Delta MERGE throws an ambiguity error if multiple source rows match one target row, and a timestamp/sequence guard guarantees out-of-order late rows cannot regress fresher state.',
      },
    ],
  },
  {
    id: 'mllib-pipelines',
    number: 28,
    trackId: 'production-lakehouse-ml',
    simulatorId: 'mllib-pipelines',
    title: 'PySpark MLlib: Feature Pipelines, Sparse Vectors & Model Tuning',
    shortTitle: 'MLlib Feature Pipelines',
    tagline:
      'Transformers vs Estimators, why SparseVector saves 90%+ RAM over DenseVector, preventing train/test leakage with Pipeline, and CrossValidator.',
    difficulty: 'Practitioner',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Imagine packing a luggage checklist of 10,000 possible items where you only actually brought 3 things (`passport`, `laptop`, `charger`). A **DenseVector** writes out all 10,000 lines (`[0,0,1,0,0...]`); a **SparseVector** writes a tiny sticky note: `"out of 10,000 slots, only #42=1, #88=1, #901=1"`! And an ML **Pipeline** is a sealed assembly line so test data goes through the exact same prep steps without peeking at test answers.',
    mentalModel:
      'Spark MLlib (`pyspark.ml`) operates directly on DataFrames using **Transformers** (`transform(df) -> df`, stateless like `Tokenizer`/`VectorAssembler`) and **Estimators** (`fit(train_df) -> Model`, stateful like `StringIndexer`/`StandardScaler`/`GBTClassifier`). Always wrap both inside a `Pipeline` and call `.fit()` ONLY on `train_df`!',
    scaleImpact:
      'Scales feature engineering and tree/linear training across terabytes without `.toPandas()` OOMs, avoids 10x–100x sparse matrix RAM bloat, and eliminates train-test data leakage.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): When to Use Spark MLlib vs Pandas + Scikit-Learn',
        level: 'zero',
        badge: 'ML Scale Decision',
        summary:
          'Do NOT use distributed Spark MLlib when your prepared training set fits in single-machine RAM—and DO use it when features or training rows exceed single-node limits!',
        bullets: [
          {
            label: 'Rule of Thumb: Big Feature Prep + Small Training vs Big Training',
            detail:
              'If Spark aggregates 5 TB of raw logs down to a 2 GB feature table, `.toPandas()` + XGBoost/Scikit-Learn on one large driver/GPU box is faster! When training data itself is tens/hundreds of GBs or you score terabytes daily in-cluster, `pyspark.ml` keeps everything distributed.',
          },
          {
            label: 'Built-In Exploratory Stats (`describe`, `stat.cov`, `stat.corr`, `stat.crosstab`)',
            detail:
              'Before training, compute distributed summary statistics, Pearson correlation (`df.stat.corr("a", "b")`), covariance, and contingency tables (`crosstab`) across billions of rows without pulling data to the Driver.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Transformers, Estimators & `Pipeline` Leakage Prevention',
        level: 'practitioner',
        badge: 'Pipeline Architecture',
        summary:
          'Every Spark MLlib workflow encodes features into a single numeric `Vector` column named `features` using reproducible stages.',
        bullets: [
          {
            label: 'Transformer vs Estimator',
            detail:
              'A **Transformer** (`Tokenizer`, `Binarizer`, `VectorAssembler`, or a fitted `Model`) implements `.transform(df)`. An **Estimator** (`StringIndexer`, `OneHotEncoder`, `IDF`, `StandardScaler`, `LogisticRegression`, `RandomForestClassifier`) implements `.fit(df)` and returns a Transformer (`PipelineModel`).',
          },
          {
            label: 'Zero-Leakage Train/Test Split (`randomSplit`)',
            detail:
              'Call `train_df, test_df = df.randomSplit([0.8, 0.2], seed=42)` FIRST, then run `model = pipeline.fit(train_df)`. Fitting `StandardScaler` or `StringIndexer` on the full dataset leaks test distribution statistics into training!',
          },
          {
            label: 'Text Features (`Tokenizer` → `HashingTF` → `IDF`)',
            detail:
              'Tokenize raw text into word arrays, hash term frequencies into fixed-size sparse buckets (`HashingTF`), and weight rare informative terms (`IDF`) seamlessly across partitions.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `SparseVector` vs `DenseVector` Memory Physics',
        level: 'internals',
        badge: 'Vector Layout',
        summary:
          '`VectorAssembler` automatically switches between dense and sparse representation depending on which takes fewer bytes!',
        bullets: [
          {
            label: 'Inside `DenseVector` vs `SparseVector`',
            detail:
              '`Vectors.dense(1.0, 0.0, 0.0, 0.0, 2.0)` stores an array of ALL 5 `double` floats (`40 bytes`). `Vectors.sparse(5, [0, 4], [1.0, 2.0])` stores only `(size, int[] indices, double[] values)`. For 20,000 one-hot or TF-IDF features with 10 non-zeros, SparseVector cuts memory by **>99%**!',
          },
          {
            label: 'Pitfall: Dense Mistake on Sparse Data',
            detail:
              'Converting high-dimensional `SparseVector` outputs to dense numpy arrays inside a UDF or calling `.toArray()` on 50,000-wide TF-IDF columns explodes Executor RAM instantly.',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'Always Cache `train_df` Before Iterative ML Algorithms!',
          body: 'Logistic Regression, ALS, KMeans, and GBT loop over the assembled feature DataFrame 10–100+ times. Calling `assembled_train.cache()` (or persisting) before `.fit()` prevents recomputing upstream joins and regexes every iteration!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `CrossValidator`, `PipelineModel` Persistence & Distributed Scoring',
        level: 'principal',
        badge: 'Production MLOps',
        summary:
          'Tuning hyperparameters cleanly without OOMs and serving Spark `PipelineModel` reliably in batch or streaming.',
        bullets: [
          {
            label: 'Hyperparameter Tuning (`ParamGridBuilder` + `CrossValidator` / `TrainValidationSplit`)',
            detail:
              '`CrossValidator(numFolds=3)` fits `folds × grid_size` models! For massive datasets, prefer `TrainValidationSplit(trainRatio=0.8)` (1 fit per param combo instead of K folds) and tune `parallelism` carefully so concurrent models don’t oversubscribe Executor memory.',
          },
          {
            label: 'Portable Scoring (`model.write().overwrite().save(...)` + MLflow)',
            detail:
              'Save the entire fitted `PipelineModel` (feature preprocessing + trained classifier together!) to S3/Delta/MLflow. At inference time, `PipelineModel.load(path).transform(live_stream_df)` scores batch or Structured Streaming rows in one narrow vectorized pass!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Leakage-Free MLlib Feature Pipeline vs Dense Pre-Fit Leakage Trap',
      subtitle: 'Assembling sparse categorical/numeric features, caching train splits, and avoiding test leakage',
      badCode: {
        label: 'Anti-Pattern: Fitting Scaler/Indexer Before Split + Uncached Iterative Training',
        code: `# 1) DATA LEAKAGE: Fits StringIndexer & StandardScaler on ALL data (including test!)
idx_model = StringIndexer(inputCol="city", outputCol="city_idx").fit(full_df)
scaled_df = StandardScaler(inputCol="raw_vec", outputCol="features").fit(idx_model.transform(full_df)).transform(...)

train_df, test_df = scaled_df.randomSplit([0.8, 0.2])
# 2) Re-reads & re-parses CSV/joins on EVERY gradient descent iteration!
lr_model = LogisticRegression().fit(train_df)`,
        whySlow:
          'Fitting preprocessing transformers before splitting leaks test-set mean/variance into training; failing to cache assembled features makes iterative optimization re-scan disk every epoch.',
      },
      goodCode: {
        label: 'Production Pattern: Leakage-Free Pipeline + Sparse OHE + Cached Train Split',
        code: `from pyspark.ml import Pipeline, PipelineModel
from pyspark.ml.feature import StringIndexer, OneHotEncoder, VectorAssembler, StandardScaler
from pyspark.ml.classification import LogisticRegression
from pyspark.ml.evaluation import BinaryClassificationEvaluator

# 1) Split FIRST (zero leakage) and keep raw columns intact
train_df, test_df = df.randomSplit([0.8, 0.2], seed=42)
train_df.cache()  # Materialized once across all training iterations!

# 2) Build end-to-end Pipeline (categoricals -> sparse OHE + numerics -> scaled vector -> model)
indexer = StringIndexer(inputCol="city", outputCol="city_idx", handleInvalid="keep")
ohe = OneHotEncoder(inputCols=["city_idx"], outputCols=["city_ohe"])  # emits SparseVector!
assembler = VectorAssembler(inputCols=["city_ohe", "age", "tenure_days"], outputCol="raw_features")
scaler = StandardScaler(inputCol="raw_features", outputCol="features", withMean=False)  # preserves sparsity!
clf = LogisticRegression(featuresCol="features", labelCol="churned", maxIter=20)

pipeline = Pipeline(stages=[indexer, ohe, assembler, scaler, clf])
model = pipeline.fit(train_df)

preds = model.transform(test_df)
auc = BinaryClassificationEvaluator(labelCol="churned").evaluate(preds)
model.write().overwrite().save("s3a://models/churn_pipeline_v1/")
train_df.unpersist()`,
        whyFast:
          'Prevents train-test data leakage, keeps OneHotEncoder & StandardScaler (`withMean=False`) memory-lean via `SparseVector`, caches features across solver epochs, and exports a single portable `PipelineModel`.',
      },
    },
    physicalPlan: {
      queryContext: 'Distributed MLlib Pipeline.fit(train_df) -> Cached SparseVectors -> PipelineModel.transform',
      lines: [
        {
          indent: 0,
          operator: 'PipelineModel.transform(test_df) -> Narrow Vector Scoring',
          annotation: 'Applies learned StringIndexer map, OHE, Scaler & weights per row with 0 shuffle',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- LogisticRegression.fit() · Iterative TreeReduce / AllReduce',
          annotation: 'Aggregates distributed gradient vectors cleanly from cached partitions',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- InMemoryTableScan [features: SparseVector, churned: int]',
          annotation: 'Cached SparseVector batches stay compact in Unified Storage memory',
          highlight: 'broadcast',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'handleInvalid="keep" (StringIndexer)',
        defaultVal: '"error"',
        recommended: '"keep" or "skip" in production',
        impact: 'Prevents batch/streaming scoring pipelines from crashing when an unseen category appears in production.',
      },
      {
        key: 'withMean=False (StandardScaler)',
        defaultVal: 'false',
        recommended: 'false for high-dimensional SparseVectors',
        impact: 'Centering (`withMean=True`) turns every zero into a non-zero float, blowing up SparseVectors into DenseVectors!',
      },
      {
        key: 'parallelism (CrossValidator)',
        defaultVal: '1',
        recommended: '2–4 carefully bounded on large clusters',
        impact: 'Trains multiple hyperparameter candidates concurrently without overwhelming Executor RAM.',
      },
    ],
    quiz: [
      {
        id: 'q26-1',
        scenario:
          'You apply `StandardScaler(withMean=True, withStd=True)` right after a 20,000-column `OneHotEncoder` + `VectorAssembler`, and your Executors suddenly OOM. Why?',
        options: [
          'OneHotEncoder is deprecated in Spark',
          'Subtracting the non-zero mean (`withMean=True`) converts every 0.0 into a non-zero float, forcing Spark to densify every `SparseVector` into 20,000-element `DenseVector` arrays!',
          'VectorAssembler drops rows when withMean=True',
          'StandardScaler triggers a broadcast join',
        ],
        correctIndex: 1,
        explanation:
          'SparseVectors save memory by skipping zeros. Setting `withMean=True` shifts all zeros to `-mean/std`, destroying sparsity and multiplying memory 100x.',
      },
      {
        id: 'q26-2',
        scenario:
          'Why should `handleInvalid="keep"` be set on `StringIndexer` inside production scoring pipelines?',
        options: [
          'It deletes null rows silently',
          'Without `"keep"` (or `"skip"`), encountering a brand-new category in `test_df` or live production data throws a `SparkException` at inference time',
          'It speeds up Catalyst codegen',
          'It converts strings to timestamps',
        ],
        correctIndex: 1,
        explanation:
          'Default `handleInvalid="error"` fails the job as soon as an unseen category value appears outside the training set; `"keep"` safely maps unseen values to an extra bucket index.',
      },
    ],
  },
  {
    id: 'graph-analytics-spark',
    number: 29,
    trackId: 'production-lakehouse-ml',
    simulatorId: 'graph-analytics-spark',
    title: 'Graph Analytics in Spark: GraphX, GraphFrames, Motifs & PageRank',
    shortTitle: 'GraphX & GraphFrames',
    tagline:
      'Modeling connected networks with Vertices (`id`) & Edges (`src`, `dst`), GraphX RDDs vs GraphFrames DataFrames, structural Motif Finding, and PageRank checkpoints.',
    difficulty: 'Practitioner',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 13,
    sparkVersions: 'Spark 2.x – 4.0 · GraphFrames',
    zeroAnalogy:
      'SQL tables keep every person’s profile in one spreadsheet and transfers in another—asking *"Find 3 people sending money in a closed triangle loop"* requires painful multi-join SQL spaghetti! **GraphFrames** snaps those two tables directly into nodes (`id`) and arrows (`src -> dst`) so Spark discovers rings (`(a)-[e1]->(b); (b)-[e2]->(a)`), social influencers (**PageRank**), and isolated fraud clusters (**Connected Components**) across billions of relationships!',
    mentalModel:
      'Spark supports graph processing through legacy **GraphX** (Scala/Java RDD-based `VertexRDD` & `EdgeRDD` with low-level Pregel supersteps) and **GraphFrames** (PySpark/DataFrame-based wrapper running Catalyst joins for pattern motifs while delegating heavy graph algorithms cleanly to GraphX!).',
    scaleImpact:
      'Powers batch fraud-ring detection, entity resolution (`connectedComponents`), web/citation authority ranking (`pageRank`), and supply-chain hop traversal at billion-edge scale without exporting data to standalone graph servers.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Vertices, Directed Edges & GraphX vs GraphFrames',
        level: 'zero',
        badge: 'Graph Foundations',
        summary:
          'Every graph needs just two DataFrames adhering to three magic column names: **`id`** on vertices and **`src` + `dst`** on edges.',
        bullets: [
          {
            label: 'GraphX (Scala RDD) vs GraphFrames (Python + Catalyst DataFrames)',
            detail:
              '**GraphX** ships inside Spark Core (`VertexRDD`, `EdgeRDD`, triplet view) but supports Scala/Java RDDs only—no Python or SQL! **GraphFrames** (`--packages graphframes:...`) brings full PySpark DataFrame queries, degree aggregations (`inDegrees`, `outDegrees`, `degrees`), and Spark SQL optimization while delegating iterative algorithms under the hood.',
          },
          {
            label: 'Wait: Spark Is NOT a Real-Time Graph Database (OLAP vs OLTP)',
            detail:
              'Use **Spark GraphFrames** for offline full-graph analytics, PageRank, fraud batch discovery, and network ML features. Use **Neo4j / Amazon Neptune** when an API needs `< 10 ms` real-time 2-hop lookups per user request.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Structural Motif Finding & Graph Degrees',
        level: 'practitioner',
        badge: 'Pattern Queries',
        summary:
          'Instead of hand-writing complex 3-way SQL self-joins, GraphFrames compiles intuitive ASCII graph expressions straight into Catalyst plans.',
        bullets: [
          {
            label: 'Motif Syntax: `g.find("(a)-[e1]->(b); (b)-[e2]->(a)")`',
            detail:
              'Anonymous edges use `()-[]->()`; negation `!` excludes unwanted links (`!(b)-[]->(a)` finds missing return links); parentheses bind named aliases you can filter downstream with normal Spark expressions (`.filter("a.id != b.id AND e1.amount > 9000")`)!',
          },
          {
            label: 'Breadth-First Search (`bfs`) & Subgraphs (`filterVertices` / `dropIsolatedVertices`)',
            detail:
              "Call `g.bfs(fromExpr=\"id = 'u1'\", toExpr=\"risk = 'HIGH'\", maxPathLength=3)` to discover shortest violation paths cleanly, or `g.filterEdges('weight > 0.5').dropIsolatedVertices()` to shrink noise before running heavy iterations.",
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Iterative PageRank, Connected Components & Checkpoint Rule',
        level: 'internals',
        badge: 'Iterative Pregel Engine',
        summary:
          'Algorithms like `connectedComponents()` and `pageRank()` loop over multiple stages exchanging vertex messages across edges.',
        bullets: [
          {
            label: 'Mandatory `sc.setCheckpointDir(...)` for `connectedComponents()`!',
            detail:
              'Every iteration stacks another join/union onto the Spark DAG! Running `connectedComponents()` without `spark.sparkContext.setCheckpointDir("s3a://.../chk/")` throws an immediate lineage error or `StackOverflowError` after ~10–15 supersteps!',
          },
          {
            label: 'Reset Probability (`0.15`) in PageRank',
            detail:
              'Simulates a random surfer jumping with `15%` probability so disconnected spider traps never capture infinite score—iterating until tolerance converges or `maxIter` completes.',
          },
        ],
      },
      {
        title: 'Level 3 (Principal): Graph Partitioning Strategies (`EdgePartition2D`) & Triplet Joins',
        level: 'principal',
        badge: 'Distributed Graph Physics',
        summary:
          'Why super-node vertices (hubs with 50M followers) skew naive edge joins.',
        bullets: [
          {
            label: 'Edge-Cut vs Vertex-Cut Partitioning',
            detail:
              'In Spark GraphX/GraphFrames, **edges are distributed across partitions** and vertices are replicated along edge cuts (`EdgePartition2D` bounds vertex replication to `2 * sqrt(P)`!) rather than funneling 50M hub edges into 1 single vertex partition.',
          },
          {
            label: 'Pre-Filtering & Caching `GraphFrame` Structures',
            detail:
              'Always `.cache()` vertices & edges (`g.cache()`), filter irrelevant timestamps before graph assembly, and use Catalyst Pushdown on Parquet edge tables before running motifs.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'GraphFrames Fraud-Ring Motif Search + Checkpointed Connected Components',
      subtitle: 'Replacing manual multi-hop SQL joins with GraphFrames in PySpark',
      badCode: {
        label: 'Anti-Pattern: Manual 3-Way Edge Self-Join Without Deduplication + No CheckpointDir',
        code: `# Verbose, hard-to-read multi-alias SQL self-joins for mutual/triangle hops
cycles = (
    edges.alias("e1")
    .join(edges.alias("e2"), F.col("e1.dst") == F.col("e2.src"))
    .filter(F.col("e2.dst") == F.col("e1.src"))
)
# Also crashes if running g.connectedComponents() without setting checkpointDir!`,
        whySlow:
          'Manual nested joins lose clean graph semantics, omit vertex attribute pruning, and running connected components without a checkpoint directory fails on long iterative DAGs.',
      },
      goodCode: {
        label: 'Production Pattern: Cached GraphFrame + Structural Motif + PageRank',
        code: `from graphframes import GraphFrame
from pyspark.sql import functions as F

spark.sparkContext.setCheckpointDir("s3a://checkpoints/graph_cc/")

g = GraphFrame(vertices_df, edges_df).cache()  # vertices: "id"; edges: "src", "dst"

# 1) Structural Motif: find mutual round-trip transfers (a -> b -> a)
motifs = (
    g.find("(a)-[e1]->(b); (b)-[e2]->(a)")
     .filter((F.col("a.id") < F.col("b.id")) & (F.col("e1.amount") > 9000))
)
motifs.select("a.id", "b.id", "e1.amount", "e2.amount").show()

# 2) Identify influencer / central hub accounts via iterative PageRank
ranked = g.pageRank(resetProbability=0.15, maxIter=10)
ranked.vertices.orderBy(F.desc("pagerank")).show(5)

# 3) Cluster connected accounts safely (requires checkpointDir!)
clusters = g.connectedComponents()`,
        whyFast:
          'Catalyst compiles motif queries alongside vertex attributes, caches graph topology once, and truncates long connected-component iteration lineage cleanly.',
      },
    },
    physicalPlan: {
      queryContext: 'GraphFrames Motif Finding compiles down to Catalyst Multi-Join + Tungsten',
      lines: [
        {
          indent: 0,
          operator: '*(3) Filter ((id#0 < id#10) AND (amount#5 > 9000))',
          annotation: 'Pushes predicate into Edge scans cleanly inside Tungsten CodeGen',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- *(3) SortMergeJoin [dst#2], [src#11], Inner',
          annotation: 'Evaluates (a)-[e1]->(b) joined to reverse (b)-[e2]->(a)',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- InMemoryTableScan [src, dst, amount] (Cached Edges)',
          annotation: 'Avoids re-scanning cloud Parquet across repeated motifs & PageRank passes',
          highlight: 'broadcast',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sparkContext.setCheckpointDir(path)',
        defaultVal: 'None (required for connectedComponents)',
        recommended: 'Durable HDFS / S3 checkpoint path',
        impact: 'Prevents DAG/Catalyst exponential lineage growth during iterative Connected Components and PageRank loops.',
      },
      {
        key: 'resetProbability (pageRank)',
        defaultVal: '0.15',
        recommended: '0.15 (damping factor d = 0.85)',
        impact: 'Ensures random-surfer convergence even when subgraphs contain sink nodes with zero outgoing edges.',
      },
    ],
    quiz: [
      {
        id: 'q29-1',
        scenario:
          'You call `g.connectedComponents()` on a 200M-edge `GraphFrame` in PySpark and Spark throws an error about checkpoint directory or stalls from massive DAG lineage. What is missing?',
        options: [
          'Calling `.repartition(1)` first',
          'Setting `spark.sparkContext.setCheckpointDir(...)` (or switching to GraphX algorithm with checkpointing) to cut iterative superstep lineage',
          'Enabling InferSchema on JSON edges',
          'Converting Vertices to Pandas',
        ],
        correctIndex: 1,
        explanation:
          'Iterative graph traversals grow DAG lineage rapidly per superstep; GraphFrames `connectedComponents()` requires a checkpoint directory to persist and reset lineage cleanly.',
      },
      {
        id: 'q29-2',
        scenario:
          'When building a `GraphFrame(vertices_df, edges_df)`, which three exact column names does Spark require?',
        options: [
          '`node_id` on vertices; `from_node` and `to_node` on edges',
          '`id` on vertices_df; `src` and `dst` on edges_df',
          '`key` on vertices; `left` and `right` on edges',
          'Any arbitrary column names work without aliasing',
        ],
        correctIndex: 1,
        explanation:
          'GraphFrames strictly matches `id` on vertices DataFrames and `src` / `dst` on edges DataFrames to join topologies and evaluate motifs.',
      },
    ],
  },
];
