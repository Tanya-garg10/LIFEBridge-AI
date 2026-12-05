import type { IncidentRecord, RegionCode } from '../types/emergency';

export const MEERUT_SAMPLE_PROMPT =
  'My father suddenly collapsed at home. He is not responding properly. We are near the main market in Meerut, Uttar Pradesh. We need emergency help.';

export const AI_TRIBUTE_DISCLAIMER =
  'AI-generated preliminary triage & structured summary. Not a substitute for professional medical diagnosis or official emergency dispatch. Always call emergency services (112 in India) immediately in life-threatening situations.';

export interface HelplineDirectoryEntry {
  region: RegionCode;
  regionLabel: string;
  primaryNumber: string;
  primaryLabel: string;
  services: {
    name: string;
    number: string;
    scope: string;
  }[];
}

export const EMERGENCY_HELPLINES: Record<RegionCode, HelplineDirectoryEntry> = {
  IN: {
    region: 'IN',
    regionLabel: 'India National Emergency Response',
    primaryNumber: '112',
    primaryLabel: 'ERSS Unified Emergency Helpline',
    services: [
      { name: 'Unified Emergency (Police / Fire / Medical)', number: '112', scope: 'All-India 24x7' },
      { name: 'National Ambulance Service', number: '108', scope: 'Emergency Medical Transport' },
      { name: 'Medical / Maternal Helpline', number: '102', scope: 'Hospital & Maternal Dispatch' },
      { name: 'Fire & Rescue Services', number: '101', scope: 'Fire & Structural Rescue' },
      { name: 'Police Control Room', number: '100', scope: 'Law Enforcement & Traffic' },
      { name: 'Disaster Management (NDMA / State)', number: '1070 / 1077', scope: 'Floods, Quakes & Mass Relief' },
    ],
  },
  US: {
    region: 'US',
    regionLabel: 'United States Emergency Services',
    primaryNumber: '911',
    primaryLabel: 'Unified Emergency Dispatch',
    services: [
      { name: 'Police / Fire / EMS', number: '911', scope: 'Nationwide 24x7' },
      { name: 'Poison Control Center', number: '1-800-222-1222', scope: 'Toxicology & Overdose' },
      { name: 'Suicide & Crisis Lifeline', number: '988', scope: 'Mental Health Crisis' },
    ],
  },
  EU: {
    region: 'EU',
    regionLabel: 'European Union Emergency Services',
    primaryNumber: '112',
    primaryLabel: 'EU-Wide Emergency Number',
    services: [
      { name: 'Unified Emergency (Medical / Fire / Police)', number: '112', scope: 'All EU Member States' },
    ],
  },
  GLOBAL: {
    region: 'GLOBAL',
    regionLabel: 'International Guidance',
    primaryNumber: '112 / 911',
    primaryLabel: 'Local Emergency Dispatch',
    services: [
      { name: 'Standard GSM / International Emergency', number: '112', scope: 'Supported on most mobile networks' },
      { name: 'North America / Select Regions', number: '911', scope: 'Regional Emergency Dispatch' },
      { name: 'UK / Commonwealth Regions', number: '999', scope: 'Regional Emergency Dispatch' },
    ],
  },
};

