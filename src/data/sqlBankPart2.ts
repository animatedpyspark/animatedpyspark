import { SqlFunctionModule } from '../types/sqlBank';

export const SQL_BANK_PART_2: SqlFunctionModule[] = [
  {
    id: 'fn-regexp-replace',
    name: 'regexp_replace',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import regexp_replace',
    sparkNote:
      'Compiles one Java `Pattern` per task, then decodes `UTF8String` into JVM `String` objects per row — avoid catastrophic backtracking regexes to keep G1GC healthy!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Java Pattern Matcher',
    questions: [
      {
        id: 'rgx-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Remove non-numeric characters from `phone` numbers.',
        inputCode: `df = spark.createDataFrame([('+91-987-654',), ('123 456',)], ['phone'])`,
        inputTables: [{ columns: ['phone'], rows: [['+91-987-654'], ['123 456']] }],
        expectedOutput: { columns: ['phone_clean'], rows: [['91987654'], ['123456']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, col
df.select(regexp_replace(col("phone"), r"[^0-9]", "").alias("phone_clean")).show()`,
        animationHint: 'Java Matcher strips every character outside ASCII `0-9`.',
      },
      {
        id: 'rgx-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Replace multiple spaces with a single space in `name`.',
        inputCode: `df = spark.createDataFrame([('John   Doe',)], ['name'])`,
        inputTables: [{ columns: ['name'], rows: [['John   Doe']] }],
        expectedOutput: { columns: ['name_clean'], rows: [['John Doe']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, col
df.select(regexp_replace(col("name"), r"\\s+", " ").alias("name_clean")).show()`,
        animationHint: '`\\s+` collapses variable whitespace spans in 1 pass.',
      },
      {
        id: 'rgx-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Remove commas from numeric `amount` strings.',
        inputCode: `df = spark.createDataFrame([('1,200',), ('5,000',)], ['amount'])`,
        inputTables: [{ columns: ['amount'], rows: [['1,200'], ['5,000']] }],
        expectedOutput: { columns: ['amount_clean'], rows: [['1200'], ['5000']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, col
df.select(regexp_replace(col("amount"), ",", "").alias("amount_clean")).show()`,
        animationHint: 'Simple literals (`","`) also work with `translate()`/`replace()` in pure UTF8!',
      },
      {
        id: 'rgx-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: "Remove `'-'` characters from `account` numbers.",
        inputCode: `df = spark.createDataFrame([('12-34-56',)], ['account'])`,
        inputTables: [{ columns: ['account'], rows: [['12-34-56']] }],
        expectedOutput: { columns: ['account_clean'], rows: [['123456']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, col
df.select(regexp_replace(col("account"), "-", "").alias("account_clean")).show()`,
        animationHint: 'Strips dash separators cleanly before casting.',
      },
      {
        id: 'rgx-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: "Replace all digits in `code` with `'#'`.",
        inputCode: `df = spark.createDataFrame([('A123',)], ['code'])`,
        inputTables: [{ columns: ['code'], rows: [['A123']] }],
        expectedOutput: { columns: ['masked'], rows: [['A###']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, col
df.select(regexp_replace(col("code"), r"\\d", "#").alias("masked")).show()`,
        animationHint: 'Masks digits inline for PII redaction.',
      },
      {
        id: 'rgx-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Normalize `name` by removing punctuation and collapsing repeated spaces into one.',
        inputCode: `df = spark.createDataFrame([('John,  Doe!',)], ['name'])`,
        inputTables: [{ columns: ['name'], rows: [['John,  Doe!']] }],
        expectedOutput: { columns: ['name_clean'], rows: [['John Doe']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, trim, col
cleaned = trim(regexp_replace(regexp_replace(col("name"), r"[^A-Za-z0-9\\s]", ""), r"\\s+", " "))
df.select(cleaned.alias("name_clean")).show()`,
        animationHint: 'Chains inside one WholeStageCodegen projection stage.',
      },
      {
        id: 'rgx-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: "Clean currency strings containing `'$'` and commas so they can cast to numeric.",
        inputCode: `df = spark.createDataFrame([('$1,200.50',), ('$50',)], ['amount'])`,
        inputTables: [{ columns: ['amount'], rows: [['$1,200.50'], ['$50']] }],
        expectedOutput: { columns: ['amount_clean'], rows: [['1200.50'], ['50']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, col
df.select(regexp_replace(col("amount"), r"[$,]", "").alias("amount_clean")).show()`,
        animationHint: 'Character class `[$,]` replaces both symbols in single scan.',
      },
      {
        id: 'rgx-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          "Clean messy financial strings (`'$1,200.50'`, `'EUR 90.00'`, `'(500.25)'`, `'N/A'`): convert parenthesized accounting negatives to minus, strip currency/commas, cast valid numbers (`null` otherwise).",
        inputCode: `df = spark.createDataFrame([('$1,200.50',), ('EUR 90.00',), ('(500.25)',), ('N/A',)], ['raw'])`,
        inputTables: [{ columns: ['raw'], rows: [['$1,200.50'], ['EUR 90.00'], ['(500.25)'], ['N/A']] }],
        expectedOutput: { columns: ['amount'], rows: [['1200.5'], ['90.0'], ['-500.25'], ['NULL']] },
        solutionCode: `from pyspark.sql.functions import regexp_replace, when, col, concat, lit
neg_fixed = when(col("raw").rlike(r"^\\(.*\\)$"), concat(lit("-"), regexp_replace(col("raw"), r"[()]", ""))).otherwise(col("raw"))
digits = regexp_replace(neg_fixed, r"[^0-9.-]", "")
df.select(when(digits.rlike(r"^-?\\d+(\\.\\d+)?$"), digits.cast("double")).alias("amount")).show()`,
        animationHint: 'Handles accounting parenthesis signs cleanly with pure native expressions (zero UDFs)!',
      },
    ],
  },
  {
    id: 'fn-split',
    name: 'split',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import split',
    sparkNote:
      'Compiles delimited strings into Tungsten `GenericArrayData` / `UnsafeArrayData` slots. Careful: delimiter argument is a REGEX — escape pipes `"\\\\|"` and dots `"\\\\."`!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Regex Split -> ArrayData',
    questions: [
      {
        id: 'spl-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Split comma-separated `tags` into an array.',
        inputCode: `df = spark.createDataFrame([('spark,sql,aws',)], ['tags'])`,
        inputTables: [{ columns: ['tags'], rows: [['spark,sql,aws']] }],
        expectedOutput: { columns: ['tags_array'], rows: [["['spark', 'sql', 'aws']"]] },
        solutionCode: `from pyspark.sql.functions import split, col
df.select(split(col("tags"), ",").alias("tags_array")).show()`,
        animationHint: 'Stores compact offset-encoded elements inside `UnsafeArrayData`.',
      },
      {
        id: 'spl-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Split a full `name` into tokens using a space delimiter.',
        inputCode: `df = spark.createDataFrame([('John Doe',)], ['name'])`,
        inputTables: [{ columns: ['name'], rows: [['John Doe']] }],
        expectedOutput: { columns: ['parts'], rows: [["['John', 'Doe']"]] },
        solutionCode: `from pyspark.sql.functions import split, col
df.select(split(col("name"), " ").alias("parts")).show()`,
        animationHint: 'Produces 2-element UTF8 array.',
      },
      {
        id: 'spl-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Split pipe-separated `code` into an array.',
        inputCode: `df = spark.createDataFrame([('A|B|C',)], ['code'])`,
        inputTables: [{ columns: ['code'], rows: [['A|B|C']] }],
        expectedOutput: { columns: ['parts'], rows: [["['A', 'B', 'C']"]] },
        solutionCode: `from pyspark.sql.functions import split, col
df.select(split(col("code"), r"\\|").alias("parts")).show()`,
        animationHint: 'Escaping `"\\\\|"` prevents Regex empty-string OR bug!',
      },
      {
        id: 'spl-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: "Split a `path` using `'/'`.",
        inputCode: `df = spark.createDataFrame([('a/b/c',)], ['path'])`,
        inputTables: [{ columns: ['path'], rows: [['a/b/c']] }],
        expectedOutput: { columns: ['parts'], rows: [["['a', 'b', 'c']"]] },
        solutionCode: `from pyspark.sql.functions import split, col
df.select(split(col("path"), "/").alias("parts")).show()`,
        animationHint: 'Indexes via `parts[0]`, `parts[1]`, etc.',
      },
      {
        id: 'spl-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Split a semicolon-separated list of values.',
        inputCode: `df = spark.createDataFrame([('X;Y',)], ['values'])`,
        inputTables: [{ columns: ['values'], rows: [['X;Y']] }],
        expectedOutput: { columns: ['parts'], rows: [["['X', 'Y']"]] },
        solutionCode: `from pyspark.sql.functions import split, col
df.select(split(col("values"), ";").alias("parts")).show()`,
        animationHint: 'Creates variable-length array.',
      },
      {
        id: 'spl-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: "Split an `email` on `'@'` and extract `username` and `domain`.",
        inputCode: `df = spark.createDataFrame([('alice@example.com',)], ['email'])`,
        inputTables: [{ columns: ['email'], rows: [['alice@example.com']] }],
        expectedOutput: { columns: ['username', 'domain'], rows: [['alice', 'example.com']] },
        solutionCode: `from pyspark.sql.functions import split, col
p = split(col("email"), "@")
df.select(p.getItem(0).alias("username"), p.getItem(1).alias("domain")).show()`,
        animationHint: 'Single split expression computed once, indexed via `getItem(0)/(1)`.',
      },
      {
        id: 'spl-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: "Split `'US-ELEC-100'` and return `country` and `category`.",
        inputCode: `df = spark.createDataFrame([('US-ELEC-100',)], ['code'])`,
        inputTables: [{ columns: ['code'], rows: [['US-ELEC-100']] }],
        expectedOutput: { columns: ['country', 'category'], rows: [['US', 'ELEC']] },
        solutionCode: `from pyspark.sql.functions import split, col
p = split(col("code"), "-")
df.select(p[0].alias("country"), p[1].alias("category")).show()`,
        animationHint: 'Out-of-bounds index safely returns NULL instead of throwing IndexError.',
      },
      {
        id: 'spl-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Split comma-separated `products` per customer and explode into one row per customer-product pair.',
        inputCode: `df = spark.createDataFrame([(1, 'A,B,C'), (2, 'D')], ['customer_id', 'products'])`,
        inputTables: [{ columns: ['customer_id', 'products'], rows: [['1', 'A,B,C'], ['2', 'D']] }],
        expectedOutput: {
          columns: ['customer_id', 'product'],
          rows: [['1', 'A'], ['1', 'B'], ['1', 'C'], ['2', 'D']],
        },
        solutionCode: `from pyspark.sql.functions import split, explode, col
df.select("customer_id", explode(split(col("products"), ",")).alias("product")).show()`,
        animationHint: '`split()` feeds `GenerateExec` (`explode`) keeping row expansion narrow in Stage 0.',
      },
    ],
  },
  {
    id: 'fn-upper',
    name: 'upper',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import upper',
    sparkNote:
      'Executes `UTF8String.toUpperCase()` fast ASCII/Unicode path directly inside Tungsten projection without allocating JVM wrapper objects.',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · UTF8String Case Fold',
    questions: [
      {
        id: 'upp-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Convert customer `name` to uppercase.',
        inputCode: `df = spark.createDataFrame([('alice',), ('Bob',)], ['name'])`,
        inputTables: [{ columns: ['name'], rows: [['alice'], ['Bob']] }],
        expectedOutput: { columns: ['name_upper'], rows: [['ALICE'], ['BOB']] },
        solutionCode: `from pyspark.sql.functions import upper, col
df.select(upper(col("name")).alias("name_upper")).show()`,
        animationHint: 'Fast byte-level ASCII capitalization in `*(1)`.',
      },
      {
        id: 'upp-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Convert `status` values to uppercase.',
        inputCode: `df = spark.createDataFrame([('active',), ('inactive',)], ['status'])`,
        inputTables: [{ columns: ['status'], rows: [['active'], ['inactive']] }],
        expectedOutput: { columns: ['status_upper'], rows: [['ACTIVE'], ['INACTIVE']] },
        solutionCode: `from pyspark.sql.functions import upper, col
df.select(upper(col("status")).alias("status_upper")).show()`,
        animationHint: 'Standardizes status flags cleanly.',
      },
      {
        id: 'upp-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Convert `country` codes to uppercase.',
        inputCode: `df = spark.createDataFrame([('in',), ('us',)], ['country'])`,
        inputTables: [{ columns: ['country'], rows: [['in'], ['us']] }],
        expectedOutput: { columns: ['country_upper'], rows: [['IN'], ['US']] },
        solutionCode: `from pyspark.sql.functions import upper, col
df.select(upper(col("country")).alias("country_upper")).show()`,
        animationHint: 'Zero heap object churn.',
      },
      {
        id: 'upp-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Convert product `code` to uppercase.',
        inputCode: `df = spark.createDataFrame([('p1',)], ['code'])`,
        inputTables: [{ columns: ['code'], rows: [['p1']] }],
        expectedOutput: { columns: ['code_upper'], rows: [['P1']] },
        solutionCode: `from pyspark.sql.functions import upper, col
df.select(upper(col("code")).alias("code_upper")).show()`,
        animationHint: 'Normalizes alphanumeric keys.',
      },
      {
        id: 'upp-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Normalize `city` column to uppercase.',
        inputCode: `df = spark.createDataFrame([('delhi',)], ['city'])`,
        inputTables: [{ columns: ['city'], rows: [['delhi']] }],
        expectedOutput: { columns: ['city_upper'], rows: [['DELHI']] },
        solutionCode: `from pyspark.sql.functions import upper, col
df.select(upper(col("city")).alias("city_upper")).show()`,
        animationHint: 'Narrow 1-pass evaluation.',
      },
      {
        id: 'upp-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: "Filter records case-insensitively where `status` is `'active'`.",
        inputCode: `df = spark.createDataFrame([(1, 'Active'), (2, 'INACTIVE')], ['id', 'status'])`,
        inputTables: [{ columns: ['id', 'status'], rows: [['1', 'Active'], ['2', 'INACTIVE']] }],
        expectedOutput: { columns: ['id', 'status'], rows: [['1', 'Active']] },
        solutionCode: `from pyspark.sql.functions import upper, col
df.filter(upper(col("status")) == "ACTIVE").show()`,
        animationHint: 'Preserves original column display while filtering safely.',
      },
      {
        id: 'upp-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: "Normalize `country` to uppercase and filter to `'IN'` records.",
        inputCode: `df = spark.createDataFrame([(1, 'in'), (2, 'US')], ['id', 'country'])`,
        inputTables: [{ columns: ['id', 'country'], rows: [['1', 'in'], ['2', 'US']] }],
        expectedOutput: { columns: ['id', 'country'], rows: [['1', 'IN']] },
        solutionCode: `from pyspark.sql.functions import upper, col
df.withColumn("country", upper(col("country"))).filter(col("country") == "IN").show()`,
        animationHint: 'Catalyst fuses Project + Filter cleanly.',
      },
      {
        id: 'upp-h1',
        difficulty: 'Hard',
        number: 1,
        prompt:
          'Normalize `status` via `trim(upper(...))` and categorize `ACTIVE`/`PENDING` as `OPEN`, others as `OTHER`.',
        inputCode: `df = spark.createDataFrame([(1, ' active '), (2, 'Pending'), (3, ' closed ')], ['id', 'status'])`,
        inputTables: [{ columns: ['id', 'status'], rows: [['1', ' active '], ['2', 'Pending'], ['3', ' closed ']] }],
        expectedOutput: {
          columns: ['id', 'normalized', 'category'],
          rows: [['1', 'ACTIVE', 'OPEN'], ['2', 'PENDING', 'OPEN'], ['3', 'CLOSED', 'OTHER']],
        },
        solutionCode: `from pyspark.sql.functions import trim, upper, when, col
norm = trim(upper(col("status")))
df.select("id", norm.alias("normalized"), when(norm.isin("ACTIVE", "PENDING"), "OPEN").otherwise("OTHER").alias("category")).show()`,
        animationHint: 'Computes `norm` expression inside shared Tungsten scope once per row.',
      },
    ],
  },
  {
    id: 'fn-lower',
    name: 'lower',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import lower',
    sparkNote:
      'Essential for canonicalizing join keys & emails cleanly before Hash Shuffles (`lower(trim(email))`) so mixed-case keys hash identically!',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Canonical Join Key Prep',
    questions: [
      {
        id: 'low-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Convert `email` addresses to lowercase.',
        inputCode: `df = spark.createDataFrame([('ALICE@EXAMPLE.COM',)], ['email'])`,
        inputTables: [{ columns: ['email'], rows: [['ALICE@EXAMPLE.COM']] }],
        expectedOutput: { columns: ['email_lower'], rows: [['alice@example.com']] },
        solutionCode: `from pyspark.sql.functions import lower, col
df.select(lower(col("email")).alias("email_lower")).show()`,
        animationHint: 'Fast ASCII byte folding in off-heap buffer.',
      },
      {
        id: 'low-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Convert `city` names to lowercase.',
        inputCode: `df = spark.createDataFrame([('DELHI',)], ['city'])`,
        inputTables: [{ columns: ['city'], rows: [['DELHI']] }],
        expectedOutput: { columns: ['city_lower'], rows: [['delhi']] },
        solutionCode: `from pyspark.sql.functions import lower, col
df.select(lower(col("city")).alias("city_lower")).show()`,
        animationHint: 'Zero Java GC pressure.',
      },
      {
        id: 'low-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Convert `status` to lowercase.',
        inputCode: `df = spark.createDataFrame([('ACTIVE',)], ['status'])`,
        inputTables: [{ columns: ['status'], rows: [['ACTIVE']] }],
        expectedOutput: { columns: ['status_lower'], rows: [['active']] },
        solutionCode: `from pyspark.sql.functions import lower, col
df.select(lower(col("status")).alias("status_lower")).show()`,
        animationHint: 'Executed per partition in parallel.',
      },
      {
        id: 'low-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Convert `country` codes to lowercase.',
        inputCode: `df = spark.createDataFrame([('IN',)], ['country'])`,
        inputTables: [{ columns: ['country'], rows: [['IN']] }],
        expectedOutput: { columns: ['country_lower'], rows: [['in']] },
        solutionCode: `from pyspark.sql.functions import lower, col
df.select(lower(col("country")).alias("country_lower")).show()`,
        animationHint: 'Single narrow projection.',
      },
      {
        id: 'low-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Convert product `code` to lowercase.',
        inputCode: `df = spark.createDataFrame([('ABC1',)], ['code'])`,
        inputTables: [{ columns: ['code'], rows: [['ABC1']] }],
        expectedOutput: { columns: ['code_lower'], rows: [['abc1']] },
        solutionCode: `from pyspark.sql.functions import lower, col
df.select(lower(col("code")).alias("code_lower")).show()`,
        animationHint: 'Non-letter chars remain preserved.',
      },
      {
        id: 'low-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Create a normalized `email_key` using `trim` and `lower`.',
        inputCode: `df = spark.createDataFrame([(' Alice@Example.COM ',)], ['email'])`,
        inputTables: [{ columns: ['email'], rows: [[' Alice@Example.COM ']] }],
        expectedOutput: { columns: ['email_key'], rows: [['alice@example.com']] },
        solutionCode: `from pyspark.sql.functions import lower, trim, col
df.select(lower(trim(col("email"))).alias("email_key")).show()`,
        animationHint: 'Both trim + lower execute in single byte-scan loop.',
      },
      {
        id: 'low-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Perform a case-insensitive join between `customer_df` and `order_df` on `customer_id`.',
        inputCode: `customer_df = spark.createDataFrame([('C001', 'Alice'), ('C002', 'Bob')], ['customer_id', 'name'])
order_df = spark.createDataFrame([('c001', 100), ('c002', 200)], ['customer_id', 'amount'])`,
        inputTables: [
          { name: 'customer_df', columns: ['customer_id', 'name'], rows: [['C001', 'Alice'], ['C002', 'Bob']] },
          { name: 'order_df', columns: ['customer_id', 'amount'], rows: [['c001', '100'], ['c002', '200']] },
        ],
        expectedOutput: { columns: ['customer_id', 'amount'], rows: [['c001', '100'], ['c002', '200']] },
        solutionCode: `from pyspark.sql.functions import lower, col
c = customer_df.withColumn("customer_id", lower(col("customer_id")))
o = order_df.withColumn("customer_id", lower(col("customer_id")))
c.join(o, "customer_id").select("customer_id", "amount").show()`,
        animationHint: 'Ensures `murmur3_hash("c001")` matches on both shuffle sides!',
      },
      {
        id: 'low-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Normalize `email` via `trim` + `lower`, then count duplicate normalized emails.',
        inputCode: `df = spark.createDataFrame([(1, ' Alice@X.com '), (2, 'alice@x.COM')], ['id', 'email'])`,
        inputTables: [{ columns: ['id', 'email'], rows: [['1', ' Alice@X.com '], ['2', 'alice@x.COM']] }],
        expectedOutput: { columns: ['normalized_email', 'duplicate_count'], rows: [['alice@x.com', '2']] },
        solutionCode: `from pyspark.sql.functions import trim, lower, col, count
df.groupBy(lower(trim(col("email"))).alias("normalized_email")).agg(count("*").alias("duplicate_count")).filter("duplicate_count > 1").show()`,
        animationHint: 'Normalizes inside Stage 0 partial HashAggregate BEFORE Shuffle!',
      },
    ],
  },
  {
    id: 'fn-length',
    name: 'length',
    category: 'Strings & Regex',
    signature: 'from pyspark.sql.functions import length',
    sparkNote:
      'Computes character count in UTF8String (`numChars()`), returning pure 32-bit `int` cleanly in constant time for ASCII bytes.',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · UTF-8 Char Counter',
    questions: [
      {
        id: 'len-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Create `name_length` for each customer name.',
        inputCode: `df = spark.createDataFrame([('Alice',), ('Bob',)], ['name'])`,
        inputTables: [{ columns: ['name'], rows: [['Alice'], ['Bob']] }],
        expectedOutput: { columns: ['name', 'name_length'], rows: [['Alice', '5'], ['Bob', '3']] },
        solutionCode: `from pyspark.sql.functions import length, col
df.withColumn("name_length", length(col("name"))).show()`,
        animationHint: 'Writes 4-byte int32 length directly in output UnsafeRow.',
      },
      {
        id: 'len-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Filter product `code`s whose length is exactly `5`.',
        inputCode: `df = spark.createDataFrame([('ABC12',), ('XYZ',)], ['code'])`,
        inputTables: [{ columns: ['code'], rows: [['ABC12'], ['XYZ']] }],
        expectedOutput: { columns: ['code'], rows: [['ABC12']] },
        solutionCode: `from pyspark.sql.functions import length, col
df.filter(length(col("code")) == 5).show()`,
        animationHint: 'Runs inside Stage 0 Filter without projecting new column.',
      },
      {
        id: 'len-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Create `email_length`.',
        inputCode: `df = spark.createDataFrame([('a@x.com',)], ['email'])`,
        inputTables: [{ columns: ['email'], rows: [['a@x.com']] }],
        expectedOutput: { columns: ['email', 'email_length'], rows: [['a@x.com', '7']] },
        solutionCode: `from pyspark.sql.functions import length, col
df.withColumn("email_length", length(col("email"))).show()`,
        animationHint: 'NULL input safely yields NULL length.',
      },
      {
        id: 'len-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Create `city_length`.',
        inputCode: `df = spark.createDataFrame([('Delhi',)], ['city'])`,
        inputTables: [{ columns: ['city'], rows: [['Delhi']] }],
        expectedOutput: { columns: ['city', 'city_length'], rows: [['Delhi', '5']] },
        solutionCode: `from pyspark.sql.functions import length, col
df.withColumn("city_length", length(col("city"))).show()`,
        animationHint: 'Single narrow projection.',
      },
      {
        id: 'len-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Find records where `account_id` has length `4`.',
        inputCode: `df = spark.createDataFrame([('AB12',), ('XYZ',)], ['account_id'])`,
        inputTables: [{ columns: ['account_id'], rows: [['AB12'], ['XYZ']] }],
        expectedOutput: { columns: ['account_id'], rows: [['AB12']] },
        solutionCode: `from pyspark.sql.functions import length, col
df.filter(length(col("account_id")) == 4).show()`,
        animationHint: 'Drops invalid keys right at scan stage.',
      },
      {
        id: 'len-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Validate customer IDs keeping only length `6`.',
        inputCode: `df = spark.createDataFrame([('ABC123',), ('A12',)], ['id'])`,
        inputTables: [{ columns: ['id'], rows: [['ABC123'], ['A12']] }],
        expectedOutput: { columns: ['id'], rows: [['ABC123']] },
        solutionCode: `from pyspark.sql.functions import length, col
df.filter(length(col("id")) == 6).show()`,
        animationHint: 'Standard ingestion schema quality gate.',
      },
      {
        id: 'len-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Flag names longer than `20` chars as `TOO_LONG`, others `OK`.',
        inputCode: `df = spark.createDataFrame([('Alice',), ('ThisIsAVeryLongCustomerName',)], ['name'])`,
        inputTables: [{ columns: ['name'], rows: [['Alice'], ['ThisIsAVeryLongCustomerName']] }],
        expectedOutput: {
          columns: ['name', 'flag'],
          rows: [['Alice', 'OK'], ['ThisIsAVeryLongCustomerName', 'TOO_LONG']],
        },
        solutionCode: `from pyspark.sql.functions import when, length, col
df.withColumn("flag", when(length(col("name")) > 20, "TOO_LONG").otherwise("OK")).show()`,
        animationHint: 'Fuses length check cleanly inside CaseWhen.',
      },
      {
        id: 'len-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Flag records where composite `key` length differs from `12` characters (`valid_length` bool).',
        inputCode: `df = spark.createDataFrame([('ABCDEFGHIJKL',), ('ABC',), ('ABCDEFGHIJK',)], ['key'])`,
        inputTables: [{ columns: ['key'], rows: [['ABCDEFGHIJKL'], ['ABC'], ['ABCDEFGHIJK']] }],
        expectedOutput: {
          columns: ['key', 'valid_length'],
          rows: [['ABCDEFGHIJKL', 'true'], ['ABC', 'false'], ['ABCDEFGHIJK', 'false']],
        },
        solutionCode: `from pyspark.sql.functions import length, col
df.withColumn("valid_length", length(col("key")) == 12).show()`,
        animationHint: 'Direct boolean predicate writes 1-byte bit cleanly without `when/otherwise`.',
      },
    ],
  },
  {
    id: 'fn-cast',
    name: 'cast',
    category: 'Casting & Dates',
    signature: 'col("x").cast("int" | "double" | "decimal(12,2)" | "boolean" | "date")',
    sparkNote:
      'Catalyst casts UnsafeRow slots safely (`null` on bad input in non-ANSI mode, throws `CAST_INVALID_INPUT` under `spark.sql.ansi.enabled=true` -> use `try_cast`).',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · Type Coercion + UnwrapCast',
    questions: [
      {
        id: 'cst-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Cast string `salary` values to integer.',
        inputCode: `df = spark.createDataFrame([('50000',), ('70000',)], ['salary'])`,
        inputTables: [{ columns: ['salary'], rows: [['50000'], ['70000']] }],
        expectedOutput: { columns: ['salary'], rows: [['50000'], ['70000']] },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("salary", col("salary").cast("int")).show()`,
        animationHint: 'Converts variable UTF8String to fixed 4-byte int32!',
      },
      {
        id: 'cst-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Cast string `age` values to integer.',
        inputCode: `df = spark.createDataFrame([('30',)], ['age'])`,
        inputTables: [{ columns: ['age'], rows: [['30']] }],
        expectedOutput: { columns: ['age'], rows: [['30']] },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("age", col("age").cast("int")).show()`,
        animationHint: 'Saves memory and unlocks numeric statistics.',
      },
      {
        id: 'cst-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Cast `amount` to `double`.',
        inputCode: `df = spark.createDataFrame([('10.5',)], ['amount'])`,
        inputTables: [{ columns: ['amount'], rows: [['10.5']] }],
        expectedOutput: { columns: ['amount'], rows: [['10.5']] },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("amount", col("amount").cast("double")).show()`,
        animationHint: 'Stores IEEE-754 8-byte float inside fixed-width word.',
      },
      {
        id: 'cst-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: "Cast string flag `'true'` to boolean.",
        inputCode: `df = spark.createDataFrame([('true',)], ['flag'])`,
        inputTables: [{ columns: ['flag'], rows: [['true']] }],
        expectedOutput: { columns: ['flag'], rows: [['true']] },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("flag", col("flag").cast("boolean")).show()`,
        animationHint: 'Encodes `' + "'true'" + '` cleanly as 1-byte bool.',
      },
      {
        id: 'cst-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Cast date string `d` in `yyyy-MM-dd` to `date` type.',
        inputCode: `df = spark.createDataFrame([('2026-01-01',)], ['d'])`,
        inputTables: [{ columns: ['d'], rows: [['2026-01-01']] }],
        expectedOutput: { columns: ['d'], rows: [['2026-01-01']] },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("d", col("d").cast("date")).show()`,
        animationHint: 'Converts ISO string into compact 4-byte epoch days.',
      },
      {
        id: 'cst-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Cast financial `amount` to `decimal(12,2)` for exact monetary rounding.',
        inputCode: `df = spark.createDataFrame([('1234.567',)], ['amount'])`,
        inputTables: [{ columns: ['amount'], rows: [['1234.567']] }],
        expectedOutput: { columns: ['amount'], rows: [['1234.57']] },
        solutionCode: `from pyspark.sql.functions import col
df.withColumn("amount", col("amount").cast("decimal(12,2)")).show()`,
        animationHint: '`decimal(<=18, s)` fits compactly inside a single 8-byte `long` in Tungsten!',
      },
      {
        id: 'cst-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Cast invalid numeric strings safely and observe which values become `null`.',
        inputCode: `df = spark.createDataFrame([('100',), ('ABC',)], ['raw'])`,
        inputTables: [{ columns: ['raw'], rows: [['100'], ['ABC']] }],
        expectedOutput: { columns: ['raw', 'value'], rows: [['100', '100'], ['ABC', 'NULL']] },
        solutionCode: `from pyspark.sql.functions import col, expr
df.withColumn("value", expr("try_cast(raw as int)")).show()`,
        animationHint: '`try_cast` guarantees NULL on `"ABC"` even in Spark 4.0 ANSI mode!',
      },
      {
        id: 'cst-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Strip commas/currency symbols and empty strings from messy monetary strings and cast cleanly to `decimal(18,2)`.',
        inputCode: `df = spark.createDataFrame([('$1,200.50',), (' 500.00 ',), ('',), ('ABC',)], ['raw'])`,
        inputTables: [{ columns: ['raw'], rows: [['$1,200.50'], [' 500.00 '], [''], ['ABC']] }],
        expectedOutput: {
          columns: ['raw', 'amount'],
          rows: [['$1,200.50', '1200.5'], [' 500.00 ', '500.0'], ['', 'NULL'], ['ABC', 'NULL']],
        },
        solutionCode: `from pyspark.sql.functions import regexp_replace, trim, col, expr
cleaned = trim(regexp_replace(col("raw"), r"[$,]", ""))
df.withColumn("amount", expr("try_cast(nullif(trim(regexp_replace(raw, '[$,]', '')), '') as decimal(18,2))")).show()`,
        animationHint: '`nullif(..., "")` + `try_cast` handles empty & malformed rows without job aborts.',
      },
    ],
  },
  {
    id: 'fn-to-date',
    name: 'to_date',
    category: 'Casting & Dates',
    signature: 'from pyspark.sql.functions import to_date',
    sparkNote:
      'Parses string patterns via Spark 3+ strict Proleptic Gregorian `DateTimeFormatter` into 4-byte `int32` days since `1970-01-01` (zero object allocations after parse!).',
    dagPattern: 'narrow',
    internalsTag: 'Narrow · 4-Byte DateType Int',
    questions: [
      {
        id: 'tdt-e1',
        difficulty: 'Easy',
        number: 1,
        prompt: 'Convert a `yyyy-MM-dd` string into a `date`.',
        inputCode: `df = spark.createDataFrame([('2026-01-15',)], ['d'])`,
        inputTables: [{ columns: ['d'], rows: [['2026-01-15']] }],
        expectedOutput: { columns: ['date'], rows: [['2026-01-15']] },
        solutionCode: `from pyspark.sql.functions import to_date, col
df.select(to_date(col("d"), "yyyy-MM-dd").alias("date")).show()`,
        animationHint: 'Stores integer epoch day count.',
      },
      {
        id: 'tdt-e2',
        difficulty: 'Easy',
        number: 2,
        prompt: 'Convert a `dd-MM-yyyy` string into a `date`.',
        inputCode: `df = spark.createDataFrame([('15-01-2026',)], ['d'])`,
        inputTables: [{ columns: ['d'], rows: [['15-01-2026']] }],
        expectedOutput: { columns: ['date'], rows: [['2026-01-15']] },
        solutionCode: `from pyspark.sql.functions import to_date, col
df.select(to_date(col("d"), "dd-MM-yyyy").alias("date")).show()`,
        animationHint: 'Explicit pattern avoids ambiguity between EU & US dates.',
      },
      {
        id: 'tdt-e3',
        difficulty: 'Easy',
        number: 3,
        prompt: 'Convert an ISO date string into a `date`.',
        inputCode: `df = spark.createDataFrame([('2026-03-01',)], ['d'])`,
        inputTables: [{ columns: ['d'], rows: [['2026-03-01']] }],
        expectedOutput: { columns: ['date'], rows: [['2026-03-01']] },
        solutionCode: `from pyspark.sql.functions import to_date, col
df.select(to_date(col("d")).alias("date")).show()`,
        animationHint: 'Default ISO format needs no explicit format string.',
      },
      {
        id: 'tdt-e4',
        difficulty: 'Easy',
        number: 4,
        prompt: 'Convert nullable date strings into `date` values.',
        inputCode: `df = spark.createDataFrame([(None,), ('2026-02-01',)], ['d'])`,
        inputTables: [{ columns: ['d'], rows: [['NULL'], ['2026-02-01']] }],
        expectedOutput: { columns: ['date'], rows: [['NULL'], ['2026-02-01']] },
        solutionCode: `from pyspark.sql.functions import to_date, col
df.select(to_date(col("d")).alias("date")).show()`,
        animationHint: 'Nulls propagate cleanly as 1-bit `NullBitSet`.',
      },
      {
        id: 'tdt-e5',
        difficulty: 'Easy',
        number: 5,
        prompt: 'Parse slash dates using explicit format `yyyy/MM/dd`.',
        inputCode: `df = spark.createDataFrame([('2026/04/01',)], ['d'])`,
        inputTables: [{ columns: ['d'], rows: [['2026/04/01']] }],
        expectedOutput: { columns: ['date'], rows: [['2026-04-01']] },
        solutionCode: `from pyspark.sql.functions import to_date, col
df.select(to_date(col("d"), "yyyy/MM/dd").alias("date")).show()`,
        animationHint: 'Parses slash string directly to native DateType.',
      },
      {
        id: 'tdt-m1',
        difficulty: 'Medium',
        number: 1,
        prompt: 'Parse `order_date` from `yyyyMMdd` and compute `before_cutoff` (`< 2026-01-01`).',
        inputCode: `df = spark.createDataFrame([('20251231',), ('20260102',)], ['order_date'])`,
        inputTables: [{ columns: ['order_date'], rows: [['20251231'], ['20260102']] }],
        expectedOutput: {
          columns: ['order_date', 'before_cutoff'],
          rows: [['2025-12-31', 'true'], ['2026-01-02', 'false']],
        },
        solutionCode: `from pyspark.sql.functions import to_date, col, lit
d = to_date(col("order_date"), "yyyyMMdd")
df.select(d.alias("order_date"), (d < lit("2026-01-01").cast("date")).alias("before_cutoff")).show()`,
        animationHint: 'Comparison compiles to integer compare (`epoch_day < cutoff_day`).',
      },
      {
        id: 'tdt-m2',
        difficulty: 'Medium',
        number: 2,
        prompt: 'Parse `signup_date` and compute customer age in days as of `2026-09-24`.',
        inputCode: `df = spark.createDataFrame([(1, '2026-09-20'), (2, '2026-09-01')], ['id', 'signup_date'])`,
        inputTables: [{ columns: ['id', 'signup_date'], rows: [['1', '2026-09-20'], ['2', '2026-09-01']] }],
        expectedOutput: {
          columns: ['id', 'signup_date', 'days'],
          rows: [['1', '2026-09-20', '4'], ['2', '2026-09-01', '23']],
        },
        solutionCode: `from pyspark.sql.functions import to_date, datediff, lit, col
df.select("id", to_date("signup_date").alias("signup_date"), datediff(lit("2026-09-24").cast("date"), to_date(col("signup_date"))).alias("days")).show()`,
        animationHint: 'Pure integer subtraction after epoch parse.',
      },
      {
        id: 'tdt-h1',
        difficulty: 'Hard',
        number: 1,
        prompt: 'Parse `order` & `delivery` (`yyyy-MM-dd`), filter invalid/null rows, and compute `delivery_days`.',
        inputCode: `df = spark.createDataFrame([
    (1, '2026-01-01', '2026-01-05'),
    (2, 'bad', '2026-01-05'),
    (3, '2026-01-01', None),
], ['id', 'order', 'delivery'])`,
        inputTables: [
          {
            columns: ['id', 'order', 'delivery'],
            rows: [['1', '2026-01-01', '2026-01-05'], ['2', 'bad', '2026-01-05'], ['3', '2026-01-01', 'NULL']],
          },
        ],
        expectedOutput: { columns: ['id', 'delivery_days'], rows: [['1', '4']] },
        solutionCode: `from pyspark.sql.functions import datediff, expr, col
valid = df.select(col("id"), expr("try_to_date(order, 'yyyy-MM-dd') as o"), expr("try_to_date(delivery, 'yyyy-MM-dd') as d")).filter("o IS NOT NULL AND d IS NOT NULL")
valid.select("id", datediff("d", "o").alias("delivery_days")).show()`,
        animationHint: '`try_to_date` handles `"bad"` gracefully even in strict Spark 3.4+/4.0 ANSI mode!',
      },
    ],
  },
];
