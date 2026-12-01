import type { UserAccount, UserRole } from '../types/sportbridge';

export const PENDING_ROLE_STORAGE_KEY = 'sportbridge_pending_role';

const VALID_NON_ADMIN_ROLES: ReadonlyArray<UserRole> = [
  'athlete',
  'coach',
  'academy',
  'facility_owner',
];

export function sanitizeRequestedRole(role: UserRole | string | null | undefined): UserRole {
  if (role && (VALID_NON_ADMIN_ROLES as ReadonlyArray<string>).includes(role)) {
    return role as UserRole;
  }
  return 'athlete';
}

export function readStoredPendingRole(): UserRole {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return 'athlete';
    const stored = window.sessionStorage.getItem(PENDING_ROLE_STORAGE_KEY);
    return sanitizeRequestedRole(stored);
  } catch {
    return 'athlete';
  }
}

export function writeStoredPendingRole(role: UserRole): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    window.sessionStorage.setItem(PENDING_ROLE_STORAGE_KEY, role);
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

/**
 * Serializes concurrent async operations per key (e.g., per Firebase UID) so that
 * simultaneous auth triggers (onAuthStateChanged + loginWithGoogle/loginWithEmail)
 * execute sequentially rather than racing on first-time Firestore user creation.
 */
export class PerKeyTaskQueue {
  private readonly queues = new Map<string, Promise<unknown>>();

  enqueue<T>(key: string, task: () => Promise<T>): Promise<T> {
    const previous = this.queues.get(key) ?? Promise.resolve();
    const run = previous.catch(() => undefined).then(task);
    this.queues.set(key, run);

    run.finally(() => {
      if (this.queues.get(key) === run) {
        this.queues.delete(key);
      }
    });

    return run;
  }
}

export function formatRoleLabel(role: UserRole | string | undefined): string {
  switch (role) {
    case 'coach':
      return 'Independent Coach';
    case 'academy':
      return 'Sports Academy';
    case 'facility_owner':
      return 'Facility Owner';
    case 'admin':
      return 'Administrator';
    case 'athlete':
    default:
      return 'Athlete';
  }
}

export function isUserAccountSuspended(
  account: Pick<UserAccount, 'accountStatus'> | null | undefined,
  isAdmin: boolean
): boolean {
  if (isAdmin) return false;
  return account?.accountStatus === 'suspended';
}

export interface FormattedAuthError {
  message: string;
  showEmailProviderGuide: boolean;
}

export function formatFirebaseAuthError(
  err: unknown,
  currentHostname?: string
): FormattedAuthError {
  const raw = err instanceof Error ? err.message : String(err ?? 'Authentication failed.');
  const host =
    currentHostname ??
    (typeof window !== 'undefined' && window.location?.hostname
      ? window.location.hostname
      : 'this domain');

  // Parse structured FirestoreErrorInfo JSON thrown by handleFirestoreError
  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.toLowerCase().includes('missing or insufficient permissions')) {
          return {
            message:
              'Could not verify or create your account profile due to database permissions or a suspended account status. Please sign out and try again, or contact SportBridge AI support.',
            showEmailProviderGuide: false,
          };
        }
        return {
          message: parsed.error,
          showEmailProviderGuide: false,
        };
      }
    } catch {
      // Fall through to Firebase Auth code matching
    }
  }

  if (raw.includes('auth/operation-not-allowed')) {
    return {
      message:
        'Email/Password sign-in is not yet enabled in the Firebase Console for this project. Use Google Sign-In below immediately, or enable Email/Password under Firebase Console -> Authentication -> Sign-in method.',
      showEmailProviderGuide: true,
    };
  }

  if (raw.includes('auth/unauthorized-domain')) {
    return {
      message: `Domain "${host}" is not authorised for Firebase Google Sign-In. Add "${host}" under Firebase Console -> Authentication -> Settings -> Authorized domains, then refresh and retry.`,
      showEmailProviderGuide: false,
    };
  }

  if (
    raw.includes('auth/invalid-credential') ||
    raw.includes('auth/wrong-password') ||
    raw.includes('auth/user-not-found')
  ) {
    return {
      message:
        'Incorrect email or password, or no matching email/password account exists. Check your credentials, use Reset Password, or sign in with Google.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/invalid-email')) {
    return {
      message: 'Please enter a valid email address.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/email-already-in-use')) {
    return {
      message:
        'An account with this email already exists. Switch to Login, reset your password, or continue with Google.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/account-exists-with-different-credential')) {
    return {
      message:
        'An account already exists with this email using a different sign-in method. Sign in with your original method first.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/weak-password')) {
    return {
      message: 'Password must be at least 6 characters long.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/popup-closed-by-user') || raw.includes('auth/cancelled-popup-request')) {
    return {
      message: 'Google Sign-In window was closed before completing authentication. Please try again.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/popup-blocked')) {
    return {
      message:
        'Sign-in popup was blocked by your browser. Please allow popups for this site in your browser bar and try again.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/too-many-requests')) {
    return {
      message:
        'Too many authentication requests in a short time. Please wait a few minutes or reset your password before trying again.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/network-request-failed')) {
    return {
      message:
        'Network error while reaching authentication servers. Please check your connection and try again.',
      showEmailProviderGuide: false,
    };
  }

  if (raw.includes('auth/user-disabled')) {
    return {
      message:
        'This account has been disabled in Firebase Authentication. Contact SportBridge AI support for assistance.',
      showEmailProviderGuide: false,
    };
  }

  return {
    message: raw,
    showEmailProviderGuide: false,
  };
}
