import React, { memo, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useSaveDeviceMutation, type SaveDeviceRequest } from '../../store/api';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSearchableSelectField, FormSection } from '../common/FormField';
import { transformForCreate } from '../../utils/formDataTransformer';
import type { DeviceFormWithNetworkConfigData } from '../../hooks/useValidationSchemas';
import { requiresNetworkConfig, getDeviceProfileCategory } from '../../constants/deviceProfiles';

interface AddDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  availableCustomers: Array<{ id: string; title: string }>;
  availableDeviceProfiles?: Array<{ id: string; name: string; type: string; isDefault: boolean }>;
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

  // Create schema with profile lookup function for conditional validation
  const schema = useMemo(() => 
    createDeviceFormSchema((profileId) => 
      availableDeviceProfiles.find(p => p.id === profileId)?.type
    ),
    [createDeviceFormSchema, availableDeviceProfiles]
  );

  const defaultValues: DeviceFormWithNetworkConfigData = {
    name: '',
    label: '',
    type: 'unassigned',
    customerId: '',
    deviceProfileId: '',
    additionalInfo: '',
    ipAddress: '',
    fallbackIpAddress: '',
    gpsLatitude: '',
    gpsLongitude: '',
  };

  const {
    control,
    formState: { isSubmitting },
    reset,
    setValue,
    watch,
    onSubmit,
  } = useEntityForm({
    schema,
    defaultValues,
    open,
    onSubmit: async (data: DeviceFormWithNetworkConfigData) => {
      try {
        const selectedProfile = availableDeviceProfiles.find(p => p.id === data.deviceProfileId);
        const profileCategory = getDeviceProfileCategory(selectedProfile?.type);
        const needsNetworkConfig = requiresNetworkConfig(selectedProfile?.type);

        // Transform form data for create operation - omit empty fields except required ones
        const { ipAddress, fallbackIpAddress, gpsLatitude, gpsLongitude, ...baseData } = data;
        const transformedBase = transformForCreate(baseData, ['name', 'type', 'deviceProfileId']);
        
        // Build device data with proper typing for API
        const deviceData: SaveDeviceRequest = { ...transformedBase };

        // Build config based on profile category
        if (needsNetworkConfig && ipAddress && fallbackIpAddress && gpsLatitude && gpsLongitude) {
          const networkConfig = {
            enabled: false, // Initially disabled, user can enable later
            primary: {
              host: ipAddress,
              port: 0, // Default port, will be configured later
            },
            failover: {
              host: fallbackIpAddress,
              port: 0,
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

        await saveDevice(deviceData).unwrap();
        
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

  // Determine if the selected profile requires network config fields
  const selectedProfile = useMemo(() => 
    availableDeviceProfiles.find(p => p.id === currentDeviceProfileId),
    [availableDeviceProfiles, currentDeviceProfileId]
  );
  const needsNetworkConfig = useMemo(() => 
    requiresNetworkConfig(selectedProfile?.type),
    [selectedProfile?.type]
  );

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
        
        <FormTextField
          name="type"
          label={t('pages.devices.type')}
          control={control}
          required
          helperText={t('pages.devices.addDeviceForm.typeHelperText')}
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
            name="fallbackIpAddress"
            label={t('pages.devices.addDeviceForm.fallbackIpAddress')}
            control={control}
            required
            placeholder="192.168.0.11"
            helperText={t('pages.devices.addDeviceForm.fallbackIpAddressHelperText')}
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
