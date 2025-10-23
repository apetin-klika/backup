import React, { memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BaseModal } from '../common/BaseModal';
import { FormTextField, FormSearchableSelectField, FormSection, FormCheckboxGroupField } from '../common/FormField';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useNotification } from '../../hooks/useNotification';
import { useCreateUserMutation } from '../../store/api';
import { useValidationSchemas } from '../../hooks/useValidationSchemas';
import { transformForCreate } from '../../utils/formDataTransformer';
import type { UserFormData } from '../../hooks/useValidationSchemas';
import type { User } from '../../types/user';
import {  useRoleUtils } from '../../hooks/useRole';

interface AddUserModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: (createdUser: User) => void;
  availableCustomers: Array<{ id: string; title: string }>;
  availableTenants?: Array<{ id: string; title: string }>;
}

const AddUserModalComponent: React.FC<AddUserModalProps> = ({
  open,
  onClose,
  onSuccess,
  availableCustomers,
  availableTenants,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const { isSysAdmin, isTenantAdmin, isCustomerManager, customerId: currentUserCustomerId } = useRoleUtils();
  const { UserFormSchema } = useValidationSchemas();
  const [createUser, { isLoading: isSaving }] = useCreateUserMutation();

  // Create custom validation schema based on current user role
  const validationSchema = useMemo(() => {
    let schema = UserFormSchema;

    // For TENANT_ADMIN, customize the schema to require customerId
    if (isTenantAdmin()) {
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

    // For CUSTOMER_MANAGER, customerId is inherited from current user (always valid)
    if (isCustomerManager()) {
      // No additional validation needed as customerId will be auto-populated
    }

    // For SYS_ADMIN, customize the schema to require tenantId (unless creating another SYS_ADMIN)
    if (isSysAdmin()) {
      schema = schema.refine(
        (data) => {
          // Don't require tenantId for SYS_ADMIN users
          if (data.role === 'SYS_ADMIN') {
            return true;
          }
          return data.tenantId && data.tenantId.trim() !== '';
        },
        {
          message: t('pages.users.addUserForm.tenantRequired'),
          path: ['tenantId'],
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
  }, [UserFormSchema, t, isTenantAdmin, isCustomerManager, isSysAdmin]);

  const defaultValues: UserFormData = {
    email: '',
    customerId: isCustomerManager() ? currentUserCustomerId || '' : '',
    tenantId: '',
    role: isSysAdmin() ? 'TENANT_ADMIN' : isCustomerManager() ? 'CUSTOMER_USER' : 'CUSTOMER_MANAGER',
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
    watch,
    onSubmit,
  } = useEntityForm({
    schema: validationSchema, // Use the custom schema
    defaultValues,
    open,
    onSubmit: async (data: UserFormData) => {
      try {
        // Additional validation for TENANT_ADMIN
        if (isTenantAdmin()) {
          if (!data.customerId) {
            showError(t('pages.users.addUserForm.customerRequired'));
            return;
          }
          // Ensure role is either CUSTOMER_MANAGER or CUSTOMER_USER for TENANT_ADMIN created users
          if (data.role !== 'CUSTOMER_MANAGER' && data.role !== 'CUSTOMER_USER') {
            data.role = 'CUSTOMER_MANAGER';
          }
        }

        // Additional validation and setup for CUSTOMER_MANAGER
        if (isCustomerManager()) {
          // Inherit customerId from current user
          if (!currentUserCustomerId) {
            showError(t('pages.users.addUserForm.customerRequired'));
            return;
          }
          data.customerId = currentUserCustomerId;
          
          // Ensure role is either CUSTOMER_MANAGER or CUSTOMER_USER
          if (data.role !== 'CUSTOMER_MANAGER' && data.role !== 'CUSTOMER_USER') {
            data.role = 'CUSTOMER_USER';
          }
        }

        // Additional validation for SYS_ADMIN
        if (isSysAdmin()) {
          // Only require tenantId for non-SYS_ADMIN roles
          if (data.role !== 'SYS_ADMIN' && !data.tenantId) {
            showError(t('pages.users.addUserForm.tenantRequired'));
            return;
          }
        }

        const requiredFields: (keyof UserFormData)[] = ['email', 'role', 'firstName', 'lastName', 'preferredLanguage'];

        if (isTenantAdmin() || isCustomerManager()) {
          requiredFields.push('customerId');
        }

        if (isSysAdmin() && data.role !== 'SYS_ADMIN') {
          requiredFields.push('tenantId');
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
  // CUSTOMER_MANAGER users inherit customerId automatically, so they don't see the customer field
  const shouldShowCustomerField = isTenantAdmin();
  
  // Watch the selected role to conditionally show tenant field
  const selectedRole = watch('role');
  const shouldShowTenantField = isSysAdmin() && selectedRole !== 'SYS_ADMIN'; // SYS_ADMIN can select tenant for non-SYS_ADMIN users
  
  // Determine if role selection should be shown for CUSTOMER_MANAGER
  const shouldShowRoleFieldForCustomerManager = isCustomerManager();

  const handleClose = () => {
    reset();
    onClose();
  };

  // Prepare customer options
  const customerOptions = availableCustomers.map(customer => ({
    value: customer.id,
    label: customer.title || t('pages.users.addUserForm.untitledCustomer'),
  }));

  // Prepare tenant options
  const tenantOptions = (availableTenants || []).map(tenant => ({
    value: tenant.id,
    label: tenant.title || t('pages.users.addUserForm.untitledTenant'),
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
        <FormSearchableSelectField
          name="preferredLanguage"
          label={t('pages.users.addUserForm.preferredLanguage')}
          control={control}
          options={languageOptions}
          placeholder={t('common.search')}
        />
        {(isTenantAdmin() || isCustomerManager()) && (
          <FormCheckboxGroupField
            name="notificationChannels"
            label={t('pages.users.addUserForm.notificationChannels')}
            control={control}
            options={notificationChannelOptions}
            helperText={t('pages.users.addUserForm.notificationChannelsHelperText')}
          />
        )}
      </FormSection>

      {isSysAdmin() && (
        <FormSection title={t('pages.users.addUserForm.roleAndAssignment')} columns={2}>
          <FormSearchableSelectField
            name="role"
            label={t('pages.users.addUserForm.role')}
            control={control}
            options={[
              { value: 'SYS_ADMIN', label: t('pages.users.roles.sysAdmin') },
              { value: 'TENANT_ADMIN', label: t('pages.users.roles.tenantAdmin') },
            ]}
            placeholder={t('common.search')}
            required
          />
        </FormSection>
      )}

      {shouldShowTenantField && (
        <FormSection title={t('pages.users.addUserForm.tenantAssignment')} columns={1}>
          <FormSearchableSelectField
            name="tenantId"
            label={t('pages.users.addUserForm.tenantName')}
            control={control}
            options={tenantOptions}
            emptyOptionLabel={t('common.selectTenant')}
            placeholder={t('common.search')}
            required
          />
        </FormSection>
      )}

      {shouldShowCustomerField && (
        <FormSection title={t('pages.users.addUserForm.roleAndAssignment')} columns={2}>
          <FormSearchableSelectField
            name="role"
            label={t('pages.users.addUserForm.role')}
            control={control}
            options={[
              { value: 'CUSTOMER_MANAGER', label: t('pages.users.roles.customerManager') },
              { value: 'CUSTOMER_USER', label: t('pages.users.roles.customerUser') },
            ]}
            placeholder={t('common.search')}
            required
          />
          <FormSearchableSelectField
            name="customerId"
            label={t('pages.users.addUserForm.customerName')}
            control={control}
            options={customerOptions}
            emptyOptionLabel={t('common.unassigned')}
            placeholder={t('common.search')}
            required
          />
        </FormSection>
      )}

      {shouldShowRoleFieldForCustomerManager && (
        <FormSection title={t('pages.users.addUserForm.roleAndAssignment')} columns={2}>
          <FormSearchableSelectField
            name="role"
            label={t('pages.users.addUserForm.role')}
            control={control}
            options={[
              { value: 'CUSTOMER_MANAGER', label: t('pages.users.roles.customerManager') },
              { value: 'CUSTOMER_USER', label: t('pages.users.roles.customerUser') },
            ]}
            placeholder={t('common.search')}
            required
          />
        </FormSection>
      )}
    </BaseModal>
  );
};

export const AddUserModal = memo(AddUserModalComponent);
AddUserModal.displayName = 'AddUserModal';