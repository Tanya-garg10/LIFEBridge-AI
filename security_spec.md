# LIFEBridge AI Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every `/users/{userId}` document is readable and writable exclusively by `request.auth.uid == userId` with a verified email (`request.auth.token.email_verified == true`).
2. **Incident Isolation**: Every `/incidents/{incidentId}` document belongs to a single `ownerId` (`ownerId == request.auth.uid`). Unauthenticated users cannot read or write Firestore documents; local session / demo previews stay in browser memory.
3. **Immutable Audit Fields**: `ownerId`, `incident_id`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must match `request.time`.
4. **Terminal State Locking**: Once an incident reaches `status == 'resolved'`, no further mutations are permitted on that document.
5. **Bounded Payloads**: All strings and arrays have strict upper size bounds to prevent storage exhaustion and NoSQL poisoning. Raw uploaded media blobs (audio/images/PDFs) are never persisted in Firestore.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read on `/incidents/inc-1` -> `PERMISSION_DENIED`
2. Unverified email write on `/incidents/inc-1` (`email_verified: false`) -> `PERMISSION_DENIED`
3. Cross-user read (`uid: userB` reading `ownerId: userA`) -> `PERMISSION_DENIED`
4. Cross-user list query without `ownerId == request.auth.uid` -> `PERMISSION_DENIED`
5. Identity spoofing on create (`ownerId: 'other-user'`) -> `PERMISSION_DENIED`
6. Shadow field injection on create (`{ ...validIncident, isAdminVerified: true }`) -> `PERMISSION_DENIED`
7. Oversized path ID (`incidentId` > 128 chars or containing invalid chars) -> `PERMISSION_DENIED`
8. Timestamp forgery (`createdAt != request.time`) -> `PERMISSION_DENIED`
9. Immutable field mutation on update (`changing ownerId or createdAt`) -> `PERMISSION_DENIED`
10. Value poisoning on update (`summary` > 1200 chars or `status: 'invalid'`) -> `PERMISSION_DENIED`
11. Terminal state bypass (`updating status after status == 'resolved'`) -> `PERMISSION_DENIED`
12. Unbounded array injection (`extracted_facts` with > 20 items or non-string item) -> `PERMISSION_DENIED`
