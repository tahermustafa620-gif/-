# Security Specification — صيد النجوم

## 1. Data Invariants
1. A `/users/{userId}` document belongs exclusively to the verified user whose `request.auth.uid == userId`. No user can read, list, create, or overwrite another user's cloud save.
2. No PII (`email`, `phone`, `address`) is stored in public `/leaderboard/{entryId}` documents; only public display names (`playerName`) and scores are stored.
3. All server timestamps (`updatedAt`, `createdAt`) must equal `request.time`.
4. All document IDs (`userId`, `entryId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. `uid` inside `/users/{userId}` and `/leaderboard/{entryId}` is immutable after creation and must match `request.auth.uid`.
6. Leaderboard entries are keyed as `{uid}_{mode}` and may only be created or updated by the owning verified user, with bounded numeric values (`score` 1..1000000, `level` 1..100).

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. Unauthenticated read/write to `/users/userA` -> PERMISSION_DENIED
2. Cross-user read of `/users/userB` as `userA` -> PERMISSION_DENIED
3. Unverified email write to `/users/userA` -> PERMISSION_DENIED
4. Shadow field injection (`isAdmin: true`) in `/users/userA` -> PERMISSION_DENIED
5. Spoofed `uid` (`uid: "userB"`) in `/users/userA` -> PERMISSION_DENIED
6. Spoofed client timestamp (`updatedAt: "2020-01-01"`) -> PERMISSION_DENIED
7. Oversized `stars` array (`size > 100`) -> PERMISSION_DENIED
8. Negative `coins: -50` in `/users/userA` -> PERMISSION_DENIED
9. Cross-user leaderboard entry spoof (`/leaderboard/userB_endless` by `userA`) -> PERMISSION_DENIED
10. Invalid leaderboard `mode: "hacked"` -> PERMISSION_DENIED
11. Out-of-range leaderboard `score: 999999999` -> PERMISSION_DENIED
12. Ghost field injection (`verified: true`) on `/leaderboard/{entryId}` update -> PERMISSION_DENIED
