import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express from 'express';
import multer from 'multer';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Initialize official Gemini SDK client once at module scope on the server
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

const aiClient = getGeminiClient();

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/mp3',
  'audio/mpeg',
  'audio/ogg',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
]);

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const ALLOWED_DOCUMENT_MIMES = new Set([
  'application/pdf',
  'text/plain',
  'text/markdown',
  'text/csv',
  'application/json',
]);

const ALLOWED_DOC_EXTENSIONS = new Set(['.pdf', '.txt', '.md', '.csv', '.json', '.log']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 12 * 1024 * 1024, // 12 MB per uploaded asset
    files: 3,
  },
});

const EMERGENCY_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      description: 'One of: medical, fire, road_accident, natural_disaster, other',
    },
    summary: {
      type: Type.STRING,
      description: 'Concise factual summary of the reported situation.',
    },
    location: {
      type: Type.OBJECT,
      properties: {
        address: {
          type: Type.STRING,
          nullable: true,
          description: 'Only the location text explicitly provided by the user. Never invent street names or cities.',
        },
        latitude: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Numeric latitude ONLY if explicitly provided in user text or device geolocation.',
        },
        longitude: {
          type: Type.NUMBER,
          nullable: true,
          description: 'Numeric longitude ONLY if explicitly provided in user text or device geolocation.',
        },
        location_confidence: {
          type: Type.STRING,
          description: 'Honest assessment of how specific or incomplete the location is.',
        },
      },
      required: ['address', 'latitude', 'longitude', 'location_confidence'],
    },
    people_affected: {
      type: Type.INTEGER,
      nullable: true,
      description: 'Number of people affected if stated or clearly countable; null if unknown.',
    },
    urgency: {
      type: Type.STRING,
      description: 'One of: critical, high, medium, low, unknown. Never downgrade life-threatening signs due to missing details.',
    },
    urgency_reasons: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Clear reasoning explaining why this priority level was assigned.',
    },
    risk_indicators: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Specific life-safety, medical, structural, or environmental risk indicators identified.',
    },
    extracted_facts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Confirmed facts directly stated in user text, voice, image, or document.',
    },
    uncertain_information: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Unverified details, ambiguities, or transcription/visual uncertainties.',
    },
    missing_information: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Important missing details responders or dispatchers will need.',
    },
    recommended_actions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Safe, actionable immediate steps prioritized by urgency.',
    },
    immediate_safety_guidance: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Safe scene-preservation and bystander safety steps without dangerous medical instructions.',
    },
    who_to_contact: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          service: { type: Type.STRING },
          number: { type: Type.STRING },
          priority: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['service', 'number', 'priority', 'reason'],
      },
    },
    what_to_communicate: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Key points the caller should state immediately when speaking to emergency dispatch.',
    },
    responder_needs_to_know: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Critical operational details for incoming first responders.',
    },
    emergency_services: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Relevant emergency service types (e.g., 112 Emergency Dispatch, 108 Ambulance).',
    },
    confidence_notes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Transparency notes on AI confidence, boundaries, and input quality.',
    },
    audio_transcript: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, nullable: true },
        uncertainty_notes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['text', 'uncertainty_notes'],
    },
    image_observations: {
      type: Type.OBJECT,
      properties: {
        observations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        caveats: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['observations', 'caveats'],
    },
    document_highlights: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    responder_briefing: {
      type: Type.STRING,
      description: 'Concise, structured briefing paragraph ready for emergency dispatchers or responders.',
    },
    is_life_threatening_suspected: {
      type: Type.BOOLEAN,
      description: 'True if symptoms, hazards, or descriptions indicate possible immediate threat to life.',
    },
  },
  required: [
    'category',
    'summary',
    'location',
    'people_affected',
    'urgency',
    'urgency_reasons',
    'risk_indicators',
    'extracted_facts',
    'uncertain_information',
    'missing_information',
    'recommended_actions',
    'immediate_safety_guidance',
    'who_to_contact',
    'what_to_communicate',
    'responder_needs_to_know',
    'emergency_services',
    'confidence_notes',
    'audio_transcript',
    'image_observations',
    'document_highlights',
    'responder_briefing',
    'is_life_threatening_suspected',
  ],
};

