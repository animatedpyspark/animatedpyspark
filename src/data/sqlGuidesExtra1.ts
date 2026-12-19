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
      'Passing raw string column names works for simple projections, until you need arithmetic expressions, null checks, nested struct pulls, or a join where both tables carry an `"id"` column. Plain strings carry no expression tree and cannot tell Spark which side of a join owns the field.\n\nThink of `col("name")` as a symbolic pointer on a warehouse manifest rather than a Python variable holding row data. Without that `Column` AST node, you cannot compose chained operators before Catalyst builds the physical plan.',
    whyUseIt:
      '`col("name")` builds a typed Catalyst `Column` node that chains `.cast()`, `.alias()`, `.isNull()`, arithmetic, and table-qualified paths like `col("a.id")` without running a line of Python per row. Everything compiles down to JVM bytecode during query planning.',
    cornerCases: [
      {
        caseName: 'Duplicate column after join (`AMBIGUOUS_REFERENCE`)',
        behavior:
          'Running `df1.join(df2, df1.id == df2.id).select(col("id"))` throws `AnalysisException` because both sides own an `id` column. Alias your inputs first (`a = df1.alias("a")`) and select `col("a.id")`, or pass string keys like `.join(df2, on="id")` so Spark drops the duplicate key automatically.',
      },
      {
        caseName: 'Column names containing literal dots `.` or spaces',
        behavior:
          'Spark reads a dot inside `col("user.name")` as a nested struct field lookup (`user` -> `name`). If a flat Parquet or CSV column literally has a period in its header, wrap it in backticks: ``col("`user.name`")``.',
      },
      {
        caseName: 'Non-existent columns fail at Analysis, not mid-cluster',
        behavior:
          'Even though DataFrame transforms are lazy, `col("typo")` triggers schema binding on the Driver during `.select()` or `.filter()`. That throws `AnalysisException: [UNRESOLVED_COLUMN]` immediately before any executor tasks launch.',
      },
      {
        caseName: 'Case sensitivity default (`spark.sql.caseSensitive`)',
        behavior:
          'Spark treats column names as case-insensitive by default, so `col("ID")` matches `"id"`. Flipping `spark.sql.caseSensitive` to `true` enforces exact casing—suddenly `"Salary"` and `"salary"` become distinct columns and old queries break.',
      },
    ],
  },
  'fn-lit': {
    problemStatement:
      'Writing `df.withColumn("country", "US")` raises `TypeError: col should be Column` right away. PySpark transformations require Catalyst `Column` expressions, not raw Python scalars, because the Driver builds a plan tree that JVM executors will evaluate millions of times without calling back into Python.\n\nThink of `lit("US")` as stamping a constant value onto a shipping label before the line starts moving. Instead of serializing Python objects across the Py4J bridge per row, Spark embeds that constant straight into the compiled JVM loop.',
    whyUseIt:
      '`lit("US")` turns Python scalars (`str`, `int`, `float`, `bool`, `datetime`) into native Catalyst `Literal` expressions evaluated inside JVM tight loops at near-zero memory overhead. Constants can then participate directly in `.when()`, arithmetic, and joins alongside real columns.',
    cornerCases: [
      {
        caseName: '`lit(None)` creates a `void` (`NullType`) column',
        behavior:
          'Un-cast `lit(None)` defaults to `NullType` (`void`), and Parquet or Delta writers refuse to persist `void` schemas (`CANNOT_WRITE_DATA_TYPE: null`). Always pin a concrete type on empty placeholder columns: `lit(None).cast("string")` or `lit(None).cast("long")`.',
      },
      {
        caseName: 'Passing Python `list` or `dict` directly to `lit()`',
        behavior:
          'Calling `lit([1, 2])` or passing a Python `dict` fails with `SparkRuntimeException` or `AnalysisException` across Spark versions. Build nested values with Catalyst constructors instead: `array(lit(1), lit(2))` or `create_map(...)`.',
      },
      {
        caseName: 'Float literals default to binary `DoubleType`',
        behavior:
          '`lit(0.1)` creates a 64-bit IEEE binary float, which introduces rounding drift in cents arithmetic. For currency or tax math, pair it immediately with `.cast("decimal(10, 2)")` so exact base-10 precision holds.',
      },
      {
        caseName: 'String date literals vs real `DateType`',
        behavior:
          '`lit("2026-01-01")` creates plain `StringType`, blocking calendar math and Parquet date pruning. Wrap it in `to_date(lit("2026-01-01"))` so Spark stores a 4-byte integer date.',
      },
    ],
  },
  'fn-when': {
    problemStatement:
      'Tiering transactions, tagging fraud flags, or routing business rules with Python `@udf` lambdas drags throughput down 10x–20x because every row crosses the Py4J boundary. Splitting a table via repeated `.filter()` and `.union()` passes avoids Python workers, yet forces Spark to re-scan partitions once per branch.\n\nThink of `.when().otherwise()` as a multi-gate sorting switch built into a single pass. Each row checks branches top-to-bottom inside JVM registers and exits the moment it hits the first match.',
    whyUseIt:
      '`.when().otherwise()` compiles to short-circuiting JVM `CaseWhen` bytecode inside `WholeStageCodegen *(1)`. You avoid Python workers completely, scan every partition once, and let Catalyst push static filters through matching branches.',
    cornerCases: [
      {
        caseName: 'Omitting `.otherwise(...)` injects `NULL` for unmatched rows',
        behavior:
          'If every `.when(...)` branch evaluates false and you skip `.otherwise(...)`, Spark inserts `null` rather than keeping an old column value or throwing an error. Add `.otherwise(col("existing_col"))` when preserving existing values.',
      },
      {
        caseName: 'Top-to-bottom short-circuit evaluation order',
        behavior:
          'Branches evaluate strictly in written order and stop at the first `True` check. Put stricter thresholds (`>= 90`) before broader ones (`>= 70`)—reversing them traps 95-point rows inside the lower tier forever.',
      },
      {
        caseName: '`NULL` comparisons evaluate to `UNKNOWN`, never `True`',
        behavior:
          'In SQL three-valued logic, `col("score") < 50` returns `UNKNOWN` when `score` is `null`, so `.when(col("score") < 50, "Fail")` skips null rows and drops into `.otherwise()`. Handle nulls first via `.when(col("score").isNull(), "Missing")`.',
      },
      {
        caseName: 'Bitwise `&` / `|` operator precedence trap',
        behavior:
          'Python binds bitwise `&` tighter than `>`, so `col("a") > 10 & col("b") < 5` parses `10 & col("b")` first and crashes. Wrap every clause in parentheses—`(col("a") > 10) & (col("b") < 5)`—and never use Python `and`/`or`, which raises `ValueError: Cannot convert column into bool`.',
      },
    ],
  },
  'fn-coalesce': {
    problemStatement:
      'Data lakes routinely scatter one logical field across fallback columns (`mobile`, `home_phone`, `work_phone`). Worse, numeric pipelines break whenever a missing metric enters arithmetic like `100 + NULL` and turns the whole sum into `NULL`.\n\nThink of `F.coalesce(c1, c2, lit(0))` as an assembly-line fallback chute that grabs the first populated part and drops in a spare default when every bin is empty. Without it, you end up nesting verbose `.when(c1.isNotNull(), c1)` chains across every optional column.',
    whyUseIt:
      '`F.coalesce(c1, c2, lit(0))` selects the first non-null value left-to-right in one short-circuiting Catalyst expression. It keeps fallback logic readable and swaps missing numbers for safe defaults before arithmetic runs.',
    cornerCases: [
      {
        caseName: 'Two completely different `coalesce` methods exist in PySpark',
        behavior:
          '`F.coalesce(col1, col2)` picks horizontally across **column values inside each row**. By contrast, `df.coalesce(4)` shrinks **partition file counts** across the cluster without a full shuffle—confusing the two breaks either your metrics or your output layout.',
      },
      {
        caseName: 'Empty strings `""` do NOT trigger a fallback',
        behavior:
          'Spark treats `""` as a valid non-null string of length zero, so `coalesce(lit(""), lit("N/A"))` returns `""`. Normalize blanks to null first with `when(trim(col("c")) == "", None).otherwise(col("c"))` when empty text should fall through.',
      },
      {
        caseName: 'IEEE float `NaN` bypasses `F.coalesce()` completely',
        behavior:
          'Floating-point `NaN` (`float("nan")`) is not SQL `NULL`, so `coalesce(lit(float("nan")), lit(0.0))` returns `NaN` instead of `0.0`. Scrub float columns with `nanvl(col, lit(None))` or `df.fillna(0.0)` before calling `coalesce`.',
      },
      {
        caseName: 'Implicit type widening across mismatched fallbacks',
        behavior:
          'Mixing `Int` and `String` branches inside `coalesce` casts integers to `StringType` automatically. Incompatible types like `Struct` and `Int` fail with `DATATYPE_MISMATCH`, so align fallback types intentionally.',
      },
    ],
  },
  'fn-concat': {
    problemStatement:
      'Building multi-part identifiers (`prefix + "-" + id`) trips up engineers coming from Python string math. Using `+` between `Column` objects tells Catalyst to perform arithmetic addition, turning strings into `NULL` or raising type errors.\n\nThink of `concat()` as welding mandatory pieces onto one steel frame: when every piece is present, you get one tight buffer; if even one piece is `NULL`, the weld voids and emits `NULL`.',
    whyUseIt:
      '`concat()` packs multiple columns into a single off-heap `UTF8String` buffer per row inside JVM memory with zero shuffle overhead. Use it when every component is mandatory and any missing piece should invalidate the whole key.',
    cornerCases: [
      {
        caseName: 'One `NULL` input poisons the entire result',
        behavior:
          '`concat(lit("Ada"), lit(None), lit("Lovelace"))` returns `NULL`, wiping out the populated values. Switch to `concat_ws()` whenever optional parts should simply drop out.',
      },
      {
        caseName: 'Empty string `""` does NOT poison `concat()`',
        behavior:
          'Because `""` is non-null, `concat(lit("A"), lit(""), lit("B"))` produces `"AB"`. Guard blank fields with `nullif(col, lit(""))` if empty strings mean missing data.',
      },
      {
        caseName: 'Auto-casting primitives vs failing on complex types',
        behavior:
          'Numbers and dates auto-cast to `StringType` inside `concat()`, following default string formatting. Passing arrays of structs or maps throws `DATATYPE_MISMATCH` unless you stringify them first.',
      },
      {
        caseName: '`concat()` is overloaded for `ArrayType` columns',
        behavior:
          'Passing `ArrayType` columns into `concat(arr1, arr2)` stitches arrays element-by-element (`["a"] + ["b"]` -> `["a", "b"]`). The same null rule holds: if either array is `null`, the combined array becomes `null`.',
      },
    ],
  },
  'fn-concat-ws': {
    problemStatement:
      'Joining optional pieces like `first_name`, `middle_name`, and `last_name` with plain `concat()` breaks on real customer records. Missing a middle name wipes the entire full name to `NULL`, while naive delimiter pasting leaves ugly dangling separators like `"Ada--Lovelace"`.\n\nThink of `concat_ws(sep, *cols)` as a smart label printer that ignores empty slots and prints glue only between populated values. You get consistent composite strings in one scan without nested `when()` guards.',
    whyUseIt:
      '`concat_ws(sep, *cols)` skips `NULL` columns automatically and inserts the delimiter only between surviving values in a single vectorized pass. It also flattens `ArrayType(StringType)` columns directly without `explode()`.',
    cornerCases: [
      {
        caseName: 'All inputs `NULL` returns `""`, not `NULL`',
        behavior:
          '`concat_ws("-", lit(None), lit(None))` returns an empty string `""` rather than `NULL`. Wrap the output in `nullif(res, lit(""))` if an all-missing record should remain `NULL` downstream.',
      },
      {
        caseName: 'A `NULL` separator nukes every row',
        behavior:
          'Passing `None` or a null column as the first separator argument forces `concat_ws` to output `NULL` for every row regardless of populated data columns.',
      },
      {
        caseName: 'Empty strings `""` are treated as real values',
        behavior:
          'Unlike `NULL`, an empty string `""` is NOT skipped, so `concat_ws("-", lit("A"), lit(""), lit("C"))` produces `"A--C"`. Normalize blank strings with `nullif(trim(col), lit(""))` beforehand to avoid doubled separators.',
      },
      {
        caseName: 'Direct flattening of `ArrayType(StringType)` columns',
        behavior:
          'Calling `concat_ws(",", col("tags_array"))` joins every non-null element of a list column into one string without `explode()` or Python UDFs. Non-string element arrays may need `.cast("array<string>")` first.',
      },
    ],
  },
  'fn-trim': {
    problemStatement:
      'CSV exports and manual web forms routinely smuggle stray spaces onto key fields (`" US"` vs `"US"`). Those invisible bytes look identical in notebooks, yet split `groupBy` buckets apart and cause joins to miss matching rows.\n\nThink of `trim()` as shaving stray cardboard tabs off both ends of a box before scanning its barcode. Wait until after a join to inspect whitespace and your match rates have already dropped.',
    whyUseIt:
      '`trim()` (alongside `ltrim()` and `rtrim()`) strips leading and trailing spaces directly across raw `UTF8String` byte buffers inside the JVM. Run it during Silver writes so downstream joins and groupings share exact byte keys.',
    cornerCases: [
      {
        caseName: 'Leaves internal spaces untouched',
        behavior:
          '`trim(lit("  New   York  "))` strips only outer edges and outputs `"New   York"`. Chain `regexp_replace(trim(col), r"\\s+", " ")` when multiple internal spaces must collapse to one.',
      },
      {
        caseName: 'Plain `trim()` only strips ASCII spaces (`0x20`)',
        behavior:
          'Tabs (`\\t`), newlines (`\\n`), and non-breaking spaces (`\\u00A0`) slip past bare `trim(col)`. Pass an explicit strip set (`trim(col, " \\t\\n")`) on Spark 3.5+ or scrub whitespace classes with `regexp_replace`.',
      },
      {
        caseName: 'Whitespace-only text becomes `""`, not `NULL`',
        behavior:
          '`trim(lit("   "))` turns into `""` (length 0), while `trim(lit(None))` stays `NULL`. Pair with `nullif(trim(col), lit(""))` when blank strings should act as missing values.',
      },
      {
        caseName: 'Custom strip character sets across Spark versions',
        behavior:
          'Older Spark 3.x PySpark wrappers only trimmed spaces unless you called SQL `expr("trim(LEADING \'0\' FROM code)")` to strip zeros. Spark 3.5+ accepts custom strip characters straight in `F.trim(col, "0$")`.',
      },
    ],
  },
  'fn-regexp-replace': {
    problemStatement:
      'Cleaning dirty phone numbers, masking PII, or normalizing free-text tokens bogs down fast when wrapped inside a Python `re.sub()` `@udf`. Moving strings across Py4J row-by-row and running Python\'s regex engine burns executor CPU.\n\nPlain `.replace()` handles fixed literals, yet misses variable patterns like arbitrary punctuation or multi-digit codes. You need a pattern matcher that stays inside JVM executor threads.',
    whyUseIt:
      '`regexp_replace()` compiles a Java `Pattern` blueprint once per partition inside JVM memory and applies it directly across executor buffers with zero Python worker IPC. That routinely beats Python regex UDFs by 10x–30x on wide text tables.',
    cornerCases: [
      {
        caseName: 'Double escaping between Python strings and Java regex',
        behavior:
          'Always use Python raw strings like `r"\\d+"` so Python does not swallow backslashes. Literal dots and dollar signs still need regex escaping (`r"\\."`, `r"\\$"`), otherwise `.` matches every character in the string.',
      },
      {
        caseName: 'Catastrophic backtracking (ReDoS) stalls single tasks',
        behavior:
          'Nested quantifiers like `(a+)+b` can pin one executor core at 100% CPU for hours on a single malformed row. Keep patterns bounded or non-greedy, and test regexes against ugly samples before full-cluster runs.',
      },
      {
        caseName: 'Capture group syntax uses `$1`, not Python `\\1`',
        behavior:
          'Spark delegates replacement to Java regex, so reference capture groups with `$1` and `$2` (`regexp_replace(c, r"(\\d{3})(\\d{4})", "$1-$2")`). Writing `\\1` emits literal characters instead of the captured digits.',
      },
      {
        caseName: '`NULL` inputs pass through without crashing',
        behavior:
          'If either the input column or the regex pattern evaluates to `NULL`, `regexp_replace` emits `NULL` for that row instead of throwing a `NullPointerException`.',
      },
    ],
  },
  'fn-split': {
    problemStatement:
      'Comma-separated tag lists, breadcrumb URL paths, and pipe-delimited logs often land in raw tables as flat strings. Leaving them as strings blocks element indexing, length checks, and row explosions until you parse them into arrays.\n\nCalling a Python `s.split(",")` UDF solves the parsing yet allocates millions of Python lists only to serialize them back into JVM buffers. Catalyst can slice those off-heap bytes in place.',
    whyUseIt:
      '`split()` slices raw strings directly into contiguous `UnsafeArrayData` off-heap arrays inside JVM bytecode with zero Python allocations. Once split, you can pull indexed elements, check `size()`, or `explode()` downstream.',
    cornerCases: [
      {
        caseName: 'The delimiter argument is a Java regex, NOT a literal string',
        behavior:
          'Calling `split(col("ip"), ".")` returns empty arrays because `.` matches every single character in regex! Escape metacharacters like `r"\\."`, `r"\\|"`, or `r"\\$"`—an unescaped `"|"` splits every letter apart.',
      },
      {
        caseName: 'Trailing empty elements drop unless `limit = -1`',
        behavior:
          'Without `limit=-1`, trailing delimiters like `"a,b,"` can drop trailing empty slots under default Java split rules. Pass `split(col, ",", -1)` whenever positional CSV fields at the end must stay aligned.',
      },
      {
        caseName: 'Out-of-bounds `[idx]` indexing crashes under ANSI mode',
        behavior:
          '`split(col, ",")[5]` returns `NULL` when ANSI mode is off, yet throws `ArrayIndexOutOfBoundsException` when `spark.sql.ansi.enabled=true` (default in Spark 4.0). Use 1-based `try_element_at(arr, 6)` when rows vary in length.',
      },
      {
        caseName: 'Splitting `""` returns a 1-element array `[""]`',
        behavior:
          'Unlike `NULL` (which returns `NULL`), `split(lit(""), ",")` emits `[""]` with `size() == 1`. Guard empty strings first with `when(col != "", split(...))` if `""` represents an empty tag list.',
      },
    ],
  },
  'fn-upper': {
    problemStatement:
      'Country codes (`"us"`, `"Us"`, `"US"`), currency tickers, and SKUs rarely arrive from partner APIs in uniform casing. One stray lowercase `"us"` fractures `groupBy` buckets and causes equality joins to drop valid matches.\n\nNormalizing text fixes correctness, yet wrapping a column in `upper()` inside `.filter()` carries a real I/O trade-off. Wrapping a column inside a function blocks Parquet from skipping row groups using stored Min/Max statistics.',
    whyUseIt:
      '`upper()` normalizes UTF-8 bytes directly inside off-heap buffers in one map pass prior to joins or aggregations. Apply it once during Silver writes so downstream readers can filter against plain standardized strings.',
    cornerCases: [
      {
        caseName: 'Preserves `NULL` and empty strings',
        behavior:
          '`upper(lit(None))` outputs `NULL` and `upper(lit(""))` outputs `""`. It never converts missing values into the literal string `"NULL"`.',
      },
      {
        caseName: 'Primitive numbers auto-cast in non-ANSI mode',
        behavior:
          'Integer columns like `123` implicitly cast to `"123"`, while complex `Struct` or `Array` columns fail analysis with `DATATYPE_MISMATCH`. Keep casing transforms strictly on string fields.',
      },
      {
        caseName: 'Read-time `upper()` defeats Parquet Min/Max pruning',
        behavior:
          'Running `.filter(upper(col("country")) == "US")` blocks Parquet from using RowGroup min/max bounds because every disk value must transform before comparison. Standardize on write so readers filter raw `col("country") == "US"`.',
      },
      {
        caseName: 'Unicode expansion (e.g., German `ß` -> `SS`)',
        behavior:
          '`UTF8String.toUpperCase` handles multi-byte Unicode scaling accurately, even when one lowercase glyph turns into two uppercase bytes. Expect output byte counts to grow slightly on international text.',
      },
    ],
  },
  'fn-lower': {
    problemStatement:
      'User email addresses like `Alice@Mail.com` and `alice@mail.com` belong to the exact same person, yet Spark hash joins and `countDistinct()` treat them as two separate keys. Left unnormalized, Bronze-to-Silver pipelines inflate user counts and duplicate dimension rows.\n\nThink of `lower()` as grinding every key down to one standard keyway before inserting it into a hash table. Just remember: normalizing during Silver writes saves every downstream query from losing Parquet row-group pruning.',
    whyUseIt:
      '`lower(trim(col("email")))` generates canonical lowercase join and deduplication keys inside one JVM map stage. Matching records hash to the exact same partition bucket with zero Python overhead.',
    cornerCases: [
      {
        caseName: 'Lowercasing alone misses leading or trailing spaces',
        behavior:
          '`lower(" user@a.com ")` still retains edge whitespace that breaks equality joins. Always pair both functions as `lower(trim(col("email")))` on user-entered keys.',
      },
      {
        caseName: 'Null values stay `NULL`',
        behavior:
          'Missing inputs stay `NULL` rather than becoming `"null"`. Watch out only if an upstream exporter wrote the literal 4-letter string `"NULL"`, which `lower()` turns into `"null"`.',
      },
      {
        caseName: 'Blocks Parquet RowGroup pushdown when used in filters',
        behavior:
          'Filtering `.filter(lower(col("email")) == "a@b.com")` forces full column scans on unnormalized Parquet files because min/max statistics reflect mixed-case disk bytes. Normalize before writing Silver tables.',
      },
      {
        caseName: 'Use `ilike` for ad-hoc pattern matching',
        behavior:
          'If you only need case-insensitive substring matching without mutating columns, Spark 3.3+ supports `col.ilike("%spark%")` directly.',
      },
    ],
  },
  'fn-length': {
    problemStatement:
      'Data quality gates routinely check string sizes to catch truncated PINs, invalid ZIP codes, or multi-megabyte log fields before JSON parsers exhaust executor memory. Wrapping Python `len()` in a UDF drags every string across Py4J just to inspect one integer.\n\nRemember that Spark separates character counts from raw UTF-8 byte counts, and treats empty strings differently from nulls. Mixing those up causes subtle bugs on emojis and null checks.',
    whyUseIt:
      '`length()` inspects `UTF8String` byte headers straight in JVM memory (`O(1)` for ASCII, fast character counting for multi-byte UTF-8) with zero Python serialization. Use it to gate corrupt payload sizes early in the DAG.',
    cornerCases: [
      {
        caseName: '`length(NULL)` is `NULL`, NOT `0`',
        behavior:
          '`length("")` returns `0`, whereas `length(lit(None))` returns `NULL`. Writing `length(col) < 5` drops null rows instead of flagging them unless you wrap it in `coalesce(length(col), lit(0)) < 5`.',
      },
      {
        caseName: 'Character count (`length`) vs UTF-8 byte count (`octet_length`)',
        behavior:
          'On multi-byte Unicode like `"🚀"`, `length("🚀")` returns `1` character, whereas `octet_length("🚀")` returns `4` UTF-8 bytes. Reach for `octet_length()` when guarding network payload or buffer limits.',
      },
      {
        caseName: 'Trailing whitespace skews `length()`',
        behavior:
          '`length("US ")` returns `3`, letting padded blanks sneak past minimum-length rules. Always measure `length(trim(col))` when checking real non-blank text length.',
      },
      {
        caseName: 'Arrays and Maps require `size()`, not `length()`',
        behavior:
          'Passing an array or map into `length()` fails query analysis with `DATATYPE_MISMATCH`. Call `size(col)` for collections—and watch null behavior, as `size(None)` returns `-1` in legacy non-ANSI Spark and `NULL` under ANSI mode.',
      },
    ],
  },
  'fn-cast': {
    problemStatement:
      'CSV and raw JSON readers routinely ingest ambiguous fields as `StringType`, leaving numbers trapped as text. Stored as strings, `"100"` sorts before `"20"`, `sum()` refuses to compile, and Parquet dictionary compression shrinks far less than native binary primitives.\n\nThink of `.cast()` as repacking loose text crates onto fixed-width binary pallets before stacking the warehouse. Here is where teams get burned: Spark\'s ANSI mode decides whether malformed strings turn into `NULL` or fail the entire job mid-stage.',
    whyUseIt:
      '`.cast("int")` and `.cast(DecimalType(10, 2))` convert text into compact binary primitives (`Int`, `Long`, `Date`, `Decimal`). That enables vectorized Tungsten arithmetic, tighter Parquet encoding, and numeric min/max filter pushdown.',
    cornerCases: [
      {
        caseName: 'Silent `NULL` vs `CAST_INVALID_INPUT` under ANSI mode',
        behavior:
          'With `spark.sql.ansi.enabled=false`, `"abc".cast("int")` turns into `NULL` with no warning. With `ansi=true` (Spark 4.0 default), bad strings fail the job with `CAST_INVALID_INPUT`—use `try_cast` (`expr("try_cast(col AS INT)")`) to route corrupt rows safely.',
      },
      {
        caseName: 'Double-to-Int truncates toward zero (no rounding)',
        behavior:
          '`lit(9.9).cast("int")` yields `9`, and `lit(-9.9).cast("int")` yields `-9`—it simply chops off the fractional bits. Call `round()` before `.cast("int")` whenever standard rounding is expected.',
      },
      {
        caseName: 'Decimal strings like `"12.50"` fail direct `Int` casts',
        behavior:
          'Casting `"12.50"` straight to `"int"` produces `NULL` (or throws under ANSI) because integer parsers reject decimal points. Chain `.cast("double").cast("int")` or `.cast("decimal(10, 0)")` first.',
      },
      {
        caseName: 'Integer overflow wraps around when ANSI is off',
        behavior:
          'Casting `Long(3_000_000_000)` to `"int"` wraps into negative garbage (`-1294967296`) when `ansi=false`, whereas `ansi=true` throws `ARITHMETIC_OVERFLOW`. Check value ceilings before narrowing integer widths.',
      },
    ],
  },
  'fn-to-date': {
    problemStatement:
      'Partner feeds deliver dates in every dialect imaginable (`"12/31/2026"`, `"25-Dec-2026"`, full ISO timestamps). While those values sit as strings, chronological sorting breaks on non-ISO formats and partition pruning skips nothing.\n\nThink of `to_date(col, fmt)` as translating regional shipping stamps into a single 4-byte epoch counter (days since 1970-01-01). Notice one trap when upgrading from Spark 2 to Spark 3+: Spark adopted Java\'s strict `DateTimeFormatter`, turning loose patterns into hard job failures.',
    whyUseIt:
      '`to_date(col, fmt)` parses custom string patterns straight into compact 4-byte `DateType` integers inside JVM executors. Once parsed, dates support calendar math, exact chronological sorting, and Parquet date pushdown.',
    cornerCases: [
      {
        caseName: 'Spark 3+ strict `DateTimeFormatter` token rules',
        behavior:
          'Spark 3 replaced legacy `SimpleDateFormat` with strict `DateTimeFormatter`: `MM` (uppercase) means month while `mm` means minute, and `YYYY` (week-based year) often fails where `yyyy` or `uu` works. Swapped casing throws `INCORRECT_DATETIME_FORMAT`.',
      },
      {
        caseName: 'Invalid calendar dates return `NULL` or throw under ANSI',
        behavior:
          'Strings like `"2026-02-30"` return `NULL` when ANSI is off, yet abort the job when ANSI is on. Use `try_to_date()` in Spark 3.3+ whenever dirty upstream logs should convert to `NULL` instead of killing jobs.',
      },
      {
        caseName: 'Discards time-of-day components',
        behavior:
          '`to_date(lit("2026-05-01 23:45:00"))` drops hours, minutes, and seconds, storing only `2026-05-01` as a 4-byte day integer. Reach for `to_timestamp()` if sub-day precision matters.',
      },
      {
        caseName: 'Single-digit month/day inputs (`"5/1/2026"`)',
        behavior:
          'Pattern `"MM/dd/yyyy"` rejects single-digit values like `"5/1/2026"` under strict parsing. Switch the pattern to `"M/d/yyyy"` so both one-digit and two-digit dates parse properly.',
      },
    ],
  },
  'fn-date-add': {
    problemStatement:
      'Calculating invoice grace periods, 30-day cohort windows (`signup_date + 30`), or SLA due dates fails fast if you try naive integer arithmetic on `YYYYMMDD` fields. Real calendar math must cross 28-, 30-, and 31-day boundaries plus leap years like Feb 29.\n\nBecause Catalyst stores `DateType` internally as a 4-byte integer of days since 1970-01-01, shifting dates by `N` days compiles to adding two integers in CPU registers. Watch out if you hand it a timestamp column, though.',
    whyUseIt:
      '`date_add(dt, days)` adds integer offsets straight onto Spark\'s internal epoch-day counter, honoring month lengths and leap years automatically at native integer speed.',
    cornerCases: [
      {
        caseName: 'Subtracting days via negative offset (`date_add(d, -7)`)',
        behavior:
          'Passing a negative integer like `date_add(d, -7)` equals `date_sub(d, 7)` identically. Use negative offsets or `date_sub` directly without concatenating SQL interval strings.',
      },
      {
        caseName: 'Dynamic column offsets require integer types',
        behavior:
          'Spark 3.x+ accepts a column as the second argument (`date_add(start_dt, col("grace_days"))`) for `TinyInt`, `Short`, or `Int`. Passing a `Long` or `String` column fails analysis unless you `.cast("int")` first.',
      },
      {
        caseName: 'Timestamp inputs drop time-of-day and return `DateType`',
        behavior:
          'Passing a `TimestampType` column into `date_add(ts, 1)` drops hours, minutes, and seconds and outputs a `DateType` column! Add intervals via `ts + expr("INTERVAL 1 DAY")` whenever time-of-day precision must survive.',
      },
      {
        caseName: 'Null propagation across either argument',
        behavior:
          'If either the base date or the day offset column is `NULL`, `date_add` returns `NULL` for that row with zero exceptions.',
      },
    ],
  },
  'fn-datediff': {
    problemStatement:
      'Measuring shipping latency, churn gaps, or overdue invoice days sounds simple until string dates hit month rollovers, leap years, and varying time zones. Hand-rolled math breaks right on the calendar edges.\n\nThink of `datediff(end, start)` as subtracting two page numbers in an epoch calendar index (`end - start`). Two traps catch engineers off guard: the end date comes FIRST, and hours/minutes get completely ignored.',
    whyUseIt:
      '`datediff(end, start)` subtracts exact 4-byte epoch-day integers inside Catalyst with zero timezone distortion, giving consistent whole-day spans across leap years and month boundaries.',
    cornerCases: [
      {
        caseName: 'Argument order trap: `end` FIRST, `start` SECOND',
        behavior:
          '`datediff(end_dt, start_dt)` computes `end - start`. Swapping them into `(start, end)` order flips every metric negative (`-10` instead of `10`) with no warning.',
      },
      {
        caseName: 'Completely ignores hours, minutes, and seconds',
        behavior:
          '`datediff("2026-01-02 00:01:00", "2026-01-01 23:59:00")` returns `1` full day even though only two minutes elapsed! Cast timestamps to epoch seconds (`end_ts.cast("long") - start_ts.cast("long")`) when sub-day accuracy matters.',
      },
      {
        caseName: 'Unrecognized date strings evaluate to `NULL`',
        behavior:
          'Passing raw strings like `"31/01/2026"` relies on Spark\'s default ISO cast (`yyyy-MM-dd`), turning unrecognized formats into `NULL` (or throwing under ANSI). Parse custom formats with `to_date()` first.',
      },
      {
        caseName: '`NULL` in either argument yields `NULL`',
        behavior:
          'If either `end` or `start` is `NULL` (such as an open ticket with no close date), `datediff` outputs `NULL`. Wrap with `coalesce(datediff(end, start), lit(0))` or substitute `current_date()` for open records.',
      },
    ],
  },
  'fn-sum': {
    problemStatement:
      'Adding up billions of transactions across a cluster cannot work by shipping every raw row over the network to one reducer. That saturates NICs and triggers heavy shuffle disk spills.\n\nThink of `sum()` as keeping a local register tally at each store before shipping one subtotal to headquarters. Executors fold millions of rows into one partial sum in memory first, shrinking network shuffle traffic down to a single scalar per group key.',
    whyUseIt:
      '`sum()` runs two-phase aggregation: executors compute partial sums inside Tungsten hash maps first, then shuffle only compact subtotals across the network for the final merge.',
    cornerCases: [
      {
        caseName: 'Group containing all `NULL` values returns `NULL`, not `0`',
        behavior:
          'Following SQL rules, `sum([null, null])` returns `NULL`, while `sum([null, 10])` ignores nulls and returns `10`. Wrap totals in `coalesce(sum("col"), lit(0))` whenever empty-value groups must report zero.',
      },
      {
        caseName: 'Empty DataFrame (`0` rows): global vs `groupBy`',
        behavior:
          '`df.agg(sum("amt"))` on a 0-row DataFrame returns **1 row containing `NULL`**, whereas `df.groupBy("dept").agg(sum("amt"))` returns **0 rows**. Downstream assertions need to account for that split.',
      },
      {
        caseName: 'Type widening (`Int` -> `Long`) and `Decimal` overflow',
        behavior:
          'Spark widens `sum(IntType)` automatically to `LongType` so totals do not wrap easily. High-precision `Decimal(38, 2)` sums, however, return `NULL` (non-ANSI) or abort with overflow (ANSI) if totals pass 38 digits.',
      },
      {
        caseName: 'One `NaN` float poisons the entire group sum',
        behavior:
          'Unlike SQL `NULL` (which `sum()` skips), one IEEE `Float("nan")` row turns the total for that entire group into `NaN`. Scrub floats with `nanvl(col, lit(None))` or `.fillna(0.0)` before aggregating.',
      },
    ],
  },
  'fn-avg': {
    problemStatement:
      'Computing a cluster-wide average fails outright if each partition computes its own local mean and averages those means later. Uneven partition sizes (`[100]` in partition A vs `[10, 20]` in partition B) skew unweighted averages into completely wrong numbers.\n\nThink of `avg()` as shipping both the cash drawer total AND the receipt count from each register instead of just the average ticket price. Stage 1 merges `(partialSum, partialCount)` tuples across executors so the final division stays exact regardless of partition skew.',
    whyUseIt:
      '`avg()` shuffles `(partialSum, partialCount)` pairs across Stage 0 and Stage 1 in native JVM buffers, guaranteeing exact weighted global means without moving raw rows across the network.',
    cornerCases: [
      {
        caseName: '`NULL` rows drop out of BOTH numerator and denominator',
        behavior:
          '`avg([10, null, 20])` computes `30 / 2 = 15.0`, NOT `30 / 3 = 10.0`. Wrap inputs in `avg(coalesce(col, lit(0)))` whenever missing values represent zero rather than unknown records.',
      },
      {
        caseName: 'Integer columns promote to `DoubleType`',
        behavior:
          '`avg([1, 2])` automatically returns `1.5` (`DoubleType`), preventing integer truncation to `1`. Expect downstream schemas to shift from integer to float.',
      },
      {
        caseName: 'One `NaN` value poisons the entire group average',
        behavior:
          'While `NULL` rows are skipped, a single IEEE `Float("nan")` row corrupts the running sum and turns the whole group average into `NaN`. Scrub `NaN` values first using `nanvl(col, lit(None))`.',
      },
      {
        caseName: 'All-null group or 0-row global aggregate yields `NULL`',
        behavior:
          'When a group contains zero non-null values (`0 / 0`), `avg()` returns `NULL` rather than throwing a `ZeroDivisionError`.',
      },
    ],
  },
};
