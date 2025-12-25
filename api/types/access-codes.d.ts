declare module '../../config/access-codes.json' {
  export interface AccessCodes {
    activeCodes: string[];
    revokedCodes: string[];
    notes?: string;
  }
  const accessCodes: AccessCodes;
  export default accessCodes;
}

