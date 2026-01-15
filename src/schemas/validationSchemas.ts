import { array, z } from 'zod';

// TODO: Please use ../hooks/useValidationSchemas.ts instead - they have i18n support

// Helper for optional strings (empty string or undefined treated as optional)
const optionalString = (maxLength?: number) => {
  let schema = z.string().trim();
  if (maxLength) {
    schema = schema.max(maxLength);
  }
  return schema.optional().or(z.literal(''));
};

// Helper for required strings with length constraints
const requiredString = (minLength: number, maxLength: number, message?: string) =>
  z
    .string()
    .trim()
    .min(minLength, message || `Must be at least ${minLength} characters`)
    .max(maxLength, `Must be less than ${maxLength} characters`);

export const DashboardFormSchema = z.object({
  title: requiredString(1, 255, 'Title is required'),
  description: optionalString(320),
  assignedCustomers: z
    .array(z.string())
    .min(1, 'At least one customer must be assigned')
    .max(10, 'No more than 10 customers can be assigned'),
  deviceType: array(z.string()).min(1, 'At least one device type is required'),
  deviceProfileId: requiredString(1, 255, 'Device profile is required').optional(),
});

// Define TypeScript types from schemas
export type DashboardFormData = z.infer<typeof DashboardFormSchema>;
