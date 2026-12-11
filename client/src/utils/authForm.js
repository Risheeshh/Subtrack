export function validateEmail(email) {
  const normalizedEmail = email.trim();

  if (
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return 'Enter a valid email address';
  }

  return '';
}

export function validatePassword(password) {
  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (new TextEncoder().encode(password).length > 72) {
    return 'Password must be at most 72 bytes';
  }

  return '';
}

export function getServerFieldErrors(error) {
  const details = error.response?.data?.error?.details ?? [];

  return Object.fromEntries(
    details
      .filter(({ field }) => field)
      .map(({ field, message }) => [field, message]),
  );
}

export function getServerErrorMessage(error) {
  return (
    error.response?.data?.error?.message ??
    error.message ??
    'Unable to complete the request'
  );
}
