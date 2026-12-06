import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  ensureUserProfile,
  updateUserRegionPreference,
  saveIncidentToFirestore,
  fetchUserIncidents,
  updateIncidentStatusInFirestore,
  deleteIncidentFromFirestore,
} from '../lib/incidentStore';
import { Timestamp } from 'firebase/firestore';
import { makeIncident } from './fixtures';

vi.mock('firebase/firestore', () => {
  class MockTimestamp {
    constructor(
      public seconds: number,
      public nanoseconds = 0
    ) {}
    toDate() {
      return new Date(this.seconds * 1000);
    }
  }
  return {
    Timestamp: MockTimestamp,
    collection: vi.fn(() => ({})),
    doc: vi.fn(() => ({})),
    getDoc: vi.fn(),
    getDocs: vi.fn(),
    setDoc: vi.fn(),
    updateDoc: vi.fn(),
    deleteDoc: vi.fn(),
    query: vi.fn(() => ({})),
    where: vi.fn(() => ({})),
    limit: vi.fn(() => ({})),
    serverTimestamp: vi.fn(() => 'SERVER_TIMESTAMP'),
  };
});

vi.mock('../lib/firebase', () => ({
  db: {},
  auth: { currentUser: null },
  OperationType: {
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    LIST: 'list',
    GET: 'get',
    WRITE: 'write',
  },
  handleFirestoreError: (error: unknown) => {
    throw error instanceof Error ? error : new Error(String(error));
  },
}));

import {
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
} from 'firebase/firestore';

