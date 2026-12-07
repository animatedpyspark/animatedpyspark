# AnimatedPySpark

An interactive, topic-by-topic animated Apache Spark & PySpark curriculum taking learners from **absolute zero to 40-year Principal Systems Engineer depth**—covering **22 interactive simulators** across **7 progressive chapters** and **4 experience depth layers** (`From Zero`, `Practitioner`, `Engine Internals`, `Principal`).

## Curriculum (22 Interactive Modules · 7 Chapters)

* **Foundations — Zero to Distributed Thinking**: Single-Node vs Distributed Partitions (`FileSplit` & `.gz` trap); RDDs vs DataFrames vs Spark SQL.
* **Architecture — Cluster Anatomy, DAGs & Spark Connect**: Driver/Executors/Py4J IPC & Compressed Oops; Lazy Evaluation, Stage Cuts & Lineage Recovery; Spark Connect (3.4/4.0 gRPC), Dynamic Allocation & Spot Decommissioning.
* **Optimizer — Catalyst, Tungsten & Nested Data**: Catalyst Optimizer AST Rules & CBO; Tungsten `UnsafeRow` Bytes & Whole-Stage CodeGen; Nested Types, `explode()` Blowups & Higher-Order Functions.
* **Shuffles & Joins — Shuffles, Salting, Joins & AQE**: `SortShuffleManager`, `.data`/`.index` & Push-Based Shuffle; `repartition()` vs `coalesce()` & 2-Phase Key Salting; Join Strategies (`BHJ`/`SMJ`/`SHJ`/`BNLJ`); Adaptive Query Execution (AQE).
* **Memory & Safety — Memory Spill, Caching & Correctness**: Unified Memory Pool, Eviction & Disk Spill; `persist()` vs `checkpoint()`; 3-Valued `NULL` Logic, `NOT IN` Traps, Schema Evolution & `Decimal` Math.
* **Storage & ACID — Arrow, Windows, Parquet & Lakehouse ACID**: Standard `@udf` vs Arrow `@pandas_udf` & Python UDTFs; Window Functions (`ROWS` vs `RANGE` & `SinglePartition`); Parquet Pruning & Z-Ordering; Lakehouse ACID (`_delta_log` MVCC, `MERGE INTO`, Deletion Vectors & Liquid Clustering).
* **Streaming & UI — Streaming Watermarks & Spark UI Mastery**: Structured Streaming Watermarks & RocksDB State Store; Spark UI Complete Anatomy (Every Tab, Metric, Color & Chart); Production Forensics, Thread Dumps & G1GC JVM Tuning.

## GitHub Pages Deployment (`animatedpyspark.github.io`)

1. Ensure the repository inside the `animatedpyspark` org is named **`animatedpyspark.github.io`** (or rename in **Settings → General**) for the root URL **`https://animatedpyspark.github.io/`**.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. [deploy.yml](.github/workflows/deploy.yml) automatically builds and publishes `./dist` on every push to `main`.

## Local Development

```bash
npm install
npm run dev
npm run build
```
