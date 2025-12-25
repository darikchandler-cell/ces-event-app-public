import { queryOne } from '../utils/db';
import accessCodes from '../../config/access-codes.json';

export class AuthService {
  async verifyCode(code: string): Promise<boolean> {
    const upperCode = code.toUpperCase().trim();

    // Check config file
    if (accessCodes.revokedCodes.includes(upperCode)) {
      return false;
    }

    if (accessCodes.activeCodes.includes(upperCode)) {
      return true;
    }

    // Check database
    const accessCode = await queryOne<{ id: string; revoked_at: string | null }>(
      'SELECT id, revoked_at FROM access_codes WHERE code = $1',
      [upperCode]
    );

    if (!accessCode || accessCode.revoked_at) {
      return false;
    }

    return true;
  }
}

export const authService = new AuthService();

