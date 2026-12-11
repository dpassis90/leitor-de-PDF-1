# Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **User Isolation**: Every document in `/users/{userId}` and its subcollections (`folders`, `notes`, `pages`, `aiInsights`, `editais`) may only be read, queried, created, updated, or deleted by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Parent Existence (Master Gate)**: A `NotePage` or `AiInsight` cannot exist without a valid parent `StudyNote` owned by the user; `folders`, `notes`, and `editais` belong strictly to `users/{userId}` with matching `ownerId == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `ownerId`, `uid`, `noteId`, and `createdAt` are immutable after creation. Server time (`request.time`) is strictly required for `createdAt` on create and `updatedAt` on write.
4. **Volumetric Bounds**: Strings (`title`, `richHtml`, `plainText`, `backgroundImage`, `extractedText`, `selectedCargoName`), arrays (`tags`, `strokes`, `highlights`, `textBoxes`, `embeddedCharts`, `cargos`, `topics`), and IDs (`^[a-zA-Z0-9_\\-]+$`, max 128 chars) are strictly bounded to prevent resource poisoning.
5. **No Shadow Fields**: Every `create` enforces `keys().hasAll(...) && keys().hasOnly(...)` and every `update` uses action-based `affectedKeys().hasOnly(...)` paired with `isValid[Entity](incoming())`.

## 2. Dirty Dozen Adversarial Payloads
1. Cross-user read on `/users/victimUid/notes/note1` by attacker UID -> `PERMISSION_DENIED`
2. Unverified email (`email_verified: false`) writing to `/users/uid/notes/note1` -> `PERMISSION_DENIED`
3. Shadow field injection (`isAdmin: true`) in `UserProfile` create -> `PERMISSION_DENIED`
4. Identity spoofing (`ownerId: "victimUid"`) in `StudyNote` create under attacker path -> `PERMISSION_DENIED`
5. ID poisoning (`noteId` with 300 chars or `/../`) on `StudyNote` create -> `PERMISSION_DENIED`
6. Client-forged `createdAt` timestamp (`"2020-01-01"`) on `Folder` create -> `PERMISSION_DENIED`
7. Mutating `createdAt` or `ownerId` during `StudyNote` update -> `PERMISSION_DENIED`
8. Type poisoning (`tags: "not-an-array"` or `tags: [123]`) in `StudyNote` update -> `PERMISSION_DENIED`
9. Oversized `tags` array (`size > 15`) -> `PERMISSION_DENIED`
10. Unbounded `list` query without owner match / cross-user `list` -> `PERMISSION_DENIED`
11. Orphaned `NotePage` creation where parent `StudyNote` does not exist -> `PERMISSION_DENIED`
12. Ghost field injection during `Folder` rename update -> `PERMISSION_DENIED`