export const MEERUT_DEMO_INCIDENT: IncidentRecord = {
  id: 'demo-meerut-collapse-01',
  incident_id: 'DEMO-LB-MEERUT-01',
  source: 'demo_simulation',
  status: 'active',
  createdAtIso: '2026-12-04T14:22:00.000Z',
  updatedAtIso: '2026-12-04T14:22:00.000Z',
  inputModalities: ['text'],
  rawNarrativeExcerpt: MEERUT_SAMPLE_PROMPT,
  aiDisclaimer: AI_TRIBUTE_DISCLAIMER,
  analysis: {
    incident_id: 'DEMO-LB-MEERUT-01',
    category: 'medical',
    summary:
      'Adult male ("father") suddenly collapsed at home and is not responding properly near the main market in Meerut, Uttar Pradesh. Potentially life-threatening medical emergency requiring immediate emergency dispatch.',
    location: {
      address: 'Near the main market, Meerut, Uttar Pradesh (exact house/street not provided)',
      latitude: null,
      longitude: null,
      location_confidence: 'Approximate landmark area provided by caller; exact street address missing.',
    },
    people_affected: 1,
    urgency: 'critical',
    urgency_reasons: [
      'Sudden collapse paired with altered or reduced responsiveness is a primary indicator of potential cardiac arrest, stroke, or acute neurological/respiratory crisis.',
      'Incomplete details must not reduce priority when loss of responsiveness is reported.',
    ],
    risk_indicators: [
      'Sudden collapse at home',
      'Not responding properly (altered consciousness / unresponsiveness)',
      'Exact street address not yet confirmed for ambulance routing',
    ],
    extracted_facts: [
      'Affected person: Caller’s father (1 person reported affected).',
      'Reported symptoms: Sudden collapse; not responding properly.',
      'Setting: Inside a home.',
      'Provided location: Near the main market in Meerut, Uttar Pradesh.',
    ],
    uncertain_information: [
      'Whether the patient is breathing normally or has a detectable pulse is unconfirmed.',
      'Underlying cause of collapse (cardiac, neurological, metabolic, or fall-related) is unknown.',
      'Exact house number, lane name, or nearest prominent landmark near the main market is not specified.',
    ],
    missing_information: [
      'Is the patient conscious, breathing normally, or gasping?',
      'Exact house/flat number, lane name, and closest landmark in Meerut.',
      'Caller phone number for ambulance callback and gate access.',
      'Patient age and known medical history (heart disease, diabetes, hypertension, medications).',
    ],
    recommended_actions: [
      'Call India Emergency Helpline 112 (or 108 Ambulance) immediately—do not delay contacting emergency services.',
      'Stay with the patient, place the phone on speaker while speaking with the 112 dispatcher, and check if the patient is breathing normally.',
      'Send someone to the nearest main lane or market entrance to guide the ambulance and provide exact house landmarks.',
      'Do not give the patient food, water, or unprescribed medication if they are not fully alert.',
    ],
    immediate_safety_guidance: [
      'Ensure the surrounding floor area is clear of sharp or hard objects.',
      'If the patient is breathing normally and uninjured from trauma, follow dispatcher guidance; avoid crowding around the airway.',
      'Follow live dispatcher instructions from 112/108 for CPR or positioning—do not attempt unguided invasive interventions.',
    ],
    who_to_contact: [
      {
        service: 'India Unified Emergency Response (ERSS)',
        number: '112',
        priority: 'Immediate',
        reason: 'Life-threatening collapse and unresponsiveness require urgent EMS dispatch.',
      },
      {
        service: 'Emergency Medical Ambulance Service',
        number: '108',
        priority: 'Immediate',
        reason: 'Direct medical transport and paramedic dispatch in Uttar Pradesh.',
      },
    ],
    what_to_communicate: [
      'State clearly: "Sudden collapse at home, person is not responding properly."',
      'Give location: "Near main market, Meerut, Uttar Pradesh" plus exact lane/house landmark.',
      'Report whether the person is breathing normally and confirm callback phone number.',
    ],
    responder_needs_to_know: [
      'Single adult male reported collapsed and poorly responsive inside residence.',
      'Landmark provided is "near main market, Meerut, Uttar Pradesh"—dispatcher should confirm exact lane/access width for ambulance.',
      'Breathing status and medical history not yet verified.',
    ],
    emergency_services: ['112 Emergency Dispatch', '108 Ambulance / EMS'],
    confidence_notes: [
      'Simulation output based on built-in demonstration scenario.',
      'Exact coordinates and street address were intentionally left null/approximate because none were provided.',
    ],
    audio_transcript: {
      text: null,
      uncertainty_notes: [],
    },
    image_observations: {
      observations: [],
      caveats: [],
    },
    document_highlights: [],
    responder_briefing:
      'CRITICAL MEDICAL ALERT (DEMO): 1 adult male collapsed at home with reduced responsiveness near main market, Meerut, UP. Exact house/lane address and breathing status pending confirmation. Advise immediate 112 / 108 EMS dispatch and callback verification.',
    is_life_threatening_suspected: true,
  },
};

