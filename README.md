# AnimatedPySpark

An interactive, topic-by-topic animated PySpark tutorial covering staff-level execution internals across 14 modules and 5 tracks—built for **GitHub Pages (`github.io`)**.

## Curriculum (14 Interactive Simulators)

1. **Cluster Anatomy**: Driver JVM, Py4J local socket, Cluster Manager, Executor task slots & `memoryOverhead` Python workers.
2. **Lazy Evaluation & Lineage DAG**: Narrow pipelining vs Wide Exchange stage cuts & lost-partition lineage recomputation.
3. **Catalyst Optimizer**: Unresolved → Analyzed → Optimized Logical (Pushdown, Pruning, Constant Folding) → Physical Plan.
4. **Tungsten Engine**: `UnsafeRow` binary byte layout inspector & Volcano Iterator vs Whole-Stage Java CodeGen (`*(1)`).
5. **Shuffle Internals**: `SortShuffleManager`, `.data` + `.index` files, map-side `partial_sum` vs `collect_list`, Netty fetch bounds.
6. **Partitioning & Skew Salting**: `coalesce()` upstream parallelism trap, Murmur3 skew, and 2-Phase Key Salting.
7. **Join Strategies**: Broadcast Hash (BHJ), Sort-Merge (SMJ), Shuffle Hash (SHJ), and Nested Loop (BNLJ) cost comparison.
8. **Adaptive Query Execution (AQE)**: Runtime `QueryStage` barriers, coalescing sparse partitions, SMJ → BHJ upgrade, and auto skew splits.
9. **Unified Memory & Disk Spill**: Reserved 300 MB, User 40%, Unified 60%, asymmetric eviction, and `UnsafeExternalSorter` spill.
10. **Caching & Checkpointing**: `MEMORY_ONLY` vs `MEMORY_AND_DISK_SER` vs `checkpoint()` Catalyst tree truncation.
11. **UDFs vs Apache Arrow Pandas UDFs**: Pickle row serialization vs Arrow 10K-row columnar IPC vs native Tungsten SQL.
12. **Window Functions**: `WindowExec` shuffle/sort, `SinglePartition` bottleneck, and `ROWS` vs `RANGE` duplicate-key tie behavior.
13. **Parquet Internals & Z-Ordering**: Partition pruning, Footer Min/Max row-group skipping, column projection, and DPP.
14. **Structured Streaming & Watermarks**: Micro-batch WAL, `maxEventTime - delay` watermark math, `Append` vs `Update`, and RocksDB state eviction.

## GitHub Pages Deployment

* Current repo URL: `https://animatedpyspark.github.io/animatedpyspark/`
* Tip: If you rename this repository inside the `animatedpyspark` organization to `animatedpyspark.github.io`, GitHub Pages serves it directly at `https://animatedpyspark.github.io/`.

Because `vite.config.ts` sets `base: './'` and hash routing (`#/topic/...`), the build works cleanly at both URLs.

### Enable Publishing
1. Open **Settings → Pages** in this repository.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds and deploys `dist/` automatically on every push to `main`.

## Local Development

```bash
npm install
npm run dev
npm run build
```
