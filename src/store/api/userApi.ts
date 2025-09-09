import { baseApi } from './baseApi';
import type { Profile } from '../../types/profile';
import type { User, CreateUserRequest, UpdateUserRequest } from '../../types/user';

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
  preferredLanguage?: string;
  enabled?: boolean;
  updatedTime?: string;
  searchText?: string;
}

interface UpdateUserProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

interface GetUsersParams {
  page?: number;
  limit?: number;
  customerId?: string | null;
  tenantId?: string;
  textSearch?: string;
}

interface PageDataResponse {
  data: UserApiResponse[];
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// Transform API response to User interface
const transformUser = (response: UserApiResponse): User => ({
  id: response.id,
  email: response.email,
  customerId: response.customerId,
  role: (response.role as User['role']) || 'CUSTOMER_USER',
  firstName: response.firstName,
  lastName: response.lastName,
  phone: response.phone || undefined,
  preferredLanguage: (response.preferredLanguage as 'en' | 'es') || 'en',
  enabled: response.enabled ?? true,
  tenantId: response.tenantId || '',
  createdTime: response.createdTime,
  updatedTime: response.updatedTime || response.createdTime,
  searchText: response.searchText,
});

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

    // Get all users with pagination
    getUsers: builder.query<
      { users: User[]; totalElements: number; totalPages: number; hasNext: boolean },
      GetUsersParams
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
        if (params.customerId !== undefined) {
          if (params.customerId === null) {
            searchParams.append('customerIds', 'null');
          } else {
            searchParams.append('customerIds', params.customerId);
          }
        }
        if (params.tenantId) {
          searchParams.append('tenantId', params.tenantId);
        }

        return `/user?${searchParams.toString()}`;
      },
      providesTags: ['User'],
      transformResponse: (response: PageDataResponse) => {
        return {
          users: response.data.map(transformUser),
          totalElements: response.totalElements,
          totalPages: response.totalPages,
          hasNext: response.hasNext,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Get user by ID
    getUserById: builder.query<User, string>({
      query: (userId) => `/user/${userId}`,
      providesTags: (_result, _error, userId) => [{ type: 'User', id: userId }],
      transformResponse: (response: UserApiResponse) => transformUser(response),
    }),

    // Create new user
    createUser: builder.mutation<User, CreateUserRequest>({
      query: (userData) => ({
        url: '/user',
        method: 'POST',
        body: userData,
      }),
      invalidatesTags: ['User'],
      transformResponse: (response: UserApiResponse) => transformUser(response),
    }),

    // Update existing user
    updateUser: builder.mutation<User, { userId: string; data: UpdateUserRequest }>({
      query: ({ userId, data }) => ({
        url: `/user/${userId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['User'],
      transformResponse: (response: UserApiResponse) => transformUser(response),
    }),

    // Delete user
    deleteUser: builder.mutation<void, string>({
      query: (userId) => ({
        url: `/user/${userId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),
  }),
  overrideExisting: false,
});

export const { 
  useGetUserProfileQuery, 
  useLazyGetUserProfileQuery, 
  useUpdateUserProfileMutation,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
} = userApi;
