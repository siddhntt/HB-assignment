import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';
import * as Linking from 'expo-linking';
import { useAuth } from '../../context/AuthContext';
import { colors, spacing, typography } from '../../theme/tokens';

export default function AuthCallbackScreen() {
  const { user, handleOAuthCallbackUrl } = useAuth();
  const [handled, setHandled] = useState(false);

  useEffect(() => {
    let active = true;

    async function processCallback() {
      try {
        let callbackUrl = '';
        if (Platform.OS === 'web' && typeof window !== 'undefined') {
          callbackUrl = window.location.href;
        } else {
          callbackUrl = (await Linking.getInitialURL()) || '';
        }

        if (callbackUrl) {
          await handleOAuthCallbackUrl(callbackUrl);
        }
      } finally {
        if (active) {
          setHandled(true);
        }
      }
    }

    void processCallback();

    return () => {
      active = false;
    };
  }, [handleOAuthCallbackUrl]);

  if (user) {
    return <Redirect href="/dashboard" />;
  }

  if (handled) {
    return <Redirect href="/login" />;
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.brandPrimary} />
      <Text style={styles.title}>Completing Google Authentication...</Text>
      <Text style={styles.subtitle}>Verifying your corporate @hbplus.fit domain</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    ...typography.subtitle,
    color: colors.inkPrimary,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.caption,
    color: colors.inkSecondary,
    textAlign: 'center',
  },
});
