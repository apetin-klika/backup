import { Edit as EditIcon } from '@mui/icons-material';
import { IconButton } from '@mui/material';
import { useTranslation } from 'react-i18next';
import { useRoleUtils } from '../../../hooks/useRole';

interface EditLightsSettingsButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

export const EditLightsSettingsButton: React.FC<EditLightsSettingsButtonProps> = ({ onClick, disabled }) => {
  const { t } = useTranslation();
  const { isTenantAdmin, isCustomerManager } = useRoleUtils();

  const canEditSettings = isTenantAdmin() || isCustomerManager();

  if (!canEditSettings) {
    return null;
  }

  return (
    <IconButton
      onClick={onClick}
      size="small"
      sx={{
        color: 'grey.500',
        '&:hover': {
          backgroundColor: 'grey.100',
          color: 'primary.main',
        },
      }}
      title={t('common.edit')}
      disabled={disabled}
    >
      <EditIcon fontSize="small" />
    </IconButton>
  );
};
