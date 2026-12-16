import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { roundMoney } from './formatters';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  ReconciliationStatus,
  ShiftClosingRecord,
  ShiftLabel,
  StallSettings,
} from '../types/kiraan';

export const STALL_SETTINGS_COLLECTION = 'stallSettings';
export const SHIFT_CLOSINGS_COLLECTION = 'shiftClosings';

// Constraints synchronized verbatim with firebase-blueprint.json and firestore.rules
export const OWNER_ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
export const OWNER_ID_MAX_LENGTH = 128;
export const STALL_NAME_MAX_LENGTH = 80;
export const DATE_LABEL_MAX_LENGTH = 40;
export const NOTES_MAX_LENGTH = 300;
export const VALID_SHIFTS: readonly ShiftLabel[] = ['Syif Pagi', 'Syif Petang', 'Syif Malam'];
export const VALID_STATUSES: readonly ReconciliationStatus[] = ['matched', 'short', 'over'];

function clampNumber(val: number, min: number, max: number): number {
  const rounded = roundMoney(val);
  if (rounded < min) return min;
  if (rounded > max) return max;
  return rounded;
}

function sanitizeShiftLabel(label: unknown): ShiftLabel {
  if (typeof label === 'string' && (VALID_SHIFTS as readonly string[]).includes(label)) {
    return label as ShiftLabel;
  }
  return 'Syif Malam';
}

function sanitizeStatus(status: unknown): ReconciliationStatus {
  if (typeof status === 'string' && (VALID_STATUSES as readonly string[]).includes(status)) {
    return status as ReconciliationStatus;
  }
  return 'matched';
}

function assertValidUid(uid: string): void {
  if (!uid || uid.length > OWNER_ID_MAX_LENGTH || !OWNER_ID_PATTERN.test(uid)) {
    throw new Error('ID pengguna tidak sah untuk operasi pangkalan data.');
  }
}

export function generateClosingId(): string {
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  return `closing_${Date.now()}_${randomSuffix}`;
}

