import { cx } from '../../lib/cx.js';
import styles from './Button.module.css';

/** Button styling for elements that must be links (e.g. router <Link>s that look like keys). */
export function buttonClassName({ variant = 'primary', size = 'md' } = {}) {
  return cx(styles.button, styles[variant], styles[size]);
}

/**
 * primary = the signal-coloured key with a hard ink shadow (one per screen, for the main action);
 * secondary = outlined; ghost = text only; danger = destructive.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  icon: Icon,
  loading = false,
  disabled,
  className,
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={cx(buttonClassName({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {Icon && <Icon size={16} strokeWidth={1.5} aria-hidden="true" />}
      {children && <span>{children}</span>}
      {loading && <span className={styles.cursor} aria-hidden="true" />}
    </button>
  );
}
