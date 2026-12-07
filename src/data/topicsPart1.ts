import { Topic } from '../types/curriculum';

export const TOPICS_PART_1: Topic[] = [
  {
    id: 'cluster-anatomy',
    number: 1,
    trackId: 'core-architecture',
    simulatorId: 'cluster-anatomy',
    title: 'Cluster Anatomy: Driver, Executors, Slots & Py4J IPC',
    shortTitle: 'Cluster & Py4J IPC',
    tagline:
      'What physically runs inside the Driver JVM, Executor JVMs, and Python worker daemons when you call df.count().',
    difficulty: 'Foundational Deep',
    readMinutes: 14,
    sparkVersions: 'Spark 3.x / 4.0',
    mentalModel:
      'PySpark is NOT a pure-Python engine. Your Python driver script controls a JVM Driver over a local socket (Py4J). The JVM Driver distributes serialized bytecode and Spark SQL execution plans to Executor JVMs, which only spawn Python worker processes when non-JVM Python UDFs are needed.',
    scaleImpact:
      'Mis-sizing executor cores vs memory triggers massive GC pauses or idle CPU slots, while accidentally invoking Python UDFs forces every single row through socket serialization between JVM and Python.',
    deepSections: [
      {
        title: '1. The Two-Process Driver & Py4J Bridge',
        badge: 'Control Plane',
        summary:
          'When you execute SparkSession.builder.getOrCreate(), your Python process starts a child JVM via Py4J GatewayServer on localhost.',
        bullets: [
          {
            label: 'Python Driver Process',
            detail:
              'Holds your Python AST, variables, and PySpark wrapper objects (DataFrame, Column). Every method call like df.filter(...) sends a lightweight RPC command over the Py4J socket to construct an equivalent Java/Scala Dataset object inside the JVM.',
          },
          {
            label: 'JVM Driver (SparkContext + SparkSession)',
            detail:
              'The true brain of the cluster. Houses the Catalyst Optimizer, DAGScheduler, TaskSchedulerImpl, BlockManagerMaster, and RPC Endpoint (Netty). It NEVER processes bulk data unless you call collect() or toPandas().',
          },
          {
            label: 'Cluster Manager (YARN / Kubernetes / Standalone)',
            detail:
              'Purely a resource negotiator. Once containers/pods are granted and Executor JVMs register back with the Driver via CoarseGrainedSchedulerBackend, the Driver schedules tasks directly onto Executors without going through the Cluster Manager per task.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'Driver OOM Trap',
          body: 'Calling df.collect(), df.toPandas(), or broadcasting a 4 GB table forces all partition results over Netty into the single Driver JVM heap. Always inspect row counts or use .take(N) / .limit(N) before collecting.',
        },
      },
      {
        title: '2. Inside an Executor JVM: Cores = Task Slots & Memory Pools',
        badge: 'Compute Plane',
        summary:
          'An Executor is a dedicated long-lived JVM process launched on a worker node with fixed CPU cores and RAM.',
        bullets: [
          {
            label: 'Task Slots vs Threads',
            detail:
              'If --executor-cores 4 is configured, the Executor maintains a thread pool capable of running 4 concurrent tasks simultaneously—each operating on 1 data partition in parallel.',
          },
          {
            label: 'Optimal Cores-per-Executor Sweet Spot (4–5 cores)',
            detail:
              '1-core executors waste memory because broadcast variables and JVM overhead are duplicated per executor. 16+ core executors suffer HDFS/S3 client I/O contention and long Stop-The-World JVM Garbage Collection pauses. 4–5 cores per executor balances shared broadcast memory with clean I/O throughput.',
          },
          {
            label: 'Overhead Memory (spark.executor.memoryOverhead)',
            detail:
              'Container RAM = spark.executor.memory (JVM Heap) + memoryOverhead (max(384MB, 10% of heap)) + optional PySpark worker memory. Python processes live OUTSIDE the JVM heap inside container overhead!',
          },
        ],
      },
      {
        title: '3. Native Spark SQL vs Python Worker Forking',
        badge: 'Zero-Python Fast Path',
        summary:
          'Built-in PySpark DataFrame APIs (F.col, F.sum, F.regexp_extract) compile to JVM Catalyst trees—no Python workers execute on executors.',
        bullets: [
          {
            label: 'Pure JVM Path',
            detail:
              'Executors read Parquet/Delta directly into Tungsten off-heap memory and execute compiled Java bytecode. Zero Python overhead.',
          },
          {
            label: 'Python UDF / RDD Path',
            detail:
              'Each Executor spawns a long-lived pyspark.daemon which forks Python worker processes (1 per active task slot). Data must leave Tungsten off-heap -> JVM heap -> Pickle/Arrow buffer -> Unix pipe/socket -> Python worker -> back again!',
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
          'Massive JVM Garbage Collection pauses + HDFS/S3 I/O client lock contention on 32 concurrent threads',
          'Spark cannot run shuffle stages on single executors',
          'Python workers refuse to fork above 8 threads',
        ],
        correctIndex: 1,
        explanation:
          'Large JVM heaps (>32–48 GB) experience long Stop-The-World GC pauses and lose compressed Oops pointer optimization above ~32 GB, while 32 threads fighting over a single executor’s HDFS/S3 client and shuffle buffers cause severe contention.',
      },
      {
        id: 'q1-2',
        scenario:
          'Your Kubernetes Pod runs PySpark with Pandas UDFs and dies with Exit Code 137 (OOMKilled), even though Spark UI shows Executor JVM Heap usage at only 45%. Why?',
        options: [
          'Catalyst Optimizer ran out of AST stack depth',
          'Python workers and Arrow buffers reside outside the JVM heap inside container memoryOverhead',
          'The Driver JVM ran out of PermGen space',
          'broadcast variables are stored inside the Cluster Manager',
        ],
        correctIndex: 1,
        explanation:
          'Python worker processes and off-heap Arrow buffers consume native OS RAM inside the container, counted against spark.executor.memoryOverhead rather than the JVM heap (-Xmx).',
      },
    ],
  },
  {
    id: 'dag-lineage',
    number: 2,
    trackId: 'core-architecture',
    simulatorId: 'dag-lineage',
    title: 'Lazy Evaluation, Lineage & The DAG (Jobs → Stages → Tasks)',
    shortTitle: 'DAG, Stages & Lineage',
    tagline:
      'How Spark slices a logical query graph at Shuffle boundaries into Stages and Tasks, and recovers lost partitions.',
    difficulty: 'Foundational Deep',
    readMinutes: 15,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      'Transformations merely append immutable nodes to a recipe (Lineage DAG). Only an Action triggers the DAGScheduler to walk backwards from the output, cut the graph at every Shuffle boundary into Stages, and dispatch 1 Task per partition per Stage.',
    scaleImpact:
      'Understanding stage cuts lets you eliminate accidental extra jobs/shuffles and predict exact task parallelism (Total Tasks = Sum of partitions across all stages).',
    deepSections: [
      {
        title: '1. Lazy Evaluation: Why Deferring Execution Unlocks 100x Speed',
        badge: 'Execution Philosophy',
        summary:
          'Eager engines run filter(), then map(), then select() as separate passes over data. Spark records the entire transformation tree before reading a single byte.',
        bullets: [
          {
            label: 'Global Holistic Optimization',
            detail:
              'Because Spark waits until an Action (count, write, collect, show), Catalyst sees the final columns and predicates at the end of your pipeline and pushes them backward to the initial file scan.',
          },
          {
            label: 'Lineage-Based Fault Tolerance',
            detail:
              'Every RDD/Partition stores the deterministic parent dependencies and transform function needed to reconstruct it. No replication of intermediate datasets across nodes is required!',
          },
        ],
      },
      {
        title: '2. Narrow vs Wide Dependencies: The Stage Boundary Rule',
        badge: 'DAGScheduler Algorithm',
        summary:
          'DAGScheduler walks backwards from the final ResultStage. Whenever it encounters a ShuffleDependency (wide transformation), it cuts a new stage.',
        bullets: [
          {
            label: 'Narrow Dependency (Pipelined in 1 Stage)',
            detail:
              'Each child partition depends on at most 1 (or a known bounded subset of) parent partition(s): filter, withColumn, select, map, flatMap, union. All consecutive narrow transforms fuse into a SINGLE stage and execute in-memory on the same thread with zero disk or network I/O.',
          },
          {
            label: 'Wide Dependency (Forces Stage Cut)',
            detail:
              'Each child partition depends on rows scattered across ALL parent partitions: groupBy, join, repartition, distinct, orderBy. Parent tasks become a ShuffleMapStage writing sorted shuffle files to local disk; child tasks wait in the next stage to fetch across the network.',
          },
        ],
        callout: {
          type: 'invariant',
          title: 'The Stage-Task Law',
          body: '1 Action = 1+ Jobs (e.g. schema inference or range sampling can trigger extra hidden jobs!). Inside a Job: Number of Stages = 1 + Number of Shuffle Boundaries. Inside a Stage: Number of Tasks = Number of Output Partitions in that Stage.',
        },
      },
      {
        title: '3. How Spark Recovers From an Executor Crash Mid-Job',
        badge: 'Fault Tolerance',
        summary:
          'When an executor dies during Stage 1, Spark does NOT restart the whole application from scratch.',
        bullets: [
          {
            label: 'Shuffle Output Persistence',
            detail:
              'Completed ShuffleMapStage 0 wrote its shuffle files to local disks. If Stage 1 loses a task because Executor B crashed, only the lost Stage 1 task is rescheduled onto Executor C, which re-fetches from Stage 0 shuffle files.',
          },
          {
            label: 'Missing Shuffle Map Files (FetchFailedException)',
            detail:
              'If the crashed Executor B also hosted Stage 0 map outputs needed by Stage 1, Spark detects FetchFailedException, looks at the Lineage DAG, and automatically re-runs ONLY the missing Stage 0 partition tasks—not all 1,000 partitions!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Hidden Extra Jobs & Stage Boundary Inspection',
      subtitle: 'Watch how seemingly innocent API calls trigger extra Spark Jobs',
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
        recommended: 'true (only for non-idempotent-safe reads with hardware stragglers)',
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
    id: 'catalyst-optimizer',
    number: 3,
    trackId: 'engine-optimizer',
    simulatorId: 'catalyst-optimizer',
    title: 'Catalyst Optimizer: Unresolved AST to Physical Plan',
    shortTitle: 'Catalyst Optimizer',
    tagline:
      'Inside the 4-phase tree-rewriting engine that turns declarative PySpark into an optimized execution blueprint.',
    difficulty: 'Intermediate Internals',
    readMinutes: 16,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      'Whether you write Python DataFrame API or raw SQL, Catalyst builds the exact same immutable Scala TreeNode graph and applies functional pattern-matching rules across 4 phases: Analysis → Logical Optimization → Physical Planning → Code Generation.',
    scaleImpact:
      'Catalyst routinely shrinks network shuffles by 10x–100x via Predicate Pushdown and Column Pruning—and understanding when Catalyst CANNOT optimize (opaque UDFs, non-deterministic expressions) saves entire pipelines.',
    deepSections: [
      {
        title: '1. Phase 1 — Analysis (Unresolved → Analyzed Logical Plan)',
        badge: 'Catalog Binding',
        summary:
          'When you write df.filter(F.col("amount") > 100), Spark initially has no idea whether "amount" exists or if it is an integer, string, or invalid typo.',
        bullets: [
          {
            label: 'Unresolved Logical Plan',
            detail:
              'Every column reference is an UnresolvedAttribute("amount"), and table references are UnresolvedRelation. Errors are NOT thrown lazily during transformation chaining unless an attribute syntax fails.',
          },
          {
            label: 'Analyzer + SessionCatalog',
            detail:
              'Iteratively resolves relations against Hive Metastore / Unity Catalog / Parquet schema, binds column data types, checks type coercion rules (e.g., Int compared to Double), and throws AnalysisException if a column is missing or ambiguous.',
          },
        ],
      },
      {
        title: '2. Phase 2 — Logical Optimization (Rule-Based Tree Rewrites)',
        badge: 'Fixed-Point Rules',
        summary:
          'Catalyst applies batches of deterministic Scala pattern-matching rules repeatedly until the tree reaches a fixed point (no more rules fire).',
        bullets: [
          {
            label: 'Predicate Pushdown (PushDownPredicate)',
            detail:
              'Moves filter() nodes as close to the leaf FileScan as possible—even pushing filters BELOW Joins so only matching rows enter the expensive shuffle!',
          },
          {
            label: 'Projection / Column Pruning (ColumnPruning)',
            detail:
              'Drops unused columns at the root scan so Parquet only reads the 3 columns your query needs out of 200.',
          },
          {
            label: 'Constant Folding & Null Propagation',
            detail:
              'Evaluates expressions like 1000 * 60 * 60 once at compile time instead of per row. Eliminates dead branches (WHERE 1 = 0).',
          },
        ],
        callout: {
          type: 'warning',
          title: 'What Breaks Catalyst Pushdown?',
          body: 'Wrapping columns inside Python UDFs, non-deterministic functions (rand(), monotonically_increasing_id()), or casting a column inside a predicate (WHERE year(ts) = 2026 instead of ts >= "2026-01-01") can block pushdown to Parquet/partition metadata!',
        },
      },
      {
        title: '3. Phase 3 & 4 — Physical Planning, CBO & Janino CodeGen',
        badge: 'Cost & Execution',
        summary:
          'Logical operators ("Join") don’t specify HOW to execute. Catalyst’s SparkStrategies convert one logical plan into multiple candidate Physical Plans.',
        bullets: [
          {
            label: 'Strategy Selection & Cost-Based Optimizer (CBO)',
            detail:
              'Chooses between BroadcastHashJoinExec, SortMergeJoinExec, or ShuffledHashJoinExec using table size estimates (or exact column histograms if ANALYZE TABLE COMPUTE STATISTICS ran).',
          },
          {
            label: 'EnsureRequirements Rule',
            detail:
              'Automatically injects Shuffle (Exchange) and Sort operators wherever a physical operator demands a specific partitioning or sort order (e.g., SortMergeJoin requires both children sorted by join key!).',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Helping Catalyst Push Filters Through Joins & Scans',
      subtitle: 'Inspecting why column transforms in predicates block pushdown',
      badCode: {
        label: 'Anti-Pattern: Predicate Blocks Parquet / Partition Pushdown',
        code: `# Wrapping event_date in string substring/UDF prevents partition pruning
# and forces Spark to scan every Parquet file in the lake!
df_joined = orders.join(users, "user_id")
result = df_joined.filter(F.substring(F.col("event_date"), 1, 7) == "2026-12")`,
        whySlow:
          'Parquet min/max footer stats and Hive partition pruning understand raw column bounds (event_date >= "2026-12-01"), not arbitrary expression outputs like substring().',
      },
      goodCode: {
        label: 'Production Pattern: SARGable Range Predicate + Clean Column Lineage',
        code: `df_joined = orders.join(users, "user_id")

# Catalyst pushes this filter THROUGH the Join directly into FileScan!
result = df_joined.filter(
    (F.col("event_date") >= "2026-12-01") &
    (F.col("event_date") <= "2026-12-31")
)
result.explain("extended")  # Verify Parsed -> Analyzed -> Optimized -> Physical`,
        whyFast:
          'Catalyst pushes the range predicate past the Join into orders FileScan, skips 11 months of partitions, and shuffles 90%+ fewer rows.',
      },
    },
    physicalPlan: {
      queryContext: 'df.explain("extended") showing pushed filters & pruned columns',
      lines: [
        {
          indent: 0,
          operator: '*(3) Project [user_id#1, total#8]',
          annotation: 'ColumnPruning stripped 42 unused columns from both tables',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- *(3) SortMergeJoin [user_id#1], [user_id#20], Inner',
          annotation: 'Physical strategy selected after EnsureRequirements added Exchange+Sort',
          highlight: 'normal',
        },
        {
          indent: 2,
          operator: ':- *(1) Sort [user_id#1 ASC NULLS FIRST]',
          annotation: 'Sorts filtered orders inside Stage 1',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- Exchange hashpartitioning(user_id#1, 200)',
          annotation: 'Only rows passing the pushed filter cross the network!',
          highlight: 'shuffle',
        },
        {
          indent: 4,
          operator: '+- FileScan parquet [user_id#1,total#8] PushedFilters: [GreaterThanOrEqual(event_date,2026-12-01)]',
          annotation: 'Predicate pushed ALL THE WAY into Parquet row-group reader!',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.cbo.enabled',
        defaultVal: 'false',
        recommended: 'true (when metastore table stats are kept fresh)',
        impact:
          'Enables Cost-Based Optimizer to reorder multi-way joins and pick optimal join strategies using row counts and column NDV histograms.',
      },
      {
        key: 'spark.sql.optimizer.maxIterations',
        defaultVal: '100',
        recommended: '100 (increase only for huge auto-generated SQL)',
        impact:
          'Max fixed-point iterations Catalyst runs per rule batch before stopping.',
      },
      {
        key: 'spark.sql.codegen.wholeStage',
        defaultVal: 'true',
        recommended: 'true',
        impact:
          'Enables Phase 4 Whole-Stage Java CodeGen. Disabling drops performance 3x–10x.',
      },
    ],
    quiz: [
      {
        id: 'q3-1',
        scenario:
          'You write `orders.join(users, "id").filter(F.col("country") == "JP")` where `country` comes from `users`. What does Catalyst do during Phase 2?',
        options: [
          'Executes the full join first, then filters for JP afterward as written',
          'Pushes the country == "JP" filter BELOW the Join directly onto the users scan before shuffling',
          'Broadcasts orders to all executors automatically',
          'Converts the filter into a Python UDF',
        ],
        correctIndex: 1,
        explanation:
          'Catalyst’s PushDownPredicate rule identifies that `country` belongs exclusively to `users` and pushes the filter underneath the Join operator, reducing both shuffle volume and join work.',
      },
      {
        id: 'q3-2',
        scenario:
          'Which expression prevents Catalyst from optimizing away dead computations or pushing predicates down to Parquet file statistics?',
        options: [
          'F.col("price") * F.lit(1.1)',
          'F.col("created_at") >= F.lit("2026-01-01")',
          'A standard @udf wrapping Python logic inside .filter()',
          'F.coalesce(F.col("zip"), F.lit("00000"))',
        ],
        correctIndex: 2,
        explanation:
          'A standard Python @udf is an opaque black box (PythonUDF) to Catalyst: Catalyst cannot inspect its body for Constant Folding, Null Propagation, or Parquet PushedFilters.',
      },
    ],
  },
  {
    id: 'tungsten-codegen',
    number: 4,
    trackId: 'engine-optimizer',
    simulatorId: 'tungsten-codegen',
    title: 'Tungsten Engine: Off-Heap UnsafeRow & Whole-Stage CodeGen',
    shortTitle: 'Tungsten & CodeGen',
    tagline:
      'Why Spark bypassed JVM Objects and the Volcano Iterator model to hit C-like CPU cache and register speeds.',
    difficulty: 'Staff / Production',
    readMinutes: 17,
    sparkVersions: 'Spark 2.0 – 4.0',
    mentalModel:
      'Project Tungsten fixes the two biggest bottlenecks in big-data JVM computing: (1) Java objects waste 2–5x RAM on headers and choke GC, so Tungsten stores rows as raw contiguous byte arrays (`UnsafeRow`); (2) Volcano iterators bounce through virtual `next()` calls per row, so Whole-Stage CodeGen fuses operators into a single tight Java `while` loop compiled on the fly via Janino.',
    scaleImpact:
      'Whole-Stage CodeGen + UnsafeRow speeds up CPU-bound scans, filters, projections, and hash joins by 5x–15x while eliminating 90% of Garbage Collection pauses.',
    deepSections: [
      {
        title: '1. The JVM Object Tax vs Tungsten UnsafeRow Binary Layout',
        badge: 'Memory Efficiency',
        summary:
          'A 4-byte UTF-8 string `"abc"` stored as a standard `java.lang.String` consumes ~48 bytes in JVM Heap (Object header, hash, coder, char[] header, padding) and creates millions of objects for GC to trace.',
        bullets: [
          {
            label: 'Region 1: Null Bitset (8-byte words)',
            detail:
              '1 bit per column indicating NULL! Checking `isNullAt(col)` is a single bitwise CPU instruction instead of chasing pointer references.',
          },
          {
            label: 'Region 2: Fixed-Width Region (8 bytes per column)',
            detail:
              'Every column occupies an exact 8-byte slot (64-bit word aligned). Primitives (Int, Long, Double) live directly inline. Variable-length types (String, Binary, Array) pack `(offset << 32) | length` into their 8-byte slot!',
          },
          {
            label: 'Region 3: Variable-Length Data Region',
            detail:
              'Raw UTF-8 bytes or nested UnsafeRows appended contiguously at the tail. Result: zero Java objects allocated, zero GC overhead, and rows can be hashed or compared directly via raw memory bytes!',
          },
        ],
        callout: {
          type: 'performance',
          title: 'Cache-Aware Radix Sorting',
          body: 'When sorting rows for SortMergeJoin or Shuffle, Tungsten does NOT swap giant rows in RAM. It places an 8-byte `(recordPointer, 8-byte key prefix)` tuple per row into a tight cache-friendly array—sorting mostly inside CPU L1/L2 cache!',
        },
      },
      {
        title: '2. Volcano Iterator Model vs Whole-Stage Code Generation',
        badge: 'CPU Execution',
        summary:
          'Classic SQL engines implement every physical operator (`Filter`, `Project`, `HashAggregate`) as an iterator with a `next()` virtual method.',
        bullets: [
          {
            label: 'Why Volcano Wastes CPU Cycles',
            detail:
              'For 1 billion rows across 4 operators, the CPU executes 4 billion virtual function calls (`vtable` lookups), overflows instruction caches, and loads/stores intermediate tuples to RAM between operators.',
          },
          {
            label: 'Whole-Stage CodeGen (Notice the `*(1)` in Physical Plans!)',
            detail:
              'Spark inspects adjacent codegen-capable operators (FileScan -> Filter -> Project -> HashAggregate) and dynamically generates raw Java source code using Janino compiler (`BufferedRowIterator`), fusing them into ONE tight `while` loop where fields stay in CPU registers!',
          },
        ],
      },
      {
        title: '3. When Whole-Stage CodeGen Falls Back (And How to Spot It)',
        badge: 'Plan Diagnostics',
        summary:
          'Not every operator supports Whole-Stage CodeGen, and overly huge expressions (>64KB JVM bytecode limit) automatically fall back.',
        bullets: [
          {
            label: 'Spot the `*(id)` Prefix',
            detail:
              'In `df.explain()`, `*(1) Filter`, `*(1) Project` share stage ID `1`—they are compiled into ONE single Java function. Any operator WITHOUT an asterisk (like `Exchange` or `BatchEvalPython` or `ObjectHashAggregate`) breaks the fused codegen pipeline!',
          },
          {
            label: '64 KB JVM Method Limit (Huge `CASE WHEN` Chains)',
            detail:
              'Deeply nested `when().when()...` with 500 branches can exceed the 64KB JVM method bytecode limit (`spark.sql.codegen.maxFields` / `hugeMethodLimit`), causing Spark to emit a warning and fall back to slow interpreted Volcano evaluation.',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Keeping Operators Inside Fused Whole-Stage CodeGen',
      subtitle: 'Watch how a single UDF or unsupported expression fractures the `*(id)` pipeline',
      badCode: {
        label: 'Anti-Pattern: Giant 200-column map/UDF breaks CodeGen',
        code: `# Using RDD .map() or Python @udf destroys Tungsten UnsafeRow + CodeGen:
# Every UnsafeRow must be unpacked into JVM objects -> Pickled -> Python -> packed back!
rdd_res = df.rdd.map(lambda row: (row.id, row.val * 2)).toDF(["id", "doubled"])`,
        whySlow:
          'Converting DataFrame -> RDD forces full deserialization of Tungsten UnsafeRow binary bytes into slow Python/JVM objects, losing all Catalyst + CodeGen optimization.',
      },
      goodCode: {
        label: 'Production Pattern: Native Expressions or Spark Higher-Order Functions',
        code: `from pyspark.sql import functions as F

# Native Catalyst array transform & arithmetic stay 100% inside UnsafeRow + *(1) CodeGen!
res = df.select(
    F.col("id"),
    (F.col("val") * 2).alias("doubled"),
    F.transform("tags", lambda t: F.upper(t)).alias("upper_tags")
)
res.explain()`,
        whyFast:
          'F.transform and arithmetic compile directly into Janino Java loops operating on raw UnsafeRow memory offsets without allocating JVM heap objects.',
      },
    },
    physicalPlan: {
      queryContext: 'Inspecting *(1) WholeStageCodegen boundaries',
      lines: [
        {
          indent: 0,
          operator: '*(1) Project [id#0L, (val#1L * 2) AS doubled#5L]',
          annotation: 'Part of CodeGen ID *(1) — variables stay directly in CPU registers',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- *(1) Filter (isnotnull(val#1L) AND (val#1L > 0))',
          annotation: 'Fused inside the exact same Java while() loop as Project!',
          highlight: 'codegen',
        },
        {
          indent: 2,
          operator: '+- *(1) ColumnarToRow',
          annotation: 'Converts Parquet Vectorized ColumnarBatch into UnsafeRow bytes',
          highlight: 'codegen',
        },
        {
          indent: 3,
          operator: '+- FileScan parquet [id#0L,val#1L]',
          annotation: 'No asterisk: Parquet reader emits ColumnarBatch feeds to *(1)',
          highlight: 'scan',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.codegen.wholeStage',
        defaultVal: 'true',
        recommended: 'true',
        impact: 'Toggles Janino Whole-Stage CodeGen across physical operators.',
      },
      {
        key: 'spark.sql.codegen.maxFields',
        defaultVal: '100',
        recommended: '100–200 (careful on wide tables)',
        impact:
          'If a schema has more fields than maxFields, WholeStageCodeGen disables itself for that node to avoid exceeding the JVM 64KB bytecode limit.',
      },
      {
        key: 'spark.memory.offHeap.enabled',
        defaultVal: 'false',
        recommended: 'true (with offHeap.size tuned on memory-heavy workloads)',
        impact:
          'Allows Tungsten to allocate UnsafeRow execution/storage buffers outside JVM heap using sun.misc.Unsafe, drastically cutting GC pauses.',
      },
    ],
    quiz: [
      {
        id: 'q4-1',
        scenario:
          'In `df.explain()`, you see `*(1) HashAggregate`, `*(1) Project`, `*(1) Filter`. What does the shared `*(1)` prefix mean?',
        options: [
          'They run on 1 single core on Executor 1',
          'All three operators were compiled into a single fused Java loop via Janino Whole-Stage CodeGen',
          'Spark is running with 1 partition',
          'Adaptive Query Execution merged 1 shuffle',
        ],
        correctIndex: 1,
        explanation:
          'The `*(N)` prefix marks operators belonging to WholeStageCodegen stage N, meaning Spark generated and compiled unified Java bytecode without Volcano virtual `next()` call overhead between them.',
      },
      {
        id: 'q4-2',
        scenario:
          'How does Tungsten’s `UnsafeRow` store a String column so row scanning avoids chasing Java heap pointers?',
        options: [
          'As a compressed JSON string per row',
          'Fixed 8-byte slot holding (offset << 32 | length) pointing into a contiguous variable-length tail region in the same byte buffer',
          'As a Java HashMap inside Executor Storage memory',
          'Strings are always stored on local NVMe disk outside UnsafeRow',
        ],
        correctIndex: 1,
        explanation:
          'UnsafeRow packs all fixed-width values and `(offset, length)` descriptors in contiguous 8-byte words right after the null bitset, with UTF-8 string bytes appended immediately afterward in one flat memory block.',
      },
    ],
  },
  {
    id: 'shuffle-mechanics',
    number: 5,
    trackId: 'shuffles-partitioning',
    simulatorId: 'shuffle-mechanics',
    title: 'Narrow vs Wide Transforms & Sort-Based Shuffle Internals',
    shortTitle: 'Shuffle Internals',
    tagline:
      'Every byte traced from Mapper sort buffer to local SSD `.data`/`.index` files across Netty sockets to Reducer fetch.',
    difficulty: 'Intermediate Internals',
    readMinutes: 16,
    sparkVersions: 'Spark 2.x – 4.0',
    mentalModel:
      'A Shuffle is an all-to-all disk-and-network barrier. Map tasks do NOT stream records straight to reducers over TCP; instead, Spark’s SortShuffleManager sorts/groups outgoing records by target partition ID into a single sorted `.data` file + `.index` offset file on the Mapper’s local disk, which Reducers later pull over Netty.',
    scaleImpact:
      'Shuffles are the #1 bottleneck in production Spark jobs (Disk I/O + Serialization + Network + GC). Eliminating one unnecessary shuffle or enabling map-side aggregation often cuts runtime by 60%+.',
    deepSections: [
      {
        title: '1. Why Sort-Based Shuffle Replaced Hash-Based Shuffle',
        badge: 'SortShuffleManager',
        summary:
          'Early Spark created `M × R` separate files (10,000 mappers × 2,000 reducers = 20 MILLION files!), exhausting OS file descriptors and destroying random disk I/O.',
        bullets: [
          {
            label: 'One `.data` + One `.index` File Per Map Task',
            detail:
              'Each Map task buffers outgoing records in `PartitionedAppendOnlyMap` / `PartitionedPairBuffer`, sorts by `(targetPartitionId, key)`, and writes ONE contiguous `.data` file ordered by target reducer partition—plus a tiny `.index` file mapping `partitionId -> byteOffset`.',
          },
          {
            label: 'BypassMergeSortShuffleWriter Fast Path',
            detail:
              'When there is no map-side combine AND target partitions <= `spark.shuffle.sort.bypassMergeThreshold` (default 200), Spark skips sorting, writes temp partition files, and concatenates them into `.data` + `.index`.',
          },
        ],
      },
      {
        title: '2. Map-Side Partial Aggregation vs `groupByKey` Disaster',
        badge: 'Network Reduction',
        summary:
          'Think about `groupBy().sum()` vs `collect_list()` or RDD `groupByKey()`.',
        bullets: [
          {
            label: 'Algebraic Aggregations (`sum`, `count`, `min`, `max`, `avg`)',
            detail:
              'Spark inserts a `partial_sum` HashAggregate BEFORE `Exchange`! If 100 million rows have 50,000 distinct keys per mapper, only 50,000 partial sums hit the network instead of 100 million raw rows.',
          },
          {
            label: 'Non-Combinable Aggregations (`collect_list`, `countDistinct` without approx)',
            detail:
              'Cannot compress rows before the shuffle (or force expensive `Expand` explosions), forcing raw tuples onto disk and network.',
          },
        ],
        callout: {
          type: 'warning',
          title: 'The Default 200 Partitions Trap',
          body: '`spark.sql.shuffle.partitions` defaults to 200! On a 50 MB dataset, 200 tasks spend more time scheduling overhead and writing tiny 250 KB files than computing. On a 5 TB dataset, 200 partitions = 25 GB PER PARTITION, causing instant Disk Spill & OOM!',
        },
      },
      {
        title: '3. Shuffle Read, Fetch Limits & External Shuffle Service',
        badge: 'Reducer Side',
        summary:
          'Reducers don’t pull everything blindly—they fetch bounded blocks over Netty to avoid OOM.',
        bullets: [
          {
            label: 'Bounded Concurrent Fetches (`spark.reducer.maxSizeInFlight = 48m`)',
            detail:
              'Reducers throttle in-flight shuffle block requests (48 MB default) and max blocks per address to prevent blowing up Executor heap during large all-to-all fetches.',
          },
          {
            label: 'External Shuffle Service (ESS) / Push-Based Shuffle',
            detail:
              'With Dynamic Allocation, Executors may scale down while idle. ESS (a node-level daemon) serves `.data` files even after the Mapper Executor terminates, preserving completed Stage outputs!',
          },
        ],
      },
    ],
    codeExample: {
      title: 'Tuning Shuffle Partitions & Eliminating Redundant Exchanges',
      subtitle: 'Sizing partition targets (~128 MB per partition) and leveraging partial aggregation',
      badCode: {
        label: 'Anti-Pattern: Fixed 200 partitions on 2 TB data + distinct count bloat',
        code: `# 2 TB / 200 partitions = 10 GB per task -> Heavy disk spill & OOM!
# countDistinct creates an Expand operator multiplying rows before shuffle
df.groupBy("tenant_id").agg(
    F.countDistinct("session_id"),
    F.collect_list("raw_payload")  # Unbounded list per key!
)`,
        whySlow:
          'Each partition tries to absorb ~10 GB in memory, `collect_list` cannot be combined map-side, and `countDistinct` explodes data volume prior to Exchange.',
      },
      goodCode: {
        label: 'Production Pattern: Right-Sized Shuffle Partitions + Approx / Map-Side Combine',
        code: `# Target ~128 MB - 200 MB per shuffle partition (2 TB -> ~10,000 - 16,000 partitions)
# Or enable AQE to coalesce small partitions down dynamically!
spark.conf.set("spark.sql.shuffle.partitions", "2000")
spark.conf.set("spark.sql.adaptive.enabled", "true")

df.groupBy("tenant_id").agg(
    F.approx_count_distinct("session_id", rsd=0.02).alias("approx_sessions"),
    F.sum("bytes").alias("total_bytes")
)`,
        whyFast:
          'HyperLogLog (`approx_count_distinct`) and `sum` execute partial map-side aggregation inside Stage 0, shrinking network shuffle bytes by 10x–100x.',
      },
    },
    physicalPlan: {
      queryContext: 'Two-stage HashAggregate with map-side partial combine across Exchange',
      lines: [
        {
          indent: 0,
          operator: '*(2) HashAggregate(keys=[tenant_id#1], functions=[finalmerge_sum(merge sum#18L)])',
          annotation: 'Stage 1 Reducer: merges partial states from all mappers',
          highlight: 'codegen',
        },
        {
          indent: 1,
          operator: '+- Exchange hashpartitioning(tenant_id#1, 2000)',
          annotation: 'SortShuffleWriter writes 1 .data + 1 .index file per mapper; Netty serves slices',
          highlight: 'shuffle',
        },
        {
          indent: 2,
          operator: '+- *(1) HashAggregate(keys=[tenant_id#1], functions=[partial_sum(bytes#2L)])',
          annotation: 'Stage 0 Map-Side Combine: compresses millions of rows before writing shuffle disk',
          highlight: 'codegen',
        },
      ],
    },
    tuningKnobs: [
      {
        key: 'spark.sql.shuffle.partitions',
        defaultVal: '200',
        recommended: 'ceil(shuffle_input_MB / 128) (with AQE enabled)',
        impact:
          'Defines reducer partition count for every SQL shuffle. Aim for 100–200 MB per partition.',
      },
      {
        key: 'spark.shuffle.file.buffer',
        defaultVal: '32k',
        recommended: '1m (on SSD/NVMe clusters with high RAM)',
        impact:
          'In-memory buffer per shuffle output stream before flushing to local disk; larger buffer cuts random disk syscalls.',
      },
      {
        key: 'spark.reducer.maxSizeInFlight',
        defaultVal: '48m',
        recommended: '96m (if network is fast & RAM plenty)',
        impact:
          'Controls how much shuffle map data a single reducer task pulls simultaneously in flight.',
      },
    ],
    quiz: [
      {
        id: 'q5-1',
        scenario:
          'A job with 500 map tasks and 200 shuffle partitions finishes Stage 0 using SortShuffleManager. How many shuffle `.data` files exist across the cluster at the end of Stage 0?',
        options: [
          '100,000 files (500 x 200)',
          '500 .data files (+ 500 .index files)',
          '200 .data files (one per reducer)',
          '1 giant consolidated file on the Driver',
        ],
        correctIndex: 1,
        explanation:
          'SortShuffleManager consolidates all 200 reducer slices per map task into ONE `.data` file and ONE `.index` offset file—so 500 map tasks create exactly 500 `.data` and 500 `.index` files.',
      },
      {
        id: 'q5-2',
        scenario:
          'Why is `df.groupBy("k").sum("v")` dramatically faster over the network than `df.groupBy("k").agg(F.collect_list("v"))` on 10 billion rows with 100,000 keys?',
        options: [
          'collect_list disables WholeStageCodeGen everywhere in the cluster',
          'sum() runs partial_sum on each mapper before the shuffle, shrinking 10B rows down to <= 100K tuples per mapper, whereas collect_list must shuffle every raw value',
          'sum() uses BroadcastHashJoin internally',
          'collect_list forces 1 single partition',
        ],
        correctIndex: 1,
        explanation:
          'Because addition is associative and commutative, Catalyst executes `partial_sum` inside Stage 0 before Exchange, sending only aggregated partial sums across the network.',
      },
    ],
  },
];
