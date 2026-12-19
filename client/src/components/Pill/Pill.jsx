import { cx } from '../../lib/cx.js';
import styles from './Pill.module.css';

/**
 * The only fully-rounded element. Colour sits in the dot and border; the text stays ink so it
 * keeps AA contrast (ochre text on paper would not).
 */
export function Pill({ tone = 'neutral', live = false, children }) {
  return (
    <span className={cx(styles.pill, styles[tone])}>
      <span className={cx(styles.dot, live && styles.live)} aria-hidden="true" />
      {children}
    </span>
  );
}

const STATUS_TONES = {
  ready: 'moss',
  answered: 'moss',
  resolved: 'moss',
  contacted: 'moss',
  up: 'moss',
  processing: 'ochre',
  open: 'ochre',
  unanswered: 'ochre',
  new: 'signal',
  failed: 'oxblood',
  down: 'oxblood',
};

/** Pill for a status word from the API (ready, failed, open…). */
export function StatusPill({ status }) {
  return (
    <Pill tone={STATUS_TONES[status] ?? 'neutral'} live={status === 'processing'}>
      {status}
    </Pill>
  );
}
