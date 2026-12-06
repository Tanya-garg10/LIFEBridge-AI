/**
 * Centralized validation utilities for LIFEBridge AI
 * Provides type-safe validation for emergency data
 */

import type {
  EmergencyAnalysisResult,
  EmergencyContactGuidance,
  IncidentCategory,
  IncidentRecord,
  IncidentStatus,
  IntakeModality,
  RegionCode,
  UrgencyLevel,
} from '../types/emergency';

/**
 * Validates and clamps a string to a maximum length
 */
export function clampString(val: string | null | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

/**
 * Validates and clamps a string array
 */
export function clampStringList(
  list: string[] | undefined,
  maxItems: number,
  maxItemLen = 400
): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => String(item).trim().slice(0, maxItemLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

/**
 * Sanitizes a document ID to be Firestore-safe
 */
export function sanitizeDocId(rawId: string): string {
  const cleaned = rawId
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `LB-${Date.now().toString(36).toUpperCase()}`;
}

/**
 * Validates a region code
 */
export function isValidRegionCode(val: string): val is RegionCode {
  return val === 'IN' || val === 'US' || val === 'EU' || val === 'GLOBAL';
}

/**
 * Normalizes a region code, defaulting to 'IN' if invalid
 */
export function normalizeRegionCode(val: string | undefined): RegionCode {
  const v = (val || '').toUpperCase().trim();
  return isValidRegionCode(v) ? v : 'IN';
}

/**
 * Validates an urgency level
 */
export function isValidUrgencyLevel(val: string): val is UrgencyLevel {
  return val === 'critical' || val === 'high' || val === 'medium' || val === 'low' || val === 'unknown';
}

/**
 * Normalizes an urgency level, defaulting to 'unknown' if invalid
 */
export function normalizeUrgencyLevel(val: string | undefined): UrgencyLevel {
  const v = (val || '').toLowerCase().trim();
  return isValidUrgencyLevel(v) ? v : 'unknown';
}

/**
 * Validates an incident category
 */
export function isValidIncidentCategory(val: string): val is IncidentCategory {
  return (
    val === 'medical' ||
    val === 'fire' ||
    val === 'road_accident' ||
    val === 'natural_disaster' ||
    val === 'other'
  );
}

/**
 * Normalizes an incident category, defaulting to 'other' if invalid
 */
export function normalizeIncidentCategory(val: string | undefined): IncidentCategory {
  const v = (val || '').toLowerCase().trim();
  return isValidIncidentCategory(v) ? v : 'other';
}

/**
 * Validates an incident status
 */
export function isValidIncidentStatus(val: string): val is IncidentStatus {
  return val === 'active' || val === 'reviewing' || val === 'resolved';
}

/**
 * Validates an intake modality
 */
export function isValidIntakeModality(val: string): val is IntakeModality {
  return val === 'text' || val === 'voice' || val === 'image' || val === 'document';
}

/**
 * Validates coordinates
 */
export function isValidCoordinate(val: number | null | undefined): val is number {
  return typeof val === 'number' && !Number.isNaN(val) && val >= -90 && val <= 90;
}

/**
 * Validates longitude
 */
export function isValidLongitude(val: number | null | undefined): val is number {
  return typeof val === 'number' && !Number.isNaN(val) && val >= -180 && val <= 180;
}

/**
 * Validates people affected count
 */
export function isValidPeopleAffected(val: number | null | undefined): val is number {
  return typeof val === 'number' && Number.isInteger(val) && val >= 0;
}

/**
 * Validates an EmergencyAnalysisResult structure
 */
export function validateEmergencyAnalysisResult(data: unknown): EmergencyAnalysisResult | null {
  if (!data || typeof data !== 'object') return null;

  const d = data as Record<string, unknown>;

  // Required fields
  if (
    typeof d.incident_id !== 'string' ||
    !isValidIncidentCategory(d.category as string) ||
    typeof d.summary !== 'string' ||
    !d.location ||
    typeof d.location !== 'object' ||
    !isValidUrgencyLevel(d.urgency as string)
  ) {
    return null;
  }

  // Validate location
  const loc = d.location as Record<string, unknown>;
  if (
    (loc.address !== null && loc.address !== undefined && typeof loc.address !== 'string') ||
    typeof loc.location_confidence !== 'string'
  ) {
    return null;
  }

  // Coordinates may arrive as numbers or numeric strings; anything else,
  // or a value outside the valid range, invalidates the payload.
  const parseCoordinate = (val: unknown): number | null | false => {
    if (val === null || val === undefined || val === '') return null;
    const num = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : NaN;
    return Number.isFinite(num) ? num : false;
  };
  const latitude = parseCoordinate(loc.latitude);
  const longitude = parseCoordinate(loc.longitude);
  if (latitude === false || (latitude !== null && !isValidCoordinate(latitude))) return null;
  if (longitude === false || (longitude !== null && !isValidLongitude(longitude))) return null;

  // Validate arrays
  const arrayFields = [
    'urgency_reasons',
    'risk_indicators',
    'extracted_facts',
    'uncertain_information',
    'missing_information',
    'recommended_actions',
    'immediate_safety_guidance',
    'emergency_services',
    'confidence_notes',
  ] as const;

  for (const field of arrayFields) {
    const val = d[field];
    if (val !== undefined && !Array.isArray(val)) {
      return null;
    }
  }

  // Validate who_to_contact
  if (d.who_to_contact !== undefined) {
    if (!Array.isArray(d.who_to_contact)) return null;
    for (const item of d.who_to_contact) {
      if (!item || typeof item !== 'object') return null;
      const contact = item as Record<string, unknown>;
      if (
        typeof contact.service !== 'string' ||
        typeof contact.number !== 'string' ||
        typeof contact.priority !== 'string' ||
        typeof contact.reason !== 'string'
      ) {
        return null;
      }
    }
  } else {
    // who_to_contact is required by the response schema
    return null;
  }

  // Validate audio_transcript
  if (d.audio_transcript && typeof d.audio_transcript === 'object') {
    const audio = d.audio_transcript as Record<string, unknown>;
    if (
      (audio.text !== null && typeof audio.text !== 'string') ||
      !Array.isArray(audio.uncertainty_notes)
    ) {
      return null;
    }
  } else {
    // audio_transcript is required in schema
    return null;
  }

  // Validate image_observations
  if (d.image_observations && typeof d.image_observations === 'object') {
    const img = d.image_observations as Record<string, unknown>;
    if (!Array.isArray(img.observations) || !Array.isArray(img.caveats)) {
      return null;
    }
  } else {
    // image_observations is required in schema
    return null;
  }

  // Validate other required fields
  if (
    !Array.isArray(d.what_to_communicate) ||
    !Array.isArray(d.responder_needs_to_know) ||
    typeof d.responder_briefing !== 'string' ||
    typeof d.is_life_threatening_suspected !== 'boolean'
  ) {
    return null;
  }

  // Validate document_highlights
  if (d.document_highlights !== undefined && !Array.isArray(d.document_highlights)) {
    return null;
  }

  // Return the validated data with proper typing
  return {
    incident_id: String(d.incident_id),
    category: isValidIncidentCategory(d.category as string) ? d.category as IncidentCategory : 'other',
    summary: String(d.summary),
    location: {
      address: typeof loc.address === 'string' ? loc.address : null,
      latitude,
      longitude,
      location_confidence: String(loc.location_confidence),
    },
    people_affected:
      typeof d.people_affected === 'number' && isValidPeopleAffected(d.people_affected)
        ? d.people_affected
        : null,
    urgency: isValidUrgencyLevel(d.urgency as string) ? d.urgency as UrgencyLevel : 'unknown',
    urgency_reasons: Array.isArray(d.urgency_reasons) ? d.urgency_reasons.map(String) : [],
    risk_indicators: Array.isArray(d.risk_indicators) ? d.risk_indicators.map(String) : [],
    extracted_facts: Array.isArray(d.extracted_facts) ? d.extracted_facts.map(String) : [],
    uncertain_information: Array.isArray(d.uncertain_information) ? d.uncertain_information.map(String) : [],
    missing_information: Array.isArray(d.missing_information) ? d.missing_information.map(String) : [],
    recommended_actions: Array.isArray(d.recommended_actions) ? d.recommended_actions.map(String) : [],
    immediate_safety_guidance: Array.isArray(d.immediate_safety_guidance) ? d.immediate_safety_guidance.map(String) : [],
    who_to_contact: Array.isArray(d.who_to_contact) ? d.who_to_contact as EmergencyContactGuidance[] : [],
    what_to_communicate: Array.isArray(d.what_to_communicate) ? d.what_to_communicate.map(String) : [],
    responder_needs_to_know: Array.isArray(d.responder_needs_to_know) ? d.responder_needs_to_know.map(String) : [],
    emergency_services: Array.isArray(d.emergency_services) ? d.emergency_services.map(String) : [],
    confidence_notes: Array.isArray(d.confidence_notes) ? d.confidence_notes.map(String) : [],
    audio_transcript: {
      text: d.audio_transcript && typeof d.audio_transcript === 'object' && typeof (d.audio_transcript as { text?: unknown }).text === 'string' ? (d.audio_transcript as { text: string }).text : null,
      uncertainty_notes: d.audio_transcript && typeof d.audio_transcript === 'object' && Array.isArray((d.audio_transcript as { uncertainty_notes?: unknown }).uncertainty_notes) ? (d.audio_transcript as { uncertainty_notes: unknown[] }).uncertainty_notes.map(String) : [],
    },
    image_observations: {
      observations: d.image_observations && typeof d.image_observations === 'object' && Array.isArray((d.image_observations as { observations?: unknown }).observations) ? (d.image_observations as { observations: unknown[] }).observations.map(String) : [],
      caveats: d.image_observations && typeof d.image_observations === 'object' && Array.isArray((d.image_observations as { caveats?: unknown }).caveats) ? (d.image_observations as { caveats: unknown[] }).caveats.map(String) : [],
    },
    document_highlights: Array.isArray(d.document_highlights) ? d.document_highlights.map(String) : [],
    responder_briefing: String(d.responder_briefing),
    is_life_threatening_suspected: Boolean(d.is_life_threatening_suspected),
  };
}

/**
 * Validates an IncidentRecord structure
 */
export function validateIncidentRecord(data: unknown): IncidentRecord | null {
  if (!data || typeof data !== 'object') return null;

  const d = data as Record<string, unknown>;

  if (
    typeof d.id !== 'string' ||
    typeof d.incident_id !== 'string' ||
    (d.source !== 'live_ai' && d.source !== 'demo_simulation') ||
    !isValidIncidentStatus(d.status as string) ||
    typeof d.createdAtIso !== 'string' ||
    typeof d.updatedAtIso !== 'string' ||
    !Array.isArray(d.inputModalities) ||
    typeof d.rawNarrativeExcerpt !== 'string' ||
    typeof d.aiDisclaimer !== 'string'
  ) {
    return null;
  }

  const analysis = validateEmergencyAnalysisResult(d.analysis);
  if (!analysis) return null;

  return {
    id: String(d.id),
    incident_id: String(d.incident_id),
    source: d.source === 'live_ai' || d.source === 'demo_simulation' ? d.source : 'live_ai',
    status: isValidIncidentStatus(d.status as string) ? d.status as IncidentStatus : 'active',
    createdAtIso: String(d.createdAtIso),
    updatedAtIso: String(d.updatedAtIso),
    inputModalities: Array.isArray(d.inputModalities) ? d.inputModalities as IntakeModality[] : ['text'],
    rawNarrativeExcerpt: String(d.rawNarrativeExcerpt),
    aiDisclaimer: String(d.aiDisclaimer),
    analysis,
  };
}

/**
 * Validates file size against maximum allowed
 */
export function validateFileSize(fileSize: number, maxSizeBytes: number): boolean {
  return fileSize <= maxSizeBytes;
}

/**
 * Validates MIME type against allowed types
 */
export function validateMimeType(mimeType: string, allowedTypes: Set<string>): boolean {
  const cleanMime = mimeType.split(';')[0].trim().toLowerCase();
  return allowedTypes.has(cleanMime);
}

/**
 * Validates file extension against allowed extensions
 */
export function validateFileExtension(fileName: string, allowedExtensions: Set<string>): boolean {
  const ext = fileName.toLowerCase().split('.').pop();
  return ext ? allowedExtensions.has(`.${ext}`) : false;
}
