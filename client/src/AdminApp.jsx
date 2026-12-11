import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import AdminLayout from './layouts/AdminLayout.jsx';
import { AuthProvider, RequireAdmin } from './context/AuthContext.jsx';
import AdminLoginPage from './pages/admin/AdminLoginPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import AdminProductsPage from './pages/admin/AdminProductsPage.jsx';
import AdminProductEditPage from './pages/admin/AdminProductEditPage.jsx';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage.jsx';
import AdminExchangeRatesPage from './pages/admin/AdminExchangeRatesPage.jsx';
import AdminProjectsPage from './pages/admin/AdminProjectsPage.jsx';
import AdminProjectPage from './pages/admin/AdminProjectPage.jsx';
import AdminColorsPage from './pages/admin/AdminColorsPage.jsx';

// The floor-plan workspace is the heaviest admin screen, so it gets its own chunk.
const FloorPlanEditorPage = lazy(() => import('./pages/admin/FloorPlanEditorPage.jsx'));

function Loading() {
  const { t } = useTranslation();
  return <p className="admin-loading">{t('common.loading')}</p>;
}

// Admin panel (loaded only when someone opens /admin, so public visitors never download it).
// Everything except the login page requires a signed-in admin.
export default function AdminApp() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<AdminLoginPage />} />
        {/* Full-screen floor plan workspace (no sidebar) */}
        <Route
          path="projects/:id/plans/:planId"
          element={<RequireAdmin><Suspense fallback={<Loading />}><FloorPlanEditorPage /></Suspense></RequireAdmin>}
        />
        <Route element={<RequireAdmin><AdminLayout /></RequireAdmin>}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          {/* Separate keys so saving a new product (new -> :id) starts a fresh editor */}
          <Route path="products/new" element={<AdminProductEditPage key="new" />} />
          <Route path="products/:id" element={<AdminProductEditPage key="edit" />} />
          <Route path="rooms" element={<AdminCategoriesPage key="rooms" kind="rooms" />} />
          <Route path="types" element={<AdminCategoriesPage key="types" kind="types" />} />
          <Route path="exchange-rates" element={<AdminExchangeRatesPage />} />
          <Route path="projects" element={<AdminProjectsPage />} />
          <Route path="projects/new" element={<AdminProjectPage key="new" />} />
          <Route path="projects/:id" element={<AdminProjectPage key="edit" />} />
          <Route path="colors" element={<AdminColorsPage />} />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
