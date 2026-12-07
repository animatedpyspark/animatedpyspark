import { TRACKS } from './curriculumMeta';
import { TOPICS_PART_1 } from './topicsPart1';
import { TOPICS_PART_2 } from './topicsPart2';
import { TOPICS_PART_3 } from './topicsPart3';
import { TOPICS_PART_4 } from './topicsPart4';
import { Topic } from '../types/curriculum';

export { TRACKS };

export const TOPICS: Topic[] = [
  ...TOPICS_PART_1,
  ...TOPICS_PART_2,
  ...TOPICS_PART_3,
  ...TOPICS_PART_4,
];

export const TOPIC_MAP: Record<string, Topic> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
);
