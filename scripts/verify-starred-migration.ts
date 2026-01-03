/**
 * Verification script to ensure starred events migration is applied
 * Run with: npx ts-node scripts/verify-starred-migration.ts
 */

import { query } from '../api/utils/db';

async function verifyStarredMigration() {
  try {
    console.log('🔍 Verifying starred events migration...\n');

    // Check if user_starred_events table exists
    const tableCheck = await query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'user_starred_events'
      );
    `);

    if (!tableCheck[0]?.exists) {
      console.error('❌ ERROR: user_starred_events table does not exist!');
      console.log('📝 Please run the migration:');
      console.log('   neon migrations apply');
      console.log('   or manually run: database/migrations/003_add_starred_events.sql\n');
      process.exit(1);
    }

    console.log('✅ user_starred_events table exists');

    // Check if indexes exist
    const indexCheck = await query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'user_starred_events'
      AND indexname IN ('idx_user_starred_events_user_id', 'idx_user_starred_events_event_id');
    `);

    const indexNames = indexCheck.map((idx: any) => idx.indexname);
    
    if (!indexNames.includes('idx_user_starred_events_user_id')) {
      console.warn('⚠️  WARNING: idx_user_starred_events_user_id index missing');
    } else {
      console.log('✅ idx_user_starred_events_user_id index exists');
    }

    if (!indexNames.includes('idx_user_starred_events_event_id')) {
      console.warn('⚠️  WARNING: idx_user_starred_events_event_id index missing');
    } else {
      console.log('✅ idx_user_starred_events_event_id index exists');
    }

    // Check for any existing starred events
    const starredCount = await query(`
      SELECT COUNT(*) as count FROM user_starred_events;
    `);

    console.log(`\n📊 Current starred events: ${starredCount[0]?.count || 0}`);

    console.log('\n✅ Migration verification complete! All checks passed.\n');
    process.exit(0);
  } catch (error: any) {
    console.error('❌ Error verifying migration:', error.message);
    console.error(error);
    process.exit(1);
  }
}

verifyStarredMigration();


