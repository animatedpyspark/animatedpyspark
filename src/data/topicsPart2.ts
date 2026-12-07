import { Topic } from '../types/curriculum';

export const TOPICS_PART_2: Topic[] = [
  {
    id: 'partition-salting',
    number: 6,
    trackId: 'shuffles-partitioning',
    simulatorId: 'partition-salting',
    title: 'Partitioning, repartition() vs coalesce() & Skew Salting',
    shortTitle: 'Partitioning & Salting',
    tagline:
      'Murmur3 hashing, why coalesce() sabotages upstream parallelism, and the 2-phase salt pattern for hot keys.',
    difficulty: 'Intermediate Internals',
    readMinutes: 16,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      'HashPartitioning maps keys deterministically via `abs(murmur3(key)) % N`. `coalesce(N)` avoids a shuffle by merging local partitions on the same executor—but pulls its reduced parallelism UPSTREAM through the stage! When a single key holds 80% of rows, no partition count helps; only 2-phase Salting breaks the hot-key lock.',
    scaleImpact:
      'Fixes the infamous "199/200 tasks done in 10s, task #200 stuck for 45 minutes and OOMs" production failure.',
    deepSections: [
      {
        title: '1. repartition(N) vs coalesce(N): The Upstream Parallelism Trap',
        badge: 'Partition Mechanics',
        summary:
          'Developers often reach for `coalesce(1)` before `.write()` expecting an innocent file merge—only to watch their entire 1-TB upstream filter stage slow down 100x.',
        bullets: [
          {
            label: 'repartition(N) — Full Network Shuffle',
            detail:
              'Triggers `RoundRobinPartitioning` (if no column given) or `HashPartitioning(cols, N)` across all executors. Produces balanced partitions and creates a clean Stage boundary, preserving full upstream parallelism.',
          },
          {
            label: 'coalesce(N) — Narrow Parent Merging',
            detail:
              'Avoids shuffling when shrinking partitions (e.g., 1000 -> 10) by combining adjacent partitions on the SAME executor. Danger: because there is NO shuffle boundary, `df.filter(...).coalesce(1)` executes the ENTIRE upstream `filter` inside ONE single task thread!',
          },
          {
            label: 'coalesce(N) Cannot Scale Up',
            detail:
              'Calling `coalesce(500)` on a 10-partition DataFrame silently stays at 10 partitions! Only `repartition(500)` can increase partition count.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Safe Rule for Writing Fewer Output Files',
          body: 'Use `coalesce(N)` ONLY after a shuffle/cache boundary or with `repartition(N)` if the upstream narrow stage is expensive. Or better: let `spark.sql.files.maxRecordsPerFile` / AQE handle file sizes!',
        },
      },
      {
        title: '2. Why Data Skew Destroys Clusters (The 99% Straggler)',
        badge: 'Skew Anatomy',
        summary:
          'Spark assigns 1 partition to 1 task slot. If 80% of rows share `merchant_id = "AMZN"` or `NULL`, `murmur3("AMZN") % 200` routes ALL 80% to ONE single task!',
        bullets: [
          {
            label: 'Cluster Idle Waste',
            detail:
              '199 tasks finish in 3 seconds and those 199 CPU cores sit completely idle waiting for Task #42 to process 400 GB alone.',
          },
          {
            label: 'Cascading Spill & Executor OOM',
            detail:
              'Task #42 exhausts its Execution memory quota, spills gigabytes to local SSD, triggers long GC pauses, or dies with `Container killed by YARN/K8s` (4 retries -> Job Failed).',
          },
        ],
      },
      {
        title: '3. Manual Key Salting: 2-Phase Agg & Skew Join Explosion',
        badge: 'Skew Engineering',
        summary:
          'When AQE cannot resolve a skewed aggregation or custom join, Salting artificially splits hot keys across `K` virtual sub-keys.',
        bullets: [
          {
            label: 'Salted Aggregation (2-Phase Reduce)',
            detail:
              'Phase 1: Append random salt `0..K-1` (`salt_key = concat(key, "_", floor(rand()*K))`), `groupBy(salt_key).sum()`. Now the hot key spreads evenly across K executors! Phase 2: Strip the salt (`split(salt_key, "_")[0]`) and run a tiny final `groupBy(key).sum()`.',
          },
          {
            label: 'Salted Join (Explode the Small Side)',
            detail:
              'For `Fact JOIN Dim`: add random `0..K-1` salt column to Fact (large skewed table), and `explode(array(0..K-1))` on Dim (smaller table) before joining on `(key, salt)`!',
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
        impact:
          'Controls maximum bytes packed into each initial FileScan input partition when reading Parquet/ORC/JSON.',
      },
      {
        key: 'spark.sql.files.maxRecordsPerFile',
        defaultVal: '0 (unlimited)',
        recommended: '500000–2000000 (when writing skewed output)',
        impact:
          'Splits oversized output partitions across multiple output files without needing an extra coalesce/repartition.',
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
  {
    id: 'join-strategies',
    number: 7,
    trackId: 'joins-aqe',
    simulatorId: 'join-strategies',
    title: 'Join Strategies: Broadcast Hash, Sort-Merge, Shuffle Hash & BNLJ',
    shortTitle: 'Join Strategies',
    tagline:
      'How Spark chooses between zero-shuffle Broadcast Hash, memory-heavy Shuffle Hash, scalable Sort-Merge, and catastrophic Nested Loop.',
    difficulty: 'Intermediate Internals',
    readMinutes: 17,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      'Every Spark join trades off Network Shuffle vs Memory Hash Table vs External Sort. BroadcastHashJoin eliminates shuffling the giant fact table completely; SortMergeJoin scales reliably to multi-terabyte joins by sorting + streaming two pointers; BroadcastNestedLoopJoin is an O(N × M) emergency trap for non-equi joins.',
    scaleImpact:
      'Flipping a join from SortMergeJoin to BroadcastHashJoin (or accidentally falling into BroadcastNestedLoopJoin) routinely changes job runtime from 45 minutes to 25 seconds—or crashes the Driver with OOM.',
    deepSections: [
      {
        title: '1. Broadcast Hash Join (BHJ) — Zero-Shuffle Speed King',
        badge: 'Fastest Equi-Join',
        summary:
          'When one side is smaller than `spark.sql.autoBroadcastJoinThreshold` (default 10 MB), Spark skips shuffling the big table completely.',
        bullets: [
          {
            label: 'Execution Flow',
            detail:
              '1) Executors read small table -> send partitions to Driver (`collect`). 2) Driver builds a compact `HashedRelation` and broadcasts it to every Executor via TorrentBroadcast (P2P BitTorrent-style chunking). 3) Big table partitions probe the local read-only hash table in O(1) without moving a single byte of the big table!',
          },
          {
            label: 'Critical Danger: Driver & Executor RAM Explosion',
            detail:
              'A 500 MB compressed Parquet table can inflate to 3–4 GB as an in-memory JVM `HashedRelation`! Raising `autoBroadcastJoinThreshold` blindly causes Driver OOM (`collect` step) and duplicates the hash table on every Executor.',
          },
          {
            label: 'Outer Join Asymmetry',
            detail:
              'You CANNOT broadcast the preserved side of an outer join! E.g. `big.join(small, "id", "left")` can broadcast `small`; `small.join(big, "id", "left")` CANNOT broadcast `small` (Wait: Spark 3+ actually CAN in some cases or falls back—Wait: `LeftOuter` requires streaming the Left side unless `BuildLeft` supports matched tracking! Specifically, standard BHJ cannot build hash side on the preserved outer side for `LEFT` if small is left—it only builds on the nullable side!).',
          },
        ],
      },
      {
        title: '2. Sort-Merge Join (SMJ) — The Scalable Terabyte Workhorse',
        badge: 'Default Large Join',
        summary:
          'When both sides exceed the broadcast threshold, Spark chooses SortMergeJoin (unless `prefersSortMergeJoin=false` triggers Shuffle Hash).',
        bullets: [
          {
            label: '3-Phase Pipeline: Shuffle → Sort → Zip Merge',
            detail:
              '1) Both tables `Exchange hashpartitioning(join_key, N)` so identical keys land on the same partition index. 2) Each partition runs Tungsten radix sort (`SortExec`, spills to disk cleanly if huge!). 3) Two sorted cursors walk in lockstep emitting matches using minimal memory!',
          },
          {
            label: 'Why SMJ Rarely OOMs',
            detail:
              'Because both streams are sorted on the join key, SMJ only buffers rows matching the *current* key in memory—unlike Hash Join which needs the entire build partition in RAM!',
          },
        ],
      },
      {
        title: '3. Shuffle Hash Join (SHJ) vs Broadcast Nested Loop (BNLJ)',
        badge: 'Specialists & Traps',
        summary:
          'SHJ avoids sorting; BNLJ handles non-equi conditions like `a.ts BETWEEN b.start AND b.end`.',
        bullets: [
          {
            label: 'Shuffle Hash Join (SHJ)',
            detail:
              'Shuffles both sides, builds an in-memory hash table on the smaller partition per task, and streams the larger partition. Faster than SMJ (skips O(N log N) sort!) IF the smaller side’s per-partition hash map fits comfortably in Execution RAM (`spark.sql.join.preferSortMergeJoin=false` or `SHUFFLE_HASH` hint).',
          },
          {
            label: 'Broadcast Nested Loop Join (BNLJ) — Watch Out!',
            detail:
              'Triggered on cross joins or non-equi joins (`!=`, `<`, `BETWEEN`, `OR` across tables). Every row of the streamed partition scans ALL rows of the broadcast table: O(N × M) CPU explosion!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Explicit Join Hints & Escaping Accidental Nested Loop Joins',
      subtitle: 'Using Spark 3+ Join Hints and converting range joins or checking thresholds',
      badCode: {
        label: 'Anti-Pattern: OR Condition Forces BroadcastNestedLoopJoin',
        code: `# Using OR across join keys prevents equi-hash lookup!
# Spark falls back to O(N * M) BroadcastNestedLoopJoin!
df = orders.join(
    customers,
    (orders.cust_id == customers.id) | (orders.alt_id == customers.id),
    "left"
)`,
        whySlow:
          'Hash and SortMerge strategies require pure equality (`=`) keys. An `OR` across two columns forces BNLJ, scanning the entire customers table for every single order row.',
      },
      goodCode: {
        label: 'Production Pattern: Split OR into Two Equi-Joins + Explicit Broadcast Hint',
        code: `from pyspark.sql import functions as F

# Convert OR into two fast equi-joins (or broadcast small dimension explicitly)
small_dim = F.broadcast(customers)

j1 = orders.join(small_dim, orders.cust_id == small_dim.id, "left")
# Or for non-nullable fallback: split & coalesce, keeping equi-join BHJ!
# Notice BHJ hint overrides threshold when you know dim fits in RAM:
df_fast = orders.join(F.broadcast(customers.select("id", "tier")), orders.cust_id == F.col("id"), "left")`,
        whyFast:
          'Selecting only needed columns before `F.broadcast()` shrinks the Driver HashedRelation footprint, keeping the join 100% O(1) hash lookup with zero big-table shuffle.',
      },
    },
    physicalPlan: {
      queryContext: 'BroadcastHashJoin vs SortMergeJoin signature in explain()',
      lines: [
        {
          indent: 0,
          operator: '*(2) BroadcastHashJoin [cust_id#1L], [id#20L], LeftOuter, BuildRight',
          annotation: 'Big table streams directly into O(1) hash probe — ZERO big-table shuffle!',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: ':- *(2) FileScan parquet orders [cust_id#1L,amount#2]',
          annotation: 'Large fact table stays local inside Stage 1 tasks',
          highlight: 'scan',
        },
        {
          indent: 1,
          operator: '+- BroadcastExchange HashedRelationBroadcastMode(List(input[0, bigint]))',
          annotation: 'Stage 0 collects dim -> Driver builds HashedRelation -> TorrentBroadcast to executors',
          highlight: 'broadcast',
        },
        {
          indent: 2,
          operator: '+- *(1) FileScan parquet customers [id#20L,tier#21]',
          annotation: 'Only 2 pruned columns read & broadcast!',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.autoBroadcastJoinThreshold',
        defaultVal: '10485760 (10 MB)',
        recommended: '20m–100m (monitor Driver memory carefully)',
        impact:
          'Max table size in bytes eligible for automatic BroadcastHashJoin. Set to -1 to disable auto-broadcast.',
      },
      {
        key: 'spark.sql.join.preferSortMergeJoin',
        defaultVal: 'true',
        recommended: 'true (default safe) / false only if small side fits in executor RAM',
        impact:
          'When true, Spark prefers SortMergeJoin over ShuffleHashJoin even if one side is 3x smaller.',
      },
      {
        key: 'spark.sql.broadcastTimeout',
        defaultVal: '300 (5 min)',
        recommended: '600 (if complex upstream compute precedes broadcast)',
        impact:
          'If generating the small side takes longer than 300s before Driver receives it, Spark throws TimeoutException.',
      },
    ],
    quiz: [
      {
        id: 'q7-1',
        scenario:
          'A 150 MB Parquet dimension table is joined with a 2 TB fact table, and you force `F.broadcast(dim)` on a cluster with 2 GB Driver RAM (`spark.driver.memory=2g`). The job crashes during Stage 0 with `OutOfMemoryError: Java heap space` on the Driver. Why?',
        options: [
          'Parquet cannot be broadcast',
          '150 MB compressed on disk inflates to >1.5 GB uncompressed JVM HashedRelation objects inside the Driver during BroadcastExchange before shipping to executors',
          'The 2 TB fact table was accidentally sent to the Driver',
          'SortMergeJoin ran out of disk space on the Driver',
        ],
        correctIndex: 1,
        explanation:
          'Parquet uses Snappy/Zstd + dictionary encoding on disk. Expanding into in-memory UnsafeRow/HashedRelation inside the Driver JVM often multiplies size 5x–10x, blowing a 2 GB Driver heap.',
      },
      {
        id: 'q7-2',
        scenario:
          'Why is SortMergeJoin Spark’s default choice for two multi-hundred-GB tables instead of ShuffleHashJoin?',
        options: [
          'SortMergeJoin does not require a network shuffle',
          'ShuffleHashJoin requires building an entire partition’s hash map in RAM (high OOM risk), whereas SortMergeJoin can spill sorting cleanly to disk and stream-merge using tiny memory',
          'SortMergeJoin runs in Python workers',
          'SortMergeJoin ignores join keys',
        ],
        correctIndex: 1,
        explanation:
          'Tungsten’s ExternalSorter spills sorted buffers seamlessly when RAM fills, and the final two-pointer merge only holds duplicate rows of the current key in memory.',
      },
    ],
  },
  {
    id: 'aqe-runtime',
    number: 8,
    trackId: 'joins-aqe',
    simulatorId: 'aqe-runtime',
    title: 'Adaptive Query Execution (AQE) in Spark 3.x & 4.0',
    shortTitle: 'Adaptive Query (AQE)',
    tagline:
      'How Spark pauses at shuffle barriers, measures real partition byte counts, and rewrites the execution plan mid-flight.',
    difficulty: 'Staff / Production',
    readMinutes: 15,
    sparkVersions: 'Spark 3.0+ (Default ON in 3.2+)',
    mentalModel:
      'Static Catalyst plans blindly guess sizes from raw file metadata before filters run. AQE splits the query at `ShuffleQueryStage` boundaries, inspects ACTUAL materialized map-output statistics (`MapOutputStatistics`) on the Driver, and dynamically re-optimizes the remaining DAG before launching the next stage!',
    scaleImpact:
      'AQE eliminates manual `shuffle.partitions` guesswork, upgrades SortMergeJoin to BroadcastHashJoin after selective filters, and automatically splits skewed join partitions without manual salting.',
    deepSections: [
      {
        title: '1. Why Static Optimization Fails & How AQE Works',
        badge: 'Runtime Feedback Loop',
        summary:
          'Suppose Table B is 50 GB on disk, so static Catalyst chooses SortMergeJoin. But your filter `WHERE status = "FRAUD"` drops Table B down to 4 MB!',
        bullets: [
          {
            label: 'QueryStageExec Materialization Barriers',
            detail:
              'AQE breaks the physical plan into independent leaf QueryStages ending at Exchange (or Broadcast) boundaries. It executes leaf stages first and waits for all map tasks to report exact byte sizes per partition back to the Driver.',
          },
          {
            label: 'Re-Planning With Exact Runtime Stats',
            detail:
              'Using exact compressed/uncompressed partition byte vectors (`bytesByPartitionId`), AQE runs Logical & Physical optimization rules AGAIN on the unexecuted sub-tree!',
          },
        ],
      },
      {
        title: '2. Pillar 1 — Dynamically Coalescing Shuffle Partitions',
        badge: 'Killing Small-Task Overhead',
        summary:
          'Suppose `spark.sql.shuffle.partitions = 2000`, but after filtering only 180 MB total crosses the shuffle.',
        bullets: [
          {
            label: 'AQEShuffleReadExec (Coalesced)',
            detail:
              'Instead of launching 2,000 tiny reducer tasks (most empty or 90 KB!), AQE inspects `bytesByPartitionId` and merges adjacent small partitions into ~64 MB chunks (`advisoryPartitionSizeInBytes`), launching just **3 reducer tasks**!',
          },
          {
            label: 'Zero Extra Shuffle',
            detail:
              'Coalescing simply instructs each reducer task to read a contiguous *range* of shuffle partition IDs (`partition 0..650`) over Netty—no extra data copy needed!',
          },
        ],
      },
      {
        title: '3. Pillar 2 & 3 — Dynamic Join Switching & Automatic Skew Join',
        badge: 'Runtime Join Rescue',
        summary:
          'AQE automatically rescues both slow SortMergeJoins and skewed Straggler Joins.',
        bullets: [
          {
            label: 'Dynamic Switch: SortMergeJoin → BroadcastHashJoin',
            detail:
              'If one side’s post-filter materialized shuffle output drops below `autoBroadcastJoinThreshold` (10 MB), AQE replaces `SortMergeJoinExec` with `BroadcastHashJoinExec` (converting `ShuffleQueryStage` into a `BroadcastQueryStage`!) and avoids sorting the giant side!',
          },
          {
            label: 'Dynamic Skew Join Optimization',
            detail:
              'If Partition #17 is > `skewedPartitionFactor` (5x) larger than median partition size AND > `skewedPartitionThresholdInBytes` (256 MB), AQE automatically splits Partition #17 into smaller sub-ranges and **replicates** only the matching Partition #17 of the opposite join table!',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'Notice `AdaptiveSparkPlan isFinalPlan=true`',
          body: 'When calling `df.explain()` before running an action, AQE shows `isFinalPlan=false` (the initial static guess). Only AFTER execution (or in Spark UI SQL tab / `explain("formatted")` post-run) do you see `isFinalPlan=true` with `AQEShuffleRead` and upgraded joins!',
        },
      },
    ],
    codeExample: {
      title: 'Configuring AQE Properly for Modern PySpark 3.2+ / 4.0',
      subtitle: 'Setting initial high shuffle partitions so AQE scales DOWN cleanly without OOM',
      badCode: {
        label: 'Anti-Pattern: Disabling AQE or Setting Too-Small Initial Shuffle Partitions',
        code: `# If initial shuffle.partitions is too LOW (e.g. 50 on 1 TB),
# AQE coalescing CANNOT split partitions up (except skewed joins)!
spark.conf.set("spark.sql.shuffle.partitions", "50")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")`,
        whySlow:
          'AQE coalescing only merges small partitions downward; it relies on starting with enough partitions (or `initialPartitionNum`) so non-skewed partitions aren’t oversized.',
      },
      goodCode: {
        label: 'Production Pattern: Generous Initial Partitions + Tuned AQE Advisory Target',
        code: `# Let Spark start wide, then AQE dynamically shrinks small stages to ~128 MB!
spark.conf.set("spark.sql.adaptive.enabled", "true")
spark.conf.set("spark.sql.shuffle.partitions", "2000")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")
spark.conf.set("spark.sql.adaptive.advisoryPartitionSizeInBytes", "134217728")  # 128 MB
spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionFactor", "5")
spark.conf.set("spark.sql.adaptive.skewJoin.skewedPartitionThresholdInBytes", "268435456")`,
        whyFast:
          'Heavy stages keep up to 2000 parallel partitions, sparse stages collapse down to 128 MB tasks, filtered small tables auto-convert to BHJ, and hot join partitions auto-split.',
      },
    },
    physicalPlan: {
      queryContext: 'Post-execution plan showing AdaptiveSparkPlan isFinalPlan=true',
      lines: [
        {
          indent: 0,
          operator: 'AdaptiveSparkPlan isFinalPlan=true',
          annotation: 'Final plan after all QueryStage materializations completed',
          highlight: 'normal',
        },
        {
          indent: 1,
          operator: '+- == Final Plan ==',
          annotation: 'Switched dynamically from initial SortMergeJoin -> BroadcastHashJoin!',
          highlight: 'broadcast',
        },
        {
          indent: 2,
          operator: '*(3) BroadcastHashJoin [user_id#1], [user_id#20], Inner, BuildRight',
          annotation: 'Stage 0 filter shrank users table to 3.2 MB -> upgraded at runtime!',
          highlight: 'broadcast',
        },
        {
          indent: 3,
          operator: ':- AQEShuffleRead coalesced (partitions: 2000 -> 14)',
          annotation: 'AQE merged 2,000 sparse partitions into 14 healthy tasks (no extra shuffle!)',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- BroadcastQueryStage 1 (converted from ShuffleQueryStage)',
          annotation: 'Reused already-shuffled small output directly for Broadcast!',
          highlight: 'broadcast',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.adaptive.enabled',
        defaultVal: 'true (Spark 3.2+)',
        recommended: 'true',
        impact: 'Master switch enabling all AQE runtime re-optimization features.',
      },
      {
        key: 'spark.sql.adaptive.advisoryPartitionSizeInBytes',
        defaultVal: '64 MB',
        recommended: '64 MB – 128 MB',
        impact:
          'Target byte size per post-coalesce reducer partition and split size for skewed join chunks.',
      },
      {
        key: 'spark.sql.adaptive.autoBroadcastJoinThreshold',
        defaultVal: 'falls back to spark.sql.autoBroadcastJoinThreshold (10m)',
        recommended: '20m–64m',
        impact:
          'Runtime threshold for upgrading an already-shuffled ShuffleQueryStage into a BroadcastHashJoin.',
      },
    ],
    quiz: [
      {
        id: 'q8-1',
        scenario:
          'When you call `df.explain()` immediately after defining a join (before calling `.write()` or `.count()`), why does Spark still show `SortMergeJoin` and `AdaptiveSparkPlan isFinalPlan=false` even when AQE is ON?',
        options: [
          'AQE only works in Scala, not PySpark',
          'Because Spark is lazy, no ShuffleQueryStage has materialized yet, so AQE does not yet know actual post-filter partition byte counts',
          'You forgot to call df.cache()',
          'SortMergeJoin cannot be converted by AQE',
        ],
        correctIndex: 1,
        explanation:
          'AQE acts on runtime `MapOutputStatistics` produced when upstream Shuffle stages actually execute. Before an action runs, `explain()` can only display the initial pre-execution guess.',
      },
      {
        id: 'q8-2',
        scenario:
          'AQE detects that `TableA` Partition #9 is 1.5 GB (median is 80 MB) during a `SortMergeJoin` with `TableB`. How does AQE Skew Join fix Partition #9?',
        options: [
          'Drops rows from Partition #9 randomly',
          'Splits TableA Partition #9 into smaller sub-partitions (~64–128 MB each) and replicates TableB Partition #9 to match each sub-partition',
          'Broadcasts all 500 GB of TableA',
          'Switches the job to Python multiprocessing',
        ],
        correctIndex: 1,
        explanation:
          'AQE splits the oversized partition into balanced chunks and reads the corresponding partition of the other table multiple times (using `AQEShuffleRead` skew split descriptors), preserving exact join semantics.',
      },
    ],
  },
  {
    id: 'memory-spill',
    number: 9,
    trackId: 'memory-io-streaming',
    simulatorId: 'memory-spill',
    title: 'Unified Memory Management, Eviction & Disk Spill Internals',
    shortTitle: 'Memory & Disk Spill',
    tagline:
      'Inside the Executor JVM Heap: Reserved 300MB, User 40%, Unified 60% (Execution vs Storage), and why Execution steals from Storage.',
    difficulty: 'Staff / Production',
    readMinutes: 17,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      'Inside `spark.executor.memory`, Spark reserves 300 MB for engine internals, allocates 40% of the remainder to User Memory (UDFs/custom structures), and puts 60% into a **Unified Memory Pool** shared dynamically by Storage (cached DataFrames) and Execution (shuffle/sort/join buffers). Execution can evict Storage blocks, but Storage can NEVER evict active Execution!',
    scaleImpact:
      'Knowing exact memory boundaries prevents `Spill` slowdowns (10x slower due to disk serialization) and differentiates JVM Heap OOM from Container Overhead OOMKill (137).',
    deepSections: [
      {
        title: '1. Exact Byte Math of `spark.executor.memory`',
        badge: 'Unified Memory Model',
        summary:
          'Suppose you launch an executor with `spark.executor.memory = 10 GB` (10,240 MB) and default `spark.memory.fraction = 0.6`, `spark.memory.storageFraction = 0.5`.',
        bullets: [
          {
            label: '1) Reserved Memory = 300 MB (Hardcoded)',
            detail:
              'Always subtracted first! Available Usable Heap = `10,240 - 300 = 9,940 MB`. (That’s why executors < 450 MB crash at startup!).',
          },
          {
            label: '2) User Memory = 40% (`1 - 0.6` = 3,976 MB)',
            detail:
              'Stores your Python/Scala data structures, UDF state, RDD metadata, and internal Catalyst codegen objects. Spark does NOT manage or spill this region—blowing it throws immediate `OutOfMemoryError`!',
          },
          {
            label: '3) Unified Memory = 60% (`0.6 * 9,940` = 5,964 MB)',
            detail:
              'Split softly at 50/50 (`spark.memory.storageFraction = 0.5`): ~2,982 MB immune Storage floor + ~2,982 MB Execution baseline. Both sides dynamically borrow each other’s FREE space!',
          },
        ],
      },
      {
        title: '2. Asymmetric Eviction & When Disk Spill Triggers',
        badge: 'Dynamic Borrowing',
        summary:
          'Why does Spark tolerate losing cached blocks instead of killing a running Shuffle?',
        bullets: [
          {
            label: 'Execution Beats Storage (Up to Storage Floor)',
            detail:
              'If Storage grew to 80% of Unified Memory because you called `.cache()`, and then a heavy `SortMergeJoin` starts: Execution EVICTS cached blocks (dropping them to disk if `MEMORY_AND_DISK`, or deleting them if `MEMORY_ONLY`) until Storage shrinks back down to `storageFraction` (50% of Unified)!',
          },
          {
            label: 'Storage Never Evicts Execution',
            detail:
              'If Execution is currently using 80% of Unified Memory and you try to `.cache()` a DataFrame, Storage simply gets only the remaining 20% and skips/drops the rest—because Execution buffers CANNOT be evicted arbitrarily without crashing active tasks!',
          },
          {
            label: 'Execution Memory Ceiling → Disk Spill!',
            detail:
              'Each concurrent task inside an Executor (say `C = 4` cores) gets `1/(2C)` to `1/C` of Execution Memory (`ExecutionMemoryPool`). When a task’s `UnsafeExternalSorter` or `BytesToBytesMap` cannot acquire more pages, it serializes sorted chunks to local SSD (**Spill Memory → Spill Disk**) to stay alive instead of OOMing!',
          },
        ],
        callout: {
          type: 'performance',
          title: 'Two Kinds of Spill in Spark UI',
          body: '`Spill (Memory)` = size of deserialized in-memory structures BEFORE spilling (~large). `Spill (Disk)` = size of serialized compressed bytes actually written to local temp SSD. Any non-zero Spill means your partitions are too large or too few!',
        },
      },
    ],
    codeExample: {
      title: 'Diagnosing & Eliminating Spill vs JVM Heap OOM',
      subtitle: 'Sizing partition memory per task slot (`Execution RAM / executor_cores`)',
      badCode: {
        label: 'Anti-Pattern: Too Many Cores + Tiny Heap + Caching Before Giant Join',
        code: `# 8 cores sharing 8 GB heap -> Unified Memory = 4.6 GB -> ~575 MB per concurrent task!
# Caching raw_df eats Storage; SortMergeJoin immediately evicts cache + spills to disk!
raw_df.cache()
raw_df.count()
joined = raw_df.repartition(50, "key").join(big_table, "key")`,
        whySlow:
          '50 partitions on a huge table creates multi-GB partitions per task while 8 concurrent cores get < 600 MB execution budget each, triggering severe disk spill.',
      },
      goodCode: {
        label: 'Production Pattern: Balance Cores-to-RAM + Right-Sized Partitions',
        code: `# Rule of thumb: 4–5 GB Heap per core -> 4 cores + 16–20 GB executor memory
# -> ~2.5 GB Unified Memory per task slot!
# Keep partition sizes ~128 MB so UnsafeExternalSorter never spills to disk:
spark.conf.set("spark.sql.shuffle.partitions", "800")
spark.conf.set("spark.memory.fraction", "0.7")  # More Unified space if User code is light
spark.conf.set("spark.memory.storageFraction", "0.3")  # Protect Shuffle/Join Execution`,
        whyFast:
          'Giving each task slot ~2.5 GB Execution headroom while keeping partition payloads ~128 MB keeps sorting and hashing 100% in memory with zero disk spill.',
      },
    },
    physicalPlan: {
      queryContext: 'Operators that allocate from TaskMemoryManager (Execution Memory Pool)',
      lines: [
        {
          indent: 0,
          operator: '*(2) SortMergeJoin [id#1L], [id#9L], Inner',
          annotation: 'Reads sorted streams; buffers duplicate-key matches',
          highlight: 'normal',
        },
        {
          indent: 1,
          operator: ':- *(2) Sort [id#1L ASC NULLS FIRST]',
          annotation: 'Allocates pages from TaskMemoryManager -> Spills to disk if Execution full!',
          highlight: 'skew',
        },
        {
          indent: 2,
          operator: '+- *(1) HashAggregate(keys=[id#1L], functions=[partial_sum(v#2)])',
          annotation: 'Uses UnsafeFixedWidthAggregationMap (falls back to Sort-based agg on spill!)',
          highlight: 'codegen',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.memory.fraction',
        defaultVal: '0.6',
        recommended: '0.6–0.75 (0.6 safe default; higher if no big Python/User objects)',
        impact:
          'Fraction of (Heap - 300MB) assigned to Unified Spark Memory (Storage + Execution).',
      },
      {
        key: 'spark.memory.storageFraction',
        defaultVal: '0.5',
        recommended: '0.3–0.5 (lower if workload does heavy Joins without caching)',
        impact:
          'Minimum Storage share protected from Execution eviction. Setting too high starves Shuffles and forces disk spill!',
      },
      {
        key: 'spark.memory.offHeap.enabled / size',
        defaultVal: 'false / 0',
        recommended: 'true + explicit size (deduct from memoryOverhead/container budget)',
        impact:
          'Moves Tungsten execution & storage pages outside JVM heap, bypassing Garbage Collection pauses.',
      },
    ],
    quiz: [
      {
        id: 'q9-1',
        scenario:
          'An Executor has 10 GB Heap, default `spark.memory.fraction=0.6`, `storageFraction=0.5`. You cache a 4.5 GB DataFrame (`MEMORY_ONLY`), which fits by borrowing idle Execution space. Now a heavy `SortMergeJoin` begins needing 4 GB of Execution RAM. What happens?',
        options: [
          'The SortMergeJoin immediately crashes with OutOfMemoryError',
          'Execution evicts cached blocks from Storage down to the 50% storage floor (~2.98 GB); if Execution still needs more beyond ~2.98 GB, the Shuffle/Sort spills to local disk',
          'Storage refuses to give back memory and forces Execution to quit',
          'Spark sends cached blocks to the Driver',
        ],
        correctIndex: 1,
        explanation:
          'Execution can reclaim any Storage memory ABOVE the `storageFraction` floor (50% of Unified = ~2.98 GB). Once Storage shrinks to that protected floor, Execution cannot evict further and spills its own sort buffers to disk.',
      },
      {
        id: 'q9-2',
        scenario:
          'Why does raising `spark.memory.fraction` to `0.95` often crash jobs that use large broadcast maps or heavy UDFs?',
        options: [
          'It leaves only 5% for User Memory + JVM internal metadata, causing User Memory OOMs',
          'Unified memory stops supporting Parquet',
          'It disables WholeStageCodeGen',
          'It shrinks Reserved Memory below 300 MB',
        ],
        correctIndex: 0,
        explanation:
          'User code objects, UDF allocations, and Spark internal metadata live in `(1 - spark.memory.fraction)` User Memory. Squeezing it to 5% starves User allocations.',
      },
    ],
  },
  {
    id: 'caching-checkpoint',
    number: 10,
    trackId: 'memory-io-streaming',
    simulatorId: 'caching-checkpoint',
    title: 'Caching, persist(), Storage Levels & checkpoint() Lineage Cuts',
    shortTitle: 'Cache vs Checkpoint',
    tagline:
      'MEMORY_AND_DISK_DESER vs MEMORY_ONLY_SER, why cache() is lazy, and when iterative DAGs require checkpoint().',
    difficulty: 'Intermediate Internals',
    readMinutes: 14,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      '`cache()` / `persist()` stores materialized partitions in BlockManager **while keeping the full Lineage DAG** (so lost blocks can be recomputed). `checkpoint()` writes data out to reliable distributed storage (HDFS/S3) and **severs the Lineage graph completely**, resetting DAG depth to zero.',
    scaleImpact:
      'Unnecessary `.cache()` blows up Storage memory and evicts Execution buffers; forgetting `checkpoint()` in iterative ML/Graph algorithms causes `StackOverflowError` in the Catalyst/DAGScheduler from thousand-deep lineage trees!',
    deepSections: [
      {
        title: '1. DataFrame cache() Defaults & StorageLevel Trade-Offs',
        badge: 'BlockManager Internals',
        summary:
          'Surprise: `df.cache()` on a DataFrame does NOT use `MEMORY_ONLY` (that’s RDD’s default)! DataFrames default to `MEMORY_AND_DISK` (specifically `MEMORY_AND_DISK_DESER` in Spark 3.x).',
        bullets: [
          {
            label: 'MEMORY_AND_DISK (DataFrame Default)',
            detail:
              'Stores deserialized UnsafeRow/JVM columns in Unified Storage RAM; if evicted by Execution or exceeding Storage capacity, spills remaining partitions to local SSD so Spark NEVER has to recompute them from scratch.',
          },
          {
            label: 'MEMORY_AND_DISK_SER (Serialized)',
            detail:
              'Compresses cached partitions into compact byte arrays (2x–5x less RAM!) at the cost of CPU deserialization on read. Great when RAM is tight and recomputing from S3/shuffle is expensive.',
          },
          {
            label: 'MEMORY_ONLY Trap',
            detail:
              'If evicted by a Join, dropped partitions vanish and must be **recomputed from source** on next access—silently turning a fast cache into double work!',
          },
        ],
      },
      {
        title: '2. Why cache() Is Lazy & Dangerous If Forgotten',
        badge: 'Lifecycle Discipline',
        summary:
          'Calling `df.cache()` does NOTHING until an action triggers computation—and partial actions like `.take(1)` only cache 1 partition!',
        bullets: [
          {
            label: 'Partial Action Gotcha',
            detail:
              'Calling `df.cache(); df.show(5)` only computes and caches the first 1–2 partitions! Later actions still compute the remaining partitions.',
          },
          {
            label: 'Always `.unpersist()` When Branching Ends',
            detail:
              'Leaving stale DataFrames cached pins Unified Storage memory (up to `storageFraction`), starving subsequent Joins of Execution memory.',
          },
        ],
      },
      {
        title: '3. checkpoint() vs localCheckpoint(): Breaking Infinite Lineage',
        badge: 'Lineage Truncation',
        summary:
          'In iterative algorithms (PageRank, ALS, recursive rule engines, 100-step DataFrame loops), chaining `df = df.withColumn(...)` inside a Python loop builds a 500-node Catalyst LogicalPlan.',
        bullets: [
          {
            label: 'Why Catalyst & DAGScheduler Choke on Deep Loops',
            detail:
              'Catalyst runs recursive tree rewrites on the whole LogicalPlan. At ~100–300 chained transforms, Catalyst optimization time explodes exponentially or crashes the Driver with `StackOverflowError`!',
          },
          {
            label: 'df.checkpoint(eager=True) vs df.localCheckpoint()',
            detail:
              '`checkpoint()` writes to `sc.setCheckpointDir("s3a://...")` (fault-tolerant!) and replaces the entire upstream lineage with a simple scan of those checkpoint files. `localCheckpoint()` skips S3/HDFS by writing to Executor local storage (faster, but NOT fault-tolerant if an executor dies!).',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Using persist() for Multi-Branch Reuse vs checkpoint() in Loops',
      subtitle: 'Preventing Catalyst plan explosion and reclaiming Storage memory explicitly',
      badCode: {
        label: 'Anti-Pattern: Unbounded Loop Without Checkpoint + Blind Single-Use Cache',
        code: `# 1) Single-use cache wastes memory + serialization overhead for zero gain:
df.cache()
df.write.parquet("s3a://out/table/")

# 2) 150-iteration transformation loop builds huge Catalyst tree -> Driver OOM / StackOverflow!
state = init_df
for i in range(150):
    state = state.join(updates[i], "id", "left").withColumn("step", F.lit(i))`,
        whySlow:
          'Single-use `cache()` writes to RAM even though nothing reads it twice; the 150-join loop creates an exponentially huge Catalyst plan tree.',
      },
      goodCode: {
        label: 'Production Pattern: Fan-Out Persist/Unpersist + Periodic Checkpoint',
        code: `from pyspark import StorageLevel

# 1) Cache ONLY when reused across >= 2 actions/branches:
shared = df.filter("status = 'ACTIVE'").persist(StorageLevel.MEMORY_AND_DISK)
shared.write.parquet("s3a://lake/active/")
agg_metrics = shared.groupBy("region").count().collect()
shared.unpersist()  # Free Unified Memory immediately!

# 2) In long iterative pipelines, cut lineage every N iterations:
spark.sparkContext.setCheckpointDir("s3a://bucket/tmp/checkpoints/")
state = init_df
for i in range(150):
    state = state.join(updates[i], "id", "left")
    if i % 15 == 0:
        state = state.checkpoint(eager=True)  # Cuts Catalyst DAG back to depth 1!`,
        whyFast:
          'Multi-branch reuse avoids double I/O while explicit `unpersist()` frees RAM; periodic `checkpoint()` keeps Catalyst optimization instant.',
      },
    },
    physicalPlan: {
      queryContext: 'InMemoryTableScan (Cached) vs LogicalRDD Scan (Checkpointed)',
      lines: [
        {
          indent: 0,
          operator: '*(1) Filter (region#2 = APAC)',
          annotation: 'Reads straight from Executor memory/disk cache',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- InMemoryTableScan [user_id#1, region#2], [isnotnull(region#2)]',
          annotation: 'Columnar In-Memory Cache supports min/max stats skipping per 10,000-row batch!',
          highlight: 'broadcast',
        },
        {
          indent: 2,
          operator: '+- InMemoryRelation [user_id#1, region#2], StorageLevel(disk, memory, deserialized, 1 replicas)',
          annotation: 'Retains full upstream lineage in case cache blocks are evicted',
          highlight: 'normal',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.inMemoryColumnarStorage.compressed',
        defaultVal: 'true',
        recommended: 'true',
        impact:
          'Compresses cached DataFrame columns using RLE/Dictionary/Delta encoding inside `InMemoryRelation` automatically!',
      },
      {
        key: 'spark.sql.inMemoryColumnarStorage.batchSize',
        defaultVal: '10000',
        recommended: '10000 (lower for ultra-wide 500+ column tables)',
        impact:
          'Number of rows packed per compressed columnar cached batch.',
      },
    ],
    quiz: [
      {
        id: 'q10-1',
        scenario:
          'Your PySpark pipeline runs a loop of 80 `withColumn` + `join` iterations. Around iteration 45, the Driver freezes for minutes with 100% CPU before throwing `StackOverflowError`—even before any Executor runs a task! Why?',
        options: [
          'Executors ran out of disk space',
          'Catalyst Optimizer’s recursive tree traversal exploded on the 45-join deep LogicalPlan; calling `.checkpoint()` periodically truncates the tree',
          'Py4J socket timed out',
          'Parquet footer limit reached',
        ],
        correctIndex: 1,
        explanation:
          'Unbroken transformation loops accumulate huge Catalyst expression/plan trees. Even calling `.cache()` preserves the full LogicalPlan! Only `.checkpoint()` truncates the plan/lineage.',
      },
      {
        id: 'q10-2',
        scenario:
          'What happens if you call `df.cache()` and immediately call `df.show(1)` before writing `df`?',
        options: [
          'All 1,000 partitions are guaranteed cached after show(1)',
          'Spark may only execute & cache the first 1 partition needed to satisfy `.show(1)`',
          'cache() throws an error unless count() is called first',
          'show(1) automatically calls unpersist()',
        ],
        correctIndex: 1,
        explanation:
          'Spark optimizes `limit(1)` / `show(1)` by scanning partitions lazily one by one until 1 row is found, leaving the remaining partitions uncached until a full action runs.',
      },
    ],
  },
];
