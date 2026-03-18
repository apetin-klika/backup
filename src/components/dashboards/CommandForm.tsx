import React, { useMemo, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Divider,
  FormControlLabel,
  Switch,
  Checkbox,
  Chip,
  Alert,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  CircularProgress,
  Stack,
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { useEntityForm } from '../../hooks/useEntityForm';
import { useNotification } from '../../hooks/useNotification';
import { FormTextField, FormSelectField, FormSection } from '../common/FormField';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useSendDeviceCommandMutation } from '../../store/api';

interface CommandFormProps {
  deviceId: string;
  snapshot?: DeviceSnapshot;
  onCommandSent?: () => void;
}

export const CommandForm: React.FC<CommandFormProps> = ({ deviceId, snapshot, onCommandSent }) => {
  const { t } = useTranslation();
  const { showSuccess, showError } = useNotification();
  const [sendDeviceCommand, { isLoading: isSending }] = useSendDeviceCommandMutation();

  // Define the validation schema for commands with i18n error messages
  const commandValidationSchema = z.object({
    reportingMode: z.string().optional(),
    requestImage: z.boolean().default(false),
    samplingPeriod: z.string().optional(),
    flashFloodThreshold: z.string().regex(/^$|^(?:[0-1](?:\.\d{1,2})?|2\.(?:[0-4]\d?|5[0-4]?))$/, t('pages.dashboards.commandForm.validation.invalidFlashFloodThreshold')).optional(),
    dropRateThreshold: z.string().regex(/^$|^(?:[0-1](?:\.\d{1,2})?|2(?:\.([0-4]\d?|5[0-4]?)?)?)$/, t('pages.dashboards.commandForm.validation.invalidDropRateThreshold')).optional(),
    imageHoldoffStart: z.string().regex(/^$|^\d{2}$/, t('pages.dashboards.commandForm.validation.mustBe2Digits')).optional(),
    imageHoldoffEnd: z.string().regex(/^$|^\d{2}$/, t('pages.dashboards.commandForm.validation.mustBe2Digits')).optional(),
    depthHoldoff: z.string().regex(/^$|^\d{2}$/, t('pages.dashboards.commandForm.validation.mustBe2Digits')).optional(),
    depth1Level: z.string().refine((val) => val === '' || (/^\d{3}$/.test(val) && parseInt(val, 10) >= 1 && parseInt(val, 10) <= 508), t('pages.dashboards.commandForm.validation.mustBe3DigitsBetween1And508')).optional(),
    depth2Level: z.string().refine((val) => val === '' || (/^\d{3}$/.test(val) && parseInt(val, 10) >= 1 && parseInt(val, 10) <= 508), t('pages.dashboards.commandForm.validation.mustBe3DigitsBetween1And508')).optional(),
    depth3Level: z.string().refine((val) => val === '' || (/^\d{3}$/.test(val) && parseInt(val, 10) >= 1 && parseInt(val, 10) <= 508), t('pages.dashboards.commandForm.validation.mustBe3DigitsBetween1And508')).optional(),
    ipAddress: z.string().regex(/^$|^\d{3}\.\d{3}\.\d{3}\.\d{3}$/, t('pages.dashboards.commandForm.validation.invalidIpFormat')).optional(),
    ipPort: z.string().regex(/^$|^\d{5}$/, t('pages.dashboards.commandForm.validation.mustBe5Digits')).optional(),
    calibrationType: z.string().optional(),
    calibrationValue: z.string().regex(/^$|^\d\.\d{2}$/, t('pages.dashboards.commandForm.validation.invalidCalibrationFormat')).optional(),
    rebootUnit: z.boolean().default(false),
    gpsResync: z.boolean().default(false),
    depthDetectionImaging: z.string().optional(),
    flashFloodImaging: z.string().optional(),
    dropRateImaging: z.string().optional(),
    highResolutionImaging: z.string().optional(),
    saltwaterAdjustment: z.string().optional(),
    disableFlashFloodThreshold: z.boolean().default(false),
    disableDropRateThreshold: z.boolean().default(false),
    disableDepth1Level: z.boolean().default(false),
    disableDepth2Level: z.boolean().default(false),
    disableDepth3Level: z.boolean().default(false),
    disableDepthHoldoff: z.boolean().default(false),
  });

  type CommandFormData = z.infer<typeof commandValidationSchema>;

  const defaultValues: CommandFormData = {
    reportingMode: '',
    requestImage: false,
    samplingPeriod: '',
    flashFloodThreshold: '',
    dropRateThreshold: '',
    imageHoldoffStart: '',
    imageHoldoffEnd: '',
    depthHoldoff: '',
    depth1Level: '',
    depth2Level: '',
    depth3Level: '',
    ipAddress: '',
    ipPort: '',
    calibrationType: '',
    calibrationValue: '',
    rebootUnit: false,
    gpsResync: false,
    depthDetectionImaging: '',
    flashFloodImaging: '',
    dropRateImaging: '',
    highResolutionImaging: '',
    saltwaterAdjustment: '',
    disableFlashFloodThreshold: false,
    disableDropRateThreshold: false,
    disableDepth1Level: false,
    disableDepth2Level: false,
    disableDepth3Level: false,
    disableDepthHoldoff: false,
  };

  const {
    control,
    watch,
    setValue,
    formState: { isSubmitting, isValid },
    onSubmit,
    reset,
  } = useEntityForm({
    schema: commandValidationSchema,
    defaultValues,
    onSubmit: async (data: CommandFormData) => {
      try {
        const commands = buildCommandArray(data);
        if (commands.length === 0) {
          showError(t('pages.dashboards.commandForm.noCommandsSelected'));
          return;
        }

        await sendDeviceCommand({
          deviceId,
          body: {
            type: 'LEGACY',
            params: {
              imei: snapshot?.IMEI as string,
              nodeId: snapshot?.NI as string,
              commands,
            },
          },
        }).unwrap();
        
        showSuccess(t('pages.dashboards.commandForm.commandsSentSuccessfully'));
        reset();
        onCommandSent?.();
      } catch (error) {
        console.error('Error sending commands:', error);
        showError(t('pages.dashboards.commandForm.errorSendingCommands'));
      }
    },
  });

  const watchedValues = watch();

  const getCurrentValueText = useCallback((fieldName: string): React.ReactNode | undefined => {
    if (!snapshot) return undefined;

    const cvLabel = t('pages.dashboards.commandForm.currentValues.current', { value: '' }).replace(/\s*$/, ' ');
    const cv = (value: string): React.ReactNode => <>{cvLabel}<strong>{value}</strong></>;
    const cvDisabled: React.ReactNode = <>{cvLabel}<strong>{t('pages.dashboards.commandForm.currentValues.disabled')}</strong></>;
    const enabledLabel = t('pages.dashboards.commandForm.currentValues.enabled');
    const disabledLabel = t('pages.dashboards.commandForm.currentValues.disabled');

    switch (fieldName) {
      case 'reportingMode': {
        const val = snapshot.mode;
        if (val == null) return undefined;
        const labels: Record<string, string> = {
          '0': t('pages.dashboards.commandForm.currentValues.auto'),
          '1': t('pages.dashboards.commandForm.currentValues.fast'),
          '2': t('pages.dashboards.commandForm.currentValues.slow'),
        };
        return cv(`${labels[val] || val} (${val})`);
      }
      case 'samplingPeriod': {
        const val = snapshot.samp;
        if (val == null) return undefined;
        const labels: Record<string, string> = { '0': '30s', '1': '60s' };
        return cv(`${labels[val] || val} (${val})`);
      }
      case 'flashFloodThreshold': {
        const val = snapshot.ffThreshold;
        if (val == null) return undefined;
        if (snapshot.ffEnable === '0') return cvDisabled;
        return cv(`${val} in/s`);
      }
      case 'dropRateThreshold': {
        const val = snapshot.dropThresh;
        if (val == null) return undefined;
        if (snapshot.dRenable === '0') return cvDisabled;
        return cv(`${val} in/s`);
      }
      case 'depth1Level': {
        const val = snapshot.depthDet1;
        if (val == null) return undefined;
        if (val === '255') return cvDisabled;
        return cv(`${val} inches`);
      }
      case 'depth2Level': {
        const val = snapshot.depthDet2;
        if (val == null) return undefined;
        if (val === '255') return cvDisabled;
        return cv(`${val} inches`);
      }
      case 'depth3Level': {
        const val = snapshot.depthDet3;
        if (val == null) return undefined;
        if (val === '255') return cvDisabled;
        return cv(`${val} inches`);
      }
      case 'depthHoldoff': {
        const val = snapshot.depthHoldHours;
        if (val == null) return undefined;
        if (val === '0') return cvDisabled;
        return cv(`${val} hours`);
      }
      case 'imageHoldoffStart': {
        const val = snapshot.imgHoldStart;
        if (val == null) return undefined;
        return cv(`${val} UTC`);
      }
      case 'imageHoldoffEnd': {
        const val = snapshot.imgHoldEnd;
        if (val == null) return undefined;
        return cv(`${val} UTC`);
      }
      case 'ipAddress': {
        const val = snapshot.ipAddress;
        if (val == null) return undefined;
        return cv(val);
      }
      case 'ipPort': {
        const val = snapshot.port;
        if (val == null) return undefined;
        return cv(val);
      }
      case 'calibrationType': {
        const val = snapshot.calType;
        if (val == null) return undefined;
        const labels: Record<string, string> = {
          '0': t('pages.dashboards.commandForm.currentValues.lps'),
          '1': t('pages.dashboards.commandForm.currentValues.wlr')
        };
        return cv(`${labels[val] || val} (${val})`);
      }
      case 'calibrationValue': {
        const val = snapshot.calibration;
        if (val == null) return undefined;
        return cv(val);
      }
      case 'depthDetectionImaging': {
        const val = snapshot.dDetImgEnable;
        if (val == null) return undefined;
        return cv(`${val === '1' ? enabledLabel : disabledLabel} (${val})`);
      }
      case 'flashFloodImaging': {
        const val = snapshot.ffImgEnable;
        if (val == null) return undefined;
        return cv(`${val === '1' ? enabledLabel : disabledLabel} (${val})`);
      }
      case 'dropRateImaging': {
        const val = snapshot.dRateImgEnable;
        if (val == null) return undefined;
        return cv(`${val === '1' ? enabledLabel : disabledLabel} (${val})`);
      }
      case 'highResolutionImaging': {
        const val = snapshot.hResImgEnable;
        if (val == null) return undefined;
        const labels: Record<string, string> = {
          '0': t('pages.dashboards.commandForm.currentValues.lowRes'),
          '1': t('pages.dashboards.commandForm.currentValues.highRes'),
          '2': t('pages.dashboards.commandForm.currentValues.highRes'),
        };
        return cv(`${labels[val] || val} (${val})`);
      }
      case 'saltwaterAdjustment': {
        const val = snapshot.saltwater;
        if (val == null) return undefined;
        return cv(`${val === '1' ? enabledLabel : disabledLabel} (${val})`);
      }
      default:
        return undefined;
    }
  }, [snapshot, t]);

  const buildCommandArray = useCallback((data: CommandFormData): string[] => {
    const commands: string[] = [];

    if (data.reportingMode && data.reportingMode !== '') {
      commands.push(`M:${data.reportingMode}`);
    }

    if (data.requestImage) {
      commands.push('I:5');
    }

    if (data.samplingPeriod && data.samplingPeriod !== '') {
      commands.push(`S:${data.samplingPeriod}`);
    }

    if (data.disableFlashFloodThreshold) {
      commands.push('F:255');
    } else if (data.flashFloodThreshold && data.flashFloodThreshold !== '') {
      commands.push(`F:${data.flashFloodThreshold}`);
    }

    if (data.disableDropRateThreshold) {
      commands.push('DR:255');
    } else if (data.dropRateThreshold && data.dropRateThreshold !== '') {
      commands.push(`DR:${data.dropRateThreshold}`);
    }

    if (data.imageHoldoffStart && data.imageHoldoffEnd) {
      commands.push(`IM:${data.imageHoldoffStart}:${data.imageHoldoffEnd}`);
    }

    if (data.disableDepthHoldoff) {
      commands.push('DD:255');
    } else if (data.depthHoldoff && data.depthHoldoff !== '') {
      commands.push(`DD:${data.depthHoldoff}`);
    }

    if (data.disableDepth1Level) {
      commands.push('D1:255');
    } else if (data.depth1Level && data.depth1Level !== '') {
      commands.push(`D1:${data.depth1Level}`);
    }

    if (data.disableDepth2Level) {
      commands.push('D2:255');
    } else if (data.depth2Level && data.depth2Level !== '') {
      commands.push(`D2:${data.depth2Level}`);
    }

    if (data.disableDepth3Level) {
      commands.push('D3:255');
    } else if (data.depth3Level && data.depth3Level !== '') {
      commands.push(`D3:${data.depth3Level}`);
    }

    if (data.ipAddress && data.ipPort) {
      commands.push(`IP:${data.ipAddress}:${data.ipPort}`);
    }

    if (data.calibrationType && data.calibrationValue) {
      commands.push(`O:${data.calibrationType}:${data.calibrationValue}`);
    }

    if (data.rebootUnit) {
      commands.push('R:-');
    }

    if (data.gpsResync) {
      commands.push('G:i');
    }

    if (data.depthDetectionImaging && data.depthDetectionImaging !== '') {
      commands.push(`DDI:${data.depthDetectionImaging}`);
    }

    if (data.flashFloodImaging && data.flashFloodImaging !== '') {
      commands.push(`FFI:${data.flashFloodImaging}`);
    }

    if (data.dropRateImaging && data.dropRateImaging !== '') {
      commands.push(`DRI:${data.dropRateImaging}`);
    }

    if (data.highResolutionImaging && data.highResolutionImaging !== '') {
      commands.push(`HRI:${data.highResolutionImaging}`);
    }

    if (data.saltwaterAdjustment && data.saltwaterAdjustment !== '') {
      commands.push(`SW:${data.saltwaterAdjustment}`);
    }

    return commands;
  }, []);

  const getHumanReadableCommand = useCallback((command: string): string => {
    const [cmd, ...values] = command.split(':');
    
    switch (cmd) {
      case 'M': {
        const modeMap: Record<string, string> = {
          '0': t('pages.dashboards.commandForm.commandDescriptions.reportingModeAuto'),
          '1': t('pages.dashboards.commandForm.commandDescriptions.reportingModeFast'),
          '2': t('pages.dashboards.commandForm.commandDescriptions.reportingModeSlow'),
        };
        return t('pages.dashboards.commandForm.commandDescriptions.reportingMode', { 
          value: modeMap[values[0]] || values[0] 
        });
      }
      case 'I':
        return t('pages.dashboards.commandForm.commandDescriptions.requestImage');
      case 'S': {
        const periodValue = values[0] === '4' ? '30' : values[0] === '5' ? '60' : values[0];
        return t('pages.dashboards.commandForm.commandDescriptions.samplingPeriod', { 
          value: periodValue 
        });
      }
      case 'F':
        if (values[0] === '255') {
          return t('pages.dashboards.commandForm.commandDescriptions.flashFloodThresholdDisabled');
        }
        return t('pages.dashboards.commandForm.commandDescriptions.flashFloodThreshold', {
          value: values[0]
        });
      case 'DR':
        if (values[0] === '255') {
          return t('pages.dashboards.commandForm.commandDescriptions.dropRateThresholdDisabled');
        }
        return t('pages.dashboards.commandForm.commandDescriptions.dropRateThreshold', {
          value: values[0]
        });
      case 'IM':
        return t('pages.dashboards.commandForm.commandDescriptions.imageHoldoff', { 
          start: values[0], 
          end: values[1] 
        });
      case 'DD':
        if (values[0] === '255') {
          return t('pages.dashboards.commandForm.commandDescriptions.depthHoldoffDisabled');
        }
        return t('pages.dashboards.commandForm.commandDescriptions.depthHoldoff', {
          value: values[0]
        });
      case 'D1':
        if (values[0] === '255') {
          return t('pages.dashboards.commandForm.commandDescriptions.depth1LevelDisabled');
        }
        return t('pages.dashboards.commandForm.commandDescriptions.depth1Level', {
          value: values[0]
        });
      case 'D2':
        if (values[0] === '255') {
          return t('pages.dashboards.commandForm.commandDescriptions.depth2LevelDisabled');
        }
        return t('pages.dashboards.commandForm.commandDescriptions.depth2Level', {
          value: values[0]
        });
      case 'D3':
        if (values[0] === '255') {
          return t('pages.dashboards.commandForm.commandDescriptions.depth3LevelDisabled');
        }
        return t('pages.dashboards.commandForm.commandDescriptions.depth3Level', {
          value: values[0]
        });
      case 'IP':
        return t('pages.dashboards.commandForm.commandDescriptions.ipAddress', { 
          address: values[0], 
          port: values[1] 
        });
      case 'O': {
        const typeMap: Record<string, string> = {
          '0': t('pages.dashboards.commandForm.commandDescriptions.calibrationTypeLps'),
          '1': t('pages.dashboards.commandForm.commandDescriptions.calibrationTypeWlr'),
        };
        return t('pages.dashboards.commandForm.commandDescriptions.calibration', { 
          type: typeMap[values[0]] || values[0], 
          value: values[1] 
        });
      }
      case 'R':
        return t('pages.dashboards.commandForm.commandDescriptions.rebootUnit');
      case 'G':
        return t('pages.dashboards.commandForm.commandDescriptions.gpsResync');
      case 'DDI': {
        const value = values[0] === '1' 
          ? t('pages.dashboards.commandForm.commandDescriptions.enabledValue')
          : t('pages.dashboards.commandForm.commandDescriptions.disabledValue');
        return t('pages.dashboards.commandForm.commandDescriptions.depthDetectionImaging', { value });
      }
      case 'FFI': {
        const value = values[0] === '1'
          ? t('pages.dashboards.commandForm.commandDescriptions.enabledValue')
          : t('pages.dashboards.commandForm.commandDescriptions.disabledValue');
        return t('pages.dashboards.commandForm.commandDescriptions.flashFloodImaging', { value });
      }
      case 'DRI': {
        const value = values[0] === '1'
          ? t('pages.dashboards.commandForm.commandDescriptions.enabledValue')
          : t('pages.dashboards.commandForm.commandDescriptions.disabledValue');
        return t('pages.dashboards.commandForm.commandDescriptions.dropRateImaging', { value });
      }
      case 'HRI': {
        const value = values[0] === '1'
          ? t('pages.dashboards.commandForm.commandDescriptions.enabledValue')
          : t('pages.dashboards.commandForm.commandDescriptions.disabledValue');
        return t('pages.dashboards.commandForm.commandDescriptions.highResolutionImaging', { value });
      }
      case 'SW': {
        const value = values[0] === '1'
          ? t('pages.dashboards.commandForm.commandDescriptions.enabledValue')
          : t('pages.dashboards.commandForm.commandDescriptions.disabledValue');
        return t('pages.dashboards.commandForm.commandDescriptions.saltwaterAdjustment', { value });
      }
      default:
        return command;
    }
  }, [t]);

  const previewCommands = useMemo(() => buildCommandArray(watchedValues), [watchedValues]);

  const reportingModeOptions = [
    { value: '', label: t('common.selectOption') },
    { value: '0', label: t('pages.dashboards.commandForm.reportingMode.auto') },
    { value: '1', label: t('pages.dashboards.commandForm.reportingMode.fast') },
    { value: '2', label: t('pages.dashboards.commandForm.reportingMode.slow') },
  ];

  const samplingPeriodOptions = [
    { value: '', label: t('common.selectOption') },
    { value: '4', label: t('pages.dashboards.commandForm.samplingPeriod.30s') },
    { value: '5', label: t('pages.dashboards.commandForm.samplingPeriod.60s') },
  ];

  const binaryOptions = [
    { value: '', label: t('common.selectOption') },
    { value: '0', label: t('pages.dashboards.commandForm.disabled') },
    { value: '1', label: t('pages.dashboards.commandForm.enabled') },
  ];

  const calibrationTypeOptions = [
    { value: '', label: t('common.selectOption') },
    { value: '0', label: t('pages.dashboards.commandForm.calibrationType.lps') },
    { value: '1', label: t('pages.dashboards.commandForm.calibrationType.wlr') },
  ];

  return (
    <Card sx={{ '& .MuiFormHelperText-root': { fontSize: '0.95rem' } }}>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          {t('pages.dashboards.commandForm.title')}
        </Typography>
        <Divider sx={{ mb: 3 }} />

        {(!snapshot?.IMEI || !snapshot?.NI) && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            {t('pages.dashboards.commandForm.missingDeviceInfo')}
          </Alert>
        )}

        <Box component="form" onSubmit={onSubmit}>
          <Stack spacing={3}>
            {/* Basic Commands */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('pages.dashboards.commandForm.basicCommands')}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <FormSection columns={2}>
                  <FormSelectField
                    name="reportingMode"
                    label={t('pages.dashboards.commandForm.reportingMode.label')}
                    control={control}
                    options={reportingModeOptions}
                    helperText={getCurrentValueText('reportingMode')}
                  />

                  <FormSelectField
                    name="samplingPeriod"
                    label={t('pages.dashboards.commandForm.samplingPeriod.label')}
                    control={control}
                    options={samplingPeriodOptions}
                    helperText={getCurrentValueText('samplingPeriod')}
                  />
                </FormSection>
                <FormSection columns={1}>
                  <Box sx={{ display: 'flex', alignItems: 'center', minHeight: '56px' }}>
                    <Controller
                      name="requestImage"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={<Switch {...field} checked={field.value} />}
                          label={t('pages.dashboards.commandForm.requestImage')}
                        />
                      )}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', minHeight: '56px' }}>
                    <Controller
                      name="gpsResync"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={<Switch {...field} checked={field.value} />}
                          label={t('pages.dashboards.commandForm.gpsResync')}
                        />
                      )}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', minHeight: '56px' }}>
                    <Controller
                      name="rebootUnit"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={<Switch {...field} checked={field.value} />}
                          label={t('pages.dashboards.commandForm.rebootUnit')}
                        />
                      )}
                    />
                  </Box>
                </FormSection>
              </AccordionDetails>
            </Accordion>

            {/* Threshold Settings */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('pages.dashboards.commandForm.thresholdSettings')}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <FormSection columns={2}>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="flashFloodThreshold"
                        label={t('pages.dashboards.commandForm.flashFloodThreshold')}
                        control={control}
                        placeholder="0.07"
                        disabled={watchedValues.disableFlashFloodThreshold}
                        helperText={getCurrentValueText('flashFloodThreshold')}
                      />
                    </Box>
                    <Controller
                      name="disableFlashFloodThreshold"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.checked);
                                if (e.target.checked) setValue('flashFloodThreshold', '');
                              }}
                              size="small"
                            />
                          }
                          label={t('pages.dashboards.commandForm.disable')}
                          sx={{ mt: 1, whiteSpace: 'nowrap' }}
                        />
                      )}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="dropRateThreshold"
                        label={t('pages.dashboards.commandForm.dropRateThreshold')}
                        control={control}
                        placeholder="0.07"
                        disabled={watchedValues.disableDropRateThreshold}
                        helperText={getCurrentValueText('dropRateThreshold')}
                      />
                    </Box>
                    <Controller
                      name="disableDropRateThreshold"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.checked);
                                if (e.target.checked) setValue('dropRateThreshold', '');
                              }}
                              size="small"
                            />
                          }
                          label={t('pages.dashboards.commandForm.disable')}
                          sx={{ mt: 1, whiteSpace: 'nowrap' }}
                        />
                      )}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="depth1Level"
                        label={t('pages.dashboards.commandForm.depth1Level')}
                        control={control}
                        placeholder="028"
                        disabled={watchedValues.disableDepth1Level}
                        helperText={getCurrentValueText('depth1Level')}
                      />
                    </Box>
                    <Controller
                      name="disableDepth1Level"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.checked);
                                if (e.target.checked) setValue('depth1Level', '');
                              }}
                              size="small"
                            />
                          }
                          label={t('pages.dashboards.commandForm.disable')}
                          sx={{ mt: 1, whiteSpace: 'nowrap' }}
                        />
                      )}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="depth2Level"
                        label={t('pages.dashboards.commandForm.depth2Level')}
                        control={control}
                        placeholder="125"
                        disabled={watchedValues.disableDepth2Level}
                        helperText={getCurrentValueText('depth2Level')}
                      />
                    </Box>
                    <Controller
                      name="disableDepth2Level"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.checked);
                                if (e.target.checked) setValue('depth2Level', '');
                              }}
                              size="small"
                            />
                          }
                          label={t('pages.dashboards.commandForm.disable')}
                          sx={{ mt: 1, whiteSpace: 'nowrap' }}
                        />
                      )}
                    />
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="depth3Level"
                        label={t('pages.dashboards.commandForm.depth3Level')}
                        control={control}
                        placeholder="189"
                        disabled={watchedValues.disableDepth3Level}
                        helperText={getCurrentValueText('depth3Level')}
                      />
                    </Box>
                    <Controller
                      name="disableDepth3Level"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.checked);
                                if (e.target.checked) setValue('depth3Level', '');
                              }}
                              size="small"
                            />
                          }
                          label={t('pages.dashboards.commandForm.disable')}
                          sx={{ mt: 1, whiteSpace: 'nowrap' }}
                        />
                      )}
                    />
                  </Box>
                </FormSection>
              </AccordionDetails>
            </Accordion>

            {/* Timing Settings */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('pages.dashboards.commandForm.timingSettings')}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <FormSection columns={2}>
                  <FormTextField
                    name="imageHoldoffStart"
                    label={t('pages.dashboards.commandForm.imageHoldoffStart')}
                    control={control}
                    placeholder="21"
                    helperText={getCurrentValueText('imageHoldoffStart')}
                  />

                  <FormTextField
                    name="imageHoldoffEnd"
                    label={t('pages.dashboards.commandForm.imageHoldoffEnd')}
                    control={control}
                    placeholder="05"
                    helperText={getCurrentValueText('imageHoldoffEnd')}
                  />

                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="depthHoldoff"
                        label={t('pages.dashboards.commandForm.depthHoldoff')}
                        control={control}
                        placeholder="08"
                        disabled={watchedValues.disableDepthHoldoff}
                        helperText={getCurrentValueText('depthHoldoff')}
                      />
                    </Box>
                    <Controller
                      name="disableDepthHoldoff"
                      control={control}
                      render={({ field }) => (
                        <FormControlLabel
                          control={
                            <Checkbox
                              checked={field.value}
                              onChange={(e) => {
                                field.onChange(e.target.checked);
                                if (e.target.checked) setValue('depthHoldoff', '');
                              }}
                              size="small"
                            />
                          }
                          label={t('pages.dashboards.commandForm.disable')}
                          sx={{ mt: 1, whiteSpace: 'nowrap' }}
                        />
                      )}
                    />
                  </Box>
                </FormSection>
              </AccordionDetails>
            </Accordion>

            {/* Calibration Settings */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('pages.dashboards.commandForm.calibrationSettings')}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <FormSection columns={2}>
                  <FormSelectField
                    name="calibrationType"
                    label={t('pages.dashboards.commandForm.calibrationType.label')}
                    control={control}
                    options={calibrationTypeOptions}
                    helperText={getCurrentValueText('calibrationType')}
                  />

                  <FormTextField
                    name="calibrationValue"
                    label={t('pages.dashboards.commandForm.calibrationValue')}
                    control={control}
                    placeholder="1.39"
                    helperText={getCurrentValueText('calibrationValue')}
                  />

                  <FormSelectField
                    name="saltwaterAdjustment"
                    label={t('pages.dashboards.commandForm.saltwaterAdjustment')}
                    control={control}
                    options={binaryOptions}
                    helperText={getCurrentValueText('saltwaterAdjustment')}
                  />
                </FormSection>
              </AccordionDetails>
            </Accordion>

            {/* Imaging Settings */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('pages.dashboards.commandForm.imagingSettings')}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <FormSection columns={2}>
                  <FormSelectField
                    name="depthDetectionImaging"
                    label={t('pages.dashboards.commandForm.depthDetectionImaging')}
                    control={control}
                    options={binaryOptions}
                    helperText={getCurrentValueText('depthDetectionImaging')}
                  />

                  <FormSelectField
                    name="flashFloodImaging"
                    label={t('pages.dashboards.commandForm.flashFloodImaging')}
                    control={control}
                    options={binaryOptions}
                    helperText={getCurrentValueText('flashFloodImaging')}
                  />

                  <FormSelectField
                    name="dropRateImaging"
                    label={t('pages.dashboards.commandForm.dropRateImaging')}
                    control={control}
                    options={binaryOptions}
                    helperText={getCurrentValueText('dropRateImaging')}
                  />

                  <FormSelectField
                    name="highResolutionImaging"
                    label={t('pages.dashboards.commandForm.highResolutionImaging')}
                    control={control}
                    options={binaryOptions}
                    helperText={getCurrentValueText('highResolutionImaging')}
                  />
                </FormSection>
              </AccordionDetails>
            </Accordion>

            {/* Network Settings */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('pages.dashboards.commandForm.networkSettings')}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <FormSection columns={2}>
                  <FormTextField
                    name="ipAddress"
                    label={t('pages.dashboards.commandForm.ipAddress')}
                    control={control}
                    placeholder="018.236.054.102"
                    helperText={getCurrentValueText('ipAddress')}
                  />

                  <FormTextField
                    name="ipPort"
                    label={t('pages.dashboards.commandForm.ipPort')}
                    control={control}
                    placeholder="08888"
                    helperText={getCurrentValueText('ipPort')}
                  />
                </FormSection>
              </AccordionDetails>
            </Accordion>

            {/* Command Preview */}
            {previewCommands.length > 0 && (
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle2" gutterBottom>
                    {t('pages.dashboards.commandForm.commandPreview')}
                  </Typography>
                  <Stack spacing={1} sx={{ mb: 2 }}>
                    {previewCommands.map((command, index) => (
                      <Box 
                        key={index}
                        sx={{ 
                          display: 'flex', 
                          alignItems: 'flex-start',
                          gap: 1,
                          p: 1,
                          bgcolor: 'action.hover',
                          borderRadius: 1,
                        }}
                      >
                        <Chip 
                          label={`${index + 1}`} 
                          size="small" 
                          color="primary"
                          sx={{ minWidth: 32, fontWeight: 'bold' }}
                        />
                        <Box sx={{ flex: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {getHumanReadableCommand(command)}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                            {command}
                          </Typography>
                        </Box>
                      </Box>
                    ))}
                  </Stack>
                  <Typography variant="caption" color="textSecondary" sx={{ display: 'block', fontStyle: 'italic' }}>
                    {t('pages.dashboards.commandForm.finalCommand')}: <Box component="span" sx={{ fontFamily: 'monospace', bgcolor: 'action.hover', px: 0.5, py: 0.25, borderRadius: 0.5 }}>{previewCommands.join(' ')}</Box>
                  </Typography>
                </CardContent>
              </Card>
            )}

            {/* Submit Button */}
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button onClick={() => reset()} disabled={isSubmitting || isSending}>
                {t('common.reset')}
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={isSubmitting || isSending || previewCommands.length === 0 || !isValid}
                startIcon={isSubmitting || isSending ? <CircularProgress size={20} /> : null}
              >
                {isSubmitting || isSending
                  ? t('pages.dashboards.commandForm.sending')
                  : t('pages.dashboards.commandForm.sendCommands')}
              </Button>
            </Box>
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
};