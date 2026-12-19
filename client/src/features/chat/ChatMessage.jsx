import { useId } from 'react';
import { Pill, TypingCursor } from '../../components/index.js';
import { cx } from '../../lib/cx.js';
import styles from './Chat.module.css';

const CITATION = /\[(\d+)\]/g;

/**
 * Splits answer text into plain runs and [n] citations, rendered as superscript footnote marks.
 * Built from React elements (never innerHTML), so model output can't inject markup.
 */
export function renderWithCitations(text, footnoteIdPrefix) {
  const parts = [];
  let lastIndex = 0;
  for (const match of text.matchAll(CITATION)) {
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index));
    const number = match[1];
    parts.push(
      <sup key={`${match.index}-${number}`} className={styles.citation}>
        <a href={`#${footnoteIdPrefix}-${number}`} aria-label={`Source ${number}`}>
          [{number}]
        </a>
      </sup>,
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) parts.push(text.slice(lastIndex));
  return parts;
}

/** Sources printed like footnotes at the foot of a page: title plus the quoted passage. */
function SourcesFootnotes({ sources, idPrefix }) {
  return (
    <details className={styles.sources}>
      <summary>Sources ({sources.length})</summary>
      <ol className={styles.footnotes}>
        {sources.map((source) => (
          <li key={source.number} id={`${idPrefix}-${source.number}`}>
            <span className={styles.footnoteTitle}>{source.documentTitle}</span>
            <blockquote className={styles.snippet}>{source.snippet}</blockquote>
          </li>
        ))}
      </ol>
    </details>
  );
}

/**
 * One chat bubble. Visitor: ink block with paper text. Bot: card surface with a 2px left rule,
 * footnote citations, and a "Sources" footer.
 */
export function ChatMessage({ role, content, sources = [], answered, streaming = false }) {
  const idPrefix = `src${useId().replace(/:/g, '')}`;

  if (role === 'user') {
    return <div className={cx(styles.message, styles.user)}>{content}</div>;
  }

  return (
    <div className={cx(styles.message, styles.bot)}>
      {answered === false && (
        <div className={styles.flag}>
          <Pill tone="ochre">unanswered</Pill>
        </div>
      )}
      <p className={styles.text}>
        {renderWithCitations(content, idPrefix)}
        {streaming && <TypingCursor />}
      </p>
      {sources.length > 0 && !streaming && (
        <SourcesFootnotes sources={sources} idPrefix={idPrefix} />
      )}
    </div>
  );
}
