import React, { memo, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection, FormSelectField, FormCheckboxGroupField } from '../common/FormField';
import { transformForUpdate } from '../../utils/formDataTransformer';
import type { UserFormData } from '../../hooks/useValidationSchemas';
import type { User } from '../../types/user';
import { useUpdateUserMutation } from '../../store/api/userApi';
import { useRole } from '../../hooks/useRole';

interface EditUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (updatedUser: User) => void;
  availableCustomers: Array<{ id: string; title: string }>;
  user: User;
}

const EditUserModalComponent: React.FC<EditUserModalProps> = ({
  open,
  onClose,
  onSuccess,
  user,
  availableCustomers,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { role: currentUserRole } = useRole();
  const { UserFormSchema } = useValidationSchemas();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();

  const requireCustomer = currentUserRole === 'TENANT_ADMIN' && (user.role === 'CUSTOMER_USER' || user.role === 'CUSTOMER_MANAGER');

  const validationSchema = useMemo(() => {
    let schema = UserFormSchema;

    // For TENANT_ADMIN if he edits CUSTOMER_USER or CUSTOMER_MANAGER - customize the schema to require customerId
    if (requireCustomer) {
      schema = schema.refine(
        (data) => {
          // Ensure customerId is provided when editing CUSTOMER_USER or CUSTOMER_MANAGER
          return data.customerId && data.customerId.trim() !== '';
        },
        {
          message: t('pages.users.addUserForm.customerRequired'),
          path: ['customerId'],
        },
      );
    }

    // Make phone required if SMS notification channel is selected
    schema = schema.refine(
      (data) => {
        const hasSms = data.notificationChannels?.includes('sms');
        if (hasSms) {
          return data.phone && data.phone.trim() !== '';
        }
        return true;
      },
      {
        message: t('pages.users.addUserForm.phoneRequiredForSms'),
        path: ['phone'],
      }
    );

    return schema;
  }, [UserFormSchema, currentUserRole, t, requireCustomer]);

  const defaultValues: UserFormData & { id: string } = {
    id: user.id,
    email: user.email || '',
    customerId: user.customerId || '',
    tenantId: user.tenantId || '',
    role: user.role || 'CUSTOMER_USER',
    firstName: user.firstName || '',
    lastName: user.lastName || '',
    phone: user.phone || '',
    preferredLanguage: user.preferredLanguage || 'en',
    notificationChannels: user.notificationChannels || [],
  };

  const {
    control,
    formState: { isSubmitting, isValid },
    reset,
    trigger,
    onSubmit,
  } = useEntityForm({
    schema: validationSchema, // Use the custom schema
    defaultValues,
    open,
    onSubmit: async (data: UserFormData) => {
      try {
        const requiredFields: (keyof UserFormData)[] = ['email', 'role', 'firstName', 'lastName', 'preferredLanguage', 'tenantId'];

        if (requireCustomer) {
          requiredFields.push('customerId');
        }

        // Transform form data for update operation
        const userData = transformForUpdate(data, requiredFields);

        // Wait for the API call to complete
        const updatedUser = await updateUser({
          id: user.id,
          ...userData as UserFormData,
        }).unwrap();

        showSuccess(
          t('pages.users.editUserForm.updateSuccess', { name: `${updatedUser.firstName} ${updatedUser.lastName}` }),
        );

        onSuccess?.(updatedUser);
        handleClose();
      } catch (error) {
        showError(t('pages.users.editUserForm.updateError'));
      }
    },
  });

  // Reset form when user or open state changes
  useEffect(() => {
    if (user && open) {
      const formData: UserFormData = {
        email: user.email || '',
        customerId: user.customerId || '',
        tenantId: user.tenantId || '',
        role: user.role || 'CUSTOMER_USER',
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        phone: user.phone || '',
        preferredLanguage: user.preferredLanguage || 'en',
        notificationChannels: user.notificationChannels || [],
      };

      reset(formData, {
        keepDefaultValues: false,
        keepDirty: false,
        keepErrors: false,
        keepTouched: false,
        keepIsValid: false,
      });

      // Trigger validation after resetting to ensure form is valid
      trigger();
    }
  }, [open, user, reset, trigger]);

  const handleClose = () => {
    if (!isSubmitting && !isUpdating) {
      reset();
      onClose();
    }
  };

  // Prepare customer options
  const customerOptions = availableCustomers.map((customer) => ({
    value: customer.id,
    label: customer.title || t('pages.users.addUserForm.untitledCustomer'),
  }));

  // TODO: Move to utils
  // Language options
  const languageOptions = [
    { value: 'en', label: t('pages.users.languages.english') },
    { value: 'es', label: t('pages.users.languages.spanish') },
  ];

  // Notification channel options
  const notificationChannelOptions = [
    { value: 'email', label: t('pages.users.notificationChannels.email') },
    { value: 'sms', label: t('pages.users.notificationChannels.sms') },
  ];

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.users.editUserForm.title')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('common.save')}
      confirmDisabled={!isValid}
      isLoading={isSubmitting || isUpdating}
    >
      <FormSection title={t('pages.users.addUserForm.personalInformation')} columns={2}>
        <FormTextField name="firstName" label={t('pages.users.addUserForm.firstName')} control={control} required />
        <FormTextField name="lastName" label={t('pages.users.addUserForm.lastName')} control={control} required />
        <FormTextField
          name="email"
          label={t('pages.users.addUserForm.email')}
          control={control}
          type="email"
          required
        />
        <FormTextField name="phone" label={t('pages.users.addUserForm.phone')} control={control} />
        <FormSelectField
          name="preferredLanguage"
          label={t('pages.users.addUserForm.preferredLanguage')}
          control={control}
          options={languageOptions}
        />
        {(user.role === 'CUSTOMER_USER' || user.role === 'CUSTOMER_MANAGER') && (
          <FormCheckboxGroupField
            name="notificationChannels"
            label={t('pages.users.addUserForm.notificationChannels')}
            control={control}
            options={notificationChannelOptions}
            helperText={t('pages.users.addUserForm.notificationChannelsHelperText')}
          />
        )}
      </FormSection>

      {requireCustomer && (
        <FormSection title={t('pages.users.addUserForm.roleAndAssignment')} columns={2}>
          <FormSelectField
            name="role"
            label={t('pages.users.addUserForm.role')}
            control={control}
            options={[
              { value: 'CUSTOMER_MANAGER', label: t('pages.users.roles.customerManager') },
              { value: 'CUSTOMER_USER', label: t('pages.users.roles.customerUser') },
            ]}
            required
          />
          <FormSelectField
            name="customerId"
            label={t('pages.users.addUserForm.customerName')}
            control={control}
            options={customerOptions}
            emptyOptionLabel={t('common.unassigned')}
            required
          />
        </FormSection>
      )}
    </BaseModal>
  );
};

export const EditUserModal = memo(EditUserModalComponent);
EditUserModal.displayName = 'EditUserModal';
