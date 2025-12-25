import { neon } from '@neondatabase/serverless';

// Get database connection from environment variable
const databaseUrl = process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  throw new Error('NEON_DATABASE_URL environment variable is not set');
}
const sql = neon(databaseUrl);

export { sql };

// Helper function to execute queries
export async function query<T = any>(queryString: string, params?: any[]): Promise<T[]> {
  try {
    if (params && params.length > 0) {
      const result = await sql(queryString, params);
      return result as T[];
    } else {
      const result = await sql(queryString);
      return result as T[];
    }
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

// Helper function for single row queries
export async function queryOne<T = any>(queryString: string, params?: any[]): Promise<T | null> {
  const results = await query<T>(queryString, params);
  return results[0] || null;
}

