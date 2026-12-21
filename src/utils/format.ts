import { CURRENCY_CONFIG, CurrencyCode } from '../types';

export function formatCurrency(amount: number, currency: CurrencyCode, compact = false): string {
  const cfg = CURRENCY_CONFIG[currency];
  if (compact) {
    if (currency === 'INR') {
      if (amount >= 10000000) return `₹${(amount / 10000000).toFixed(2).replace(/\.00$/, '')}Cr`;
      if (amount >= 100000) return `₹${(amount / 100000).toFixed(1).replace(/\.0$/, '')}L`;
      if (amount >= 1000) return `₹${(amount / 1000).toFixed(1).replace(/\.0$/, '')}K`;
      return `₹${Math.round(amount)}`;
    }
    if (amount >= 1000000) return `${cfg.symbol}${(amount / 1000000).toFixed(2).replace(/\.00$/, '')}M`;
    if (amount >= 1000) return `${cfg.symbol}${(amount / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    return `${cfg.symbol}${Math.round(amount)}`;
  }

  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${cfg.symbol}${Math.round(amount).toLocaleString()}`;
  }
}

export function formatNumber(value: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCY_CONFIG[currency];
  return new Intl.NumberFormat(cfg.locale).format(value);
}

export function formatDateShort(dateStr?: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short' });
}

export function formatMonthYear(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function sanitizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function sanitizePhoneForTel(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}
