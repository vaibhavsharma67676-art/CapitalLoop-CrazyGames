import { useCallback } from 'react';
import type { ClientUser } from '../services/authApi';

export interface AuthController {
  user: ClientUser | null;
  isAuthLoading: boolean;
  login: (identifier: string, password: string) => Promise<string | null>;
  signup: (username: string, email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

/**
 * CrazyGames build runs strictly in instant Guest Play mode.
 * Avoids unnecessary /api/auth/me requests and console 404s on static iframe hosting.
 */
export function useAuth(): AuthController {
  const login = useCallback(async (): Promise<string | null> => {
    return 'Guest play only on this version.';
  }, []);

  const signup = useCallback(async (): Promise<string | null> => {
    return 'Guest play only on this version.';
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    // No-op in guest mode
  }, []);

  const refreshUser = useCallback(async (): Promise<void> => {
    // No-op in guest mode
  }, []);

  return {
    user: null,
    isAuthLoading: false,
    login,
    signup,
    logout,
    refreshUser,
  };
}
