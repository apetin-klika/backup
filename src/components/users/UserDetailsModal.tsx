import React from 'react';
import { useTranslation } from 'react-i18next';
import type { User } from '../../types/user';
import {
  BaseDetailsModal,
  ReadOnlyField,
  FieldSection,
  GridLayout,
} from '../common';
import { getRoleNameTranslated } from '../../utils/roleFormatUtils';

interface UserDetailsModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  customerName?: string;
}

export const UserDetailsModal: React.FC<UserDetailsModalProps> = ({
  open,
  onClose,
  user,
  customerName,
}) => {
  const { t } = useTranslation();

  if (!user) return null;

  const getLanguageName = (language: string) => {
    switch (language) {
      case 'en':
        return t('pages.users.languages.english');
      case 'es':
        return t('pages.users.languages.spanish');
      default:
        return language;
    }
  };

  // Determine if customer field should be shown (only for CUSTOMER_USER role)
  const shouldShowCustomerField = user.role === 'CUSTOMER_USER';

  return (
    <BaseDetailsModal
      open={open}
      onClose={onClose}
      title={t('modals.userDetails.title')}
    >
      {/* Personal Information */}
      <FieldSection title={t('modals.userDetails.personalInformation')}>
        <GridLayout spacing={2}>
          <ReadOnlyField 
            label={t('modals.userDetails.firstName')} 
            value={user.firstName}
            variant="minimal"
          />
          <ReadOnlyField 
            label={t('modals.userDetails.lastName')} 
            value={user.lastName}
            variant="minimal"
          />
        </GridLayout>

        <GridLayout spacing={2}>
          <ReadOnlyField
            label={t('modals.userDetails.email')}
            value={user.email}
            variant="minimal"
          />
          <ReadOnlyField
            label={t('modals.userDetails.phone')}
            value={user.phone || t('common.notSpecified')}
            variant="minimal"
          />
        </GridLayout>

        <ReadOnlyField
          label={t('modals.userDetails.preferredLanguage')}
          value={getLanguageName(user.preferredLanguage)}
          variant="minimal"
        />
      </FieldSection>

      {/* Account Information */}
      <FieldSection title={t('modals.userDetails.accountInformation')}>
        <GridLayout>
          <ReadOnlyField
            label={t('modals.userDetails.role')}
            value={getRoleNameTranslated(user.role, t)}
            type="chip"
          />
          {shouldShowCustomerField && (
            <ReadOnlyField
              label={t('modals.userDetails.customerName')}
              value={customerName || t('common.unassigned')}
              variant="minimal"
            />
          )}
        </GridLayout>
      </FieldSection>
    </BaseDetailsModal>
  );
};