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
  z.string().trim()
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
  email: z.email('Invalid email format').max(255, 'Email must be less than 255 characters').optional().or(z.literal('')),
  phone: optionalString(50),
  address: optionalString(500),
  address2: optionalString(500),
  city: optionalString(100),
  state: optionalString(100),
  zip: optionalString(20),
  country: optionalString(100),
  additionalInfo: optionalString(),
});

// Tenant validation schema based on backend TenantCreateSchema
export const TenantFormSchema = z.object({
  title: requiredString(1, 255, 'Title is required'), // Required in backend
  name: optionalString(255), // Optional in backend
  email: z.email('Invalid email format').max(255, 'Email must be less than 255 characters').optional().or(z.literal('')),
  phone: optionalString(50),
  region: optionalString(100),
  country: optionalString(100),
  state: optionalString(100),
  city: optionalString(100),
  address: optionalString(500),
  address2: optionalString(500),
  zip: optionalString(20),
  additionalInfo: optionalString(),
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
  phone: z.string().optional().or(z.literal('')),
  preferredLanguage: z.enum(['en', 'es']).default('en'),
});

// Define TypeScript types from schemas
export type DeviceFormData = z.infer<typeof DeviceFormSchema>;
export type CustomerFormData = z.infer<typeof CustomerFormSchema>;
export type TenantFormData = z.infer<typeof TenantFormSchema>;
export type UserFormData = z.infer<typeof UserFormSchema>;