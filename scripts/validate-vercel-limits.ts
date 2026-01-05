/**
 * Validation script to check Vercel function count before deployment
 * 
 * Vercel Hobby Plan Limit: 12 serverless functions
 * This script ensures we don't exceed the limit
 * 
 * Run with: cd api && npx tsx ../scripts/validate-vercel-limits.ts
 */

import { readdir, stat } from 'fs/promises';
import { join } from 'path';
import { existsSync } from 'fs';

const VERCEL_FUNCTION_LIMIT = 12;
const API_DIR = join(__dirname, '../api');

interface FunctionFile {
  path: string;
  relativePath: string;
  isHandler: boolean;
}

async function findServerlessFunctions(): Promise<FunctionFile[]> {
  const functions: FunctionFile[] = [];
  
  async function scanDirectory(dir: string, relativePath: string = ''): Promise<void> {
    const entries = await readdir(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      // Skip node_modules, utils, types, config, migrations, __tests__, admin
      if (
        entry.name === 'node_modules' ||
        entry.name === 'utils' ||
        entry.name === 'types' ||
        entry.name === 'config' ||
        entry.name === 'migrations' ||
        entry.name === '__tests__' ||
        entry.name === 'admin' ||
        entry.name.startsWith('.')
      ) {
        continue;
      }
      
      const fullPath = join(dir, entry.name);
      const relPath = relativePath ? `${relativePath}/${entry.name}` : entry.name;
      
      if (entry.isDirectory()) {
        await scanDirectory(fullPath, relPath);
      } else if (entry.isFile() && entry.name.endsWith('.ts')) {
        // Check if file exports a default handler function
        const content = await import('fs').then(fs => fs.promises.readFile(fullPath, 'utf-8'));
        const hasHandler = 
          content.includes('export default async function handler') ||
          content.includes('export default function handler') ||
          (content.includes('export default') && content.includes('handler'));
        
        if (hasHandler) {
          functions.push({
            path: fullPath,
            relativePath: relPath,
            isHandler: true,
          });
        }
      }
    }
  }
  
  await scanDirectory(API_DIR);
  return functions;
}

async function validateFunctionCount() {
  console.log('🔍 Validating Vercel function count...\n');
  console.log(`📊 Vercel Hobby Plan Limit: ${VERCEL_FUNCTION_LIMIT} functions\n`);
  
  const functions = await findServerlessFunctions();
  
  console.log(`📁 Found ${functions.length} serverless function(s):\n`);
  functions.forEach((func, index) => {
    console.log(`   ${index + 1}. api/${func.relativePath}`);
  });
  console.log('');
  
  if (functions.length > VERCEL_FUNCTION_LIMIT) {
    console.error(`❌ ERROR: Function count (${functions.length}) exceeds Vercel Hobby plan limit (${VERCEL_FUNCTION_LIMIT})`);
    console.error(`\n📋 Functions found:`);
    functions.forEach((func, index) => {
      console.error(`   ${index + 1}. api/${func.relativePath}`);
    });
    console.error(`\n💡 Solution:`);
    console.error(`   1. Consolidate functions into [action].ts files`);
    console.error(`   2. Delete duplicate/unused functions`);
    console.error(`   3. See DEPLOYMENT_LIMITS.md for consolidation guidelines`);
    console.error(`\n🚫 Deployment blocked to prevent Vercel errors\n`);
    process.exit(1);
  }
  
  if (functions.length === VERCEL_FUNCTION_LIMIT) {
    console.warn(`⚠️  WARNING: Function count (${functions.length}) is at the limit`);
    console.warn(`   Adding any new functions will cause deployment to fail`);
    console.warn(`   Consider consolidating before adding new functionality\n`);
  }
  
  console.log(`✅ Function count (${functions.length}) is within limit\n`);
  console.log(`📝 Current functions:`);
  functions.forEach((func, index) => {
    console.log(`   ${index + 1}. api/${func.relativePath}`);
  });
  console.log(`\n✅ Validation passed! Ready to deploy.\n`);
  process.exit(0);
}

// Run validation
validateFunctionCount().catch((error) => {
  console.error('❌ Validation error:', error);
  process.exit(1);
});

