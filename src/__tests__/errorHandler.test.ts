import {
  ErrorCode,
  apiErrorToAppError,
  createAppError,
  getUserErrorMessage,
  handleError,
  isRecoverableError,
  requiresUserAction,
} from '../lib/errorHandler';

describe('errorHandler', () => {
  describe('createAppError', () => {
    it('creates an error with code, message and timestamp', () => {
      const err = createAppError(ErrorCode.NETWORK_ERROR, 'boom');
      expect(err.code).toBe(ErrorCode.NETWORK_ERROR);
      expect(err.message).toBe('boom');
      expect(err.timestamp).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it('captures stack trace when details is an Error', () => {
      const cause = new Error('root cause');
      const err = createAppError(ErrorCode.UNKNOWN_ERROR, 'wrapped', cause);
      expect(err.stack).toBe(cause.stack);
      expect(err.details).toBe(cause);
    });
  });

  describe('handleError', () => {
    it('passes through existing AppError-shaped objects', () => {
      const existing = createAppError(ErrorCode.FILE_TOO_LARGE, 'too big');
      expect(handleError(existing)).toBe(existing);
    });

    it('maps network errors', () => {
      const err = handleError(new Error('fetch failed: network unreachable'));
      expect(err.code).toBe(ErrorCode.NETWORK_ERROR);
    });

    it('maps timeout errors', () => {
      const err = handleError(new Error('Request timeout exceeded'));
      expect(err.code).toBe(ErrorCode.GEMINI_TIMEOUT);
    });

    it('maps permission errors', () => {
      const err = handleError(new Error('permission denied by rules'));
      expect(err.code).toBe(ErrorCode.FIRESTORE_PERMISSION_DENIED);
    });

    it('maps not-found errors', () => {
      const err = handleError(new Error('document not found'));
      expect(err.code).toBe(ErrorCode.FIRESTORE_NOT_FOUND);
    });

    it('handles plain string errors', () => {
      const err = handleError('something broke');
      expect(err.code).toBe(ErrorCode.UNKNOWN_ERROR);
      expect(err.message).toBe('something broke');
    });

    it('handles unknown error shapes', () => {
      const err = handleError({ weird: true });
      expect(err.code).toBe(ErrorCode.UNKNOWN_ERROR);
    });

    it('handles null/undefined', () => {
      expect(handleError(null).code).toBe(ErrorCode.UNKNOWN_ERROR);
      expect(handleError(undefined).code).toBe(ErrorCode.UNKNOWN_ERROR);
    });
  });

  describe('isRecoverableError', () => {
    it('returns true for transient errors', () => {
      expect(isRecoverableError(createAppError(ErrorCode.NETWORK_ERROR, 'x'))).toBe(true);
      expect(isRecoverableError(createAppError(ErrorCode.GEMINI_TIMEOUT, 'x'))).toBe(true);
      expect(isRecoverableError(createAppError(ErrorCode.OFFLINE, 'x'))).toBe(true);
    });

    it('returns false for non-transient errors', () => {
      expect(isRecoverableError(createAppError(ErrorCode.GEMINI_NOT_CONFIGURED, 'x'))).toBe(false);
      expect(isRecoverableError(createAppError(ErrorCode.FILE_TOO_LARGE, 'x'))).toBe(false);
    });
  });

  describe('requiresUserAction', () => {
    it('returns true for configuration and validation errors', () => {
      expect(requiresUserAction(createAppError(ErrorCode.GEMINI_NOT_CONFIGURED, 'x'))).toBe(true);
      expect(requiresUserAction(createAppError(ErrorCode.FIRESTORE_PERMISSION_DENIED, 'x'))).toBe(true);
      expect(requiresUserAction(createAppError(ErrorCode.EMPTY_INPUT, 'x'))).toBe(true);
      expect(requiresUserAction(createAppError(ErrorCode.FILE_TOO_LARGE, 'x'))).toBe(true);
      expect(requiresUserAction(createAppError(ErrorCode.UNSUPPORTED_FILE_TYPE, 'x'))).toBe(true);
    });

    it('returns false for transient errors', () => {
      expect(requiresUserAction(createAppError(ErrorCode.NETWORK_ERROR, 'x'))).toBe(false);
      expect(requiresUserAction(createAppError(ErrorCode.GEMINI_TIMEOUT, 'x'))).toBe(false);
    });
  });

  describe('getUserErrorMessage', () => {
    it('returns a message for every error code', () => {
      for (const code of Object.values(ErrorCode)) {
        const msg = getUserErrorMessage(createAppError(code, 'raw'));
        expect(typeof msg).toBe('string');
        expect(msg.length).toBeGreaterThan(0);
      }
    });

    it('mentions demo mode for missing configuration', () => {
      const msg = getUserErrorMessage(createAppError(ErrorCode.GEMINI_NOT_CONFIGURED, 'x'));
      expect(msg.toLowerCase()).toContain('demo');
    });
  });

  describe('apiErrorToAppError', () => {
    it('preserves server message and normalizes known codes', () => {
      const err = apiErrorToAppError(400, {
        error: 'Unsupported audio format',
        code: 'UNSUPPORTED_FILE_TYPE',
      });
      expect(err.code).toBe(ErrorCode.UNSUPPORTED_FILE_TYPE);
      expect(err.message).toBe('Unsupported audio format');
    });

    it('maps 503 without a known code to GEMINI_NOT_CONFIGURED', () => {
      const err = apiErrorToAppError(503, { error: 'no key' });
      expect(err.code).toBe(ErrorCode.GEMINI_NOT_CONFIGURED);
    });

    it('maps unknown 5xx codes to GEMINI_API_ERROR', () => {
      const err = apiErrorToAppError(500, { error: 'boom', code: 'SOMETHING_ELSE' });
      expect(err.code).toBe(ErrorCode.GEMINI_API_ERROR);
    });

    it('handles missing body', () => {
      const err = apiErrorToAppError(400, null);
      expect(err.message).toContain('400');
    });
  });
});
