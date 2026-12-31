import { timingSafeEqual } from 'node:crypto';

export function isCronAuthorized(authorization: string | null, expectedSecret: string | undefined): boolean {
  if (!authorization || !expectedSecret || !authorization.startsWith('Bearer ')) return false;
  const supplied = Buffer.from(authorization.slice('Bearer '.length));
  const expected = Buffer.from(expectedSecret);
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
