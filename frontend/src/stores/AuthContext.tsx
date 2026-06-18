import React, { createContext, useReducer, useEffect, useCallback } from 'react';
import type { User, UserRole, ResponderType } from '@/types';
import { authService } from '@/services/auth.service';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY } from '@/utils/constants';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: User }
  | { type: 'AUTH_ERROR'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_USER'; payload: Partial<User> };

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_START':
      return { ...state, isLoading: true, error: null };
    case 'AUTH_SUCCESS':
      return { user: action.payload, isAuthenticated: true, isLoading: false, error: null };
    case 'AUTH_ERROR':
      return { user: null, isAuthenticated: false, isLoading: false, error: action.payload };
    case 'LOGOUT':
      return { ...initialState, isLoading: false };
    case 'UPDATE_USER':
      return state.user
        ? { ...state, user: { ...state.user, ...action.payload } }
        : state;
    default:
      return state;
  }
}

interface AuthContextValue extends AuthState {
  login: (identifier: string, password: string) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string,
    phone?: string,
    role?: 'USER' | 'RESPONDER',
    responderType?: ResponderType,
    organizationName?: string,
    serviceCity?: string,
    codeOfConductAccepted?: boolean
  ) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  hasRole: (roles: UserRole | UserRole[]) => boolean;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Check for existing session on mount
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem(ACCESS_TOKEN_KEY);
      const storedUser = localStorage.getItem(USER_KEY);

      if (!token) {
        dispatch({ type: 'LOGOUT' });
        return;
      }

      try {
        // Try to get fresh user data
        const user = await authService.getMe();
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        dispatch({ type: 'AUTH_SUCCESS', payload: user });
      } catch {
        // If API fails, use stored user as fallback
        if (storedUser) {
          try {
            const parsed = JSON.parse(storedUser);
            dispatch({ type: 'AUTH_SUCCESS', payload: parsed });
          } catch {
            dispatch({ type: 'LOGOUT' });
          }
        } else {
          dispatch({ type: 'LOGOUT' });
        }
      }
    };

    initAuth();
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    dispatch({ type: 'AUTH_START' });
    try {
      const { user, accessToken } = await authService.login({ identifier, password });
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      dispatch({ type: 'AUTH_SUCCESS', payload: user });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed';
      dispatch({ type: 'AUTH_ERROR', payload: message });
      throw err;
    }
  }, []);

  const register = useCallback(async (
    fullName: string,
    email: string,
    password: string,
    phone?: string,
    role: 'USER' | 'RESPONDER' = 'USER',
    responderType?: ResponderType,
    organizationName?: string,
    serviceCity?: string,
    codeOfConductAccepted?: boolean
  ) => {
    dispatch({ type: 'AUTH_START' });
    try {
      const { user, accessToken } = await authService.register({
        fullName,
        email,
        password,
        phone,
        role,
        responderType,
        organizationName,
        serviceCity,
        codeOfConductAccepted,
      });
      localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      dispatch({ type: 'AUTH_SUCCESS', payload: user });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      dispatch({ type: 'AUTH_ERROR', payload: message });
      throw err;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Logout even if API fails
    } finally {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      dispatch({ type: 'LOGOUT' });
    }
  }, []);

  const updateUser = useCallback((data: Partial<User>) => {
    dispatch({ type: 'UPDATE_USER', payload: data });
    // Also update localStorage
    const stored = localStorage.getItem(USER_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        localStorage.setItem(USER_KEY, JSON.stringify({ ...parsed, ...data }));
      } catch { /* ignore */ }
    }
  }, []);

  const hasRole = useCallback((roles: UserRole | UserRole[]) => {
    if (!state.user) return false;
    const roleArray = Array.isArray(roles) ? roles : [roles];
    return roleArray.includes(state.user.role);
  }, [state.user]);

  return (
    <AuthContext.Provider value={{ ...state, login, register, logout, updateUser, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};
