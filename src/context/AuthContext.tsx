import React, { createContext, useContext, useEffect, useState } from 'react';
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
} from '../services/firestoreService';
import type { AthleteProfile, UserAccount, UserRole } from '../types/sportbridge';

export const BOOTSTRAP_ADMIN_EMAIL = 'anshikatrivedi22@gmail.com';

interface AuthContextValue {
  firebaseUser: User | null;
  userAccount: UserAccount | null;
  athleteProfile: AthleteProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isEmailVerified: boolean;
  pendingRole: UserRole;
  setPendingRole: (role: UserRole) => void;
  loginWithGoogle: (role?: UserRole) => Promise<void>;
  registerWithEmail: (params: {
    email: string;
    password: string;
    displayName: string;
    role: UserRole;
  }) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationState: () => Promise<boolean>;
  refreshUserProfile: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [athleteProfile, setAthleteProfile] = useState<AthleteProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pendingRole, setPendingRole] = useState<UserRole>('athlete');

  const syncUserRecord = async (user: User, roleHint: UserRole) => {
    const isBootstrapAdmin =
      Boolean(user.emailVerified) &&
      user.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    if (!user.emailVerified) {
      setUserAccount(null);
      setAthleteProfile(null);
      setIsAdmin(false);
      return;
    }

    const adminRecord = isBootstrapAdmin || (await checkIsAdminRecord(user.uid));
    setIsAdmin(adminRecord);

    let account = await getUserAccount(user.uid);
    if (!account) {
      account = await createOrEnsureUserAccount({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'Athlete',
        requestedRole: roleHint,
        isAdminEmail: adminRecord,
      });
    }
    setUserAccount(account);

    if (account.role === 'athlete' || account.role === 'admin') {
      try {
        const prof = await getAthleteProfile(user.uid);
        setAthleteProfile(prof);
      } catch {
        setAthleteProfile(null);
      }
    } else {
      setAthleteProfile(null);
    }
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await syncUserRecord(user, pendingRole);
        } catch (err) {
          console.error('Error syncing user record:', err);
        }
      } else {
        setUserAccount(null);
        setAthleteProfile(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loginWithGoogle = async (role?: UserRole) => {
    const chosenRole = role ?? pendingRole;
    setPendingRole(chosenRole);
    const cred = await signInWithPopup(auth, googleProvider);
    await syncUserRecord(cred.user, chosenRole);
  };

  const registerWithEmail = async (params: {
    email: string;
    password: string;
    displayName: string;
    role: UserRole;
  }) => {
    setPendingRole(params.role);
    const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
    if (params.displayName.trim()) {
      await updateProfile(cred.user, { displayName: params.displayName.trim() });
    }
    await sendEmailVerification(cred.user);
    await syncUserRecord(cred.user, params.role);
  };

  const loginWithEmail = async (email: string, password: string) => {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await syncUserRecord(cred.user, pendingRole);
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshVerificationState = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    setFirebaseUser(updated);
    if (updated.emailVerified) {
      await syncUserRecord(updated, pendingRole);
      return true;
    }
    return false;
  };

  const refreshUserProfile = async () => {
    if (!auth.currentUser) return;
    await syncUserRecord(auth.currentUser, userAccount?.role ?? pendingRole);
  };

  const logout = async () => {
    await signOut(auth);
    setUserAccount(null);
    setAthleteProfile(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userAccount,
        athleteProfile,
        loading,
        isAdmin,
        isEmailVerified: Boolean(firebaseUser?.emailVerified),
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
