import { headers } from 'next/headers';

export function getUserId() {
  // MVP demo: user id comes from header (set by client) or fallback.
  const h = headers();
  return h.get('x-user-id') || 'anon';
}

export function isAdmin() {
  const h = headers();
  const token = h.get('x-admin-token');
  const expected = process.env.ADMIN_TOKEN || 'admin123';
  return token === expected;
}
