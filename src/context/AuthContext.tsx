import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { env } from '../config/env';
import { crossPlatformStorage } from '../lib/storage';
import { getSupabaseClient } from '../lib/supabase';
import { syncAndFetchUserProfile, type UserProfile } from '../services/userService';
import {
  DOMAIN_RESTRICTION_ERROR,
  resolveUserRole,
  validateCorporateEmail,
} from '../utils/domainValidation';

WebBrowser.maybeCompleteAuthSession();

const DEMO_SESSION_STORAGE_KEY = 'hbplus_demo_session_v1';

interface DemoSessionPayload {
  profile: UserProfile;
  expiresAt: number;
}

interface AuthContextValue {
  user: UserProfile | null;
  sessionExpiresAt: number | null;
  isInitializing: boolean;
  isAuthenticating: boolean;
  error: string | null;
  isSupabaseConfigured: boolean;
  isDemoAuthAvailable: boolean;
  isDemoSession: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithDemoEmail: (email: string, fullName?: string) => Promise<boolean>;
  handleOAuthCallbackUrl: (url: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function parseAuthParamsFromUrl(rawUrl: string): Record<string, string> {
  const params: Record<string, string> = {};
  if (!rawUrl) {
    return params;
  }

  try {
    const queryIndex = rawUrl.indexOf('?');
    const hashIndex = rawUrl.indexOf('#');

    const collectPairs = (segment: string) => {
      const searchParams = new URLSearchParams(segment);
      searchParams.forEach((value, key) => {
        params[key] = value;
      });
    };

    if (queryIndex !== -1) {
      const queryEnd = hashIndex > queryIndex ? hashIndex : rawUrl.length;
      collectPairs(rawUrl.slice(queryIndex + 1, queryEnd));
    }

    if (hashIndex !== -1) {
      collectPairs(rawUrl.slice(hashIndex + 1));
    }
  } catch {
    // Ignore malformed URL segments and return collected params
  }

  return params;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDemoSession, setIsDemoSession] = useState(false);

  const isDemoAuthAvailable = env.enableDemoAuth || !env.isSupabaseConfigured;

  const rejectUnauthorizedSession = useCallback(async (message = DOMAIN_RESTRICTION_ERROR) => {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Proceed clearing local state even if network signOut fails
      }
    }
    await crossPlatformStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
    setUser(null);
    setSessionExpiresAt(null);
    setIsDemoSession(false);
    setError(message);
  }, []);

  const applyValidatedSession = useCallback(
    async (session: Session | null): Promise<boolean> => {
      if (!session?.user) {
        setUser(null);
        setSessionExpiresAt(null);
        setIsDemoSession(false);
        return false;
      }

      const validation = validateCorporateEmail(session.user.email, env.allowedDomain);
      if (!validation.isValid) {
        await rejectUnauthorizedSession(validation.errorMessage || DOMAIN_RESTRICTION_ERROR);
        return false;
      }

      const profile = await syncAndFetchUserProfile(session.user);
      setUser(profile);
      setSessionExpiresAt(session.expires_at ? session.expires_at * 1000 : null);
      setIsDemoSession(false);
      setError(null);
      return true;
    },
    [rejectUnauthorizedSession]
  );

  useEffect(() => {
    let isMounted = true;
    const supabase = getSupabaseClient();

    async function initializeSession() {
      try {
        if (!supabase) {
          if (isDemoAuthAvailable) {
            const rawDemo = await crossPlatformStorage.getItem(DEMO_SESSION_STORAGE_KEY);
            if (rawDemo && isMounted) {
              const parsed = JSON.parse(rawDemo) as DemoSessionPayload;
              const validation = validateCorporateEmail(parsed?.profile?.email, env.allowedDomain);
              if (validation.isValid && parsed.expiresAt > Date.now()) {
                setUser(parsed.profile);
                setSessionExpiresAt(parsed.expiresAt);
                setIsDemoSession(true);
              } else {
                await crossPlatformStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
              }
            }
          }
          return;
        }

        const { data, error: sessionError } = await supabase.auth.getSession();
        if (!isMounted) {
          return;
        }

        if (sessionError) {
          setError(sessionError.message);
          return;
        }

        if (data.session) {
          await applyValidatedSession(data.session);
        }
      } catch {
        if (isMounted) {
          setError('Unable to restore your session. Please sign in again.');
        }
      } finally {
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    }

    initializeSession();

    if (!supabase) {
      return () => {
        isMounted = false;
      };
    }

    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isMounted) {
        return;
      }

      if (event === 'SIGNED_OUT') {
        setUser(null);
        setSessionExpiresAt(null);
        setIsDemoSession(false);
        return;
      }

      if (session) {
        void applyValidatedSession(session);
      }
    });

    return () => {
      isMounted = false;
      subscription.subscription.unsubscribe();
    };
  }, [applyValidatedSession, isDemoAuthAvailable]);

  const handleOAuthCallbackUrl = useCallback(
    async (url: string): Promise<boolean> => {
      const supabase = getSupabaseClient();
      if (!supabase) {
        setError('Supabase is not configured. Add your project credentials in .env.');
        return false;
      }

      setIsAuthenticating(true);
      setError(null);

      try {
        const params = parseAuthParamsFromUrl(url);

        if (params.error) {
          const description = params.error_description || params.error;
          const lowerDesc = description.toLowerCase();
          if (
            lowerDesc.includes('access restricted') ||
            lowerDesc.includes('domain') ||
            lowerDesc.includes('database error saving new user')
          ) {
            await rejectUnauthorizedSession(DOMAIN_RESTRICTION_ERROR);
          } else {
            setError(description);
          }
          return false;
        }

        if (params.code) {
          const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(
            params.code
          );
          if (exchangeError) {
            const lowerMsg = exchangeError.message.toLowerCase();
            if (
              lowerMsg.includes('access restricted') ||
              lowerMsg.includes('database error saving new user')
            ) {
              await rejectUnauthorizedSession(DOMAIN_RESTRICTION_ERROR);
            } else {
              setError(exchangeError.message);
            }
            return false;
          }
          return await applyValidatedSession(data.session);
        }

        if (params.access_token && params.refresh_token) {
          const { data, error: setSessionError } = await supabase.auth.setSession({
            access_token: params.access_token,
            refresh_token: params.refresh_token,
          });
          if (setSessionError) {
            setError(setSessionError.message);
            return false;
          }
          return await applyValidatedSession(data.session);
        }

        const { data: currentSession } = await supabase.auth.getSession();
        if (currentSession.session) {
          return await applyValidatedSession(currentSession.session);
        }

        setError('Google authentication did not return a valid session.');
        return false;
      } catch {
        setError('Failed to complete Google authentication. Please try again.');
        return false;
      } finally {
        setIsAuthenticating(false);
      }
    },
    [applyValidatedSession, rejectUnauthorizedSession]
  );

  const signInWithGoogle = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setError(
        'Google OAuth requires Supabase credentials in .env (EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY). Use the Sandbox Tester below or configure .env.'
      );
      return;
    }

    setIsAuthenticating(true);
    setError(null);

    try {
      const redirectTo =
        Platform.OS === 'web' && typeof window !== 'undefined'
          ? `${window.location.origin}/auth/callback`
          : makeRedirectUri({
              scheme: 'hbplusportal',
              path: 'auth/callback',
            });

      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: Platform.OS !== 'web',
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (oauthError) {
        setError(oauthError.message);
        setIsAuthenticating(false);
        return;
      }

      if (Platform.OS !== 'web') {
        if (!data?.url) {
          setError('Unable to initiate Google sign-in flow.');
          setIsAuthenticating(false);
          return;
        }

        const authResult = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
        if (authResult.type === 'success' && authResult.url) {
          await handleOAuthCallbackUrl(authResult.url);
        } else {
          setIsAuthenticating(false);
        }
      }
      // On web, browser redirects away to Google and returns to /auth/callback
    } catch {
      setError('Unable to connect to Google OAuth. Please try again.');
      setIsAuthenticating(false);
    }
  }, [handleOAuthCallbackUrl]);

  const signInWithDemoEmail = useCallback(
    async (email: string, fullName?: string): Promise<boolean> => {
      if (!isDemoAuthAvailable) {
        setError('Sandbox authentication is disabled in this environment.');
        return false;
      }

      setIsAuthenticating(true);
      setError(null);

      try {
        // Brief realistic delay so loading state is clearly observable
        await new Promise((resolve) => setTimeout(resolve, 450));

        const validation = validateCorporateEmail(email, env.allowedDomain);
        if (!validation.isValid) {
          await rejectUnauthorizedSession(validation.errorMessage || DOMAIN_RESTRICTION_ERROR);
          return false;
        }

        const normalizedEmail = validation.normalizedEmail;
        const resolvedName =
          fullName?.trim() ||
          normalizedEmail
            .split('@')[0]
            .replace(/[._-]/g, ' ')
            .replace(/\b\w/g, (char) => char.toUpperCase());

        const profile: UserProfile = {
          id: `demo-${normalizedEmail.replace(/[^a-z0-9]/g, '-')}`,
          email: normalizedEmail,
          fullName: resolvedName,
          avatarUrl: null,
          role: resolveUserRole(normalizedEmail, env.adminEmails),
          provider: 'google (sandbox)',
          lastLoginAt: new Date().toISOString(),
        };

        const expiresAt = Date.now() + 60 * 60 * 1000;
        const payload: DemoSessionPayload = { profile, expiresAt };
        await crossPlatformStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(payload));

        setUser(profile);
        setSessionExpiresAt(expiresAt);
        setIsDemoSession(true);
        return true;
      } finally {
        setIsAuthenticating(false);
      }
    },
    [isDemoAuthAvailable, rejectUnauthorizedSession]
  );

  const signOut = useCallback(async () => {
    setIsAuthenticating(true);
    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      await crossPlatformStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
      setUser(null);
      setSessionExpiresAt(null);
      setIsDemoSession(false);
      setError(null);
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      sessionExpiresAt,
      isInitializing,
      isAuthenticating,
      error,
      isSupabaseConfigured: env.isSupabaseConfigured,
      isDemoAuthAvailable,
      isDemoSession,
      signInWithGoogle,
      signInWithDemoEmail,
      handleOAuthCallbackUrl,
      signOut,
      clearError,
    }),
    [
      user,
      sessionExpiresAt,
      isInitializing,
      isAuthenticating,
      error,
      isDemoAuthAvailable,
      isDemoSession,
      signInWithGoogle,
      signInWithDemoEmail,
      handleOAuthCallbackUrl,
      signOut,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
