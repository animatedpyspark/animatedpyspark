import { Topic } from '../types/curriculum';

export const TOPICS_PART_3: Topic[] = [
  {
    id: 'join-strategies',
    number: 13,
    trackId: 'shuffles-joins',
    simulatorId: 'join-strategies',
    title: 'Join Strategies: Broadcast Hash, Sort-Merge, Shuffle Hash & BNLJ',
    shortTitle: 'Join Strategies',
    tagline:
      'How Spark chooses between zero-shuffle Broadcast Hash, memory-heavy Shuffle Hash, scalable Sort-Merge, and catastrophic Nested Loop.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 17,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'To match 10 million order slips with a tiny 50-country tax chart (Broadcast Join), you just photocopy the tiny chart and hand a copy to every worker—nobody moves the 10M slips! If both lists are giant phone books (Sort-Merge Join), workers first route matching starting letters to the same desk, sort each stack, and zip-compare them.',
    mentalModel:
      'Every Spark join trades off Network Shuffle vs Memory Hash Table vs External Sort. BroadcastHashJoin eliminates shuffling the giant fact table completely; SortMergeJoin scales reliably to multi-terabyte joins; BroadcastNestedLoopJoin is an O(N × M) trap for non-equi joins.',
    scaleImpact:
      'Flipping a join from SortMergeJoin to BroadcastHashJoin (or escaping accidental BroadcastNestedLoopJoin) changes runtime from 45 minutes to 25 seconds—or prevents Driver OOM.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Joining Big Tables vs Lookup Tables (`F.broadcast`)',
        level: 'zero',
        badge: 'Beginner Core',
        summary:
          'Joins combine two tables by matching key columns (`orders.user_id == users.id`).',
        bullets: [
          {
            label: 'Small Lookup Table (< 10 MB default)',
            detail:
              'If one side is small (countries, product catalog, currency rates), wrap it in `F.broadcast(small_df)` (or let Spark auto-broadcast it) so the huge table never shuffles!',
          },
          {
            label: 'Two Huge Tables',
            detail:
              'When both tables are tens or hundreds of gigabytes, Spark shuffles matching keys to the same executors and uses Sort-Merge Join automatically.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Join Hints & Avoiding Accidental `BNLJ` Explosions',
        level: 'practitioner',
        badge: 'Production Habits',
        summary:
          'Equality joins (`=`) are fast; inequality (`<`, `!=`, `BETWEEN`) or `OR` conditions across tables disable hash/sort-merge strategies!',
        bullets: [
          {
            label: 'Prune Columns BEFORE `F.broadcast()`',
            detail:
              'Call `F.broadcast(dim.select("id", "tier"))` rather than broadcasting 80 unused columns—reducing Driver & Executor RAM 10x.',
          },
          {
            label: 'Spot `BroadcastNestedLoopJoin` in `df.explain()`',
            detail:
              'If you see `BroadcastNestedLoopJoin` on a big table, refactor `OR` conditions into two equi-joins or bucket time ranges!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): BHJ (`TorrentBroadcast`) vs SMJ (`Sort` + Zip) vs SHJ',
        level: 'internals',
        badge: 'Physical Operators',
        summary:
          'How Catalyst `JoinSelection` chooses physical operators in Spark.',
        bullets: [
          {
            label: 'BroadcastHashJoinExec (BHJ)',
            detail:
              '1) Executors send small table to Driver (`collect`). 2) Driver builds compact `HashedRelation` and chunks it via P2P `TorrentBroadcast`. 3) Big table probes O(1) locally with ZERO big-table shuffle!',
          },
          {
            label: 'SortMergeJoinExec (SMJ)',
            detail:
              '1) Both tables `Exchange hashpartitioning(key, N)`. 2) Both partitions run Tungsten radix sort (`SortExec`, spilling cleanly to SSD!). 3) Two sorted cursors walk in lockstep—only buffering duplicate rows of the *current* key!',
          },
          {
            label: 'ShuffledHashJoinExec (SHJ)',
            detail:
              'Shuffles both sides, skips O(N log N) sorting, builds a local `BytesToBytesMap` hash table on the smaller partition—faster than SMJ ONLY if the smaller partition fits safely in Execution RAM!',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Outer-Join Build-Side Constraints & Range Bucketing',
        level: 'principal',
        badge: 'Algorithmic Edge Cases',
        summary:
          'Even seasoned engineers get surprised by Outer-Join broadcast restrictions and Driver memory inflation.',
        bullets: [
          {
            label: 'Parquet Inflation Factor (`150 MB Disk -> 2.5 GB Driver RAM`)',
            detail:
              'Snappy/Zstd + Dictionary encoding compresses strings 10x on disk. Expanding 150 MB of Parquet into JVM `HashedRelation` inside Driver heap can blow a 4 GB Driver with `OutOfMemoryError`!',
          },
          {
            label: 'Outer-Join Build-Side Rule',
            detail:
              'In `LeftOuter` join (`big.join(small, "id", "left")`), Spark streams the preserved left side and builds the hash table on the right side (`BuildRight`). You cannot execute standard `BuildLeft` hash probing on a Left Outer join without special matched-bitsets—meaning `small.join(big, "id", "left")` may fall back to `SortMergeJoin`!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Explicit Join Hints & Escaping Accidental Nested Loop Joins',
      subtitle: 'Using Spark 3+ Join Hints and pruning broadcast payload columns',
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
        label: 'Production Pattern: Split OR / Pruned Broadcast Hint',
        code: `from pyspark.sql import functions as F

# Select ONLY needed columns before F.broadcast() to protect Driver RAM!
small_dim = F.broadcast(customers.select("id", "tier"))

df_fast = orders.join(small_dim, orders.cust_id == small_dim.id, "left")`,
        whyFast:
          'Selecting only needed columns shrinks the Driver HashedRelation footprint, keeping the join 100% O(1) hash lookup with zero big-table shuffle.',
      },
    },
    physicalPlan: {
      queryContext: 'BroadcastHashJoin signature in explain()',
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
        impact: 'Max table size in bytes eligible for automatic BroadcastHashJoin.',
      },
      {
        key: 'spark.sql.join.preferSortMergeJoin',
        defaultVal: 'true',
        recommended: 'true (default safe) / false only if small side fits in executor RAM',
        impact: 'When true, Spark prefers SortMergeJoin over ShuffleHashJoin.',
      },
      {
        key: 'spark.sql.broadcastTimeout',
        defaultVal: '300 (5 min)',
        recommended: '600 (if complex upstream compute precedes broadcast)',
        impact: 'Timeout waiting for Driver to receive and broadcast the small table.',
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
    number: 14,
    trackId: 'shuffles-joins',
    simulatorId: 'aqe-runtime',
    title: 'Adaptive Query Execution (AQE) in Spark 3.x & 4.0',
    shortTitle: 'Adaptive Query (AQE)',
    tagline:
      'How Spark pauses at shuffle barriers, measures real partition byte counts, and rewrites the execution plan mid-flight.',
    difficulty: 'Principal / 40-Yr Master',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 3.0+ (Default ON in 3.2+)',
    zeroAnalogy:
      'Static planning is like driving cross-country with a route printed yesterday. AQE is GPS live traffic: at every highway checkpoint (Shuffle barrier), Spark checks exact car counts, switches onto an empty express lane (Broadcast Join), bundles half-empty trucks together (Coalesce), and splits overloaded trucks (Skew Join)!',
    mentalModel:
      'Static Catalyst guesses blindly from file metadata before filters run. AQE splits execution at `ShuffleQueryStage` barriers, inspects ACTUAL materialized `MapOutputStatistics` on the Driver, and dynamically re-optimizes the remaining DAG before launching the next stage!',
    scaleImpact:
      'AQE eliminates manual `shuffle.partitions` guesswork, upgrades SortMergeJoin to BroadcastHashJoin after selective filters, and splits skewed join partitions automatically.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Why Static Guessing Fails & What Spark 3.2+ Fixes Automatically',
        level: 'zero',
        badge: 'Auto-Tuning Engine',
        summary:
          'Suppose Table B is 50 GB on disk, so Spark initially thinks it’s too huge to broadcast. After `WHERE status = "FRAUD"`, only 3 MB survives!',
        bullets: [
          {
            label: 'Spark Watches Real Intermediate Sizes',
            detail:
              'Enabled by default in Spark 3.2+, AQE measures the exact size of intermediate data after filters and dynamically adapts the rest of your query.',
          },
          {
            label: 'Three Automatic Superpowers',
            detail:
              '1) Shrinks 200 mostly-empty partitions into fewer healthy tasks. 2) Upgrades slow Sort-Merge Joins into fast Broadcast Joins. 3) Splits huge skewed join partitions automatically.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Configuring Initial Partitions Right for AQE',
        level: 'practitioner',
        badge: 'Best Practices',
        summary:
          'AQE partition coalescing can only merge small partitions DOWN—it relies on starting wide enough so non-skewed partitions aren’t too huge.',
        bullets: [
          {
            label: 'Start High (`shuffle.partitions = 1000–2000`), Let AQE Shrink!',
            detail:
              'Because AQE merges sparse partitions down to ~`advisoryPartitionSizeInBytes` (64–128 MB) with zero extra shuffle, setting a generous initial `shuffle.partitions` avoids oversized tasks on heavy stages while keeping light stages super fast!',
          },
          {
            label: 'Verify With `isFinalPlan=true` Post-Run',
            detail:
              'Calling `df.explain()` BEFORE running an Action shows `isFinalPlan=false` (initial guess). Check Spark UI SQL tab post-run to see `isFinalPlan=true` and `AQEShuffleRead`.',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `QueryStageExec` Barriers & `MapOutputStatistics`',
        level: 'internals',
        badge: 'Runtime Re-Planner',
        summary:
          'AQE wraps Shuffle and Broadcast boundaries inside `AdaptiveSparkPlanExec`, materializing leaf stages synchronously.',
        bullets: [
          {
            label: 'Coalesce (`AQEShuffleReadExec`)',
            detail:
              'Reads `bytesByPartitionId[]` from `MapOutputTracker` and merges contiguous partition slices (`partition 0..64`) into single reducer tasks—zero extra disk/network write!',
          },
          {
            label: 'Join Downgrade Rescue (`ShuffleQueryStage -> BroadcastQueryStage`)',
            detail:
              'When one side’s materialized post-filter shuffle output drops below `spark.sql.adaptive.autoBroadcastJoinThreshold`, AQE reads those already-shuffled bytes into a `BroadcastQueryStage` and upgrades SMJ → BHJ!',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'Notice `AdaptiveSparkPlan isFinalPlan=true`',
          body: 'Before execution, `explain()` shows `isFinalPlan=false`. Only AFTER execution completes does Spark emit `isFinalPlan=true` showing the actual dynamic plan used!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): AQE Skew Split Limitations & Custom Rules',
        level: 'principal',
        badge: 'AQE Edge Cases',
        summary:
          'AQE is magic—until you hit the specific edge cases where AQE Skew Join CANNOT trigger.',
        bullets: [
          {
            label: 'When AQE Skew Join Does NOT Help',
            detail:
              '1) **Skewed `groupBy()` Aggregations** (AQE skew optimization currently handles **Joins**, NOT skewed `HashAggregate`—manual 2-phase salting is still mandatory for hot `groupBy` keys!). 2) Outer Join skew on the non-splittable preserved/outer side in specific join types, or when `REPARTITION` hints explicitly lock partitions (`coalescePartitions` skips user-requested `repartition(N)` unless `forceApply=true`).',
          },
          {
            label: 'Broadcast Overhead vs Shuffle Reuse',
            detail:
              'If AQE converts a `ShuffleQueryStage` into `BroadcastHashJoin`, the opposing side ALREADY wrote shuffle files—AQE adds a `LocalShuffleReader` (`AQEShuffleRead` local) so tasks read their local/coalesced chunks cleanly without re-shuffling!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Configuring AQE Properly for Modern PySpark 3.2+ / 4.0',
      subtitle: 'Setting initial high shuffle partitions so AQE scales DOWN cleanly without OOM',
      badCode: {
        label: 'Anti-Pattern: Too-Small Initial Shuffle Partitions (AQE Cannot Split Non-Skew Up)',
        code: `# If initial shuffle.partitions is too LOW (e.g. 50 on 1 TB),
# AQE coalescing CANNOT split partitions up!
spark.conf.set("spark.sql.shuffle.partitions", "50")
spark.conf.set("spark.sql.adaptive.coalescePartitions.enabled", "true")`,
        whySlow:
          'AQE coalescing only merges small partitions downward; starting with too few partitions leaves huge 20 GB tasks on non-join shuffles.',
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
        impact: 'Target byte size per post-coalesce reducer partition and split size for skewed join chunks.',
      },
      {
        key: 'spark.sql.adaptive.autoBroadcastJoinThreshold',
        defaultVal: 'falls back to spark.sql.autoBroadcastJoinThreshold (10m)',
        recommended: '20m–64m',
        impact: 'Runtime threshold for upgrading an already-shuffled ShuffleQueryStage into a BroadcastHashJoin.',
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
    number: 15,
    trackId: 'memory-correctness',
    simulatorId: 'memory-spill',
    title: 'Unified Memory Management, Eviction & Disk Spill Internals',
    shortTitle: 'Memory & Disk Spill',
    tagline:
      'Inside the Executor JVM Heap: Reserved 300MB, User 40%, Unified 60% (Execution vs Storage), and why Execution steals from Storage.',
    difficulty: 'Principal / 40-Yr Master',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 17,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      'Think of Executor RAM as a shared warehouse with two tenants: Storage (cached data sitting on shelves) and Execution (active sorting forklifts). If forklifts run out of space, they can kick non-essential boxes off Storage shelves back to the parking lot—but boxes CANNOT evict running forklifts. If even that isn’t enough, forklifts stack crates outside on SSD (Spill)!',
    mentalModel:
      'Inside `spark.executor.memory`, Spark reserves 300 MB for engine internals, allocates 40% of the remainder to User Memory (UDFs/custom structures), and puts 60% into a **Unified Memory Pool** shared dynamically by Storage and Execution. Execution can evict Storage down to `storageFraction`, while Storage CANNOT evict active Execution!',
    scaleImpact:
      'Knowing exact memory boundaries prevents `Spill` slowdowns (10x slower due to disk serialization) and differentiates JVM Heap OOM from Container Overhead OOMKill (137).',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): Why Spark Jobs Slow Down (Spill) vs Crash (OOM)',
        level: 'zero',
        badge: 'Memory Basics',
        summary:
          'When an Executor processes a giant sort or join that doesn’t fit in RAM, Spark tries to save the job by temporarily writing sorted chunks to local SSD ("Spill") instead of crashing.',
        bullets: [
          {
            label: 'Spill = Slow, OOM = Crash',
            detail:
              'If Spark UI shows `Spill (Disk) > 0`, your job stayed alive by hitting local disk, but ran 5x–15x slower! Adding more partitions (`shuffle.partitions`) or more RAM per core eliminates Spill.',
          },
          {
            label: 'Why Blind `.cache()` Triggers Spill',
            detail:
              'Caching huge tables fills up RAM that joins and shuffles desperately need.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Exact Byte Math of `spark.executor.memory`',
        level: 'practitioner',
        badge: 'Heap Breakdown',
        summary:
          'Given `spark.executor.memory = 10 GB` (10,240 MB) with `fraction = 0.6` and `storageFraction = 0.5`:',
        bullets: [
          {
            label: '1) Reserved = 300 MB (Hardcoded)',
            detail: 'Usable JVM Heap = `10,240 - 300 = 9,940 MB`.',
          },
          {
            label: '2) User Memory = 40% (`3,976 MB`)',
            detail:
              'Holds UDF allocations, custom Scala/Java objects, RDD metadata. Spark CANNOT manage or spill User Memory—overflowing it throws immediate `OutOfMemoryError`!',
          },
          {
            label: '3) Unified Memory = 60% (`5,964 MB`)',
            detail:
              'Softly split 50/50 (~`2,982 MB` Storage floor / ~`2,982 MB` Execution baseline). Both pools borrow free space dynamically!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): Asymmetric Eviction & `TaskMemoryManager` Quotas',
        level: 'internals',
        badge: 'Eviction Rules',
        summary:
          'Unified Memory protects active Computation above cached Data.',
        bullets: [
          {
            label: 'Execution Evicts Storage Down to `storageFraction`',
            detail:
              'If `.cache()` borrowed 80% of Unified Memory and a `SortMergeJoin` starts: Execution evicts Storage blocks (to disk if `MEMORY_AND_DISK`, or deletes if `MEMORY_ONLY`) until Storage drops back to `storageFraction` (50%). Storage can NEVER evict active Execution!',
          },
          {
            label: 'Per-Task Execution Fair Share (`1/(2C)` to `1/C`)',
            detail:
              'Inside an Executor with `C` active tasks, `ExecutionMemoryPool` guarantees every running task gets at least `1/(2C)` and at most `1/C` of Execution memory. When a task’s `UnsafeExternalSorter` exceeds its quota, it spills!',
          },
        ],
        callout: {
          type: 'performance',
          title: 'Two Kinds of Spill in Spark UI',
          body: '`Spill (Memory)` = size of deserialized structures BEFORE spilling. `Spill (Disk)` = compressed serialized bytes actually written to SSD. Zero spill = optimal memory-to-partition sizing!',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Tungsten `MemoryPage` Allocation & Off-Heap Tuning',
        level: 'principal',
        badge: 'Allocator Physics',
        summary:
          '`TaskMemoryManager` allocates 1 MB–64 MB contiguous memory pages (`pageSizeBytes`) using either On-Heap `long[]` arrays or Off-Heap `Unsafe.allocateMemory`.',
        bullets: [
          {
            label: 'Page-Table Addressing (`[13-bit page# | 51-bit offset]`)',
            detail:
              'Tungsten encodes every record pointer in 64 bits: top 13 bits identify the `MemoryBlock` page (up to 8,192 pages per task!), bottom 51 bits store byte offset inside that page—avoiding Java object references completely!',
          },
          {
            label: 'Why `spark.buffer.pageSize` Matters on Wide Rows',
            detail:
              'Default page size scales with executor memory (`1m–64m`). If a single giant `UnsafeRow` (e.g., 50 MB array column) exceeds `pageSize`, `TaskMemoryManager` allocates an oversized unpooled page, risking sudden heap fragmentation or OOM.',
          },
        ],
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
        impact: 'Fraction of (Heap - 300MB) assigned to Unified Spark Memory (Storage + Execution).',
      },
      {
        key: 'spark.memory.storageFraction',
        defaultVal: '0.5',
        recommended: '0.3–0.5 (lower if workload does heavy Joins without caching)',
        impact: 'Minimum Storage share protected from Execution eviction.',
      },
      {
        key: 'spark.memory.offHeap.enabled / size',
        defaultVal: 'false / 0',
        recommended: 'true + explicit size (deduct from memoryOverhead/container budget)',
        impact: 'Moves Tungsten execution & storage pages outside JVM heap, bypassing Garbage Collection pauses.',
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
    number: 16,
    trackId: 'memory-correctness',
    simulatorId: 'caching-checkpoint',
    title: 'Caching, persist(), Storage Levels & checkpoint() Lineage Cuts',
    shortTitle: 'Cache vs Checkpoint',
    tagline:
      'MEMORY_AND_DISK_DESER vs MEMORY_ONLY_SER, why cache() is lazy, and when iterative DAGs require checkpoint().',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 14,
    sparkVersions: 'Spark 2.x – 4.0',
    zeroAnalogy:
      '`cache()` is keeping a sticky note on your desk while still remembering the whole 50-step recipe in case your desk clears. `checkpoint()` is writing the finished dish cleanly into a permanent freezer box and throwing away the 50-page recipe completely!',
    mentalModel:
      '`cache()` / `persist()` stores materialized partitions in `BlockManager` **while keeping the full Lineage DAG** (so lost blocks can be recomputed). `checkpoint()` writes data out to reliable distributed storage (S3/HDFS) and **severs the Lineage graph completely**, resetting DAG depth to 1.',
    scaleImpact:
      'Unnecessary `.cache()` blows up Storage memory and evicts Execution buffers; forgetting `checkpoint()` in iterative ML/Graph loops causes `StackOverflowError` in Catalyst/DAGScheduler!',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): When to Use `.cache()` (And When NOT To!)',
        level: 'zero',
        badge: 'Beginner Rule',
        summary:
          'Only call `.cache()` if you reuse the exact same computed DataFrame in **2 or more downstream Actions** (e.g., writing to Parquet AND counting metrics).',
        bullets: [
          {
            label: 'Single-Use `.cache()` Hurts Performance',
            detail:
              'If you call `df.cache(); df.write()`, you spend extra RAM and CPU compressing blocks into memory that nobody ever reads a second time!',
          },
          {
            label: 'Always `.unpersist()` When Done',
            detail:
              'Free cached RAM immediately once branching finishes so subsequent stages have full memory.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): DataFrame `cache()` Defaults & `StorageLevel` Choices',
        level: 'practitioner',
        badge: 'Storage Levels',
        summary:
          'Unlike RDDs (which default to `MEMORY_ONLY`), DataFrame `.cache()` defaults to `MEMORY_AND_DISK_DESER` (Spark 3.x)!',
        bullets: [
          {
            label: '`MEMORY_ONLY` vs `MEMORY_AND_DISK` (Default Safe Choice)',
            detail:
              '**`MEMORY_ONLY`** (default for RDDs) drops evicted partitions and recomputes them from lineage; **`MEMORY_AND_DISK`** (DataFrames use `MEMORY_AND_DISK_DESER` since Spark 3.x!) spills evicted blocks to local SSD to avoid recomputation.',
          },
          {
            label: 'Complete `StorageLevel` Matrix (`_SER`, `DISK_ONLY`, `OFF_HEAP`, `_2`)',
            detail:
              '**`MEMORY_ONLY_SER` / `MEMORY_AND_DISK_SER`** compress serialized objects 2x–5x tighter (extra CPU decode trade-off); **`DISK_ONLY`** caches solely on worker SSD; **`OFF_HEAP`** keeps blocks outside JVM GC in Tungsten; **`_2`** suffixes (`MEMORY_AND_DISK_2`) replicate partitions onto 2 nodes for instant worker-crash failover!',
          },
          {
            label: 'Arrow `toPandas()` Memory Warning (`arrow.pyspark.enabled`)',
            detail:
              'Never call `.toPandas()` on multi-GB DataFrames (collects 100% of rows into single Driver RAM just like `.collect()`). Only convert already-filtered/aggregated small results with `spark.sql.execution.arrow.pyspark.enabled=true` for zero-Pickle columnar conversion!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `InMemoryTableScan`, Lazy Partial Cache & `checkpoint()`',
        level: 'internals',
        badge: 'Lineage Truncation',
        summary:
          'Calling `df.cache()` does NOTHING until an action triggers computation—and `.show(1)` only caches 1 partition!',
        bullets: [
          {
            label: '`InMemoryRelation` Columnar Batch Compression',
            detail:
              'Spark compresses 10,000-row cached batches using Dictionary/RLE/Delta encoding automatically (`inMemoryColumnarStorage.compressed=true`) and even evaluates min/max stats skipping on cached RAM batches!',
          },
          {
            label: 'Metadata Checkpointing vs Data Checkpointing (`eager=True`)',
            detail:
              '**Metadata checkpointing** saves Streaming driver offsets/DAG metadata for Driver crash recovery. **Data checkpointing (`df.checkpoint(eager=True)`)** materializes huge iterative ML/Graph/loop DataFrames to `sc.setCheckpointDir(...)` and cuts Catalyst/lineage back to depth `1` so planning never throws `StackOverflowError`!',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `localCheckpoint()` Risk & `DiskStore` BlockManager',
        level: 'principal',
        badge: 'Fault-Tolerance Trade-Off',
        summary:
          'Choosing `checkpoint()` vs `localCheckpoint()` vs writing intermediate Parquet explicitly.',
        bullets: [
          {
            label: '`localCheckpoint()` Fast Path Hazard',
            detail:
              '`localCheckpoint()` writes to Executor local `BlockManager` disk (skipping slow S3 commits) while STILL cutting lineage! Warning: if an Executor crashes later, Spark CANNOT recompute that partition because lineage was truncated—failing the Job!',
          },
          {
            label: 'Explicit Intermediate Parquet/Delta Write Pattern',
            detail:
              'In enterprise ETL pipelines with Spark Connect (where `sc.setCheckpointDir` doesn’t exist), writing an intermediate staging Parquet/Delta table and re-reading it gives BOTH `checkpoint()` lineage truncation AND zero RAM pressure!',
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
        impact: 'Compresses cached DataFrame columns using RLE/Dictionary/Delta encoding inside `InMemoryRelation`.',
      },
      {
        key: 'spark.sql.inMemoryColumnarStorage.batchSize',
        defaultVal: '10000',
        recommended: '10000 (lower for ultra-wide 500+ column tables)',
        impact: 'Number of rows packed per compressed columnar cached batch.',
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
  {
    id: 'null-logic',
    number: 17,
    trackId: 'memory-correctness',
    simulatorId: 'null-logic',
    title: 'Correctness Mastery: 3-Valued NULL Logic, Schema Evolution & Decimal Precision',
    shortTitle: 'NULLs, Schemas & Decimal',
    tagline:
      'Why `NULL != "JP"` evaluates to UNKNOWN (dropping rows silently), the `NOT IN (NULL)` 0-row catastrophe, and silent Decimal truncation.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 2.x – 4.0 (ANSI Mode)',
    zeroAnalogy:
      'In SQL, `NULL` does NOT mean zero or empty—it means "I have no idea what’s inside this sealed envelope." Asking "Is the unknown number inside Envelope A equal to the unknown number inside Envelope B?" doesn’t say YES or NO—it says UNKNOWN, which `.filter()` drops!',
    mentalModel:
      'Spark SQL follows **Three-Valued Logic** (`TRUE`, `FALSE`, `UNKNOWN/NULL`). `.filter()` keeps ONLY `TRUE`—dropping both `FALSE` AND `UNKNOWN`! Meanwhile, non-ANSI arithmetic overflows silently unless `spark.sql.ansi.enabled=true` (default in Spark 4.0!), and multiplying wide `Decimal(38, 18)` columns truncates scale unless carefully managed.',
    scaleImpact:
      'Subtle `NULL` join/filter bugs and `DecimalType` rounding silently corrupt billions of dollars of financial metrics without ever throwing an exception!',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): `NULL` Comparisons, `isNull()` & `coalesce()`',
        level: 'zero',
        badge: 'SQL Safety Basics',
        summary:
          'Writing `df.filter(F.col("country") != "US")` silently deletes every row where `country` is `NULL`!',
        bullets: [
          {
            label: '`NULL == NULL` Is `NULL` (Not True!)',
            detail:
              'Never write `F.col("x") == None`. Always use `.isNull()`, `.isNotNull()`, `F.coalesce(col, fallback)`, or null-safe equality `F.col("a").eqNullSafe(F.col("b"))` (`<=>` in SQL)!',
          },
          {
            label: 'Inner Join Drops `NULL` Keys Automatically',
            detail:
              'If both `orders` and `users` have `user_id = NULL`, an Inner Join will NOT match them (`NULL = NULL` is UNKNOWN)—use `eqNullSafe` only when you truly intend to match NULLs!',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): The Deadly `NOT IN (subquery)` Trap & `NaN` vs `NULL`',
        level: 'practitioner',
        badge: 'Silent Data-Loss Traps',
        summary:
          'Even senior engineers fall victim to `NOT IN` when a single `NULL` sneaks into the subquery list!',
        bullets: [
          {
            label: '`WHERE id NOT IN (1, 2, NULL)` Returns ZERO Rows!',
            detail:
              'Because `5 NOT IN (1, 2, NULL)` expands to `5 != 1 AND 5 != 2 AND 5 != NULL` → `TRUE AND TRUE AND UNKNOWN` → `UNKNOWN`! Filter out NULLs or ALWAYS prefer `LEFT ANTI` join (`df.join(bad_ids, "id", "left_anti")`) or `NOT EXISTS`!',
          },
          {
            label: 'IEEE `NaN` != `NULL` in Floating Point!',
            detail:
              '`float("nan")` in Spark `DoubleType` is NOT SQL `NULL`! `isNull()` returns FALSE on `NaN`, and `Double.NaN == Double.NaN` evaluates TRUE in Spark sort/groupBy! Use `F.isnan()` + `F.nanvl()` when cleaning scientific/ML floats.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'ANSI Mode Default Flip in Spark 4.0!',
          body: 'In Spark 3.x (`spark.sql.ansi.enabled=false`), casting `"abc"` to Int silently turns into `NULL` and integer overflow wraps silently! In Spark 4.0, ANSI mode defaults to `true`—throwing `SparkNumberFormatException` / `ArithmeticException` immediately unless you explicitly use `try_cast()` / `try_divide()`!',
        },
      },
      {
        title: 'Level 2 (Internals): Schema Evolution (`mergeSchema`) & Column Resolution Modes',
        level: 'internals',
        badge: 'Schema Drift',
        summary:
          'Parquet lakes evolve over time (`col_new` added in December, missing in November; `int` promoted to `bigint`).',
        bullets: [
          {
            label: '`unionByName(..., allowMissingColumns=True)` vs Positional `union()`',
            detail:
              'Positional `df1.union(df2)` blindly glues Column #2 of `df1` onto Column #2 of `df2` even if names are reversed! Always use `unionByName(..., allowMissingColumns=True)`.',
          },
          {
            label: '`spark.sql.parquet.mergeSchema` Driver Cost',
            detail:
              'Enabling `mergeSchema=true` forces the Driver to read Parquet footers from ALL files to compute a unified schema—slow on 100,000 files! Prefer explicit schema or Delta/Iceberg centralized transaction metadata.',
          },
        ],
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): `Decimal(38, 18)` Precision Overflow & `Broadcast` Join Null Skew',
        level: 'principal',
        badge: 'Financial Precision',
        summary:
          'When multiplying two `Decimal(38, 10)` columns, Spark calculates required precision `p1 + p2 + 1 = 77 > 38` max precision!',
        bullets: [
          {
            label: 'Silent `Decimal` Scale Truncation → `NULL`!',
            detail:
              'When `Decimal` intermediate precision exceeds 38 digits (`spark.sql.decimalOperations.allowPrecisionLoss = true` default), Spark shrinks decimal scale down toward `min(6, scale)`—rounding money values or returning `NULL` on overflow without warning in non-ANSI mode!',
          },
          {
            label: '`Broadcast` Join `HashedRelation` vs Null-Key Partition Skew',
            detail:
              'On `SortMergeJoin`, 50 million `NULL` keys ALL hash to Partition #0 (`hash(NULL) == 42`), causing huge single-task skew—even though Inner Join will immediately throw them away! Filter `.isNotNull()` on inner-join keys BEFORE joining, or Spark’s `NullAwareAntiJoin` handles anti-joins!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Writing Bulletproof Null-Safe, ANSI-Safe & Skew-Safe Spark Logic',
      subtitle: 'Replacing `NOT IN` traps, unsafe casts, and unpruned NULL join keys',
      badCode: {
        label: 'Anti-Pattern: NOT IN Subquery + != Filter Drops NULLs + Positional Union',
        code: `# 1) If blocked_users contains ANY NULL, returns 0 rows!
res = users.filter(~F.col("id").isin(blocked_list))  # or SQL NOT IN (subquery)

# 2) Silently drops every row where country is NULL!
non_us = users.filter(F.col("country") != "US")

# 3) Positional union silently scrambles columns if schemas drift!
combined = df_nov.union(df_dec)`,
        whySlow:
          'Three-valued logic silently drops `NULL` rows in `!=` and collapses `NOT IN` to empty output; positional `union` corrupts shifted columns.',
      },
      goodCode: {
        label: 'Production Pattern: left_anti Join + eqNullSafe + unionByName + try_cast',
        code: `from pyspark.sql import functions as F

# 1) Immune to NULLs in blocked_df (uses NullAwareAntiJoin / left_anti!):
res = users.join(blocked_df, on="id", how="left_anti")

# 2) Keeps NULL countries safely via eqNullSafe (<=>) or explicit coalesce:
non_us = users.filter(~F.col("country").eqNullSafe("US"))

# 3) Safe against missing/reordered columns + Spark 4.0 ANSI safe cast:
combined = df_nov.unionByName(df_dec, allowMissingColumns=True).withColumn(
    "amount", F.try_cast(F.col("raw_amount"), "decimal(18, 4)")
)`,
        whyFast:
          'Null-safe operators preserve exact business intent, `left_anti` handles NULL lists properly, and `try_cast` avoids ANSI runtime crashes on dirty strings.',
      },
    },
    physicalPlan: {
      queryContext: 'BroadcastHashJoin (LeftAnti) + Explicit IsNotNull Pruning',
      lines: [
        {
          indent: 0,
          operator: '*(2) BroadcastHashJoin [id#1L], [id#9L], LeftAnti, BuildRight, false',
          annotation: 'LeftAnti safely handles NULLs in blocked_df (unlike naive NOT IN)',
          highlight: 'broadcast',
        },
        {
          indent: 1,
          operator: ':- *(2) Filter NOT (country#2 <=> US)',
          annotation: 'Null-safe equality (<=>) retains rows where country IS NULL!',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- FileScan parquet [id#1L,country#2]',
          annotation: 'Reads partitioned user data cleanly',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.ansi.enabled',
        defaultVal: 'false (Spark 3.x) / true (Spark 4.0)',
        recommended: 'true (pair with try_cast / try_divide on dirty inputs)',
        impact: 'Catches numeric overflows, divide-by-zero, and malformed casts instead of silently turning them into NULL.',
      },
      {
        key: 'spark.sql.decimalOperations.allowPrecisionLoss',
        defaultVal: 'true',
        recommended: 'Monitor Decimal(38, s) outputs carefully; cast intermediate types cleanly',
        impact: 'Determines whether overflowing Decimal arithmetic rounds scale or returns NULL on overflow.',
      },
    ],
    quiz: [
      {
        id: 'q15-1',
        scenario:
          'You run `SELECT * FROM orders WHERE cust_id NOT IN (SELECT cust_id FROM banned)` where `banned` has `[101, 204, NULL]`. `orders` has 1,000,000 rows with `cust_id = 555`. How many rows are returned?',
        options: [
          '999,998 rows',
          '0 rows — because `555 != NULL` evaluates to UNKNOWN, making the entire AND chain UNKNOWN!',
          '1,000,000 rows',
          'Throws AnalysisException',
        ],
        correctIndex: 1,
        explanation:
          '`NOT IN (a, b, NULL)` expands to `x != a AND x != b AND x != NULL`. Since `x != NULL` is UNKNOWN, `TRUE AND UNKNOWN` is always UNKNOWN—so zero rows pass the filter! Always use `LEFT ANTI JOIN` or `NOT EXISTS`.',
      },
      {
        id: 'q15-2',
        scenario:
          'A financial calculation multiplies two `Decimal(38, 18)` columns and stores the result in a Parquet table. Why might the output show `NULL` or suddenly lose decimal digits in Spark?',
        options: [
          'Parquet does not support decimals',
          'Multiplying two Decimal(38, 18) requires 77 precision digits (> Spark’s 38 max), triggering `allowPrecisionLoss` scale truncation or overflow to NULL',
          'Decimal runs inside Python workers',
          'Catalyst converts Decimal to Boolean',
        ],
        correctIndex: 1,
        explanation:
          'Spark caps `DecimalType` precision at 38 digits. Multiplying wide `Decimal(38, 18)` columns forces scale reduction or overflow (`NULL` in non-ANSI mode, exception in ANSI mode).',
      },
    ],
  },
  {
    id: 'arrow-udf',
    number: 18,
    trackId: 'vectorization-lakehouse',
    simulatorId: 'arrow-udf',
    title: 'PySpark UDFs vs Pandas Arrow UDFs & Python UDTFs (Spark 3.5/4.0)',
    shortTitle: 'UDFs, Arrow & UDTFs',
    tagline:
      'The Pickle row-serialization tax vs Apache Arrow zero-copy columnar batches vs pure Catalyst JVM execution and modern Python UDTFs.',
    difficulty: 'Deep Internals',
    experienceBand: 'Level 0 → Year 40',
    readMinutes: 15,
    sparkVersions: 'Spark 3.0 – 4.0',
    zeroAnalogy:
      'Sending rows to a standard Python `@udf` is like mailing 10,000 individual letters one envelope at a time across town. Apache Arrow `@pandas_udf` packs all 10,000 items neatly into one pallet and ships it in a single truck—while built-in Spark SQL never leaves the building at all!',
    mentalModel:
      'Three execution tiers exist in PySpark: (1) **Built-in SQL functions** run 100% inside JVM Tungsten CodeGen (fastest); (2) **Pandas UDFs (`@pandas_udf`)** transfer batches of 10,000 rows in Apache Arrow columnar format to Python for C-speed NumPy/Pandas vector math (10x–50x faster than Pickle); (3) **Standard `@udf`** pickles one row at a time over a socket (slowest).',
    scaleImpact:
      'Replacing a standard Python `@udf` with native `F.*` functions or an Arrow `@pandas_udf` routinely drops execution time from 30 minutes to 30 seconds.',
    deepSections: [
      {
        title: 'Level 0 (From Scratch): The Golden Escalation Ladder of PySpark Functions',
        level: 'zero',
        badge: 'Beginner Rule #1',
        summary:
          'Before writing any Python function for Spark data, climb this strict priority ladder:',
        bullets: [
          {
            label: '1st Choice: Built-In `pyspark.sql.functions` (`F.*`)',
            detail:
              'Regex, JSON parsing, dates, arrays, math, `F.when()`—runs 100% natively in Java/C-speed with zero Python overhead.',
          },
          {
            label: '2nd Choice: Arrow `@pandas_udf` / `mapInArrow()` / `applyInPandas()`',
            detail:
              'When you genuinely need SciPy, scikit-learn, PyTorch, or custom Python libraries—process whole vectorized columns at once!',
          },
          {
            label: 'Last Resort: Standard `@udf` (Avoid at Scale)',
            detail:
              'Only acceptable on tiny datasets (<100K rows) where simplicity beats performance.',
          },
        ],
      },
      {
        title: 'Level 1 (Practitioner): Type-Hinted `@pandas_udf` & Spark 3.5/4.0 Python UDTFs',
        level: 'practitioner',
        badge: 'Modern PySpark APIs',
        summary:
          'Spark 3+ standardized clean Python type hints on Pandas UDFs, and Spark 3.5/4.0 introduced Python User-Defined Table Functions (`@udtf`)!',
        bullets: [
          {
            label: 'Grouped Map (`df.groupBy("store").applyInPandas(...)`)',
            detail:
              'Passes an entire group as a `pandas.DataFrame` to your Python function—ideal for training 10,000 independent time-series/Prophet/XGBoost models in parallel across the cluster!',
          },
          {
            label: 'Python UDTFs (`@udtf` — Spark 3.5+ / Arrow UDTF Spark 4.0)',
            detail:
              'Write Python table-generating functions yielding 0, 1, or N output rows cleanly in SQL (`SELECT * FROM my_udtf(...)`) or `lateral` joins!',
          },
        ],
      },
      {
        title: 'Level 2 (Internals): `BatchEvalPython` (Pickle) vs `ArrowEvalPython` (Zero-Copy IPC)',
        level: 'internals',
        badge: 'JVM-Python Wire',
        summary:
          'Apache Arrow uses a standardized columnar memory layout shared seamlessly by JVM Netty buffers and C++ NumPy arrays.',
        bullets: [
          {
            label: 'Standard `@udf` (`BatchEvalPython`)',
            detail:
              'Unpacks `UnsafeRow` -> JVM Objects -> Pickle bytes -> Unix Socket -> `pyspark.daemon` -> unpickles 1 row -> Python eval -> pickles back!',
          },
          {
            label: 'Arrow `@pandas_udf` (`ArrowEvalPython`)',
            detail:
              'Accumulates `maxRecordsPerBatch` (10,000 rows) into Arrow columnar vectors, streams one batch header + contiguous byte buffers over IPC, maps straight into `pandas.Series` with zero per-row Python loop!',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Memory Overhead Warning with Arrow!',
          body: 'High-cardinality string columns or large `maxRecordsPerBatch` inside Arrow batches + Pandas copies allocate native C/Python RAM OUTSIDE the JVM heap! Increase `spark.executor.memoryOverhead` when running heavy Pandas UDFs or `applyInPandas`.',
        },
      },
      {
        title: 'Level 3 (Principal / 40-Yr Systems): Arrow 2GB Buffer Limits, `mapInArrow` & Native `useArrow`',
        level: 'principal',
        badge: 'Zero-Copy Physics',
        summary:
          'Even Arrow has subtle limits at multi-terabyte scale when columns hold large nested arrays or giant strings.',
        bullets: [
          {
            label: 'Zero-Conversion `df.mapInArrow()` (Spark 3.3+)',
            detail:
              'Bypasses Pandas DataFrame object creation overhead altogether—handing your Python code raw `pyarrow.RecordBatch` iterators for DuckDB/Polars/PyTorch zero-copy pipelines!',
          },
          {
            label: 'Arrow-Optimized Python UDFs (`useArrow=True` in Spark 3.5+)',
            detail:
              'Allows even scalar Python `@udf(..., useArrow=True)` to ride Arrow IPC batches instead of Pickle, cutting serialization overhead dramatically while keeping scalar Python syntax!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Escalation Ladder: Built-In SQL > Arrow Pandas UDF > Standard UDF',
      subtitle: 'Always climb from left to right; only reach for Python when native SQL cannot express it',
      badCode: {
        label: 'Anti-Pattern: Row-by-Row Python @udf',
        code: `from pyspark.sql.functions import udf

@udf("double")
def z_score_row(val, mean, std):
    # Serializes EVERY SINGLE ROW via Pickle over socket!
    return (val - mean) / std if std else 0.0

df.withColumn("z", z_score_row("val", "mean", "std"))`,
        whySlow:
          'Incurs full Pickle serialization overhead and Python interpreter dispatch for every single row.',
      },
      goodCode: {
        label: 'Production Pattern: Native Built-in OR Vectorized Arrow @pandas_udf',
        code: `import pandas as pd
import numpy as np
from pyspark.sql import functions as F
from pyspark.sql.functions import pandas_udf

# Option A (Fastest — 100% JVM): Native Catalyst SQL expressions
df_native = df.withColumn("z", F.when(F.col("std") != 0, (F.col("val") - F.col("mean")) / F.col("std")).otherwise(0.0))

# Option B (When needing SciPy / ML / NumPy): Arrow Vectorized Pandas UDF
spark.conf.set("spark.sql.execution.arrow.pyspark.enabled", "true")
spark.conf.set("spark.sql.execution.arrow.maxRecordsPerBatch", "10000")

@pandas_udf("double")
def log_zscore_vec(val: pd.Series, mean: pd.Series, std: pd.Series) -> pd.Series:
    safe_std = std.replace(0, np.nan)
    return np.log1p(((val - mean) / safe_std).abs()).fillna(0.0)`,
        whyFast:
          'Arrow batches 10,000 values per columnar transfer; NumPy computes vectorized math in C without Python per-row loops.',
      },
    },
    physicalPlan: {
      queryContext: 'ArrowEvalPython (Arrow Columnar Batches) vs BatchEvalPython (Pickle)',
      lines: [
        {
          indent: 0,
          operator: '*(2) Project [id#0L, pythonUDF0#12 AS log_z#8]',
          annotation: 'Resumes WholeStageCodegen *(2) after Arrow result joins back',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- ArrowEvalPython [log_zscore_vec(val#1, mean#2, std#3)#11], [pythonUDF0#12]',
          annotation: 'Batches 10,000 rows in Apache Arrow columnar IPC -> Python Pandas/NumPy',
          highlight: 'broadcast',
        },
        {
          indent: 2,
          operator: '+- *(1) FileScan parquet [id#0L,val#1,mean#2,std#3]',
          annotation: 'Reads directly into columnar batch prior to Arrow IPC',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.execution.arrow.pyspark.enabled',
        defaultVal: 'false (for toPandas/createDataFrame; Pandas UDF always uses Arrow)',
        recommended: 'true',
        impact: 'Enables Arrow acceleration for `df.toPandas()` and `spark.createDataFrame(pdf)` transfers.',
      },
      {
        key: 'spark.sql.execution.arrow.maxRecordsPerBatch',
        defaultVal: '10000',
        recommended: '10000 (lower to 1000–2000 for very wide rows or huge strings/arrays)',
        impact: 'Caps rows per Arrow batch; prevents single huge Arrow vector buffers from overflowing `memoryOverhead`.',
      },
    ],
    quiz: [
      {
        id: 'q11-1',
        scenario:
          'You convert a slow `@udf` to a `@pandas_udf`, yet inside your Pandas UDF you write `return pd.Series([math.sqrt(x) for x in s])`. What happened?',
        options: [
          'Catalyst refuses to compile it',
          'You eliminated Pickle serialization via Arrow batches, BUT forfeited vectorized C/NumPy performance by running a pure-Python list comprehension per element',
          'Arrow crashes on Python lists',
          'It automatically converts to Java bytecode',
        ],
        correctIndex: 1,
        explanation:
          'Arrow accelerates data transport across the JVM-Python boundary, but you only unlock full speed inside Python when you use vectorized Pandas/NumPy/C operations instead of Python `for` loops.',
      },
      {
        id: 'q11-2',
        scenario:
          'Which physical plan node confirms Spark is using Arrow vectorized batches instead of row-by-row Pickle serialization?',
        options: [
          'BatchEvalPython',
          'ArrowEvalPython',
          'WholeStageCodegen(Python)',
          'BroadcastExchange',
        ],
        correctIndex: 1,
        explanation:
          '`BatchEvalPython` indicates legacy row-by-row Pickle UDF execution, while `ArrowEvalPython` indicates columnar Apache Arrow batch execution.',
      },
    ],
  },
];
