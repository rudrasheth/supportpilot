import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../api/resources.js';
import { Button, Card, ConfirmButton, Field, PageHeader, useToast } from '../components/index.js';
import { useSession } from '../hooks/useSession.js';
import {
  changePasswordSchema,
  deleteAccountSchema,
  formValues,
  profileSchema,
  validateForm,
} from '../lib/forms.js';
import { queryKeys } from '../lib/queryKeys.js';
import page from './Page.module.css';
import styles from './AccountPage.module.css';

/**
 * A mutation plus field errors from either the client-side schema or the server's response, so
 * each form below shows both the same way.
 */
function useAccountForm(schema, mutationFn, { onSuccess }) {
  const toast = useToast();
  const [errors, setErrors] = useState({});
  const mutation = useMutation({
    mutationFn,
    onSuccess: (result, values) => {
      setErrors({});
      onSuccess(result, values);
    },
    onError: (error) => {
      setErrors(error.fieldErrors);
      toast.error(error.message);
    },
  });

  function submit(formElement) {
    const { data, errors: invalid } = validateForm(schema, formValues(formElement));
    setErrors(invalid);
    if (data) mutation.mutate(data);
  }

  return { errors, mutation, submit };
}

function ProfileForm({ user }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const { errors, mutation, submit } = useAccountForm(profileSchema, authApi.updateProfile, {
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.me, updated);
      toast.success('Name saved.');
    },
  });

  return (
    <Card>
      <h2 className={page.cardTitle}>Profile</h2>
      <form
        className={page.stackTight}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <Field
          name="name"
          label="Name"
          defaultValue={user.name}
          error={errors.name}
          maxLength={80}
          autoComplete="name"
        />
        <Field label="Email" value={user.email} readOnly hint="Your login. It can't be changed." />
        <div>
          <Button type="submit" loading={mutation.isPending}>
            Save name
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PasswordForm() {
  const toast = useToast();
  const formRef = useRef(null);
  const { errors, mutation, submit } = useAccountForm(
    changePasswordSchema,
    authApi.changePassword,
    {
      onSuccess: () => {
        formRef.current?.reset();
        toast.success('Password changed. Other devices have been signed out.');
      },
    },
  );

  return (
    <Card>
      <h2 className={page.cardTitle}>Password</h2>
      <form
        ref={formRef}
        className={page.stackTight}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit(event.currentTarget);
        }}
      >
        <Field
          name="currentPassword"
          type="password"
          label="Current password"
          error={errors.currentPassword}
          autoComplete="current-password"
        />
        <Field
          name="newPassword"
          type="password"
          label="New password"
          hint="At least 8 characters. Signs you out everywhere else."
          error={errors.newPassword}
          autoComplete="new-password"
        />
        <div>
          <Button type="submit" loading={mutation.isPending}>
            Change password
          </Button>
        </div>
      </form>
    </Card>
  );
}

function DeleteAccount() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const formRef = useRef(null);
  const { errors, mutation, submit } = useAccountForm(deleteAccountSchema, authApi.deleteAccount, {
    onSuccess: () => {
      // Same as logging out: nothing of this account may stay in the cache.
      queryClient.clear();
      queryClient.setQueryData(queryKeys.me, null);
      navigate('/');
    },
  });

  return (
    <Card className={page.dangerZone}>
      <h2 className={page.cardTitle}>Delete account</h2>
      <p className={`${page.muted} ${styles.dangerText}`}>
        Deletes your account and every bot in it, with all their documents, conversations and
        requests. Widgets stop working on every site at once. This can&apos;t be undone.
      </p>
      <form
        ref={formRef}
        className={page.stackTight}
        noValidate
        onSubmit={(event) => event.preventDefault()}
      >
        <Field
          name="password"
          type="password"
          label="Confirm with your password"
          error={errors.password}
          autoComplete="current-password"
        />
        <div>
          <ConfirmButton onConfirm={() => submit(formRef.current)} loading={mutation.isPending}>
            Delete my account
          </ConfirmButton>
        </div>
      </form>
    </Card>
  );
}

export function AccountPage() {
  const { data: user } = useSession();
  if (!user) return null;

  return (
    <div className={page.stack}>
      <PageHeader section="Account" title="Your account" description={user.email} />
      <ProfileForm user={user} />
      <PasswordForm />
      <DeleteAccount />
    </div>
  );
}
