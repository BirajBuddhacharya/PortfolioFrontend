export { ADMIN_LOGIN, ADMIN_ROOT } from '../../../src/lib/authRedirect';
export { REFRESH_COOKIE, TOKEN_COOKIE } from '../../../src/lib/authToken';

/** Builds an unsigned JWT whose `exp` claim satisfies middleware expiry checks only. */
export function makeTestJwt(expOffsetSeconds: number): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + expOffsetSeconds;
  const payload = Buffer.from(JSON.stringify({ sub: 'e2e-test', exp })).toString('base64url');
  return `${header}.${payload}.`;
}
