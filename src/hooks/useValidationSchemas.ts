import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

export const useValidationSchemas = () => {
  const { t } = useTranslation();

  return useMemo(() => {
    const optionalString = (maxLength?: number) => {
      let schema = z.string().trim();
      if (maxLength) {
        schema = schema.max(maxLength, t('validation.maxLength', { max: maxLength }));
      }
      return schema.optional().or(z.literal(''));
    };

    const requiredString = (minLength: number, maxLength: number) =>
      z
        .string()
        .trim()
        .min(minLength, t('validation.minLength', { min: minLength }))
        .max(maxLength, t('validation.maxLength', { max: maxLength }));

    // Device validation schema based on backend SaveDeviceSchema
    const DeviceFormSchema = z.object({
      name: requiredString(3, 255),
      label: optionalString(255).refine((val) => !val || val.length >= 3, t('validation.labelMinLength')),
      type: requiredString(1, 255),
      customerId: optionalString(),
      deviceProfileId: z.string().min(1, t('validation.deviceProfileRequired')),
      additionalInfo: optionalString(),
    });

    // Customer validation schema based on backend CustomerCreateSchema
    const CustomerFormSchema = z.object({
      title: requiredString(1, 255),
      name: optionalString(255),
      email: z
        .string()
        .email(t('validation.email'))
        .max(255, t('validation.maxLength', { max: 255 }))
        .optional()
        .or(z.literal('')),
      phone: z
        .string()
        .max(50, t('validation.maxLength', { max: 50 }))
        .optional()
        .or(z.literal(''))
        .refine((val) => {
          if (!val || val === '') return true;
          // E.164 format validation (international phone format)
          return z.string().e164().safeParse(val).success;
        }, t('validation.phoneFormat')),
      address: optionalString(500),
      address2: optionalString(500),
      city: optionalString(100),
      state: optionalString(100),
      zip: z
        .string()
        .max(20, t('validation.maxLength', { max: 20 }))
        .optional()
        .or(z.literal(''))
        .refine((val) => {
          if (!val || val === '') return true;
          // Flexible postal code format for international use
          return /^[A-Za-z0-9\s\-]{3,10}$/.test(val);
        }, t('validation.zipFormat')),
      country: optionalString(100),
      additionalInfo: optionalString(),
    });

    // Tenant validation schema based on backend TenantCreateSchema
    const TenantFormSchema = z.object({
      title: requiredString(1, 255),
      name: optionalString(255),
      email: z
        .email(t('validation.email'))
        .max(255, t('validation.maxLength', { max: 255 }))
        .optional()
        .or(z.literal('')),
      phone: z
        .string()
        .max(50, t('validation.maxLength', { max: 50 }))
        .optional()
        .or(z.literal(''))
        .refine((val) => {
          if (!val || val === '') return true;
          // E.164 format validation (international phone format)
          return z.string().e164().safeParse(val).success;
        }, t('validation.phoneFormat')),
      region: optionalString(100),
      country: optionalString(100),
      state: optionalString(100),
      city: optionalString(100),
      address: optionalString(500),
      address2: optionalString(500),
      zip: z
        .string()
        .max(20, t('validation.maxLength', { max: 20 }))
        .optional()
        .or(z.literal(''))
        .refine((val) => {
          if (!val || val === '') return true;
          // Flexible postal code format for international use
          return /^[A-Za-z0-9\s\-]{3,10}$/.test(val);
        }, t('validation.zipFormat')),
      additionalInfo: optionalString(),
    });

    // User validation schema based on backend CreateUserSchema (CUSTOMER_USER))
    const UserFormSchema = z.object({
      email: z.email(t('validation.invalidEmailFormat')).max(255, t('validation.maxLength', { max: 255 })),
      customerId: optionalString(255),
      tenantId: optionalString(255),
      phone: z
        .string()
        .max(50, t('validation.maxLength', { max: 50 }))
        .optional()
        .or(z.literal(''))
        .refine((val) => {
          if (!val || val === '') return true;
          // E.164 format validation (international phone format)
          return z.string().e164().safeParse(val).success;
        }, t('validation.phoneFormat')),
      // tenantId is set automatically based on the tenant of the TENANT_ADMIN creating the user
      role: z.enum(['SYS_ADMIN', 'TENANT_ADMIN', 'CUSTOMER_MANAGER', 'CUSTOMER_USER'], {
        message: t('validation.roleRequired'),
      }),
      firstName: requiredString(1, 255),
      lastName: requiredString(1, 255),

      preferredLanguage: z.enum(['en', 'es']).default('en'),
      notificationChannels: z
        .array(z.enum(['email', 'sms']))
        .optional()
        .default([]),
    });

    // Device Profile validation schema based on backend CreateDeviceProfileSchema
    const DeviceProfileFormSchema = z.object({
      name: requiredString(2, 255),
      description: z
        .string()
        .max(320, t('validation.maxLength', { max: 320 }))
        .optional()
        .or(z.literal('')),
      profileData: z
        .string()
        .optional()
        .or(z.literal(''))
        .refine((val) => {
          if (!val || val === '') return true;
          try {
            JSON.parse(val);
            return true;
          } catch {
            return false;
          }
        }, t('validation.validJson')),
    });

    const DashboardFormSchema = z.object({
      title: requiredString(1, 255),
      description: optionalString(320),
      assignedCustomers: z
        .array(z.string())
        .min(1, t('pages.dashboards.oneCustomerAssigned'))
        .max(10, t('pages.dashboards.maxCustomerAssigned')),
      deviceType: z.array(z.string()).min(1, t('pages.dashboards.validation.deviceTypeRequired')),
      deviceProfileId: z.string().optional(),
    });

    // Device Attribute validation schema based on backend SaveAttributesSchema
    // The backend accepts: boolean, string, number, or object with boolean/string/number values
    const attributeValueSchema = z.union([
      z.boolean(),
      z.string(),
      z.number(),
      z.record(z.string(), z.union([z.boolean(), z.string(), z.number()])),
    ]);

    const AttributeFormSchema = z.object({
      key: z.string().min(1, t('pages.deviceAttributes.validation.keyRequired')).trim(),
      value: z.string().min(1, t('pages.deviceAttributes.validation.valueRequired')),
      scope: z.enum(['SERVER_SCOPE', 'SHARED_SCOPE']),
    });

    const ElevationFormSchema = z.object({
      elevation: z.string().min(1, t('pages.dashboards.elevationForm.validation.required')).trim(),
    });

    // Site validation schema
    const SiteFormSchema = z.object({
      name: requiredString(1, 255),
      customerId: z.string().min(1, t('validation.customerRequired')),
      latitude: z
        .string()
        .min(1, t('pages.sites.validation.latitudeRequired'))
        .refine(
          (val) => {
            const num = parseFloat(val);
            return !isNaN(num) && num >= -90 && num <= 90;
          },
          { message: t('pages.sites.validation.latitudeRange') },
        ),
      longitude: z
        .string()
        .min(1, t('pages.sites.validation.longitudeRequired'))
        .refine(
          (val) => {
            const num = parseFloat(val);
            return !isNaN(num) && num >= -180 && num <= 180;
          },
          { message: t('pages.sites.validation.longitudeRange') },
        ),
      notes: optionalString(1000),
    });

    const ManualGpsFormSchema = z.object({
      lat: z.coerce
        .number()
        .refine((val) => val >= -90 && val <= 90, {
          message: t('pages.dashboards.manualGpsForm.validation.latitudeRange'),
        })
        .optional(),
      lon: z.coerce
        .number()
        .refine((val) => val >= -180 && val <= 180, {
          message: t('pages.dashboards.manualGpsForm.validation.longitudeRange'),
        })
        .optional(),
      elev: z.coerce.number().optional(),
    });

    const DeviceSettingsFormSchema = z
      .object({
        externalDevice: z.boolean(),
        volConstant: z.string().trim().optional().or(z.literal('')),
        elevation: z.string().trim().optional().or(z.literal('')),
        lat: z.coerce
          .number()
          .refine((val) => val >= -90 && val <= 90, {
            message: t('pages.dashboards.manualGpsForm.validation.latitudeRange'),
          })
          .optional(),
        lon: z.coerce
          .number()
          .refine((val) => val >= -180 && val <= 180, {
            message: t('pages.dashboards.manualGpsForm.validation.longitudeRange'),
          })
          .optional(),
        elev: z.coerce.number().optional(),
      })
      .refine(
        (data) => {
          // Only validate volConstant range when externalDevice is true
          if (!data.externalDevice) return true;
          if (!data.volConstant || data.volConstant === '') return true;
          const num = parseFloat(data.volConstant);
          return !isNaN(num) && num >= 0.01 && num <= 100;
        },
        {
          message: t('validation.volConstantRange'),
          path: ['volConstant'],
        },
      );

    // Host validation regex - validates IPv4 format or DNS hostname
    // IPv4: 192.168.0.10
    // DNS: modem.example.com, device-router.local, my-modem-01
    const ipAddressRegex =
      /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
    const hostnameRegex =
      /^(?=.{1,253}$)(?!-)[a-zA-Z0-9-]{1,63}(?<!-)(?:\.(?!-)[a-zA-Z0-9-]{1,63}(?<!-))*$/;
    const hostRegex = (value: string) => ipAddressRegex.test(value) || hostnameRegex.test(value);

    // Device Network Config schema - for LWC and HWWS device profiles
    const DeviceNetworkConfigSchema = z.object({
      ipAddress: z
        .string()
        .min(1, t('validation.hostRequired'))
        .refine(hostRegex, { message: t('validation.invalidHost') }),
      primaryPort: z
        .string()
        .min(1, t('validation.portRequired'))
        .refine(
          (val) => {
            const num = parseInt(val, 10);
            return !isNaN(num) && num >= 1 && num <= 65535;
          },
          { message: t('validation.portRange') },
        ),
      fallbackIpAddress: z
        .string()
        .optional()
        .refine((val) => !val || val.trim() === '' || hostRegex(val), { message: t('validation.invalidHost') }),
      failoverPort: z
        .string()
        .optional()
        .refine(
          (val) => {
            if (!val || val.trim() === '') return true;
            const num = parseInt(val, 10);
            return !isNaN(num) && num >= 1 && num <= 65535;
          },
          { message: t('validation.portRange') },
        ),
      gpsLatitude: z
        .string()
        .min(1, t('validation.gpsLatitudeRequired'))
        .refine(
          (val) => {
            const num = parseFloat(val);
            return !isNaN(num) && num >= -90 && num <= 90;
          },
          { message: t('pages.dashboards.manualGpsForm.validation.latitudeRange') },
        ),
      gpsLongitude: z
        .string()
        .min(1, t('validation.gpsLongitudeRequired'))
        .refine(
          (val) => {
            const num = parseFloat(val);
            return !isNaN(num) && num >= -180 && num <= 180;
          },
          { message: t('pages.dashboards.manualGpsForm.validation.longitudeRange') },
        ),
    });

    // Extended Device form schema with optional network config fields
    // Network fields are always present but validated conditionally via superRefine
    const DeviceFormWithNetworkConfigSchema = DeviceFormSchema.extend({
      ipAddress: optionalString(),
      primaryPort: optionalString(),
      fallbackIpAddress: optionalString(),
      failoverPort: optionalString(),
      gpsLatitude: optionalString(),
      gpsLongitude: optionalString(),
    });

    // Factory function to create schema with conditional network validation
    // Now validates based on the Device type field directly (LWC or HWWS require network config)
    const createDeviceFormSchema = () => {
      return DeviceFormSchema.extend({
        ipAddress: optionalString(),
        primaryPort: optionalString(),
        fallbackIpAddress: optionalString(),
        failoverPort: optionalString(),
        gpsLatitude: optionalString(),
        gpsLongitude: optionalString(),
      }).superRefine((data, ctx) => {
        const deviceType = data.type;
        const needsNetwork = deviceType === 'LWC' || deviceType === 'HWWS';

        if (!needsNetwork) return;

        // Validate ipAddress (IP or hostname)
        if (!data.ipAddress || data.ipAddress.trim() === '') {
          ctx.addIssue({
            code: 'custom',
            message: t('validation.hostRequired'),
            path: ['ipAddress'],
          });
        } else if (!hostRegex(data.ipAddress)) {
          ctx.addIssue({
            code: 'custom',
            message: t('validation.invalidHost'),
            path: ['ipAddress'],
          });
        }

        // Validate primaryPort
        if (!data.primaryPort || data.primaryPort.trim() === '') {
          ctx.addIssue({
            code: 'custom',
            message: t('validation.portRequired'),
            path: ['primaryPort'],
          });
        } else {
          const port = parseInt(data.primaryPort, 10);
          if (isNaN(port) || port < 1 || port > 65535) {
            ctx.addIssue({
              code: 'custom',
              message: t('validation.portRange'),
              path: ['primaryPort'],
            });
          }
        }

        // Validate fallbackIpAddress format if provided (optional)
        const hasFallbackHost = data.fallbackIpAddress && data.fallbackIpAddress.trim() !== '';
        const hasFallbackPort = data.failoverPort && data.failoverPort.trim() !== '';
        
        if (hasFallbackHost && !hostRegex(data.fallbackIpAddress!)) {
          ctx.addIssue({
            code: 'custom',
            message: t('validation.invalidHost'),
            path: ['fallbackIpAddress'],
          });
        }

        // Validate failoverPort - required if fallbackIpAddress is provided
        if (hasFallbackHost && !hasFallbackPort) {
          ctx.addIssue({
            code: 'custom',
            message: t('validation.portRequired'),
            path: ['failoverPort'],
          });
        } else if (hasFallbackPort) {
          const port = parseInt(data.failoverPort!, 10);
          if (isNaN(port) || port < 1 || port > 65535) {
            ctx.addIssue({
              code: 'custom',
              message: t('validation.portRange'),
              path: ['failoverPort'],
            });
          }
        }

        // Validate gpsLatitude
        if (!data.gpsLatitude || data.gpsLatitude.trim() === '') {
          ctx.addIssue({
            code: 'custom',
            message: t('validation.gpsLatitudeRequired'),
            path: ['gpsLatitude'],
          });
        } else {
          const lat = parseFloat(data.gpsLatitude);
          if (isNaN(lat) || lat < -90 || lat > 90) {
            ctx.addIssue({
              code: 'custom',
              message: t('pages.dashboards.manualGpsForm.validation.latitudeRange'),
              path: ['gpsLatitude'],
            });
          }
        }

        // Validate gpsLongitude
        if (!data.gpsLongitude || data.gpsLongitude.trim() === '') {
          ctx.addIssue({
            code: 'custom',
            message: t('validation.gpsLongitudeRequired'),
            path: ['gpsLongitude'],
          });
        } else {
          const lon = parseFloat(data.gpsLongitude);
          if (isNaN(lon) || lon < -180 || lon > 180) {
            ctx.addIssue({
              code: 'custom',
              message: t('pages.dashboards.manualGpsForm.validation.longitudeRange'),
              path: ['gpsLongitude'],
            });
          }
        }
      });
    };

    return {
      DeviceFormSchema,
      CustomerFormSchema,
      TenantFormSchema,
      UserFormSchema,
      DeviceProfileFormSchema,
      DashboardFormSchema,
      AttributeFormSchema,
      attributeValueSchema,
      ElevationFormSchema,
      ManualGpsFormSchema,
      DeviceSettingsFormSchema,
      DeviceNetworkConfigSchema,
      DeviceFormWithNetworkConfigSchema,
      createDeviceFormSchema,
      ipAddressRegex,
      SiteFormSchema,
    };
  }, [t]);
};

