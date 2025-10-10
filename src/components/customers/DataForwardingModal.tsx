import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Box,
  TextField,
  Switch,
  FormControlLabel,
  Typography,
  CircularProgress,
  Alert,
  IconButton,
  Button,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { BaseModal } from '../common/BaseModal';
import { useNotification } from '../../hooks/useNotification';
import { useGetCustomerConfigQuery, useSetCustomerConfigMutation } from '../../store/api/customersApi';
import type { DataForwarding } from '../../store/api/customersApi';

interface DataForwardingModalProps {
  open: boolean;
  onClose: () => void;
  customerId: string;
  customerName?: string;
}

// Validation schema factory function that accepts translation function
const createDataForwardingSchema = (t: (key: string) => string) => {
  return z.object({
    enabled: z.boolean(),
    hosts: z.array(z.string().min(1, t('pages.customers.dataForwarding.validation.hostNotEmpty'))).max(3, t('pages.customers.dataForwarding.validation.maxHosts')).optional(),
    ports: z.array(z.number().min(1, t('pages.customers.dataForwarding.validation.portRange')).max(65535, t('pages.customers.dataForwarding.validation.portRange'))).max(3, t('pages.customers.dataForwarding.validation.maxPorts')).optional(),
  }).refine(
    (data) => {
      if (!data.enabled) return true;
      if (!data.hosts || !data.ports) return false;
      return data.hosts.length === data.ports.length && data.hosts.length > 0;
    },
    {
      message: t('pages.customers.dataForwarding.validation.hostsPortsMatch'),
      path: ['hosts'],
    }
  ).refine(
    (data) => {
      if (!data.enabled || !data.hosts || !data.ports) return true;
      
      // Check for duplicate host:port pairs
      const pairs = new Set<string>();
      for (let i = 0; i < data.hosts.length; i++) {
        const pair = `${data.hosts[i]}:${data.ports[i]}`;
        if (pairs.has(pair)) {
          return false;
        }
        pairs.add(pair);
      }
      return true;
    },
    {
      message: t('pages.customers.dataForwarding.validation.duplicateEndpoints'),
      path: ['hosts'],
    }
  );
};

type DataForwardingFormData = z.infer<ReturnType<typeof createDataForwardingSchema>>;

