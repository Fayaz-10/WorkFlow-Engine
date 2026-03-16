'use client';

import { useState, useEffect, useCallback } from 'react';
import authStorage, { StoredUser } from '@/lib/auth-storage';
import authService from '@/services/auth.service';
import { User } from '@/types/auth.types';

interface UseAuthReturn {
  user: StoredUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  error: string | null;
}

export const useAuth = (): UseAuthReturn => {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = authStorage.getToken();
    const storedUser = authStorage.getUser();
    console.log('[useAuth] Initial check - token:', token ? 'present' : 'none', 'user:', storedUser ? 'present' : 'none');
    if (storedUser) {
      setUser(storedUser);
    } else if (token) {
      console.log('[useAuth] Token exists but no user in localStorage - still authenticated');
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('[useAuth] Calling authService.login with email:', email);
      const response = await authService.login({ email, password });
      console.log('[useAuth] Login response received:', response);
      console.log('[useAuth] Token:', response.token ? 'present' : 'MISSING');
      console.log('[useAuth] User:', response.user);
      
      if (!response.token) {
        console.error('[useAuth] ERROR: Token is missing in response!');
        throw new Error('Token missing in login response');
      }
      
      authStorage.setToken(response.token);
      authStorage.setUser(response.user);
      setUser(response.user);
      console.log('[useAuth] Login successful, user set');
    } catch (err: any) {
      console.error('[useAuth] Login error:', err);
      console.error('[useAuth] Error response:', err.response?.data);
      const message = err.response?.data?.message || err.response?.data?.error || err.message || 'Login failed';
      console.error('[useAuth] Error message:', message);
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      console.log('[useAuth] Calling authService.register with email:', email);
      const response = await authService.register({ name, email, password });
      console.log('[useAuth] Register response received:', response);
      console.log('[useAuth] Token:', response.token ? 'present' : 'MISSING');
      console.log('[useAuth] User:', response.user);
      
      // Note: We still store the token but typically users should log in after registration
      if (response.token) {
        authStorage.setToken(response.token);
        authStorage.setUser(response.user);
        setUser(response.user);
      }
    } catch (err: any) {
      console.error('[useAuth] Register error:', err);
      console.error('[useAuth] Error response:', err.response?.data);
      const message = err.response?.data?.message || err.response?.data?.error || err.message || 'Registration failed';
      console.error('[useAuth] Error message:', message);
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    authStorage.clear();
    setUser(null);
  }, []);

  // Check both user AND token for authentication
  const isAuthenticated = !!user || !!authStorage.getToken();

  return {
    user,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    error,
  };
};

export default useAuth;
