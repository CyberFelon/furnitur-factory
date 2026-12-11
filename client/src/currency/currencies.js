import { useSyncExternalStore } from 'react';

// Currencies visitors can pick. Keep in sync with SUPPORTED_CURRENCIES in server/src/currency.js.
// Prices are never converted in the browser: the API returns the admin-set price for the chosen currency.
export const CURRENCIES = [
  { code: 'USD', symbol: '$' },
  { code: 'AMD', symbol: '֏' },
  { code: 'EUR', symbol: '€' },
];
export const DEFAULT_CURRENCY = 'USD';

const STORAGE_KEY = 'currency';
const listeners = new Set();

function readStored() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return CURRENCIES.some((c) => c.code === value) ? value : DEFAULT_CURRENCY;
  } catch {
    return DEFAULT_CURRENCY;
  }
}

let current = readStored();

export const getCurrency = () => current;

export function setCurrency(code) {
  if (code === current || !CURRENCIES.some((c) => c.code === code)) return;
  current = code;
  try { localStorage.setItem(STORAGE_KEY, code); } catch { /* private mode: keep it for this visit only */ }
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The visitor's chosen currency; components re-render (and refetch prices) when it changes.
export function useCurrency() {
  return useSyncExternalStore(subscribe, getCurrency);
}
