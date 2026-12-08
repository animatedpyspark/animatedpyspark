export interface SqlCornerCase {
  caseName: string;
  behavior: string;
}

export interface SqlGuideSupplement {
  problemStatement: string;
  whyUseIt: string;
  cornerCases: SqlCornerCase[];
}

export const SQL_GUIDES_EXTRA_1: Record<string, SqlGuideSupplement> = {
  'fn-col': {
    problemStatement:
      'Raw string column references fail to compose programmatic math, null-safe comparisons, nested struct field pulls, or multi-table disambiguation when two joined DataFrames share the same column name.',
    whyUseIt:
      '`col("name")` constructs a typed symbolic `Column` AST node so you can chain `.cast()`, `.alias()`, `.isNull()`, arithmetic, and table-qualified `.alias("a").select(col("a.id"))` cleanly without running Python per row.',
    cornerCases: [
      {
        caseName: 'Duplicate column after join (AMBIGUOUS_REFERENCE)',
        behavior:
          'Calling `df1.join(df2, df1.id == df2.id).select(col("id"))` throws `AnalysisException`. Always alias DataFrames (`a = df1.alias("a")`) and select `col("a.id")`, or pass string key `.join(df2, on="id")` to auto-coalesce keys.',
      },
      {
        caseName: 'Column names containing dots `.` or spaces',
        behavior:
          'Spark interprets dots inside `col("user.name")` as nested Struct field lookup! If a flat Parquet column literally contains a period in its name, wrap it in backticks: ``col("`user.name`")``.',
      },
      {
        caseName: 'Non-existent column fails at Analysis phase (Lazy)',
        behavior:
          '`col("typo")` still runs Schema Binding eagerly on the Driver during `.select()` / `.filter()` (`AnalysisException: [UNRESOLVED_COLUMN]`), catching typos before cluster tasks launch.',
      },
      {
        caseName: 'Case sensitivity default (`spark.sql.caseSensitive`)',
        behavior:
          'False by default (`col("ID")` matches `"id"`). Setting `spark.sql.caseSensitive=true` forces exact casing so `"Salary"` != `"salary"`.',
      },
    ],
  },
  'fn-lit': {
    problemStatement:
      'Passing a raw Python constant like `df.withColumn("country", "US")` raises `TypeError: col should be Column` because PySpark transformations require Catalyst `Column` expressions rather than Python scalars.',
    whyUseIt:
      '`lit("US")` lifts scalars (`str`, `int`, `float`, `bool`, `datetime`) straight into Catalyst `Literal` expressions evaluated natively inside JVM loops at near-zero memory overhead.',
    cornerCases: [
      {
        caseName: '`lit(None)` creates `NullType` / `void` column',
        behavior:
          'Parquet/Delta writers FAIL on `void` columns (`CANNOT_WRITE_DATA_TYPE: null`)! Always cast explicit nulls: `lit(None).cast("string")` or `lit(None).cast("long")`.',
      },
      {
        caseName: 'Passing Python `list` / `dict` directly to `lit([1, 2])`',
        behavior:
          '`lit([1, 2])` throws `SparkRuntimeException` / `AnalysisException` in many Spark versions! Use `array([lit(1), lit(2)])` or `create_map(...)` instead of passing Python containers to `lit()`.',
      },
      {
        caseName: 'Float vs Decimal literal precision',
        behavior:
          '`lit(0.1)` becomes `DoubleType` (IEEE binary float). For financial cents math, explicitly pair with `.cast("decimal(10, 2)")`.',
      },
      {
        caseName: 'Python `datetime.date` vs string literal',
        behavior:
          '`lit("2026-01-01")` creates `StringType`, whereas `to_date(lit("2026-01-01"))` creates true `DateType` supporting date pushdown and math.',
      },
    ],
  },
  'fn-when': {
    problemStatement:
      'Categorizing rows into tiers, pricing buckets, or business rules without Python `@udf` slows pipelines 20x if implemented with row lambdas or brittle concatenated `.filter().union()` scans.',
    whyUseIt:
      '`.when().otherwise()` compiles to short-circuiting JVM `CaseWhen` bytecode inside `WholeStageCodegen *(1)` — zero Python workers, single pass over every partition, and instant filter pushdown across branches.',
    cornerCases: [
      {
        caseName: 'Omitting `.otherwise(...)` defaults unmatched rows to `NULL`',
        behavior:
          'If no `.when(...)` matches and `.otherwise(...)` is omitted, Spark inserts `null` silently rather than keeping an old column value or throwing.',
      },
      {
        caseName: 'Order sensitivity & short-circuit evaluation',
        behavior:
          'Branches evaluate strictly top-to-bottom and STOP at the FIRST `True` condition. Put stricter thresholds (`>= 90`) BEFORE broader ones (`>= 70`)!',
      },
      {
        caseName: '`NULL` comparisons evaluate to UNKNOWN (`False`), NOT `True`',
        behavior:
          '`when(col("score") < 50, "Fail")` skips rows where `score` is `null`! Handle nulls explicitly first via `.when(col("score").isNull(), "Missing")`.',
      },
      {
        caseName: 'Bitwise `&` / `|` precedence trap',
        behavior:
          'In Python, bitwise `&` binds tighter than `>`! ALWAYS wrap conditions in parentheses: `when((col("a") > 10) & (col("b") < 5), ...)` — using Python `and`/`or` raises `ValueError: Cannot convert column into bool`.',
      },
    ],
  },
  'fn-coalesce': {
    problemStatement:
      'Data lakes routinely spread fields across fallback columns (`mobile`, `home_phone`, `work_phone`) or require turning `NULL` numeric metrics into `0` because any SQL math (`100 + NULL`) turns into `NULL`.',
    whyUseIt:
      '`F.coalesce(c1, c2, lit(0))` cleanly picks the first non-null value in one short-circuiting Catalyst instruction instead of verbose `when(c1.isNotNull(), c1).when(...)` nesting.',
    cornerCases: [
      {
        caseName: 'Two completely different `coalesce` APIs in PySpark!',
        behavior:
          '`F.coalesce(col1, col2)` picks the first non-null **column value per row**. By contrast, `df.coalesce(4)` shrinks **partition file counts**! Never confuse them.',
      },
      {
        caseName: 'Empty strings `""` are NOT considered `NULL`',
        behavior:
          '`coalesce(lit(""), lit("N/A"))` returns `""`! Normalize blank strings first using `when(trim(col("c")) == "", None).otherwise(col("c"))` if empties should fall back.',
      },
      {
        caseName: 'Float `NaN` (`float("nan")`) bypasses `F.coalesce()`!',
        behavior:
          'IEEE `NaN` is NOT SQL `NULL`! `coalesce(lit(float("nan")), lit(0.0))` returns **`NaN`**, NOT `0.0`! Pair with `nanvl(col, lit(None))` or `df.fillna(0.0)` when floats may contain `NaN`.',
      },
      {
        caseName: 'Type widening across mixed argument types',
        behavior:
          'Mixing `Int` and `String` columns inside `coalesce` casts ints to Strings automatically (unless strict type mismatch occurs like Struct + Int -> `DATATYPE_MISMATCH`). Keep fallback types consistent!',
      },
    ],
  },
  'fn-concat': {
    problemStatement:
      'Merging multi-part identifiers (`prefix + "-" + id`) or full names in distributed tables cannot use Python `+` string operators because Column `+` performs arithmetic addition (`NaN`/Cast error)!',
    whyUseIt:
      '`concat()` efficiently allocates one combined `UTF8String` buffer per row directly in JVM execution RAM (`0` shuffle) — use it when every component is mandatory and ANY missing `null` part should invalidate the whole ID.',
    cornerCases: [
      {
        caseName: 'NULL Poisoning (`1 null -> whole result null!`)',
        behavior:
          '`concat(lit("Ada"), lit(None), lit("Lovelace"))` returns **`NULL`**! Switch to `concat_ws()` whenever nulls should simply be skipped cleanly.',
      },
      {
        caseName: 'Empty string `""` does NOT poison `concat()`',
        behavior:
          '`concat(lit("A"), lit(""), lit("B"))` safely produces `"AB"`.',
      },
      {
        caseName: 'Combining numeric columns cleanly',
        behavior:
          'Non-string columns (Ints, Dates) auto-cast to `StringType` inside `concat()`, unless binary/complex array types are passed (`DATATYPE_MISMATCH` -> stringify arrays first).',
      },
      {
        caseName: 'Concatenating arrays (PySpark `concat()` is overloaded!)',
        behavior:
          'Passing `ArrayType` columns into `concat(arr1, arr2)` concatenates two arrays element-by-element (`["a"] + ["b"] -> ["a","b"]`), preserving NULL behavior if either array is `null`.',
      },
    ],
  },
  'fn-concat-ws': {
    problemStatement:
      'Building addresses, full names (`First + Middle + Last`), or CSV keys using plain `concat()` leaves ugly dangling separators (`"Ada  Lovelace"`) or wipes the entire output to `NULL` if `Middle` is missing.',
    whyUseIt:
      '`concat_ws(sep, *cols)` automatically skips every `NULL` column AND avoids inserting duplicate delimiters — keeping valid partial data intact in one vectorized scan.',
    cornerCases: [
      {
        caseName: 'ALL columns are `NULL` -> returns `""`, NOT `NULL`',
        behavior:
          '`concat_ws("-", lit(None), lit(None))` returns empty string `""`! Wrap with `when(res != "", res)` if an empty result should become `null`.',
      },
      {
        caseName: 'Separator itself is `NULL` -> whole result becomes `NULL`',
        behavior:
          'Passing `None` / null Column as the 1st separator argument returns `null` for EVERY row regardless of column values.',
      },
      {
        caseName: 'Empty strings `""` ARE INCLUDED (not skipped!)',
        behavior:
          '`concat_ws("-", lit("A"), lit(""), lit("C"))` produces `"A--C"` because `""` is non-null!',
      },
      {
        caseName: 'Works directly on `ArrayType(StringType)` columns!',
        behavior:
          'Calling `concat_ws(",", col("tags_array"))` joins every non-null element of a list column without calling `explode()` or UDFs.',
      },
    ],
  },
  'fn-trim': {
    problemStatement:
      'Upstream CSV/manual inputs carry trailing/leading spaces (`" US"` vs `"US"`), causing silent `groupBy` fragmentations and missed `join` matches across tables.',
    whyUseIt:
      '`trim()` (plus `ltrim`/`rtrim`) strips edge noise in C-speed `UTF8String` byte scans before deduplicating or joining keys.',
    cornerCases: [
      {
        caseName: 'Does NOT strip middle/internal spaces',
        behavior:
          '`trim(lit("  New   York  "))` outputs `"New   York"`. Use `regexp_replace(trim(col), r"\\s+", " ")` to collapse internal whitespace.',
      },
      {
        caseName: 'Tabs `\\t`, newlines `\\n`, & non-breaking spaces (`\\u00A0`)',
        behavior:
          'Plain `trim()` ONLY strips ASCII space `" "` (`0x20`)! Tabs/newlines or custom chars need explicit trim character set (`trim(col, " \\t\\n")`) or `regexp_replace`.',
      },
      {
        caseName: 'Whitespace-only string turns into `""`, NOT `NULL`',
        behavior:
          '`trim(lit("   "))` produces `""` (length 0), while `trim(lit(None))` stays `null`.',
      },
      {
        caseName: 'Custom strip character set (`trim(col, "0$")`)',
        behavior:
          'In older Spark 3.x releases, `F.trim(col)` strips spaces only unless you write SQL `expr("trim(LEADING \'0\' FROM code)")` — newer Spark 3.5+/4.0 supports `trimStr` directly.',
      },
    ],
  },
  'fn-regexp-replace': {
    problemStatement:
      'Cleaning dirty phone numbers, normalizing free-text tokens, or masking PII patterns in bulk fails under slow Python `re.sub()` UDFs and brittle exact `.replace()` rules.',
    whyUseIt:
      '`regexp_replace()` compiles Java `Pattern` ONCE per partition inside Executor JVM Threads (`0` Python worker IPC), running 10x–30x faster than Python regex UDFs.',
    cornerCases: [
      {
        caseName: 'Python string vs Catalyst regex escaping (`r"..."`)',
        behavior:
          'Always use raw strings `r"\\d+"` in Python! Writing `"\\d+"` works ONLY for some escapes, whereas `"\\.+"` or `"$"` needs regex escaping (`r"\\."`, `r"\\$"`) so `.` doesn’t match ANY character.',
      },
      {
        caseName: 'Catastrophic Regex Backtracking (ReDoS hangs tasks at 100% CPU)',
        behavior:
          'Nested quantifiers like `(a+)+b` stall single Executor cores for hours on malformed strings! Keep patterns non-greedy/anchored cleanly.',
      },
      {
        caseName: 'Capture group replacement references (`$1`, `$2`)',
        behavior:
          'Spark uses Java regex `$1`, NOT Python `\\1` in replacement strings (`regexp_replace(c, r"(\\d{3})(\\d{4})", "$1-$2")`)!',
      },
      {
        caseName: '`NULL` input or `NULL` pattern yields `NULL`',
        behavior:
          'Any row with `null` text safely emits `null` without throwing a NullPointerException.',
      },
    ],
  },
  'fn-split': {
    problemStatement:
      'Comma-separated CSV blobs, bread-crumb URL paths, or pipe-delimited logs sit inside flat Strings when Spark arrays (`ArrayType`) enable instant element lookup, sizing, and exploding.',
    whyUseIt:
      '`split()` slices strings straight into contiguous `UnsafeArrayData` off-heap arrays inside JVM bytecode with zero Python list allocations.',
    cornerCases: [
      {
        caseName: 'Delimiter argument IS A REGEX (Huge `.` and `|` trap!)',
        behavior:
          'Calling `split(col("ip"), ".")` returns **`[]` or empties** because `.` matches EVERY character in Regex! Escape metacharacters: `r"\\."`, `r"\\|"`, `r"\\$"`.',
      },
      {
        caseName: 'Trailing empty elements get dropped unless `limit = -1`!',
        behavior:
          'By default `split("a,b,", ",")` mimics Java `split` keeping or dropping depending on `limit`: pass explicit `limit = -1` (`split(col, ",", -1)`) to keep EVERY trailing empty string cleanly!',
      },
      {
        caseName: 'ANSI Mode out-of-bounds array indexing (`[idx]`)',
        behavior:
          '`split(col, ",")[5]` returns `null` when ANSI is off, BUT throws **`ArrayIndexOutOfBoundsException`** when `spark.sql.ansi.enabled=true`! Use **`try_element_at(col, 6)`** (1-based) in Spark 3.4+ / ANSI mode.',
      },
      {
        caseName: 'Splitting `""` (Empty string) returns `[""]` (1-element array, length 1!)',
        behavior:
          'Unlike `null` (which returns `null`), `split(lit(""), ",")` yields `[""]` with `size() == 1` — guard with `when(col != "", split(...))` when filtering empty tags.',
      },
    ],
  },
  'fn-upper': {
    problemStatement:
      'Country codes (`"us"`, `"Us"`, `"US"`), hex IDs, or SKUs arrive in mixed casing, causing `groupBy` and equijoins (`"us" == "US"`) to miss matches silently.',
    whyUseIt:
      '`upper()` normalizes UTF-8 text case directly on off-heap bytes cleanly before joining or aggregating.',
    cornerCases: [
      {
        caseName: 'Preserves `NULL` safely',
        behavior:
          '`upper(lit(None))` outputs `null`; empty `""` outputs `""`.',
      },
      {
        caseName: 'Numeric columns auto-cast or error cleanly',
        behavior:
          'Numeric ints (`123`) auto-cast to `"123"` in non-ANSI mode; complex structs/arrays fail Catalyst analysis (`DATATYPE_MISMATCH`).',
      },
      {
        caseName: 'Predicate Pushdown on Parquet after `upper()`',
        behavior:
          'Filtering `.filter(upper(col("country")) == "US")` can DEFEAT Parquet RowGroup Min/Max skipping because `upper()` wraps the column! Prefer storing standardized uppercase at write time.',
      },
      {
        caseName: 'Unicode locale growth (e.g. German `ß` -> `SS`)',
        behavior:
          'Length can grow cleanly inside UTF-8 output buffer; `UTF8String.toUpperCase` handles multi-byte Unicode properly without corrupting glyphs.',
      },
    ],
  },
  'fn-lower': {
    problemStatement:
      'Duplicate user accounts (`Alice@Mail.com` vs `alice@mail.com`) distort distinct user counts and cause duplicate Bronze -> Silver dimension entries.',
    whyUseIt:
      'Canonicalizing keys with `lower(trim(col("email")))` prior to hashing/deduplication guarantees accurate grouping and identity joins cleanly in 1 map pass.',
    cornerCases: [
      {
        caseName: 'Combine with `trim()` for join keys',
        behavior:
          '`lower(" user@a.com ")` leaves spaces! Always normalize via `lower(trim(col("email")))`.',
      },
      {
        caseName: '`NULL` input stays `NULL`',
        behavior:
          'Never converts `null` into `"null"` string unless cast unexpectedly beforehand.',
      },
      {
        caseName: 'Blocks Parquet min/max filter pushdown if applied at read time',
        behavior:
          'Avoid `filter(lower(col) == "us")` on unnormalized 10 TB Parquet; standardize text during ingestion writes instead.',
      },
      {
        caseName: 'Case-insensitive equality alternative: `ilike` / Equals',
        behavior:
          'If only matching patterns without transforming columns, Spark 3.3+ supports `col.ilike("%spark%")` cleanly.',
      },
    ],
  },
  'fn-length': {
    problemStatement:
      'Data quality checks need exact string sizes (PIN codes, ZIP lengths, outlier multi-MB corrupted fields) to filter corrupt records before downstream parsers choke.',
    whyUseIt:
      '`length()` reads the cached character length in JVM `UTF8String` registers cleanly (`O(1)` ASCII, char-counted UTF-8) instead of slow Python `len()` UDFs.',
    cornerCases: [
      {
        caseName: '`length(NULL)` is `NULL`, NOT `0`!',
        behavior:
          'Crucial distinction: `length("") == 0`, while `length(None)` == **`NULL`**! Wrap `coalesce(length(c), lit(0))` for safe comparisons like `len < 5`.',
      },
      {
        caseName: 'Character count (`length`) vs UTF-8 byte count (`octet_length`)',
        behavior:
          'Multi-byte emojis/Unicode characters (`"🚀"`): `length("🚀")` returns `1` character, whereas `octet_length("🚀")` returns `4` UTF-8 bytes!',
      },
      {
        caseName: 'Hidden trailing whitespace skews `length()`',
        behavior:
          '`length("US ")` returns `3`! Always measure `length(trim(col))` when checking required content length.',
      },
      {
        caseName: 'Arrays & Maps use `size()`, NOT `length()`!',
        behavior:
          'Calling `length(array_col)` fails Analysis (`DATATYPE_MISMATCH`); use `size(col)` for Arrays/Maps (`size(None)` returns `-1` in non-ANSI or `NULL` in newer/ANSI modes!).',
      },
    ],
  },
  'fn-cast': {
    problemStatement:
      'CSV/JSON ingestion reads everything cleanly as `StringType`, breaking sorting (`"100" < "20"` lexicographically!), failing SUM aggregations, and bloating storage 4x.',
    whyUseIt:
      '`.cast("int")` / `.cast(DecimalType(10, 2))` converts text cleanly into compact binary primitives (`Int`, `Long`, `Date`, `Decimal`) enabling vectorized SIMD/Tungsten math and numeric pushdown.',
    cornerCases: [
      {
        caseName: 'Silent `NULL` on bad values (`spark.sql.ansi.enabled`)',
        behavior:
          'Default `ansi=false`: `"abc".cast("int")` silently outputs **`NULL`**. With Spark 4.0 / `ansi=true`: throws **`CAST_INVALID_INPUT`** failing the job unless wrapped in `try_cast` (`expr("try_cast(col AS INT)")`)!',
      },
      {
        caseName: 'Double -> Int truncates toward zero (does NOT round)',
        behavior:
          '`lit(9.9).cast("int")` yields **`9`** (never `10`)! Also `lit(-9.9).cast("int")` -> `-9`. Call `round()` before `.cast("int")` if rounding is intended.',
      },
      {
        caseName: 'Decimal String `"12.50".cast("int")` fails / turns `NULL`!',
        behavior:
          'Casting a string containing a decimal point `"12.50"` directly to `"int"` returns **`NULL`**! Cast `"12.50".cast("double").cast("int")` (or `.cast("decimal(10,0)")`).',
      },
      {
        caseName: 'Integer Overflow Wrap-around (ANSI off) vs Exception (ANSI on)',
        behavior:
          'Casting `Long(3_000_000_000)` -> `"int"` overflows silently in `ansi=false` (`-1294967296`), throwing `ARITHMETIC_OVERFLOW` in `ansi=true`!',
      },
    ],
  },
  'fn-to-date': {
    problemStatement:
      'Dates formatted globally (`"12/31/2026"`, `"25-Dec-2026"`, ISO timestamps) cannot run calendar math, Partition Pruning, or chronological sorting cleanly while stored as raw strings.',
    whyUseIt:
      '`to_date(col, fmt)` parses custom `DateTimeFormatter` patterns straight into compact 4-byte `DateType` integers cleanly inside the JVM.',
    cornerCases: [
      {
        caseName: 'Spark 3+ Strict Legacy Parser Exception (`INCORRECT_DATETIME_FORMAT`)',
        behavior:
          'Spark 3 upgraded `SimpleDateFormat` to Java `DateTimeFormatter`: `MM` (uppercase!) = Month, `mm` = Minute, `yyyy` / `uu` = Year (`YYYY` week-based year often fails!).',
      },
      {
        caseName: 'Unparseable format string returns `NULL` or throws in ANSI',
        behavior:
          'With `ansi=false`, invalid date `"2026-02-30"` returns **`NULL`**; use `try_to_date()` in Spark 3.3+ when malformed logs shouldn’t abort Spark jobs.',
      },
      {
        caseName: 'Drops time component cleanly (unlike `to_timestamp`)',
        behavior:
          '`to_date(lit("2026-05-01 23:45:00"))` discards hours/minutes -> `2026-05-01` (4-byte integer).',
      },
      {
        caseName: 'Month/Day single-digit `"5/1/2026"` pattern',
        behavior:
          '`"MM/dd/yyyy"` fails on single digits `"5/1/2026"`; use `"M/d/yyyy"` so both 1-digit and 2-digit values parse cleanly!',
      },
    ],
  },
  'fn-date-add': {
    problemStatement:
      'Computing invoice grace periods, cohort windows (`signup_date + 30`), or SLA due dates fails with naive day integer math unless calendar month lengths & leap years (Feb 29) are honored cleanly.',
    whyUseIt:
      '`date_add(dt, days)` operates straight on Spark’s 4-byte epoch-day integer (`daysSince1970 + days`), seamlessly handling month rollovers and leap years at wire speed.',
    cornerCases: [
      {
        caseName: 'Subtracting days via negative offset (`date_add(d, -7)`)',
        behavior:
          '`date_add(d, -7)` equals `date_sub(d, 7)` (prefer negative offsets or `date_sub` cleanly without manual interval strings).',
      },
      {
        caseName: 'Dynamic column offset (`date_add(start_dt, col("grace_days"))`)',
        behavior:
          'Accepted in Spark 3.x+ (`TinyInt`/`Short`/`Int`); ensure column offset isn’t a `Long` or `String` without `.cast("int")`.',
      },
      {
        caseName: 'Passing Timestamp inputs drops time-of-day in older Spark!',
        behavior:
          '`date_add(timestamp_col, 1)` returns **`DateType`** (truncating hours/minutes!) rather than `TimestampType`. Use `timestamp_col + expr("INTERVAL 1 DAY")` to preserve timestamps!',
      },
      {
        caseName: '`NULL` in either date or days column outputs `NULL`',
        behavior:
          'Safe null propagation with zero crashes.',
      },
    ],
  },
  'fn-datediff': {
    problemStatement:
      'Tracking shipping latency, churn gaps, or invoice overdue days between two dates fails cleanly across leap years and month boundaries if solved with string arithmetic.',
    whyUseIt:
      '`datediff(end, start)` subtracts exact 4-byte integer epoch-day counters cleanly inside Catalyst with zero timezone surprises.',
    cornerCases: [
      {
        caseName: 'Argument order trap (`end` FIRST, `start` SECOND!)',
        behavior:
          '`datediff(end_dt, start_dt)` = `end - start`! Swapping arguments returns **negative numbers** (`-10` instead of `10`)!',
      },
      {
        caseName: 'Ignores hours/minutes/seconds completely!',
        behavior:
          '`datediff("2026-01-02 00:01:00", "2026-01-01 23:59:00")` returns **`1` full day** despite only 2 minutes elapsed! Use `(end_ts.cast("long") - start_ts.cast("long"))` for exact elapsed seconds/hours.',
      },
      {
        caseName: 'Unrecognized date string implicitly casts to `NULL`',
        behavior:
          'Passing raw strings formatted `"31/01/2026"` returns `null` (default expects ISO `"yyyy-MM-dd"`). Parse with `to_date()` first!',
      },
      {
        caseName: '`NULL` in either argument yields `NULL`',
        behavior:
          'Wrap `coalesce(datediff(...), lit(0))` only when missing end dates shouldn’t drop records.',
      },
    ],
  },
  'fn-sum': {
    problemStatement:
      'Summing distributed transactions globally or by key without collecting rows onto one machine requires two-phase map-side combining before network transfer.',
    whyUseIt:
      '`sum()` executes map-side partial summation inside Executor Tungsten buffers FIRST, shrinking network Shuffle volume per group key down to a single 8-byte subtotal.',
    cornerCases: [
      {
        caseName: 'Group containing ALL `NULL` values returns `NULL`, NOT `0`!',
        behavior:
          'SQL standard: `sum([null, null])` = **`NULL`** (while `sum([null, 10])` = `10`). Always wrap with `coalesce(sum("col"), lit(0))` when zero is expected!',
      },
      {
        caseName: 'Empty DataFrame (`0` input rows)',
        behavior:
          '`df.agg(sum("amt"))` returns **1 row with `NULL`**, whereas `df.groupBy("dept").agg(sum("amt"))` returns **0 rows**!',
      },
      {
        caseName: 'Decimal / Int overflow & type widening (`Int -> Long`)',
        behavior:
          'Spark widens `sum(IntType)` automatically to **`LongType`**! However, `Decimal(38, 2)` overflows (`NULL` in non-ANSI / exception in ANSI) if total exceeds 38 digits.',
      },
      {
        caseName: 'Floating-point `NaN` poisons the ENTIRE group sum!',
        behavior:
          'If ONE row has `Float("nan")`, **`sum()` across the whole group becomes `NaN`**! Clean `nanvl(col, None)` / `.fillna()` beforehand!',
      },
    ],
  },
  'fn-avg': {
    problemStatement:
      'Computing distributed means cannot simply average partition averages because uneven partition row counts (`[100]` vs `[10, 20]`) produce completely wrong math!',
    whyUseIt:
      '`avg()` automatically shuffles `(partialSum, partialCount)` tuples cleanly across Stage 0 -> Stage 1, always computing exact global weighted totals in native JVM code.',
    cornerCases: [
      {
        caseName: '`NULL` rows are EXCLUDED from denominator (`count` ignores nulls!)',
        behavior:
          '`avg([10, null, 20])` divides `30 / 2` = **`15.0`**, NOT `30 / 3 = 10.0`! Use `avg(coalesce(col, lit(0)))` if missing values represent zero.',
      },
      {
        caseName: 'Integer inputs promote to **`DoubleType` (`Float`)**',
        behavior:
          '`avg([1, 2])` returns `1.5` (`DoubleType`), preventing integer truncation.',
      },
      {
        caseName: '`NaN` poisons entire group average to `NaN`',
        behavior:
          'Unlike `NULL` (skipped), ONE IEEE `Float("nan")` row turns the entire group average into `NaN`!',
      },
      {
        caseName: 'All-null group or 0-row global agg -> `NULL`',
        behavior:
          'Dividing `0 / 0` yields `NULL` cleanly (no `ZeroDivisionError`).',
      },
    ],
  },
};