export const DEMO_INCIDENTS: IncidentRecord[] = [
  MEERUT_DEMO_INCIDENT,
  {
    id: 'demo-nh58-collision-02',
    incident_id: 'DEMO-LB-ROAD-02',
    source: 'demo_simulation',
    status: 'reviewing',
    createdAtIso: '2026-12-04T11:40:00.000Z',
    updatedAtIso: '2026-12-04T12:05:00.000Z',
    inputModalities: ['text', 'image'],
    rawNarrativeExcerpt:
      'Two-wheeler and sedan collision near Partapur bypass flyover. Rider has leg laceration and looks dizzy. Traffic backing up.',
    aiDisclaimer: AI_TRIBUTE_DISCLAIMER,
    analysis: {
      incident_id: 'DEMO-LB-ROAD-02',
      category: 'road_accident',
      summary:
        'Road collision involving a two-wheeler and sedan near Partapur bypass flyover with one injured rider reporting dizziness and leg bleeding.',
      location: {
        address: 'Near Partapur bypass flyover, Meerut (approximate)',
        latitude: null,
        longitude: null,
        location_confidence: 'Highway landmark named; directional lane and kilometer marker unconfirmed.',
      },
      people_affected: 2,
      urgency: 'high',
      urgency_reasons: [
        'Active bleeding/laceration and dizziness after road trauma carry risk of shock or head injury.',
        'Highway bypass traffic creates secondary collision hazard.',
      ],
      risk_indicators: [
        'Reported dizziness following vehicle impact',
        'Leg laceration',
        'Active traffic congestion near flyover',
      ],
      extracted_facts: [
        'Vehicles involved: One two-wheeler and one sedan.',
        'Injuries reported: Rider has leg laceration and appears dizzy.',
        'Location: Near Partapur bypass flyover.',
      ],
      uncertain_information: [
        'Condition of sedan occupants is not stated.',
        'Exact direction of travel (northbound vs southbound) is unclear.',
      ],
      missing_information: [
        'Whether the rider sustained a head impact or was wearing a helmet.',
        'Exact direction/side of the Partapur flyover.',
      ],
      recommended_actions: [
        'Call 112 and 108 Ambulance immediately.',
        'Do not move the rider unnecessarily if neck or spinal pain is possible, unless threatened by oncoming traffic.',
        'Set warning lights or bystanders well ahead of the scene to prevent secondary crashes.',
      ],
      immediate_safety_guidance: [
        'Keep bystanders clear of active bypass lanes.',
        'Apply gentle direct pressure with a clean cloth only if active external bleeding is visible and safe.',
      ],
      who_to_contact: [
        {
          service: 'Unified Emergency & Highway Police',
          number: '112',
          priority: 'Immediate',
          reason: 'Coordinated medical ambulance and traffic safety response.',
        },
      ],
      what_to_communicate: [
        'Two-vehicle collision near Partapur bypass flyover, 1 injured rider with leg wound and dizziness.',
      ],
      responder_needs_to_know: [
        'Traffic obstruction reported; ambulance approach may require highway police clearance.',
      ],
      emergency_services: ['112 Emergency Dispatch', '108 Ambulance', 'Traffic Police'],
      confidence_notes: ['Simulated demonstration record for dashboard exploration.'],
      audio_transcript: { text: null, uncertainty_notes: [] },
      image_observations: {
        observations: ['Simulation placeholder: visual debris assessment would appear here for uploaded photos.'],
        caveats: ['Demo record does not include live camera verification.'],
      },
      document_highlights: [],
      responder_briefing:
        'HIGH PRIORITY ROAD COLLISION (DEMO): Two-wheeler vs sedan near Partapur bypass flyover. Rider dizzy with leg laceration; traffic hazard active. Confirm travel direction on callback.',
      is_life_threatening_suspected: false,
    },
  },
  {
    id: 'demo-warehouse-smoke-03',
    incident_id: 'DEMO-LB-FIRE-03',
    source: 'demo_simulation',
    status: 'active',
    createdAtIso: '2026-12-04T09:15:00.000Z',
    updatedAtIso: '2026-12-04T09:20:00.000Z',
    inputModalities: ['voice', 'text'],
    rawNarrativeExcerpt:
      'Thick black smoke coming from electrical panel room in ground floor textile shop, Sector 4 industrial lane.',
    aiDisclaimer: AI_TRIBUTE_DISCLAIMER,
    analysis: {
      incident_id: 'DEMO-LB-FIRE-03',
      category: 'fire',
      summary:
        'Electrical panel fire/smoke reported on ground floor of a textile shop in Sector 4 industrial lane with combustible fabric stock nearby.',
      location: {
        address: 'Sector 4 industrial lane (city not specified)',
        latitude: null,
        longitude: null,
        location_confidence: 'Sector and street type provided; city and plot number missing.',
      },
      people_affected: null,
      urgency: 'critical',
      urgency_reasons: [
        'Electrical fire inside a textile facility poses rapid flashover and toxic smoke inhalation risk.',
        'Occupancy and evacuation status are unconfirmed.',
      ],
      risk_indicators: [
        'Thick black smoke from electrical panel',
        'High fuel load (textile stock)',
        'Unknown occupancy inside building',
      ],
      extracted_facts: [
        'Origin reported: Electrical panel room on ground floor.',
        'Premises type: Textile shop in Sector 4 industrial lane.',
      ],
      uncertain_information: [
        'Whether anyone remains inside upper or rear rooms.',
        'Whether main electrical supply has been isolated.',
      ],
      missing_information: [
        'City / municipality name and plot/shop number.',
        'Confirmation that all workers have evacuated safely.',
      ],
      recommended_actions: [
        'Evacuate all personnel immediately upwind and away from smoke.',
        'Call 112 / 101 Fire & Rescue immediately.',
        'Do NOT use water on an energized electrical fire.',
      ],
      immediate_safety_guidance: [
        'Stay outside the building; do not re-enter for stock or belongings.',
        'Keep approach lanes clear for fire tenders.',
      ],
      who_to_contact: [
        {
          service: 'Fire & Rescue / Unified Emergency',
          number: '112 / 101',
          priority: 'Immediate',
          reason: 'Active smoke from electrical distribution panel in commercial textile shop.',
        },
      ],
      what_to_communicate: [
        'Electrical panel smoke in ground-floor textile shop; clarify exact city and shop number immediately.',
      ],
      responder_needs_to_know: [
        'Suspected energized electrical source + textile combustibles; isolation status unknown.',
      ],
      emergency_services: ['101 Fire & Rescue', '112 Emergency Dispatch', '108 Standby EMS'],
      confidence_notes: ['Simulated demonstration record for dashboard exploration.'],
      audio_transcript: {
        text: 'Demo voice transcript: "Thick black smoke coming from the panel room downstairs..."',
        uncertainty_notes: ['Simulated demo transcript.'],
      },
      image_observations: { observations: [], caveats: [] },
      document_highlights: [],
      responder_briefing:
        'CRITICAL FIRE ALERT (DEMO): Thick smoke from ground-floor electrical panel in Sector 4 textile shop. Occupancy and city name missing; immediate 101/112 dispatch and evacuation advised.',
      is_life_threatening_suspected: true,
    },
  },
  {
    id: 'demo-flood-waterlogging-04',
    incident_id: 'DEMO-LB-DISASTER-04',
    source: 'demo_simulation',
    status: 'resolved',
    createdAtIso: '2026-12-03T18:10:00.000Z',
    updatedAtIso: '2026-12-03T21:45:00.000Z',
    inputModalities: ['document', 'text'],
    rawNarrativeExcerpt:
      'Basement waterlogging reaching transformer gate at Green Park Block C apartments after heavy rain; elderly resident needs wheelchair assistance.',
    aiDisclaimer: AI_TRIBUTE_DISCLAIMER,
    analysis: {
      incident_id: 'DEMO-LB-DISASTER-04',
      category: 'natural_disaster',
      summary:
        'Localized urban flooding into residential basement near electrical transformer at Green Park Block C with one mobility-impaired resident requiring assistance.',
      location: {
        address: 'Green Park Block C apartments (city not specified)',
        latitude: null,
        longitude: null,
        location_confidence: 'Apartment block named; city/ward missing.',
      },
      people_affected: 1,
      urgency: 'medium',
      urgency_reasons: [
        'Standing water near electrical transformer creates electrocution risk.',
        'Resident requires wheelchair assistance for safe relocation.',
      ],
      risk_indicators: [
        'Water approaching electrical transformer equipment',
        'Mobility barrier for elderly resident',
      ],
      extracted_facts: [
        'Flooding in basement of Green Park Block C apartments.',
        'One elderly resident uses a wheelchair.',
      ],
      uncertain_information: ['Current water depth and whether power utility has shut off feeder.'],
      missing_information: ['City name and apartment floor of the resident.'],
      recommended_actions: [
        'Keep everyone out of flooded basement water near electrical panels.',
        'Contact local municipal disaster helpline (1077) or 112 and electricity utility.',
      ],
      immediate_safety_guidance: [
        'Do not wade into standing water near energized transformer enclosures.',
      ],
      who_to_contact: [
        {
          service: 'Disaster Control / Emergency',
          number: '112 / 1077',
          priority: 'Urgent',
          reason: 'Electrical hazard in flooded basement and assisted evacuation need.',
        },
      ],
      what_to_communicate: [
        'Basement flooding near transformer at Green Park Block C; mobility-impaired resident needs assistance.',
      ],
      responder_needs_to_know: [
        'Requires power isolation check before basement entry and wheelchair evacuation support.',
      ],
      emergency_services: ['112 Emergency Dispatch', '1077 Disaster Cell', 'Power Utility'],
      confidence_notes: ['Simulated resolved demonstration record.'],
      audio_transcript: { text: null, uncertainty_notes: [] },
      image_observations: { observations: [], caveats: [] },
      document_highlights: ['Demo notice excerpt: Apartment maintenance log noted pump failure at 17:55.'],
      responder_briefing:
        'MEDIUM PRIORITY FLOODING (DEMO - RESOLVED): Basement water near transformer at Green Park Block C; 1 wheelchair user assisted.',
      is_life_threatening_suspected: false,
    },
  },
];
