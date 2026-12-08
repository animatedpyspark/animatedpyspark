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
      'Creates a Column expression pointing to a named column in your DataFrame so you can select, filter, sort, or compute math on it cleanly.',
    howItTransforms:
      'Instead of executing immediately in Python, `col("salary") * 12` builds an algebraic expression tree that runs inside Spark’s JVM loop per row with zero network shuffle.',
    nullAndEdgeRule:
      'After self-joins or multi-table joins with duplicate names (e.g. `customer_id` in both tables), always qualify with table aliases like `col("c.customer_id")` to avoid `AMBIGUOUS_REFERENCE` errors.',
    sampleTrace: {
      input: 'Row(id=1, salary=5000)',
      operation: 'col("salary") * 12',
      output: 'annual_salary = 60000',
    },
  },
  'fn-lit': {
    plainEnglish:
      'Turns a fixed Python constant (like `"US"`, `0`, or `True`) into a constant Spark Column so every row receives the same literal value.',
    howItTransforms:
      'Catalyst embeds the literal value directly into generated code (`Literal(val)`) rather than broadcasting extra storage — costing almost zero memory.',
    nullAndEdgeRule:
      'Passing `lit(None)` creates an untyped `void`/`null` column; pair it with `.cast("string")` or `.cast("int")` when matching schemas before a `.union()` or Delta append.',
    sampleTrace: {
      input: 'Row(id=1, name="Alice")',
      operation: 'lit("ACTIVE")',
      output: 'Row(id=1, name="Alice", status="ACTIVE")',
    },
  },
  'fn-when': {
    plainEnglish:
      'Spark’s `IF / ELSE IF / ELSE` builder: assigns different values per row based on boolean conditions.',
    howItTransforms:
      'Evaluates `.when(cond1, val1)` and `.when(cond2, val2)` strictly top-to-bottom per row and stops at the FIRST condition that evaluates to `True`.',
    nullAndEdgeRule:
      'Wait! If you omit `.otherwise(...)`, unmatched rows automatically become **`null`**. Also, comparing `NULL > 50` yields `UNKNOWN` (not True), so check `.isNull()` FIRST if nulls need special buckets.',
    sampleTrace: {
      input: 'Row(id=2, score=45)',
      operation: 'when(col("score") >= 50, "Pass").otherwise("Fail")',
      output: 'Row(id=2, score=45, grade="Fail")',
    },
  },
  'fn-coalesce': {
    plainEnglish:
      'Returns the **first non-null value** scanning a list of columns left-to-right (SQL fallback picker). Note: this is `F.coalesce(c1, c2)`, NOT `df.coalesce(n)` partition reduction!',
    howItTransforms:
      'Checks argument 1 -> if non-null, stops and returns it immediately (short-circuit!); otherwise checks argument 2, argument 3, or a `lit(...)` fallback.',
    nullAndEdgeRule:
      'Blank strings `""` are **NOT null** in Spark! `coalesce(col("phone"), lit("N/A"))` will keep `""` unless you normalize empty strings to `None`/`null` first.',
    sampleTrace: {
      input: 'Row(mobile=null, home="555-1234")',
      operation: 'coalesce(col("mobile"), col("home"), lit("N/A"))',
      output: 'contact = "555-1234"',
    },
  },
  'fn-concat': {
    plainEnglish:
      'Stitches multiple string columns (or literals) together back-to-back into a single string.',
    howItTransforms:
      'Allocates one combined UTF-8 string byte buffer per row using `concat(col1, lit("-"), col2)`. Zero cross-node shuffle needed.',
    nullAndEdgeRule:
      '**Huge Trap:** If ANY input argument inside `concat(...)` is **`null`**, the ENTIRE concatenated result becomes **`null`**! Use `concat_ws()` when columns may contain `null`s.',
    sampleTrace: {
      input: 'Row(first="Ada", last="Lovelace")',
      operation: 'concat(col("first"), lit(" "), col("last"))',
      output: 'full_name = "Ada Lovelace"',
    },
  },
  'fn-concat-ws': {
    plainEnglish:
      'Joins multiple string columns cleanly using a shared delimiter **while automatically skipping `null` columns**.',
    howItTransforms:
      'Takes `separator` as the 1st argument (`concat_ws("-", c1, c2, c3)`), filters out any `null` column values on the fly, and joins remaining non-null parts cleanly.',
    nullAndEdgeRule:
      'Only when the separator itself is `null` does the result turn `null`. If all data columns are `null`, it outputs an empty string `""` (not `null`).',
    sampleTrace: {
      input: 'Row(first="Ada", mid=null, last="Lovelace")',
      operation: 'concat_ws(" ", col("first"), col("mid"), col("last"))',
      output: 'full_name = "Ada Lovelace" (no double space!)',
    },
  },
  'fn-trim': {
    plainEnglish:
      'Strips unwanted leading and trailing whitespace (or specified characters) from the edges of a string.',
    howItTransforms:
      'Scans inward from the left and right ends of `UTF8String` bytes until hitting a kept character — leaving middle spaces completely untouched.',
    nullAndEdgeRule:
      'If an input string is only spaces (`"   "`), `trim()` produces an empty string `""`, NOT `null`. Passing `null` returns `null`.',
    sampleTrace: {
      input: 'Row(code="  PYSPARK-01  ")',
      operation: 'trim(col("code"))',
      output: 'code = "PYSPARK-01"',
    },
  },
  'fn-regexp-replace': {
    plainEnglish:
      'Finds substrings matching a Regular Expression pattern and swaps them with a clean replacement string.',
    howItTransforms:
      'Compiles the Java `Pattern` regex once per partition (not per row!) and replaces every match on each row’s column value.',
    nullAndEdgeRule:
      'Remember Python vs Catalyst escaping: in raw regex patterns like `\\d+`, write `r"\\d+"` cleanly, and watch special regex symbols like `.` or `$` (`\\$` / `\\.`).',
    sampleTrace: {
      input: 'Row(phone="(415) 555-0199")',
      operation: 'regexp_replace(col("phone"), "[^0-9]", "")',
      output: 'digits = "4155550199"',
    },
  },
  'fn-split': {
    plainEnglish:
      'Cuts one delimited text string (like `"a,b,c"`) into an `ArrayType(StringType)` list (`["a", "b", "c"]`).',
    howItTransforms:
      'Splits using a **Java regex delimiter** per row and writes variable-length elements into `UnsafeArrayData` off-heap bytes cleanly (no Python lists created).',
    nullAndEdgeRule:
      '**Critical Trap:** The delimiter is a **Regex**, NOT a plain string! Splitting on `"."` or `"|"` without escaping (`"\\."` / `"\\|"`) matches EVERY character! Indexing missing bounds (`split(...)[5]`) returns `null`.',
    sampleTrace: {
      input: 'Row(tags="spark,sql,etl")',
      operation: 'split(col("tags"), ",")',
      output: 'tags_arr = ["spark", "sql", "etl"]',
    },
  },
  'fn-upper': {
    plainEnglish:
      'Converts all ASCII/Unicode characters in a string column cleanly to UPPERCASE.',
    howItTransforms:
      'Executes directly on Tungsten’s off-heap `UTF8String.toUpperCase()` without unboxing into Python strings.',
    nullAndEdgeRule:
      'Passing `null` safely returns `null`. Useful before case-insensitive joins/grouping (`groupBy(upper(col("country")))`) so `"us"` and `"US"` merge cleanly.',
    sampleTrace: {
      input: 'Row(code="in-blr")',
      operation: 'upper(col("code"))',
      output: 'code = "IN-BLR"',
    },
  },
  'fn-lower': {
    plainEnglish:
      'Normalizes text columns completely to lowercase (`"Admin@Site.COM"` -> `"admin@site.com"`).',
    howItTransforms:
      'Runs per row in JVM memory inside `WholeStageCodegen *(1)` with zero shuffle cost.',
    nullAndEdgeRule:
      'Combine `lower(trim(col("email")))` before deduplication or join keys so hidden spaces and mixed casing never cause missed matches.',
    sampleTrace: {
      input: 'Row(email="User@Example.COM")',
      operation: 'lower(col("email"))',
      output: 'email = "user@example.com"',
    },
  },
  'fn-length': {
    plainEnglish:
      'Returns the exact character count of each string (or byte length for binary columns).',
    howItTransforms:
      'Reads the UTF-8 character counter stored inside each row’s `UTF8String` header.',
    nullAndEdgeRule:
      'Empty string `""` returns `0`; **`null` returns `null`** (not `0`!). Combine with `coalesce(length(...), lit(0))` if nulls should behave as length `0`.',
    sampleTrace: {
      input: 'Row(name="Spark")',
      operation: 'length(col("name"))',
      output: 'len = 5',
    },
  },
  'fn-cast': {
    plainEnglish:
      'Explicitly converts a column from one Spark data type to another (e.g. `"42"` String -> `42` Int, or Timestamp -> Date).',
    howItTransforms:
      'Parses or converts bytes inside the JVM row loop (`col("amt").cast("double")` or `DoubleType()`). Zero Python overhead.',
    nullAndEdgeRule:
      '**Silent Null Rule:** In non-ANSI Spark mode, casting a malformed string like `"abc".cast("int")` silently outputs **`null`** instead of crashing (`spark.sql.ansi.enabled=false`). Enable ANSI mode if strict failure is desired.',
    sampleTrace: {
      input: 'Row(price_str="199.50")',
      operation: 'col("price_str").cast("double")',
      output: 'price = 199.5 (Double)',
    },
  },
  'fn-to-date': {
    plainEnglish:
      'Parses date strings (like `"12/31/2026"` or timestamps) into native Spark `DateType` (`YYYY-MM-DD`).',
    howItTransforms:
      'Uses Java `DateTimeFormatter` patterns (e.g. `"MM/dd/yyyy"`, `"yyyy-MM-dd"`) per row to store compact 4-byte epoch day integers internally.',
    nullAndEdgeRule:
      'Spark 3+ uses strict Proleptic Gregorian patterns (`yyyy` year, `MM` month **uppercase**, `dd` day **lowercase**). Unparseable format mismatches return **`null`** cleanly.',
    sampleTrace: {
      input: 'Row(dt_str="25-12-2026")',
      operation: 'to_date(col("dt_str"), "dd-MM-yyyy")',
      output: 'dt = 2026-12-25',
    },
  },
  'fn-date-add': {
    plainEnglish:
      'Shifts a `Date` column forward or backward by `N` calendar days.',
    howItTransforms:
      'Because Spark `DateType` is simply an integer count of days since `1970-01-01`, `date_add(d, 7)` literally adds integer `+ 7` (or subtracts when given negative `-7`!).',
    nullAndEdgeRule:
      'Accepts both fixed integer offsets (`date_add("dt", 7)`) and dynamic numeric columns (`date_add("start", col("trial_days"))`) in Spark 3.x+.',
    sampleTrace: {
      input: 'Row(dt="2026-01-10")',
      operation: 'date_add(col("dt"), 5)',
      output: 'due_dt = 2026-01-15',
    },
  },
  'fn-datediff': {
    plainEnglish:
      'Calculates the exact whole number of days between `(end_date - start_date)`.',
    howItTransforms:
      'Subtracts internal integer day counters `(endDays - startDays)` cleanly per row with zero timezone conversion quirks.',
    nullAndEdgeRule:
      '**Argument Order Matters!** `datediff(end, start)` returns **positive** when `end > start` and **negative** if arguments are swapped (`start, end`). Time-of-day is ignored!',
    sampleTrace: {
      input: 'Row(start="2026-01-01", end="2026-01-11")',
      operation: 'datediff(col("end"), col("start"))',
      output: 'days = 10',
    },
  },
  'fn-sum': {
    plainEnglish:
      'Totals all non-null numeric values across a DataFrame or within each `.groupBy(...)` / `.over(window)`.',
    howItTransforms:
      '**2-Stage Execution:** Stage 0 computes local partial sums inside every Executor partition first, then **SHUFFLES only 1 partial subtotal per group key** across the network into Stage 1 for final addition!',
    nullAndEdgeRule:
      '`sum()` automatically ignores `null` rows; if **every** row in a group is `null`, `sum()` returns **`null`** (NOT `0`). Wrap with `coalesce(sum(...), lit(0))` if zeroes are needed.',
    sampleTrace: {
      input: 'Dept="IT": [100, null, 200]',
      operation: 'groupBy("dept").agg(sum("bonus"))',
      output: 'Dept="IT" -> sum = 300',
    },
  },
  'fn-avg': {
    plainEnglish:
      'Computes the arithmetic mean `(sum of non-null values / count of non-null rows)` per group or window.',
    howItTransforms:
      'Stage 0 passes `(partialSum, partialCount)` pairs per partition (you CANNOT average pre-computed averages directly!), shuffles those small tuples, and divides globally in Stage 1.',
    nullAndEdgeRule:
      '**Denominator Rule:** `avg([10, null, 20])` divides by **2** -> **`15.0`**, ignoring the `null`! If you want `null` counted as `0`, apply `coalesce(col, lit(0))` BEFORE `avg()`.',
    sampleTrace: {
      input: 'Scores: [10, null, 20]',
      operation: 'avg(col("score"))',
      output: 'avg_score = 15.0 (ignores null)',
    },
  },
  'fn-count': {
    plainEnglish:
      'Counts rows (`count(*)`) OR counts how many rows have a non-null value in a specific column (`count(col)`).',
    howItTransforms:
      'Computes fast local integer counts per partition before shuffling 1 integer per group key to merge the global total.',
    nullAndEdgeRule:
      '**Most Common Interview Trap:** `count("*")` or `count(lit(1))` counts **EVERY row including nulls**; `count(col("email"))` **skips rows where `email` is `null`**!',
    sampleTrace: {
      input: 'Rows: ["a", null, "b"]',
      operation: 'count("*") vs count("val")',
      output: 'count(*) = 3 | count("val") = 2',
    },
  },
  'fn-count-distinct': {
    plainEnglish:
      'Counts exact unique values (`COUNT(DISTINCT col)`) per group or globally — eliminating duplicates cleanly.',
    howItTransforms:
      '**Costly Wide Operation:** Stage 0 builds local deduplication sets, then Stage 1 shuffles hashes `(groupKey, value)` across executors so duplicates on different workers collide cleanly before counting.',
    nullAndEdgeRule:
      '`countDistinct(col)` ignores `null` completely (never counts `null` as a unique item!). For multi-million-row analytics where 2% tolerance is okay, `approx_count_distinct()` is 10x faster with zero full dedup shuffle.',
    sampleTrace: {
      input: 'User visits: [101, 101, null, 202]',
      operation: 'countDistinct(col("user_id"))',
      output: 'unique_users = 2',
    },
  },
  'fn-row-number': {
    plainEnglish:
      'Assigns a strictly unique sequential number `1, 2, 3, 4...` to rows inside each Window partition (often used for Top-N & deduplication).',
    howItTransforms:
      '**Shuffle + Sort Window:** Repartitions rows by `partitionBy(...)`, TimSorts each group in Executor memory by `orderBy(...)`, then scans rows issuing `1, 2, 3...`.',
    nullAndEdgeRule:
      'Even when two rows tie completely on `orderBy`, `row_number()` NEVER ties (`1, 2`). Always include a tie-breaker column in `orderBy(...)` for deterministic outputs; omit `partitionBy` cautiously because 1 partition forces ALL rows onto 1 executor!',
    sampleTrace: {
      input: 'Sorted scores inside Dept: [100, 100, 80]',
      operation: 'row_number().over(w)',
      output: '[1, 2, 3] (strictly unique)',
    },
  },
  'fn-rank': {
    plainEnglish:
      'Olympic-style ranking: tied values share the same rank, and the next rank **skips** ahead (`1, 1, 3`).',
    howItTransforms:
      'Shares the `Shuffle -> Sort -> WindowExec` engine path; compares the current row’s `orderBy` keys against the previous peer row to increment or keep the counter.',
    nullAndEdgeRule:
      'Remembers the total row position: after a 2-way tie at rank `1`, the 3rd row becomes rank **`3`** (never `2`). Use `dense_rank()` when continuous ranks `1, 2, 3` are desired.',
    sampleTrace: {
      input: 'Sorted scores: [100, 100, 80]',
      operation: 'rank().over(w)',
      output: '[1, 1, 3] (gap after tie)',
    },
  },
  'fn-dense-rank': {
    plainEnglish:
      'Continuous ranking without gaps: tied rows share the same rank, and the next distinct value takes `rank + 1` (`1, 1, 2`).',
    howItTransforms:
      'Scans each sorted window partition, incrementing rank ONLY when the `orderBy` key strictly changes from the previous row.',
    nullAndEdgeRule:
      'Ideal for "Find all employees earning the **2nd highest salary** even if two people tie for 1st!" (`filter(col("dr") == 2)`).',
    sampleTrace: {
      input: 'Sorted salaries: [90k, 90k, 80k]',
      operation: 'dense_rank().over(w)',
      output: '[1, 1, 2] (no gaps)',
    },
  },
  'fn-lag': {
    plainEnglish:
      'Looks **backward `N` rows** in a sorted Window partition to compare the current row against a previous event/day without an expensive self-join.',
    howItTransforms:
      'Partitions and sorts once, then maintains a small sliding offset pointer `[row - N]` inside `WindowExec` memory.',
    nullAndEdgeRule:
      'The first `N` rows of each partition have no prior row, so `lag()` returns **`null`** unless you pass a 3rd default parameter: `lag("price", 1, 0)`.',
    sampleTrace: {
      input: 'Daily Rev: [Jan1: 100, Jan2: 150]',
      operation: 'lag("rev", 1).over(w)',
      output: '[null, 100] -> diff = +50',
    },
  },
  'fn-lead': {
    plainEnglish:
      'Looks **forward `N` rows** in a sorted Window partition to grab the next timestamp, next page view, or future price cleanly.',
    howItTransforms:
      'Peeks `offset` rows ahead (`[row + N]`) inside the sorted partition buffer cleanly in one linear pass.',
    nullAndEdgeRule:
      'The last `N` rows of each partition have no future row and return **`null`** unless a default fallback is provided (`lead("next_dt", 1, "9999-12-31")`).',
    sampleTrace: {
      input: 'Events: [9:00 Home, 9:04 Cart]',
      operation: 'lead("time", 1).over(w)',
      output: '9:00 Home gets next_time = 9:04',
    },
  },
  'fn-explode': {
    plainEnglish:
      'Unnests/flattens every element in an `Array` or `Map` into its own separate DataFrame row (`1 row with [A, B] -> 2 output rows`).',
    howItTransforms:
      'Runs as a narrow `GenerateExec` iterator inside the local task pipeline — yielding `0`, `1`, or `N` child rows per parent row.',
    nullAndEdgeRule:
      '**Critical Edge Case:** Plain `explode()` silently **drops rows** whose array/map is **`null` or empty `[]`**! Always use **`explode_outer()`** when parent rows must be preserved with `null`!',
    sampleTrace: {
      input: 'Row(id=1, tags=["sql", "ml"]) + Row(id=2, tags=null)',
      operation: 'explode(col("tags"))',
      output: 'Row(1,"sql"), Row(1,"ml")  [id=2 dropped!]',
    },
  },
  'fn-array-contains': {
    plainEnglish:
      'Checks whether an `ArrayType` column contains a specific target value — returning `True`, `False`, or `null` cleanly.',
    howItTransforms:
      'Iterates elements directly inside Tungsten’s off-heap `UnsafeArrayData` memory — avoiding costly `explode()` row duplication when you only want a membership filter!',
    nullAndEdgeRule:
      'If the array column itself is **`null`**, returns **`null`** (not `False`!). Calling `array_contains(col, value)` does NOT search inside `MapType`; use `map_contains_key` for maps.',
    sampleTrace: {
      input: 'Row(user=1, roles=["viewer", "admin"])',
      operation: 'array_contains(col("roles"), "admin")',
      output: 'is_admin = true',
    },
  },
  'fn-get-json-object': {
    plainEnglish:
      'Pulls a nested string/value out of a raw JSON string column using a JSONPath selector (like `"$.user.city"` or `"$.items[0].price"`).',
    howItTransforms:
      'Runs Spark’s streaming Jackson JSON token scanner per row cleanly inside the JVM without decoding unused sibling JSON keys.',
    nullAndEdgeRule:
      'Always returns **`StringType`** (even for numbers like `"25"` — pair with `.cast("int")` when doing math!). Calling `get_json_object` 10+ times on the same JSON string re-parses the JSON 10 times; prefer **`from_json()` once** for many fields!',
    sampleTrace: {
      input: 'json_str = \'{"user":{"city":"NYC"}}\'',
      operation: 'get_json_object(col("json_str"), "$.user.city")',
      output: 'city = "NYC" (String)',
    },
  },
  'fn-fillna': {
    plainEnglish:
      'Fills missing `null` and floating-point `NaN` values cleanly with sensible typed defaults before aggregations or ML training.',
    howItTransforms:
      'Rewrites into `Coalesce / CaseWhen(IsNull || IsNaN)` expressions type-matched against your schema inside `WholeStageCodegen *(1)`.',
    nullAndEdgeRule:
      '`fillna("N/A")` only affects **String** columns, and `fillna(0)` only affects **Numeric** columns! Also note `fillna` catches `Float("nan")` automatically, unlike SQL `coalesce`, while blank strings `""` stay untouched unless `.replace("", None)` runs first.',
    sampleTrace: {
      input: 'Row(id=2, bonus=null)',
      operation: 'df.fillna({"bonus": 0})',
      output: 'Row(id=2, bonus=0)',
    },
  },
  'fn-drop-duplicates': {
    plainEnglish:
      'Removes duplicate rows across the entire DataFrame (`distinct()`) or per chosen key columns (`dropDuplicates(["email"])`).',
    howItTransforms:
      '**2-Phase Wide Shuffle:** Stage 0 deduplicates partial keys per Executor, shuffles hashes of the subset keys over network, and Stage 1 picks the surviving record.',
    nullAndEdgeRule:
      'All **`null`** values hash together and collapse into ONE row! Also `dropDuplicates(["user_id"])` picks an arbitrary non-key row across partitions—use **`Window` + `row_number() == 1`** when you must deterministically keep the newest record!',
    sampleTrace: {
      input: '[(1,"a@x.com"), (2,"a@x.com")]',
      operation: 'df.dropDuplicates(["email"])',
      output: '[(1,"a@x.com")] (1 unique row)',
    },
  },
  'fn-substring': {
    plainEnglish:
      'Extracts a fixed character slice from a string column at wire speed without compiling regexes.',
    howItTransforms:
      'Invokes `UTF8String.substringSQL(pos, len)` inline inside each Executor partition loop.',
    nullAndEdgeRule:
      '**1-Based Indexing!** `substring(col, 1, 3)` starts at the 1st character (NOT 0!). Passing negative `pos = -4` counts cleanly from the end of the string.',
    sampleTrace: {
      input: 'Row(card="4111-XXXX-9988")',
      operation: 'substring(col("card"), -4, 4)',
      output: 'last4 = "9988"',
    },
  },
  'fn-round': {
    plainEnglish:
      'Rounds numeric values cleanly (`scale > 0` for decimals, `scale = 0` for whole numbers, `scale < 0` for 10s/100s/1000s).',
    howItTransforms:
      'Executes native JVM Half-Up math per row inside Tungsten `*(1)` codegen with zero allocations.',
    nullAndEdgeRule:
      'Import as `from pyspark.sql.functions import round as s_round` so Python’s built-in `round()` isn’t overwritten! Notice `round(2.5, 0)` returns `3.0` (`HALF_UP`), unlike `bround()` (`HALF_EVEN`).',
    sampleTrace: {
      input: 'Row(sal=12460)',
      operation: 'round(col("sal"), -2)',
      output: 'bucket = 12500',
    },
  },
  'fn-collect-list': {
    plainEnglish:
      'Aggregates all grouped column values into an Array (`collect_list` preserves duplicates; `collect_set` returns unique values).',
    howItTransforms:
      'Shuffles group keys and executes **`ObjectHashAggregateExec`**, buffering variable-length Java `ArrayList` collections in Executor memory.',
    nullAndEdgeRule:
      '**OOM & Order Traps:** 1) Silently ignores `null`s; 2) Array order is random across partitions unless wrapped in `array_sort(...)`; 3) Collecting millions of items on one hot group key triggers JVM Executor OOM!',
    sampleTrace: {
      input: 'IT: ["Alice", "Bob"]',
      operation: 'groupBy("dept").agg(collect_list("name"))',
      output: 'dept="IT", names=["Alice", "Bob"]',
    },
  },
  'fn-ntile': {
    plainEnglish:
      'Splits an ordered Window partition evenly into `N` numbered buckets (`1..N`, e.g., quartiles `ntile(4)` or deciles `ntile(10)`).',
    howItTransforms:
      'Triggers `Exchange -> Sort -> WindowExec`, counts total rows inside the partition first, then assigns balanced buckets sequentially (`1..N`).',
    nullAndEdgeRule:
      'When row count doesn’t divide evenly (`5 rows / 3 buckets`), **earlier buckets get the extra rows** (`2, 2, 1`). Always supply `partitionBy(...)` when feasible to avoid `SinglePartition` bottleneck.',
    sampleTrace: {
      input: 'Sorted Scores: [100, 80, 60, 40]',
      operation: 'ntile(2).over(w)',
      output: '[1, 1, 2, 2]',
    },
  },
  'fn-posexplode': {
    plainEnglish:
      'Flattens every Array or Map element into its own row AND automatically includes its 0-based `pos` index.',
    howItTransforms:
      'Runs `GenerateExec` iterator locally per partition without network shuffle, emitting `(pos, val)` pairs (or `(pos, key, val)` for Maps).',
    nullAndEdgeRule:
      'Just like `explode()`, `posexplode()` **drops rows where the array/map is `null` or `[]`!** Swap to **`posexplode_outer()`** to preserve empty parent rows with `null` indices.',
    sampleTrace: {
      input: 'Row(id=1, items=["pen", "book"])',
      operation: 'posexplode(col("items")).alias("pos", "item")',
      output: '[(1, 0, "pen"), (1, 1, "book")]',
    },
  },
  'fn-create-map': {
    plainEnglish:
      'Packs alternating key/value columns cleanly into a compact native Spark `MapType` (`{k1 -> v1, k2 -> v2}`).',
    howItTransforms:
      'Writes `[keyArray | valueArray]` contiguously into off-heap `UnsafeMapData` inside `WholeStageCodegen *(1)`.',
    nullAndEdgeRule:
      'Keys cannot be `null`, and all keys share one type & all values share one type (cast mixed numbers/strings first!). Pair `explode(create_map(...))` cleanly to unpivot wide columns into rows!',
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
