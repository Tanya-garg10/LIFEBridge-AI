# LIFEBridge AI

**From Human Distress to Intelligent Action.**

LIFEBridge AI is a Societal Benefit emergency intelligence platform powered by the Google Gemini API. It accepts unstructured emergency inputs across **text**, **voice recordings**, **scene images**, and **documents**, extracts confirmed facts and uncertainties without fabricating missing data, classifies risk priority, and generates responder-ready briefings and safe next-step guidance.

> **Emergency Safety Disclaimer:** LIFEBridge AI provides preliminary AI-assisted structuring and guidance only. It does not automatically dispatch emergency services and does not replace professional medical triage. In an active emergency in India, call **112** immediately (or **911** in the US/Canada).

## Core Modules

- **Landing Overview**: Platform value proposition, processing workflow, benchmark demo statistics, and one-click Meerut Medical Collapse demonstration.
- **Command Center Dashboard**: KPI metrics, Recharts category distribution, priority overview, recent incident activity, and regional emergency helpline directory.
- **Smart Emergency Intake**: Unified multimodal form with natural-language text, browser voice recording & upload (`gemini-3.5-transcribe`), image cue extraction, document parsing (PDF/TXT/CSV/MD/JSON), optional device GPS attachment, and privacy consent verification.
- **Gemini Intelligence Engine (Server-Side)**: Structured JSON schema extraction using `@google/genai` (`gemini-4-hydrogen`) with strict anti-hallucination and zero-downgrade safety rules.
- **Intelligent Risk Assessment & Action Plan**: Explains urgency rationale, separates confirmed facts from uncertain/missing details, surfaces immediate 112/108 contacts, and provides a dispatcher script.
- **Emergency Resource Locator**: Displays user-provided location context, verified regional helplines, and honest Maps API readiness without fabricating nearby facilities.
- **Structured Incident Report**: Printable briefing with one-click copy, PDF export (`jsPDF`), and share actions.
- **Incident History**: Searchable and filterable history synced to **Firebase Firestore** for signed-in Google users.

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide React, Recharts, Motion, jsPDF
- **Backend**: Node.js, Express, Multer (`server.ts` serving Vite middleware in dev and `dist/` in production)
- **AI**: `@google/genai` (`gemini-4-hydrogen`, `gemini-3.5-transcribe`)
- **Database & Auth**: Firebase Firestore & Google Authentication

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (see `.env.example`):
   - `GEMINI_API_KEY`: Server-side Google Gemini API key (never exposed to browser).
   - `VITE_GOOGLE_MAPS_API_KEY` (optional): Public browser key if enabling interactive Google Maps tiles.
3. Start the full-stack server on port `3000`:
   ```bash
   npm run dev
   ```

## Production Build & Google Cloud Run Deployment

1. Build the frontend bundle:
   ```bash
   npm run build
   ```
2. Start the production server (`NODE_ENV=production`):
   ```bash
   NODE_ENV=production npm start
   ```
3. Ensure `GEMINI_API_KEY` is configured as a Cloud Run secret/environment variable and `PORT=3000` (or Cloud Run's injected `PORT`).
