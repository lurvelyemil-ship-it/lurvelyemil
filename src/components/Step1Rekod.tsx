import React, { useState } from 'react';
import {
  formatDateInputValue,
  formatRM,
  parseCurrencyInput,
  roundMoney,
  sanitizeDecimalDraft,
} from '../lib/formatters';
import type { ShiftLabel } from '../types/kiraan';

interface Step1RekodProps {
  qrDraft: string;
  cashDraft: string;
  openingFloatDraft: string;
  expectedCashDraft: string;
  shiftLabel: ShiftLabel;
  dateLabel: string;
  selectedDateIso: string;
  onQrChange: (val: string) => void;
  onCashChange: (val: string) => void;
  onOpeningFloatChange: (val: string) => void;
  onExpectedCashChange: (val: string) => void;
  onShiftChange: (shift: ShiftLabel) => void;
  onDateIsoChange: (isoDate: string) => void;
  onContinue: () => void;
}

const DENOMINATIONS = [
  { label: 'RM 100', value: 100 },
  { label: 'RM 50', value: 50 },
  { label: 'RM 20', value: 20 },
  { label: 'RM 10', value: 10 },
  { label: 'RM 5', value: 5 },
  { label: 'RM 1', value: 1 },
  { label: 'Syiling (RM)', value: 0.1 },
] as const;

