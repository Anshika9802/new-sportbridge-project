# SportBridge AI — Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: A user account (`/users/{userId}`) and athlete profile (`/athleteProfiles/{userId}`) can only be created when `uid`/`userId` matches `request.auth.uid`.
2. **Role Escalation Prevention**: Non-admin users may create `/users/{userId}` only with `role` in `['athlete', 'coach', 'academy', 'facility_owner']` and `accountStatus == 'active'`. Only verified administrators (`isAdmin()`) can assign `'admin'` or suspend accounts.
3. **Minor Privacy & Parental Consent**: Athlete profiles with `age < 18` must have `isUnder18 == true` and `parentalConsent == true`. All `/athleteProfiles/{userId}` reads are strictly restricted to the profile owner or administrators so minor PII (`guardianContact`, `age`, `area`) is never exposed publicly.
4. **Verification Gate**: Coaches, academies, facilities, and opportunities created by non-admins must initialize with `verificationStatus == 'pending'` and `isFeatured == false` and `isSampleDemo == false`. Owners cannot self-verify or self-feature their listings on update; only administrators can transition `verificationStatus` or `isFeatured`.
5. **City & Sport Scope Guard**: All directory listings and athlete profiles are strictly scoped to `city == 'Ahmedabad'` and `sport` in `['Football', 'Athletics']` (or `'Both'` for multi-sport facilities).
6. **Temporal Integrity**: `createdAt` and `updatedAt` are validated against `request.time` on creation, and `createdAt` is immutable on update.
7. **Terminal State & Ownership**: Applications and enquiries belong strictly to `athleteId` (and `targetOwnerId` for enquiry responses). Withdrawn applications cannot be mutated back by non-admins.
8. **Query Enforcement**: Every `allow list` rule enforces ownership or public-catalog visibility directly against `resource.data` without relying on client-side filtering or `get()`/`exists()` calls inside `list`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Self-Assigned Admin Role Escalation** (`POST /users/attacker_uid`):
   `{ "uid": "attacker_uid", "email": "attacker@example.com", "displayName": "Hacker", "role": "admin", "accountStatus": "active", "createdAt": "<serverTime>", "updatedAt": "<serverTime>" }` -> **MUST DENY**.
2. **Shadow Field Injection on User Profile** (`PATCH /users/user_uid`):
   `{ "displayName": "Valid Name", "isAdmin": true }` -> **MUST DENY**.
3. **Cross-User Athlete Profile Read** (`GET /athleteProfiles/other_athlete_uid` as non-admin user) -> **MUST DENY**.
4. **Under-18 Athlete Without Parental Consent** (`POST /athleteProfiles/user_uid`):
   `{ "userId": "user_uid", "age": 15, "isUnder18": true, "parentalConsent": false, ... }` -> **MUST DENY**.
5. **Self-Verification on Coach Creation** (`POST /coachesAndAcademies/coach_1`):
   `{ "ownerId": "coach_uid", "verificationStatus": "verified", "isFeatured": true, ... }` -> **MUST DENY**.
6. **Verification Tampering on Update** (`PATCH /coachesAndAcademies/coach_1` by owner):
   `{ "verificationStatus": "verified", "updatedAt": "<serverTime>" }` -> **MUST DENY**.
7. **Ghost Field Poisoning on Facility** (`POST /facilities/fac_1`):
   `{ "ownerId": "fac_owner", ..., "secretBackdoor": "x" }` -> **MUST DENY**.
8. **1MB String / Resource Poisoning on Listing ID or Description** (`POST /coachesAndAcademies/<200-char-invalid-id>` or `description` > 1000 chars) -> **MUST DENY**.
9. **Spoofed Enquiry Target Ownership / Athlete Impersonation** (`POST /enquiries/enq_1`):
   `{ "athleteId": "someone_else_uid", ... }` -> **MUST DENY**.
10. **Athlete Modifying Coach Reply on Enquiry** (`PATCH /enquiries/enq_1` by athlete):
    `{ "coachReply": "Fake approved", "status": "responded", "updatedAt": "<serverTime>" }` -> **MUST DENY**.
11. **Non-Admin Modifying Opportunity Status or Reading All Reports** (`GET /reports` by non-admin) -> **MUST DENY**.
12. **Client-Spoofed Timestamp** (`POST /applications/app_1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`) -> **MUST DENY**.