const mockedGetDoc = vi.mocked(getDoc);
const mockedGetDocs = vi.mocked(getDocs);
const mockedSetDoc = vi.mocked(setDoc);
const mockedUpdateDoc = vi.mocked(updateDoc);
const mockedDeleteDoc = vi.mocked(deleteDoc);
const mockedDoc = vi.mocked(doc);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('incidentStore', () => {
  describe('ensureUserProfile', () => {
    it('returns stored region for existing users', async () => {
      mockedGetDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({ preferredRegion: 'US' }),
      } as never);
      await expect(ensureUserProfile('uid1', 'Tanya', 'IN')).resolves.toBe('US');
      expect(mockedSetDoc).not.toHaveBeenCalled();
    });

    it('creates a profile with normalized region for new users', async () => {
      mockedGetDoc.mockResolvedValue({
        exists: () => false,
        data: () => ({}),
      } as never);
      mockedSetDoc.mockResolvedValue(undefined as never);
      await expect(ensureUserProfile('uid2', 'Tanya', 'uk' as never)).resolves.toBe('IN');
      expect(mockedSetDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ uid: 'uid2', preferredRegion: 'IN' })
      );
    });

    it('normalizes invalid stored region codes', async () => {
      mockedGetDoc.mockResolvedValue({
        exists: () => true,
        data: () => ({ preferredRegion: 'XX' }),
      } as never);
      await expect(ensureUserProfile('uid3', 'Tanya')).resolves.toBe('IN');
    });

    it('propagates Firestore errors', async () => {
      mockedGetDoc.mockRejectedValue(new Error('firestore down'));
      await expect(ensureUserProfile('uid4', 'Tanya')).rejects.toThrow('firestore down');
    });
  });

  describe('updateUserRegionPreference', () => {
    it('writes the region preference', async () => {
      mockedUpdateDoc.mockResolvedValue(undefined as never);
      await expect(updateUserRegionPreference('uid1', 'Tanya', 'EU')).resolves.toBeUndefined();
      expect(mockedUpdateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ preferredRegion: 'EU' })
      );
    });

    it('propagates errors', async () => {
      mockedUpdateDoc.mockRejectedValue(new Error('denied'));
      await expect(updateUserRegionPreference('uid1', 'Tanya', 'IN')).rejects.toThrow('denied');
    });
  });

  describe('saveIncidentToFirestore', () => {
    it('sanitizes the document id and marks record persisted', async () => {
      mockedSetDoc.mockResolvedValue(undefined as never);
      const record = makeIncident({ incident_id: 'LB-ABC@123!' });
      const saved = await saveIncidentToFirestore('uid1', record);
      expect(saved.persistedInFirestore).toBe(true);
      expect(saved.incident_id).toBe('LB-ABC-123');
      expect(mockedSetDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ ownerId: 'uid1', incident_id: 'LB-ABC-123' })
      );
    });

    it('clamps oversized string fields', async () => {
      mockedSetDoc.mockResolvedValue(undefined as never);
      const record = makeIncident();
      record.analysis.summary = 'x'.repeat(5000);
      record.analysis.responder_briefing = 'y'.repeat(9000);
      await saveIncidentToFirestore('uid1', record);
      const payload = mockedSetDoc.mock.calls[0][1] as Record<string, unknown>;
      expect((payload.summary as string).length).toBeLessThanOrEqual(1200);
      expect((payload.responder_briefing as string).length).toBeLessThanOrEqual(2500);
    });

    it('omits invalid coordinates and people counts', async () => {
      mockedSetDoc.mockResolvedValue(undefined as never);
      const record = makeIncident();
      record.analysis.location.latitude = Number.NaN;
      record.analysis.people_affected = -4;
      await saveIncidentToFirestore('uid1', record);
      const payload = mockedSetDoc.mock.calls[0][1] as Record<string, unknown>;
      expect(payload.latitude).toBeUndefined();
      expect(payload.people_affected).toBeUndefined();
    });

    it('includes valid coordinates and people count', async () => {
      mockedSetDoc.mockResolvedValue(undefined as never);
      const record = makeIncident();
      record.analysis.location.latitude = 28.6;
      record.analysis.location.longitude = 77.2;
      record.analysis.people_affected = 3;
      await saveIncidentToFirestore('uid1', record);
      const payload = mockedSetDoc.mock.calls[0][1] as Record<string, unknown>;
      expect(payload.latitude).toBe(28.6);
      expect(payload.longitude).toBe(77.2);
      expect(payload.people_affected).toBe(3);
    });

    it('propagates Firestore errors', async () => {
      mockedSetDoc.mockRejectedValue(new Error('quota exceeded'));
      await expect(saveIncidentToFirestore('uid1', makeIncident())).rejects.toThrow(
        'quota exceeded'
      );
    });
  });

  describe('fetchUserIncidents', () => {
    const firestoreDoc = (id: string, data: Record<string, unknown>) => ({
      id,
      data: () => data,
    });

    const baseData = {
      incident_id: 'LB-1',
      ownerId: 'uid1',
      category: 'medical',
      urgency: 'high',
      status: 'active',
      summary: 'summary',
      locationAddress: 'Meerut',
      inputModalities: ['text'],
      rawNarrativeExcerpt: 'excerpt',
      urgency_reasons: ['r'],
      extracted_facts: ['f'],
      uncertain_information: [],
      missing_information: [],
      recommended_actions: ['a'],
      emergency_services: ['112'],
      confidence_notes: [],
      responder_briefing: 'brief',
      aiDisclaimer: 'disclaimer',
      createdAt: new Timestamp(1700000000),
      updatedAt: new Timestamp(1700000100),
    };

    it('maps and sorts documents by creation date descending', async () => {
      mockedGetDocs.mockResolvedValue({
        docs: [
          firestoreDoc('inc-old', { ...baseData, incident_id: 'LB-OLD', createdAt: new Timestamp(1600000000) }),
          firestoreDoc('inc-new', { ...baseData, incident_id: 'LB-NEW', createdAt: new Timestamp(1700000000) }),
        ],
      } as never);
      const items = await fetchUserIncidents('uid1');
      expect(items).toHaveLength(2);
      expect(items[0].incident_id).toBe('LB-NEW');
      expect(items[0].persistedInFirestore).toBe(true);
      expect(items[0].analysis.urgency).toBe('high');
    });

    it('filters out malformed documents', async () => {
      mockedGetDocs.mockResolvedValue({
        docs: [
          firestoreDoc('inc-good', baseData),
          firestoreDoc('inc-bad', { ...baseData, incident_id: 'LB-BAD', status: 'bogus-status' }),
        ],
      } as never);
      const items = await fetchUserIncidents('uid1');
      expect(items).toHaveLength(1);
      expect(items[0].id).toBe('inc-good');
    });

    it('normalizes unexpected category/urgency values instead of dropping records', async () => {
      mockedGetDocs.mockResolvedValue({
        docs: [firestoreDoc('inc-x', { ...baseData, category: 'weird', urgency: 'bogus' })],
      } as never);
      const items = await fetchUserIncidents('uid1');
      expect(items).toHaveLength(1);
      expect(items[0].analysis.category).toBe('other');
      expect(items[0].analysis.urgency).toBe('unknown');
    });

    it('propagates Firestore errors', async () => {
      mockedGetDocs.mockRejectedValue(new Error('permission-denied'));
      await expect(fetchUserIncidents('uid1')).rejects.toThrow('permission-denied');
    });
  });

  describe('updateIncidentStatusInFirestore', () => {
    it('sanitizes id and updates status', async () => {
      mockedUpdateDoc.mockResolvedValue(undefined as never);
      await updateIncidentStatusInFirestore('LB@123', 'resolved');
      expect(mockedDoc).toHaveBeenCalledWith(expect.anything(), 'incidents', 'LB-123');
      expect(mockedUpdateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ status: 'resolved' })
      );
    });

    it('propagates errors', async () => {
      mockedUpdateDoc.mockRejectedValue(new Error('nope'));
      await expect(updateIncidentStatusInFirestore('x', 'active')).rejects.toThrow('nope');
    });
  });

  describe('deleteIncidentFromFirestore', () => {
    it('sanitizes id and deletes', async () => {
      mockedDeleteDoc.mockResolvedValue(undefined as never);
      await deleteIncidentFromFirestore('LB@999');
      expect(mockedDeleteDoc).toHaveBeenCalled();
    });

    it('propagates errors', async () => {
      mockedDeleteDoc.mockRejectedValue(new Error('delete failed'));
      await expect(deleteIncidentFromFirestore('x')).rejects.toThrow('delete failed');
    });
  });
});
