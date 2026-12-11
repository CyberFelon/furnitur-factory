import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { adminApi } from '../api/admin.js';

const AuthContext = createContext(null);

// Knows whether an admin is signed in. The session itself is an httpOnly cookie the browser sends automatically.
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    adminApi.me()
      .then(setAdmin)
      .catch(() => setAdmin(null))
      .finally(() => setChecking(false));
  }, []);

  const login = useCallback(async (email, password) => setAdmin(await adminApi.login(email, password)), []);
  const logout = useCallback(async () => {
    await adminApi.logout().catch(() => {});
    setAdmin(null);
  }, []);

  return <AuthContext.Provider value={{ admin, checking, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Wrap admin pages: sends signed-out visitors to the login page and back here afterwards.
export function RequireAdmin({ children }) {
  const { t } = useTranslation();
  const { admin, checking } = useAuth();
  const location = useLocation();

  if (checking) return <p className="admin-loading">{t('common.loading')}</p>;
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return children;
}
