import { CardStyleInterpolators } from '@react-navigation/stack';
import { Easing } from 'react-native';

/**
 * Smooth transition configuration for Stack Navigator
 */
export const smoothTransition = {
  animation: 'timing' as const,
  config: {
    duration: 300,
    easing: Easing.bezier(0.4, 0.0, 0.2, 1), // Material Design easing
  },
};

/**
 * Card style interpolator for smooth horizontal slide transitions
 */
export const horizontalSlideTransition = {
  cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
  transitionSpec: {
    open: smoothTransition,
    close: smoothTransition,
  },
};

/**
 * Card style interpolator for smooth vertical slide transitions
 */
export const verticalSlideTransition = {
  cardStyleInterpolator: CardStyleInterpolators.forVerticalIOS,
  transitionSpec: {
    open: smoothTransition,
    close: smoothTransition,
  },
};

/**
 * Card style interpolator for fade transitions
 */
export const fadeTransition = {
  cardStyleInterpolator: CardStyleInterpolators.forFadeFromBottomAndroid,
  transitionSpec: {
    open: {
      animation: 'timing' as const,
      config: {
        duration: 250,
        easing: Easing.out(Easing.ease),
      },
    },
    close: {
      animation: 'timing' as const,
      config: {
        duration: 200,
        easing: Easing.in(Easing.ease),
      },
    },
  },
};

/**
 * Card style interpolator for modal-style transitions
 */
export const modalTransition = {
  cardStyleInterpolator: CardStyleInterpolators.forModalPresentationIOS,
  transitionSpec: {
    open: {
      animation: 'timing' as const,
      config: {
        duration: 350,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      },
    },
    close: {
      animation: 'timing' as const,
      config: {
        duration: 250,
        easing: Easing.bezier(0.4, 0.0, 0.2, 1),
      },
    },
  },
  gestureEnabled: true,
  gestureDirection: 'horizontal' as const,
};

/**
 * Default screen options with smooth transitions
 */
export const defaultScreenOptions = {
  ...horizontalSlideTransition,
  gestureEnabled: true,
  gestureDirection: 'horizontal' as const,
  cardOverlayEnabled: true,
  cardShadowEnabled: true,
};


