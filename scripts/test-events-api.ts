/**
 * Test script to check events API and verify all events are returned
 * Run with: cd api && npx tsx ../scripts/test-events-api.ts
 */

import { neon } from '@neondatabase/serverless';
import { readFileSync } from 'fs';
import { join } from 'path';
import jwt from 'jsonwebtoken';

// Load database URL
let databaseUrl = process.env.NEON_DATABASE_URL;
if (!databaseUrl) {
  try {
    const configPath = join(__dirname, '../config/neon.json');
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    databaseUrl = config.connectionString;
  } catch (error) {
    console.error('❌ Could not find NEON_DATABASE_URL');
    process.exit(1);
  }
}

const sql = neon(databaseUrl);

// Load JWT secret
let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  try {
    const configPath = join(__dirname, '../config/jwt.json');
    const config = JSON.parse(readFileSync(configPath, 'utf-8'));
    jwtSecret = config.secret;
  } catch (error) {
    console.error('❌ Could not find JWT_SECRET');
    process.exit(1);
  }
}

async function testEventsAPI() {
  try {
    console.log('🔍 Testing Events API...\n');

    // 1. Check total events in database
    const dbCount = await sql('SELECT COUNT(*) as count FROM events') as { count: string }[];
    const totalInDb = parseInt(dbCount[0]?.count || '0');
    console.log(`📊 Total events in database: ${totalInDb}\n`);

    if (totalInDb === 0) {
      console.log('⚠️  No events in database. Run calendar sync first.');
      return;
    }

    // 2. Get a test user ID (or create a test token)
    // For testing, we'll use a dummy user ID
    const testUserId = 'test-user-' + Date.now();
    const testToken = jwt.sign({ userId: testUserId }, jwtSecret!);

    // 3. Test API endpoint with different limits
    const apiUrl = process.env.API_URL || 'http://localhost:3000';
    
    console.log('🧪 Testing API endpoint...\n');

    // Test 1: Default limit (should be 500)
    console.log('Test 1: Request with no limit parameter (should default to 500)');
    const response1 = await fetch(`${apiUrl}/api/calendar/events?includeSkipped=true`, {
      headers: {
        'Authorization': `Bearer ${testToken}`,
      },
    });
    
    if (!response1.ok) {
      console.error(`❌ API request failed: ${response1.status} ${response1.statusText}`);
      const errorText = await response1.text();
      console.error(`Error: ${errorText}`);
      return;
    }

    const data1 = await response1.json();
    console.log(`   Response: ${data1.events?.length || 0} events returned`);
    console.log(`   Total: ${data1.total || 'N/A'}`);
    console.log(`   Limit: ${data1.limit || 'N/A'}`);
    console.log(`   Page: ${data1.page || 'N/A'}`);
    console.log(`   Total Pages: ${data1.totalPages || 'N/A'}`);
    console.log(`   Has More: ${data1.hasMore || 'N/A'}`);
    if (data1.diagnostic) {
      console.log(`   Diagnostic:`, JSON.stringify(data1.diagnostic, null, 2));
    }
    console.log('');

    // Test 2: Explicit limit of 500
    console.log('Test 2: Request with limit=500');
    const response2 = await fetch(`${apiUrl}/api/calendar/events?limit=500&includeSkipped=true`, {
      headers: {
        'Authorization': `Bearer ${testToken}`,
      },
    });
    
    if (response2.ok) {
      const data2 = await response2.json();
      console.log(`   Response: ${data2.events?.length || 0} events returned`);
      console.log(`   Total: ${data2.total || 'N/A'}`);
      console.log(`   Limit: ${data2.limit || 'N/A'}`);
      console.log('');
    }

    // Test 3: Check if pagination is needed
    if (data1.total && data1.total > data1.events.length) {
      console.log(`⚠️  WARNING: Only ${data1.events.length} of ${data1.total} events returned!`);
      console.log(`   Pagination needed: ${data1.totalPages} pages`);
      
      // Test fetching page 2
      if (data1.totalPages > 1) {
        console.log('\nTest 3: Fetching page 2');
        const response3 = await fetch(`${apiUrl}/api/calendar/events?limit=500&page=2&includeSkipped=true`, {
          headers: {
            'Authorization': `Bearer ${testToken}`,
          },
        });
        
        if (response3.ok) {
          const data3 = await response3.json();
          console.log(`   Response: ${data3.events?.length || 0} events returned`);
          console.log(`   Total: ${data3.total || 'N/A'}`);
          console.log('');
        }
      }
    } else if (data1.total === data1.events.length) {
      console.log(`✅ SUCCESS: All ${data1.total} events returned in single request!`);
    }

    // 4. Check for skipped events filter
    console.log('\n📋 Checking skipped events...');
    const skippedCount = await sql(
      'SELECT COUNT(*) as count FROM user_skipped_events WHERE user_id = $1',
      [testUserId]
    ) as { count: string }[];
    console.log(`   User has ${parseInt(skippedCount[0]?.count || '0')} skipped events`);

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('📊 SUMMARY:');
    console.log(`   Database total: ${totalInDb}`);
    console.log(`   API returned: ${data1.events?.length || 0}`);
    console.log(`   API total: ${data1.total || 'N/A'}`);
    console.log(`   Limit used: ${data1.limit || 'N/A'}`);
    
    if (data1.total && data1.total === totalInDb && data1.events.length === data1.total) {
      console.log('   ✅ All events are being returned correctly!');
    } else if (data1.total && data1.total === totalInDb && data1.events.length < data1.total) {
      console.log('   ⚠️  API knows about all events but not returning them all');
      console.log(`   Missing: ${data1.total - data1.events.length} events`);
    } else {
      console.log('   ❌ Issue detected - events are being filtered or limited');
    }
    console.log('='.repeat(50));

  } catch (error: any) {
    console.error('❌ Error testing API:', error.message);
    console.error(error.stack);
  }
}

testEventsAPI();

