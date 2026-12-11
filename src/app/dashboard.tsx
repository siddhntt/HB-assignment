import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { BrandLogo } from '../components/BrandLogo';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { RoleBadge } from '../components/RoleBadge';
import { env } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { colors, radii, spacing, typography } from '../theme/tokens';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'HB';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatExpiration(expiresAtMs: number | null): string {
  if (!expiresAtMs) {
    return 'Auto-refresh active';
  }
  const diffMinutes = Math.max(0, Math.round((expiresAtMs - Date.now()) / 60000));
  if (diffMinutes < 60) {
    return `${diffMinutes} min remaining`;
  }
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return `${hours}h ${mins}m remaining`;
}

function DashboardContent() {
  const { user, sessionExpiresAt, isDemoSession, isAuthenticating, signOut } = useAuth();
  const { width } = useWindowDimensions();
  const isWide = width >= 860;

  if (!user) {
    return null;
  }

  const isAdmin = user.role === 'admin';

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Navigation Bar */}
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <BrandLogo compact />

          <View style={styles.headerActions}>
            {isWide ? (
              <View style={styles.userPill}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials(user.fullName)}</Text>
                </View>
                <Text style={styles.userEmail} numberOfLines={1}>
                  {user.email}
                </Text>
                <RoleBadge role={user.role} />
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Logout"
              disabled={isAuthenticating}
              onPress={() => void signOut()}
              style={({ pressed }) => [
                styles.logoutButton,
                pressed && styles.pressed,
                isAuthenticating && styles.disabled,
              ]}
            >
              {isAuthenticating ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <>
                  <Ionicons name="log-out-outline" size={16} color={colors.error} />
                  <Text style={styles.logoutText}>Logout</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          {/* Welcome Hero Card */}
          <View style={styles.heroCard}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroIdentity}>
                <View style={styles.avatarLarge}>
                  <Text style={styles.avatarLargeText}>{getInitials(user.fullName)}</Text>
                </View>
                <View style={styles.heroTextBlock}>
                  <View style={styles.badgeRow}>
                    <RoleBadge role={user.role} />
                    <View style={styles.verifiedBadge}>
                      <Ionicons name="checkmark-circle" size={14} color={colors.brandPrimaryDark} />
                      <Text style={styles.verifiedText}>@{env.allowedDomain} Verified</Text>
                    </View>
                    {isDemoSession ? (
                      <View style={styles.sandboxBadge}>
                        <Text style={styles.sandboxBadgeText}>SANDBOX MODE</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.welcomeTitle}>Welcome, {user.fullName}</Text>
                  <Text style={styles.welcomeSubtitle}>
                    Signed in as {user.email} via {user.provider}
                  </Text>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/admin')}
                style={({ pressed }) => [
                  styles.adminCta,
                  !isAdmin && styles.adminCtaRestricted,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={isAdmin ? 'shield-checkmark-outline' : 'lock-closed-outline'}
                  size={16}
                  color={isAdmin ? colors.white : colors.inkSecondary}
                />
                <Text style={[styles.adminCtaText, !isAdmin && styles.adminCtaTextRestricted]}>
                  {isAdmin ? 'Open Admin Console' : 'Admin Console (Restricted)'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Metrics / Session Status Grid */}
          <View style={[styles.grid, isWide && styles.gridWide]}>
            <View style={[styles.metricCard, isWide && styles.metricCardWide]}>
              <View style={styles.metricHeader}>
                <Ionicons name="globe-outline" size={18} color={colors.brandPrimaryDark} />
                <Text style={styles.metricLabel}>Domain Verification</Text>
              </View>
              <Text style={styles.metricValue}>@{env.allowedDomain}</Text>
              <Text style={styles.metricCaption}>
                Strict exact-domain validation passed on login & session restore.
              </Text>
            </View>

            <View style={[styles.metricCard, isWide && styles.metricCardWide]}>
              <View style={styles.metricHeader}>
                <Ionicons name="person-circle-outline" size={18} color={colors.accentBlue} />
                <Text style={styles.metricLabel}>Role-Based Access</Text>
              </View>
              <Text style={styles.metricValue}>
                {isAdmin ? 'Administrator' : 'Standard Member'}
              </Text>
              <Text style={styles.metricCaption}>
                {isAdmin
                  ? 'Full access to Dashboard, User Directory, and Security Audit routes.'
                  : 'Standard workspace access. Admin-only routes are enforced by RBAC.'}
              </Text>
            </View>

            <View style={[styles.metricCard, isWide && styles.metricCardWide]}>
              <View style={styles.metricHeader}>
                <Ionicons name="key-outline" size={18} color={colors.inkPrimary} />
                <Text style={styles.metricLabel}>Session Token</Text>
              </View>
              <Text style={styles.metricValue}>{formatExpiration(sessionExpiresAt)}</Text>
              <Text style={styles.metricCaption}>
                Protected route guard active. Direct unauthenticated access redirects to /login.
              </Text>
            </View>
          </View>

          {/* Account & Access Details */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Authenticated Session Details</Text>
            <View style={styles.detailList}>
              <DetailRow label="User ID" value={user.id} />
              <DetailRow label="Corporate Email" value={user.email} />
              <DetailRow label="Assigned Role" value={user.role.toUpperCase()} />
              <DetailRow label="Auth Provider" value={user.provider} />
              <DetailRow
                label="Last Verified"
                value={new Date(user.lastLoginAt).toLocaleString()}
                isLast
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.detailRow, !isLast && styles.detailRowBorder]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue} selectable>
        {value}
      </Text>
    </View>
  );
}

export default function DashboardScreen() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerInner: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  userPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radii.full,
    maxWidth: 360,
  },
  avatar: {
    width: 26,
    height: 26,
    borderRadius: radii.full,
    backgroundColor: colors.inkPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.white,
  },
  userEmail: {
    ...typography.caption,
    color: colors.inkPrimary,
    flexShrink: 1,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.errorBorder,
    backgroundColor: colors.errorSoft,
  },
  logoutText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.6,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  container: {
    width: '100%',
    maxWidth: 1120,
    alignSelf: 'center',
    gap: spacing.xl,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  heroIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    flex: 1,
    minWidth: 260,
  },
  avatarLarge: {
    width: 58,
    height: 58,
    borderRadius: radii.full,
    backgroundColor: colors.inkPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.brandPrimary,
  },
  avatarLargeText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.brandPrimarySoft,
  },
  heroTextBlock: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: colors.brandPrimarySoft,
  },
  verifiedText: {
    ...typography.micro,
    color: colors.brandPrimaryDark,
  },
  sandboxBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.full,
    backgroundColor: colors.accentAmberSoft,
    borderWidth: 1,
    borderColor: colors.accentAmberBorder,
  },
  sandboxBadgeText: {
    ...typography.micro,
    color: colors.accentAmber,
  },
  welcomeTitle: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  welcomeSubtitle: {
    ...typography.body,
    color: colors.inkSecondary,
  },
  adminCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.inkPrimary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
  },
  adminCtaRestricted: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
  },
  adminCtaText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
  adminCtaTextRestricted: {
    color: colors.inkSecondary,
  },
  grid: {
    gap: spacing.lg,
  },
  gridWide: {
    flexDirection: 'row',
  },
  metricCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.sm,
  },
  metricCardWide: {
    flex: 1,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  metricLabel: {
    ...typography.caption,
    color: colors.inkMuted,
    fontWeight: '600',
  },
  metricValue: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  metricCaption: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  sectionTitle: {
    ...typography.subtitle,
    color: colors.inkPrimary,
  },
  detailList: {
    gap: 0,
  },
  detailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  detailRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.inkMuted,
    fontWeight: '600',
  },
  detailValue: {
    ...typography.caption,
    color: colors.inkPrimary,
    fontWeight: '600',
  },
});
