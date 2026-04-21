import React, { useMemo, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Divider,
  FormControlLabel,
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
import { FormTextField, FormSelectField, FormSection, FormSwitchField } from '../common/FormField';
import { CheckboxDisable } from '../common/CheckboxDisable';
import { Controller } from 'react-hook-form';
import { z } from 'zod';
import type { DeviceSnapshot } from '../devices/map/utils';
import { useSendDeviceCommandMutation } from '../../store/api';
import { getHumanReadableCommand } from '../../types/deviceCommand';
import { getHumanReadableExecutedCommand } from '../../utils/deviceCommand';
import { is2Digits, isValidHour, isFloatStringInRange, isFloatString } from '../../utils/validation';

interface CommandFormProps {
  deviceId: string;
  snapshot?: DeviceSnapshot;
  onCommandSent?: () => void;
}

const calibrationRangeLPS: [number, number] = [-624, 604];
const calibrationRangeWLR: [number, number] = [-6143, 6143];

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
    imageHoldoffDisable: z.boolean().default(false),
    imageHoldoffStart: z.string().optional(),
    imageHoldoffEnd: z.string().optional(),
    depthHoldoff: z.string().regex(/^$|^\d{2}$/, t('pages.dashboards.commandForm.validation.mustBe2Digits')).optional(),
    depth1Level: z.string().refine((val) => val === '' || (/^\d{3}$/.test(val) && parseInt(val, 10) >= 1 && parseInt(val, 10) <= 508), t('pages.dashboards.commandForm.validation.mustBe3DigitsBetween1And508')).optional(),
    depth2Level: z.string().refine((val) => val === '' || (/^\d{3}$/.test(val) && parseInt(val, 10) >= 1 && parseInt(val, 10) <= 508), t('pages.dashboards.commandForm.validation.mustBe3DigitsBetween1And508')).optional(),
    depth3Level: z.string().refine((val) => val === '' || (/^\d{3}$/.test(val) && parseInt(val, 10) >= 1 && parseInt(val, 10) <= 508), t('pages.dashboards.commandForm.validation.mustBe3DigitsBetween1And508')).optional(),
    ipAddress: z.string().regex(/^$|^\d{3}\.\d{3}\.\d{3}\.\d{3}$/, t('pages.dashboards.commandForm.validation.invalidIpFormat')).optional(),
    ipPort: z.string().regex(/^$|^\d{5}$/, t('pages.dashboards.commandForm.validation.mustBe5Digits')).optional(),
    calibrationType: z.string().optional(),
    resetCalibration: z.boolean().default(false),
    calibrationValue: z.string().optional(),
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
  }).superRefine((data, ctx) => {
    // custom required validation for image holdoff fields when image holdoff is enabled
    if (!data.imageHoldoffDisable && (data.imageHoldoffStart || data.imageHoldoffEnd)) {
      if (!is2Digits(data.imageHoldoffStart)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['imageHoldoffStart'],
          message: t('pages.dashboards.commandForm.validation.mustBe2Digits'),
        });
      } else if (!isValidHour(data.imageHoldoffStart)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['imageHoldoffStart'],
          message: t('pages.dashboards.commandForm.validation.validRangeInclusive', { min: '00', max: '23' }),
        });
      }

      if (!is2Digits(data.imageHoldoffEnd)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['imageHoldoffEnd'],
          message: t('pages.dashboards.commandForm.validation.mustBe2Digits'),
        });
      } else if (!isValidHour(data.imageHoldoffEnd)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['imageHoldoffEnd'],
          message: t('pages.dashboards.commandForm.validation.validRangeInclusive', { min: '00', max: '23' }),
        });
      }

      if (
        isValidHour(data.imageHoldoffStart) &&
        isValidHour(data.imageHoldoffEnd) &&
        data.imageHoldoffStart === data.imageHoldoffEnd
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['imageHoldoffStart'],
          message: t('pages.dashboards.commandForm.validation.valuesShouldNotBeEqual'),
        });
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['imageHoldoffEnd'],
          message: t('pages.dashboards.commandForm.validation.valuesShouldNotBeEqual'),
        });
      }
    }

    // custom validation depending on calibrationType field
    if (data.calibrationType && data.calibrationValue) {
      if (!isFloatString(data.calibrationValue, 2)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['calibrationValue'],
          message: t('pages.dashboards.commandForm.validation.invalidCalibrationFormat'),
        });
      } else if (data.calibrationType === '0') { // Lower Pressure Sensor
        if (!isFloatStringInRange(data.calibrationValue, calibrationRangeLPS)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['calibrationValue'],
            message: t('pages.dashboards.commandForm.validation.validRangeInclusive', { min: calibrationRangeLPS[0].toString(), max: calibrationRangeLPS[1].toString() }),
          });
        }
      } else if (data.calibrationType === '1') { // Water Level Radar
        if (!isFloatStringInRange(data.calibrationValue, calibrationRangeWLR)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['calibrationValue'],
            message: t('pages.dashboards.commandForm.validation.validRangeInclusive', { min: calibrationRangeWLR[0].toString(), max: calibrationRangeWLR[1].toString() }),
          });
        }
      }
    }
  });

  type CommandFormData = z.infer<typeof commandValidationSchema>;

  const defaultValues: CommandFormData = {
    reportingMode: '',
    requestImage: false,
    samplingPeriod: '',
    flashFloodThreshold: '',
    dropRateThreshold: '',
    imageHoldoffDisable: false,
    imageHoldoffStart: '',
    imageHoldoffEnd: '',
    depthHoldoff: '',
    depth1Level: '',
    depth2Level: '',
    depth3Level: '',
    ipAddress: '',
    ipPort: '',
    calibrationType: snapshot?.lowerType || '',
    resetCalibration: false,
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
    trigger,
    resetField,
    formState: { isSubmitting, isValid, errors },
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

  // reset dependent fields when imageHoldoffDisable is false
  useEffect(() => {
    if (!watchedValues.imageHoldoffDisable) {
      return;
    }

    resetField('imageHoldoffStart');
    resetField('imageHoldoffEnd');
  }, [watchedValues.imageHoldoffDisable, resetField]);

  useEffect(() => {
    if (watchedValues.resetCalibration) {
      resetField('calibrationValue');
    }
  }, [watchedValues.resetCalibration, resetField]);

  useEffect(() => {
    // revalidate dependant imageHoldoff fields when they have the equal error
    if (watchedValues.imageHoldoffStart !== watchedValues.imageHoldoffEnd) {
      if (errors.imageHoldoffStart?.message === t('pages.dashboards.commandForm.validation.valuesShouldNotBeEqual')) {
        trigger('imageHoldoffStart');
      }

      if (errors.imageHoldoffEnd?.message === t('pages.dashboards.commandForm.validation.valuesShouldNotBeEqual')) {
        trigger('imageHoldoffEnd');
      }
    }

    // revalidate imageHoldoff fields when user sets both incorrect start and end values and then clears it
    if (watchedValues.imageHoldoffStart === '' && watchedValues.imageHoldoffEnd === '') {
      if (errors.imageHoldoffStart?.message) {
        trigger('imageHoldoffStart');
      }

      if (errors.imageHoldoffEnd?.message) {
        trigger('imageHoldoffEnd');
      }
    }
  }, [
    watchedValues.imageHoldoffStart,
    watchedValues.imageHoldoffEnd,
    errors.imageHoldoffStart,
    errors.imageHoldoffEnd,
    trigger,
    t,
  ]);

  const lastConfirmedAction = getHumanReadableExecutedCommand('pCommand', snapshot?.pCommand, t);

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
          '1': t('pages.dashboards.commandForm.currentValues.auto'),
          '2': t('pages.dashboards.commandForm.currentValues.fast'),
          '3': t('pages.dashboards.commandForm.currentValues.slow'),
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
        if (snapshot.imgHoldEnable === '0') return cvDisabled;
        return cv(`${val} UTC`);
      }
      case 'imageHoldoffEnd': {
        const val = snapshot.imgHoldEnd;
        if (val == null) return undefined;
        if (snapshot.imgHoldEnable === '0') return cvDisabled;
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
        const val = snapshot.lowerType;
        if (val == null) return undefined;
        const labels: Record<string, string> = {
          '0': t('pages.dashboards.commandForm.currentValues.lps'),
          '1': t('pages.dashboards.commandForm.currentValues.wlr')
        };
        return cv(`${labels[val] || val} (${val})`);
      }
      case 'calibrationValue': {
        const val = snapshot.calibration;
        const lowerType = snapshot.lowerType;
        const units = lowerType === '0' ? t('common.units.mbar') : lowerType === '1' ? t('common.units.inches') : '';

        if (val == null) return undefined;
        return cv(`${val} ${units}`);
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
          '1': t('pages.dashboards.commandForm.currentValues.highRes'),
          '2': t('pages.dashboards.commandForm.currentValues.lowRes'),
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

    if (data.imageHoldoffDisable) {
      commands.push('IM:255:255');
    } else if (data.imageHoldoffStart && data.imageHoldoffEnd) {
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

    if (data.resetCalibration && data.calibrationType) {
      commands.push(`O:${data.calibrationType}:65535`);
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

  const calibrationTypesMap: Record<string, string> = {
    '0': t('pages.dashboards.commandForm.calibrationType.lps'),
    '1': t('pages.dashboards.commandForm.calibrationType.wlr'),
  };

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
              </AccordionDetails>
            </Accordion>

            {/* Actions */}
            <Accordion>
              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography variant="subtitle1">{t('pages.dashboards.commandForm.actions')}</Typography>
              </AccordionSummary>
              <AccordionDetails>
                <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: 2 }}>
                  <FormSection columns={1}>
                    <FormSwitchField
                      name="requestImage"
                      label={t('pages.dashboards.commandForm.requestImage')}
                      control={control}
                    />

                    <FormSwitchField
                      name="gpsResync"
                      label={t('pages.dashboards.commandForm.gpsResync')}
                      control={control}
                    />

                    <FormSwitchField
                      name="rebootUnit"
                      label={t('pages.dashboards.commandForm.rebootUnit')}
                      control={control}
                    />
                  </FormSection>
                  <Typography variant="body2" mt={{ xs: -2, md: 1 }}>
                    {t('pages.dashboards.commandForm.lastConfirmedAction')}: <strong>{lastConfirmedAction}</strong>
                  </Typography>
                </Box>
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
                    {/* TODO refactor: replace Controllers-Checkboxes with CheckboxDisable */}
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
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="imageHoldoffStart"
                        label={t('pages.dashboards.commandForm.imageHoldoffStart')}
                        control={control}
                        placeholder="21"
                        disabled={watchedValues.imageHoldoffDisable}
                        helperText={getCurrentValueText('imageHoldoffStart')}
                      />
                    </Box>
                    <CheckboxDisable
                      name="imageHoldoffDisable"
                      control={control}
                      label={t('pages.dashboards.commandForm.disable')}
                    />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name="imageHoldoffEnd"
                        label={t('pages.dashboards.commandForm.imageHoldoffEnd')}
                        control={control}
                        placeholder="05"
                        disabled={watchedValues.imageHoldoffDisable}
                        helperText={getCurrentValueText('imageHoldoffEnd')}
                      />
                    </Box>
                    <CheckboxDisable
                      name="imageHoldoffDisable"
                      control={control}
                      label={t('pages.dashboards.commandForm.disable')}
                    />
                  </Box>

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
                    <CheckboxDisable
                      name="disableDepthHoldoff"
                      control={control}
                      label={t('pages.dashboards.commandForm.disable')}
                      onChangeAddon={(e) => {
                        if (e.target.checked) setValue('depthHoldoff', '');
                      }}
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
                  <Typography variant="body2" mt={{ xs: -2, md: 1 }}>
                    {t('pages.dashboards.commandForm.calibrationType.label')}: <strong>{snapshot?.lowerType ? calibrationTypesMap[snapshot.lowerType] : ''}</strong>
                  </Typography>

                  <FormSwitchField
                    name="resetCalibration"
                    label={t('pages.dashboards.commandForm.resetCalibration')}
                    control={control}
                  />

                  <FormTextField
                    name="calibrationValue"
                    label={t('pages.dashboards.commandForm.calibrationValue')}
                    control={control}
                    placeholder="1.39"
                    helperText={getCurrentValueText('calibrationValue')}
                    disabled={!watchedValues.calibrationType || watchedValues.resetCalibration}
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
                            {getHumanReadableCommand(command, t)}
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