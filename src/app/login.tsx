import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Redirect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '../components/BrandLogo';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { StatusBanner } from '../components/StatusBanner';
import { env } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { colors, radii, spacing, typography } from '../theme/tokens';

export default function LoginScreen() {
  const {
    user,
    isInitializing,
    isAuthenticating,
    error,
    isDemoAuthAvailable,
    signInWithGoogle,
    signInWithDemoEmail,
    clearError,
  } = useAuth();

  const [sandboxEmail, setSandboxEmail] = useState('');

  if (!isInitializing && user) {
    return <Redirect href="/dashboard" />;
  }

  const handleSandboxSubmit = () => {
    if (!sandboxEmail.trim()) {
      return;
    }
    void signInWithDemoEmail(sandboxEmail);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <View style={styles.brandRow}>
              <BrandLogo compact />
            </View>

            <View style={styles.header}>
              <Text style={styles.title}>Sign in</Text>
              <Text style={styles.subtitle}>
                Continue with your official{' '}
                <Text style={styles.domainText}>@{env.allowedDomain}</Text> Google account.
              </Text>
            </View>

            {error ? (
              <StatusBanner
                variant="error"
                message={error}
                onDismiss={clearError}
              />
            ) : null}

            <GoogleSignInButton
              onPress={signInWithGoogle}
              loading={isAuthenticating}
              disabled={isInitializing}
            />

            <View style={styles.footerRow}>
              <Ionicons name="lock-closed-outline" size={13} color={colors.inkMuted} />
              <Text style={styles.footerText}>
                Restricted to @{env.allowedDomain} workspace accounts
              </Text>
            </View>

            {isDemoAuthAvailable ? (
              <View style={styles.sandboxSection}>
                <View style={styles.divider} />
                <Text style={styles.sandboxLabel}>Local Sandbox</Text>

                <View style={styles.presetRow}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={isAuthenticating}
                    onPress={() => void signInWithDemoEmail('alex.morgan@hbplus.fit', 'Alex Morgan')}
                    style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                  >
                    <Text style={styles.chipText}>alex@hbplus.fit</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    disabled={isAuthenticating}
                    onPress={() => void signInWithDemoEmail('admin@hbplus.fit', 'HB+ Admin')}
                    style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
                  >
                    <Text style={styles.chipText}>admin@hbplus.fit</Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    disabled={isAuthenticating}
                    onPress={() => void signInWithDemoEmail('example@gmail.com', 'Personal User')}
                    style={({ pressed }) => [styles.chipError, pressed && styles.pressed]}
                  >
                    <Text style={styles.chipErrorText}>example@gmail.com</Text>
                  </Pressable>
                </View>

                <View style={styles.customRow}>
                  <TextInput
                    accessibilityLabel="Test email address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    placeholder="Test email (e.g. user@hbplus.fit)"
                    placeholderTextColor={colors.inkMuted}
                    value={sandboxEmail}
                    onChangeText={setSandboxEmail}
                    onSubmitEditing={handleSandboxSubmit}
                    style={styles.input}
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={isAuthenticating || !sandboxEmail.trim()}
                    onPress={handleSandboxSubmit}
                    style={({ pressed }) => [
                      styles.testButton,
                      (!sandboxEmail.trim() || isAuthenticating) && styles.disabled,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.testButtonText}>Test</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    gap: spacing.lg,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  brandRow: {
    marginBottom: spacing.xs,
  },
  header: {
    gap: 6,
  },
  title: {
    ...typography.display,
    fontSize: 24,
    lineHeight: 30,
    color: colors.inkPrimary,
  },
  subtitle: {
    ...typography.body,
    color: colors.inkSecondary,
  },
  domainText: {
    fontWeight: '700',
    color: colors.brandPrimaryDark,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerText: {
    ...typography.caption,
    color: colors.inkMuted,
  },
  sandboxSection: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
  },
  sandboxLabel: {
    ...typography.micro,
    color: colors.inkMuted,
    textTransform: 'uppercase',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  chipText: {
    ...typography.caption,
    color: colors.inkPrimary,
  },
  chipError: {
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    borderRadius: radii.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  chipErrorText: {
    ...typography.caption,
    color: colors.error,
  },
  pressed: {
    opacity: 0.8,
  },
  customRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    ...typography.caption,
    color: colors.inkPrimary,
  },
  testButton: {
    backgroundColor: colors.inkPrimary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.45,
  },
  testButtonText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
});
