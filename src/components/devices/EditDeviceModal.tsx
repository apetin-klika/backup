import React, { memo, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import type { DeviceFormWithNetworkConfigData } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormSection, FormTextField, FormSearchableSelectField } from '../common/FormField';
import { transformForUpdate } from '../../utils/formDataTransformer';
import type { Device } from '../../types/device';
import type { UpdateDeviceRequest } from '../../store/api';
import { useSaveTelemetryForDeviceMutation } from '../../store/api/telemetryApi';
import { 
  DEVICE_TYPES, 
  requiresNetworkConfig, 
  getDeviceCategory, 
  isLWCDeviceData, 
  isHWWSDeviceData 
} from '../../types/device';
import type { LWCDeviceData, HWWSDeviceData } from '../../types/device';
import type { DeviceSnapshot } from '../devices/map/utils';

interface EditDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (device: UpdateDeviceRequest) => void;
  device: Device | null;
  snapshot?: DeviceSnapshot;
  availableCustomers: Array<{ id: string; title: string }>;
  availableDeviceProfiles: Array<{ id: string; name: string }>;
}

const EditDeviceModalComponent: React.FC<EditDeviceModalProps> = ({ 
  open, 
  onClose, 
  onSave, 
  device,
  snapshot,
  availableCustomers,
  availableDeviceProfiles
}) => {
  const { t } = useTranslation();
  const { createDeviceFormSchema } = useValidationSchemas();
  const [saveTelemetry] = useSaveTelemetryForDeviceMutation();

  // Create schema - validates based on Device.type field directly
  const schema = useMemo(() => createDeviceFormSchema(), [createDeviceFormSchema]);
  
  // Helper to extract network config from device.data (GPS comes from snapshot/telemetry)
  const getNetworkConfigFromDevice = (device: Device | null, snapshot?: DeviceSnapshot): { 
    ipAddress: string; 
    primaryPort: string;
    fallbackIpAddress: string; 
    failoverPort: string;
    gpsLatitude: string; 
    gpsLongitude: string;
  } => {
    const data = device?.data;
    const type = device?.type ?? null;
    
    // Network config from device.data
    let networkConfig = {
      ipAddress: '',
      primaryPort: '',
      fallbackIpAddress: '',
      failoverPort: '',
    };
    
    // For LWC/HWWS devices, extract network config if present
    // Check for network properties directly since the enabled flags might not exist yet
    const needsNetwork = requiresNetworkConfig(type);
    if (needsNetwork && data && typeof data === 'object') {
      const networkData = data as Partial<LWCDeviceData | HWWSDeviceData>;
      networkConfig = {
        ipAddress: networkData.primaryHost || '',
        primaryPort: networkData.primaryPort?.toString() || '',
        fallbackIpAddress: networkData.failoverHost || '',
        failoverPort: networkData.failoverPort?.toString() || '',
      };
    }
    
    // GPS from snapshot (telemetry) - same as AWARE/ALERT2 devices
    return {
      ...networkConfig,
      gpsLatitude: snapshot?.lat?.toString() || '',
      gpsLongitude: snapshot?.lon?.toString() || '',
    };
  };

  const getDefaultValues = (device: Device | null, snapshot?: DeviceSnapshot): DeviceFormWithNetworkConfigData => {
    const networkConfig = getNetworkConfigFromDevice(device, snapshot);
    
    if (!device) {
      return {
        name: '',
        label: '',
        type: DEVICE_TYPES.AWARE,
        customerId: '',
        deviceProfileId: '',
        additionalInfo: '',
        ...networkConfig,
      };
    }
    
    return {
      name: device.name || '',
      label: device.label || '',
      type: device.type || DEVICE_TYPES.AWARE,
      customerId: device.customerId || '',
      deviceProfileId: device.deviceProfileId || '',
      additionalInfo: device.additionalInfo || '',
      ...networkConfig,
    };
  };

  const { control, formState: { isValid }, reset, onSubmit, trigger, setValue, watch, getValues } = useEntityForm<DeviceFormWithNetworkConfigData>({
    schema,
    defaultValues: getDefaultValues(device, snapshot),
    onSubmit: async (data: DeviceFormWithNetworkConfigData) => {
      if (!device) return;
      
      const deviceType = data.type;
      const deviceCategory = getDeviceCategory(deviceType);
      const needsNetworkConfig = requiresNetworkConfig(deviceType);
      
      // Transform form data for update - empty fields become null
      const { ipAddress, primaryPort, fallbackIpAddress, failoverPort, gpsLatitude, gpsLongitude, ...baseData } = data;
      const transformedData = transformForUpdate(baseData, ['name', 'type', 'deviceProfileId']);
      
      const deviceData: UpdateDeviceRequest = {
        id: device.id,
        name: data.name, // name is required
        ...transformedData,
      };
      
      // Build data field based on device type (network config only, GPS stored via telemetry)
      if (needsNetworkConfig && ipAddress && primaryPort) {
        // Preserve existing enabled state from device.data
        const existingData = device.data;
        const existingDeviceType = device.type ?? null;

        const baseNetworkConfig: Record<string, any> = {
          primaryHost: ipAddress.trim(),
          primaryPort: parseInt(primaryPort.trim(), 10),
        };
        
        // Add fallback config only if both fields are provided
        if (fallbackIpAddress && fallbackIpAddress.trim() !== '' && failoverPort && failoverPort.trim() !== '') {
          baseNetworkConfig.failoverHost = fallbackIpAddress.trim();
          baseNetworkConfig.failoverPort = parseInt(failoverPort.trim(), 10);
        }

        if (deviceCategory === 'siren') {
          // HWWS device type - preserve sirenEnabled state
          const existingSirenEnabled = (existingData && isHWWSDeviceData(existingData, existingDeviceType)) 
            ? existingData.sirenEnabled : false;
          deviceData.data = {
            ...baseNetworkConfig,
            sirenEnabled: existingSirenEnabled,
          } as HWWSDeviceData;
        } else if (deviceCategory === 'crossing-lights') {
          // LWC device type - preserve lightsEnabled state
          const existingLightsEnabled = (existingData && isLWCDeviceData(existingData, existingDeviceType)) 
            ? existingData.lightsEnabled : false;
          deviceData.data = {
            ...baseNetworkConfig,
            lightsEnabled: existingLightsEnabled,
          } as LWCDeviceData;
        }
      }
      
      onSave(deviceData);

      // Save GPS coordinates via telemetry for LWC/HWWS devices (same as AWARE/ALERT2)
      if (needsNetworkConfig && gpsLatitude && gpsLongitude) {
        await saveTelemetry({
          deviceId: device.id,
          telemetry: {
            lat: parseFloat(gpsLatitude),
            lon: parseFloat(gpsLongitude),
          },
        }).unwrap();
      }

      reset();
      onClose();
    },
  });

  const currentDeviceType = watch('type');
  const fallbackIpAddress = watch('fallbackIpAddress');

  // Determine if the selected device type requires network config fields
  const needsNetworkConfig = useMemo(() => 
    requiresNetworkConfig(currentDeviceType),
    [currentDeviceType]
  );

  // Trigger validation on failoverPort when fallbackIpAddress changes
  // This ensures the error is visible immediately without user interaction
  useEffect(() => {
    if (needsNetworkConfig && fallbackIpAddress && fallbackIpAddress.trim() !== '') {
      trigger('failoverPort');
    }
  }, [fallbackIpAddress, needsNetworkConfig, trigger]);

  // Reset form with device data when device/snapshot changes or modal opens
  useEffect(() => {
    if (device && open) {
      const formData = getDefaultValues(device, snapshot);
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
  }, [open, device, snapshot, reset, trigger]);

  // Re-set network config values when needsNetworkConfig becomes true
  // This handles the timing issue where fields aren't registered during initial reset
  useEffect(() => {
    if (device && open && needsNetworkConfig) {
      const networkConfig = getNetworkConfigFromDevice(device, snapshot);
      // Only set if current values are empty (to preserve user edits)
      const currentValues = getValues();
      
      if (!currentValues.ipAddress && networkConfig.ipAddress) {
        setValue('ipAddress', networkConfig.ipAddress);
      }
      if (!currentValues.primaryPort && networkConfig.primaryPort) {
        setValue('primaryPort', networkConfig.primaryPort);
      }
      if (!currentValues.fallbackIpAddress && networkConfig.fallbackIpAddress) {
        setValue('fallbackIpAddress', networkConfig.fallbackIpAddress);
      }
      if (!currentValues.failoverPort && networkConfig.failoverPort) {
        setValue('failoverPort', networkConfig.failoverPort);
      }
      if (!currentValues.gpsLatitude && networkConfig.gpsLatitude) {
        setValue('gpsLatitude', networkConfig.gpsLatitude);
      }
      if (!currentValues.gpsLongitude && networkConfig.gpsLongitude) {
        setValue('gpsLongitude', networkConfig.gpsLongitude);
      }
    }
  }, [open, device, snapshot, needsNetworkConfig, setValue, getValues]);

  // Set default device profile when availableDeviceProfiles changes (if no profile is set)
  useEffect(() => {
    const defaultProfile = availableDeviceProfiles.find(profile => profile.name === 'Default');
    if (defaultProfile && !watch('deviceProfileId') && open && device) {
      setValue('deviceProfileId', defaultProfile.id);
    }
  }, [availableDeviceProfiles, watch, setValue, open, device]);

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

  // Prepare device type options
  const deviceTypeOptions = [
    { value: DEVICE_TYPES.AWARE, label: t('pages.devices.deviceTypes.aware') },
    { value: DEVICE_TYPES.ALERT2, label: t('pages.devices.deviceTypes.alert2') },
    { value: DEVICE_TYPES.LWC, label: t('pages.devices.deviceTypes.lwc') },
    { value: DEVICE_TYPES.HWWS, label: t('pages.devices.deviceTypes.hwws') },
  ];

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
        
        <FormSearchableSelectField
          control={control}
          name="type"
          label={t('pages.devices.type')}
          helperText={t('pages.devices.addDeviceForm.deviceTypeHelperText')}
          options={deviceTypeOptions}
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
            name="primaryPort"
            label={t('pages.devices.addDeviceForm.primaryPort')}
            helperText={t('pages.devices.addDeviceForm.primaryPortHelperText')}
            placeholder="5000"
            required
          />
          
          <FormTextField
            control={control}
            name="fallbackIpAddress"
            label={t('pages.devices.addDeviceForm.fallbackIpAddress')}
            helperText={t('pages.devices.addDeviceForm.fallbackIpAddressHelperText')}
            placeholder="192.168.0.11"
          />
          
          <FormTextField
            control={control}
            name="failoverPort"
            label={t('pages.devices.addDeviceForm.failoverPort')}
            helperText={t('pages.devices.addDeviceForm.failoverPortHelperText')}
            placeholder="5000"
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