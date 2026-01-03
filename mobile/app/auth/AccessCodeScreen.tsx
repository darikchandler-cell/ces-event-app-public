import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList } from '../../types/navigation';
import { authService } from '../../services/auth';
import { useTheme } from '../../contexts/ThemeContext';
import { useColorScheme } from 'react-native';

type NavigationProp = StackNavigationProp<AuthStackParamList>;

export default function AccessCodeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const { theme } = useTheme();
  const systemColorScheme = useColorScheme();
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async () => {
    if (!code.trim()) {
      setError('Please enter an access code');
      return;
    }

    if (code.length < 6) {
      setError('Access code must be at least 6 characters');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const isValid = await authService.verifyCode(code.toUpperCase());
      if (isValid) {
        navigation.navigate('EmailRegistration', { accessCode: code.toUpperCase() });
      } else {
        setError('Invalid access code');
      }
    } catch (error: any) {
      const errorMessage = error?.message || 'Unable to verify code. Please try again.';
      setError(errorMessage);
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
            <Text style={[styles.title, dynamicStyles.title]}>Enter Access Code</Text>
            <Text style={[styles.subtitle, dynamicStyles.subtitle]}>
              Please enter your CES event access code to continue
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Text style={[styles.label, dynamicStyles.label]}>Access Code</Text>
              <TextInput
                style={[styles.input, dynamicStyles.input, error && styles.inputError]}
                value={code}
                onChangeText={(text) => {
                  setCode(text.toUpperCase());
                  setError('');
                }}
                placeholder=""
                placeholderTextColor={isDark ? '#6b7280' : '#9ca3af'}
                autoCapitalize="characters"
                maxLength={8}
                editable={!isLoading}
                textAlign="center"
              />
              <Text style={[styles.helperText, dynamicStyles.helperText]}>
                Enter the 6-8 character code provided with your registration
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
                (!code.trim() || code.length < 6 || isLoading) && styles.buttonDisabled
              ]}
              onPress={handleContinue}
              disabled={!code.trim() || code.length < 6 || isLoading}
              activeOpacity={0.8}
            >
              {isLoading ? (
                <>
                  <ActivityIndicator color="white" size="small" />
                  <Text style={styles.buttonText}>Validating...</Text>
                </>
              ) : (
                <Text style={styles.buttonText}>Continue</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, dynamicStyles.footerText]}>
              Don't have an access code?{' '}
            </Text>
            <TouchableOpacity>
              <Text style={styles.footerLink}>Contact Support</Text>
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
    helperText: {
      color: isDark ? '#6b7280' : '#6b7280',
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
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 1px 2px rgba(0, 0, 0, 0.05)',
    } : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 2,
    }),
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
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 20,
    letterSpacing: 2,
    fontWeight: '600',
  },
  inputError: {
    borderColor: '#ef4444',
  },
  helperText: {
    fontSize: 12,
    marginTop: 8,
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

