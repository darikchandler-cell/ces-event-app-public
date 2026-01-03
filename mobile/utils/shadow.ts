import { Platform, ViewStyle } from 'react-native';

/**
 * Convert shadow props to cross-platform compatible styles
 * Uses shadow* props on native, boxShadow on web
 */
export function createShadowStyle(
  shadowColor: string = '#000',
  shadowOffset: { width: number; height: number } = { width: 0, height: 0 },
  shadowOpacity: number = 0.1,
  shadowRadius: number = 2,
  elevation?: number
): ViewStyle {
  if (Platform.OS === 'web') {
    // Web uses boxShadow CSS property
    const { width, height } = shadowOffset;
    const blur = shadowRadius;
    const spread = 0;
    const color = shadowColor + Math.round(shadowOpacity * 255).toString(16).padStart(2, '0');
    
    return {
      boxShadow: `${width}px ${height}px ${blur}px ${spread}px ${color}`,
    };
  }
  
  // Native uses shadow* props
  return {
    shadowColor,
    shadowOffset,
    shadowOpacity,
    shadowRadius,
    elevation: elevation || shadowRadius,
  };
}



