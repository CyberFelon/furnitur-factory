import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { findAdminById } from '../models/adminModel.js';
import { HttpError } from '../utils/HttpError.js';

export const AUTH_COOKIE = 'admin_token';
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

if (process.env.NODE_ENV === 'production' && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change-me')) {
  throw new Error('Set JWT_SECRET to a long random value before running in production.');
}

const secret = process.env.JWT_SECRET || (() => {
  console.warn('JWT_SECRET is not set: using a random secret, so admins are signed out on every restart.');
  return randomBytes(32).toString('hex');
})();

export function setAuthCookie(res, admin) {
  const token = jwt.sign({ sub: admin.id }, secret, { expiresIn: TOKEN_TTL_SECONDS });
  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true, // not readable from JavaScript
    sameSite: 'strict', // not sent on cross-site requests, which protects the admin API from CSRF
    secure: process.env.NODE_ENV === 'production',
    maxAge: TOKEN_TTL_SECONDS * 1000,
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production' });
}

// Sets req.admin or responds 401. The admin is re-read from the database so deleted accounts lose access at once.
export async function requireAdmin(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE];
  let payload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    throw new HttpError(401, 'auth.required');
  }
  const admin = await findAdminById(payload.sub);
  if (!admin) throw new HttpError(401, 'auth.required');
  req.admin = admin;
  next();
}
