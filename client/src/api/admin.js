import { request } from './client.js';

// Admin API. Every call except login needs the admin session cookie (set by login).
// `kind` is 'rooms' or 'types' — both are managed the same way.
export const adminApi = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  stats: () => request('/admin/stats'),

  // { base, currencies, rates: { USD: 1, AMD, EUR }, tolerance, rounding, updatedAt }
  getExchangeRates: () => request('/admin/exchange-rates'),
  // Returns the same plus `outOfRange`: products whose prices no longer fit the new rates.
  updateExchangeRates: (rates) => request('/admin/exchange-rates', { method: 'PUT', body: { rates } }),

  listCategories: (kind) => request(`/admin/${kind}`),
  createCategory: (kind, data) => request(`/admin/${kind}`, { method: 'POST', body: data }),
  updateCategory: (kind, id, data) => request(`/admin/${kind}/${id}`, { method: 'PUT', body: data }),
  deleteCategory: (kind, id) => request(`/admin/${kind}/${id}`, { method: 'DELETE' }),

  listProducts: () => request('/admin/products'),
  getProduct: (id) => request(`/admin/products/${id}`),
  createProduct: (data) => request('/admin/products', { method: 'POST', body: data }),
  updateProduct: (id, data) => request(`/admin/products/${id}`, { method: 'PUT', body: data }),
  deleteProduct: (id) => request(`/admin/products/${id}`, { method: 'DELETE' }),

  // Customer projects. Photo `url`s point to an admin-only route (the session cookie is sent automatically).
  listProjects: () => request('/admin/projects'),
  getProject: (id) => request(`/admin/projects/${id}`),
  createProject: (data) => request('/admin/projects', { method: 'POST', body: data }),
  updateProject: (id, data) => request(`/admin/projects/${id}`, { method: 'PUT', body: data }),
  deleteProject: (id) => request(`/admin/projects/${id}`, { method: 'DELETE' }),
  uploadProjectPhotos: (id, files) => {
    const form = new FormData();
    for (const file of files) form.append('images', file);
    return request(`/admin/projects/${id}/photos`, { method: 'POST', body: form });
  },
  updateProjectPhoto: (id, photoId, caption) => request(`/admin/projects/${id}/photos/${photoId}`, { method: 'PUT', body: { caption } }),
  deleteProjectPhoto: (id, photoId) => request(`/admin/projects/${id}/photos/${photoId}`, { method: 'DELETE' }),
  addProjectItem: (id, data) => request(`/admin/projects/${id}/items`, { method: 'POST', body: data }),
  updateProjectItem: (id, itemId, data) => request(`/admin/projects/${id}/items/${itemId}`, { method: 'PUT', body: data }),
  deleteProjectItem: (id, itemId) => request(`/admin/projects/${id}/items/${itemId}`, { method: 'DELETE' }),
  // Details of a furniture piece. addItemDetail returns { detailId, items }; the others return items.
  addItemDetail: (id, itemId, data) => request(`/admin/projects/${id}/items/${itemId}/details`, { method: 'POST', body: data }),
  updateItemDetail: (id, itemId, detailId, data) =>
    request(`/admin/projects/${id}/items/${itemId}/details/${detailId}`, { method: 'PUT', body: data }),
  deleteItemDetail: (id, itemId, detailId) =>
    request(`/admin/projects/${id}/items/${itemId}/details/${detailId}`, { method: 'DELETE' }),
  uploadDetailPhoto: (id, itemId, detailId, file) => {
    const form = new FormData();
    form.append('images', file);
    return request(`/admin/projects/${id}/items/${itemId}/details/${detailId}/photo`, { method: 'POST', body: form });
  },
  deleteDetailPhoto: (id, itemId, detailId) =>
    request(`/admin/projects/${id}/items/${itemId}/details/${detailId}/photo`, { method: 'DELETE' }),
  addProjectNote: (id, kind, text) => request(`/admin/projects/${id}/notes`, { method: 'POST', body: { kind, text } }),
  updateProjectNote: (id, noteId, data) => request(`/admin/projects/${id}/notes/${noteId}`, { method: 'PUT', body: data }),
  deleteProjectNote: (id, noteId) => request(`/admin/projects/${id}/notes/${noteId}`, { method: 'DELETE' }),

  // Floor plans. savePlan needs the `version` it loaded; a 409 means someone else saved in between.
  listPlans: (id) => request(`/admin/projects/${id}/plans`),
  getPlan: (id, planId) => request(`/admin/projects/${id}/plans/${planId}`),
  createPlan: (id, data) => request(`/admin/projects/${id}/plans`, { method: 'POST', body: data }),
  savePlan: (id, planId, data) => request(`/admin/projects/${id}/plans/${planId}`, { method: 'PUT', body: data }),
  renamePlan: (id, planId, name) => request(`/admin/projects/${id}/plans/${planId}`, { method: 'PATCH', body: { name } }),
  deletePlan: (id, planId) => request(`/admin/projects/${id}/plans/${planId}`, { method: 'DELETE' }),

  // Color / finish catalog
  listColors: () => request('/admin/colors'),
  createColor: (data) => request('/admin/colors', { method: 'POST', body: data }),
  updateColor: (id, data) => request(`/admin/colors/${id}`, { method: 'PUT', body: data }),
  deleteColor: (id) => request(`/admin/colors/${id}`, { method: 'DELETE' }),

  uploadImages: (id, files) => {
    const form = new FormData();
    for (const file of files) form.append('images', file);
    return request(`/admin/products/${id}/images`, { method: 'POST', body: form });
  },
  reorderImages: (id, imageIds) => request(`/admin/products/${id}/images/order`, { method: 'PUT', body: { imageIds } }),
  deleteImage: (id, imageId) => request(`/admin/products/${id}/images/${imageId}`, { method: 'DELETE' }),
};
