import type { TFunction } from 'i18next';

// TODO refactor src/types/deviceCommand.ts. Move helper functions to utils
export const getHumanReadableExecutedCommand = (command: string, value: string | null | undefined, t: TFunction): string => {
  if (!value) {
    return t('common.none');
  }

  if (command === 'pCommand') {
    switch (value) {
      case '1':
        return t('pages.dashboards.commandForm.executedCommand.imageRequested');
      case '2':
        return t('pages.dashboards.commandForm.executedCommand.gpsSyncRequested');
      case '3':
        return t('pages.dashboards.commandForm.executedCommand.imageAndGpsSyncRequested');
      case '0':
      default:
        return t('common.none');
    }  
  }

  return value;
};
