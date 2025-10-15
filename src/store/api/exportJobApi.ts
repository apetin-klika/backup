import { baseApi } from './baseApi';

// Export job status types
export type ExportJobStatus = 'PENDING' | 'RUNNING' | 'FAILED' | 'COMPLETED';

// Export job interface matching backend response
export interface ExportJob {
  jobId: string;
  status: ExportJobStatus;
  userId: string;
  deviceIds: string[];
  startDate: string; // ISO datetime string
  endDate: string; // ISO datetime string
  metricKeys?: string[];
  createdAt: number; // timestamp in milliseconds
  completedAt?: string; // ISO datetime string
  failedAt?: string; // ISO datetime string
  path?: string;
  signedUrl?: string;
}

// Create export job request interface
export interface CreateExportJobRequest {
  deviceIds: string[];
  startDate: string; // ISO datetime string
  endDate: string; // ISO datetime string
  metricKeys?: string[];
}

// Create export job response interface
export interface CreateExportJobResponse extends ExportJob {}

// Get export jobs query parameters
interface GetExportJobsParams {
  limit?: number;
  idOffset?: string;
}

// Paged export jobs response
interface PagedExportJobsResponse {
  data: ExportJob[];
  hasNext: boolean;
  totalElements: number;
  totalPages: number;
}

// Export jobs API endpoints
export const exportJobApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Create export job
    createExportJob: builder.mutation<CreateExportJobResponse, CreateExportJobRequest>({
      query: (body) => ({
        url: '/exportJob',
        method: 'POST',
        body,
      }),
      // Invalidate export jobs list when a new job is created
      invalidatesTags: ['ExportJob'],
    }),

    // Get export jobs for the authenticated user
    getExportJobs: builder.query<PagedExportJobsResponse, GetExportJobsParams | void>({
      query: (params) => {
        const searchParams = new URLSearchParams();

        if (params?.limit) {
          searchParams.append('limit', params.limit.toString());
        }
        if (params?.idOffset) {
          searchParams.append('idOffset', params.idOffset);
        }

        const queryString = searchParams.toString();
        return `/exportJob${queryString ? `?${queryString}` : ''}`;
      },
      providesTags: ['ExportJob'],
    }),
  }),
  overrideExisting: false,
});

// Export hooks for usage in functional components
export const {
  useCreateExportJobMutation,
  useGetExportJobsQuery,
  useLazyGetExportJobsQuery,
} = exportJobApi;
