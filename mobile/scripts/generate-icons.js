#!/usr/bin/env node

/**
 * Generate circular mobile app icons from logo image
 * This script requires sharp to be installed: npm install --save-dev sharp
 */

import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function generateIcons() {
  try {
    // Try to use sharp if available
    const sharp = await import('sharp').catch(() => null);
    
    if (!sharp) {
      console.log('⚠️  sharp not installed. Install it with: npm install --save-dev sharp');
      return;
    }

    // Use the logo from figma-export
    const logoPath = join(__dirname, '../../figma-export/src/assets/701ba633f5b64b9f3ecc3834da078f839c192663.png');
    const assetsDir = join(__dirname, '../assets');
    
    // Standard icon sizes for mobile apps
    const iconSizes = {
      'icon.png': 1024, // Standard app icon
      'adaptive-icon.png': 1024, // Android adaptive icon (foreground)
      'splash-icon.png': 2048, // Splash screen icon (larger for better quality)
      'favicon.png': 32 // Web favicon
    };
    
    for (const [filename, size] of Object.entries(iconSizes)) {
      const outputPath = join(assetsDir, filename);
      
      // Create circular icon - resize logo to fit within circle with padding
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
    
    console.log('✅ Mobile app icon generation complete! All icons are circular.');
  } catch (error) {
    console.error('❌ Error generating icons:', error.message);
    console.error(error.stack);
  }
}

generateIcons();

