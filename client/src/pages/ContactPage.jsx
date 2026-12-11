import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';

export default function ContactPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const product = searchParams.get('product');
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [status, setStatus] = useState({ type: null, text: '' });
  const [submitting, setSubmitting] = useState(false);

  // Coming from "Request a quote": prefill the message with the product's name in the current language.
  useEffect(() => {
    if (!product) return;
    let ignore = false;
    api.getProduct(product)
      .then((p) => {
        if (ignore) return;
        setForm((f) => (f.message ? f : { ...f, message: t('contact.interestedIn', { product: p.name }) }));
      })
      .catch(() => {});
    return () => { ignore = true; };
  }, [product, t]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus({ type: null, text: '' });
    try {
      const res = await api.createInquiry(form);
      setStatus({ type: 'success', text: res.message });
      setForm({ name: '', email: '', phone: '', message: '' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="contact">
      <h1>{t('contact.title')}</h1>
      <p className="muted">{t('contact.intro')}</p>
      <form onSubmit={handleSubmit} className="form">
        <label>{t('contact.name')} *<input name="name" value={form.name} onChange={handleChange} required /></label>
        <label>{t('contact.email')} *<input type="email" name="email" value={form.email} onChange={handleChange} required /></label>
        <label>{t('contact.phone')}<input name="phone" value={form.phone} onChange={handleChange} /></label>
        <label>{t('contact.message')} *<textarea name="message" rows={5} value={form.message} onChange={handleChange} required /></label>
        <button className="btn" disabled={submitting}>{submitting ? t('contact.sending') : t('contact.send')}</button>
        {status.text && <p className={status.type}>{status.text}</p>}
      </form>
    </section>
  );
}
