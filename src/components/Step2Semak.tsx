import React from 'react';
import { formatRM } from '../lib/formatters';
import type { ReconciliationStatus, ShiftLabel } from '../types/kiraan';

interface Step2SemakProps {
  qrSales: number;
  cashPhysical: number;
  openingFloat: number;
  cashSales: number;
  totalSales: number;
  expectedCash: number;
  variance: number;
  status: ReconciliationStatus;
  shiftLabel: ShiftLabel;
  dateLabel: string;
  notes: string;
  onNotesChange: (notes: string) => void;
  isConfirmed: boolean;
  isSaving: boolean;
  onConfirm: () => void;
  onStartNew: () => void;
  onBackToEdit: () => void;
  onOpenHistory: () => void;
}

export const Step2Semak: React.FC<Step2SemakProps> = ({
  qrSales,
  cashPhysical,
  openingFloat,
  cashSales,
  totalSales,
  expectedCash,
  variance,
  status,
  shiftLabel,
  dateLabel,
  notes,
  onNotesChange,
  isConfirmed,
  isSaving,
  onConfirm,
  onStartNew,
  onBackToEdit,
  onOpenHistory,
}) => {
  if (isConfirmed) {
    return (
      <section className="bg-surface-container-lowest border border-secondary/30 rounded-xl p-6 text-center space-y-5">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-secondary-container text-on-secondary-container mx-auto">
          <span className="material-symbols-outlined material-symbols-filled text-[32px]">
            check_circle
          </span>
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-[20px] leading-[28px] tracking-[-0.01em] font-semibold text-on-surface">
            Kiraan Selesai Disimpan
          </h2>
          <p className="text-[14px] leading-[20px] text-on-surface-variant tabular-nums">
            Jumlah Jualan {formatRM(totalSales)} telah direkodkan untuk {shiftLabel} ({dateLabel}).
          </p>
        </div>

        <div className="bg-surface-container-low rounded-lg p-3.5 text-left space-y-1.5 text-xs text-on-surface-variant">
          <div className="flex items-center justify-between">
            <span>Jualan QR</span>
            <span className="font-semibold text-on-surface tabular-nums">{formatRM(qrSales)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Jualan Tunai Bersih</span>
            <span className="font-semibold text-on-surface tabular-nums">{formatRM(cashSales)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Status Tunai</span>
            <span className="font-semibold text-on-surface tabular-nums">
              {status === 'matched'
                ? 'Seimbang (RM 0.00)'
                : status === 'short'
                  ? `Short ${formatRM(Math.abs(variance))}`
                  : `Lebih ${formatRM(variance)}`}
            </span>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onStartNew}
            className="w-full min-h-[48px] bg-surface-container-lowest border border-outline-variant text-on-surface rounded-lg text-[14px] leading-[20px] font-semibold hover:bg-surface-container active:scale-[0.98] transition-all duration-200 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">add_circle</span>
            <span>Mula Kiraan Baru</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="w-full min-h-[44px] text-primary hover:bg-surface-container-low rounded-lg text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 lg:hidden cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">history</span>
            <span>Lihat Sejarah Kiraan</span>
          </button>
        </div>
      </section>
    );
  }

  const statusConfig =
    status === 'short'
      ? {
          boxClass: 'bg-error-container/50 border border-error/30',
          badgeClass: 'bg-error text-on-error',
          badgeIcon: 'warning',
          badgeLabel: 'Perlu Semakan',
          textClass: 'text-on-error-container',
          headline: `Status Tunai: Short ${formatRM(Math.abs(variance))}`,
          varianceText: `Beza: ${formatRM(variance, true)}`,
        }
      : status === 'over'
        ? {
            boxClass: 'bg-tertiary-fixed/60 border border-tertiary/30',
            badgeClass: 'bg-tertiary text-on-tertiary',
            badgeIcon: 'info',
            badgeLabel: 'Lebihan Tunai',
            textClass: 'text-on-tertiary-fixed',
            headline: `Status Tunai: Lebih ${formatRM(variance)}`,
            varianceText: `Beza: ${formatRM(variance, true)}`,
          }
        : {
            boxClass: 'bg-secondary-container/40 border border-secondary/30',
            badgeClass: 'bg-secondary text-on-secondary',
            badgeIcon: 'check_circle',
            badgeLabel: 'Tepat & Seimbang',
            textClass: 'text-on-secondary-fixed',
            headline: 'Status Tunai: Seimbang RM 0.00',
            varianceText: 'Beza: RM 0.00',
          };

  return (
    <div className="space-y-6">
      {/* Separated Summary Breakdown Card */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] leading-[16px] tracking-[0.02em] font-semibold text-on-surface-variant">
            Ringkasan Jualan
          </span>
          <span className="text-[11px] leading-[14px] tracking-[0.03em] font-semibold text-primary bg-primary-fixed px-2.5 py-0.5 rounded-lg whitespace-nowrap">
            {dateLabel} • {shiftLabel}
          </span>
        </div>

        <div className="space-y-3">
          {/* QR Row */}
          <div className="flex items-center justify-between min-h-[40px]">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-primary-fixed text-on-primary-fixed-variant">
                <span className="material-symbols-outlined text-[18px]">qr_code_2</span>
              </span>
              <span className="text-[14px] leading-[20px] text-on-surface">Jumlah QR</span>
            </div>
            <span className="text-[16px] leading-[24px] font-semibold text-on-surface tabular-nums">
              {formatRM(qrSales)}
            </span>
          </div>

          {/* Cash Row */}
          <div className="flex items-center justify-between min-h-[40px]">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-[18px]">payments</span>
              </span>
              <div>
                <span className="text-[14px] leading-[20px] text-on-surface block">
                  Jumlah Tunai Jualan
                </span>
                <span className="text-[11px] text-on-surface-variant tabular-nums">
                  {formatRM(cashPhysical)} laci − {formatRM(openingFloat)} modal
                </span>
              </div>
            </div>
            <span className="text-[16px] leading-[24px] font-semibold text-on-surface tabular-nums">
              {formatRM(cashSales)}
            </span>
          </div>
        </div>

        <hr className="border-outline-variant" />

        {/* Total Row */}
        <div className="flex items-center justify-between pt-1">
          <span className="font-display text-[18px] leading-[24px] font-bold text-on-surface">
            Jumlah Jualan
          </span>
          <span className="font-display text-[24px] leading-[32px] tracking-[-0.015em] font-bold text-primary tabular-nums">
            {formatRM(totalSales)}
          </span>
        </div>
      </section>

      {/* Prominent Cash Flow Status Box */}
      <section className={`${statusConfig.boxClass} rounded-xl p-4 space-y-3`}>
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 ${statusConfig.badgeClass} px-2.5 py-1 rounded-lg text-[12px] leading-[16px] tracking-[0.02em] font-semibold`}
          >
            <span className="material-symbols-outlined material-symbols-filled text-[16px]">
              {statusConfig.badgeIcon}
            </span>
            <span>{statusConfig.badgeLabel}</span>
          </span>
          <span
            className={`text-[11px] leading-[14px] tracking-[0.03em] font-semibold ${statusConfig.textClass} tabular-nums`}
          >
            {statusConfig.varianceText}
          </span>
        </div>

        <div className="space-y-1">
          <h2 className={`font-display text-[18px] leading-[24px] font-bold ${statusConfig.textClass}`}>
            {statusConfig.headline}
          </h2>
          <p className={`text-[14px] leading-[20px] ${statusConfig.textClass} tabular-nums`}>
            Jangkaan Tunai: {formatRM(expectedCash)} • Tunai Di Tangan: {formatRM(cashSales)}
          </p>
        </div>
      </section>

      {/* Optional Operator Note */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="shift-notes" className="text-xs font-semibold text-on-surface-variant">
            Catatan Syif (Pilihan)
          </label>
          <span className="text-[11px] text-on-surface-variant tabular-nums">
            {notes.length}/300
          </span>
        </div>
        <textarea
          id="shift-notes"
          rows={2}
          maxLength={300}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="Contoh: Baki syiling RM15 digunakan untuk beli ais..."
          className="w-full rounded-lg bg-surface-container-low border border-outline-variant px-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none resize-none"
        />
      </section>

      {/* Desktop Action Buttons */}
      <div className="hidden lg:flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={onBackToEdit}
          className="min-h-[52px] px-4 rounded-lg border border-outline-variant bg-surface-container-lowest text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors cursor-pointer"
        >
          Ubah Kiraan
        </button>
        <button
          type="button"
          disabled={isSaving}
          onClick={onConfirm}
          className="flex-1 min-h-[52px] bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary rounded-lg text-[14px] leading-[20px] font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-200 cursor-pointer"
        >
          <span>{isSaving ? 'Menyimpan...' : 'Sahkan & Tutup Kiraan'}</span>
          <span className="material-symbols-outlined text-[20px]">check</span>
        </button>
      </div>
    </div>
  );
};
