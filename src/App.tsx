import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { HistoryPanel } from './components/HistoryPanel';
import { SettingsModal } from './components/SettingsModal';
import { Step1Rekod } from './components/Step1Rekod';
import { Step2Semak } from './components/Step2Semak';
import { auth, googleProvider } from './lib/firebase';
import {
  createShiftClosing,
  deleteShiftClosing,
  fetchUserStallSettings,
  importLocalClosingsToCloud,
  saveUserStallSettings,
  subscribeUserShiftClosings,
} from './lib/firestoreKiraan';
import {
  computeClosingSummary,
  formatDateInputValue,
  parseCurrencyInput,
  parseDateInputToMalayLabel,
} from './lib/formatters';
import type { ShiftClosingRecord, ShiftLabel, StallSettings } from './types/kiraan';

const LOCAL_RECORDS_KEY = 'kiraan_gerai_local_records_v1';
const LOCAL_SETTINGS_KEY = 'kiraan_gerai_local_settings_v1';

const DEFAULT_SETTINGS: StallSettings = {
  stallName: 'Gerai Harian',
  defaultOpeningFloat: 100,
  defaultShift: 'Syif Malam',
};

function loadLocalRecords(): ShiftClosingRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_RECORDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalRecords(records: ShiftClosingRecord[]): void {
  try {
    localStorage.setItem(LOCAL_RECORDS_KEY, JSON.stringify(records.slice(0, 50)));
  } catch {
    // ignore storage quota errors
  }
}

