import React from 'react';
import { useTranslation } from 'react-i18next';
import { TableRow, TableCell, Checkbox, IconButton, Menu, MenuItem, Chip } from '@mui/material';
import { MoreVert as MoreVertIcon } from '@mui/icons-material';
import type { DeviceProfile } from '../../types/deviceProfile';

interface DeviceProfileListItemProps {
  deviceProfile: DeviceProfile;
  isSelected: boolean;
  onSelect: (event: React.MouseEvent<unknown>, id: string) => void;
  onView: (deviceProfile: DeviceProfile) => void;
  onDelete?: (deviceProfile: DeviceProfile) => void;
  formatTimestamp: (timestamp: string) => string;
  showCheckbox?: boolean;
  menuAnchor: HTMLElement | null;
  selectedRowId: string | null;
  onMenuOpen: (event: React.MouseEvent<HTMLElement>, id: string) => void;
  onMenuClose: () => void;
}

export const DeviceProfileListItem: React.FC<DeviceProfileListItemProps> = ({
  deviceProfile,
  isSelected,
  onSelect,
  onView,
  onDelete,
  formatTimestamp,
  showCheckbox = true,
  menuAnchor,
  selectedRowId,
  onMenuOpen,
  onMenuClose,
}) => {
  const { t } = useTranslation();

  const handleRowClick = (event: React.MouseEvent) => {
    // Don't trigger row click if clicking on menu button
    if ((event.target as HTMLElement).closest('button')) {
      return;
    }
    onView(deviceProfile);
  };

  const handleMenuView = () => {
    onView(deviceProfile);
    onMenuClose();
  };

  const handleMenuDelete = () => {
    if (onDelete) {
      onDelete(deviceProfile);
    }
    onMenuClose();
  };

  return (
    <>
      <TableRow
        hover
        onClick={handleRowClick}
        role="row"
        aria-checked={isSelected}
        tabIndex={-1}
        selected={isSelected}
        sx={{ cursor: 'pointer' }}
      >
        {showCheckbox && (
          <TableCell padding="checkbox">
            <Checkbox
              color="primary"
              checked={isSelected}
              onChange={(event) => onSelect(event as any, deviceProfile.id)}
              onClick={(event) => event.stopPropagation()}
            />
          </TableCell>
        )}
        <TableCell component="th" scope="row">
          {deviceProfile.name}
        </TableCell>
        <TableCell>
          {deviceProfile.type || t('common.notSpecified')}
        </TableCell>
        <TableCell>
          {deviceProfile.description || t('common.notSpecified')}
        </TableCell>
        <TableCell>
          <Chip
            label={deviceProfile.isDefault ? t('common.yes') : t('common.no')}
            color={deviceProfile.isDefault ? 'primary' : 'default'}
            size="small"
          />
        </TableCell>
        <TableCell>
          {formatTimestamp(deviceProfile.createdTime)}
        </TableCell>
        <TableCell align="right">
          <IconButton
            aria-label="more"
            onClick={(event) => onMenuOpen(event, deviceProfile.id)}
            size="small"
          >
            <MoreVertIcon />
          </IconButton>
        </TableCell>
      </TableRow>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor) && selectedRowId === deviceProfile.id}
        onClose={onMenuClose}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
      >
        <MenuItem onClick={handleMenuView}>
          {t('pages.deviceProfiles.view')}
        </MenuItem>
        {onDelete && (
          <MenuItem onClick={handleMenuDelete}>
            {t('common.delete')}
          </MenuItem>
        )}
      </Menu>
    </>
  );
};