import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, spacing, typography } from '../theme/tokens';

type BannerVariant = 'error' | 'warning' | 'success' | 'info';

interface StatusBannerProps {
  variant: BannerVariant;
  title?: string;
  message: string;
  onDismiss?: () => void;
}

const VARIANT_STYLES: Record<
  BannerVariant,
  { bg: string; border: string; text: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  error: {
    bg: colors.errorSoft,
    border: colors.errorBorder,
    text: colors.error,
    icon: 'shield-outline',
  },
  warning: {
    bg: colors.accentAmberSoft,
    border: colors.accentAmberBorder,
    text: colors.accentAmber,
    icon: 'warning-outline',
  },
  success: {
    bg: colors.brandPrimarySoft,
    border: colors.brandPrimaryBorder,
    text: colors.brandPrimaryDark,
    icon: 'checkmark-circle-outline',
  },
  info: {
    bg: colors.accentBlueSoft,
    border: '#BFDBFE',
    text: colors.accentBlue,
    icon: 'information-circle-outline',
  },
};

export function StatusBanner({ variant, title, message, onDismiss }: StatusBannerProps) {
  const theme = VARIANT_STYLES[variant];

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        { backgroundColor: theme.bg, borderColor: theme.border },
      ]}
    >
      <Ionicons name={theme.icon} size={20} color={theme.text} style={styles.icon} />
      <View style={styles.body}>
        {title ? <Text style={[styles.title, { color: theme.text }]}>{title}</Text> : null}
        <Text style={[styles.message, { color: theme.text }]}>{message}</Text>
      </View>
      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
          onPress={onDismiss}
          hitSlop={8}
        >
          <Ionicons name="close" size={18} color={theme.text} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  icon: {
    marginTop: 2,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  title: {
    ...typography.caption,
    fontWeight: '700',
  },
  message: {
    ...typography.caption,
  },
});