// Loose structural type for the Gemini JSON payload. Fields stay `unknown`
// where the normalizer performs its own runtime validation/coercion.
interface GeminiAnalysisJson {
  category?: string;
  summary?: string;
  location?: {
    address?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    location_confidence?: string;
  } | null;
  people_affected?: number | null;
  urgency?: string;
  urgency_reasons?: unknown;
  risk_indicators?: unknown;
  extracted_facts?: unknown;
  uncertain_information?: unknown;
  missing_information?: unknown;
  recommended_actions?: unknown;
  immediate_safety_guidance?: unknown;
  who_to_contact?: unknown;
  what_to_communicate?: unknown;
  responder_needs_to_know?: unknown;
  emergency_services?: unknown;
  confidence_notes?: unknown;
  audio_transcript?: {
    text?: string | null;
    uncertainty_notes?: unknown;
  } | null;
  image_observations?: {
    observations?: unknown;
    caveats?: unknown;
  } | null;
  document_highlights?: unknown;
  responder_briefing?: string;
  is_life_threatening_suspected?: boolean;
}

const SYSTEM_INSTRUCTION = `You are the LIFEBridge AI Emergency Intelligence Engine.
Your purpose is to transform unstructured, distressed human descriptions (text, voice, images, documents) into verified, structured emergency intelligence and safe response guidance.

CRITICAL SAFETY & TRUTHFULNESS RULES:
1. NEVER fabricate street addresses, landmarks, GPS coordinates, medical histories, diagnoses, emergency contact numbers, or verification results.
2. Record ONLY location details explicitly supplied by the user or device coordinates. If only a landmark or neighborhood is named (e.g. "near the main market in Meerut, Uttar Pradesh"), store that verbatim in location.address and keep latitude/longitude null unless exact numbers were explicitly provided.
3. NEVER downgrade an apparently life-threatening situation (such as collapse, unresponsiveness, breathing difficulty, chest pain, heavy bleeding, fire entrapment, or severe trauma) simply because information is incomplete.
4. For suspected medical or life-threatening emergencies—especially in India (e.g., Meerut, Uttar Pradesh, or region 'IN')—advise calling India's unified emergency number 112 (and 108 Ambulance where relevant) IMMEDIATELY. Explicitly instruct the user NOT to delay contacting emergency services while using this application.
5. Distinguish strictly between confirmed facts (directly stated or observed) vs. uncertain information vs. missing information.
6. Image analysis guard: Describe visible observations objectively, and ALWAYS include caveats explaining that an image cannot prove a medical diagnosis or confirm full scene safety.
7. Voice / audio guard: When audio is provided, note any background noise, muffled speech, language ambiguity, or transcription uncertainty clearly in audio_transcript.uncertainty_notes.
8. Medical safety guard: Never provide dangerous medical instructions, invasive procedures, medication prescriptions, unsupported diagnoses, or false reassurance.
9. Output valid JSON strictly conforming to the provided schema. Enum fields:
   - category must be one of: medical, fire, road_accident, natural_disaster, other
   - urgency must be one of: critical, high, medium, low, unknown`;

const GEMINI_REQUEST_TIMEOUT_MS = 90_000;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    ),
  ]);
}

