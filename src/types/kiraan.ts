export type ShiftLabel = 'Syif Pagi' | 'Syif Petang' | 'Syif Malam';

export type ReconciliationStatus = 'matched' | 'short' | 'over';

export interface ShiftClosingInput {
  shiftLabel: ShiftLabel;
  dateLabel: string;
  qrSales: number;
  cashPhysical: number;
  openingFloat: number;
  expectedCash: number;
  notes?: string;
}

export interface ShiftClosingRecord {
  id: string;
  shiftLabel: ShiftLabel;
  dateLabel: string;
  qrSales: number;
  cashPhysical: number;
  openingFloat: number;
  cashSales: number;
  totalSales: number;
  expectedCash: number;
  variance: number;
  status: ReconciliationStatus;
  notes?: string;
  createdAtMs: number;
}

export interface StallSettings {
  stallName: string;
  defaultOpeningFloat: number;
  defaultShift: ShiftLabel;
}
