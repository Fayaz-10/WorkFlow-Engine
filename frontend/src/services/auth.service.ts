import api from '@/lib/axios';
import { AuthResponse, LoginInput, RegisterInput, User } from '@/types/auth.types';

console.log('[authService] API baseURL:', process.env.NEXT_PUBLIC_API_URL);

export const authService = {
  login: async (data: LoginInput): Promise<AuthResponse> => {
    const url = `${process.env.NEXT_PUBLIC_API_URL}/auth/login`;
    console.log('[authService] Full URL:', url);
    console.log('[authService] POST /auth/login with data:', { email: data.email, password: data.password ? '****' : 'empty' });
    
    try {
      const response = await api.post('/auth/login', data);
      console.log('[authService] Response status:', response.status);
      console.log('[authService] Full response:', response);
      console.log('[authService] Response data:', response.data);
      
      // Debug: Check the response structure
      if (!response.data) {
        console.error('[authService] ERROR: No response data!');
        throw new Error('No response data from server');
      }
      if (!response.data.success) {
        console.error('[authService] ERROR: Response not successful:', response.data);
        throw new Error(response.data.message || 'Login failed');
      }
      if (!response.data.data) {
        console.error('[authService] ERROR: No data in response:', response.data);
        throw new Error('No data in response');
      }
      
      const result = response.data.data;
      console.log('[authService] Extracted data:', result);
      console.log('[authService] Token present:', !!result.token);
      console.log('[authService] User present:', !!result.user);
      return result;
    } catch (err: any) {
      console.error('[authService] Caught error:', err);
      console.error('[authService] Error is AxiosError:', err?.isAxiosError);
      console.error('[authService] Error message:', err?.message);
      console.error('[authService] Error response:', err?.response?.data);
      console.error('[authService] Error request:', err?.request);
      throw err;
    }
  },

  register: async (data: RegisterInput): Promise<AuthResponse> => {
    console.log('[authService] POST /auth/register with data:', { name: data.name, email: data.email });
    const response = await api.post('/auth/register', data);
    console.log('[authService] Response status:', response.status);
    return response.data.data;
  },

  me: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data.data;
  },
};

export default authService;
