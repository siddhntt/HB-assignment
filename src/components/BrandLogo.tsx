import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '../theme/tokens';

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.mark, compact && styles.markCompact]}>
        <Text style={[styles.markText, compact && styles.markTextCompact]}>HB+</Text>
      </View>
      <View>
        <Text style={[styles.brandName, compact && styles.brandNameCompact]}>HB+ Fit</Text>
        {!compact && <Text style={styles.tagline}>Workforce Access Portal</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  mark: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.inkPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.brandPrimary,
  },
  markCompact: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
  },
  markText: {
    color: colors.brandPrimarySoft,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  markTextCompact: {
    fontSize: 13,
  },
  brandName: {
    ...typography.title,
    color: colors.inkPrimary,
  },
  brandNameCompact: {
    ...typography.subtitle,
  },
  tagline: {
    ...typography.caption,
    color: colors.inkMuted,
  },
});
