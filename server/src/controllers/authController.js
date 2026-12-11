import bcrypt from 'bcryptjs';
import { findAdminByEmail } from '../models/adminModel.js';
import { setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { HttpError } from '../utils/HttpError.js';

// Compared against when the email is unknown, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export async function login(req, res) {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');

  const admin = email ? await findAdminByEmail(email) : null;
  const ok = await bcrypt.compare(password, admin?.password_hash ?? DUMMY_HASH);
  if (!admin || !ok) throw new HttpError(401, 'auth.invalidCredentials');

  setAuthCookie(res, admin);
  res.json({ id: admin.id, email: admin.email, name: admin.name });
}

export function logout(req, res) {
  clearAuthCookie(res);
  res.status(204).end();
}

export function me(req, res) {
  res.json(req.admin);
}
