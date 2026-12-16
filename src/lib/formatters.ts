import type { ReconciliationStatus, ShiftClosingRecord } from '../types/kiraan';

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

export function formatDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateInputToMalayLabel(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return formatMalayDate(new Date());
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = MALAY_MONTHS[monthIdx];
  if (!monthName || day < 1 || day > 31) {
    return formatMalayDate(new Date());
  }
  return `${day} ${monthName} ${year}`;
}

export function parseMalayDateToKey(dateLabel: string): string {
  const parts = dateLabel.trim().split(/\s+/);
  if (parts.length === 3) {
    const dayNum = Number.parseInt(parts[0], 10);
    const monthIdx = MALAY_MONTHS.findIndex(
      (m) => m.toLowerCase() === parts[1].toLowerCase(),
    );
    const yearNum = Number.parseInt(parts[2], 10);
    if (Number.isFinite(dayNum) && monthIdx >= 0 && Number.isFinite(yearNum)) {
      return `${String(yearNum).padStart(4, '0')}-${String(monthIdx + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    }
  }
  return dateLabel;
}

export interface DailySummaryGroup {
  dateKey: string;
  dateLabel: string;
  totalSales: number;
  qrSales: number;
  cashSales: number;
  variance: number;
  status: ReconciliationStatus;
  records: ShiftClosingRecord[];
}

export function groupRecordsByDate(records: ShiftClosingRecord[]): DailySummaryGroup[] {
  const map = new Map<string, { dateLabel: string; records: ShiftClosingRecord[] }>();

  for (const rec of records) {
    const key = parseMalayDateToKey(rec.dateLabel);
    const existing = map.get(key);
    if (existing) {
      existing.records.push(rec);
    } else {
      map.set(key, {
        dateLabel: rec.dateLabel,
        records: [rec],
      });
    }
  }

  const groups: DailySummaryGroup[] = [];
  for (const [dateKey, entry] of map.entries()) {
    const sortedRecords = [...entry.records].sort((a, b) => b.createdAtMs - a.createdAtMs);
    const totalSales = roundMoney(
      sortedRecords.reduce((sum, r) => sum + r.totalSales, 0),
    );
    const qrSales = roundMoney(sortedRecords.reduce((sum, r) => sum + r.qrSales, 0));
    const cashSales = roundMoney(sortedRecords.reduce((sum, r) => sum + r.cashSales, 0));
    const variance = roundMoney(sortedRecords.reduce((sum, r) => sum + r.variance, 0));
    const status: ReconciliationStatus =
      variance < -0.005 ? 'short' : variance > 0.005 ? 'over' : 'matched';

    groups.push({
      dateKey,
      dateLabel: entry.dateLabel,
      totalSales,
      qrSales,
      cashSales,
      variance,
      status,
      records: sortedRecords,
    });
  }

  groups.sort((a, b) => {
    if (a.dateKey !== b.dateKey) {
      return b.dateKey.localeCompare(a.dateKey);
    }
    return (b.records[0]?.createdAtMs ?? 0) - (a.records[0]?.createdAtMs ?? 0);
  });

  return groups;
}

export function formatRelativeTimeMs(timestampMs: number): string {
  const d = new Date(timestampMs);
  const hours = d.getHours().toString().padStart(2, '0');
  const mins = d.getMinutes().toString().padStart(2, '0');
  return `${formatMalayDate(d)}, ${hours}:${mins}`;
}