export async function fetchUserStallSettings(
  uid: string,
): Promise<{ settings: StallSettings | null; exists: boolean }> {
  assertValidUid(uid);
  const path = `${STALL_SETTINGS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, STALL_SETTINGS_COLLECTION, uid));
    if (!snap.exists()) {
      return { settings: null, exists: false };
    }
    const data = snap.data();
    return {
      exists: true,
      settings: {
        stallName:
          typeof data.stallName === 'string' && data.stallName.trim()
            ? data.stallName.slice(0, STALL_NAME_MAX_LENGTH)
            : 'Gerai Harian',
        defaultOpeningFloat:
          typeof data.defaultOpeningFloat === 'number'
            ? clampNumber(data.defaultOpeningFloat, 0, 1000000)
            : 100,
        defaultShift: sanitizeShiftLabel(data.defaultShift),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserStallSettings(
  uid: string,
  settings: StallSettings,
  alreadyExists: boolean,
): Promise<void> {
  assertValidUid(uid);
  const path = `${STALL_SETTINGS_COLLECTION}/${uid}`;
  const cleanName = (settings.stallName.trim() || 'Gerai Harian').slice(0, STALL_NAME_MAX_LENGTH);
  const cleanFloat = clampNumber(settings.defaultOpeningFloat, 0, 1000000);
  const cleanShift = sanitizeShiftLabel(settings.defaultShift);
  const docRef = doc(db, STALL_SETTINGS_COLLECTION, uid);

  try {
    if (alreadyExists) {
      await updateDoc(docRef, {
        stallName: cleanName,
        defaultOpeningFloat: cleanFloat,
        defaultShift: cleanShift,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ownerId: uid,
        stallName: cleanName,
        defaultOpeningFloat: cleanFloat,
        defaultShift: cleanShift,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, alreadyExists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export function subscribeUserShiftClosings(
  uid: string,
  onRecords: (records: ShiftClosingRecord[]) => void,
  onError: (formattedError: Error) => void,
): Unsubscribe {
  assertValidUid(uid);
  const q = query(
    collection(db, SHIFT_CLOSINGS_COLLECTION),
    where('ownerId', '==', uid),
    limit(50),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items: ShiftClosingRecord[] = snapshot.docs.map((docSnap) => {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          shiftLabel: sanitizeShiftLabel(data.shiftLabel),
          dateLabel:
            typeof data.dateLabel === 'string'
              ? data.dateLabel.slice(0, DATE_LABEL_MAX_LENGTH)
              : '',
          qrSales: typeof data.qrSales === 'number' ? roundMoney(data.qrSales) : 0,
          cashPhysical: typeof data.cashPhysical === 'number' ? roundMoney(data.cashPhysical) : 0,
          openingFloat: typeof data.openingFloat === 'number' ? roundMoney(data.openingFloat) : 0,
          cashSales: typeof data.cashSales === 'number' ? roundMoney(data.cashSales) : 0,
          totalSales: typeof data.totalSales === 'number' ? roundMoney(data.totalSales) : 0,
          expectedCash: typeof data.expectedCash === 'number' ? roundMoney(data.expectedCash) : 0,
          variance: typeof data.variance === 'number' ? roundMoney(data.variance) : 0,
          status: sanitizeStatus(data.status),
          notes: typeof data.notes === 'string' && data.notes.trim() ? data.notes : undefined,
          createdAtMs: typeof data.createdAtMs === 'number' ? data.createdAtMs : Date.now(),
        };
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onRecords(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, SHIFT_CLOSINGS_COLLECTION);
      } catch (formatted) {
        onError(formatted instanceof Error ? formatted : new Error(String(formatted)));
      }
    },
  );
}

function buildShiftClosingPayload(uid: string, record: Omit<ShiftClosingRecord, 'id'>) {
  const cleanNotes = record.notes?.trim().slice(0, NOTES_MAX_LENGTH);
  const payload: Record<string, unknown> = {
    ownerId: uid,
    shiftLabel: sanitizeShiftLabel(record.shiftLabel),
    dateLabel: (record.dateLabel.trim() || 'Hari Ini').slice(0, DATE_LABEL_MAX_LENGTH),
    qrSales: clampNumber(record.qrSales, 0, 10000000),
    cashPhysical: clampNumber(record.cashPhysical, 0, 10000000),
    openingFloat: clampNumber(record.openingFloat, 0, 1000000),
    cashSales: clampNumber(record.cashSales, -1000000, 10000000),
    totalSales: clampNumber(record.totalSales, -1000000, 20000000),
    expectedCash: clampNumber(record.expectedCash, 0, 10000000),
    variance: clampNumber(record.variance, -10000000, 10000000),
    status: sanitizeStatus(record.status),
    createdAtMs: record.createdAtMs > 0 ? record.createdAtMs : Date.now(),
    createdAt: serverTimestamp(),
  };

  if (cleanNotes) {
    payload.notes = cleanNotes;
  }

  return payload;
}

export async function createShiftClosing(
  uid: string,
  record: Omit<ShiftClosingRecord, 'id'>,
): Promise<string> {
  assertValidUid(uid);
  const closingId = generateClosingId();
  const path = `${SHIFT_CLOSINGS_COLLECTION}/${closingId}`;
  const payload = buildShiftClosingPayload(uid, record);

  try {
    await setDoc(doc(db, SHIFT_CLOSINGS_COLLECTION, closingId), payload);
    return closingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteShiftClosing(uid: string, closingId: string): Promise<void> {
  assertValidUid(uid);
  if (!closingId || closingId.length > OWNER_ID_MAX_LENGTH || !OWNER_ID_PATTERN.test(closingId)) {
    throw new Error('ID rekod tidak sah.');
  }
  const path = `${SHIFT_CLOSINGS_COLLECTION}/${closingId}`;
  try {
    await deleteDoc(doc(db, SHIFT_CLOSINGS_COLLECTION, closingId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function importLocalClosingsToCloud(
  uid: string,
  localRecords: ShiftClosingRecord[],
): Promise<number> {
  assertValidUid(uid);
  const batchRecords = localRecords.slice(0, 50);
  if (batchRecords.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const rec of batchRecords) {
      const safeId =
        OWNER_ID_PATTERN.test(rec.id) && rec.id.length <= OWNER_ID_MAX_LENGTH
          ? rec.id
          : generateClosingId();
      const ref = doc(db, SHIFT_CLOSINGS_COLLECTION, safeId);
      batch.set(ref, buildShiftClosingPayload(uid, rec));
    }
    await batch.commit();
    return batchRecords.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, SHIFT_CLOSINGS_COLLECTION);
  }
}
