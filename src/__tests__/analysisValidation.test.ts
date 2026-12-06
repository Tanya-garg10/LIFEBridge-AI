import {
  validateEmergencyAnalysisResult,
  validateIncidentRecord,
} from '../lib/validation';
import { makeAnalysis, makeIncident } from './fixtures';

describe('validateEmergencyAnalysisResult', () => {
  it('accepts a complete valid result', () => {
    const result = validateEmergencyAnalysisResult(makeAnalysis());
    expect(result).not.toBeNull();
    expect(result?.incident_id).toBe('LB-TEST-001');
    expect(result?.urgency).toBe('critical');
  });

  it('rejects non-object input', () => {
    expect(validateEmergencyAnalysisResult(null)).toBeNull();
    expect(validateEmergencyAnalysisResult('string')).toBeNull();
    expect(validateEmergencyAnalysisResult(42)).toBeNull();
  });

  it('rejects missing required fields', () => {
    const bad = { ...makeAnalysis(), summary: undefined };
    expect(validateEmergencyAnalysisResult(bad)).toBeNull();
  });

  it('rejects invalid category and urgency enums', () => {
    expect(
      validateEmergencyAnalysisResult(makeAnalysis({ category: 'bogus' as never }))
    ).toBeNull();
    expect(
      validateEmergencyAnalysisResult(makeAnalysis({ urgency: 'bogus' as never }))
    ).toBeNull();
  });

  it('rejects out-of-range coordinates', () => {
    const badLat = makeAnalysis();
    badLat.location.latitude = 91;
    expect(validateEmergencyAnalysisResult(badLat)).toBeNull();

    const badLng = makeAnalysis();
    badLng.location.longitude = -999;
    expect(validateEmergencyAnalysisResult(badLng)).toBeNull();
  });

  it('accepts numeric-string coordinates and coerces them', () => {
    const data = makeAnalysis() as unknown as Record<string, unknown>;
    (data.location as Record<string, unknown>).latitude = '28.6139';
    (data.location as Record<string, unknown>).longitude = '77.2090';
    const result = validateEmergencyAnalysisResult(data);
    expect(result?.location.latitude).toBeCloseTo(28.6139);
    expect(result?.location.longitude).toBeCloseTo(77.209);
  });

  it('rejects non-numeric coordinate garbage', () => {
    const data = makeAnalysis() as unknown as Record<string, unknown>;
    (data.location as Record<string, unknown>).latitude = 'north pole';
    expect(validateEmergencyAnalysisResult(data)).toBeNull();
  });

  it('coerces invalid people_affected to null', () => {
    const data = makeAnalysis() as unknown as Record<string, unknown>;
    data.people_affected = -3;
    const result = validateEmergencyAnalysisResult(data);
    expect(result).not.toBeNull();
    expect(result?.people_affected).toBeNull();
  });

  it('rejects when required nested objects are missing', () => {
    const noContacts = makeAnalysis() as unknown as Record<string, unknown>;
    delete noContacts.who_to_contact;
    expect(validateEmergencyAnalysisResult(noContacts)).toBeNull();

    const noAudio = makeAnalysis() as unknown as Record<string, unknown>;
    delete noAudio.audio_transcript;
    expect(validateEmergencyAnalysisResult(noAudio)).toBeNull();

    const noImage = makeAnalysis() as unknown as Record<string, unknown>;
    delete noImage.image_observations;
    expect(validateEmergencyAnalysisResult(noImage)).toBeNull();
  });

  it('rejects malformed who_to_contact entries', () => {
    const data = makeAnalysis() as unknown as Record<string, unknown>;
    data.who_to_contact = [{ service: '112' }];
    expect(validateEmergencyAnalysisResult(data)).toBeNull();
  });

  it('rejects non-array fields', () => {
    const data = makeAnalysis() as unknown as Record<string, unknown>;
    data.extracted_facts = 'not-an-array';
    expect(validateEmergencyAnalysisResult(data)).toBeNull();
  });

  it('tolerates missing optional array fields by defaulting to []', () => {
    const data = makeAnalysis() as unknown as Record<string, unknown>;
    delete data.risk_indicators;
    delete data.document_highlights;
    const result = validateEmergencyAnalysisResult(data);
    expect(result).not.toBeNull();
    expect(result?.risk_indicators).toEqual([]);
    expect(result?.document_highlights).toEqual([]);
  });
});

describe('validateIncidentRecord', () => {
  it('accepts a complete valid record', () => {
    expect(validateIncidentRecord(makeIncident())).not.toBeNull();
  });

  it('rejects non-object input', () => {
    expect(validateIncidentRecord(null)).toBeNull();
    expect(validateIncidentRecord([])).toBeNull();
  });

  it('rejects invalid status and source', () => {
    expect(validateIncidentRecord(makeIncident({ status: 'bogus' as never }))).toBeNull();
    expect(validateIncidentRecord(makeIncident({ source: 'telepathy' as never }))).toBeNull();
  });

  it('rejects when nested analysis is invalid', () => {
    const record = makeIncident();
    record.analysis = { ...record.analysis, urgency: 'bogus' as never };
    expect(validateIncidentRecord(record)).toBeNull();
  });

  it('rejects missing timestamps', () => {
    const record = makeIncident() as unknown as Record<string, unknown>;
    delete record.createdAtIso;
    expect(validateIncidentRecord(record)).toBeNull();
  });
});
