import { SimulatorId } from '../types/curriculum';
import { LineStageTag } from '../types/functionsLab';
import { StepDagSpec } from '../components/visuals/StepDagGraph';

/** Helper creating concise 2-stage Shuffle pipeline DAGs across steps */
function twoStageShuffleDag(
  modeBadge: string,
  caption: string,
  step: number,
  stage0Ops: StepDagSpec['stages'][0]['operators'],
  stage1Ops: StepDagSpec['stages'][0]['operators'],
  options?: { warnStage1?: boolean; sideBranch?: StepDagSpec['sideBranch'] }
): StepDagSpec {
  const s0State = step === 0 ? 'active' : 'done';
  const s1State =
    step === 0 ? 'lazy' : options?.warnStage1 && step >= 1 ? 'warning' : step >= 1 ? 'active' : 'lazy';
  return {
    modeBadge,
    caption,
    sideBranch: options?.sideBranch,
    stages: [
      { id: 's0', title: 'Stage 0 · Map Side', state: s0State, operators: stage0Ops },
      { id: 's1', title: 'Stage 1 · Reduce Side', state: s1State, operators: stage1Ops },
    ],
  };
}

export function getSimulatorStepDag(simulatorId: SimulatorId, step: number): StepDagSpec {
  switch (simulatorId) {
    case 'what-is-spark-and-history':
      return {
        modeBadge:
          step === 0
            ? 'Problem: Disk MapReduce'
            : step === 1
              ? 'Solution: RAM Spark + Lineage'
              : 'PySpark: Py4J -> JVM Engine',
        caption:
          step === 0
            ? 'Pre-Spark MapReduce wrote every intermediate step to HDFS disk — killing iterative speed.'
            : step === 1
              ? 'Apache Spark keeps hot working sets in cluster RAM (~100x faster) with 1 unified stack.'
              : 'PySpark connects Python cleanly to SparkSession via Py4J / Spark Connect without needing Hadoop.',
        stages: [
          {
            id: 'hist0',
            title: step === 0 ? 'MapReduce Pass 1 (HDFS Disk Write)' : 'Driver SparkSession (Py4J / Connect)',
            state: step === 0 ? 'warning' : step === 1 ? 'done' : 'active',
            operators:
              step === 0
                ? [
                    { label: 'Read HDFS Disk', kind: 'scan', active: true },
                    { label: 'Write Intermediate HDFS', kind: 'sink', active: true },
                  ]
                : [
                    { label: 'SparkSession.builder', kind: 'narrow', active: step === 1 },
                    { label: 'In-Memory RAM Lineage', kind: 'codegen', active: step >= 1 },
                  ],
          },
          {
            id: 'hist1',
            title: step === 0 ? 'MapReduce Pass 2 (Repeat Slow I/O)' : 'Unified Workers (SQL · Stream · ML)',
            state: step === 0 ? 'warning' : 'active',
            operators: [
              { label: step === 0 ? 'Reload Disk Again' : 'Executors RAM + Tungsten', kind: step === 0 ? 'shuffle' : 'codegen', active: step >= 1 },
              { label: step === 0 ? 'Slow Multi-Hour Job' : 'S3 / ADLS / Delta Output', kind: 'sink', active: step >= 2 },
            ],
          },
        ],
      };

    case 'single-vs-distributed':
      return twoStageShuffleDag(
        step === 0 ? 'Stage 0 Read Split' : step === 1 ? 'Narrow Filter' : 'Shuffle Merge + Sink',
        step === 0
          ? 'Driver cuts 200 GB Parquet into 128 MB parallel splits inside Stage 0.'
          : step === 1
            ? 'Filter & PartialSum fuse cleanly inside Stage 0 without network hops.'
            : 'Wide groupBy triggers Shuffle Exchange Cut into Stage 1 Reducer + Parquet write.',
        step,
        [
          { label: 'Scan parquet (128MB/task)', kind: 'scan', active: step === 0 },
          { label: 'Filter(amt > 50)', kind: 'narrow', active: step === 1 },
          { label: 'Partial HashAgg *(1)', kind: 'codegen', active: step === 1 },
        ],
        [
          { label: 'Exchange hash(country)', kind: 'shuffle', active: step >= 2 },
          { label: 'Final HashAgg *(2)', kind: 'codegen', active: step >= 2 },
          { label: 'Parquet Write', kind: 'sink', active: step >= 2 },
        ]
      );

    case 'rdd-vs-dataframe':
      return {
        modeBadge: step === 0 ? 'Slow RDD Pickle Path' : step === 1 ? 'Catalyst AST Rewrite' : 'Tungsten *(1) Loop',
        caption:
          step === 0
            ? 'Legacy RDD executes via JVM -> Python Pickling socket per row (cannot fuse!).'
            : step === 1
              ? 'Catalyst compiles filter + agg cleanly into declarative logical stages.'
              : 'WholeStageCodegen *(1) fuses Scan + Filter + HashAgg into raw CPU register bytecode.',
        stages: [
          step === 0
            ? {
                id: 's0',
                title: 'Stage 0 · RDD Python Boundary',
                state: 'warning',
                operators: [
                  { label: 'SparkContext.parallelize', kind: 'scan' },
                  { label: 'PythonRDD (Pickle Rows)', kind: 'python', active: true },
                  { label: 'reduceByKey Shuffle', kind: 'shuffle' },
                ],
              }
            : {
                id: 's0',
                title: 'Stage 0 · WholeStageCodegen *(1)',
                state: step === 1 ? 'lazy' : 'active',
                operators: [
                  { label: 'Scan DataFrame', kind: 'scan', active: step === 1 },
                  { label: 'Filter + Project *(1)', kind: 'codegen', active: step === 2 },
                  { label: 'Partial HashAgg *(1)', kind: 'codegen', active: step === 2 },
                ],
              },
          ...(step >= 2
            ? [
                {
                  id: 's1',
                  title: 'Stage 1 · Final Output',
                  state: 'active' as const,
                  operators: [
                    { label: 'Exchange hash(dept)', kind: 'shuffle' as const },
                    { label: 'HashAgg *(2) -> show()', kind: 'sink' as const, active: true },
                  ],
                },
              ]
            : []),
        ],
      };

    case 'cluster-anatomy':
      return {
        modeBadge: step === 0 ? 'Booting Driver & Cluster' : step === 1 ? 'Scheduling TaskSets' : 'Parallel Execution',
        caption:
          step === 0
            ? 'Driver JVM boots SparkSession, Jetty WebUI (:4040) & requests Executor containers from YARN/K8s.'
            : step === 1
              ? 'Driver DAGScheduler sends serialized Task closures to Executor CPU cores.'
              : 'Executors run Tasks in parallel slots sharing local MemoryStore & DiskStore.',
        stages: [
          {
            id: 'drv',
            title: 'Driver Orchestrator',
            state: step === 0 ? 'active' : 'done',
            operators: [
              { label: 'Py4J + SparkContext', kind: 'narrow', active: step === 0 },
              { label: 'DAGScheduler -> TaskSet', kind: 'codegen', active: step === 1 },
            ],
          },
          {
            id: 'exec',
            title: 'Stage 0 · Executor Slots',
            state: step === 0 ? 'lazy' : 'active',
            operators: [
              { label: 'Exec #1 & #2 (4 cores ea)', kind: 'scan', active: step >= 1 },
              { label: 'TaskMemoryManager *(1)', kind: 'codegen', active: step === 2 },
              { label: 'Commit Blocks', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'dag-lineage':
      return {
        modeBadge: step === 0 ? 'Lazy Narrow Graph' : step === 1 ? 'Shuffle Stage Split' : '2-Stage Execution',
        caption:
          step === 0
            ? 'Narrow operations (filter/select) chain inside Stage 0 with zero network crossing.'
            : step === 1
              ? 'DAGScheduler detects ShuffleDependency at groupBy() and cuts a clean boundary.'
              : 'Action executes Stage 0 -> Shuffle Exchange -> Stage 1 Merge!',
        stages: [
          {
            id: 's0',
            title: 'Stage 0 · Narrow Pipeline',
            state: step === 0 ? 'lazy' : step === 1 ? 'active' : 'done',
            operators: [
              { label: 'Range(0..1M)', kind: 'scan', active: step === 0 },
              { label: 'Filter(id % 2 == 0)', kind: 'narrow', active: step === 0 },
              { label: 'PartialAgg *(1)', kind: 'codegen', active: step >= 1 },
            ],
          },
          {
            id: 's1',
            title: 'Stage 1 · Post-Shuffle',
            state: step < 2 ? 'lazy' : 'active',
            operators: [
              { label: 'Exchange hash(bucket)', kind: 'shuffle', active: step === 1 },
              { label: 'HashAggregate *(2)', kind: 'codegen', active: step === 2 },
              { label: 'Collect Output', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'spark-connect':
      return {
        modeBadge: step === 0 ? 'gRPC Client Connect' : step === 1 ? 'Protobuf Logical Plan' : 'Cluster Arrow Response',
        caption:
          step === 0
            ? 'Thin Python client opens HTTP/2 gRPC channel (:15002) with zero local JVM heap.'
            : step === 1
              ? 'Client streams 5 KB Protobuf AST to remote Spark Connect Server.'
              : 'Remote cluster compiles Catalyst Plan -> runs Executors -> streams Arrow RecordBatches back.',
        stages: [
          {
            id: 'cli',
            title: 'Client (HTTP/2 gRPC)',
            state: step <= 1 ? 'active' : 'done',
            operators: [
              { label: 'Python Client (~20MB)', kind: 'python', active: step === 0 },
              { label: 'Protobuf LogicalPlan', kind: 'narrow', active: step === 1 },
            ],
          },
          {
            id: 'srv',
            title: 'Remote Driver & Executors',
            state: step < 2 ? 'lazy' : 'active',
            operators: [
              { label: 'Catalyst + FileScan *(1)', kind: 'codegen', active: step === 2 },
              { label: 'Exchange + Sum *(2)', kind: 'shuffle', active: step === 2 },
              { label: 'Arrow IPC Stream', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'catalyst-optimizer':
      return {
        modeBadge: step === 0 ? 'Catalog Analysis' : step === 1 ? 'Rule Pushdown' : 'Physical Pruned Plan',
        caption:
          step === 0
            ? 'Analyzer validates column names/types (`country`, `amount`) against Table Catalog.'
            : step === 1
              ? 'Optimizer pushes Filter past Project & folds constants (`100+50 -> 150`).'
              : 'Physical Planner injects PushedFilters & ColumnPruning straight into FileScan *(1)!',
        stages: [
          {
            id: 'cat',
            title: 'Catalyst Logical -> Physical Tree',
            state: step < 2 ? 'active' : 'done',
            operators: [
              { label: 'Unresolved AST -> Analyzed', kind: 'narrow', active: step === 0 },
              { label: 'ConstantFold + PushFilter', kind: 'codegen', active: step === 1 },
            ],
          },
          {
            id: 'exec',
            title: 'Stage 0 · Pruned Execution',
            state: step < 2 ? 'lazy' : 'active',
            operators: [
              { label: 'FileScan [PushedFilters]', kind: 'scan', active: step === 2 },
              { label: 'WholeStageCodegen *(1)', kind: 'codegen', active: step === 2 },
            ],
          },
        ],
      };

    case 'tungsten-codegen':
      return {
        modeBadge: step === 0 ? 'Old Volcano Iterator' : step === 1 ? 'UnsafeRow Off-Heap' : 'Fused *(1) Bytecode',
        caption:
          step === 0
            ? 'Unfused operators invoke virtual `next()` calls allocating heap objects per row.'
            : step === 1
              ? 'Tungsten lays columns tightly inside raw 8-byte aligned Off-Heap MemoryBlocks.'
              : 'Janino fuses Scan + Filter + Math into ONE zero-allocation `*(1)` CPU register loop!',
        stages: [
          {
            id: 'tng',
            title: step === 0 ? 'Unfused Volcano Chain' : 'Stage 0 · WholeStageCodegen *(1)',
            state: step === 0 ? 'warning' : 'active',
            operators:
              step === 0
                ? [
                    { label: 'Scan (JVM Row)', kind: 'scan', active: true },
                    { label: 'Virtual next() Filter', kind: 'python', active: true },
                    { label: 'Virtual next() Map', kind: 'python' },
                  ]
                : [
                    { label: 'Scan UnsafeRow', kind: 'scan', active: step === 1 },
                    { label: 'Fused *(1) Loop [No GC]', kind: 'codegen', active: step === 2 },
                    { label: 'Write OffHeap Batch', kind: 'sink', active: step === 2 },
                  ],
          },
        ],
      };

    case 'complex-types':
      return {
        modeBadge: step === 0 ? 'In-Place Array *(1)' : step === 1 ? 'Explode Fan-Out' : 'Nested Struct Pruning',
        caption:
          step === 0
            ? 'Higher-order `transform()` runs inside ONE narrow WholeStageCodegen bytecode loop (zero row fan-out!).'
            : step === 1
              ? '`explode_outer()` runs `GenerateExec` cloning parent pointers N times — stay narrow!'
              : '`NestedSchemaPruning` skips unopened JSON/Parquet nested fields completely.',
        stages: [
          {
            id: 'cplx',
            title: 'Stage 0 · Nested Column Pipeline',
            state: 'active',
            operators: [
              { label: 'Scan Array/Struct', kind: 'scan', active: step === 2 },
              {
                label: step === 1 ? 'Generate explode_outer' : 'ArrayTransform *(1)',
                kind: step === 1 ? 'narrow' : 'codegen',
                active: true,
              },
              { label: 'UnsafeArrayData Output', kind: 'sink' },
            ],
          },
        ],
      };

    case 'shuffle-mechanics':
      return twoStageShuffleDag(
        step === 0 ? 'Mapper Bucket Sort' : step === 1 ? 'Write .data + .index' : 'Reducer Netty Pull',
        step === 0
          ? 'Mappers tag each UnsafeRow with target reducer ID and sort inside Tungsten buffer.'
          : step === 1
            ? 'SortShuffleManager writes ONE `.data` + `.index` file per Mapper to NVMe SSD.'
            : 'Stage 1 Reducers fetch remote map ranges concurrently via Netty BlockTransferService.',
        step,
        [
          { label: 'Scan Input *(1)', kind: 'scan', active: step === 0 },
          { label: 'SortShuffleWriter (.data/.index)', kind: 'shuffle', active: step <= 1 },
        ],
        [
          { label: 'Netty BlockFetcher', kind: 'shuffle', active: step === 2 },
          { label: 'ExternalAppend HashAgg *(2)', kind: 'codegen', active: step === 2 },
        ]
      );

    case 'partition-salting':
      return {
        modeBadge: step === 0 ? 'Skewed Single Straggler' : step === 1 ? 'Phase 1 Salted Fan-Out' : 'Phase 2 Clean Merge',
        caption:
          step === 0
            ? 'Without salting, 95% of keys hash into 1 overloaded Stage 1 Task -> 38 GB NVMe Spill!'
            : step === 1
              ? 'Phase 1 hashes `(key + rand()%N)` across all parallel Tasks cleanly!'
              : 'Phase 2 strips salt prefix on compact partial sums -> fast Stage 2 output!',
        stages: [
          {
            id: 's0',
            title: 'Stage 0 · Map + Salt',
            state: step === 0 ? 'done' : step === 1 ? 'active' : 'done',
            operators: [
              { label: 'Scan Orders', kind: 'scan' },
              { label: step === 0 ? 'hash(hot_key)' : 'concat(key, rand()%N)', kind: step === 0 ? 'shuffle' : 'narrow', active: step === 1 },
            ],
          },
          {
            id: 's1',
            title: step === 0 ? 'Stage 1 · Straggler #187' : 'Stage 1 · Balanced Phase 1',
            state: step === 0 ? 'warning' : step === 1 ? 'active' : 'done',
            operators: [
              { label: step === 0 ? '1 Task Spill (38GB!)' : 'N Parallel Partial Sums *(2)', kind: step === 0 ? 'python' : 'codegen', active: step <= 1 },
            ],
          },
          ...(step === 2
            ? [
                {
                  id: 's2',
                  title: 'Stage 2 · Phase 2 Merge',
                  state: 'active' as const,
                  operators: [
                    { label: 'Exchange hash(key)', kind: 'shuffle' as const },
                    { label: 'Grand Total *(3)', kind: 'sink' as const, active: true },
                  ],
                },
              ]
            : []),
        ],
      };

    case 'join-strategies':
      return {
        modeBadge: 'Two-Branch Join DAG',
        caption:
          step === 0
            ? 'Job #0 collects small lookup table onto Driver & builds read-only `HashedRelation`.'
            : step === 1
              ? 'TorrentBroadcast replicates hash map to every Executor (Big Fact table stays local!).'
              : 'BroadcastHashJoin *(2) probes local HashMap in O(1) — zero big shuffle!',
        sideBranch: {
          title: 'Lookup Branch (Job #0 Broadcast)',
          state: step === 0 ? 'active' : 'done',
          nodes: [
            { label: 'Scan customers (8MB)', kind: 'scan', active: step === 0 },
            { label: 'BroadcastExchange', kind: 'broadcast', active: step === 1 },
          ],
        },
        stages: [
          {
            id: 'main',
            title: 'Stage 1 · Fact Pipeline *(2)',
            state: step < 2 ? 'lazy' : 'active',
            operators: [
              { label: 'Scan orders (500GB)', kind: 'scan' },
              { label: 'BroadcastHashJoin *(2)', kind: 'codegen', active: step === 2 },
              { label: 'Output Rows', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'aqe-runtime':
      return {
        modeBadge: step === 0 ? 'QueryStage 0 Stats' : step === 1 ? 'AQE Dynamic Switch' : 'Skew Split Join *(2)',
        caption:
          step === 0
            ? 'AdaptiveSparkPlan starts with `isFinalPlan=false` pausing before downstream join stage.'
            : step === 1
              ? 'AQE sees real Shuffle bytes (`8 MB`), swaps SortMergeJoin -> BroadcastHashJoin & coalesces `2000 -> 28`!'
              : 'AQE splits skewed partition dynamically with `isFinalPlan=true`.',
        sideBranch:
          step >= 1
            ? {
                title: 'AQE Dynamic Broadcast Branch',
                state: step === 1 ? 'active' : 'done',
                nodes: [
                  { label: 'AQEShuffleRead (8MB)', kind: 'broadcast', active: step === 1 },
                  { label: 'Convert -> Broadcast', kind: 'codegen' },
                ],
              }
            : undefined,
        stages: [
          {
            id: 's0',
            title: 'Stage 0 · Materialize QueryStage',
            state: step === 0 ? 'active' : 'done',
            operators: [
              { label: 'Scan + Filter', kind: 'scan', active: step === 0 },
              { label: 'Exchange (Collect ByteStats)', kind: 'shuffle', active: step === 0 },
            ],
          },
          {
            id: 's1',
            title: 'Stage 1 · isFinalPlan=true',
            state: step === 0 ? 'lazy' : 'active',
            operators: [
              { label: step >= 1 ? 'AQEShuffleRead (2000->28)' : 'SortMergeJoin (Static)', kind: 'narrow', active: step === 1 },
              { label: step >= 1 ? 'BroadcastHashJoin + SkewSplit' : 'Pending', kind: 'codegen', active: step === 2 },
            ],
          },
        ],
      };

    case 'memory-spill':
      return {
        modeBadge: step === 0 ? 'Unified Pool OK' : step === 1 ? 'Eviction + NVMe Spill' : 'Container OOMKill 137',
        caption:
          step === 0
            ? 'Tasks run cleanly inside Shared Unified Memory (`60%` pool).'
            : step === 1
              ? 'Execution pool hits ceiling: evicts Storage cache first, then `UnsafeExternalSorter` spills LZ4 runs to NVMe.'
              : 'Off-JVM Python/DirectBuffer overhead crosses container cgroup limit -> Task retry Cascade!',
        stages: [
          {
            id: 'mem',
            title: step === 0 ? 'Stage 1 · Normal Execution' : 'Stage 1 · Memory Saturation',
            state: step === 0 ? 'active' : 'warning',
            operators: [
              { label: 'Shuffle Read', kind: 'shuffle' },
              {
                label: step === 0 ? 'Tungsten Buffer' : step === 1 ? 'ExternalSorter.spill()' : 'OOM Exit 137 -> Retry!',
                kind: step === 0 ? 'codegen' : 'python',
                active: true,
              },
              { label: step >= 1 ? 'NVMe SSD Spill' : 'Output Sink', kind: 'sink' },
            ],
          },
        ],
      };

    case 'caching-checkpoint':
      return {
        modeBadge: step === 0 ? 'Lazy Cache Tag' : step === 1 ? 'InMemoryTableScan Hit' : 'Checkpoint Cut',
        caption:
          step === 0
            ? '`.persist()` only marks node; Action #1 fills `MemoryStore` blocks.'
            : step === 1
              ? 'Action #2 skips entire upstream FileScan + Filter via Green Cached Barrier!'
              : '`localCheckpoint()` saves partition snapshots locally & truncates recursive AST parents.',
        stages: [
          {
            id: 'up',
            title: 'Stage 0 · Upstream Source',
            state: step === 0 ? 'lazy' : 'skipped',
            operators: [
              { label: 'Scan orders -> Filter', kind: 'scan' },
              { label: 'InMemoryTableScan (Cached)', kind: 'broadcast', active: step === 1 },
            ],
          },
          {
            id: 'dn',
            title: step === 2 ? 'Truncated Stage *(2)' : 'Stage 1 · Downstream Reuse',
            state: step === 0 ? 'lazy' : 'active',
            operators: [
              { label: step === 2 ? 'Checkpoint Anchor' : 'Read RAM (PROCESS_LOCAL)', kind: 'broadcast', active: step >= 1 },
              { label: 'GroupBy *(2) -> Output', kind: 'sink', active: step >= 1 },
            ],
          },
        ],
      };

    case 'null-logic':
      return {
        modeBadge: step === 0 ? 'UnsafeRow NullBitSet' : 'NullAwareAntiJoin',
        caption:
          step === 0
            ? '`eqNullSafe (<=>)` safely matches `(NULL, NULL)` in O(1) via 1-bit `NullBitSet` flag.'
            : 'Using `left_anti` / `NullAwareAntiJoin` prevents the SQL `NOT IN (NULL)` silent-empty-table bug!',
        stages: [
          {
            id: 'nl',
            title: 'Stage 0 · Null-Safe Engine',
            state: 'active',
            operators: [
              { label: 'UnsafeRow NullBitSet', kind: 'narrow', active: step === 0 },
              { label: step === 0 ? 'eqNullSafe (<=>)' : 'NullAwareAntiJoin', kind: 'codegen', active: true },
              { label: 'Matched / Filtered', kind: 'sink' },
            ],
          },
        ],
      };

    case 'arrow-udf':
      return {
        modeBadge: step === 0 ? 'Row Pickle Stall' : step === 1 ? 'Arrow Zero-Copy IPC' : 'SIMD Vector Output',
        caption:
          step === 0
            ? 'Legacy Row UDF pulls every row over socket to Python worker 1 row at a time.'
            : step === 1
              ? '`@pandas_udf` / `mapInPandas` streams `10,000-row` Arrow C-Memory buffers straight into NumPy/Pandas!'
              : 'Vectorized batch outputs seamlessly re-enter Tungsten `ColumnarToRow` -> Parquet Sink.',
        stages: [
          {
            id: 'udf',
            title: step === 0 ? 'Stage 0 · Slow BatchEvalPython' : 'Stage 0 · ArrowEvalPythonExec',
            state: step === 0 ? 'warning' : 'active',
            operators: [
              { label: 'Tungsten Partition', kind: 'scan' },
              {
                label: step === 0 ? 'Pickle 1 Row/Call' : 'Arrow C-Buffer (10k rows)',
                kind: step === 0 ? 'python' : 'broadcast',
                active: true,
              },
              { label: step === 0 ? 'Unpickle Back' : 'Pandas SIMD -> Write', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'window-frames':
      return {
        modeBadge: step === 0 ? 'Partition Shuffle + Sort' : step === 1 ? 'Bounded 3-Row Frame' : 'SinglePartition Trap!',
        caption:
          step === 0
            ? '`partitionBy("user_id")` spreads windows across parallel Executors cleanly before sorting.'
            : step === 1
              ? '`rowsBetween(-2, 0)` streams in constant O(3) RAM inside `WindowExec`.'
              : 'Omitting `partitionBy` forces `Exchange SinglePartition` — crushing 100% of rows on ONE task!',
        stages: [
          {
            id: 'w0',
            title: 'Stage 0 · Map Keys',
            state: 'done',
            operators: [{ label: 'Scan Events *(1)', kind: 'scan' }],
          },
          {
            id: 'w1',
            title: step === 2 ? 'Stage 1 · SinglePartition OOM!' : 'Stage 1 · Parallel WindowExec',
            state: step === 2 ? 'warning' : 'active',
            operators: [
              { label: step === 2 ? 'SinglePartition!' : 'Exchange hash(user_id)', kind: 'shuffle', active: step === 0 },
              { label: 'Sort + WindowExec Buffer', kind: 'codegen', active: step >= 1 },
              { label: 'Emit Rolling Output', kind: 'sink' },
            ],
          },
        ],
      };

    case 'parquet-pruning':
      return {
        modeBadge:
          step === 0
            ? 'EOF -8B Footer + KMS DEK'
            : step === 1
              ? 'Folder Partition Prune'
              : step === 2
                ? 'RowGroup / Stride Skip'
                : 'AES-NI -> Off-Heap Batch',
        caption:
          step === 0
            ? 'Executor seeks directly to `EOF - 8B`, unwraps cached KMS DEK (if `PARE`), and loads FileMetaData stats.'
            : step === 1
              ? '`PartitionFilters` drops 75%+ unmatched folders on Driver before launching tasks.'
              : step === 2
                ? 'Footer Min/Max & Bloom stats skip unmatched RowGroups / ORC Stripes cleanly.'
                : 'Range-GETs ONLY kept ColumnChunks -> AES-NI decrypt + Zstd -> `4,096-row ColumnarBatch`!',
        stages: [
          {
            id: 'pq',
            title: 'Stage 0 · Pruned Encrypted FileScan Pipeline',
            state: 'active',
            operators: [
              { label: 'Seek EOF -8B (PAR1/PARE)', kind: 'scan', active: step === 0 },
              { label: 'Folder + Min/Max Skip', kind: 'narrow', active: step === 1 || step === 2 },
              { label: 'AES-NI Decrypt + Zstd', kind: 'broadcast', active: step === 3 },
              { label: 'OffHeapColumnVector *(1)', kind: 'codegen', active: step === 3 },
            ],
          },
        ],
      };

    case 'lakehouse-acid':
      return {
        modeBadge: step === 0 ? 'Resolve Snapshot v42' : step === 1 ? 'Dynamic Pruned Merge' : 'Atomic Commit v43',
        caption:
          step === 0
            ? 'Driver reads `_delta_log/` checkpoint & JSON commit journal (0 S3 LIST calls!).'
            : step === 1
              ? 'Partition-pruned `MERGE INTO` hashes updates strictly against matching files.'
              : 'Driver runs optimistic concurrency verification and commits `000043.json` atomically!',
        stages: [
          {
            id: 'dl0',
            title: 'Stage 0 · Dynamic Prune Target',
            state: step === 0 ? 'active' : 'done',
            operators: [
              { label: '_delta_log v42 Snapshot', kind: 'broadcast', active: step === 0 },
              { label: 'Pruned Target Files', kind: 'scan', active: step === 1 },
            ],
          },
          {
            id: 'dl1',
            title: 'Stage 1 · Merge + Atomic Commit',
            state: step === 0 ? 'lazy' : 'active',
            operators: [
              { label: 'Exchange + MergeJoin', kind: 'shuffle', active: step === 1 },
              { label: 'Write Temp Parquet -> 000043.json', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'structured-streaming':
      return {
        modeBadge: step === 0 ? 'Micro-Batch WAL' : step === 1 ? 'RocksDB + Watermark' : 'Checkpoint Commit',
        caption:
          step === 0
            ? 'Stream checks Kafka latest offsets and persists epoch plan to S3 WAL before compute.'
            : step === 1
              ? 'Wide windowed state shuffles cleanly into off-heap C++ **RocksDB** SSTables bounded by Watermark!'
              : 'Sink commits idempotently + RocksDB uploads incremental changelog -> `CommitLog` sealed!',
        stages: [
          {
            id: 'st0',
            title: 'Micro-Batch Source -> Watermark',
            state: step === 0 ? 'active' : 'done',
            operators: [
              { label: 'Kafka Stream Read', kind: 'scan', active: step === 0 },
              { label: 'EventTimeWatermarkExec', kind: 'narrow', active: step === 1 },
            ],
          },
          {
            id: 'st1',
            title: 'Stateful RocksDB -> Sink',
            state: step === 0 ? 'lazy' : 'active',
            operators: [
              { label: 'Exchange hash(window)', kind: 'shuffle', active: step === 1 },
              { label: 'RocksDB StateStore (Off-Heap)', kind: 'broadcast', active: step === 1 },
              { label: 'Delta Sink + CommitLog', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'spark-ui-anatomy':
      return {
        modeBadge: 'Telemetry Event DAG',
        caption:
          'SparkListenerBus receives non-blocking Executor heartbeats, building Live Job, Stage & SQL DAGs on Port :4040 & History :18080.',
        stages: [
          {
            id: 'ui',
            title: 'Driver Web UI Observation Pipeline',
            state: 'active',
            operators: [
              { label: 'Executors (TaskMetrics)', kind: 'scan' },
              { label: 'AsyncEventQueue Bus', kind: 'codegen', active: true },
              { label: 'Web UI :4040 / History :18080', kind: 'sink' },
            ],
          },
        ],
      };

    case 'spark-ui-forensics':
      return {
        modeBadge: step === 0 ? 'Healthy Balanced DAG' : step === 1 ? 'Skew Straggler DAG' : 'Failure / Hang Signature',
        caption:
          step === 0
            ? 'Balanced DAG partitions show >80% green Executor Compute with zero Disk Spill.'
            : step === 1
              ? '1 overloaded Task (#187) stalls entire Stage 1 at 99% while spilling GBs to NVMe.'
              : 'Exposes whether bottleneck sits in JVM GC, 50k tiny RPC Tasks, or Driver White-Gap stall!',
        stages: [
          {
            id: 'f0',
            title: 'Stage 0 · Upstream',
            state: 'done',
            operators: [{ label: 'Scan Inputs *(1)', kind: 'scan' }],
          },
          {
            id: 'f1',
            title: step === 0 ? 'Stage 1 · Balanced' : 'Stage 1 · Diagnosed Incident',
            state: step === 0 ? 'active' : 'warning',
            operators: [
              { label: 'Exchange / Task Dispatch', kind: 'shuffle', active: step >= 3 },
              {
                label: step === 0 ? 'Balanced Compute *(2)' : step === 1 ? 'Task #187 Spill' : step === 2 ? 'G1GC STW Red' : 'Driver Block',
                kind: step === 0 ? 'codegen' : 'python',
                active: true,
              },
            ],
          },
        ],
      };

    case 'data-ingestion-sources':
      return {
        modeBadge: step === 0 ? 'Parallel JDBC 4-Split' : step === 1 ? 'PERMISSIVE Quarantine' : 'unionByName Align',
        caption:
          step === 0
            ? 'Driver turns `lowerBound..upperBound` into 4 disjoint SQL WHERE ranges running concurrently across Executors.'
            : step === 1
              ? '`PERMISSIVE` mode keeps good rows and captures malformed lines in `_corrupt_record` for dead-letter triage.'
              : '`unionByName(..., allowMissingColumns=True)` aligns schemas by column name with zero network shuffle.',
        stages: [
          {
            id: 'ing0',
            title: 'Stage 0 · Parallel Ingestion & Schema Alignment',
            state: 'active',
            operators: [
              { label: 'JDBC 4-Range / CSV Split', kind: 'scan', active: step === 0 },
              { label: 'PERMISSIVE -> _corrupt_record', kind: 'narrow', active: step === 1 },
              { label: 'UnionByName *(1)', kind: 'codegen', active: step === 2 },
            ],
          },
        ],
      };

    case 'shared-variables-rdd':
      return twoStageShuffleDag(
        step === 0 ? 'TorrentBroadcast Once/Node' : step === 1 ? 'Action Accumulator' : 'Map-Side Combine',
        step === 0
          ? '`sc.broadcast()` caches one read-only copy per Executor node instead of cloning in every Task closure.'
          : step === 1
            ? 'Accumulators updated inside Actions (`foreachPartition`) guarantee exact single-count even if tasks retry.'
            : '`reduceByKey` combines keys locally inside Stage 0 before shuffling, slashing network traffic by ~90%.',
        step,
        [
          { label: 'TorrentBroadcast.value', kind: 'broadcast', active: step === 0 },
          { label: 'Map-Side Combine / Acc', kind: 'codegen', active: step >= 1 },
        ],
        [
          { label: 'Compact Exchange', kind: 'shuffle', active: step >= 2 },
          { label: 'Final Reduce + Action', kind: 'sink', active: step >= 2 },
        ]
      );

    case 'databricks-1tb-playbook':
      return {
        modeBadge: step === 0 ? '1 TB Split Wave Plan' : step === 1 ? 'AQE + Photon Shuffle' : 'Delta OPTIMIZE Z-Order',
        caption:
          step === 0
            ? '1 TB ÷ 256 MB = ~3,906 parallel input tasks executing in ~8 waves across 500 cores (`100 exec × 5 cores`).'
            : step === 1
              ? 'AQE merges 1,000 baseline partitions down to optimal ~128–200 MB chunks and mitigates join skew.'
              : '`OPTIMIZE ... ZORDER BY` bin-packs small files into ~1 GB Z-ordered Parquet files for fast data skipping.',
        stages: [
          {
            id: 'db0',
            title: 'Stage 0 · 256 MB Split Scan',
            state: step === 0 ? 'active' : 'done',
            operators: [
              { label: 'Unity Catalog Auth', kind: 'broadcast', active: step === 0 },
              { label: '3,906 Splits (~8 Waves)', kind: 'scan', active: step === 0 },
            ],
          },
          {
            id: 'db1',
            title: 'Stage 1 · AQE & Z-Order Sink',
            state: step === 0 ? 'lazy' : 'active',
            operators: [
              { label: 'AQE Coalesce + Skew', kind: 'shuffle', active: step === 1 },
              { label: 'Delta OPTIMIZE ZORDER', kind: 'sink', active: step === 2 },
            ],
          },
        ],
      };

    case 'mllib-pipelines':
      return twoStageShuffleDag(
        step === 0 ? 'SparseVector Features' : step === 1 ? 'Distributed fit(train)' : 'Narrow transform(test)',
        step === 0
          ? '`StringIndexer + OneHotEncoder + VectorAssembler` emits memory-lean `SparseVector` arrays.'
          : step === 1
            ? '`Pipeline.fit(train_df)` learns vocabularies & gradient splits across distributed workers (cache train!).'
            : '`PipelineModel.transform(test_df)` scores new rows narrowly in 1 pass with zero data leakage.',
        step,
        [
          { label: 'StringIndexer + OHE', kind: 'narrow', active: step === 0 },
          { label: 'VectorAssembler (Sparse)', kind: 'codegen', active: step === 0 },
        ],
        [
          { label: 'Distributed fit() Cache', kind: 'shuffle', active: step === 1 },
          { label: 'PipelineModel.transform', kind: 'sink', active: step === 2 },
        ]
      );

    case 'spark-sql-catalog-tables':
      return twoStageShuffleDag(
        step === 0 ? 'SessionCatalog Alias' : step === 1 ? 'partitionBy + bucketBy' : 'Managed vs External Drop',
        step === 0
          ? 'Temp Views register pure LogicalPlans in SessionCatalog (`global_temp.*` across sessions).'
          : step === 1
            ? '`partitionBy` writes coarse directories; `bucketBy` pre-hashes keys to eliminate future join shuffles.'
            : 'Dropping a Managed table wipes storage files; External drops Catalog metadata only.',
        step,
        [
          { label: 'Session / Unity Catalog', kind: 'narrow', active: step === 0 },
          { label: 'Hash Bucket / Partition', kind: 'codegen', active: step === 1 },
        ],
        [
          { label: 'Metastore Commit', kind: 'shuffle', active: step === 1 },
          { label: 'Files Kept (External)', kind: 'sink', active: step === 2 },
        ]
      );

    case 'graph-analytics-spark':
      return twoStageShuffleDag(
        step === 0 ? 'Vertices + Edges DFs' : step === 1 ? 'Motif Self-Join DAG' : 'Iterative PageRank',
        step === 0
          ? 'GraphFrames maps `vertices(id)` & `edges(src, dst)` directly to Catalyst DataFrames.'
          : step === 1
            ? '`g.find("(a)->(b);(b)->(a)")` converts pattern matching cleanly into Spark SQL joins.'
            : '`pageRank()` propagates scores across edges iteratively with periodic checkpointing.',
        step,
        [
          { label: 'Scan Vertices + Edges', kind: 'scan', active: step === 0 },
          { label: 'Motif Join / Message Map', kind: 'codegen', active: step === 1 },
        ],
        [
          { label: 'Exchange src/dst Keys', kind: 'shuffle', active: step >= 1 },
          { label: 'Vertex Rank Checkpoint', kind: 'sink', active: step === 2 },
        ]
      );
  }
}

/** Derives accurate per-line Spark Execution DAGs for every code line in Functions X-Ray Lab */
export function getFunctionLineDag(
  fnId: string,
  lineNumber: number,
  stageTag: LineStageTag,
  code: string
): StepDagSpec {
  const shortCode = code.length > 42 ? `${code.slice(0, 39)}...` : code;

  // Tailored multi-branch / multi-stage topologies per function category
  if (fnId === 'fn-joins-union' && lineNumber === 1) {
    return {
      modeBadge: 'Line 01 · Two-Branch BHJ DAG',
      caption: 'Job #0 collects small lookup into BroadcastExchange; big orders stays narrow with zero shuffle!',
      sideBranch: {
        title: 'Job #0 · Broadcast Build',
        state: 'active',
        nodes: [
          { label: 'Scan dim_customers', kind: 'scan', active: true },
          { label: 'BroadcastExchange (HashedRelation)', kind: 'broadcast', active: true },
        ],
      },
      stages: [
        {
          id: 's1',
          title: 'Stage 1 · Orders Fact Stream',
          state: 'active',
          operators: [
            { label: 'Scan orders', kind: 'scan' },
            { label: 'BroadcastHashJoin *(2) (<=>)', kind: 'codegen', active: true },
          ],
        },
      ],
    };
  }

  if (fnId === 'fn-joins-union' && lineNumber === 2) {
    return {
      modeBadge: 'Line 02 · Zero-Shuffle Union DAG',
      caption: '`unionByName()` aligns Catalyst attribute names cleanly and concatenates partitions via `UnionExec` with 0 shuffle!',
      stages: [
        {
          id: 'u',
          title: 'Stage 0 · Parallel Concatenation',
          state: 'active',
          operators: [
            { label: 'df_jan Splits', kind: 'scan' },
            { label: 'df_feb Splits (Align Schema)', kind: 'narrow', active: true },
            { label: 'UnionExec (0 Network!)', kind: 'codegen', active: true },
          ],
        },
      ],
    };
  }

  if (fnId === 'fn-agg-distinct-collect') {
    if (lineNumber === 1) {
      return {
        modeBadge: 'Line 01 · 2-Shuffle Exact Distinct DAG',
        caption: '`countDistinct()` forces TWO network shuffles: `(country, user_id)` distinct first, then roll up count by `country`.',
        stages: [
          { id: 's0', title: 'Stage 0 · Partial Dedup', state: 'done', operators: [{ label: 'Scan -> PartialAgg', kind: 'codegen' }] },
          { id: 's1', title: 'Stage 1 · Distinct Shuffle', state: 'active', operators: [{ label: 'Exchange(country, user)', kind: 'shuffle', active: true }, { label: 'Merge Dedup *(2)', kind: 'codegen' }] },
          { id: 's2', title: 'Stage 2 · Count Shuffle', state: 'active', operators: [{ label: 'Exchange(country)', kind: 'shuffle' }, { label: 'Final Count *(3)', kind: 'sink', active: true }] },
        ],
      };
    }
    if (lineNumber === 2) {
      return {
        modeBadge: 'Line 02 · Single-Stage 1.5KB HLL DAG',
        caption: '`approx_count_distinct()` computes fixed `1.5 KB` HyperLogLog bit registers per partition with 1 single fast Shuffle!',
        stages: [
          { id: 's0', title: 'Stage 0 · HLL Map Sketch', state: 'done', operators: [{ label: 'HLL Sketch (1.5KB) *(1)', kind: 'codegen', active: true }] },
          { id: 's1', title: 'Stage 1 · Fast Merge', state: 'active', operators: [{ label: 'Exchange(country)', kind: 'shuffle' }, { label: 'Merge HLL Registers *(2)', kind: 'sink', active: true }] },
        ],
      };
    }
    return {
      modeBadge: 'Line 03 · ObjectHashAggregate JVM OOM Trap',
      caption: '`collect_list()` breaks Tungsten fixed-width buffers, downgrading to JVM `ArrayList` heap objects (`Red G1GC`)!',
      stages: [
        { id: 's0', title: 'Stage 0 · Heap Fall-Back', state: 'warning', operators: [{ label: 'Scan', kind: 'scan' }, { label: 'No Codegen (Java Objects)', kind: 'python', active: true }] },
        { id: 's1', title: 'Stage 1 · ArrayList Heap OOM', state: 'warning', operators: [{ label: 'Exchange(country)', kind: 'shuffle' }, { label: 'ObjectHashAggregateExec!', kind: 'python', active: true }] },
      ],
    };
  }

  if (fnId === 'fn-storage-formats-crypto') {
    return {
      modeBadge: `Line 0${lineNumber} · Encrypted Columnar Storage DAG`,
      caption:
        lineNumber === 1
          ? 'Driver distributes CryptoFactory & KmsClient configuration -> Executors cache DEKs for 1 hour.'
          : lineNumber === 2
            ? 'Executors compress pages (Zstd) -> encrypt per column (`AES_GCM_V1` + 16B AAD) -> seal `PARE` encrypted Footer.'
            : 'Read skips `ssn` column completely, seeks `EOF -8B`, unwraps `key_fin` DEK cleanly -> Off-Heap `ColumnarBatch`!',
      stages: [
        {
          id: 'st',
          title: lineNumber === 1 ? 'Driver Crypto Setup' : lineNumber === 2 ? 'Encrypted Writer Stage' : 'Pruned Decryption Reader',
          state: lineNumber === 1 ? 'lazy' : 'active',
          operators:
            lineNumber === 1
              ? [
                  { label: 'KmsClient + DEK Cache', kind: 'broadcast', active: true },
                  { label: 'HadoopConf Broadcast', kind: 'narrow' },
                ]
              : lineNumber === 2
                ? [
                    { label: 'Columnar Encode', kind: 'codegen' },
                    { label: 'AES-GCM + 16B AAD', kind: 'broadcast', active: true },
                    { label: 'Write PARE Footer', kind: 'sink', active: true },
                  ]
                : [
                    { label: 'Seek EOF -8B (PARE)', kind: 'scan', active: true },
                    { label: 'Prune ssn (Never Touch Key!)', kind: 'narrow', active: true },
                    { label: 'AES-NI -> OffHeapBatch *(1)', kind: 'codegen', active: true },
                  ],
        },
      ],
    };
  }

  // Smart stage-accurate DAG fallback matching stageTag & line semantics cleanly for remaining functions
  if (stageTag === 'DRIVER PLAN' || stageTag === 'PY4J RPC' || stageTag === 'CATALYST RULE') {
    return {
      modeBadge: `Line 0${lineNumber} · Driver & Catalyst Plan DAG (Lazy)`,
      caption: `This line builds/optimizes metadata cleanly on Driver JVM (\`${shortCode}\`) before launching Executor Tasks.`,
      stages: [
        {
          id: 'plan',
          title: 'Driver Catalyst Planner',
          state: 'active',
          operators: [
            { label: 'Py4J / Connect API', kind: 'narrow' },
            { label: 'Catalyst Rule Execution', kind: 'codegen', active: true },
          ],
        },
        {
          id: 'fut',
          title: 'Downstream Stage 0 (Pending Action)',
          state: 'lazy',
          operators: [
            { label: 'Scheduled TaskSet', kind: 'scan' },
            { label: 'Awaiting Action Trigger', kind: 'sink' },
          ],
        },
      ],
    };
  }

  if (stageTag === 'SHUFFLE NET') {
    return twoStageShuffleDag(
      `Line 0${lineNumber} · Network Shuffle Split`,
      `Wide dependency (\`${shortCode}\`) cuts a Shuffle Exchange boundary separating Map & Reduce Stages.`,
      2,
      [
        { label: 'Upstream Stage *(1)', kind: 'codegen' },
        { label: 'SortShuffleWriter', kind: 'shuffle', active: true },
      ],
      [
        { label: 'Exchange hash / range', kind: 'shuffle', active: true },
        { label: 'Downstream Stage *(2)', kind: 'codegen', active: true },
      ]
    );
  }

  if (stageTag === 'HEAP DANGER' || stageTag === 'PYTHON WORKER') {
    return {
      modeBadge: `Line 0${lineNumber} · Bottleneck / Fallback Warning DAG`,
      caption: `Line forces Spark off the fast Tungsten path (\`${shortCode}\`), creating JVM Heap GC, Driver AST recursion, or Python pickling overhead!`,
      stages: [
        {
          id: 'warn',
          title: 'Stage 0 · High-Risk Execution Scope',
          state: 'warning',
          operators: [
            { label: 'Upstream Input', kind: 'scan' },
            { label: stageTag === 'PYTHON WORKER' ? 'Python Worker Socket' : 'Heap / Spill Chokepoint', kind: 'python', active: true },
            { label: 'Bypassed WholeStageCodegen', kind: 'narrow' },
          ],
        },
      ],
    };
  }

  // NARROW CPU or ACTION DISK default
  return {
    modeBadge: `Line 0${lineNumber} · Vectorized Narrow Execution *(1)`,
    caption: `Executes in parallel inside local Executor cores (\`${shortCode}\`) with zero network Shuffle!`,
    stages: [
      {
        id: 'exec',
        title: 'Stage 0 · WholeStageCodegen *(1)',
        state: 'active',
        operators: [
          { label: 'Partition Slice Read', kind: 'scan' },
          { label: 'Fused Codegen Transform *(1)', kind: 'codegen', active: true },
          { label: stageTag === 'ACTION DISK' ? 'Commit Output Sink' : 'Emit UnsafeRow Stream', kind: 'sink', active: stageTag === 'ACTION DISK' },
        ],
      },
    ],
  };
}
