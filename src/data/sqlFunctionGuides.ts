import { SQL_GUIDES_EXTRA_1, SqlCornerCase } from './sqlGuidesExtra1';
import { SQL_GUIDES_EXTRA_2 } from './sqlGuidesExtra2';

export interface SqlFunctionGuide {
  plainEnglish: string;
  howItTransforms: string;
  nullAndEdgeRule: string;
  problemStatement?: string;
  whyUseIt?: string;
  cornerCases?: SqlCornerCase[];
  sampleTrace: {
    input: string;
    operation: string;
    output: string;
  };
}

const BASE_SQL_FUNCTION_GUIDES: Record<string, SqlFunctionGuide> = {
  'fn-col': {
    plainEnglish:
      'Builds a Column expression pointer by name so you can select, filter, sort, or run math on a DataFrame column without touching Python row objects.',
    howItTransforms:
      'Calling `col("salary") * 12` executes zero math in Python. It builds an algebraic expression tree (`UnresolvedAttribute` inside `Multiply`) on the Driver and hands Catalyst the blueprint.\n\nDuring Analysis, Catalyst resolves that name against the input schema, and Whole-Stage Codegen compiles the math into a tight JVM loop reading directly from Tungsten\'s packed row buffer with zero network shuffle. Beware column names containing literal dots, though: `col("a.b")` looks for a nested struct `a` with field `b`, failing unless the literal header is wrapped in backticks.',
    nullAndEdgeRule:
      'After joins where both tables carry a column like `customer_id`, bare `col("customer_id")` fails analysis with `AMBIGUOUS_REFERENCE`. Alias your DataFrames before joining and qualify duplicates (`col("orders.customer_id")`), or drop redundant join keys up front.',
    sampleTrace: {
      input: 'Row(id=1, salary=5000)',
      operation: 'col("salary") * 12',
      output: 'annual_salary = 60000',
    },
  },
  'fn-lit': {
    plainEnglish:
      'Stamps a fixed Python constant (`"ACTIVE"`, `0`, or `True`) onto every row as a read-only Spark `Column`.',
    howItTransforms:
      'Think of `lit()` as stamping a fixed instruction on the factory work order rather than loading extra boxes onto every pallet. Catalyst bakes the value straight into generated JVM bytecode (`Literal(val)`) and constant-folds expressions like `lit(60) * lit(24)` before any executor task boots.\n\nThat scalar shortcut costs almost zero memory, yet hits a cliff if you shove giant values or lists into literals. Serializing a huge constant into the physical plan bloats every task descriptor shipped from the Driver—broadcast a lookup DataFrame once you cross a few thousand entries.',
    nullAndEdgeRule:
      'Passing `lit(None)` creates a `VoidType` (`null`) column, not a typed string or integer null. Downstream Parquet writes, Delta merges, and `.union()` checks reject untyped nulls, so pin the target schema immediately with `lit(None).cast("string")` or `.cast("int")`.',
    sampleTrace: {
      input: 'Row(id=1, name="Alice")',
      operation: 'lit("ACTIVE")',
      output: 'Row(id=1, name="Alice", status="ACTIVE")',
    },
  },
  'fn-when': {
    plainEnglish:
      'Evaluates row-level `IF / ELSE IF / ELSE` branches in strict order to bucket values, flag anomalies, or impute conditional defaults.',
    howItTransforms:
      'Catalyst compiles chained `.when(cond, val)` calls into a `CaseWhen` branch tree inside Tungsten\'s generated Java loop, running strictly top-to-bottom per row. The moment one condition evaluates to `True`, Spark returns that branch\'s value and skips every condition below it.\n\nShort-circuiting saves per-row CPU, yet Catalyst still type-checks all output branches together before execution starts. Returning an `Integer` in branch one and `"Review"` in branch two coerces your integers to strings—or aborts under strict ANSI typing.',
    nullAndEdgeRule:
      'Null wins nothing in SQL 3-valued logic. `NULL > 50` evaluates to `UNKNOWN`, not `False`, so `when(col("score") > 50, "Pass")` drops `null` rows straight into `.otherwise(...)`—and omitting `.otherwise(...)` turns every unmatched row into `null`. Check `.isNull()` in the very first `.when()` branch whenever missing values need their own bucket.',
    sampleTrace: {
      input: 'Row(id=2, score=45)',
      operation: 'when(col("score") >= 50, "Pass").otherwise("Fail")',
      output: 'Row(id=2, score=45, grade="Fail")',
    },
  },
  'fn-coalesce': {
    plainEnglish:
      'Scans candidate columns left-to-right per row and returns the first value that is not `null` (`F.coalesce()`, completely distinct from `df.coalesce(n)` partition reduction).',
    howItTransforms:
      'Like dialing backup phone numbers until someone picks up, `F.coalesce(c1, c2, c3)` short-circuits inside Tungsten\'s JVM loop: once `c1` is non-null, `c2` and `c3` are never evaluated for that row.\n\nWatch what happens when fallback columns have mismatched types. Catalyst widens all arguments to one common `DataType` during analysis, so placing `"N/A"` after an `Integer` column turns the entire output column into strings and breaks downstream math.',
    nullAndEdgeRule:
      'Empty strings `""` and whitespace `"   "` are real text in Spark, not `null`—and `Float("nan")` is a valid IEEE float, not SQL `null`. `coalesce(col("phone"), lit("N/A"))` keeps `""` untouched unless you convert blanks to `null` first with `nullif(trim(col("phone")), lit(""))`.',
    sampleTrace: {
      input: 'Row(mobile=null, home="555-1234")',
      operation: 'coalesce(col("mobile"), col("home"), lit("N/A"))',
      output: 'contact = "555-1234"',
    },
  },
  'fn-concat': {
    plainEnglish:
      'Stitches multiple string columns or literals end-to-end into a single string per row.',
    howItTransforms:
      'Inside Tungsten, `concat(c1, lit("-"), c2)` measures the UTF-8 byte lengths of all arguments, allocates one combined `UTF8String` buffer per row, and copies bytes sequentially in local memory with zero network shuffle.\n\nPass a number or date directly into `concat()` and Catalyst inserts implicit `.cast("string")` conversions. That implicit cast fails on `Timestamp` timezone surprises or incompatible types when `spark.sql.ansi.enabled=true`, so cast non-string columns explicitly before gluing them together.',
    nullAndEdgeRule:
      'One `null` poisons the whole string. If **any** argument inside `concat(first, middle, last)` is `null` on a row, the entire result becomes `null` and erases the non-null fields beside it. Switch to `concat_ws()` whenever any input column can be missing.',
    sampleTrace: {
      input: 'Row(first="Ada", last="Lovelace")',
      operation: 'concat(col("first"), lit(" "), col("last"))',
      output: 'full_name = "Ada Lovelace"',
    },
  },
  'fn-concat-ws': {
    plainEnglish:
      'Joins string columns with a shared separator while skipping `null` columns instead of letting one missing field erase the output.',
    howItTransforms:
      'Think of stacking crates with cardboard dividers placed only between real crates, never around empty slots. `concat_ws("-", c1, c2, c3)` checks each column\'s null bitmask inside the JVM row loop, skips null entries without leaving doubled delimiters, and packs the remaining bytes into one `UTF8String`.\n\nThat skips `null` entries in both `StringType` columns and `ArrayType(StringType)` columns inside a narrow per-task scan. Empty strings `""` still count as real text, though—so `concat_ws("-", lit("A"), lit(""), lit("B"))` outputs `"A--B"`.',
    nullAndEdgeRule:
      'Only the separator itself obeys strict null propagation: if the delimiter argument is `null`, the whole result turns `null`. If the delimiter is valid and **every** data column is `null`, `concat_ws()` returns an empty string `""`, never `null`.',
    sampleTrace: {
      input: 'Row(first="Ada", mid=null, last="Lovelace")',
      operation: 'concat_ws(" ", col("first"), col("mid"), col("last"))',
      output: 'full_name = "Ada Lovelace" (no double space!)',
    },
  },
  'fn-trim': {
    plainEnglish:
      'Strips leading and trailing whitespace (or specified edge characters) from both ends of a string without altering spaces in the middle.',
    howItTransforms:
      'Rather than allocating intermediate substrings, Spark calls `UTF8String.trim()`, marching two byte pointers inward from the left and right ends of the off-heap string buffer until each hits a character outside the trim set.\n\nWhen passing a custom trim string like `trim(col, "ab")`, Spark treats `"ab"` as an unordered **character set** (`\'a\'` or `\'b\'`), not a literal prefix/suffix substring. It strips `"ba"`, `"aa"`, and `"bb"` off either edge until another character stops it.',
    nullAndEdgeRule:
      'Default `trim(col)` strips only ASCII spaces (`0x20`), leaving tabs `\\t`, newlines `\\n`, and non-breaking spaces behind! If ingestion files carry dirty whitespace, match with `regexp_replace` or pass the exact whitespace characters into `trim()`. Trimming `"   "` returns `""`, never `null`; `null` input returns `null`.',
    sampleTrace: {
      input: 'Row(code="  PYSPARK-01  ")',
      operation: 'trim(col("code"))',
      output: 'code = "PYSPARK-01"',
    },
  },
  'fn-regexp-replace': {
    plainEnglish:
      'Scans each string for matches against a Java regular expression and swaps every hit with a replacement string.',
    howItTransforms:
      'Spark avoids recompiling regex state machines per row by compiling `java.util.regex.Pattern` once per partition (when the pattern is literal) and running the matcher over each row\'s `UTF8String` inside the executor JVM.\n\nPerformance falls off a cliff when complex regexes hit malformed production text. Patterns with nested quantifiers like `(a+)+` trigger catastrophic backtracking that pins a single executor core at 100% CPU while every other task waits; use `translate()` or `replace()` for literal character swaps.',
    nullAndEdgeRule:
      'Python string escaping collides with Java regex escaping here: write raw regexes like `r"\\d+"` (or `"\\\\d+"`), and escape regex metacharacters (`\\.` or `\\$`) when matching literal dots or dollar signs. Passing `null` for **any** argument—input string, pattern, or replacement—turns the output `null`.',
    sampleTrace: {
      input: 'Row(phone="(415) 555-0199")',
      operation: 'regexp_replace(col("phone"), "[^0-9]", "")',
      output: 'digits = "4155550199"',
    },
  },
  'fn-split': {
    plainEnglish:
      'Cuts a delimited text string into an `ArrayType(StringType)` list using a Java regex separator.',
    howItTransforms:
      'Each executor compiles the separator regex once and slices the input `UTF8String` directly into Tungsten\'s packed `UnsafeArrayData` byte array, keeping everything off-heap without building Python `list` objects.\n\nWatch trailing delimiters and memory amplification: Spark passes `limit = -1` by default, so `split("a,b,", ",")` keeps the trailing `""` (`["a", "b", ""]`). Splitting multi-kilobyte log lines into huge arrays also inflates row byte size across downstream shuffles.',
    nullAndEdgeRule:
      'The delimiter is a **Java regex**, not a plain literal! Calling `split(col("host"), ".")` without escaping matches every character and yields an array of empty strings—write `r"\\."` or `r"\\|"` for dots and pipes. Indexing out of bounds returns `null` under non-ANSI mode, yet throws `ArrayIndexOutOfBoundsException` when `spark.sql.ansi.enabled=true`.',
    sampleTrace: {
      input: 'Row(tags="spark,sql,etl")',
      operation: 'split(col("tags"), ",")',
      output: 'tags_arr = ["spark", "sql", "etl"]',
    },
  },
  'fn-upper': {
    plainEnglish:
      'Converts all characters in a string column to uppercase inside the executor JVM.',
    howItTransforms:
      'Spark invokes `UTF8String.toUpperCase()` straight on Tungsten\'s off-heap byte arrays inside Whole-Stage Codegen, skipping Python serialization and requiring zero shuffle.\n\nCase folding is not always length-preserving on Unicode text—German `"ß"` expands into `"SS"`—and normalizing inside a `filter()` or `join()` at query time blocks Parquet min/max column statistics from skipping files on raw mixed-case columns.',
    nullAndEdgeRule:
      'Passing `null` returns `null`, and empty string `""` stays `""`. Combine `upper(trim(col("country")))` before joining or grouping so `"US "` with a hidden trailing space never splits into its own partition.',
    sampleTrace: {
      input: 'Row(code="in-blr")',
      operation: 'upper(col("code"))',
      output: 'code = "IN-BLR"',
    },
  },
  'fn-lower': {
    plainEnglish:
      'Normalizes mixed-case text columns to lowercase (`"Admin@Site.COM"` -> `"admin@site.com"`) before joins, filters, or deduplication.',
    howItTransforms:
      'Runs per row inside `WholeStageCodegen *(1)` via `UTF8String.toLowerCase()`, keeping string bytes off-heap with zero cross-node traffic.\n\nApplying `lower()` lazily in every downstream query forces Spark to decode and lowercase raw Parquet strings on every read instead of using dictionary or min/max skipping. Normalize key columns once when writing Silver tables.',
    nullAndEdgeRule:
      'Passing `null` propagates `null`. Chain `lower(trim(col("email")))` before `dropDuplicates()` or joins so trailing whitespace and mixed casing never leave duplicate customer rows behind.',
    sampleTrace: {
      input: 'Row(email="User@Example.COM")',
      operation: 'lower(col("email"))',
      output: 'email = "user@example.com"',
    },
  },
  'fn-length': {
    plainEnglish:
      'Returns the character count of a string column (or byte count for `BinaryType` columns).',
    howItTransforms:
      'Tungsten stores strings as raw UTF-8 bytes, so `UTF8String.numChars()` scans UTF-8 leading byte headers in memory—counting multi-byte symbols like `"é"` or emojis as `1` character rather than `2–4` bytes (call `octet_length()` when you want raw byte size).\n\nPython\'s built-in `len(col("name"))` fails immediately because a Spark `Column` is an expression tree, not a string. Always import `length` from `pyspark.sql.functions`.',
    nullAndEdgeRule:
      'Empty string `""` has length `0`, while **`null` returns `null`**, never `0`! Writing `.filter(length(col("zip")) < 5)` drops every `null` row because `NULL < 5` evaluates to `UNKNOWN`. Wrap with `coalesce(length(col("zip")), lit(0))` when missing values should fail your length rule.',
    sampleTrace: {
      input: 'Row(name="Spark")',
      operation: 'length(col("name"))',
      output: 'len = 5',
    },
  },
  'fn-cast': {
    plainEnglish:
      'Explicitly converts a column from one Spark `DataType` to another (such as `"199.50"` String to `Double`, or `Timestamp` to `Date`).',
    howItTransforms:
      'Catalyst attaches a `Cast` expression node inside the JVM row loop (`col("amt").cast("double")`), parsing bytes in memory with zero Python overhead.\n\nTwo subtle failure modes hide behind `.cast()`: precision rounding and timezone shifts. Casting high-precision `Decimal` or 17+ digit `Long` IDs to `Double` rounds past 53 bits (`10000000000000001` becomes `1.0E16`), and casting `Timestamp` to `Date` uses `spark.sql.session.timeZone`—shifting late-night UTC timestamps across calendar days.',
    nullAndEdgeRule:
      'Under default non-ANSI mode (`spark.sql.ansi.enabled=false`), invalid casts like `"abc".cast("int")` return **`null`** with zero warnings, turning corrupt payloads into missing metrics. Flip `spark.sql.ansi.enabled=true` (default in Spark 4.0+) and bad casts abort the job immediately unless wrapped in `try_cast()`.',
    sampleTrace: {
      input: 'Row(price_str="199.50")',
      operation: 'col("price_str").cast("double")',
      output: 'price = 199.5 (Double)',
    },
  },
  'fn-to-date': {
    plainEnglish:
      'Parses date strings or timestamps into native Spark `DateType` (`YYYY-MM-DD`) values.',
    howItTransforms:
      'Spark parses rows through Java\'s `DateTimeFormatter` in the JVM, storing valid dates as compact 4-byte epoch-day integers rather than bloated UTF-8 strings.\n\nUpgrading legacy Spark 2 pipelines to Spark 3+ often hits a wall here: Spark 3 adopted the strict Proleptic Gregorian calendar and Java pattern semantics, so week-year `"YYYY"` instead of `"yyyy"` or unpadded single-digit dates against `"MM/dd/yyyy"` fail parsing or throw `SparkUpgradeException`.',
    nullAndEdgeRule:
      'Pattern symbols are strictly case-sensitive: `MM` is month, `mm` is minutes, `yyyy` is year, and `dd` is day-of-month. Under non-ANSI mode, unparseable inputs turn into `null`; under `spark.sql.ansi.enabled=true`, malformed strings fail the stage unless you use `try_to_date()`.',
    sampleTrace: {
      input: 'Row(dt_str="25-12-2026")',
      operation: 'to_date(col("dt_str"), "dd-MM-yyyy")',
      output: 'dt = 2026-12-25',
    },
  },
  'fn-date-add': {
    plainEnglish:
      'Shifts a `DateType` column forward or backward by `N` calendar days.',
    howItTransforms:
      'Because Spark stores `DateType` internally as a 4-byte integer count of days since `1970-01-01`, `date_add(col("dt"), 7)` compiles straight to integer addition `days + 7` inside Tungsten\'s row loop—zero calendar lookups or timezone math.\n\nSpark 3+ accepts both constant offsets (`date_add("dt", -7)`) and dynamic numeric columns (`date_add("start", col("trial_days"))`). Pass a `TimestampType` column, however, and Spark strips off the time-of-day and returns a `DateType`, not a `Timestamp`.',
    nullAndEdgeRule:
      'If either the date or the day offset is `null`, the output becomes `null`. String inputs work only for strict ISO `yyyy-MM-dd` strings; formats like `"12/31/2026"` evaluate to `null` (or fail in ANSI mode) unless parsed with `to_date()` first.',
    sampleTrace: {
      input: 'Row(dt="2026-01-10")',
      operation: 'date_add(col("dt"), 5)',
      output: 'due_dt = 2026-01-15',
    },
  },
  'fn-datediff': {
    plainEnglish:
      'Calculates the whole number of calendar days between two dates (`end_date - start_date`).',
    howItTransforms:
      'Spark casts both inputs to epoch-day integers and subtracts `(endDays - startDays)` inside the local executor task loop, avoiding 23-hour/25-hour daylight-saving edge cases.\n\nThat integer subtraction means `datediff()` discards hours, minutes, and seconds on `Timestamp` columns. Subtracting `"2026-01-01 23:59:00"` from `"2026-01-02 00:01:00"` returns `1` day even though only two minutes elapsed.',
    nullAndEdgeRule:
      'Argument order trips people up constantly: `datediff(end, start)` expects **end date first**. Reversing them (`datediff(start, end)`) flips every positive duration negative. Any `null` or unparseable non-ISO string produces `null`.',
    sampleTrace: {
      input: 'Row(start="2026-01-01", end="2026-01-11")',
      operation: 'datediff(col("end"), col("start"))',
      output: 'days = 10',
    },
  },
  'fn-sum': {
    plainEnglish:
      'Totals all non-null numeric values globally, per `.groupBy(...)` group, or over a Window frame.',
    howItTransforms:
      'Think of counting cash registers across 200 store branches before wiring only the subtotals to headquarters. In Stage 0, every executor computes partial sums per key in local off-heap memory, then Spark **shuffles one subtotal per group key** across the network into Stage 1 for the final merge.\n\nTwo production cliffs hit `sum()`: heavy group-key skew (one hot key dumping its partial sums onto one Stage 1 task) and numeric overflow on `Long` or `Decimal(38, 0)` sums. Non-ANSI mode turns overflow into `null` or wrapped values; ANSI mode crashes the task immediately.',
    nullAndEdgeRule:
      'Missing numbers do not become zero. `sum()` skips `null` inputs, yet if **every** row in a group is `null`—or if a global `.agg(sum(...))` runs over zero rows—`sum()` returns **`null`**, not `0`. Wrap with `coalesce(sum(...), lit(0))` whenever absent sales mean zero.',
    sampleTrace: {
      input: 'Dept="IT": [100, null, 200]',
      operation: 'groupBy("dept").agg(sum("bonus"))',
      output: 'Dept="IT" -> sum = 300',
    },
  },
  'fn-avg': {
    plainEnglish:
      'Computes the arithmetic mean (`sum of non-null values / count of non-null rows`) per group or Window.',
    howItTransforms:
      'You cannot average pre-computed averages mathematically without losing sample weights, so Spark never ships a single float out of Stage 0. Each executor computes a `(partialSum, partialCount)` tuple per group key locally, shuffles those pairs across the network, and divides `totalSum / totalCount` in Stage 1.\n\nWatch output schema widening: averaging `IntegerType` or `LongType` columns outputs `DoubleType`, and averaging `Decimal` expands precision and scale—catching strict target Delta schemas off guard.',
    nullAndEdgeRule:
      'Nulls disappear from the denominator. `avg([10, null, 20])` divides `30 / 2 = 15.0`, ignoring the missing row. If `null` represents zero, wrap with `avg(coalesce(col("score"), lit(0)))`—and watch out for `Float("nan")`, which poisons the whole group average into `NaN`.',
    sampleTrace: {
      input: 'Scores: [10, null, 20]',
      operation: 'avg(col("score"))',
      output: 'avg_score = 15.0 (ignores null)',
    },
  },
  'fn-count': {
    plainEnglish:
      'Counts total rows (`count("*")` / `count(lit(1))`) or counts how many rows hold a non-null value in a specific column (`count(col)`).',
    howItTransforms:
      'Like `sum()`, `count()` runs a two-stage partial aggregate: each executor tallies local `Long` counters per key in Stage 0, shuffles one integer per group key over the wire, and sums them in Stage 1.\n\nOn unfiltered Parquet or ORC scans, `df.count()` or `count("*")` skips reading column bytes altogether by summing row counts straight from file footers! Switch to `count(col("email"))` or add a `WHERE` filter, and Spark must decode that column to test null bitmasks per row.',
    nullAndEdgeRule:
      'Never treat `count("*")` and `count(col)` as interchangeable. `count("*")` and `count(lit(1))` include **every row even when all columns are `null`**; `count(col("email"))` skips rows where `email` is `null`. Also, an empty `.groupBy(...).count()` emits `0` rows, whereas global `.agg(count("*"))` emits one row with `0`.',
    sampleTrace: {
      input: 'Rows: ["a", null, "b"]',
      operation: 'count("*") vs count("val")',
      output: 'count(*) = 3 | count("val") = 2',
    },
  },
  'fn-count-distinct': {
    plainEnglish:
      'Counts exact unique non-null values per group (`COUNT(DISTINCT col)`), deduplicating identical values across all executors.',
    howItTransforms:
      'An executor cannot collapse unique IDs into one count locally because two workers might hold the same `user_id`. Spark rewrites `countDistinct` into a **two-shuffle** pipeline: first grouping by `(groupKey, distinctCol)` to deduplicate globally, then grouping by `groupKey` to count survivors.\n\nPut two `countDistinct()` calls on different columns inside one `.agg(...)` and Catalyst inserts an `ExpandExec` node that **multiplies every input row** before shuffling—spiking network traffic and spilling memory. When ~2% error is acceptable on millions of keys, `approx_count_distinct()` skips the full dedup shuffle using HyperLogLog.',
    nullAndEdgeRule:
      'Null never counts as a unique value: `countDistinct(col)` drops all `null`s (`[101, 101, null]` returns `1`). On multi-column calls (`countDistinct("a", "b")`), any row where *either* column is `null` gets skipped unless coalesced first.',
    sampleTrace: {
      input: 'User visits: [101, 101, null, 202]',
      operation: 'countDistinct(col("user_id"))',
      output: 'unique_users = 2',
    },
  },
  'fn-row-number': {
    plainEnglish:
      'Stamps strictly unique sequential integers `1, 2, 3...` across rows inside each sorted Window partition—the standard tool for Top-N and deterministic deduplication.',
    howItTransforms:
      'Window functions trigger `Exchange -> Sort -> WindowExec`. Spark hashes rows by `partitionBy(...)` so matching keys land on one executor, TimSorts each partition in memory (spilling to disk once the sort buffer fills), and scans rows emitting `1, 2, 3...`.\n\nTwo cliffs show up fast: omitting `partitionBy(...)` forces `SinglePartition`, pulling **every row in the table onto one executor**! By contrast, pairing `row_number()` with `.filter(col("rn") <= 5)` triggers Catalyst\'s `WindowGroupLimit` top-N pushdown, keeping a bounded 5-row heap per partition instead of sorting and buffering everything.',
    nullAndEdgeRule:
      'Even when two rows tie identically on `orderBy`, `row_number()` never ties (`1, 2`). Always add a deterministic tie-breaker (like `.orderBy(col("ts").desc(), col("id").asc())`) so repeated runs pick the same survivor, and remember `asc()` puts `null` values first unless you specify `asc_nulls_last()`.',
    sampleTrace: {
      input: 'Sorted scores inside Dept: [100, 100, 80]',
      operation: 'row_number().over(w)',
      output: '[1, 2, 3] (strictly unique)',
    },
  },
  'fn-rank': {
    plainEnglish:
      'Assigns Olympic-style ranks inside each sorted Window partition: tied rows share a rank, and the next distinct value skips ahead (`1, 1, 3`).',
    howItTransforms:
      'Shares the `Exchange -> Sort -> WindowExec` path with `row_number()`, maintaining both the row position counter and the current rank inside the executor\'s sorted partition scan. Whenever the `orderBy` key changes from the preceding row, rank jumps straight to the row\'s position.\n\nBecause `WindowExec` cannot combine rows across partitions before shuffling, heavily skewed `partitionBy` keys dump onto one executor\'s sort buffer—spilling to disk while the rest of the cluster sits idle.',
    nullAndEdgeRule:
      'After a two-way tie at `1`, the third row gets rank **`3`**, never `2` (use `dense_rank()` when gapless `1, 2, 3` ranks are required). Multiple `null` sort keys tie with each other, so use `desc_nulls_last()` when ranking metrics from highest to lowest.',
    sampleTrace: {
      input: 'Sorted scores: [100, 100, 80]',
      operation: 'rank().over(w)',
      output: '[1, 1, 3] (gap after tie)',
    },
  },
  'fn-dense-rank': {
    plainEnglish:
      'Assigns gap-free ranks inside each sorted Window partition: tied rows share the same rank, and the next distinct value takes `rank + 1` (`1, 1, 2`).',
    howItTransforms:
      'Runs `Exchange -> Sort -> WindowExec`, scanning each sorted partition and incrementing the rank counter by `1` only when the `orderBy` key strictly changes from the previous row.\n\nNotice the subtle trade-off with top-N filtering: `filter(col("dr") <= 3)` cannot drop ties early inside `WindowGroupLimit` as aggressively as `row_number()` because every tied row sharing rank `3` must survive.',
    nullAndEdgeRule:
      'Use `dense_rank()` instead of `rank()` for questions like "Find everyone earning the 2nd highest salary" (`filter(col("dr") == 2)`): `rank()` skips `2` whenever two earners tie at #1! Always set `nulls_last` on nullable `orderBy` metrics so missing numbers don\'t capture rank `1`.',
    sampleTrace: {
      input: 'Sorted salaries: [90k, 90k, 80k]',
      operation: 'dense_rank().over(w)',
      output: '[1, 1, 2] (no gaps)',
    },
  },
  'fn-lag': {
    plainEnglish:
      'Reaches **backward `N` rows** inside a sorted Window partition to compare each event against a prior row without an expensive self-join.',
    howItTransforms:
      'Instead of joining a massive table back onto itself (which doubles shuffle volume and blows up duplicate timestamps), `lag()` runs one `Exchange -> Sort -> WindowExec` pass. As the executor scans the sorted partition, it holds only a tiny sliding ring buffer of the last `N` rows in memory.\n\nWhen combining `lag()`, `lead()`, and `row_number()` over the exact same `Window.partitionBy(...).orderBy(...)` spec, Catalyst merges them into **one** shuffle and **one** sort instead of re-shuffling three times.',
    nullAndEdgeRule:
      'The first `N` rows of each partition have no prior row behind them, so `lag(col, N)` returns **`null`** unless you supply a 3rd fallback argument (`lag("price", 1, 0)`). Careful: if a prior row *exists* and holds `null`, `lag()` returns that `null`, not your fallback—pass `ignoreNulls=True` in Spark 3+ if you want to skip empty slots.',
    sampleTrace: {
      input: 'Daily Rev: [Jan1: 100, Jan2: 150]',
      operation: 'lag("rev", 1).over(w)',
      output: '[null, 100] -> diff = +50',
    },
  },
  'fn-lead': {
    plainEnglish:
      'Peeks **forward `N` rows** inside a sorted Window partition to grab the next timestamp, event, or price without self-joining.',
    howItTransforms:
      'Spark runs `Exchange -> Sort -> WindowExec` once per window spec, buffering `N` rows ahead of the cursor inside the sorted partition iterator so each row pairs with `[row + N]` in one linear scan.\n\nLike every Window function, forgetting `partitionBy(...)` collapses the entire dataset onto one task (`SinglePartition`). And `orderBy(...)` is mandatory—without a sort key, "next row" has no deterministic meaning.',
    nullAndEdgeRule:
      'The final `N` rows of every partition have no future row ahead of them and return **`null`** unless a 3rd default value is provided (`lead("next_dt", 1, "9999-12-31")`). If the next row exists with a `null` value, `lead()` returns `null` rather than your default unless `ignoreNulls=True` is enabled.',
    sampleTrace: {
      input: 'Events: [9:00 Home, 9:04 Cart]',
      operation: 'lead("time", 1).over(w)',
      output: '9:00 Home gets next_time = 9:04',
    },
  },
  'fn-explode': {
    plainEnglish:
      'Flattens every element of an `Array` or `Map` column into its own DataFrame row (`1` row with `[A, B]` becomes `2` output rows).',
    howItTransforms:
      'Runs inside the local executor task as a narrow `GenerateExec` iterator—zero network shuffle—reading each `UnsafeArrayData` or `UnsafeMapData` entry and yielding `0`, `1`, or `N` child rows per parent row.\n\nZero shuffle does not mean zero danger: exploding a 1,000-item array on 10M rows spawns **10 billion rows** inside one stage, duplicating every wide string or struct column beside it! Project down to only the ID and array before `explode()`, then join back if needed.',
    nullAndEdgeRule:
      'Plain `explode()` **drops parent rows** whose array or map is **`null` OR empty `[]`**! Anytime missing arrays start erasing users or orders from downstream counts, switch to **`explode_outer()`** to keep parent rows intact with `null` child values.',
    sampleTrace: {
      input: 'Row(id=1, tags=["sql", "ml"]) + Row(id=2, tags=null)',
      operation: 'explode(col("tags"))',
      output: 'Row(1,"sql"), Row(1,"ml")  [id=2 dropped!]',
    },
  },
  'fn-array-contains': {
    plainEnglish:
      'Tests whether an `ArrayType` column contains a specific value—returning `True`, `False`, or `null` without multiplying rows.',
    howItTransforms:
      'Instead of running `explode()` (which fans out row counts and forces a later deduplication), `array_contains()` iterates directly through Tungsten\'s packed off-heap `UnsafeArrayData` bytes inside Whole-Stage Codegen, keeping execution narrow and local.\n\nIt checks exact element equality only; once you need case-insensitive matching, range checks, or predicate logic across array items, switch to Spark SQL\'s higher-order `exists(col("arr"), x -> ...)` function.',
    nullAndEdgeRule:
      'SQL 3-valued logic gets sneaky here: if the array column itself is **`null`**, `array_contains()` returns **`null`** (not `False`!). Calling `array_contains(arr, lit(None))` also returns `null`, and it rejects `MapType` columns—use `map_contains_key()` for maps.',
    sampleTrace: {
      input: 'Row(user=1, roles=["viewer", "admin"])',
      operation: 'array_contains(col("roles"), "admin")',
      output: 'is_admin = true',
    },
  },
  'fn-get-json-object': {
    plainEnglish:
      'Extracts a single field out of a raw JSON string column using a JSONPath selector like `"$.user.city"` or `"$.items[0].price"`.',
    howItTransforms:
      'Spark streams each row\'s UTF-8 JSON text through Jackson\'s `JsonParser` inside the JVM executor, walking tokens only until the requested JSONPath matches and skipping unused sibling fields without allocating a full tree.\n\nPulling 1 or 2 keys works well; pulling 15 fields with 15 separate `get_json_object()` calls forces Spark to **re-parse the exact same JSON string 15 times per row**! Parse the payload once with `from_json()` into a `StructType` whenever extracting multiple fields.',
    nullAndEdgeRule:
      'Always returns **`StringType`**, even for numbers (`"25"`), booleans (`"true"`), or nested JSON objects—cast extracted numbers before running math! Missing paths and malformed JSON strings both return **`null`** without failing the job, even under ANSI mode.',
    sampleTrace: {
      input: 'json_str = \'{"user":{"city":"NYC"}}\'',
      operation: 'get_json_object(col("json_str"), "$.user.city")',
      output: 'city = "NYC" (String)',
    },
  },
  'fn-fillna': {
    plainEnglish:
      'Replaces missing `null` and floating-point `NaN` values with typed defaults across selected columns (`df.fillna()` / `df.na.fill()`).',
    howItTransforms:
      'At analysis time, `fillna()` rewrites into `Coalesce` expressions (or `CaseWhen(IsNull || IsNaN)` for floats and doubles) matching the target column types, executing per row inside `WholeStageCodegen *(1)` with zero shuffle.\n\nPassing a bare scalar like `df.fillna(0)` updates **every** numeric column while skipping strings, whereas `df.fillna("N/A")` updates **every** string column. Pass an explicit dict (`df.fillna({"bonus": 0, "tier": "free"})`) so you never overwrite nullable IDs or flags by accident.',
    nullAndEdgeRule:
      'Unlike SQL `coalesce()`, `fillna()` catches IEEE floating-point `NaN` (`Float("nan")`) in `Float`/`Double` columns! Still, empty strings `""` stay untouched unless converted to `null` first, and `fillna()` skips column entries whose fallback Python type doesn\'t match the column\'s Spark type (like `"0"` for an `Int` column).',
    sampleTrace: {
      input: 'Row(id=2, bonus=null)',
      operation: 'df.fillna({"bonus": 0})',
      output: 'Row(id=2, bonus=0)',
    },
  },
  'fn-drop-duplicates': {
    plainEnglish:
      'Removes duplicate rows across the full DataFrame (`distinct()`) or keeps one surviving row per subset of key columns (`dropDuplicates(["email"])`).',
    howItTransforms:
      'Deduplication across executors requires a wide shuffle: Stage 0 partially deduplicates per partition, hashes rows by the subset keys across the network, and Stage 1 picks one survivor per key (`HashAggregate` with `first`).\n\nHere is the bug that breaks production backfills: `dropDuplicates(["user_id"])` is **non-deterministic** across non-key columns! Whichever partition\'s row arrives first after the network exchange wins—so re-running on the same input can keep an older record. Use `Window` + `row_number() == 1` whenever recency or ordering matters.',
    nullAndEdgeRule:
      'Unlike joins (where `null != null`), `dropDuplicates()` treats all **`null`** key values as equal—collapsing 10,000 rows where `email` is `null` into **1 single row**! Filter out or replace missing keys before deduplicating if null records belong to distinct anonymous events.',
    sampleTrace: {
      input: '[(1,"a@x.com"), (2,"a@x.com")]',
      operation: 'df.dropDuplicates(["email"])',
      output: '[(1,"a@x.com")] (1 unique row)',
    },
  },
  'fn-substring': {
    plainEnglish:
      'Slices a fixed character window out of a string column without compiling regular expressions.',
    howItTransforms:
      'Calls `UTF8String.substringSQL(pos, len)` directly inside Tungsten\'s per-row JVM loop, counting UTF-8 character boundaries in off-heap memory without allocating regex matchers or Python strings.\n\nDo not confuse `substring()` (for `StringType`) with `slice()` (for `ArrayType`). Also avoid filtering Parquet tables with `substring(col("dt_str"), 1, 7) == "2026-01"` when a direct string/date range filter (`>= "2026-01-01"`) lets Catalyst skip row groups using min/max file stats.',
    nullAndEdgeRule:
      'Spark SQL uses **1-based indexing**, not 0-based Python slicing! `substring(col, 1, 3)` starts at the 1st character (and `pos = 0` behaves just like `1`). Negative positions like `substring(col, -4, 4)` count backward from the end of the string; `null` inputs return `null`.',
    sampleTrace: {
      input: 'Row(card="4111-XXXX-9988")',
      operation: 'substring(col("card"), -4, 4)',
      output: 'last4 = "9988"',
    },
  },
  'fn-round': {
    plainEnglish:
      'Rounds numeric columns to `scale` decimal places (`scale > 0`), whole integers (`scale = 0`), or tens/hundreds (`scale < 0`).',
    howItTransforms:
      'Catalyst compiles `round()` into native JVM math and `BigDecimal` rounding instructions inside Whole-Stage Codegen per row, running purely locally with zero shuffle or Python overhead.\n\nWatch binary floating-point artifacts: rounding a `Double` can still serialize tiny IEEE representation noise (like `0.30000000000000004`) into JSON sinks. Cast financial sums to `DecimalType(18, 2)` before rounding when exact cents are non-negotiable.',
    nullAndEdgeRule:
      'Always import `from pyspark.sql.functions import round as s_round`—a bare `import round` overwrites Python\'s built-in `round()`! Notice the rounding tie rule too: `round(2.5, 0)` uses **Half-Up** away from zero (`3.0`), while `bround(2.5, 0)` uses Banker\'s **Half-Even** (`2.0`).',
    sampleTrace: {
      input: 'Row(sal=12460)',
      operation: 'round(col("sal"), -2)',
      output: 'bucket = 12500',
    },
  },
  'fn-collect-list': {
    plainEnglish:
      'Gathers all grouped values into an `ArrayType` column (`collect_list` preserves duplicates; `collect_set` keeps unique items only).',
    howItTransforms:
      'Fixed-size metrics like `sum()` stay compact inside Tungsten\'s off-heap memory map, whereas variable-length lists force Spark into **`ObjectHashAggregateExec`** (or `SortAggregateExec`), buffering Scala `ArrayBuffer` or `HashSet` collections inside the **JVM Execution Heap**!\n\nThat creates an immediate OOM cliff on hot keys: one bot user or `"UNKNOWN"` group holding millions of rows tries to pack everything into one task\'s heap, triggering GC pauses, `OutOfMemoryError`, or Spark\'s 2 GB single-row buffer limit.',
    nullAndEdgeRule:
      'Both `collect_list()` and `collect_set()` **ignore `null` values**—returning an empty array `[]` when every row in a group is `null`, never `[null]`. Element order across partitions is arbitrary, so wrap the output in `array_sort()` (or collect `(sortKey, val)` structs and sort) whenever ordering matters.',
    sampleTrace: {
      input: 'IT: ["Alice", "Bob"]',
      operation: 'groupBy("dept").agg(collect_list("name"))',
      output: 'dept="IT", names=["Alice", "Bob"]',
    },
  },
  'fn-ntile': {
    plainEnglish:
      'Divides an ordered Window partition into `N` nearly equal numbered buckets (`1..N`), such as quartiles (`ntile(4)`) or deciles (`ntile(10)`).',
    howItTransforms:
      'Triggers `Exchange -> Sort -> WindowExec`, yet unlike `row_number()`, `ntile(N)` cannot assign row 1\'s bucket until it knows the **total row count** of that partition. The executor buffers and counts the entire sorted partition in memory (spilling to disk if large) before emitting the first bucket number.\n\nCalling `ntile(100)` without `partitionBy(...)` pulls the entire dataset onto **one executor** (`SinglePartition`). Use `approxQuantile()` for distributed percentile cuts across massive tables.',
    nullAndEdgeRule:
      'When row counts don\'t divide evenly (`5` rows into `ntile(3)`), **earlier buckets absorb the extra rows** (`[1, 1, 2, 2, 3]`). If a partition holds fewer than `N` rows, higher bucket numbers never appear—and tied `orderBy` values can split across adjacent buckets!',
    sampleTrace: {
      input: 'Sorted Scores: [100, 80, 60, 40]',
      operation: 'ntile(2).over(w)',
      output: '[1, 1, 2, 2]',
    },
  },
  'fn-posexplode': {
    plainEnglish:
      'Flattens every `Array` or `Map` element into its own row AND adds a 0-based `pos` index column beside it.',
    howItTransforms:
      'Executes locally as a narrow `GenerateExec` iterator per task with zero network shuffle, emitting `(pos, val)` pairs for arrays—or `(pos, key, val)` triples for maps—straight from off-heap `UnsafeArrayData`/`UnsafeMapData`.\n\nNotice the PySpark API quirk: because `posexplode()` produces two (or three) columns at once, `.withColumn("x", posexplode(...))` fails! Call `.select("*", posexplode("items").alias("pos", "item"))` instead, and watch for the same row-explosion memory cliff as `explode()` on giant arrays.',
    nullAndEdgeRule:
      'Just like `explode()`, `posexplode()` **drops parent rows** when the array or map is **`null` or empty `[]`**! Swap to **`posexplode_outer()`** to preserve empty parent rows with `pos = null`. Also keep index math straight: `pos` is **0-based** (`0, 1, 2`), unlike `row_number()` (`1, 2, 3`).',
    sampleTrace: {
      input: 'Row(id=1, items=["pen", "book"])',
      operation: 'posexplode(col("items")).alias("pos", "item")',
      output: '[(1, 0, "pen"), (1, 1, "book")]',
    },
  },
  'fn-create-map': {
    plainEnglish:
      'Packs alternating key and value column expressions into a native Spark `MapType` (`{k1 -> v1, k2 -> v2}`).',
    howItTransforms:
      'Evaluates the key/value pairs inside `WholeStageCodegen *(1)` and writes two parallel arrays—`[keys | values]`—contiguously into Tungsten\'s off-heap `UnsafeMapData` buffer without creating Python `dict` objects.\n\nPairing `explode(create_map(lit("q1"), col("q1"), lit("q2"), col("q2")))` unpivots wide monthly or quarterly columns into `(period, amount)` rows in one narrow local scan—beating multi-branch `.union()` scans by avoiding repeated table reads.',
    nullAndEdgeRule:
      'Map keys **cannot be `null`**; any `null` key fails the task at runtime (`Cannot use null as map key`). Every key must share one `DataType` and every value must share one `DataType` (cast mixed numeric/string columns up front), and duplicate keys raise `DUPLICATE_MAP_KEY` by default in Spark 3+ unless `spark.sql.mapKeyDedupPolicy` is set to `LAST_WIN`.',
    sampleTrace: {
      input: 'Row(id=1, q1=100, q2=250)',
      operation: 'explode(create_map(lit("q1"), col("q1"), lit("q2"), col("q2")))',
      output: '[(1, "q1", 100), (1, "q2", 250)]',
    },
  },
};

const ALL_SUPPLEMENTS = {
  ...SQL_GUIDES_EXTRA_1,
  ...SQL_GUIDES_EXTRA_2,
};

export const SQL_FUNCTION_GUIDES: Record<string, SqlFunctionGuide> = Object.fromEntries(
  Object.entries(BASE_SQL_FUNCTION_GUIDES).map(([id, base]) => {
    const extra = ALL_SUPPLEMENTS[id];
    return [id, extra ? { ...base, ...extra } : base];
  })
);
