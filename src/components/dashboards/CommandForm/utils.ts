import { z } from 'zod';
import type { TFunction } from 'i18next';
import { is2Digits, isFloatString, isFloatStringInRange, isValidHour } from '../../../utils/validation';

export const calibrationRangeLPS: [number, number] = [-624, 604];
export const calibrationRangeWLR: [number, number] = [-6143, 6143];

export const getCommandFormSchema = (t: TFunction) => z.object({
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

export type CommandFormData = z.infer<ReturnType<typeof getCommandFormSchema>>;

export const buildCommandArray = (data: CommandFormData): string[] => {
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
  } else if (data.calibrationType && data.calibrationValue) {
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
};