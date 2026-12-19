import { forwardRef, useId } from 'react';
import { cx } from '../../lib/cx.js';
import styles from './Field.module.css';

/**
 * A labelled form control with its hint or error wired up through aria-describedby, so screen
 * readers announce the error with the field. `as` picks input, textarea or select.
 */
export const Field = forwardRef(function Field(
  { label, hint, error, as: Control = 'input', id, className, children, ...props },
  ref,
) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const noteId = `${controlId}-note`;
  const note = error || hint;

  return (
    <div className={cx(styles.field, className)}>
      <label htmlFor={controlId} className={styles.label}>
        {label}
      </label>
      <Control
        ref={ref}
        id={controlId}
        className={cx(styles.control, error && styles.invalid)}
        aria-invalid={error ? true : undefined}
        aria-describedby={note ? noteId : undefined}
        {...props}
      >
        {children}
      </Control>
      {note && (
        <p id={noteId} className={error ? styles.error : styles.hint}>
          {note}
        </p>
      )}
    </div>
  );
});