function loadLocalSettings(): StallSettings {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      stallName:
        typeof parsed?.stallName === 'string' ? parsed.stallName : DEFAULT_SETTINGS.stallName,
      defaultOpeningFloat:
        typeof parsed?.defaultOpeningFloat === 'number'
          ? parsed.defaultOpeningFloat
          : DEFAULT_SETTINGS.defaultOpeningFloat,
      defaultShift:
        parsed?.defaultShift === 'Syif Pagi' ||
        parsed?.defaultShift === 'Syif Petang' ||
        parsed?.defaultShift === 'Syif Malam'
          ? parsed.defaultShift
          : DEFAULT_SETTINGS.defaultShift,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [step, setStep] = useState<1 | 2>(1);
  const [mobileView, setMobileView] = useState<'flow' | 'history'>('flow');
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  // Firebase Auth & Cloud Sync State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isSyncingLocal, setIsSyncingLocal] = useState(false);
  const [hasCloudSettings, setHasCloudSettings] = useState(false);

  const [settings, setSettings] = useState<StallSettings>(() => loadLocalSettings());
  const [localRecords, setLocalRecords] = useState<ShiftClosingRecord[]>(() => loadLocalRecords());
  const [cloudRecords, setCloudRecords] = useState<ShiftClosingRecord[]>([]);

  // Draft values initialized to match the design reference
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() =>
    formatDateInputValue(new Date()),
  );
  const dateLabel = parseDateInputToMalayLabel(selectedDateIso);
  const [shiftLabel, setShiftLabel] = useState<ShiftLabel>(settings.defaultShift);
  const [qrDraft, setQrDraft] = useState<string>('348.50');
  const [cashDraft, setCashDraft] = useState<string>('412.00');
  const [openingFloatDraft, setOpeningFloatDraft] = useState<string>(
    settings.defaultOpeningFloat.toFixed(2),
  );
  const [expectedCashDraft, setExpectedCashDraft] = useState<string>('327.00');
  const [notes, setNotes] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudRecords([]);
        setHasCloudSettings(false);
        setSettings(loadLocalSettings());
      }
    });
    return unsubscribe;
  }, []);

  // Firestore Subscriptions & Settings Load (only when authReady && user)
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;

    let cancelled = false;

    fetchUserStallSettings(uid)
      .then((res) => {
        if (cancelled) return;
        setHasCloudSettings(res.exists);
        if (res.settings) {
          setSettings(res.settings);
          setOpeningFloatDraft(res.settings.defaultOpeningFloat.toFixed(2));
          setShiftLabel(res.settings.defaultShift);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFatalError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    const unsubscribe = subscribeUserShiftClosings(
      uid,
      (records) => {
        if (!cancelled) {
          setCloudRecords(records);
        }
      },
      (err) => {
        if (!cancelled) {
          setFatalError(err);
        }
      },
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authReady, uid]);

  if (fatalError) {
    throw fatalError;
  }

  const activeRecords = user ? cloudRecords : localRecords;

  const qrSales = parseCurrencyInput(qrDraft);
  const cashPhysical = parseCurrencyInput(cashDraft);
  const openingFloat = parseCurrencyInput(openingFloatDraft);
  const expectedCash = parseCurrencyInput(expectedCashDraft);
  const summary = computeClosingSummary({
    qrSales,
    cashPhysical,
    openingFloat,
    expectedCash,
  });

  const handleSignIn = async () => {
    if (isAuthLoading) return;
    setIsAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Berjaya log masuk dengan Google.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Log masuk dibatalkan.');
      } else {
        showToast('Tidak dapat log masuk. Sila cuba lagi.');
      }
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (isAuthLoading) return;
    setIsAuthLoading(true);
    try {
      await signOut(auth);
      showToast('Anda telah log keluar.');
    } catch {
      showToast('Ralat semasa log keluar.');
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleImportLocalToCloud = async () => {
    if (!user || isSyncingLocal || localRecords.length === 0) return;
    setIsSyncingLocal(true);
    try {
      const count = await importLocalClosingsToCloud(user.uid, localRecords);
      setLocalRecords([]);
      saveLocalRecords([]);
      showToast(`${count} rekod tempatan dimuat naik ke awan.`);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSyncingLocal(false);
    }
  };

  const handleContinueToReview = () => {
    setQrDraft(qrSales.toFixed(2));
    setCashDraft(cashPhysical.toFixed(2));
    setOpeningFloatDraft(openingFloat.toFixed(2));
    setExpectedCashDraft(expectedCash.toFixed(2));
    setIsConfirmed(false);
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmClosing = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const recordData: Omit<ShiftClosingRecord, 'id'> = {
        shiftLabel,
        dateLabel,
        qrSales,
        cashPhysical,
        openingFloat,
        cashSales: summary.cashSales,
        totalSales: summary.totalSales,
        expectedCash,
        variance: summary.variance,
        status: summary.status,
        notes: notes.trim() || undefined,
        createdAtMs: Date.now(),
      };

      if (user) {
        await createShiftClosing(user.uid, recordData);
        showToast('Kiraan berjaya disimpan ke Firebase.');
      } else {
        const localRecord: ShiftClosingRecord = {
          ...recordData,
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        };
        setLocalRecords((prev) => {
          const next = [localRecord, ...prev];
          saveLocalRecords(next);
          return next;
        });
        showToast('Kiraan berjaya disimpan di peranti ini.');
      }

      setIsConfirmed(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setIsSaving(false);
    }
  };

  const handleStartNewCount = () => {
    setSelectedDateIso(formatDateInputValue(new Date()));
    setQrDraft('0.00');
    setCashDraft(settings.defaultOpeningFloat.toFixed(2));
    setOpeningFloatDraft(settings.defaultOpeningFloat.toFixed(2));
    setExpectedCashDraft('0.00');
    setNotes('');
    setIsConfirmed(false);
    setStep(1);
    setMobileView('flow');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = async (id: string) => {
    if (user) {
      try {
        await deleteShiftClosing(user.uid, id);
        showToast('Rekod kiraan telah dipadam dari awan.');
      } catch (err) {
        setFatalError(err instanceof Error ? err : new Error(String(err)));
      }
      return;
    }

    setLocalRecords((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveLocalRecords(next);
      return next;
    });
    showToast('Rekod kiraan telah dipadam.');
  };

  const handleSaveSettings = async (next: StallSettings) => {
    try {
      if (user) {
        await saveUserStallSettings(user.uid, next, hasCloudSettings);
        setHasCloudSettings(true);
        showToast('Tetapan gerai disimpan ke Firebase.');
      } else {
        localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(next));
        showToast('Tetapan gerai disimpan.');
      }
      setSettings(next);
      setOpeningFloatDraft(next.defaultOpeningFloat.toFixed(2));
      setShiftLabel(next.defaultShift);
      setShowSettingsModal(false);
    } catch (err) {
      setFatalError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#fee2e2_0%,#fff5f5_240px,#ffffff_100%)] text-on-surface flex flex-col">
      {/* Sticky TopAppBar */}
      <header className="sticky top-0 z-30 w-full bg-[#b91c1c] text-white border-b border-[#991b1b]">
        {/* Mobile Header (Faithful to Stitch TopAppBar) */}
        <div className="max-w-md mx-auto flex lg:hidden justify-between items-center w-full px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {mobileView === 'history' ? (
              <button
                type="button"
                aria-label="Kembali ke Kiraan"
                onClick={() => setMobileView('flow')}
                className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-white hover:bg-white/15 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
            ) : step === 2 ? (
              <button
                type="button"
                aria-label="Kembali ke Langkah 1"
                onClick={() => {
                  setIsConfirmed(false);
                  setStep(1);
                }}
                className="w-10 h-10 -ml-2 inline-flex items-center justify-center rounded-lg text-white hover:bg-white/15 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <span className="material-symbols-outlined">arrow_back</span>
              </button>
            ) : (
              <button
                type="button"
                aria-label="Buka Sejarah Kiraan"
                onClick={() => setMobileView('history')}
                className="w-11 h-11 -ml-2 flex items-center justify-center rounded-full text-white hover:bg-white/15 active:scale-95 transition-all duration-200 cursor-pointer"
              >
                <span className="material-symbols-outlined">history</span>
              </button>
            )}

            <div className="min-w-0">
              <h1 className="font-display text-[18px] leading-[24px] text-white font-bold tracking-tight truncate">
                {mobileView === 'history'
                  ? 'Sejarah Kiraan'
                  : step === 1
                    ? 'Kiraan Jualan Gerai'
                    : 'Semak & Tutup Kiraan'}
              </h1>
              {mobileView === 'flow' && step === 1 && (
                <p className="text-[11px] leading-[14px] tracking-[0.03em] font-medium text-red-100 truncate">
                  {dateLabel} • {shiftLabel}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0 ml-2">
            {mobileView === 'history' ? (
              <button
                type="button"
                onClick={() => setShowSettingsModal(true)}
                className="px-3 py-1.5 rounded-lg bg-white text-[#b91c1c] text-xs font-semibold cursor-pointer hover:bg-red-50 transition-colors"
              >
                Tetapan
              </button>
            ) : (
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/15 text-white text-[11px] leading-[14px] tracking-[0.03em] font-semibold whitespace-nowrap">
                Langkah {step}/2
              </span>
            )}
          </div>
        </div>

        {/* Desktop Header (Top Bar Contract: Brand — Nav Links — Primary Action) */}
        <div className="hidden lg:flex max-w-5xl mx-auto items-center justify-between gap-8 px-6 py-3.5">
          <button
            type="button"
            onClick={() => {
              setStep(1);
              setIsConfirmed(false);
            }}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kiraan Jualan Gerai
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-red-100">
            <button
              type="button"
              onClick={() => {
                setIsConfirmed(false);
                setStep(1);
              }}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                step === 1
                  ? 'border-white text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              1. Rekod QR &amp; Tunai
            </button>
            <button
              type="button"
              onClick={() => handleContinueToReview()}
              className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                step === 2
                  ? 'border-white text-white font-semibold'
                  : 'border-transparent hover:text-white'
              }`}
            >
              2. Semak &amp; Tutup Kiraan
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              className="whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent hover:text-white transition-colors cursor-pointer"
            >
              Tetapan Gerai
            </button>
          </nav>

          <div className="shrink-0 flex items-center gap-2.5">
            {authReady && !user && (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={isAuthLoading}
                className="px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-white/15 hover:bg-white/25 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isAuthLoading ? 'Memuat...' : 'Log Masuk Google'}
              </button>
            )}
            <button
              type="button"
              onClick={handleStartNewCount}
              className="px-4 py-2 min-h-[40px] text-xs font-semibold text-[#b91c1c] bg-white hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Mula Kiraan Baru
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-md lg:max-w-5xl mx-auto px-4 lg:px-6 pt-5 lg:py-8 pb-28 lg:pb-12">
        {/* Desktop 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Primary Column (Mobile Step Flow + Desktop Left Column) */}
          <div
            className={`lg:col-span-7 ${
              mobileView === 'history' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Desktop Step Context Bar */}
            <div className="hidden lg:flex items-center justify-between mb-4">
              <span className="text-xs font-medium text-on-surface-variant">
                {settings.stallName} · {dateLabel} · {shiftLabel}
              </span>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant text-xs font-semibold">
                Langkah {step}/2
              </span>
            </div>

            {step === 1 ? (
              <Step1Rekod
                qrDraft={qrDraft}
                cashDraft={cashDraft}
                openingFloatDraft={openingFloatDraft}
                expectedCashDraft={expectedCashDraft}
                shiftLabel={shiftLabel}
                dateLabel={dateLabel}
                selectedDateIso={selectedDateIso}
                onQrChange={setQrDraft}
                onCashChange={setCashDraft}
                onOpeningFloatChange={setOpeningFloatDraft}
                onExpectedCashChange={setExpectedCashDraft}
                onShiftChange={setShiftLabel}
                onDateIsoChange={setSelectedDateIso}
                onContinue={handleContinueToReview}
              />
            ) : (
              <Step2Semak
                qrSales={qrSales}
                cashPhysical={cashPhysical}
                openingFloat={openingFloat}
                cashSales={summary.cashSales}
                totalSales={summary.totalSales}
                expectedCash={expectedCash}
                variance={summary.variance}
                status={summary.status}
                shiftLabel={shiftLabel}
                dateLabel={dateLabel}
                notes={notes}
                onNotesChange={setNotes}
                isConfirmed={isConfirmed}
                isSaving={isSaving}
                onConfirm={handleConfirmClosing}
                onStartNew={handleStartNewCount}
                onBackToEdit={() => {
                  setIsConfirmed(false);
                  setStep(1);
                }}
                onOpenHistory={() => setMobileView('history')}
              />
            )}
          </div>

          {/* Secondary Column (Desktop Right Panel + Mobile History Screen) */}
          <aside
            className={`lg:col-span-5 ${
              mobileView === 'history' ? 'block' : 'hidden lg:block'
            }`}
          >
            <HistoryPanel
              records={activeRecords}
              stallName={settings.stallName}
              user={user}
              authReady={authReady}
              isAuthLoading={isAuthLoading}
              isSyncingLocal={isSyncingLocal}
              localPendingCount={localRecords.length}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onImportLocal={handleImportLocalToCloud}
              onDeleteRecord={handleDeleteRecord}
              onOpenSettings={() => setShowSettingsModal(true)}
            />
          </aside>
        </div>
      </main>

      {/* Mobile Sticky Bottom Action Bar (Faithful to Stitch) */}
      {mobileView === 'flow' && !(step === 2 && isConfirmed) && (
        <footer className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-lowest border-t border-outline-variant shadow-[0_-4px_16px_rgba(15,23,42,0.06)]">
          <div className="max-w-md mx-auto px-4 py-3">
            {step === 1 ? (
              <button
                type="button"
                onClick={handleContinueToReview}
                className="w-full min-h-[56px] bg-primary hover:bg-primary-container text-on-primary rounded-lg px-5 flex items-center justify-center gap-2 text-[14px] leading-[20px] tracking-[0.01em] font-semibold active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <span>Teruskan ke Ringkasan</span>
                <span className="material-symbols-outlined text-[20px]">arrow_forward</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleConfirmClosing}
                className="w-full min-h-[52px] bg-primary hover:bg-primary-container disabled:opacity-60 text-on-primary rounded-lg text-[14px] leading-[20px] tracking-[0.01em] font-semibold flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <span>{isSaving ? 'Menyimpan...' : 'Sahkan & Tutup Kiraan'}</span>
                <span className="material-symbols-outlined text-[20px]">check</span>
              </button>
            )}
          </div>
        </footer>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettingsModal(false)}
        />
      )}

      {/* Subtle Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-2.5 rounded-lg text-xs font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
