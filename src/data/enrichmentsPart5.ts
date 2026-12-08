import { TopicEnrichmentMap } from './enrichmentsPart1';

export const ENRICHMENTS_PART_5: TopicEnrichmentMap = {
  // Lesson 23
  'data-ingestion-sources': {
    zero: {
      syntax: {
        signature: 'spark.read.schema(s).option("mode", "PERMISSIVE").option("columnNameOfCorruptRecord", "_corrupt").csv(path)',
        params: [
          { name: 'mode', description: '`PERMISSIVE` (quarantine bad rows), `DROPMALFORMED` (drop), or `FAILFAST` (throw immediately).' },
          { name: 'multiLine', description: 'Set `"true"` when JSON objects span multiple lines instead of 1 JSON record per line.' },
          { name: 'unionByName(..., allowMissingColumns=True)', description: 'Safely stacks DataFrames by matching column names instead of positional order.' },
        ],
        returns: 'Typed `DataFrame` with corrupt lines isolated cleanly for dead-letter logging.',
      },
      codeBlock: {
        title: 'Example — Isolating Bad CSV Rows with `PERMISSIVE` + `unionByName()`',
        code: `from pyspark.sql import functions as F
from pyspark.sql.types import StructType, StructField, IntegerType, StringType

schema = StructType([
    StructField("id", IntegerType(), True),
    StructField("dept", StringType(), True),
    StructField("_corrupt_record", StringType(), True),
])

raw = (
    spark.read.schema(schema)
    .option("header", "true")
    .option("mode", "PERMISSIVE")
    .option("columnNameOfCorruptRecord", "_corrupt_record")
    .csv("data/employees.csv")
)
good_df = raw.filter(F.col("_corrupt_record").isNull()).drop("_corrupt_record")
bad_df = raw.filter(F.col("_corrupt_record").isNotNull()).select("_corrupt_record")

# Align reordered/missing columns cleanly:
extra_df = spark.createDataFrame([("Sales", 99, "NY")], ["dept", "id", "office"])
merged = good_df.unionByName(extra_df, allowMissingColumns=True)
merged.show()`,
        outputTable: `+---+-----+------+
| id| dept|office|
+---+-----+------+
|101|  Eng|  null|
| 99|Sales|    NY|
+---+-----+------+`,
        note: 'Notice `extra_df` had `(dept, id, office)` in a completely different order and an extra `office` column—`unionByName(allowMissingColumns=True)` aligned every value safely!',
      },
      inlineAnim: {
        kind: 'data-transform',
        title: 'Animated Interlude: `PERMISSIVE` Mode Quarantine Routing',
        operationTag: 'mode=PERMISSIVE + columnNameOfCorruptRecord',
        inputCols: ['raw_csv_line'],
        outputCols: ['Destination Table', 'Parsed Values'],
        rows: [
          { input: ['101,Eng'], output: ['Clean Silver DF', 'id=101, dept="Eng"'], status: 'keep', note: 'Matches schema cleanly.' },
          { input: ['BAD_TEXT_NO_INT'], output: ['Quarantine Sink', '_corrupt_record="BAD_TEXT_NO_INT"'], status: 'skew', note: 'Captured without crashing the pipeline!' },
          { input: ['102,Sales'], output: ['Clean Silver DF', 'id=102, dept="Sales"'], status: 'keep', note: 'Pipeline continues uninterrupted.' },
        ],
      },
    },
    internals: {
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Flow: How `partitionColumn` Splits 1 JDBC Table Into 4 Parallel Queries',
        subtitle: 'lowerBound=0, upperBound=100k, numPartitions=4 -> stride = 25k',
        steps: [
          { label: 'Task 0 (Partition 0)', detail: 'Runs `WHERE id IS NULL OR id < 25000` (catches NULLs too!).', metric: '0..25k', accent: 'indigo' },
          { label: 'Task 1 & 2 (Parallel)', detail: 'Concurrently run `id >= 25000 AND id < 50000` and `50000..75000`.', metric: '25k..75k', accent: 'cyan' },
          { label: 'Task 3 (Partition 3)', detail: 'Runs `WHERE id >= 75000` (unbounded upper tail catches >100k!).', metric: '>=75k', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 24
  'shared-variables-rdd': {
    zero: {
      syntax: {
        signature: 'b = sc.broadcast(value) | acc = sc.longAccumulator("name")',
        params: [
          { name: 'sc.broadcast(obj)', description: 'Sends 1 read-only copy per Executor node; read inside tasks via `b.value`.' },
          { name: 'sc.longAccumulator(name)', description: 'Write-only associative counter (`acc.add(1)`); read on Driver via `acc.value`.' },
          { name: 'rdd.reduceByKey(fn)', description: 'Aggregates values per key locally inside each partition BEFORE shuffling.' },
        ],
        returns: 'Compact shared lookup cache and zero-shuffle action telemetry counters.',
      },
      codeBlock: {
        title: 'Example — `sc.broadcast()` Lookup + Action-Only `longAccumulator`',
        code: `rates = spark.sparkContext.broadcast({"USD": 1.0, "EUR": 1.08, "INR": 0.012})
missing_ccy = spark.sparkContext.longAccumulator("missing_currency")

rows = [("USD", 100), ("EUR", 50), ("XYZ", 20)]
rdd = spark.sparkContext.parallelize(rows, numSlices=2)

# Broadcast used inside map (read-only)
converted = rdd.map(lambda r: (r[0], r[1] * rates.value.get(r[0], 0.0)))
print("Converted:", converted.collect())

# Accumulator updated strictly inside an Action (exact even on task retries!)
def check_ccy(partition_iter):
    for ccy, _ in partition_iter:
        if ccy not in rates.value:
            missing_ccy.add(1)

rdd.foreachPartition(check_ccy)
print("Missing currency rows:", missing_ccy.value)`,
        outputTable: `Converted: [('USD', 100.0), ('EUR', 54.0), ('XYZ', 0.0)]
Missing currency rows: 1`,
        note: 'Named accumulators (`"missing_currency"`) automatically show up inside Spark UI’s Stages / Tasks tables!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Flow: Closure Copy vs `TorrentBroadcast` Delivery',
        subtitle: '5,000 Tasks across 20 Worker Nodes (50 MB Dict)',
        steps: [
          { label: 'Driver Splits 4 MB Blocks', detail: 'Broadcast serializes `rates` ONCE into `4 MB` chunks instead of 5,000 task envelopes.', metric: '50 MB once', accent: 'indigo' },
          { label: 'P2P Torrent Replication', detail: 'Executors fetch missing chunks from Driver AND neighboring Executors in parallel.', metric: '20 nodes', accent: 'cyan' },
          { label: 'Local BlockManager Cache', detail: 'All 5,000 tasks read `rates.value` straight from local Executor RAM at zero network cost.', metric: '0 B/task', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 25
  'databricks-1tb-playbook': {
    zero: {
      syntax: {
        signature: 'Tasks T = Volume / maxPartitionBytes  |  Waves R = T / (Executors × Cores)',
        params: [
          { name: '1 TB @ 256 MB', description: '`1,000,000 MB / 256 MB ≈ 3,906` input tasks (`~7,813` at `128 MB`).' },
          { name: 'Executor Sweet Spot', description: '`4–5 cores`, `10g` heap, `2g` overhead (`~20%`) for off-heap & Python.' },
          { name: 'OPTIMIZE + ZORDER', description: 'Compacts Delta small files into `~1 GB` files and co-locates filter columns.' },
        ],
        returns: 'Predictable wave execution without over-provisioning 1,600 idle executors.',
      },
      codeBlock: {
        title: 'Example — SCD Type 2 History Preservation in Delta Lake (Expire + Insert)',
        code: `# SCD Type 2: Track customer tier changes over time (effective_start, effective_end, is_current)
updates_dedup.createOrReplaceTempView("stg_customers")

spark.sql("""
  MERGE INTO cat.gold.dim_customer_scd2 AS tgt
  USING (
    -- Row 1: match active row to expire it; Row 2 (mergeKey=NULL): force insert new active row!
    SELECT cust_id AS mergeKey, * FROM stg_customers
    UNION ALL
    SELECT NULL AS mergeKey, s.*
    FROM stg_customers s
    JOIN cat.gold.dim_customer_scd2 t
      ON s.cust_id = t.cust_id AND t.is_current = true
    WHERE s.tier <> t.tier OR s.city <> t.city
  ) AS src
  ON tgt.cust_id = src.mergeKey AND tgt.is_current = true
  WHEN MATCHED AND (src.tier <> tgt.tier OR src.city <> tgt.city) THEN
    UPDATE SET tgt.is_current = false, tgt.effective_end = src.updated_at
  WHEN NOT MATCHED THEN
    INSERT (cust_id, tier, city, effective_start, effective_end, is_current)
    VALUES (src.cust_id, src.tier, src.city, src.updated_at, TIMESTAMP '9999-12-31', true)
""")`,
        outputTable: `+-------+----+-------+---------------+---------------+----------+
|cust_id|tier|   city|effective_start|  effective_end|is_current|
+-------+----+-------+---------------+---------------+----------+
|   C101|Free| Mumbai|     2025-01-01|     2026-06-01|     false|
|   C101| Pro| Mumbai|     2026-06-01|     9999-12-31|      true|
+-------+----+-------+---------------+---------------+----------+`,
        note: 'This classic staged `mergeKey` + `NULL` union pattern expires the old row and inserts the new active version atomically inside ONE Delta ACID `MERGE`!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Flow: 1 TB Processing Wave Pipeline (500 Core Cluster)',
        subtitle: '1 TB Parquet -> 3,906 Splits -> ~8 Waves -> Compacted 1 GB Delta Files',
        steps: [
          { label: 'Control Plane Plan', detail: 'Unity Catalog verifies permissions; Driver plans 3,906 × 256 MB FilePartitions.', metric: '3,906 Tasks', accent: 'indigo' },
          { label: '8 Concurrent Waves', detail: '100 Executors × 5 cores (`500` slots) clear all 3,906 reads in `~8` fast waves.', metric: '~8 Waves', accent: 'cyan' },
          { label: 'AQE + Delta OPTIMIZE', detail: 'AQE merges 1,000 shuffle bins cleanly; `OPTIMIZE` + `ZORDER` keeps ~1 GB files.', metric: 'Zero Spill', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 26
  'mllib-pipelines': {
    zero: {
      syntax: {
        signature: 'Pipeline(stages=[StringIndexer, OneHotEncoder, VectorAssembler, Estimator]).fit(train_df)',
        params: [
          { name: 'Transformer', description: 'Stateless or fitted stage implementing `.transform(df)` (e.g. `Tokenizer`, `VectorAssembler`).' },
          { name: 'Estimator', description: 'Learns parameters from data via `.fit(train_df)` returning a Transformer (`PipelineModel`).' },
          { name: 'SparseVector', description: 'Stores `(size, nonZeroIndices, nonZeroValues)` — skipping 99% zeros cleanly.' },
        ],
        returns: 'Single portable `PipelineModel` wrapping both feature prep and trained predictor.',
      },
      codeBlock: {
        title: 'Example — SparseVector Representation & Distributed `stat.corr` / `Pipeline`',
        code: `from pyspark.ml.linalg import Vectors
from pyspark.ml.feature import VectorAssembler

df = spark.createDataFrame([
    (1, 0.0, 0.0, 1.0, 42.0),
    (2, 1.0, 0.0, 0.0, 29.0),
], ["id", "is_us", "is_uk", "is_jp", "age"])

assembler = VectorAssembler(
    inputCols=["is_us", "is_uk", "is_jp", "age"],
    outputCol="features"
)
out = assembler.transform(df)
print("Correlation age vs is_us:", round(df.stat.corr("age", "is_us"), 3))
out.select("id", "features").show(truncate=False)`,
        outputTable: `Correlation age vs is_us: -1.0
+---+--------------------+
|id |features            |
+---+--------------------+
|1  |(4,[2,3],[1.0,42.0])|
|2  |(4,[0,3],[1.0,29.0])|
+---+--------------------+`,
        note: 'Look at `(4,[2,3],[1.0,42.0])`: Spark automatically chose a **SparseVector** of length 4 storing ONLY indices `2` and `3` instead of wasting RAM on zeros!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Flow: Zero-Leakage MLlib Training & Scoring Assembly Line',
        subtitle: 'Raw Split -> Train-Only Fit -> Portable PipelineModel',
        steps: [
          { label: '1. randomSplit([0.8, 0.2])', detail: 'Isolates `test_df` BEFORE any scaling or indexing so zero test stats leak.', metric: '80 / 20', accent: 'amber' },
          { label: '2. cache() + pipeline.fit(train)', detail: 'Learns categories/means/weights across cached SparseVector epochs.', metric: 'Fit Train', accent: 'indigo' },
          { label: '3. model.transform(test)', detail: 'Scores unseen rows using exact training vocabularies and exports `PipelineModel`.', metric: 'Zero Leak', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 29
  'graph-analytics-spark': {
    zero: {
      syntax: {
        signature: 'g = GraphFrame(vertices_df, edges_df) | g.find("(a)-[e1]->(b); (b)-[e2]->(a)")',
        params: [
          { name: 'vertices_df', description: 'Must include column `"id"` identifying every graph vertex.' },
          { name: 'edges_df', description: 'Must include `"src"` and `"dst"` columns linking source to destination vertex IDs.' },
          { name: 'sc.setCheckpointDir(...)', description: 'Mandatory checkpoint folder when running `g.connectedComponents()` cleanly.' },
        ],
        returns: 'Relational `GraphFrame` uniting DataFrame SQL motifs with iterative PageRank/CC algorithms.',
      },
      codeBlock: {
        title: 'Example — GraphFrames Motif Finding & Node Degree Counts',
        code: `from graphframes import GraphFrame

v = spark.createDataFrame([("u1", "Alice"), ("u2", "Bob"), ("u3", "Cara")], ["id", "name"])
e = spark.createDataFrame([("u1", "u2", 9500), ("u2", "u1", 9400), ("u2", "u3", 120)], ["src", "dst", "amt"])

g = GraphFrame(v, e)
g.inDegrees.show()

# Mutual two-hop transfer ring:
g.find("(a)-[e1]->(b); (b)-[e2]->(a)").filter("a.id < b.id").select("a.name", "b.name", "e1.amt").show()`,
        outputTable: `+---+--------+
| id|inDegree|
+---+--------+
| u2|       1|
| u1|       1|
| u3|       1|
+---+--------+

+-----+----+----+
| name|name| amt|
+-----+----+----+
|Alice| Bob|9500|
+-----+----+----+`,
        note: 'GraphFrames translates `g.find(...)` motifs straight into Catalyst joins while keeping vertex columns immediately queryable.',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Flow: How `GraphFrame` Bridges Relational DataFrames & Graph Algorithms',
        subtitle: 'Vertices(id) + Edges(src, dst) -> Motifs / PageRank',
        steps: [
          { label: '1. Schema Contract', detail: 'Maps `id`, `src`, `dst` DataFrames directly onto Parquet/Delta storage.', metric: 'Zero Copy', accent: 'indigo' },
          { label: '2. Motif Pattern Match', detail: 'Compiles `(a)->(b); (b)->(a)` cycles cleanly into Catalyst joins.', metric: 'SQL Engine', accent: 'cyan' },
          { label: '3. Checkpointed Iterative PR', detail: 'Propagates PageRank & Connected Components with DAG checkpoints.', metric: 'Scalable', accent: 'emerald' },
        ],
      },
    },
  },
};
