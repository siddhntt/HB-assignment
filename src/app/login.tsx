import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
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
    isSupabaseConfigured,
    isDemoAuthAvailable,
    signInWithGoogle,
    signInWithDemoEmail,
    clearError,
  } = useAuth();

  const { width } = useWindowDimensions();
  const isWideLayout = width >= 900;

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
          contentContainerStyle={[
            styles.scrollContent,
            isWideLayout && styles.scrollContentWide,
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.shell, isWideLayout && styles.shellWide]}>
            {/* Left / Top Context Panel */}
            <View style={[styles.infoPane, isWideLayout && styles.infoPaneWide]}>
              <BrandLogo />

              <View style={styles.heroCopy}>
                <View style={styles.domainPill}>
                  <Ionicons name="shield-checkmark" size={14} color={colors.brandPrimaryDark} />
                  <Text style={styles.domainPillText}>
                    Domain Policy: @{env.allowedDomain} only
                  </Text>
                </View>

                <Text style={styles.heroTitle}>
                  Secure Single Sign-On for the HB+ Fit Team
                </Text>
                <Text style={styles.heroSubtitle}>
                  Authenticate with your corporate Google Workspace account. Personal domains and
                  unverified emails are automatically blocked at both the client and database layers.
                </Text>
              </View>

              <View style={styles.policyList}>
                <PolicyItem
                  icon="logo-google"
                  title="Google OAuth 2.0 (PKCE)"
                  description="Cross-platform OAuth flow across Web, iOS, and Android."
                />
                <PolicyItem
                  icon="lock-closed-outline"
                  title="Strict Domain Enforcement"
                  description={`Only verified @${env.allowedDomain} accounts are granted session access.`}
                />
                <PolicyItem
                  icon="people-outline"
                  title="Role-Based Access Control"
                  description="Automatic Member & Admin permissions persisted in PostgreSQL."
                />
              </View>
            </View>

            {/* Right / Main Auth Card */}
            <View style={[styles.authCard, isWideLayout && styles.authCardWide]}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>Sign in to your workspace</Text>
                <Text style={styles.cardSubtitle}>
                  Use your official <Text style={styles.domainHighlight}>@{env.allowedDomain}</Text>{' '}
                  Google email address to continue.
                </Text>
              </View>

              {error ? (
                <StatusBanner
                  variant="error"
                  title="Authentication Blocked"
                  message={error}
                  onDismiss={clearError}
                />
              ) : null}

              {!isSupabaseConfigured ? (
                <StatusBanner
                  variant="info"
                  title="Live OAuth Configuration Pending"
                  message="Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env to enable live Google OAuth. Use the domain simulator below to verify access rules."
                />
              ) : null}

              <GoogleSignInButton
                onPress={signInWithGoogle}
                loading={isAuthenticating}
                disabled={isInitializing}
              />

              <View style={styles.securityNote}>
                <Ionicons name="key-outline" size={15} color={colors.inkMuted} />
                <Text style={styles.securityNoteText}>
                  Tokens are stored securely via encrypted native Keychain/Keystore on mobile and
                  scoped browser storage on web.
                </Text>
              </View>

              {isDemoAuthAvailable ? (
                <View style={styles.sandboxSection}>
                  <View style={styles.sandboxDivider}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>DOMAIN VALIDATION SANDBOX</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <Text style={styles.sandboxHint}>
                    Test the exact domain restriction and RBAC logic locally without external OAuth
                    keys:
                  </Text>

                  <View style={styles.quickPresets}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={isAuthenticating}
                      onPress={() => void signInWithDemoEmail('alex.morgan@hbplus.fit', 'Alex Morgan')}
                      style={({ pressed }) => [
                        styles.presetChip,
                        styles.presetAllowed,
                        pressed && styles.presetPressed,
                      ]}
                    >
                      <Ionicons name="checkmark-circle" size={15} color={colors.brandPrimaryDark} />
                      <Text style={styles.presetAllowedText}>alex.morgan@hbplus.fit (User)</Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      disabled={isAuthenticating}
                      onPress={() => void signInWithDemoEmail('admin@hbplus.fit', 'HB+ Admin')}
                      style={({ pressed }) => [
                        styles.presetChip,
                        styles.presetAdmin,
                        pressed && styles.presetPressed,
                      ]}
                    >
                      <Ionicons name="shield-half" size={15} color={colors.accentBlue} />
                      <Text style={styles.presetAdminText}>admin@hbplus.fit (Admin)</Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      disabled={isAuthenticating}
                      onPress={() => void signInWithDemoEmail('example@gmail.com', 'Personal User')}
                      style={({ pressed }) => [
                        styles.presetChip,
                        styles.presetBlocked,
                        pressed && styles.presetPressed,
                      ]}
                    >
                      <Ionicons name="close-circle" size={15} color={colors.error} />
                      <Text style={styles.presetBlockedText}>example@gmail.com (Blocked)</Text>
                    </Pressable>
                  </View>

                  <View style={styles.customRow}>
                    <TextInput
                      accessibilityLabel="Test email address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="email-address"
                      placeholder="Try any email (e.g. jane@hbplus.fit)"
                      placeholderTextColor={colors.inkMuted}
                      value={sandboxEmail}
                      onChangeText={setSandboxEmail}
                      onSubmitEditing={handleSandboxSubmit}
                      style={styles.input}
                    />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Test email login"
                      disabled={isAuthenticating || !sandboxEmail.trim()}
                      onPress={handleSandboxSubmit}
                      style={({ pressed }) => [
                        styles.testButton,
                        (!sandboxEmail.trim() || isAuthenticating) && styles.testButtonDisabled,
                        pressed && styles.presetPressed,
                      ]}
                    >
                      <Text style={styles.testButtonText}>Test</Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PolicyItem({
  icon,
  title,
  description,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}) {
  return (
    <View style={styles.policyItem}>
      <View style={styles.policyIcon}>
        <Ionicons name={icon} size={18} color={colors.brandPrimaryDark} />
      </View>
      <View style={styles.policyText}>
        <Text style={styles.policyTitle}>{title}</Text>
        <Text style={styles.policyDescription}>{description}</Text>
      </View>
    </View>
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
    justifyContent: 'center',
  },
  scrollContentWide: {
    padding: spacing.xxl,
  },
  shell: {
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    gap: spacing.xl,
  },
  shellWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xxxl,
  },
  infoPane: {
    gap: spacing.xl,
  },
  infoPaneWide: {
    flex: 1,
    maxWidth: 500,
  },
  heroCopy: {
    gap: spacing.md,
  },
  domainPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.brandPrimarySoft,
    borderColor: colors.brandPrimaryBorder,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  domainPillText: {
    ...typography.caption,
    color: colors.brandPrimaryDark,
    fontWeight: '700',
  },
  heroTitle: {
    ...typography.display,
    color: colors.inkPrimary,
  },
  heroSubtitle: {
    ...typography.body,
    color: colors.inkSecondary,
  },
  policyList: {
    gap: spacing.md,
  },
  policyItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  policyIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.brandPrimarySoft,
    borderWidth: 1,
    borderColor: colors.brandPrimaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  policyText: {
    flex: 1,
    gap: 2,
  },
  policyTitle: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.inkPrimary,
  },
  policyDescription: {
    ...typography.caption,
    color: colors.inkMuted,
  },
  authCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.lg,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  authCardWide: {
    width: 460,
    padding: spacing.xxl,
  },
  cardHeader: {
    gap: spacing.xs,
  },
  cardTitle: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  cardSubtitle: {
    ...typography.body,
    color: colors.inkSecondary,
  },
  domainHighlight: {
    fontWeight: '700',
    color: colors.brandPrimaryDark,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  securityNoteText: {
    ...typography.caption,
    color: colors.inkMuted,
    flex: 1,
  },
  sandboxSection: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  sandboxDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    ...typography.micro,
    color: colors.inkMuted,
  },
  sandboxHint: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  quickPresets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  presetAllowed: {
    backgroundColor: colors.brandPrimarySoft,
    borderColor: colors.brandPrimaryBorder,
  },
  presetAllowedText: {
    ...typography.caption,
    color: colors.brandPrimaryDark,
    fontWeight: '600',
  },
  presetAdmin: {
    backgroundColor: colors.accentBlueSoft,
    borderColor: '#BFDBFE',
  },
  presetAdminText: {
    ...typography.caption,
    color: colors.accentBlue,
    fontWeight: '600',
  },
  presetBlocked: {
    backgroundColor: colors.errorSoft,
    borderColor: colors.errorBorder,
  },
  presetBlockedText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '600',
  },
  presetPressed: {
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
    paddingVertical: 10,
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
  testButtonDisabled: {
    opacity: 0.45,
  },
  testButtonText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
});
