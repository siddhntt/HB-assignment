export type UserRole = 'admin' | 'user';

export const DOMAIN_RESTRICTION_ERROR =
  'Access restricted. Please login using your official domain email.';

export interface DomainValidationResult {
  isValid: boolean;
  normalizedEmail: string;
  domain: string | null;
  errorMessage: string | null;
}

/**
 * Validates that an email address is syntactically valid and belongs
 * exclusively to the allowed corporate domain (exact domain match).
 */
export function validateCorporateEmail(
  email: string | null | undefined,
  allowedDomain = 'hbplus.fit'
): DomainValidationResult {
  const normalizedAllowedDomain = allowedDomain.trim().toLowerCase().replace(/^@/, '');

  if (!email || typeof email !== 'string') {
    return {
      isValid: false,
      normalizedEmail: '',
      domain: null,
      errorMessage: DOMAIN_RESTRICTION_ERROR,
    };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const parts = normalizedEmail.split('@');

  // Must contain exactly one '@' with non-empty local and domain segments
  if (parts.length !== 2 || !parts[0] || !parts[1] || /\s/.test(normalizedEmail)) {
    return {
      isValid: false,
      normalizedEmail,
      domain: null,
      errorMessage: DOMAIN_RESTRICTION_ERROR,
    };
  }

  const [, domain] = parts;

  if (domain !== normalizedAllowedDomain) {
    return {
      isValid: false,
      normalizedEmail,
      domain,
      errorMessage: DOMAIN_RESTRICTION_ERROR,
    };
  }

  return {
    isValid: true,
    normalizedEmail,
    domain,
    errorMessage: null,
  };
}

/**
 * Resolves a user's RBAC role using their persisted database role first,
 * falling back to configured bootstrap admin emails.
 */
export function resolveUserRole(
  email: string,
  adminEmails: readonly string[] = ['admin@hbplus.fit'],
  persistedRole?: UserRole | null
): UserRole {
  if (persistedRole === 'admin' || persistedRole === 'user') {
    return persistedRole;
  }

  const normalizedEmail = email.trim().toLowerCase();
  return adminEmails.includes(normalizedEmail) ? 'admin' : 'user';
}

export function hasRequiredRole(
  userRole: UserRole | null | undefined,
  requiredRole?: UserRole
): boolean {
  if (!requiredRole) {
    return true;
  }

  if (!userRole) {
    return false;
  }

  if (requiredRole === 'admin') {
    return userRole === 'admin';
  }

  return userRole === 'user' || userRole === 'admin';
}
