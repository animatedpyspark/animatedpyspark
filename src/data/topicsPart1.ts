import { Topic } from '../types/curriculum';

export const TOPICS_PART_1: Topic[] = [
  {
    id: 'what-is-spark-and-history',
    number: 1,
    trackId: 'zero-foundations',
    simulatorId: 'what-is-spark-and-history',
    title: 'What Is Apache Spark & PySpark? History, Hadoop Problem & Why Spark Exists',
    shortTitle: 'What Is Spark, PySpark & History',
    tagline:
      'Start from absolute zero: the 2005 CPU wall, why Hadoop MapReduce was slow, how Matei Zaharia invented Spark at UC Berkeley in 2009, and how PySpark fits in.',
    difficulty: 'Zero → Foundation',
    experienceBand: 'Absolute Zero → Architect',
    readMinutes: 14,
    sparkVersions: 'Spark 1.0 – 4.0',
    zeroAnalogy:
      'Imagine assembling 1,000 cars in a slow factory (**Hadoop MapReduce**) where after tightening EVERY single bolt, workers must pack the half-built car into a crate, lock it in a distant warehouse (HDFS disk), and unpack it again for the next step! **Apache Spark** keeps the cars rolling smoothly right on an in-memory assembly belt (~100x faster)—and **PySpark** gives Python engineers an effortless steering wheel to run that entire factory!',
    mentalModel:
      '**Apache Spark** is an open-source, distributed, **in-memory computing engine** (written natively in Scala/JVM) plus a unified stack of 4 libraries (**Spark SQL**, **Structured Streaming**, **MLlib**, **GraphX**). **PySpark** is the official Python API that lets Python code drive that JVM cluster engine cleanly over Py4J or Spark Connect gRPC.',
    scaleImpact:
      'Replaces slow disk-bound MapReduce jobs and fragmented big-data tool zoos (Hive + Storm + Mahout + Giraph) with ONE unified compute engine—running anywhere from a laptop (`local[*]`) to Kubernetes, YARN, or Databricks.',
    deepSections: [
      {
        title: 'Level 0 (Absolute Zero): History, Problem Statement & Why Spark Was Needed',
        level: 'zero',
        badge: 'From Zero History',
        summary:
          'To understand WHY Spark exists, look at the three real problems engineers hit between 2003 and 2009.',
        bullets: [
          {
            label: '1. The 2005 CPU Wall & Big Data Explosion',
            detail:
              'Until ~2005, hardware makers kept making single CPU cores faster every year, so single-machine databases and Python scripts ran faster automatically. Around 2005, single-core clock speeds hit thermal/physics limits while data storage costs plummeted (**Volume, Velocity, Variety**). One server simply ran out of RAM and hours in the day.',
          },
          {
            label: '2. Problem Statement — Hadoop MapReduce Disk Bottleneck (2004–2008)',
            detail:
              'Google published **GFS** (2003) and **MapReduce** (2004), inspiring **Apache Hadoop** (`HDFS` + `MapReduce`). Hadoop scaled across cheap servers, **BUT** had two huge pain points: (a) every intermediate Map → Reduce step read and wrote ALL data back to slow **HDFS disk**—making iterative ML (10–20 passes) and multi-step ETL painstakingly slow; (b) engineers had to maintain a messy zoo of separate systems (Hadoop batch, Hive SQL, Storm streaming, Mahout ML, Giraph graphs).',
          },
          {
            label: '3. The Solution — UC Berkeley AMPLab Creates Spark (2009 → Today)',
            detail:
              'In **2009**, **Matei Zaharia** and UC Berkeley AMPLab built **Spark** (*"Spark: Cluster Computing with Working Sets"*), keeping intermediate data in **Cluster RAM** (`up to 100x faster in-memory, ~10x faster on disk`)! Open-sourced in **2010**, donated to the **Apache Software Foundation** (and **Databricks** founded) in **2013**, Spark **1.0** (2014) -> Spark **2.0** (2016: `SparkSession`, Catalyst, Tungsten, Structured Streaming) -> Spark **3.0** (2020: AQE, Dynamic Pruning) -> Spark **4.0** (Spark Connect gRPC).',
          },
        ],
      },
      {
        title: 'Level 1 (Beginner Clarity): What Is Apache Spark vs PySpark vs Hadoop vs Pandas?',
        level: 'practitioner',
        badge: 'Clear Comparison',
        summary:
          'Newcomers often confuse Spark with Hadoop or think PySpark replaces Python. Here is the crystal-clear map.',
        bullets: [
          {
            label: 'Spark = Compute Engine Only (Does NOT Require Hadoop!)',
            detail:
              '**Hadoop** bundles storage (`HDFS`), resource scheduling (`YARN`), and compute (`MapReduce`). **Spark** does computation ONLY—it can read from S3, Azure ADLS, GCS, Kafka, SQL databases, Delta Lake, OR HDFS, and run on Standalone clusters, Kubernetes, YARN, Mesos, or your laptop (`local[*]`).',
          },
          {
            label: 'What Is PySpark (`pip install pyspark`)?',
            detail:
              'Spark core itself is written in **Scala** and runs on the **JVM**. **PySpark** is the Python API wrapping Spark so data scientists and engineers write familiar Python (`df.filter().groupBy()`) while Spark compiles and runs heavy lifting in parallel C-like JVM memory!',
          },
          {
            label: 'Unified 4-Library Stack + When NOT to Use Spark',
            detail:
              'Spark Core powers **Spark SQL** (DataFrames/tables), **Structured Streaming** (live Kafka streams), **MLlib** (distributed ML), and **GraphX/GraphFrames**. Still: if your dataset fits comfortably under **~1–10 GB** on 1 machine, local **Pandas / Polars / DuckDB** starts in milliseconds with zero cluster overhead!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `SparkContext` (`sc`) vs `SparkSession` (`spark`) Evolution',
        level: 'internals',
        badge: 'Entry Point Internals',
        summary:
          'Why older Spark 1.x books create `SparkContext` + `SQLContext` + `HiveContext`, while Spark 2.0+ uses one `SparkSession`.',
        bullets: [
          {
            label: 'Pre-Spark 2.0: Fragmented Context Objects',
            detail:
              'In Spark 1.x, `SparkContext` (`sc`) connected RDD jobs to the cluster, `SQLContext` handled DataFrames, `HiveContext` ran HiveQL, and `StreamingContext` drove micro-batches.',
          },
          {
            label: 'Spark 2.0+: Unified `SparkSession` (`spark`) + `Py4J` Bridge',
            detail:
              '`SparkSession.builder.appName(...).getOrCreate()` unifies all contexts cleanly (`spark.sparkContext` still exposes the underlying `sc`!). In classic PySpark, `SparkSession` forks a JVM and talks over a local **Py4J** socket; in Spark 3.4+/4.0 **Spark Connect**, it talks cleanly over remote gRPC without even installing Java on your laptop.',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / Architect): Cloud Disaggregation & Modern Spark Stack',
        level: 'principal',
        badge: 'Evolution & Trade-Offs',
        summary:
          'Understanding why modern data teams run Spark on S3/ADLS + Kubernetes/Databricks instead of static on-prem Hadoop clusters.',
        bullets: [
          {
            label: 'Why Compute-Storage Disaggregation Beat HDFS',
            detail:
              'Cloud object stores (S3, ADLS Gen2, GCS) store petabytes cheaply at 99.999999999% durability without tying data lifecycles to running Spark clusters. Clusters autoscale (`2 → 200` executors) for jobs and terminate afterward, while **Delta Lake / Iceberg** add ACID transactions on top of files.',
          },
          {
            label: 'Choosing Cluster Managers Today',
            detail:
              '**Standalone** suits small dedicated setups; **YARN** serves legacy on-prem Hadoop; **Apache Mesos** is deprecated; **Kubernetes** and **Databricks** managed runtimes (with Photon C++ SIMD execution) dominate modern cloud deployments.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Your Very First PySpark Program: Modern SparkSession vs Legacy 1.x Context Setup',
      subtitle: 'Starting from a clean Python script or `./bin/pyspark` interactive shell',
      badCode: {
        label: 'Legacy Spark 1.x Pattern: Multiple Boilerplate Contexts + Raw Disk Strings',
        code: `from pyspark import SparkConf, SparkContext
from pyspark.sql import SQLContext

# Spark 1.x required wiring SparkConf -> SparkContext -> SQLContext separately!
conf = SparkConf().setAppName("LegacyApp").setMaster("local[*]")
sc = SparkContext(conf=conf)
sqlContext = SQLContext(sc)

lines = sc.textFile("sales.csv")  # Unstructured strings; no column awareness!`,
        whySlow:
          'Separate context objects fragment configuration and force legacy RDD string splitting without Catalyst schema optimizations.',
      },
      goodCode: {
        label: 'Modern PySpark (2.0 → 4.0): Single Unified SparkSession + Structured Read',
        code: `from pyspark.sql import SparkSession, functions as F

# 1) Create ONE unified entry point (wraps SparkContext + SQL + Catalog):
spark = (
    SparkSession.builder
    .appName("FirstPySparkPipeline")
    .master("local[*]")          # Runs locally on all CPU cores; omit on Databricks/yarn
    .getOrCreate()
)

# 2) Same DataFrame engine supports Python methods AND SQL queries seamlessly:
df = spark.read.csv("sales.csv", header=True, inferSchema=True)
summary = df.filter(F.col("amount") > 0).groupBy("region").agg(F.sum("amount").alias("total"))
summary.show()

spark.stop()`,
        whyFast:
          'Single unified entry point automatically engages Catalyst query optimization, Tungsten in-memory binary execution, and native multi-core parallelism.',
      },
    },
    physicalPlan: {
      queryContext: 'Unified Stack Execution: PySpark DataFrame & Spark SQL share 1 Catalyst + Core Engine',
      lines: [
        {
          indent: 0,
          operator: 'PySpark Driver (SparkSession -> Py4J / Connect) -> JVM DAGScheduler',
          annotation: 'Translates declarative DataFrame calls lazily into an in-memory DAG',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: '*(2) HashAggregate(keys=[region], functions=[sum(amount)])',
          annotation: 'Final merge in cluster Executor RAM (zero intermediate HDFS disk write!)',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- *(1) Filter (amount > 0) <- In-Memory Worker Execution',
          annotation: 'Runs across partitions in parallel rather than 1 laptop thread',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.master',
        defaultVal: 'None (supplied via spark-submit)',
        recommended: '"local[*]" locally; "yarn" / "k8s://..." in prod',
        impact: 'Selects where Executors spawn (all local CPU cores for dev, or cluster manager in prod).',
      },
      {
        key: 'spark.app.name',
        defaultVal: 'random UUID',
        recommended: 'Clear pipeline identifier (e.g. "OrdersSilverETL")',
        impact: 'Labels the application clearly inside Spark UI and cluster monitoring consoles.',
      },
    ],
    quiz: [
      {
        id: 'q00-1',
        scenario:
          'Why did Matei Zaharia’s team at UC Berkeley AMPLab invent Apache Spark in 2009 when Hadoop MapReduce already existed?',
        options: [
          'Hadoop could only read CSV files and had no storage system',
          'Hadoop MapReduce forced writing intermediate data to HDFS disk after every Map/Reduce step—making iterative ML and multi-step analytics 10x–100x slower alongside fragmented tools',
          'Python did not exist before 2009',
          'Spark replaces cloud object storage like S3',
        ],
        correctIndex: 1,
        explanation:
          'MapReduce’s disk-heavy barrier between every job destroyed performance on iterative ML and interactive analytics. Spark solved this via in-memory distributed processing plus a unified engine stack.',
      },
      {
        id: 'q00-2',
        scenario:
          'True or False: PySpark runs 100% natively in pure Python without Java, AND Apache Spark requires installing Hadoop HDFS first.',
        options: [
          'True — Spark is pure Python and requires HDFS',
          'False — Spark Core runs inside the JVM (PySpark bridges Python -> JVM via Py4J/Connect), and Spark is storage-agnostic so it runs cleanly without Hadoop on S3/ADLS/K8s/Local',
          'True — only Scala uses the JVM',
          'False — PySpark can only run on Windows laptops',
        ],
        correctIndex: 1,
        explanation:
          'Spark is written in Scala on the JVM and separates compute cleanly from storage—it runs great on laptops, Kubernetes, or cloud lakes with zero Hadoop dependency.',
      },
    ],
  },
  {
    id: 'single-vs-distributed',
    number: 2,
    trackId: 'zero-foundations',
    simulatorId: 'single-vs-distributed',
    title: 'From Zero to Distributed: Why Single-Node Python Fails & How Partitions Work',
    shortTitle: 'Zero → Distributed Partitions',
    tagline:
      'Start from zero: why Pandas crashes at 100 GB, how Spark slices files into immutable Partitions across machines, and your first DataFrame pipeline.',
    difficulty: 'Zero → Foundation',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 14,
    sparkVersions: 'Spark 1.x – 4.0',
    zeroAnalogy:
      'Imagine counting 10 million playing cards alone at one desk (Pandas): your desk overflows and takes hours. Spark puts 100 friends at 100 desks, hands each friend 100,000 cards (a Partition), asks everyone to count locally in parallel, and adds up the 100 subtotals.',
    mentalModel:
      'A Spark DataFrame is NOT stored in one machine’s RAM—it is a logical blueprint describing N distributed Partitions scattered across worker servers. Transformations create immutable child blueprints lazily; only Actions compute.',
    scaleImpact:
      'Choosing distributed partitioning turns an impossible single-node MemoryError into predictable horizontal scaling—simply add nodes to handle 10 GB, 10 TB, or 1 PB.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Why Pandas Crashes & What a DataFrame Really Is',
        level: 'zero',
        badge: 'Start From Zero',
        summary:
          'In standard Python/Pandas, `pd.read_csv("sales.csv")` tries to load the entire uncompressed file into ONE computer’s RAM using 1 CPU core.',
        bullets: [
          {
            label: 'Memory Wall & 3x–5x Pandas Inflation',
            detail:
              'A 20 GB CSV file on disk often consumes 70–100 GB in Pandas RAM because Python strings and object pointers add massive overhead—crashing laptops and single VMs instantly.',
          },
          {
            label: 'Spark’s Solution: Split Into Partitions',
            detail:
              'Spark cuts that 20 GB dataset into e.g. 160 chunks of 128 MB called Partitions. Four worker nodes with 4 cores each read and filter 16 chunks simultaneously without ever holding all 20 GB on one machine!',
          },
          {
            label: 'Schemas & Columns (`StructType`)',
            detail:
              'Every DataFrame enforces a strict typed table schema (`user_id: long`, `price: double`, `ts: timestamp`) unlike schemaless Python dicts, enabling C-speed columnar execution.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Transformations vs Actions & Immutability',
        level: 'practitioner',
        badge: 'Core API Habits',
        summary:
          'You never mutate a Spark DataFrame in place. Every `.filter()` or `.withColumn()` returns a brand-new immutable DataFrame recipe.',
        bullets: [
          {
            label: 'Read → Transform → Write Pattern',
            detail:
              'Always specify explicit schemas (avoid `inferSchema=True` on billion-row CSVs, which scans the whole file twice!). Chain `select`, `filter`, `withColumn`, `groupBy`, then write distributed Parquet/Delta.',
          },
          {
            label: 'Never Loop `df.withColumn()` 100 Times!',
            detail:
              'Chaining `withColumn` inside a loop builds deeply nested Catalyst Project trees. Prefer a single `df.select([expr1, expr2, ...])` or `df.withColumns({...})` in Spark 3.3+!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): How `FileSplit` & Partition Sizing Work on Disk',
        level: 'internals',
        badge: 'Input Splitting',
        summary:
          'Spark does not physically pre-copy files to create partitions—`FilePartition` maps logical byte ranges directly onto cloud object ranges.',
        bullets: [
          {
            label: 'Byte-Range Splitting (`maxPartitionBytes = 128 MB`)',
            detail:
              'For splittable formats (Parquet, uncompressed CSV, JSON lines), Spark groups small files together or slices huge 10 GB files into 128 MB logical byte ranges (`FileSplit`), assigning 1 Task per slice.',
          },
          {
            label: 'Unsplittable Gzip Trap!',
            detail:
              'A single 20 GB `.csv.gz` file CANNOT be split mid-stream—Spark launches ONE single task on ONE executor to decompress all 20 GB, starving 99% of your cluster!',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Never Use `inferSchema=True` or `.gz` for Large Lakes',
          body: 'Reading 500 GB of `.csv.gz` with `inferSchema=True` forces two passes over single-threaded gzip streams. Always use splittable Parquet/Zstd/Snappy with explicit `StructType` schemas.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Amdahl’s Law, Data Locality & Serialization',
        level: 'principal',
        badge: '40-Yr Systems Depth',
        summary:
          'Distributed compute is bounded by the slowest serial fraction (Driver bottlenecks, skew, network) and I/O bandwidth rather than CPU clock speed.',
        bullets: [
          {
            label: 'Compute Moves to Storage vs Storage-Compute Disaggregation',
            detail:
              'In classic HDFS, Spark used `PROCESS_LOCAL` / `NODE_LOCAL` / `RACK_LOCAL` delay scheduling (`spark.locality.wait=3s`). On modern S3/GCS/ADLS cloud lakes, all storage is remote network I/O, making columnar projection and HTTP Range GET coalescing (`spark.hadoop.fs.s3a.readahead.range`) far more important than rack locality!',
          },
          {
            label: 'Task Scheduling Overhead Floor (~5–15ms per Task)',
            detail:
              'If you split 100 MB into 10,000 tiny 10 KB partitions, Driver RPC dispatch + Task deserialization dominates runtime (`10,000 * 10ms = 100s` doing zero actual math). Target 100–256 MB uncompressed per task!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Your First Scalable PySpark Pipeline vs Single-Node Traps',
      subtitle: 'Explicit schemas + single `withColumns()` projection instead of Pandas/loops',
      badCode: {
        label: 'Anti-Pattern: Pandas OOM + inferSchema + 50x withColumn Loop',
        code: `import pandas as pd
# 1) Crashes with MemoryError on 80 GB CSV:
pdf = pd.read_csv("s3://bucket/80gb_events.csv")

# 2) Even in Spark, inferSchema=True scans 80 GB TWICE, and loop bloats Catalyst!
df = spark.read.option("inferSchema", "true").csv("s3a://bucket/80gb_events.csv")
for i in range(50):
    df = df.withColumn(f"flag_{i}", F.col("val") > i)`,
        whySlow:
          'Pandas pulls everything into single-node RAM; `inferSchema` forces an extra full-scan job; 50 chained `withColumn` calls create 50 nested Project nodes.',
      },
      goodCode: {
        label: 'Production Pattern: Explicit StructType + Distributed Spark + Batch Select',
        code: `from pyspark.sql import SparkSession, functions as F
from pyspark.sql.types import StructType, StructField, LongType, DoubleType, StringType

spark = SparkSession.builder.appName("SalesPipeline").getOrCreate()

schema = StructType([
    StructField("user_id", LongType(), False),
    StructField("country", StringType(), True),
    StructField("amount", DoubleType(), True),
])

df = spark.read.schema(schema).parquet("s3a://bucket/events_parquet/")

# Single Project node with all derived columns at once:
clean = (
    df.filter(F.col("amount") > 0)
      .withColumns({f"flag_{i}": F.col("amount") > i for i in range(50)})
)
clean.write.mode("overwrite").parquet("s3a://bucket/events_clean/")`,
        whyFast:
          'Streams 128 MB Parquet partitions in parallel across all workers with zero extra schema scan and a single flat Catalyst projection.',
      },
    },
    physicalPlan: {
      queryContext: 'Distributed 128 MB Parquet partition scan across parallel executor slots',
      lines: [
        {
          indent: 0,
          operator: '*(1) Project [user_id#0L, country#1, amount#2, (amount#2 > 0.0) AS flag_0#5, ...]',
          annotation: 'All 50 columns computed in 1 single fused Java loop per partition',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- *(1) Filter (isnotnull(amount#2) AND (amount#2 > 0.0))',
          annotation: 'Runs inside the exact same task thread right after reading each 128MB slice',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- FileScan parquet [user_id#0L,country#1,amount#2]',
          annotation: 'Spark slices files into ~128 MB FilePartitions -> 1 Task per partition',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.files.maxPartitionBytes',
        defaultVal: '134217728 (128 MB)',
        recommended: '128m–256m',
        impact: 'Target byte size per input FileScan partition.',
      },
      {
        key: 'spark.sql.files.openCostInBytes',
        defaultVal: '4194304 (4 MB)',
        recommended: '4m–16m',
        impact:
          'Virtual padding added per file when packing tiny files together into 128 MB partitions.',
      },
    ],
    quiz: [
      {
        id: 'q01-1',
        scenario:
          'You upload a single 40 GB `.csv.gz` file to S3 and run Spark on a 100-core cluster, yet Spark UI shows only 1 Task running for 45 minutes while 99 cores sit idle. Why?',
        options: [
          'S3 throttled 99 cores',
          'Gzip (.gz) is NOT splittable, so Spark must assign the entire 40 GB file to 1 single partition/task',
          'CSV files cannot run in parallel in Spark',
          'You forgot to call .cache()',
        ],
        correctIndex: 1,
        explanation:
          'Standard gzip streams cannot be seeked to arbitrary byte offsets mid-file. Always convert or ingest large files as Parquet (with Snappy/Zstd blocks) or split into multiple files.',
      },
      {
        id: 'q01-2',
        scenario:
          'Why is `df.withColumns({...})` (or a single `.select(...)`) strongly preferred over calling `df = df.withColumn(...)` inside a 200-iteration Python loop?',
        options: [
          'Loops do not work with PySpark DataFrames',
          'Each `withColumn` wraps the LogicalPlan in a new nested Project node, causing Catalyst optimization time & Driver memory to grow quadratically',
          'withColumns disables lazy evaluation',
          'withColumn always triggers a network shuffle',
        ],
        correctIndex: 1,
        explanation:
          'Every individual `withColumn` adds another Project wrapper onto Catalyst’s immutable tree, slowing rule resolution exponentially once depth hits 100–300.',
      },
    ],
  },
  {
    id: 'rdd-vs-dataframe',
    number: 3,
    trackId: 'zero-foundations',
    simulatorId: 'rdd-vs-dataframe',
    title: 'RDDs vs DataFrames vs Spark SQL: Evolution of Spark APIs',
    shortTitle: 'RDD vs DataFrame vs SQL',
    tagline:
      'From Spark 1.x unstructured Java/Python RDDs to typed/Catalyst DataFrames—and the rare cases where RDDs still matter.',
    difficulty: 'Zero → Foundation',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 13,
    sparkVersions: 'Spark 1.x – 4.0',
    zeroAnalogy:
      'An RDD is like sending opaque sealed boxes by mail: the postal service (Spark) cannot look inside the boxes to sort or optimize them. A DataFrame is an itemized transparent manifest: Catalyst reads every column name and type, throws out unused columns, and compiles native C-like machine loops!',
    mentalModel:
      'DataFrames and Spark SQL compile to the EXACT same Catalyst Logical/Physical Plan and Tungsten `UnsafeRow` bytecode. Python RDDs bypass Catalyst completely and pay heavy Pickle + Python interpreter costs per row.',
    scaleImpact:
      'Rewriting legacy `.rdd.map().filter()` logic into DataFrame/SQL typically cuts runtime 10x–30x and slashes Executor RAM usage 4x.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): What Are RDDs, DataFrames, Datasets, and SQL?',
        level: 'zero',
        badge: 'API Mental Map',
        summary:
          'Spark evolved across three generations so developers get both raw distributed control and automatic SQL-speed optimization.',
        bullets: [
          {
            label: 'RDD (Resilient Distributed Dataset — Spark 1.0)',
            detail:
              'An immutable distributed collection of arbitrary Python/JVM objects. Great for unstructured binary streams or custom graph algorithms, zero awareness of schemas or columns.',
          },
          {
            label: 'DataFrame & Spark SQL (Spark 1.3+ — The Standard)',
            detail:
              'Data arranged into named typed columns. Whether you write `df.filter("age > 30").groupBy("dept").count()` or `spark.sql("SELECT dept, COUNT(*) FROM t WHERE age > 30 GROUP BY dept")`, BOTH generate identical execution speed!',
          },
          {
            label: 'Dataset[T] (Scala/Java Only)',
            detail:
              'Gives JVM languages compile-time static type checking on top of Catalyst; because Python is dynamically typed, PySpark’s `DataFrame` IS essentially `Dataset[Row]`.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Choosing SQL vs PySpark DataFrame API',
        level: 'practitioner',
        badge: 'Clean Ergonomics',
        summary:
          'Zero performance difference exists between Spark SQL strings and PySpark DataFrame method calls—pick based on readability and composability.',
        bullets: [
          {
            label: 'PySpark DataFrame API Excels At...',
            detail:
              'Programmatic dynamic column generation, modular testable Python helper functions, unit testing, and IDE type hints.',
          },
          {
            label: 'Spark SQL (`spark.sql(...)`) Excels At...',
            detail:
              'Complex multi-CTE analytics, `MERGE INTO`, DDL statements, window analytics, and sharing readable logic with SQL analysts. Notice Spark 3.4+ parameterized SQL: `spark.sql("SELECT * FROM t WHERE id = :uid", args={"uid": 42})` prevents SQL injection!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Why Python RDDs Are 10x–30x Slower Than DataFrames',
        level: 'internals',
        badge: 'Catalyst + Tungsten Bypass',
        summary:
          'Calling `.rdd` on a DataFrame forces Spark to eject rows from Tungsten off-heap `UnsafeRow` into JVM objects, Pickle them to Python, and run opaque lambdas.',
        bullets: [
          {
            label: 'No Predicate Pushdown or Column Pruning',
            detail:
              '`rdd.map(lambda r: r.name).filter(...)` cannot tell Parquet to read only `name`, nor can it push filters down before reading disk.',
          },
          {
            label: 'Python `groupByKey()` vs `reduceByKey()` History',
            detail:
              'In RDDs, `groupByKey()` shuffles EVERY raw value over the network, whereas `reduceByKey()` combines locally first. DataFrame `groupBy().sum()` does `reduceByKey`-style partial aggregation automatically!',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): When Low-Level RDDs Are Still Irreplaceable',
        level: 'principal',
        badge: 'Systems Escape Hatch',
        summary:
          'DataFrames assume relational tabular structure; a Principal Engineer drops to RDDs or `mapInPandas` only for specific physical control.',
        bullets: [
          {
            label: '`sc.parallelize`, `textFile` vs `wholeTextFiles` & Pair RDDs',
            detail:
              '`sc.textFile(path)` yields 1 string per line; `sc.wholeTextFiles(dir)` yields `(filename, entire_content)` pairs for small config files. Pair RDDs (`(k, v)`) unlock `reduceByKey`, `aggregateByKey(zero, seqOp, combOp)` (changes return type cleanly!), `combineByKey`, `cogroup` (multi-RDD join preserving empty iterables!), and `lookup(key)`.',
          },
          {
            label: '`map` vs `flatMap`, `mapPartitionsWithIndex`, `pipe()` & `fold()` Trap',
            detail:
              '`map` returns 1 output per input; `flatMap` flattens nested lists (`1 -> 0..N` words). `mapPartitionsWithIndex` passes `(part_idx, iterator)` to inspect or pool 1 DB connection per partition! `pipe("./script.py")` streams RDD rows via stdin/stdout to external binaries. And **`fold(zeroValue)` applies `zeroValue` ONCE per partition AND once again when combining partition results**—non-neutral values like `fold(5)(+)` change by partition count!',
          },
          {
            label: 'Exact Custom `Partitioner` & `top(k)` vs `takeOrdered(k)`',
            detail:
              'DataFrames only expose `HashPartitioning` and `RangePartitioning`. RDD `.partitionBy(HashPartitioner | RangePartitioner | custom)` gives domain-aware routing or `zipWithIndex()`, while Actions `top(k)` / `takeOrdered(k)` compute distributed Top-K heaps without pulling the whole RDD to the Driver!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Converting Opaque Python RDD Logic to Catalyst DataFrames (and Safe `mapPartitions`)',
      subtitle: 'Identical results, 15x faster execution, zero Pickle bottleneck',
      badCode: {
        label: 'Anti-Pattern: Python RDD groupByKey + Opaque Lambdas',
        code: `# Every row leaves Tungsten -> Pickled -> Python -> Shuffled raw -> Unpickled!
totals = (
    df.rdd
      .filter(lambda r: r.status == "PAID")
      .map(lambda r: (r.acct_id, r.amount))
      .groupByKey()  # Shuffles ALL raw values with zero map-side combine!
      .mapValues(sum)
      .toDF(["acct_id", "total"])
)`,
        whySlow:
          'Zero Parquet column pruning, zero Catalyst pushdown, Pickle serialization on every row, and `groupByKey` floods the network with raw tuples.',
      },
      goodCode: {
        label: 'Production Pattern: DataFrame / Parameterized Spark SQL',
        code: `from pyspark.sql import functions as F

# Identical plan whether written in DataFrame API or Spark SQL:
totals = (
    df.filter(F.col("status") == "PAID")
      .groupBy("acct_id")
      .agg(F.sum("amount").alias("total"))
)

# Or using safe Spark 3.4+ parameterized SQL:
df.createOrReplaceTempView("orders")
totals_sql = spark.sql(
    "SELECT acct_id, SUM(amount) AS total FROM orders WHERE status = :st GROUP BY acct_id",
    args={"st": "PAID"}
)`,
        whyFast:
          'Catalyst prunes unused columns, pushes `status = "PAID"` into Parquet min/max stats, compiles Tungsten CodeGen, and runs `partial_sum` before shuffling.',
      },
    },
    physicalPlan: {
      queryContext: 'DataFrame API and Spark SQL compile into this exact same Physical Plan',
      lines: [
        {
          indent: 0,
          operator: '*(2) HashAggregate(keys=[acct_id#1], functions=[sum(amount#2)])',
          annotation: 'Final merge in Tungsten registers',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- Exchange hashpartitioning(acct_id#1, 200)',
          annotation: 'Only partial sums cross the network',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- *(1) HashAggregate(keys=[acct_id#1], functions=[partial_sum(amount#2)])',
          annotation: 'Map-side combine (like reduceByKey automatically!)',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- FileScan parquet [acct_id#1,amount#2,status#3] PushedFilters: [EqualTo(status,PAID)]',
          annotation: 'Reads only 3 columns and skips non-PAID Parquet row groups!',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.serializer',
        defaultVal: 'org.apache.spark.serializer.JavaSerializer',
        recommended: 'org.apache.spark.serializer.KryoSerializer (for RDD / custom objects)',
        impact:
          'DataFrames use Tungsten binary encoders automatically, but if you use RDDs or broadcast Scala/Java objects, Kryo is 5x–10x faster and smaller.',
      },
    ],
    quiz: [
      {
        id: 'q02-1',
        scenario:
          'Two engineers implement the exact same filter + aggregation: Engineer A uses PySpark DataFrame calls (`df.filter(...).groupBy(...).sum()`), Engineer B uses `spark.sql(...)`. Which runs faster?',
        options: [
          'Spark SQL runs 2x faster because SQL skips Python',
          'DataFrame API runs faster because it skips SQL parsing',
          'Identical speed — both produce the exact same Catalyst LogicalPlan, Physical Plan, and Tungsten bytecode',
          'DataFrame API runs inside Python workers while SQL runs on JVM',
        ],
        correctIndex: 2,
        explanation:
          'Both DataFrame API and Spark SQL compile into identical Catalyst `TreeNode` trees and execute the exact same Tungsten Whole-Stage generated Java code.',
      },
      {
        id: 'q02-2',
        scenario:
          'Why does `rdd.map(fn)` bypass Catalyst Column Pruning even if `fn` only accesses `row.user_id`?',
        options: [
          'Because `fn` is an opaque Python bytecode function — Catalyst cannot inspect what fields inside `Row` the lambda reads',
          'Parquet does not work with RDDs',
          'RDDs disable lazy evaluation',
          'Python lambdas run on the Driver',
        ],
        correctIndex: 0,
        explanation:
          'Spark treats Python functions in RDD transformations as opaque blobs, forcing `FileScan` to deserialize all columns before passing `Row` objects to Python.',
      },
    ],
  },
  {
    id: 'cluster-anatomy',
    number: 4,
    trackId: 'core-architecture',
    simulatorId: 'cluster-anatomy',
    title: 'Cluster Anatomy: Driver, Executors, Slots & Py4J IPC',
    shortTitle: 'Cluster & Py4J IPC',
    tagline:
      'What physically runs inside the Driver JVM, Executor JVMs, and Python worker daemons when you call df.count().',
    difficulty: 'Zero → Foundation',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Think of a restaurant kitchen: the Driver is the Head Chef holding the recipe and assigning orders; Executors are kitchen stations; CPU cores are burners on each stove (task slots); Python UDFs are having to walk across the street to translate every ingredient into another language before cooking.',
    mentalModel:
      'PySpark is NOT a pure-Python engine. Your Python driver script controls a JVM Driver over a local socket (Py4J). The JVM Driver distributes serialized tasks to Executor JVMs, which only spawn Python worker processes when non-JVM Python UDFs are needed.',
    scaleImpact:
      'Mis-sizing executor cores vs memory triggers massive GC pauses or idle CPU slots, while accidentally invoking Python UDFs forces every single row through socket serialization between JVM and Python.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Driver vs Executors — Who Does the Work?',
        level: 'zero',
        badge: 'Beginner Clarity',
        summary:
          'Beginners often think Python loops or `df.collect()` run distributed—actually, your Driver is ONE single machine that coordinates Executors.',
        bullets: [
          {
            label: 'Driver = Brain (1 Machine)',
            detail:
              'Runs your Python `main.py`, creates `SparkSession`, plans the query, and tracks which worker handles which partition. Should NEVER hold gigabytes of table rows.',
          },
          {
            label: 'Executors = Muscle (Many Machines)',
            detail:
              'Worker processes scattered across the cluster. Each Executor has CPU slots (`cores`) and RAM (`memory`) that actually read Parquet files, filter rows, join tables, and write output.',
          },
          {
            label: 'Deploy Mode: `client` vs `cluster`',
            detail:
              'In **`--deploy-mode client`**, the Driver runs on your laptop or edge gateway (great for interactive notebooks—if your laptop sleeps, the job dies!). In **`--deploy-mode cluster`**, the Driver launches inside a managed cluster container (the production default, surviving client disconnects).',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Sizing Executors (`cores` vs `memory` vs `memoryOverhead`)',
        level: 'practitioner',
        badge: 'Cluster Sizing',
        summary:
          'On a 10-node cluster (16 cores, 64 GB RAM per node), you get vastly better throughput with 3 Executors per node (5 cores, 19 GB each) than 1 giant 16-core executor or 16 tiny 1-core executors.',
        bullets: [
          {
            label: 'Cluster Managers & `spark-submit` CLI Anatomy',
            detail:
              'Spark plugs into 4 resource managers: **Standalone** (built-in), **Hadoop YARN**, **Kubernetes (`k8s://`)**, and **Mesos (deprecated)**—or **Databricks Compute** (`All-Purpose` interactive notebooks vs cheaper `Job Clusters` for scheduled workflows + warm `Cluster Pools` + `DBFS /FileStore`). Launch jobs uniformly with `spark-submit --master ... --deploy-mode cluster --num-executors 10 --executor-cores 5 --executor-memory 16g app.py`.',
          },
          {
            label: 'Closure Capture Trap (`self.field`) & `SparkFiles.get()`',
            detail:
              'Referencing `self.threshold` inside a task lambda forces Python/JVM to pickle the ENTIRE containing `self` object (crashing with `NotSerializableException` or bloated tasks!). Copy `threshold = self.threshold` into a local variable first! Need a tiny helper config file on every worker? Call `sc.addFile(path)` and read via `SparkFiles.get(filename)`.',
          },
          {
            label: 'Optimal Cores-per-Executor Sweet Spot (4–5 cores)',
            detail:
              '1-core executors waste RAM duplicating Broadcast tables & JVM metaspace. 16+ core executors trigger HDFS/S3 client contention and multi-second Stop-The-World GC pauses.',
          },
          {
            label: 'Container Overhead (`spark.executor.memoryOverhead`)',
            detail:
              'Total Kubernetes Pod / YARN container RAM = JVM Heap (`spark.executor.memory`) + `memoryOverhead` (`max(384MB, 10% of heap)`). Python workers, Netty direct buffers, and RocksDB live in `memoryOverhead`!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Py4J Gateway & `pyspark.daemon` Forking',
        level: 'internals',
        badge: 'JVM ↔ Python IPC',
        summary:
          'When you run `SparkSession.builder.getOrCreate()`, Python forks a JVM process running `py4j.GatewayServer` on a localhost socket.',
        bullets: [
          {
            label: 'Control Plane Only vs Data Plane Escape',
            detail:
              'Built-in `F.col`, `F.sum`, `F.when` only send tiny AST RPCs over Py4J during planning—Executors run 100% pure JVM bytecode with ZERO Python workers! Only `@udf` or `@pandas_udf` forks `pyspark.daemon` inside Executors.',
          },
          {
            label: 'CoarseGrainedExecutorBackend & Netty RPC',
            detail:
              'Once the Cluster Manager (K8s/YARN) starts Executor containers, Executors register straight back with the Driver and stay alive for the entire app, accepting tasks over persistent Netty TCP connections.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Kubernetes Exit Code 137 (OOMKilled) vs Java Heap OOM',
          body: 'If your Executor dies with Exit Code 137 while Spark UI shows JVM Heap at 40%, your off-heap `memoryOverhead` (Python Pandas UDFs, Arrow buffers, or Netty off-heap) exceeded the container cgroup limit!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Compressed Oops, NUMA & K8s Pod Limits',
        level: 'principal',
        badge: 'Hardware & JVM Physics',
        summary:
          'At >32 GB JVM heap, the JVM disables Compressed Oops (`-XX:+UseCompressedOops`), jumping every object reference from 32 bits to 64 bits and silently wasting ~15–20% heap!',
        bullets: [
          {
            label: 'The 32 GB Heap Cliff',
            detail:
              'Never size a single Executor JVM heap between 32 GB and 48 GB—if a node has 128 GB RAM, prefer multiple 20–28 GB executors (`< 31 GB` heap) so Compressed Oops stays active and GC pause time stays sub-200ms.',
          },
          {
            label: 'Leaving 1 Core + OS Buffer Reserve Per Node',
            detail:
              'Always reserve ~1 core and ~2–4 GB RAM per host for OS page cache, kubelet/YARN NodeManager, and daemonsets—oversubscribing 100% of host RAM causes Linux OOM killer to shoot Executor JVMs randomly.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Resource Allocation & Avoiding Driver/Python Bottlenecks',
      subtitle: 'Keep computation inside Executor JVMs and prevent Driver collection crashes',
      badCode: {
        label: 'Anti-Pattern: Python loop + collect() + UDF',
        code: `from pyspark.sql.functions import udf

@udf("string")
def normalize_city(s):
    return s.strip().lower() if s else None

# Forces JVM -> Python socket serialization for every row!
rows = df.withColumn("city", normalize_city("raw_city")).collect()
top = [r for r in rows if r["spend"] > 1000]  # Driver OOM risk!`,
        whySlow:
          'Spawns Python workers on every executor for simple string logic, serializes every row twice, then pulls the entire unaggregated dataset into the Driver JVM.',
      },
      goodCode: {
        label: 'Production Pattern: Native Catalyst Expressions + Distributed Filter',
        code: `from pyspark.sql import functions as F

# 100% JVM Tungsten execution: zero Python worker processes spawned
top_df = (
    df.withColumn("city", F.lower(F.trim(F.col("raw_city"))))
      .filter(F.col("spend") > 1000)
)
# Write distributed output directly from Executors -> Object Store
top_df.write.mode("overwrite").parquet("s3a://lake/silver/high_spend/")`,
        whyFast:
          'Runs natively in compiled JVM bytecode across executor slots, filters rows before any network transfer, and writes partitions in parallel straight from executors.',
      },
    },
    physicalPlan: {
      queryContext: 'Native DataFrame filter vs Python UDF execution boundary',
      lines: [
        {
          indent: 0,
          operator: '*(1) Filter (isnotnull(spend#12) AND (spend#12 > 1000.0))',
          annotation: 'WholeStageCodegen(1): runs fused inside Executor JVM task thread',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- *(1) Project [lower(trim(raw_city#11)) AS city#24, spend#12]',
          annotation: 'Catalyst native UTF8String ops — ZERO Python workers forked',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- FileScan parquet [raw_city#11,spend#12]',
          annotation: 'Executor reads Parquet columns directly via Vectorized Reader',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.executor.cores',
        defaultVal: '1 (Standalone) / YARN default',
        recommended: '4 or 5',
        impact:
          'Controls task slots per Executor JVM. 4–5 maximizes concurrent I/O and shared broadcast memory without triggering massive JVM GC stalls.',
      },
      {
        key: 'spark.executor.memoryOverhead',
        defaultVal: 'max(384m, 0.10 * executor.memory)',
        recommended: '0.15–0.25 * memory for heavy Pandas UDFs',
        impact:
          'Covers Netty off-heap buffers, RocksDB state stores, and Python worker RAM. Too low causes Kubernetes/YARN container OOMKill (exit code 137).',
      },
      {
        key: 'spark.driver.maxResultSize',
        defaultVal: '1g',
        recommended: '2g–4g (only if collecting metrics)',
        impact:
          'Safety circuit breaker that aborts actions if serialized partition results returning to the Driver exceed this cap.',
      },
    ],
    quiz: [
      {
        id: 'q1-1',
        scenario:
          'You allocate 1 huge Executor with 32 cores and 128 GB RAM on a node instead of 6 Executors with 5 cores and 20 GB RAM each. What breaks first at scale?',
        options: [
          'Py4J refuses connections above 16 cores',
          'Massive JVM Garbage Collection pauses + lost Compressed Oops (>32GB heap) + HDFS/S3 I/O contention across 32 threads',
          'Spark cannot run shuffle stages on single executors',
          'Python workers refuse to fork above 8 threads',
        ],
        correctIndex: 1,
        explanation:
          'Large JVM heaps (>32 GB) lose Compressed Oops pointer optimization and trigger long Stop-The-World GC pauses, while 32 threads fighting over a single executor’s HDFS/S3 client and shuffle buffers cause severe contention.',
      },
      {
        id: 'q1-2',
        scenario:
          'Your Kubernetes Pod runs PySpark with Pandas UDFs and dies with Exit Code 137 (OOMKilled), even though Spark UI shows Executor JVM Heap usage at only 45%. Why?',
        options: [
          'Catalyst Optimizer ran out of AST stack depth',
          'Python workers and Arrow buffers reside outside the JVM heap inside container memoryOverhead',
          'The Driver JVM ran out of PermGen space',
          'Broadcast variables are stored inside the Cluster Manager',
        ],
        correctIndex: 1,
        explanation:
          'Python worker processes and off-heap Arrow buffers consume native OS RAM inside the container, counted against spark.executor.memoryOverhead rather than the JVM heap (-Xmx).',
      },
    ],
  },
  {
    id: 'dag-lineage',
    number: 5,
    trackId: 'core-architecture',
    simulatorId: 'dag-lineage',
    title: 'Lazy Evaluation, Lineage & The DAG (Jobs → Stages → Tasks)',
    shortTitle: 'DAG, Stages & Lineage',
    tagline:
      'How Spark slices a logical query graph at Shuffle boundaries into Stages and Tasks, and recovers lost partitions.',
    difficulty: 'Practitioner',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 1.x – 4.0',
    zeroAnalogy:
      'Writing transformations is like editing a grocery list—no driving happens yet. Calling an Action (.count(), .write()) is actually getting in the car. Spark groups everything you can do inside one aisle (Narrow Stage) before making you push your cart across the whole store (Wide Shuffle Stage).',
    mentalModel:
      'Transformations merely append immutable nodes to a recipe (Lineage DAG). Only an Action triggers `DAGScheduler` to walk backwards from the output, cut the graph at every Shuffle boundary into Stages, and dispatch 1 Task per partition per Stage.',
    scaleImpact:
      'Understanding stage cuts lets you eliminate accidental extra jobs/shuffles and predict exact task parallelism (Total Tasks = Sum of partitions across all stages).',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Transformations vs Actions (Why Nothing Runs Immediately)',
        level: 'zero',
        badge: 'Lazy Evaluation',
        summary:
          'Newcomers are often puzzled when `df.filter("bad_syntax")` or reading a huge file takes 0.01 seconds—because Spark hasn’t executed it yet!',
        bullets: [
          {
            label: 'Transformations (Lazy Recipe Builders)',
            detail:
              '`select`, `filter`, `withColumn`, `join`, `groupBy`, `repartition`. They only record steps in the DAG and finish instantaneously.',
          },
          {
            label: 'Actions (Execution Triggers)',
            detail:
              '`count()`, `show()`, `collect()`, `take()`, `write.parquet()`, `foreach()`. Only an Action submits a Spark Job to the cluster.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Jobs, Stages & Tasks in Spark UI',
        level: 'practitioner',
        badge: 'Execution Hierarchy',
        summary:
          'Knowing the 1:N hierarchy makes reading Spark UI effortless.',
        bullets: [
          {
            label: '1 Action → 1+ Jobs → 1+ Stages → N Tasks',
            detail:
              'Beware hidden extra Jobs! `spark.read.csv(..., inferSchema=True)`, `orderBy()` range sampling, and `AQE` queries can spawn multiple Jobs for a single Action.',
          },
          {
            label: 'Narrow vs Wide Stage Rule',
            detail:
              'Narrow operations (`filter`, `map`, `withColumn`, `union`) run pipelined in the SAME stage. Wide operations (`groupBy`, `join`, `distinct`, `repartition`) cut a NEW stage across a Shuffle.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `DAGScheduler` Backward Walk & `ShuffleMapStage`',
        level: 'internals',
        badge: 'Scheduler Internals',
        summary:
          '`DAGScheduler` walks backwards from the final `ResultStage`. Whenever it hits a `ShuffleDependency`, it splits a parent `ShuffleMapStage`.',
        bullets: [
          {
            label: 'Pipelining Within a Stage (`OneToOneDependency`)',
            detail:
              'Inside Stage 0, a single Task reads one input record, filters it, transforms it, and writes its partial aggregate in RAM without saving intermediate files between `filter` and `withColumn`.',
          },
          {
            label: 'Lineage-Based Fault Tolerance (`FetchFailedException`)',
            detail:
              'If Executor B crashes mid-Stage 1 and loses 12 of Stage 0’s shuffle output files, `DAGScheduler` checks Lineage and automatically recomputes ONLY those 12 missing Stage 0 tasks—not all 1,000!',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'The Stage-Task Law',
          body: 'Inside any Job: Number of Stages = 1 + Number of Shuffle Boundaries. Inside any Stage: Number of Tasks = Number of Output Partitions in that Stage.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Speculative Execution & Indeterminism Hazards',
        level: 'principal',
        badge: 'Subtle Distributed Bugs',
        summary:
          'Lineage recomputation assumes every transformation is **deterministic**—when non-determinism sneaks in, silent data corruption occurs!',
        bullets: [
          {
            label: 'The `rand()` / `uuid()` Retry Corruption Hazard',
            detail:
              'If Task #12 writes half a shuffle, fails, and retries via lineage, calling `F.rand()` or `monotonically_increasing_id()` without a checkpoint/seed can assign different keys on retry—causing duplicate or missing rows across downstream joins!',
          },
          {
            label: 'Speculative Execution (`spark.speculation=true`)',
            detail:
              'Launches duplicate backup copies of slow tasks (>75% quantile). Safe ONLY when sinks use atomic/idempotent commits (Parquet `_temporary` staging, Delta `_delta_log`); catastrophic if writing directly to JDBC/REST APIs!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Hidden Extra Jobs & Stage Boundary Inspection',
      subtitle: 'Eliminating duplicate full-DAG scans when branching or logging counts',
      badCode: {
        label: 'Anti-Pattern: Repeated Actions + Uncached Branching',
        code: `base = df.filter("event_type = 'purchase'").groupBy("user_id").sum("amount")

# Triggers Job 0: scans + shuffles entire raw dataset!
print("Users:", base.count())
# Triggers Job 1: RE-READS & RE-SHUFFLES the exact same raw data again!
base.write.parquet("s3a://out/user_totals/")`,
        whySlow:
          'Because Spark evaluates lazily from source on every Action unless cached or written once, calling count() followed by write() executes the entire expensive shuffle DAG twice.',
      },
      goodCode: {
        label: 'Production Pattern: Single-Pass Write or Cache Before Fan-Out',
        code: `from pyspark.sql import functions as F

base = (
    df.filter(F.col("event_type") == "purchase")
      .groupBy("user_id")
      .agg(F.sum("amount").alias("total_amount"))
      .persist()  # Materialize Shuffle ResultStage output once
)

total_users = base.count()  # Job 0 builds + caches base
base.write.mode("overwrite").parquet("s3a://out/user_totals/")  # Job 1 reads cache
base.unpersist()`,
        whyFast:
          'Materializes the post-shuffle result once, eliminating duplicate upstream file scans and network shuffles.',
      },
    },
    physicalPlan: {
      queryContext: 'Job sliced into 2 Stages across a single Exchange boundary',
      lines: [
        {
          indent: 0,
          operator: '*(2) HashAggregate(keys=[user_id#1], functions=[sum(amount#2)])',
          annotation: 'Stage 1 (ResultStage): final aggregation after shuffle',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- Exchange hashpartitioning(user_id#1, 200)',
          annotation: 'STAGE BOUNDARY: Stage 0 writes shuffle files; Stage 1 reads across network',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- *(1) HashAggregate(keys=[user_id#1], functions=[partial_sum(amount#2)])',
          annotation: 'Stage 0 (ShuffleMapStage): narrow map-side pre-aggregation',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- *(1) Filter (event_type#3 = purchase)',
          annotation: 'Stage 0: narrow pipeline fused with FileScan in same task thread',
          highlight: 'codegen',
        },
        {
          indent: 4,
          operator: '+- FileScan parquet [user_id#1,amount#2,event_type#3]',
          annotation: 'Stage 0: 1 task per Parquet input split/partition',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.task.maxFailures',
        defaultVal: '4',
        recommended: '4–8 (spot/preemptible nodes)',
        impact:
          'Number of times a single task is retried on different executors before failing the entire Stage/Job.',
      },
      {
        key: 'spark.speculation',
        defaultVal: 'false',
        recommended: 'true (only for idempotent sinks on noisy hardware)',
        impact:
          'Launches duplicate backup copies of slow straggler tasks. Dangerous if custom external writers are not idempotent!',
      },
      {
        key: 'spark.stage.maxConsecutiveAttempts',
        defaultVal: '4',
        recommended: '4',
        impact:
          'Controls how many times a Stage can be resubmitted after FetchFailedException before aborting the Job.',
      },
    ],
    quiz: [
      {
        id: 'q2-1',
        scenario:
          'Your PySpark pipeline calls: df.read -> filter -> withColumn -> select -> groupBy -> agg -> filter -> write. Assuming default settings (no AQE), how many Spark Stages are created?',
        options: [
          '6 stages (one per DataFrame method)',
          '2 stages (one before groupBy shuffle, one after)',
          '3 stages (filter before write forces an extra stage)',
          '1 stage (Catalyst fuses everything)',
        ],
        correctIndex: 1,
        explanation:
          'read -> filter -> withColumn -> select are all narrow and fuse into Stage 0 (plus map-side partial_agg). groupBy introduces an Exchange (wide shuffle boundary). agg -> final filter -> write fuse into Stage 1. Total = 2 stages.',
      },
      {
        id: 'q2-2',
        scenario:
          'Midway through Stage 1 (which has 200 tasks), Task 47 fails because Executor-3 crashed, and Executor-3 also held 12 of Stage 0’s completed shuffle output files. What does Spark do?',
        options: [
          'Restarts the entire Stage 0 (all 200 partitions) and Stage 1 from scratch',
          'Fails the job immediately because shuffle files live on disk',
          'Re-runs ONLY the 12 missing Stage 0 tasks using lineage, then retries Task 47 of Stage 1',
          'Copies Stage 0 data from the Driver memory backup',
        ],
        correctIndex: 2,
        explanation:
          'FetchFailedException triggers DAGScheduler to consult the lineage graph and recompute only the missing upstream partitions from Stage 0, keeping the other 188 healthy Stage 0 outputs intact.',
      },
    ],
  },
  {
    id: 'spark-connect',
    number: 6,
    trackId: 'core-architecture',
    simulatorId: 'spark-connect',
    title: 'Spark Connect (Spark 3.4/4.0 gRPC), Dynamic Allocation & Spot Nodes',
    shortTitle: 'Spark Connect & Scaling',
    tagline:
      'Decoupling the thin Python client from the remote Driver via Protobuf over gRPC—plus elastic autoscaling and shuffle decommissioning.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 1 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 3.4 – 4.0',
    zeroAnalogy:
      'Classic Py4J requires sitting inside the factory floor control room with a heavy JVM installed on your laptop. Spark Connect turns Spark into a remote cloud web API: your ultra-thin laptop (with zero Java!) sends a tiny JSON/Protobuf recipe over HTTP/2 gRPC to the cluster, which builds and runs it remotely!',
    mentalModel:
      'Spark Connect splits the Python client completely from the JVM Driver using unresolved `Relation` Protobuf plans over gRPC (`sc://<host>:15002`). Meanwhile, Dynamic Allocation + Executor Decommissioning let clusters scale smoothly from 2 to 500 nodes—even on preemptible Spot VMs!',
    scaleImpact:
      'Unlocks lightweight serverless clients (IDEs, microservices, notebooks with 50 MB RAM, Spark 4.0 `pyspark-client` with zero JVM!) while cutting cloud cluster cost 50%–75% via Dynamic Allocation & Spot decommissioning.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Why Classic PySpark Needed Java on Your Laptop',
        level: 'zero',
        badge: 'Client Revolution',
        summary:
          'Before Spark 3.4, running `pip install pyspark` installed a 350 MB Java package and forced your local IDE to share memory/versions with the Driver JVM.',
        bullets: [
          {
            label: 'Classic Py4J Coupling',
            detail:
              'Your Python code couldn’t easily upgrade Python libraries independently, debug remotely from VS Code smoothly, or embed Spark in small Docker web APIs without shipping a full JVM.',
          },
          {
            label: 'Spark Connect Thin Client (`pyspark-connect`)',
            detail:
              'Pure lightweight Python (~10 MB, zero JVM needed on client!). Connects cleanly from your laptop, Airflow pod, or FastAPI backend via `SparkSession.builder.remote("sc://cluster:15002")`.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Dynamic Allocation (`minExecutors` ↔ `maxExecutors`)',
        level: 'practitioner',
        badge: 'Elastic Cloud Cost',
        summary:
          'Keeping 100 Executors idling while a notebook user thinks wastes thousands of dollars. Dynamic Allocation scales Executors up when tasks queue and shrinks them down when idle.',
        bullets: [
          {
            label: 'Scale-Up Policy',
            detail:
              'If tasks stay queued in `pending` for `spark.dynamicAllocation.schedulerBacklogTimeout` (1s), Spark requests executors exponentially (1 → 2 → 4 → 8 ... up to `maxExecutors`).',
          },
          {
            label: 'Scale-Down Trap Without Shuffle Tracking',
            detail:
              'Executors holding completed Shuffle files or `.cache()` blocks MUST NOT be killed blindly! Enable `spark.dynamicAllocation.shuffleTracking.enabled=true` (K8s) or External Shuffle Service (YARN) so Spark protects active shuffle hosts.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Unresolved Protobuf Plans Over gRPC HTTP/2',
        level: 'internals',
        badge: 'Spark 4.0 Protocol',
        summary:
          'Instead of calling JVM methods row-by-row over Py4J sockets, Spark Connect builds a language-agnostic **Protobuf `Plan` tree** locally.',
        bullets: [
          {
            label: 'Zero Local JVM State',
            detail:
              'Every `.filter()` or `.join()` only appends a Protobuf `Relation` message in Python RAM. When `.collect()` or `.write()` runs, one gRPC `ExecutePlan` request streams the binary Protobuf plan to the Spark Connect Server inside the remote Driver.',
          },
          {
            label: 'Arrow Streaming Back to Client',
            detail:
              'When `.toPandas()` or `.show()` returns rows to your thin client, the Spark Connect server streams Apache Arrow batches back over gRPC—dramatically faster than legacy Py4J socket pickling!',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Spot Decommissioning & Push-Based Shuffle',
        level: 'principal',
        badge: 'Cloud-Native Resilience',
        summary:
          'Cloud Spot/Preemptible VMs give 120-second eviction notices (`SIGTERM`). Modern Spark turns potential Stage retries into zero-loss graceful migrations!',
        bullets: [
          {
            label: 'Graceful Executor Decommissioning (`spark.decommission.enabled=true`)',
            detail:
              'When Kubernetes/YARN signals impending Spot eviction, Spark stops scheduling new tasks onto that Executor AND copies its cached blocks + local `.data`/`.index` shuffle files (`spark.storage.decommission.shuffleBlocks.enabled=true`) to surviving peer Executors or S3 fallback before termination!',
          },
          {
            label: 'Push-Based Shuffle (`spark.shuffle.push.enabled=true`)',
            detail:
              'Instead of leaving shuffle files stranded on volatile mappers, mappers proactively push and merge reducer blocks onto remote External Shuffle Services during Stage 0—converting random small network reads into sequential large block reads!',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'Spark Connect API Compatibility Boundary',
          body: 'Because Spark Connect clients have NO access to JVM `SparkContext` (`sc`) or low-level `df.rdd`, legacy `.rdd` code and `spark.sparkContext.*` calls throw UnsupportedOperationException in Spark Connect—use DataFrames, Spark SQL, `@pandas_udf`, and Spark 3.5+ Python UDTFs instead!',
        },
      },
    ],
    codeExample: {
      title: 'Spark Connect Remote Session + Elastic K8s Spot Configuration',
      subtitle: 'Zero-JVM client connection + graceful shuffle migration on preemptible nodes',
      badCode: {
        label: 'Anti-Pattern: Hardcoded Static Executors + Legacy `.rdd` in Connect',
        code: `# 1) Static 80 executors sit 100% billed while user inspects small samples
# 2) Fails under Spark Connect because sc/rdd requires local JVM coupling!
spark = SparkSession.builder.master("local[*]").getOrCreate()
spark.sparkContext.setLogLevel("INFO")  # Unavailable on Spark Connect!`,
        whySlow:
          'Burns idle cluster compute when dynamic scaling is disabled and breaks decoupled Spark Connect execution.',
      },
      goodCode: {
        label: 'Production Pattern: Spark Connect Client + Decommission-Safe Dynamic Scaling',
        code: `from pyspark.sql import SparkSession, functions as F

# Thin client connecting via gRPC (zero JVM required on client!)
spark = (
    SparkSession.builder
    .remote("sc://spark-connect.internal:15002")
    .config("spark.dynamicAllocation.enabled", "true")
    .config("spark.dynamicAllocation.shuffleTracking.enabled", "true")
    .config("spark.decommission.enabled", "true")
    .config("spark.storage.decommission.shuffleBlocks.enabled", "true")
    .getOrCreate()
)

# Parameterized SQL + Arrow-streamed result over gRPC:
df = spark.sql("SELECT region, SUM(revenue) AS rev FROM lake.sales GROUP BY region")
df.show()`,
        whyFast:
          'Thin gRPC client decouples Python version/dependencies from cluster, scales workers elastically, and migrates shuffle blocks before Spot node eviction.',
      },
    },
    physicalPlan: {
      queryContext: 'Spark Connect Server translates Protobuf Plan -> Catalyst -> Standard Physical Plan',
      lines: [
        {
          indent: 0,
          operator: 'ExecutePlanResponse (ArrowBatch gRPC Stream)',
          annotation: 'Streams columnar Arrow results back over HTTP/2 to thin Python client',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: '+- *(2) HashAggregate(keys=[region#1], functions=[sum(revenue#2)])',
          annotation: 'Executed identically inside Driver + Executor cluster JVMs',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- Exchange hashpartitioning(region#1, 200)',
          annotation: 'Shuffle blocks protected by shuffleTracking + graceful decommission',
          highlight: 'shuffle',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.dynamicAllocation.enabled',
        defaultVal: 'false',
        recommended: 'true (on shared/multi-step interactive & batch clusters)',
        impact: 'Automatically scales executors between minExecutors and maxExecutors based on task queue.',
      },
      {
        key: 'spark.dynamicAllocation.shuffleTracking.enabled',
        defaultVal: 'true (Spark 3+)',
        recommended: 'true (when no External Shuffle Service exists, e.g. Kubernetes)',
        impact:
          'Tracks active shuffle map partitions so Spark never scales down an executor still holding needed shuffle files.',
      },
      {
        key: 'spark.decommission.enabled',
        defaultVal: 'false',
        recommended: 'true (essential on AWS Spot / GCP Preemptible / Azure Spot)',
        impact:
          'Migrates shuffle and cached blocks off dying Spot nodes before termination, preventing Stage recomputation.',
      },
    ],
    quiz: [
      {
        id: 'q05-1',
        scenario:
          'You migrate a PySpark microservice to Spark Connect (`sc://...`) and immediately hit an error calling `df.rdd.map(...)`. Why?',
        options: [
          'gRPC blocks Python lambdas',
          'Spark Connect decouples the client from the JVM using unresolved Protobuf DataFrame Plans and intentionally excludes legacy JVM-coupled `SparkContext` / `RDD` APIs',
          'Spark 4.0 deleted all transformations',
          'You must enable AQE first',
        ],
        correctIndex: 1,
        explanation:
          'Spark Connect strictly runs over the DataFrame/SQL Protobuf protocol; low-level `sc` and `.rdd` APIs depend on tight JVM object serialization and are unsupported.',
      },
      {
        id: 'q05-2',
        scenario:
          'You enable `spark.dynamicAllocation.enabled=true` on Kubernetes (no External Shuffle Service) and accidentally set `shuffleTracking.enabled=false`. What breaks during idle periods?',
        options: [
          'Executors never scale up',
          'Executors holding completed Stage 0 shuffle files get killed while idle, triggering FetchFailedException and Stage 0 recomputation!',
          'Py4J refuses connections',
          'Parquet compression stops working',
        ],
        correctIndex: 1,
        explanation:
          'Without an External Shuffle Service or `shuffleTracking`, Spark may scale down an Executor that still holds local `.data`/`.index` files required by downstream stages.',
      },
    ],
  },
];
