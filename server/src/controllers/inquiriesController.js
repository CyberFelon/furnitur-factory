import * as inquiryModel from '../models/inquiryModel.js';
import { t } from '../i18n/index.js';

export async function createInquiry(req, res) {
  const { name, email, phone, message } = req.body ?? {};

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return res.status(400).json({ error: t(req.locale, 'inquiry.required') });
  }

  const id = await inquiryModel.createInquiry({
    name: name.trim(),
    email: email.trim(),
    phone: phone?.trim() || null,
    message: message.trim(),
    locale: req.locale,
  });

  res.status(201).json({ id, message: t(req.locale, 'inquiry.thanks') });
}
