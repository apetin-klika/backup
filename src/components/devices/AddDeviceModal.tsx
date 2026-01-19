import React, { memo, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSaveDeviceMutation, type SaveDeviceRequest } from '../../store/api';
import { useSaveTelemetryForDeviceMutation } from '../../store/api/telemetryApi';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSearchableSelectField, FormSection } from '../common/FormField';
import { transformForCreate } from '../../utils/formDataTransformer';
import type { DeviceFormWithNetworkConfigData } from '../../hooks/useValidationSchemas';
import { DEVICE_TYPES, requiresNetworkConfig, getDeviceCategory } from '../../types/device';
import type { LWCDeviceData, HWWSDeviceData } from '../../types/device';

interface AddDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  availableCustomers: Array<{ id: string; title: string }>;
  availableDeviceProfiles?: Array<{ id: string; name: string; isDefault: boolean }>;
}

const AddDeviceModalComponent: React.FC<AddDeviceModalProps> = ({
  open,
  onClose,
  onSuccess,
  availableCustomers,
  availableDeviceProfiles = [],
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { createDeviceFormSchema } = useValidationSchemas();
  const [saveDevice, { isLoading: isSaving }] = useSaveDeviceMutation();
  const [saveTelemetry] = useSaveTelemetryForDeviceMutation();

  // Create schema - validates based on Device.type field directly
  const schema = useMemo(() => createDeviceFormSchema(), [createDeviceFormSchema]);

  const defaultValues: DeviceFormWithNetworkConfigData = {
    name: '',
    label: '',
    type: DEVICE_TYPES.AWARE, // Default to AWARE type
    customerId: '',
    deviceProfileId: '',
    additionalInfo: '',
    ipAddress: '',
    primaryPort: '',
    fallbackIpAddress: '',
    failoverPort: '',
    gpsLatitude: '',
    gpsLongitude: '',
  };

  const {
    control,
    formState: { isSubmitting },
    reset,
    setValue,
    watch,
    trigger,
    onSubmit,
  } = useEntityForm({
    schema,
    defaultValues,
    open,
    onSubmit: async (data: DeviceFormWithNetworkConfigData) => {
      try {
        const deviceType = data.type;
        const deviceCategory = getDeviceCategory(deviceType);
        const needsNetworkConfig = requiresNetworkConfig(deviceType);

        // Transform form data for create - omit empty fields except required ones
        const { ipAddress, primaryPort, fallbackIpAddress, failoverPort, gpsLatitude, gpsLongitude, ...baseData } = data;
        const transformedBase = transformForCreate(baseData, ['name', 'type', 'deviceProfileId']);
        
        // Build device data with proper typing for API
        const deviceData: SaveDeviceRequest = { ...transformedBase };

        // Build data field based on device type (network config only, GPS stored via telemetry)
        if (needsNetworkConfig && ipAddress && primaryPort) {
          const baseNetworkConfig: Record<string, any> = {
            primaryHost: ipAddress,
            primaryPort: parseInt(primaryPort, 10),
          };
          
          // Add fallback config only if both fields are provided
          if (fallbackIpAddress && fallbackIpAddress.trim() !== '' && failoverPort && failoverPort.trim() !== '') {
            baseNetworkConfig.failoverHost = fallbackIpAddress;
            baseNetworkConfig.failoverPort = parseInt(failoverPort, 10);
          }

          if (deviceCategory === 'siren') {
            // HWWS device type
            deviceData.data = {
              ...baseNetworkConfig,
              sirenEnabled: false, // Initially disabled
            } as HWWSDeviceData;
          } else if (deviceCategory === 'crossing-lights') {
            // LWC device type
            deviceData.data = {
              ...baseNetworkConfig,
              lightsEnabled: false, // Initially disabled
            } as LWCDeviceData;
          }
        }

        const createdDevice = await saveDevice(deviceData).unwrap();

        // Save GPS coordinates via telemetry for LWC/HWWS devices (same as AWARE/ALERT2)
        if (needsNetworkConfig && gpsLatitude && gpsLongitude) {
          await saveTelemetry({
            deviceId: createdDevice.id,
            telemetry: {
              lat: parseFloat(gpsLatitude),
              lon: parseFloat(gpsLongitude),
            },
          }).unwrap();
        }
        
        showSuccess(t('pages.devices.deviceAdded', { name: deviceData.name }));
        handleClose();
        onSuccess?.();
      } catch (error: any) {        
        if (error?.status === 400 && error?.data?.message) {
          showError(error.data.message);
        } else if (error?.status === 403) {
          showError(t('auth.errors.accessDenied'));
        } else {
          showError(t('pages.devices.saveError'));
        }
      }
    },
  });

  const currentDeviceProfileId = watch('deviceProfileId');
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

  // Set default device profile when modal opens or profiles are loaded
  useEffect(() => {
    if (open && availableDeviceProfiles.length > 0 && !currentDeviceProfileId) {
      const defaultProfile = availableDeviceProfiles.find(profile => profile.isDefault);
      if (defaultProfile) {
        setValue('deviceProfileId', defaultProfile.id);
      }
    }
  }, [open, availableDeviceProfiles, currentDeviceProfileId, setValue]);

  const handleClose = () => {
    reset();
    onClose();
  };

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
      title={t('pages.devices.addDevice')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.devices.addDevice')}
      confirmDisabled={availableDeviceProfiles.length === 0}
      isLoading={isSaving || isSubmitting}
    >
      <FormSection 
        title={`${t('validation.required')} ${t('pages.devices.addDeviceForm.requiredInformation')}`}
      >
        <FormTextField
          name="name"
          label={t('pages.devices.name')}
          control={control}
          required
          helperText={t('pages.devices.addDeviceForm.nameHelperText')}
        />
        
        <FormTextField
          name="label"
          label={t('pages.devices.label')}
          control={control}
          helperText={t('pages.devices.addDeviceForm.descriptionHelperText')}
        />
        
        <FormSearchableSelectField
          name="type"
          label={t('pages.devices.type')}
          control={control}
          required
          helperText={t('pages.devices.addDeviceForm.deviceTypeHelperText')}
          options={deviceTypeOptions}
        />
        
        <FormSearchableSelectField
          name="deviceProfileId"
          label={t('common.deviceProfile')}
          control={control}
          required
          disabled={availableDeviceProfiles.length === 0}
          helperText={t('pages.devices.addDeviceForm.deviceProfileHelperText')}
          options={deviceProfileOptions}
          emptyOptionLabel={""} // Empty string if no profiles available
        />
      </FormSection>

      <FormSection 
        title={t('pages.devices.addDeviceForm.assignment')} 
        columns={1}
      >
        <FormSearchableSelectField
          name="customerId"
          label={t('pages.devices.customer')}
          control={control}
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
            name="ipAddress"
            label={t('pages.devices.addDeviceForm.ipAddress')}
            control={control}
            required
            placeholder="192.168.0.10"
            helperText={t('pages.devices.addDeviceForm.ipAddressHelperText')}
          />
          
          <FormTextField
            name="primaryPort"
            label={t('pages.devices.addDeviceForm.primaryPort')}
            control={control}
            required
            placeholder="5000"
            helperText={t('pages.devices.addDeviceForm.primaryPortHelperText')}
          />
          
          <FormTextField
            name="fallbackIpAddress"
            label={t('pages.devices.addDeviceForm.fallbackIpAddress')}
            control={control}
            placeholder="192.168.0.11"
            helperText={t('pages.devices.addDeviceForm.fallbackIpAddressHelperText')}
          />
          
          <FormTextField
            name="failoverPort"
            label={t('pages.devices.addDeviceForm.failoverPort')}
            control={control}
            placeholder="5000"
            helperText={t('pages.devices.addDeviceForm.failoverPortHelperText')}
          />
          
          <FormTextField
            name="gpsLatitude"
            label={t('pages.devices.addDeviceForm.gpsLatitude')}
            control={control}
            required
            placeholder="29.7604"
            helperText={t('pages.devices.addDeviceForm.gpsLatitudeHelperText')}
          />
          
          <FormTextField
            name="gpsLongitude"
            label={t('pages.devices.addDeviceForm.gpsLongitude')}
            control={control}
            required
            placeholder="-95.3698"
            helperText={t('pages.devices.addDeviceForm.gpsLongitudeHelperText')}
          />
        </FormSection>
      )}

      <FormSection 
        title={t('pages.devices.addDeviceForm.additionalInformation')} 
        columns={1}
      >
        <FormTextField
          name="additionalInfo"
          label={t('pages.devices.addDeviceForm.additionalInformation')}
          control={control}
          multiline
          rows={3}
          helperText={t('pages.devices.addDeviceForm.additionalInfoHelperText')}
        />
      </FormSection>
    </BaseModal>
  );
};

export const AddDeviceModal = memo(AddDeviceModalComponent);
AddDeviceModal.displayName = 'AddDeviceModal';
