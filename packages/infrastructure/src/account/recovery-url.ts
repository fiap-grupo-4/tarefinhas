import { appError, type AppResult } from '@app/application';
import { fail, ok } from '@app/domain';

export const invalidRecoveryLink = () =>
  fail(appError('RECOVERY_LINK_INVALID', 'This is not a valid recovery link'));

// Parsed by hand: `URL` and `URLSearchParams` are incomplete on some React Native runtimes.
function parameters(url: string): Map<string, string> {
  const entries = url
    .split(/[?#]/)
    .slice(1)
    .flatMap((part) => part.split('&'))
    .map((pair): [string, string] => {
      const [key = '', ...value] = pair.split('=');
      return [key, decodeURIComponent(value.join('='))];
    });
  return new Map(entries);
}

/** Reads what the implicit flow appends to the redirect URL: the tokens or an error. */
export function readRecoveryUrl(
  url: string,
): AppResult<{ access_token: string; refresh_token: string }> {
  let found: Map<string, string>;
  try {
    found = parameters(url);
  } catch {
    return invalidRecoveryLink();
  }
  if (found.get('error_code') === 'otp_expired') {
    return fail(appError('RECOVERY_LINK_EXPIRED', 'The recovery link has expired or was used'));
  }
  const access_token = found.get('access_token');
  const refresh_token = found.get('refresh_token');
  // Only a recovery link may open a session this way.
  if (found.has('error') || found.get('type') !== 'recovery' || !access_token || !refresh_token) {
    return invalidRecoveryLink();
  }
  return ok({ access_token, refresh_token });
}
