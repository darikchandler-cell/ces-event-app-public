/**
 * Script to verify Fontainebleau location with Google Geocoding API
 * Run with: cd api && npx tsx ../scripts/verify-fontainebleau-location.ts
 */

import { geocodeLocation } from '../api/utils/location';

async function verifyFontainebleau() {
  const location = 'Fontainebleau Las Vegas, USA';
  
  console.log(`🔍 Verifying location: "${location}"\n`);
  
  try {
    const result = await geocodeLocation(location);
    
    if (result.lat && result.lng) {
      console.log('✅ Geocoding successful!');
      console.log(`   Coordinates: ${result.lat}, ${result.lng}\n`);
      
      // LVCC coordinates for comparison
      const LVCC_LAT = 36.1330;
      const LVCC_LNG = -115.1545;
      
      // Calculate distance
      const R = 3959; // Earth radius in miles
      const dLat = ((LVCC_LAT - result.lat) * Math.PI) / 180;
      const dLng = ((LVCC_LNG - result.lng) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((result.lat * Math.PI) / 180) *
          Math.cos((LVCC_LAT * Math.PI) / 180) *
          Math.sin(dLng / 2) * Math.sin(dLng / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const distance = R * c;
      
      console.log(`📍 Distance from LVCC: ${distance.toFixed(2)} miles`);
      console.log(`   LVCC Area threshold: 1.5 miles`);
      console.log(`   ${distance <= 1.5 ? '✅ Within LVCC Area' : '❌ Outside LVCC Area'}\n`);
      
      console.log('📍 Expected zone: convention');
      console.log('📍 Expected display: LVCC Area (purple)');
    } else {
      console.log('❌ Geocoding failed - no coordinates returned');
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

verifyFontainebleau();

