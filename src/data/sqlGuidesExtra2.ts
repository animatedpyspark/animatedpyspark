import type { SqlGuideSupplement } from './sqlGuidesExtra1';

export const SQL_GUIDES_EXTRA_2: Record<string, SqlGuideSupplement> = {
  'fn-count': {
    problemStatement:
      'Need to count records, active emails, or group sizes accurately across billions of distributed rows while navigating the critical distinction between row counting vs non-null field counting.',
    whyUseIt:
      '`count("*")` executes partial counts locally on every Executor core before shuffling tiny 8-byte Long subtotals per group — scaling effortlessly to petabytes.',
    cornerCases: [
      {
        caseName: '`count("*")` vs `count(col("name"))` (The #1 Null Trap)',
        behavior:
          '`count("*")` / `count(lit(1))` counts **ALL rows including NULLs**; `count(col("name"))` counts **ONLY non-null rows**! On 1M rows where 400k names are `null`, `count("*")` = `1,000,000` while `count("name")` = `600,000`!',
      },
      {
        caseName: '`df.count()` (DataFrame Action) vs `F.count()` (Aggregation Expr)',
        behavior:
          '`df.count()` triggers an Eager Spark Action returning Python `int`; `F.count("*")` builds a lazy Column expression used inside `.agg()` / `.select()` / Windows.',
      },
      {
        caseName: 'Empty table (`0` input rows)',
        behavior:
          '`empty_df.agg(count("*"))` returns **1 row containing `0`** (`0` vs `sum` returning `NULL`), whereas `groupBy(...).count()` returns **0 rows**.',
      },
      {
        caseName: 'Conditional counting (`count(when(cond, 1))`)',
        behavior:
          'Omitting `.otherwise(...)` makes false rows `NULL` — which `count(when(status == "ERR", 1))` skips cleanly, giving single-pass conditional counts without extra joins!',
      },
    ],
  },
  'fn-count-distinct': {
    problemStatement:
      'Standard `count()` counts duplicate events/clicks per user, skewing DAU/MAU analytics unless each unique user key is deduplicated per group before counting.',
    whyUseIt:
      '`countDistinct(col)` performs exact 2-phase hash deduplication cleanly for exact BI/finance billing counts; swap to `approx_count_distinct()` when `~2%` HyperLogLog error tolerance is fine for `10x` speed!',
    cornerCases: [
      {
        caseName: 'Ignores `NULL` completely (Never counted as a distinct value!)',
        behavior:
          '`[1, 1, null, 2]` has `countDistinct` = **`2`**, NOT `3`! Unlike `dropDuplicates()` (which keeps 1 null row), `countDistinct()` excludes `null`.',
      },
      {
        caseName: 'Performance cliff: forces TWO Shuffle phases on large groups!',
        behavior:
          'Spark shuffles `(groupKey, distinctCol)` first, then `(groupKey)` unless `approx_count_distinct()` (HyperLogLog 1.5 KB sketch) is used!',
      },
      {
        caseName: 'Multi-column distinct: `countDistinct("a", "b")` stops cleanly if EITHER is NULL!',
        behavior:
          'CRITICAL SQL RULE: If row has `(a=1, b=None)`, `countDistinct("a", "b")` **skips the entire pair** because `b` is NULL!',
      },
      {
        caseName: 'Unsupported cleanly in standard Window frames',
        behavior:
          '`countDistinct().over(w)` is NOT natively supported inside ordered sliding Spark Windows! Work around with `size(collect_set().over(w))` or dense_rank math.',
      },
    ],
  },
  'fn-row-number': {
    problemStatement:
      'Self-joins (`max(ts)` -> join back) to keep the latest row per user or fetch Top-N items per category double disk scans and blow up join shuffles.',
    whyUseIt:
      '`row_number().over(Window.partitionBy(...).orderBy(...))` ranks groups cleanly in ONE Shuffle + Sort pass, enabling Spark’s `WindowGroupLimit` pre-shuffle Top-K pushdown when filtering `rn == 1` or `rn <= 3`!',
    cornerCases: [
      {
        caseName: 'Omitting `.partitionBy()` funnels 100% of rows onto 1 Executor!',
        behavior:
          '`Window.orderBy("ts")` triggers **`Exchange SinglePartition`**, pulling TB of data onto ONE core and crashing containers (`OOM`)!',
      },
      {
        caseName: 'Non-deterministic order on Ties (Must include tie-breaker!)',
        behavior:
          'Unlike `rank()`, `row_number()` NEVER repeats (`1, 2` even when timestamps tie!). Always break ties cleanly: `.orderBy(col("ts").desc(), col("id").desc())`.',
      },
      {
        caseName: '`orderBy` is MANDATORY (`Window` without `orderBy` throws `AnalysisException`)',
        behavior:
          'Spark rejects `row_number().over(Window.partitionBy("dept"))` because row numbering has no defined order without `orderBy`.',
      },
      {
        caseName: 'NULL sort placement (`asc_nulls_last` vs default `asc_nulls_first`)',
        behavior:
          'In `.orderBy("score")` ascending, `NULL` comes FIRST (`row_number = 1`) unless explicitly specifying `.asc_nulls_last()`!',
      },
    ],
  },
  'fn-rank': {
    problemStatement:
      'Competition leaderboards, bonus brackets, and Top-N reports with shared ties cannot use `row_number()` (which unfairly forces tied peers into rank 1 vs rank 2).',
    whyUseIt:
      '`rank()` assigns equal rank to identical `orderBy` values (`1, 1, 3`), cleanly reflecting how many peers strictly precede each entry in sorted order.',
    cornerCases: [
      {
        caseName: 'Leaves numeric gaps after every tie (`1, 1, 3`, NOT `1, 1, 2`!)',
        behavior:
          'To query "all employees earning the **2nd highest** salary" cleanly without getting empty output when two tie for 1st, use `dense_rank() == 2` instead of `rank() == 2`!',
      },
      {
        caseName: 'Requires `orderBy(...)` inside `WindowSpec`',
        behavior:
          'Fails Catalyst analysis if `orderBy` is omitted.',
      },
      {
        caseName: 'Multiple `NULL` values compare EQUAL and tie cleanly!',
        behavior:
          'In Spark SQL window sorting, `[null, null, 100]` yields ties for the two nulls (`[1, 1, 3]` on `asc`) — watch `.desc_nulls_last()`!',
      },
      {
        caseName: 'Combine shared `Window` specs to avoid duplicate Shuffles',
        behavior:
          'Running `rank().over(w)` + `dense_rank().over(w)` using the exact same `w` runs inside ONE single Sort & Shuffle stage.',
      },
    ],
  },
  'fn-dense-rank': {
    problemStatement:
      'Finding "Top 3 distinct price tiers" or "Nth highest salary" fails with both `row_number()` (ignores ties) and `rank()` (skips numbers `1, 1, 3`, missing `2` altogether!).',
    whyUseIt:
      '`dense_rank()` guarantees gapless sequential tier numbers (`1, 1, 2, 3`) across duplicate values inside the same sorted Window partition.',
    cornerCases: [
      {
        caseName: 'Difference between `rank()`, `dense_rank()`, and `row_number()`',
        behavior:
          'On sorted `[100, 100, 80]`: `row_number -> [1, 2, 3]`, `rank -> [1, 1, 3]`, `dense_rank -> [1, 1, 2]`.',
      },
      {
        caseName: 'Wait for Shuffle + Skew if hot keys exist in `partitionBy`',
        behavior:
          'One user/category owning millions of rows pushes all sorting for that partition key onto 1 Executor task (`UnsafeExternalRowSorter` NVMe disk spill).',
      },
      {
        caseName: 'Ties include `NULL` as rank 1 if `asc()` without `nulls_last()`',
        behavior:
          'Default `desc()` puts nulls LAST; default `asc()` puts nulls FIRST (`asc_nulls_first`). Filter out nulls before Nth-highest salary checks!',
      },
      {
        caseName: 'Does NOT accept custom arguments or frames',
        behavior:
          'Ranking functions operate strictly on the ordering keys; passing `rowsBetween` has no effect cleanly on `dense_rank`.',
      },
    ],
  },
  'fn-lag': {
    problemStatement:
      'Computing day-over-day growth, time spent between consecutive page clicks, or detecting status changes (`active -> churned`) previously required slow self-joins (`row_id == prev_row_id + 1`).',
    whyUseIt:
      '`lag("col", offset=1, default=...)` peeks backward inside an already-sorted Window buffer in one linear `O(N)` pass — completely eliminating self-join shuffles!',
    cornerCases: [
      {
        caseName: '1st row(s) of every partition return `NULL` (or custom default)',
        behavior:
          'First `offset` rows in each `partitionBy` bucket have no prior peer -> emits `NULL` unless 3rd argument default (`lag("amt", 1, 0)`) is supplied.',
      },
      {
        caseName: 'When prior value ITSELF is `NULL`, `default` is NOT used!',
        behavior:
          'SUBTLE TRAP: `lag(c, 1, 0)` returns `0` ONLY when peeking **outside partition bounds** (e.g. row 1). If row 1 actually exists with value `NULL`, row 2 gets **`NULL`** (not `0`!) — wrap `coalesce(lag(...), lit(0))` if null inputs also need fallback!',
      },
      {
        caseName: 'Negative offset acts backwards like `lead()`',
        behavior:
          'Keep `offset >= 0` on `lag` and use `lead` for forward lookaheads cleanly.',
      },
      {
        caseName: 'Requires deterministic `orderBy` for repeatable offsets',
        behavior:
          'Duplicate timestamps (`ts` tie) can swap row order randomly across runs! Always append unique `event_id` tie-breaker.',
      },
    ],
  },
  'fn-lead': {
    problemStatement:
      'Finding a user’s next action timestamp (to compute session dwell time) or building Type-2 Slowly Changing Dimensions (`valid_to = next row valid_from`) is error-prone and expensive via self-joins.',
    whyUseIt:
      '`lead("col", offset=1, default=...)` looks forward cleanly inside sorted `WindowExec` memory — zero extra self-joins and shares Shuffle/Sort cleanly with `lag()` on the same `WindowSpec`!',
    cornerCases: [
      {
        caseName: 'Last row(s) of every partition yield `NULL` unless default supplied',
        behavior:
          'For active SCD2 records (`is_current`), pass future sentinel default cleanly: `lead("eff_date", 1, "9999-12-31")`.',
      },
      {
        caseName: 'Future row having literal `NULL` still emits `NULL` (not `default`!)',
        behavior:
          '`default` applies solely when row index falls past the end of the partition (`idx + offset >= N`).',
      },
      {
        caseName: 'Offset of `0` simply returns the current row value',
        behavior:
          '`lead(col, 0)` equals `col`.',
      },
      {
        caseName: 'Partitioning bounds strictly isolate each group',
        behavior:
          'Last row of User A NEVER peeks into 1st row of User B when `partitionBy("user_id")` is set!',
      },
    ],
  },
  'fn-explode': {
    problemStatement:
      'Nested JSON order line items (`items: [...]`), event tag lists, or multi-valued user attributes sit trapped inside Array columns when downstream aggregations or SQL joins expect 1 flat row per item.',
    whyUseIt:
      '`explode()` runs locally inside each Executor core via narrow `GenerateExec` iterators (`0` initial Shuffle) to unnest Arrays and Maps (`(key, value)`) into flat rows.',
    cornerCases: [
      {
        caseName: 'SILENT DATA LOSS TRAP (`null` or empty `[]` drops entire parent row!)',
        behavior:
          'If `items` is `null` or `[]`, `explode()` **silently deletes the parent order row**! Always use **`explode_outer()`** when parent rows must survive with `null` item!',
      },
      {
        caseName: 'Multiplying 2+ array columns on the same row creates Cartesian explosion',
        behavior:
          'Do NOT select two separate `explode()` expressions simultaneously — zip aligned arrays first (`arrays_zip(a, b)`) then `explode()` ONCE!',
      },
      {
        caseName: 'Massive Cardinality Amplification crashes downstream stages',
        behavior:
          '10M rows x 100 array elements = **1 Billion duplicated parent rows** downstream! Filter or aggregate before exploding wherever possible (`transform()`/`filter()` avoids exploding completely!).',
      },
      {
        caseName: 'Exploding Maps yields TWO columns (`key`, `value`) automatically',
        behavior:
          '`df.select("id", explode("map_col"))` creates default columns `key` and `value`; alias cleanly via `.alias("k", "v")`!',
      },
    ],
  },
  'fn-array-contains': {
    problemStatement:
      'Checking if a user holds `"admin"` permission or a cart contains `"promo_code"` previously forced expensive `explode()` -> `filter()` -> `distinct()` shuffles just to answer a Yes/No check!',
    whyUseIt:
      '`array_contains(arr, val)` scans `UnsafeArrayData` inline inside `WholeStageCodegen *(1)` (`0` row duplication, `0` Shuffle) — running orders of magnitude faster than explode + dedup.',
    cornerCases: [
      {
        caseName: 'When array itself is `NULL`, returns `NULL` (NOT `False`!)',
        behavior:
          'In Spark SQL, `array_contains(None, "x")` yields **`NULL`** (`unknown`). Note `filter(~array_contains(...))` **DROPS null arrays too** unless checked via `coalesce(array_contains(...), lit(False))`!',
      },
      {
        caseName: 'Does NOT support checking `NULL` membership (`array_contains(arr, None)`)',
        behavior:
          'Checking `array_contains(arr, lit(None))` always returns `NULL` in SQL three-valued logic! Use `exists(col("arr"), lambda x: x.isNull())` (Spark 3.1+) to detect nulls inside an array.',
      },
      {
        caseName: 'Value type must match Array element type (`Int` vs `String`)',
        behavior:
          'Checking integer `5` inside `Array<String>` auto-casts or throws `DATATYPE_MISMATCH`; align types explicitly.',
      },
      {
        caseName: 'Works on Arrays ONLY — NOT Strings or Maps',
        behavior:
          'For substring search in Strings use `.contains()` / `instr()`; for Maps use `map_contains_key()`!',
      },
    ],
  },
  'fn-get-json-object': {
    problemStatement:
      'Unparsed JSON webhook strings inside Kafka/CSV dumps contain nested attributes (`$.user.address.city`) needed for filtering without converting entire schemas upfront.',
    whyUseIt:
      '`get_json_object()` invokes Spark’s zero-Python Jackson token scanner directly inside JVM Tasks to pluck one path (`$.k`) cleanly, ignoring unrelated sibling fields.',
    cornerCases: [
      {
        caseName: 'ALWAYS returns `StringType` (Numbers & Booleans come back as Strings!)',
        behavior:
          'JSON `{"qty": 5}` extracts `"5"` (`StringType`) — always `.cast("int")` or `.cast("double")` before numeric comparisons or sums!',
      },
      {
        caseName: 'Re-parses entire JSON string on EVERY call (`10 calls = 10x CPU!`)',
        behavior:
          'If extracting 3+ fields from the same JSON column, replace `10x get_json_object()` with ONE single **`from_json(col, schema)`** call for `5x–10x` faster parsing!',
      },
      {
        caseName: 'Malformed JSON or missing path quietly returns `NULL`',
        behavior:
          'Even broken JSON strings return `null` cleanly instead of crashing jobs (`PERMISSIVE` behavior).',
      },
      {
        caseName: 'Nested JSON arrays/objects return serialized JSON strings',
        behavior:
          '`get_json_object(c, "$.items")` returns `\'["a","b"]\'` as a **raw string**, NOT Spark `ArrayType`! Pair with `from_json(..., ArrayType(StringType()))` to parse into a native array.',
      },
    ],
  },
  'fn-fillna': {
    problemStatement:
      'Downstream math (`+`, `*`), ML feature scalers (`VectorAssembler` crashes on nulls!), and BI charts fail when input tables mix SQL `NULL`, IEEE `NaN`, and blanks.',
    whyUseIt:
      '`fillna()` sweeps nulls and `NaN`s cleanly across specified columns in a single narrow Catalyst `Project` pass with built-in type matching.',
    cornerCases: [
      {
        caseName: 'Strict Type Matching (`fillna(0)` ignores Strings; `fillna("N/A")` ignores Ints!)',
        behavior:
          'Calling `df.fillna("Unknown")` leaves numeric nulls completely UNCHANGED! Pass explicit dict `df.fillna({"dept": "Unknown", "salary": 0})`!',
      },
      {
        caseName: 'Catches IEEE `Float("nan")` automatically (unlike SQL `coalesce`!)',
        behavior:
          '`fillna(0.0)` turns BOTH `None` and `NaN` into `0.0` cleanly.',
      },
      {
        caseName: 'Empty strings `""` are NOT treated as missing',
        behavior:
          '`fillna("NA")` keeps `""` untouched! Always chain `df.replace("", None).fillna(...)` if empty strings count as missing.',
      },
      {
        caseName: 'Global `df.fillna(0)` without `subset=` mutates Boolean/all numeric cols unexpectedly',
        behavior:
          'Always pass explicit `subset=[...]` or dictionary keys so timestamps/IDs aren’t accidentally polluted.',
      },
    ],
  },
  'fn-drop-duplicates': {
    problemStatement:
      'At-least-once Kafka pipelines, webhook retries, and backfills inject duplicate records that inflate financial revenue sums and trigger primary-key failures on merges.',
    whyUseIt:
      '`dropDuplicates(subset=[...])` performs distributed partial + global hash deduplication without requiring full manual `groupBy` aggregations over dozens of columns.',
    cornerCases: [
      {
        caseName: 'Which non-key row survives is NON-DETERMINISTIC!',
        behavior:
          '`df.dropDuplicates(["user_id"])` keeps an arbitrary first record seen per partition! When you need the **latest** record deterministically, ALWAYS use `Window.partitionBy("user_id").orderBy(col("ts").desc())` + `row_number() == 1`!',
      },
      {
        caseName: 'Multiple `NULL` keys collapse together into 1 row!',
        behavior:
          'Unlike joins (`NULL == NULL` fails), `dropDuplicates(["k"])` treats ALL nulls as identical duplicates and outputs ONLY 1 `null` row!',
      },
      {
        caseName: 'Triggers a full Network Shuffle Exchange across cluster',
        behavior:
          'Every deduplication hashes keys across `spark.sql.shuffle.partitions`. Filter & project needed columns BEFORE calling `dropDuplicates()`!',
      },
      {
        caseName: 'Trailing spaces & case variations (`"US "` vs `"us"`) fail to dedup!',
        behavior:
          'Normalize key columns with `lower(trim(...))` prior to `dropDuplicates` so variants match.',
      },
    ],
  },
  'fn-substring': {
    problemStatement:
      'Extracting ISO year-months, bank BIN prefixes, or fixed-width mainframe record segments using complex Regex incurs 3x–5x unnecessary pattern matching CPU.',
    whyUseIt:
      '`substring(col, pos, len)` slices contiguous UTF-8 offsets directly inside `WholeStageCodegen *(1)` at wire speed with zero Regex allocation.',
    cornerCases: [
      {
        caseName: '1-BASED SQL INDEXING (`pos=1` is first char; `pos=0` acts like `1`!)',
        behavior:
          'Unlike Python slicing `s[0:3]`, SQL `substring(c, 1, 3)` starts at index `1`! Passing `pos=0` is treated identically to `1` in Spark SQL!',
      },
      {
        caseName: 'Negative `pos` counts backward from tail (`substring(c, -4, 4)`)',
        behavior:
          '`substring(lit("4111-9988"), -4, 4)` cleanly returns the last 4 characters `"9988"`.',
      },
      {
        caseName: 'Out-of-bounds `len` safely clamps to end of string',
        behavior:
          '`substring(lit("HI"), 1, 100)` returns `"HI"` cleanly (no exception); starting beyond length (`substring("HI", 10, 2)`) returns `""`.',
      },
      {
        caseName: 'Passing `pos` / `len` from another column requires `.substr()` or SQL `expr()`',
        behavior:
          'In Python `F.substring(c, pos_int, len_int)` expects integer constants! For dynamic per-row offsets use **`expr("substring(col, start_col, len_col)")`** or `c.substr(start_col, len_col)`.',
      },
    ],
  },
  'fn-round': {
    problemStatement:
      'IEEE binary floating-point ratios (`42.85714285`) clutter KPI tables, mismatch financial ledger pennies, and diverge between Python `round()` (banker’s half-even) and SQL reports.',
    whyUseIt:
      '`round(col, scale)` compiles straight into native JVM half-up decimal/double instructions (`0` shuffle) matching standard SQL `ROUND()` semantics across pipelines.',
    cornerCases: [
      {
        caseName: 'Python Built-In `round()` Name Shadowing Trap!',
        behavior:
          '`from pyspark.sql.functions import round` OVERWRITES Python’s built-in `round()`! Always alias cleanly: `from pyspark.sql.functions import round as s_round`.',
      },
      {
        caseName: 'Half-Up (`round`: `2.5 -> 3`) vs Banker’s Half-Even (`bround`: `2.5 -> 2`)',
        behavior:
          '`F.round` rounds half AWAY from zero (`2.5 -> 3`, `-2.5 -> -3`); use `F.bround` for unbiased financial half-even rounding!',
      },
      {
        caseName: 'Negative `scale` rounds LEFT of decimal point (`round(12460, -2) -> 12500`)',
        behavior:
          'Incredibly handy for bucketing salaries or timestamps cleanly into 10s, 100s, or 1000s without integer division.',
      },
      {
        caseName: 'Double binary representation drift (`round(0.285, 2) -> 0.28`!)',
        behavior:
          'In IEEE `Double`, `0.285` is actually `0.28499999999999998`, so `Double` rounding rounds down! Always cast currency columns to **`Decimal(p, s)`** BEFORE calling `round()`!',
      },
    ],
  },
  'fn-collect-list': {
    problemStatement:
      'Denormalizing user clickstreams, tag histories, or order items back into one nested array per user requires aggregating variable elements per group cleanly.',
    whyUseIt:
      '`collect_list()` (keeps order/dupes) and `collect_set()` (deduplicates) aggregate rows natively into nested Spark Arrays — pair with `struct(...)` cleanly to keep multi-column history zipped.',
    cornerCases: [
      {
        caseName: 'Non-deterministic element order across Executors!',
        behavior:
          'Parallel task completion order is random! Always wrap with `array_sort(collect_list(...))` or `array_sort(collect_list(struct("ts", "ev")))` when order matters.',
      },
      {
        caseName: 'Silently drops all `NULL` elements inside the group!',
        behavior:
          '`[1, null, 2]` collects `[1, 2]` — AND if every row in the group is `null`, returns **empty array `[]`**, NOT `null`!',
      },
      {
        caseName: 'Severe Executor JVM Heap OOM (`ObjectHashAggregateExec`) on skewed keys!',
        behavior:
          'Collecting millions of strings for 1 hot user bypasses Tungsten off-heap buffers and builds giant Java `ArrayList`s in JVM Heap -> G1GC pause & OOM! Cap Top-K with `Window row_number` first!',
      },
      {
        caseName: '`collect_set()` only supports hashable column types cleanly',
        behavior:
          'Deduplicating Maps cleanly requires arrays/structs; `collect_set` drops duplicate structs identically.',
      },
    ],
  },
  'fn-ntile': {
    problemStatement:
      'Segmenting customers into Revenue Quartiles (`Q1..Q4`), Deciles (`1..10`), or balanced parallel buckets cannot be expressed neatly with raw percentage filters without knowing partition sizes.',
    whyUseIt:
      '`ntile(N)` automatically computes exact partition row counts and distributes rows smoothly into balanced `1..N` tiers inside one `WindowExec` pass.',
    cornerCases: [
      {
        caseName: 'Uneven splits place extra remainder rows in EARLIER buckets (`5/3 -> 2, 2, 1`)',
        behavior:
          'On `5` rows into `ntile(3)`: buckets 1 & 2 get `2` rows each, bucket 3 gets `1` row (never `[1, 2, 2]`).',
      },
      {
        caseName: 'Tied values CAN split across two adjacent buckets!',
        behavior:
          '`ntile(2)` divides strictly by row position, NOT equal value — identical scores straddling the 50% boundary can land one in Bucket 1 and its tie in Bucket 2!',
      },
      {
        caseName: '`N` must be a positive integer (`<= 0` throws `IllegalArgumentException`)',
        behavior:
          'When `N` exceeds total partition rows (`ntile(10)` on `3` rows), returns `1, 2, 3` safely (never empties or divides by zero).',
      },
      {
        caseName: 'Buffers entire partition in memory to count `totalRows` first!',
        behavior:
          'Unlike streaming `row_number()`, `ntile()` MUST materialize the full sorted partition in `WindowExec` / spill disk before emitting bucket `1` for Row 1.',
      },
    ],
  },
  'fn-posexplode': {
    problemStatement:
      'Unnesting arrays where the original element order (`1st click`, `2nd click`, step index) matters loses sequence information permanently under plain `explode()`.',
    whyUseIt:
      '`posexplode()` emits TWO columns `(pos, col)` cleanly in a single `GenerateExec` pass — preserving 0-based indices (`pos=0, 1, 2...`) alongside values without adding a later `Window` shuffle!',
    cornerCases: [
      {
        caseName: 'Drops `NULL` and empty `[]` parent rows cleanly (use `posexplode_outer`!)',
        behavior:
          'Exact same data-loss trap as `explode()`: if `arr` is `null` or `[]`, parent row disappears silently unless **`posexplode_outer()`** is used (which emits `(null, null)`).',
      },
      {
        caseName: 'Default column names & `.alias(...)` multi-column tuple unpacking',
        behavior:
          '`posexplode("arr")` emits `pos` and `col` (or `(pos, key, value)` for Maps!). Alias ALL output columns via `.alias("idx", "item")` (or 3 aliases for Maps!).',
      },
      {
        caseName: '0-based `pos` resets to `0` for every new parent row',
        behavior:
          'Unlike `monotonically_increasing_id()`, `pos` strictly measures element position inside THAT row’s array (`0, 1, 2...`).',
      },
      {
        caseName: 'Map `posexplode` iteration order is insertion/storage order',
        behavior:
          'Works seamlessly on both `ArrayType` (2 cols) and `MapType` (3 cols: `pos, key, val`).',
      },
    ],
  },
  'fn-create-map': {
    problemStatement:
      'Constructing dynamic JSON-like dictionaries or unpivoting wide metric columns (`q1, q2, q3`) cleanly without slow UDFs or expensive string serialization.',
    whyUseIt:
      '`create_map(k1, v1, k2, v2)` builds contiguous `UnsafeMapData` binary structures straight in JVM memory, unlocking instant `element_at()` probing and single-pass `explode(create_map(...))` unpivots!',
    cornerCases: [
      {
        caseName: 'Even number of arguments required (`[k1, v1, k2, v2]` pairs!)',
        behavior:
          'Passing an odd number of expressions throws `AnalysisException`. Zero arguments `create_map()` creates a valid empty Map.',
      },
      {
        caseName: 'Map KEYS CANNOT BE `NULL` (`NULL_IN_MAP_KEY` runtime crash!)',
        behavior:
          'Values may be `null`, BUT a `null` key inside `create_map(col("k"), col("v"))` throws **`SparkRuntimeException: Cannot use null as map key`**!',
      },
      {
        caseName: 'All keys share 1 type; all values share 1 type!',
        behavior:
          'Mixing `Int` and `String` values inside one map casts values to Strings (or fails between Struct + Double). Explicitly `.cast("string")` heterogeneous values!',
      },
      {
        caseName: 'Duplicate keys behavior (`spark.sql.mapKeyDedupPolicy`)',
        behavior:
          'Default `EXCEPTION` in strict SQL or `LAST_WIN` (`LAST_WIN` in Spark 3+ with policy enabled): duplicate dynamic keys raise `DUPLICATED_MAP_KEY` unless configured cleanly!',
      },
    ],
  },
};
