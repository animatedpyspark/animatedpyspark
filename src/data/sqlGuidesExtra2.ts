import type { SqlGuideSupplement } from './sqlGuidesExtra1';

export const SQL_GUIDES_EXTRA_2: Record<string, SqlGuideSupplement> = {
  'fn-count': {
    problemStatement:
      'Tallying rows across ten billion distributed records sounds simple until production dashboards disagree with billing exports. Mixing up row counts with non-null field counts turns optional columns like `email` or `coupon_code` into hidden undercounts.\n\nRunning a Python loop or forcing global single-node counts drags raw rows across the network. Each executor already holds its local partition slice, so shipping full records just to count them wastes cluster I/O.\n\nYou need two behaviors in one toolkit: an exact total row counter for partition sizing, and a strict non-null field counter for data quality checks. Picking the wrong one skews SLA reports by double digits.',
    whyUseIt:
      '`count("*")` tallies local counts on every executor core like a warehouse clerk marking a sticky note per pallet, shuffling only 8-byte `Long` subtotals instead of full rows. Swap to `count(col("field"))` when you intentionally want to measure how many rows carry a non-null value.',
    cornerCases: [
      {
        caseName: '`count("*")` vs `count(col("name"))` (The Null-Counting Split)',
        behavior:
          '`count("*")` and `count(lit(1))` count **every row, even when every column is NULL**. `count(col("name"))` skips rows where `name` is `null`: on 1M rows with 400k missing names, `count("*")` reports `1,000,000` while `count("name")` reports `600,000`.',
      },
      {
        caseName: '`df.count()` (Eager Action) vs `F.count()` (Lazy Column)',
        behavior:
          '`df.count()` triggers an immediate Spark job and hands a Python `int` back to the Driver. `F.count("*")` builds a lazy Catalyst expression meant for `.agg()`, `.select()`, or window frames.',
      },
      {
        caseName: 'Empty input behavior (`agg` vs `groupBy`)',
        behavior:
          'Running `empty_df.agg(count("*"))` always emits **1 row containing `0`**, unlike `sum()` which emits `NULL`. Adding `.groupBy(...).count()` on an empty table flips that behavior and returns **0 rows**.',
      },
      {
        caseName: 'Single-pass conditional tallies (`count(when(cond, 1))`)',
        behavior:
          'Omitting `.otherwise(...)` makes non-matching rows evaluate to `NULL`, which `count()` skips automatically. You get error rates, active counts, and totals in one table scan with zero extra joins.',
      },
    ],
  },
  'fn-count-distinct': {
    problemStatement:
      'Raw `count()` treats a user clicking "Buy" twelve times as twelve separate buyers, inflating DAU and conversion metrics. Deduplicating first with `.distinct()` forces you to rewrite every downstream aggregation around a separate deduplicated stage.\n\nHere is where things get expensive: exact `countDistinct()` cannot shrink down to a single 8-byte tally during the map phase. Every executor must keep track of every unique value it saw per group before sending keys across the network. That state grows with every unique key.\n\nOn low-cardinality columns like `country`, that cost stays tiny. On 500 million unique `user_id` values grouped by day, exact distinct counting explodes shuffle traffic and memory pressure across your executors.',
    whyUseIt:
      '`countDistinct(col)` runs exact two-phase hash deduplication when billing or audit numbers cannot tolerate rounding error. When `~2%` variance is acceptable on high-cardinality IDs, `approx_count_distinct()` trades exactness for a tiny 1.5 KB HyperLogLog sketch and a single-shuffle pass.',
    cornerCases: [
      {
        caseName: 'Excludes `NULL` completely (Never treated as a distinct key)',
        behavior:
          'Given `[1, 1, null, 2]`, `countDistinct` returns **`2`**, not `3`. Unlike `dropDuplicates()`, which preserves one `null` row per group, `countDistinct()` drops `null` inputs before counting.',
      },
      {
        caseName: 'The dual-shuffle cliff vs HyperLogLog (`approx_count_distinct`)',
        behavior:
          'Exact `countDistinct(col)` forces **two shuffle exchanges** on large groups: first shuffling `(groupKey, distinctCol)` to dedup, then shuffling `(groupKey)` to sum counts. `approx_count_distinct()` folds hashes into a fixed ~1.5 KB HyperLogLog register array per group, cutting memory and removing the extra shuffle.',
      },
      {
        caseName: 'Multi-column `countDistinct("a", "b")` drops pairs if EITHER column is NULL',
        behavior:
          'Watch this SQL rule: if a row holds `(a=1, b=None)`, `countDistinct("a", "b")` **skips the entire tuple** because `b` is `null`. Wrap nullable subfields in `coalesce()` if partial pairs still count as distinct.',
      },
      {
        caseName: 'Unsupported inside Window specifications',
        behavior:
          'Spark throws `AnalysisException` for `countDistinct().over(w)` because distinct aggregation is blocked in window operators. Use `size(collect_set("col").over(w))` for small groups, or compute partition-wide distinct counts via a separate `groupBy` join.',
      },
    ],
  },
  'fn-row-number': {
    problemStatement:
      'Fetching the latest event per user or the Top-3 products per category used to push teams into ugly self-joins: aggregate `max(ts)` first, then join back to the same multi-terabyte table. That doubles your disk reads and forces two heavy network shuffles.\n\nWindow functions replace that two-step join with one sort pass per group. Think of partitioning rows into separate waiting rooms by `user_id`, lining people up by timestamp inside each room, and handing out sequential ticket numbers starting at `1`.\n\nNotice the catch when you skip the waiting-room key: dropping `.partitionBy()` collapses every room into one giant hall on a single executor. That single task pulls the entire dataset and crashes with OOM.',
    whyUseIt:
      '`row_number().over(Window.partitionBy(...).orderBy(...))` assigns strict `1, 2, 3...` sequence numbers in one shuffle-and-sort pass. Filtering `rn == 1` or `rn <= 3` triggers Spark\'s `WindowGroupLimit` optimization, keeping only the Top-K rows in a tiny heap buffer before shuffling across the cluster.',
    cornerCases: [
      {
        caseName: 'Missing `.partitionBy()` triggers `Exchange SinglePartition` OOM',
        behavior:
          'Calling `Window.orderBy("ts")` with no partition key forces Spark into **`Exchange SinglePartition`**. Every executor dumps its data onto one core, spilling terabytes to disk until the container dies.',
      },
      {
        caseName: 'Ties get arbitrary numbers without a deterministic tie-breaker',
        behavior:
          'Unlike `rank()`, `row_number()` never issues the same number twice—identical timestamps still split into `1` and `2` depending on which file split finished reading first. Append a unique tie-breaker like `.orderBy(col("ts").desc(), col("event_id").desc())` so reruns stay reproducible.',
      },
      {
        caseName: 'Cardinality skew inside `.partitionBy()` stalls straggler tasks',
        behavior:
          'If one bot `user_id` or `NULL` key holds 80% of all rows, hashing routes every one of those rows to a single executor task. Check Spark UI Stage details for one task running 50x longer than peers and spilling through `UnsafeExternalRowSorter`.',
      },
      {
        caseName: 'Default `NULL` sort order puts `NULL` at `row_number = 1` on `asc()`',
        behavior:
          'Ascending `.orderBy("score")` defaults to `asc_nulls_first()`, handing `row_number = 1` to missing scores. Use `.asc_nulls_last()` when valid low numbers should come first.',
      },
    ],
  },
  'fn-rank': {
    problemStatement:
      'Handing out unique sequence numbers with `row_number()` breaks down the moment ties matter. On a sales leaderboard or bonus payout table, two reps with identical revenue should not get split into 1st and 2nd place based on random disk scan order.\n\n`rank()` solves fairness by giving tied peers the exact same placement, then skipping ahead by the number of ties. Think of Olympic podiums: if two sprinters tie for gold (`1, 1`), nobody wins silver, and the next runner steps onto the bronze spot (`3`).\n\nThat numeric jump catches engineers off guard when querying fixed placements like "2nd highest salary". When two rows tie at `1`, `rank() == 2` never appears at all.',
    whyUseIt:
      '`rank()` scores peers strictly by how many sorted entries sit ahead of them (`1, 1, 3`), keeping tied records equal without extra self-joins. Reuse the same `WindowSpec` object across multiple ranking columns so Catalyst executes one combined shuffle and sort.',
    cornerCases: [
      {
        caseName: 'Skips numbers after every tie (`1, 1, 3`, never `1, 1, 2`)',
        behavior:
          'Two rows tied at rank `1` push the next distinct value straight to `3`. If a query asks for the **"2nd highest salary"** and two people tie for 1st, `where(rank == 2)` returns zero rows—use `dense_rank()` for gapless tiers.',
      },
      {
        caseName: 'Requires explicit `.orderBy(...)` inside the `WindowSpec`',
        behavior:
          'Leaving out `.orderBy()` fails immediately during Catalyst analysis with `AnalysisException`. Ranking has no meaning without a sort comparator.',
      },
      {
        caseName: 'Multiple `NULL` values tie together as equal',
        behavior:
          'In Spark window sorting, `[null, null, 100]` sorted ascending produces `[1, 1, 3]` because nulls tie with each other. Switch to `.asc_nulls_last()` or `.desc_nulls_last()` when nulls belong at the bottom.',
      },
      {
        caseName: 'Sharing one `Window` spec prevents duplicate shuffles',
        behavior:
          'Computing `rank().over(w)` alongside `dense_rank().over(w)` using the exact same `w` variable lets Spark compute both metrics inside one `WindowExec` stage. Changing even the null ordering on one column splits them into two separate sorts.',
      },
    ],
  },
  'fn-dense-rank': {
    problemStatement:
      'Finding "Top 3 price tiers" or the "Nth highest earner per department" fails with both `row_number()` and `rank()`. `row_number()` arbitrarily splits identical values into separate ranks, while `rank()` leaves holes like `1, 1, 3` that break `== 2` filters.\n\n`dense_rank()` assigns tier numbers like shelf labels on a store aisle (`1, 1, 2, 3`). Every tied value shares the exact same shelf, and the next distinct value always takes the very next integer with zero gaps.\n\nWatch the physical plan when your partition key has heavy skew, though. Just like `rank()`, every row sharing a `partitionBy` value lands on one task to be sorted together before a single rank is emitted. One hot key stalls the whole stage.',
    whyUseIt:
      '`dense_rank()` locks tied peers into the same gapless tier (`1, 1, 2`) inside one `WindowExec` sort pass. It is the exact tool for "Top-K distinct values" and "Nth highest salary" queries where ties must survive together.',
    cornerCases: [
      {
        caseName: 'Side-by-side tie behavior on `[100, 100, 80]`',
        behavior:
          '`row_number()` outputs `[1, 2, 3]`; `rank()` outputs `[1, 1, 3]`; `dense_rank()` outputs `[1, 1, 2]`. Pick based on whether you want unique row counts, Olympic podium skips, or gapless value tiers.',
      },
      {
        caseName: 'Hot keys in `partitionBy` still spill through `UnsafeExternalRowSorter`',
        behavior:
          'A single high-cardinality category or default `null` key funnels millions of rows onto one executor core for sorting. When Spark UI shows one straggler task spilling gigabytes to NVMe scratch disks, filter out dummy keys or salt downstream lookups.',
      },
      {
        caseName: 'Null values claim Tier 1 under default `asc()` sorting',
        behavior:
          'Ascending sort defaults to `asc_nulls_first()`, awarding `dense_rank = 1` to `NULL`. Filter nulls out beforehand or add `.asc_nulls_last()` so missing values never hijack your Top-N tiers.',
      },
      {
        caseName: 'Ignores sliding frame boundaries (`rowsBetween` / `rangeBetween`)',
        behavior:
          'Ranking functions evaluate over the entire sorted partition regardless of frame clauses. Adding `.rowsBetween(-5, 0)` on the `WindowSpec` either throws an error or has zero effect on `dense_rank()`.',
      },
    ],
  },
  'fn-lag': {
    problemStatement:
      'Calculating day-over-day revenue deltas, time elapsed between clicks, or state changes like `trial -> paid` used to force brittle self-joins (`curr.seq == prev.seq + 1`). Joining a large event table to itself doubles storage reads and pushes massive key shuffles across the network.\n\n`lag()` trades that second table scan for a sliding lookback pointer inside an already-sorted partition buffer. As `WindowExec` walks forward through each user\'s sorted events, it keeps a rolling window of the previous `offset` rows in memory and reads backwards in `O(1)` time per row.\n\nOne boundary rule trips up even experienced engineers: the fallback `default` argument only fires when looking past the start of the partition. If the previous row exists and holds a literal `NULL`, `lag()` hands back `NULL`, not your fallback.',
    whyUseIt:
      '`lag("col", offset=1, default=...)` reads backward across sorted partition rows in a single linear pass, eliminating self-join shuffles. Sharing one `WindowSpec` lets `lag()` and `lead()` piggyback on the exact same sort stage.',
    cornerCases: [
      {
        caseName: 'Partition head rows have no predecessor and return `NULL` (or `default`)',
        behavior:
          'The first `offset` rows in each `partitionBy` bucket hit the start boundary and emit `NULL`. Pass a third argument like `lag("amt", 1, 0)` to supply a boundary default.',
      },
      {
        caseName: 'Boundary `default` does NOT replace a literal `NULL` in the prior row',
        behavior:
          'Notice the difference: `lag("amt", 1, 0)` returns `0` only on Row 1 (out of bounds). If Row 1 actually exists with `amt = NULL`, Row 2 receives **`NULL`**, not `0`—wrap with `coalesce(lag("amt", 1), lit(0))` if null values also need fallback.',
      },
      {
        caseName: 'Negative offsets flip direction',
        behavior:
          'Passing a negative integer behaves like `lead()`, reading forward instead of backward. Keep `offset >= 0` on `lag()` and switch to `lead()` for lookaheads so reviewers can read intent fast.',
      },
      {
        caseName: 'Tied timestamps scramble row history across reruns',
        behavior:
          'If two clicks share the same millisecond timestamp, Spark gives no guarantee which one lands first inside the partition. Always include a unique deterministic tie-breaker like `.orderBy("ts", "event_id")`.',
      },
    ],
  },
  'fn-lead': {
    problemStatement:
      'Measuring how long a user stayed on a page before the next click, or closing Type-2 Slowly Changing Dimension intervals (`valid_to = next.valid_from`), requires peeking one row ahead. Doing that with a self-join forces Spark to hash, shuffle, and probe billions of rows twice.\n\n`lead()` lets `WindowExec` glance forward inside its sorted partition buffer like reading the next line on a printed ledger without flipping pages. Each partition stays strictly walled off, so User A\'s final event never accidentally picks up User B\'s first event.\n\nWatch your open-ended rows at the tail of each partition. The final event has no next event, returning `NULL` unless you supply a sentinel value like `"9999-12-31"`.',
    whyUseIt:
      '`lead("col", offset=1, default=...)` peeks forward inside sorted `WindowExec` memory with zero self-joins. Pairing `lead()` and `lag()` on the exact same `WindowSpec` computes session start and end boundaries inside one single sort pass.',
    cornerCases: [
      {
        caseName: 'Last `offset` rows in every partition return `NULL` unless `default` is set',
        behavior:
          'For active SCD2 records, pass a high-water sentinel like `lead("eff_date", 1, "9999-12-31")` so current rows get an explicit open end date instead of `NULL`.',
      },
      {
        caseName: 'Literal `NULL` in the next row still outputs `NULL`, ignoring `default`',
        behavior:
          'The `default` fallback triggers strictly when `idx + offset >= partition_size`. When the next row exists and stores `NULL`, `lead()` faithfully returns `NULL`—chain `coalesce()` outside if you want both replaced.',
      },
      {
        caseName: 'Offset `0` returns the current row\'s own value',
        behavior:
          '`lead(col, 0)` evaluates to `col` without shifting. Remember that positive offsets move forward down the sort order, regardless of whether `.orderBy()` is ascending or descending.',
      },
      {
        caseName: 'Partition walls isolate neighboring groups',
        behavior:
          'With `partitionBy("user_id")`, the last row of User A never leaks into the first row of User B. Omitting `partitionBy` breaks that wall and runs one global chain across a single executor.',
      },
    ],
  },
  'fn-explode': {
    problemStatement:
      'Nested JSON payloads, shopping cart `items: [...]`, and tag arrays pack multiple child events inside a single parent record. Downstream `groupBy` aggregations and SQL joins cannot slice individual items while they stay boxed inside an Array or Map column.\n\n`explode()` acts like tearing open stacked shipping cartons on the loading dock: each executor opens a row\'s array locally via `GenerateExec` and emits one flat row per element with zero network shuffle.\n\nHere is where pipelines lose rows without raising an error: if a user\'s cart is `NULL` or an empty array `[]`, standard `explode()` tears open zero boxes and throws the parent row away. Downstream totals never show a warning.',
    whyUseIt:
      '`explode()` unnests Arrays and Maps locally inside each executor via narrow `GenerateExec` loops with zero initial shuffle. Swap to `explode_outer()` whenever parent rows with `NULL` or empty `[]` collections must survive as `(parent, null)`.',
    cornerCases: [
      {
        caseName: 'Row deletion trap: `null` or empty `[]` erases the parent row',
        behavior:
          'If `items` is `null` or `[]`, `explode()` outputs zero rows for that parent order—losing customers who had empty carts. Always use **`explode_outer()`** when parent rows must be preserved with `null` item columns.',
      },
      {
        caseName: 'Two `explode()` calls in one `.select()` trigger a Cartesian product',
        behavior:
          'Never place `explode("arr_a")` and `explode("arr_b")` in the same projection, or 5 items x 5 tags turns into 25 crossed rows (or fails Catalyst analysis depending on placement). Zip aligned arrays first via `arrays_zip("arr_a", "arr_b")` and `explode()` once.',
      },
      {
        caseName: 'Row multiplication spikes downstream shuffle and spill',
        behavior:
          '10M parent rows x 100 array items duplicates parent columns **1 billion times** into the next stage. Filter records and drop unused wide columns *before* exploding—or use higher-order `transform()` / `filter()` to stay inside the array without exploding at all.',
      },
      {
        caseName: 'Exploding a `Map` produces two default columns: `key` and `value`',
        behavior:
          '`df.select("id", explode("attrs"))` emits `key` and `value` automatically. Rename them explicitly with `.alias("attr_key", "attr_val")` so multiple maps never collide.',
      },
    ],
  },
  'fn-array-contains': {
    problemStatement:
      'Checking whether a user owns an `"admin"` role or a cart holds `"promo_code"` often tricks engineers into running `explode()` -> `filter()` -> `distinct()`. Unnesting 50 million arrays only to collapse them back down wastes massive CPU and triggers an unnecessary global shuffle.\n\n`array_contains()` skips unnesting completely. It walks directly through Spark\'s packed `UnsafeArrayData` bytes inside `WholeStageCodegen *(1)` and stops the instant it hits a match.\n\nJust watch SQL three-valued logic when arrays can be missing. If the array column itself is `NULL`, `array_contains()` returns `NULL`, not `False`. Negated filters like `~array_contains(...)` drop those null rows right along with the matches.',
    whyUseIt:
      '`array_contains(arr, val)` scans raw `UnsafeArrayData` memory inline inside each executor task with zero row duplication and zero shuffle. It answers membership checks orders of magnitude faster than explode-and-dedup.',
    cornerCases: [
      {
        caseName: 'Returns `NULL` (not `False`) when the array column itself is `NULL`',
        behavior:
          '`array_contains(None, "admin")` evaluates to **`NULL`**, so `df.filter(~array_contains("roles", "admin"))` drops rows where `roles` is `null`. Wrap with `coalesce(array_contains(...), lit(False))` when missing arrays should count as `False`.',
      },
      {
        caseName: 'Cannot search for `NULL` elements inside an array',
        behavior:
          'Calling `array_contains(col("arr"), lit(None))` always returns `NULL` under SQL three-valued logic, even when `arr` contains `[1, null]`. Use higher-order `exists(col("arr"), lambda x: x.isNull())` to detect null elements inside an array.',
      },
      {
        caseName: 'Element data types must align',
        behavior:
          'Searching for integer `5` inside `Array<String>` triggers implicit casts or throws `DATATYPE_MISMATCH`. Cast the search value to match the array element type upfront.',
      },
      {
        caseName: 'Arrays only—fails on Strings and Maps',
        behavior:
          'Use `.contains()` or `instr()` for substrings inside `StringType`, and `map_contains_key()` for checking keys inside `MapType`.',
      },
    ],
  },
  'fn-get-json-object': {
    problemStatement:
      'Raw Kafka topics and webhook logs often dump semi-structured JSON payloads into a single `StringType` column. Parsing an entire 40-field nested schema with `from_json()` feels like overkill when a downstream filter only cares about `$.event.type`.\n\n`get_json_object()` invokes Spark\'s native JVM Jackson token scanner directly inside executor tasks, walking past unrelated JSON keys until it plucks the exact path you asked for. No Python UDF serialization, and zero Python worker overhead.\n\nHere is where teams cross the performance cliff: calling `get_json_object()` ten times on the same row forces Jackson to scan and parse the exact same JSON string ten separate times. Once you pull three or more fields, single-pass `from_json()` pulls ahead by 5x–10x.',
    whyUseIt:
      '`get_json_object(col, "$.path")` uses Spark\'s JVM Jackson token scanner to extract one or two nested keys without declaring a rigid full-table schema. Switch to `from_json(col, schema)` the moment you extract three or more fields from the same payload so Spark parses each JSON string once.',
    cornerCases: [
      {
        caseName: 'Every output arrives as `StringType`—numbers and booleans lose their types',
        behavior:
          'Given `{"qty": 5, "vip": true}`, `get_json_object()` returns `"5"` and `"true"` as raw strings. Always chain `.cast("int")` or `.cast("boolean")` before running math or numeric filters, because string `"10" < "2"` evaluates `True`.',
      },
      {
        caseName: 'Repeated calls re-parse the same JSON string from scratch',
        behavior:
          'Extracting 8 fields with 8 `get_json_object()` calls multiplies CPU parsing cost by 8x on every row. Replace repeated extractions with one `from_json(col, struct_schema)` call and project subfields from the parsed struct.',
      },
      {
        caseName: 'Malformed JSON or missing paths return `NULL` without failing',
        behavior:
          'Broken JSON strings yield `NULL` under default permissive scanning rather than crashing the job. Pair with `from_json(..., {"mode": "FAILFAST"})` if corrupt payloads must halt the pipeline.',
      },
      {
        caseName: 'Nested arrays come back as serialized JSON text, not Spark Arrays',
        behavior:
          'Extracting `$.items` from `{"items": ["a", "b"]}` returns `\'["a","b"]\'` as a plain string, blocking `explode()` and `size()`. Pass that extracted string through `from_json(..., ArrayType(StringType()))` to turn it into a native Spark array.',
      },
    ],
  },
  'fn-fillna': {
    problemStatement:
      'Real ingestion tables mix SQL `NULL`, IEEE floating-point `NaN`, and empty strings `""` inside the same columns. One missed value turns downstream arithmetic (`price + tax`) into `NULL` and crashes ML `VectorAssembler` pipelines mid-training.\n\nWriting separate `coalesce()` or `when()` expressions across twenty columns bloats your projection logic. `fillna()` sweeps across matching columns in a single narrow Catalyst pass.\n\nThe surprise comes from type filtering: `fillna()` skips any column whose Spark data type does not match your replacement scalar. Passing `df.fillna("Unknown")` leaves integer and double nulls untouched.',
    whyUseIt:
      '`df.fillna(value, subset=[...])` replaces both SQL `NULL` and IEEE `NaN` in one narrow `Project` stage with zero shuffle. Pass a column-to-value dictionary (`{"dept": "Unknown", "qty": 0}`) so every column type gets its intended default.',
    cornerCases: [
      {
        caseName: 'Strict type filtering skips mismatched columns with zero warning',
        behavior:
          'Calling `df.fillna(0)` skips `StringType` columns, and `df.fillna("N/A")` skips numeric columns. Pass a typed dictionary like `df.fillna({"dept": "N/A", "salary": 0})` to cover mixed schemas.',
      },
      {
        caseName: 'Catches IEEE `NaN` automatically (unlike SQL `coalesce()`)',
        behavior:
          'SQL `coalesce()` treats `float("nan")` as a real non-null value and lets `NaN` pass straight through. `fillna(0.0)` catches both SQL `NULL` and IEEE `NaN` and converts both to `0.0`.',
      },
      {
        caseName: 'Blank strings `""` are never treated as missing',
        behavior:
          '`fillna("Unknown")` leaves `""` and `"   "` intact because empty strings are valid non-null text. Run `df.replace("", None)` or trim blanks to `NULL` before calling `fillna()`.',
      },
      {
        caseName: 'Global `df.fillna(0)` mutates unexpected numeric IDs and flags',
        behavior:
          'Omitting `subset=` fills every matching numeric or boolean column across the entire DataFrame—turning missing `user_id` or `status_code` flags into `0`. Always pass `subset=[...]` or explicit dict keys.',
      },
    ],
  },
  'fn-drop-duplicates': {
    problemStatement:
      'At-least-once Kafka consumers, API retries, and overlapping backfill runs drop duplicate events into raw bronze tables. Without deduplication, revenue totals double-count retried charges and primary-key merges fail on conflicting rows.\n\n`dropDuplicates(subset=[...])` gives you a built-in two-phase hash dedup without hand-writing a `groupBy` over thirty columns. Executors discard local key duplicates first, then shuffle remaining keys to collapse cluster-wide repeats.\n\nThink carefully before using it on mutable records like user profiles, though. `dropDuplicates(["user_id"])` keeps whichever row hits the hash table first. Tomorrow\'s rerun can easily keep a different copy.',
    whyUseIt:
      '`dropDuplicates(subset=[...])` collapses exact or key-based repeats via partial map-side dedup followed by a global key shuffle. Use it when duplicate copies are identical; switch to `Window` + `row_number()` whenever you must deterministically keep the newest record.',
    cornerCases: [
      {
        caseName: 'Non-deterministic survivor when non-key columns differ',
        behavior:
          '`df.dropDuplicates(["user_id"])` picks an arbitrary first arrival per partition, so today\'s run and tomorrow\'s rerun can keep different timestamps. Whenever you need the **latest** row, sort with `Window.partitionBy("user_id").orderBy(col("ts").desc())` and filter `row_number() == 1`.',
      },
      {
        caseName: 'All `NULL` keys collapse into a single surviving `NULL` row',
        behavior:
          'Unlike SQL joins where `NULL == NULL` fails to match, `dropDuplicates(["key"])` treats all `NULL` keys as equal duplicates and keeps only one `null` row. Filter `key.isNotNull()` beforehand if missing keys represent distinct unknown entities.',
      },
      {
        caseName: 'Always forces a full network shuffle exchange',
        behavior:
          'Spark hashes your `subset` columns across `spark.sql.shuffle.partitions` to gather identical keys onto the same task. Push `.filter()` and `.select()` before `dropDuplicates()` so you never shuffle dead rows or wide blob columns.',
      },
      {
        caseName: 'Trailing spaces and casing differences (`"US "` vs `"us"`) bypass dedup',
        behavior:
          'Byte-exact hashing treats `"US"`, `"us"`, and `"US "` as three distinct keys. Normalize keys with `lower(trim(col("country")))` prior to deduplicating dirty user inputs.',
      },
    ],
  },
  'fn-substring': {
    problemStatement:
      'Slicing fixed-width mainframe records, ISO `YYYY-MM` date prefixes, or bank BIN numbers with `regexp_extract()` drags a full regex state machine across billions of strings. That burns 3x–5x more CPU per task than fixed offset slicing needs.\n\n`substring(col, pos, len)` steps straight to the character offset inside `WholeStageCodegen *(1)` without compiling any regex pattern. One narrow pass extracts every slice at native JVM speed.\n\nWatch the indexing trap when moving back and forth from Python: Spark SQL `substring()` uses 1-based positions. Passing `pos=0` behaves identically to `pos=1` instead of raising an error.',
    whyUseIt:
      '`substring(col, pos, len)` slices fixed-position UTF-8 character ranges directly inside compiled JVM loops with zero regex overhead and zero shuffle. Use it whenever offset positions are predictable.',
    cornerCases: [
      {
        caseName: '1-based indexing (`pos=1` is the first char, and `pos=0` acts like `1`)',
        behavior:
          'Unlike Python slicing `s[0:3]`, SQL `substring(c, 1, 3)` starts at `1`. Passing `pos=0` returns the exact same slice as `pos=1` instead of shifting left or throwing an out-of-bounds error.',
      },
      {
        caseName: 'Negative `pos` counts backward from the end of the string',
        behavior:
          '`substring(lit("4111-9988"), -4, 4)` counts 4 characters back from the tail and returns `"9988"`. That avoids calling `length(c) - 4` first just to read trailing card digits or file extensions.',
      },
      {
        caseName: 'Oversized `len` clamps to the string boundary; past-end `pos` returns `""`',
        behavior:
          '`substring(lit("HI"), 1, 100)` safely returns `"HI"`, while `substring(lit("HI"), 10, 2)` returns an empty string `""` (not `NULL`). Only a `NULL` input string produces `NULL`.',
      },
      {
        caseName: 'Dynamic per-row offsets require `.substr()` or SQL `expr()`',
        behavior:
          'Python `F.substring(c, pos, len)` only accepts static integer constants for `pos` and `len`. When offsets live inside another column, call `c.substr(col("start"), col("len"))` or `expr("substring(col, start_col, len_col)")`.',
      },
    ],
  },
  'fn-round': {
    problemStatement:
      'Raw floating-point ratios (`42.85714285`) clutter executive KPI tables and trigger penny-mismatch failures in accounting reconciliations. Worse, Python\'s built-in `round()` uses banker\'s half-even rounding while Spark SQL `round()` defaults to half-up.\n\n`F.round(col, scale)` compiles straight into native JVM rounding instructions with zero Python worker calls and zero shuffle. Every executor computes identical SQL `ROUND()` outputs row by row.\n\nWatch out for two traps right out of the gate: importing `round` from `pyspark.sql.functions` overwrites Python\'s built-in `round()` in your module, and rounding IEEE `Double` currency values still hits binary drift like `0.285 -> 0.28`.',
    whyUseIt:
      '`F.round(col, scale)` compiles directly into JVM half-up rounding inside `WholeStageCodegen *(1)` to match standard SQL warehouse behavior. Pair it with `Decimal(p, s)` for exact financial cents, or switch to `F.bround()` for unbiased half-even statistical rounding.',
    cornerCases: [
      {
        caseName: 'Importing `F.round` shadows Python\'s built-in `round()`',
        behavior:
          'Running `from pyspark.sql.functions import round` overwrites Python\'s native `round()` function, breaking local Python math with `PySparkTypeError`. Always import it with an alias: `from pyspark.sql.functions import round as f_round`.',
      },
      {
        caseName: 'Half-Up (`round`: `2.5 -> 3`) vs Banker\'s Half-Even (`bround`: `2.5 -> 2`)',
        behavior:
          '`F.round()` rounds half away from zero (`2.5 -> 3`, `-2.5 -> -3`), which introduces slight upward bias across large ledgers. Use `F.bround()` when finance or statistics require IEEE half-even rounding.',
      },
      {
        caseName: 'Negative `scale` rounds left of the decimal point (`12460 -> 12500`)',
        behavior:
          '`round(col("salary"), -2)` snaps numbers to the nearest hundred, and `-3` snaps to thousands. This gives quick histogram bucketing without dividing, casting to int, and multiplying back.',
      },
      {
        caseName: 'IEEE `Double` drift causes `round(0.285, 2)` to round down to `0.28`',
        behavior:
          'In 64-bit IEEE `Double`, `0.285` is stored in binary as `0.28499999999999998`, so half-up sees `< .285` and rounds down. Always cast money columns to **`Decimal(18, 4)`** before calling `round()`.',
      },
    ],
  },
  'fn-collect-list': {
    problemStatement:
      'Denormalizing clickstreams, tag histories, or order line items into one nested array per user lets downstream ML models and APIs read an entire history from a single row. Standard numeric aggregations like `sum()` or `max()` cannot gather variable-length lists.\n\n`collect_list()` (keeps duplicates) and `collect_set()` (deduplicates) aggregate grouped rows straight into Spark `ArrayType` columns. Wrap multiple fields inside `struct("ts", "event")` before collecting so related attributes stay zipped together.\n\nHere is where clusters catch fire: unlike `sum()`, `collect_list()` falls back to `ObjectHashAggregateExec`, allocating standard Java `ArrayList` objects inside JVM Heap instead of compact off-heap Tungsten buffers. One hot user with five million clicks triggers heavy G1GC pauses. Then the executor runs out of heap.',
    whyUseIt:
      '`collect_list()` and `collect_set()` collapse variable-length child rows into nested Spark Arrays in a single `groupBy`. Just cap skewed groups with `Window` + `row_number()` beforehand so `ObjectHashAggregateExec` never blows up executor JVM heap.',
    cornerCases: [
      {
        caseName: 'Element order inside the collected array is non-deterministic',
        behavior:
          'Parallel executor tasks arrive at shuffle reducers in random order, even if you called `.orderBy()` before `.groupBy()`. Wrap with `array_sort(collect_list(struct("ts", "event")))` to lock in chronological order.',
      },
      {
        caseName: 'Drops `NULL` elements and returns `[]` on all-null groups',
        behavior:
          'Collecting `[1, null, 2]` yields `[1, 2]`, skipping the null completely. If every row in a group is `null`, `collect_list()` emits an **empty array `[]`** rather than `NULL`.',
      },
      {
        caseName: 'JVM Heap OOM via `ObjectHashAggregateExec` on skewed hot keys',
        behavior:
          'When one bot account owns millions of rows, `collect_list()` bypasses off-heap Tungsten memory and grows giant Java object lists on JVM Heap. Look for heavy GC time in Spark UI, and cap per-key items via `row_number() <= 1000` before collecting.',
      },
      {
        caseName: 'Deduplicating `MapType` columns fails inside `collect_set()`',
        behavior:
          '`collect_set()` rejects `MapType` columns because Spark blocks maps from hash-based equality checks (`AnalysisException`). Convert maps into `Array<Struct>` with `map_entries("map_col")` or extract key/value structs before deduplicating.',
      },
    ],
  },
  'fn-ntile': {
    problemStatement:
      'Slicing customers into revenue quartiles (`Q1..Q4`), percentile deciles (`1..10`), or balanced batch shards normally forces a two-pass workflow: count total rows per group first, compute cutoff thresholds, then join back to assign buckets.\n\n`ntile(N)` handles both steps inside a single `WindowExec` pass. It checks the exact partition size and divides sorted rows evenly into buckets numbered `1` through `N`.\n\nWatch two constraints on real data: `ntile()` must buffer the entire sorted partition to learn the total row count before emitting Bucket `1` for Row `1`, and tied values straddling a cutoff line split into adjacent buckets.',
    whyUseIt:
      '`ntile(N)` automatically sizes each window partition and stamps balanced `1..N` tier IDs in one pass with zero extra count-and-join stages. Use it for balanced sharding or approximate quantiles when exact tie-keeping is not required.',
    cornerCases: [
      {
        caseName: 'Uneven remainders pad the EARLIER buckets first (`5 rows / 3 -> 2, 2, 1`)',
        behavior:
          'Splitting `5` rows across `ntile(3)` assigns `2` rows to Bucket 1, `2` rows to Bucket 2, and `1` row to Bucket 3 (never `1, 2, 2`). Every bucket differs in size by at most 1 row.',
      },
      {
        caseName: 'Tied scores can split across two neighboring buckets',
        behavior:
          'Unlike `percent_rank()` or `dense_rank()`, `ntile(4)` divides strictly by row index, not equal score values. Two customers with identical `$100` spend sitting at the 25% mark land in Bucket 1 and Bucket 2.',
      },
      {
        caseName: '`N` must be a positive integer; `N > row_count` creates partial buckets',
        behavior:
          'Passing `0` or a negative integer throws `IllegalArgumentException`. When `N` exceeds partition size—such as `ntile(10)` on `3` rows—Spark outputs buckets `1, 2, 3` safely with no empty-bucket errors.',
      },
      {
        caseName: 'Buffers the entire partition in memory or disk before emitting Row 1',
        behavior:
          'Unlike streaming `row_number()`, which outputs Row 1 immediately as sorted records pass by, `ntile()` must buffer the whole partition to calculate `totalRows`. Large skewed partitions spill heavily through `WindowExec`.',
      },
    ],
  },
  'fn-posexplode': {
    problemStatement:
      'Flattening ordered arrays like multi-step checkout funnels (`steps: ["view", "cart", "pay"]`) with plain `explode()` destroys the step number the instant elements leave the array. Reconstructing `0, 1, 2` afterward forces an unnecessary `Window` shuffle just to re-number rows.\n\n`posexplode()` solves both problems in one narrow `GenerateExec` step: as each executor unnests an element, it emits the 0-based array index `pos` right next to the element `col`.\n\nJust like `explode()`, missing or empty arrays drop the entire parent record unless you swap to `posexplode_outer()`. Keep your eye on that row-loss trap whenever parent records must stay intact.',
    whyUseIt:
      '`posexplode()` emits `(pos, col)` pairs locally inside `GenerateExec` with zero shuffle, preserving 0-based array sequence without an extra `Window` pass. Use `posexplode_outer()` whenever `NULL` or empty `[]` parent rows must survive.',
    cornerCases: [
      {
        caseName: 'Drops `NULL` and empty `[]` parent rows unless using `posexplode_outer()`',
        behavior:
          'Like `explode()`, `posexplode()` generates zero output rows for `null` or `[]` arrays, erasing the parent row without warning. Always switch to **`posexplode_outer()`** when parent rows need to survive as `(null, null)`.',
      },
      {
        caseName: 'Multi-column `.alias(...)` requires two names for Arrays, three for Maps',
        behavior:
          'Calling `posexplode()` outputs default names `pos` and `col` (or `pos`, `key`, `value` for a Map). Supply matching aliases—`.alias("idx", "step")` for arrays or `.alias("idx", "k", "v")` for maps—or Catalyst throws an alias-count mismatch.',
      },
      {
        caseName: '0-based `pos` resets to `0` on every parent row',
        behavior:
          'Unlike `monotonically_increasing_id()`, `pos` strictly tracks the item\'s offset inside that specific row\'s array (`0, 1, 2...`). Add `+ 1` if downstream SQL reports expect 1-based step numbers.',
      },
      {
        caseName: 'Supports both `ArrayType` and `MapType` iteration',
        behavior:
          'On `MapType`, `posexplode()` walks entries in internal map storage order and emits `(pos, key, value)`. Avoid relying on map insertion order across upstream hash aggregations where entry order can vary.',
      },
    ],
  },
  'fn-create-map': {
    problemStatement:
      'Turning wide metric columns (`q1, q2, q3, q4`) into dynamic key-value attributes or preparing unpivots without writing Python UDFs or string-concatenated JSON blobs requires a native dictionary builder.\n\n`create_map(k1, v1, k2, v2)` packs key-value pairs directly into contiguous `UnsafeMapData` binary structures inside JVM memory—no Python objects, no JSON text serialization. Pair it with `explode(create_map(...))` to unpivot wide metric columns in one narrow pass.\n\nWatch out for two runtime tripwires: Spark allows `NULL` values inside a map, yet a single `NULL` key crashes the stage mid-run with `NULL_IN_MAP_KEY`. Mixed value types also coerce unexpectedly or fail schema validation.',
    whyUseIt:
      '`create_map(k1, v1, ...)` builds packed off-heap `UnsafeMapData` binaries straight in JVM loops with no UDF overhead, enabling fast `element_at()` lookups and single-pass `explode(create_map(...))` unpivots.',
    cornerCases: [
      {
        caseName: 'Requires an even argument count (`[k1, v1, k2, v2]` pairs)',
        behavior:
          'Passing an odd number of expressions fails immediately with `AnalysisException`. Calling `create_map()` with zero arguments constructs a valid empty map `{}`.',
      },
      {
        caseName: 'Null values are allowed, but a `NULL` key crashes the job',
        behavior:
          'Evaluating `create_map(col("k"), col("v"))` when `k` is `NULL` throws **`SparkRuntimeException: Cannot use null as map key`** mid-execution. Guard dynamic keys with `coalesce(col("k"), lit("unknown"))` or filter null keys out first.',
      },
      {
        caseName: 'All keys must coerce to one type; all values must coerce to one type',
        behavior:
          'Mixing `Int` and `String` values casts everything to `StringType`, while mixing incompatible types like `Struct` and `Double` fails analysis. Cast heterogeneous metric values explicitly (`.cast("double")` or `.cast("string")`) before packing the map.',
      },
      {
        caseName: 'Duplicate dynamic keys fail under `spark.sql.mapKeyDedupPolicy`',
        behavior:
          'Under Spark\'s default `EXCEPTION` policy, two identical dynamic keys in the same `create_map()` call throw `DUPLICATED_MAP_KEY` at runtime. Set `spark.sql.mapKeyDedupPolicy=LAST_WIN` if later pairs should overwrite earlier duplicates.',
      },
    ],
  },
};
