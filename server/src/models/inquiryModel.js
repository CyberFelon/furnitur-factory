import pool from '../db/pool.js';

export async function createInquiry({ name, email, phone, message, locale }) {
  const [result] = await pool.query(
    'INSERT INTO inquiries (name, email, phone, message, locale) VALUES (?, ?, ?, ?, ?)',
    [name, email, phone, message, locale],
  );
  return result.insertId;
}
