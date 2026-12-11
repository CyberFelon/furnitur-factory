import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import ClientLayout from './layouts/ClientLayout.jsx';
import HomePage from './pages/HomePage.jsx';
import CategoriesPage from './pages/CategoriesPage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// Admin code (incl. the floor planner) is a separate chunk, loaded only under /admin.
const AdminApp = lazy(() => import('./AdminApp.jsx'));

export default function App() {
  return (
    <Routes>
      {/* Public client site */}
      <Route element={<ClientLayout />}>
        <Route index element={<HomePage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="catalog/:slug" element={<ProductPage />} />
        <Route path="contact" element={<ContactPage />} />
        {/* Future: orders, design consultation, etc. */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route path="admin/*" element={<Suspense fallback={null}><AdminApp /></Suspense>} />
    </Routes>
  );
}
