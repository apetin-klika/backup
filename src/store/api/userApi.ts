import { baseApi } from './baseApi';
import type { UserRole } from '../../types/auth';
import type {
  User,
  NotificationChannel,
  NotificationPreferences,
  PreferredLanguage,
} from '../../types/user';

interface CreateUserRequest {
  email: string;
  customerId?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  preferredLanguage?: PreferredLanguage;
}

interface UpdateUserRequest extends CreateUserRequest {
  id: string;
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
  data: User[];
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// Simple user interface for dropdown lists
type UserDropdownItem = Pick<User, 'id' | 'email' | 'firstName' | 'lastName' | 'role'>;

// Transform API response to User interface
const transformUser = (response: User): User => ({
  id: response.id,
  email: response.email,
  customerId: response.customerId,
  role: (response.role as User['role']),
  firstName: response.firstName,
  lastName: response.lastName,
  phone: response.phone,
  preferredLanguage: (response.preferredLanguage as PreferredLanguage),
  lastLoginTs: response.lastLoginTs,
  notificationChannels: (response.notificationChannels as NotificationChannel[]) || [],
  notificationPreferences: (response.notificationPreferences as NotificationPreferences) || { alarms: true },
  tenantId: response.tenantId,
  createdTime: response.createdTime
});

// User API endpoints
export const userApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Get user profile
    getUserProfile: builder.query<User, void>({
      query: () => '/auth/user',
      providesTags: ['User', 'Profile'],
      transformResponse: (response: User): User => {
        // Transform API response to match User interface
        return {
          ...response,
        };
      },
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        return response;
      },
    }),

    // Update user profile
    updateUserProfile: builder.mutation<User, { userId: string; data: UpdateUserProfileRequest }>({
      query: ({ userId, data }) => ({
        url: `/user/${userId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['User', 'Profile'],
      transformResponse: (response: User): User => {
        // Transform API response to match Profile interface
        return {
          ...response,
        };
      },
    }),

    // Get simple list of users for dropdown population
    getUsersForDropdown: builder.query<UserDropdownItem[], void>({
      query: () => '/user/list',
      providesTags: ['User'],
      transformErrorResponse: (response: { status: number; data?: unknown }) => {
        if (response.status === 403) {
          console.warn('Access denied to users list - user may not have appropriate permissions');
        }
        return response;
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
      transformResponse: (response: User) => transformUser(response),
    }),

    // Create new user
    createUser: builder.mutation<User, CreateUserRequest>({
      query: (userData) => ({
        url: '/user',
        method: 'POST',
        body: userData,
      }),
      invalidatesTags: ['User'],
      transformResponse: (response: User) => transformUser(response),
    }),

    // Update existing user
    updateUser: builder.mutation<User, UpdateUserRequest >({
      query: ({ id, ...user }) => ({
        url: `/user/${id}`,
        method: 'PUT',
        body: user,
      }),
      invalidatesTags: ['User'],
      transformResponse: (response: User) => transformUser(response),
    }),

    // Delete user
    deleteUser: builder.mutation<void, string>({
      query: (userId) => ({
        url: `/user/${userId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['User'],
    }),

    // Upload profile picture
    uploadProfilePicture: builder.mutation<void, File>({
      query: (file) => {
        const formData = new FormData();
        formData.append('picture', file);
        return {
          url: '/user/profile/picture',
          method: 'POST',
          body: formData,
        };
      },
      invalidatesTags: ['User', 'Profile'],
    }),

    // Delete profile picture
    deleteProfilePicture: builder.mutation<void, void>({
      query: () => ({
        url: '/user/profile/picture',
        method: 'DELETE',
      }),
      invalidatesTags: ['User', 'Profile'],
    }),
  }),
  overrideExisting: false,
});

export const { 
  useGetUserProfileQuery, 
  useLazyGetUserProfileQuery, 
  useUpdateUserProfileMutation,
  useGetUsersForDropdownQuery,
  useGetUsersQuery,
  useLazyGetUsersQuery,
  useGetUserByIdQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeleteUserMutation,
  useUploadProfilePictureMutation,
  useDeleteProfilePictureMutation,
} = userApi;
