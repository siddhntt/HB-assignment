import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { colors, spacing, typography } from '../theme/tokens';

export default function IndexRoute() {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color={colors.brandPrimary} />
        <Text style={styles.text}>Checking session...</Text>
      </View>
    );
  }

  return <Redirect href={user ? '/dashboard' : '/login'} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  text: {
    ...typography.body,
    color: colors.inkSecondary,
  },
});
