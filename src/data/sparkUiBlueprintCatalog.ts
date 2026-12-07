export type SparkUiTab =
  | 'jobs'
  | 'stages'
  | 'storage'
  | 'environment'
  | 'executors'
  | 'sql'
  | 'streaming'
  | 'history';

export type BlueprintNodeKind = 'code' | 'engine' | 'listener' | 'ui';

export interface BlueprintChainStep {
  kind: BlueprintNodeKind;
  layer: string;
  component: string;
  detail: string;
}

export interface SparkUiPointSpec {
  id: string;
  pin: string;
  tab: SparkUiTab | 'global';
  groupLabel: string;
  title: string;
  uiPath: string;
  simpleMeaning: string;
  healthyBenchmark: string;
  incidentWarning: string;
  fixSnippet: string;
  chain: BlueprintChainStep[];
  connectedTab?: {
    label: string;
    tab: SparkUiTab;
    targetPointId: string;
  };
}

export const SPARK_UI_TAB_SUMMARY: {
  id: SparkUiTab;
  label: string;
  urlPath: string;
  purpose: string;
}[] = [
  {
    id: 'jobs',
    label: 'Jobs',
    urlPath: '/jobs/',
    purpose: 'Triggered Actions, Event Timeline & Active/Completed/Failed Job DAGs',
  },
  {
    id: 'stages',
    label: 'Stages',
    urlPath: '/stages/',
    purpose: 'Shuffle-separated Stage list, Stage Detail DAG, 8 Timeline Colors, Percentiles & Task Table',
  },
  {
    id: 'storage',
    label: 'Storage',
    urlPath: '/storage/',
    purpose: 'Cached DataFrames / RDDs, StorageLevel, Fraction Cached (%) & Memory vs Disk eviction',
  },
  {
    id: 'environment',
    label: 'Environment',
    urlPath: '/environment/',
    purpose: 'Runtime versions, effective Spark/Hadoop configs, JVM flags & JAR Classpath',
  },
  {
    id: 'executors',
    label: 'Executors',
    urlPath: '/executors/',
    purpose: 'Driver + Executors health, Storage vs Peak Exec Mem, GC red flags, Exit codes & Thread Dumps',
  },
  {
    id: 'sql',
    label: 'SQL / DataFrame',
    urlPath: '/SQL/',
    purpose: 'Catalyst Physical Plan DAG boxes, Live Operator Accumulators & Logical-to-Physical Plans',
  },
  {
    id: 'streaming',
    label: 'Streaming',
    urlPath: '/StreamingQuery/',
    purpose: 'Micro-batch Input vs Process rate, Operation phases & RocksDB State Store rows',
  },
  {
    id: 'history',
    label: 'History & REST',
    urlPath: ':18080 /api/v1',
    purpose: 'Port 4040 Jetty vs History Server 18080, Event Log compression, Thrift & Spark Connect',
  },
];

