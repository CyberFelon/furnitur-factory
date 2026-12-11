import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import LanguageSwitcher from '../../components/LanguageSwitcher.jsx';

export default function AdminLoginPage() {
  const { t } = useTranslation();
  const { admin, checking, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const target = location.state?.from || '/admin';
  if (!checking && admin) return <Navigate to={target} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await login(form.email, form.password);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="admin-login">
      <form className="form admin-login-card" onSubmit={handleSubmit}>
        <div className="admin-login-top">
          <h1>{t('admin.login.title')}</h1>
          <LanguageSwitcher />
        </div>
        <label>{t('admin.login.email')}
          <input type="email" name="email" autoComplete="username" value={form.email} onChange={handleChange} required autoFocus />
        </label>
        <label>{t('admin.login.password')}
          <input type="password" name="password" autoComplete="current-password" value={form.password} onChange={handleChange} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn" disabled={submitting}>{submitting ? t('admin.login.submitting') : t('admin.login.submit')}</button>
        <Link to="/" className="muted">{t('admin.backToSite')}</Link>
      </form>
    </div>
  );
}
