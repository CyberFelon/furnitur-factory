import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import apiRouter from './routes/index.js';
import { notFound, errorHandler } from './middleware/errors.js';
import { locale } from './middleware/locale.js';
import { currency } from './middleware/currency.js';
import { PRODUCT_IMAGES_DIR } from './middleware/upload.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(locale);
app.use(currency);

// Public product pictures only (customer project photos are private and served via the admin API).
// nosniff makes browsers trust our image Content-Type instead of guessing.
app.use('/uploads/products', express.static(PRODUCT_IMAGES_DIR, {
  maxAge: '7d',
  setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
}));

app.use('/api', apiRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
