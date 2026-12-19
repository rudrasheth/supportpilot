import { useRef } from 'react';
import { cx } from '../../lib/cx.js';
import styles from './Tabs.module.css';

/**
 * In-page filter tabs (e.g. Open / Resolved). Arrow keys move between tabs, as the WAI-ARIA tabs
 * pattern expects.
 * @param {{ items: { value: string, label: string, count?: number }[], value: string,
 *   onChange: (value: string) => void, label: string }} props
 */
export function Tabs({ items, value, onChange, label }) {
  const listRef = useRef(null);

  function handleKeyDown(event) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const index = items.findIndex((item) => item.value === value);
    const next = items[(index + step + items.length) % items.length];
    onChange(next.value);
    listRef.current?.querySelector(`[data-value="${next.value}"]`)?.focus();
  }

  return (
    <div ref={listRef} role="tablist" aria-label={label} className={styles.tabs}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            data-value={item.value}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={cx(styles.tab, selected && styles.selected)}
            onClick={() => onChange(item.value)}
            onKeyDown={handleKeyDown}
          >
            {item.label}
            {item.count !== undefined && <span className={styles.count}>{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