const RAW_SPARK_UI_POINTS: SparkUiPointSpec[] = [
  // ================= GLOBAL CHROME =================
  {
    id: 'global-app-header',
    pin: 'UI-01',
    tab: 'global',
    groupLabel: 'Global Header',
    title: 'App Name, App ID & Embedded Jetty Header',
    uiPath: 'Top Navbar → Spark Star + App Name + app-id',
    simpleMeaning:
      'Every SparkSession embeds an HTTP Jetty web server on the Driver showing one live application ID (`app-...`) and `.appName(...)`.',
    healthyBenchmark: 'Clear service name + Spark version matching your cluster runtime.',
    incidentWarning: 'Unnamed `pyspark-shell` or stale zombie port `:4041` when two sessions collide.',
    fixSnippet: 'SparkSession.builder.appName("OrdersSilverETL").getOrCreate()',
    chain: [
      { kind: 'code', layer: 'PySpark Driver', component: 'SparkSession.builder', detail: 'Sets spark.app.name and opens SparkContext' },
      { kind: 'engine', layer: 'Driver JVM', component: 'SparkUI + Jetty Server', detail: 'Starts HTTP handlers bound to Driver port' },
      { kind: 'listener', layer: 'Event Pipe', component: 'SparkListenerApplicationStart', detail: 'Registers appId, startTime, sparkUser' },
      { kind: 'ui', layer: 'Spark UI Chrome', component: 'Navbar Title & Version', detail: 'Renders permanent top identity bar' },
    ],
    connectedTab: { label: 'Check Configs in Environment', tab: 'environment', targetPointId: 'env-spark-props' },
  },
  {
    id: 'global-port-4040',
    pin: 'UI-02',
    tab: 'global',
    groupLabel: 'Global Header',
    title: 'Live Port :4040 vs Port :18080 Indicator',
    uiPath: 'Top Navbar → localhost:4040',
    simpleMeaning:
      'Port 4040 lives ONLY inside your running Driver process. The instant the job finishes or crashes, :4040 dies unless History Server (:18080) reads saved event logs.',
    healthyBenchmark: 'Live `:4040` while active + `spark.eventLog.enabled=true` writing zstd logs to S3/HDFS.',
    incidentWarning: '3 AM crash leaves zero UI to debug because Event Logs were disabled.',
    fixSnippet: 'spark.conf.set("spark.eventLog.enabled", "true")',
    chain: [
      { kind: 'code', layer: 'Config', component: 'spark.ui.port=4040', detail: 'Auto-increments 4041, 4042 if busy' },
      { kind: 'engine', layer: 'Driver Memory', component: 'ElementTrackingStore', detail: 'Stores live UI objects inside Driver JVM' },
      { kind: 'listener', layer: 'Log Stream', component: 'EventLoggingListener', detail: 'Writes JSON events to spark.eventLog.dir' },
      { kind: 'ui', layer: 'Web Endpoint', component: ':4040 Live / :18080 Replay', detail: 'Serves same HTML tabs live or post-mortem' },
    ],
    connectedTab: { label: 'Open History & REST Tab', tab: 'history', targetPointId: 'hist-server-18080' },
  },
  {
    id: 'global-pool-user',
    pin: 'UI-03',
    tab: 'global',
    groupLabel: 'Global Header',
    title: 'Scheduler Mode (FIFO / FAIR) & Spark User',
    uiPath: 'Top Navbar / Jobs Header → Scheduling Mode',
    simpleMeaning:
      'Shows which OS/IAM user owns the Driver and whether concurrent Python threads run sequentially (`FIFO`) or share cluster slots (`FAIR`).',
    healthyBenchmark: '`FAIR` with named `spark.scheduler.pool` when running parallel notebook/ETL queries.',
    incidentWarning: '`FIFO` causes small fast dashboard queries to wait 30 min behind 1 giant ETL.',
    fixSnippet: 'spark.sparkContext.setLocalProperty("spark.scheduler.pool", "fast_lane")',
    chain: [
      { kind: 'code', layer: 'Multi-Thread Python', component: 'ThreadPoolExecutor', detail: 'Multiple actions fire simultaneously' },
      { kind: 'engine', layer: 'TaskSchedulerImpl', component: 'FairSchedulableBuilder', detail: 'Assigns weight & minShare per pool' },
      { kind: 'listener', layer: 'Queue Allocator', component: 'Pool Manager', detail: 'Schedules tasks round-robin across pools' },
      { kind: 'ui', layer: 'Header & Stages Tab', component: 'Scheduling Mode Badge', detail: 'Displays FIFO vs FAIR + Pool column' },
    ],
    connectedTab: { label: 'See Pool Column in Stages', tab: 'stages', targetPointId: 'stages-list-table' },
  },
  {
    id: 'global-rest-api',
    pin: 'UI-04',
    tab: 'global',
    groupLabel: 'Global Header',
    title: 'JSON REST API Mirror (/api/v1/applications)',
    uiPath: 'Footer / Header → /api/v1/applications/{appId}',
    simpleMeaning:
      'Every single table and metric in Spark UI is also exposed as live JSON over REST so observability pipelines, Grafana, or Python scripts can audit slow stages automatically.',
    healthyBenchmark: 'Automated SLAs polling `/stages` for `executorRunTime` & `diskBytesSpilled`.',
    incidentWarning: 'Manually screenshotting Spark UI instead of alerting on spill/GC regressions via JSON API.',
    fixSnippet: 'curl http://driver:4040/api/v1/applications/<appId>/stages',
    chain: [
      { kind: 'code', layer: 'External Monitor', component: 'HTTP GET /api/v1/...', detail: 'Queries live Jetty or History Server' },
      { kind: 'engine', layer: 'UI Backend', component: 'ApiRootResource (JAX-RS)', detail: 'Reads AppStatusStore metrics snapshot' },
      { kind: 'listener', layer: 'KV Store', component: 'AppStatusListener', detail: 'Maintains indexed counters in LevelDB/Heap' },
      { kind: 'ui', layer: 'JSON Payload', component: 'Stages / Executors JSON', detail: 'Returns machine-readable percentiles & spill' },
    ],
    connectedTab: { label: 'Explore Port & API Details', tab: 'history', targetPointId: 'hist-rest-api' },
  },

  // ================= 1. JOBS TAB =================
  {
    id: 'jobs-summary-kpis',
    pin: 'UI-05',
    tab: 'jobs',
    groupLabel: 'Jobs Tab',
    title: 'Jobs Summary Bar (Active / Completed / Failed + Uptime)',
    uiPath: 'Jobs → Summary Strip',
    simpleMeaning:
      'Shows how long the SparkSession has been alive (`Total Uptime`) and counts every Action triggered by your code (`1 Action = 1+ Spark Jobs`).',
    healthyBenchmark: 'Active jobs completing steadily; zero Failed Jobs; Uptime matches wall execution time.',
    incidentWarning: 'Total Uptime high while Active Jobs = 0 → Driver busy listing S3, parsing Python, or calling pandas!',
    fixSnippet: 'Ensure distributed work stays inside Spark DataFrames instead of Driver Python loops.',
    chain: [
      { kind: 'code', layer: 'PySpark Action', component: 'df.write / .count()', detail: 'Breaks lazy evaluation & submits DAG' },
      { kind: 'engine', layer: 'SparkContext', component: 'runJob() → DAGScheduler', detail: 'Creates JobSubmitted event' },
      { kind: 'listener', layer: 'LiveListenerBus', component: 'SparkListenerJobStart', detail: 'Increments Active Job counter' },
      { kind: 'ui', layer: 'Jobs Summary', component: 'Uptime & Status Counters', detail: 'Updates Active / Completed / Failed badges' },
    ],
  },
  {
    id: 'jobs-event-timeline',
    pin: 'UI-06',
    tab: 'jobs',
    groupLabel: 'Jobs Tab',
    title: 'Jobs Event Timeline (Executor Join/Dead + White Gaps)',
    uiPath: 'Jobs → Collapsible Event Timeline',
    simpleMeaning:
      'A horizontal Gantt timeline plotting when Executors joined/died and when each Job started/ended. Empty WHITE gaps between Jobs reveal idle cluster time spent on the Driver!',
    healthyBenchmark: 'Continuous tight blue Job bars right after Executors register; zero executor dropouts.',
    incidentWarning: 'Red Executor Removed spikes = OOMKill 137; 10-min blank white gap = Driver stuck in S3 listing or collect().',
    fixSnippet: 'Inspect Driver Thread Dump or switch to Delta/Iceberg manifests to remove slow S3 listings.',
    chain: [
      { kind: 'code', layer: 'Cluster Scaling', component: 'Dynamic Allocation / Actions', detail: 'Requests Executors & starts Jobs' },
      { kind: 'engine', layer: 'Cluster Manager', component: 'K8s / YARN BlockManagerMaster', detail: 'Reports ExecutorAdded / ExecutorRemoved' },
      { kind: 'listener', layer: 'Driver Bus', component: 'JobStart / ExecutorAdded Events', detail: 'Timestamps millisecond spans' },
      { kind: 'ui', layer: 'Jobs Timeline', component: 'Horizontal Gantt Canvas', detail: 'Draws Executor markers & Job intervals' },
    ],
    connectedTab: { label: 'Inspect Dead Executor in Executors', tab: 'executors', targetPointId: 'exec-status-dead' },
  },
  {
    id: 'jobs-job0-aqe',
    pin: 'UI-07',
    tab: 'jobs',
    groupLabel: 'Jobs Tab',
    title: 'Job #0 Description & Multi-Job Action Split',
    uiPath: 'Jobs → Completed Jobs Table → Job 0',
    simpleMeaning:
      'One single SQL query or `.write()` can spawn multiple Spark Jobs — e.g., Job 0 gathers partition stats, reads metadata, or broadcasts a small join table before Job 1 writes data!',
    healthyBenchmark: 'Fast initial Job 0 (milliseconds–seconds) preparing broadcast or file listing.',
    incidentWarning: 'Slow Job 0 (minutes!) collecting metadata or scanning millions of tiny files.',
    fixSnippet: 'spark.sparkContext.setJobGroup("silver_orders", "Load + Broadcast Lookup")',
    chain: [
      { kind: 'code', layer: 'PySpark Join/Write', component: 'BroadcastExchange / Parquet', detail: 'Requires materializing map-side statistics first' },
      { kind: 'engine', layer: 'AdaptiveSparkPlanExec', component: 'QueryStageExec Sub-Jobs', detail: 'Triggers preliminary Spark Job #0' },
      { kind: 'listener', layer: 'Job Tracking', component: 'CallSite + JobGroup', detail: 'Captures Python filename & line number' },
      { kind: 'ui', layer: 'Jobs Table', component: 'Job #0 Row', detail: 'Shows callSite (e.g. orders_etl.py:42)' },
    ],
    connectedTab: { label: 'Trace SQL Box Behind Job #0', tab: 'sql', targetPointId: 'sql-row-link' },
  },
  {
    id: 'jobs-skipped-stage',
    pin: 'UI-08',
    tab: 'jobs',
    groupLabel: 'Jobs Tab',
    title: '`(1 skipped)` Stage Badge Inside Job Row',
    uiPath: 'Jobs Table → Stages: Succeeded / Total (skipped)',
    simpleMeaning:
      'GOOD NEWS, NOT AN ERROR! Skipped means Spark skipped recomputing an earlier Shuffle stage or `.cache()` block because an earlier Job already saved those blocks on Executor disks/RAM.',
    healthyBenchmark: 'Skipped stages appear when sharing common ETL prefixes across two Actions or checkpoints.',
    incidentWarning: 'Wait: if you assumed an upstream transformation re-ran cleanly after mutating inputs, shuffle reuse bypasses it!',
    fixSnippet: 'Reuse DataFrames cleanly or use df.localCheckpoint() to cut massive lineage chains intentionally.',
    chain: [
      { kind: 'code', layer: 'Repeated Action', component: 'Job #1 reuses upstream df', detail: 'Queries same ShuffleMapStage dependency' },
      { kind: 'engine', layer: 'DAGScheduler', component: 'getMissingParentStages()', detail: 'Checks MapOutputTracker for existing blocks' },
      { kind: 'listener', layer: 'Stage Marking', component: 'StageCompleted (Skipped)', detail: 'Records stage reuse without launching tasks' },
      { kind: 'ui', layer: 'Jobs & Stages UI', component: '(1 skipped) Amber Pill', detail: 'Proves Spark saved cluster work via block reuse' },
    ],
    connectedTab: { label: 'Check Cached Blocks in Storage', tab: 'storage', targetPointId: 'storage-rdd-name' },
  },
  {
    id: 'jobs-progress-bar',
    pin: 'UI-09',
    tab: 'jobs',
    groupLabel: 'Jobs Tab',
    title: 'Task Progress Bar (`Completed / Active / Failed`)',
    uiPath: 'Jobs & Stages → Tasks Progress Column',
    simpleMeaning:
      'Visual fraction of all Tasks across the Job: Sky-blue = Completed, Dark-teal = Active running right now, Red = Failed retries. Stalling at `1999 / 2000` is classic Skew!',
    healthyBenchmark: 'Smooth rapid sweep from 0% → 100% with zero red failure slices.',
    incidentWarning: 'Frozen at 99% (`1999/2000`) for 40 minutes → 1 straggler task handling a giant skewed key.',
    fixSnippet: 'spark.conf.set("spark.sql.adaptive.skewJoin.enabled", "true")',
    chain: [
      { kind: 'code', layer: 'TaskSet Execution', component: '2000 Partitions Launched', detail: 'Executors send periodic heartbeat updates' },
      { kind: 'engine', layer: 'TaskSetManager', component: 'numSuccessfulTasks / active', detail: 'Counts finished, running, failed attempts' },
      { kind: 'listener', layer: 'UI Store', component: 'JobProgressListener', detail: 'Aggregates live task counts per Job & Stage' },
      { kind: 'ui', layer: 'Progress Widget', component: 'CSS Multi-Segment Bar', detail: 'Paints Blue completed + Emerald active + Red failed' },
    ],
    connectedTab: { label: 'Inspect Stuck Stage #2 Detail', tab: 'stages', targetPointId: 'stages-percentiles' },
  },
  {
    id: 'jobs-stage-dag',
    pin: 'UI-10',
    tab: 'jobs',
    groupLabel: 'Jobs Tab · DAG Visualization',
    title: 'Multi-Stage Job DAG (Stage Boundaries + Shuffle Cuts + Skipped Stage)',
    uiPath: 'Jobs → Job #1 DAG Visualization (/jobs/job/?id=1)',
    simpleMeaning:
      'Draws the whole cluster execution plan for ONE Spark Action (`df.write()`): Stage 0 reads & broadcasts lookup rows, Stage 1 is skipped/reused from an earlier Shuffle/cache, and both feed across the purple Shuffle Boundary into Stage 2!',
    healthyBenchmark: 'Fewer Shuffle Cuts, Stage 1 reused/skipped cleanly, and parallel upstream branches converging smoothly.',
    incidentWarning: 'Dozens of chained Shuffle Cuts in one Job (repeated unnecessary `.repartition()`) or huge stalled Stage 2 after narrow Stage 0.',
    fixSnippet: 'Cut multi-minute recursive Job DAGs with df.localCheckpoint(eager=True) or filter rows before joining.',
    chain: [
      { kind: 'code', layer: 'Action Trigger', component: 'orders.join(cust).write()', detail: 'DAGScheduler walks lineage backward from write sink' },
      { kind: 'engine', layer: 'DAGScheduler', component: 'createShuffleDependencyTree()', detail: 'Breaks narrow chains at every Shuffle into Stages 0, 1, 2' },
      { kind: 'listener', layer: 'Stage Graph Bus', component: 'SparkListenerJobStart.stageInfos', detail: 'Exports parentStageIds + RDD operation scopes' },
      { kind: 'ui', layer: 'Job Page DAG', component: 'Multi-Stage DAG Graph', detail: 'Draws blue active stages, grey skipped stages & arrows' },
    ],
    connectedTab: { label: 'Drill Into Stage #2 DAG Detail', tab: 'stages', targetPointId: 'dag-dark-blue-codegen' },
  },

  // ================= 2. STAGES TAB & STAGE DETAIL =================
  {
    id: 'stages-list-table',
    pin: 'UI-10',
    tab: 'stages',
    groupLabel: 'Stages Overview',
    title: 'All Stages Summary (Active / Pending / Skipped / Failed + Pools)',
    uiPath: 'Stages → Top Summary & Stage Table',
    simpleMeaning:
      'A Stage is created every time Spark hits a Wide Dependency (Shuffle / `Exchange`). Clicking any Stage ID opens the deepest debugging view in Spark.',
    healthyBenchmark: 'Balanced `Shuffle Write` ≈ `Shuffle Read`, no Failed Stages, reasonable task durations.',
    incidentWarning: '`FetchFailedException` inside a Stage triggers cascading automatic Stage Retries (`(retry 1)`).',
    fixSnippet: 'Raise spark.executor.memoryOverhead or enable External/Push Shuffle Service to stop FetchFailed.',
    chain: [
      { kind: 'code', layer: 'Wide Transformation', component: 'groupBy() / join() / repartition()', detail: 'Requires network boundary across partitions' },
      { kind: 'engine', layer: 'DAGScheduler', component: 'ShuffleMapStage / ResultStage', detail: 'Slices logical DAG at every ShuffleDependency' },
      { kind: 'listener', layer: 'Stage Bus', component: 'StageSubmitted / StageCompleted', detail: 'Tracks Input, Output, Shuffle Read/Write' },
      { kind: 'ui', layer: 'Stages Table', component: 'Stage ID Rows + Pool', detail: 'Links directly into Stage #2 Detail Inspector' },
    ],
  },
  {
    id: 'dag-light-blue-rdd',
    pin: 'UI-11',
    tab: 'stages',
    groupLabel: 'Stage DAG Visualization',
    title: 'Light Blue Operator Box (Standard RDD / Scan Stage)',
    uiPath: 'Stage Detail → DAG Visualization → Light Blue Box',
    simpleMeaning:
      'Represents a single un-fused Spark operator boundary inside the Stage DAG (such as scanning Parquet, evaluating Python UDFs, or exchange boundaries).',
    healthyBenchmark: 'Short narrow operator steps feeding quickly into WholeStageCodegen scopes.',
    incidentWarning: 'Long chain of separate light-blue Python UDF / RDD operators with no Dark Blue Codegen box = slow JVM-Python pickling!',
    fixSnippet: 'Replace Python row UDFs with native spark.sql.functions or Pandas Vectorized Arrow UDFs.',
    chain: [
      { kind: 'code', layer: 'Operator API', component: 'spark.read.parquet() / udf()', detail: 'Operators outside Java WholeStageCodegen' },
      { kind: 'engine', layer: 'Execution Engine', component: 'BatchEvalPythonExec / FileScan', detail: 'Runs row-by-row or Arrow batch boundary' },
      { kind: 'listener', layer: 'Graph Builder', component: 'RDDOperationGraph', detail: 'Serializes DAG tree nodes + scopes' },
      { kind: 'ui', layer: 'Stage DAG Box', component: 'Light Blue Border Box', detail: 'Marks non-fused physical operator scope' },
    ],
  },
  {
    id: 'dag-dark-blue-codegen',
    pin: 'UI-12',
    tab: 'stages',
    groupLabel: 'Stage DAG Visualization',
    title: 'Dark Blue Wrapper Box (`WholeStageCodegen *(2)`)',
    uiPath: 'Stage Detail → DAG Visualization → Dark Blue Scope',
    simpleMeaning:
      'Tungsten fused multiple operators (Scan + Filter + Project + HashAggregate) into ONE raw hand-compiled Java `while` loop — no object allocation per row!',
    healthyBenchmark: 'Most filters, projections, and hash joins sit inside Dark Blue `*(N)` boxes.',
    incidentWarning: 'Complex nested expressions disabling `WholeStageCodegen` force slow Volcano virtual iterator calls.',
    fixSnippet: 'Check `df.explain()` for `*(1)` / `*(2)` markers confirming WholeStageCodegen compiled cleanly.',
    chain: [
      { kind: 'code', layer: 'DataFrame Ops', component: '.filter().withColumn().agg()', detail: 'Chained Catalyst SQL operators' },
      { kind: 'engine', layer: 'Tungsten Compiler', component: 'Janino Java Bytecode Gen', detail: 'Collapses operators into single CPU register loop' },
      { kind: 'listener', layer: 'DAG Scope Tag', component: 'WholeStageCodegenExec(2)', detail: 'Wraps child scopes inside Stage graph' },
      { kind: 'ui', layer: 'Stage DAG Scope', component: 'Dark Blue Dashed Container', detail: 'Highlights fused fast path in DAG diagram' },
    ],
    connectedTab: { label: 'See Codegen Metrics in SQL Tab', tab: 'sql', targetPointId: 'sql-join-codegen' },
  },
  {
    id: 'dag-green-cache-dot',
    pin: 'UI-13',
    tab: 'stages',
    groupLabel: 'Stage DAG Visualization',
    title: 'Green Filled Circle (Cached / Persisted RDD Shortcut)',
    uiPath: 'Stage Detail → DAG Visualization → Green Circle',
    simpleMeaning:
      'Marks where Spark hit an already-`.cache()`d or `.persist()`ed partition in Executor RAM/Disk so upstream lineage computations didn’t need to re-run!',
    healthyBenchmark: 'Green circle on hot reused tables with 100% Fraction Cached.',
    incidentWarning: 'Green circle missing or recomputing slowly when cache was partially evicted from Storage!',
    fixSnippet: 'Verify 100% cache retention in Storage tab and call `unpersist()` as soon as reuse finishes.',
    chain: [
      { kind: 'code', layer: 'Caching API', component: 'df.persist(StorageLevel...)', detail: 'Flags DataFrame for BlockManager retention' },
      { kind: 'engine', layer: 'BlockManager', component: 'MemoryStore / DiskStore', detail: 'Serves cached partition directly to tasks' },
      { kind: 'listener', layer: 'RDD Graph', component: 'isCached=true metadata', detail: 'Marks node storage status in DAG scope' },
      { kind: 'ui', layer: 'Stage DAG Dot', component: 'Filled Emerald Dot', detail: 'Shows exact partition cache hit point' },
    ],
    connectedTab: { label: 'Verify Partition Ratio in Storage', tab: 'storage', targetPointId: 'storage-fraction-bar' },
  },
  {
    id: 'tl-scheduler-delay',
    pin: 'UI-14',
    tab: 'stages',
    groupLabel: 'Stage Event Timeline',
    title: 'Light Blue Segment: Scheduler Delay',
    uiPath: 'Stage #2 → Event Timeline → Scheduler Delay',
    simpleMeaning:
      'Time spent by the Driver serializing the Task closure, picking an Executor core, sending the RPC message over Netty, and getting the task confirmation back.',
    healthyBenchmark: '< 5% of task duration (< 10–30 ms).',
    incidentWarning: '> 15% Scheduler Delay → massive storm of tiny 50 ms tasks (e.g., 50,000 tiny 100 KB S3 files)!',
    fixSnippet: 'spark.conf.set("spark.sql.files.maxPartitionBytes", "134217728")  # + AQE coalescePartitions',
    chain: [
      { kind: 'code', layer: 'File Count / Tasks', component: 'Too Many Small Partitions', detail: 'Queues 100k tiny TaskDescriptions on Driver' },
      { kind: 'engine', layer: 'TaskSchedulerImpl', component: 'Netty RpcEndpointRef', detail: 'Serializes & dispatches LaunchTask RPCs' },
      { kind: 'listener', layer: 'Timestamps', component: 'launchTime - executorRunTime', detail: 'Computes non-compute RPC scheduling gap' },
      { kind: 'ui', layer: 'Timeline Bar', component: 'Indigo / Light Blue Slice', detail: 'Turns big when Driver dispatch overhead dominates' },
    ],
  },
  {
    id: 'tl-task-deser',
    pin: 'UI-15',
    tab: 'stages',
    groupLabel: 'Stage Event Timeline',
    title: 'Slate/Grey Segment: Task Deserialization Time',
    uiPath: 'Stage #2 → Event Timeline → Task Deserialization',
    simpleMeaning:
      'Time spent by each Executor unpickling/deserializing your Python UDF or Java task object before processing the very first row.',
    healthyBenchmark: '< 2–3% (< 50 ms).',
    incidentWarning: '> 10% → You accidentally referenced a huge Python dictionary or ML model inside a UDF instead of using `sc.broadcast()`!',
    fixSnippet: 'bc_lookup = spark.sparkContext.broadcast(huge_dict)  # Broadcast once per Executor, not per Task!',
    chain: [
      { kind: 'code', layer: 'UDF Closure', component: 'Captured Python Dict / Model', detail: 'Re-serialized inside every single Task payload' },
      { kind: 'engine', layer: 'Executor Launch', component: 'ClosureSerializer.deserialize()', detail: 'Unpacks massive compressed task bytes on CPU' },
      { kind: 'listener', layer: 'TaskMetrics', component: 'executorDeserializeTime', detail: 'Captured before iterator opens first partition row' },
      { kind: 'ui', layer: 'Timeline Bar', component: 'Slate Grey Slice', detail: 'Spikes visibly before green Computing starts' },
    ],
  },
  {
    id: 'tl-shuffle-read-blocked',
    pin: 'UI-16',
    tab: 'stages',
    groupLabel: 'Stage Event Timeline',
    title: 'Amber/Teal Segment: Shuffle Read Blocked Time',
    uiPath: 'Stage #2 → Event Timeline → Shuffle Read Blocked Time',
    simpleMeaning:
      'Time your Task sits totally stalled waiting for remote Executors to send shuffle blocks over the network (`FetchWaitTime`).',
    healthyBenchmark: '< 10% of task time.',
    incidentWarning: '> 25% blocked waiting → saturated cluster NICs, Mapper NVMe disk thrashing, or overloaded remote Executors.',
    fixSnippet: 'Raise spark.reducer.maxSizeInFlight=96m or enable spark.shuffle.push.enabled=true (Push-Based Shuffle).',
    chain: [
      { kind: 'code', layer: 'Post-Shuffle Task', component: 'Reducer Reading Partitions', detail: 'Must fetch key buckets from 100+ Mappers' },
      { kind: 'engine', layer: 'Netty BlockTransfer', component: 'ShuffleBlockFetcherIterator', detail: 'Streams remote .data segments over TCP' },
      { kind: 'listener', layer: 'ShuffleReadMetrics', component: 'fetchWaitTime', detail: 'Counts milliseconds spent blocked on empty queue' },
      { kind: 'ui', layer: 'Timeline Bar', component: 'Amber Blocked Slice', detail: 'Exposes network/mapper disk fetch starvation' },
    ],
  },
  {
    id: 'tl-exec-compute',
    pin: 'UI-17',
    tab: 'stages',
    groupLabel: 'Stage Event Timeline',
    title: 'Green Segment: Executor Computing Time',
    uiPath: 'Stage #2 → Event Timeline → Executor Computing',
    simpleMeaning:
      'Pure productive CPU work — scanning columns, filtering predicates, probing hash tables, evaluating expressions, or sorting records.',
    healthyBenchmark: '75%–90%+ green! Means cluster dollars are buying actual computation, not overhead.',
    incidentWarning: 'Tiny green sliver (< 30%) surrounded by Red GC, Amber Shuffle Wait, or Blue Scheduler Delay.',
    fixSnippet: 'Tune shuffle partitions, memory overhead & vectorization until green compute > 75%.',
    chain: [
      { kind: 'code', layer: 'Row Execution', component: 'Project / Filter / Join Loop', detail: 'Runs inside Tungsten WholeStageCodegen' },
      { kind: 'engine', layer: 'Executor Thread', component: 'Task.runTask() CPU Cycles', detail: 'Processes UnsafeRow buffers at L1/L2 cache speed' },
      { kind: 'listener', layer: 'TaskMetrics', component: 'executorRunTime - gc - overhead', detail: 'Isolates net useful execution milliseconds' },
      { kind: 'ui', layer: 'Timeline Bar', component: 'Emerald Green Slice', detail: 'Target dominant color of healthy pipelines' },
    ],
  },
  {
    id: 'tl-gc-time',
    pin: 'UI-18',
    tab: 'stages',
    groupLabel: 'Stage Event Timeline',
    title: 'Red Segment: JVM GC Time (Red Flag!)',
    uiPath: 'Stage #2 → Event Timeline → GC Time',
    simpleMeaning:
      'Stop-The-World Java Garbage Collection freezes! Every Executor CPU thread stops dead while the JVM hunts and sweeps dead Java heap objects.',
    healthyBenchmark: '< 5% total (`< 10%` max — turns RED in Spark UI above 10%!).',
    incidentWarning: '> 10%–30% red bar → Heap exhaustion, oversized >32 GB executor losing Compressed Oops, or RDD object churn.',
    fixSnippet: 'Keep spark.executor.memory <= 30g, use G1GC + spark.sql DataFrames (Tungsten off-heap bytes).',
    chain: [
      { kind: 'code', layer: 'Heap Allocation', component: 'RDD Objects / Uncached UDFs', detail: 'Creates millions of short/old-gen JVM objects' },
      { kind: 'engine', layer: 'JVM Garbage Collector', component: 'G1GC Humongous / Full Pause', detail: 'Freezes application threads to reclaim memory' },
      { kind: 'listener', layer: 'MXBean Counter', component: 'jvmGCTime Metric', detail: 'Polls JVM GarbageCollectorMXBean during task' },
      { kind: 'ui', layer: 'Timeline & Executors', component: 'Rose Red Bar + Red Cell', detail: 'Immediately flags JVM memory thrashing' },
    ],
    connectedTab: { label: 'Check Per-Executor GC in Executors Tab', tab: 'executors', targetPointId: 'exec-gc-red' },
  },
  {
    id: 'tl-shuffle-write-result',
    pin: 'UI-19',
    tab: 'stages',
    groupLabel: 'Stage Event Timeline',
    title: 'Yellow/Purple Segments: Shuffle Write + Result Serialization',
    uiPath: 'Stage #2 → Event Timeline → Shuffle Write & Getting Result',
    simpleMeaning:
      'Yellow = time sorting & writing `.data`/`.index` shuffle files to local Executor NVMe SSD. Purple/Orange = packing output back to Driver (zero for `.write()`, massive for `.collect()`!).',
    healthyBenchmark: 'Yellow proportional to write volume (~3–10%); Purple near `0%` on distributed writes.',
    incidentWarning: 'Huge Result Serialization / Getting Result = dangerous `.collect()` or `.toPandas()` pulling GBs into Driver.',
    fixSnippet: 'Never `.collect()` large DataFrames; write straight to Parquet/Delta or use `.limit(100)`.',
    chain: [
      { kind: 'code', layer: 'Shuffle Map / Collect', component: 'Exchange Write vs .collect()', detail: 'Partitions output into reducer buckets or Driver stream' },
      { kind: 'engine', layer: 'SortShuffleManager', component: 'BypassMerge / ExternalSorter', detail: 'Flushes sorted .data & .index files to local SSD' },
      { kind: 'listener', layer: 'TaskMetrics', component: 'writeTime + resultSerializationTime', detail: 'Tracks local SSD flush + RPC response cost' },
      { kind: 'ui', layer: 'Timeline Tail', component: 'Yellow & Violet Slices', detail: 'Shows Shuffle map flush cost or Driver pull bottleneck' },
    ],
  },
  {
    id: 'stages-percentiles',
    pin: 'UI-20',
    tab: 'stages',
    groupLabel: 'Stage Summary Percentiles',
    title: 'Summary Percentile Columns (`Min / 25th / Median / 75th / Max`)',
    uiPath: 'Stage #2 → Summary Metrics → Percentile Columns',
    simpleMeaning:
      'THE #1 SKEW DETECTOR IN SPARK! Compares fastest task (`Min`), middle task (`Median`), and slowest straggler (`Max`) across all tasks in the Stage.',
    healthyBenchmark: '`Max` within 2x–3x of `Median` (e.g., Median 2.4s vs Max 4.2s) → evenly balanced work.',
    incidentWarning: 'Median = `2.4 s` while Max = `44 min` → Classic Data Skew! One partition has 100x more rows.',
    fixSnippet: 'Isolate & salt skewed keys (`concat(key, "_", rand()%16)`) or enable AQE skewJoin optimization.',
    chain: [
      { kind: 'code', layer: 'Key Distribution', component: 'groupBy(hot_key) / join()', detail: '99% of NULL or hot keys hash to 1 partition' },
      { kind: 'engine', layer: 'Partition Hash', component: 'murmur3_hash(key) % N', detail: 'Overloads Task #187 while 199 tasks finish early' },
      { kind: 'listener', layer: 'Distribution Quantiles', component: 'Spark UI Quantile Histogram', detail: 'Computes Min / 25th / 50th / 75th / Max' },
      { kind: 'ui', layer: 'Percentile Matrix', component: 'Median vs Max Delta', detail: 'Exposes straggler skew at a single glance' },
    ],
    connectedTab: { label: 'Check AQE Skew Split in SQL Tab', tab: 'sql', targetPointId: 'sql-exchange-aqe' },
  },
  {
    id: 'stages-spill-metrics',
    pin: 'UI-21',
    tab: 'stages',
    groupLabel: 'Stage Summary Percentiles',
    title: 'Spill (Memory) vs Spill (Disk) & Remote vs Local Shuffle Bytes',
    uiPath: 'Stage #2 → Summary Metrics → Spill & Shuffle Rows',
    simpleMeaning:
      '`Spill (Memory)` = RAM size of deserialized rows before Tungsten panicked and wrote to disk; `Spill (Disk)` = compressed bytes actually dumped onto local NVMe SSD. Both slow jobs 5x–20x!',
    healthyBenchmark: 'Spill (Memory) = `0 B` and Spill (Disk) = `0 B`.',
    incidentWarning: '72 GB Mem / 29 GB Disk Spill on Max column → Tungsten Execution Memory Pool overflowed mid-sort/join!',
    fixSnippet: 'Increase partition count (more smaller chunks) or increase spark.executor.memory / memory.fraction.',
    chain: [
      { kind: 'code', layer: 'Heavy Sort / HashAgg', component: 'Wide Partition Exceeds RAM', detail: 'Rows exceed Executor Tungsten task share' },
      { kind: 'engine', layer: 'Unified Memory Mgr', component: 'UnsafeExternalSorter.spill()', detail: 'Sorts in-memory buffer & flushes LZ4 run to SSD' },
      { kind: 'listener', layer: 'TaskMetrics', component: 'memoryBytesSpilled / diskBytesSpilled', detail: 'Tracks exact bytes spilled per task attempt' },
      { kind: 'ui', layer: 'Spill Metric Row', component: 'Spill (Memory / Disk) Cells', detail: 'Non-zero value pinpoints memory exhaustion' },
    ],
    connectedTab: { label: 'See Active Spill Stack in Thread Dump', tab: 'executors', targetPointId: 'exec-thread-dump' },
  },
  {
    id: 'stages-tasks-table',
    pin: 'UI-22',
    tab: 'stages',
    groupLabel: 'Stage Tasks Table',
    title: 'Tasks Table (`Attempt` Retries & `Locality Level` Column)',
    uiPath: 'Stage #2 → Tasks Table → Index / Attempt / Locality',
    simpleMeaning:
      'Every individual Task row! `Attempt` > 0 shows retries or Speculative Execution racing a straggler (`KILLED`). `Locality Level` shows data closeness (`PROCESS_LOCAL` fastest → `ANY` network/S3).',
    healthyBenchmark: '`Attempt = 0`, `Status = SUCCESS`, `PROCESS_LOCAL` for cached tables (`ANY` normal for S3 Parquet).',
    incidentWarning: 'Attempt 0 `FAILED` (`FetchFailedException` / `ExecutorLost`) + Attempt 1 spawned on another host.',
    fixSnippet: 'If 1 task lags consistently, enable spark.speculation=true ONLY for idempotent stages.',
    chain: [
      { kind: 'code', layer: 'Partition Scheduling', component: '1 Partition = 1 Task', detail: 'Scheduler prefers co-located Executor cores' },
      { kind: 'engine', layer: 'TaskSetManager', component: 'Delay Scheduling + Speculation', detail: 'Assigns PROCESS_LOCAL → NODE_LOCAL → RACK → ANY' },
      { kind: 'listener', layer: 'Task Events', component: 'TaskStart / TaskEnd Attempt #', detail: 'Logs each attempt status, host & error message' },
      { kind: 'ui', layer: 'Per-Task Table', component: 'Tasks List Rows', detail: 'Reveals failing nodes, retries & killed clones' },
    ],
  },

  // ================= 3. STORAGE TAB =================
  {
    id: 'storage-rdd-name',
    pin: 'UI-23',
    tab: 'storage',
    groupLabel: 'Storage Tab',
    title: 'Cached RDD / InMemoryTableScan Entry Name',
    uiPath: 'Storage → RDD Name Column',
    simpleMeaning:
      'Every `.cache()` or `.persist()` registers a compressed Tungsten columnar `InMemoryTableScan` block here (with optional `.setName("orders_clean")` / SQL query string).',
    healthyBenchmark: 'Only reused intermediate tables appear here, cleanly unpersisted once finished.',
    incidentWarning: 'Forgotten stale `.cache()` DataFrames silently hogging GBs of Storage Memory!',
    fixSnippet: 'df.unpersist(blocking=True) as soon as downstream reuse steps complete.',
    chain: [
      { kind: 'code', layer: 'Caching Call', component: 'df.cache() + First Action', detail: 'Lazy until first Action materializes partitions' },
      { kind: 'engine', layer: 'InMemoryRelation', component: 'Columnar Batch Compression', detail: 'Encodes columns using Spark in-memory codecs' },
      { kind: 'listener', layer: 'BlockManager', component: 'RDDStored / BlockUpdated', detail: 'Registers partition block IDs with Driver master' },
      { kind: 'ui', layer: 'Storage Row', component: 'InMemoryTableScan Link', detail: 'Click row to inspect Executor-by-Executor placement' },
    ],
  },
  {
    id: 'storage-level-badge',
    pin: 'UI-24',
    tab: 'storage',
    groupLabel: 'Storage Tab',
    title: 'Storage Level (`MEMORY_AND_DISK`, Deserialized, 1x Replicated)',
    uiPath: 'Storage → Storage Level Column',
    simpleMeaning:
      'Tells you WHERE cached blocks live and HOW they are encoded: `Memory` vs `Disk`, `Deserialized` (fast CPU, larger RAM) vs `Serialized` (smaller RAM), and Replication count (`1x` vs `2x`).',
    healthyBenchmark: '`Disk Memory Deserialized 1x Replicated` (`MEMORY_AND_DISK` — PySpark DataFrame default!).',
    incidentWarning: '`MEMORY_ONLY` (no Disk fallback) drops evicted partitions completely, forcing full DAG recomputation!',
    fixSnippet: 'from pyspark import StorageLevel; df.persist(StorageLevel.MEMORY_AND_DISK_SER)',
    chain: [
      { kind: 'code', layer: 'Persist Option', component: 'StorageLevel Flag', detail: 'Selects RAM/Disk/Serialization/Replication policy' },
      { kind: 'engine', layer: 'MemoryStore', component: 'Unified Memory Eviction Policy', detail: 'Follows drop-to-disk or drop-entirely rule' },
      { kind: 'listener', layer: 'StorageStatus', component: 'RDDStorageInfo.storageLevel', detail: 'Reports exact bitmask flags to Driver' },
      { kind: 'ui', layer: 'Storage Column', component: 'Storage Level Descriptor', detail: 'Confirms actual effective persistence strategy' },
    ],
  },
  {
    id: 'storage-fraction-bar',
    pin: 'UI-25',
    tab: 'storage',
    groupLabel: 'Storage Tab',
    title: 'Cached Partitions & `Fraction Cached (%)` Progress Bar',
    uiPath: 'Storage → Cached Partitions / Fraction Cached',
    simpleMeaning:
      'Shows whether ALL partitions actually fit in cache! If Fraction Cached drops below `100%`, Spark evicted or failed to cache parts of your table.',
    healthyBenchmark: '`100%` (`200 / 200` cached partitions).',
    incidentWarning: '`71%` (`142 / 200` — 58 evicted!) → Every join using this table silently recomputes the missing 29%!',
    fixSnippet: 'Either filter columns/rows BEFORE `.cache()`, switch to `MEMORY_AND_DISK_SER`, or checkpoint to S3.',
    chain: [
      { kind: 'code', layer: 'Memory Pressure', component: 'Shuffle/Execution Needs RAM', detail: 'Execution memory borrows free Storage pool' },
      { kind: 'engine', layer: 'UnifiedMemoryMgr', component: 'Storage → Execution Eviction', detail: 'Evicts LRU cached blocks back to Disk/Drop' },
      { kind: 'listener', layer: 'Block Counter', component: 'numCachedPartitions / Total', detail: 'Tracks live block residency ratio' },
      { kind: 'ui', layer: 'Storage Gauge', component: 'Fraction Cached (%)', detail: 'Drops amber/red when cluster RAM is tight' },
    ],
    connectedTab: { label: 'Check Storage Memory in Executors', tab: 'executors', targetPointId: 'exec-memory-pool' },
  },
  {
    id: 'storage-mem-vs-disk',
    pin: 'UI-26',
    tab: 'storage',
    groupLabel: 'Storage Tab',
    title: '`Size in Memory` vs `Size on Disk` Split',
    uiPath: 'Storage → Size in Memory / Size on Disk',
    simpleMeaning:
      'Quantifies exact RAM bytes held by cached DataFrames vs how many gigabytes were forced out onto local Executor SSD/Disk.',
    healthyBenchmark: 'Size in Memory matches filtered size; `Size on Disk = 0 B`.',
    incidentWarning: 'Multi-GB `Size on Disk` means caching didn’t keep data in RAM — might as well read Parquet instead!',
    fixSnippet: 'Remember: Parquet on NVMe + Catalyst pruning is often faster than caching gigantic wide tables!',
    chain: [
      { kind: 'code', layer: 'Table Size', component: 'Cached GB > Free Storage Pool', detail: 'Exceeds (spark.memory.fraction * storage)' },
      { kind: 'engine', layer: 'BlockManager', component: 'DiskStore.putBytes()', detail: 'Moves overflow serialized blocks to spark.local.dir' },
      { kind: 'listener', layer: 'BlockStatus', component: 'memSize / diskSize Counters', detail: 'Sums byte size across all Executor stores' },
      { kind: 'ui', layer: 'Size Columns', component: 'RAM Bytes vs SSD Bytes', detail: 'Pinpoints silent disk eviction of cache' },
    ],
  },

  // ================= 4. ENVIRONMENT TAB =================
  {
    id: 'env-runtime-info',
    pin: 'UI-27',
    tab: 'environment',
    groupLabel: 'Environment Tab',
    title: 'Runtime Information (Java JVM, Scala & Python Versions)',
    uiPath: 'Environment → Runtime Information',
    simpleMeaning:
      'Ground-truth check proving the exact JVM version (e.g., Java 17 G1GC), Scala binary version (`2.13`), and Spark build actually booted on the cluster.',
    healthyBenchmark: 'Java 11 or 17 LTS with matching Scala binary across all submitted JARs.',
    incidentWarning: 'Old Java 8 GC defaults or Scala `2.12` vs `2.13` ABI mismatch crashing at runtime (`NoSuchMethodError`).',
    fixSnippet: 'Match package versions cleanly: delta-spark_2.13 for Scala 2.13 clusters!',
    chain: [
      { kind: 'code', layer: 'Cluster Image', component: 'Container / Spark-Submit Env', detail: 'Selects JAVA_HOME & Scala runtime' },
      { kind: 'engine', layer: 'Driver JVM', component: 'System.getProperty("java.version")', detail: 'Reads live runtime binary properties' },
      { kind: 'listener', layer: 'Env Update', component: 'SparkListenerEnvironmentUpdate', detail: 'Snapshots startup environment once at boot' },
      { kind: 'ui', layer: 'Environment Card', component: 'Runtime Information Table', detail: 'Guarantees exact version truth vs local laptop' },
    ],
  },
  {
    id: 'env-spark-props',
    pin: 'UI-28',
    tab: 'environment',
    groupLabel: 'Environment Tab',
    title: 'Spark Properties Table (Did Your `--conf` Actually Apply?)',
    uiPath: 'Environment → Spark Properties',
    simpleMeaning:
      'The single source of truth for EVERY Spark configuration! Half of tuning bugs happen because a cluster default or notebook session silently ignored or overrode your `.config(...)` setting.',
    healthyBenchmark: '`spark.sql.adaptive.enabled = true`, tuned `shuffle.partitions`, proper `executor.memory`.',
    incidentWarning: 'Discovering `spark.sql.shuffle.partitions = 200` when you thought your script set `2000`!',
    fixSnippet: 'Search the property name right inside Environment → Spark Properties before tuning anything.',
    chain: [
      { kind: 'code', layer: 'Config Precedence', component: 'CLI --conf → SparkConf → Code', detail: 'Runtime spark.conf.set() cannot change static JVM heap configs!' },
      { kind: 'engine', layer: 'SparkConf', component: 'Static vs Runtime Config Merge', detail: 'Locks final effective key-value map on Driver' },
      { kind: 'listener', layer: 'Env Snapshot', component: 'SparkProperties Map (Redacted)', detail: 'Redacts tokens/passwords automatically (`***`)' },
      { kind: 'ui', layer: 'Spark Props Table', component: 'Alphabetical Config List', detail: 'Shows exact active configuration values' },
    ],
  },
  {
    id: 'env-hadoop-sys',
    pin: 'UI-29',
    tab: 'environment',
    groupLabel: 'Environment Tab',
    title: 'Hadoop Properties & JVM System Properties (`-XX` Flags)',
    uiPath: 'Environment → Hadoop & System Properties',
    simpleMeaning:
      'Shows `fs.s3a.*` cloud object-store connections, timeouts, committer protocols (`magic` / `directory`), plus JVM Garbage Collector `-XX` flags.',
    healthyBenchmark: 'Active G1GC flags (`-XX:+UseG1GC`), S3A fast committer & healthy connection pool size.',
    incidentWarning: 'Default S3A `connection.maximum` too low (causing `Timeout waiting for connection from pool`) or legacy FileOutputCommitter v1.',
    fixSnippet: '--conf spark.hadoop.fs.s3a.connection.maximum=200',
    chain: [
      { kind: 'code', layer: 'Storage & JVM Args', component: 'spark.hadoop.* + extraJavaOptions', detail: 'Configures S3/GCS clients and JVM flags' },
      { kind: 'engine', layer: 'Hadoop Configuration', component: 'S3AFileSystem + JVM Args', detail: 'Controls HTTP thread pools & GC behavior' },
      { kind: 'listener', layer: 'Env Snapshot', component: 'hadoopProperties & jvmInfo', detail: 'Publishes effective S3A and GC options' },
      { kind: 'ui', layer: 'Env Accordions', component: 'Hadoop & System Tables', detail: 'Verifies S3 committers & JVM heap ergonomics' },
    ],
  },
  {
    id: 'env-classpath',
    pin: 'UI-30',
    tab: 'environment',
    groupLabel: 'Environment Tab',
    title: 'Classpath Entries (JAR Dependency Conflict Detector)',
    uiPath: 'Environment → Classpath Entries',
    simpleMeaning:
      'Lists every single `.jar` loaded onto the JVM classpath — essential when hitting mysterious `ClassNotFoundException` or `NoSuchMethodError` with Delta, Iceberg, Kafka, or AWS SDKs.',
    healthyBenchmark: 'Exactly one consistent version per library (`delta-spark_2.13-3.2.0.jar`).',
    incidentWarning: 'Two conflicting versions of `guava`, `jackson`, or `hadoop-aws` loaded simultaneously!',
    fixSnippet: 'Inspect Classpath Entries to remove duplicate JARs or pass shaded connectors.',
    chain: [
      { kind: 'code', layer: 'Dependencies', component: '--packages / --jars', detail: 'Downloads transitive Maven JARs at launch' },
      { kind: 'engine', layer: 'JVM ClassLoader', component: 'MutableURLClassLoader', detail: 'Resolves classes first-found on classpath order' },
      { kind: 'listener', layer: 'Classpath Audit', component: 'classpathEntries Map', detail: 'Records Added By User vs System Classpath' },
      { kind: 'ui', layer: 'Classpath Table', component: 'Loaded JAR Sources', detail: 'Spots conflicting library versions instantly' },
    ],
  },

  // ================= 5. EXECUTORS TAB =================
  {
    id: 'exec-driver-row',
    pin: 'UI-31',
    tab: 'executors',
    groupLabel: 'Executors Tab',
    title: 'Row 0: `driver` Entry (0 Cores · Broadcast & Collect Risk)',
    uiPath: 'Executors → Row 0 (`execId = driver`)',
    simpleMeaning:
      'The Driver appears as Executor ID `driver` with `0 Cores` because it orchestrates tasks — never computes partitions — EXCEPT when hosting `.collect()`, `.toPandas()`, or Driver-side Broadcast hashes!',
    healthyBenchmark: 'Low Peak Memory well below `spark.driver.memory`, minimal GC pause.',
    incidentWarning: 'Driver Peak Memory saturating near limit → imminent `Driver OutOfMemoryError: Java heap space`!',
    fixSnippet: 'Never `.collect()` massive tables; increase spark.driver.memory only for genuine large metadata/broadcasts.',
    chain: [
      { kind: 'code', layer: 'Driver Actions', component: '.collect() / Catalyst / Broadcast', detail: 'Allocates rows & Plan objects inside Driver JVM' },
      { kind: 'engine', layer: 'Driver JVM', component: 'Driver BlockManager + Netty', detail: 'Receives task results & coordinates broadcast hashes' },
      { kind: 'listener', layer: 'Heartbeat Poller', component: 'ExecutorMetricsUpdate(driver)', detail: 'Reports Driver heap, off-heap & GC counters' },
      { kind: 'ui', layer: 'Executors Row #0', component: 'Orange `driver` Badge', detail: 'Alerts on Driver memory pressure before crash' },
    ],
  },
  {
    id: 'exec-status-dead',
    pin: 'UI-32',
    tab: 'executors',
    groupLabel: 'Executors Tab',
    title: 'Executor `Status`: `Active` vs `DEAD (Exit Code 137 / OOMKill)`',
    uiPath: 'Executors → Status Column + Dead Toggle',
    simpleMeaning:
      'Shows live worker containers vs lost machines. `DEAD` with `Exit 137` (`SIGKILL`) almost ALWAYS means Kubernetes / YARN Linux Kernel killed the container for exceeding off-heap / Python memory limits!',
    healthyBenchmark: 'All executors `Active`, 0 Dead containers during normal runs.',
    incidentWarning: '`DEAD (Exit 137)` + cascading `FetchFailedException` across Stages → Python worker, Arrow, or Netty off-heap exceeded `memoryOverhead`!',
    fixSnippet: 'Raise spark.executor.memoryOverhead (e.g., 20%–35% of executor RAM for PySpark/UDF workloads).',
    chain: [
      { kind: 'code', layer: 'Off-Heap / Python', component: 'Python Worker + DirectByteBuffer', detail: 'Allocates OS RAM outside JVM -Xmx limit' },
      { kind: 'engine', layer: 'OS Kernel cgroups', component: 'Linux OOM Killer (SIGKILL 137)', detail: 'Container memory > (memory + memoryOverhead)' },
      { kind: 'listener', layer: 'Cluster Event', component: 'ExecutorRemoved(Reason)', detail: 'Records Exit Code 137 & triggers task/shuffle retry' },
      { kind: 'ui', layer: 'Executors Row', component: 'Rose RED DEAD Badge', detail: 'Names exact killed container + loss timestamp' },
    ],
    connectedTab: { label: 'Check Retries in Stages', tab: 'stages', targetPointId: 'stages-tasks-table' },
  },
  {
    id: 'exec-memory-pool',
    pin: 'UI-33',
    tab: 'executors',
    groupLabel: 'Executors Tab',
    title: '`Storage Memory` vs `Peak Execution Memory` (Unified Pool)',
    uiPath: 'Executors → Storage Memory & Peak Execution Memory',
    simpleMeaning:
      'Spark shares ONE unified memory box (`60%` of heap by default) between Caching (`Storage`) and Sorting/Joining (`Execution`). `Peak Exec Mem` shows how dangerously close tasks got to spilling!',
    healthyBenchmark: 'Peak Exec Memory < 70% of Storage/Exec pool limit with zero Disk Spill.',
    incidentWarning: 'Peak Exec Mem pinned at `MAX (11.4 / 11.4 GB)` → tasks constantly spilling to SSD or crashing!',
    fixSnippet: 'Increase partition count or boost executor RAM-per-core (`--executor-cores 4 --executor-memory 16g`).',
    chain: [
      { kind: 'code', layer: 'Memory Demands', component: 'Cache + Sort + HashJoin', detail: 'Compete dynamically inside spark.memory.fraction' },
      { kind: 'engine', layer: 'UnifiedMemoryMgr', component: 'ExecutionEvictsStorage()', detail: 'Tracks peak memory page allocations across cores' },
      { kind: 'listener', layer: 'Executor Metrics', component: 'OnHeapExecutionMemory Peak', detail: 'Sends watermark updates on Heartbeats' },
      { kind: 'ui', layer: 'Memory Columns', component: 'Used / Total & Peak Cells', detail: 'Shows real memory consumption per machine' },
    ],
  },
  {
    id: 'exec-gc-red',
    pin: 'UI-34',
    tab: 'executors',
    groupLabel: 'Executors Tab',
    title: '`Task Time (GC Time)` Red Alert Cell (`> 10%` Threshold)',
    uiPath: 'Executors → Task Time (GC Time) Column',
    simpleMeaning:
      'Accumulates total CPU task hours vs total JVM Garbage Collection hours on EACH Executor. Spark UI automatically paints this cell **RED** whenever `GC Time > 10%` of Task Time!',
    healthyBenchmark: 'GC Time under `3%–5%` of Task Time (`42m (1.1m)`).',
    incidentWarning: 'Single Executor at `44m (12.4m GC!)` (28%!) → Skewed hot partition or >32 GB JVM heap killing CPU.',
    fixSnippet: 'Switch G1GC tuning or eliminate object-heavy RDDs/UDFs in favor of Tungsten DataFrame expressions.',
    chain: [
      { kind: 'code', layer: 'Heavy Object Alloc', component: 'Hot Partition / Wide UDF', detail: 'Fills JVM Old Gen on one specific Executor' },
      { kind: 'engine', layer: 'Executor JVM', component: 'G1GC Full/Mixed Collection', detail: 'Pauses all 4–5 task threads on that Executor' },
      { kind: 'listener', layer: 'Executor Summary', component: 'totalDuration vs totalGCTime', detail: 'Computes percentage ratio per Executor ID' },
      { kind: 'ui', layer: 'Executors Cell', component: 'Red Highlight (`>10%`)', detail: 'Pinpoints exact machine suffering GC storms' },
    ],
  },
  {
    id: 'exec-thread-dump',
    pin: 'UI-35',
    tab: 'executors',
    groupLabel: 'Executors Tab',
    title: '`Thread Dump`, `Logs (stdout/stderr)` & `Flame Graph`',
    uiPath: 'Executors → Thread Dump / Logs / Flame Graph Links',
    simpleMeaning:
      'Live X-ray vision into a stuck Executor! Captures the exact Java stack trace line every task thread is running right now — showing whether it’s spilling, locked on S3, or burning CPU in regex!',
    healthyBenchmark: 'Clear active work stack frames progressing rapidly on each refresh.',
    incidentWarning: 'Frozen on `UnsafeExternalSorter.spill()`, `S3AInputStream.read()`, or custom `regex` loops for minutes!',
    fixSnippet: 'Always click Thread Dump on a 99% stuck Executor BEFORE killing the cluster blindly.',
    chain: [
      { kind: 'code', layer: 'Engineer Action', component: 'Click "Thread Dump" Link', detail: 'Driver fires GetThreadDump RPC to Executor' },
      { kind: 'engine', layer: 'Executor JVM', component: 'ThreadMXBean.dumpAllThreads()', detail: 'Captures live stack trace & lock states of all cores' },
      { kind: 'listener', layer: 'Direct RPC', component: 'ExecutorsTab HTTP Handler', detail: 'Streams formatted stack traces directly to browser' },
      { kind: 'ui', layer: 'Thread Dump View', component: 'Stack Frames + Flame Graph', detail: 'Reveals exact line blocking a frozen task' },
    ],
  },

  // ================= 6. SQL / DATAFRAME TAB =================
  {
    id: 'sql-row-link',
    pin: 'UI-36',
    tab: 'sql',
    groupLabel: 'SQL / DataFrame Tab',
    title: 'SQL Execution ID & Linked `Job IDs` Cross-Reference',
    uiPath: 'SQL / DataFrame → Query Table (ID + Job IDs)',
    simpleMeaning:
      'Lists every DataFrame / Spark SQL query (`#0`, `#1`, ...) and explicitly links which Spark `Jobs` (`0, 1`) it spawned — uniting SQL logical intent with physical cluster execution!',
    healthyBenchmark: 'Concise readable Description + direct click-through to physical operator metrics.',
    incidentWarning: '100+ separate SQL rows for tiny iterations → Driver loop anti-pattern running 1 row/query at a time!',
    fixSnippet: 'Batch transformations inside ONE DataFrame plan rather than firing `.count()` inside a Python `for` loop.',
    chain: [
      { kind: 'code', layer: 'DataFrame Action', component: 'orders.join(...).write...', detail: 'Triggers QueryExecution tracker on Driver' },
      { kind: 'engine', layer: 'SQLExecution.withNewExecutionId', component: 'QueryExecution + Catalyst', detail: 'Wraps child Spark Jobs under one SQL Execution ID' },
      { kind: 'listener', layer: 'SQL Listener', component: 'SparkListenerSQLExecutionStart', detail: 'Records logical+physical plans & Job ID bindings' },
      { kind: 'ui', layer: 'SQL Table Row', component: 'SQL # → Jobs (0, 1) Links', detail: 'Bridges SQL UI tab cleanly to Jobs & Stages tabs' },
    ],
    connectedTab: { label: 'Jump to Spawned Job #0 / #1', tab: 'jobs', targetPointId: 'jobs-job0-aqe' },
  },
  {
    id: 'sql-filescan-pruning',
    pin: 'UI-37',
    tab: 'sql',
    groupLabel: 'SQL Physical Operator Boxes',
    title: '`FileScan parquet` Live Box (`files read` vs `files pruned`)',
    uiPath: 'SQL Execution → FileScan parquet Operator Card',
    simpleMeaning:
      'Proves whether Partition Pruning, Parquet Min/Max RowGroup skipping, or Delta Data Skipping actually saved I/O! Shows exact `output rows`, `files read`, `files pruned`, `metadata time`, and `scan time`.',
    healthyBenchmark: 'Huge `files pruned` (`93%+`), fast `metadata time`, lean `number of output rows`.',
    incidentWarning: '`files pruned: 0` on filtered table + high `scan time` → Function wrapped around partition column (`year(dt) == 2026`) killed pruning!',
    fixSnippet: 'Filter directly with `dt >= "2026-01-01"` so Catalyst pushes partition & Z-Order predicates to Parquet.',
    chain: [
      { kind: 'code', layer: 'Filter Predicate', component: '.filter("date >= 2026-01-01")', detail: 'Catalyst pushes filter down into DataSourceScan' },
      { kind: 'engine', layer: 'Parquet / Delta Reader', component: 'Partition & Min/Max Footer Skip', detail: 'Skips 4,188 irrelevant S3 files without opening' },
      { kind: 'listener', layer: 'SQLMetrics', component: 'numFiles / numFilesPruned', detail: 'Accumulates file & row counters across executors' },
      { kind: 'ui', layer: 'SQL Operator Card', component: 'Scan parquet Metrics Box', detail: 'Confirms exact byte & file savings live' },
    ],
  },
  {
    id: 'sql-exchange-aqe',
    pin: 'UI-38',
    tab: 'sql',
    groupLabel: 'SQL Physical Operator Boxes',
    title: '`Exchange` & AQE Reoptimization (`2000 → 28 partitions`)',
    uiPath: 'SQL Execution → Exchange + AQEShuffleRead Boxes',
    simpleMeaning:
      'Every `Exchange` box is a network Shuffle boundary! When Adaptive Query Execution (`AQE`) runs, you literally see `AQEShuffleRead` shrinking wasted partitions (e.g. `2000 → 28`) or splitting skewed ones!',
    healthyBenchmark: 'Moderate shuffle written + AQE coalescing empty partitions cleanly.',
    incidentWarning: 'Multi-TB Shuffle Write inside Exchange before an early `.filter()` or unnecessary `.repartition()`.',
    fixSnippet: 'Filter BEFORE joining/grouping and set spark.sql.adaptive.coalescePartitions.enabled=true.',
    chain: [
      { kind: 'code', layer: 'Shuffle Boundary', component: 'join() / groupBy()', detail: 'Inserts Exchange hashpartitioning node' },
      { kind: 'engine', layer: 'AQE Coordinator', component: 'CoalesceShufflePartitions', detail: 'Inspects Stage #0 shuffle sizes at runtime' },
      { kind: 'listener', layer: 'Driver Plan Update', component: 'SQLAdaptiveExecutionUpdate', detail: 'Rewrites UI graph live with AQEShuffleRead' },
      { kind: 'ui', layer: 'Exchange Box', component: 'Shuffle Bytes + AQE Delta', detail: 'Shows live partition coalescing & skew splits' },
    ],
    connectedTab: { label: 'Inspect Shuffle Stage Detail', tab: 'stages', targetPointId: 'stages-spill-metrics' },
  },
  {
    id: 'sql-join-codegen',
    pin: 'UI-39',
    tab: 'sql',
    groupLabel: 'SQL Physical Operator Boxes',
    title: '`BroadcastHashJoin *(2)` vs `SortMergeJoin` Metric Box',
    uiPath: 'SQL Execution → Join Operator Card',
    simpleMeaning:
      'Reveals WHICH physical join algorithm Catalyst + AQE actually executed (`BroadcastHashJoin` fast zero-shuffle lookup vs `SortMergeJoin` full network sort+shuffle), plus build time & data size!',
    healthyBenchmark: '`BroadcastHashJoin` for lookup tables < `autoBroadcastJoinThreshold`; `WholeStageCodegen *(N)` active.',
    incidentWarning: '`BroadcastNestedLoopJoin` (Cartesian full scan!) or giant 500x row explosion in `output rows`!',
    fixSnippet: 'Avoid non-equi OR join keys causing NestedLoopJoin; verify join keys have no fan-out duplicates.',
    chain: [
      { kind: 'code', layer: 'Join Expression', component: 'orders.join(customers, "id")', detail: 'Evaluated statically & dynamically via AQE' },
      { kind: 'engine', layer: 'JoinSelection', component: 'BHJ / SMJ / SHJ Planner', detail: 'Chooses Broadcast if side <= 10MB (default)' },
      { kind: 'listener', layer: 'SQLAccumulator', component: 'numOutputRows / dataSize / time', detail: 'Tracks hash table build & output row multiplication' },
      { kind: 'ui', layer: 'Join Operator Card', component: 'BroadcastHashJoin *(2) Box', detail: 'Proves final chosen join strategy & row volume' },
    ],
  },
  {
    id: 'sql-details-plan',
    pin: 'UI-40',
    tab: 'sql',
    groupLabel: 'SQL Plan Details',
    title: 'Expandable `Details` Block (`Parsed → Analyzed → Optimized → Physical`)',
    uiPath: 'SQL Execution → Collapsible Details Text',
    simpleMeaning:
      'Prints all 4 Catalyst compiler stages plus BOTH Initial Plan (`isFinalPlan=false`) and AQE Final Plan (`isFinalPlan=true`) so you can spot every predicate pushdown, cast, or AQE join switch!',
    healthyBenchmark: '`isFinalPlan=true` at top, filters pushed inside `PushedFilters: [...]`, zero unexpected casts.',
    incidentWarning: '`isFinalPlan=false` only (AQE didn’t finalize yet) or implicit `cast(string as double)` blocking partition pruning!',
    fixSnippet: 'Inspect PushedFilters and PartitionFilters inside Details whenever pruning fails.',
    chain: [
      { kind: 'code', layer: 'AST Parser', component: 'Unresolved Logical Plan', detail: 'SQL string / PySpark AST parsed' },
      { kind: 'engine', layer: 'Catalyst Rules', component: 'Analyzer → Optimizer → Planner', detail: 'Applies ConstantFolding, Pushdown & Codegen' },
      { kind: 'listener', layer: 'Plan Serializer', component: 'SparkPlanInfo Tree', detail: 'Captures formatted explain(mode="extended")' },
      { kind: 'ui', layer: 'SQL Details Drawer', component: '4-Phase Plan Breakdown', detail: 'Exposes exact AQE before/after physical tree' },
    ],
  },

  // ================= 7. STREAMING TAB =================
  {
    id: 'stream-input-process',
    pin: 'UI-41',
    tab: 'streaming',
    groupLabel: 'Streaming Tab',
    title: '`Input Rate` vs `Process Rate` (Stability Law)',
    uiPath: 'Streaming → Input Rate & Process Rate Charts',
    simpleMeaning:
      'THE GOLDEN STREAMING LAW: `Process Rate` (rows/sec completed) MUST stay faster than `Input Rate` (rows/sec arriving from Kafka/Kinesis), otherwise your lag grows to infinity!',
    healthyBenchmark: '`Process Rate > Input Rate` (e.g. `62k/s` > `45k/s`) → zero growing backlog.',
    incidentWarning: '`Input Rate (45k/s) > Process Rate (22k/s)` → micro-batches continuously falling further behind.',
    fixSnippet: 'Remove slow UDFs, increase Executor cores, or raise maxOffsetsPerTrigger carefully alongside cluster size.',
    chain: [
      { kind: 'code', layer: 'Kafka / Source', component: 'readStream.format("kafka")', detail: 'Polls new offsets every micro-batch trigger' },
      { kind: 'engine', layer: 'MicroBatchExecution', component: 'Rate & Latency Tracker', detail: 'Divides numInputRows / triggerDurationSec' },
      { kind: 'listener', layer: 'StreamingListener', component: 'QueryProgressEvent', detail: 'Publishes StreamingQueryProgress JSON snapshot' },
      { kind: 'ui', layer: 'Streaming Graphs', component: 'Input vs Process Line Chart', detail: 'Alerts visually when processing falls behind' },
    ],
  },
  {
    id: 'stream-batch-duration',
    pin: 'UI-42',
    tab: 'streaming',
    groupLabel: 'Streaming Tab',
    title: '`Batch Duration` & `Operation Duration` Phase Breakdown',
    uiPath: 'Streaming → Batch & Operation Duration Charts',
    simpleMeaning:
      'Breaks every single micro-batch into 5 sub-phases: `getOffset`, `walCommit` (checkpoint write), `queryPlanning`, `addBatch` (actual compute), and `commitOffsets` (state commit).',
    healthyBenchmark: '`Batch Duration` smoothly below your `trigger(processingTime=...)` interval.',
    incidentWarning: 'Huge `walCommit` / `commitOffsets` → slow S3 checkpoint commits or State Store checkpoint bottleneck (not Spark compute!).',
    fixSnippet: 'Inspect Operation Duration stacked chart BEFORE blindly adding compute workers!',
    chain: [
      { kind: 'code', layer: 'Trigger Loop', component: 'processingTime("30 seconds")', detail: 'Launches periodic StreamExecution epochs' },
      { kind: 'engine', layer: 'OffsetSeqLog + State', component: 'WAL Commit & addBatch', detail: 'Writes S3 metadata log + executes batch DAG' },
      { kind: 'listener', layer: 'StreamingProgress', component: 'durationMs Map', detail: 'Logs exact ms for getOffset, walCommit, addBatch' },
      { kind: 'ui', layer: 'Operation Chart', component: 'Stacked Batch Breakdown', detail: 'Separates compute slowness from S3 WAL latency' },
    ],
  },
  {
    id: 'stream-rocksdb-state',
    pin: 'UI-43',
    tab: 'streaming',
    groupLabel: 'Streaming Tab',
    title: '`State Store` Metrics (`RocksDB` Rows, Memory & Watermark Drops)',
    uiPath: 'Streaming → Aggregation / State Store Table',
    simpleMeaning:
      'Tracks how many active keys sit in stateful windows, deduplication, or stream-stream joins. Without `.withWatermark()`, state grows forever until the cluster crashes (`OOM`)!',
    healthyBenchmark: 'Flat bounded State Rows (e.g., `4.2M bounded`) matching your Watermark eviction window + `RocksDB` enabled.',
    incidentWarning: 'State Rows climbing linearly (`4M → 40M → 148M`) → Missing `.withWatermark()` or wrong `Append` eviction condition!',
    fixSnippet: '.withWatermark("event_time", "10 minutes") + spark.sql.streaming.stateStore.providerClass = RocksDBStateStoreProvider',
    chain: [
      { kind: 'code', layer: 'Stateful Op', component: 'withWatermark().groupBy(window)', detail: 'Keeps open time windows until watermark passes' },
      { kind: 'engine', layer: 'RocksDBStateStore', component: 'Off-Heap SSTables + Changelog', detail: 'Evicts expired window keys cleanly per batch' },
      { kind: 'listener', layer: 'StateOperatorProgress', component: 'numRowsTotal / memoryUsedBytes', detail: 'Publishes state count, evicted & late-dropped rows' },
      { kind: 'ui', layer: 'State KPIs', component: 'State Rows & Memory Panel', detail: 'Catches unbounded state leaks days before crash' },
    ],
  },

  // ================= 8. HISTORY SERVER, LISTENERS & REST =================
  {
    id: 'hist-server-18080',
    pin: 'UI-44',
    tab: 'history',
    groupLabel: 'History Server & Listeners',
    title: 'Spark History Server (`:18080`) + `zstd` Rolling Event Logs',
    uiPath: 'History Server (:18080) → Application Replay & Inprogress Logs',
    simpleMeaning:
      'Replays saved JSON/zstd event logs from S3/HDFS/ADLS so all 7 Spark UI tabs remain inspectable forever after jobs succeed, fail, or scale down — and `rolling.enabled` prevents huge 100 GB streaming log files!',
    healthyBenchmark: '`eventLog.enabled=true`, `compression.codec=zstd`, `rolling.enabled=true` for streams.',
    incidentWarning: 'Live `:4040` dies on 3 AM OOM crash with no History logs; or History Server crashes parsing unrolled multi-GB single JSON log.',
    fixSnippet: '--conf spark.eventLog.rolling.enabled=true --conf spark.eventLog.compression.codec=zstd',
    chain: [
      { kind: 'code', layer: 'Session Config', component: 'spark.eventLog.dir=s3a://logs/', detail: 'Streams compressed SparkListener records continuously' },
      { kind: 'engine', layer: 'HistoryServer (:18080)', component: 'FsHistoryProvider Scanner', detail: 'Indexes completed & `.inprogress` zstd log files' },
      { kind: 'listener', layer: 'Event Replay', component: 'ReplayListenerBus → KVStore', detail: 'Reconstructs exact Jobs, Stages, SQL & Executors UI' },
      { kind: 'ui', layer: 'History Portal', component: 'Post-Mortem Full Spark UI', detail: 'Zero data loss even after cluster termination' },
    ],
  },
  {
    id: 'hist-listener-drop',
    pin: 'UI-45',
    tab: 'history',
    groupLabel: 'History Server & Listeners',
    title: '`LiveListenerBus` Queue & UI Store Retention Limits',
    uiPath: 'Driver Internal UI Pipeline → AsyncEventQueue',
    simpleMeaning:
      'All Spark UI pages are fed by `LiveListenerBus`. If a job launches 300,000 tiny tasks, the Driver event queue can overflow (`"Dropping SparkListenerEvent"`), leaving Stage/SQL tabs incomplete!',
    healthyBenchmark: 'Reasonable task counts (2–4 tasks per core, 128 MB+ partitions), `retainedJobs=1000`, `retainedTasks=100000`.',
    incidentWarning: 'Logs warning `"Dropping SparkListenerEvent because no remaining room in event queue"` + missing SQL boxes!',
    fixSnippet: 'Fix tiny partitions first; if needed set spark.scheduler.listenerbus.eventqueue.capacity=20000 + spark.ui.store.path',
    chain: [
      { kind: 'code', layer: 'Task Storm', component: '200,000+ Concurrent Tasks', detail: 'Fires millions of TaskStart / Metrics events' },
      { kind: 'engine', layer: 'Driver Bus', component: 'AsyncEventQueue (Bounded Ring)', detail: 'Drops UI events instead of crashing jobs if queue fills' },
      { kind: 'listener', layer: 'KV Store Cap', component: 'spark.ui.retainedTasks=100000', detail: 'Rolls oldest UI records into LevelDB/RocksDB disk store' },
      { kind: 'ui', layer: 'UI Completeness', component: 'Listener Drop Safeguard', detail: 'Explains why missing SQL boxes happen on huge apps' },
    ],
  },
  {
    id: 'hist-rest-api',
    pin: 'UI-46',
    tab: 'history',
    groupLabel: 'Optional Tabs & APIs',
    title: 'JDBC/ODBC Thrift Tab, Spark Connect Tab & REST API (`/api/v1`)',
    uiPath: 'Optional Top Tabs & JSON REST Endpoints',
    simpleMeaning:
      'Depending on how Spark runs, two extra tabs can appear: **JDBC/ODBC Server** (BI queries via HiveThriftServer2) and **Spark Connect** (gRPC remote clients in Spark 3.5+/4.0), plus the built-in `/api/v1` JSON API!',
    healthyBenchmark: 'Automated CI performance regression checks scraping `/api/v1/applications/{id}/allexecutors` & `/stages`.',
    incidentWarning: 'Zero visibility into shared Spark Connect / Thrift BI bottlenecks without opening these tabs.',
    fixSnippet: 'GET http://history-server:18080/api/v1/applications/<appId>/sql',
    chain: [
      { kind: 'code', layer: 'Client Modes', component: 'Spark Connect / JDBC / CLI', detail: 'Submits gRPC ExecutePlan or HiveServer2 SQL' },
      { kind: 'engine', layer: 'Spark Connect / Thrift', component: 'SparkConnectService / SQL Tab', detail: 'Hooks custom Web UI Page plugins at startup' },
      { kind: 'listener', layer: 'JAX-RS & Events', component: 'SparkListener + /api/v1', detail: 'Exposes live sessions, SQL & JSON telemetry' },
      { kind: 'ui', layer: 'Companion Views', component: 'Connect / JDBC / REST JSON', detail: 'Unifies interactive BI & remote client observability' },
    ],
  },
];

export const SPARK_UI_POINTS: SparkUiPointSpec[] = RAW_SPARK_UI_POINTS.map((p, idx) => ({
  ...p,
  pin: `UI-${String(idx + 1).padStart(2, '0')}`,
}));

export const SPARK_UI_POINT_MAP: Record<string, SparkUiPointSpec> = Object.fromEntries(
  SPARK_UI_POINTS.map((p) => [p.id, p]),
);
