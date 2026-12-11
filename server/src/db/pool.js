import mysql from 'mysql2/promise';

export const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'furniture',
  password: process.env.DB_PASSWORD || 'furniture',
  database: process.env.DB_NAME || 'furniture_factory',
  charset: 'utf8mb4',
  // Return DECIMAL columns (e.g. price) as numbers instead of strings.
  decimalNumbers: true,
};

const pool = mysql.createPool({ ...dbConfig, connectionLimit: 10 });

export default pool;
