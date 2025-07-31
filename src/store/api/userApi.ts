import { baseApi } from './baseApi';
import type { Profile } from '../../types/profile';

// Server response interface to match the actual API response
interface UserApiResponse {
  id: string;
  createdTime: string;
  customerId?: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role?: string;
  tenantId?: string;
  lastLogin?: string; // Will be implemented someday on the backend side
}

interface UpdateUserProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

// User API endpoints
export const userApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get user profile
    getUserProfile: builder.query<Profile, void>({
      query: () => '/auth/user',
      providesTags: ['User', 'Profile'],
      transformResponse: (response: UserApiResponse): Profile => {
        // Transform API response to match Profile interface
        return {
          id: response.id,
          email: response.email,
          firstName: response.firstName,
          lastName: response.lastName,
          phone: response.phone || undefined,
          role: response.role,
          createdTime: response.createdTime,
          lastLogin: response.lastLogin,
          customerId: response.customerId,
          tenantId: response.tenantId,
          // company field can be derived from customer/tenant info if needed
          company: undefined, // TODO: Map from customer/tenant data when available
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Update user profile
    updateUserProfile: builder.mutation<Profile, { userId: string; data: UpdateUserProfileRequest }>({
      query: ({ userId, data }) => ({
        url: `/user/${userId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['User', 'Profile'],
      transformResponse: (response: UserApiResponse): Profile => {
        // Transform API response to match Profile interface
        return {
          id: response.id,
          email: response.email,
          firstName: response.firstName,
          lastName: response.lastName,
          phone: response.phone || undefined,
          role: response.role,
          createdTime: response.createdTime,
          lastLogin: response.lastLogin,
          customerId: response.customerId,
          tenantId: response.tenantId,
          company: undefined, // TODO: Map from customer/tenant data when available
        };
      },
    }),
  }),
  overrideExisting: false,
});

export const {
  useGetUserProfileQuery,
  useLazyGetUserProfileQuery,
  useUpdateUserProfileMutation,
} = userApi;