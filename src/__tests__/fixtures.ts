import type { EmergencyAnalysisResult, IncidentRecord } from '../types/emergency';

export function makeAnalysis(
  overrides: Partial<EmergencyAnalysisResult> = {}
): EmergencyAnalysisResult {
  return {
    incident_id: 'LB-TEST-001',
    category: 'medical',
    summary: 'Person collapsed near market.',
    location: {
      address: 'Near main market, Meerut',
      latitude: null,
      longitude: null,
      location_confidence: 'Landmark-level only',
    },
    people_affected: 1,
    urgency: 'critical',
    urgency_reasons: ['Unresponsive person reported'],
    risk_indicators: ['Possible loss of consciousness'],
    extracted_facts: ['Person collapsed'],
    uncertain_information: ['Exact stall number unknown'],
    missing_information: ['Age of patient unknown'],
    recommended_actions: ['Call 112 immediately'],
    immediate_safety_guidance: ['Do not move the person'],
    who_to_contact: [
      { service: '112 Emergency', number: '112', priority: 'first', reason: 'Unified emergency' },
    ],
    what_to_communicate: ['Location landmark', 'Condition'],
    responder_needs_to_know: ['Suspected medical emergency'],
    emergency_services: ['112 Emergency Dispatch', '108 Ambulance'],
    confidence_notes: ['Text-only input'],
    audio_transcript: { text: null, uncertainty_notes: [] },
    image_observations: { observations: [], caveats: [] },
    document_highlights: [],
    responder_briefing: 'Critical medical emergency near Meerut market.',
    is_life_threatening_suspected: true,
    ...overrides,
  };
}

export function makeIncident(overrides: Partial<IncidentRecord> = {}): IncidentRecord {
  return {
    id: 'LB-TEST-001',
    incident_id: 'LB-TEST-001',
    source: 'live_ai',
    status: 'active',
    createdAtIso: new Date().toISOString(),
    updatedAtIso: new Date().toISOString(),
    inputModalities: ['text'],
    rawNarrativeExcerpt: 'person collapsed',
    aiDisclaimer: 'AI-assisted preliminary briefing.',
    analysis: makeAnalysis(),
    ...overrides,
  };
}
