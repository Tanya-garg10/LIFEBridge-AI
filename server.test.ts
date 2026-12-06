// @vitest-environment node
/**
 * Integration tests for the LIFEBridge AI Express API.
 * Gemini SDK is fully mocked — no network calls are made.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Express } from 'express';
import type { Server } from 'node:http';
import { AddressInfo } from 'node:net';

const geminiMock = vi.hoisted(() => ({
  generateContent: vi.fn(),
}));

vi.mock('@google/genai', () => {
  class GoogleGenAI {
    models = { generateContent: geminiMock.generateContent };
    constructor(_opts: unknown) {}
  }
  return {
    GoogleGenAI,
    ThinkingLevel: { MEDIUM: 'MEDIUM', LOW: 'LOW', HIGH: 'HIGH' },
    Type: {
      OBJECT: 'OBJECT',
      STRING: 'STRING',
      NUMBER: 'NUMBER',
      INTEGER: 'INTEGER',
      BOOLEAN: 'BOOLEAN',
      ARRAY: 'ARRAY',
    },
  };
});

const VALID_GEMINI_JSON = JSON.stringify({
  category: 'medical',
  summary: 'Person collapsed near the main market.',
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
  uncertain_information: ['Exact stall unknown'],
  missing_information: ['Age unknown'],
  recommended_actions: ['Call 112 immediately'],
  immediate_safety_guidance: ['Do not move the person'],
  who_to_contact: [
    { service: '112 Emergency', number: '112', priority: 'first', reason: 'Unified emergency number' },
  ],
  what_to_communicate: ['Landmark', 'Condition'],
  responder_needs_to_know: ['Suspected medical emergency'],
  emergency_services: ['112 Emergency Dispatch'],
  confidence_notes: ['Text-only input'],
  audio_transcript: { text: null, uncertainty_notes: [] },
  image_observations: { observations: [], caveats: [] },
  document_highlights: [],
  responder_briefing: 'Critical medical emergency near Meerut market.',
  is_life_threatening_suspected: true,
});

function geminiSuccess(model: string) {
  if (model === 'gemini-3.5-transcribe') {
    return Promise.resolve({ text: 'Person collapsed near market, please help.' });
  }
  return Promise.resolve({ text: VALID_GEMINI_JSON });
}

describe('LIFEBridge AI API', () => {
  let app: Express;
  let server: Server;
  let baseUrl: string;
  const openServers: Server[] = [];

  async function listenOn(appInstance: Express): Promise<string> {
    const srv = appInstance.listen(0, '127.0.0.1');
    openServers.push(srv);
    await new Promise<void>((resolve) => srv.once('listening', resolve));
    const { port } = srv.address() as AddressInfo;
    return `http://127.0.0.1:${port}`;
  }

  beforeAll(async () => {
    process.env.NODE_ENV = 'production'; // skip vite middleware in tests
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    const mod = await import('./server');
    app = await mod.createApp();
    baseUrl = await listenOn(app);
    server = openServers[0];
  });

  afterAll(async () => {
    await Promise.all(
      openServers.map(
        (srv) => new Promise<void>((resolve) => srv.close(() => resolve()))
      )
    );
    delete process.env.GEMINI_API_KEY;
  });

  describe('GET /api/health', () => {
    it('returns health status without exposing secrets', async () => {
      const res = await fetch(`${baseUrl}/api/health`);
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.ok).toBe(true);
      expect(body.geminiConfigured).toBe(true);
      expect(body.model).toBe('gemini-4-hydrogen');
      expect(body.transcriptionModel).toBe('gemini-3.5-transcribe');
      expect(JSON.stringify(body)).not.toContain('test-gemini-key');
    });
  });

  describe('POST /api/analyze-emergency — input validation', () => {
    it('rejects empty input with 400 EMPTY_INPUT', async () => {
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: '   ' }),
      });
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe('EMPTY_INPUT');
    });

    it('rejects unsupported audio MIME type', async () => {
      const fd = new FormData();
      fd.append('audio', new Blob(['x'], { type: 'text/plain' }), 'note.txt');
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe('UNSUPPORTED_FILE_TYPE');
    });

    it('rejects unsupported image MIME type', async () => {
      const fd = new FormData();
      fd.append('image', new Blob(['x'], { type: 'application/x-msdownload' }), 'evil.exe');
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe('UNSUPPORTED_FILE_TYPE');
    });

    it('rejects unsupported document type', async () => {
      const fd = new FormData();
      fd.append('document', new Blob(['x'], { type: 'application/x-msdownload' }), 'evil.exe');
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe('UNSUPPORTED_FILE_TYPE');
    });

    it('rejects files exceeding the 12 MB multer limit', async () => {
      const fd = new FormData();
      fd.append(
        'document',
        new Blob([new Uint8Array(13 * 1024 * 1024)], { type: 'text/plain' }),
        'huge.txt'
      );
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.code).toBe('FILE_TOO_LARGE');
    });
  });

  describe('POST /api/analyze-emergency — Gemini integration (mocked)', () => {
    beforeEach(() => {
      geminiMock.generateContent.mockReset();
      geminiMock.generateContent.mockImplementation(({ model }: { model: string }) =>
        geminiSuccess(model)
      );
    });

    it('analyzes text-only input and returns a structured incident', async () => {
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: 'A man collapsed near the main market in Meerut. He is not responding.',
          regionHint: 'IN',
        }),
      });
      expect(res.status).toBe(200);
      const { analysis } = await res.json();
      expect(analysis.incident_id).toMatch(/^LB-[A-Z0-9]+-[A-F0-9]{4}$/);
      expect(analysis.category).toBe('medical');
      expect(analysis.urgency).toBe('critical');
      expect(analysis.is_life_threatening_suspected).toBe(true);
      expect(analysis.location.latitude).toBeNull();
      expect(analysis.who_to_contact[0].number).toBe('112');
      expect(geminiMock.generateContent).toHaveBeenCalledTimes(1);
      expect(geminiMock.generateContent.mock.calls[0][0].model).toBe('gemini-4-hydrogen');
    });

    it('normalizes invalid enum values from the model', async () => {
      geminiMock.generateContent.mockResolvedValue({
        text: JSON.stringify({ ...JSON.parse(VALID_GEMINI_JSON), urgency: 'extreme', category: 'alien' }),
      });
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'something happened' }),
      });
      expect(res.status).toBe(200);
      const { analysis } = await res.json();
      expect(analysis.urgency).toBe('unknown');
      expect(analysis.category).toBe('other');
    });

    it('returns 502 GEMINI_MALFORMED_RESPONSE for non-JSON model output', async () => {
      geminiMock.generateContent.mockResolvedValue({ text: 'not json at all {{{' });
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'help' }),
      });
      expect(res.status).toBe(502);
      const body = await res.json();
      expect(body.code).toBe('GEMINI_MALFORMED_RESPONSE');
    });

    it('returns 502 EMPTY_AI_RESPONSE for empty model output', async () => {
      geminiMock.generateContent.mockResolvedValue({ text: '   ' });
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'help' }),
      });
      expect(res.status).toBe(502);
      const body = await res.json();
      expect(body.code).toBe('EMPTY_AI_RESPONSE');
    });

    it('maps Gemini 429 errors to HTTP 429', async () => {
      geminiMock.generateContent.mockRejectedValue(new Error('429 RESOURCE_EXHAUSTED'));
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'help' }),
      });
      expect(res.status).toBe(429);
      const body = await res.json();
      expect(body.code).toBe('GEMINI_API_ERROR');
    });

    it('maps Gemini auth failures to HTTP 403', async () => {
      geminiMock.generateContent.mockRejectedValue(new Error('403 PERMISSION_DENIED API_KEY_INVALID'));
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'help' }),
      });
      expect(res.status).toBe(403);
    });

    it('maps generic Gemini failures to HTTP 500', async () => {
      geminiMock.generateContent.mockRejectedValue(new Error('socket hangup'));
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'help' }),
      });
      expect(res.status).toBe(500);
    });

    it('transcribes audio first, then runs multimodal analysis', async () => {
      const fd = new FormData();
      fd.append('audio', new Blob([new Uint8Array(64)], { type: 'audio/webm' }), 'clip.webm');
      fd.append('text', 'voice note about collapse');
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(200);
      expect(geminiMock.generateContent).toHaveBeenCalledTimes(2);
      expect(geminiMock.generateContent.mock.calls[0][0].model).toBe('gemini-3.5-transcribe');
      expect(geminiMock.generateContent.mock.calls[1][0].model).toBe('gemini-4-hydrogen');
      const { analysis } = await res.json();
      expect(analysis.audio_transcript.text).toBe('Person collapsed near market, please help.');
      expect(analysis.audio_transcript.uncertainty_notes.length).toBeGreaterThan(0);
    });

    it('passes device coordinates through to the analysis', async () => {
      const fd = new FormData();
      fd.append('text', 'accident at the junction');
      fd.append('latitude', '28.6139');
      fd.append('longitude', '77.2090');
      geminiMock.generateContent.mockResolvedValue({
        text: JSON.stringify({
          ...JSON.parse(VALID_GEMINI_JSON),
          location: { address: null, latitude: null, longitude: null, location_confidence: 'device gps' },
        }),
      });
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(200);
      const { analysis } = await res.json();
      expect(analysis.location.latitude).toBeCloseTo(28.6139);
      expect(analysis.location.longitude).toBeCloseTo(77.209);
    });

    it('includes image caveat when an image is attached', async () => {
      const fd = new FormData();
      fd.append('image', new Blob([new Uint8Array(32)], { type: 'image/png' }), 'scene.png');
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(200);
      const { analysis } = await res.json();
      expect(analysis.image_observations.caveats.length).toBeGreaterThan(0);
    });

    it('handles transcription failure gracefully and still analyzes', async () => {
      geminiMock.generateContent.mockImplementation(({ model }: { model: string }) => {
        if (model === 'gemini-3.5-transcribe') {
          return Promise.reject(new Error('transcription unavailable'));
        }
        return Promise.resolve({ text: VALID_GEMINI_JSON });
      });
      const fd = new FormData();
      fd.append('audio', new Blob([new Uint8Array(64)], { type: 'audio/wav' }), 'clip.wav');
      const res = await fetch(`${baseUrl}/api/analyze-emergency`, {
        method: 'POST',
        body: fd,
      });
      expect(res.status).toBe(200);
      const { analysis } = await res.json();
      expect(analysis.audio_transcript.uncertainty_notes.join(' ')).toMatch(/best-effort|format warning/i);
    });
  });

  describe('POST /api/analyze-emergency — missing API key', () => {
    it('returns 503 GEMINI_NOT_CONFIGURED', async () => {
      vi.resetModules();
      const savedKey = process.env.GEMINI_API_KEY;
      delete process.env.GEMINI_API_KEY;
      try {
        const mod = await import('./server');
        const keylessApp = await mod.createApp();
        const keylessUrl = await listenOn(keylessApp);
        const res = await fetch(`${keylessUrl}/api/analyze-emergency`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'help me' }),
        });
        expect(res.status).toBe(503);
        const body = await res.json();
        expect(body.code).toBe('GEMINI_NOT_CONFIGURED');
      } finally {
        process.env.GEMINI_API_KEY = savedKey;
      }
    });
  });
});
