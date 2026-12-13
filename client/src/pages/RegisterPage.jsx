import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FormField from '../components/FormField.jsx';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  getServerErrorMessage,
  getServerFieldErrors,
  validateEmail,
  validatePassword,
} from '../utils/authForm.js';

export default function RegisterPage() {
  const { googleSignIn, register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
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
    const normalizedName = values.name.trim();
    const emailError = validateEmail(values.email);
    const passwordError = validatePassword(values.password);

    if (!normalizedName || normalizedName.length > 80) {
      nextErrors.name = 'Name must be between 1 and 80 characters';
    }
    if (emailError) {
      nextErrors.email = emailError;
    }
    if (passwordError) {
      nextErrors.password = passwordError;
    }
    if (values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await register({
        name: normalizedName,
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
        Start tracking
      </p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Create your account</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Keep subscriptions and trial endings in one place.
      </p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        <FormField
          autoComplete="name"
          error={errors.name}
          id="name"
          label="Name"
          maxLength={80}
          onChange={updateField}
          value={values.name}
        />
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
          autoComplete="new-password"
          error={errors.password}
          id="password"
          label="Password"
          maxLength={72}
          onChange={updateField}
          type="password"
          value={values.password}
        />
        <FormField
          autoComplete="new-password"
          error={errors.confirmPassword}
          id="confirmPassword"
          label="Confirm password"
          maxLength={72}
          onChange={updateField}
          type="password"
          value={values.confirmPassword}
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
          {isSubmitting ? 'Creating account...' : 'Create account'}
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
        Already have an account?{' '}
        <Link className="font-semibold text-indigo-700 hover:text-indigo-800" to="/login">
          Log in
        </Link>
      </p>
    </section>
  );
}
