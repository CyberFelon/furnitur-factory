import app from './app.js';
import pool from './db/pool.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`API server running on http://localhost:${PORT}`);
});

pool.query('SELECT 1')
  .then(() => console.log('Connected to the database'))
  .catch((err) => {
    console.error(`Database connection failed (${err.code || err.message}).`);
    console.error('Start it with `npm run db:up`, then run `npm run db:setup` once.');
  });
