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
            <Text style={styles.pageTitle}>Admin Console</Text>
            <Text style={styles.pageSubtitle}>Verified @hbplus.fit directory</Text>
          </View>

          <View style={styles.card}>
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.brandPrimary} />
                <Text style={styles.loadingText}>Loading users...</Text>
              </View>
            ) : (
              <View>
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
    maxWidth: 680,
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
    paddingTop: spacing.xxl,
  },
  container: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
    gap: spacing.lg,
  },
  titleBlock: {
    gap: 2,
  },
  pageTitle: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.inkSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  loadingText: {
    ...typography.caption,
    color: colors.inkSecondary,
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