function generateIncidentId(): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LB-${stamp}-${rand}`;
}

function normalizeCategory(val: string | undefined): 'medical' | 'fire' | 'road_accident' | 'natural_disaster' | 'other' {
  const v = (val || '').toLowerCase().trim();
  if (v === 'medical' || v === 'fire' || v === 'road_accident' || v === 'natural_disaster' || v === 'other') {
    return v;
  }
  return 'other';
}

function normalizeUrgency(val: string | undefined): 'critical' | 'high' | 'medium' | 'low' | 'unknown' {
  const v = (val || '').toLowerCase().trim();
  if (v === 'critical' || v === 'high' || v === 'medium' || v === 'low' || v === 'unknown') {
    return v;
  }
  return 'unknown';
}

export async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health and integration readiness endpoint (never exposes secrets)
  app.get('/api/health', (_req, res) => {
    const activeClient = getGeminiClient();
    res.json({
      ok: true,
      geminiConfigured: Boolean(activeClient),
      mapsConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
      model: 'gemini-4-hydrogen',
      transcriptionModel: 'gemini-3.5-transcribe',
    });
  });

  // Multimodal emergency analysis endpoint
  app.post(
    '/api/analyze-emergency',
    (req, res, next) => {
      upload.fields([
        { name: 'audio', maxCount: 1 },
        { name: 'image', maxCount: 1 },
        { name: 'document', maxCount: 1 },
      ])(req, res, (err) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({
              error: 'Uploaded file exceeds the 12 MB safety limit. Please upload a smaller file.',
              code: 'FILE_TOO_LARGE',
            });
            return;
          }
          res.status(400).json({ error: err.message, code: 'UPLOAD_ERROR' });
          return;
        }
        if (err) {
          res.status(400).json({ error: 'Invalid upload payload.', code: 'UPLOAD_ERROR' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      const client = aiClient || getGeminiClient();
      if (!client) {
        res.status(503).json({
          error:
            'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to Demo Mode to inspect the built-in demonstration scenario.',
          code: 'GEMINI_NOT_CONFIGURED',
        });
        return;
      }

      try {
        const rawText = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 8000) : '';
        const regionHint = typeof req.body?.regionHint === 'string' ? req.body.regionHint.trim().slice(0, 16) : 'IN';
        const userLocationHint =
          typeof req.body?.userLocationHint === 'string' ? req.body.userLocationHint.trim().slice(0, 300) : '';
        const latRaw = req.body?.latitude;
        const lngRaw = req.body?.longitude;
        const parsedLat = latRaw !== undefined && latRaw !== '' && !Number.isNaN(Number(latRaw)) ? Number(latRaw) : null;
        const parsedLng = lngRaw !== undefined && lngRaw !== '' && !Number.isNaN(Number(lngRaw)) ? Number(lngRaw) : null;

        const files = (req.files || {}) as Record<string, Express.Multer.File[]>;
        const audioFile = files.audio?.[0];
        const imageFile = files.image?.[0];
        const docFile = files.document?.[0];

        if (!rawText && !audioFile && !imageFile && !docFile) {
          res.status(400).json({
            error: 'Please provide at least one emergency input (text description, voice recording, image, or document).',
            code: 'EMPTY_INPUT',
          });
          return;
        }

        // Validate MIME types strictly
        if (audioFile) {
          const cleanMime = audioFile.mimetype.split(';')[0].trim().toLowerCase();
          if (!ALLOWED_AUDIO_MIMES.has(cleanMime)) {
            res.status(400).json({
              error: `Unsupported audio format (${audioFile.mimetype}). Supported formats: WEBM, WAV, MP3, OGG, M4A, FLAC.`,
              code: 'UNSUPPORTED_FILE_TYPE',
            });
            return;
          }
        }

        if (imageFile) {
          const cleanMime = imageFile.mimetype.split(';')[0].trim().toLowerCase();
          if (!ALLOWED_IMAGE_MIMES.has(cleanMime)) {
            res.status(400).json({
              error: `Unsupported image format (${imageFile.mimetype}). Supported formats: JPEG, PNG, WEBP, GIF.`,
              code: 'UNSUPPORTED_FILE_TYPE',
            });
            return;
          }
        }

        if (docFile) {
          const cleanMime = docFile.mimetype.split(';')[0].trim().toLowerCase();
          const ext = path.extname(docFile.originalname || '').toLowerCase();
          if (!ALLOWED_DOCUMENT_MIMES.has(cleanMime) && !ALLOWED_DOC_EXTENSIONS.has(ext)) {
            res.status(400).json({
              error: `Unsupported document format (${docFile.originalname || docFile.mimetype}). Supported formats: PDF, TXT, MD, CSV, JSON, LOG.`,
              code: 'UNSUPPORTED_FILE_TYPE',
            });
            return;
          }
        }

        // Step 1: If audio is present, transcribe via gemini-3.5-transcribe first with explicit uncertainty handling
        let transcriptText: string | null = null;
        const transcriptUncertaintyNotes: string[] = [];

        if (audioFile) {
          const audioMime = audioFile.mimetype.split(';')[0].trim().toLowerCase();
          const base64Audio = audioFile.buffer.toString('base64');
          try {
            const transcriptionResponse = await withTimeout(
              client.models.generateContent({
                model: 'gemini-3.5-transcribe',
                contents: {
                  parts: [
                    {
                      inlineData: {
                        mimeType: audioMime,
                        data: base64Audio,
                      },
                    },
                    {
                      text: 'Transcribe this emergency audio verbatim. If any words are muffled, cut off, or masked by background noise, mark them as [inaudible] or [uncertain] rather than guessing.',
                    },
                  ],
                },
              }),
              GEMINI_REQUEST_TIMEOUT_MS,
              'Audio transcription'
            );
            transcriptText = transcriptionResponse.text?.trim() || null;
            if (!transcriptText) {
              transcriptUncertaintyNotes.push('Audio file contained little or no intelligible speech.');
            } else if (transcriptText.includes('[inaudible]') || transcriptText.includes('[uncertain]')) {
              transcriptUncertaintyNotes.push(
                'Automated speech transcription flagged muffled or background-noise segments; verify critical details directly with caller.'
              );
            } else {
              transcriptUncertaintyNotes.push(
                'Automated speech transcription may mishear proper nouns, street names, or distressed speech—confirm verbally with caller.'
              );
            }
          } catch (transcribeErr) {
            console.warn('Transcription fallback notice:', transcribeErr instanceof Error ? transcribeErr.message : transcribeErr);
            transcriptUncertaintyNotes.push(
              'Dedicated speech-to-text returned a format warning; audio was passed directly to multimodal Gemini analysis for best-effort understanding.'
            );
          }
        }

        // Step 2: Assemble multimodal parts for Gemini 4 Hydrogen structured intelligence extraction
        const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

        const contextLines: string[] = [
          `Preferred emergency helpline region context: ${regionHint}`,
          `Device/manual location hint (only use if provided): ${userLocationHint || 'None provided'}`,
          parsedLat !== null && parsedLng !== null
            ? `Explicit device geolocation coordinates provided by user: latitude=${parsedLat}, longitude=${parsedLng}`
            : 'Explicit coordinates: None provided (keep latitude and longitude null unless stated in text/documents)',
        ];

        if (rawText) {
          contextLines.push(`\n--- USER TEXT DESCRIPTION ---\n${rawText}`);
        }

        if (transcriptText) {
          contextLines.push(`\n--- VOICE TRANSCRIPT (AUTOMATED) ---\n${transcriptText}`);
        }

        if (transcriptUncertaintyNotes.length > 0) {
          contextLines.push(`\n--- AUDIO UNCERTAINTY NOTES ---\n${transcriptUncertaintyNotes.join('\n')}`);
        }

        if (docFile) {
          const docMime = docFile.mimetype.split(';')[0].trim().toLowerCase();
          const ext = path.extname(docFile.originalname || '').toLowerCase();
          if (docMime === 'application/pdf' || ext === '.pdf') {
            parts.push({
              inlineData: {
                mimeType: 'application/pdf',
                data: docFile.buffer.toString('base64'),
              },
            });
            contextLines.push(`\n--- ATTACHED PDF DOCUMENT ---\nFilename: ${docFile.originalname}`);
          } else {
            const safeDocText = docFile.buffer.toString('utf-8').replace(/\0/g, '').slice(0, 12000);
            contextLines.push(
              `\n--- ATTACHED TEXT DOCUMENT (${docFile.originalname}) ---\n${safeDocText}`
            );
          }
        }

        if (audioFile) {
          const audioMime = audioFile.mimetype.split(';')[0].trim().toLowerCase();
          parts.push({
            inlineData: {
              mimeType: audioMime,
              data: audioFile.buffer.toString('base64'),
            },
          });
        }

        if (imageFile) {
          const imageMime = imageFile.mimetype.split(';')[0].trim().toLowerCase();
          parts.push({
            inlineData: {
              mimeType: imageMime,
              data: imageFile.buffer.toString('base64'),
            },
          });
          contextLines.push(
            `\n--- ATTACHED IMAGE (${imageFile.originalname}) ---\nAnalyze visible hazards, scene cues, or injury/damage indicators conservatively. Explicitly state caveats that images do not establish medical diagnoses or confirm emergency status.`
          );
        }

        parts.push({
          text: `${contextLines.join('\n')}\n\nAnalyze all provided inputs carefully and return the structured emergency intelligence JSON.`,
        });

        const response = await withTimeout(
          client.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: { parts },
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              responseMimeType: 'application/json',
              responseSchema: EMERGENCY_RESPONSE_SCHEMA,
              thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            },
          }),
          GEMINI_REQUEST_TIMEOUT_MS,
          'Gemini emergency analysis'
        );

        const rawJson = (response.text ?? '').trim();
        if (!rawJson) {
          res.status(502).json({
            error: 'Gemini returned an empty response. Please try again or contact emergency services directly if urgent.',
            code: 'EMPTY_AI_RESPONSE',
          });
          return;
        }

        let parsed: GeminiAnalysisJson;
        try {
          parsed = JSON.parse(rawJson) as GeminiAnalysisJson;
        } catch {
          res.status(502).json({
            error: 'Gemini returned a malformed response. Please retry the analysis.',
            code: 'GEMINI_MALFORMED_RESPONSE',
          });
          return;
        }
        const incidentId = generateIncidentId();

        // Merge server-side transcription uncertainty notes cleanly
        const mergedAudioNotes = Array.from(
          new Set([
            ...(Array.isArray(parsed.audio_transcript?.uncertainty_notes)
              ? parsed.audio_transcript.uncertainty_notes
              : []),
            ...transcriptUncertaintyNotes,
          ])
        );

        const normalizedResult = {
          incident_id: incidentId,
          category: normalizeCategory(parsed.category),
          summary: String(parsed.summary || 'Emergency incident analyzed by LIFEBridge AI.'),
          location: {
            address: parsed.location?.address ? String(parsed.location.address) : userLocationHint || null,
            latitude: typeof parsed.location?.latitude === 'number' ? parsed.location.latitude : parsedLat,
            longitude: typeof parsed.location?.longitude === 'number' ? parsed.location.longitude : parsedLng,
            location_confidence: String(
              parsed.location?.location_confidence ||
                'Location extracted strictly from user-provided details.'
            ),
          },
          people_affected: typeof parsed.people_affected === 'number' ? parsed.people_affected : null,
          urgency: normalizeUrgency(parsed.urgency),
          urgency_reasons: Array.isArray(parsed.urgency_reasons) ? parsed.urgency_reasons.map(String) : [],
          risk_indicators: Array.isArray(parsed.risk_indicators) ? parsed.risk_indicators.map(String) : [],
          extracted_facts: Array.isArray(parsed.extracted_facts) ? parsed.extracted_facts.map(String) : [],
          uncertain_information: Array.isArray(parsed.uncertain_information)
            ? parsed.uncertain_information.map(String)
            : [],
          missing_information: Array.isArray(parsed.missing_information)
            ? parsed.missing_information.map(String)
            : [],
          recommended_actions: Array.isArray(parsed.recommended_actions)
            ? parsed.recommended_actions.map(String)
            : [],
          immediate_safety_guidance: Array.isArray(parsed.immediate_safety_guidance)
            ? parsed.immediate_safety_guidance.map(String)
            : [],
          who_to_contact: Array.isArray(parsed.who_to_contact) ? parsed.who_to_contact : [],
          what_to_communicate: Array.isArray(parsed.what_to_communicate)
            ? parsed.what_to_communicate.map(String)
            : [],
          responder_needs_to_know: Array.isArray(parsed.responder_needs_to_know)
            ? parsed.responder_needs_to_know.map(String)
            : [],
          emergency_services: Array.isArray(parsed.emergency_services)
            ? parsed.emergency_services.map(String)
            : [],
          confidence_notes: Array.isArray(parsed.confidence_notes) ? parsed.confidence_notes.map(String) : [],
          audio_transcript: {
            text: parsed.audio_transcript?.text || transcriptText || null,
            uncertainty_notes: mergedAudioNotes,
          },
          image_observations: (() => {
            const observations = Array.isArray(parsed.image_observations?.observations)
              ? parsed.image_observations?.observations.map(String)
              : [];
            const modelCaveats = Array.isArray(parsed.image_observations?.caveats)
              ? parsed.image_observations?.caveats.map(String)
              : [];
            const caveats =
              modelCaveats.length > 0
                ? modelCaveats
                : imageFile
                  ? ['Image observations are preliminary visual cues only and do not prove a medical diagnosis or confirm scene safety.']
                  : [];
            return { observations, caveats };
          })(),
          document_highlights: Array.isArray(parsed.document_highlights)
            ? parsed.document_highlights.map(String)
            : [],
          responder_briefing: String(parsed.responder_briefing || ''),
          is_life_threatening_suspected: Boolean(parsed.is_life_threatening_suspected),
        };

        res.json({ analysis: normalizedResult });
      } catch (err: unknown) {
        console.error('Gemini emergency analysis error:', err);
        const message = err instanceof Error ? err.message : 'Unexpected server error while analyzing incident.';
        const status =
          message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
            ? 429
            : message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
              ? 403
              : 500;
        res.status(status).json({
          error:
            status === 403
              ? 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.'
              : status === 429
                ? 'Gemini API rate limit reached. Please retry shortly or verify quota in Settings > Secrets.'
                : message,
          code: 'GEMINI_API_ERROR',
        });
      }
    }
  );

  // Vite dev middleware or static production build serving
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      // SPA fallback: serve index.html for any unmatched GET route so deep
      // links keep working in production (Express 4 compatible).
      app.use((req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LIFEBridge AI server running on http://0.0.0.0:${PORT}`);
  });
}

const isDirectRun =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
