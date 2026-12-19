import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  FileText,
  Filter,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  OFFICIAL_SPARK_CONF_CATALOG,
  OfficialConfMutability,
} from '../data/sparkConfOfficialCatalog';
import { RichInlineText } from './RichInlineText';

interface SparkConfOfficialDirectoryProps {
  onOpenBlog: (confId: string) => void;
}

const MUTABILITY_BADGE: Record<OfficialConfMutability, string> = {
  'Runtime SQL':
    'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  'Static SQL': 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300',
  'JVM / Deploy-Time':
    'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300',
  'App / SparkConf':
    'border-indigo-500/35 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300',
  'Env Variable': 'border-sky-500/35 bg-sky-500/12 text-sky-700 dark:text-sky-300',
};

const STRUCTURED_LOG_SQL_SNIPPET = `from pyspark.logger import SPARK_LOG_SCHEMA

# Pass --conf spark.log.structuredLogging.enabled=true on submit
log_df = (
    spark.read.schema(SPARK_LOG_SCHEMA)
    .json("path/to/spark_executor.log")
)
(
    log_df.filter("level == 'ERROR'")
    .select("ts", "logger", "msg", "context.executor_id")
    .show(truncate=False)
)`;

export const SparkConfOfficialDirectory: React.FC<SparkConfOfficialDirectoryProps> = ({
  onOpenBlog,
}) => {
  const [query, setQuery] = useState('');
  const [activeSection, setActiveSection] = useState<string>('all');
  const [mutFilter, setMutFilter] = useState<OfficialConfMutability | 'all'>('all');
  const [onlyBlogLinked, setOnlyBlogLinked] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const sections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of OFFICIAL_SPARK_CONF_CATALOG) {
      counts.set(item.section, (counts.get(item.section) ?? 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OFFICIAL_SPARK_CONF_CATALOG.filter((item) => {
      if (activeSection !== 'all' && item.section !== activeSection) return false;
      if (mutFilter !== 'all' && item.mutability !== mutFilter) return false;
      if (onlyBlogLinked && !item.deepDiveId) return false;
      if (!q) return true;
      return (
        item.key.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        item.defaultVal.toLowerCase().includes(q)
      );
    });
  }, [query, activeSection, mutFilter, onlyBlogLinked]);

  const visibleItems = filteredItems.slice(0, visibleLimit);

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  return (
    <div className="space-y-6">
      {/* Search, Section & Mutability Controls */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              Complete Apache Spark 4.x Property Catalog ({OFFICIAL_SPARK_CONF_CATALOG.length} Keys · {sections.length} Sections)
            </div>
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Search Official Defaults, Versions, and Runtime vs Static Scope
            </h2>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(60);
              }}
              placeholder="Search key, default, or meaning..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-stage)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-sky-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Mutability & Deep-Dive Link Filter Row */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3 text-[11px]">
          <span className="inline-flex items-center gap-1 font-mono font-bold uppercase text-[var(--text-muted)] mr-1">
            <Filter className="h-3 w-3" />
            Scope:
          </span>
          {(['all', 'Runtime SQL', 'Static SQL', 'JVM / Deploy-Time', 'App / SparkConf', 'Env Variable'] as const).map(
            (mut) => (
              <button
                key={mut}
                type="button"
                onClick={() => {
                  setMutFilter(mut);
                  setVisibleLimit(60);
                }}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 font-semibold transition ${
                  mutFilter === mut
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-indigo-500/45'
                }`}
              >
                {mut === 'all' ? 'All Scopes' : mut}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => {
              setOnlyBlogLinked((v) => !v);
              setVisibleLimit(60);
            }}
            className={`ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1 font-mono font-bold transition ${
              onlyBlogLinked
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300'
            }`}
          >
            <Sparkles className="h-3 w-3" />
            Flagship Multi-Scenario Blogs ({OFFICIAL_SPARK_CONF_CATALOG.filter((c) => c.deepDiveId).length})
          </button>
        </div>

        {/* Section Filter Pills */}
        <div className="flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3">
          <button
            type="button"
            onClick={() => {
              setActiveSection('all');
              setVisibleLimit(60);
            }}
            className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              activeSection === 'all'
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-sky-500/40'
            }`}
          >
            All Sections ({OFFICIAL_SPARK_CONF_CATALOG.length})
          </button>
          {sections.map((sec) => (
            <button
              key={sec.name}
              type="button"
              onClick={() => {
                setActiveSection(sec.name);
                setVisibleLimit(60);
              }}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                activeSection === sec.name
                  ? 'border-sky-600 bg-sky-600 text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-stage)] text-[var(--text-secondary)] hover:border-sky-500/40'
              }`}
            >
              {sec.name} ({sec.count})
            </button>
          ))}
        </div>
      </section>

      {/* Match Count */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--text-secondary)]">
        <span>
          Showing <strong className="text-[var(--text-primary)]">{visibleItems.length}</strong> of{' '}
          <strong className="text-[var(--text-primary)]">{filteredItems.length}</strong> matching properties
        </span>
        {(query || activeSection !== 'all' || mutFilter !== 'all' || onlyBlogLinked) && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveSection('all');
              setMutFilter('all');
              setOnlyBlogLinked(false);
            }}
            className="cursor-pointer font-semibold text-sky-600 underline dark:text-sky-400"
          >
            Reset Directory Filters
          </button>
        )}
      </div>

      {/* Directory List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border-strong)] p-10 text-center text-sm text-[var(--text-muted)]">
          No official property matched those filters. Try searching <code>bloom</code>, <code>connect</code>, or <code>coalesce</code>.
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          {visibleItems.map((item) => (
            <div
              key={`${item.section}::${item.key}`}
              className="flex flex-col gap-3 p-4 sm:p-5 lg:flex-row lg:items-start lg:justify-between"
            >
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <code className="break-all font-mono text-sm font-extrabold text-[var(--text-primary)]">
                    {item.key}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(`${item.section}::${item.key}`, item.key)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    title="Copy property key"
                  >
                    {copiedKey === `${item.section}::${item.key}` ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copiedKey === `${item.section}::${item.key}` ? 'Copied' : 'Copy'}
                  </button>
                  <span
                    className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${MUTABILITY_BADGE[item.mutability]}`}
                  >
                    {item.mutability}
                  </span>
                  <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]">
                    {item.section}
                  </span>
                  {item.sinceVersion !== '-' && (
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      Since Spark {item.sinceVersion}
                    </span>
                  )}
                </div>

                <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  <RichInlineText text={item.meaning} />
                </p>
              </div>

              <div className="flex shrink-0 flex-row flex-wrap items-center gap-2 lg:w-64 lg:flex-col lg:items-end">
                <div className="max-w-full lg:w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-stage)] px-2.5 py-1.5 font-mono text-[11px] break-words lg:text-right">
                  <span className="text-[var(--text-muted)]">Default: </span>
                  <strong className="text-[var(--text-primary)]">{item.defaultVal}</strong>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenBlog(item.deepDiveId || `prop/${encodeURIComponent(item.key)}`)
                  }
                  className="inline-flex lg:w-full lg:justify-center cursor-pointer items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 font-mono text-[11px] font-bold text-white transition hover:bg-sky-500"
                >
                  <Sparkles className="h-3 w-3" />
                  Read Deep Dive Blog
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {filteredItems.length > visibleLimit && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setVisibleLimit((v) => v + 100)}
            className="cursor-pointer rounded-xl border border-sky-500/40 bg-sky-500/10 px-5 py-2.5 font-mono text-xs font-bold text-sky-700 transition hover:bg-sky-500/20 dark:text-sky-300"
          >
            Load 100 More Properties ({filteredItems.length - visibleLimit} remaining)
          </button>
        </div>
      )}

      {/* Official Non-Table Companion Notes: Spark 4 Structured Logging & spark-env.sh */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300">
            <FileText className="h-4 w-4 shrink-0" />
            Spark 4.0+ Structured Logging &amp; Querying Logs with SQL
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Instead of grepping plain-text worker stderr, Spark 4 supports structured JSON Template Layout logs enriched with executor, task, and stage MDC fields — queryable right from PySpark:
          </p>
          <pre className="overflow-x-auto rounded-xl bg-[#090d16] p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300">
            <code>{STRUCTURED_LOG_SQL_SNIPPET}</code>
          </pre>
        </div>

        <div className="min-w-0 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <Terminal className="h-4 w-4 shrink-0" />
            Environment Variables (conf/spark-env.sh) &amp; Config Overrides
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            <li>
              • <strong>Custom Config Dir:</strong> Set <code className="font-mono font-semibold">SPARK_CONF_DIR</code> to point Spark at an alternate directory holding <code className="font-mono">spark-defaults.conf</code>, <code className="font-mono">spark-env.sh</code>, and <code className="font-mono">log4j2.properties</code>.
            </li>
            <li>
              • <strong>Properties File Override:</strong> Passing <code className="font-mono">--properties-file custom.conf</code> disables loading <code className="font-mono">conf/spark-defaults.conf</code> unless you also pass <code className="font-mono">--load-spark-defaults</code>.
            </li>
            <li>
              • <strong>Hadoop &amp; Hive Inheritance:</strong> Put YARN/HDFS and metastore XML directories under <code className="font-mono">HADOOP_CONF_DIR</code> / <code className="font-mono">YARN_CONF_DIR</code> inside <code className="font-mono">spark-env.sh</code> (copy from <code className="font-mono">.template</code> and <code className="font-mono">chmod +x</code>).
            </li>
            <li>
              • <strong>UI Audit Tip:</strong> Open <code className="font-mono">http://&lt;driver&gt;:4040</code> → <strong>Environment</strong> tab to see explicitly overridden keys; any missing key runs on Spark&apos;s documented default.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
};
