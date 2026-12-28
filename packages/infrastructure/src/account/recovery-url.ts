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

/** Reads what the PKCE flow appends to the redirect URL: a one-time code or an error. */
export function readRecoveryUrl(url: string): AppResult<string> {
  let found: Map<string, string>;
  try {
    found = parameters(url);
  } catch {
    return invalidRecoveryLink();
  }
  if (found.get('error_code') === 'otp_expired') {
    return fail(appError('RECOVERY_LINK_EXPIRED', 'The recovery link has expired or was used'));
  }
  const code = found.get('code');
  // Tokens in the URL are never accepted.
  return found.has('error') || !code ? invalidRecoveryLink() : ok(code);
}
