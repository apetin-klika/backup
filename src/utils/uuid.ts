// TODO: Remove usage of this. It was just for mock data to show on a demo without a backend integration.

/**
 * Generates a UUID v4 string.
 * Uses crypto.randomUUID() if available (modern browsers, secure contexts),
 * otherwise falls back to a compatible implementation.
 */
export function generateUUID(): string {
  // Check if crypto.randomUUID is available (secure context + modern browser)
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    try {
      return crypto.randomUUID();
    } catch (error) {
      // Fall through to fallback implementation
    }
  }

  // Fallback UUID v4 implementation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
