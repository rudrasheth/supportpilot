import { useId } from 'react';
import { Table } from '../../components/index.js';
import styles from './Charts.module.css';

/**
 * A chart printed as a numbered figure: title, optional legend, the plot, and a "Show as table"
 * view with the same numbers — so nothing is readable only from colour or only by sighted users.
 */
export function ChartFigure({ title, summary, legend, columns, rows, children }) {
  const titleId = useId();
  return (
    <figure className={styles.figure} aria-labelledby={titleId}>
      <figcaption className={styles.caption}>
        <span id={titleId} className={styles.title}>
          {title}
        </span>
        {legend}
      </figcaption>
      <div className={styles.plot} role="img" aria-label={summary}>
        {children}
      </div>
      <details className={styles.tableView}>
        <summary>Show as table</summary>
        <Table caption={title} columns={columns} rows={rows} rowKey={(row) => row.date} />
      </details>
    </figure>
  );
}

/** Legend entries are text in ink; only the swatch carries the series colour. */
export function Legend({ items }) {
  return (
    <ul className={styles.legend}>
      {items.map((item) => (
        <li key={item.label}>
          <span className={styles.swatch} style={{ background: item.color }} aria-hidden="true" />
          {item.label}
          {item.value !== undefined && <span className={styles.legendValue}>{item.value}</span>}
        </li>
      ))}
    </ul>
  );
}
