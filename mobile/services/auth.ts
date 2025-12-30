import { config } from '../constants/config';

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    notificationPreferenceMinutes: number;
    proximityRadiusMiles: number;
  };
}

class AuthService {
  async verifyCode(code: string): Promise<boolean> {
    try {
      const response = await fetch(`${config.apiUrl}/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      return response.ok;
    } catch (error) {
      console.error('Verify code error:', error);
      return false;
    }
  }

  async register(email: string, accessCode: string): Promise<LoginResponse> {
    const response = await fetch(`${config.apiUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, accessCode }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Registration failed');
    }

    return response.json();
  }

  async login(email: string, accessCode?: string): Promise<LoginResponse> {
    const response = await fetch(`${config.apiUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, accessCode }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Login failed');
    }

    return response.json();
  }

  async verifyToken(token: string): Promise<any> {
    try {
      const response = await fetch(`${config.apiUrl}/auth/verify`, {
        method: 'GET',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        return null;
      }

      return response.json();
    } catch (error) {
      console.error('Verify token error:', error);
      return null;
    }
  }
}

export const authService = new AuthService();


