import React, { type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { colors, radii, spacing, typography } from '../theme/tokens';
import { hasRequiredRole, type UserRole } from '../utils/domainValidation';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRole?: UserRole;
}

/**
 * Route guard component enforcing authentication and optional RBAC roles.
 * Prevents direct URL navigation to protected views when unauthenticated.
 */
export function ProtectedRoute({ children, requiredRole }: ProtectedRouteProps) {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.brandPrimary} />
        <Text style={styles.loadingText}>Verifying secure session...</Text>
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  if (!hasRequiredRole(user.role, requiredRole)) {
    return (
      <View style={styles.centered}>
        <View style={styles.forbiddenCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="lock-closed-outline" size={28} color={colors.error} />
          </View>
          <Text style={styles.forbiddenTitle}>Admin Access Required</Text>
          <Text style={styles.forbiddenBody}>
            Your account ({user.email}) is authenticated with the standard{' '}
            <Text style={styles.bold}>{user.role}</Text> role. Only{' '}
            <Text style={styles.bold}>admin</Text> accounts may access this route.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/dashboard')}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          >
            <Text style={styles.backButtonText}>Return to Dashboard</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
    color: colors.inkSecondary,
  },
  forbiddenCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    backgroundColor: colors.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  forbiddenTitle: {
    ...typography.title,
    color: colors.inkPrimary,
    textAlign: 'center',
  },
  forbiddenBody: {
    ...typography.body,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
  bold: {
    fontWeight: '700',
    color: colors.inkPrimary,
  },
  backButton: {
    marginTop: spacing.sm,
    backgroundColor: colors.inkPrimary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radii.md,
  },
  backButtonPressed: {
    opacity: 0.9,
  },
  backButtonText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: '700',
  },
});
