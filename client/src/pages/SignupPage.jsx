import { Link } from 'react-router-dom';
import { authApi } from '../api/resources.js';
import { AuthForm } from '../features/auth/AuthForm.jsx';
import { signupSchema } from '../lib/forms.js';

const FIELDS = [
  { name: 'name', label: 'Your name', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    hint: 'At least 8 characters.',
  },
];

export function SignupPage() {
  return (
    <AuthForm
      mode="signup"
      title="Open a line"
      submitLabel="Create account"
      schema={signupSchema}
      submit={authApi.signup}
      fields={FIELDS}
      switchLink={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    />
  );
}
