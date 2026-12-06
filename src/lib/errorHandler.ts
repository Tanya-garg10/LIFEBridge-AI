/**
 * Centralized error handling utilities for LIFEBridge AI
 */

export enum ErrorCode {
  // API Errors
  GEMINI_NOT_CONFIGURED = 'GEMINI_NOT_CONFIGURED',
  GEMINI_API_ERROR = 'GEMINI_API_ERROR',
  GEMINI_TIMEOUT = 'GEMINI_TIMEOUT',
  GEMINI_MALFORMED_RESPONSE = 'GEMINI_MALFORMED_RESPONSE',

  // File Upload Errors
  FILE_TOO_LARGE = 'FILE_TOO_LARGE',
  UNSUPPORTED_FILE_TYPE = 'UNSUPPORTED_FILE_TYPE',
  UPLOAD_ERROR = 'UPLOAD_ERROR',
  EMPTY_INPUT = 'EMPTY_INPUT',

  // Firestore Errors
  FIRESTORE_PERMISSION_DENIED = 'FIRESTORE_PERMISSION_DENIED',
  FIRESTORE_NOT_FOUND = 'FIRESTORE_NOT_FOUND',
  FIRESTORE_CONFLICT = 'FIRESTORE_CONFLICT',
  FIRESTORE_UNKNOWN = 'FIRESTORE_UNKNOWN',

  // Validation Errors
  INVALID_INPUT = 'INVALID_INPUT',
  VALIDATION_FAILED = 'VALIDATION_FAILED',

  // Network Errors
  NETWORK_ERROR = 'NETWORK_ERROR',
  OFFLINE = 'OFFLINE',

  // Unknown Errors
  UNKNOWN_ERROR = 'UNKNOWN_ERROR',
}

export interface AppError {
  code: ErrorCode;
  message: string;
  details?: unknown;
  stack?: string;
  timestamp: string;
}

/**
 * Creates a standardized error object
 */
export function createAppError(
  code: ErrorCode,
  message: string,
  details?: unknown
): AppError {
  const error: AppError = {
    code,
    message,
    details,
    timestamp: new Date().toISOString(),
  };

  if (details instanceof Error) {
    error.stack = details.stack;
  }

  return error;
}

/**
 * Handles an error and returns a user-friendly message
 */
export function handleError(error: unknown, context?: string): AppError {
  console.error(`Error${context ? ` in ${context}` : ''}:`, error);

  if (error && typeof error === 'object' && 'code' in error && 'message' in error) {
    return error as AppError;
  }

  if (error instanceof Error) {
    // Map common error messages to error codes
    const message = error.message.toLowerCase();

    if (message.includes('network') || message.includes('fetch')) {
      return createAppError(ErrorCode.NETWORK_ERROR, 'Network error. Please check your connection.', error);
    }

    if (message.includes('timeout')) {
      return createAppError(ErrorCode.GEMINI_TIMEOUT, 'Request timed out. Please try again.', error);
    }

    if (message.includes('permission')) {
      return createAppError(ErrorCode.FIRESTORE_PERMISSION_DENIED, 'Permission denied. Check your authentication.', error);
    }

    if (message.includes('not found')) {
      return createAppError(ErrorCode.FIRESTORE_NOT_FOUND, 'Resource not found.', error);
    }

    return createAppError(ErrorCode.UNKNOWN_ERROR, error.message, error);
  }

  if (typeof error === 'string') {
    return createAppError(ErrorCode.UNKNOWN_ERROR, error, error);
  }

  return createAppError(ErrorCode.UNKNOWN_ERROR, 'An unknown error occurred.', error);
}

/**
 * Converts an API error response body into a standardized AppError.
 * Preserves the server-provided message while normalizing the code.
 */
export function apiErrorToAppError(
  status: number,
  body: { error?: string; code?: string } | null | undefined
): AppError {
  const rawCode = body?.code;
  const code =
    rawCode && (Object.values(ErrorCode) as string[]).includes(rawCode)
      ? (rawCode as ErrorCode)
      : status === 503
        ? ErrorCode.GEMINI_NOT_CONFIGURED
        : status >= 500
          ? ErrorCode.GEMINI_API_ERROR
          : ErrorCode.UNKNOWN_ERROR;

  return createAppError(
    code,
    body?.error || `Request failed with status ${status}.`,
    { status }
  );
}

/**
 * Checks if an error is recoverable
 */
export function isRecoverableError(error: AppError): boolean {
  return [
    ErrorCode.NETWORK_ERROR,
    ErrorCode.GEMINI_TIMEOUT,
    ErrorCode.OFFLINE,
  ].includes(error.code);
}

/**
 * Checks if an error requires user action
 */
export function requiresUserAction(error: AppError): boolean {
  return [
    ErrorCode.GEMINI_NOT_CONFIGURED,
    ErrorCode.FIRESTORE_PERMISSION_DENIED,
    ErrorCode.EMPTY_INPUT,
    ErrorCode.FILE_TOO_LARGE,
    ErrorCode.UNSUPPORTED_FILE_TYPE,
  ].includes(error.code);
}

/**
 * Gets a user-friendly error message
 */
export function getUserErrorMessage(error: AppError): string {
  const userMessages: Record<ErrorCode, string> = {
    [ErrorCode.GEMINI_NOT_CONFIGURED]:
      'Gemini API is not configured. Please add your API key in settings or use demo mode.',
    [ErrorCode.GEMINI_API_ERROR]:
      'Failed to process emergency with AI. Please try again or contact support.',
    [ErrorCode.GEMINI_TIMEOUT]:
      'Analysis is taking longer than expected. Please try again.',
    [ErrorCode.GEMINI_MALFORMED_RESPONSE]:
      'Received invalid response from AI. Please try again.',
    [ErrorCode.FILE_TOO_LARGE]:
      'File size exceeds the 12 MB limit. Please upload a smaller file.',
    [ErrorCode.UNSUPPORTED_FILE_TYPE]:
      'File type not supported. Please use a supported format.',
    [ErrorCode.UPLOAD_ERROR]:
      'Failed to upload file. Please try again.',
    [ErrorCode.EMPTY_INPUT]:
      'Please provide at least one emergency input (text, voice, image, or document).',
    [ErrorCode.FIRESTORE_PERMISSION_DENIED]:
      'You do not have permission to perform this action. Please sign in.',
    [ErrorCode.FIRESTORE_NOT_FOUND]:
      'The requested resource was not found.',
    [ErrorCode.FIRESTORE_CONFLICT]:
      'A conflict occurred. Please refresh and try again.',
    [ErrorCode.FIRESTORE_UNKNOWN]:
      'A database error occurred. Please try again.',
    [ErrorCode.INVALID_INPUT]:
      'Invalid input provided. Please check your data and try again.',
    [ErrorCode.VALIDATION_FAILED]:
      'Validation failed. Please check your input and try again.',
    [ErrorCode.NETWORK_ERROR]:
      'Network error. Please check your internet connection and try again.',
    [ErrorCode.OFFLINE]:
      'You appear to be offline. Please check your connection.',
    [ErrorCode.UNKNOWN_ERROR]:
      'An unexpected error occurred. Please try again.',
  };

  return userMessages[error.code] || error.message;
}
