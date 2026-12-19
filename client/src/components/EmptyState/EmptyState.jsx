import styles from './EmptyState.module.css';

/** A small switchboard panel in line art: two rows of jacks and one loose patch cord. */
function SwitchboardDrawing() {
  const jacks = [0, 1, 2, 3, 4];
  return (
    <svg
      className={styles.drawing}
      viewBox="0 0 160 90"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <rect x="8" y="8" width="144" height="58" rx="2" />
      {jacks.map((i) => (
        <circle key={`top-${i}`} cx={32 + i * 24} cy={28} r="5" />
      ))}
      {jacks.map((i) => (
        <circle key={`bottom-${i}`} cx={32 + i * 24} cy={48} r="5" />
      ))}
      <path d="M56 48 C 60 80, 110 82, 120 70 S 128 52, 128 48" strokeLinecap="round" />
      <line x1="8" y1="82" x2="152" y2="82" strokeDasharray="2 4" />
    </svg>
  );
}

/** Short editorial copy for an empty list, never a sad-face icon. */
export function EmptyState({ title, children, action }) {
  return (
    <div className={styles.empty}>
      <SwitchboardDrawing />
      <h3 className={styles.title}>{title}</h3>
      {children && <p className={styles.body}>{children}</p>}
      {action && <div className={styles.action}>{action}</div>}
    </div>
  );
}
