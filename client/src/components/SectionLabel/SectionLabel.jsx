import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import styles from './SectionLabel.module.css';

/** Mono, uppercase, numbered like a manual: "01 — KNOWLEDGE". */
export function SectionLabel({ number, as: Tag = 'p', children }) {
  return (
    <Tag className={styles.label}>
      {number !== undefined && (
        <>
          <span className={styles.number}>{String(number).padStart(2, '0')}</span> —{' '}
        </>
      )}
      {children}
    </Tag>
  );
}

/**
 * Section label + serif page title + optional actions on the right. The section ("Knowledge",
 * "Overview"…) also becomes the browser tab title.
 */
export function PageHeader({ number, section, title, description, actions }) {
  useDocumentTitle(section);
  return (
    <header className={styles.header}>
      <div className={styles.text}>
        <SectionLabel number={number}>{section}</SectionLabel>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
