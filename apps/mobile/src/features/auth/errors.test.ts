import { mapAuthError } from './errors';

describe('mapAuthError', () => {
  it.each([
    [{ code: 'invalid_credentials' }, 'auth.errors.invalidCredentials'],
    [{ code: 'email_not_confirmed' }, 'auth.errors.emailNotConfirmed'],
    [{ code: 'over_request_rate_limit' }, 'auth.errors.rateLimited'],
    [{ status: 429 }, 'auth.errors.rateLimited'],
    [{ code: 'weak_password' }, 'auth.errors.weakPassword'],
    [{ name: 'AuthRetryableFetchError' }, 'auth.errors.network'],
    [new TypeError('Network request failed'), 'auth.errors.network'],
    [{ message: 'database error: secret detail' }, 'auth.errors.unknown'],
    [null, 'auth.errors.unknown'],
  ])('%j → %s', (input, expected) => {
    expect(mapAuthError(input)).toBe(expected);
  });
});
