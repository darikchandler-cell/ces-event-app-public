import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Animated, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList } from '../../types/navigation';
import { createShadowStyle } from '../../utils/shadow';

type NavigationProp = StackNavigationProp<AuthStackParamList>;

export default function WelcomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  
  // Animated background orbs (matching Figma)
  const orb1Scale = React.useRef(new Animated.Value(1)).current;
  const orb1Opacity = React.useRef(new Animated.Value(0.3)).current;
  const orb2Scale = React.useRef(new Animated.Value(1.2)).current;
  const orb2Opacity = React.useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    // Orb 1 animation
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(orb1Scale, {
            toValue: 1.2,
            duration: 8000,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(orb1Opacity, {
            toValue: 0.5,
            duration: 8000,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
        Animated.parallel([
          Animated.timing(orb1Scale, {
            toValue: 1,
            duration: 8000,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(orb1Opacity, {
            toValue: 0.3,
            duration: 8000,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      ])
    ).start();

    // Orb 2 animation
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(orb2Scale, {
            toValue: 1,
            duration: 10000,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(orb2Opacity, {
            toValue: 0.4,
            duration: 10000,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
        Animated.parallel([
          Animated.timing(orb2Scale, {
            toValue: 1.2,
            duration: 10000,
            useNativeDriver: Platform.OS !== 'web',
          }),
          Animated.timing(orb2Opacity, {
            toValue: 0.2,
            duration: 10000,
            useNativeDriver: Platform.OS !== 'web',
          }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <LinearGradient
      colors={['#4f46e5', '#9333ea', '#ec4899']} // indigo-600, purple-600, pink-600 (matching Figma)
      style={styles.container}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Animated background orbs (matching Figma) */}
      <View style={styles.orbsContainer}>
        <Animated.View
          style={[
            styles.orb,
            styles.orb1,
            {
              transform: [{ scale: orb1Scale }],
              opacity: orb1Opacity,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.orb,
            styles.orb2,
            {
              transform: [{ scale: orb2Scale }],
              opacity: orb2Opacity,
            },
          ]}
        />
      </View>

      <View style={styles.content}>
        {/* Logo - Orange CB Logo from Figma */}
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Image 
              source={require('../../assets/icon.png')} 
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Title */}
        <Text style={styles.title}>CES Navigator</Text>
        <Text style={styles.subtitle}>Navigate Las Vegas events efficiently</Text>

        {/* Features - Matching Figma design with descriptions (exact order from GitHub) */}
        <View style={styles.features}>
          <FeatureItem 
            icon="git-merge" 
            title="Route Optimization"
            description="Find the fastest path between events"
          />
          <FeatureItem 
            icon="navigate" 
            title="Find Nearest Events"
            description="Discover what's happening nearby"
          />
          <FeatureItem 
            icon="location" 
            title="Skip Unwanted Events"
            description="Customize your schedule on the go"
          />
          <FeatureItem 
            icon="cloud-offline" 
            title="Offline Support"
            description="Access your schedule anytime"
          />
        </View>

        {/* Get Started Button */}
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('AccessCode')}
          activeOpacity={0.95}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>

        {/* Powered by text */}
        <Text style={styles.poweredBy}>Sponsored by CESbible.com</Text>
      </View>
    </LinearGradient>
  );
}

function FeatureItem({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <BlurView intensity={20} tint="light" style={styles.featureCard}>
      <View style={styles.featureIconContainer}>
        <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={20} color="#ffffff" />
      </View>
      <View style={styles.featureTextContainer}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
    </BlurView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  orbsContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 9999,
  },
  orb1: {
    width: 320,
    height: 320,
    backgroundColor: 'rgba(59, 130, 246, 0.2)', // blue-500/20
    top: -80,
    left: -80,
  },
  orb2: {
    width: 384,
    height: 384,
    backgroundColor: 'rgba(168, 85, 247, 0.2)', // purple-500/20
    bottom: -80,
    right: -80,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    maxWidth: 400,
    alignSelf: 'center',
    width: '100%',
    zIndex: 10,
  },
  logoContainer: {
    marginBottom: 32,
  },
  logo: {
    width: 96,
    height: 96,
    backgroundColor: 'white',
    borderRadius: 24, // rounded-3xl in Figma (24px)
    ...createShadowStyle('#000', { width: 0, height: 8 }, 0.3, 16, 8),
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoImage: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 36, // text-4xl in Figma
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 12, // mb-3 in Figma (12px)
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18, // text-lg in Figma
    color: '#bfdbfe', // text-blue-100 in Figma
    marginBottom: 48, // mb-12 in Figma (48px)
    textAlign: 'center',
  },
  features: {
    width: '100%',
    marginBottom: 48, // mb-12 in Figma (48px)
    gap: 16, // space-y-4 in Figma (16px)
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'flex-start', // items-start in Figma
    backgroundColor: 'rgba(255, 255, 255, 0.1)', // bg-white/10 with backdrop-blur-sm
    borderRadius: 12, // rounded-xl in Figma
    padding: 16, // p-4 in Figma
    overflow: 'hidden',
    gap: 16, // gap-4 in Figma (16px)
  },
  featureIconContainer: {
    width: 40, // w-10 in Figma
    height: 40, // h-10 in Figma
    backgroundColor: 'rgba(255, 255, 255, 0.2)', // bg-white/20
    borderRadius: 8, // rounded-lg
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  featureTextContainer: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 14,
    color: '#bfdbfe', // blue-100
  },
  button: {
    backgroundColor: 'white', // bg-white in Figma
    paddingHorizontal: 32, // px-8 in Figma
    paddingVertical: 16, // py-4 in Figma
    borderRadius: 999, // rounded-full in Figma
    ...createShadowStyle('#000', { width: 0, height: 4 }, 0.2, 12, 5),
    width: '100%', // w-full in Figma
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 18, // font-semibold in Figma
    fontWeight: '600',
    color: '#2563eb', // text-blue-600 in Figma
  },
  poweredBy: {
    fontSize: 14, // text-sm in Figma
    color: '#bfdbfe', // text-blue-100 in Figma
    marginTop: 24, // mt-6 in Figma (24px)
    textAlign: 'center',
  },
});


