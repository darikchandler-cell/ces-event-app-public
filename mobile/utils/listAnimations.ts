import { useAnimatedStyle, withTiming, withDelay, withSpring } from 'react-native-reanimated';

/**
 * Creates animated style for list items with fade-in and slide-up effect
 */
export const useListItemAnimation = (index: number, delay: number = 0) => {
  return useAnimatedStyle(() => {
    const itemDelay = delay + index * 50; // Stagger animation by 50ms per item
    
    return {
      opacity: withDelay(
        itemDelay,
        withTiming(1, {
          duration: 300,
        })
      ),
      transform: [
        {
          translateY: withDelay(
            itemDelay,
            withSpring(0, {
              damping: 15,
              stiffness: 100,
            })
          ),
        },
      ],
    };
  });
};

/**
 * Creates animated style for cards with scale and fade effect
 */
export const useCardAnimation = (index: number = 0, delay: number = 0) => {
  return useAnimatedStyle(() => {
    const itemDelay = delay + index * 30;
    
    return {
      opacity: withDelay(
        itemDelay,
        withTiming(1, {
          duration: 250,
        })
      ),
      transform: [
        {
          scale: withDelay(
            itemDelay,
            withSpring(1, {
              damping: 12,
              stiffness: 150,
            })
          ),
        },
      ],
    };
  });
};

/**
 * Creates animated style for buttons with press feedback
 */
export const useButtonAnimation = (pressed: boolean = false) => {
  return useAnimatedStyle(() => {
    return {
      transform: [
        {
          scale: withTiming(pressed ? 0.95 : 1, {
            duration: 100,
          }),
        },
      ],
      opacity: withTiming(pressed ? 0.8 : 1, {
        duration: 100,
      }),
    };
  });
};


