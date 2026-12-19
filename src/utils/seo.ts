import { TOPIC_MAP } from '../data/topics';
import { SPARK_CONF_ENTRIES } from '../data/sparkConfData';
import { SPARK_CONF_ARTICLE_MAP } from '../data/sparkConfArticles';
import { FUNCTIONS_BLOG_MAP } from '../data/functionsBlogData';
import { SQL_FUNCTION_BLOGS } from '../data/sqlFunctionsBlogMeta';

const SITE_ORIGIN = 'https://animatedpyspark.github.io';
const SITE_NAME = 'AnimatedPySpark';

export interface RouteState {
  mode: 'home' | 'functions' | 'sql-functions' | 'study-hub' | 'calculator' | 'spark-conf' | 'topic';
  topicId: string | null;
  subId: string | null;
}

function setMetaContent(selector: string, content: string) {
  const el = document.querySelector(selector);
  if (el) el.setAttribute('content', content);
}

function setJsonLd(payload: Record<string, unknown>) {
  const el = document.getElementById('dynamic-ld-json');
  if (el) {
    el.textContent = JSON.stringify(payload);
  }
}

/**
 * Updates document.title, description, Open Graph, Twitter cards, and Schema.org
 * structured JSON-LD dynamically whenever the user switches views or deep-link articles.
 */
