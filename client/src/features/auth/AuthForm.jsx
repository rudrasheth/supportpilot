import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Field, SectionLabel } from '../../components/index.js';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { formValues, validateForm } from '../../lib/forms.js';
import { queryKeys } from '../../lib/queryKeys.js';
import styles from './AuthForm.module.css';

/**
 * Shared sign-up / log-in form: validates with zod first, then shows the server's field errors
 * (or its message, e.g. "Invalid email or password") in the same places.
 */
export function AuthForm({ mode, schema, submit, fields, title, submitLabel, switchLink }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  useDocumentTitle(title);

  async function handleSubmit(event) {
    event.preventDefault();
    const { data, errors: fieldErrors } = validateForm(schema, formValues(event.currentTarget));
    setErrors(fieldErrors);
    setFormError(null);
    if (!data) return;

    setSubmitting(true);
    try {
      const user = await submit(data);
      queryClient.setQueryData(queryKeys.me, user);
      navigate(location.state?.from ?? '/bots', { replace: true });
    } catch (error) {
      setErrors(error.fieldErrors ?? {});
      if (!Object.keys(error.fieldErrors ?? {}).length) setFormError(error.message);
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <aside className={styles.editorial}>
        <Link to="/" className={styles.brand}>
          SupportPilot
        </Link>
        <p className={styles.quote}>
          Answers from <em>your</em> documents. An honest &ldquo;I don&apos;t know&rdquo; when they
          don&apos;t say.
        </p>
      </aside>

      <main className={styles.formSide}>
        <form className={styles.form} onSubmit={handleSubmit} noValidate aria-labelledby="title">
          <SectionLabel number={mode === 'signup' ? 1 : 2}>
            {mode === 'signup' ? 'New operator' : 'Back at the desk'}
          </SectionLabel>
          <h1 id="title" className={styles.title}>
            {title}
          </h1>

          {fields.map((field) => (
            <Field key={field.name} error={errors[field.name]} {...field} />
          ))}

          {formError && (
            <p className={styles.formError} role="alert">
              {formError}
            </p>
          )}

          <Button type="submit" loading={submitting}>
            {submitLabel}
          </Button>
          <p className={styles.switch}>{switchLink}</p>
        </form>
      </main>
    </div>
  );
}
