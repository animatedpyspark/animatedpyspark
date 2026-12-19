import React from 'react';

interface RichInlineTextProps {
  text: string;
  tone?: 'default' | 'blueprint' | 'darkSurface';
  className?: string;
}

const CODE_TONE: Record<NonNullable<RichInlineTextProps['tone']>, string> = {
  default:
    'mx-[1px] inline-block rounded-[5px] border border-indigo-500/20 bg-indigo-500/8 px-1 py-[0.5px] font-mono text-[0.86em] font-semibold text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-400/12 dark:text-indigo-300',
  blueprint:
    'mx-[1px] inline-block rounded-[5px] border border-cyan-400/35 bg-cyan-400/12 px-1 py-[0.5px] font-mono text-[0.86em] font-semibold text-cyan-200',
  darkSurface:
    'mx-[1px] inline-block rounded-[5px] border border-white/15 bg-white/10 px-1 py-[0.5px] font-mono text-[0.86em] font-semibold text-cyan-200',
};

const BOLD_TONE: Record<NonNullable<RichInlineTextProps['tone']>, string> = {
  default: 'font-semibold text-[var(--text-primary)]',
  blueprint: 'font-semibold text-white',
  darkSurface: 'font-semibold text-white',
};

/**
 * Safely renders inline `code` pills and **bold** spans without leaving raw markdown tokens,
 * while preserving single asterisks such as *(2) or fs.s3a.*.
 */
export const RichInlineText: React.FC<RichInlineTextProps> = ({
  text,
  tone = 'default',
  className,
}) => {
  if (!text) return null;

  const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*(?=[A-Za-z])[^*\n]+?[A-Za-z0-9!?.,]\*(?!\d))/g;
  const parts = text.split(tokenRegex);

  const renderInlineCodeOnly = (inner: string) => {
    const codeParts = inner.split(/(`[^`]+`)/g);
    return codeParts.map((cp, cIdx) => {
      if (cp.startsWith('`') && cp.endsWith('`') && cp.length >= 2) {
        return (
          <code key={cIdx} className={CODE_TONE[tone]}>
            {cp.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={cIdx}>{cp}</React.Fragment>;
    });
  };

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code key={idx} className={CODE_TONE[tone]}>
              {part.slice(1, -1)}
            </code>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
          return (
            <strong key={idx} className={BOLD_TONE[tone]}>
              {renderInlineCodeOnly(part.slice(2, -2))}
            </strong>
          );
        }
        if (
          part.startsWith('*') &&
          part.endsWith('*') &&
          !part.startsWith('**') &&
          part.length >= 3
        ) {
          return (
            <em key={idx} className="italic text-[var(--text-primary)]">
              {part.slice(1, -1)}
            </em>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
};

interface RichProseBlocksProps {
  text: string;
  tone?: 'default' | 'blueprint' | 'darkSurface';
  className?: string;
}

/**
 * Splits multi-paragraph article prose on blank lines (`\n\n`) into tight, readable paragraphs
 * while keeping inline `code` and **bold** formatting intact.
 */
export const RichProseBlocks: React.FC<RichProseBlocksProps> = ({
  text,
  tone = 'default',
  className = 'space-y-3.5 text-[15.5px] leading-[1.78] text-[var(--text-secondary)]',
}) => {
  if (!text) return null;
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className={className}>
      {paragraphs.map((paragraph, i) => (
        <p key={i}>
          <RichInlineText text={paragraph} tone={tone} />
        </p>
      ))}
    </div>
  );
};
