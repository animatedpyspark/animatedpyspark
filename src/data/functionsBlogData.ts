import { FUNCTIONS_BLOG_PART1, PySparkFunctionBlogSpec } from './functionsBlogPart1';
import { FUNCTIONS_BLOG_PART2 } from './functionsBlogPart2';

export type { PySparkFunctionBlogSpec } from './functionsBlogPart1';

export const FUNCTIONS_BLOG_MAP: Record<string, PySparkFunctionBlogSpec> = {
  ...FUNCTIONS_BLOG_PART1,
  ...FUNCTIONS_BLOG_PART2,
};
