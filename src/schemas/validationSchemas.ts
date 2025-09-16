import { z } from 'zod';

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

// Device validation schema based on backend SaveDeviceSchema
export const DeviceFormSchema = z.object({
  name: requiredString(3, 255, 'Name must be at least 3 characters'),
  label: optionalString(255),
  type: requiredString(1, 255, 'Type is required'),
  customerId: optionalString(),
  deviceProfileId: z.string().min(1, 'Device profile is required'),
  additionalInfo: optionalString(),
});

// Customer validation schema based on backend CustomerCreateSchema
export const CustomerFormSchema = z.object({
  title: requiredString(1, 255, 'Title is required'), // Required in backend
  name: optionalString(255),
  email: z
    .email('Invalid email format')
    .max(255, 'Email must be less than 255 characters')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .max(50)
    .optional()
    .or(z.literal(''))
    .refine((val) => {
      if (!val || val === '') return true;
      // E.164 format validation (international phone format)
      return z.string().e164().safeParse(val).success;
    }, 'Please enter a valid phone number in international format (e.g., +12345678900)'),
  address: optionalString(500),
  address2: optionalString(500),
  city: optionalString(100),
  state: optionalString(100),
  zip: z
    .string()
    .max(20)
    .optional()
    .or(z.literal(''))
    .refine((val) => {
      if (!val || val === '') return true;
      // Flexible postal code format for international use
      return /^[A-Za-z0-9\s\-]{3,10}$/.test(val);
    }, 'Please enter a valid postal/ZIP code'),
  country: optionalString(100),
  additionalInfo: optionalString(),
});

// Tenant validation schema based on backend TenantCreateSchema
export const TenantFormSchema = z.object({
  title: requiredString(1, 255, 'Title is required'), // Required in backend
  name: optionalString(255), // Optional in backend
  email: z
    .email('Invalid email format')
    .max(255, 'Email must be less than 255 characters')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .max(50)
    .optional()
    .or(z.literal(''))
    .refine((val) => {
      if (!val || val === '') return true;
      // E.164 format validation (international phone format)
      return z.string().e164().safeParse(val).success;
    }, 'Please enter a valid phone number in international format (e.g., +12345678900)'),
  region: optionalString(100),
  country: optionalString(100),
  state: optionalString(100),
  city: optionalString(100),
  address: optionalString(500),
  address2: optionalString(500),
  zip: z
    .string()
    .max(20)
    .optional()
    .or(z.literal(''))
    .refine((val) => {
      if (!val || val === '') return true;
      // Flexible postal code format for international use
      return /^[A-Za-z0-9\s\-]{3,10}$/.test(val);
    }, 'Please enter a valid postal/ZIP code'),
  additionalInfo: optionalString(),
});

export const DashboardFormSchema = z.object({
  title: requiredString(1, 255, 'Title is required'),
  description: optionalString(320),
  assignedCustomers: z
    .array(z.string())
    .min(1, 'At least one customer must be assigned')
    .max(10, 'No more than 10 customers can be assigned'),
  deviceProfileId: requiredString(1, 255, 'Device profile is required'),
});

// User validation schema based on backend CreateUserSchema
export const UserFormSchema = z.object({
  email: z.string().email('Invalid email format').max(255, 'Email must be less than 255 characters'),
  customerId: optionalString(),
  role: z.enum(['SYS_ADMIN', 'TENANT_ADMIN', 'CUSTOMER_USER'], {
    message: 'Role is required',
  }),
  firstName: requiredString(1, 255, 'First name is required'),
  lastName: requiredString(1, 255, 'Last name is required'),
  phone: z
    .string()
    .max(50)
    .optional()
    .or(z.literal(''))
    .refine((val) => {
      if (!val || val === '') return true;
      // E.164 format validation (international phone format)
      return z.string().e164().safeParse(val).success;
    }, 'Please enter a valid phone number in international format (e.g., +12345678900)'),
  preferredLanguage: z.enum(['en', 'es']).default('en'),
});

// Define TypeScript types from schemas
export type DeviceFormData = z.infer<typeof DeviceFormSchema>;
export type CustomerFormData = z.infer<typeof CustomerFormSchema>;
export type TenantFormData = z.infer<typeof TenantFormSchema>;
export type DashboardFormData = z.infer<typeof DashboardFormSchema>;
export type UserFormData = z.infer<typeof UserFormSchema>;
