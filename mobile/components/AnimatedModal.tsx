import React, { useEffect } from 'react';
import { Modal, View, StyleSheet, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';

interface AnimatedModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  animationType?: 'fade' | 'slide' | 'scale';
  overlayOpacity?: number;
  slideFromBottom?: boolean;
  contentStyle?: any;
}

export default function AnimatedModal({
  visible,
  onClose,
  children,
  animationType = 'fade',
  overlayOpacity = 0.5,
  slideFromBottom = false,
  contentStyle,
}: AnimatedModalProps) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);
  const translateY = useSharedValue(50);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, {
        duration: 250,
        easing: Easing.out(Easing.ease),
      });
      
      if (animationType === 'scale') {
        scale.value = withSpring(1, {
          damping: 15,
          stiffness: 150,
        });
      } else if (animationType === 'slide') {
        translateY.value = withSpring(0, {
          damping: 15,
          stiffness: 150,
        });
      }
    } else {
      opacity.value = withTiming(0, {
        duration: 200,
        easing: Easing.in(Easing.ease),
      });
      
      if (animationType === 'scale') {
        scale.value = withTiming(0.9, {
          duration: 200,
        });
      } else if (animationType === 'slide') {
        translateY.value = withTiming(50, {
          duration: 200,
        });
      }
    }
  }, [visible, animationType]);

  const overlayStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value * overlayOpacity,
    };
  });

  const animatedContentStyle = useAnimatedStyle(() => {
    const baseStyle: any = {
      opacity: opacity.value,
    };

    if (animationType === 'scale') {
      baseStyle.transform = [{ scale: scale.value }];
    } else if (animationType === 'slide') {
      baseStyle.transform = [{ translateY: translateY.value }];
    }

    return baseStyle;
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, overlayStyle, slideFromBottom && styles.overlayBottom]}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <Animated.View style={[styles.content, slideFromBottom && styles.contentBottom, contentStyle, animatedContentStyle]}>
              {children}
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayBottom: {
    justifyContent: 'flex-end',
  },
  content: {
    width: '90%',
    maxWidth: 400,
  },
  contentBottom: {
    width: '100%',
    maxWidth: '100%',
  },
});

