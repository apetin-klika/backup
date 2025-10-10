import { baseApi } from './baseApi';
import type { AuditLog, GetAuditLogsParams, AuditLogsResponse } from '../../types/auditLog';

export const auditLogsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get audit logs with pagination and filtering
    getAuditLogs: builder.query<
      { auditLogs: AuditLog[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetAuditLogsParams
    >({
      query: (params) => {
        const searchParams = new URLSearchParams();

        // Set default values
        const page = params.page ?? 1;
        const limit = params.limit ?? 100;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());
        searchParams.append('startDate', params.startDate);
        searchParams.append('endDate', params.endDate);

        if (params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }

        if (params.actionTypes && params.actionTypes.length > 0) {
          params.actionTypes.forEach((actionType) => {
            searchParams.append('actionTypes', actionType);
          });
        }

        if (params.entityType && params.entityType.length > 0) {
          params.entityType.forEach((entityType) => {
            searchParams.append('entityTypes', entityType);
          });
        }

        if (params.entityId) {
          searchParams.append('entityId', params.entityId);
        }

        return `/audit/logs?${searchParams.toString()}`;
      },
      providesTags: ['AuditLog'],
      transformResponse: (response: AuditLogsResponse) => {
        return {
          auditLogs: response.data,
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get audit log by ID
    getAuditLog: builder.query<AuditLog, string>({
      query: (auditLogId) => `/audit/logs/${auditLogId}`,
      providesTags: (_result, _error, auditLogId) => [{ type: 'AuditLog', id: auditLogId }],
      transformErrorResponse: (response: { status: number; data?: unknown }, _meta, arg) => {
        if (response.status === 403) {
          console.warn(`Audit log ${arg} access denied`);
          return {
            status: 403,
            data: { message: 'Access forbidden to this audit log' },
            meta: { cached: true },
          };
        }
        return response;
      },
    }),
  }),
  overrideExisting: true, // Override existing endpoints
});

export const {
  useGetAuditLogsQuery,
  useLazyGetAuditLogsQuery,
  useGetAuditLogQuery,
  useLazyGetAuditLogQuery,
} = auditLogsApi;