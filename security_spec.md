# Security Specification — Kiraan Jualan Gerai

## 1. Data Invariants
1. **Strict Ownership**: Every `stallSettings/{userId}` document can only be read or written by the authenticated, email-verified user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. **Scoped Shift Closings**: Every `shiftClosings/{closingId}` document must belong to `request.auth.uid` (`data.ownerId == request.auth.uid`). Both `get` and `list` enforce `resource.data.ownerId == request.auth.uid`, preventing cross-user scraping even if client queries omit `where('ownerId', '==', uid)`.
3. **Immutable Audit Trail**: Closed `shiftClosings` records are immutable (`allow update: if false;`) to prevent post-closing financial tampering; only the owner may delete an erroneous entry.
4. **Verified Identity**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. **Temporal Integrity**: `createdAt` (and `updatedAt` for settings) must equal `request.time`; `createdAt` and `ownerId` are immutable on update.
6. **Strict Schema & Bounds**: All IDs match `^[a-zA-Z0-9_-]+$` (`<= 128` chars), all strings enforce explicit `.size()` limits (`stallName` 1..80, `dateLabel` 1..40, `notes` <= 300), enums are strictly constrained, and unknown/shadow keys are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly()`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Create `shiftClosings/c1` with `auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Create `shiftClosings/c1` with `email_verified: false` -> `PERMISSION_DENIED`.
3. **Identity Spoofing (Owner Mismatch)**: User A creates `shiftClosings/c1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
4. **Cross-User Settings Tamper**: User A updates `stallSettings/userB` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Create `shiftClosings/c1` with valid fields plus `isAdmin: true` -> `PERMISSION_DENIED`.
6. **Resource Exhaustion (ID Poisoning)**: Create `shiftClosings/<200-char-invalid-id!@#>` -> `PERMISSION_DENIED`.
7. **Denial-of-Wallet Long String**: Create `shiftClosings/c1` with `notes` of 301+ chars -> `PERMISSION_DENIED`.
8. **Invalid Enum Injection**: Create `shiftClosings/c1` with `status: "hacked"` or `shiftLabel: "Syif Rahsia"` -> `PERMISSION_DENIED`.
9. **Client Timestamp Spoofing**: Create `shiftClosings/c1` with a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Immutable Field Mutation on Settings**: Update `stallSettings/userA` attempting to change `ownerId` or `createdAt` -> `PERMISSION_DENIED`.
11. **Post-Closing Financial Tampering**: Update `shiftClosings/c1` to alter `cashSales` or `totalSales` -> `PERMISSION_DENIED`.
12. **Unscoped Collection Scraping (`list`)**: User A lists `shiftClosings` without `where('ownerId', '==', 'userA')` -> `PERMISSION_DENIED`.
