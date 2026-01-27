import { baseApi } from './baseApi';
import type { Site, SiteCreateRequest, SiteUpdateRequest } from '../../types/site';

interface GetSitesParams {
  page?: number;
  limit?: number;
  textSearch?: string;
  customerId?: string;
}

interface SitesListResponse {
  data: Site[];
  totalPages: number;
  totalElements: number;
  hasNext: boolean;
}

export const sitesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get sites with pagination and filtering
    getSites: builder.query<
      { sites: Site[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetSitesParams
    >({
      query: (params = {}) => {
        const searchParams = new URLSearchParams();

        const page = params.page ?? 1;
        const limit = params.limit ?? 10;

        searchParams.append('page', page.toString());
        searchParams.append('limit', limit.toString());

        if (params.textSearch) {
          searchParams.append('textSearch', params.textSearch);
        }

        if (params.customerId) {
          searchParams.append('customerId', params.customerId);
        }

        return `/site?${searchParams.toString()}`;
      },
      providesTags: ['Site'],
      transformResponse: (response: SitesListResponse) => {
        return {
          sites: response.data,
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
    }),

    // Get site by ID
    getSiteById: builder.query<Site, string>({
      query: (siteId) => `/site/${siteId}`,
      providesTags: (_result, _error, siteId) => [{ type: 'Site', id: siteId }],
    }),

    // Create site
    createSite: builder.mutation<Site, SiteCreateRequest>({
      query: (site) => ({
        url: '/site',
        method: 'POST',
        body: site,
      }),
      invalidatesTags: ['Site'],
    }),

    // Update site
    updateSite: builder.mutation<Site, { id: string } & SiteUpdateRequest>({
      query: ({ id, ...site }) => ({
        url: `/site/${id}`,
        method: 'PUT',
        body: site,
      }),
      invalidatesTags: ['Site'],
    }),

    // Delete site
    deleteSite: builder.mutation<Site, string>({
      query: (siteId) => ({
        url: `/site/${siteId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Site'],
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetSitesQuery,
  useLazyGetSitesQuery,
  useGetSiteByIdQuery,
  useLazyGetSiteByIdQuery,
  useCreateSiteMutation,
  useUpdateSiteMutation,
  useDeleteSiteMutation,
} = sitesApi;