export const Step1Rekod: React.FC<Step1RekodProps> = ({
  qrDraft,
  cashDraft,
  openingFloatDraft,
  expectedCashDraft,
  shiftLabel,
  dateLabel,
  selectedDateIso,
  onQrChange,
  onCashChange,
  onOpeningFloatChange,
  onExpectedCashChange,
  onShiftChange,
  onDateIsoChange,
  onContinue,
}) => {
  const [showAdvancedDrawerConfig, setShowAdvancedDrawerConfig] = useState(false);
  const [showDenominationHelper, setShowDenominationHelper] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({
    'RM 100': 0,
    'RM 50': 0,
    'RM 20': 0,
    'RM 10': 0,
    'RM 5': 0,
    'RM 1': 0,
    'Syiling (RM)': 0,
  });

  const todayIso = formatDateInputValue(new Date());
  const isToday = selectedDateIso === todayIso;
  const openingFloatVal = parseCurrencyInput(openingFloatDraft);
  const expectedCashVal = parseCurrencyInput(expectedCashDraft);

  const denominationTotal = DENOMINATIONS.reduce((sum, item) => {
    const qty = counts[item.label] ?? 0;
    if (item.label === 'Syiling (RM)') {
      return roundMoney(sum + qty);
    }
    return roundMoney(sum + qty * item.value);
  }, 0);

  const applyDenominationTotal = () => {
    onCashChange(denominationTotal.toFixed(2));
    setShowDenominationHelper(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onContinue();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Section Title */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-[20px] leading-[28px] tracking-[-0.01em] font-semibold text-on-surface">
          Rekod QR &amp; Tunai
        </h2>
        <span className="text-[12px] leading-[16px] tracking-[0.02em] font-semibold text-primary whitespace-nowrap">
          Kiraan Akhir
        </span>
      </div>

      {/* Shift & Date Quick Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-surface-container-low rounded-xl px-3.5 py-2.5 border border-outline-variant/60">
        <div className="flex items-center gap-2 min-w-0">
          <label
            htmlFor="kiraan-date-input"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant shrink-0"
          >
            <span className="material-symbols-outlined text-[16px] text-primary">
              calendar_today
            </span>
            <span className="sr-only">Tarikh Kiraan</span>
          </label>
          <input
            id="kiraan-date-input"
            type="date"
            aria-label="Pilih tarikh kiraan"
            value={selectedDateIso}
            onChange={(e) => {
              if (e.target.value) {
                onDateIsoChange(e.target.value);
              }
            }}
            className="bg-surface-container-lowest border border-outline-variant rounded-lg px-2 py-1 text-xs font-semibold text-on-surface focus:border-primary focus:outline-none min-h-[32px]"
          />
          <span className="text-xs font-medium text-on-surface-variant truncate hidden sm:inline">
            {dateLabel}
          </span>
          {!isToday && (
            <button
              type="button"
              onClick={() => onDateIsoChange(todayIso)}
              className="text-[11px] font-semibold text-primary hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Hari Ini
            </button>
          )}
        </div>
        <div className="flex items-center gap-1 self-start sm:self-auto" role="group" aria-label="Pilih Syif">
          {(['Syif Pagi', 'Syif Petang', 'Syif Malam'] as ShiftLabel[]).map((shift) => {
            const active = shiftLabel === shift;
            return (
              <button
                key={shift}
                type="button"
                onClick={() => onShiftChange(shift)}
                className={`px-2.5 py-1.5 min-h-[32px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {shift.replace('Syif ', '')}
              </button>
            );
          })}
        </div>
      </div>

      {/* Card 1: Jualan QR */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <label
            className="text-[16px] leading-[24px] font-semibold text-on-surface"
            htmlFor="qr-input"
          >
            Jualan QR
          </label>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-[12px] leading-[16px] tracking-[0.02em] font-semibold whitespace-nowrap shrink-0">
            <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
            Digital / QR
          </span>
        </div>

        <div className="relative flex items-center bg-surface-container-low rounded-lg border border-outline-variant focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all min-h-[64px] px-4">
          <span className="font-display text-[18px] leading-[24px] font-semibold text-on-surface-variant select-none mr-2">
            RM
          </span>
          <input
            aria-label="Jumlah Jualan QR dalam RM"
            className="w-full bg-transparent border-0 p-0 text-right font-display text-[32px] leading-[40px] tracking-[-0.02em] font-bold text-on-surface tabular-nums focus:ring-0 focus:outline-none"
            id="qr-input"
            inputMode="decimal"
            type="text"
            placeholder="0.00"
            value={qrDraft}
            onChange={(e) => onQrChange(sanitizeDecimalDraft(e.target.value))}
            onBlur={() => {
              const parsed = parseCurrencyInput(qrDraft);
              onQrChange(parsed.toFixed(2));
            }}
          />
        </div>

        <p className="text-[14px] leading-[20px] text-on-surface-variant">
          Semak jumlah masuk pada aplikasi DuitNow QR / e-Wallet anda.
        </p>
      </section>

      {/* Card 2: Tunai Fizikal */}
      <section className="bg-surface-container-lowest rounded-xl border border-outline-variant p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <label
            className="text-[16px] leading-[24px] font-semibold text-on-surface"
            htmlFor="cash-input"
          >
            Tunai Fizikal
          </label>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[12px] leading-[16px] tracking-[0.02em] font-semibold whitespace-nowrap shrink-0">
            <span className="material-symbols-outlined text-[16px]">payments</span>
            Laci Tunai
          </span>
        </div>

        <div className="relative flex items-center bg-surface-container-low rounded-lg border border-outline-variant focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all min-h-[64px] px-4">
          <span className="font-display text-[18px] leading-[24px] font-semibold text-on-surface-variant select-none mr-2">
            RM
          </span>
          <input
            aria-label="Jumlah Tunai Fizikal dalam RM"
            className="w-full bg-transparent border-0 p-0 text-right font-display text-[32px] leading-[40px] tracking-[-0.02em] font-bold text-on-surface tabular-nums focus:ring-0 focus:outline-none"
            id="cash-input"
            inputMode="decimal"
            type="text"
            placeholder="0.00"
            value={cashDraft}
            onChange={(e) => onCashChange(sanitizeDecimalDraft(e.target.value))}
            onBlur={() => {
              const parsed = parseCurrencyInput(cashDraft);
              onCashChange(parsed.toFixed(2));
            }}
          />
        </div>

        {/* Modal Awal Note / Editable Row */}
        <div className="flex flex-col gap-2.5 bg-surface-container-low rounded-lg px-3.5 py-3 border border-outline-variant/60">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-on-surface-variant">
              <span className="material-symbols-outlined text-[18px]">savings</span>
              <span className="text-[14px] leading-[20px]">Modal Awal</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[16px] leading-[24px] font-semibold text-on-surface tabular-nums">
                {formatRM(openingFloatVal)}
              </span>
              <button
                type="button"
                onClick={() => setShowAdvancedDrawerConfig((prev) => !prev)}
                className="text-xs font-semibold text-primary hover:text-primary-container px-2 py-1 rounded-md hover:bg-surface-container transition-colors cursor-pointer"
              >
                {showAdvancedDrawerConfig ? 'Tutup' : 'Ubah'}
              </button>
            </div>
          </div>

          {showAdvancedDrawerConfig && (
            <div className="pt-2.5 border-t border-outline-variant/60 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="opening-float-input"
                  className="text-xs font-medium text-on-surface-variant"
                >
                  Modal Awal (RM)
                </label>
                <input
                  id="opening-float-input"
                  type="text"
                  inputMode="decimal"
                  value={openingFloatDraft}
                  onChange={(e) => onOpeningFloatChange(sanitizeDecimalDraft(e.target.value))}
                  onBlur={() =>
                    onOpeningFloatChange(parseCurrencyInput(openingFloatDraft).toFixed(2))
                  }
                  className="w-full min-h-[42px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm font-semibold text-right text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="expected-cash-input"
                  className="text-xs font-medium text-on-surface-variant"
                >
                  Jangkaan Tunai POS (RM)
                </label>
                <input
                  id="expected-cash-input"
                  type="text"
                  inputMode="decimal"
                  value={expectedCashDraft}
                  onChange={(e) => onExpectedCashChange(sanitizeDecimalDraft(e.target.value))}
                  onBlur={() =>
                    onExpectedCashChange(parseCurrencyInput(expectedCashDraft).toFixed(2))
                  }
                  className="w-full min-h-[42px] px-3 rounded-lg bg-surface-container-lowest border border-outline-variant text-sm font-semibold text-right text-on-surface tabular-nums focus:border-primary focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Optional Denomination Calculator Toggle */}
        <div className="flex items-center justify-between pt-0.5">
          <span className="text-xs text-on-surface-variant tabular-nums">
            Jangkaan Tunai: {formatRM(expectedCashVal)}
          </span>
          <button
            type="button"
            onClick={() => setShowDenominationHelper((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-container py-1 px-2 rounded-md hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">calculate</span>
            <span>{showDenominationHelper ? 'Tutup Kiraan Duit' : 'Kira Pecahan Wang'}</span>
          </button>
        </div>

        {showDenominationHelper && (
          <div className="bg-surface-container-low rounded-lg p-3.5 border border-outline-variant/70 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {DENOMINATIONS.map((denom) => (
                <div
                  key={denom.label}
                  className="flex items-center justify-between gap-2 bg-surface-container-lowest rounded-lg px-2.5 py-2 border border-outline-variant/60"
                >
                  <span className="text-xs font-semibold text-on-surface">{denom.label}</span>
                  <input
                    type="number"
                    min={0}
                    step={denom.label === 'Syiling (RM)' ? '0.05' : '1'}
                    aria-label={`Bilangan ${denom.label}`}
                    value={counts[denom.label] || ''}
                    placeholder="0"
                    onChange={(e) => {
                      const val = Number.parseFloat(e.target.value);
                      setCounts((prev) => ({
                        ...prev,
                        [denom.label]: Number.isFinite(val) && val >= 0 ? val : 0,
                      }));
                    }}
                    className="w-16 text-right text-sm font-semibold tabular-nums bg-surface-container-low rounded px-2 py-1 border border-outline-variant/60 focus:border-primary focus:outline-none"
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-sm font-semibold text-on-surface tabular-nums">
                Jumlah: {formatRM(denominationTotal)}
              </span>
              <button
                type="button"
                onClick={applyDenominationTotal}
                className="px-3.5 py-2 min-h-[40px] rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer"
              >
                Guna Jumlah Ini
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Desktop Inline CTA (Mobile uses sticky bottom bar in App shell) */}
      <div className="hidden lg:block pt-1">
        <button
          type="submit"
          className="w-full min-h-[56px] bg-primary hover:bg-primary-container text-on-primary rounded-lg px-5 flex items-center justify-center gap-2 text-[14px] leading-[20px] tracking-[0.01em] font-semibold active:scale-[0.98] transition-all duration-200 cursor-pointer"
        >
          <span>Teruskan ke Ringkasan</span>
          <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
        </button>
      </div>
    </form>
  );
};
