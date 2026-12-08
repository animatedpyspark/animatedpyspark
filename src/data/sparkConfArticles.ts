import { SPARK_CONF_ARTICLES_PART1, SparkConfArticle } from './sparkConfArticlesPart1';
import { SPARK_CONF_ARTICLES_PART2 } from './sparkConfArticlesPart2';

export type { ConfSimMode, SparkConfArticle } from './sparkConfArticlesPart1';

export const SPARK_CONF_ARTICLE_MAP: Record<string, SparkConfArticle> = {
  ...SPARK_CONF_ARTICLES_PART1,
  ...SPARK_CONF_ARTICLES_PART2,
};
