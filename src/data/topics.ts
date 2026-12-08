import { TRACKS } from './curriculumMeta';
import { TOPICS_PART_1 } from './topicsPart1';
import { TOPICS_PART_2 } from './topicsPart2';
import { TOPICS_PART_3 } from './topicsPart3';
import { TOPICS_PART_4 } from './topicsPart4';
import { TOPICS_PART_5 } from './topicsPart5';
import { ENRICHMENTS_PART_1, TopicEnrichmentMap } from './enrichmentsPart1';
import { ENRICHMENTS_PART_2 } from './enrichmentsPart2';
import { ENRICHMENTS_PART_3 } from './enrichmentsPart3';
import { ENRICHMENTS_PART_4 } from './enrichmentsPart4';
import { ENRICHMENTS_PART_5 } from './enrichmentsPart5';
import { Topic } from '../types/curriculum';

export { TRACKS };

const ALL_ENRICHMENTS: TopicEnrichmentMap = {
  ...ENRICHMENTS_PART_1,
  ...ENRICHMENTS_PART_2,
  ...ENRICHMENTS_PART_3,
  ...ENRICHMENTS_PART_4,
  ...ENRICHMENTS_PART_5,
};

const RAW_TOPICS: Topic[] = [
  ...TOPICS_PART_1,
  ...TOPICS_PART_2,
  ...TOPICS_PART_3,
  ...TOPICS_PART_4,
  ...TOPICS_PART_5,
];

export const TOPICS: Topic[] = RAW_TOPICS.map((topic) => {
  const topicEnrich = ALL_ENRICHMENTS[topic.id];
  if (!topicEnrich) return topic;

  return {
    ...topic,
    deepSections: topic.deepSections.map((sec) => {
      const secEnrich = topicEnrich[sec.level];
      return secEnrich ? { ...sec, ...secEnrich } : sec;
    }),
  };
});

export const TOPIC_MAP: Record<string, Topic> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t])
);
