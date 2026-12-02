/* Kept apart from protocol.ts so the browser bundle doesn't pull in the request schema (zod). */

/**
 * Request limits — deliberately small. They bound cost per request and the
 * size of anything an abuser can send.
 */
export const LIMITS = {
  /** Raw request body, bytes. */
  maxBodyBytes: 8 * 1024,
  maxQuestionChars: 500,
  maxHistoryTurns: 6,
  maxHistoryChars: 1500,
  /** Passages sent to the model per request. */
  maxSources: 4,
} as const;
