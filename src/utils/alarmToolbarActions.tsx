import { CheckCircle, CheckCircleOutline, Clear } from '@mui/icons-material';
import type { TFunction } from 'i18next';
import type { ActionDefinition } from '../components/common/DataTable';

interface CreateAlarmToolbarActionsParams {
  t: TFunction;
  translationPrefix: 'pages.customerAlarms' | 'pages.deviceAlarms';
  onAcknowledge: () => void;
  onClear: () => void;
  onClearAndAcknowledge: () => void;
}

export const createAlarmToolbarActions = ({
  t,
  translationPrefix,
  onAcknowledge,
  onClear,
  onClearAndAcknowledge,
}: CreateAlarmToolbarActionsParams): ActionDefinition[] => [
  {
    id: 'bulk-acknowledge',
    label: '',
    tooltip: t(`${translationPrefix}.acknowledge`),
    icon: <CheckCircleOutline />,
    onClick: onAcknowledge,
    variant: 'outlined',
  },
  {
    id: 'bulk-clear',
    label: '',
    tooltip: t(`${translationPrefix}.clear`),
    icon: <Clear />,
    onClick: onClear,
    variant: 'text',
  },
  {
    id: 'bulk-clear-acknowledge',
    label: '',
    tooltip: t(`${translationPrefix}.clearAndAcknowledge`),
    icon: <CheckCircle />,
    onClick: onClearAndAcknowledge,
    variant: 'contained',
  },
];
