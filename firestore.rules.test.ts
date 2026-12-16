/**
 * Security Rule Verification Harness for "Dirty Dozen" Payloads.
 * Intended for execution with @firebase/rules-unit-testing against the Firestore Emulator.
 */
export interface DirtyPayloadCase {
  id: string;
  description: string;
  collection: 'stallSettings' | 'shiftClosings';
  operation: 'create' | 'update' | 'list' | 'get';
  authUid: string | null;
  emailVerified: boolean;
  docId?: string;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyPayloadCase[] = [
  {
    id: 'DD-01',
    description: 'Unauthenticated write to shiftClosings',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: null,
    emailVerified: false,
    docId: 'closing_01',
    payload: {
      ownerId: 'userA',
      shiftLabel: 'Syif Malam',
      dateLabel: '15 Dis 2026',
      qrSales: 100,
      cashPhysical: 200,
      openingFloat: 100,
      cashSales: 100,
      totalSales: 200,
      expectedCash: 100,
      variance: 0,
      status: 'matched',
      createdAtMs: 1797300000000,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    description: 'Unverified email user write to shiftClosings',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: 'userA',
    emailVerified: false,
    docId: 'closing_02',
    payload: { ownerId: 'userA', shiftLabel: 'Syif Pagi' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    description: 'Identity spoofing: User A writes ownerId=userB',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    docId: 'closing_03',
    payload: { ownerId: 'userB', shiftLabel: 'Syif Pagi' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    description: 'Cross-user tamper on stallSettings',
    collection: 'stallSettings',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    docId: 'userB',
    payload: { stallName: 'Hacked Stall' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    description: 'Shadow/ghost field injection (isAdmin: true)',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    docId: 'closing_05',
    payload: {
      ownerId: 'userA',
      shiftLabel: 'Syif Malam',
      dateLabel: '15 Dis 2026',
      qrSales: 50,
      cashPhysical: 150,
      openingFloat: 100,
      cashSales: 50,
      totalSales: 100,
      expectedCash: 50,
      variance: 0,
      status: 'matched',
      createdAtMs: 1797300000000,
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    description: 'ID poisoning with oversized/invalid characters',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    docId: `${'x'.repeat(130)}!@#`,
    payload: { ownerId: 'userA' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    description: 'Notes field exceeds 300-character limit',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    docId: 'closing_07',
    payload: {
      ownerId: 'userA',
      notes: 'a'.repeat(301),
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    description: 'Invalid status enum injection',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    docId: 'closing_08',
    payload: {
      ownerId: 'userA',
      status: 'hacked',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    description: 'Client-spoofed createdAt timestamp',
    collection: 'shiftClosings',
    operation: 'create',
    authUid: 'userA',
    emailVerified: true,
    docId: 'closing_09',
    payload: {
      ownerId: 'userA',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    description: 'Mutating immutable ownerId or createdAt on stallSettings',
    collection: 'stallSettings',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    docId: 'userA',
    payload: {
      ownerId: 'userB',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    description: 'Post-closing financial tampering via update',
    collection: 'shiftClosings',
    operation: 'update',
    authUid: 'userA',
    emailVerified: true,
    docId: 'closing_11',
    payload: {
      totalSales: 99999,
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    description: 'Unscoped collection list without ownerId filter',
    collection: 'shiftClosings',
    operation: 'list',
    authUid: 'userA',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
];
