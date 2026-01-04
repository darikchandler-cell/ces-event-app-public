import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';
import { AuthStackParamList } from '../../types/navigation';

type NavigationProp = StackNavigationProp<AuthStackParamList>;

export default function EmailRegistrationScreen() {
  const route = useRoute();
  const navigation = useNavigation<NavigationProp>();
  const { register } = useAuth();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const accessCode = (route.params as any)?.accessCode || '';
  
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const isValidEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleRegister = async () => {
    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }

    if (!isValidEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      await register(email, accessCode);
      // Navigation handled by auth context
    } catch (error: any) {
      // If email already exists (409), auto-redirect to sign-in
      if (error.statusCode === 409 || error.message?.includes('already registered')) {
        navigation.navigate('EmailSignIn', { email });
        return;
      }
      setError(error.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const isDark = theme.colors.background === '#111827' || (theme.mode === 'auto' && systemColorScheme === 'dark');
  const dynamicStyles = getDynamicStyles(isDark);

  return (
    <View style={[styles.container, dynamicStyles.container]}>
      {/* Header - Matching Figma */}
      <View style={[styles.header, dynamicStyles.header]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={20} color={isDark ? '#d1d5db' : '#374151'} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.titleSection}>
            <Text style={[styles.title, dynamicStyles.title]}>Create Account</Text>
            <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
              Enter your email to access your personalized event schedule
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Text style={[styles.label, dynamicStyles.label]}>Email Address</Text>
              <View style={styles.inputWrapper}>
                <Ionicons 
                  name="mail-outline" 
                  size={20} 
                  color={isDark ? '#9ca3af' : '#6b7280'} 
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, dynamicStyles.input]}
                  value={email}
                  onChangeText={(text) => {
                    setEmail(text);
                    setError('');
                  }}
                  placeholder="your.email@example.com"
                  placeholderTextColor={isDark ? '#6b7280' : '#9ca3af'}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  editable={!isLoading}
                />
              </View>
            </View>

            {/* Privacy Note - Matching Figma */}
            <View style={[styles.privacyNote, dynamicStyles.privacyNote]}>
              <Text style={[styles.privacyText, dynamicStyles.privacyText]}>
                We'll only use your email for account management and event notifications. Your data is secure and private.
              </Text>
            </View>

            {error ? (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[
                styles.button,
                dynamicStyles.button,
                (!isValidEmail(email) || isLoading) && styles.buttonDisabled
              ]}
              onPress={handleRegister}
              disabled={!isValidEmail(email) || isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <>
                  <ActivityIndicator color="white" size="small" />
                  <Text style={styles.buttonText}>Creating Account...</Text>
                </>
              ) : (
                <Text style={styles.buttonText}>Create Account</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, dynamicStyles.footerText]}>
              Already have an account?{' '}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('EmailSignIn', {})}>
              <Text style={styles.footerLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function getDynamicStyles(isDark: boolean) {
  return {
    container: {
      backgroundColor: isDark ? '#0a0a0f' : '#f9fafb',
    },
    header: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderBottomColor: isDark ? '#1f2937' : '#e5e7eb',
    },
    title: {
      color: isDark ? '#ffffff' : '#111827',
    },
    subtitle: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
    label: {
      color: isDark ? '#d1d5db' : '#374151',
    },
    input: {
      backgroundColor: isDark ? '#1a1a24' : '#ffffff',
      borderColor: isDark ? '#374151' : '#d1d5db',
      color: isDark ? '#ffffff' : '#111827',
    },
    privacyNote: {
      backgroundColor: isDark ? 'rgba(59, 130, 246, 0.2)' : '#dbeafe',
      borderColor: isDark ? 'rgba(59, 130, 246, 0.5)' : '#bfdbfe',
    },
    privacyText: {
      color: isDark ? '#bfdbfe' : '#1e40af',
    },
    button: {
      backgroundColor: isDark ? '#3b82f6' : '#2563eb',
    },
    footerText: {
      color: isDark ? '#9ca3af' : '#4b5563',
    },
  };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
    borderRadius: 999,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    maxWidth: 448,
    alignSelf: 'center',
    width: '100%',
  },
  titleSection: {
    marginBottom: 32,
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
  },
  form: {
    gap: 24,
  },
  inputContainer: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    paddingLeft: 44,
    fontSize: 16,
    flex: 1,
  },
  privacyNote: {
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
  },
  privacyText: {
    fontSize: 14,
  },
  errorContainer: {
    marginTop: -16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
  },
  buttonDisabled: {
    backgroundColor: '#d1d5db',
    opacity: 0.6,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    marginTop: 32,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '500',
  },
});


