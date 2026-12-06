# LIFEBridge AI Test Specifications

This document outlines the comprehensive test suite for LIFEBridge AI. These specifications should be implemented using Vitest and React Testing Library.

## Test Framework Setup

```bash
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

Update `package.json`:
```json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest --coverage"
  }
}
```

Update `vite.config.ts`:
```typescript
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/__tests__/setup.ts'],
  },
});
```

---

## Phase 1: Unit Tests

### 1.1 Validation Utilities (`src/lib/validation.ts`)

#### Test: `clampString`
- [ ] Should return empty string for null/undefined
- [ ] Should trim whitespace
- [ ] Should clamp to max length
- [ ] Should handle strings shorter than max

#### Test: `clampStringList`
- [ ] Should return empty array for non-array input
- [ ] Should filter empty strings
- [ ] Should clamp array to max items
- [ ] Should clamp each item to max length
- [ ] Should convert all items to strings

#### Test: `sanitizeDocId`
- [ ] Should replace non-alphanumeric characters with hyphens
- [ ] Should clamp to 64 characters
- [ ] Should generate fallback ID if result is empty
- [ ] Should preserve valid characters

#### Test: `isValidRegionCode`
- [ ] Should return true for 'IN', 'US', 'EU', 'GLOBAL'
- [ ] Should return false for invalid codes
- [ ] Should be case-insensitive

#### Test: `normalizeRegionCode`
- [ ] Should return valid region codes unchanged
- [ ] Should normalize to uppercase
- [ ] Should default to 'IN' for invalid codes

#### Test: `isValidUrgencyLevel`
- [ ] Should return true for all valid urgency levels
- [ ] Should return false for invalid levels
- [ ] Should be case-insensitive

#### Test: `normalizeUrgencyLevel`
- [ ] Should return valid urgency levels unchanged
- [ ] Should normalize to lowercase
- [ ] Should default to 'unknown' for invalid levels

#### Test: `isValidIncidentCategory`
- [ ] Should return true for all valid categories
- [ ] Should return false for invalid categories
- [ ] Should be case-insensitive

#### Test: `normalizeIncidentCategory`
- [ ] Should return valid categories unchanged
- [ ] Should normalize to lowercase
- [ ] Should default to 'other' for invalid categories

#### Test: `validateEmergencyAnalysisResult`
- [ ] Should return null for non-object input
- [ ] Should return null for missing required fields
- [ ] Should return null for invalid location structure
- [ ] Should return null for invalid array fields
- [ ] Should return null for invalid who_to_contact structure
- [ ] Should return null for invalid audio_transcript structure
- [ ] Should return null for invalid image_observations structure
- [ ] Should return valid object for complete valid data
- [ ] Should handle partial valid data correctly

#### Test: `validateIncidentRecord`
- [ ] Should return null for non-object input
- [ ] Should return null for missing required fields
- [ ] Should return null for invalid status
- [ ] Should return null for invalid source
- [ ] Should return null for invalid analysis
- [ ] Should return valid object for complete valid data

#### Test: `validateFileSize`
- [ ] Should return true for file within limit
- [ ] Should return false for file exceeding limit
- [ ] Should handle exact limit correctly

#### Test: `validateMimeType`
- [ ] Should return true for allowed MIME types
- [ ] Should return false for disallowed MIME types
- [ ] Should clean MIME type before comparison
- [ ] Should be case-insensitive

#### Test: `validateFileExtension`
- [ ] Should return true for allowed extensions
- [ ] Should return false for disallowed extensions
- [ ] Should handle files without extensions
- [ ] Should be case-insensitive

---

### 1.2 Error Handler (`src/lib/errorHandler.ts`)

#### Test: `createAppError`
- [ ] Should create error with all required fields
- [ ] Should include stack trace for Error objects
- [ ] Should include timestamp
- [ ] Should handle details parameter

#### Test: `handleError`
- [ ] Should return AppError for Error objects
- [ ] Should map network errors correctly
- [ ] Should map timeout errors correctly
- [ ] Should map permission errors correctly
- [ ] Should map not found errors correctly
- [ ] Should handle string errors
- [ ] Should handle unknown errors
- [ ] Should log error to console

#### Test: `isRecoverableError`
- [ ] Should return true for network errors
- [ ] Should return true for timeout errors
- [ ] Should return true for offline errors
- [ ] Should return false for other errors

#### Test: `requiresUserAction`
- [ ] Should return true for configuration errors
- [ ] Should return true for permission errors
- [ ] Should return true for validation errors
- [ ] Should return false for transient errors

#### Test: `getUserErrorMessage`
- [ ] Should return user-friendly message for each error code
- [ ] Should fallback to error message for unknown codes
- [ ] Should provide actionable guidance

---

### 1.3 Utilities (`src/lib/utils.ts`)

#### Test: `debounce`
- [ ] Should delay function execution
- [ ] Should cancel previous pending execution
- [ ] Should pass arguments correctly
- [ ] Should maintain context

#### Test: `throttle`
- [ ] Should limit function execution rate
- [ ] Should execute immediately on first call
- [ ] Should pass arguments correctly

#### Test: `formatTimestamp`
- [ ] Should return "Just now" for < 1 minute
- [ ] Should return "Xm ago" for < 1 hour
- [ ] Should return "Xh ago" for < 24 hours
- [ ] Should return "Xd ago" for < 7 days
- [ ] Should return date string for older dates

#### Test: `generateId`
- [ ] Should generate unique IDs
- [ ] Should generate different IDs on consecutive calls
- [ ] Should return string

#### Test: `sleep`
- [ ] Should resolve after specified time
- [ ] Should not throw errors

#### Test: `retryWithBackoff`
- [ ] Should retry on failure
- [ ] Should use exponential backoff
- [ ] Should return result on success
- [ ] Should throw last error after max retries
- [ ] Should handle zero retries

---

### 1.4 Firebase Store (`src/lib/incidentStore.ts`)

#### Test: `ensureUserProfile`
- [ ] Should create new user profile if not exists
- [ ] Should return existing region if user exists
- [ ] Should normalize region code
- [ ] Should handle Firestore errors

#### Test: `updateUserRegionPreference`
- [ ] Should update user region preference
- [ ] Should handle Firestore errors

#### Test: `saveIncidentToFirestore`
- [ ] Should save incident with sanitized ID
- [ ] Should clamp all string fields
- [ ] Should clamp all array fields
- [ ] Should handle null coordinates correctly
- [ ] Should handle null people_affected correctly
- [ ] Should return incident with persistedInFirestore flag
- [ ] Should handle Firestore errors

#### Test: `fetchUserIncidents`
- [ ] Should fetch incidents for user
- [ ] Should limit to 50 incidents
- [ ] Should sort by creation date descending
- [ ] Should map Firestore data to IncidentRecord
- [ ] Should handle missing fields gracefully
- [ ] Should handle Firestore errors

#### Test: `updateIncidentStatusInFirestore`
- [ ] Should update incident status
- [ ] Should update timestamp
- [ ] Should sanitize incident ID
- [ ] Should handle Firestore errors

#### Test: `deleteIncidentFromFirestore`
- [ ] Should delete incident
- [ ] Should sanitize incident ID
- [ ] Should handle Firestore errors

---

### 1.5 Report Export (`src/lib/reportExport.ts`)

#### Test: `formatIncidentPlainText`
- [ ] Should format incident as plain text
- [ ] Should include all required sections
- [ ] Should handle null coordinates
- [ ] Should handle null people_affected
- [ ] Should format demo records correctly
- [ ] Should include AI disclaimer

#### Test: `downloadIncidentPdf`
- [ ] Should generate PDF
- [ ] Should include all sections
- [ ] Should handle page breaks
- [ ] Should handle demo records with warning
- [ ] Should download file with correct name

---

### 1.6 Components

#### Test: `BrandLogo`
- [ ] Should render logo SVG
- [ ] Should render full text when iconOnly=false
- [ ] Should render icon only when iconOnly=true
- [ ] Should render compact text when compact=true
- [ ] Should have correct aria-hidden attribute

#### Test: `ErrorBoundary`
- [ ] Should render children when no error
- [ ] Should catch errors and render fallback
- [ ] Should log error to console
- [ ] Should reset error state on retry

#### Test: `ToastProvider`
- [ ] Should render toasts
- [ ] Should auto-dismiss toasts
- [ ] Should allow manual dismissal
- [ ] Should render different toast tones
- [ ] Should limit number of toasts

---

## Phase 2: Integration Tests

### 2.1 API Endpoints

#### Test: `/api/health`
- [ ] Should return 200 status
- [ ] Should return geminiConfigured boolean
- [ ] Should return mapsConfigured boolean
- [ ] Should return model names
- [ ] Should not expose secrets

#### Test: `/api/analyze-emergency` - Text Only
- [ ] Should accept text input
- [ ] Should return structured analysis
- [ ] Should handle missing GEMINI_API_KEY
- [ ] Should validate input
- [ ] Should return correct urgency level
- [ ] Should include safety disclaimer

#### Test: `/api/analyze-emergency` - Audio
- [ ] Should accept audio file
- [ ] Should transcribe audio
- [ ] Should include uncertainty notes
- [ ] Should handle transcription errors
- [ ] Should validate audio MIME type
- [ ] Should enforce file size limit

#### Test: `/api/analyze-emergency` - Image
- [ ] Should accept image file
- [ ] Should analyze image
- [ ] Should include caveats
- [ ] Should validate image MIME type
- [ ] Should enforce file size limit

#### Test: `/api/analyze-emergency` - Document
- [ ] Should accept document file
- [ ] Should parse document
- [ ] Should handle PDF
- [ ] Should handle text files
- [ ] Should validate document MIME type
- [ ] Should enforce file size limit

#### Test: `/api/analyze-emergency` - Multimodal
- [ ] Should accept multiple input types
- [ ] Should combine all inputs
- [ ] Should handle mixed inputs correctly
- [ ] Should prioritize urgency based on all inputs

#### Test: `/api/analyze-emergency` - Error Cases
- [ ] Should return 400 for empty input
- [ ] Should return 400 for invalid file type
- [ ] Should return 400 for file too large
- [ ] Should return 503 for missing API key
- [ ] Should return 500 for API errors
- [ ] Should return error code in response

---

### 2.2 Firebase Integration

#### Test: Authentication Flow
- [ ] Should sign in with Google
- [ ] Should sign out
- [ ] Should persist user session
- [ ] Should handle auth errors

#### Test: Firestore Operations
- [ ] Should save incident to Firestore
- [ ] Should fetch user incidents
- [ ] Should update incident status
- [ ] Should delete incident
- [ ] Should enforce security rules
- [ ] Should handle offline state

---

## Phase 3: End-to-End Tests

### 3.1 Emergency Intake Flow

#### Test: Text Emergency Submission
- [ ] User navigates to intake page
- [ ] User enters emergency description
- [ ] User accepts consent
- [ ] User submits
- [ ] System processes with Gemini
- [ ] System displays analysis
- [ ] System saves to Firestore (if signed in)
- [ ] User can view incident in monitoring

#### Test: Voice Emergency Submission
- [ ] User navigates to intake page
- [ ] User records voice
- [ ] User stops recording
- [ ] User accepts consent
- [ ] User submits
- [ ] System transcribes audio
- [ ] System processes with Gemini
- [ ] System displays analysis with transcript

#### Test: Image Emergency Submission
- [ ] User navigates to intake page
- [ ] User uploads image
- [ ] User accepts consent
- [ ] User submits
- [ ] System analyzes image
- [ ] System displays analysis with observations

#### Test: Document Emergency Submission
- [ ] User navigates to intake page
- [ ] User uploads document
- [ ] User accepts consent
- [ ] User submits
- [ ] System parses document
- [ ] System displays analysis with highlights

#### Test: Multimodal Emergency Submission
- [ ] User provides text, voice, image, and document
- [ ] User accepts consent
- [ ] User submits
- [ ] System processes all inputs
- [ ] System displays comprehensive analysis

---

### 3.2 Emergency Safety Messaging

#### Test: Critical Urgency Warning
- [ ] System detects critical urgency
- [ ] System displays 112/108 contact information
- [ ] System emphasizes immediate action
- [ ] System does NOT claim to dispatch emergency services
- [ ] System includes safety disclaimer

#### Test: Life-Threatening Suspected
- [ ] System suspects life-threatening situation
- [ ] System includes life-threatening flag
- [ ] System provides immediate safety guidance
- [ ] System does NOT provide dangerous medical instructions

#### Test: Demo Mode Warning
- [ ] System displays demo mode indicator
- [ ] System clearly labels as simulation
- [ ] System does not present demo data as real

---

### 3.3 Error Recovery

#### Test: Gemini API Failure
- [ ] User submits emergency
- [ ] Gemini API fails
- [ ] System displays error message
- [ ] System allows retry
- [ ] System provides fallback guidance

#### Test: Network Failure
- [ ] User submits emergency
- [ ] Network fails
- [ ] System displays offline message
- [ ] System allows retry when online

#### Test: File Upload Failure
- [ ] User uploads invalid file
- [ ] System displays specific error
- [ ] System allows re-upload
- [ ] System provides guidance on valid formats

---

### 3.4 Incident Management

#### Test: Incident Status Updates
- [ ] User views incident
- [ ] User updates status to reviewing
- [ ] Status updates in UI
- [ ] Status syncs to Firestore
- [ ] User cannot update resolved incidents

#### Test: Incident Deletion
- [ ] User views incident
- [ ] User deletes incident
- [ ] Incident removed from UI
- [ ] Incident removed from Firestore
- [ ] Demo incidents cannot be deleted

#### Test: Incident Search
- [ ] User enters search query
- [ ] System filters incidents
- [ ] Search is debounced
- [ ] Results update correctly
- [ ] Clear search shows all incidents

---

### 3.5 Report Generation

#### Test: Plain Text Report
- [ ] User views incident
- [ ] User copies plain text report
- [ ] Report includes all sections
- [ ] Report is properly formatted
- [ ] Report includes disclaimer

#### Test: PDF Report
- [ ] User views incident
- [ ] User downloads PDF
- [ ] PDF file is generated
- [ ] PDF includes all sections
- [ ] PDF is properly formatted
- [ ] PDF includes disclaimer

---

## Phase 4: Performance Tests

### 4.1 Rendering Performance

#### Test: Large Incident List
- [ ] System renders 50+ incidents
- [ ] Rendering completes within 100ms
- [ ] No layout shift
- [ ] No console errors

#### Test: Component Re-renders
- [ ] SmartIntake does not re-render unnecessarily
- [ ] IncidentHistory uses virtualization for large lists
- [ ] BrandLogo is memoized
- [ ] Debounced search prevents excessive re-renders

---

### 4.2 API Performance

#### Test: Response Times
- [ ] /api/health responds within 100ms
- [ ] /api/analyze-emergency responds within 10s
- [ ] File uploads complete within reasonable time

---

## Phase 5: Security Tests

### 5.1 Input Validation

#### Test: SQL Injection Prevention
- [ ] SQL injection attempts are sanitized
- [ ] No SQL errors in logs

#### Test: XSS Prevention
- [ ] XSS attempts are sanitized
- [ ] No script execution in rendered content

#### Test: File Upload Security
- [ ] Malicious files are rejected
- [ ] File size limits are enforced
- [ ] MIME type validation works
- [ ] Extension validation works

---

### 5.2 API Security

#### Test: API Key Protection
- [ ] API keys are not exposed to client
- [ ] API keys are not in error messages
- [ ] API keys are not in logs

#### Test: Rate Limiting
- [ ] Excessive requests are throttled
- [ ] System returns 429 for rate limit exceeded

---

### 5.3 Firebase Security

#### Test: Firestore Rules
- [ ] Unauthenticated users cannot read incidents
- [ ] Users can only read their own incidents
- [ ] Users cannot modify other users' incidents
- [ ] Invalid data is rejected
- [ ] Field injection is prevented
- [ ] ID poisoning is prevented
- [ ] Timestamp forgery is prevented
- [ ] Immutable fields cannot be modified
- [ ] Terminal state mutations are prevented
- [ ] Array overflows are prevented

---

## Test Coverage Goals

- **Unit Tests**: 80%+ coverage
- **Integration Tests**: All API endpoints
- **E2E Tests**: All critical user flows
- **Security Tests**: All input vectors
- **Performance Tests**: Key metrics validated

---

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- validation.test.ts
```

---

## Test Data

Create `src/__tests__/fixtures/` directory with:
- `validIncident.json`
- `invalidIncident.json`
- `malformedAnalysis.json`
- `sampleAudio.webm`
- `sampleImage.jpg`
- `sampleDocument.pdf`
