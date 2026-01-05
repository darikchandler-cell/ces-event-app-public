#!/usr/bin/env node

/**
 * Generate circular PNG favicon from logo image
 * This script requires sharp to be installed: npm install --save-dev sharp
 */

import { readFileSync, writeFileSync } from 'fs';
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
    const publicDir = join(__dirname, '../public');
    
    // Generate multiple sizes from the logo
    const sizes = [16, 32, 48, 64, 128, 256];
    
    for (const size of sizes) {
      const outputPath = size === 32 
        ? join(publicDir, 'favicon.png')
        : join(publicDir, `favicon-${size}x${size}.png`);
      
      // Create circular favicon - resize logo to fit within circle with padding
      const logoSize = Math.floor(size * 0.85);
      const padding = Math.floor(size * 0.075);
      
      const logoResized = await sharp.default(logoPath)
        .resize(logoSize, logoSize, {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 0 }
        })
        .toBuffer();
      
      // Create circular mask as an image using SVG
      const maskSvg = `
        <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
          <circle cx="${size/2}" cy="${size/2}" r="${size/2}" fill="white"/>
        </svg>
      `;
      
      const maskBuffer = Buffer.from(maskSvg);
      
      // Create white square background, composite logo, then apply circular mask
      await sharp.default({
        create: {
          width: size,
          height: size,
          channels: 4,
          background: { r: 255, g: 255, b: 255, alpha: 1 }
        }
      })
        .composite([
          { 
            input: logoResized,
            blend: 'over',
            top: padding,
            left: padding
          }
        ])
        .composite([
          {
            input: maskBuffer,
            blend: 'dest-in'
          }
        ])
        .png()
        .toFile(outputPath);
      
      console.log(`✅ Generated ${outputPath} (${size}x${size} circular)`);
    }
    
    // Generate favicon.ico (32x32 ICO format)
    const favicon32 = await sharp.default(join(publicDir, 'favicon.png'))
      .resize(32, 32)
      .toBuffer();
    
    // Create ICO file (simplified - using PNG as ICO)
    writeFileSync(join(publicDir, 'favicon.ico'), favicon32);
    console.log(`✅ Generated ${join(publicDir, 'favicon.ico')} (32x32)`);
    
    // Generate circular SVG favicon
    const svgContent = `<svg width="32" height="32" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <clipPath id="circle">
      <circle cx="16" cy="16" r="16"/>
    </clipPath>
  </defs>
  <circle cx="16" cy="16" r="16" fill="white"/>
  <image href="/logo.png" width="27" height="27" x="2.5" y="2.5" clip-path="url(#circle)"/>
</svg>`;
    writeFileSync(join(publicDir, 'favicon.svg'), svgContent);
    console.log(`✅ Generated ${join(publicDir, 'favicon.svg')} (circular SVG)`);
    
    console.log('✅ Favicon generation complete! All icons are circular.');
  } catch (error) {
    console.error('❌ Error generating favicon:', error.message);
    console.error(error.stack);
  }
}

generateFavicon();

