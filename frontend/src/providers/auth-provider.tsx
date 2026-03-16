'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authStorage, { StoredUser } from '@/lib/auth-storage';
import authService from '@/services/auth.service';

interface AuthContextType {
  user: StoredUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<StoredUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  console.log('[AuthProvider] Initializing, current state - user:', user ? 'present' : 'none', 'isLoading:', isLoading);

  useEffect(() => {
    console.log('[AuthProvider] Running initialization effect');
    const initializeAuth = async () => {
      try {
        const token = authStorage.getToken();
        const storedUser = authStorage.getUser();
        
        console.log('[AuthProvider] Token found:', !!token);
        console.log('[AuthProvider] User found:', !!storedUser);

        if (storedUser) {
          setUser(storedUser);
        } else if (token) {
          console.log('[AuthProvider] Token exists but no stored user, trying to fetch /auth/me');
          try {
            const fetchedUser = await authService.me();
            setUser(fetchedUser);
            authStorage.setUser(fetchedUser);
            console.log('[AuthProvider] Successfully fetched user from API');
          } catch (err) {
            console.error('[AuthProvider] Failed to fetch user, clearing auth:', err);
            authStorage.clear();
          }
        }
      } catch (err) {
        console.error('[AuthProvider] Auth initialization error:', err);
      } finally {
        console.log('[AuthProvider] Setting loading to false');
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    console.log('[AuthProvider] Login called with email:', email);
    console.log('[AuthProvider] Current isLoading state:', isLoading);
    
    setIsLoading(true);
    setError(null);
    
    try {
      console.log('[AuthProvider] About to call authService.login...');
      const response = await authService.login({ email, password });
      console.log('[AuthProvider] authService.login returned:', response);
      
      if (!response.token) {
        throw new Error('Token missing in login response');
      }
      
      authStorage.setToken(response.token);
      authStorage.setUser(response.user);
      setUser(response.user);
      console.log('[AuthProvider] Login successful, user set');
    } catch (err: any) {
      console.error('[AuthProvider] Login catch block, error:', err);
      console.error('[AuthProvider] Error type:', typeof err);
      console.error('[AuthProvider] Error message:', err?.message);
      console.error('[AuthProvider] Error response:', err?.response?.data);
      
      const message = err?.response?.data?.message || err?.response?.data?.error || err?.message || 'Login failed';
      console.error('[AuthProvider] Setting error message:', message);
      setError(message);
      throw err;
    } finally {
      console.log('[AuthProvider] Finally block, setting isLoading to false');
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    console.log('[AuthProvider] Register called');
    setIsLoading(true);
    setError(null);
    try {
      const response = await authService.register({ name, email, password });
      if (response.token) {
        authStorage.setToken(response.token);
        authStorage.setUser(response.user);
        setUser(response.user);
      }
    } catch (err: any) {
      console.error('[AuthProvider] Register error:', err);
      const message = err.response?.data?.message || err.response?.data?.error || err.message || 'Registration failed';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    console.log('[AuthProvider] Logout called');
    authStorage.clear();
    setUser(null);
    setError(null);
  }, []);

  const isAuthenticated = !!user || !!authStorage.getToken();

  console.log('[AuthProvider] Rendering - isAuthenticated:', isAuthenticated, 'isLoading:', isLoading);

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated,
      login,
      register,
      logout,
      error
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}