import { Link } from '@mui/material';
import { useTranslation } from 'react-i18next';

interface DeviceComparisonLinkProps {
  isSelected?: boolean;
  isComparison?: boolean;
  canAddToComparison?: boolean;
  onComparisonToggle?: () => void;
}

export const DeviceComparisonLink: React.FC<DeviceComparisonLinkProps> = ({
  isSelected,
  isComparison,
  canAddToComparison,
  onComparisonToggle,
}) => {
  const { t } = useTranslation();

  return (
    !isSelected &&
    onComparisonToggle &&
    (isComparison || canAddToComparison) && (
      <Link
        onClick={onComparisonToggle}
        sx={{
          cursor: 'pointer',
          color: isComparison ? 'secondary.main' : 'primary.main',
        }}
      >
        {isComparison ? t('pages.dashboards.removeFromComparison') : t('pages.dashboards.addToComparison')}
      </Link>
    )
  );
};
