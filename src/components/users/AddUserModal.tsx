import React, { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSelectField, FormSection, FormCheckboxGroupField } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useNotification } from '../../hooks/useNotification';
import { useCreateUserMutation } from '../../store/api';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { transformForCreate } from '../../utils/formDataTransformer';
import type { UserFormData } from '../../hooks/useValidationSchemas';
import type { User } from '../../types/user';
import { useRole } from '../../hooks/useRole';

interface AddUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (createdUser: User) => void;
  availableCustomers: Array<{ id: string; title: string }>;
}

const AddUserModalComponent: React.FC<AddUserModalProps> = ({
  open,
  onClose,
  onSuccess,
  availableCustomers,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { role: currentUserRole } = useRole();
  const { UserFormSchema } = useValidationSchemas();
  const [createUser, { isLoading: isSaving }] = useCreateUserMutation();

  // Create custom validation schema based on current user role
  const validationSchema = useMemo(() => {
    let schema = UserFormSchema;

    // For TENANT_ADMIN, customize the schema to require customerId
    if (currentUserRole === 'TENANT_ADMIN') {
      schema = schema.refine(
        (data) => {
          // Ensure customerId is provided when creating CUSTOMER_MANAGER or CUSTOMER_USER
          return data.customerId && data.customerId.trim() !== '';
        },
        {
          message: t('pages.users.addUserForm.customerRequired'),
          path: ['customerId'],
        }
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
  }, [UserFormSchema, currentUserRole, t]);

  const defaultValues: UserFormData = {
    email: '',
    customerId: '',
    tenantId: '',
    role: currentUserRole === 'SYS_ADMIN' ? 'TENANT_ADMIN' : 'CUSTOMER_MANAGER',
    firstName: '',
    lastName: '',
    phone: '',
    preferredLanguage: 'en',
    notificationChannels: [],
  };

  const {
    control,
    formState: { isSubmitting },
    reset,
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
          // Ensure role is either CUSTOMER_MANAGER or CUSTOMER_USER for TENANT_ADMIN created users
          if (data.role !== 'CUSTOMER_MANAGER' && data.role !== 'CUSTOMER_USER') {
            data.role = 'CUSTOMER_MANAGER';
          }
        }

        const requiredFields: (keyof UserFormData)[] = ['email', 'role', 'firstName', 'lastName', 'preferredLanguage'];

        if (currentUserRole === 'TENANT_ADMIN') {
          requiredFields.push('customerId');
        }

        // Transform form data for create operation - omit empty fields except required ones
        const userData = transformForCreate(data, requiredFields);

        // Wait for the API call to complete
        const createdUser = await createUser(userData).unwrap();
        showSuccess(t('pages.users.userAdded', { name: `${createdUser.firstName} ${createdUser.lastName}` }));
        onSuccess?.(createdUser);
        handleClose();
      } catch (error: any) {
        console.error('Failed to create user:', error);
        
        if (error?.status === 400 && error?.data?.message) {
          showError(error.data.message);
        } else if (error?.status === 403) {
          showError(t('pages.users.addUserForm.permissionDenied'));
        } else {
          showError(t('pages.users.addUserForm.createError'));
        }
      }
    },
  });

  // Determine if customer field should be shown (for CUSTOMER_MANAGER and CUSTOMER_USER roles when created by TENANT_ADMIN)
  // Since role is determined by current user, we can derive this directly
  const shouldShowCustomerField = currentUserRole === 'TENANT_ADMIN';

  const handleClose = () => {
    reset();
    onClose();
  };

  // Prepare customer options
  const customerOptions = availableCustomers.map(customer => ({
    value: customer.id,
    label: customer.title || t('pages.users.addUserForm.untitledCustomer'),
  }));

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
      title={t('pages.users.addUser')}
      onCancel={handleClose}
      onConfirm={onSubmit}
      confirmText={t('pages.users.addUser')}
      isLoading={isSaving || isSubmitting}
      minHeight="auto"
    >
      <FormSection title={t('pages.users.addUserForm.personalInformation')} columns={2}>
        <FormTextField
          name="firstName"
          label={t('pages.users.addUserForm.firstName')}
          control={control}
          required
        />
        <FormTextField
          name="lastName"
          label={t('pages.users.addUserForm.lastName')}
          control={control}
          required
        />
        <FormTextField
          name="email"
          label={t('pages.users.addUserForm.email')}
          control={control}
          type="email"
          required
        />
        <FormTextField
          name="phone"
          label={t('pages.users.addUserForm.phone')}
          control={control}
        />
        <FormSelectField
          name="preferredLanguage"
          label={t('pages.users.addUserForm.preferredLanguage')}
          control={control}
          options={languageOptions}
        />
        {currentUserRole === 'TENANT_ADMIN' && (
          <FormCheckboxGroupField
            name="notificationChannels"
            label={t('pages.users.addUserForm.notificationChannels')}
            control={control}
            options={notificationChannelOptions}
            helperText={t('pages.users.addUserForm.notificationChannelsHelperText')}
          />
        )}
      </FormSection>

      {shouldShowCustomerField && (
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

export const AddUserModal = memo(AddUserModalComponent);
AddUserModal.displayName = 'AddUserModal';