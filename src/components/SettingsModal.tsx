import React, { useState } from 'react';
import { parseCurrencyInput, sanitizeDecimalDraft } from '../lib/formatters';
import type { ShiftLabel, StallSettings } from '../types/kiraan';

interface SettingsModalProps {
  settings: StallSettings;
  onSave: (next: StallSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onClose,
}) => {
  const [stallName, setStallName] = useState(settings.stallName);
  const [floatDraft, setFloatDraft] = useState(settings.defaultOpeningFloat.toFixed(2));
  const [defaultShift, setDefaultShift] = useState<ShiftLabel>(settings.defaultShift);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      stallName: stallName.trim() || 'Gerai Saya',
      defaultOpeningFloat: parseCurrencyInput(floatDraft),
      defaultShift,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md bg-surface-container-lowest rounded-t-2xl sm:rounded-2xl border border-outline-variant p-5 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="settings-title" className="font-display text-lg font-bold text-on-surface">
            Tetapan Gerai
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup tetapan"
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-surface-container text-on-surface-variant cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="stall-name" className="text-xs font-semibold text-on-surface-variant">
              Nama Gerai
            </label>
            <input
              id="stall-name"
              type="text"
              maxLength={80}
              value={stallName}
              onChange={(e) => setStallName(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="default-float" className="text-xs font-semibold text-on-surface-variant">
              Modal Awal Lalai (RM)
            </label>
            <input
              id="default-float"
              type="text"
              inputMode="decimal"
              value={floatDraft}
              onChange={(e) => setFloatDraft(sanitizeDecimalDraft(e.target.value))}
              onBlur={() => setFloatDraft(parseCurrencyInput(floatDraft).toFixed(2))}
              className="w-full min-h-[44px] px-3 rounded-lg bg-surface-container-low border border-outline-variant text-sm font-semibold text-right tabular-nums text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-semibold text-on-surface-variant block">
              Syif Lalai
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(['Syif Pagi', 'Syif Petang', 'Syif Malam'] as ShiftLabel[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setDefaultShift(s)}
                  className={`min-h-[42px] rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    defaultShift === s
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant'
                  }`}
                >
                  {s.replace('Syif ', '')}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[46px] rounded-lg border border-outline-variant text-sm font-semibold text-on-surface hover:bg-surface-container cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="flex-1 min-h-[46px] rounded-lg bg-primary hover:bg-primary-container text-on-primary text-sm font-semibold cursor-pointer"
          >
            Simpan Tetapan
          </button>
        </div>
      </form>
    </div>
  );
};
