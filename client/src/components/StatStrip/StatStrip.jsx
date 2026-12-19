import styles from './StatStrip.module.css';

/**
 * A newspaper "figures" strip: big serif numbers with mono captions, separated by vertical rules.
 * @param {{ items: { label: string, value: string | number, note?: string }[] }} props
 */
export function StatStrip({ items }) {
  return (
    <dl className={styles.strip}>
      {items.map((item) => (
        <div key={item.label} className={styles.figure}>
          <dt className={styles.label}>{item.label}</dt>
          <dd className={styles.value}>{item.value}</dd>
          {item.note && <dd className={styles.note}>{item.note}</dd>}
        </div>
      ))}
    </dl>
  );
}
