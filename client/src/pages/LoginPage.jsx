import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  getServerErrorMessage,
  getServerFieldErrors,
  validateEmail,
} from '../utils/authForm.js';

export default function LoginPage() {
  const { googleSignIn, login } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const emailError = validateEmail(values.email);

    if (emailError) {
      nextErrors.email = emailError;
    }
    if (!values.password) {
      nextErrors.password = 'Enter your password';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await login({
        email: values.email.trim(),
        password: values.password,
      });
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setErrors(getServerFieldErrors(error));
      setFormError(getServerErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn(credential) {
    setIsSubmitting(true);
    setFormError('');
    try {
      await googleSignIn(credential);
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setFormError(getServerErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="app-card auth-panel my-auto mx-auto w-full max-w-md rounded-2xl border p-6 sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
        Welcome back
      </p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Log in</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Sign in to see your subscriptions and upcoming renewals.
      </p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <FormField
          autoComplete="email"
          error={errors.email}
          id="email"
          label="Email"
          maxLength={254}
          onChange={updateField}
          type="email"
          value={values.email}
        />
        <FormField
          autoComplete="current-password"
          error={errors.password}
          id="password"
          label="Password"
          maxLength={72}
          onChange={updateField}
          type="password"
          value={values.password}
        />
        {formError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800" role="alert">
            {formError}
          </p>
        )}
        <button
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Signing in...' : 'Log in'}
        </button>
      </form>
      <GoogleSignInButton
        disabled={isSubmitting}
        onCredential={handleGoogleSignIn}
        onError={() =>
          setFormError('Google sign-in could not be completed. Please try again.')
        }
      />
      <p className="mt-6 text-center text-sm text-slate-600">
        New to SubTrack?{' '}
        <Link className="font-semibold text-indigo-700 hover:text-indigo-800" to="/register">
          Create an account
        </Link>
      </p>
    </section>
  );
}