// Define TypeScript types from schemas - these need to be inferred from the static schemas
// TODO: Think about automating this inference somehow.
export type DeviceFormData = {
  name: string;
  label?: string;
  type: string;
  customerId?: string;
  deviceProfileId: string;
  additionalInfo?: string;
};

export type DeviceNetworkConfigData = {
  ipAddress: string;
  primaryPort: string;
  fallbackIpAddress: string;
  failoverPort: string;
  gpsLatitude: string;
  gpsLongitude: string;
};

export type DeviceFormWithNetworkConfigData = DeviceFormData & Partial<DeviceNetworkConfigData>;

export type CustomerFormData = {
  title: string;
  name?: string;
  email?: string;
  phone?: string;
  address?: string;
  address2?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
  additionalInfo?: string;
};

export type TenantFormData = {
  title: string;
  name?: string;
  email?: string;
  phone?: string;
  region?: string;
  country?: string;
  state?: string;
  city?: string;
  address?: string;
  address2?: string;
  zip?: string;
  additionalInfo?: string;
};

export type UserFormData = {
  email: string;
  customerId?: string;
  tenantId?: string;
  role: 'SYS_ADMIN' | 'TENANT_ADMIN' | 'CUSTOMER_MANAGER' | 'CUSTOMER_USER';
  firstName: string;
  lastName: string;
  phone?: string;
  preferredLanguage: 'en' | 'es';
  notificationChannels?: Array<'email' | 'sms'>;
};

export type DeviceProfileFormData = {
  name: string;
  description?: string;
  isDefault?: boolean;
  profileData?: string;
};

export type AttributeFormData = {
  key: string;
  value: string;
  scope: 'SERVER_SCOPE' | 'SHARED_SCOPE';
};

export type DashboardFormData = {
  title: string;
  description?: string;
  assignedCustomers: string[];
  deviceType: string[];
  deviceProfileId?: string;
};

export type SiteFormData = {
  name: string;
  customerId: string;
  latitude: number | string;
  longitude: number | string;
  notes?: string;
};
