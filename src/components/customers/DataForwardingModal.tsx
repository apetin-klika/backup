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
  ToggleButtonGroup,
  ToggleButton,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  Divider,
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon, Upload as UploadIcon } from '@mui/icons-material';
import { BaseModal } from '../common/BaseModal';
import { useNotification } from '../../hooks/useNotification';
import { useGetCustomerConfigQuery, useSetCustomerConfigMutation } from '../../store/api/customersApi';
import type { DataForwarding } from '../../store/api/customersApi';

interface MQTTCredentials {
  type: 'Anonymous' | 'Basic' | 'PEM';
  username?: string;
  password?: string;
  caCert?: string;
  caCertFileName?: string;
  cert?: string;
  certFileName?: string;
  privateKey?: string;
  privateKeyFileName?: string;
}

interface DataForwardingModalProps {
  open: boolean;
  onClose: () => void;
  customerId: string;
  customerName?: string;
}

// Validation schema factory function that accepts translation function
const createDataForwardingSchema = (t: (key: string) => string) => {
  return z
    .object({
      enabled: z.boolean(),
      forwardingType: z.enum(['TCP', 'MQTT']),
      // TCP fields
      hosts: z
        .array(z.string().min(1, t('pages.customers.dataForwarding.validation.hostNotEmpty')))
        .max(3, t('pages.customers.dataForwarding.validation.maxHosts'))
        .optional(),
      ports: z
        .array(
          z
            .number()
            .min(1, t('pages.customers.dataForwarding.validation.portRange'))
            .max(65535, t('pages.customers.dataForwarding.validation.portRange')),
        )
        .max(3, t('pages.customers.dataForwarding.validation.maxPorts'))
        .optional(),
      // MQTT fields
      clientId: z.string().optional(),
      mqttHost: z.string().optional(),
      topicPattern: z.string().optional(),
      mqttPort: z.number().optional(),
      ssl: z.boolean().optional(),
      credentialsType: z.enum(['Anonymous', 'Basic', 'PEM']).optional(),
      // Basic auth
      username: z.string().optional(),
      password: z.string().optional(),
      // PEM auth
      caCert: z.string().optional(),
      caCertFileName: z.string().optional(),
      cert: z.string().optional(),
      certFileName: z.string().optional(),
      privateKey: z.string().optional(),
      privateKeyFileName: z.string().optional(),
    })
    .refine(
      (data) => {
        if (!data.enabled) return true;
        if (data.forwardingType === 'TCP') {
          if (!data.hosts || !data.ports) return false;
          return data.hosts.length === data.ports.length && data.hosts.length > 0;
        }
        return true;
      },
      {
        message: t('pages.customers.dataForwarding.validation.hostsPortsMatch'),
        path: ['hosts'],
      },
    )
    .refine(
      (data) => {
        if (!data.enabled || data.forwardingType !== 'TCP' || !data.hosts || !data.ports) return true;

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
      },
    )
    .refine(
      (data) => {
        if (!data.enabled || data.forwardingType !== 'MQTT') return true;
        return !!data.clientId && !!data.mqttHost && !!data.topicPattern && data.mqttPort !== undefined;
      },
      {
        message: t('pages.customers.dataForwarding.validation.mqttRequired'),
        path: ['clientId'],
      },
    );
};

type DataForwardingFormData = z.infer<ReturnType<typeof createDataForwardingSchema>>;

interface ValidationError {
  path: string[];
  message: string;
}

interface BackendError {
  data?: {
    message?: string;
    errors?: ValidationError[];
    errorCode?: string;
  };
  status?: number;
}

