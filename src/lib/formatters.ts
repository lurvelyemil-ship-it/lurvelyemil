import type { ReconciliationStatus } from '../types/kiraan';

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 100) / 100;
}

export function parseCurrencyInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const parts = cleaned.split('.');
  const normalized = parts.length > 2 ? `${parts[0]}.${parts.slice(1).join('')}` : cleaned;
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? roundMoney(Math.max(0, parsed)) : 0;
}

export function sanitizeDecimalDraft(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const firstDot = cleaned.indexOf('.');
  if (firstDot === -1) {
    return cleaned.slice(0, 7);
  }
  const intPart = cleaned.slice(0, firstDot).slice(0, 7);
  const decPart = cleaned.slice(firstDot + 1).replace(/\./g, '').slice(0, 2);
  return `${intPart}.${decPart}`;
}

export function formatRM(value: number, showSign = false): string {
  const rounded = roundMoney(value);
  const abs = Math.abs(rounded).toFixed(2);
  if (showSign) {
    if (rounded < -0.005) return `-RM ${abs}`;
    if (rounded > 0.005) return `+RM ${abs}`;
  }
  return `RM ${rounded < 0 ? `-${abs}` : abs}`;
}

export function computeClosingSummary(params: {
  qrSales: number;
  cashPhysical: number;
  openingFloat: number;
  expectedCash: number;
}): {
  cashSales: number;
  totalSales: number;
  variance: number;
  status: ReconciliationStatus;
} {
  const cashSales = roundMoney(params.cashPhysical - params.openingFloat);
  const totalSales = roundMoney(params.qrSales + cashSales);
  const variance = roundMoney(cashSales - params.expectedCash);

  let status: ReconciliationStatus = 'matched';
  if (variance < -0.005) {
    status = 'short';
  } else if (variance > 0.005) {
    status = 'over';
  }

  return {
    cashSales,
    totalSales,
    variance,
    status,
  };
}

const MALAY_MONTHS = [
  'Jan',
  'Feb',
  'Mac',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Ogo',
  'Sep',
  'Okt',
  'Nov',
  'Dis',
];

export function formatMalayDate(date: Date): string {
  const day = date.getDate();
  const month = MALAY_MONTHS[date.getMonth()] ?? 'Dis';
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatRelativeTimeMs(timestampMs: number): string {
  const d = new Date(timestampMs);
  const hours = d.getHours().toString().padStart(2, '0');
  const mins = d.getMinutes().toString().padStart(2, '0');
  return `${formatMalayDate(d)}, ${hours}:${mins}`;
}
