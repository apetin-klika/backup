import React, { memo, useMemo, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '../../hooks/useNotification';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSection, FormSelectField } from '../common/FormField';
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

  const validationSchema = useMemo(() => {
    if (currentUserRole === 'TENANT_ADMIN') {
      // For TENANT_ADMIN, customize the schema to require customerId
      return UserFormSchema.refine(
        (data) => {
          // Ensure customerId is provided when creating CUSTOMER_USER
          return data.customerId && data.customerId.trim() !== '';
        },
        {
          message: t('pages.users.addUserForm.customerRequired'),
          path: ['customerId'],
        },
      );
    }
    return UserFormSchema;
  }, [UserFormSchema, currentUserRole, t]);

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
        // Additional validation for TENANT_ADMIN
        if (currentUserRole === 'TENANT_ADMIN') {
          if (!data.customerId) {
            showError(t('pages.users.addUserForm.customerRequired'));
            return;
          }
          // Ensure role is CUSTOMER_USER for TENANT_ADMIN created users
          data.role = 'CUSTOMER_USER';
        }

        const requiredFields: (keyof UserFormData)[] = ['email', 'role', 'firstName', 'lastName', 'preferredLanguage', 'tenantId'];

        if (currentUserRole === 'TENANT_ADMIN') {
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

  // Determine if customer field should be shown (only for CUSTOMER_USER role)
  // Since role is determined by current user, we can derive this directly
  const shouldShowCustomerField = currentUserRole === 'TENANT_ADMIN';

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
      </FormSection>

      {shouldShowCustomerField && (
        <FormSection title={t('pages.users.addUserForm.accountInformation')} columns={2}>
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
