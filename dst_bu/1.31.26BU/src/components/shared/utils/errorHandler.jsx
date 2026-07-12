/**
 * Error Handling Utilities
 * Centralized error handling and user-friendly messages
 */

export class AppError extends Error {
  constructor(message, code, details = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

/**
 * Error codes
 */
export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  UNAUTHORIZED: 'UNAUTHORIZED',
  SERVER_ERROR: 'SERVER_ERROR',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR'
};

/**
 * Get user-friendly error message
 */
export const getUserFriendlyMessage = (error) => {
  if (error instanceof AppError) {
    return error.message;
  }

  if (error.message) {
    // Check for common API error patterns
    if (error.message.includes('network') || error.message.includes('fetch')) {
      return 'Network error. Please check your internet connection and try again.';
    }
    
    if (error.message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }

    if (error.message.includes('401') || error.message.includes('unauthorized')) {
      return 'Your session has expired. Please log in again.';
    }

    if (error.message.includes('403') || error.message.includes('forbidden')) {
      return 'You don\'t have permission to perform this action.';
    }

    if (error.message.includes('404') || error.message.includes('not found')) {
      return 'The requested resource was not found.';
    }

    if (error.message.includes('500') || error.message.includes('server error')) {
      return 'Server error. Please try again later.';
    }

    return error.message;
  }

  return 'An unexpected error occurred. Please try again.';
};

/**
 * Handle API errors
 */
export const handleApiError = (error, context = '') => {
  console.error(`[${context}] API Error:`, error);

  const userMessage = getUserFriendlyMessage(error);
  
  return new AppError(
    userMessage,
    error.code || ERROR_CODES.UNKNOWN_ERROR,
    {
      originalError: error,
      context
    }
  );
};

/**
 * Safe async wrapper
 * Wraps async functions to catch and handle errors
 */
export const safeAsync = async (fn, context = '') => {
  try {
    return await fn();
  } catch (error) {
    throw handleApiError(error, context);
  }
};

/**
 * Retry logic for failed operations
 */
export const retryOperation = async (
  operation,
  maxRetries = 3,
  delayMs = 1000
) => {
  let lastError;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      
      if (attempt < maxRetries) {
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
      }
    }
  }

  throw lastError;
};

/**
 * Log error for debugging
 */
export const logError = (error, context = '', metadata = {}) => {
  const errorLog = {
    message: error.message,
    stack: error.stack,
    context,
    metadata,
    timestamp: new Date().toISOString(),
    userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
  };

  console.error('[Error Log]', errorLog);

  // In production, you could send this to an error tracking service
  // e.g., Sentry, LogRocket, etc.
};

/**
 * Validation error formatter
 */
export const formatValidationErrors = (errors) => {
  if (typeof errors === 'string') {
    return errors;
  }

  if (typeof errors === 'object' && Object.keys(errors).length > 0) {
    return Object.entries(errors)
      .map(([field, message]) => `${field}: ${message}`)
      .join('\n');
  }

  return 'Validation failed. Please check your inputs.';
};