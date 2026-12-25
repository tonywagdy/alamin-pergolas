export const AUTHORIZED_ADMIN_EMAIL = 'twagdy067@gmail.com';
export const ADMIN_ROLES = ['owner', 'admin'] as const;

export type AdminClaims = Record<string, unknown>;

export interface AuthUserLike {
  emailVerified?: boolean;
  email?: string | null;
  getIdTokenResult?: () => Promise<{ claims?: AdminClaims }>;
}

export function isAuthorizedAdmin(
  user: AuthUserLike | null | undefined,
  claims?: AdminClaims | null
): boolean {
  if (!user || user.emailVerified !== true) return false;
  if (claims?.admin === true) return true;
  if (typeof claims?.role === 'string' && (ADMIN_ROLES as readonly string[]).includes(claims.role)) {
    return true;
  }
  return user.email === AUTHORIZED_ADMIN_EMAIL;
}

export async function verifyAdminAccess(user: AuthUserLike | null | undefined): Promise<boolean> {
  if (!user || user.emailVerified !== true) return false;
  let claims: AdminClaims | null = null;
  if (typeof user.getIdTokenResult === 'function') {
    try {
      const token = await user.getIdTokenResult();
      claims = token?.claims ?? null;
    } catch {
      claims = null;
    }
  }
  return isAuthorizedAdmin(user, claims);
}
