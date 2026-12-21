import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import { get } from './db';

const COOKIE = 'riwaq_session';
const secret = () =>
  new TextEncoder().encode(process.env.AUTH_SECRET || 'riwaq-dev-secret-change-me-2026');

export async function createSession(user) {
  const token = await new SignJWT({
    uid: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('30d')
    .sign(secret());

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function readToken() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload;
  } catch {
    return null;
  }
}

export async function currentUser() {
  const payload = await readToken();
  if (!payload) return null;
  const user = await get(
    `SELECT id, name, email, role, phone, company, bio, avatar, verified, created_at
     FROM users WHERE id = ?`,
    [payload.uid]
  );
  return user;
}

export async function requireUser(roles) {
  const user = await currentUser();
  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;
  return user;
}
