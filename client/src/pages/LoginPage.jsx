import { Link } from 'react-router-dom';
import { authApi } from '../api/resources.js';
import { AuthForm } from '../features/auth/AuthForm.jsx';
import { loginSchema } from '../lib/forms.js';

const FIELDS = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
];

export function LoginPage() {
  return (
    <AuthForm
      mode="login"
      title="Log in"
      submitLabel="Log in"
      schema={loginSchema}
      submit={authApi.login}
      fields={FIELDS}
      switchLink={
        <>
          New here? <Link to="/signup">Create an account</Link>
        </>
      }
    />
  );
}
