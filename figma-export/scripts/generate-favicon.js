#!/usr/bin/env node

/**
 * Generate PNG favicon from logo image
 * This script requires sharp to be installed: npm install --save-dev sharp
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function generateFavicon() {
  try {
    // Try to use sharp if available
    const sharp = await import('sharp').catch(() => null);
    
    if (!sharp) {
      console.log('⚠️  sharp not installed. Install it with: npm install --save-dev sharp');
      return;
    }

    const logoPath = join(__dirname, '../public/logo.png');
    const pngPath = join(__dirname, '../public/favicon.png');
    
    // Generate multiple sizes from the logo
    const sizes = [16, 32, 48, 64, 128, 256];
    
    for (const size of sizes) {
      const outputPath = size === 32 
        ? pngPath 
        : join(__dirname, `../public/favicon-${size}x${size}.png`);
      
      await sharp.default(logoPath)
        .resize(size, size, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 1 }
        })
        .png()
        .toFile(outputPath);
      
      console.log(`✅ Generated ${outputPath} (${size}x${size})`);
    }
    
    console.log('✅ Favicon generation complete!');
  } catch (error) {
    console.error('❌ Error generating favicon:', error.message);
  }
}

generateFavicon();

