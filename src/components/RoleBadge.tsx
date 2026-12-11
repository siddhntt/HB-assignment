import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../theme/tokens';
import type { UserRole } from '../utils/domainValidation';

interface RoleBadgeProps {
  role: UserRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  const isAdmin = role === 'admin';

  return (
    <View style={[styles.badge, isAdmin ? styles.adminBadge : styles.userBadge]}>
      <View style={[styles.dot, isAdmin ? styles.adminDot : styles.userDot]} />
      <Text style={[styles.text, isAdmin ? styles.adminText : styles.userText]}>
        {isAdmin ? 'ADMIN' : 'MEMBER'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  adminBadge: {
    backgroundColor: colors.accentBlueSoft,
    borderColor: '#BFDBFE',
  },
  userBadge: {
    backgroundColor: colors.brandPrimarySoft,
    borderColor: colors.brandPrimaryBorder,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: radii.full,
  },
  adminDot: {
    backgroundColor: colors.accentBlue,
  },
  userDot: {
    backgroundColor: colors.brandPrimary,
  },
  text: {
    ...typography.micro,
  },
  adminText: {
    color: colors.accentBlue,
  },
  userText: {
    color: colors.brandPrimaryDark,
  },
});
