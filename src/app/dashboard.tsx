import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
    return 'Active';
  }
  const diffMinutes = Math.max(0, Math.round((expiresAtMs - Date.now()) / 60000));
  if (diffMinutes < 60) {
    return `${diffMinutes}m remaining`;
  }
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return `${hours}h ${mins}m remaining`;
}

function DashboardContent() {
  const { user, sessionExpiresAt, isAuthenticating, signOut } = useAuth();

  if (!user) {
    return null;
  }

  const isAdmin = user.role === 'admin';

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <BrandLogo compact />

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

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          {/* User Identity Card */}
          <View style={styles.card}>
            <View style={styles.profileRow}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{getInitials(user.fullName)}</Text>
              </View>

              <View style={styles.profileMeta}>
                <View style={styles.badgeRow}>
                  <RoleBadge role={user.role} />
                  <Text style={styles.domainTag}>@{env.allowedDomain}</Text>
                </View>
                <Text style={styles.name}>{user.fullName}</Text>
                <Text style={styles.email}>{user.email}</Text>
              </View>
            </View>
          </View>

          {/* Compact Session Info Card */}
          <View style={styles.card}>
            <DetailRow label="Access Role" value={isAdmin ? 'Admin' : 'Member'} />
            <DetailRow label="Provider" value={user.provider} />
            <DetailRow label="Session" value={formatExpiration(sessionExpiresAt)} isLast />
          </View>

          {/* Role-Based Route Action */}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/admin')}
            style={({ pressed }) => [
              styles.actionButton,
              !isAdmin && styles.actionButtonMuted,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.actionLeft}>
              <Ionicons
                name={isAdmin ? 'shield-checkmark-outline' : 'lock-closed-outline'}
                size={18}
                color={isAdmin ? colors.white : colors.inkSecondary}
              />
              <Text style={[styles.actionText, !isAdmin && styles.actionTextMuted]}>
                {isAdmin ? 'Open Admin Console' : 'Admin Console (Restricted)'}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={isAdmin ? colors.white : colors.inkMuted}
            />
          </Pressable>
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
      <Text style={styles.detailValue}>{value}</Text>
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
    maxWidth: 680,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    paddingTop: spacing.xxl,
  },
  container: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    backgroundColor: colors.inkPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.brandPrimary,
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.brandPrimarySoft,
  },
  profileMeta: {
    flex: 1,
    gap: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  domainTag: {
    ...typography.caption,
    color: colors.brandPrimaryDark,
    fontWeight: '600',
  },
  name: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  email: {
    ...typography.body,
    color: colors.inkSecondary,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.inkPrimary,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  actionButtonMuted: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  actionText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
  actionTextMuted: {
    color: colors.inkSecondary,
  },
});
