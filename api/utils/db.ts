import { neon } from '@neondatabase/serverless';

// Get database connection from environment variable
const databaseUrl = process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  throw new Error('NEON_DATABASE_URL environment variable is not set');
}
const sql = neon(databaseUrl);

export { sql };

// Whitelist of allowed table names to prevent SQL injection via table name interpolation
const ALLOWED_TABLES = new Set([
  'access_codes',
  'users',
  'user_sessions',
  'events',
  'events_calendar2',
  'notifications',
  'parking_locations',
  'user_routes',
  'user_skipped_events',
  'user_starred_events',
  'schema_migrations',
  'event_changes',
  'user_push_tokens',
]);

/**
 * Validates and sanitizes table names to prevent SQL injection
 * @param tableName - The table name to validate
 * @returns The validated table name or throws an error
 */
export function validateTableName(tableName: string): string {
  if (!tableName || typeof tableName !== 'string') {
    throw new Error('Table name must be a non-empty string');
  }
  
  // Remove any whitespace
  const sanitized = tableName.trim();
  
  // Check against whitelist
  if (!ALLOWED_TABLES.has(sanitized)) {
    throw new Error(`Invalid table name: ${sanitized}. Table name must be in the allowed list.`);
  }
  
  // Additional validation: table names should only contain alphanumeric, underscore, and be lowercase
  if (!/^[a-z][a-z0-9_]*$/.test(sanitized)) {
    throw new Error(`Invalid table name format: ${sanitized}. Table names must be lowercase alphanumeric with underscores.`);
  }
  
  return sanitized;
}

/**
 * Masks sensitive information in connection strings for logging
 * @param connectionString - The connection string to mask
 * @returns A masked version safe for logging
 */
export function maskConnectionString(connectionString: string): string {
  if (!connectionString) return 'NOT SET';
  
  try {
    // Mask password in connection string
    // Format: postgresql://user:password@host/database?sslmode=requireser:password@host/database?sslmode=requireser:password@host/database
    const url = new URL(connectionString.replace(/^postgresql:/, 'https:'));
    const masked = `${url.protocol.replace('https:', 'postgresql:')}//${url.username}:****@${url.hostname}${url.pathname}`;
    return masked;
  } catch {
    // If parsing fails, return a generic masked version
    return connectionString.substring(0, 20) + '...';
  }
}

// Connection retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000; // Start with 1 second

/**
 * Retries a database operation with exponential backoff
 * @param operation - The async operation to retry
 * @param retries - Number of retries remaining
 * @returns The result of the operation
 */
async function retryWithBackoff<T>(
  operation: () => Promise<T>,
  retries: number = MAX_RETRIES
): Promise<T> {
  try {
    return await operation();
  } catch (error: any) {
    // Check if error is retryable
    const isRetryable = 
      error?.code === 'ECONNREFUSED' ||
      error?.code === 'ETIMEDOUT' ||
      error?.code === 'ENOTFOUND' ||
      error?.message?.includes('connection') ||
      error?.message?.includes('timeout') ||
      error?.message?.includes('network');
    
    if (retries > 0 && isRetryable) {
      const delay = RETRY_DELAY_MS * (MAX_RETRIES - retries + 1);
      console.warn(`[db] Retryable error, retrying in ${delay}ms (${retries} retries left):`, error?.message);
      await new Promise(resolve => setTimeout(resolve, delay));
      return retryWithBackoff(operation, retries - 1);
    }
    throw error;
  }
}

// Helper function to execute queries with retry logic
export async function query<T = any>(queryString: string, params?: any[]): Promise<T[]> {
  return retryWithBackoff(async () => {
    try {
      if (params && params.length > 0) {
        const result = await sql(queryString, params);
        return result as T[];
      } else {
        const result = await sql(queryString);
        return result as T[];
      }
    } catch (error: any) {
      // Mask connection string in error logs
      const maskedUrl = maskConnectionString(databaseUrl ?? '');
      console.error('Database query error:', {
        message: error?.message,
        code: error?.code,
        database: maskedUrl,
        query: queryString.substring(0, 100) + (queryString.length > 100 ? '...' : ''),
      });
      throw error;
    }
  });
}

// Helper function for single row queries
export async function queryOne<T = any>(queryString: string, params?: any[]): Promise<T | null> {
  const results = await query<T>(queryString, params);
  return results[0] || null;
}

/**
 * Health check for database connection
 * @returns true if connection is healthy, false otherwise
 */
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await query('SELECT 1 as health_check');
    return true;
  } catch (error) {
    console.error('[db] Health check failed:', error);
    return false;
  }
}

