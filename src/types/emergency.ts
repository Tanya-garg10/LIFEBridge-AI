export type IncidentCategory =
  | 'medical'
  | 'fire'
  | 'road_accident'
  | 'natural_disaster'
  | 'other';

export type UrgencyLevel =
  | 'critical'
  | 'high'
  | 'medium'
  | 'low'
  | 'unknown';

export type IncidentStatus = 'active' | 'reviewing' | 'resolved';

export type IntakeModality = 'text' | 'voice' | 'image' | 'document';

export type RegionCode = 'IN' | 'US' | 'EU' | 'GLOBAL';

export interface EmergencyContactGuidance {
  service: string;
  number: string;
  priority: string;
  reason: string;
}

export interface EmergencyAnalysisResult {
  incident_id: string;
  category: IncidentCategory;
  summary: string;
  location: {
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    location_confidence: string;
  };
  people_affected: number | null;
  urgency: UrgencyLevel;
  urgency_reasons: string[];
  risk_indicators: string[];
  extracted_facts: string[];
  uncertain_information: string[];
  missing_information: string[];
  recommended_actions: string[];
  immediate_safety_guidance: string[];
  who_to_contact: EmergencyContactGuidance[];
  what_to_communicate: string[];
  responder_needs_to_know: string[];
  emergency_services: string[];
  confidence_notes: string[];
  audio_transcript: {
    text: string | null;
    uncertainty_notes: string[];
  };
  image_observations: {
    observations: string[];
    caveats: string[];
  };
  document_highlights: string[];
  responder_briefing: string;
  is_life_threatening_suspected: boolean;
}

export interface IncidentRecord {
  id: string;
  incident_id: string;
  source: 'live_ai' | 'demo_simulation';
  status: IncidentStatus;
  createdAtIso: string;
  updatedAtIso: string;
  inputModalities: IntakeModality[];
  rawNarrativeExcerpt: string;
  aiDisclaimer: string;
  analysis: EmergencyAnalysisResult;
  persistedInFirestore?: boolean;
}

export interface SystemHealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  mapsConfigured: boolean;
  model: string;
  transcriptionModel: string;
}
