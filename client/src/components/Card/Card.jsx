import { cx } from '../../lib/cx.js';
import styles from './Card.module.css';

/** A primary container: card surface, 1.5px ink border, no shadow. */
export function Card({ as: Tag = 'section', className, children, ...props }) {
  return (
    <Tag className={cx(styles.card, className)} {...props}>
      {children}
    </Tag>
  );
}
