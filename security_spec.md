# Security Specification — MT Fleet Register

## 1. Data Invariants

1. **Authentication & Verification**: All database reads and writes require a signed-in user with `request.auth.token.email_verified == true`.
2. **Admin Privilege Boundary**: MT Officer (`isAdmin()`) privileges require a verified admin record in `/admins/{uid}` or the bootstrapped admin email (`coursepune5@gmail.com`) with `email_verified == true`. Operators cannot elevate `role` or modify `assignedLocationIds`.
3. **Location Referential Integrity**: Every `/assets/{assetId}` and `/offRoadEvents/{eventId}` must reference an existing `/locations/{locationId}` on creation and match its `locationId` scope for non-admin operators.
4. **Terminal State Locking**: Once an `/offRoadEvents/{eventId}` reaches `status: 'restored'`, non-admin operators cannot modify it. Only an MT Officer (`isAdmin()`) can override or correct restored records.
5. **Credential & PII Isolation**: `/locationCredentials/{locationId}` and `/settings/{settingId}` are strictly `isAdmin()`-only. `/users/{userId}` and `/admins/{userId}` restrict `get` to owner or admin.
6. **Temporal Integrity & Field Immutability**: `createdAt` and `updatedAt` are strictly validated against `request.time`, and `id`, `createdBy`, `createdAt` remain immutable on update.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Role Escalation**: Non-admin user creates `/users/{uid}` with `role: "officer"`. -> `PERMISSION_DENIED`.
2. **Self-Location Assignment**: Non-admin user updates `/users/{uid}` adding `"loc_1"` to `assignedLocationIds`. -> `PERMISSION_DENIED`.
3. **Email Spoofing**: Unverified token (`email_verified: false`) matching admin email attempts read/write. -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Valid asset creation payload includes extra ghost key `"isApproved": true`. -> `PERMISSION_DENIED`.
5. **Value Poisoning**: Update on `assets` passes `previousKms: "not-a-number"` or 2KB `baEmNo` string. -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Creating `/locations/` with 200-char ID or invalid characters `"loc/../admin"`. -> `PERMISSION_DENIED`.
7. **Orphaned Asset Write**: Creating an asset referencing non-existent `locationId: "loc_999"`. -> `PERMISSION_DENIED`.
8. **Cross-Location Operator Write**: Operator assigned to `loc_1` attempts to create/update an asset in `loc_2`. -> `PERMISSION_DENIED`.
9. **Terminal State Tampering**: Non-admin operator attempts to alter a `'restored'` off-road event back to `'off_road'`. -> `PERMISSION_DENIED`.
10. **Credential Hash Exfiltration**: Non-admin operator attempts `get` or `list` on `/locationCredentials/loc_1`. -> `PERMISSION_DENIED`.
11. **PII Blanket Read**: Non-admin user attempts `get` on another user's `/users/{otherUid}` or `list` on `/users`. -> `PERMISSION_DENIED`.
12. **Timestamp Spoofing**: Client sends `createdAt` in the past instead of `serverTimestamp()`. -> `PERMISSION_DENIED`.