export const DataForwardingModal: React.FC<DataForwardingModalProps> = ({
  open,
  onClose,
  customerId,
  customerName,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [hostPortPairs, setHostPortPairs] = useState<Array<{ host: string; port: string }>>([
    { host: '', port: '' },
  ]);

  const {
    data: configData,
    isLoading: isLoadingConfig,
    error: configError,
    refetch,
  } = useGetCustomerConfigQuery(customerId, {
    skip: !open || !customerId,
    refetchOnMountOrArgChange: true,
  });

  const [setCustomerConfig, { isLoading: isSaving }] = useSetCustomerConfigMutation();

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
    reset,
  } = useForm<DataForwardingFormData>({
    resolver: zodResolver(createDataForwardingSchema(t)),
    defaultValues: {
      enabled: false,
      hosts: [],
      ports: [],
    },
  });

  const isEnabled = watch('enabled');

  // Refetch config when modal opens
  useEffect(() => {
    if (open && customerId) {
      refetch();
    }
  }, [open, customerId, refetch]);

  // Load existing configuration when modal opens
  useEffect(() => {
    if (open && configData?.dataForwarding) {
      const forwarding = configData.dataForwarding;
      const isForwardingEnabled = forwarding.enabled;
      
      setValue('enabled', isForwardingEnabled);

      if (isForwardingEnabled && forwarding.config && 'type' in forwarding.config && forwarding.config.type === 'TCP') {
        const tcpConfig = forwarding.config;
        setValue('hosts', tcpConfig.hosts);
        setValue('ports', tcpConfig.ports);

        // Populate host-port pairs for display
        const pairs = tcpConfig.hosts.map((host, idx) => ({
          host,
          port: tcpConfig.ports[idx]?.toString() || '',
        }));
        setHostPortPairs(pairs.length > 0 ? pairs : [{ host: '', port: '' }]);
      } else {
        // Reset to default if no valid config
        setHostPortPairs([{ host: '', port: '' }]);
      }
    } else if (open && !isLoadingConfig) {
      // If modal is open but no config data yet, reset to defaults
      setValue('enabled', false);
      setHostPortPairs([{ host: '', port: '' }]);
    }
  }, [open, configData, setValue, isLoadingConfig]);

  const handleClose = () => {
    reset();
    setHostPortPairs([{ host: '', port: '' }]);
    onClose();
  };

  const addHostPortPair = () => {
    if (hostPortPairs.length < 3) {
      setHostPortPairs([...hostPortPairs, { host: '', port: '' }]);
    }
  };

  const removeHostPortPair = (index: number) => {
    if (hostPortPairs.length > 1) {
      const newPairs = hostPortPairs.filter((_, i) => i !== index);
      setHostPortPairs(newPairs);
    }
  };

  const updateHostPortPair = (index: number, field: 'host' | 'port', value: string) => {
    const newPairs = [...hostPortPairs];
    newPairs[index] = { ...newPairs[index], [field]: value };
    setHostPortPairs(newPairs);

    // Update form values
    const hosts = newPairs.map((pair) => pair.host).filter((h) => h.trim() !== '');
    const ports = newPairs.map((pair) => (pair.port ? parseInt(pair.port, 10) : 0)).filter((p) => !isNaN(p));
    setValue('hosts', hosts);
    setValue('ports', ports);
  };

  const onSubmit = async (data: DataForwardingFormData) => {
    try {
      // Build the data forwarding payload according to backend schema
      const dataForwarding: DataForwarding = data.enabled
        ? {
            enabled: true,
            config: {
              type: 'TCP',
              hosts: data.hosts || [],
              ports: data.ports || [],
            },
          }
        : {
            enabled: false,
            config: {},
          };

      await setCustomerConfig({
        customerId,
        dataForwarding,
      }).unwrap();

      showSuccess(t('pages.customers.dataForwarding.saveSuccess', { name: customerName || customerId }));
      handleClose();
    } catch (error) {
      console.error('Failed to save data forwarding config:', error);
      showError(t('pages.customers.dataForwarding.saveError'));
    }
  };

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      title={t('pages.customers.dataForwarding.title')}
      onCancel={handleClose}
      onConfirm={handleSubmit(onSubmit)}
      confirmText={t('common.save')}
      isLoading={isSaving}
      maxWidth="md"
    >
      {isLoadingConfig && (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress />
        </Box>
      )}

      {configError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {t('pages.customers.dataForwarding.loadError')}
          <Button onClick={() => refetch()} size="small" sx={{ ml: 2 }}>
            {t('common.retry')}
          </Button>
        </Alert>
      )}

      {!isLoadingConfig && !configError && (
        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            {t('pages.customers.dataForwarding.description')}
          </Typography>

          <Controller
            name="enabled"
            control={control}
            render={({ field }) => (
              <FormControlLabel
                control={<Switch {...field} checked={field.value} />}
                label={t('pages.customers.dataForwarding.enableForwarding')}
                sx={{ mb: 3 }}
              />
            )}
          />

          {isEnabled && (
            <Box>
              <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 500 }}>
                {t('pages.customers.dataForwarding.tcpEndpoints')}
              </Typography>

              {hostPortPairs.map((pair, index) => (
                <Box key={index} sx={{ display: 'flex', gap: 2, mb: 2, alignItems: 'flex-start' }}>
                  <TextField
                    label={t('pages.customers.dataForwarding.host')}
                    value={pair.host}
                    onChange={(e) => updateHostPortPair(index, 'host', e.target.value)}
                    error={!!errors.hosts}
                    helperText={index === 0 && errors.hosts ? errors.hosts.message : ''}
                    fullWidth
                    size="small"
                    placeholder="192.168.1.100"
                    required
                  />
                  <TextField
                    label={t('pages.customers.dataForwarding.port')}
                    value={pair.port}
                    onChange={(e) => updateHostPortPair(index, 'port', e.target.value)}
                    error={!!errors.ports}
                    type="number"
                    inputProps={{ min: 1, max: 65535 }}
                    fullWidth
                    size="small"
                    placeholder="8080"
                    required
                  />
                  <IconButton
                    onClick={() => removeHostPortPair(index)}
                    disabled={hostPortPairs.length === 1}
                    color="error"
                    size="small"
                    sx={{ mt: 0.5 }}
                  >
                    <DeleteIcon />
                  </IconButton>
                </Box>
              ))}

              {errors.hosts && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {errors.hosts.message}
                </Alert>
              )}

              {hostPortPairs.length < 3 && (
                <Button
                  startIcon={<AddIcon />}
                  onClick={addHostPortPair}
                  variant="outlined"
                  size="small"
                  sx={{ textTransform: 'none' }}
                >
                  {t('pages.customers.dataForwarding.addEndpoint')}
                </Button>
              )}

              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 2 }}>
                {t('pages.customers.dataForwarding.helperText')}
              </Typography>
            </Box>
          )}
        </Box>
      )}
    </BaseModal>
  );
};
