import type { User } from '@supabase/supabase-js';
import { env } from '../config/env';
import { getSupabaseClient } from '../lib/supabase';
import { resolveUserRole, type UserRole } from '../utils/domainValidation';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  provider: string;
  lastLoginAt: string;
}

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  provider: string | null;
  last_login_at: string | null;
}

function buildFallbackProfile(user: User, email: string): UserProfile {
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    email.split('@')[0];

  const avatarUrl = (user.user_metadata?.avatar_url as string | undefined) || null;

  return {
    id: user.id,
    email,
    fullName,
    avatarUrl,
    role: resolveUserRole(email, env.adminEmails),
    provider: (user.app_metadata?.provider as string | undefined) || 'google',
    lastLoginAt: new Date().toISOString(),
  };
}

/**
 * Fetches or initializes the authenticated user's profile in Supabase `profiles`
 * and resolves their RBAC role. Falls back cleanly if the table hasn't been migrated yet.
 */
export async function syncAndFetchUserProfile(user: User): Promise<UserProfile> {
  const email = (user.email || '').trim().toLowerCase();
  const fallback = buildFallbackProfile(user, email);
  const supabase = getSupabaseClient();

  if (!supabase) {
    return fallback;
  }

  try {
    const { data: existing, error: selectError } = await supabase
      .from('profiles')
      .select('id, email, full_name, avatar_url, role, provider, last_login_at')
      .eq('id', user.id)
      .maybeSingle<ProfileRow>();

    if (selectError) {
      return fallback;
    }

    const nowIso = new Date().toISOString();

    if (existing) {
      await supabase
        .from('profiles')
        .update({
          full_name: fallback.fullName,
          avatar_url: fallback.avatarUrl,
          last_login_at: nowIso,
        })
        .eq('id', user.id);

      return {
        id: existing.id,
        email: existing.email,
        fullName: existing.full_name || fallback.fullName,
        avatarUrl: existing.avatar_url || fallback.avatarUrl,
        role: resolveUserRole(email, env.adminEmails, existing.role),
        provider: existing.provider || fallback.provider,
        lastLoginAt: nowIso,
      };
    }

    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        email,
        full_name: fallback.fullName,
        avatar_url: fallback.avatarUrl,
        role: fallback.role,
        provider: fallback.provider,
        last_login_at: nowIso,
      })
      .select('id, email, full_name, avatar_url, role, provider, last_login_at')
      .single<ProfileRow>();

    if (insertError || !inserted) {
      return fallback;
    }

    return {
      id: inserted.id,
      email: inserted.email,
      fullName: inserted.full_name || fallback.fullName,
      avatarUrl: inserted.avatar_url || fallback.avatarUrl,
      role: resolveUserRole(email, env.adminEmails, inserted.role),
      provider: inserted.provider || fallback.provider,
      lastLoginAt: inserted.last_login_at || nowIso,
    };
  } catch {
    return fallback;
  }
}

/**
 * Fetches all domain user profiles for the Admin Console (RLS permits admins only).
 */
export async function fetchOrganizationUsers(): Promise<UserProfile[]> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return [];
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, role, provider, last_login_at')
    .order('last_login_at', { ascending: false })
    .returns<ProfileRow[]>();

  if (error || !data) {
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    email: row.email,
    fullName: row.full_name || row.email.split('@')[0],
    avatarUrl: row.avatar_url,
    role: resolveUserRole(row.email, env.adminEmails, row.role),
    provider: row.provider || 'google',
    lastLoginAt: row.last_login_at || new Date().toISOString(),
  }));
}
