import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  checkIsAdminRecord,
  createOrEnsureUserAccount,
  getAthleteProfile,
  getUserAccount,
  updateUserStatusAdmin,
} from '../services/firestoreService';
import type { AthleteProfile, UserAccount, UserRole } from '../types/sportbridge';
import {
  formatFirebaseAuthError,
  isUserAccountSuspended,
  PerKeyTaskQueue,
  readStoredPendingRole,
  sanitizeRequestedRole,
  writeStoredPendingRole,
} from '../utils/authHelpers';

export const BOOTSTRAP_ADMIN_EMAIL = 'anshikatrivedi22@gmail.com';

export interface AuthSyncResult {
  isAdmin: boolean;
  isEmailVerified: boolean;
  role: UserRole;
  accountStatus: 'active' | 'suspended';
  email: string;
}

interface AuthContextValue {
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  athleteProfile: AthleteProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isSuspended: boolean;
  isEmailVerified: boolean;
  authSyncError: string | null;
  pendingRole: UserRole;
  setPendingRole: (role: UserRole) => void;
  loginWithGoogle: (role?: UserRole) => Promise<AuthSyncResult>;
  registerWithEmail: (params: {
    email: string;
    password: string;
    displayName: string;
    role: UserRole;
  }) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<AuthSyncResult>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationState: () => Promise<AuthSyncResult | null>;
  refreshUserProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialRole = readStoredPendingRole();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [athleteProfile, setAthleteProfile] = useState<AthleteProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authSyncError, setAuthSyncError] = useState<string | null>(null);
  const [pendingRole, setPendingRoleState] = useState<UserRole>(initialRole);

  // Refs prevent stale closures inside onAuthStateChanged and serialize per-UID sync calls.
  const pendingRoleRef = useRef<UserRole>(initialRole);
  const syncQueueRef = useRef<PerKeyTaskQueue>(new PerKeyTaskQueue());

  const setPendingRole = useCallback((role: UserRole) => {
    const safeRole = sanitizeRequestedRole(role);
    pendingRoleRef.current = safeRole;
    writeStoredPendingRole(safeRole);
    setPendingRoleState(safeRole);
  }, []);

  const syncUserRecord = useCallback(
    (user: User, roleHint: UserRole): Promise<AuthSyncResult> => {
      return syncQueueRef.current.enqueue(user.uid, async () => {
        setAuthSyncError(null);
        const normalizedEmail = (user.email || '').trim().toLowerCase();
        const isBootstrapAdmin =
          Boolean(user.emailVerified) &&
          normalizedEmail === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

        if (!user.emailVerified) {
          setUserAccount(null);
          setAthleteProfile(null);
          setIsAdmin(false);
          return {
            isAdmin: false,
            isEmailVerified: false,
            role: sanitizeRequestedRole(roleHint),
            accountStatus: 'active',
            email: user.email || '',
          };
        }

        const adminRecord = isBootstrapAdmin || (await checkIsAdminRecord(user.uid));
        setIsAdmin(adminRecord);

        let account = await getUserAccount(user.uid);
        if (!account) {
          account = await createOrEnsureUserAccount({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || user.email?.split('@')[0] || 'Athlete',
            requestedRole: sanitizeRequestedRole(roleHint),
            isAdminEmail: adminRecord,
          });
        } else if (adminRecord && account.role !== 'admin') {
          await updateUserStatusAdmin(user.uid, 'active', 'admin');
          account = { ...account, role: 'admin', accountStatus: 'active' };
        }

        setUserAccount(account);

        const suspended = isUserAccountSuspended(account, adminRecord);
        const effectiveRole: UserRole = adminRecord ? 'admin' : account.role;

        if (!suspended && (effectiveRole === 'athlete' || effectiveRole === 'admin')) {
          try {
            const prof = await getAthleteProfile(user.uid);
            setAthleteProfile(prof);
          } catch {
            setAthleteProfile(null);
          }
        } else {
          setAthleteProfile(null);
        }

        return {
          isAdmin: adminRecord,
          isEmailVerified: true,
          role: effectiveRole,
          accountStatus: suspended ? 'suspended' : 'active',
          email: user.email || '',
        };
      });
    },
    []
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await syncUserRecord(user, pendingRoleRef.current);
        } catch (err) {
          console.error('Error syncing user record:', err);
          setUserAccount(null);
          setAthleteProfile(null);
          setIsAdmin(false);
          setAuthSyncError(formatFirebaseAuthError(err).message);
        }
      } else {
        setUserAccount(null);
        setAthleteProfile(null);
        setIsAdmin(false);
        setAuthSyncError(null);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [syncUserRecord]);

  const loginWithGoogle = useCallback(
    async (role?: UserRole): Promise<AuthSyncResult> => {
      const safeRole = role ? sanitizeRequestedRole(role) : pendingRoleRef.current;
      // Set ref synchronously BEFORE signInWithPopup so onAuthStateChanged sees the exact chosen role.
      pendingRoleRef.current = safeRole;
      writeStoredPendingRole(safeRole);
      setPendingRoleState(safeRole);

      const cred = await signInWithPopup(auth, googleProvider);
      return await syncUserRecord(cred.user, safeRole);
    },
    [syncUserRecord]
  );

  const registerWithEmail = useCallback(
    async (params: {
      email: string;
      password: string;
      displayName: string;
      role: UserRole;
    }) => {
      const safeRole = sanitizeRequestedRole(params.role);
      pendingRoleRef.current = safeRole;
      writeStoredPendingRole(safeRole);
      setPendingRoleState(safeRole);

      const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
      if (params.displayName.trim()) {
        await updateProfile(cred.user, { displayName: params.displayName.trim() });
      }
      await sendEmailVerification(cred.user);
      await syncUserRecord(cred.user, safeRole);
    },
    [syncUserRecord]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string): Promise<AuthSyncResult> => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      return await syncUserRecord(cred.user, pendingRoleRef.current);
    },
    [syncUserRecord]
  );

  const resetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const refreshVerificationState = useCallback(async (): Promise<AuthSyncResult | null> => {
    if (!auth.currentUser) return null;
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    setFirebaseUser(updated);
    if (updated.emailVerified) {
      return await syncUserRecord(updated, pendingRoleRef.current);
    }
    return null;
  }, [syncUserRecord]);

  const refreshUserProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    await syncUserRecord(auth.currentUser, userAccount?.role ?? pendingRoleRef.current);
  }, [syncUserRecord, userAccount?.role]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setUserAccount(null);
    setAthleteProfile(null);
    setIsAdmin(false);
    setAuthSyncError(null);
  }, []);

  const isSuspended = isUserAccountSuspended(userAccount, isAdmin);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userAccount,
        athleteProfile,
        loading,
        isAdmin,
        isSuspended,
        isEmailVerified: Boolean(firebaseUser?.emailVerified),
        authSyncError,
        pendingRole,
        setPendingRole,
        loginWithGoogle,
        registerWithEmail,
        loginWithEmail,
        resetPassword,
        resendVerificationEmail,
        refreshVerificationState,
        refreshUserProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
