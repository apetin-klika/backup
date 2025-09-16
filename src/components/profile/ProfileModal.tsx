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
} from '@mui/icons-material';
import { useTranslation } from 'react-i18next';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { EditProfileModal } from './EditProfileModal';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { CompanyName } from '../common/CompanyName';
import { useGetUserProfileQuery } from '../../store/api/userApi';
import { useUserProfile } from '../../hooks/useUserProfile';
import { useBreakpoints } from '../../hooks/useBreakpoints';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose }) => {
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const { t } = useTranslation();
  const { getFormattedProfile, formatDate } = useUserProfile();
  const { isMobile } = useBreakpoints();

  // Fetch user profile data using RTK Query
  const {
    data: user,
    error,
    isLoading,
    refetch,
  } = useGetUserProfileQuery(undefined, {
    skip: !open, // Only fetch when modal is open
  });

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
          <Avatar
            sx={{
              width: 80,
              height: 80,
              mb: 2,
              bgcolor: 'primary.main',
              fontSize: '2rem',
              fontWeight: 500,
            }}
          >
            {initials}
          </Avatar>
          <Typography variant="h6" sx={{ fontWeight: 500, mb: 0.5 }}>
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
                color: 'primary.main',
                '&:hover': {
                  backgroundColor: 'primary.50',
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
      {user && (
        <EditProfileModal open={isEditProfileModalOpen} onClose={handleEditProfileClose} user={user} />
      )}
    </Dialog>
  );
};
