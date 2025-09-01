import i18n from '../i18n';

interface TranslatedErrorOptions {
  translationOptions?: any;
  errorName?: string;
}

/**
 * Utility class for translating error messages in services
 * This allows us to use translations outside of React components
 */
export class ErrorTranslation {
  /**
   * Get translated error message
   * @param key - Translation key
   * @param options - Translation options (interpolation values)
   * @returns Translated string
   */
  static t(key: string, options?: any): string {
    return i18n.t(key, options) as string;
  }

  /**
   * Create a localized error with translation key
   * @param key - Translation key for the error message
   * @param options - Translation options (interpolation values)
   * @returns Error with localized message
   */
  static createError(key: string, options?: TranslatedErrorOptions): Error {
    const error = new Error(this.t(key, options?.translationOptions));
    if (options?.errorName) {
      error.name = options.errorName;
      console.log(`errorTranslation.ts error.name: ${JSON.stringify(error.name)}`);
    }
    return error;
  }
}
