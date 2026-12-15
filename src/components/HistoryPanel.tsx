import React from 'react';
import { formatRelativeTimeMs, formatRM } from '../lib/formatters';
import type { ShiftClosingRecord } from '../types/kiraan';

interface HistoryPanelProps {
  records: ShiftClosingRecord[];
  stallName: string;
  onDeleteRecord: (id: string) => void;
  onOpenSettings: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  records,
  stallName,
  onDeleteRecord,
  onOpenSettings,
}) => {
  const totalRecordedSales = records.reduce((sum, rec) => sum + rec.totalSales, 0);
  const totalQr = records.reduce((sum, rec) => sum + rec.qrSales, 0);
  const totalCash = records.reduce((sum, rec) => sum + rec.cashSales, 0);

  return (
    <div className="space-y-4">
      {/* Stall Profile Card */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
              <span className="material-symbols-outlined text-[16px]">storefront</span>
              <span className="truncate">{stallName}</span>
            </div>
            <p className="text-xs text-on-surface-variant mt-1">
              Rekod kiraan disimpan terus di pelayar peranti ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Tetapan Gerai"
            className="min-h-[36px] px-2.5 rounded-lg border border-outline-variant text-xs font-semibold text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tetapan
          </button>
        </div>
      </section>

      {/* Ledger Summary KPI */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-on-surface">
            Ringkasan Rekod Tersimpan
          </h3>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {records.length} syif
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="bg-surface-container-low rounded-lg p-2.5">
            <span className="text-[11px] text-on-surface-variant block">Jumlah</span>
            <span className="font-display text-sm font-bold text-primary tabular-nums">
              {formatRM(totalRecordedSales)}
            </span>
          </div>
          <div className="bg-surface-container-low rounded-lg p-2.5">
            <span className="text-[11px] text-on-surface-variant block">QR</span>
            <span className="font-display text-sm font-bold text-on-surface tabular-nums">
              {formatRM(totalQr)}
            </span>
          </div>
          <div className="bg-surface-container-low rounded-lg p-2.5">
            <span className="text-[11px] text-on-surface-variant block">Tunai</span>
            <span className="font-display text-sm font-bold text-on-surface tabular-nums">
              {formatRM(totalCash)}
            </span>
          </div>
        </div>
      </section>

      {/* Shift Records List */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
        <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-on-surface">Sejarah Kiraan</h3>
          <span className="text-[11px] text-on-surface-variant">Terkini dahulu</span>
        </div>

        {records.length === 0 ? (
          <div className="p-6 text-center space-y-2">
            <span className="material-symbols-outlined text-[28px] text-outline">
              receipt_long
            </span>
            <p className="text-sm font-medium text-on-surface">Belum ada rekod ditutup</p>
            <p className="text-xs text-on-surface-variant">
              Sahkan kiraan pertama anda untuk melihat sejarah jualan harian di sini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/60 max-h-[420px] overflow-y-auto">
            {records.map((rec) => {
              const statusText =
                rec.status === 'matched'
                  ? 'Seimbang'
                  : rec.status === 'short'
                    ? `Short ${formatRM(Math.abs(rec.variance))}`
                    : `Lebih ${formatRM(rec.variance)}`;
              const statusColor =
                rec.status === 'matched'
                  ? 'text-secondary'
                  : rec.status === 'short'
                    ? 'text-error'
                    : 'text-tertiary';

              return (
                <li key={rec.id} className="p-4 hover:bg-surface-container-low/50 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
                        <span>{rec.shiftLabel}</span>
                        <span aria-hidden="true" className="text-outline">·</span>
                        <span className="text-on-surface-variant font-normal truncate">
                          {rec.dateLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-on-surface-variant tabular-nums">
                        QR {formatRM(rec.qrSales)} · Tunai {formatRM(rec.cashSales)}
                      </div>
                      {rec.notes && (
                        <p className="text-xs text-on-surface-variant italic pt-0.5 break-words">
                          “{rec.notes}”
                        </p>
                      )}
                      <div className="text-[11px] text-outline tabular-nums pt-0.5">
                        {formatRelativeTimeMs(rec.createdAtMs)}
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div className="font-display text-sm font-bold text-primary tabular-nums">
                        {formatRM(rec.totalSales)}
                      </div>
                      <div className={`text-[11px] font-semibold ${statusColor} tabular-nums`}>
                        {statusText}
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteRecord(rec.id)}
                        aria-label={`Padam rekod ${rec.shiftLabel} ${rec.dateLabel}`}
                        className="text-[11px] text-outline hover:text-error transition-colors cursor-pointer"
                      >
                        Padam
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};
