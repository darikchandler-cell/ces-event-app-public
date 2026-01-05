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

    // Use the same logo as in MobileLayout header
    const logoPath = join(__dirname, '../src/assets/701ba633f5b64b9f3ecc3834da078f839c192663.png');
    const pngPath = join(__dirname, '../public/favicon.png');
    
    // Generate multiple sizes from the logo
    const sizes = [16, 32, 48, 64, 128, 256];
    
    for (const size of sizes) {
      const outputPath = size === 32 
        ? pngPath 
        : join(__dirname, `../public/favicon-${size}x${size}.png`);
      
      // Create circular favicon to match header style (rounded-full)
      // Resize logo to fit within circle
      const logoResized = await sharp.default(logoPath)
        .resize(size, size, {
          fit: 'cover',
          position: 'center'
        })
        .toBuffer();
      
      // Create circular mask SVG (white circle)
      const maskSvg = Buffer.from(`
        <svg width="${size}" height="${size}">
          <circle cx="${size/2}" cy="${size/2}" r="${size/2}" fill="white"/>
        </svg>
      `);
      
      // Start with white background, composite logo, then apply circular mask
      await sharp.default({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: { r: 255, g: 255, b: 255, alpha: 1 }
        }
      })
        .composite([
          { input: logoResized, blend: 'over' }
        ])
        .composite([
          {
            input: maskSvg,
            blend: 'dest-in'
          }
        ])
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

