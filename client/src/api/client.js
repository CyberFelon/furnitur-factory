import i18n from '../i18n/index.js';
import { getCurrency } from '../currency/currencies.js';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export async function request(path, { headers, body, ...options } = {}) {
  const isForm = body instanceof FormData;
  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      body: isForm || body === undefined ? body : JSON.stringify(body),
      credentials: 'include', // send the admin session cookie
      headers: {
        // For FormData the browser sets the multipart Content-Type (with boundary) itself.
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        // The API returns content (product names, categories, messages) in this language.
        'Accept-Language': i18n.resolvedLanguage,
        // Prices come back in this currency (the admin-set price, not a conversion).
        'X-Currency': getCurrency(),
        ...headers,
      },
    });
  } catch {
    throw new Error(i18n.t('errors.network'));
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed with status ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  // filters: { room, type } — both optional and combinable
  getProducts: (filters = {}) => {
    const params = new URLSearchParams(Object.entries(filters).filter(([, v]) => v));
    const query = params.toString();
    return request(query ? `/products?${query}` : '/products');
  },
  getProduct: (slug) => request(`/products/${encodeURIComponent(slug)}`),
  getCategories: () => request('/categories'),
  createInquiry: (payload) => request('/inquiries', { method: 'POST', body: payload }),
};
