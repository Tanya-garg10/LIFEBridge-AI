/**
 * Security verification specification for LIFEBridge AI Firestore rules.
 * Maps the 12 adversarial payloads from security_spec.md to expected PERMISSION_DENIED outcomes.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Unauthenticated read on /incidents/inc-1', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Unverified email write (email_verified: false)', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-user get on /incidents/inc-userA as userB', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unscoped list query on /incidents', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Identity spoofing on create (ownerId != auth.uid)', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Shadow field injection (extra field isAdminVerified)', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'ID poisoning (>128 char or non-alphanumeric incidentId)', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Timestamp forgery (createdAt != request.time)', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Immutable field mutation on update (ownerId/createdAt)', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Value poisoning on update (invalid status or oversized string)', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal state mutation after status == resolved', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Array overflow (>20 items or non-string element)', expected: 'PERMISSION_DENIED' },
] as const;
