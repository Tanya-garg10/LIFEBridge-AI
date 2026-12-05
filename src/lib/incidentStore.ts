import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from './firebase';
import type {
  EmergencyAnalysisResult,
  IncidentCategory,
  IncidentRecord,
  IncidentStatus,
  IntakeModality,
  RegionCode,
  UrgencyLevel,
} from '../types/emergency';

const INCIDENTS_COLLECTION = 'incidents';
const USERS_COLLECTION = 'users';

function clampString(val: string | null | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

function clampStringList(list: string[] | undefined, maxItems: number, maxItemLen = 400): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item).trim().slice(0, maxItemLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

function sanitizeDocId(rawId: string): string {
  const cleaned = rawId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned || `LB-${Date.now().toString(36).toUpperCase()}`;
}

export async function ensureUserProfile(
  uid: string,
  displayName: string,
  preferredRegion: RegionCode = 'IN'
): Promise<RegionCode> {
  const userPath = `${USERS_COLLECTION}/${uid}`;
  try {
    const ref = doc(db, USERS_COLLECTION, uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      const region = data.preferredRegion as RegionCode;
      return region === 'IN' || region === 'US' || region === 'EU' || region === 'GLOBAL'
        ? region
        : 'IN';
    }
    await setDoc(ref, {
      uid,
      displayName: clampString(displayName || 'Responder', 120) || 'Responder',
      preferredRegion,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return preferredRegion;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function updateUserRegionPreference(
  uid: string,
  displayName: string,
  preferredRegion: RegionCode
): Promise<void> {
  const userPath = `${USERS_COLLECTION}/${uid}`;
  try {
    const ref = doc(db, USERS_COLLECTION, uid);
    await updateDoc(ref, {
      displayName: clampString(displayName || 'Responder', 120) || 'Responder',
      preferredRegion,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function saveIncidentToFirestore(
  uid: string,
  record: IncidentRecord
): Promise<IncidentRecord> {
  const safeId = sanitizeDocId(record.incident_id);
  const docPath = `${INCIDENTS_COLLECTION}/${safeId}`;
  const a = record.analysis;

  const payload: Record<string, unknown> = {
    incident_id: safeId,
    ownerId: uid,
    category: a.category,
    urgency: a.urgency,
    status: record.status,
    summary: clampString(a.summary, 1200) || 'Emergency report',
    locationAddress: clampString(a.location.address, 300),
    inputModalities: clampStringList(record.inputModalities, 6, 30),
    rawNarrativeExcerpt: clampString(record.rawNarrativeExcerpt, 2000),
    urgency_reasons: clampStringList(a.urgency_reasons, 20, 400),
    extracted_facts: clampStringList(a.extracted_facts, 25, 400),
    uncertain_information: clampStringList(a.uncertain_information, 20, 400),
    missing_information: clampStringList(a.missing_information, 20, 400),
    recommended_actions: clampStringList(a.recommended_actions, 20, 400),
    emergency_services: clampStringList(a.emergency_services, 12, 160),
    confidence_notes: clampStringList(a.confidence_notes, 15, 400),
    responder_briefing: clampString(a.responder_briefing, 2500) || 'Responder briefing generated.',
    aiDisclaimer: clampString(record.aiDisclaimer, 500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof a.location.latitude === 'number' && !Number.isNaN(a.location.latitude)) {
    payload.latitude = a.location.latitude;
  }
  if (typeof a.location.longitude === 'number' && !Number.isNaN(a.location.longitude)) {
    payload.longitude = a.location.longitude;
  }
  if (typeof a.people_affected === 'number' && Number.isInteger(a.people_affected) && a.people_affected >= 0) {
    payload.people_affected = a.people_affected;
  }

  try {
    await setDoc(doc(db, INCIDENTS_COLLECTION, safeId), payload);
    return {
      ...record,
      id: safeId,
      incident_id: safeId,
      persistedInFirestore: true,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function fetchUserIncidents(uid: string): Promise<IncidentRecord[]> {
  const colPath = INCIDENTS_COLLECTION;
  try {
    const q = query(
      collection(db, INCIDENTS_COLLECTION),
      where('ownerId', '==', uid),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const items: IncidentRecord[] = snapshot.docs.map((d) => {
      const data = d.data();
      const createdTs = data.createdAt instanceof Timestamp ? data.createdAt.toDate().toISOString() : new Date().toISOString();
      const updatedTs = data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : createdTs;
      const urgency = (data.urgency as UrgencyLevel) || 'unknown';
      const category = (data.category as IncidentCategory) || 'other';
      const analysis: EmergencyAnalysisResult = {
        incident_id: String(data.incident_id || d.id),
        category,
        summary: String(data.summary || ''),
        location: {
          address: data.locationAddress ? String(data.locationAddress) : null,
          latitude: typeof data.latitude === 'number' ? data.latitude : null,
          longitude: typeof data.longitude === 'number' ? data.longitude : null,
          location_confidence: data.locationAddress
            ? 'Loaded from saved incident record.'
            : 'No location provided.',
        },
        people_affected: typeof data.people_affected === 'number' ? data.people_affected : null,
        urgency,
        urgency_reasons: Array.isArray(data.urgency_reasons) ? data.urgency_reasons.map(String) : [],
        risk_indicators: Array.isArray(data.urgency_reasons) ? data.urgency_reasons.map(String) : [],
        extracted_facts: Array.isArray(data.extracted_facts) ? data.extracted_facts.map(String) : [],
        uncertain_information: Array.isArray(data.uncertain_information)
          ? data.uncertain_information.map(String)
          : [],
        missing_information: Array.isArray(data.missing_information)
          ? data.missing_information.map(String)
          : [],
        recommended_actions: Array.isArray(data.recommended_actions)
          ? data.recommended_actions.map(String)
          : [],
        immediate_safety_guidance: Array.isArray(data.recommended_actions)
          ? data.recommended_actions.map(String)
          : [],
        who_to_contact: [],
        what_to_communicate: [],
        responder_needs_to_know: [],
        emergency_services: Array.isArray(data.emergency_services)
          ? data.emergency_services.map(String)
          : [],
        confidence_notes: Array.isArray(data.confidence_notes) ? data.confidence_notes.map(String) : [],
        audio_transcript: { text: null, uncertainty_notes: [] },
        image_observations: { observations: [], caveats: [] },
        document_highlights: [],
        responder_briefing: String(data.responder_briefing || ''),
        is_life_threatening_suspected: urgency === 'critical',
      };

      return {
        id: d.id,
        incident_id: String(data.incident_id || d.id),
        source: 'live_ai',
        status: (data.status as IncidentStatus) || 'active',
        createdAtIso: createdTs,
        updatedAtIso: updatedTs,
        inputModalities: Array.isArray(data.inputModalities)
          ? (data.inputModalities as IntakeModality[])
          : ['text'],
        rawNarrativeExcerpt: String(data.rawNarrativeExcerpt || ''),
        aiDisclaimer: String(data.aiDisclaimer || ''),
        analysis,
        persistedInFirestore: true,
      };
    });

    return items.sort(
      (a, b) => new Date(b.createdAtIso).getTime() - new Date(a.createdAtIso).getTime()
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function updateIncidentStatusInFirestore(
  incidentId: string,
  status: IncidentStatus
): Promise<void> {
  const safeId = sanitizeDocId(incidentId);
  const docPath = `${INCIDENTS_COLLECTION}/${safeId}`;
  try {
    await updateDoc(doc(db, INCIDENTS_COLLECTION, safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteIncidentFromFirestore(incidentId: string): Promise<void> {
  const safeId = sanitizeDocId(incidentId);
  const docPath = `${INCIDENTS_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, INCIDENTS_COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}