export function applyRouteSeo(route: RouteState) {
  let title = `${SITE_NAME} — Interactive Apache Spark & PySpark Visual Course`;
  let description =
    'Master Apache Spark and PySpark visually: 29 interactive engine simulators, 24 Spark Conf deep-dive blogs + 700-key reference, 1 TB Cluster & Shuffle Calculator, 36 SQL Functions (288 problems), Catalyst, Tungsten, AQE, Delta Lake, and Spark UI.';
  let shareUrl = `${SITE_ORIGIN}/`;
  let ldJson: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: shareUrl,
  };

  if (route.mode === 'topic' && route.topicId && TOPIC_MAP[route.topicId]) {
    const topic = TOPIC_MAP[route.topicId];
    title = `Lesson ${String(topic.number).padStart(2, '0')}: ${topic.shortTitle} | ${SITE_NAME}`;
    description = `${topic.tagline} Explore interactive Spark execution animation, physical plan, tuning knobs, and PySpark production code.`;
    shareUrl = `${SITE_ORIGIN}/#/topic/${topic.id}`;
    ldJson = {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: `Lesson ${String(topic.number).padStart(2, '0')}: ${topic.title}`,
      description,
      url: shareUrl,
      learningResourceType: 'Interactive Simulation Lesson',
      educationalLevel: topic.difficulty,
      isAccessibleForFree: true,
    };
  } else if (route.mode === 'spark-conf') {
    const conf = route.subId ? SPARK_CONF_ENTRIES.find((c) => c.id === route.subId) : undefined;
    const article = conf ? SPARK_CONF_ARTICLE_MAP[conf.id] : undefined;
    if (conf && article) {
      title = `${conf.key} — ${article.headline} | ${SITE_NAME}`;
      description = `${article.subheadline} Includes interactive real-time Spark configuration simulator, before/after code, and production case study.`;
      shareUrl = `${SITE_ORIGIN}/#/spark-conf/${conf.id}`;
      ldJson = {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: article.headline,
        description,
        url: shareUrl,
        about: conf.key,
        proficiencyLevel: 'Beginner to Principal Engineer',
      };
    } else if (route.subId) {
      const propKey = decodeURIComponent(
        route.subId.startsWith('prop/') ? route.subId.slice(5) : route.subId
      );
      title = `${propKey} — Spark Configuration Deep Dive Blog & Tuning Guide | ${SITE_NAME}`;
      description = `Medium-style deep dive for Apache Spark property ${propKey}: official precedence order, mutability scope (Runtime SQL vs Static/Deploy), Driver & Executor internals, and runnable examples.`;
      shareUrl = `${SITE_ORIGIN}/#/spark-conf/prop/${encodeURIComponent(propKey)}`;
      ldJson = {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: `${propKey} Explained`,
        description,
        url: shareUrl,
        about: propKey,
        proficiencyLevel: 'Beginner to Principal Engineer',
      };
    } else {
      title = `Spark Configurations (spark.*) Playbook, Official 700-Key Directory & Simulators | ${SITE_NAME}`;
      description =
        '24 Apache Spark configuration deep-dive blogs with live simulators plus a searchable 700-property official Spark 4.x reference directory where every property links to a full engineering blog.';
      shareUrl = `${SITE_ORIGIN}/#/spark-conf`;
      ldJson = {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: title,
        description,
        url: shareUrl,
      };
    }
  } else if (route.mode === 'calculator') {
    title = `Spark Cluster, Executor & Shuffle Partition Calculator | ${SITE_NAME}`;
    description =
      'Calculate optimal Spark executors, cores per executor, <32 GB Compressed Oops heap, off-heap memoryOverhead, scan waves, and AQE-safe spark.sql.shuffle.partitions.';
    shareUrl = `${SITE_ORIGIN}/#/calculator`;
    ldJson = {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Spark Cluster & Shuffle Sizing Calculator',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Any Web Browser',
      description,
      url: shareUrl,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    };
  } else if (route.mode === 'sql-functions') {
    const decodedSub = route.subId ? decodeURIComponent(route.subId) : null;
    const sqlBlog = decodedSub ? SQL_FUNCTION_BLOGS[decodedSub] : undefined;
    if (sqlBlog) {
      title = `${sqlBlog.headline} | ${SITE_NAME}`;
      description = `${sqlBlog.subtitle} Covers Problem vs Production Solution, Driver vs Executor memory execution, null edge cases, and 8 animated Spark problems.`;
      shareUrl = `${SITE_ORIGIN}/#/sql-functions/${sqlBlog.id}`;
      ldJson = {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: sqlBlog.headline,
        description,
        url: shareUrl,
        proficiencyLevel: 'Beginner to Senior Data Engineer',
      };
    } else {
      title = `36 PySpark SQL Functions Engineering Blogs & Practice Arena (288 Problems) | ${SITE_NAME}`;
      description =
        'Medium-style engineering blogs and 288 interactive animated challenges for 36 essential PySpark SQL functions covering Catalyst, Driver vs Executor memory, nulls, regex, dates, windows, and arrays.';
      shareUrl = `${SITE_ORIGIN}/#/sql-functions`;
      ldJson = {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: title,
        description,
        url: shareUrl,
        learningResourceType: 'Interactive Coding Practice',
      };
    }
  } else if (route.mode === 'functions') {
    const fnBlog = route.subId ? FUNCTIONS_BLOG_MAP[route.subId] : undefined;
    if (fnBlog) {
      title = `${fnBlog.blogHeadline} | ${SITE_NAME}`;
      description = `${fnBlog.blogSubtitle} Covers Driver Memory vs Executor Memory, Py4J call scope, Catalyst AST, and live Spark UI execution.`;
      shareUrl = `${SITE_ORIGIN}/#/functions/${fnBlog.id}`;
      ldJson = {
        '@context': 'https://schema.org',
        '@type': 'TechArticle',
        headline: fnBlog.blogHeadline,
        description,
        url: shareUrl,
        proficiencyLevel: 'Beginner to Principal Engineer',
      };
    } else {
      title = `26 PySpark Functions Deep-Dive Blogs & Backend Memory X-Ray | ${SITE_NAME}`;
      description =
        'Medium-style engineering deep dives for 26 PySpark APIs: Problem vs Solution, Driver Memory vs Executor Memory internals, and interactive Code-Line X-Ray.';
      shareUrl = `${SITE_ORIGIN}/#/functions`;
      ldJson = {
        '@context': 'https://schema.org',
        '@type': 'LearningResource',
        name: title,
        description,
        url: shareUrl,
      };
    }
  } else if (route.mode === 'study-hub') {
    title = `PySpark Cheat Sheets, Symptom -> Fix Triage & Interview Q&A | ${SITE_NAME}`;
    description =
      'Quick-reference PySpark visual cheat sheets, Spark UI Symptom -> Fix matrix, and 30 scenario-based data engineering interview Q&As.';
    shareUrl = `${SITE_ORIGIN}/#/study-hub`;
    ldJson = {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: title,
      description,
      url: shareUrl,
    };
  }

  document.title = title;
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[property="og:url"]', shareUrl);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  setJsonLd(ldJson);
}
