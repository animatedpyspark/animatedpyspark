import { TopicEnrichmentMap } from './enrichmentsPart1';

export const ENRICHMENTS_PART_2: TopicEnrichmentMap = {
  // Lesson 06
  'catalyst-optimizer': {
    zero: {
      syntax: {
        signature: 'df.explain(mode="simple" | "extended" | "codegen" | "cost" | "formatted")',
        params: [
          { name: 'mode="formatted"', description: 'Most readable production physical plan showing numbered stages, `WholeStageCodegen` & `PushedFilters`.' },
          { name: 'mode="extended"', description: 'Prints ALL 4 phases: `Parsed Logical` → `Analyzed Logical` → `Optimized Logical` → `Physical Plan`.' },
        ],
      },
      codeBlock: {
        title: 'Proving Catalyst Predicate Pushdown & Column Pruning Live',
        code: `from pyspark.sql.functions import col

# Notice filter comes AFTER selecting, and multiple arithmetic expressions exist:
query = (
    spark.read.parquet("s3a://lake/orders/")
    .select("order_id", "country", "amount")
    .withColumn("fee", col("amount") * 0.05)
    .filter((col("country") == "JP") & (col("amount") > 100 + 50))
)
query.explain(mode="formatted")`,
        outputTable: `== Physical Plan ==
* Project (3)
+- * Filter (2)
   +- * ColumnarToRow (1)
      +- Scan parquet [order_id,country,amount]
         PushedFilters: [IsNotNull(country), EqualTo(country,JP), GreaterThan(amount,150)]
         ReadSchema: struct<order_id:bigint,country:string,amount:double>`,
        note: 'Catalyst folded `100 + 50` into `150` at compile time, pushed both filters directly into Parquet reader, and dropped unused columns!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Catalyst Compiler Pipeline: From Code String to Optimized Physical Plan',
        subtitle: '4 automated compiler phases before 1 byte is read',
        steps: [
          { label: '1. Unresolved Plan', detail: 'AST checks Python syntax only — columns are not verified yet.', metric: 'Syntax AST', accent: 'amber' },
          { label: '2. Analyzed Plan', detail: 'Catalog verifies table columns & data types (`cust_id: bigint`).', metric: 'Catalog Check', accent: 'cyan' },
          { label: '3. Optimized Plan', detail: 'Applies Constant Folding, Column Pruning & Filter Pushdown rules.', metric: 'Rule Rewrites', accent: 'indigo' },
          { label: '4. Physical Plan', detail: 'Generates Cost-based strategy (`BHJ` vs `SMJ`) + WholeStageCodegen loops.', metric: 'Best Cost', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 07
  'tungsten-codegen': {
    zero: {
      syntax: {
        signature: 'spark.sql(...)  # *(N) marker inside explain() = WholeStageCodegen fused loop',
        params: [
          { name: 'UnsafeRow', description: 'Fixed 8-byte aligned raw memory layout `[NullBitSet | Fixed Fields | Variable Offsets]` off-GC.' },
          { name: '*(1) / *(2)', description: 'Asterisk in `df.explain()` proves Janino compiled operators into one fast loop.' },
        ],
      },
      codeBlock: {
        title: 'Spotting WholeStageCodegen *(1) vs Volcano Box Fallback',
        code: `df = spark.range(1_000_000).selectExpr("id", "id * 2 as doubled")
df.filter("doubled > 500").selectExpr("sum(doubled)").explain()`,
        outputTable: `== Physical Plan ==
*(2) HashAggregate(keys=[], functions=[sum(doubled#2L)])
+- Exchange SinglePartition
   +- *(1) HashAggregate(keys=[], functions=[partial_sum(doubled#2L)])
      +- *(1) Filter ((id#0L * 2) > 500)
         +- *(1) Range (0, 1000000, step=1, splits=8)`,
        note: 'Notice every operator under Stage 1 sits inside `*(1)` — fused into a single zero-allocation JVM loop!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Why Tungsten Fuses Operators Inside CPU Registers (`*(1)`)',
        subtitle: 'Eliminates virtual function calls & JVM object heap churn',
        steps: [
          { label: 'Java Object Churn (Old)', detail: 'Volcano iterator allocates millions of `Row` objects, forcing frequent G1GC pauses.', metric: 'Slow GC', accent: 'rose' },
          { label: 'UnsafeRow Byte Block', detail: 'Packs columns tightly into raw byte buffers invisible to JVM Garbage Collector.', metric: '8-Byte Align', accent: 'indigo' },
          { label: 'Fused Janino Loop *(1)', detail: 'Scan + Filter + HashAgg execute inside one compiled `while` loop.', metric: '5x–15x Faster', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 08
  'complex-types': {
    zero: {
      syntax: {
        signature: 'explode(col) | explode_outer(col) | transform(arr, lambda x: ...) | filter(arr, lambda x: ...)',
        params: [
          { name: 'explode(arr)', description: 'Creates 1 row per array item — DROPS rows with NULL or empty `[]` arrays!' },
          { name: 'explode_outer(arr)', description: 'Safely preserves NULL/empty arrays by outputting NULL child columns.' },
          { name: 'transform / filter', description: 'Higher-order array functions — process arrays WITHOUT exploding rows across memory!' },
        ],
      },
      codeBlock: {
        title: 'Example — Updating Nested Arrays Without Explosion Memory Bombs',
        code: `from pyspark.sql.functions import col, transform, explode_outer, expr

orders = spark.createDataFrame([
    (1, [{"sku": "A1", "price": 20}, {"sku": "B2", "price": 50}]),
    (2, []),
    (3, None),
], ["order_id", "items"])

# 1. Higher-order transform: zero row blow-up!
orders.withColumn("discounted", transform("items", lambda x: x["price"] * 0.9)).show(truncate=False)

# 2. Safe flattening keeping orders #2 and #3:
orders.select("order_id", explode_outer("items").alias("item")).show()`,
        outputTable: `+--------+----------------------+------------+
|order_id|items                 |discounted  |
+--------+----------------------+------------+
|1       |[{A1, 20}, {B2, 50}]  |[18.0, 45.0]|
|2       |[]                    |[]          |
|3       |NULL                  |NULL        |
+--------+----------------------+------------+`,
      },
      inlineAnim: {
        kind: 'data-transform',
        title: 'Animated Interlude: `explode()` vs `explode_outer()` Row Behavior',
        operationTag: 'explode() vs explode_outer()',
        inputCols: ['order_id', 'items'],
        outputCols: ['order_id', 'sku'],
        rows: [
          { input: ['1', '[A1, B2]'], output: ['1', 'A1 + B2 (2 rows)'], status: 'transform', note: 'Non-empty arrays unpack cleanly into one output row per element.' },
          { input: ['2', '[] (empty)'], output: null, status: 'drop', note: '`explode()` SILENTLY DROPS empty `[]` arrays! Use `explode_outer()` to keep order #2.' },
          { input: ['3', 'NULL'], output: ['3', 'NULL (kept w/ outer)'], status: 'keep', note: '`explode_outer()` emits `(3, NULL)` safely so financial orders are never lost.' },
        ],
      },
    },
  },

  // Lesson 09
  'shuffle-mechanics': {
    zero: {
      syntax: {
        signature: 'df.repartition(numPartitions, *cols)  vs  df.coalesce(numPartitions)',
        params: [
          { name: 'repartition(N, *cols)', description: 'Full network Shuffle splitting or balancing into `N` equal partitions (or hash-colocating by key).' },
          { name: 'coalesce(N)', description: 'Merges existing partitions WITHOUT network shuffle when shrinking partitions down.' },
          { name: 'shuffle.partitions', description: 'Sets reducer partition count after `groupBy` / `join` (default `200`, tuned dynamically by AQE!).' },
        ],
      },
      codeBlock: {
        title: 'Demonstrating Network Shuffle Partitioning & `repartitionByRange`',
        code: `df = spark.createDataFrame([
    ("US", 100), ("JP", 200), ("US", 300), ("IN", 150)
], ["country", "amount"])

# Colocate all matching country rows onto identical partitions cleanly:
by_country = df.repartition(4, "country")
print("Partitions:", by_country.rdd.getNumPartitions())

from pyspark.sql.functions import spark_partition_id
by_country.withColumn("part_id", spark_partition_id()).show()`,
        outputTable: `Partitions: 4
+-------+------+-------+
|country|amount|part_id|
+-------+------+-------+
|     JP|   200|      0|
|     IN|   150|      1|
|     US|   100|      3|
|     US|   300|      3|
+-------+------+-------+`,
        note: 'All rows with `"US"` always land on the exact same `part_id` (`hash("US") % 4 = 3`)!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Under the Hood of SortShuffleManager (Map Write → Netty Reduce)',
        subtitle: 'Why Spark writes TWO files (.data + .index) instead of 200',
        steps: [
          { label: '1. In-Memory Partition Sort', detail: 'Mapper tags each row with `targetReducerId` and sorts into contiguous runs.', metric: 'UnsafeSorter', accent: 'amber' },
          { label: '2. Merge .data + .index', detail: 'Flushes ONE combined `.data` file + byte-offset `.index` file to NVMe SSD.', metric: '2 Files Only', accent: 'indigo' },
          { label: '3. Netty Block Fetch', detail: 'Reducers pull only their byte slice over TCP across the cluster.', metric: 'Zero Seek Storm', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 10
  'partition-salting': {
    zero: {
      syntax: {
        signature: 'df.withColumn("salted_key", concat(col("key"), lit("_"), floor(rand() * N)))',
        params: [
          { name: 'rand() * N', description: 'Spreads one huge hot key across `N` separate random salt buckets (Stage 1 partial aggregate).' },
          { name: '2-Phase GroupBy', description: 'Phase 1 aggregates `(key, salt)` in parallel; Phase 2 strips `_salt` and merges cleanly!' },
        ],
      },
      codeBlock: {
        title: 'Complete Working 2-Phase Key Salting Recipe in PySpark',
        code: `from pyspark.sql.functions import col, concat, lit, floor, rand, split, sum as s_sum

orders = spark.createDataFrame([
    ("MEGA_MERCHANT", 50), ("MEGA_MERCHANT", 75), ("MEGA_MERCHANT", 25), ("SMALL_SHOP", 40)
], ["merchant", "amount"])

# Phase 1: Add random salt 0..2 and sum across multiple tasks simultaneously!
SALT_BUCKETS = 3
salted = orders.withColumn("salt", floor(rand() * SALT_BUCKETS))
phase1 = salted.groupBy("merchant", "salt").agg(s_sum("amount").alias("partial_sum"))

# Phase 2: Strip salt & roll up exact grand totals with zero straggler bottleneck!
final = phase1.groupBy("merchant").agg(s_sum("partial_sum").alias("total_amount"))
final.show()`,
        outputTable: `+-------------+------------+
|     merchant|total_amount|
+-------------+------------+
|MEGA_MERCHANT|         150|
|   SMALL_SHOP|          40|
+-------------+------------+`,
      },
      inlineAnim: {
        kind: 'data-transform',
        title: 'Animated Interlude: Breaking 1 Hot-Key Bottleneck into Parallel Salted Tasks',
        operationTag: 'Salt Bucket (rand() % 3)',
        inputCols: ['key', 'amount'],
        outputCols: ['key_salt', 'partial_sum'],
        rows: [
          { input: ['MEGA_MERCHANT', '50'], output: ['MEGA_MERCHANT_0', 'Task #0 (50)'], status: 'skew', note: 'Instead of crushing 1 partition, row routes to Task #0.' },
          { input: ['MEGA_MERCHANT', '75'], output: ['MEGA_MERCHANT_1', 'Task #1 (75)'], status: 'transform', note: 'Row 2 routes concurrently to Task #1 on another Executor!' },
          { input: ['MEGA_MERCHANT', '25'], output: ['MEGA_MERCHANT_2', 'Task #2 (25)'], status: 'keep', note: 'Row 3 routes to Task #2 — 3x parallel CPU + zero spill.' },
        ],
      },
    },
  },

  // Lesson 10
  'spark-sql-catalog-tables': {
    zero: {
      syntax: {
        signature: 'df.write.bucketBy(N, col).sortBy(col).option("path", uri).saveAsTable("cat.schema.tbl")',
        params: [
          { name: 'saveAsTable("tbl")', description: 'Creates a **Managed** table (DROP wipes files) unless explicit `path`/`LOCATION` turns it **External**.' },
          { name: 'createOrReplaceGlobalTempView', description: 'Shares lazy SQL view across sessions under `SELECT * FROM global_temp.name`.' },
          { name: 'bucketBy(N, key)', description: 'Hashes high-cardinality keys into `N` buckets to eliminate shuffles on aligned joins.' },
        ],
        returns: 'Persistent Catalog metadata entry across sessions (`spark.catalog.listTables()`).',
      },
      codeBlock: {
        title: 'Example — Inspecting Managed vs External Tables via `spark.catalog`',
        code: `# Create a temp view and check Catalog table listing
df = spark.createDataFrame([(101, "US", 500.0), (102, "IN", 320.0)], ["user_id", "region", "amt"])
df.createOrReplaceTempView("tmp_orders")

for t in spark.catalog.listTables():
    print(t.name, "| isTemporary:", t.isTemporary, "| tableType:", t.tableType)`,
        outputTable: `tmp_orders | isTemporary: True | tableType: TEMPORARY`,
        note: 'External tables report `tableType: EXTERNAL` (safe on `DROP TABLE`), while `saveAsTable` without `path` creates `tableType: MANAGED`.',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Flow: DROP TABLE Effect on Managed vs External Tables',
        subtitle: 'Protecting multi-terabyte cloud storage assets',
        steps: [
          { label: 'Managed DROP TABLE', detail: 'Removes Catalog schema metadata AND physically deletes files from `warehouse/`.', metric: 'Files Gone!', accent: 'amber' },
          { label: 'External DROP TABLE', detail: 'Removes Catalog entry ONLY — cloud files in `LOCATION s3://...` remain 100% safe.', metric: 'Safe S3', accent: 'emerald' },
          { label: 'Temp View Session Exit', detail: 'Drops lightweight alias cleanly on `spark.stop()` with zero storage deleted.', metric: 'Alias Only', accent: 'cyan' },
        ],
      },
    },
  },
};
