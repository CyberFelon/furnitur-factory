// Creates an admin account, or resets the password of an existing one.
//   npm run admin:create -- --email admin@example.com --name "Admin" --password "a-long-password"
import { parseArgs } from 'node:util';
import bcrypt from 'bcryptjs';
import pool from './pool.js';
import { upsertAdmin } from '../models/adminModel.js';

const { values } = parseArgs({
  options: {
    email: { type: 'string' },
    name: { type: 'string', default: 'Admin' },
    password: { type: 'string' },
  },
});

const email = values.email?.trim().toLowerCase();
if (!email || !values.password) {
  console.error('Usage: npm run admin:create -- --email <email> --password <password> [--name <name>]');
  process.exit(1);
}
if (values.password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}

try {
  await upsertAdmin({ email, name: values.name, passwordHash: await bcrypt.hash(values.password, 12) });
  console.log(`Admin ${email} is ready. Sign in at /admin.`);
} catch (err) {
  console.error('Could not create admin:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
