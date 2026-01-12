import React, { memo, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import type { DeviceFormWithNetworkConfigData } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField, FormSearchableSelectField } from '../common/FormField';
import { transformForUpdate } from '../../utils/formDataTransformer';
import type { Device } from '../../types/device';
import type { SaveDeviceRequest } from '../../store/api';
import { requiresNetworkConfig, getDeviceProfileCategory } from '../../constants/deviceProfiles';

// Type for update operations - id is required
type UpdateDeviceRequest = SaveDeviceRequest & { id: string };

interface EditDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (device: UpdateDeviceRequest) => void;
  device: Device | null;
  availableCustomers: Array<{ id: string; title: string }>;
  availableDeviceProfiles: Array<{ id: string; name: string; type: string }>;
}

const EditDeviceModalComponent: React.FC<EditDeviceModalProps> = ({ 
  open, 
  onClose, 
  onSave, 
  device,
  availableCustomers,
  availableDeviceProfiles
}) => {
  const { t } = useTranslation();
  const { createDeviceFormSchema } = useValidationSchemas();

  // Create schema with profile lookup function for conditional validation
  const schema = useMemo(() => 
    createDeviceFormSchema((profileId) => 
      availableDeviceProfiles.find(p => p.id === profileId)?.type
    ),
    [createDeviceFormSchema, availableDeviceProfiles]
  );
  
  // Helper to extract network config from device
  const getNetworkConfigFromDevice = (device: Device | null): { 
    ipAddress: string; 
    fallbackIpAddress: string; 
    gpsLatitude: string; 
    gpsLongitude: string;
  } => {
    // Check sirenConfig first, then lightsConfig
    const config = device?.sirenConfig || device?.lightsConfig;
    if (config) {
      return {
        ipAddress: config.primary?.host || '',
        fallbackIpAddress: config.failover?.host || '',
        gpsLatitude: config.coordinates?.latitude || '',
        gpsLongitude: config.coordinates?.longitude || '',
      };
    }
    return {
      ipAddress: '',
      fallbackIpAddress: '',
      gpsLatitude: '',
      gpsLongitude: '',
    };
  };

  const getDefaultValues = (device: Device | null): DeviceFormWithNetworkConfigData => {
    const networkConfig = getNetworkConfigFromDevice(device);
    
    if (!device) {
      return {
        name: '',
        label: '',
        type: 'unassigned',
        customerId: '',
        deviceProfileId: '',
        additionalInfo: '',
        ...networkConfig,
      };
    }
    
    return {
      name: device.name || '',
      label: device.label || '',
      type: device.type || 'unassigned',
      customerId: device.customerId || '',
      deviceProfileId: device.deviceProfileId || '',
      additionalInfo: device.additionalInfo || '',
      ...networkConfig,
    };
  };

  const { control, formState: { isValid, errors }, reset, onSubmit, trigger, setValue, watch } = useEntityForm<DeviceFormWithNetworkConfigData>({
    schema,
    defaultValues: getDefaultValues(device),
    onSubmit: async (data: DeviceFormWithNetworkConfigData) => {
      if (!device) return;
      
      const selectedProfile = availableDeviceProfiles.find(p => p.id === data.deviceProfileId);
      const profileCategory = getDeviceProfileCategory(selectedProfile?.type);
      const needsNetworkConfig = requiresNetworkConfig(selectedProfile?.type);
      
      // Transform form data for update operation - empty fields become null
      const { ipAddress, fallbackIpAddress, gpsLatitude, gpsLongitude, ...baseData } = data;
      const transformedData = transformForUpdate(baseData, ['name', 'type', 'deviceProfileId']);
      
      const deviceData: UpdateDeviceRequest = {
        id: device.id,
        name: data.name, // name is required
        ...transformedData,
      };
      
      // Build config based on profile category
      if (needsNetworkConfig && ipAddress && fallbackIpAddress && gpsLatitude && gpsLongitude) {
        const networkConfig = {
          enabled: device.sirenConfig?.enabled || device.lightsConfig?.enabled || false,
          primary: {
            host: ipAddress,
            port: device.sirenConfig?.primary?.port || device.lightsConfig?.primary?.port || 0,
          },
          failover: {
            host: fallbackIpAddress,
            port: device.sirenConfig?.failover?.port || device.lightsConfig?.failover?.port || 0,
          },
          coordinates: {
            latitude: gpsLatitude,
            longitude: gpsLongitude,
          },
        };

        if (profileCategory === 'siren') {
          deviceData.sirenConfig = networkConfig;
        } else if (profileCategory === 'crossing-lights') {
          deviceData.lightsConfig = networkConfig;
        }
      }
      
      onSave(deviceData);
      reset();
      onClose();
    },
  });

  const currentDeviceProfileId = watch('deviceProfileId');

  // Determine if the selected profile requires network config fields
  const selectedProfile = useMemo(() => 
    availableDeviceProfiles.find(p => p.id === currentDeviceProfileId),
    [availableDeviceProfiles, currentDeviceProfileId]
  );
  const needsNetworkConfig = useMemo(() => 
    requiresNetworkConfig(selectedProfile?.type),
    [selectedProfile?.type]
  );

  // Reset form with device data when device changes or modal opens
  useEffect(() => {
    if (device && open) {
      const formData = getDefaultValues(device);
      reset(formData, { 
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false
      });
      
      // Trigger validation after resetting to ensure form state is correct
      setTimeout(() => {
        trigger();
      }, 100);
    }
  }, [open, device, reset, trigger]);

  // Set default device profile when availableDeviceProfiles changes (if no profile is set)
  useEffect(() => {
    const defaultProfile = availableDeviceProfiles.find(profile => profile.name === 'Default');
    if (defaultProfile && !watch('deviceProfileId') && open && device) {
      setValue('deviceProfileId', defaultProfile.id);
    }
  }, [availableDeviceProfiles, watch, setValue, open, device]);

  // Debug effect to help identify validation issues
  useEffect(() => {
    if (open && !isValid) {
      console.log('EditDeviceModal: Form is not valid. Validation errors:', errors);
    }
  }, [open, isValid, errors]);

  const handleClose = () => {
    reset();
    onClose();
  };

  if (!device) return null;

  // Prepare customer options
  const customerOptions = availableCustomers.map(customer => ({
    value: customer.id,
    label: customer.title || t('pages.devices.addDeviceForm.untitledCustomer'),
  }));

  // Prepare device profile options
  const deviceProfileOptions = availableDeviceProfiles.map(profile => ({
    value: profile.id,
    label: profile.name,
  }));

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.devices.editDevice')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      cancelText={t('common.cancel')}
      confirmDisabled={!isValid || availableDeviceProfiles.length === 0}
    >
      <FormSection 
        title={`${t('validation.required')} ${t('pages.devices.addDeviceForm.requiredInformation')}`}
      >
        <FormTextField
          control={control}
          name="name"
          label={t('pages.devices.name')}
          helperText={t('pages.devices.addDeviceForm.nameHelperText')}
          required
        />
        
        <FormTextField
          control={control}
          name="label"
          label={t('pages.devices.label')}
          helperText={t('pages.devices.addDeviceForm.descriptionHelperText')}
        />
        
        <FormTextField
          control={control}
          name="type"
          label={t('pages.devices.type')}
          helperText={t('pages.devices.addDeviceForm.typeHelperText')}
          required
        />
        
        <FormSearchableSelectField
          control={control}
          name="deviceProfileId"
          label={t('common.deviceProfile')}
          disabled={availableDeviceProfiles.length === 0}
          helperText={t('pages.devices.addDeviceForm.deviceProfileHelperText')}
          options={deviceProfileOptions}
          emptyOptionLabel={""} // Empty string if no profiles available
          required
        />
      </FormSection>

      <FormSection 
        title={t('pages.devices.addDeviceForm.assignment')} 
        columns={1}
      >
        <FormSearchableSelectField
          control={control}
          name="customerId"
          label={t('pages.devices.customer')}
          helperText={t('pages.devices.addDeviceForm.customerHelperText')}
          options={customerOptions}
          emptyOptionLabel={t('pages.devices.addDeviceForm.unassigned')}
        />
      </FormSection>

      {needsNetworkConfig && (
        <FormSection 
          title={t('pages.devices.addDeviceForm.networkConfiguration')} 
          columns={2}
        >
          <FormTextField
            control={control}
            name="ipAddress"
            label={t('pages.devices.addDeviceForm.ipAddress')}
            helperText={t('pages.devices.addDeviceForm.ipAddressHelperText')}
            placeholder="192.168.0.10"
            required
          />
          
          <FormTextField
            control={control}
            name="fallbackIpAddress"
            label={t('pages.devices.addDeviceForm.fallbackIpAddress')}
            helperText={t('pages.devices.addDeviceForm.fallbackIpAddressHelperText')}
            placeholder="192.168.0.11"
            required
          />
          
          <FormTextField
            control={control}
            name="gpsLatitude"
            label={t('pages.devices.addDeviceForm.gpsLatitude')}
            helperText={t('pages.devices.addDeviceForm.gpsLatitudeHelperText')}
            placeholder="29.7604"
            required
          />
          
          <FormTextField
            control={control}
            name="gpsLongitude"
            label={t('pages.devices.addDeviceForm.gpsLongitude')}
            helperText={t('pages.devices.addDeviceForm.gpsLongitudeHelperText')}
            placeholder="-95.3698"
            required
          />
        </FormSection>
      )}

      <FormSection 
        title={t('pages.devices.addDeviceForm.additionalInformation')} 
        columns={1}
      >
        <FormTextField
          control={control}
          name="additionalInfo"
          label={t('pages.devices.addDeviceForm.additionalInformation')}
          helperText={t('pages.devices.addDeviceForm.additionalInfoHelperText')}
          multiline
          rows={3}
        />
      </FormSection>
    </BaseModal>
  );
};

export const EditDeviceModal = memo(EditDeviceModalComponent);
EditDeviceModal.displayName = 'EditDeviceModal';