/**
 * Maps raw Firebase Auth error codes into clear, friendly user-facing messages.
 */
export function formatAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const codeMatch = raw.match(/\[auth\/([a-z0-9-]+)\]/i);
  const code = codeMatch ? codeMatch[1].toLowerCase() : '';

  switch (code) {
    case 'invalid-email':
      return 'That email address does not look valid. Please double-check it.';
    case 'user-not-found':
    case 'wrong-password':
    case 'invalid-credential':
      return 'Incorrect email or password. Try again or tap "Forgot Password?".';
    case 'email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'weak-password':
      return 'Password is too weak. Please use at least 6 characters.';
    case 'too-many-requests':
      return 'Too many attempts. Please wait a minute before trying again.';
    case 'network-request-failed':
      return 'No internet connection. Check your mobile data or Wi-Fi and try again.';
    case 'user-disabled':
      return 'This account has been disabled by the administrator.';
    default:
      return raw.replace(/^\[auth\/[^\]]+\]\s*/i, '') || 'Authentication failed. Please try again.';
  }
}
