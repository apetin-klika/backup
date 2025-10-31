import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Typography,
  Box,
  Avatar,
  Divider,
  Chip,
  Button,
  CircularProgress,
  Alert,
  Badge,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import {
  Close as CloseIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  Business as BusinessIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  VpnKey as VpnKeyIcon,
  Refresh as RefreshIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Upload as UploadIcon,
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { EditProfileModal } from './EditProfileModal';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { CompanyName } from '../common/CompanyName';
import { TwoFactorSettingsCard } from './TwoFactorSettingsCard';
import {
  useGetUserProfileQuery,
  useUploadProfilePictureMutation,
  useDeleteProfilePictureMutation,
} from '../../store/api/userApi';
import { useUserProfile } from '../../hooks/useUserProfile';
import { useBreakpoints } from '../../hooks/useBreakpoints';
import { useNotification } from '../../hooks/useNotification';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose }) => {
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [photoMenuAnchor, setPhotoMenuAnchor] = useState<null | HTMLElement>(null);
  const { t } = useTranslation();
  const { getFormattedProfile, formatDate } = useUserProfile();
  const { isMobile } = useBreakpoints();
  const notification = useNotification();

  // Fetch user profile data using RTK Query
  const {
    data: user,
    error,
    isLoading,
    refetch,
  } = useGetUserProfileQuery(undefined, {
    skip: !open, // Only fetch when modal is open
  });

  const [uploadProfilePicture, { isLoading: isUploading }] = useUploadProfilePictureMutation();
  const [deleteProfilePicture, { isLoading: isDeleting }] = useDeleteProfilePictureMutation();

  const { fullName, displayRole, roleStyle, initials } = getFormattedProfile(user);

  // #region Handlers

  const handleChangePasswordClick = () => {
    setIsChangePasswordModalOpen(true);
  };

  const handleChangePasswordClose = () => {
    setIsChangePasswordModalOpen(false);
  };

  const handleEditProfileClick = () => {
    setIsEditProfileModalOpen(true);
  };

  const handleEditProfileClose = () => {
    setIsEditProfileModalOpen(false);
  };

  const handleRefresh = () => {
    refetch();
  };

  const handlePhotoMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setPhotoMenuAnchor(event.currentTarget);
  };

  const handlePhotoMenuClose = () => {
    setPhotoMenuAnchor(null);
  };

  const handleUploadClick = () => {
    handlePhotoMenuClose();
    // Trigger file input click
    const fileInput = document.getElementById('profile-picture-input') as HTMLInputElement;
    if (fileInput) {
      fileInput.click();
    }
  };

  const handleRemoveClick = async () => {
    handlePhotoMenuClose();
    if (!user?.profilePictureUrl) return;

    try {
      await deleteProfilePicture().unwrap();
      notification.showSuccess(t('profile.picture.deleted'));
    } catch (error) {
      console.error('Error deleting profile picture:', error);
      notification.showError(t('profile.picture.deleteError'));
    }
  };

  const handleProfilePictureChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file size (2MB max)
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize) {
      notification.showError(t('profile.picture.tooLarge'));
      return;
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      notification.showError(t('profile.picture.invalidType'));
      return;
    }

    try {
      // Convert file to base64
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        try {
          await uploadProfilePicture(base64String).unwrap();
          notification.showSuccess(t('profile.picture.uploaded'));
        } catch (error) {
          console.error('Error uploading profile picture:', error);
          notification.showError(t('profile.picture.uploadError'));
        }
      };
      reader.onerror = () => {
        notification.showError(t('profile.picture.uploadError'));
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error('Error processing profile picture:', error);
      notification.showError(t('profile.picture.uploadError'));
    }

    // Reset input value to allow uploading the same file again
    event.target.value = '';
  };

  // #endregion Handlers

  const renderContent = () => {
    if (isLoading) {
      return (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
          <CircularProgress />
        </Box>
      );
    }

    if (error) {
      return (
        <Box sx={{ p: 2 }}>
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={handleRefresh} startIcon={<RefreshIcon />}>
                {t('common.retry')}
              </Button>
            }
          >
            {t('profile.errorLoading')}
          </Alert>
        </Box>
      );
    }

    if (!user) {
      return (
        <Box sx={{ p: 2 }}>
          <Alert severity="warning">{t('profile.noData')}</Alert>
        </Box>
      );
    }

    return (
      <DialogContent sx={{ pt: 2 }}>
        {/* Avatar and Basic Info */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 3 }}>
          <Badge
            overlap="circular"
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            badgeContent={
              <IconButton
                size="small"
                onClick={handlePhotoMenuOpen}
                disabled={isUploading || isDeleting}
                sx={{
                  color: 'grey.500',
                  '&:hover': {
                    color: 'primary.main',
                    backgroundColor: 'grey.100',
                  },
                }}
              >
                {isUploading || isDeleting ? (
                  <CircularProgress size={16} sx={{ color: 'white' }} />
                ) : (
                  <EditIcon fontSize="small" />
                )}
              </IconButton>
            }
          >
            <Avatar
              src={user.profilePictureUrl}
              sx={{
                width: 80,
                height: 80,
                mb: 2,
                bgcolor: 'primary.dark',
                fontSize: '2rem',
                fontWeight: 500,
              }}
            >
              {!user.profilePictureUrl && initials}
            </Avatar>
          </Badge>

          {/* Hidden file input */}
          <input
            id="profile-picture-input"
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={handleProfilePictureChange}
            disabled={isUploading}
          />

          {/* Photo Menu */}
          <Menu
            anchorEl={photoMenuAnchor}
            open={Boolean(photoMenuAnchor)}
            onClose={handlePhotoMenuClose}
            anchorOrigin={{
              vertical: 'bottom',
              horizontal: 'center',
            }}
            transformOrigin={{
              vertical: 'top',
              horizontal: 'center',
            }}
          >
            <MenuItem onClick={handleUploadClick}>
              <ListItemIcon>
                <UploadIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>{t('profile.picture.upload')}</ListItemText>
            </MenuItem>
            {user.profilePictureUrl && (
              <MenuItem onClick={handleRemoveClick}>
                <ListItemIcon>
                  <DeleteIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>{t('profile.picture.remove')}</ListItemText>
              </MenuItem>
            )}
          </Menu>

          <Typography variant="h6" sx={{ fontWeight: 500, mb: 0.5, mt: 2 }}>
            {fullName}
          </Typography>
          {user.role && (
            <Chip
              label={displayRole}
              size="small"
              sx={{
                backgroundColor: roleStyle.backgroundColor,
                color: 'white',
                fontWeight: 500,
              }}
            />
          )}
        </Box>

        <Divider sx={{ mb: 3 }} />

        {/* Contact Information */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 500, color: 'text.primary' }}>
              {t('profile.contactInformation')}
            </Typography>
            <IconButton
              onClick={handleEditProfileClick}
              size="small"
              title={t('profile.edit.title')}
              sx={{
                color: 'grey.500',
                '&:hover': {
                  color: 'primary.main',
                  backgroundColor: 'grey.100',
                },
              }}
            >
              <EditIcon fontSize="small" />
            </IconButton>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <EmailIcon sx={{ color: 'action.active', fontSize: 20 }} />
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                  {t('profile.email')}
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {user.email}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <PhoneIcon sx={{ color: 'action.active', fontSize: 20 }} />
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                  {t('profile.phone')}
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {user.phone}
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>

        <Divider sx={{ mb: 3 }} />

        {/* Security Settings */}
        <Box sx={{ mb: 3 }}>
          <TwoFactorSettingsCard />
        </Box>

        <Divider sx={{ mb: 3 }} />

        {/* Account Information */}
        <Box>
          <Typography variant="h6" sx={{ mb: 2, fontWeight: 500, color: 'text.primary' }}>
            {t('profile.accountInformation')}
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {user.customerId && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <BusinessIcon sx={{ color: 'action.active', fontSize: 20 }} />
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                    {t('profile.company')}
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    <CompanyName customerId={user.customerId} />
                  </Typography>
                </Box>
              </Box>
            )}

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <PersonIcon sx={{ color: 'action.active', fontSize: 20 }} />
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                  {t('profile.memberSince')}
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 500 }}>
                  {formatDate(user.createdTime)}
                </Typography>
              </Box>
            </Box>

            {user.lastLoginTs && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <ScheduleIcon sx={{ color: 'action.active', fontSize: 20 }} />
                <Box>
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.875rem' }}>
                    {t('profile.lastLogin')}
                  </Typography>
                  <Typography variant="body1" sx={{ fontWeight: 500 }}>
                    {formatDate(user.lastLoginTs)}
                  </Typography>
                </Box>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      disableRestoreFocus
      keepMounted={false}
      PaperProps={{
        sx: {
          borderRadius: 2,
          minHeight: '400px',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pb: 1,
        }}
      >
        <Typography
          component="span"
          variant="h6"
          sx={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {isMobile ? t('profile.titleShort') : t('profile.title')}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <LanguageSwitcher />
          {user && (
            <IconButton
              onClick={handleRefresh}
              size="small"
              title={t('common.refresh')}
              sx={{
                color: 'grey.500',
                '&:hover': {
                  backgroundColor: 'grey.100',
                },
              }}
            >
              <RefreshIcon fontSize="small" />
            </IconButton>
          )}
          <IconButton
            onClick={onClose}
            sx={{
              color: 'grey.500',
              '&:hover': {
                backgroundColor: 'grey.100',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        </Box>
      </DialogTitle>

      {renderContent()}

      {user && (
        <DialogActions sx={{ p: 3, pt: 0, justifyContent: 'space-between' }}>
          <Button
            onClick={handleChangePasswordClick}
            variant="outlined"
            startIcon={<VpnKeyIcon />}
            sx={{ textTransform: 'none' }}
          >
            {t('profile.changePassword')}
          </Button>
          <Button onClick={onClose} variant="contained" sx={{ textTransform: 'none' }}>
            {t('profile.close')}
          </Button>
        </DialogActions>
      )}

      <ChangePasswordModal open={isChangePasswordModalOpen} onClose={handleChangePasswordClose} />
      {user && <EditProfileModal open={isEditProfileModalOpen} onClose={handleEditProfileClose} user={user} />}
    </Dialog>
  );
};
