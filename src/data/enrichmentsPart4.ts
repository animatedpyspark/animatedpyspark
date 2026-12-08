import { TopicEnrichmentMap } from './enrichmentsPart1';

export const ENRICHMENTS_PART_4: TopicEnrichmentMap = {
  // Lesson 17
  'window-frames': {
    zero: {
      syntax: {
        signature: 'Window.partitionBy(*cols).orderBy(*cols).rowsBetween(start, end) | rangeBetween(start, end)',
        params: [
          { name: 'partitionBy', description: 'Triggers hash Shuffle grouping independent windows (missing it = ALL data sent to ONE partition OOM!).' },
          { name: 'rowsBetween(-2, 0)', description: 'Physical row-count rolling window (current row + preceding 2 rows).' },
          { name: 'rangeBetween', description: 'Logical value offset (default when `orderBy()` is used alone: `UNBOUNDED PRECEDING` → `CURRENT ROW` peer ties!).' },
        ],
      },
      codeBlock: {
        title: 'Running Total, `row_number()` Dedup & Moving Average Window Example',
        code: `from pyspark.sql.window import Window
from pyspark.sql.functions import row_number, sum as s_sum, avg, col

tx = spark.createDataFrame([
    ("u1", "2026-01-01", 100),
    ("u1", "2026-01-02", 200),
    ("u1", "2026-01-03", 300),
], ["user_id", "dt", "amt"])

w_cum = Window.partitionBy("user_id").orderBy("dt")
w_roll2 = Window.partitionBy("user_id").orderBy("dt").rowsBetween(-1, 0)

tx.withColumns({
    "rn": row_number().over(w_cum),
    "running_sum": s_sum("amt").over(w_cum),
    "moving_2day_avg": avg("amt").over(w_roll2),
}).show()`,
        outputTable: `+-------+----------+---+--+-----------+---------------+
|user_id|        dt|amt|rn|running_sum|moving_2day_avg|
+-------+----------+---+--+-----------+---------------+
|     u1|2026-01-01|100| 1|        100|          100.0|
|     u1|2026-01-02|200| 2|        300|          150.0|
|     u1|2026-01-03|300| 3|        600|          250.0|
+-------+----------+---+--+-----------+---------------+`,
      },
      inlineAnim: {
        kind: 'data-transform',
        title: 'Animated Interlude: Sliding `rowsBetween(-1, 0)` Window Calculation',
        operationTag: 'rowsBetween(-1, 0) Rolling Window',
        inputCols: ['dt', 'amt'],
        outputCols: ['Window Slice', 'running_sum / avg'],
        rows: [
          { input: ['Jan-01', '100'], output: ['[100]', 'sum=100 · avg=100'], status: 'keep', note: 'Row 1 has no preceding row — average over window size 1.' },
          { input: ['Jan-02', '200'], output: ['[100, 200]', 'sum=300 · avg=150'], status: 'transform', note: 'Window includes Row 1 & Row 2 `(100 + 200) / 2 = 150`.' },
          { input: ['Jan-03', '300'], output: ['[200, 300]', 'sum=600 · avg=250'], status: 'keep', note: 'Window slides forward cleanly dropping Jan-01 (`(200 + 300)/2 = 250`).' },
        ],
      },
    },
  },

  // Lesson 18
  'parquet-pruning': {
    zero: {
      syntax: {
        signature: 'df.write.option("compression", "zstd").parquet(path) | .orc(path) | .format("avro").save(path)',
        params: [
          { name: '.parquet(path)', description: 'Hybrid columnar (`PAR1`, ~128 MB RowGroups, Dremel R/D nested encoding) — best OLAP default.' },
          { name: '.orc(path)', description: 'Stripe columnar (`64–256 MB`, 10k row strides + RLE v2) — top string Zlib/Zstd density for Hive.' },
          { name: '.format("avro")', description: 'Row binary (`Obj\\x01` + `16B SyncMarker`) — fast streaming writes & schema evolution, slow partial column reads.' },
        ],
      },
      codeBlock: {
        title: 'Comparing Parquet vs ORC vs Avro File Size, Schema & Read Speed',
        code: `orders = spark.range(0, 1_000_000).selectExpr("id", "id % 100 as country", "concat('user_', id) as name")

orders.write.mode("overwrite").option("compression", "zstd").parquet("/tmp/bench_parquet")
orders.write.mode("overwrite").option("compression", "zstd").orc("/tmp/bench_orc")
orders.write.mode("overwrite").format("avro").save("/tmp/bench_avro")

# Columnar projection: Parquet & ORC read ONLY 'country' bytes (~5 MB), Avro scans ALL columns!
spark.read.parquet("/tmp/bench_parquet").select("country").distinct().count()`,
        outputTable: `+---------+------------+-------------------+------------------------+------------------------+
| Format  | Layout     | Compression Size  | Selective Column Read  | Splittable Across Cores|
+---------+------------+-------------------+------------------------+------------------------+
| Parquet | Columnar   | ~6.4 MB (Zstd)    | Instant (HTTP Range)   | Yes (RowGroups)        |
| ORC     | Columnar   | ~5.9 MB (Zstd)    | Instant (10k Stride)   | Yes (Stripes)          |
| Avro    | Row Binary | ~28.5 MB (Snappy) | Slow (Reads all cols)  | Yes (16B SyncMarker)   |
| CSV .gz | Row Text   | ~19.0 MB (Gzip)   | Slowest (Parses text)  | NO! (1 Core Only!)     |
+---------+------------+-------------------+------------------------+------------------------+`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Format Selection Pipeline: Row Text vs Streaming Avro vs Lakehouse Parquet/ORC',
        subtitle: 'Why Silver/Gold Analytics tables always land on Columnar storage',
        steps: [
          { label: 'CSV / JSON (.gz)', detail: 'Raw landing text; zero binary stats & `.gz` locks 100% of a file onto 1 single Executor CPU.', metric: 'Ingest Only', accent: 'rose' },
          { label: 'Avro (16B SyncMarker)', detail: 'Splittable row binary + Schema Registry evolution — ideal for high-speed Kafka/CDC append streams.', metric: 'Fast Append', accent: 'amber' },
          { label: 'Parquet / ORC (Zstd)', detail: 'Footer/Stripe Min-Max skipping + Off-Heap Vectorized decoding cuts read bytes by 95%.', metric: '10x–100x OLAP', accent: 'emerald' },
        ],
      },
    },
    practitioner: {
      codeBlock: {
        title: 'Partition Pruning + `sortWithinPartitions()` RowGroup Skipping Example',
        code: `df.repartition("dt").sortWithinPartitions("user_id") \\
  .write.mode("overwrite").partitionBy("dt").parquet("s3a://lake/events/")

spark.read.parquet("s3a://lake/events/") \\
  .filter("dt = '2026-12-01' AND user_id = 8812") \\
  .select("event_type", "amount").explain()`,
        outputTable: `== Physical Plan ==
*(1) Project [event_type, amount]
+- *(1) ColumnarToRow
   +- FileScan parquet [event_type,amount,dt,user_id]
      PartitionFilters: [isnotnull(dt), (dt = 2026-12-01)]
      PushedFilters: [IsNotNull(user_id), EqualTo(user_id,8812)]`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: '3-Layer Parquet Byte Skipping Pipeline (`EOF - 8B` → `ColumnarBatch`)',
        subtitle: 'Exact sequence inside an Executor reading a Parquet file',
        steps: [
          { label: '1. Reverse Seek EOF - 8B', detail: 'Reads 4-byte Footer len + `PAR1`, loading Thrift `FileMetaData` into memory.', metric: 'Seek Footer 1st', accent: 'amber' },
          { label: '2. Min/Max + Bloom Skip', detail: '`ParquetFilters` eliminates 90%+ non-matching RowGroups before requesting column bytes.', metric: 'RGs Pruned', accent: 'indigo' },
          { label: '3. Off-Heap Vector Decode', detail: 'Range-GETs projected ColumnChunks -> Zstd -> `4,096-row ColumnarBatch` in Tungsten!', metric: '0 Heap Rows', accent: 'emerald' },
        ],
      },
    },
    principal: {
      syntax: {
        signature: 'spark.conf: parquet.encryption.column.keys + parquet.encryption.footer.key + kms.client.class',
        params: [
          { name: 'column.keys', description: 'Maps Master Key IDs to exact columns (`key_pii:ssn,email;key_fin:salary`) encrypted individually with AES-GCM.' },
          { name: 'footer.key', description: 'Encrypts file schema, row counts & `[min, max]` Footer stats cleanly (`PAR1` → `PARE` magic header!).' },
          { name: 'cache.lifetime.seconds', description: 'Caches unwrapped Data Encryption Keys (`DEK`) across Executor tasks so KMS HSM is never throttled!' },
        ],
      },
      codeBlock: {
        title: 'Apache Parquet Modular Encryption (PME) Write & Authorized Column Read in Spark',
        code: `# 1. Configure KmsClient + Envelope Encryption Keys:
hconf = spark.sparkContext._jsc.hadoopConfiguration()
hconf.set("parquet.crypto.factory.class", "org.apache.parquet.crypto.keytools.PropertiesDrivenCryptoFactory")
hconf.set("parquet.encryption.kms.client.class", "com.corp.security.AwsKmsClient")
hconf.set("parquet.encryption.cache.lifetime.seconds", "3600")

# 2. Write Encrypted Parquet (PARE Header + Columnar AES-GCM Keys):
(
    employees.write
    .option("parquet.encryption.column.keys", "key_pii:ssn,email;key_fin:salary")
    .option("parquet.encryption.footer.key", "key_footer_meta")
    .option("parquet.encryption.algorithm", "AES_GCM_V1")
    .mode("overwrite")
    .parquet("s3a://secure-lake/employees_encrypted/")
)

# 3. Analyst WITHOUT 'key_pii' can still query plaintext 'country' + authorized columns!
spark.read.parquet("s3a://secure-lake/employees_encrypted/").select("country").groupBy("country").count().show()`,
        outputTable: `Parquet Binary Magic Byte Check:  "PARE" (Encrypted Footer Active!)
Column 'country': Plaintext Zstd Page  -> Decoded cleanly by Analyst!
Column 'ssn':     AES_GCM_V1 [Key_PII] -> BLOCKED unless IAM grants KMS:Decrypt(key_pii)!
Page Tamper Test: Any modified byte    -> AEADBadTagException (16-Byte AAD mismatch!)`,
        note: 'Master keys (`KEK`) never leave AWS KMS / Vault; Executors unwrap compact `DEK`s once per hour cache window and decrypt pages in hardware AES-NI instructions!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Envelope Encryption & AES-GCM Decryption Flow Inside Spark Executors',
        subtitle: 'Master KEK wraps DEK → KMS cache → Hardware AES-NI + AAD Verify → Off-Heap Batch',
        steps: [
          { label: '1. KMS Master Key (KEK)', detail: 'HSM wraps per-column 256-bit Data Encryption Keys (`DEK`). Executor caches unwrapped keys cleanly.', metric: '1 KMS Call/Hr', accent: 'amber' },
          { label: '2. Read PARE Page + AAD', detail: 'Executor verifies `AAD = file_aad + rowGroup + col + page` via 16-byte GCM authentication tag.', metric: 'Anti-Tamper', accent: 'indigo' },
          { label: '3. AES-NI -> DirectByteBuffer', detail: 'CPU hardware decrypts directly into Off-Heap page -> Zstd decompress -> `ColumnarBatch`!', metric: '<3% Overhead', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 19
  'lakehouse-acid': {
    zero: {
      syntax: {
        signature: 'MERGE INTO target t USING updates u ON t.id = u.id WHEN MATCHED THEN UPDATE SET * WHEN NOT MATCHED THEN INSERT *',
        params: [
          { name: 'ACID Transactions (_delta_log)', description: 'Optimistic MVCC JSON logs prevent partial writes or half-deleted tables when jobs crash mid-write!' },
          { name: 'Time Travel (VERSION AS OF)', description: 'Query exact historical snapshots (`@v42`) before `VACUUM` cleans deleted Parquet files.' },
          { name: 'Deletion Vectors / Liquid Clustering', description: 'Delta 3.x+ / Iceberg v2 marks row deletes cleanly without rewriting entire 1 GB files!' },
        ],
      },
      codeBlock: {
        title: 'Idempotent Delta Lake Partition-Pruned Upsert (`MERGE INTO`)',
        code: `spark.sql("""
MERGE INTO prod.silver.orders AS t
USING staging_updates AS u
ON t.order_date >= '2026-12-01' AND t.order_id = u.order_id
WHEN MATCHED AND u.op = 'DELETE' THEN DELETE
WHEN MATCHED THEN UPDATE SET t.amount = u.amount, t.status = u.status
WHEN NOT MATCHED THEN INSERT (order_id, order_date, amount, status)
                      VALUES (u.order_id, u.order_date, u.amount, u.status)
""")`,
        outputTable: `+-----------------+----------------+----------------+-----------------+
|num_affected_rows|num_updated_rows|num_deleted_rows|num_inserted_rows|
+-----------------+----------------+----------------+-----------------+
|            48210|           12400|             810|            35000|
+-----------------+----------------+----------------+-----------------+`,
        note: 'Adding `t.order_date >= "2026-12-01"` enables dynamic Partition Pruning so Delta avoids rewriting untouched historical years!',
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'Optimistic MVCC Snapshot Protocol Inside `_delta_log`',
        subtitle: 'Readers always see a clean committed version while writers stage atomically',
        steps: [
          { label: '1. Write New Parquet Data', detail: 'Writers upload new `part-000x.parquet` files untouched by active queries.', metric: 'Isolated Files', accent: 'cyan' },
          { label: '2. Atomic Commit `000043.json`', detail: 'Records `add` / `remove` actions atomically inside `_delta_log/` transaction journal.', metric: 'ACID Commit', accent: 'indigo' },
          { label: '3. Readers See Clean Snapshot', detail: 'Active queries reading `v42` never break; new queries smoothly pick up `v43`.', metric: 'Zero Downtime', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 20
  'structured-streaming': {
    zero: {
      syntax: {
        signature: 'df.withWatermark("event_time", "10 minutes").groupBy(window("event_time", "5 minutes")).count()',
        params: [
          { name: 'withWatermark(col, delay)', description: 'Tracks `max(event_time) - delay` so Spark knows when an old window can finalize & evict state safely.' },
          { name: 'outputMode', description: '`append` (wait until watermark clears window, immutable!), `update` (emit changed rows), `complete` (full table).' },
          { name: 'checkpointLocation', description: 'MUST point to durable S3/ADLS/HDFS storage storing offsets + RocksDB state!' },
        ],
      },
      codeBlock: {
        title: 'Production Stateful Structured Streaming Query (Kafka → Delta + RocksDB)',
        code: `from pyspark.sql.functions import window

stream = (
    spark.readStream.format("kafka")
    .option("kafka.bootstrap.servers", "kafka-prod:9092")
    .option("subscribe", "clicks")
    .option("maxOffsetsPerTrigger", 250000)
    .load()
)

agg = (
    stream.selectExpr("CAST(timestamp AS TIMESTAMP) AS event_time", "CAST(key AS STRING) AS page")
    .withWatermark("event_time", "10 minutes")
    .groupBy(window("event_time", "5 minutes"), "page")
    .count()
)

# Stateful output safely bounded in RocksDB off-heap SSTables:
query = (
    agg.writeStream.format("delta")
    .outputMode("append")
    .option("checkpointLocation", "s3a://checkpoints/clicks_5m/")
    .trigger(processingTime="30 seconds")
    .start("s3a://lake/gold/clicks_5m/")
)`,
        outputTable: `Micro-Batch #42 Progress:
inputRowsPerSecond:  45000.0
processedRowsPerSec: 62140.0  (Process >= Input -> Zero Lag)
watermark:           2026-12-08T10:02:00Z
stateStoreRowsTotal: 4210000  (RocksDB Bounded!)`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'How Watermarks Evict Expired Streaming Windows in RocksDB',
        subtitle: '`Watermark = max(event_time) - 10m` → drops stale keys to stop OOM',
        steps: [
          { label: 'Event Time Observed (`10:18`)', detail: 'Micro-batch tracks highest valid `event_time` seen across all Kafka partitions.', metric: 'max=10:18', accent: 'cyan' },
          { label: 'Watermark Advances (`10:08`)', detail: 'Computed threshold `10:18 - 10m = 10:08` passes closed window `[10:00, 10:05)`.', metric: 'Watermark 10:08', accent: 'indigo' },
          { label: 'Emit + Evict RocksDB Key', detail: 'Finalizes window `[10:00, 10:05)` to Delta Sink & deletes state keys from memory!', metric: 'Memory Freed', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 21
  'spark-ui-anatomy': {
    zero: {
      syntax: {
        signature: 'Live Web UI: http://<driver-host>:4040  |  History Server: http://<history-host>:18080  |  REST: /api/v1/applications',
        params: [
          { name: 'Jobs & Stages Tabs', description: 'Map every PySpark Action to Shuffle-delimited Stage DAGs, Task timelines & Percentile skew tables.' },
          { name: 'Executors & Storage', description: 'Reveal JVM GC >10% red alerts, Dead Exit 137 OOMKills, Thread Dumps & Cache eviction.' },
          { name: 'SQL & Streaming', description: 'Expose Catalyst `WholeStageCodegen *(N)`, AQE partition shrinks & RocksDB watermark health.' },
        ],
      },
      codeBlock: {
        title: 'Tagging Spark UI Descriptions + Saving Compressed Rolling History Logs',
        code: `spark = (
    SparkSession.builder.appName("OrdersSilverETL")
    .config("spark.eventLog.enabled", "true")
    .config("spark.eventLog.dir", "s3a://spark-logs/history/")
    .config("spark.eventLog.compress", "true")
    .config("spark.eventLog.compression.codec", "zstd")
    .config("spark.eventLog.rolling.enabled", "true")
    .getOrCreate()
)

# Readable names appear right in Spark UI Jobs & SQL Tabs!
spark.sparkContext.setJobGroup("silver_orders", "Join Orders x Customers (AQE)")
orders.join(customers, "cust_id").write.mode("overwrite").parquet("s3a://lake/silver/orders/")`,
        outputTable: `Spark History Server (:18080) Index:
App ID:   app-20261208-0042  |  Name: OrdersSilverETL
Job #1:   [silver_orders] Join Orders x Customers (AQE)  |  Status: SUCCEEDED
Logs:     s3a://spark-logs/history/eventlog_v2_app-.../ (zstd compressed)`,
      },
      inlineAnim: {
        kind: 'pipeline',
        title: 'How Spark UI Collects Telemetry (`SparkListenerBus` → Port 4040 & 18080)',
        subtitle: 'Non-blocking Driver event bus streams metrics live + archives post-mortem',
        steps: [
          { label: 'Executor Heartbeats', detail: 'Executors report `TaskMetrics` (CPU, GC, Shuffle, Spill) every 10s & on task completion.', metric: 'Netty RPC', accent: 'amber' },
          { label: 'AsyncEventQueue Bus', detail: 'Driver routes events without blocking tasks into in-memory `AppStatusStore` + Jetty UI.', metric: ':4040 Live', accent: 'indigo' },
          { label: 'Zstd History Archive', detail: 'Streams compressed JSON events to S3/HDFS so History Server `:18080` replays forever.', metric: ':18080 Replay', accent: 'emerald' },
        ],
      },
    },
  },

  // Lesson 22
  'spark-ui-forensics': {
    zero: {
      syntax: {
        signature: 'Diagnostic Playbook: 1) Check Timeline Color/Gap → 2) Compare Median vs Max → 3) Inspect Thread Dump / GC / Spill',
        params: [
          { name: 'Median << Max + Spill', description: 'Classic Hot-Key Skew → Fix with Key Salting or AQE `skewJoin` + filter NULL keys!' },
          { name: 'Red Bar > 10% (GC Time)', description: 'JVM Garbage Collection storm → Drop Executor RAM `<= 30 GB`, enable G1GC, avoid RDD object churn.' },
          { name: 'Blank White Gap (0 tasks)', description: 'Driver blocked (`collect()`, huge S3 LIST, deep Catalyst loop) → Check Driver Thread Dump!' },
        ],
      },
      codeBlock: {
        title: 'Automating Stage Skew & Spill Auditing via Spark UI `/api/v1` REST API',
        code: `import urllib.request, json

# Fetch Stage metrics directly from live Driver REST API (:4040) or History Server (:18080):
url = "http://localhost:4040/api/v1/applications"
apps = json.loads(urllib.request.urlopen(url).read())
app_id = apps[0]["id"]

stages = json.loads(urllib.request.urlopen(f"{url}/{app_id}/stages").read())
for s in stages:
    if s.get("diskBytesSpilled", 0) > 0:
        print(f"ALERT Stage {s['stageId']}: DiskSpill={s['diskBytesSpilled']/1e9:.2f} GB!")`,
        outputTable: `ALERT Stage 2: DiskSpill=29.40 GB!
Root Cause Check: Max Task Time (44.2 min) >> Median Task Time (2.4 s) -> Skew + Memory Spill`,
      },
      inlineAnim: {
        kind: 'data-transform',
        title: 'Animated Symptom-to-Root-Cause Forensics Decoder',
        operationTag: '5-Second Spark UI Triage',
        inputCols: ['Spark UI Symptom', 'Hidden Number'],
        outputCols: ['Exact Bottleneck', 'Immediate Fix'],
        rows: [
          { input: ['Median 2s / Max 44m', '38 GB Spill'], output: ['Data Skew Straggler', 'Salt Hot Keys / AQE'], status: 'skew', note: '99% of tasks finish fast while 1 hot partition spills to disk!' },
          { input: ['Red Bar > 25% GC', '40 GB Heap'], output: ['JVM Stop-The-World', 'Heap <= 30g + G1GC'], status: 'drop', note: 'Heaps >32 GB lose Compressed Oops pointers and spike GC stalls.' },
          { input: ['Blue Sched Delay 80%', '50k Tasks @ 40ms'], output: ['Tiny-File Task Storm', 'Compact / AQE Coalesce'], status: 'transform', note: 'Driver wastes cluster time dispatching 100 KB RPC closures!' },
          { input: ['White Gap (0 running)', 'Executors Idle'], output: ['Driver Blocked', 'Stop .collect() / S3 List'], status: 'keep', note: 'Check Driver stdout & stack trace whenever timeline shows blank white time!' },
        ],
      },
    },
  },
};
