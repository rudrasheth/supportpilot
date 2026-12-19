import { cx } from '../../lib/cx.js';
import { Button } from '../Button/Button.jsx';
import styles from './Status.module.css';

/** The typing indicator: a blinking mono block cursor, not bouncing dots. */
export function TypingCursor({ className }) {
  return (
    <span className={cx(styles.cursor, className)} aria-hidden="true">
      ▍
    </span>
  );
}

/** A slowly pulsing signal dot: "the line is open". */
export function LiveDot() {
  return <span className={styles.liveDot} aria-hidden="true" />;
}

export function Loading({ label = 'Loading' }) {
  return (
    <p className={styles.loading} role="status">
      {label}
      <TypingCursor />
    </p>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className={styles.error} role="alert">
      <p className={styles.errorLabel}>Line dropped</p>
      <p>{error?.message ?? 'Something went wrong.'}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
