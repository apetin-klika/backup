/**
 * Utility functions for transforming form data to API request format
 */

/**
 * Transforms form data for create operations (Add forms)
 * - Omits fields that are empty or undefined
 * - Required fields are always included (even if empty)
 * - Trims string values
 */
export function transformForCreate<T extends Record<string, any>>(
  formData: T,
  requiredFields: (keyof T)[] = []
): Partial<T> {
  const result: Partial<T> = {};
  
  for (const [key, value] of Object.entries(formData)) {
    const fieldKey = key as keyof T;
    
    // Always include required fields
    if (requiredFields.includes(fieldKey)) {
      result[fieldKey] = typeof value === 'string' ? value.trim() : value;
    }
    // For optional fields, only include if they have actual values
    else if (value !== null && value !== undefined && value !== '') {
      result[fieldKey] = typeof value === 'string' ? value.trim() : value;
    }
  }
  
  return result;
}

/**
 * Transforms form data for update operations (Edit forms)
 * - Empty string fields become null
 * - Required fields are never null (trimmed but kept as empty string if needed)
 * - All fields are included to allow clearing
 */
export function transformForUpdate<T extends Record<string, any>>(
  formData: T,
  requiredFields: (keyof T)[] = []
): Record<string, any> {
  const result: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(formData)) {
    const fieldKey = key as keyof T;
    
    if (typeof value === 'string') {
      const trimmedValue = value.trim();
      
      // Required fields cannot be null
      if (requiredFields.includes(fieldKey)) {
        result[key] = trimmedValue;
      }
      // Optional string fields: empty strings become null
      else {
        result[key] = trimmedValue === '' ? null : trimmedValue;
      }
    } else {
      // Non-string values (like select field IDs)
      result[key] = value === '' ? null : value;
    }
  }
  
  return result;
}