export const DataForwardingModal: React.FC<DataForwardingModalProps> = ({
  open,
  onClose,
  customerId,
  customerName,
}) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [hostPortPairs, setHostPortPairs] = useState<Array<{ host: string; port: string }>>([{ host: '', port: '' }]);
  const [backendErrors, setBackendErrors] = useState<Record<string, string>>({});
  const [credentialsTouched, setCredentialsTouched] = useState(false);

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
      forwardingType: 'TCP',
      hosts: [],
      ports: [],
      clientId: '',
      mqttHost: '',
      topicPattern: '',
      mqttPort: 1883,
      ssl: false,
      credentialsType: 'Anonymous',
      username: '',
      password: '',
      caCert: '',
      caCertFileName: '',
      cert: '',
      certFileName: '',
      privateKey: '',
      privateKeyFileName: '',
    },
  });

  const isEnabled = watch('enabled');
  const forwardingType = watch('forwardingType');
  const credentialsType = watch('credentialsType');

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

      if (isForwardingEnabled && forwarding.config && 'type' in forwarding.config) {
        if (forwarding.config.type === 'TCP') {
          const tcpConfig = forwarding.config;
          setValue('forwardingType', 'TCP');
          setValue('hosts', tcpConfig.hosts);
          setValue('ports', tcpConfig.ports);

          // Populate host-port pairs for display
          const pairs = tcpConfig.hosts.map((host, idx) => ({
            host,
            port: tcpConfig.ports[idx]?.toString() || '',
          }));
          setHostPortPairs(pairs.length > 0 ? pairs : [{ host: '', port: '' }]);
        } else if (forwarding.config.type === 'MQTT') {
          const mqttConfig = forwarding.config;
          setValue('forwardingType', 'MQTT');
          setValue('clientId', mqttConfig.clientId);
          setValue('mqttHost', mqttConfig.host);
          setValue('topicPattern', mqttConfig.topicPattern);
          setValue('mqttPort', mqttConfig.port);
          setValue('ssl', mqttConfig.ssl);

          // Handle credentials
          const creds = mqttConfig.credentials;
          if (creds) {
            setValue('credentialsType', creds.type);
            if (creds.type === 'Basic') {
              setValue('username', creds.username);
              setValue('password', creds.password);
            } else if (creds.type === 'PEM') {
              setValue('caCert', creds.caCert || '');
              setValue('caCertFileName', creds.caCertFileName || '');
              setValue('cert', creds.cert || '');
              setValue('certFileName', creds.certFileName || '');
              setValue('privateKey', creds.privateKey);
              setValue('privateKeyFileName', creds.privateKeyFileName);
            }
          }
          // Mark credentials as not touched since we're loading existing config
          setCredentialsTouched(false);
        }
      } else {
        // Reset to default if no valid config
        setValue('forwardingType', 'TCP');
        setHostPortPairs([{ host: '', port: '' }]);
      }
    } else if (open && !isLoadingConfig) {
      // If modal is open but no config data yet, reset to defaults
      setValue('enabled', false);
      setValue('forwardingType', 'TCP');
      setHostPortPairs([{ host: '', port: '' }]);
      setCredentialsTouched(false);
    }
  }, [open, configData, setValue, isLoadingConfig]);

  const handleClose = () => {
    reset();
    setHostPortPairs([{ host: '', port: '' }]);
    setBackendErrors({});
    setCredentialsTouched(false);
    onClose();
  };

  // Parse backend validation errors
  const parseBackendErrors = (error: BackendError): Record<string, string> => {
    const errorMap: Record<string, string> = {};

    if (error.data?.errors) {
      error.data.errors.forEach((err) => {
        const path = err.path;
        const message = err.message;

        // Map error paths to form field names
        if (path.includes('caCert')) {
          errorMap.caCert = message;
        } else if (path.includes('cert') && !path.includes('caCert')) {
          errorMap.cert = message;
        } else if (path.includes('privateKey')) {
          errorMap.privateKey = message;
        } else if (path.includes('username')) {
          errorMap.username = message;
        } else if (path.includes('password')) {
          errorMap.password = message;
        } else if (path.includes('clientId')) {
          errorMap.clientId = message;
        } else if (path.includes('host') && path.includes('mqtt')) {
          errorMap.mqttHost = message;
        } else if (path.includes('topicPattern')) {
          errorMap.topicPattern = message;
        } else if (path.includes('port') && path.includes('mqtt')) {
          errorMap.mqttPort = message;
        } else if (path.includes('hosts')) {
          errorMap.hosts = message;
        } else if (path.includes('ports')) {
          errorMap.ports = message;
        }
      });
    }

    return errorMap;
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>, field: 'caCert' | 'cert' | 'privateKey') => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setValue(field, content);
      setValue(`${field}FileName` as keyof DataForwardingFormData, file.name);
      // Mark credentials as touched when user uploads a file
      setCredentialsTouched(true);
      // Clear backend error for this field when user uploads a new file
      setBackendErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    };
    reader.readAsText(file);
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
      // Clear previous backend errors
      setBackendErrors({});

      // Build the data forwarding payload according to backend schema
      let dataForwarding: DataForwarding;

      if (!data.enabled) {
        dataForwarding = {
          enabled: false,
          config: {},
        };
      } else if (data.forwardingType === 'TCP') {
        dataForwarding = {
          enabled: true,
          config: {
            type: 'TCP',
            hosts: data.hosts || [],
            ports: data.ports || [],
          },
        };
      } else {
        // MQTT configuration
        let credentials: MQTTCredentials | undefined;

        // Only include credentials if user has touched them (uploaded files, changed password, etc.)
        // or if this is a new configuration (no existing config)
        const hasExistingConfig =
          configData?.dataForwarding?.enabled &&
          configData.dataForwarding.config &&
          'type' in configData.dataForwarding.config &&
          configData.dataForwarding.config.type === 'MQTT';

        if (credentialsTouched || !hasExistingConfig) {
          if (data.credentialsType === 'Anonymous') {
            credentials = { type: 'Anonymous' as const };
          } else if (data.credentialsType === 'Basic') {
            credentials = {
              type: 'Basic' as const,
              username: data.username || '',
              password: data.password || '',
            };
          } else {
            credentials = {
              type: 'PEM' as const,
              caCert: data.caCert || '',
              caCertFileName: data.caCertFileName || '',
              cert: data.cert || '',
              certFileName: data.certFileName || '',
              privateKey: data.privateKey || '',
              privateKeyFileName: data.privateKeyFileName || '',
            };
          }
        }
        // If credentials is undefined, backend will use existing credentials

        dataForwarding = {
          enabled: true,
          config: {
            type: 'MQTT',
            clientId: data.clientId || '',
            host: data.mqttHost || '',
            topicPattern: data.topicPattern || '',
            port: data.mqttPort || 1883,
            ssl: data.ssl || false,
            ...(credentials && { credentials }),
          },
        };
      }

      await setCustomerConfig({
        customerId,
        dataForwarding,
      }).unwrap();

      showSuccess(t('pages.customers.dataForwarding.saveSuccess', { name: customerName || customerId }));
      handleClose();
    } catch (error) {
      console.error('Failed to save data forwarding config:', error);

      // Handle validation errors from backend
      const backendError = error as BackendError;
      if (backendError.status === 400 && backendError.data?.errorCode === 'VALIDATION_FAILED') {
        const parsedErrors = parseBackendErrors(backendError);
        setBackendErrors(parsedErrors);

        // Show a general error message
        const errorCount = Object.keys(parsedErrors).length;
        if (errorCount > 0) {
          showError(t('pages.customers.dataForwarding.validationError', { count: errorCount }));
        } else {
          showError(t('pages.customers.dataForwarding.saveError'));
        }
      } else {
        showError(t('pages.customers.dataForwarding.saveError'));
      }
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
              {/* Forwarding Type Selector */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 500 }}>
                  {t('pages.customers.dataForwarding.forwardingType')}
                </Typography>
                <Controller
                  name="forwardingType"
                  control={control}
                  render={({ field }) => (
                    <ToggleButtonGroup {...field} exclusive fullWidth size="small" sx={{ mb: 2 }}>
                      <ToggleButton value="TCP">{t('pages.customers.dataForwarding.tcp')}</ToggleButton>
                      <ToggleButton value="MQTT">{t('pages.customers.dataForwarding.mqtt')}</ToggleButton>
                    </ToggleButtonGroup>
                  )}
                />
              </Box>

              <Divider sx={{ mb: 3 }} />

              {/* TCP Configuration */}
              {forwardingType === 'TCP' && (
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
                    {t('pages.customers.dataForwarding.tcpHelperText')}
                  </Typography>
                </Box>
              )}

              {/* MQTT Configuration */}
              {forwardingType === 'MQTT' && (
                <Box>
                  <Typography variant="subtitle2" sx={{ mb: 2, fontWeight: 500 }}>
                    {t('pages.customers.dataForwarding.mqttConfiguration')}
                  </Typography>

                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Controller
                      name="clientId"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label={t('pages.customers.dataForwarding.clientId')}
                          size="small"
                          fullWidth
                          required
                          error={!!errors.clientId || !!backendErrors.clientId}
                          helperText={backendErrors.clientId || errors.clientId?.message}
                          placeholder="my-mqtt-client"
                        />
                      )}
                    />

                    <Controller
                      name="mqttHost"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label={t('pages.customers.dataForwarding.mqttHost')}
                          size="small"
                          fullWidth
                          required
                          error={!!errors.mqttHost || !!backendErrors.mqttHost}
                          helperText={backendErrors.mqttHost || errors.mqttHost?.message}
                          placeholder="mqtt.example.com"
                        />
                      )}
                    />

                    <Box sx={{ display: 'flex', gap: 2 }}>
                      <Controller
                        name="mqttPort"
                        control={control}
                        render={({ field }) => (
                          <TextField
                            {...field}
                            value={field.value}
                            onChange={(e) => {
                              const value = e.target.value;
                              field.onChange(value === '' ? undefined : Number(value));
                            }}
                            label={t('pages.customers.dataForwarding.mqttPort')}
                            type="number"
                            inputProps={{ min: 0, max: 65535 }}
                            size="small"
                            sx={{ width: '150px' }}
                            required
                            error={!!errors.mqttPort || !!backendErrors.mqttPort}
                            helperText={backendErrors.mqttPort || errors.mqttPort?.message}
                          />
                        )}
                      />

                      <Controller
                        name="ssl"
                        control={control}
                        render={({ field }) => (
                          <FormControlLabel
                            control={<Switch {...field} checked={field.value} />}
                            label={t('pages.customers.dataForwarding.ssl')}
                          />
                        )}
                      />
                    </Box>

                    <Controller
                      name="topicPattern"
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          label={t('pages.customers.dataForwarding.topicPattern')}
                          size="small"
                          fullWidth
                          required
                          error={!!errors.topicPattern || !!backendErrors.topicPattern}
                          helperText={
                            backendErrors.topicPattern ||
                            errors.topicPattern?.message ||
                            t('pages.customers.dataForwarding.topicPatternHelper')
                          }
                          placeholder="devices/{deviceId}/data"
                        />
                      )}
                    />

                    <Divider sx={{ my: 2 }} />

                    <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 500 }}>
                      {t('pages.customers.dataForwarding.credentials')}
                    </Typography>

                    <Controller
                      name="credentialsType"
                      control={control}
                      render={({ field }) => (
                        <FormControl fullWidth size="small">
                          <InputLabel>{t('pages.customers.dataForwarding.credentialsType')}</InputLabel>
                          <Select
                            {...field}
                            label={t('pages.customers.dataForwarding.credentialsType')}
                            onChange={(e) => {
                              field.onChange(e);
                              // Mark credentials as touched when user changes credential type
                              setCredentialsTouched(true);
                            }}
                          >
                            <MenuItem value="Anonymous">{t('pages.customers.dataForwarding.anonymous')}</MenuItem>
                            <MenuItem value="Basic">{t('pages.customers.dataForwarding.basicAuth')}</MenuItem>
                            <MenuItem value="PEM">{t('pages.customers.dataForwarding.pemCertificates')}</MenuItem>
                          </Select>
                        </FormControl>
                      )}
                    />

                    {credentialsType === 'Basic' && (
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                        <Controller
                          name="username"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              label={t('pages.customers.dataForwarding.username')}
                              size="small"
                              fullWidth
                              required
                              error={!!errors.username || !!backendErrors.username}
                              helperText={backendErrors.username || errors.username?.message}
                              onChange={(e) => {
                                field.onChange(e);
                                // Mark credentials as touched when user types username
                                setCredentialsTouched(true);
                              }}
                            />
                          )}
                        />
                        <Controller
                          name="password"
                          control={control}
                          render={({ field }) => (
                            <TextField
                              {...field}
                              label={t('pages.customers.dataForwarding.password')}
                              type="password"
                              size="small"
                              fullWidth
                              required
                              error={!!errors.password || !!backendErrors.password}
                              helperText={backendErrors.password || errors.password?.message}
                              onChange={(e) => {
                                field.onChange(e);
                                // Mark credentials as touched when user types password
                                setCredentialsTouched(true);
                              }}
                            />
                          )}
                        />
                      </Box>
                    )}

                    {credentialsType === 'PEM' && (
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}>
                        <Box>
                          <Button
                            variant="outlined"
                            component="label"
                            startIcon={<UploadIcon />}
                            size="small"
                            fullWidth
                            color={backendErrors.caCert ? 'error' : 'primary'}
                          >
                            {t('pages.customers.dataForwarding.uploadCaCert')}
                            <input
                              type="file"
                              hidden
                              accept=".pem,.crt,.cer"
                              onChange={(e) => handleFileUpload(e, 'caCert')}
                            />
                          </Button>
                          <Controller
                            name="caCertFileName"
                            control={control}
                            render={({ field }) => (
                              <FormHelperText error={!!backendErrors.caCert}>
                                {backendErrors.caCert ||
                                  field.value ||
                                  t('pages.customers.dataForwarding.noFileSelected')}
                              </FormHelperText>
                            )}
                          />
                        </Box>

                        <Box>
                          <Button
                            variant="outlined"
                            component="label"
                            startIcon={<UploadIcon />}
                            size="small"
                            fullWidth
                            color={backendErrors.cert ? 'error' : 'primary'}
                          >
                            {t('pages.customers.dataForwarding.uploadClientCert')}
                            <input
                              type="file"
                              hidden
                              accept=".pem,.crt,.cer"
                              onChange={(e) => handleFileUpload(e, 'cert')}
                            />
                          </Button>
                          <Controller
                            name="certFileName"
                            control={control}
                            render={({ field }) => (
                              <FormHelperText error={!!backendErrors.cert}>
                                {backendErrors.cert ||
                                  field.value ||
                                  t('pages.customers.dataForwarding.noFileSelected')}
                              </FormHelperText>
                            )}
                          />
                        </Box>

                        <Box>
                          <Button
                            variant="outlined"
                            component="label"
                            startIcon={<UploadIcon />}
                            size="small"
                            fullWidth
                            color={backendErrors.privateKey ? 'error' : 'primary'}
                          >
                            {t('pages.customers.dataForwarding.uploadPrivateKey')}
                            <input
                              type="file"
                              hidden
                              accept=".pem,.key"
                              onChange={(e) => handleFileUpload(e, 'privateKey')}
                            />
                          </Button>
                          <Controller
                            name="privateKeyFileName"
                            control={control}
                            render={({ field }) => (
                              <FormHelperText error={!!backendErrors.privateKey}>
                                {backendErrors.privateKey ||
                                  field.value ||
                                  t('pages.customers.dataForwarding.noFileSelected')}
                              </FormHelperText>
                            )}
                          />
                        </Box>

                        {(errors.caCert || Object.keys(backendErrors).length > 0) && (
                          <Alert severity="error">
                            {errors.caCert?.message || t('pages.customers.dataForwarding.certificateValidationError')}
                          </Alert>
                        )}
                      </Box>
                    )}

                    <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
                      {t('pages.customers.dataForwarding.mqttHelperText')}
                    </Typography>
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </Box>
      )}
    </BaseModal>
  );
};
