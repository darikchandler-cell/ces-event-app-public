// Las Vegas Strip Zone Colors (matching Figma design)
export const zoneColors = {
  north: '#ef4444',        // Red - Primary danger color
  central: '#3b82f6',      // Blue - Primary color
  south: '#10b981',        // Green - Secondary/success color
  convention: '#8b5cf6',   // Purple - Chart color
  downtown: '#f59e0b',     // Amber - Warning color
  airport: '#06b6d4',      // Cyan - Info/teal variant
  'off-strip': '#f97316'   // Orange - Distinct color for unmatched locations
};

export const zoneNames: Record<string, string> = {
  north: 'North Strip',
  central: 'Central Strip',
  south: 'South Strip',
  convention: 'Convention Center',
  downtown: 'Downtown',
  airport: 'Airport Area',
  'off-strip': 'Off-Strip'
};

// App Colors (matching Figma design)
export const colors = {
  primary: '#3b82f6',    // Updated to match Figma
  secondary: '#10b981',  // Updated to match Figma
  danger: '#ef4444',      // Updated to match Figma
  success: '#10b981',
  warning: '#f59e0b',
  gray: {
    50: '#f9fafb',
    100: '#f3f4f6',
    200: '#e5e7eb',
    300: '#d1d5db',
    400: '#9ca3af',
    500: '#6b7280',
    600: '#4b5563',
    700: '#374151',
    800: '#1f2937',
    900: '#111827'
  },
  background: {
    light: '#ffffff',
    dark: '#111827'
  },
  text: {
    light: '#111827',
    dark: '#f9fafb'
  }
};


