
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';

import apiClient, { getErrorMessage } from '@/lib/axios';
import { API_ROUTES, STORAGE_KEYS, UserRoleType } from '@/lib/constants';
import { User, AuthResponse, UserRole } from '@/types';
import { ApiResponse } from '@/types/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasRole: (role: UserRole | UserRole[]) => boolean;
  refreshSession: () => Promise<string | null>;
  updateUser: (updatedUser: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function toStoredUser(raw: AuthResponse & {
  userId?: string;
  email?: string;
  fullName?: string;
  roles?: string[];
  collegeId?: string;
}, fallbackEmail = ''): User {
  const roleName = (raw.user?.role ?? raw.roles?.[0] ?? 'VENDOR_ADMIN').replace(/^ROLE_/, '') as UserRoleType;
  const nameParts = (raw.fullName ?? raw.user?.firstName ?? 'User').split(' ');
  return raw.user ?? {
    id: raw.userId ?? '',
    email: raw.email ?? fallbackEmail,
    firstName: nameParts[0] ?? 'User',
    lastName: nameParts.slice(1).join(' '),
    role: roleName,
    isActive: true,
    collegeId: raw.collegeId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem(STORAGE_KEYS.USER);

    if (savedUser) {
      try {
        return JSON.parse(savedUser) as User;
      } catch {
        return null;
      }
    }

    return null;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEYS.TOKEN);
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);

  const isAuthenticated = useMemo(() => {
    return Boolean(token && user);
  }, [token, user]);

  // Load current user profile from backend on app initialization
  const initializeAuth = useCallback(async () => {
    const storedToken = localStorage.getItem(STORAGE_KEYS.TOKEN);

    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await apiClient.get<ApiResponse<User> | User>(
        API_ROUTES.AUTH.ME
      );

      const payload =
        'data' in response.data && response.data.data
          ? response.data.data
          : response.data;

      const userData = toStoredUser(payload as unknown as AuthResponse & {
        userId?: string;
        fullName?: string;
        roles?: string[];
        collegeId?: string;
      });

      setUser(userData);

      localStorage.setItem(
        STORAGE_KEYS.USER,
        JSON.stringify(userData)
      );
    } catch (error) {
      console.warn(
        'Failed to verify session token:',
        getErrorMessage(error)
      );
      const status = (error as { response?: { status?: number } })?.response?.status;
      if (status === 401 || status === 403) {
        localStorage.removeItem(STORAGE_KEYS.TOKEN);
        localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
        localStorage.removeItem(STORAGE_KEYS.USER);
        setToken(null);
        setUser(null);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  // Login
  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);

    try {
      const response = await apiClient.post<
        ApiResponse<AuthResponse> | AuthResponse
      >(API_ROUTES.AUTH.LOGIN, { email, password });

      const authData =
        'data' in response.data && response.data.data
          ? response.data.data
          : (response.data as AuthResponse);

      const raw = authData as AuthResponse & {
        userId?: string;
        email?: string;
        fullName?: string;
        roles?: string[];
        collegeId?: string;
      };

      const accessToken = raw.accessToken;
      const refreshToken = raw.refreshToken;

      if (!accessToken) {
        throw new Error(
          'Login response did not include an access token.'
        );
      }

      const loggedInUser = toStoredUser(raw, email);

      // Store authentication details
      localStorage.setItem(STORAGE_KEYS.TOKEN, accessToken);

      if (refreshToken) {
        localStorage.setItem(
          STORAGE_KEYS.REFRESH_TOKEN,
          refreshToken
        );
      }

      localStorage.setItem(
        STORAGE_KEYS.USER,
        JSON.stringify(loggedInUser)
      );

      setToken(accessToken);
      setUser(loggedInUser);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Logout
  const logout = useCallback(async () => {
    try {
      await apiClient.post(API_ROUTES.AUTH.LOGOUT);
    } catch (err) {
      console.warn(
        'Server logout notice:',
        getErrorMessage(err)
      );
    } finally {
      localStorage.removeItem(STORAGE_KEYS.TOKEN);
      localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.USER);

      setToken(null);
      setUser(null);

      window.location.href = '/login';
    }
  }, []);

  // Refresh access token
  const refreshSession = useCallback(async (): Promise<string | null> => {
    const storedRefreshToken = localStorage.getItem(
      STORAGE_KEYS.REFRESH_TOKEN
    );

    if (!storedRefreshToken) {
      await logout();
      return null;
    }

    try {
      const response = await apiClient.post<{
        data?: {
          accessToken: string;
          refreshToken?: string;
        };
        accessToken?: string;
        refreshToken?: string;
      }>(API_ROUTES.AUTH.REFRESH, {
        refreshToken: storedRefreshToken,
      });

      const newAccessToken =
        response.data?.data?.accessToken ||
        response.data?.accessToken;

      const newRefreshToken =
        response.data?.data?.refreshToken ||
        response.data?.refreshToken;

      if (newAccessToken) {
        localStorage.setItem(
          STORAGE_KEYS.TOKEN,
          newAccessToken
        );

        setToken(newAccessToken);

        if (newRefreshToken) {
          localStorage.setItem(
            STORAGE_KEYS.REFRESH_TOKEN,
            newRefreshToken
          );
        }

        return newAccessToken;
      }

      return null;
    } catch {
      await logout();
      return null;
    }
  }, [logout]);

  // Check user role
  const hasRole = useCallback(
    (role: UserRole | UserRole[]): boolean => {
      if (!user) {
        return false;
      }

      if (Array.isArray(role)) {
        return role.includes(user.role);
      }

      return user.role === role;
    },
    [user]
  );

  // Update user details
  const updateUser = useCallback((updatedData: Partial<User>) => {
    setUser((prev) => {
      if (!prev) {
        return null;
      }

      const updated = {
        ...prev,
        ...updatedData,
      };

      localStorage.setItem(
        STORAGE_KEYS.USER,
        JSON.stringify(updated)
      );

      return updated;
    });
  }, []);

  // Context value
  const value = useMemo(
    () => ({
      user,
      token,
      isLoading,
      isAuthenticated,
      login,
      logout,
      hasRole,
      refreshSession,
      updateUser,
    }),
    [
      user,
      token,
      isLoading,
      isAuthenticated,
      login,
      logout,
      hasRole,
      refreshSession,
      updateUser,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom authentication hook
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;
};
