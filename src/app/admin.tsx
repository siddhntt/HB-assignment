import React, { useEffect, useState } from 'react';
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
import { useAuth } from '../context/AuthContext';
import { fetchOrganizationUsers, type UserProfile } from '../services/userService';
import { colors, radii, spacing, typography } from '../theme/tokens';

const SANDBOX_DIRECTORY: UserProfile[] = [
  {
    id: 'demo-admin-hbplus-fit',
    email: 'admin@hbplus.fit',
    fullName: 'HB+ Admin',
    avatarUrl: null,
    role: 'admin',
    provider: 'google (sandbox)',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'demo-alex-morgan-hbplus-fit',
    email: 'alex.morgan@hbplus.fit',
    fullName: 'Alex Morgan',
    avatarUrl: null,
    role: 'user',
    provider: 'google (sandbox)',
    lastLoginAt: new Date(Date.now() - 1800 * 1000).toISOString(),
  },
];

function AdminContent() {
  const { user, isDemoSession } = useAuth();
  const [directory, setDirectory] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDirectory() {
      setLoading(true);
      try {
        if (isDemoSession) {
          if (active) {
            setDirectory(SANDBOX_DIRECTORY);
          }
          return;
        }
        const users = await fetchOrganizationUsers();
        if (active) {
          setDirectory(users.length > 0 ? users : user ? [user] : []);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadDirectory();

    return () => {
      active = false;
    };
  }, [isDemoSession, user]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View style={styles.headerInner}>
          <BrandLogo compact />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/dashboard')}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Ionicons name="arrow-back" size={16} color={colors.inkPrimary} />
            <Text style={styles.backBtnText}>Dashboard</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.container}>
          <View style={styles.titleBlock}>
            <View style={styles.adminPill}>
              <Ionicons name="shield-checkmark" size={14} color={colors.accentBlue} />
              <Text style={styles.adminPillText}>RBAC Protected Route - Admin Only</Text>
            </View>
            <Text style={styles.pageTitle}>Admin Security & User Directory</Text>
            <Text style={styles.pageSubtitle}>
              Verified @hbplus.fit accounts persisted in PostgreSQL with Row Level Security.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Domain Member Directory</Text>
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.brandPrimary} />
                <Text style={styles.loadingText}>Loading directory...</Text>
              </View>
            ) : (
              <View style={styles.list}>
                {directory.map((member, index) => (
                  <View
                    key={member.id}
                    style={[styles.memberRow, index < directory.length - 1 && styles.rowBorder]}
                  >
                    <View style={styles.memberInfo}>
                      <Text style={styles.memberName}>{member.fullName}</Text>
                      <Text style={styles.memberEmail}>{member.email}</Text>
                    </View>
                    <RoleBadge role={member.role} />
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function AdminScreen() {
  return (
    <ProtectedRoute requiredRole="admin">
      <AdminContent />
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
    maxWidth: 1000,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  backBtnText: {
    ...typography.caption,
    color: colors.inkPrimary,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: 1000,
    alignSelf: 'center',
    gap: spacing.xl,
  },
  titleBlock: {
    gap: spacing.xs,
  },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.accentBlueSoft,
    borderColor: '#BFDBFE',
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.full,
    marginBottom: spacing.xs,
  },
  adminPillText: {
    ...typography.micro,
    color: colors.accentBlue,
  },
  pageTitle: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  pageSubtitle: {
    ...typography.body,
    color: colors.inkSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  cardTitle: {
    ...typography.subtitle,
    color: colors.inkPrimary,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  loadingText: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  list: {
    gap: 0,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  memberInfo: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    ...typography.body,
    fontWeight: '600',
    color: colors.inkPrimary,
  },
  memberEmail: {
    ...typography.caption,
    color: colors.inkMuted,
  },
});
