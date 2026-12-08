import { DeepSection, ExperienceLevel } from '../types/curriculum';

export type SectionEnrichment = Partial<
  Pick<DeepSection, 'syntax' | 'codeBlock' | 'inlineAnim'>
>;

export type TopicEnrichmentMap = Record<
  string,
  Partial<Record<ExperienceLevel, SectionEnrichment>>
>;

export const ENRICHMENTS_PART_1: TopicEnrichmentMap = {
  // Lesson 01
  'what-is-spark-and-history': {
    zero: {
      syntax: {
        signature: 'spark = SparkSession.builder.appName(name).master(url).getOrCreate()',
        params: [
          { name: 'appName(name)', description: 'Names your application clearly in Spark UI (`http://localhost:4040`).' },
          { name: 'master("local[*]")', description: 'Use all CPU cores locally (`spark://...`, `yarn`, `k8s://...` in clusters).' },
          { name: 'getOrCreate()', description: 'Reuses the active `SparkSession` JVM bridge or boots a new one cleanly.' },
        ],
        returns: 'Unified `SparkSession` entry point wrapping Catalyst SQL, Streaming, MLlib, & `sparkContext`.',
      },
      codeBlock: {
        title: 'Example — Hello Spark & PySpark (DataFrame API + SQL Side by Side)',
        code: `from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("OriginDemo").master("local[*]").getOrCreate()

data = [("Orders", "Apache Spark", 100), ("Streams", "PySpark", 10)]
df = spark.createDataFrame(data, ["workload", "engine", "speedup_vs_mr"])

# 1) PySpark DataFrame API
df.filter(F.col("speedup_vs_mr") >= 10).show()

# 2) Identical SQL on the exact same engine
df.createOrReplaceTempView("history")
spark.sql("SELECT workload, engine FROM history ORDER BY speedup_vs_mr DESC").show()`,
        outputTable: `+--------+------------+-------------+
|workload|      engine|speedup_vs_mr|
+--------+------------+-------------+
|  Orders|Apache Spark|          100|
| Streams|     PySpark|           10|
+--------+------------+-------------+`,
        note: 'Python talks to Spark Core JVM once per plan, letting SQL and DataFrames share one fast in-memory engine without HDFS intermediate disk writes.',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Timeline Flow: From 2005 CPU Wall -> Hadoop MapReduce -> Spark In-Memory Solution',
        subtitle: 'Why Spark became the industry standard',
        steps: [
          { label: '2003–2006: Hadoop MapReduce', detail: 'Solved multi-node batch scale, BUT flushed every step back to slow HDFS disk.', metric: 'Disk Bound', accent: 'amber' },
          { label: '2009: UC Berkeley AMPLab', detail: 'Matei Zaharia kept working datasets in cluster RAM via immutable lineage DAGs.', metric: '100x RAM', accent: 'indigo' },
          { label: '2014–2025: Unified Spark 4.0', detail: 'Spark SQL, Streaming, MLlib & GraphFrames run natively over Catalyst + Tungsten.', metric: '1 Engine', accent: 'emerald' },
        ],
      },
    },
  },
  // Lesson 02
  'single-vs-distributed': {
    zero: {
      syntax: {
        signature: 'spark.createDataFrame(data, schema=None) | spark.read.csv(path, schema=..., header=True)',
        params: [
          { name: 'data / path', description: 'Python list/tuples for quick tests, or distributed path (`s3a://`, `abfss://`, `hdfs://`).' },
          { name: 'schema', description: 'Explicit `StructType` column schema — avoids scanning huge files twice (`inferSchema=True`).' },
          { name: 'header / mode', description: 'Sets header row parsing and corrupt-record handling (`PERMISSIVE`, `FAILFAST`).' },
        ],
        returns: 'Immutable `pyspark.sql.DataFrame` backed by distributed cluster partitions.',
      },
      codeBlock: {
        title: 'Example 1 — Creating Your First PySpark DataFrame & Inspecting Partitions',
        code: `from pyspark.sql import SparkSession
from pyspark.sql.types import StructType, StructField, StringType, IntegerType
from pyspark.sql.functions import col

spark = SparkSession.builder.appName("FirstDistributedDF").getOrCreate()

schema = StructType([
    StructField("emp_name", StringType(), True),
    StructField("country", StringType(), True),
    StructField("salary", IntegerType(), True),
])

data = [("Alice", "US", 120000), ("Bob", "IN", 95000), ("Kenji", "JP", 110000), ("Mia", "US", 80000)]
df = spark.createDataFrame(data, schema).repartition(2)

print("Partition count:", df.rdd.getNumPartitions())
df_high = df.filter(col("salary") >= 100000)
df_high.show()`,
        outputTable: `Partition count: 2
+--------+-------+------+
|emp_name|country|salary|
+--------+-------+------+
|   Alice|     US|120000|
|   Kenji|     JP|110000|
+--------+-------+------+`,
        note: 'Each worker reads only its assigned partition slice; `.filter()` drops `Bob` and `Mia` locally with zero cross-node traffic.',
      },
      inlineAnim: {
        kind: 'data-transform',
        title: 'Animated Interlude: How Partitions Filter Rows in Parallel',
        operationTag: 'filter(salary >= 100000)',
        inputCols: ['emp_name', 'country', 'salary'],
        outputCols: ['emp_name', 'country', 'salary'],
        rows: [
          { input: ['Alice', 'US', '120000'], output: ['Alice', 'US', '120000'], status: 'keep', note: 'Partition 0 keeps Alice (120000 >= 100000).' },
          { input: ['Bob', 'IN', '95000'], output: null, status: 'drop', note: 'Partition 0 discards Bob immediately in memory.' },
          { input: ['Kenji', 'JP', '110000'], output: ['Kenji', 'JP', '110000'], status: 'keep', note: 'Partition 1 keeps Kenji in parallel on another core.' },
          { input: ['Mia', 'US', '80000'], output: null, status: 'drop', note: 'Partition 1 discards Mia locally without network transfer.' },
        ],
      },
    },
    practitioner: {
      codeBlock: {
        title: 'Example 2 — Multi-Column Update with `withColumns()` vs Looping `withColumn()`',
        code: `from pyspark.sql.functions import col, round as s_round

# Spark 3.3+ single Project plan node instead of nested Catalyst trees
df_clean = df.withColumns({
    "salary_k": s_round(col("salary") / 1000.0, 1),
    "tax_est": s_round(col("salary") * 0.25, 0),
})
df_clean.show()`,
        outputTable: `+--------+-------+------+--------+-------+
|emp_name|country|salary|salary_k|tax_est|
+--------+-------+------+--------+-------+
|   Alice|     US|120000|   120.0|30000.0|
|     Bob|     IN| 95000|    95.0|23750.0|
|   Kenji|     JP|110000|   110.0|27500.0|
|     Mia|     US| 80000|    80.0|20000.0|
+--------+-------+------+--------+-------+`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Flow: How `maxPartitionBytes` Maps Files to Tasks',
        subtitle: '128 MB Byte Slices → Cluster Task Slots',
        steps: [
          { label: 'Parquet File (512 MB)', detail: 'Single splittable file stored on S3 / HDFS object storage.', metric: '512 MB', accent: 'amber' },
          { label: 'FileSplit Slicer', detail: 'Driver divides byte offsets into four `128 MB` logical `FilePartition` ranges.', metric: '4 Slices', accent: 'indigo' },
          { label: '4 Parallel Tasks', detail: 'Four CPU cores fetch only their byte range concurrently via HTTP range GET.', metric: '4x Speedup', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 02
  'rdd-vs-dataframe': {
    zero: {
      syntax: {
        signature: 'df.select(*cols) | rdd.map(lambda row: ...) | df.groupBy(*cols).agg(...)',
        params: [
          { name: 'df.select / filter', description: 'Compiled by Catalyst & executed natively on JVM/Tungsten bytecode.' },
          { name: 'rdd.map / reduceByKey', description: 'Low-level untyped Python objects — crosses Py4J & pickles every row in Python.' },
        ],
        returns: 'DataFrame ops avoid Python serialization completely; RDD ops spawn Python worker processes.',
      },
      codeBlock: {
        title: 'Example — Same Aggregation in Raw RDD vs Spark DataFrame API',
        code: `data = [("Engineering", 100), ("Sales", 80), ("Engineering", 140)]
df = spark.createDataFrame(data, ["dept", "rev"])

# 1. Slow Python RDD (pickled per-element Python lambda)
rdd_totals = df.rdd.map(lambda r: (r["dept"], r["rev"])).reduceByKey(lambda a, b: a + b).collect()

# 2. Fast Native DataFrame API (WholeStageCodegen in JVM RAM)
from pyspark.sql.functions import sum as s_sum
df_totals = df.groupBy("dept").agg(s_sum("rev").alias("total_rev"))
df_totals.show()`,
        outputTable: `+-----------+---------+
|       dept|total_rev|
+-----------+---------+
|      Sales|       80|
|Engineering|      240|
+-----------+---------+`,
        note: 'Both produce the same numbers, but the DataFrame version skips Python pickling and triggers Catalyst optimization.',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Animated Comparison: Python RDD Path vs Native DataFrame Engine',
        subtitle: 'Click steps to trace serialization vs zero-copy execution',
        steps: [
          { label: 'RDD Python Pickle', detail: 'JVM bytes must be deserialized into Python objects via sockets for `lambda` execution.', metric: 'High CPU', accent: 'rose' },
          { label: 'DataFrame Catalyst', detail: 'Expression tree optimized logically before running any data.', metric: 'Zero Python', accent: 'indigo' },
          { label: 'Tungsten UnsafeRow', detail: 'Raw contiguous binary bytes processed inside CPU cache registers.', metric: '10x–50x Faster', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 03
  'cluster-anatomy': {
    zero: {
      syntax: {
        signature: 'spark-submit --master yarn|k8s --driver-memory 8g --executor-cores 4 --executor-memory 16g',
        params: [
          { name: '--driver-memory', description: 'Heap for SparkSession, Catalyst planning & collected results (never oversize unnecessarily).' },
          { name: '--executor-cores', description: 'Concurrent task slots per Executor JVM (`4–5` cores balances GC & HDFS throughput).' },
          { name: '--executor-memory', description: 'JVM heap (`<= 30g` keeps 32-bit Compressed Oops intact). Leave room for `memoryOverhead`!' },
        ],
      },
      codeBlock: {
        title: 'Inspecting Live Driver, Executor Cores & Dynamic Allocation via Code',
        code: `sc = spark.sparkContext
print("App Name:", sc.appName)
print("Master:", sc.master)
print("Default Parallelism:", sc.defaultParallelism)
print("Executor Memory:", spark.conf.get("spark.executor.memory", "default"))`,
        outputTable: `App Name: OrdersSilverETL
Master: k8s://https://10.0.0.1:443
Default Parallelism: 64
Executor Memory: 16g`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Cluster Anatomy Execution Flow: Driver → Executors → CPU Slots',
        subtitle: 'Driver plans once; Executors execute parallel partitions',
        steps: [
          { label: 'PySpark Driver', detail: 'Hosts Python interpreter, `SparkSession`, `DAGScheduler` and Jetty Web UI (`:4040`).', metric: '1 Node', accent: 'amber' },
          { label: 'Cluster Manager (K8s/YARN)', detail: 'Allocates isolated Executor containers with CPU + RAM + `memoryOverhead`.', metric: 'Containers', accent: 'cyan' },
          { label: 'Executor JVMs', detail: 'Each Executor runs 4–5 task threads concurrently + shares local NVMe & memory pool.', metric: 'Worker Nodes', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 04
  'dag-lineage': {
    zero: {
      syntax: {
        signature: 'Transformation (Lazy): filter/select/withColumn/join  →  Action (Eager): show()/count()/write()',
        params: [
          { name: 'Narrow Transformation', description: 'Each input partition feeds exactly 1 output partition (`filter`, `select`, `map`) — pipelined in 1 Stage!' },
          { name: 'Wide Transformation', description: 'Rows must redistribute by key across nodes (`groupBy`, `join`, `repartition`) — cuts a new Stage!' },
          { name: 'Action', description: 'Triggers physical Stage execution (`show`, `count`, `collect`, `write.parquet`).' },
        ],
      },
      codeBlock: {
        title: 'Watching Lazy Transformations Wait Until One Action Executes',
        code: `df = spark.range(0, 1000000).repartition(8)

# Lazy: 0 jobs run yet! Only appends nodes to logical lineage DAG:
narrow_df = df.filter("id % 2 == 0").selectExpr("id", "id % 10 as bucket")
wide_df = narrow_df.groupBy("bucket").count()

# Eager Action triggers Job -> Stage 0 (Scan+Filter+Map) -> Shuffle -> Stage 1 (Sum+Collect):
wide_df.show(5)`,
        outputTable: `+------+------+
|bucket| count|
+------+------+
|     0|100000|
|     6|100000|
|     4|100000|
|     8|100000|
|     2|100000|
+------+------+`,
        note: 'Calling two Actions (`wide_df.count()` then `wide_df.show()`) triggers TWO separate Jobs unless intermediate results are reused or cached.',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Narrow Pipeline vs Wide Shuffle Stage Boundary',
        subtitle: 'Why one `groupBy()` splits Execution into two Stages',
        steps: [
          { label: 'Stage 0 (Narrow Ops)', detail: '`range` + `filter(id % 2 == 0)` + partial sum fuse inside one stage per partition.', metric: 'Zero Network', accent: 'indigo' },
          { label: 'Shuffle Exchange Cut', detail: '`groupBy("bucket")` hashes keys into reducer buckets across network TCP.', metric: 'Stage Boundary', accent: 'amber' },
          { label: 'Stage 1 (Final Merge)', detail: 'Each reducer sums matching bucket totals cleanly and displays final rows.', metric: 'Action Done', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 05
  'spark-connect': {
    zero: {
      syntax: {
        signature: 'SparkSession.builder.remote("sc://spark-connect-server:15002").getOrCreate()',
        params: [
          { name: 'remote("sc://...")', description: 'Connects thin Python client over HTTP/2 + gRPC (`Protobuf` unresolved plans) — no local JVM needed!' },
          { name: 'Client vs Driver', description: 'Laptop/API/IDE only serializes logical plans (`~5 KB`), while Driver runs centrally in K8s/Databricks.' },
        ],
      },
      codeBlock: {
        title: 'Spark Connect Thin Client Session (Spark 3.4+ / 4.0)',
        code: `from pyspark.sql import SparkSession
from pyspark.sql.functions import col

# Lightweight client: zero Java/Py4J process spawned on your laptop!
spark = SparkSession.builder.remote("sc://analytics-driver.prod:15002").getOrCreate()

df = spark.table("prod.silver.orders").filter(col("status") == "PAID").limit(3)
df.show()`,
        outputTable: `+--------+-------+------+
|order_id|cust_id|status|
+--------+-------+------+
|  104821|   8812|  PAID|
|  104822|   3041|  PAID|
|  104829|   8812|  PAID|
+--------+-------+------+`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Spark Connect Architecture: Thin Client → gRPC Plan → Remote Cluster',
        subtitle: 'Decouples application client lifecycle from cluster JVM',
        steps: [
          { label: 'Thin Python Client', detail: 'Runs purely in Python (`~20 MB` dependency), converting DataFrame calls into Protobuf AST.', metric: 'Zero JVM', accent: 'cyan' },
          { label: 'HTTP/2 gRPC Stream', detail: 'Sends compact logical Plan Protobuf message over TLS port `15002`.', metric: '5 KB Plan', accent: 'indigo' },
          { label: 'Remote Connect Server', detail: 'Executes Catalyst + Tungsten on cluster Executors & streams Arrow batches back.', metric: 'Arrow Stream', accent: 'emerald' },
        ],
      },
    },
  },
};
