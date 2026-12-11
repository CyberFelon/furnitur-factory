import pool from '../db/pool.js';

export async function findAdminById(id) {
  const [rows] = await pool.query('SELECT id, email, name FROM admins WHERE id = ?', [id]);
  return rows[0] ?? null;
}

// Includes the password hash — only for checking a login.
export async function findAdminByEmail(email) {
  const [rows] = await pool.query('SELECT id, email, name, password_hash FROM admins WHERE email = ?', [email]);
  return rows[0] ?? null;
}

export async function upsertAdmin({ email, name, passwordHash }) {
  await pool.query(
    `INSERT INTO admins (email, name, password_hash) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash)`,
    [email, name, passwordHash],
  );
}
