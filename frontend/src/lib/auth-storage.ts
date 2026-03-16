const TOKEN_KEY = 'token';
const USER_KEY = 'user';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export const authStorage = {
  getToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch (error) {
      console.error('[authStorage] Error getting token:', error);
      return null;
    }
  },

  setToken: (token: string): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch (error) {
      console.error('[authStorage] Error setting token:', error);
    }
  },

  removeToken: (): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch (error) {
      console.error('[authStorage] Error removing token:', error);
    }
  },

  getUser: (): StoredUser | null => {
    if (typeof window === 'undefined') return null;
    try {
      const user = localStorage.getItem(USER_KEY);
      if (!user) return null;
      const parsed = JSON.parse(user);
      if (!parsed || typeof parsed !== 'object') {
        console.warn('[authStorage] Invalid user data in localStorage');
        return null;
      }
      return parsed as StoredUser;
    } catch (error) {
      console.error('[authStorage] Error parsing user from localStorage:', error);
      localStorage.removeItem(USER_KEY);
      return null;
    }
  },

  setUser: (user: StoredUser): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (error) {
      console.error('[authStorage] Error setting user:', error);
    }
  },

  removeUser: (): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(USER_KEY);
    } catch (error) {
      console.error('[authStorage] Error removing user:', error);
    }
  },

  clear: (): void => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (error) {
      console.error('[authStorage] Error clearing storage:', error);
    }
  },

  isAuthenticated: (): boolean => {
    if (typeof window === 'undefined') return false;
    try {
      return !!authStorage.getToken();
    } catch {
      return false;
    }
  },
};

export default authStorage;
