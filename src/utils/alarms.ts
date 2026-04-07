import type { TFunction } from 'i18next';
import type { BatchAlarmAction, BatchAlarmActionResponse } from '../types/alarm';

interface GetBatchAlarmActionMessagesParams {
	action: BatchAlarmAction;
	translationPrefix: string;
	t: TFunction;
	totalCount?: number;
	response?: BatchAlarmActionResponse;
	error?: unknown;
}

interface BatchAlarmActionMessages {
	successMessage: string | undefined;
	errorMessage: string | undefined;
}

const getBatchActionMessageKey = (translationPrefix: string, action: BatchAlarmAction, kind: 'success' | 'error') => {
	if (action === 'ACKNOWLEDGE') {
		return `${translationPrefix}.${kind === 'success' ? 'acknowledgeBatchSuccess' : 'acknowledgeBatchError'}`;
	}

	if (action === 'CLEAR') {
		return `${translationPrefix}.${kind === 'success' ? 'clearBatchSuccess' : 'clearBatchError'}`;
	}

	return `${translationPrefix}.${kind === 'success' ? 'clearAndAcknowledgeBatchSuccess' : 'clearAndAcknowledgeBatchError'}`;
};

export const getBatchAlarmActionMessages = ({
	action,
	translationPrefix,
	t,
	totalCount,
	response,
	error,
}: GetBatchAlarmActionMessagesParams): BatchAlarmActionMessages => {
	const successKey = getBatchActionMessageKey(translationPrefix, action, 'success');
	const errorKey = getBatchActionMessageKey(translationPrefix, action, 'error');
	const fallbackCount = totalCount ?? 0;

	if (error) {
		return {
			successMessage: undefined,
			errorMessage: t(errorKey, { count: fallbackCount }),
		};
	}

	if (!response) {
		return {
			successMessage: undefined,
			errorMessage: t(errorKey, { count: fallbackCount }),
		};
	}

	const succeededCount = response.succeeded?.length ?? 0;
	const failedCount = response.failed?.length ?? 0;

	return {
		successMessage: succeededCount > 0 ? t(successKey, { count: succeededCount }) : undefined,
		errorMessage: failedCount > 0 ? t(errorKey, { count: failedCount }) : undefined,
	};
};
