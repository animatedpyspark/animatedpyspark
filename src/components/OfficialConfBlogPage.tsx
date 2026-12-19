import React, { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { OFFICIAL_SPARK_CONF_CATALOG } from '../data/sparkConfOfficialCatalog';
import { buildOfficialConfDeepDive } from '../utils/officialConfBlogBuilder';
import { SparkConfBlogReader } from './SparkConfBlogReader';

interface OfficialConfBlogPageProps {
  propSubId: string;
  onBack: () => void;
  onSelectConf: (confId: string) => void;
  onSelectTopic: (topicId: string) => void;
  onOpenCalculator?: () => void;
}

export const OfficialConfBlogPage: React.FC<OfficialConfBlogPageProps> = ({
  propSubId,
  onBack,
  onSelectConf,
  onSelectTopic,
  onOpenCalculator,
}) => {
  const rawKey = propSubId.startsWith('prop/') ? propSubId.slice(5) : propSubId;
  const decodedKey = decodeURIComponent(rawKey);

  const matchedItem = useMemo(
    () => OFFICIAL_SPARK_CONF_CATALOG.find((item) => item.key === decodedKey) || null,
    [decodedKey]
  );

  const generated = useMemo(() => {
    if (!matchedItem) return null;
    return buildOfficialConfDeepDive(matchedItem);
  }, [matchedItem]);

  if (!generated) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
        <p className="text-sm text-[var(--text-secondary)]">
          No Spark property matched <code className="font-mono font-bold">{decodedKey}</code>.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Spark Conf Playbook
        </button>
      </div>
    );
  }

  return (
    <SparkConfBlogReader
      key={generated.entry.key}
      entry={generated.entry}
      articleOverride={generated.article}
      onBack={onBack}
      onSelectConf={onSelectConf}
      onSelectTopic={onSelectTopic}
      onOpenCalculator={onOpenCalculator}
    />
  );
};
