import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  formatDateInputValue,
  formatRelativeTimeMs,
  formatRM,
  groupRecordsByDate,
  parseDateInputToMalayLabel,
  parseMalayDateToKey,
} from '../lib/formatters';
import type { ShiftClosingRecord } from '../types/kiraan';

interface HistoryPanelProps {
  records: ShiftClosingRecord[];
  stallName: string;
  user: User | null;
  authReady: boolean;
  isAuthLoading: boolean;
  isSyncingLocal: boolean;
  localPendingCount: number;
  onSignIn: () => void;
  onSignOut: () => void;
  onImportLocal: () => void;
  onDeleteRecord: (id: string) => void;
  onOpenSettings: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  records,
  stallName,
  user,
  authReady,
  isAuthLoading,
  isSyncingLocal,
  localPendingCount,
  onSignIn,
  onSignOut,
  onImportLocal,
  onDeleteRecord,
  onOpenSettings,
}) => {
  const [viewMode, setViewMode] = useState<'daily' | 'shifts'>('daily');
  const [filterDateIso, setFilterDateIso] = useState<string>('');

  const todayIso = formatDateInputValue(new Date());

  const filteredRecords = useMemo(() => {
    if (!filterDateIso) return records;
    return records.filter((rec) => parseMalayDateToKey(rec.dateLabel) === filterDateIso);
  }, [records, filterDateIso]);

  const dailyGroups = useMemo(() => groupRecordsByDate(filteredRecords), [filteredRecords]);

  const totalRecordedSales = filteredRecords.reduce((sum, rec) => sum + rec.totalSales, 0);
  const totalQr = filteredRecords.reduce((sum, rec) => sum + rec.qrSales, 0);
  const totalCash = filteredRecords.reduce((sum, rec) => sum + rec.cashSales, 0);

  return (
    <div className="space-y-4">
      {/* Stall Profile & Cloud Sync Card */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
              <span className="material-symbols-outlined text-[16px]">storefront</span>
              <span className="truncate">{stallName}</span>
            </div>
            <p className="text-xs text-on-surface-variant mt-1">
              {user
                ? `Disegerak ke awan sebagai ${user.displayName || user.email || 'Akaun Google'}.`
                : 'Rekod disimpan di peranti ini. Log masuk Google untuk segerak ke awan.'}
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

        <div className="pt-2.5 border-t border-outline-variant/60 flex items-center justify-between gap-2">
          {!authReady ? (
            <span className="text-xs text-on-surface-variant">Menyemak sesi akaun...</span>
          ) : user ? (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                  <span className="material-symbols-outlined text-[14px]">cloud_done</span>
                </span>
                <span className="text-xs font-medium text-on-surface truncate">
                  {user.email || user.displayName}
                </span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                disabled={isAuthLoading}
                className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-error hover:bg-surface-container transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                Log Keluar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={isAuthLoading}
              className="w-full min-h-[40px] px-3 rounded-lg bg-surface-container-low hover:bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <span className="material-symbols-outlined text-[18px] text-primary">
                cloud_sync
              </span>
              <span>{isAuthLoading ? 'Membuka Google...' : 'Log Masuk Google (Segerak Awan)'}</span>
            </button>
          )}
        </div>

        {user && localPendingCount > 0 && (
          <div className="bg-primary-fixed/50 border border-primary/20 rounded-lg p-3 flex items-center justify-between gap-3">
            <p className="text-xs text-on-primary-fixed leading-snug">
              Ada {localPendingCount} rekod tempatan pada peranti ini.
            </p>
            <button
              type="button"
              onClick={onImportLocal}
              disabled={isSyncingLocal}
              className="min-h-[34px] px-3 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {isSyncingLocal ? 'Memuat naik...' : 'Muat Naik'}
            </button>
          </div>
        )}
      </section>

      {/* Ledger Summary KPI */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-on-surface">
            {filterDateIso
              ? `Ringkasan ${parseDateInputToMalayLabel(filterDateIso)}`
              : 'Ringkasan Rekod Tersimpan'}
          </h3>
          <span className="text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
            {dailyGroups.length} hari · {filteredRecords.length} syif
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

      {/* Daily & Shift Records List */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant overflow-hidden">
        <div className="px-4 py-3 border-b border-outline-variant space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-on-surface">Sejarah Kiraan</h3>
            <div
              className="inline-flex rounded-lg bg-surface-container-low p-0.5 border border-outline-variant/60"
              role="tablist"
              aria-label="Mod paparan sejarah"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'daily'}
                onClick={() => setViewMode('daily')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  viewMode === 'daily'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Ikut Tarikh
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'shifts'}
                onClick={() => setViewMode('shifts')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                  viewMode === 'shifts'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                Semua Syif
              </button>
            </div>
          </div>

          {/* Date Filter Bar */}
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="history-date-filter"
              className="text-[11px] font-medium text-on-surface-variant whitespace-nowrap"
            >
              Tapis tarikh:
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="history-date-filter"
                type="date"
                aria-label="Tapis sejarah mengikut tarikh"
                value={filterDateIso}
                onChange={(e) => setFilterDateIso(e.target.value)}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-2 py-1 text-xs font-medium text-on-surface focus:border-primary focus:outline-none min-h-[30px]"
              />
              {filterDateIso && (
                <button
                  type="button"
                  onClick={() => setFilterDateIso('')}
                  className="px-2 py-1 min-h-[30px] rounded-lg border border-outline-variant text-[11px] font-semibold text-on-surface-variant hover:bg-surface-container cursor-pointer"
                >
                  Semua
                </button>
              )}
            </div>
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="p-6 text-center space-y-2">
            <span className="material-symbols-outlined text-[28px] text-outline">
              receipt_long
            </span>
            <p className="text-sm font-medium text-on-surface">
              {filterDateIso
                ? `Tiada rekod untuk ${parseDateInputToMalayLabel(filterDateIso)}`
                : 'Belum ada rekod ditutup'}
            </p>
            <p className="text-xs text-on-surface-variant">
              {filterDateIso
                ? 'Pilih tarikh lain atau tekan Semua untuk melihat semua rekod.'
                : 'Sahkan kiraan pertama anda untuk melihat sejarah jualan harian di sini.'}
            </p>
          </div>
        ) : viewMode === 'daily' ? (
          <div className="divide-y divide-outline-variant/80 max-h-[460px] overflow-y-auto">
            {dailyGroups.map((group) => {
              const isTodayGroup = group.dateKey === todayIso;
              const dayStatusText =
                group.status === 'matched'
                  ? 'Seimbang'
                  : group.status === 'short'
                    ? `Short ${formatRM(Math.abs(group.variance))}`
                    : `Lebih ${formatRM(group.variance)}`;
              const dayStatusColor =
                group.status === 'matched'
                  ? 'text-secondary'
                  : group.status === 'short'
                    ? 'text-error'
                    : 'text-tertiary';

              return (
                <div key={group.dateKey} className="bg-surface-container-lowest">
                  {/* Daily Summary Header */}
                  <div className="px-4 py-3 bg-surface-container-low/80 border-b border-outline-variant/50 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs font-bold text-on-surface">
                          {group.dateLabel}
                        </span>
                        {isTodayGroup && (
                          <span className="px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed-variant text-[10px] font-semibold">
                            Hari Ini
                          </span>
                        )}
                        <span className="text-[11px] text-on-surface-variant tabular-nums">
                          · {group.records.length} syif
                        </span>
                      </div>
                      <div className="text-[11px] text-on-surface-variant tabular-nums">
                        QR {formatRM(group.qrSales)} · Tunai {formatRM(group.cashSales)}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-display text-sm font-bold text-primary tabular-nums">
                        {formatRM(group.totalSales)}
                      </div>
                      <div className={`text-[11px] font-semibold ${dayStatusColor} tabular-nums`}>
                        {dayStatusText}
                      </div>
                    </div>
                  </div>

                  {/* Individual Shifts for This Date */}
                  <ul className="divide-y divide-outline-variant/40">
                    {group.records.map((rec) => {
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
                        <li
                          key={rec.id}
                          className="px-4 py-3 hover:bg-surface-container-low/40 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 space-y-0.5">
                              <div className="text-xs font-semibold text-on-surface">
                                {rec.shiftLabel}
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
                              <div className="font-display text-xs font-bold text-on-surface tabular-nums">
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
                </div>
              );
            })}
          </div>
        ) : (
          <ul className="divide-y divide-outline-variant/60 max-h-[420px] overflow-y-auto">
            {filteredRecords.map((rec) => {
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
